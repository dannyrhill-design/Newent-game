"""python sound.py <record.json> <out.wav> <repository's map folder>: the film's sound, 48 kHz stereo, exactly as long as the pictures. Everything but the voices and the DJ's track is made here."""
import sys, json, subprocess, wave, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
R = json.load(open(sys.argv[1])); OUT, MAP = sys.argv[2], sys.argv[3]; SR = 48000; A = R['AT']; LONG = R['FRAMES'] / 30; N = round(LONG * SR); rng = np.random.default_rng(1983); t = np.arange(N) / SR; BEAT = 60 / 129.58
def load(f, a=None, d=None):
    """Decoded first and cut afterwards: cutting an mp3 by its index misses the beat."""
    flt = [] if a is None else ['-af', f'atrim={a}:{a + d},asetpts=PTS-STARTPTS']; raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, *flt, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float)
band = lambda x, lo, hi, n=2: sosfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x); low = lambda x, f, n=2: sosfilt(butter(n, f, 'low', fs=SR, output='sos'), x); high = lambda x, f, n=2: sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x)
noise = lambda d: rng.standard_normal(int(d * SR)); T = lambda d: np.arange(int(d * SR)) / SR; step = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
room_ir = lambda d, damp, seed: (lambda r, n: np.stack([low(r.standard_normal(n), damp) * np.exp(-np.arange(n) / SR * 6.9 / d) for _ in (0, 1)]))(np.random.default_rng(seed), int(d * SR))
IR = {'shop': room_ir(.35, 5000, 1), 'flesh': room_ir(.9, 1400, 2), 'hall': room_ir(1.9, 5200, 3)}; IR = {k: v / np.sqrt((v ** 2).sum(1, keepdims=True)) for k, v in IR.items()}
mix = np.zeros((2, N)); music = np.zeros((2, N))
def put(x, at, gain=1., pan=0., ir=None, wet=.25, to=None):
    x = np.asarray(x, float); x = np.stack([x, x]) if x.ndim == 1 else x
    if ir: w = np.stack([fftconvolve(x[c], IR[ir][c]) for c in (0, 1)]); w[:, :x.shape[1]] += x * (1 - wet) / max(1e-6, wet); x = w * wet
    x = x * gain * np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]]) * 1.414; i = int(round(at * SR)); j = max(0, -i); n = min(x.shape[1] - j, N - max(0, i)); (mix if to is None else to)[:, max(0, i):max(0, i) + n] += x[:, j:j + n] if n > 0 else 0
def thump(d=.7, f0=120, f1=34, k=9): u = T(d); return np.sin(2 * np.pi * (f1 * u + (f0 - f1) * (1 - np.exp(-u * 22)) / 22)) * np.exp(-u * k)
def splat(seed, d=.35, f=900):
    r = np.random.default_rng(seed); u = T(d); x = np.zeros_like(u)
    for _ in range(r.integers(5, 11)): a = r.uniform(0, d * .5); g = r.uniform(250, f * 2); w = u - a; x += (w > 0) * np.sin(2 * np.pi * (g * w + g * r.uniform(1, 4) * w * w)) * np.exp(-np.maximum(w, 0) * r.uniform(40, 120)) * r.uniform(.2, 1)
    return x * .5 + band(r.standard_normal(len(u)), 180, f * 2.2) * np.exp(-u * 16) * .9 + thump(d, 150, 50, 18)[:len(u)] * .8
def tear(d, seed, lo=300, hi=3800):
    r = np.random.default_rng(seed); u = T(d); gate = np.zeros_like(u); a = 0
    while a < d: n = int(r.uniform(.006, .03) * SR); i = int(a * SR); q = np.exp(-np.arange(n * 3) / n); gate[i:i + len(q)] += q[:len(gate[i:i + len(q)])] * r.uniform(.3, 1); a += r.uniform(.012, .05)
    return band(r.standard_normal(len(u)), lo, hi) * np.minimum(gate, 1.5) + low(r.standard_normal(len(u)), 300) * .7 * gate
