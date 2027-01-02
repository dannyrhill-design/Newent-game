"""What the Beast dances to when you ask how he is: ten bars of 1990s eurodance, made up for this game and made here, sample by sample.

Thirteen frames of film to a beat (30 a second), which is 138.5 beats a minute; forty beats, 17.33 seconds. The steps to it are in
beast/src/jig.py, which keeps the same bars:
  1-2   the hook behind a closed filter that opens, over the drum      3-4  all of it: bass off the beat, piano, hook
  5-6   she sings                                                      7    the drums drop out; a roll that climbs
  8-9   all of it, with her "oh" above                                 10   the last word, and its echo
Usage: make_eurodance.py <folder with the Kokoro models>. Writes public/sounds/eurodance.mp3. Needs pyworld, which gives the singer her notes."""
import subprocess, sys, tempfile
import numpy as np, soundfile as sf
from pathlib import Path
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
FS = 48000; BEAT = 13 / 30; S = BEAT / 4; LONG = BEAT * 40; N = int((LONG + .02) * FS); rng = np.random.default_rng(1994)
hz = lambda n: 440 * 2 ** ((n - 69) / 12); T = lambda s: np.arange(int(s * FS)) / FS
def filt(x, f, kind='lowpass', order=2): return sosfilt(butter(order, f, kind, fs=FS, output='sos'), x, axis=0)
def put(bus, x, at, g=1., pan=0.):
    i = int(at * FS); x = x if x.ndim == 2 else np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414; n = min(len(x), N - i)
    if n > 0: bus[i:i + n] += g * x[:n]
new = lambda: np.zeros((N, 2))
def saw(f, t, ph=0.): p = (f * t + ph) % 1; dt = f / FS; y = 2 * p - 1; a = p < dt; y[a] -= 2 * (p[a] / dt) - (p[a] / dt) ** 2 - 1; b = p > 1 - dt; q = (p[b] - 1) / dt; y[b] -= q * q + 2 * q + 1; return y   # without the whistle of a plain one
def super_saw(n, long):
    t = T(long + .08); out = np.zeros((len(t), 2)); 
    for k, d in enumerate((-.19, -.12, -.06, 0, .06, .12, .19)): x = saw(hz(n + d), t, rng.random()); p = (k - 3) / 3.6 * (1 if k % 2 else -1); out += np.stack([x * (1 - p), x * (1 + p)], 1) * (1.2 if k == 3 else .75)
    e = np.minimum(1, t / .004) * (.55 + .45 * np.exp(-t * 9)) * np.clip((long + .07 - t) / .07, 0, 1); return out * e[:, None] * .13
def kick(): t = T(.34); f = 48 + 190 * np.exp(-t * 42); return np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / FS) * np.exp(-t * 8.5)) * .9 + filt(rng.normal(0, 1, len(t)), 3000, 'highpass') * np.exp(-t * 400) * .25
def clap(): t = T(.3); e = sum(np.exp(-np.maximum(t - d, 0) * (190 if d < .024 else 21)) * (t >= d) * (.7 if d < .024 else 1) for d in (0, .010, .019, .027)); return filt(filt(rng.normal(0, 1, len(t)), [750, 7000], 'bandpass'), 9500) * e * .55
def snare(): t = T(.2); return filt(rng.normal(0, 1, len(t)), 1100, 'highpass') * np.exp(-t * 24) * .3 + np.sin(2 * np.pi * (190 + 60 * np.exp(-t * 60)) * t) * np.exp(-t * 26) * .4
def hat(open_=False): t = T(.22 if open_ else .06); return filt(rng.normal(0, 1, len(t)), 7800, 'highpass', 4) * np.exp(-t * (15 if open_ else 75)) * .5
def piano(n, long):
    """The bright house piano: many partials, struck hard."""
    t = T(long + .25); f = hz(n); y = sum(np.sin(2 * np.pi * f * k * np.sqrt(1 + .0004 * k * k) * t + k) * k ** -1.05 * np.exp(-t * (2.5 + 1.5 * k)) for k in range(1, 15) if f * k < 15000); return (y * .3 + filt(rng.normal(0, 1, len(t)), 2500) * np.exp(-t * 220) * .25) * np.clip((long + .2 - t) / .2, 0, 1)
