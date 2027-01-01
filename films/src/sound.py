"""The films' sound: the finished music and voices with everything that can be heard happening laid under them, second by
second of the film. sound.py <triumph|failure>  ->  work/<film>-sound.wav (48 kHz, 24 bit)"""
import sys, os, json, subprocess; import numpy as np; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import kit, where, bpy
from scipy.signal import butter, sosfilt, fftconvolve
import soundfile as sf
FS = 48000; rng = np.random.default_rng(11); FILM = sys.argv[1]; LONG = dict(triumph=290, failure=48)[FILM]; N = LONG * FS; SND = f'{where.WORK}/snd2'
music, voice, fx, laugh = (np.zeros((N, 2), np.float32) for _ in range(4))
def add(bus, at, x, gain=1., pan=0.):
    x = np.asarray(x, np.float32); x = x if x.ndim == 2 else np.stack([x * np.sqrt((1 - pan) / 2) * 1.414, x * np.sqrt((1 + pan) / 2) * 1.414], 1); i = int(at * FS); j = max(0, -i); n = min(len(x) - j, N - i - j)
    if n > 0: bus[i + j:i + j + n] += x[j:j + n] * gain
def cut(x, f, kind='lowpass', order=2): return sosfilt(butter(order, f, kind, fs=FS, output='sos'), x, axis=0)
t_ = lambda s: np.arange(int(s * FS)) / FS
noise = lambda s: rng.standard_normal(int(s * FS))
def shape(s, pts): return np.interp(t_(s), [p[0] for p in pts], [p[1] for p in pts])
def load(n):
    x, r = sf.read(f'{SND}/{n}.wav', always_2d=True)
    if r != FS: import scipy.signal as g; x = g.resample_poly(x, FS, r, axis=0)
    return np.repeat(x, 2, 1) if x.shape[1] == 1 else x
def boom(f=30, s=5., k=1.): t = t_(s); return (np.sin(2 * np.pi * np.cumsum(f * (1 + 2.2 * np.exp(-t * 11))) / FS) * np.exp(-t * 3.2 / s * 1.4) + cut(noise(s), 160) * np.exp(-t * 5) * 1.6) * k * .7
def rumble(s, pts, dark=95): x = cut(cut(np.stack([noise(s), noise(s)], 1), dark, order=2), 22, 'highpass'); x /= x.std() + 1e-9; w = 1 + .35 * np.sin(t_(s) * 5.1) * np.sin(t_(s) * 2.3 + 1); return x * (shape(s, pts) * w)[:, None] * .22
def stones(s, many, pts, low=180, high=2600, big=.05):
    """Falling stone: hundreds of small knocks, each a short burst at its own pitch, thick where `pts` is high."""
    out = np.zeros((int((s + .4) * FS), 2), np.float32); w = np.maximum(shape(s, pts), 1e-6); at = rng.choice(len(w), many, p=w / w.sum())
    for i in at:
        heavy = rng.random() < big; f = np.exp(rng.uniform(np.log(low), np.log(high))) * (.35 if heavy else 1); d = rng.uniform(.012, .05) * (4 if heavy else 1); n = int(d * 5 * FS); q = np.arange(n) / FS; x = (np.sin(2 * np.pi * f * q + rng.uniform(0, 6)) * .5 + rng.standard_normal(n) * .5) * np.exp(-q / d) * rng.exponential(.5) * (2.2 if heavy else 1); p = rng.uniform(-.8, .8); m = min(n, len(out) - i); out[i:i + m, 0] += x[:m] * np.sqrt((1 - p) / 2); out[i:i + m, 1] += x[:m] * np.sqrt((1 + p) / 2)
    return cut(out, 5200) * .5
def hiss(s, pts, a=300, b=3500): x = cut(cut(np.stack([noise(s), noise(s)], 1), b), a, 'highpass'); return x * shape(s, pts)[:, None] * .12
def shards(n=70, s=1.6):
    """Glass: bright ringing splinters."""
    out = np.zeros((int((s + 1.) * FS), 2)); q = t_(.12); out[:len(q)] += (cut(noise(.12), 2500, 'highpass') * np.exp(-q * 45))[:, None] * .8
    for _ in range(n): i = int(min(rng.exponential(.28), s) * FS); f = rng.uniform(2200, 9500); d = rng.uniform(.02, .16); m = int(d * 4 * FS); q = np.arange(m) / FS; x = sum(np.sin(2 * np.pi * f * r * q) * a for r, a in ((1, 1), (1.47, .6), (2.09, .3))) * np.exp(-q / d) * rng.exponential(.10); p = rng.uniform(-.9, .9); m = min(m, len(out) - i); out[i:i + m] += x[:m, None] * [np.sqrt((1 - p) / 2), np.sqrt((1 + p) / 2)]
    return out
