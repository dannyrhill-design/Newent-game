"""The trailer's whole soundtrack: sound.py <folder with the voices and the game's own music> <file to write>.
Everything not spoken or taken from the game is made here from nothing. Times are seconds of the film, as in shots.py."""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
FS = 48000; LEN = 180; N = FS * LEN; D, OUT = sys.argv[1:3]; rng = np.random.default_rng(1919)
sub = {k: np.zeros((N, 2), np.float32) for k in ('music', 'wet', 'game', 'fx', 'fxwet', 'voice', 'voicewet')}
t_ = lambda s: np.arange(int(s * FS)) / FS; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(bus, at, x, gain=1., pan=0.):
    i = int(at * FS); x = np.asarray(x, np.float32)
    if x.ndim == 1: x = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * 1.414
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), N - i)
    if n > 0: sub[bus][i:i + n] += x[:n] * gain
def cut(x, f, kind='lowpass', order=2): return sosfilt(butter(order, f, kind, fs=FS, output='sos'), x, axis=0)
def env(n, a, r): e = np.ones(n); a, r = min(n, int(a * FS)), min(n, int(r * FS)); e[:a] *= np.linspace(0, 1, a) ** 1.3; e[n - r:] *= np.linspace(1, 0, r) ** 1.6; return e
def noise(s): return rng.standard_normal(int(s * FS))
def hall(sec, dark=5200):
    n = int(sec * FS); h = rng.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]; h = cut(cut(h, dark), 160, 'highpass'); h[:int(.012 * FS)] = 0; return h / np.sqrt((h ** 2).sum(0))
def room(x, h): return np.stack([fftconvolve(x[:, c], h[:, c])[:N] for c in (0, 1)], 1).astype(np.float32)
# ------------------------------------------------ instruments
def piano(m, v=1., s=5.):
    """A felt-covered upright, far away."""
    t = t_(s); f = hz(m); x = np.zeros(len(t))
    for d in (-.7, .6):
        for k in range(1, 9): x += np.sin(2 * np.pi * f * k * np.sqrt(1 + .0004 * k * k) * 2 ** (d / 1200) * t + rng.uniform(0, 6)) * np.exp(-t * (.55 + .42 * k) * (f / 220) ** .4) / k ** 1.7
    return cut(x * (1 - np.exp(-t * 260)) + cut(rng.standard_normal(len(t)), 700) * np.exp(-t * 55) * .25, 2600) * v * .3 * env(len(t), .001, .5)
def strings(m, s, v=1., a=1.8, r=2.4, bright=1800, kind='saw'):
    t = t_(s); out = np.zeros((len(t), 2)); f = hz(m)
    for c in (0, 1):
        for d in rng.normal(0, 6, 5):
            vib = 1 + .0022 * np.sin(2 * np.pi * rng.uniform(4.6, 5.6) * t + rng.uniform(0, 6)) * np.clip(t / 1.5, 0, 1); ph = np.cumsum(f * 2 ** (d / 1200) * vib) / FS + rng.uniform(); x = 2 * (ph % 1) - 1; out[:, c] += x
    return cut(cut(out, min(bright, 9000)), 90, 'highpass') * v * .09 * env(len(t), a, r)[:, None]
def choir(m, s, v=1., a=2.2, r=3.):
    t = t_(s); f = hz(m); o = np.zeros((len(t), 2))
    for c in (0, 1):
        x = np.zeros(len(t))
        for d in rng.normal(0, 9, 4): ph = np.cumsum(f * 2 ** (d / 1200) * (1 + .004 * np.sin(2 * np.pi * rng.uniform(4.5, 5.8) * t + rng.uniform(0, 6)))) / FS; x += 2 * (ph % 1) - 1
        o[:, c] = sum(sosfiltfilt(butter(1, [q * .87, q * 1.15], 'bandpass', fs=FS, output='sos'), x) * g for q, g in ((620, 1.), (1060, .55), (2500, .14)))
    return o * v * .16 * env(len(t), a, r)[:, None]
def drone(m, s, v=1.):
    t = t_(s); f = hz(m); w = .5 + .5 * np.sin(2 * np.pi * .07 * t + 1); x = np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 1.003 * t) + .35 * w * np.sin(2 * np.pi * f * 2 * t) + .12 * np.sin(2 * np.pi * f * 3.004 * t); return x * v * .2 * env(len(t), 3, 3)
