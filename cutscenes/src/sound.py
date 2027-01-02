"""The opening's soundtrack: the trailer's own music and noises for the pictures borrowed from it, the narrator's new lines, and the
game's announcement ("Do not kneel to the Forsaken...") over the flight down into the town.
Usage: sound.py <folder with the trailer's music.wav, kneel.wav and lines.json> <folder that tell.py wrote to> OUT.wav"""
import base64, io, json, os, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, '..', '..'); sys.path[:0] = [os.path.join(HERE, '..', 'render'), os.path.join(REPO, 'cinematic', 'src')]
import films
from times import SHOTS; STARTS = {n[:2]: a for n, a, b in SHOTS}
SRC, TOLD, OUT = sys.argv[1:4]
# the trailer's mixer up to where the words would press the music down, with none of its words in it: `back` is music and noises
text = open(f'{REPO}/cinematic/src/mix.py', encoding='utf-8').read(); text = text[:text.index('for a, s, _ in W:')].replace('enumerate(SAID)', 'enumerate([])'); keep = sys.argv; sys.argv = ['mix', SRC, os.devnull]; g = {}; exec(text, g); sys.argv = keep
FS, back, cut, room, hall, load_ = (g[k] for k in ('FS', 'back', 'cut', 'room', 'hall', 'load')); N = int(films.LENGTH * FS); bed = np.zeros((N + FS, 2)); X = .35   # seconds over which one piece goes into the next
def lay(at, x, gain=1.):
    i = int(at * FS); n = min(len(x), len(bed) - i); bed[i:i + n] += x[:n] * gain
def piece(a, b): return back[max(0, int(a * FS)):int(b * FS)].astype(float).copy()
def soften(x, i, o):
    i, o = int(i * FS), int(o * FS)
    if i: x[:i] *= np.sin(np.linspace(0, np.pi / 2, i))[:, None]
    if o: x[-o:] *= np.cos(np.linspace(0, np.pi / 2, o))[:, None]
    return x
at = 0.; run = []
for name, a, b, fast in films.OPENING:
    long = (b - a) / abs(fast)
    if fast > 0:
        s = STARTS[name[:2]] + a
        if run and abs(run[-1][1] + run[-1][2] - s) < .05: run[-1][2] += long
        else: run.append([at, s, long])
    at += long
for k, (t, s, n) in enumerate(run): i = X if k and s > X else 0; o = X if k < len(run) - 1 else 2.5; lay(t - i, soften(piece(s - i, s + n + o), 2 * i, 2 * o if o == X else o))
dream = films.LENGTH - films.GLOBE; tail = soften(piece(0, 15.5), 1.5, 2.2); lay(dream, tail, .75)   # the old valley again: the same land under the town
wind = np.stack([g['wind'](16., .5, 160, 760, k) for k in (61, 62)], 1); lay(dream + .5, wind * np.interp(np.arange(len(wind)) / FS, [0, 4, 6, 11, 14.6, 15.4], [0, .02, .10, .16, .55, 0])[:, None])
bed = bed[:N]; words = []; voice = np.zeros((N, 2)); wet = np.zeros((N, 2))
def say(t, x, echo=.26):
    x = x if x.ndim == 2 else np.stack([x, x], 1); x = x / np.sqrt((x[np.abs(x) > .02] ** 2).mean()) * .16; i = int(t * FS); n = min(len(x), N - i); voice[i:i + n] += x[:n]; wet[i:i + n] += x[:n] * echo; words.append((t, n / FS))
from scipy.signal import resample_poly
def at48(x, fs): k = np.gcd(FS, fs); return resample_poly(x, FS // k, fs // k, axis=0)
for i, l in enumerate(json.load(open(f'{TOLD}/tell.json'))): say(l['at'], at48(*sf.read(f'{TOLD}/tell{i}.wav')))
A = json.load(open(f'{REPO}/map/public/sounds/opening.json')); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'wav', '-'], input=base64.b64decode(A['data'].split(',')[-1]), capture_output=True, check=True).stdout; say(dream + .4, at48(*sf.read(io.BytesIO(raw))), 0.)
quiet = np.ones(N)
for t, s in words:
    a, b = int(max(0, t - .22) * FS), min(N, int((t + s + .3) * FS)); lo = lambda x: np.sqrt((x ** 2).mean()); need = lo(voice[a:b].mean(1)) / (lo(cut(bed[a:b].mean(1), 150, 'highpass')) + 1e-9) / 10 ** (10 / 20); k = float(np.clip(need, .12, 1)); e = np.full(b - a, k); m = int(.22 * FS); e[:m] = np.linspace(1, k, m); e[-m:] = np.linspace(k, 1, m); quiet[a:b] = np.minimum(quiet[a:b], e)
from scipy.signal import fftconvolve
H = hall(4.5, 3600); far = np.stack([fftconvolve(wet[:, c], H[:, c])[:N] for c in (0, 1)], 1); out = bed * quiet[:, None] + voice + .4 * far; out = cut(out, 27, 'highpass'); out = np.tanh(out / np.percentile(np.abs(out), 99.93) * .92); m = int(.8 * FS); out[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.3; out *= .87 / np.abs(out).max(); sf.write(OUT, out.astype(np.float32), FS, subtype='PCM_24')
db = lambda x: round(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), 1); print('length', len(out) / FS, '| pieces', [[round(q, 1) for q in r] for r in run]); print('words', [(round(t, 1), round(t + s, 1)) for t, s in words]); print('words over the rest, dB', [round(db(cut(voice[int(t * FS):int((t + s) * FS)].mean(1), 150, 'highpass')) - db(cut((bed * quiet[:, None])[int(t * FS):int((t + s) * FS)].mean(1), 150, 'highpass')), 1) for t, s in words]); print('loudness each 5 s', [db(out[i:i + 5 * FS]) for i in range(0, N, 5 * FS)])
