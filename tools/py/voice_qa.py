#!/usr/bin/env python3
"""voice_qa.py - per-line checks of dialogue WAVs for tools/voice_qa.mjs (run in the venv that tool manages).

Usage: python voice_qa.py --job <job.json>        (results as JSON on stdout, progress on stderr)

Job: { "recogniser": "whisper"|"mock"|"none", "model": "small", "cache": "<dir>", "transcripts": {"<id>": "<text>"},
       "baselines": {"<cue>|<voice>": [hz, ...]},
       "lines": [{ "id", "wav", "text", "direction", "lang", "cue", "voice", "window_s", "mock" }] }

Checks per line (each finding is {check, level: warn|fail, msg, fix?}; status = worst level, else pass):
  1 words      transcript vs expected text by character error rate; Indic scripts are transliterated to Latin (ISO 15919)
               and both sides lowercased and stripped of diacritics. Fail above 0.45 (Indic) / 0.25 (other).
  2 direction  fail `direction leak` when at least 60 % of the direction's content words appear, in order, among the
               transcript words that are not part of the expected line.
  3 length     speech time (librosa.effects.split, 35 dB) against syllables / slowest speech rate for the language
               (en 4/s, Indic 5/s); more than 1.6x AND at least 0.8 s over the estimate is a fail (a one-word line said
               slowly is not added speech), under 0.4x a warn; longer than the shot window is a warn.
  4 pauses     leading or trailing silence of 0.3 s or more and internal pauses over 1.0 s are warned.
  5 pitch      median f0 (pyin, 65-500 Hz) within 3 semitones of the character's baseline (median of that character's
               passing lines so far; the first line sets it); a 10-90 % range under 2 semitones is warned as flat.
  6 level      -16 LUFS +-1 LU and true peak <= -1.5 dBTP (ffmpeg ebur128, as voice_post), and no clipped samples.
Lines with "mock": true (tone placeholders) skip checks 1 and 2, the speech-rate part of 3 and the flatness warning,
unless the mock recogniser has a transcript for them.
Recognisers: whisper = faster-whisper (CPU, int8; model cached under job.cache), mock = job.transcripts (deterministic,
for tests), none = words and direction are reported as not checked (warn).
Exit: 0 results written, 2 bad job, 3 a recogniser could not be loaded (message on stderr).
"""
import json
import re
import subprocess
import sys
import unicodedata

import numpy as np
import librosa
import soundfile as sf

CER_MAX = {"indic": 0.45, "other": 0.25}
LEAK_SHARE = 0.6
LENGTH_MAX = 1.6
LENGTH_MIN_EXCESS = 0.8                         # seconds over the estimate before a long take fails: "No." (est 0.25 s) takes 0.5 s
LENGTH_MIN = 0.4
RATE_SLOW = {"en": 4.0, "indic": 5.0}          # syllables per second, slow end of the design's ranges (en 4-6, ml 5-8)
SILENCE_EDGE = 0.3
PAUSE_MAX = 1.0
PITCH_TOL_ST = 3.0
FLAT_ST = 2.0
LUFS, LUFS_TOL, TP_MAX = -16.0, 1.0, -1.5

# Unicode block start -> (indic_transliteration scheme name, Whisper language code)
INDIC = {0x0900: ("DEVANAGARI", "hi"), 0x0980: ("BENGALI", "bn"), 0x0A00: ("GURMUKHI", "pa"), 0x0A80: ("GUJARATI", "gu"),
         0x0B00: ("ORIYA", "or"), 0x0B80: ("TAMIL", "ta"), 0x0C00: ("TELUGU", "te"), 0x0C80: ("KANNADA", "kn"),
         0x0D00: ("MALAYALAM", "ml")}
STOP = set("a an the and or of to in on at by for with as is are be it its this that say says said speak read line voice tone "
           "like very from into her his she he they you your".split())


def log(msg):
    print(msg, file=sys.stderr, flush=True)


def indic_block(text):
    """Start of the Indic Unicode block most used in text, or None."""
    counts = {}
    for ch in text:
        b = ord(ch) & ~0x7F
        if b in INDIC:
            counts[b] = counts.get(b, 0) + 1
    return max(counts, key=counts.get) if counts else None


