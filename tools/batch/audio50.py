import sys, wave
import numpy as np
OUTWAV = sys.argv[1]
sys.path.insert(0, '/home/claude/b50'); sys.argv = ['x', 'none']
exec(open('/home/claude/b50/engine.py').read().split("if __name__")[0])

SR = 44100
DUR = N / FPS + 0.6
n = int(SR * DUR)
L = np.zeros(n); R = np.zeros(n)
rng = np.random.default_rng(3)

def at(frame):
    return int(frame / FPS * SR)

def add(sig, start, gain=1.0, pan=0.0):
    s = start; e = min(n, s + len(sig))
    if e <= s: return
    seg = sig[:e - s] * gain
    L[s:e] += seg * (1 - max(0, pan)); R[s:e] += seg * (1 + min(0, pan))

def env(length, a=0.002, d=0.2):
    t = np.arange(int(length * SR)) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def kick(vol=1.0):
    t = np.arange(int(0.45 * SR)) / SR
    f = 42 + 90 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7) * vol

def hat():
    t = np.arange(int(0.06 * SR)) / SR
    x = rng.standard_normal(len(t)); x = np.diff(np.concatenate([[0], x]))
    return x * np.exp(-t * 70) * 0.25

def tick(freq):
    t = np.arange(int(0.07 * SR)) / SR
    return np.sin(2 * np.pi * freq * t) * np.exp(-t * 60)

def impact(vol=1.0):
    t = np.arange(int(2.2 * SR)) / SR
    f = 34 + 70 * np.exp(-t * 9)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    nz = rng.standard_normal(len(t))
    nz = np.convolve(nz, np.ones(12) / 12, 'same') * np.exp(-t * 9) * 0.6
    return (boom + nz) * vol

def whoosh(length=1.4, rev=False):
    t = np.arange(int(length * SR)) / SR
    x = rng.standard_normal(len(t))
    out = np.zeros_like(x); k = np.linspace(0.02, 0.35, len(t))
    if rev: k = k[::-1]
    y = 0.0
    for i in range(len(x)):  # one-pole lowpass with moving cutoff
        y += k[i] * (x[i] - y); out[i] = y
    shape = np.sin(np.pi * t / length) ** 2
    return out * shape * 1.2

def thud():
    t = np.arange(int(0.5 * SR)) / SR
    return np.sin(2 * np.pi * (60 + 40 * np.exp(-t * 20)) * t) * np.exp(-t * 9) * 0.9


# --- motivational score: Am - F - C - G, 100 BPM
beat = 0.6; bar = 4 * beat
T0 = M_START / FPS            # music grid starts with the reps
CH = [('Am', [220.0, 261.63, 329.63], 55.0), ('F', [174.61, 220.0, 261.63], 43.65),
      ('C', [261.63, 329.63, 392.0], 65.41), ('G', [196.0, 246.94, 293.66], 49.0)]
t_tr0, t_tr1, t_endv, t_cta = T_DAY1_END / FPS, T_TR_END / FPS, T_END / FPS, 600 / FPS

