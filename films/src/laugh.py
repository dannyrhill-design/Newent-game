"""The Forsaken laughing through the end of the Triumph: one creature, in one place, who finds it funnier and funnier.

His throat is that of laugh C, Danny's choice (1 January 2027, 22:11; evil-laugh by dlovere, freesound.org/s/167571, CC0). The first long laughter was
cut together from that recording and sounded like it (22:18: "Make is sound less like recordings being played"), so nothing of it is played any more.
The recording is taken apart into its strokes ("ha"), each as the shape of his throat and the breath in it, and he laughs anew, stroke by stroke:
each one lies somewhere between two of the recorded ones and has its own length, pitch and force, a phrase lasts as long as its breath does,
and how hard he laughs follows what happens in the film.
Usage: laugh.py <the recording, 4-167571-A.wav> <wav to write> [seconds]"""
import sys
import numpy as np, pyworld as pw, soundfile as sf
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, fftconvolve, resample, sosfilt
FS, STEP, SLOW = 48000, .005, 1.22   # slowed as in laugh C
CUTS = (.34, .49, .65, .81, .98, 1.14, 1.29, 1.46, 1.64, 1.82, 1.96, 2.07)   # the quiet moments between his strokes
STRONG, WEAK = range(1, 9), range(7, 11)   # which strokes are laughed out loud, and which are only chuckled
# seconds from the beginning: how hard he laughs, 0 to 1. He burns the town, throws his fire (from 26 s), and the church falls at 42 s.
ARC = ((0, .15), (9, .35), (16, .55), (18, .85), (24, .6), (28, .75), (38, .6), (42.4, 1.), (49, .8), (56, .5), (62, .75), (70, .45), (90, .35), (105, .5), (118, .7), (131, .45))


class Throat:
    def __init__(self, path):
        x, fs = sf.read(path); x = (x if x.ndim == 1 else x.mean(1)).astype(float)[:int(2.25 * fs)]; x = resample(x, int(len(x) / fs * SLOW * FS)); f, t = pw.harvest(x.copy(), FS, f0_floor=70, f0_ceil=200, frame_period=STEP * 1000); f = pw.stonemask(x, f, t, FS)
        self.sp, self.ap = np.log(pw.cheaptrick(x, f, t, FS) + 1e-16), pw.d4c(x, f, t, FS); k = [int(c / STEP) for c in CUTS]; self.parts = list(zip(k[:-1], k[1:])); self.tail = (int(2.28 / STEP), int(2.66 / STEP))
        voiced = np.where(f > 0, f, np.nan); self.f = np.interp(np.arange(len(f)), np.flatnonzero(f > 0), f[f > 0]); self.mid = np.nanmedian(voiced); self.level = np.median([self.sp[a:b].mean(1).max() for a, b in self.parts[1:9]])

    def stroke(self, i, n):
        """Stroke i, stretched to n frames: throat, breath, and how its pitch rises and falls."""
        a, b = self.parts[i]; q = np.linspace(a, b - 1, n); l = q.astype(int); w = (q - l)[:, None]; h = np.minimum(l + 1, b - 1); return self.sp[l] * (1 - w) + self.sp[h] * w, self.ap[l] * (1 - w) + self.ap[h] * w, np.interp(q, np.arange(len(self.f)), self.f) / self.f[a:b].mean()


def wander(n, seconds, size, rng): k = int(n * STEP / seconds) + 4; return np.interp(np.arange(n) * STEP / seconds, np.arange(k), rng.normal(0, size, k))


def phrase(T, force, rng, first=False):
    """One breath of laughter."""
    many = int(round(np.interp(force, [0, .4, .7, 1], [3, 6, 9, 15]) * rng.uniform(.65, 1.3))); S, A, F, last = [], [], [], -1; quick = np.interp(force, [0, 1], [.205, .150]) * rng.uniform(.93, 1.07); high = np.interp(force, [0, 1], [76, 104]) * rng.uniform(.95, 1.07); top = rng.uniform(.15, .45)
    for k in range(max(2, many)):
        p = k / max(1, many - 1); hard = force * np.interp(p, [0, top, .7, 1], [.55, 1, .7, .18]); pool = [i for i in (STRONG if hard > .38 else WEAK) if i != last]; i, j = rng.choice(pool, 2, replace=False); last = i; mix = rng.uniform(.15, .6)
        beat = quick * (1 + .45 * p ** 2) * rng.uniform(.88, 1.13) * (1.35 if k == 0 and rng.random() < .5 else 1); end = k == many - 1 and rng.random() < .6; beat *= rng.uniform(1.9, 2.8) if end else 1; n = max(18, int(beat / STEP)); (s1, a1, f1), (s2, a2, f2) = T.stroke(i, n), T.stroke(j, n)
        s = s1 * (1 - mix) + s2 * mix; q = np.linspace(0, 1, n); gap = np.exp(-((q - .0) / .10) ** 2) + np.exp(-((q - 1) / .10) ** 2); body = s.mean(1).max(); db = np.interp(hard, [0, .5, 1], [-21, -7, 0]) + rng.normal(0, 1.1); s = s + (T.level - body) * .8 + db / 4.343 - gap[:, None] * rng.uniform(.3, 1.1)
        if end: s -= (q ** 1.5 * 2.2)[:, None]
        fall = np.interp(p, [0, top, 1], [.97, 1.07, .84]); f = high * fall * rng.uniform(.95, 1.06) * (f1 * (1 - mix) + f2 * mix) ** rng.uniform(.7, 1.25) * (1 - (.14 * q if end else 0)); S.append(s); A.append(np.clip(a1 * (1 - mix) + a2 * mix + (1 - hard) * .12 * (1 + gap[:, None]), 0, 1)); F.append(f)
    S, A, F = np.concatenate(S), np.concatenate(A), np.concatenate(F); n = len(F); S = gaussian_filter1d(S, 1.1, axis=0); F = gaussian_filter1d(F, 1.4) * (1 + wander(n, .03, .007, rng) + wander(n, .6, .02, rng)); hz = np.linspace(0, FS / 2, S.shape[1])
    # his mouth opens and closes as he goes, and a quiet laugh is a dark one
    size = np.clip(1 + wander(n, .45, .035, rng) + (force - .6) * .05, .9, 1.1); bright = np.clip(hz / 1000 - .7, 0, 4); dark = (1 - force) * .30 + wander(n, .5, .10, rng); S = np.stack([np.interp(hz / z, hz, s) - bright * d for z, s, d in zip(size, S, dark)])
    edge = np.clip(np.minimum(np.arange(n) / 5, (n - 1 - np.arange(n)) / 8), 0, 1); return F, S + np.log(edge ** 2 + 1e-7)[:, None], A


