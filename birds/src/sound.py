"""The film's whole soundtrack: sound.py <file to write>. Needs music.wav (music.py) and n0.mp3 to n7.mp3, the narration
cut out of map/public/sounds/narration-birds.json (its eight lines, in order), in $BIRDS_WORK. The effects are made by the trailer's own
sound maker, cinematic/src/mix.py, of which only the part above its shot list is used; every time comes from film.py."""
import os, sys, types, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly
import film
from film import AT, LENGTH
HERE = os.path.dirname(os.path.abspath(__file__)); W = os.environ['BIRDS_WORK']; OUT = sys.argv[1]
sys.modules['times'] = types.SimpleNamespace(LENGTH=LENGTH, SAID=[], KNEEL=0, SHOTS=[(n, *film.SPAN[n]) for n, _ in film.SHOTS]); sys.argv = ['mix', W, OUT]
exec(compile(open(os.path.join(HERE, '..', '..', 'cinematic', 'src', 'mix.py'), encoding='utf-8').read().split('# ------------------------------------------------ shot by shot')[0], 'mix.py', 'exec'))
r = np.random.default_rng(12); C = AT['09']   # the blow
def puff(v, s=.55): t = t_(s); return (norm(band(noise(s), 180, 3600)) * np.minimum(t / .03, 1) * np.exp(-t * 7) + .5 * norm(cut(noise(s), 120)) * np.exp(-t * 9)) * v
def clank(v, s=.5): t = t_(s); return (sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * d) * g for i, (f, g, d) in enumerate(((410, 1., 9), (873, .6, 13), (1390, .5, 16), (2230, .3, 24)))) * .3 + norm(cut(noise(s), 260)) * np.exp(-t * 30) * .7) * v
def breath(s, v): return norm(band(noise(s), 220, 1500) * (.6 + .4 * slow(s, 24, 44)) + .4 * throat(s, [58, 70, 64, 50], 1., 1.1, (380, 800, 1700))) * np.sin(np.pi * np.linspace(0, 1, int(s * FS))) ** 1.3 * v
def hiss(s, v): return norm(cut(noise(s), 2200, 'highpass')) * env(int(s * FS), .15, .8 * s) * v
def mew(v, seed=0): s = 1.1; t = t_(s); f = 2900 - 1100 * (t / s) ** .7 + 60 * np.sin(2 * np.pi * 9 * t + seed); ph = np.cumsum(f) / FS; return (np.sin(2 * np.pi * ph) + .35 * np.sin(4 * np.pi * ph) + .12 * norm(band(noise(s), 2000, 5000))) * env(len(t), .06, .5) * v   # a kite's or an eagle's long call
def feet(a, b, every, v):   # the train walks as much as it rolls
    for i, w in enumerate(np.arange(a, b, every)): fx(w, clank(v * r.uniform(.8, 1.1)), pan=(-.4, .4)[i % 2], wet=.4); fx(w + every * .5, puff(v * .9), pan=.1, wet=.4); fx(w, boom(v * .8, 48, .5), wet=.2)