def chord_at(t):
    if t < T0: return CH[0]
    return CH[int((t - T0) // bar) % 4]

def piano(freq, length=1.2, vol=1.0):
    t = np.arange(int(length * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * freq * k * t) * np.exp(-t * (2.6 + 1.5 * k)) for k, a in ((1, 1), (2, .45), (3, .2), (4, .1)))
    return x * np.minimum(1, t / 0.004) * vol

def strings_layer(t, freqs, gain):
    out = np.zeros_like(t)
    for f in freqs:
        for det in (0.997, 1.0, 1.004):
            for k in range(1, 7):
                out += np.sin(2 * np.pi * f * det * k * t + k) / (k ** 1.3)
    return out * gain

# strings / pad, rendered per chord segment with smooth crossfades
pad = np.zeros(n)
tt = np.arange(n) / SR
seg_starts = [0.0] + [T0 + i * bar for i in range(12)]
for i, st in enumerate(seg_starts):
    en = seg_starts[i + 1] if i + 1 < len(seg_starts) else DUR
    if st >= DUR: break
    a, b = int(st * SR), min(n, int((en + 0.25) * SR))
    t = tt[a:b]
    name, notes, root = chord_at(st + 0.01)
    freqs = notes + [notes[0] / 2]
    seg = strings_layer(t, freqs, 1.0)
    ln = b - a
    e = np.ones(ln); fi = min(ln, int(0.25 * SR)); e[:fi] = np.linspace(0, 1, fi); e[-fi:] *= np.linspace(1, 0, fi)
    pad[a:b] += seg * e
level = np.interp(tt, [0, 1.2, t_tr0, t_tr1 - 0.3, t_tr1, t_endv, t_cta - 0.05, t_cta + 0.05, DUR],
                      [0.25, 0.45, 0.55, 0.85, 0.75, 0.95, 1.0, 0.0, 0.0])
pad *= level * 0.016
L += pad; R += pad

# piano arpeggio (8ths, 16ths in the fast-forward)
pat = [0, 1, 2, 3, 2, 1, 0, 2]
t = T0; i = 0
while t < t_cta - 0.05:
    name, notes, root = chord_at(t + 0.001)
    tones = notes + [notes[0] * 2]
    f = tones[pat[i % 8]]
    fast = t_tr0 <= t < t_tr1
    vol = 0.22 if t < t_tr0 else (0.2 if fast else 0.26)
    add(piano(f, 1.0, vol), int(t * SR), 1.0, 0.25 if i % 2 else -0.25)
    if t >= t_tr1:  # sparkle octave in Day 30
        add(piano(f * 2, 0.6, 0.07), int(t * SR), 1.0, 0.4)
    t += beat / 4 if fast else beat / 2; i += 1

# bass
def bass(freq, length):
    t = np.arange(int(length * SR)) / SR
    x = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
    return x * np.minimum(1, t / 0.01) * np.exp(-t * 0.9)

for j in range(12):
    st = T0 + j * bar
    if st >= t_cta: break
    if t_tr0 - 0.2 <= st < t_tr1: continue
    add(bass(chord_at(st + 0.01)[2] * 2, bar), int(st * SR), 0.28 if st < t_tr0 else 0.4)

# drums
def snare():
    t = np.arange(int(0.3 * SR)) / SR
    nz = rng.standard_normal(len(t)); nz = np.diff(np.concatenate([[0], nz]))
    return (nz * 0.55 * np.exp(-t * 16) + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 25)) * 0.8

def tom(f):
    t = np.arange(int(0.4 * SR)) / SR
    return np.sin(2 * np.pi * (f + 60 * np.exp(-t * 18)) * t) * np.exp(-t * 7)

b = T0; k = 0
while b < t_cta - 0.05:
    fr = b * FPS
    if b < t_tr0 - 0.1:
        if k % 2 == 0: add(kick(0.55), int(b * SR))
    elif b < t_tr1:
        pass
    else:
        add(kick(0.75), int(b * SR))
        if k % 2 == 1: add(snare(), int(b * SR), 0.55)
        add(hat(), int((b + beat / 2) * SR), 0.7, 0.3)
    b += beat; k += 1

# tom build through the fast-forward
nt = 12
for j in range(nt):
    tj = t_tr0 + 0.15 + j * (t_tr1 - t_tr0 - 0.3) / nt
    add(tom(90 + 8 * j), int(tj * SR), 0.25 + 0.4 * j / nt)

# final sustained chord after the CTA hit
name, notes, root = CH[0]
t = np.arange(int((DUR - t_cta) * SR)) / SR
fin = strings_layer(t, notes + [notes[0] / 2, notes[0] * 2], 1.0) * np.exp(-t * 0.9) * np.minimum(1, t / 0.02) * 0.02
add(fin, int(t_cta * SR))
add(piano(220, 2.0, 0.35), int(t_cta * SR)); add(piano(110, 2.0, 0.3), int(t_cta * SR))

# --- rep ticks
pitch = {'M': 1500, 'D': 1100, 'O': 820}
pan = {'M': -0.3, 'D': 0.0, 'O': 0.3}
for k in 'MDO':
    prev = counter_value(k, 0)
    for fr in range(1, N):
        v = counter_value(k, fr)
        if v != prev:
            if T_DAY1_END <= fr < T_TR_END:
                if fr % 2 == 0:
                    add(tick(pitch[k] * (1 + 0.6 * (fr - T_DAY1_END) / 45)), at(fr), 0.07, pan[k])
            else:
                add(tick(pitch[k]), at(fr), 0.13, pan[k])
            prev = v

# --- sfx
for fr, v in ((5, 0.8), (299, 1.0), (521, 0.6), (546, 0.6), (571, 0.7), (601, 0.9)):
    add(impact(v), at(fr))
add(whoosh(1.5), at(T_DAY1_END - 2), 0.28)
add(whoosh(0.6, rev=True), at(T_TR_END - 18), 0.35)
add(thud(), at(M_END + 14), 0.6, -0.3)

mix = np.stack([L, R], 1)
mix /= np.max(np.abs(mix)) / 0.89
with wave.open(OUTWAV, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('ok', DUR)
