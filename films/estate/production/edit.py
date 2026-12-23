"""Typeset supplied Malayalam dialogue and finish the five stepped review edits."""

import csv
import math
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

durations = [52, 55, 54, 56, 59]
windows = [
    [
        (0.33, 3.83),
        (4.15, 8.8),
        (9.3, 11.3),
        (12.9, 17.7),
        (18, 20.9),
        (38, 41.6),
        (42, 46.8),
        (47, 48.8),
        (49, 51.84),
    ],
    [
        (0.16, 4.8),
        (5, 6.8),
        (8.5, 12.7),
        (13, 14.9),
        (15, 20.2),
        (20.2, 23.42),
        (23.42, 25),
        (34, 36),
        (36, 37.8),
        (38, 40.5),
        (43, 47.6),
        (50, 53.8),
    ],
    [(0.16, 2.6), (13, 16), (25, 27.8), (30, 32.6), (35.6, 39.8), (45, 47.75), (48.33, 53.66)],
    [
        (0.33, 2.9),
        (10.7, 13.66),
        (16.3, 19),
        (22, 23.84),
        (29, 31.66),
        (37.16, 40.16),
        (44, 48.5),
        (49.2, 52.7),
    ],
    [(15, 18.5), (36, 39.6), (43, 47.6), (56, 58.83)],
]
captions = [[] for _ in durations]
for r, start, end, speaker, text in list(
    csv.reader(open("01-Writing/Dialogue-ML.csv", encoding="utf-8-sig"))
)[1:]:
    if text.startswith("["):
        continue
    i = int(r) - 1
    a, b = windows[i][len(captions[i])]
    assert int(start) <= a < b <= int(end)
    captions[i].append((a, b, text))


def stamp(s):
    ms = round(s * 1000)
    return f"00:00:{ms // 1000:02},{ms % 1000:03}"


fontdir = "/usr/share/fonts/truetype/noto/"
font = ImageFont.truetype(fontdir + "NotoSansMalayalam-Bold.ttf", 24)
small = ImageFont.truetype(fontdir + "NotoSans-Bold.ttf", 13)


def card(text):
    im = Image.new("RGBA", (540, 160))
    d = ImageDraw.Draw(im)
    rows = [""]
    for word in text.split():
        s = (rows[-1] + " " + word).strip()
        if font.getlength(s) > 435:
            rows.append(word)
        else:
            rows[-1] = s
    assert len(rows) <= 4 and all(font.getlength(x) <= 462 for x in rows), rows
    for j, line in enumerate(reversed(rows)):
        x = 258
        y = 143 - j * 37
        w = font.getlength(line) / 2
        d.rounded_rectangle((x - w - 11, y - 28, x + w + 11, y + 9), 6, (9, 8, 19, 203))
        d.text((x, y), line, font=font, fill="#fff6db", anchor="ms", stroke_width=1, stroke_fill="#141021")
    return im


def render(r):
    duration = durations[r - 1]
    subs = captions[r - 1]
    dest = Path("out") / f"estate-{r:02}"
    dest.with_suffix(".ml.srt").write_text(
        "".join(f"{n + 1}\n{stamp(a)} --> {stamp(b)}\n{t}\n\n" for n, (a, b, t) in enumerate(subs))
    )
    cards = [(a, b, card(s)) for a, b, s in subs]
    if "check" in sys.argv:
        return
    pending = Path("render/tmp") / f"part-{r}.mp4"

    pipe = subprocess.Popen(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            "540x960",
            "-framerate",
            "6",
            "-i",
            "-",
            "-i",
            f"render/tmp/{r}.m4a",
            "-vf",
            "scale=1080:1920:flags=lanczos,format=yuv420p,fps=24",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-threads",
            "3",
            "-crf",
            "22",
            "-c:a",
            "copy",
            "-movflags",
            "+faststart",
            str(pending),
        ],
        stdin=subprocess.PIPE,
    )
    for j in range(duration * 6):
        t = j / 6
        im = Image.frombytes("RGB", (540, 960), Path(f"render/tmp/{r}-{j:04}.rgb").read_bytes())
        if r == 4 and 16 <= t < 17.5:
            im = im.filter(ImageFilter.GaussianBlur(8 * (17.5 - t)))
        if r == 4 and 53 <= t:
            im = ImageEnhance.Brightness(im).enhance(0.49 + 0.62 * (t - 53))
        if r == 5 and 8 <= t < 12:
            im = ImageEnhance.Brightness(im).enhance(1 + 0.98 * math.sin(math.pi * (t - 8) / 4))
        for flash in {1: [2], 5: [6, 26]}.get(r, []):
            dt = t - flash
            if 0 <= dt < 0.5:
                im = Image.blend(im, Image.new("RGB", im.size, "#fffcf4"), 0.91 * math.exp(-dt * 6))
        if (r == 1 and j == 0) or j == duration * 6 - 1:
            im = Image.new("RGB", im.size)
        else:
            d = ImageDraw.Draw(im)
            if t < 3:
                d.text(
                    (32, 116),
                    f"1.KADHA.SOLLATTUMA    /    0{r}    OF    05",
                    font=small,
                    fill="#ffddb0",
                    stroke_width=1,
                    stroke_fill="#120f1b",
                )
            if r == 2 and 30 <= t < 34:
                d.text(
                    (270, 541),
                    "2%",
                    font=ImageFont.truetype(fontdir + "NotoSans-Bold.ttf", 23),
                    anchor="mm",
                    fill="#fff4de",
                )
            for a, b, sub in cards:
                if a <= t < b:
                    im.paste(sub, (0, 595), sub)
        pipe.stdin.write(im.tobytes())
    pipe.stdin.close()
    if pipe.wait():
        raise RuntimeError("ffmpeg failed")
    pending.replace(str(dest) + "-draft.mp4")
    print("completed", r, flush=True)


for i in range(1, 6):
    if len(sys.argv) == 1 or "check" in sys.argv or str(i) in sys.argv:
        render(i)
