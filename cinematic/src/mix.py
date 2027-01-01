"""The film's whole soundtrack: mix.py <folder with music.wav, kneel.wav, line00.wav... and lines.json> <file to write>.
Everything but the music and the voices is made here from nothing, and every time comes from times.py."""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
from times import LENGTH, SAID, KNEEL, SHOTS
FS = 48000; N = int(FS * LENGTH); D, OUT = sys.argv[1:3]; rng = np.random.default_rng(1027); at = {n[:2]: a for n, a, b in SHOTS}
sub = {k: np.zeros((N, 2), np.float32) for k in ('fx', 'wet', 'voice', 'vwet')}
t_ = lambda s: np.arange(int(s * FS)) / FS; noise = lambda s: rng.standard_normal(int(s * FS))
def add(bus, when, x, gain=1., pan=0.):
    i = int(when * FS); x = np.asarray(x, np.float32)
    if x.ndim == 1: p = np.broadcast_to(np.clip(pan, -1, 1), len(x)); x = np.stack([x * np.sqrt((1 - p) / 2), x * np.sqrt((1 + p) / 2)], 1) * 1.414
    n = min(len(x), N - i)
    if n > 0: sub[bus][i:i + n] += x[:n] * gain
def cut(x, f, kind='lowpass', order=2): return sosfilt(butter(order, f, kind, fs=FS, output='sos'), x, axis=0)
def band(x, a, b, o=2): return cut(cut(x, b, order=o), a, 'highpass', o)
def env(n, a, r): e = np.ones(n); a, r = min(n, int(a * FS)), min(n, int(r * FS)); e[:a] *= np.linspace(0, 1, a) ** 1.3; e[n - r:] *= np.linspace(1, 0, r) ** 1.6; return e
def norm(x): return x / (np.abs(x).max() + 1e-9)
def slow(s, f, seed=0): n = max(4, int(s * f) + 3); return np.interp(np.linspace(0, n - 1, int(s * FS)), np.arange(n), np.random.default_rng(seed).uniform(0, 1, n))
def hall(sec, dark=5200): n = int(sec * FS); h = rng.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]; h = cut(cut(h, dark), 160, 'highpass'); h[:int(.012 * FS)] = 0; return h / np.sqrt((h ** 2).sum(0))
def room(x, h): return np.stack([fftconvolve(x[:, c], h[:, c])[:N] for c in (0, 1)], 1).astype(np.float32)
def load(name):
    x, fs = sf.read(f'{D}/{name}.wav', dtype='float32')
    if fs != FS: g = np.gcd(FS, fs); x = resample_poly(x, FS // g, fs // g, axis=0)
    return x
# ------------------------------------------------ sounds
def wind(s, v=1., low=180, high=900, seed=1): return norm(band(noise(s), low, high) * (.25 + slow(s, .7, seed) ** 1.6) + .35 * band(noise(s), 420, 520) * slow(s, .9, seed + 5) ** 3) * v * env(int(s * FS), .5, .6)
def boom(v=1., low=34, s=4.): t = t_(s); return (np.sin(2 * np.pi * np.cumsum(low + 46 * np.exp(-t * 16)) / FS) * np.exp(-t * 1.35) + .25 * cut(noise(s), 220) * np.exp(-t * 6)) * v
def fire(s, v=1., seed=2):
    x = .8 * band(noise(s), 60, 420) * (.5 + .5 * slow(s, 7, seed)) / 1.2; r = np.random.default_rng(seed); y = np.zeros(len(x))
    for _ in range(int(s * 26)): i = int(r.uniform(0, s - .06) * FS); m = int(r.uniform(.002, .02) * FS); y[i:i + m] += r.standard_normal(m) * np.exp(-np.arange(m) / m * 5) * r.uniform(.2, 1) ** 3 * 5
    return norm(x * .6 + band(y, 900, 9000) * .9) * v * env(len(x), .3, .4)
def crowd(s, v=1., seed=3, bright=1.):
    """Many people talking at once: buzzing throats through the shapes of mouths, no words."""
    r = np.random.default_rng(seed); t = t_(s); out = np.zeros((len(t), 2))
    for k in range(15):
        f0 = r.choice([105, 120, 135, 190, 215, 240]) * r.uniform(.92, 1.08); f = f0 * (1 + .18 * (slow(s, 2.6, seed * 50 + k) - .5)); b = 2 * (np.cumsum(f) / FS % 1) - 1; syl = slow(s, 7.5, seed * 90 + k); talk = np.clip(slow(s, .9, seed * 70 + k) * 2.2 - .8, 0, 1); x = 0
        for F, g in ((r.uniform(380, 720), 1.), (r.uniform(1000, 1900), .5 * bright), (r.uniform(2400, 3000), .22 * bright)): x = x + g * band(b, F * .88, F * 1.12, 1)
        x = x * np.clip(syl * 1.7 - .45, 0, 1) * talk; p = r.uniform(-.8, .8); g = r.uniform(.3, 1); out += np.stack([x * (1 - p), x * (1 + p)], 1) * g
    return norm(out) * v * env(len(t), .25, .35)[:, None]
def bell(f, v=1., s=5.): t = t_(s); return sum(a * np.sin(2 * np.pi * f * r * t + r) * np.exp(-t * d) for r, a, d in ((.5, .7, .5), (1, 1, .8), (1.19, .7, 1.1), (1.5, .35, 1.6), (2, .8, 1.5), (2.52, .3, 2.6), (3.01, .3, 3.), (4.1, .18, 4.6), (5.4, .1, 7))) * v * .3 + band(noise(s), 1500, 5000) * np.exp(-t * 60) * v * .15
def bird(v=1., seed=0): r = np.random.default_rng(seed); s = r.uniform(.12, .3); t = t_(s); f = r.uniform(2600, 4200) + 900 * np.sin(2 * np.pi * r.uniform(8, 18) * t) * r.random() - 1200 * t; return np.sin(2 * np.pi * np.cumsum(f) / FS) * env(len(t), .02, .08) * v
def caw(v): t = t_(.42); f = 430 + 190 * np.sin(np.pi * t / .42) - 160 * t; x = 2 * (np.cumsum(f * (1 + .05 * noise(.42)[:len(t)])) / FS % 1) - 1; return norm(band(x, 700, 2600)) * env(len(t), .03, .15) * v
def step(v, snow=True):
    t = t_(.28); x = band(noise(.28), 700 if snow else 200, 5200 if snow else 2400); y = cut(noise(.28), 160) * np.exp(-t * 30) * 2; g = np.exp(-((t - .07) / .05) ** 2) + .6 * np.exp(-((t - .17) / .04) ** 2) if snow else np.exp(-t * 45); return norm(x * g * (.4 + 1.2 * slow(.28, 90, int(rng.integers(1e6)))) + y * .4) * v
def whoosh(s, v=1., lo=120, hi=1200, peak=.55): t = t_(s); u = t / s; g = np.where(u < peak, (u / peak) ** 2.4, np.clip((1 - u) / (1 - peak), 0, 1) ** 1.6); x = noise(s); a, b = cut(x, lo * 2.5), band(x, lo, hi); return norm(a * (1 - g) + b * g * 1.6) * g * v
def crack(v=1., s=1.4, seed=0):
    r = np.random.default_rng(seed); x = np.zeros(int(s * FS)); 
    for k in range(int(40 * s)): i = int(r.random() ** 2.2 * (s - .1) * FS); m = int(r.uniform(.004, .05) * FS); x[i:i + m] += r.standard_normal(m) * np.exp(-np.arange(m) / m * 6) * r.uniform(.2, 1)
    return norm(band(x, 90, 6000) + .8 * cut(x, 200)) * v
def rumble(s, v=1., seed=4): return norm(cut(noise(s), 70, order=3) * (.5 + slow(s, 6, seed)) + .22 * band(noise(s), 90, 340) * slow(s, 11, seed + 1) ** 2) * v * env(int(s * FS), .8, 1.)
def creak(s, f0, v): t = t_(s); f = f0 * (1 + .3 * np.sin(2 * np.pi * .7 * t) + .12 * np.sin(2 * np.pi * 2.1 * t)); g = (np.cumsum(f) / FS % 1 < .05).astype(float); return norm(band(g, 260, 2400)) * (.3 + .7 * slow(s, 5, int(f0))) * env(len(t), .1, .3) * v
def throat(s, f, v, rough=.5, open_=(500, 1100, 2300), seed=0):
    """A great throat: f is the pitch over the time, from a list."""
    t = t_(s); F = np.interp(t, np.linspace(0, s, len(f)), f); j = 1 + rough * .12 * cut(noise(s), 60) / .03 * .02; ph = np.cumsum(F * j) / FS; x = (2 * (ph % 1) - 1) + .8 * (2 * ((ph * .5) % 1) - 1) + rough * .7 * noise(s) * (ph % 1 < .5); return norm(np.tanh(3 * norm(sum(band(x, q * .8, q * 1.25, 1) * g for q, g in zip(open_, (1, .8, .5))) + .5 * cut(x, 260)))) * v * env(len(t), .12, .5)
def shimmer(s, v, seed=0): r = np.random.default_rng(seed); t = t_(s); return norm(sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * slow(s, r.uniform(1, 4), int(f)) ** 2 for f in r.uniform(1800, 7200, 26))) * v * env(len(t), .2 * s, .5 * s)
def glass(f, v, s=4.): t = t_(s); return sum(np.sin(2 * np.pi * f * r * t) * a * np.exp(-t * d) for r, a, d in ((1, 1, 1.), (2.76, .4, 2.), (5.4, .2, 4))) * v
def swell(s, v): return norm(band(noise(s), 500, 6000) * np.linspace(0, 1, int(s * FS)) ** 3.5) * v
def buzz(s, v): t = t_(s); return norm(np.sign(np.sin(2 * np.pi * 100 * t)) * .5 + band(noise(s), 2000, 7000) * .4) * (slow(s, 30, 8) > .42) * v
fx = lambda when, x, g=1., pan=0., wet=.35: (add('fx', when, x, g, pan), add('wet', when, x, g * wet, pan))
# ------------------------------------------------ shot by shot
fx(0, wind(12.8, .30, 160, 700), wet=.1); [fx(a, caw(.13), pan=p, wet=1.) for a, p in ((2.2, -.6), (2.75, -.5), (5.7, .5), (10.4, .7), (13.6, -.2), (16.8, .4))]; fx(at['02'], crowd(5.6, .16, 3), wet=.5); fx(at['02'] + .6, crack(.10, .5, 3)); fx(12.4, wind(6.4, .26, 220, 1200, 4), wet=.1); [fx(12.7 + i * .8, step(.10, False)) for i in range(3)]
fx(at['04'] + .55, boom(.55, 38, 2.6)); fx(at['04'] + .5, crowd(2.0, .10, 5, .5)); fx(at['04'], rumble(2.9, .30))
for i, b in enumerate(np.arange(at['05'], 25.5, .62)): fx(b, boom(.34, 58, .7), wet=.6)  # the drum they walk to
fx(at['05'], fire(4.3, .16, 6)); fx(at['05'], crowd(4.2, .16, 7)); fx(at['06'], fire(5.8, .42, 2)); fx(at['06'], whoosh(1.4, .4, 90, 900, .3)); fx(at['06'], crowd(3.4, .20, 8)); fx(at['07'], shimmer(2.6, .07, 2), wet=1.)
fx(at['08'], fire(10.6, .46, 9)); fx(at['08'] + .35, throat(3.6, [70, 96, 128, 140, 118, 92], .62, .9), wet=.8); fx(at['08'] + .5, throat(3.3, [230, 330, 470, 500, 420, 300], .16, 1.4, (900, 1700, 3000)), pan=.2, wet=1.); fx(at['08'] + 1., crowd(3., .20, 12, 1.5))
fx(at['09'], rumble(6.6, .75)); [fx(at['09'] + a, crack(.5, 1.2, i), pan=p) for i, (a, p) in enumerate(((.05, -.4), (.5, .5), (1.1, -.6), (1.7, .3), (2.5, 0), (3.4, -.3)))]; fx(at['09'] + 1.4, throat(4.0, [130, 124, 100, 74, 52, 40], .42, .9)[::1] * np.linspace(1, .15, int(4. * FS)), wet=1.4); fx(at['09'] + 1.2, whoosh(3.6, .40, 60, 500, .3)); fx(at['09'] + 5.0, boom(.8, 30, 3.4), wet=.8)
fx(at['10'], wind(8.5, .14, 300, 1500, 11), wet=.2); r = np.random.default_rng(5)
for k in range(46): a = at['10'] + .9 + 6. * r.random() ** .8; fx(a, norm(band(noise(.09), 500 * r.uniform(.6, 2.4), 5200)) * np.exp(-t_(.09) * r.uniform(40, 90)), r.uniform(.04, .13), r.uniform(-.8, .8), .8)  # hammers
[fx(at['10'] + a, whoosh(1.3, .13, 200, 2200), pan=p) for a, p in ((1.2, -.4), (2.2, .4), (3.1, -.3), (4., .5), (4.9, 0.), (5.7, -.5))]
[fx(at['11'] + a, bell(f, .62, 5.), pan=p, wet=.8) for a, f, p in ((.0, 392, -.2), (.42, 349.2, .25), (.78, 392, -.2), (1.2, 349.2, .25), (2.3, 392, -.4), (3.2, 349.2, .4))]
fx(at['12'], crowd(6.1, .34, 21)); [fx(at['12'] + a, bird(.05, i)) for i, a in enumerate((.3, .9, 1.3, 2.6, 3.9, 5.2))]; fx(at['13'], crowd(1.2, .05, 22)); [fx(at['13'] + a, step(.13, False), pan=p) for a, p in ((.1, -.2), (.34, .2), (.80, -.2), (1.12, .2), (1.52, -.2), (1.88, .2), (2.22, -.2), (2.66, .2), (2.95, -.2))]; fx(at['13'] + .8, bell(262, .18, 4.), pan=.6, wet=1.5)
fx(at['14'], crowd(5.6, .34, 23, 1.2)); [fx(at['14'] + a, bird(.06, 9 + i), pan=(-1) ** i * .6) for i, a in enumerate((.2, .5, 1.2, 1.35, 2.1, 2.6))]; fx(at['15'], rumble(3.2, .30, 31)); fx(at['15'], whoosh(3., .16, 100, 500, .6)); fx(at['15'] + 2.2, whoosh(.9, .3, 80, 700, .9))
fx(at['16'], crowd(1.5, .20, 24)); [fx(at['16'] + a, buzz(s, .10), wet=.3) for a, s in ((.9, .25), (1.35, .3), (1.85, .45))]; fx(at['16'] + 2.25, boom(.75, 36, 3.)); fx(at['16'] + .8, wind(8., .42, 200, 1100, 14), wet=.2)
fx(at['17'] + .3, swell(3.8, .16), wet=.5); [fx(at['17'] + a, creak(1.4, f, .16), pan=p) for a, f, p in ((.6, 38, -.5), (1.5, 52, .4), (2.3, 31, 0), (3.3, 45, .5))]; [fx(at['17'] + a, crack(.18, .8, 40 + i), pan=p) for i, (a, p) in enumerate(((1.2, .5), (2.1, -.5), (3.1, .2), (3.9, -.2)))]
for i in range(5): fx(at['18'] + .15 + i / 1.75, whoosh(.55, .22 + .10 * i, 70, 600, .5), pan=.6 - .3 * i)  # wings
fx(at['18'], wind(6., .24, 200, 900, 17)); fx(at['19'] + .85, boom(.95, 40, 2.2)); fx(at['19'] + .85, crack(.40, .7, 61)); fx(at['19'] + 1.35, throat(1.7, [150, 260, 330, 300, 210], .50, 1.2, (700, 1500, 2700)), wet=.9)
fx(at['20'], wind(3., .20, 160, 700, 18)); [fx(at['20'] + a, creak(s, f, .30), pan=p, wet=.6) for a, s, f, p in ((.2, 1.6, 27, -.2), (.8, 1.7, 40, .3), (1.5, 1.2, 22, 0))]; fx(at['20'] + 1.4, throat(1.5, [62, 78, 70, 58], .22, .9, (420, 900, 1800)), wet=1.)
fx(at['21'], crowd(6.2, .26, 26) * np.clip(1.15 - np.linspace(0, 1.3, int(6.2 * FS)), 0, 1)[:, None]); [fx(at['21'] + a, whoosh(1.1, .15, 700, 6000, .25), pan=r.uniform(-.7, .7), wet=.9) for a in np.linspace(.9, 4.9, 12)]
t = t_(6.2); org = sum(np.sin(2 * np.pi * np.interp(t, np.arange(20) * .36, np.repeat([0, 4, 7, 4, 2, 5, 9, 5, 4, 7], 2)[:20], ) * 0 + 2 * np.pi * 523.25 * 2 ** (np.array([0, 4, 7, 12, 7, 4, 2, 5, 9, 12, 9, 5, 4, 7, 11, 7, 5, 4])[np.minimum((t / .36).astype(int), 17)] / 12) * h * t) * g for h, g in ((1, 1.), (2, .4), (3, .2))); fx(at['21'], band(org, 400, 3000) * env(len(t), .4, 2.4) * (1 - .3 * slow(6.2, 6, 3)), .022, .3, 1.8)  # a fairground organ, far away
fx(at['22'], wind(7., .42, 180, 900, 19), wet=.15); fx(at['22'] + .9, creak(1.6, 34, .07), pan=.6, wet=1.); fx(at['23'], rumble(2.7, .7, 33) * np.clip(t_(2.7) - .7, .15, 1)); fx(at['23'] + 1.2, boom(1.05, 28, 4.), wet=.8)
fx(at['24'], wind(4.6, .20, 200, 1000, 20)); [fx(at['24'] + .1 + i * .56, step(.36), pan=(-.12, .12)[i % 2], wet=.15) for i in range(8)]
fx(at['25'] - .35, swell(.4, .15)); [fx(at[k], whoosh(.32, .20, 200, 3000, .3), pan=(-1) ** i * .3) for i, k in enumerate(('25', '26', '27', '28', '29', '30', '31', '32'))]; fx(at['25'], shimmer(1.2, .05, 5)); fx(at['26'], norm(band(noise(1.), 300, 2200) * slow(1., 9, 6)) * env(FS, .1, .2), .12); fx(at['27'] + .2, glass(1900, .06, 1.)); fx(at['28'] + .25, glass(1500, .05, 1.)); fx(at['30'], shimmer(1.4, .07, 8), wet=1.); [fx(at['31'] + a, glass(f, .09, 2.)) for a, f in ((.05, 2637), (.3, 3520))]
fx(at['32'], boom(.5, 44, 1.5)); fx(at['33'], wind(3.4, .16, 200, 800, 23)); [fx(at['33'] + .2 + i * .82, np.concatenate([boom(.65, 42, .26), boom(.45, 38, .5)]), wet=.4) for i in range(4)]; fx(at['33'] + .3, rumble(3., .42, 35)); fx(at['33'] + 1.2, throat(2.1, [44, 52, 47, 40], .24, .8, (300, 700, 1500)), wet=1.6)
fx(at['34'], wind(4.9, .36, 160, 900, 24), wet=.1); fx(at['34'], whoosh(4.8, .30, 90, 900, .7)); fx(at['35'], shimmer(6.6, .16, 9), wet=1.2); [fx(at['35'] + a, glass(f, .10, 5.), pan=p, wet=1.2) for a, f, p in ((.4, 880, -.4), (1.9, 1174.7, .4), (3.4, 1396.9, -.2))]; fx(at['35'] + 5.75, glass(660, .30, 1.2), wet=1.); fx(at['35'] + 5.75, boom(1.05, 32, 1.2), wet=.3)
[sub[k].__setitem__(slice(int(119.95 * FS), int(120.35 * FS)), sub[k][int(119.95 * FS):int(120.35 * FS)] * np.linspace(1, 0, int(120.35 * FS) - int(119.95 * FS))[:, None]) for k in ('fx', 'wet')]
breath = lambda s, v: norm(band(noise(s), 260, 1700) * (.6 + .4 * slow(s, 24, 44))) * np.sin(np.pi * np.linspace(0, 1, int(s * FS))) ** 1.4 * v; fx(at['36'] + .15, breath(1.7, .20), wet=.3); fx(KNEEL + 1.35, breath(1.5, .13), wet=.3); fx(KNEEL + .02, boom(.8, 30, 3.), wet=.5); fx(126.6, boom(1.0, 34, 4.4), wet=.6); fx(126.7, wind(5.2, .18, 180, 800, 27))
# lightning: purple behind the Beast, crimson behind the Forsaken (Danny, 1 January 2027); times of the strikes as in the pictures
def thunder(s, v, near, seed): r = np.random.default_rng(seed); t = t_(s); tear = norm(band(noise(s), 300, 7000) * np.exp(-t * 9) * (.3 + slow(s, 45, seed) ** 2)) * near; roll = norm(cut(noise(s), 130, order=3) * (.15 + slow(s, 5, seed + 1) ** 2.2) * np.exp(-t * 1.1) + .5 * band(noise(s), 90, 420) * slow(s, 9, seed + 2) ** 3 * np.exp(-t * 1.5)); return (tear + roll) * v * env(len(t), .004, .7)
STRIKES = [(16.1, .30, .2, -.4), (17.4, .36, .3, .4), (28.9, .34, .3, -.5), (31.0, .42, .4, .4), (32.6, .55, .7, .1), (72.1, .8, .3, -.6), (73.35, 1.5, .9, 0.), (90.9, .36, .3, -.6), (92.3, .70, .8, .1), (121.1, .26, .1, -.3), (123.0, .55, .7, 0.), (125.3, .34, .3, .3)]
for i, (a, v, near, p) in enumerate(STRIKES): fx(a + .05 + .25 * (1 - near), thunder(3.2, v, near, 70 + i), pan=p, wet=.5)
# ------------------------------------------------ words over everything
L = json.load(open(f'{D}/lines.json')); H, big = hall(3.6), hall(5.4, 3600); quiet = np.ones(N, np.float32)
def duck(a, b, k): i, j = max(0, int((a - .22) * FS)), min(N, int((b + .35) * FS)); e = np.full(j - i, k); m = int(.22 * FS); e[:m] = np.linspace(1, k, m); e[-m:] = np.linspace(k, 1, m); quiet[i:j] = np.minimum(quiet[i:j], e)
W = []
for i, a in enumerate(SAID): x = load(f'line{i:02d}'); x = x if x.ndim == 1 else x.mean(1); x = x / np.sqrt((x[np.abs(x) > .02] ** 2).mean()) * .16; add('voice', a, x); add('vwet', a, x, .26); W.append((a, len(x) / FS, L[i]['text']))
k = load('kneel'); add('voice', KNEEL, k / np.abs(k).max(), .92); add('vwet', KNEEL, k / np.abs(k).max(), .4)
music = load('music')[:N]; music = np.pad(music, ((0, N - len(music)), (0, 0))); music *= .16 / np.sqrt((music[np.abs(music).max(1) > .01] ** 2).mean()); back = music + 1.05 * sub['fx'] * .62 + room(sub['wet'], H) * .55
for a, s, _ in W:
    i, j = int(a * FS), min(N, int((a + s) * FS)); lo = lambda x: np.sqrt((x ** 2).mean()); need = lo(sub['voice'][i:j].mean(1)) / (lo(cut(back[i:j].mean(1), 150, 'highpass')) + 1e-9) / 10 ** (10 / 20); duck(a, a + s, float(np.clip(need, .10, 1)))
