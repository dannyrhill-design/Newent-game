"""The Forsaken's laugh: one clear, unhurried voice that is enjoying itself, which is what makes it sinister.

Every stroke is a real "ha", "heh" or "hm" from his own speaking voice (LORD in voices.py), each said by itself and then set in the
rhythm of a laugh: a breath of air before the vowel, silence after it, falling in pitch as the breath runs out, and now and then the air
drawn in again. Nothing is made from a buzz, and nothing is laid under it: that is what sounded like an engine (Danny, 1 January 2027).
Usage: laughs.py <folder with the models> <folder to write to>: dry, one voice, 48 kHz, for the films. map/tools/make_kebab.py takes some of them for the game."""
import os, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, resample, sosfiltfilt
from kokoro_onnx import Kokoro
FS = 24000
LORD = {'bm_daniel': .6, 'am_onyx': .4}
SAID = {'ha': ('hˈɑː!', 'hˈɑ!', 'hˈɑː.'), 'hah': ('hˈa!', 'hˈʌ!'), 'heh': ('hˈɛ.', 'hˈə.'), 'hm': ('hˈəm.', 'hˈʌm.'), 'mwa': ('mwˈɑː!',), 'long': ('hˈɑːɑː...',)}

# a laugh is phrases, each in one breath: (the strokes, seconds from one to the next at its start and its end, pitch at its start and its end, loudness at both)
CHUCKLE = ('hm hm hm heh', .27, .36, 1.0, .9, .75, .45)
LAUGHS = {
    'chuckle-1': [CHUCKLE],
    'chuckle-2': [('hm hm heh heh heh', .25, .33, .98, .86, .7, .5)],
    'chuckle-3': [('heh', .3, .3, 1.02, 1.02, .8, .8), ('heh heh hm hm', .29, .4, .96, .86, .7, .4)],
    'slow-1': [('ha ha ha ha', .42, .52, 1.08, .9, 1, .8)],
    'slow-2': [('ha ha ha long', .5, .6, 1.02, .88, .95, .9)],
    'laugh-1': [('ha ha hah ha ha long', .29, .37, 1.1, .9, 1, .7)],
    'laugh-2': [('hm hm', .3, .3, .95, .97, .6, .7), ('ha ha hah hah ha ha long', .26, .36, 1.14, .9, 1, .65)],
    'laugh-3': [('mwa ha ha hah hah ha ha long', .27, .35, 1.16, .9, 1, .7)],
    'laugh-4': [('ha ha hah hah ha ha', .25, .32, 1.15, .95, 1, .8), ('ha ha ha long', .31, .42, 1.06, .86, .9, .55)],
    'laugh-5': [('mwa ha hah hah hah ha ha', .24, .3, 1.2, .98, 1, .85), ('ha hah hah ha ha long', .26, .38, 1.14, .88, .95, .6), ('hm hm heh', .32, .42, .94, .86, .5, .35)],
    'laugh-long': [('hm hm heh', .34, .34, .92, .97, .55, .7), ('ha ha ha', .42, .36, 1.0, 1.04, .8, .95), ('ha ha hah hah hah ha ha', .25, .31, 1.16, .98, 1, .85), ('mwa ha hah hah ha ha long', .26, .38, 1.18, .88, 1, .7), ('ha ha long', .4, .52, 1.0, .84, .7, .5), ('hm hm hm', .36, .48, .92, .82, .45, .28)],
}


class Laugher:
    def __init__(self, kokoro):
        style = sum(kokoro.get_voice_style(v) * w for v, w in LORD.items()).astype(np.float32); self.bank = {}
        for kind, ways in SAID.items():
            self.bank[kind] = []
            for p in ways:
                for speed in ((.95, 1.15) if kind not in ('long',) else (.75, .85)):
                    x, fs = kokoro.create(p, voice=style, speed=speed, lang='en-gb', is_phonemes=True); assert fs == FS; x = x.astype(float); e = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same')); on = np.flatnonzero(e > .03 * e.max()); x = x[max(0, on[0] - 700):on[-1]]; self.bank[kind].append(x / np.sqrt((x[np.abs(x) > .1 * np.abs(x).max()] ** 2).mean()))

    def stroke(self, rng, kind, pitch, room):
        """One of them, cut short in time for the next: the throat closes, as it does in a laugh."""
        x = self.bank[kind][rng.integers(len(self.bank[kind]))]; x = resample(x, int(len(x) / pitch)); peak = int(np.argmax(np.convolve(np.abs(x), np.ones(480) / 480, 'same'))); n = min(len(x), int(room * FS)); x = x[:n].copy(); shut = max(1, n - min(n, peak + int(.03 * FS))); x[n - shut:] *= np.cos(np.linspace(0, np.pi / 2, shut)) ** 1.3; return x

    def breath(self, rng, long=.42):
        """The air drawn in between two phrases."""
        n = int(long * FS); t = np.linspace(0, 1, n); a = sosfiltfilt(butter(2, [700, 2600], 'bandpass', fs=FS, output='sos'), rng.normal(0, 1, n)); return .09 * a / a.std() * np.sin(np.pi * t ** 1.5) ** 1.5

    def laugh(self, name, lower=1.1, quick=1., seed=5):
        """`lower`: how much deeper than he speaks; `quick`: how much faster the strokes follow each other."""
        rng = np.random.default_rng(seed + sum(map(ord, name))); out = np.zeros(int(20 * FS)); at = .05
        for i, (strokes, g0, g1, p0, p1, l0, l1) in enumerate(LAUGHS[name]):
            if i: b = self.breath(rng); j = int(at * FS); out[j:j + len(b)] += b; at += .36
            strokes = strokes.split(); m = max(1, len(strokes) - 1)
            for k, kind in enumerate(strokes):
                u = k / m; gap = (g0 + (g1 - g0) * u) * rng.uniform(.95, 1.06) / quick; loud = (l0 + (l1 - l0) * u) * rng.uniform(.9, 1.08) * (1.1 if k == min(1, m) else 1); end = k == m; x = self.stroke(rng, kind, (p0 + (p1 - p0) * u) * rng.uniform(.975, 1.025) / lower, 1.3 if kind == 'long' else gap * (1.5 if end else 1.0)); j = int(at * FS); out[j:j + len(x)] += loud * x; at += len(x) / FS if end else gap
            at += .12
        y = out[:int(at * FS)]; y = sosfiltfilt(butter(2, 75, 'highpass', fs=FS, output='sos'), y); return .7 * y / np.abs(y).max()


def torn(x):
    """How much of its loudness flutters 18 to 70 times a second, which is what an engine does: for comparing."""
    e = np.abs(x); e = sosfiltfilt(butter(2, 80, 'lowpass', fs=FS, output='sos'), e); return sosfiltfilt(butter(2, [18, 70], 'bandpass', fs=FS, output='sos'), e).std() / e.mean()


if __name__ == '__main__':
    folder, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); him = Laugher(Kokoro(f'{folder}/kokoro-v1.0.onnx', f'{folder}/voices-v1.0.bin'))
    for name in LAUGHS: x = him.laugh(name); sf.write(f'{out}/{name}.wav', resample(x, len(x) * 2), 48000, subtype='PCM_24'); print(f'{name:11} {len(x) / FS:5.2f} s   flutter {torn(x):.2f}')