def liquid(s, pts, thick=1., rate=60):
    """Heavy liquid: a low wash with bubbles that rise in pitch as they close."""
    w = shape(s, pts); x = cut(cut(np.stack([noise(s), noise(s)], 1), 620 / thick), 90, 'highpass'); x *= (w * (1 + .5 * np.sin(t_(s) * 7.7) * np.sin(t_(s) * 3.1)))[:, None] * .5; many = int(s * rate); at = rng.choice(len(w), many, p=(w + 1e-6) / (w + 1e-6).sum())
    for i in at: d = rng.uniform(.02, .09) * thick; m = min(int(d * 3 * FS), len(x) - i); q = np.arange(m) / FS; f = rng.uniform(140, 900) / thick; b = np.sin(2 * np.pi * np.cumsum(f * (1 + q / d * .55)) / FS) * np.exp(-q / d) * np.minimum(q / .003, 1) * rng.exponential(.10); p = rng.uniform(-.7, .7); x[i:i + m] += b[:, None] * [np.sqrt((1 - p) / 2), np.sqrt((1 + p) / 2)]
    return x
def fire(s, pts, roar=1.):
    w = shape(s, pts); x = cut(np.stack([noise(s), noise(s)], 1), 420) * .55 * roar + cut(np.stack([noise(s), noise(s)], 1), 1500, 'highpass') * .028; g = cut(rng.standard_normal(len(w)), 5) ; g = 1 + .5 * g / (g.std() + 1e-9); x *= (w * np.clip(g, .2, 2.4))[:, None] * .5; k = stones(s, int(s * 28), pts, 900, 6000, .02)[:len(w)]; return x + k * .5
def whoosh(s=1.6, k=1.): q = t_(s); e = np.sin(np.pi * np.clip(q / s, 0, 1)) ** 2; return cut(noise(s), 700) * e * k * .8 + cut(cut(noise(s), 2600), 700, 'highpass') * e ** 3 * k * .25
def bell_shimmer(s=3.6): q = t_(s); x = sum(np.sin(2 * np.pi * f * q + rng.uniform(0, 6)) * np.exp(-((q - c) / .5) ** 2) * a for f, c, a in zip(rng.uniform(1800, 6400, 46), rng.uniform(.3, 2.6, 46), rng.uniform(.01, .05, 46))); return x
def hall(sec, dark):
    q = t_(sec); return np.stack([cut(rng.standard_normal(len(q)), dark) * np.exp(-q * 6.5 / sec) for _ in range(2)], 1)
def room(x, h, k): h = h / np.sqrt((h ** 2).sum(0)).mean(); return x + np.stack([fftconvolve(x[:, c], h[:, c])[:len(x)] for c in (0, 1)], 1).astype(np.float32) * k
def duck(bus, a, b, k):
    i, j = max(0, int((a - .4) * FS)), min(N, int((b + .7) * FS)); n = j - i; r, q = int(.4 * FS), int(.7 * FS); e = np.full(n, k, np.float32); e[:r] = np.linspace(1, k, r); e[n - q:] = np.linspace(k, 1, q); bus[i:j] *= e[:, None]
