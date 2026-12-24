"""Records what Madame Vesper does when you have answered: map/public/models/puzzles/voice/replies.json, three cheers with clapping and three cackles.

Her voice is the one that asks the questions (speak.py), put through the WORLD vocoder. The cheers are words said higher and livelier.
Each cackle is built from her own "ha", one laugh at a time, with its own pitch. The claps are made from noise.
timing.json says when each clap and each laugh comes (seconds, and how long). people/src/fortune.py moves her hands and shoulders by the same
file, so remake her too after changing it. Needs pyworld as well as what speak.py needs. Usage: replies.py <folder with the models>"""
import base64, json, pathlib, subprocess, sys, tempfile
import numpy as np, onnxruntime as ort, pyworld as pw, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt
from kokoro_onnx import Kokoro
from speak import FS, STEP, VOICE, LATE, lips, out
here = pathlib.Path(__file__).resolve().parent; T = json.loads((here / 'timing.json').read_text()); FRAME = .005; rng = np.random.default_rng(12)
CHEER, CACKLE = 2.75, 3.0      # length of each recording, seconds
# what she calls out, when, how fast, and her middle pitch in Hz
CHEERS = [('right1', 'hʊɹˈA! hʊɹˈA!', .22, .8, 300), ('right2', 'jˈɛs! bɹˈɑːvQ!', .22, .9, 330), ('right3', 'wˈuː hˈuː!', .26, .9, 330)]
# Each cackle: the sound of the laugh; the pitch it starts at in Hz, how far it falls by the end of a run and what the second run starts from; how each laugh
# bends up and then down; how tight her throat is, and how hard its edge; breath, rasp, unsteadiness; how fast each laugh starts, how the run fades, and how hard it is pushed.
# The numbers were found by trying thousands and keeping those that a sound recogniser (CED, through sherpa-onnx) was surest were laughter
WITCH = dict(fall=.92, second=.68, up=.22, down=0, tight=1.2, edge=2.56, breath=.12, air=1.12, rasp=.18, shake=.029, vary=.037, attack=.06, fade=.08, push=.95)
CACKLES = [('wrong1', 'hˈa, hˈa, hˈa, hˈa, hˈa, hˈa.', dict(WITCH, pitch=648)), ('wrong2', 'hˈɑː, hˈɑː, hˈɑː, hˈɑː, hˈɑː.', dict(WITCH, pitch=551)), ('wrong3', 'hˈɛ, hˈɛ, hˈɛ, hˈɛ, hˈɛ, hˈɛ.', dict(WITCH, pitch=746))]
filt = lambda x, lo, hi, n=2: sosfiltfilt(butter(n, [lo, hi], 'bandpass', fs=FS, output='sos'), x)


class Speaker:
    def __init__(s, models):
        s.k = Kokoro.from_session(ort.InferenceSession(f'{models}/kokoro-timed.onnx', providers=['CPUExecutionProvider']), f'{models}/voices-v1.0.bin'); s.style = sum(w * s.k.get_voice_style(v) for v, w in VOICE.items()); s.name = {v: c for c, v in s.k.tokenizer.vocab.items()}
    def __call__(s, say, speed=1.):
        """Sound, and [(sign, from, to)]."""
        toks = s.k.tokenizer.tokenize(say); r = s.k.sess.run(None, dict(tokens=np.array([[0, *toks, 0]], np.int64), style=s.style[len(toks)].astype(np.float32), speed=np.array([speed], np.float32))); ends = np.cumsum(np.asarray(r[1]).ravel()) * STEP / FS
        return np.asarray(r[0]).ravel().astype(np.float64), [(s.name.get(t, ''), max(0, a - LATE), max(0, b - LATE)) for t, a, b in zip([0, *toks, 0], np.r_[0, ends[:-1]], ends)]


def world(x): f0, t = pw.harvest(x, FS, 70, 500); f0 = pw.stonemask(x, f0, t, FS); return f0, pw.cheaptrick(x, f0, t, FS), pw.d4c(x, f0, t, FS)
def throat(sp, k): b = np.arange(sp.shape[1]); return np.stack([np.exp(np.interp(b / k, b, np.log(q))) for q in sp])
def smooth_noise(n, hz): m = int(n * FRAME * hz) + 3; return np.interp(np.arange(n) * FRAME * hz, np.arange(m), rng.normal(0, 1, m))
def place(y, x, at): i = int(at * FS); n = min(len(x), len(y) - i); y[i:i + n] += x[:n]


def clap(hard):
    """Two cupped palms: a crack, the pocket of air between them, and a little of the room."""
    n = int(.3 * FS); t = np.arange(n) / FS; w = rng.normal(0, 1, n); air = 1360 * rng.uniform(.8, 1.2); x = filt(w, 656, 6366) * np.exp(-t / .006) + 2.5 * filt(w, air / 1.44, air * 1.44) * np.exp(-t / .03) + .14 * filt(rng.normal(0, 1, n), 500, 5000) * np.exp(-t / .08)
    k = int(rng.uniform(.003, .009) * FS); x[k:] += .13 * x[:-k].copy(); x[:8] *= np.linspace(0, 1, 8); return x / np.abs(x).max() * hard


def cheer(voice, say, at, speed, pitch):
    x, sounds = voice(say, speed); f0, sp, ap = world(x); v = f0 > 0; mid = np.exp(np.log(f0[v]).mean()); f1 = np.where(v, np.clip(pitch * (np.maximum(f0, 1) / mid) ** 1.7, 170, 620), 0) * (1 + .008 * smooth_noise(len(f0), 14))
    y = pw.synthesize(np.ascontiguousarray(f1), np.ascontiguousarray(throat(sp, 1.05)), np.ascontiguousarray(ap), FS, frame_period=FRAME * 1000); y /= np.abs(y).max(); z = np.zeros(int(CHEER * FS))
    loud = np.flatnonzero(np.abs(y) > .03)[0] / FS; place(z, y[max(0, int((loud - .02) * FS)):] * .8, at); move = at - loud + .02; shapes, beats = lips([(s, max(0, a + move), max(0, b + move)) for s, a, b in sounds])
    for i, c in enumerate(T['claps']): place(z, clap(.62 * rng.uniform(.8, 1) * (1 - .35 * max(0, i - 5) / 2)), c - .001)
    return z, shapes, beats