# the station and the train at rest: it breathes
fx(0, wind(24.5, .30, 170, 800), wet=.15); [fx(a, breath(2.6, v), pan=p, wet=.6) for a, v, p in ((.7, .16, .3), (5.6, .22, .2), (10.2, .20, -.2), (14.4, .30, 0.), (18.1, .38, 0.), (21.6, .44, 0.))]; [fx(a, hiss(s, .10), pan=p) for a, s, p in ((3.5, 1.6, .5), (8.2, 1.4, -.5), (13.0, 1.5, .3))]
[fx(a, creak(1.6, f, .13), pan=p, wet=.8) for a, f, p in ((2.4, 34, .4), (7.1, 27, -.4), (11.6, 41, .5), (16.7, 30, -.2), (20.4, 24, .2))]; [fx(6.6 + a, throat(1.9, [150, 168, 140, 118], .05, 1.5, (700, 1500, 2600), int(a * 9)), pan=p, wet=1.8) for a, p in ((.3, -.6), (2.4, .6), (5.1, -.3), (7., .4))]   # the passengers, behind the skin
for i, w in enumerate(np.arange(AT['03'] - 4., AT['04'], 1.15)): fx(w, np.concatenate([boom(.5, 44, .26), boom(.34, 40, .5)]), min(1., .3 + i * .12), wet=.2)   # its heart
[fx(AT['03'] + a, norm(band(noise(.05), 900, 5000)) * np.exp(-t_(.05) * 80), .16, p) for a, p in ((3.2, -.1), (3.9, .1), (6.1, 0.), (7.7, .1))]
m = AT['04']; fx(m, breath(1.8, .5), wet=.4); fx(m + 1.55, throat(2.3, [64, 98, 128, 122, 84], .95, 1.), wet=.9); fx(m + 1.6, throat(2.1, [230, 360, 480, 440, 280], .30, 1.5, (900, 1700, 3100)), pan=.15, wet=1.1); fx(m + 1.6, boom(.9, 32, 2.4)); fx(m + 1.5, rumble(3., .5))
# round the town, under the fair, up to the eagle
feet(AT['05'], AT['06'], .62, .50); fx(AT['05'], rumble(11., .42, 6)); fx(AT['05'], wind(11., .22, 200, 1000, 7)); feet(AT['06'], AT['07'], .42, .34); fx(AT['06'] + .6, whoosh(3.6, .55, 80, 1300, .55)); fx(AT['06'] + 2.9, throat(1.5, [310, 420, 400, 260], .20, .8, (800, 1600, 2700)), pan=.5, wet=1.6)
feet(AT['07'], AT['08'], .38, .40); fx(AT['07'], rumble(6., .75, 8), wet=.8); fx(AT['07'] + .2, crowd(4., .06, 15, .6), wet=2.); [fx(AT['07'] + a, creak(1.2, f, .16), pan=p, wet=1.) for a, f, p in ((1., 33, -.5), (3.2, 26, .5))]
feet(AT['08'], C - .3, .36, .30); fx(AT['08'], wind(6., .32, 200, 1200, 9)); fx(AT['08'], shimmer(5.8, .10, 4), wet=1.); fx(C - 2.6, whoosh(2.7, .7, 90, 1600, .93)); fx(C - 2., throat(2., [90, 120, 150, 170], .35, 1.), wet=.8)
fx(C, boom(1.1, 30, 3.6), wet=.8); fx(C, crack(.7, 1.6, 3), wet=.6); [fx(C + a, glass(f, .10, 3.), pan=p, wet=1.) for a, f, p in ((.02, 1568, -.4), (.09, 2093, .4), (.2, 2637, -.1), (.34, 3136, .2))]; fx(C + .1, shimmer(3., .14, 6), wet=1.)
# the birds and the morning
fx(C + .8, wind(LENGTH - C - .8, .13, 300, 1600, 12), wet=.1); [fx(w, mew(.13, i), pan=p, wet=1.2) for i, (w, p) in enumerate(((C + 2.1, .3), (C + 3.5, -.4), (C + 8.6, .5), (C + 13.2, -.5), (AT['10'] + .7, .1), (AT['10'] + 6.6, .4), (AT['11'] + 4.6, -.3), (AT['12'] + 6.4, .3), (AT['12'] + 9.2, -.4)))]
for a, b in ((C + 1.2, C + 4.), (C + 8.4, C + 9.4), (AT['10'], AT['10'] + 2.2), (AT['10'] + 5.2, AT['10'] + 7.), (AT['12'] + 5., AT['12'] + 6.)): [fx(w, whoosh(.42, .22, 80, 800, .45), pan=.2 * (-1) ** i) for i, w in enumerate(np.arange(a, b, .5))]
[fx(w, bird(.045, i), pan=r.uniform(-.8, .8), wet=.6) for i, w in enumerate(np.sort(r.uniform(C + 6, LENGTH - 2, 34)))]
[fx(AT['10'] + 4.6 + i * .62, bell(f, .20, 4.), pan=-.3, wet=1.) for i, f in enumerate((523.3, 493.9, 440., 392., 349.2, 329.6, 293.7, 261.6) * 2)]   # the church rings
fx(AT['10'] + 5., crowd(3., .08, 21)); fx(AT['11'], crowd(6., .30, 22, 1.2)); fx(AT['11'] + 1., crowd(5., .20, 23, 1.6)); fx(AT['12'], crowd(5., .07, 24))
# words over everything
SAID = film.SAID; H, big = hall(3.4), hall(5., 3600); quiet = np.ones(N, np.float32); spoken = []
for i, a in SAID:
    x, fs = sf.read(f'{W}/n{i}.mp3', dtype='float32'); x = x if x.ndim == 1 else x.mean(1); g = np.gcd(FS, fs); x = resample_poly(x, FS // g, fs // g); x = x / np.sqrt((x[np.abs(x) > .02] ** 2).mean()) * .16; add('voice', a, x); add('vwet', a, x, .22); spoken.append((i, a, len(x) / FS))
music = load('music')[:N]; music = np.pad(music, ((0, N - len(music)), (0, 0))); music *= .15 / np.sqrt((music[np.abs(music).max(1) > .01] ** 2).mean()); back = music + sub['fx'] * .65 + room(sub['wet'], H) * .55; rms = lambda x: np.sqrt((x ** 2).mean()) + 1e-9
for _, a, s in spoken:
    i, j = int(a * FS), min(N, int((a + s) * FS)); k = float(np.clip(rms(sub['voice'][i:j].mean(1)) / rms(cut(back[i:j].mean(1), 150, 'highpass')) / 10 ** (10 / 20), .12, 1)); p, q = max(0, i - int(.25 * FS)), min(N, j + int(.4 * FS)); e = np.full(q - p, k, np.float32); m = int(.25 * FS); e[:m] = np.linspace(1, k, m); e[-m:] = np.linspace(k, 1, m); quiet[p:q] = np.minimum(quiet[p:q], e)
out = back * quiet[:, None] + sub['voice'] + room(sub['vwet'], big) * .4; out = sosfiltfilt(butter(2, 27, 'highpass', fs=FS, output='sos'), out, axis=0); out = np.tanh(out / np.percentile(np.abs(out), 99.93) * .92) / np.tanh(1.); f = np.ones(N); m = int(.3 * FS); f[:m] = np.linspace(0, 1, m); m = int(1.4 * FS); f[-m:] = np.linspace(1, 0, m) ** 1.4; out *= f[:, None]; out *= .89 / np.abs(out).max(); sf.write(OUT, out.astype(np.float32), FS, subtype='PCM_24')
db = lambda x: round(20 * np.log10(rms(x)), 1); part = lambda x, a, s: x[int(a * FS):int((a + s) * FS)]
print(len(out) / FS, 'seconds; voice over the rest above 150 Hz, dB:', [(i, round(db(cut(part(sub['voice'], a, s).mean(1), 150, 'highpass')) - db(cut(part(back * quiet[:, None], a, s).mean(1), 150, 'highpass')), 1)) for i, a, s in spoken])
print('loudness and effects against music, shot by shot:', [(n[:2], db(part(out, a, b - a)), round(db(part(sub['fx'], a, b - a) * .65) - db(part(music, a, b - a)), 1)) for n, (a, b) in film.SPAN.items()])
