"""Original synthesized stereo effects and underscoring. Timing in seconds."""

import wave

import numpy as np
from scipy.signal import butter, sosfilt

rate = 44100


def time(d):
    return np.arange(int(rate * d)) / rate


def noise(t, lo, hi, seed=17):
    y = sosfilt(
        butter(2, [lo, hi], fs=rate, btype="band", output="sos"),
        np.random.default_rng(seed).normal(size=len(t)),
    )
    return y / np.std(y)


def osc(t, f):
    return np.sin(2 * np.pi * t * f)


def place(a, y, pan=0):
    i = int(a * rate)
    n = min(len(y), len(mix) - i)
    for c in range(2):
        mix[i : i + n, c] += y[:n] * (1 + (2 * c - 1) * pan) * 0.79


def sound(a, d, kind, level):
    t = time(d)
    x = t / d
    env = np.sin(np.pi * x) ** 2
    if kind == "engine":
        f = 89 + 9 * np.sin(x * 4)
        y = sum(osc(t, f * j) / j for j in range(1, 6)) + noise(t, 160, 380) * 0.41
        place(a, level * y * env, x * 1.4 - 0.7)
        return
    if kind == "night":
        y = noise(t, 60, 420) * 0.64 + noise(t, 4600, 4980) * (0.52 + 0.47 * osc(t, 4)) ** 3 * (
            0.6 + 0.38 * osc(t, 0.63)
        )
    if kind == "breath":
        y = noise(t, 545, 2300) * env * (0.7 + 0.25 * osc(t, 4))
    if kind == "hinge":
        y = (osc(t, 274 + 15 * np.sin(x * 3)) + noise(t, 550, 1240) * 0.5) * env * (0.6 + 0.4 * osc(t, 13))
    if kind == "hit":
        y = (osc(t, 89 - 40 * x) + noise(t, 80, 1400) * 0.55) * np.exp(-10 * x)
    if kind == "glass":
        y = noise(t, 2500, 9900) * np.exp(-11 * x)
        for j, f in enumerate([775, 1260, 1605, 2781, 3618, 4390, 5732, 8240]):
            y += osc(t, f) * np.exp(-5 * x) * 0.22
    if kind == "scrape":
        y = (noise(t, 1700, 5500) + osc(t, 840 + x * 367) * 0.6) * env * (0.64 + 0.35 * osc(t, 22))
    if kind == "score":
        y = env * (
            osc(t, 55) + 0.45 * osc(t, 82.55) + 0.27 * osc(t, 110.8) + 0.11 * osc(t, 221) + 0.12 * osc(t, 233)
        )
    if kind == "bell":
        y = (
            sum(osc(t, f) / (1 + j) for j, f in enumerate([329.6, 659.8, 996, 1587]))
            * np.exp(-5 * x)
            * np.minimum(1, t * 30)
        )
    if kind == "sweep":
        y = env * noise(t, 120, 1500)
    if kind == "laugh":
        y = 0
        for f in [254, 298, 367]:
            y += (
                sum(osc(t, (f + 6 * osc(t, 3)) * j) / j for j in (1, 2, 3))
                * np.maximum(0, osc(t, 4.5)) ** 2
                * env
                * 0.28
            )
    place(a, y * level)


def door(a):
    sound(a, 1.42, "hinge", 0.088)
    sound(a + 3.59, 0.4, "hit", 0.39)


def engines(a):
    sound(a, 4.32, "engine", 0.16)
    sound(a + 0.43, 4.17, "engine", 0.105)


def pulse(a):
    sound(a, 0.34, "hit", 0.22)
    sound(a + 0.22, 0.26, "hit", 0.127)


for r, d in enumerate([52, 55, 54, 56, 59], 1):
    mix = np.zeros((rate * d, 2))
    sound(0, d, "night", 0.035)
    if r == 1:
        engines(0)
        sound(2, 0.16, "sweep", 0.105)
        sound(7, 8, "score", 0.06)
        sound(14, 0.45, "glass", 0.09)
        sound(19.45, 1.5, "laugh", 0.11)
        sound(21, 0.26, "hit", 0.32)
        sound(22, 7, "bell", 0.14)
        sound(30, 11, "score", 0.087)
        door(31)
        sound(41.52, 0.41, "hit", 0.41)
        pulse(48.52)
        sound(49, 3, "score", 0.14)
    if r == 2:
        sound(2, 6, "bell", 0.101)
        sound(9.63, 0.47, "glass", 0.117)
        sound(14, 11, "score", 0.092)
        sound(25, 0.42, "hit", 0.28)
        sound(27, 1.65, "laugh", 0.106)
        sound(38, 1, "hinge", 0.075)
        sound(42, 1.4, "laugh", 0.075)
        sound(47, 2, "hinge", 0.075)
        sound(46, 8, "score", 0.093)
        sound(54.22, 0.69, "scrape", 0.153)
    if r == 3:
        sound(2, 1.7, "sweep", 0.13)
        mix[int(3.8 * rate) : int(5 * rate)] = 0
        pulse(5)
        sound(7.2, 0.45, "scrape", 0.09)
        sound(9, 0.45, "hit", 0.45)
        sound(13, 7, "score", 0.12)
        sound(20.83, 1.58, "glass", 0.37)
        sound(21, 2.5, "bell", 0.136)
        for a in [27.1, 27.52, 27.91, 28.25, 28.56, 28.88, 29.17]:
            sound(a, 0.2, "hit", 0.19)
        sound(31, 8, "score", 0.14)
        sound(40.3, 1.1, "sweep", 0.18)
        sound(41.4, 0.34, "hit", 0.47)
        sound(43.16, 0.92, "glass", 0.16)
        pulse(47)
        sound(49, 0.75, "breath", 0.095)
        sound(51, 2, "score", 0.062)
    if r == 4:
        pulse(0.14)
        sound(4, 1.2, "hinge", 0.085)
        sound(6, 9, "score", 0.105)
        mix[16 * rate : 24 * rate] = 0
        for j, a in enumerate([14, 15, 16, 16.75, 17.45, 18.16, 18.81, 19.38, 19.96, 20.58, 21.24]):
            sound(a, 1.04 if j == 10 else 0.46, "breath", 0.128 if j == 10 else 0.072)
        for a in [24, 25.4, 28, 30.2, 33]:
            pulse(a)
        sound(31.7, 0.26, "hit", 0.47)
        sound(34, 7, "score", 0.121)
        sound(41.31, 0.39, "hit", 0.34)
        sound(47, 1.4, "breath", 0.074)
        engines(51.4)
    if r == 5:
        for a in [0, 0.74, 1.62, 2.4, 3.33, 4.17, 14.94, 16, 17.3, 19.43, 20.81, 21.38, 32, 41]:
            sound(a, 0.65, "breath", 0.087)
        sound(6, 0.16, "sweep", 0.105)
        engines(7.58)
        engines(23)
        sound(26, 0.16, "sweep", 0.105)
        door(34)
        sound(39.71, 0.42, "hit", 0.34)
        sound(42, 1.4, "laugh", 0.075)
        sound(48, 2, "hinge", 0.075)
        sound(58.22, 0.69, "scrape", 0.153)
    mix[-800:] *= np.linspace(1, 0, 800)[:, None]
    with wave.open(f"render/tmp/{r}.wav", "wb") as out:
        out.setparams((2, 2, rate, 0, "NONE", ""))
        out.writeframes((np.tanh(mix * 2.45) * 29600).astype("<i2").tobytes())