def boom(v=1., low=34, s=4.5):
    t = t_(s); f = low + 62 * np.exp(-t * 11); x = np.sin(2 * np.pi * np.cumsum(f) / FS) * np.exp(-t * 1.25); return np.tanh(1.8 * (x + .3 * cut(noise(s), 180) * np.exp(-t * 7)) + .3 * cut(noise(s), 1900) * np.exp(-t * 42)) * v * .8
def rise(s, v=1.):
    t = t_(s) / s; x = noise(s); a = cut(x, 500, 'highpass'); y = cut(x, 900) * (1 - t) + a * t; f = 110 * 2 ** (2.2 * t); return (y * .14 * t ** 2.4 + .10 * np.sin(2 * np.pi * np.cumsum(f) / FS) * t ** 2) * v * env(len(t), .3, .03)
def backwards(s, v=1.): x = cut(noise(s), 6500) * np.exp(-t_(s) * 4.5 / s); return x[::-1] * v * .28
def bell(m, v=1., s=7.):
    t = t_(s); f = hz(m); return sum(np.sin(2 * np.pi * f * r * t + rng.uniform(0, 6)) * a * np.exp(-t * d) for r, a, d in ((.5, .6, .35), (1, 1, .5), (1.19, .55, .7), (1.5, .3, .9), (2, .55, 1.0), (2.66, .3, 1.7), (4.1, .18, 3))) * v * .2 * (1 - np.exp(-t * 500)) * env(len(t), .001, 1)
