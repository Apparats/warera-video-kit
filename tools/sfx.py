"""Generates the project sound effects into public/sfx/ (mono WAV, 44.1 kHz).

Everything is synthesised here: no third-party files, no licences.
Usage:  py tools/sfx.py
"""
import math
import os
import random
import struct
import wave

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "sfx")


def save(name, s):
    peak = max(1e-9, max(abs(x) for x in s))
    s = [x / peak * 0.9 for x in s]
    with wave.open(os.path.join(OUT, name + ".wav"), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(x * 32767)) for x in s))


def n(sec):
    return int(sec * SR)


def noise(sec, seed):
    r = random.Random(seed)
    return [r.uniform(-1, 1) for _ in range(n(sec))]


def lowpass(s, cut):
    # one pole; cut can be a number or a function of the index
    out, y = [], 0.0
    for i, x in enumerate(s):
        c = cut(i) if callable(cut) else cut
        a = 1 - math.exp(-2 * math.pi * c / SR)
        y += a * (x - y)
        out.append(y)
    return out


def env(s, attack, decay):
    return [x * min(1, i / max(1, n(attack))) * math.exp(-i / (decay * SR)) for i, x in enumerate(s)]


def sine(sec, f0, f1=None, phase=0.0):
    f1 = f0 if f1 is None else f1
    out, ph, L = [], phase, n(sec)
    for i in range(L):
        f = f0 + (f1 - f0) * i / L
        ph += 2 * math.pi * f / SR
        out.append(math.sin(ph))
    return out


def mixs(*parts):
    L = max(len(p) for p, _ in parts)
    out = [0.0] * L
    for p, g in parts:
        for i, x in enumerate(p):
            out[i] += x * g
    return out


def explosion(seed=1, sec=1.6):
    body = env(lowpass(noise(sec, seed), lambda i: 1800 * math.exp(-i / (0.25 * SR)) + 120), 0.004, 0.45)
    sub = env(sine(sec, 70, 30), 0.002, 0.35)
    return mixs((body, 1.0), (sub, 0.9))


def cannon():
    crack = env(lowpass(noise(0.25, 7), 5000), 0.001, 0.03)
    return mixs((explosion(3, 1.1), 0.9), (crack, 0.7))


def rifle(seed=11):
    crack = env(lowpass(noise(0.35, seed), 4000), 0.001, 0.04)
    thump = env(sine(0.35, 160, 60), 0.001, 0.05)
    return mixs((crack, 1.0), (thump, 0.6))


def impact():
    sub = env(sine(1.2, 110, 35), 0.002, 0.3)
    hit = env(lowpass(noise(1.2, 21), lambda i: 3000 * math.exp(-i / (0.05 * SR)) + 200), 0.001, 0.25)
    return mixs((sub, 1.0), (hit, 0.6))


def whoosh(sec=0.6, seed=5):
    s = noise(sec, seed)
    L = len(s)
    shaped = [x * math.sin(math.pi * i / L) ** 2 for i, x in enumerate(s)]
    return lowpass(shaped, lambda i: 400 + 2600 * math.sin(math.pi * i / L))


def coin():
    a = env(sine(0.5, 2093), 0.001, 0.12)
    b = env(sine(0.5, 2637), 0.001, 0.15)
    b = [0.0] * n(0.06) + b
    return mixs((a, 0.6), (b, 0.6))


def pop():
    return env(sine(0.18, 300, 900), 0.002, 0.05)


def tear():
    r = random.Random(31)
    s = noise(0.8, 30)
    out = []
    g = 0.0
    for i, x in enumerate(s):
        if r.random() < 0.004:
            g = r.uniform(0.4, 1)
        g *= 0.9995
        out.append(x * g)
    return env(lowpass(out, 3500), 0.01, 0.5)


def scribble():
    s = noise(0.55, 41)
    out = [x * (0.5 + 0.5 * math.sin(2 * math.pi * 9 * i / SR)) ** 2 for i, x in enumerate(s)]
    return env(lowpass(out, 2500), 0.02, 0.4)


def step():
    return env(lowpass(noise(0.15, 51), 500), 0.002, 0.03)


def engine(sec=4.0):
    base = lowpass(noise(sec, 61), 140)
    hum = sine(sec, 48)
    s = mixs((base, 1.0), (hum, 0.25))
    return [x * (0.8 + 0.2 * math.sin(2 * math.pi * 7 * i / SR)) for i, x in enumerate(s)]


def fire(sec=3.0):
    r = random.Random(71)
    bed = [x * 0.15 for x in lowpass(noise(sec, 72), 900)]
    for _ in range(int(sec * 25)):
        at = r.randrange(len(bed) - 2000)
        g = r.uniform(0.3, 1)
        for k in range(r.randrange(60, 400)):
            bed[at + k] += r.uniform(-1, 1) * g * math.exp(-k / 80)
    return bed


def drone(sec=60.0):
    # low, tense bed that slowly builds
    L = n(sec)
    out = []
    p = [0.0, 0.0, 0.0]
    fr = [55.0, 82.4, 110.6]
    for i in range(L):
        t = i / SR
        v = 0.0
        for k in range(3):
            p[k] += 2 * math.pi * fr[k] * (1 + 0.002 * math.sin(t * 0.3 + k)) / SR
            v += math.sin(p[k]) * (0.6 if k == 0 else 0.3)
        trem = 0.75 + 0.25 * math.sin(2 * math.pi * 0.25 * t)
        grow = 0.5 + 0.5 * min(1, t / sec)
        fade = min(1, t / 2, (sec - t) / 2)
        out.append(v * trem * grow * fade)
    return out


def riser(sec=2.0):
    s = whoosh(sec, 81)
    tone = sine(sec, 200, 900)
    L = len(s)
    return mixs((s, 1.0), ([x * (i / L) ** 2 for i, x in enumerate(tone)], 0.3))


def hiss():
    s = noise(0.25, 91)
    return env(lowpass([x for x in s], 6000), 0.03, 0.08)


def tick():
    return env(sine(0.04, 1800), 0.0005, 0.01)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    sounds = {
        "explosion": explosion(),
        "explosion2": explosion(2, 1.3),
        "cannon": cannon(),
        "rifle": rifle(),
        "impact": impact(),
        "whoosh": whoosh(),
        "coin": coin(),
        "pop": pop(),
        "tear": tear(),
        "scribble": scribble(),
        "step": step(),
        "engine": engine(),
        "fire": fire(),
        "drone": drone(),
        "riser": riser(),
        "hiss": hiss(),
        "tick": tick(),
    }
    for k, v in sounds.items():
        save(k, v)
        print("ok", k)
