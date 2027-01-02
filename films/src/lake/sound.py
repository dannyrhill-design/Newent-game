"""The lake ending film's sound, and the list of its fireworks, so that picture and sound go together.
sound.py <music.f32> <camera.json> <folder for shells.json and lake-sound.wav>"""
import sys, json; import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
FS = 48000; LONG = 82; N = LONG * FS; rng = np.random.default_rng(44); MUSIC, CAM, OUT = sys.argv[1:]
path = np.array(json.load(open(CAM))['path']); WATER = json.load(open(CAM))['water']; eye = lambda t: path[min(len(path) - 1, int(t * 30))]
def cut(x, f, kind='lowpass', order=2): return sosfilt(butter(order, f, kind, fs=FS, output='sos'), x, axis=0)
t_ = lambda s: np.arange(int(s * FS)) / FS
noise = lambda s: rng.standard_normal(int(s * FS))
def add(bus, at, x, gain=1., pan=0.):
    i = int(at * FS); j = max(0, -i); n = min(len(x) - j, N - i - j)
    if n > 0: a = (pan + 1) * np.pi / 4; bus[i + j:i + j + n] += x[j:j + n, None] * [np.cos(a) * gain * 1.414, np.sin(a) * gain * 1.414]
# ---- the fireworks: first a golden willow on the first beat, room in the middle for the words (60 to 73 s), a rush at the end, gold on the last chord
KINDS = ['peony', 'willow', 'ring', 'palm', 'crackle', 'flower']; PAINTS = ['gold and orange', 'red and rose', 'blue and ice', 'green and lime', 'violet and pink', 'pink and gold', 'white and pale blue', 'turquoise and straw']
def shells():
    out = []
    def put(at, az, far, up, kind, paint, big): x, _, z, yaw, _ = eye(at); a = yaw - np.radians(az); out.append(dict(burst=round(at, 3), lift=round(at - 1.7, 3), x=round(x - np.sin(a) * far, 1), y=round(WATER + up, 1), z=round(z - np.cos(a) * far, 1), degrees_right=round(az, 1), metres_away=round(far), kind=kind, colours=paint, size=round(big, 2), seed=int(rng.integers(1e6))))
    put(44., 0, 290, 160, 'willow', PAINTS[0], 1.45); t = 46.2; n = 0; side = 1
    while t < 79:
        words = 60 < t < 73; rush = t > 75.5; side = -side if rng.random() < .75 else side; az = side * (rng.uniform(17, 36) if words else rng.uniform(2, 34)); n += 1
        put(t, az, rng.uniform(210, 340), rng.uniform(112, 190), KINDS[rng.integers(6)], PAINTS[rng.integers(8)], rng.uniform(.75, 1.25))
        if n % 9 == 0 and not words: [put(t + .16 * i, az + 9 * i * (-side), rng.uniform(230, 320), rng.uniform(120, 180), 'peony', PAINTS[rng.integers(8)], .9) for i in (1, 2, 3)]; t += .9
        t += rng.uniform(.22, .5) if rush else rng.uniform(.9, 1.7) if words else rng.uniform(.6, 1.25)
    for i, az in enumerate((-26, 26, -13, 13, 0)): put(80. + .07 * (i % 5), az, 285, 165 + 10 * (az == 0), 'willow', PAINTS[0], 1.35)
    return sorted(out, key=lambda s: s['burst'])
S = shells(); json.dump(dict(about='Every firework of the lake ending film. burst, lift: seconds of the film (30 pictures a second); x, y, z: where it bursts, game axes in metres (x east, y up, -z north); size 1 = about 45 m across at its widest. The sound has these times in it.', shells=S), open(f'{OUT}/shells.json', 'w'), indent=1)
air, fx, sky = (np.zeros((N, 2)) for _ in range(3)); T = t_(LONG); day = 1 - np.clip((T - 33) / 11, 0, 1)
# ---- the light letting go, and the air: soft wind that grows as you climb
q = t_(5); [add(air, i * .13 - .6, np.sin(2 * np.pi * f * q) * np.clip(q / 1.1, 0, 1) * np.exp(-q * .9), .035, (i - 2.5) * .2) for i, f in enumerate([349, 440, 523, 698, 880, 1047])]
gust = cut(rng.standard_normal(N), .25); gust = 1 + .45 * gust / gust.std(); wind = np.stack([cut(cut(rng.standard_normal(N), 520), 70, 'highpass') for _ in (0, 1)], 1); wind /= wind.std(); air += wind * (np.clip(gust, .2, 2.2) * (.012 + .012 * np.clip(T / 30, 0, 1)) * (1 - .4 * np.clip((T - 40) / 6, 0, 1)))[:, None]
# ---- water under you at the start: small laps
for at in np.sort(rng.uniform(0, 11, 34)):
    d = rng.uniform(.15, .4); q = t_(d * 3); add(air, at, cut(cut(noise(d * 3), rng.uniform(600, 1300)), 180, 'highpass') * np.sin(np.pi * np.clip(q / (d * 3), 0, 1)) ** 2, .05 * (1 - at / 12), rng.uniform(-.8, .8))