def breath(T, force, rng):
    """He draws air in, through the same throat."""
    a, b = T.tail; n = int(rng.uniform(.32, .62) / STEP); q = np.linspace(b - 1, a, n).astype(int); u = np.linspace(0, 1, n); s = gaussian_filter1d(T.sp[q], 3, axis=0); s = s - s.mean(1, keepdims=True) + T.level - 3.2 + force * .9 + np.log((u ** .8 * np.clip((1 - u) / .15, 0, 1)) ** 2 + 1e-7)[:, None]; return np.zeros(n), s, np.ones_like(s)


def laughing(path, seconds, seed=7, arc=ARC):
    """`seconds` of him, mono, close to."""
    T = Throat(path); rng = np.random.default_rng(seed); still = lambda s: (np.zeros(int(s / STEP)), np.full((int(s / STEP), T.sp.shape[1]), np.log(1e-14)), np.ones((int(s / STEP), T.sp.shape[1]))); out, t = [still(.3)], .3
    while t < seconds:
        force = float(np.clip(np.interp(t + .8, *zip(*arc)) * rng.uniform(.72, 1.18), .08, 1.)); more = [phrase(T, force, rng)]
        if rng.random() < .35: more += [still(rng.uniform(.08, .22)), phrase(T, force * rng.uniform(.3, .55), rng)]   # it is not quite over yet
        rest = rng.uniform(.12, .5) if rng.random() < .7 else rng.uniform(.9, 1.9) * (1.3 - force); more += [still(rest), breath(T, force, rng), still(rng.uniform(.03, .1))]; out += more; t += sum(len(m[0]) for m in more) * STEP
    f, s, a = (np.concatenate([o[i] for o in out]) for i in range(3)); y = pw.synthesize(f.astype(float), np.exp(np.ascontiguousarray(s)), np.clip(np.ascontiguousarray(a), 0, 1).astype(float), FS, STEP * 1000)[:int(seconds * FS)]; y = sosfilt(butter(2, 50, 'highpass', fs=FS, output='sos'), y); return np.tanh(y / np.abs(y).max()) * .8


def outside(y, seed=3, near=.55):
    """In the open above the town: the houses answer first, the hills later, and he is never quite in the same place."""
    g = np.random.default_rng(seed); n = len(y); pan = np.interp(np.arange(n) / FS, np.arange(0, n / FS + 8, 4), g.uniform(-.3, .3, len(np.arange(0, n / FS + 8, 4)))); out = np.stack([y * np.sqrt((1 - pan) / 2), y * np.sqrt((1 + pan) / 2)], 1) * 1.414 * near; m = int(4.6 * FS); q = np.arange(m) / FS
    for c in (0, 1):
        h = np.zeros(m)
        for d, k in zip(g.uniform(.018, .11, 9), g.uniform(.10, .32, 9)): h[int(d * FS)] += k * g.choice([-1, 1])
        for d, k in ((.34, .16), (.61, .11), (.97, .07)): i = int(d * g.uniform(.96, 1.04) * FS); w = int(.05 * FS); h[i:i + w] += g.normal(0, 1, w) * np.hanning(w) * k / np.sqrt(w / 3)
        late = sosfilt(butter(1, 1900, fs=FS, output='sos'), g.normal(0, 1, m)) * np.exp(-q * 1.9) * np.clip(q / .09, 0, 1); h += late / np.sqrt((late ** 2).sum()) * .42; h = sosfilt(butter(1, 4200, fs=FS, output='sos'), h); out[:, c] += fftconvolve(y, h)[:n]
    return out


if __name__ == '__main__': sf.write(sys.argv[2], outside(laughing(sys.argv[1], float(sys.argv[3]) if len(sys.argv) > 3 else 131.5)), FS, 'PCM_24')