def glass(m, v=1., s=4.): t = t_(s); f = hz(m); return sum(np.sin(2 * np.pi * f * r * t) * a * np.exp(-t * d) for r, a, d in ((1, 1, 1.1), (2.76, .35, 2.3), (5.4, .15, 4.5))) * v * .12
def tick(v=1.): t = t_(.06); return cut(noise(.06), 2600, 'highpass') * np.exp(-t * 170) * v * .3
def heart(v=1.): return np.concatenate([boom(v, 42, .28) * env(int(.28 * FS), .001, .12), boom(v * .7, 38, .5) * env(int(.5 * FS), .001, .3)])
def thud(v=1.): t = t_(.9); return np.sin(2 * np.pi * np.cumsum(48 + 60 * np.exp(-t * 30)) / FS) * np.exp(-t * 7) * v * .8
def load(name, a=0., s=None):
    x, fs = sf.read(f'{D}/{name}.wav', dtype='float32')
    if fs != FS: x = resample_poly(x, FS // np.gcd(FS, fs), fs // np.gcd(FS, fs), axis=0)
    return x[int(a * FS):None if s is None else int((a + s) * FS)]
def piece(bus, at, name, a, s, gain, fi=.4, fo=.4): x = load(name, a, s); add(bus, at, x * env(len(x), fi, fo)[:, None], gain)
# ------------------------------------------------ the weather, all through
def wind(a, b, v):
    s = b - a; n = noise(s); t = t_(s); slow = cut(cut(rng.standard_normal((len(t) // 4800 + 2, 2)), 1) if False else np.repeat(rng.uniform(.35, 1, (int(s) + 3, 2)), FS, 0)[:len(t)], .35); lo = np.stack([cut(cut(n, 420), 90, 'highpass'), cut(cut(np.roll(n, 9000), 420), 90, 'highpass')], 1); hi = sosfilt(butter(2, [560, 760], 'bandpass', fs=FS, output='sos'), noise(s)); add('fx', a, (lo * .5 + hi[:, None] * slow ** 3 * .55) * slow * env(len(t), 2, 2)[:, None], v)
wind(0, 48, .5); wind(44, 84, .55); wind(96, 110, .32); wind(146, 166, .5)
# ------------------------------------------------ music
F2, D2, Bb1, C2, A1, G1 = 41, 38, 34, 36, 33, 31
MOTIF = [(0, 69), (1.5, 72), (3, 74), (4.5, 72), (6, 65), (8.25, 67), (9.75, 69), (12, 62)]  # the little tune: A C D C F G A D
for r in range(3):   # 0:00 to 0:36, a piano in an empty square
    for d, m in MOTIF: add('wet', 2.2 + r * 14 + d * 1.0, piano(m, .75 + .1 * r)); 
    for d, m in ((0, 50), (4.5, 53), (6, 46), (9.75, 48), (12, 45)): add('wet', 2.2 + r * 14 + d, piano(m, .5))
add('music', 0, drone(D2 - 0, 20, .8)); add('music', 17, drone(Bb1, 12, .8)); add('music', 27, drone(D2, 12, .9)); add('music', 36, drone(D2 - 1, 11, 1.1)); add('music', 46, drone(D2, 9, 1.)); add('music', 53, drone(F2 - 12 + 5, 10, .6)); add('music', 61, drone(C2, 10, .9)); add('music', 68, drone(A1, 16, 1.1))
for a, m, s in ((11, 57, 10), (11, 62, 10), (19.5, 58, 9.5), (19.5, 65, 9.5), (19.5, 70, 9.5), (28, 57, 9), (28, 64, 9)): add('wet', a, strings(m, s, .55, bright=1200))
for a, ms in ((20.5, (50, 57, 62)), (24.5, (46, 53, 62))):
    for m in ms: add('wet', a, choir(m, 5.5, .8))
for a in (20.3, 23.3, 26.3): add('fxwet', a, bell(50, .8))
piece('game', 36, 'music-tour', 172, 10, .22, 2, 2)
for i, m in enumerate((38, 39, 38, 44, 38, 39)): add('wet', 36.5 + i * 1.6, strings(m + 12, 2.6, .5, .8, 1.2, 900))
piece('game', 45.6, 'new-places', 82, 8, .55, 1, 1); add('fx', 46.1, backwards(3.4, .9)); add('music', 49.5, boom(1.)); add('wet', 49.5, strings(74, 1.6, .5, .01, 1.2, 5200)); add('wet', 49.5, strings(75, 1.6, .5, .01, 1.2, 5200))
piece('game', 52.8, 'new-places', 3, 9.8, .95, .5, 1.2)
piece('game', 61.5, 'music-tour', 134, 8, .55, 1, 1); piece('game', 68.6, 'lake-watery', 10, 9.5, .8, 1.2, 2)
add('music', 71.9, rise(5.2, 1.)); add('music', 77.1, boom(1.15, 30, 5.5))   # the arm breaks the water at 77.1
for m in (38, 45, 50, 51): add('wet', 77.1, strings(m, 6.1, 1.0, .05, 1.6, 2400))
add('music', 80.9, backwards(2.1, .8))
piece('game', 83, 'pub-music', 16.4, 5.05, .95, .03, .05); piece('game', 88, 'pub-music', 86.1, 5.05, .95, .03, .05); piece('game', 93, 'pub-music', 166.2, 4.7, .95, .03, .25)
add('music', 97.4, boom(.8)); add('music', 97.4, drone(D2, 13, .9))
for d, m in MOTIF[:5]: add('wet', 98.0 + d * .95, piano(m + 0, .8))
for m in (53, 57, 62): add('wet', 103, choir(m, 7, .55))
# the puzzles: a clock, a heart, and the tune getting quicker
beat = .5
for i in range(int((136.4 - 109) / beat)):
    a = 109 + i * beat; k = i / 54
    if not 112 < a < 119: add('fx', a, tick(.55 + .5 * k), pan=.35 * (-1) ** i)
    if i % 4 == 0: add('music', a, heart(.35 + .45 * k))
    if a >= 119 and i % 2 == 0: add('music', a, thud(.25 + .35 * k))
    if a >= 119: add('wet', a, piano([50, 57, 62, 65, 50, 58, 62, 67][i % 8], .55 + .3 * k, 1.6)); add('wet', a + .25, piano([62, 65, 69, 65, 62, 67, 70, 67][i % 8], .4 + .3 * k, 1.4))
add('music', 109, drone(D2, 11, .8)); piece('game', 111.8, 'music-tour', 204, 7.6, .28, .6, .6); add('music', 119, boom(.7)); add('music', 119, drone(Bb1, 9, .8)); add('music', 127, drone(C2, 10, .9))
for a, ms in ((119, (50, 58, 65)), (123.5, (50, 57, 65)), (127, (48, 55, 64)), (131.5, (49, 57, 64))):
    for m in ms: add('wet', a, strings(m, 5, .45 + (a - 119) * .02, .6, 1.0, 1500 + (a - 119) * 90))
add('music', 132.2, rise(4.1, .9)); add('fx', 135.2, backwards(1.25, .8))
# the flowers: the same tune in the major, and it stops too soon
for a, ms in ((137.4, (53, 60, 65, 69)), (141.4, (50, 58, 65, 70)), (144.4, (52, 60, 67, 72))):
    for m in ms: add('wet', a, strings(m, 4.6, .7, 1.2, 1.2, 2600)); add('wet', a, choir(m, 4.4, .55, 1.4, 1.2))
for i in range(38): add('wet', 138 + i * .235, glass([77, 81, 84, 89, 88, 84, 81, 79][i % 8] + (12 if i > 22 else 0), .5 + i * .014, 2.6), pan=np.sin(i))
for d, m in ((0, 69), (1.2, 72), (2.4, 77), (3.6, 76), (4.8, 74), (6.0, 77), (7.1, 79)): add('wet', 138.6 + d, piano(m, .9))
add('music', 144.6, rise(2.4, .8)); 
# the dome: the whole tune, everybody
CH = [(147.0, (38, 50, 57, 62, 65)), (151, (34, 46, 53, 62, 65)), (155, (41, 53, 57, 60, 69)), (159, (36, 48, 55, 64, 67)), (163, (38, 50, 57, 65, 74)), (167, (34, 46, 58, 62, 70)), (170, (33, 45, 57, 61, 69))]
for j, (a, ms) in enumerate(CH):
    s = (CH[j + 1][0] if j + 1 < len(CH) else 173.2) - a + 1.6; g = [.45, .6, .8, 1., 1.2, .8, .7][j]
    for i, m in enumerate(ms): add('wet', a, strings(m, s, g * (.9 if i else 1.2), .9, 1.6, 1300 + 900 * g * 1.6)); 
    for m in ms[2:]: add('wet', a, choir(m, s, g * .85, 1.0, 1.6))
    if j >= 1: add('music', a, boom(.35 + .5 * g))
for k, (o, up) in enumerate(((148, 0), (161, 12))):
    for d, m in MOTIF[:7]: add('wet', o + d * .92, piano(m + up, 1.0))
for a in np.arange(155, 164, .5): add('music', a, thud(.2 + .055 * (a - 155)))
add('music', 157, rise(6.9, 1.2)); add('music', 164.0, boom(1.5, 28, 7)); add('fxwet', 164.0, bell(38, 1.1, 8))
for i in range(60): u = i / 60; add('fxwet', 157.2 + 6.8 * u, glass(86 + int(rng.integers(0, 5)) * 2 + int(u * 12), .10 + .35 * u, 2.4), pan=float(rng.uniform(-1, 1)))
for i in range(26): add('fxwet', 164 + i * .05 * (1 + i * .1), glass(98 + int(rng.integers(0, 12)), .3 * np.exp(-i * .1), 2.), pan=float(rng.uniform(-1, 1)))
add('fx', 171.9, backwards(1.15, .9)); add('music', 173.0, boom(1.3, 30, 6))
for m in (38, 45, 50, 57, 62): add('wet', 173, strings(m, 5.8, .8, .03, 4, 2200)); add('wet', 173, choir(m + 12, 5.6, .4, .3, 4))
for d, m in ((1.6, 69), (2.5, 72), (3.4, 74), (4.6, 62)): add('wet', 173 + d, piano(m, .7))
# ------------------------------------------------ sounds of the places
for i in range(15): add('fxwet', .8 + i * .68, cut(noise(.3), 1400) * np.exp(-t_(.3) * 22), .10 * (1 - i / 22), pan=-.2 * (-1) ** i)   # steps in snow
def caw(v): t = t_(.42); f = 430 + 190 * np.sin(np.pi * t / .42) - 160 * t; x = np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + .06 * rng.standard_normal(len(t)).cumsum() / np.sqrt(np.arange(1, len(t) + 1)))) / FS)); return sosfilt(butter(2, [800, 2600], 'bandpass', fs=FS, output='sos'), x + .8 * rng.standard_normal(len(t))) * env(len(t), .03, .16) * v
for a, p in ((46.7, -.5), (47.25, -.3), (48.2, .6), (48.7, .5), (50.8, -.7), (51.4, .7), (25.2, .8)): add('fxwet', a, caw(.34), pan=p)
def creak(s, f0, v): t = t_(s); f = f0 * (1 + .25 * np.sin(2 * np.pi * .8 * t) + .1 * np.sin(2 * np.pi * 2.3 * t)); g = (np.cumsum(f) / FS % 1 < .06).astype(float); return sosfilt(butter(2, [300, 1800], 'bandpass', fs=FS, output='sos'), g) * env(len(t), .15, .3) * v
for a, f, v in ((31.2, 38, .8), (34.0, 52, .6), (39.4, 24, 1.), (42.0, 28, .9), (54.0, 46, .6), (57.6, 40, .6), (49.7, 60, .7)): add('fxwet', a, creak(1.3, f, v), pan=float(rng.uniform(-.6, .6)))
# the train: heard first, the engine passes the camera at 67.5 s, its coaches after it
tr = np.arange(int(8.6 * FS)) / FS; near = 1 / (1 + ((tr - 6.2) / np.where(tr < 6.2, 1.35, 3.)) ** 2); body = cut(noise(8.6), 260) * 1.5; x = body * (.12 + near); chuff = (np.maximum(0, np.sin(2 * np.pi * 2.6 * tr)) ** 3); x += cut(cut(noise(8.6), 2600), 300, 'highpass') * chuff * (.06 + .55 * near)
for a in np.arange(.2, 8.3, .405):
    for off in (0, .12): i = int((a + off) * FS); c = cut(noise(.12), 3200) * np.exp(-t_(.12) * 48); k = near[i] if i < len(near) else 0; x[i:i + len(c)] += c[:len(x) - i] * (.08 + 1.1 * k)
pan = np.clip((tr - 6.2) / 2.2, -1, 1); x = x * env(len(x), .8, .9); add('fx', 61.3, np.stack([x * np.sqrt((1 + pan * .8) / 2), x * np.sqrt((1 - pan * .8) / 2)], 1) * 1.3, .55)
def whistle(s): t = t_(s); w = 1 + .006 * np.sin(2 * np.pi * 5.5 * t); return sum(np.sin(2 * np.pi * np.cumsum(f * w * (1 - .05 * np.exp(-t * 9))) / FS) for f in (587, 698, 831)) * .12 * env(len(t), .12, .7) + cut(noise(s), 3000, 'highpass') * .015 * env(len(t), .1, .6)
add('fxwet', 62.2, whistle(1.7), .8, .5); add('fxwet', 67.6, whistle(1.2) , .35, -.7)
# water, and what comes out of it
def water(s): x = cut(cut(noise(s), 1500), 200, 'highpass'); t = t_(s); return x * (.5 + .5 * np.sin(2 * np.pi * .43 * t) * np.sin(2 * np.pi * .19 * t + 1)) * env(len(t), 1, 1)
add('fx', 68.8, water(14.4), .16); spl = cut(noise(3.2), 3800) * np.exp(-t_(3.2) * 1.6) * env(int(3.2 * FS), .12, .5); add('fxwet', 77.02, spl, .6); add('fxwet', 78.0, spl[::1], .45, .3); add('fxwet', 79.8, water(3.2), .35)
g = t_(4.6); growl = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(46 - 12 * g / 4.6 + 5 * np.sin(2 * np.pi * 3.1 * g)) / FS)) * (1 + .7 * np.sin(2 * np.pi * 21 * g)); add('fxwet', 77.1, cut(growl, 420) * env(len(g), .5, 2.2), .42)
fire = cut(noise(5), 900) * .06; 
for a in rng.uniform(0, 4.9, 60): i = int(a * FS); c = cut(noise(.03), 1500, 'highpass') * np.exp(-t_(.03) * 160); fire[i:i + len(c)] += c[:len(fire) - i] * rng.uniform(.1, .6)
add('fx', 88, fire * env(len(fire), .05, .1), .6)
for a in np.arange(98.13, 102.9, .656): add('fx', a, thud(.4)); add('fx', a + .02, cut(noise(.3), 1200) * np.exp(-t_(.3) * 18), .14)   # his feet
add('fxwet', 119.5, water(2.1), .45); add('fxwet', 121.42, thud(.35)); add('fxwet', 121.45, creak(.5, 64, .4))   # the boat goes over, and bumps the landing
for a in (123.83, 125.71, 126.29): add('fxwet', a, glass(79, .55, 1.5))   # pills land in a pan
add('fxwet', 124.4, creak(1.4, 70, .45))   # and the scales tip
for k in range(11): add('fx', 127.40 + k * .3785, cut(noise(.09), 2100) * np.exp(-t_(.09) * 60), .5); add('fxwet', 127.42 + k * .3785, glass(88 + (k * 5) % 12, .28, .8))
add('fx', 131.6, cut(noise(4.8), 1100) * .1 * env(int(4.8 * FS), .4, .5) * (.6 + .4 * np.sin(2 * np.pi * 1.5 * t_(4.8))))   # curtains brushed past
for a in np.arange(131.8, 136.2, .36): add('fxwet', a, thud(.18))
# ------------------------------------------------ voices
L = json.load(open(f'{D}/lines.json')); tells = [l for l in L]
import glob
nt = len(glob.glob(f'{D}/tell*.wav')); quiet = np.ones(N, np.float32)
def duck(a, b, k): i, j = max(0, int((a - .25) * FS)), min(N, int((b + .35) * FS)); e = np.full(j - i, k); r = int(.25 * FS); e[:r] = np.linspace(1, k, r); e[-r:] = np.linspace(k, 1, r); quiet[i:j] = np.minimum(quiet[i:j], e)
for i in range(nt):
    a, s, _ = L[i]; x = load(f'tell{i:02d}'); big = i >= nt - 3; add('voice', a, x, .8); add('voicewet', a, x, .5 if big else .32); duck(a, a + s, .55)
