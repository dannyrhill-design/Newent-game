"""The Forsaken's one word again. The first take was heard as "Niall": played slower to make it deep, its vowel had sunk to an "eye", and the voice itself said "nee-uhl".

    kneel_voice.py <folder with the Kokoro models> OUT.wav      needs pyworld
Now throat and mouth are treated apart (WORLD): the pitch goes down by more than half, the vowel stays an "ee"; the word is spoken from its own sounds, n-ee-l,
and laid on the times his face was animated to: N 0 to .29 s, EE to .80, L to 1.08. Weight comes from below 380 Hz, where no vowel lives."""
import os, sys
import numpy as np, soundfile as sf, pyworld as W
from scipy.signal import resample
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path[:0] = [f'{REPO}/catacombs-sound', f'{REPO}/map/tools']
from voices import FS, Mouth, cut, even, soft, throat
VOICE, TIMES = {'am_fenrir': 1.}, (0., .29, .80, 1.10)
def spoken(m, voice, speed=.62):
    t = m.k.tokenizer; old = t.phonemize; t.phonemize = lambda *a, **k: 'nˈiːl.'; x, _ = m.say('Kneel.', voice, speed, 1.); t.phonemize = old; i = np.flatnonzero(np.abs(x) > .02 * np.abs(x).max()); return x[max(0, i[0] - 120):i[-1] + 600].astype(float)
def parts(x):
    """Where the n ends and the l begins: the vowel is the part with a bright second formant."""
    n = 240; f = np.lib.stride_tricks.sliding_window_view(np.pad(x, 360), 960)[::n] * np.hanning(960); S = np.abs(np.fft.rfft(f)); q = np.fft.rfftfreq(960, 1 / FS); b = S[:, (q > 1900) & (q < 3200)].sum(1); b = np.convolve(b, np.ones(3) / 3, 'same'); k = np.flatnonzero(b > .38 * b.max()); return k[0] * n / FS, k[-1] * n / FS
def word(m, rng, voice=VOICE, deep=.42, bright=1.0, body=.5, rumble=.25):
    x = spoken(m, voice); a, b = parts(x); L = len(x) / FS; f0, t = W.harvest(x, FS, f0_floor=60, f0_ceil=400); sp = W.cheaptrick(x, f0, t, FS); ap = W.d4c(x, f0, t, FS)
    # new clock: the clear middle of the vowel is held, its slide into the l is short
    s = np.arange(0, TIMES[3] + .12, .005); at = np.interp(s, [0, TIMES[1] - .03, TIMES[1] + .05, TIMES[2] - .10, TIMES[2] + .04, TIMES[3], TIMES[3] + .12], [0, a, a + (b - a) * .22, a + (b - a) * .72, b + (L - b) * .12, L - .06, L]) / .005; i = np.clip(np.floor(at).astype(int), 0, len(sp) - 2); w = (at - i)[:, None]; lo = lambda M: np.exp((1 - w) * np.log(M[i] + 1e-12) + w * np.log(M[i + 1] + 1e-12)); S, A = lo(sp), np.clip(lo(ap), 0, 1)
    k = np.arange(S.shape[1]); S, A = (np.array([np.interp(k / bright, k, r) if bright < 1 else np.interp(k * bright, k, r) for r in M]).copy(order='C') for M in (S, A)); base = np.median(f0[f0 > 0]) * deep
    P = base * np.interp(s, [0, .26, .36, .75, 1.1, 1.3], [.94, 1.02, 1.16, .98, .72, .62]) * (1 + .012 * np.interp(s, np.arange(0, 2, .03), rng.normal(0, 1, 67))); y = W.synthesize(P.copy(order='C'), S, np.clip(A + .06, 0, 1), FS); T = np.arange(len(y)) / FS
    y *= np.interp(T, [0, .03, .22, .34, .62, .82, 1.0, 1.12, 1.24], [0, .9, 1., 1.35, 1.2, .85, .55, .16, 0]); e = np.sqrt(np.convolve(y ** 2, np.hanning(1800) / 900, 'same')); e /= e.max()
    under = cut(y * (.5 + .5 * np.sin(2 * np.pi * base * .5 * T)), 380, 'lowpass'); rum = cut(throat(np.interp(T, [0, .4, T[-1]], [44, 50, 32]), e, .6, rng), 380, 'lowpass'); edge = cut(y, [1800, 4200], 'bandpass')
    y = y / y.std() + body * under / under.std() + rumble * rum / rum.std() * np.clip(1.4 * e, 0, 1) + .28 * edge / edge.std() * e; y = soft(even(y, .2)); y = np.tanh(y / np.percentile(np.abs(y), 98) * 1.5); return y
if __name__ == '__main__': m = Mouth(sys.argv[1]); y = word(m, np.random.default_rng(7)); sf.write(sys.argv[2], y / np.abs(y).max() * .95, FS); print(len(y) / FS)