whoosh = lambda d, lo=300, hi=5000, peak=.6: (lambda u: band(noise(d), lo, hi) * np.exp(-((u - d * peak) / (d * .22)) ** 2))(T(d))
def ring(f, d=1.2): u = T(d); return sum(np.sin(2 * np.pi * f * k * u + k) * np.exp(-u * (3 + 2 * i)) / (i + 1) for i, k in enumerate((1, 2.76, 5.4, 8.93)))
# --- the shop: a fridge, the fire and the fat, and it all sinks when the wall wakes
out = 1 - step(A['through'] - .6, A['through'], t); away = 1 - .75 * step(A['pierce'], A['open'], t); far = 1 - .8 * step(A['walk'] + 2, A['bend'], t)
hum = (np.sin(2 * np.pi * 50 * t) * .5 + np.sin(2 * np.pi * 100 * t + .4) * .35 + np.sin(2 * np.pi * 150.3 * t) * .12) * .02; fry = high(rng.standard_normal(N), 3500) * (.5 + .5 * np.clip(low(rng.standard_normal(N), 9) * 30, -1, 1)) * .009; mix += np.stack([hum + fry, hum + np.roll(fry, 900)]) * out * away * far * step(0, .5, t)
V = f'{MAP}/public/sounds/kebab/'; put(load(V + 'no.mp3'), A['no'], .95, .05, 'shop', .16); put(load(V + 'wall.mp3'), A['wall'], .95, .05, 'shop', .16); put(load(V + 'go.mp3'), A['go'], 1., 0, 'shop', .2)
# dread: two low notes a little apart that swell until the blade
u = t; swell = step(6.5, A['pierce'], u) * (1 - .55 * step(A['cutEnd'], A['open'], u)) * (1 - step(A['through'] - .3, A['through'], u)); beatn = np.sin(2 * np.pi * 41.2 * u) + .8 * np.sin(2 * np.pi * 43.65 * u) + .35 * np.sin(2 * np.pi * 82.9 * u + 2 * np.sin(u * .7)); hiss = band(rng.standard_normal(N), 90, 420) * (.6 + .4 * np.sin(u * 1.9)); mix += np.stack([beatn * .07 + hiss * .05, beatn * .07 + np.roll(hiss, 3100) * .05]) * swell
scrape = lambda d: sum(np.sin(2 * np.pi * (f * T(d) + 6 * np.sin(T(d) * (3 + i)))) * np.sin(np.pi * T(d) / d) ** 2 for i, f in enumerate((1173, 1244, 1760, 1864))); put(scrape(1.9), A['pierce'] - 1.95, .018, 0, 'hall', .6)
# the blade
put(whoosh(.28, 900, 8000, .8), A['pierce'] - .24, .5, .3); put(thump(.9, 160, 36, 6), A['pierce'], .95); put(ring(2210, 1.6), A['pierce'], .13, .25, 'shop', .4); put(splat(3, .4, 1400), A['pierce'] + .02, .7, .2, 'flesh', .2)
d = A['cutEnd'] - A['cut']; cut = tear(d, 11) * (.55 + .45 * np.sin(T(d) * 5) ** 2) * step(0, .2, T(d)); put(cut, A['cut'], .55, .1, 'shop', .2); put(high(noise(d), 5000) * (np.sin(T(d) * 5 + 1) ** 4), A['cut'], .03, .2)
for i in range(14): put(splat(40 + i, .2, 1300), A['cut'] + d * (i + rng.random()) / 14, .22, rng.uniform(-.2, .5), 'shop', .2)
def breath(d, f): u = T(d); return band(noise(d), f * .6, f * 2.2) * np.sin(np.pi * u / d) ** 1.5 + np.sin(2 * np.pi * (52 * u + 3 * np.sin(u * 5))) * np.sin(np.pi * u / d) ** 2 * .6
put(breath(.85, 300), A['cutEnd'] + .05, .5, 0, 'flesh', .4); put(breath(.9, 220), A['cutEnd'] + .85, .55, 0, 'flesh', .4)
d = A['opened'] - A['open']; put(tear(d, 21, 140, 2600) * np.exp(-T(d) * .35), A['open'], .42, 0, 'flesh', .25); groan = T(3.4); put(low(np.sign(np.sin(2 * np.pi * (58 * groan - 5 * groan ** 2 + .8 * np.sin(groan * 11)))) * np.sin(np.pi * groan / 3.4), 420, 3), A['open'], .13, 0, 'flesh', .5)
d = 3.9; u = T(d); put(low(noise(d), 700) * step(0, .12, u) * np.exp(-u * .85) * 3.2, A['flood'], .24, 0, 'flesh', .25); put(thump(1.4, 110, 28, 3.4), A['flood'], .8)
for i in range(44): a = 3.6 * (i / 44) ** 1.5; put(splat(100 + i, rng.uniform(.2, .5), rng.uniform(500, 1500)), A['flood'] + .1 + a, rng.uniform(.2, .5) * np.exp(-a * .35), rng.uniform(-.8, .8), 'shop', .2)
for i in range(16): put(splat(200 + i, .12, 2200), rng.uniform(A['opened'], A['walk'] + 7), .1, rng.uniform(-.9, .9), 'flesh', .5)
# its heart: in time with the walls
a = A['cutEnd']
while a < A['through']:
    ph = (a + 3) * 4.1 % (2 * np.pi)
    if ph < .05 or a == A['cutEnd']: a += ((np.pi / 2 - ph) % (2 * np.pi)) / 4.1; g = .25 + .5 * float(step(A['walk'], A['bend'], np.array(a))); put(thump(.4, 75, 38, 11), a, g); put(thump(.35, 65, 34, 12), a + .22, g * .7); a += 1.
    else: a += .004