# ---- birds: each has its own song and place, and sings it again and again with small differences, as real ones do
def song(kind, base):
    out = []; t = 0
    def sing(f0, f1, d, v=1., trill=0.):
        nonlocal t; q = t_(d); f = f0 + (f1 - f0) * (q / d) + trill * np.sin(2 * np.pi * 42 * q); e = np.sin(np.pi * np.clip(q / d, 0, 1)) ** .7; p = 2 * np.pi * np.cumsum(f) / FS; out.append((t, (np.sin(p) + .12 * np.sin(2 * p) + .03 * np.sin(3 * p)) * e * v)); t += d
    w = lambda a: rng.uniform(1 - a, 1 + a)
    if kind == 'great tit':
        for _ in range(rng.integers(3, 6)): sing(base * 1.24 * w(.01), base * 1.22, .11); t += .05; sing(base * w(.01), base * .99, .14, .8); t += .07
    if kind == 'chaffinch':
        for i in range(11): sing(base * (1.35 - .035 * i), base * (1.05 - .03 * i), .07 - .002 * i, .5 + .04 * i); t += .035
        sing(base * .9, base * 1.35, .12); sing(base * 1.3, base * .8, .16, .9)
    if kind == 'blackbird':
        for _ in range(rng.integers(4, 7)): f = base * .62 * 2 ** (rng.choice([0, 2, 4, 5, 7, 9]) / 12); sing(f, f * rng.choice([.9, 1.06, 1.18]), rng.uniform(.13, .3), rng.uniform(.6, 1.), base * .01 * rng.random()); t += rng.uniform(.02, .09)
        for _ in range(5): sing(base * 1.7 * w(.15), base * 1.5 * w(.2), .045, .25); t += .01
    if kind == 'wren':
        for _ in range(2): [sing(base * 1.5 * w(.02), base * 1.3, .035, .7) or 0 for _ in range(9)]; [sing(base * 1.15 * w(.05), base * 1.5 * w(.05), .07, .8) for _ in range(4)]
    x = np.zeros(int((t + .1) * FS)); [x.__setitem__(slice(int(a * FS), int(a * FS) + len(y)), x[int(a * FS):int(a * FS) + len(y)] + y) for a, y in out]; return x
for kind, base, pan, v, gap in (('blackbird', 3100, -.55, .050, 5.5), ('great tit', 3900, .6, .030, 4.6), ('chaffinch', 3600, .15, .030, 7.), ('wren', 4300, -.85, .022, 8.), ('blackbird', 2900, .85, .020, 7.), ('chaffinch', 3350, -.2, .014, 6.)):
    at = rng.uniform(.8, 3.5)
    while at < 39: x = song(kind, base * rng.uniform(.99, 1.01)); add(sky, at, x, v * (1 - .55 * min(1, at / 30)) * (1 if at < 31 else .5), pan); at += len(x) / FS + gap * rng.uniform(.5, 1.5)
for at, a in ((8.2, -1), (17.4, 1), (26.5, -1)): # swallows going by
    x = np.zeros(int(1.8 * FS)); [x.__setitem__(slice(i, i + len(y)), x[i:i + len(y)] + y) for i, y in ((int(u * FS), (lambda q, f: np.sin(2 * np.pi * np.cumsum(f * (1 + .3 * np.sin(np.pi * q / .06))) / FS) * np.sin(np.pi * q / .06) ** 2)(t_(.06), rng.uniform(4200, 5600))) for u in np.sort(rng.uniform(0, 1.6, 9)))]; add(sky, at, x, .022, .5 * a)
# ---- the church strikes as the sun goes down, far below: two strokes only, under the music
for i in range(2): q = t_(7); add(sky, 36.5 + i * 2.6, sum(np.sin(2 * np.pi * 174.6 * r * q) * k * np.exp(-q * d) for r, k, d in ((.5, .6, .5), (1, 1, .8), (1.19, .5, 1.), (1.5, .35, 1.3), (2, .6, 1.5), (2.67, .2, 2.4), (4.1, .1, 4))) * np.clip(q / .004, 0, 1), .018, .25)
# ---- fireworks. Sound takes time: the real delay, but a third of it, so that the eye still believes it
def bang(big, far):
    q = t_(2.6); body = np.sin(2 * np.pi * np.cumsum(38 + 120 * np.exp(-q * 26)) / FS) * np.exp(-q * 7 / big); crack = cut(cut(noise(2.6), 4200 - 6 * far), 120, 'highpass') * np.exp(-q * 30); boom = cut(noise(2.6), 210) * np.exp(-q * 5.5 / big) * 4.2
    x = np.tanh((body * 1.1 + crack * .55 + boom) * 1.3) * np.clip(q / .0012, 0, 1); return x