def cackle(voice, say, p):
    """Each laugh takes a "ha" of the recording: a puff of breath, then its vowel, short, with its own pitch."""
    g = np.random.default_rng(0); x, sounds = voice(say); f0, sp, ap = world(x); f = np.arange(sp.shape[1]) * FS / 2 / (sp.shape[1] - 1); sp = throat(sp, p['tight']) * (1 + p['edge'] * np.exp(-((f - 2900) / 1100) ** 2)); L = T['laughs']; n = int(CACKLE / FRAME); N = int(CACKLE * FS); time = np.arange(n) * FRAME; t = np.arange(N) / FS
    has = [(sounds[i + 2][1], min(sounds[i + 2][2], sounds[i + 2][1] + .16)) for i, (s, *_) in enumerate(sounds) if s == 'h']; F, loud, src, puff, shapes = np.full(n, float(p['pitch'])), np.zeros(n), np.zeros(n), np.zeros(n), []
    two = next(i for i in range(1, len(L)) if L[i][0] - sum(L[i - 1]) > .24) # where the second run begins, after she has drawn breath
    for i, (at, long) in enumerate(L):
        b, c = has[i % len(has)]; k = i / (two - 1) if i < two else (i - two) / (len(L) - two - 1); q = (time - at) / long; m = (q >= -.15) & (q <= 1.3); u = np.clip(q[m], 0, 1); pitch = p['pitch'] * (p['second'] if i >= two else 1) * p['fall'] ** k
        F[m] = pitch * (1 + p['up'] * np.sin(np.pi * np.minimum(1, u * 1.6)) - p['down'] * u ** 2) * (1 + p['vary'] * g.normal()); src[m] = np.clip((b + .02 + (c - b - .03) * u) / FRAME, 1, len(sp) - 1)
        loud = np.maximum(loud, np.interp(q, [-.1, p['attack'], .6, 1.15], [0, 1, .85, 0]) ** 1.5 * (1 - p['fade'] * k) * (1 + .1 * g.normal())); puff = np.maximum(puff, np.interp(time, [at - .07, at - .03, at + .01, at + .05], [0, 1, .8, 0])); puff = np.maximum(puff, np.interp(time, [at + long * .8, at + long, at + long + .05], [0, .6, 0]))
        shapes += [('k', at - .05, at), ('a', at, at + long)]
        if i in (two - 1, len(L) - 1): shapes.append(('e', at + long, at + long + .12))
    # the voice runs on without a stop and is opened and shut from outside, so that no laugh begins with a click
    i = src.astype(int); on = i > 0; near = np.where(on, np.arange(n), 0); i = i[np.maximum.accumulate(near)]; i[i == 0] = i[on][0]; S = sp[i] / sp[i].sum(1, keepdims=True); A = np.clip(ap[i] * p['air'], 0, 1); F *= 1 + p['shake'] * smooth_noise(n, 35); env = lambda e: np.interp(t, time, e)
    y = pw.synthesize(F, S, A, FS, frame_period=FRAME * 1000); y = np.r_[y, np.zeros(N)][:N]; y = y / y.std() * env(loud); y *= 1 + p['rasp'] * env(np.clip(.6 + .5 * smooth_noise(n, 5), 0, 1)) * np.sin(np.cumsum(env(F)) / FS * np.pi) # a rasp, an octave below
    w = g.normal(0, 1, N); y += (filt(w, 700, 1900) + .8 * filt(w, 2200, 5200)) * env(puff) * p['breath']; a = sum(L[two - 1]) + .03; m = int((L[two][0] - a - .05) * FS); q = np.arange(m) / m; w = g.normal(0, 1, m); place(y, (filt(w, 900, 1700) + .6 * filt(w, 2600, 4200)) * np.sin(np.pi * q) ** 1.5 * (.5 + q) * p['breath'] * .8, a)
    return np.tanh(p['push'] * y), shapes, [a + .02 for a, _ in L]


def main():
    voice = Speaker(sys.argv[1]); rows = []
    for name, fn, args in [*((c[0], cheer, c[1:]) for c in CHEERS), *((c[0], cackle, c[1:]) for c in CACKLES)]:
        x, shapes, beats = fn(voice, *args); x[-600:] *= np.linspace(1, 0, 600); length = len(x) / FS
        with tempfile.TemporaryDirectory() as d:
            sf.write(f'{d}/a.wav', x / np.abs(x).max() * .9, FS); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{d}/a.wav', '-af', 'aecho=1:.9:23|41|67:.10|.07|.05,loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '24000', '-ac', '1', '-b:a', '48k', f'{d}/a.mp3'], check=True); sound = base64.b64encode(open(f'{d}/a.mp3', 'rb').read()).decode()
        rows.append(dict(name=name, length=round(length, 2), lips=' '.join(f'{s}{round(a * 100)}' for s, a in [*((s, a) for s, a, _ in shapes), ('-', shapes[-1][2])]), beats=[round(b, 2) for b in beats], sound=sound)); print(name, rows[-1]['length'], rows[-1]['lips'])
    (out / 'replies.json').write_text(json.dumps(rows, separators=(',', ':'))); print((out / 'replies.json').stat().st_size // 1024, 'KB')


if __name__ == '__main__': main()