# you walk in
last = 0
for f, c in enumerate(R['camera']):
    s = int(c.get('steps', 0) + .5)
    if s > last: last = s; put(splat(300 + s, .3, 700), f / 30, .42, .25 * (-1) ** s, 'flesh', .25); put(thump(.18, 90, 45, 20), f / 30, .3)
put(breath(1.2, 420), 29.5, .25, -.3, 'flesh', .4)
near = step(A['walk'] + 1, A['through'], t) ** 2; snow = high(rng.standard_normal((2, N)), 1400) * near * (t < A['through'] + .5) * (1 - step(A['through'], A['through'] + .5, t)); mix += snow * .085; mix += np.sin(2 * np.pi * 15625 / 2 * t) * near * out * .003
d = A['through'] - A['bend']; u = T(d); put(low(np.sin(2 * np.pi * (40 * u + 22 * u ** 2.2)) * 1.0, 900) * (u / d) ** 2, A['bend'], .45); put(tear(d, 31, 200, 1500) * (u / d) ** 2, A['bend'], .35, 0, 'flesh', .4); put(whoosh(1.2, 300, 7000, .85), A['through'] - 1.02, .8)
put(thump(1.5, 190, 32, 3.5), A['through'], 1.05); put(high(noise(.5), 2000) * np.exp(-T(.5) * 9), A['through'], .35)
# --- the hall: the crowd, and everyone in it
def crowd(d, seed, bright=1.):
    r = np.random.default_rng(seed); n = int(d * SR); x = np.zeros((2, n)); u = np.arange(n) / SR
    for f in (420, 640, 900, 1250, 1900, 2700): 
        for c in (0, 1): x[c] += band(r.standard_normal(n), f * .86, f * 1.16) * (.7 + .3 * low(r.standard_normal(n), 4) * 60).clip(.2, 1.5) * (420 / f) ** (.5 / bright)
    for _ in range(int(d * 16)):   # single voices above the rest
        a, l, f = r.uniform(0, d), r.uniform(.25, .7), r.uniform(330, 980); m = int(l * SR); i = int(a * SR); v = np.arange(m) / SR; w = np.cumsum(f * (1 + .25 * np.sin(np.pi * v / l)) * (1 + .012 * np.sin(v * 38))) / SR; s = sum(np.sin(2 * np.pi * w * k) / k ** 1.3 for k in range(1, 6)) * np.sin(np.pi * v / l) ** .7 * .09; k = r.random(); m = min(m, n - i); x[0, i:i + m] += s[:m] * k; x[1, i:i + m] += s[:m] * (1 - k)
    return x