def bass(n, long): t = T(long); f = hz(n); x = .6 * saw(f, t) + .5 * np.sign(np.sin(2 * np.pi * f * t)) * .6 + .8 * np.sin(2 * np.pi * f * t); x = filt(x, 900) * .6 + filt(x, 260) * .6; return np.tanh(x * 1.2) * np.minimum(1, t / .003) * np.clip((long - t) / .015, 0, 1) * .6
CHORDS = [(57, 60, 64), (53, 57, 60), (55, 60, 64), (55, 59, 62)]; ROOT = [45, 41, 48, 43]      # A minor, F, C, G: two beats each
HOOK = [(0, 76, 1.5), (1.5, 76, 1.5), (3, 74, 1), (4, 76, 1.5), (5.5, 79, 1.5), (7, 76, 1), (8, 77, 1.5), (9.5, 76, 1.5), (11, 74, 1), (12, 72, 1.5), (13.5, 74, 1.5), (15, 71, 1),
        (16, 79, 1.5), (17.5, 76, 1.5), (19, 72, 1), (20, 79, 1.5), (21.5, 81, 1.5), (23, 79, 1), (24, 74, 1.5), (25.5, 79, 1.5), (27, 74, 1), (28, 74, 1), (29, 76, 1), (30, 74, 1), (31, 71, 1)]   # in sixteenths, over two bars

drums, low, lead, keys, sing = new(), new(), new(), new(), new(); kicks = [b for b in range(36) if not 24 <= b < 28] + [36]
K, C, SN, H, O = kick(), clap(), snare(), hat(), hat(True)
for b in kicks: put(drums, K, b * BEAT, .95)
for b in range(4, 36):
    if 24 <= b < 28: continue
    if b % 2: put(drums, C, b * BEAT, .75)
    put(drums, O, (b + .5) * BEAT, .42, .15)
    for q in (0, .25, .75): put(drums, H, (b + q) * BEAT, .22 if q else .13, -.25)
for k in range(32):                                                             # the roll: quarters of a beat, then eighths
    at = 24 + k * .25 if k < 8 else 26 + (k - 8) * .125
    if at < 27.9: put(drums, SN, at * BEAT, .18 + .5 * ((at - 24) / 4) ** 1.3)
for b in (7, 7.5, 7.75, 15.5, 15.75, 23.5, 23.75, 35.25, 35.5, 35.75): put(drums, SN, b * BEAT, .5)
crash = lambda: filt(rng.normal(0, 1, (int(1.9 * FS), 2)), 4200, 'highpass') * np.exp(-T(1.9) * 2.6)[:, None] * .3
for b in (8, 16, 28, 36): put(drums, crash(), b * BEAT, .8)
up = T(BEAT * 4); rise = rng.normal(0, 1, len(up)); sweep = np.zeros(len(up))
for i in range(0, len(up), 1024): j = i + 1024; u = i / len(up); f = 500 * 16 ** u; sweep[i:j] = sosfiltfilt(butter(2, [f, min(f * 1.9, 20000)], 'bandpass', fs=FS, output='sos'), rise[max(0, i - 400):j + 400])[min(i, 400):][:len(sweep[i:j])] * u
put(drums, sweep, 24 * BEAT, .5)

for half in range(20):                                                          # two beats at a time
    b, ch, r = half * 2, CHORDS[half % 4], ROOT[half % 4]
    full = 8 <= b < 24 or 28 <= b < 36
    if full:
        for q in (.5, 1.5): put(low, bass(r, BEAT * .46), (b + q) * BEAT, .95)
        for q in (.25, .75, 1.25, 1.75): put(low, bass(r + (12 if q in (.75, 1.75) else 0), BEAT * .2), (b + q) * BEAT, .5)
    if full and b != 34 or 24 <= b < 28:
        for q, l in ((0, .5), (.75, .4), (1.5, .4)):
            for n in (*[c + 12 for c in ch], ch[0]): put(keys, piano(n, BEAT * l), (b + q) * BEAT, .30 if b < 24 else .24, (n - 66) / 40)
