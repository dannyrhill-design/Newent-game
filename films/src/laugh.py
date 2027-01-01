"""The Forsaken laughing through the end of the Triumph: Danny's choice, laugh C (1 January 2027, 22:11), one man's recorded laugh
(evil-laugh by dlovere, freesound.org/s/167571, CC0; made in catacombs-sound/laugh_real.py).

It is 2.8 s long, so it is cut between its strokes and put together anew: some laughs shorter, some longer, each at its own pace and depth,
with rests in which he draws breath. No two that follow each other are alike.
Usage: laugh.py <laugh C> <wav to write> [seconds]"""
import subprocess, sys
import numpy as np
from scipy.signal import butter, resample_poly, sosfiltfilt
FS = 48000
# the quiet places between his strokes, in seconds: every cut is near one of these
STARTS, TURNS = .0, (.20, .36, .52, .68, .84, 1.00, 1.18, 1.33, 1.49, 1.64, 1.81)
# a laugh is pieces of the recording: (from, to) as numbers of TURNS, None for its own beginning or end
SHAPES = [[(None, None)], [(None, 9), (3, None)], [(4, None)], [(None, 8), (2, 9), (4, None)], [(None, 6), (7, None)], [(2, 9), (5, None)], [(None, 9), (3, 8), (2, 9), (6, None)], [(7, None)]]


def read(path): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(FS), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)


def quiet(x, at):
    """The quietest moment within 50 ms of `at`."""
    i, w = int(at * FS), int(.05 * FS); e = np.convolve(x[i - w:i + w] ** 2, np.ones(480) / 480, 'same'); return i - w + int(e[480:-480].argmin()) + 480


def one(x, shape, rate):
    turn = [quiet(x, t) for t in TURNS]; f = int(.014 * FS); out = np.zeros(0)
    for a, b in shape:
        p = x[0 if a is None else turn[a] - f:len(x) if b is None else turn[b] + f].copy()
        if a is not None: p[:2 * f] *= np.sin(np.linspace(0, np.pi / 2, 2 * f)) ** 2
        if b is not None: p[-2 * f:] *= np.cos(np.linspace(0, np.pi / 2, 2 * f)) ** 2
        if len(out): out = np.concatenate([out[:-2 * f], out[-2 * f:] + p[:2 * f], p[2 * f:]])
        else: out = p
    return resample_poly(out, int(1000 / rate), 1000)


def breath(rng):
    """Air drawn in through an open mouth, between two laughs."""
    n = int(rng.uniform(.45, .7) * FS); q = np.linspace(0, 1, n); a = rng.normal(0, 1, n); y = sosfiltfilt(butter(2, [500, 1500], 'bandpass', fs=FS, output='sos'), a) + .5 * sosfiltfilt(butter(2, [1700, 3600], 'bandpass', fs=FS, output='sos'), a); return y / y.std() * q ** 1.4 * np.clip((1 - q) / .12, 0, 1) * .014


def laughing(x, seconds, seed=1674):
    """`seconds` of him, mono."""
    rng = np.random.default_rng(seed); out = np.zeros(int((seconds + 12) * FS)); t, last = .2, -1
    while t < seconds - 1.5:
        k = int(rng.choice([i for i in range(len(SHAPES)) if i != last])); last = k; y = one(x, SHAPES[k], rng.uniform(.88, 1.06)) * rng.uniform(.8, 1.); i = int(t * FS); out[i:i + len(y)] += y; t += len(y) / FS - .25
        rest = rng.uniform(.35, 1.3) if rng.random() < .8 else rng.uniform(1.6, 2.4); b = breath(rng); j = int((t + rest) * FS) - len(b) - int(.05 * FS)
        if rest > .8: out[j:j + len(b)] += b
        t += rest
    return out[:int(seconds * FS)]


if __name__ == '__main__':
    import soundfile as sf; sf.write(sys.argv[2], laughing(read(sys.argv[1]), float(sys.argv[3]) if len(sys.argv) > 3 else 131.5), FS, 'PCM_24')