out = back * quiet[:, None] + sub['voice'] + room(sub['vwet'], big) * .4; out = sosfiltfilt(butter(2, 27, 'highpass', fs=FS, output='sos'), out, axis=0); pk = np.percentile(np.abs(out), 99.93); out = np.tanh(out / pk * .92) / np.tanh(1.) * .89; f = np.ones(N); m = int(.3 * FS); f[:m] = np.linspace(0, 1, m); m = int(1.3 * FS); f[-m:] = np.linspace(1, 0, m) ** 1.4; out *= f[:, None]; out *= .89 / np.abs(out).max(); sf.write(OUT, out.astype(np.float32), FS, subtype='PCM_24')
db = lambda x: round(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), 1); rest, v = (cut(x, 150, 'highpass') for x in ((back * quiet[:, None]).mean(1), sub['voice'].mean(1))); print('voice over the rest above 150 Hz, dB:', [(q[:16], round(db(v[int(a * FS):int((a + s) * FS)]) - db(rest[int(a * FS):int((a + s) * FS)]), 1)) for a, s, q in W]); print('loudness every 6 s:', [db(out[i:i + 6 * FS].mean(1)) for i in range(0, N, 6 * FS)]); print('effects against music:', [(k_, round(db(sub['fx'][int(a * FS):int(b * FS)] * .65) - db(music[int(a * FS):int(b * FS)]))) for k_, a, b in ((n[:2], a, b) for n, a, b in SHOTS)])