for start, end in ((0, 8), (8, 16), (28, 36)):
    for q, n, l in HOOK:
        at = start + q / 4
        for v, g in ((0, 1), (-12, .45)): put(lead, super_saw(n + v, l * S * .9), at * BEAT, .62 * g)
for b, half in zip(range(16, 24, 2), range(4)):                                  # long chords under her
    for n in CHORDS[half]: put(lead, super_saw(n + 12, BEAT * 1.95), b * BEAT, .16)
for i, n in enumerate([76, 79, 81, 84, 81, 79, 76, 79, 81, 84, 88, 84, 81, 84, 88, 91]): put(lead, super_saw(n, S * .7), (24 + i / 4) * BEAT, .18 + .03 * i)
for n in (57, 69, 72, 76, 81): put(lead, super_saw(n, BEAT * .5), 36 * BEAT, .42); put(keys, piano(n, BEAT * 2), 36 * BEAT, .3)
put(low, bass(33, BEAT * .9), 36 * BEAT, 1.)
n0 = int(8 * BEAT * FS); closed = new(); edges = np.linspace(0, n0, 65).astype(int)      # the first two bars: the filter opens
for i in range(64): f = 260 * (40 ** (i / 63)); a, z = edges[i], edges[i + 1]; seg = filt(lead[max(0, a - 2400):z], min(f, 16000)); closed[a:z] = seg[-(z - a):]
lead[:n0] = closed[:n0]

# the singer: spoken by a voice model, then given these notes
def singer(models):
    import pyworld as pw; from kokoro_onnx import Kokoro; k = Kokoro(f'{models}/kokoro-v1.0.onnx', f'{models}/voices-v1.0.bin'); style = (k.get_voice_style('af_bella') * .5 + k.get_voice_style('af_heart') * .5).astype(np.float32)
    def line(words, notes, long, lift=0):
        """words: in their sounds, one entry to a note: [(sounds, [(note, how many quarters of a beat)])]. Each is stretched to its own length."""
        out = np.zeros(int(long * 24000) + 12000); at = 0.
        for said, ns in zip(words, notes):
            x, fs = k.create(said, voice=style, speed=.8, lang='en-us', is_phonemes=True); x = x.astype(float); e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); on = np.flatnonzero(e > .05 * e.max()); x = x[max(0, on[0] - 240):on[-1] + 240].copy(order='C')
            want = sum(q for _, q in ns) * S; f0, t = pw.harvest(x, fs, f0_floor=90, f0_ceil=700); sp = pw.cheaptrick(x, f0, t, fs); ap = pw.d4c(x, f0, t, fs); M = int(want / .005) + 6; loud = sp.sum(1); v = np.flatnonzero(f0 > 0); first = v[0] if len(v) else 0; last = v[-1] if len(v) else len(f0) - 1
            head = min(first, int(M * .35)); src = np.concatenate([np.linspace(0, first, head, endpoint=False), np.linspace(first, last, max(2, M - head - min(8, len(f0) - last))), np.linspace(last, len(f0) - 1, min(8, len(f0) - last))]).round().astype(int).clip(0, len(f0) - 1); mid = f0[src] > 0
            g = np.concatenate([np.full(int(round(q * S / .005)), float(n)) for n, q in ns]); g = np.concatenate([g, np.full(len(src), g[-1])])[:len(src)]; g = np.convolve(np.pad(g, 4, 'edge'), np.ones(9) / 9, 'valid'); g[:10] -= np.linspace(.9, 0, 10)[:len(g[:10])]; tt = np.arange(len(src)) * .005; g -= 12; g += .28 * np.sin(2 * np.pi * 5.7 * tt) * np.clip((tt - .22) / .2, 0, 1)
            y = pw.synthesize(np.where(mid, hz(g + lift), 0.), sp[src].copy(order='C'), ap[src].copy(order='C'), fs, 5.); y /= np.sqrt((y ** 2).mean()) * 8 + 1e-9; y[-240:] *= np.linspace(1, 0, 240); i = int(at * 24000); out[i:i + len(y)] += y[:len(out) - i]; at += want
        return resample_poly(out, 2, 1)
    return line