def crackle(s, many, late): x = np.zeros(int(s * FS)); return np.add.at(x, (np.clip(late + rng.gamma(2.2, .33, many), 0, s - .01) * FS).astype(int), rng.uniform(.2, 1, many) * rng.choice([-1, 1], many)) or cut(cut(x, 9000), 1800, 'highpass', 1)
for i, s in enumerate(S):
    at, far, pan, big = s['burst'], s['metres_away'], float(np.clip(s['degrees_right'] / 40, -.85, .85)), s['size']; k = big * 210 / (60 + far) * (1.35 if i == 0 else .8 if at > 80 else .62 if 60 < at < 73 else .8); late = far / 340 / 3
    q = t_(1.7); rise = cut(cut(noise(1.7), 3000), 700, 'highpass') * np.sin(np.pi * np.clip(q / 1.75, 0, 1)) ** 1.5 * .05; 
    if rng.random() < .35 and at < 79: f = rng.uniform(1300, 1700); rise += np.sin(2 * np.pi * np.cumsum(f + 900 * q / 1.7 + 18 * np.sin(2 * np.pi * 11 * q)) / FS) * np.sin(np.pi * q / 1.7) ** 2 * .035
    if at < 79: add(fx, at - 1.7, rise, k * .8, pan * .8)
    add(fx, at + late, bang(big, far), k * .34, pan)
    if s['kind'] in ('crackle', 'flower'): add(fx, at + late, crackle(4, 260, .7), k * .55, pan)
    if s['kind'] in ('willow', 'palm'): q = t_(4); add(fx, at + late, cut(noise(4), 4200, 'highpass') * np.clip(q / .6, 0, 1) * np.exp(-q * .95) * .05 + crackle(4, 120, .9) * .35, k, pan)
# the hills answer: a long dark echo with a few separate returns
def tail(sec, dark, delay=()):
    q = t_(sec); h = np.stack([cut(rng.standard_normal(len(q)), dark) * np.exp(-q * 5.5 / sec) for _ in (0, 1)], 1); h /= np.sqrt((h ** 2).sum(0)); 
    for d, v in delay: m = int(d * FS); h[m:m + 2400] += h[:2400] * v * 3
    return h
def room(x, h, k): return x + np.stack([fftconvolve(x[:, c], h[:, c])[:N] for c in (0, 1)], 1) * k
fx = room(fx, tail(4.2, 900, ((.42, .8), (.71, .6), (1.1, .5), (1.65, .35))), .55); sky = room(sky, tail(1.8, 5000), .35)
# ---- a far crowd, heard from above: a murmur of pleasure after the larger ones
crowd = cut(cut(np.stack([rng.standard_normal(N), rng.standard_normal(N)], 1), 1100), 320, 'highpass'); crowd /= crowd.std(); lift = np.zeros(N)
for at, v in ((44.9, 1.), (53, .5), (62.6, 1.1), (80.5, 1.5)): lift += v * np.clip((T - at) / .5, 0, 1) * np.exp(-np.clip(T - at, 0, None) * .7)
syll = cut(rng.standard_normal(N), 6); crowd *= (lift * .010 * (1 + .5 * syll / syll.std()))[:, None]
m = np.fromfile(MUSIC, np.float32).reshape(2, -1).T[:N].astype(float); m /= np.sqrt((m[44 * FS:80 * FS] ** 2).mean()); m *= .115
def room_for(a, b, k, before=.35, after=.8): return 1 - (1 - k) * np.clip(np.minimum((T - a + before) / before, (b + after - T) / after), 0, 1)
mix = m * 1.5 + air + sky + fx * .42 + crowd
peak = 10 ** (-1.2 / 20); env = np.abs(mix).max(1); from_ = int(.006 * FS); need = np.minimum(1, peak * .94 / np.maximum(env, 1e-9)) # a soft ceiling that looks 6 ms ahead
from scipy.ndimage import minimum_filter1d, uniform_filter1d
g = uniform_filter1d(minimum_filter1d(need, 2 * from_ + 1), from_); rel = np.empty_like(g[::48]); y = 1.; c = minimum_filter1d(g, 49)[::48]
for i, v in enumerate(c): y = v if v < y else y + (v - y) * .006; rel[i] = y
mix *= np.minimum(g, np.interp(np.arange(N), np.arange(len(rel)) * 48, rel))[:, None]; mix *= np.clip((LONG - T) / 1.1, 0, 1)[:, None] ** 1.3 * np.clip(T / .05, 0, 1)[:, None]
sf.write(f'{OUT}/lake-sound.wav', mix, FS, 'PCM_24')
for n, b in dict(music=m * 1.5, air=air, birds=sky, fireworks=fx * .42, crowd=crowd, all=mix).items(): print(n, *[f'{20 * np.log10(np.sqrt((b[a * FS:e * FS] ** 2).mean()) + 1e-9):6.1f}' for a, e in ((0, 10), (10, 30), (33, 44), (44, 60), (60, 73), (73, 80), (80, 82))])
print(len(S), 'fireworks; lowest gain', round(float(np.minimum(g[::48], rel).min()), 2))