d = LONG - A['through']; c = crowd(d, 5); tt = T(d)[:c.shape[1]] + A['through']; g = (.55 + .6 * np.exp(-((tt - A['crowd'] - .4) / .7) ** 2) + 1.1 * np.exp(-((tt - A['drop'] - .5) / 1.) ** 2)) * step(A['through'] - .01, A['through'] + .5, tt) * (1 - .55 * (step(A['welcome'] - .1, A['welcome'] + .2, tt) - step(A['drop'] - .2, A['drop'], tt))) * (1 - .4 * step(A['drop'] + 2, A['drop'] + 3.5, tt)); put(c * g, A['through'], .2, 0, 'hall', .35)
horn = lambda d, f=233: (lambda u: low(sum(np.sign(np.sin(2 * np.pi * f * k * u)) for k in (1, 1.26, 1.5)) * np.minimum(1, u * 60) * np.minimum(1, (d - u) * 30), 3200))(T(d))
# a fanfare of the house while the camera goes round, then a hit for each fighter
for i, (f, b) in enumerate(((196, 0), (196, .5), (261.6, 1), (329.6, 1.5), (392, 2.5))): put(horn(.2 if i < 4 else .9, f), A['through'] + .45 + b * BEAT * 1.2, .085, 0, 'hall', .4)
for i in range(4): a = A['four'] + i * A['each']; put(whoosh(.3, 700, 9000, .85), a - .26, .5, (-.6, .6)[i % 2]); put(thump(.5, 200, 48, 8), a, .9); put(ring(1400 + 260 * i, .5), a, .05, 0, 'hall', .4); put(splat(400 + i, .3, 1600), a + .1, .3, 0, 'hall', .25)
put(whoosh(.35, 300, 6000, .85), A['lord'] - .3, .6); put(thump(1.3, 130, 30, 4), A['lord'], 1.); H = f'{MAP}/public/foodfight/voices/'; put(load(H + 'forsaken-laugh-3.mp3')[:, :int(2.7 * SR)] * np.minimum(1, (2.7 - T(2.7)) * 3), A['lord'] + .05, .42, -.2, 'hall', .35); put(load(H + 'welcome.mp3'), A['welcome'], 1.15, .08, 'hall', .14)
put(whoosh(.4, 300, 6000, .85), A['dj'] - .34, .45); d = A['drop'] - A['dj']; u = T(d); put(band(noise(d), 500, 9000) * (u / d) ** 2.5, A['dj'], .28); put(np.sin(2 * np.pi * (220 * u + 330 * u ** 2)) * (u / d) ** 2, A['dj'], .08, 0, 'hall', .4)
put(thump(1.8, 210, 30, 2.6), A['drop'], 1.); put(high(noise(2.2), 3000) * np.exp(-T(2.2) * 2.6), A['drop'], .3, 0, 'hall', .3); scratch = lambda: (lambda u: band(np.sin(2 * np.pi * (700 * u + 260 * np.sin(u * 46) / 46 * 10)) + .6 * noise(.34)[:len(u)], 500, 5000) * np.abs(np.sin(u * 23)) * np.minimum(1, (.34 - u) * 20))(T(.34)); put(scratch(), A['decks'] - .05, .28, -.3); put(scratch(), A['decks'] + BEAT, .22, .3)
kick = 2290.204; lead = .0; x = load(f'{MAP}/public/foodfight/trex.mp3', kick - lead, LONG - A['drop'] + .2); x *= .21 / np.sqrt((x ** 2).mean()); put(x, A['drop'] - lead, 1., 0, to=music)
# --- together: the voices push the rest down, then a soft ceiling
mix = np.stack([high(c, 25) for c in mix]); total = mix + music; total = np.tanh(total * 1.25) / np.tanh(1.25) * .97; fade = np.minimum(1, t / .05); total *= fade; total /= max(1., np.abs(total).max() / .96)
w = wave.open(OUT, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(total.T, -1, 1) * 32767).astype('<i2').tobytes()); w.close(); print('sound', N / SR, 's; loudest', np.abs(total).max()); [print(f'{a:2d}s', *[f'{20 * np.log10(np.sqrt((total[:, int(q * SR):int((q + 1) * SR)] ** 2).mean()) + 1e-9):6.1f}' for q in range(a, min(a + 10, int(LONG)))]) for a in range(0, int(LONG), 10)]
