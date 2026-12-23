"""Measure and master uncompressed scratch tracks for the review edits."""

import json
import subprocess
from pathlib import Path


def master(r):
    path = Path("render/tmp")
    source = path / f"{r}.wav"
    base = ["ffmpeg", "-hide_banner", "-nostats", "-y", "-i", str(source)]
    norm = "loudnorm=I=-14.5:TP=-2.8:LRA=10"
    result = subprocess.run(
        [*base, "-af", norm + ":print_format=json", "-f", "null", "-"],
        check=True,
        capture_output=True,
        text=True,
    )
    stats, _ = json.JSONDecoder().raw_decode(result.stderr[result.stderr.rindex("{"):])
    measured = ":".join(
        f"measured_{field}={stats['input_' + field.lower()]}" for field in ["I", "TP", "LRA", "thresh"]
    )
    audio = f"{norm}:{measured}:offset={stats['target_offset']}:linear=true"
    subprocess.run(
        [
            *base,
            "-loglevel",
            "error",
            "-af",
            audio,
            "-ar",
            "48000",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            str(path / f"{r}.m4a"),
        ],
        check=True,
    )


if __name__ == "__main__":
    for r in range(1, 6):
        master(r)
        print("Mastered", r, flush=True)