def say(name, at, gain): x = load(name); add(voice, at, x, gain); return at, at + len(x) / FS
def triumph():
    import newent as W, giant as H, triumph as T; add(music, 0, load('triumph'), 1.); inside = np.zeros((N, 2), np.float32)
    for i in range(7): add(inside, i * 5 + .5, bell_shimmer(), 1.1, (i % 3 - 1) * .3); add(inside, i * 5 + .4, rumble(4, [(0, 0), (1, .25), (4, 0)], 140), .6)
    add(inside, 35, rumble(12, [(0, 0), (6, .25), (12, 1.)]), .8)
    for i in range(7): add(inside, T.BREAK + i % 3 / 24, shards(), .5, math_pan(i))
    add(inside, T.BREAK, liquid(13, [(0, 0), (.3, 1), (4, .8), (6, .45), (10, .3), (13, .5)], 1.2), .8); add(inside, T.RISE - .6, liquid(20.6, [(0, 0), (.6, 1), (1.6, 1.5), (19, 1.3), (20.6, .8)], 1.9, 90), 1.); add(inside, T.RISE - .2, boom(28, 6), .7); add(inside, 61.6, boom(36, 4), .5); add(inside, 57, rumble(23, [(0, .1), (3, 1.2), (6, 1.), (23, 1.)]), .9)
    fx[:] += room(inside, hall(2.8, 3800), .55); out = np.zeros((N, 2), np.float32)
    add(out, 80, rumble(18, [(0, .15), (10.5, .4), (12.2, 2.2), (14, 1.6), (18, .5)]), 1.); add(out, 91.3, stones(2, 260, [(0, .2), (2, 1)]), .7); add(out, 92.0, boom(26, 7), 1.1); add(out, 92.2, stones(5.5, 1500, [(0, .4), (1, 1), (3, .5), (5.5, .05)], 90, 1800, .12), 1.); add(out, 98, fire(10, [(0, .3), (10, .5)], 1.2), .5)
    for t, x, y, r in W.TOPPLE: add(out, t, stones(2.6, 420, [(0, 1), (2.6, .05)], 120, 2200, .1), .8, float(np.clip(x / 40, -.8, .8)))
    for t, k in ((110, .5), (112, .55), (116, 1.), (118.6, .6), (122, .9), (124.5, .6), (126, .9), (129, .6)): add(out, t, boom(33, 3, k), .8); add(out, t, stones(1.6, 120, [(0, 1), (1.6, .05)], 90, 1500, .12), .6 * k)
    add(out, 108, fire(44, [(0, .5), (12, .4), (44, .15)], 1.2), .35); say('roar', 141.1, .95); add(out, 141.9, rumble(6, [(0, 0), (.2, 1.6), (4, .8), (6, 0)]), .9)
    add(out, H.BURN, fire(72, [(0, 0), (1.6, .3), (9, .6), (17.5, 1.), (30, 1.2), (68, 1.4), (72, 0)], 1.2), 1.6); add(out, H.BURN + 1.2, whoosh(2.2), .5); add(out, H.LAUGH - 3, whoosh(3.2, 1.2), .6)
    for t, side in H.releases(): add(out, t - .7, whoosh(1.7), .6, -.3 if side == 'R' else .3)
    for t, x, y, r in W.HITS:
        far = np.hypot(x - 100, y + 100) / 150; k = min(1.15, r / 14) / max(.8, far); add(out, t, boom(34 + rng.uniform(-6, 6), 4.5), .62 * k, float(np.clip(x / 160, -.7, .7))); add(out, t, hiss(1.8, [(0, 2.5), (.15, 1.4), (1.8, 0)], 120, 2600), .9 * k); add(out, t + .1, stones(2.6, 200, [(0, 1), (2.6, .05)], 120, 2400, .08), .55 * k)
    add(out, 193.6, stones(4, 700, [(0, .3), (1.4, 1), (4, .05)], 80, 1500, .15), .9); laugh[:] += laughing(152.5, 284.) * .42
    e = np.ones(N, np.float32); i, j = int(221.5 * FS), int(224.4 * FS); e[i:j] = np.linspace(1, 0, j - i) ** 1.6; e[j:] = 0; out *= e[:, None]; fx[:] += room(out, hall(4.2, 2200), .4)
    A = say('announcement', 225.6, 1.45); add(fx, 237, room(fire(48, [(0, .12), (24, .05), (48, 0)], .8), hall(2, 1500), .3), .3); add(fx, 237, rumble(52, [(0, .2), (30, .3), (44, .5), (48.5, 0), (52, 0)], 70), .5); S = say('story', 237.4, 1.55)
    duck(music, 152.5, 222., .75); duck(music, 223., 283., 1.); duck(fx, 152.5, 222., .6)   # narration first, then his laughter, then the music
    for a, b in (A, S): duck(music, a, b, .8); duck(laugh, a, b, .30); duck(fx, a, b, .6)
    duck(music, 141.2, 146.4, .7)