def to_latin(text):
    """Indic script -> ISO 15919 Latin; other text unchanged."""
    b = indic_block(text)
    if b is None:
        return text
    from indic_transliteration import sanscript
    return sanscript.transliterate(text, getattr(sanscript, INDIC[b][0]), sanscript.ISO)


def norm(text):
    """Lowercase Latin letters and digits only, single spaces."""
    t = unicodedata.normalize("NFKD", to_latin(text))
    t = "".join(c for c in t if not unicodedata.combining(c)).lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", t)).strip()


def levenshtein(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def cer(expected, got):
    e, g = norm(expected), norm(got)
    return levenshtein(e, g) / max(1, len(e))


def leak_share(direction, transcript, expected):
    """Share of the direction's content words found in order among the transcript words that the line itself does not explain."""
    words = [w for w in norm(direction).split() if len(w) > 2 and w not in STOP]
    if not words:
        return 0.0, []
    line_words = {}
    for w in norm(expected).split():
        line_words[w] = line_words.get(w, 0) + 1
    extra = []
    for w in norm(transcript).split():
        if line_words.get(w, 0) > 0:
            line_words[w] -= 1
        else:
            extra.append(w)
    hit, pos = [], 0
    for w in words:
        try:
            pos = extra.index(w, pos) + 1
            hit.append(w)
        except ValueError:
            pass
    return len(hit) / len(words), hit


def syllables(text):
    b = indic_block(text)
    if b is None:
        n = 0
        for w in re.findall(r"[a-z]+", norm(text)):
            groups = len(re.findall(r"[aeiouy]+", w))
            if w.endswith("e") and not w.endswith(("le", "ee")) and groups > 1:
                groups -= 1
            n += max(1, groups)
        return n, "en"
    # Indic: one syllable per independent vowel, per vowel sign, and per consonant that keeps its inherent vowel
    n, chars = 0, [c for c in text if (ord(c) & ~0x7F) == b]
    for i, c in enumerate(chars):
        o = ord(c) - b
        nxt = ord(chars[i + 1]) - b if i + 1 < len(chars) else None
        if 0x05 <= o <= 0x14:
            n += 1                                           # independent vowel
        elif 0x15 <= o <= 0x39:                              # consonant
            if nxt is None or not (0x3E <= nxt <= 0x4D):     # no vowel sign and no virama after it
                n += 1
        elif 0x3E <= o <= 0x4C:
            n += 1                                           # vowel sign
    return n, "indic"


def loudness(wav):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", wav, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    s = r.stderr[r.stderr.rfind("Summary:"):]
    i = re.search(r"I:\s*(-?[\d.]+)\s*LUFS", s)
    tp = re.search(r"Peak:\s*(-?[\d.]+)\s*dBFS", s[s.find("True peak"):])
    return (float(i.group(1)) if i else None), (float(tp.group(1)) if tp else None)


class Whisper:
    def __init__(self, model, cache):
        from faster_whisper import WhisperModel
        log(f"voice_qa: loading Whisper model '{model}' (CPU, int8; first use downloads it from the Hugging Face Hub into {cache})")
        self.m = WhisperModel(model, device="cpu", compute_type="int8", download_root=cache)

    def transcribe(self, line, y16k):
        lang = line.get("lang")
        if lang not in self.m.supported_languages:       # e.g. Odia ("or") or a language name instead of a code
            return None                                  # (auto-detection is unreliable on a short line)
        segs, _ = self.m.transcribe(y16k, language=lang, beam_size=5, condition_on_previous_text=False, word_timestamps=True)
        segs = list(segs)
        # word timestamps for tools/characters.mjs lipsync: [[word, start_s, end_s], ...] (the transcript's own words)
        self.words = [[w.word.strip(), round(float(w.start), 3), round(float(w.end), 3)] for s in segs for w in (s.words or []) if w.word.strip()]
        return " ".join(s.text.strip() for s in segs).strip()


class Mock:
    def __init__(self, transcripts):
        self.t = transcripts or {}

    def transcribe(self, line, y16k):
        return self.t.get(line["id"])


def check_line(line, rec, rec_name, baselines):
    f, metrics = [], {}
    add = lambda check, level, msg, fix=None: f.append({"check": check, "level": level, "msg": msg, **({"fix": fix} if fix else {})})
    data, sr = sf.read(line["wav"], dtype="int16", always_2d=True)
    mono = data[:, 0]
    y = mono.astype(np.float32) / 32768.0
    dur = len(y) / sr
    metrics["dur"] = round(dur, 3)
    lang = line.get("lang") or "en"
    mock = bool(line.get("mock"))

    # 1 words, 2 direction leak
    transcript = None
    if rec_name == "none":
        if not mock:
            add("words", "warn", "words and direction not checked (recogniser none)")
    elif not mock or (rec_name == "mock" and line["id"] in rec.t):
        y16 = librosa.resample(y, orig_sr=sr, target_sr=16000) if sr != 16000 else y
        transcript = rec.transcribe(line, y16)
        if transcript is None:
            add("words", "warn", "words and direction not checked (no transcript from the mock recogniser)" if rec_name == "mock"
                else f"words and direction not checked (Whisper has no language '{lang}'; set the entry's lang to a Whisper code)")
    if transcript is not None and line["text"].strip() and not norm(line["text"]):
        # a script that is neither Latin nor Indic normalises to nothing: say so instead of comparing two empty strings
        metrics.update(transcript=transcript)
        add("words", "warn", "words and direction not checked (the line's script is not Latin or Indic)")
    elif transcript is not None:
        kind = "indic" if indic_block(line["text"]) is not None else "other"
        c = cer(line["text"], transcript)
        if getattr(rec, "words", None):
            metrics["word_times"] = rec.words
        metrics.update(transcript=transcript, expected_latin=norm(line["text"]), transcript_latin=norm(transcript), cer=round(c, 3))
        share, hit = leak_share(line.get("direction") or "", transcript, line["text"])
        metrics["direction_share"] = round(share, 2)
        if share >= LEAK_SHARE:
            n = len((line.get("direction") or "").split())
            add("direction", "fail", f"direction leak: {len(hit)} of the direction's content words were spoken ({' '.join(hit)})",
                "shorten the style to a delivery cue of at most 8 words (\"Say teasingly\") and keep descriptions in casting" if n > 8
                else "move the delivery cue into the line's wording or try another TTS model, then regenerate")
        if c > CER_MAX[kind]:
            add("words", "fail", f"words: character error rate {c:.2f} is over {CER_MAX[kind]} (heard \"{transcript}\")",
                "regenerate the line; if it repeats, try another model")

    # 3 length, 4 pauses
    iv = librosa.effects.split(y, top_db=35)
    speech = float(sum(e - s for s, e in iv)) / sr
    lead = iv[0][0] / sr if len(iv) else dur
    trail = (len(y) - iv[-1][1]) / sr if len(iv) else dur
    gaps = [(iv[i + 1][0] - iv[i][1]) / sr for i in range(len(iv) - 1)]
    metrics.update(speech_s=round(speech, 3), lead_s=round(lead, 3), trail_s=round(trail, 3), max_pause_s=round(max(gaps), 3) if gaps else 0.0)
    if not mock:
        syl, rate_kind = syllables(line["text"])
        est = syl / RATE_SLOW[rate_kind]
        ratio = speech / est if est > 0 else 0.0
        metrics.update(syllables=syl, est_s=round(est, 3), length_ratio=round(ratio, 2))
        if ratio > LENGTH_MAX and speech - est >= LENGTH_MIN_EXCESS:
            add("length", "fail", f"length {ratio:.1f}x: {speech:.1f} s of speech for a line estimated at {est:.1f} s ({syl} syllables)",
                "regenerate: the take holds more speech than the line")
        elif 0 < ratio < LENGTH_MIN:
            add("length", "warn", f"length {ratio:.1f}x: {speech:.1f} s of speech for a line estimated at {est:.1f} s (cut short?)")
    if line.get("window_s") and dur > line["window_s"]:
        add("length", "warn", f"overrun: {dur:.2f} s is longer than the {line['window_s']:.2f} s dialogue window")
    if lead >= SILENCE_EDGE:
        add("pauses", "warn", f"leading silence {lead:.2f} s (run voice_post)")
    if trail >= SILENCE_EDGE:
        add("pauses", "warn", f"trailing silence {trail:.2f} s (run voice_post)")
    long_gaps = [g for g in gaps if g > PAUSE_MAX]
    if long_gaps:
        add("pauses", "warn", f"internal pause of {max(long_gaps):.1f} s")

    # 5 pitch
    y16p = librosa.resample(y, orig_sr=sr, target_sr=16000) if sr != 16000 else y
    f0, voiced, _ = librosa.pyin(y16p, fmin=65, fmax=500, sr=16000, frame_length=1024)
    f0 = f0[voiced & np.isfinite(f0)] if f0 is not None else np.array([])
    key = f"{line.get('cue')}|{line.get('voice')}"
    if len(f0) < 5:
        add("pitch", "warn", "no pitch found between 65 and 500 Hz")
    else:
        med = float(np.median(f0))
        rng = float(12 * np.log2(np.percentile(f0, 90) / np.percentile(f0, 10)))
        metrics.update(pitch_hz=round(med, 1), pitch_range_st=round(rng, 2))
        base = baselines.get(key) or []
        if base:
            b = float(np.median(base))
            st = float(12 * np.log2(med / b))
            metrics.update(baseline_hz=round(b, 1), pitch_offset_st=round(st, 2))
            if abs(st) > PITCH_TOL_ST:
                add("pitch", "fail", f"pitch: {line.get('cue')} median {med:.0f} Hz is {abs(st):.1f} semitones {'above' if st > 0 else 'below'} "
                    f"{line.get('cue')}'s baseline {b:.0f} Hz", f"regenerate with the cast voice ({line.get('voice')}); a different voice or a model drift was heard")
        if rng < FLAT_ST and not mock:
            add("pitch", "warn", f"flat delivery: pitch range {rng:.1f} semitones")

    # 6 level
    i, tp = loudness(line["wav"])
    metrics.update(lufs=i, true_peak=tp)
    if i is None or i < -69:
        add("level", "warn", "too short or too quiet to measure loudness")
    elif abs(i - LUFS) > LUFS_TOL:
        add("level", "fail", f"level: {i:.1f} LUFS is outside {LUFS:.0f} +-{LUFS_TOL:.0f} LU", "run voice_post on the raw take again")
    if tp is not None and tp > TP_MAX:
        add("level", "fail", f"level: true peak {tp:.1f} dBTP is above {TP_MAX}", "run voice_post on the raw take again")
    full = np.abs(mono.astype(np.int32)) >= 32767
    clipped = int(np.sum(full[:-2] & full[1:-1] & full[2:])) if len(full) > 2 else 0
    metrics["clipped"] = clipped
    if clipped:
        add("level", "fail", f"level: {clipped} clipped sample run(s)", "regenerate or lower the take's gain before voice_post")

    status = "fail" if any(x["level"] == "fail" for x in f) else "warn" if f else "pass"
    if status != "fail" and "pitch_hz" in metrics:
        baselines.setdefault(key, []).append(metrics["pitch_hz"])
    return {"id": line["id"], "status": status, "findings": f, "metrics": metrics, "lang": lang,
            "recogniser": rec_name if transcript is not None else None}


def main():
    if len(sys.argv) != 3 or sys.argv[1] != "--job":
        log(__doc__)
        return 2
    try:
        with open(sys.argv[2], encoding="utf-8") as fh:
            job = json.load(fh)
    except Exception as e:  # noqa: BLE001
        log(f"voice_qa: cannot read job {sys.argv[2]}: {e}")
        return 2
    name = job.get("recogniser") or "whisper"
    rec = None
    if name == "mock":
        rec = Mock(job.get("transcripts"))
    elif name == "whisper" and any(not l.get("mock") for l in job["lines"]):
        try:
            rec = Whisper(job.get("model") or "small", job.get("cache"))
        except Exception as e:  # noqa: BLE001
            log(f"voice_qa: cannot load the Whisper model: {e}\n"
                "The model comes from huggingface.co on first use; with no network, copy the cache folder from another machine "
                "or pass --recogniser none (words and direction leak are then NOT checked).")
            return 3
    elif name not in ("whisper", "none"):
        log(f"voice_qa: unknown recogniser {name}")
        return 2
    for stream in (sys.stdout, sys.stderr):              # Windows pipes default to the ANSI code page; Node reads UTF-8
        stream.reconfigure(encoding="utf-8", errors="replace")
    baselines = {k: list(v) for k, v in (job.get("baselines") or {}).items()}
    out = []
    for line in job["lines"]:
        res = check_line(line, rec, name, baselines)
        log(f"voice_qa: {line['id']} {res['status']}")
        out.append(res)
    json.dump({"lines": out}, sys.stdout, ensure_ascii=False)
    return 0


if __name__ == "__main__":
    sys.exit(main())
