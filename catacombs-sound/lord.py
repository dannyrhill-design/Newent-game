"""The Forsaken speaks with the throat he laughs with (Danny, 1 January 2027, 22:19: "Adjust the Forsakens voice to match the laugh").

The words come from the speech model (LORD in voices.py), each phrase at its own pace. Then the voice is taken apart into pitch, shape of the throat and
breath, and put together as the man of laugh C has them: as low as he laughs, a chest as large, his colour, and his roughness. Nothing is
laid under it and nothing is made from a buzz. The trailer's "Kneel" stays as it is (Danny, 22:21: "Keep the kneel").
Usage: lord.py <folder with the models> <laugh C's recording, 4-167571-A.wav> <folder to write to>: 48 kHz, close to, no echo."""
import os, sys
import numpy as np, pyworld as pw, soundfile as sf
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, resample, resample_poly, sosfiltfilt
RATE, STEP, SLOW, LORD = 48000, 5., 1.22, {'bm_daniel': .6, 'am_onyx': .4}
# his lines: [(words, pace, rest after)]
LINES = dict(
    returned=[('The Forsaken has returned.', .84, .85), ('The destruction of Newent is complete,', .90, .30), ('as was prophesied.', .80, 0)],
    failed=[('You have failed.', .78, 1.75), ('The Forsaken is dead.', .78, 0)],
    where_next=[('Where next?', .84, 0)])


def colour(sp, f): v = f > 0; s = np.log(sp[v] + 1e-16); loud = s.mean(1); s = s[loud > np.percentile(loud, 30)]; return gaussian_filter1d((s - s.mean(1, keepdims=True)).mean(0), 22)   # about 500 Hz wide: his colour, not his vowel


class Lord:
    def __init__(self, recording):
        x, fs = sf.read(recording); x = (x if x.ndim == 1 else x.mean(1)).astype(float)[:int(1.75 * fs)]; x = resample(x, int(len(x) / fs * SLOW * RATE)); f, t = pw.harvest(x, RATE, f0_floor=70, f0_ceil=200, frame_period=STEP); f = pw.stonemask(x, f, t, RATE)
        self.colour = colour(pw.cheaptrick(x, f, t, RATE), f); self.rough = np.median(pw.d4c(x, f, t, RATE)[f > 0], 0); k = f[f > 0]; self.shake = float(np.std(np.diff(np.log(k))[np.abs(np.diff(np.log(k))) < .1]))

    def wear(self, x, rng, pitch=80., chest=.90, much=.75):
        """x: a man speaking, 48 kHz. chest: his formants against the speaker's; much: how far the colour goes over to the laugh's."""
        x = x.astype(float); f, t = pw.harvest(x, RATE, f0_floor=50, f0_ceil=260, frame_period=STEP); f = pw.stonemask(x, f, t, RATE); sp, ap = pw.cheaptrick(x, f, t, RATE), pw.d4c(x, f, t, RATE); v = f > 0; bins = np.arange(sp.shape[1]); s = np.log(sp + 1e-16); s = np.stack([np.interp(bins / chest, bins, q) for q in s]); ap = np.stack([np.interp(bins / chest, bins, q) for q in ap])
        turn = np.clip(self.colour - colour(np.exp(s), f), -2.6, 2.6) * much; hz = bins / bins[-1] * RATE / 2; turn *= np.interp(hz, [0, 60, 120, 6000, 9000], [0, .5, 1, 1, .3]); s += turn - turn[hz < 4000].mean()
        mid = np.median(f[v]); n = len(f); far = np.log2(np.maximum(f, 1) / mid); slow = np.interp(np.arange(n), np.arange(0, n + 60, 60), rng.normal(0, .018, len(np.arange(0, n + 60, 60)))); new = np.where(v, pitch * 2 ** (1.12 * far + slow) * np.exp(rng.normal(0, self.shake * .55, n)), 0.)
        force = s.mean(1); force = np.clip((force - np.percentile(force[v], 10)) / (np.ptp(np.percentile(force[v], [10, 90])) + 1e-6), 0, 1); ap[v] = np.clip(np.maximum(ap[v], self.rough * (.55 + .35 * (1 - force[v]))[:, None]), 0, 1); return pw.synthesize(new, np.exp(np.ascontiguousarray(s)), np.ascontiguousarray(ap), RATE, STEP)

    def say(self, mouth, said, rng, **how):
        out = []
        for words, pace, rest in said:
            x, _ = mouth.say(words, LORD, pace, 1., .35, .08); x = resample_poly(x, 2, 1); loud = np.flatnonzero(np.abs(x) > .01 * np.abs(x).max()); x = x[max(0, loud[0] - 1400):loud[-1] + 3500]; y = self.wear(x, rng, **how); y = y / np.sqrt((y[np.abs(y) > .05 * np.abs(y).max()] ** 2).mean()); w = 900; y[:w] *= np.linspace(0, 1, w); y[-w:] *= np.linspace(1, 0, w); out += [y, np.zeros(int(rest * RATE))]
        y = sosfiltfilt(butter(2, 45, 'highpass', fs=RATE, output='sos'), np.concatenate(out)); return np.tanh(y * .30 * 1.2) / 1.2


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import voices; models, recording, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); mouth, lord = voices.Mouth(models), Lord(recording)
    for name, said in LINES.items(): y = lord.say(mouth, said, np.random.default_rng(5)); sf.write(f'{out}/{name.replace("_", "-")}.wav', y, RATE, subtype='PCM_24'); print(name, round(len(y) / RATE, 2), 's')