line = singer(sys.argv[1])
one = (['kʌm', 'ˈɔn', 'ænd', 'dˈæns', 'wɪð', 'mˈiː'], [[(76, 2)], [(76, 3)], [(74, 1)], [(76, 3)], [(79, 3)], [(81, 2), (79, 2)]])
two = (['dˈWn', 'baɪ', 'ðə', 'wˈɔː', 'tɚ', 'sˈIɾ'.replace('ɾ', 'd')], [[(77, 3)], [(76, 1)], [(74, 2)], [(76, 3)], [(74, 3)], [(74, 2), (71, 2)]])
oh = (['ˈoʊ'.replace('oʊ', 'O')] * 1 + ['ˈO'], [[(81, 6), (84, 2), (81, 8)], [(79, 6), (81, 2), (83, 8)]])
for (w, n), b in ((one, 16), (two, 20)):
    put(sing, line(w, n, BEAT * 4), b * BEAT, 1.); d = line(w, n, BEAT * 4, .09); put(sing, d, b * BEAT + .017, .45, -.7); put(sing, line(w, n, BEAT * 4, -.1), b * BEAT + .026, .45, .7); put(sing, line(w, n, BEAT * 4, 12), b * BEAT + .008, .16)
for lift, g, p, d in ((0, .62, 0, 0), (.1, .35, -.8, .015), (-.1, .35, .8, .022)): put(sing, line(*oh, BEAT * 8, lift), 28 * BEAT + d, g, p)
sing = filt(sing, 180, 'highpass'); sing += .5 * filt(sing, 3200, 'highpass')

# the room, the echo, and everything ducking out of the drum's way
t = T(1.5); room = filt(filt(rng.normal(0, 1, (len(t), 2)), 400, 'highpass'), 7000) * np.exp(-t * 4.6)[:, None]; room /= np.sqrt((room ** 2).sum(0)); wet = lambda x, g: g * np.stack([fftconvolve(x[:, c], room[:, c])[:N] for c in (0, 1)], 1)
def echo(x, g, d=.75): y = new(); n = int(d * BEAT * FS); [y.__setitem__(slice(n * k, None), y[n * k:] + g ** k * (x[:-n * k] if k % 2 == 0 else x[:-n * k, ::-1])) for k in (1, 2, 3, 4)]; return filt(y, 4500)
duck = np.ones(N)
for b in kicks: i = int(b * BEAT * FS); u = T(BEAT * .8); j = min(N, i + len(u)); duck[i:j] = np.minimum(duck[i:j], (1 - .78 * np.exp(-u * 11))[:j - i])
lead *= 1.6; keys *= 1.5; low *= .8
music = low + lead + .9 * echo(lead, .32) + wet(lead, .22) + keys + wet(keys, .25); mix = music * duck[:, None] + .85 * drums + wet(drums, .05) + (sing * 1.5 + wet(sing, .5) + echo(sing, .33)) * (.6 + .4 * duck[:, None])
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.6) * .95); mix *= np.clip((LONG - np.arange(N) / FS) / .5, 0, 1)[:, None]; mix *= .89 / np.abs(mix).max()
out = Path(__file__).parent.parent / 'public/sounds/eurodance.mp3'
with tempfile.NamedTemporaryFile(suffix='.wav') as f: sf.write(f.name, mix, FS); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-b:a', '160k', str(out)], check=True)
if len(sys.argv) > 2: sf.write(sys.argv[2], mix, FS); sf.write(sys.argv[2].replace('.wav', '-voice.wav'), sing / np.abs(sing).max() * .8, FS)
print(f'{LONG:.3f} s, {out.stat().st_size // 1024} kB')