for i in range(len(L) - nt):
    a, s, _ = L[nt + i]; x = load(f'whisper{i}') * 1.3; h = hall(3.0)[:, 0]; w = fftconvolve(x[::-1], h)[::-1]; p = -.6 * (-1) ** i; add('voice', a, x, .5, p); w = w / np.abs(w).max() * .7; add('voice', a + s - len(w) / FS, w, .5, p); duck(a, a + s, .7)
x = load('beast'); x = x[:int(5.25 * FS)] * env(int(5.25 * FS), .01, .1); add('voice', 103.375, x / np.abs(x).max(), .8); add('voicewet', 103.375, x / np.abs(x).max(), .16); duck(104, 108.6, .5)
x = load('vesper-murder'); add('voice', 112.22, x / np.abs(x).max(), .7); add('voicewet', 112.22, x / np.abs(x).max(), .2); duck(112.4, 115, .5)
x = load('vesper-cackle'); add('voice', 115.53, x / np.abs(x).max(), .6); add('voicewet', 115.53, x / np.abs(x).max(), .3); duck(115.6, 118.5, .6)
# ------------------------------------------------ all together
H = hall(4.2); big = hall(6., 3600); back = sub['music'] * 1.05 + sub['wet'] * .62 + room(sub['wet'], H) * .5 + sub['game'] * .8 + sub['fx'] + sub['fxwet'] * .7 + room(sub['fxwet'], H) * .45; 
for a, s, _ in L + [[103.9, 4.6, ''], [112.4, 2.4, ''], [115.8, 2.6, '']]:   # every word has to stand clear of the music
    i, j = int(a * FS), int((a + s) * FS); need = np.sqrt((sub['voice'][i:j].mean(1) ** 2).mean()) / (np.sqrt(((back[i:j] * quiet[i:j, None]).mean(1) ** 2).mean()) + 1e-9) / 10 ** (6 / 20); duck(a, a + s, max(.2, min(1, quiet[(i + j) // 2] * need)))
mix = back * quiet[:, None] + sub['voice'] + room(sub['voicewet'], big) * .42
mix = sosfiltfilt(butter(2, 26, 'highpass', fs=FS, output='sos'), mix, axis=0); pk = np.percentile(np.abs(mix), 99.95); mix = np.tanh(mix / pk * .95) / np.tanh(1.) * .89; f = np.ones(N); a = int(.4 * FS); f[:a] = np.linspace(0, 1, a); a = int(1.6 * FS); f[-a:] = np.linspace(1, 0, a) ** 1.4; mix *= f[:, None]; mix *= min(1, .89 / np.abs(mix).max()); sf.write(OUT, mix.astype(np.float32), FS, subtype='PCM_24')
vo = sub['voice'].mean(1); rest = (back * quiet[:, None]).mean(1); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('under each line (voice less everything else, dB):', [(l[2][:18], round(db(vo[int(l[0] * FS):int((l[0] + l[1]) * FS)]) - db(rest[int(l[0] * FS):int((l[0] + l[1]) * FS)]), 1)) for l in L]); print('loudness every 6 s:', [round(db(mix[i:i + 6 * FS].mean(1))) for i in range(0, N, 6 * FS)])