def laughing(a, b, holes=()):
    """One long laugh, a to b: his three, each time a little deeper, slower or nearer, one running into the next (Danny, 1 January 2027)."""
    import scipy.signal as g; out = np.zeros((N, 2), np.float32); t, k, r = a, 0, np.random.default_rng(1674); three = [load(f'laugh-{i}') for i in (1, 2, 3)]
    while t < b - 1.5:
        x = three[(0, 2, 1, 2, 0, 1)[k % 6]]; low = r.uniform(1.0, 1.16); x = g.resample_poly(x, int(100 * low), 100, axis=0); w = min(len(x), int(.35 * FS)); x = x.copy(); x[:w] *= np.linspace(0, 1, w)[:, None]; w = min(len(x), int(.9 * FS)); x[-w:] *= np.linspace(1, 0, w)[:, None]; add(out, t, x, r.uniform(.85, 1.)); t += len(x) / FS - 1.1 + r.uniform(0, .5); k += 1
    e = np.ones(N, np.float32); i, j = int((b - 3.) * FS), int(b * FS); e[i:j] = np.linspace(1, 0, j - i) ** 1.5; e[j:] = 0; return room(out * e[:, None], hall(5.5, 1700), .5)
math_pan = lambda i: float(np.sin(i * 2 * np.pi / 7)) * .8
def failure():
    import failure as T; add(music, 0, load('failure'), 1.); out = np.zeros((N, 2), np.float32)
    for i, (n, a, b) in enumerate(T.ORDER[:7]): at = a + (.9 if i < 2 else .45); add(out, at - .3, stones(1., 60, [(0, .3), (1, 1)], 500, 4000, 0), .6); add(out, at, stones(2.4, 900, [(0, .5), (.8, 1), (2.4, .05)], 150, 3000, .06), .95); add(out, at + .7, boom(38, 2.5, .7), .7); add(out, at + .2, hiss(2.4, [(0, 0), (.8, .8), (2.4, 0)], 500, 5000), .8)
    add(out, 14, rumble(20, [(0, 0), (2.5, .9), (7.5, 1.4), (13, 2.3), (19.6, 2.4), (20, 0)]), 1.)
    for t, k in ((16, .7), (18, .6), (20, .8), (21.6, 1.), (23.5, .9), (25.5, 1.2), (27.5, 1.1), (29.5, 1.2), (31.5, 1.3)): add(out, t, boom(27, 5, k), .9)
    add(out, 16, stones(18, 4200, [(0, .02), (5, .05), (5.6, .5), (11, 1), (15, 1), (18, .5)], 80, 2200, .10), 1.05); fx[:] += room(out, hall(3.4, 3000), .5); i = int(34.0 * FS); fx[i - 480:i] *= np.linspace(1, 0, 480)[:, None]; fx[i:] = 0; say('failed', 36.8, 1.5)
def loud(x):
    import tempfile; f = tempfile.mktemp('.wav'); sf.write(f, x, FS, 'FLOAT'); r = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; os.remove(f); g = lambda k: float(r[r.rindex(k):].split(':')[1].split()[0]); return g('I:'), g('Peak:')
if __name__ == '__main__':
    globals()[FILM](); print('music', loud(music), 'fx', loud(fx), 'voices', loud(voice)); m = music * .85 + fx * dict(triumph=.29, failure=.17)[FILM] + voice + laugh; m = cut(m, 24, 'highpass'); k = 10 ** ((-15.5 - loud(m)[0]) / 20); m *= k; c = .80; a = np.abs(m); over = a > c; m[over] = np.sign(m[over]) * (c + (.93 - c) * np.tanh((a[over] - c) / (.93 - c))); print('mix', loud(m), 'peaks softened', round(float(over.mean()) * 100, 3), '%'); sf.write(f'{where.WORK}/{FILM}-sound.wav', m, FS, 'PCM_24')
    for i in range(0, LONG, 5 if FILM == 'triumph' else 2): q = slice(i * FS, (i + (5 if FILM == 'triumph' else 2)) * FS); db = lambda x: round(20 * np.log10(np.sqrt((x[q] ** 2).mean()) + 1e-6), 1); print(i, 'music', db(music), 'fx', db(fx), 'voice', db(voice), 'laugh', db(laugh), 'mix', db(m))
