"""Speaks the trailer: the narrator's nineteen lines and the Forsaken's one word.
Usage: voices.py <folder with the Kokoro models> <output folder>. Kokoro-82M, Apache 2.0.

Writes line00.wav ... line18.wav, kneel.wav (24 kHz) and lines.json with each line's length and the moment every word of it begins."""
import json, os, re, sys
import numpy as np, soundfile as sf
from scipy.signal import resample
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path[:0] = [f'{REPO}/catacombs-sound', f'{REPO}/map/tools']
from voices import FS, LORD, Mouth, cut, even, finish, soft, throat   # catacombs-sound/voices.py
# Danny's script, 26 December 2026: (words, how fast, rest after a full stop, rest after a comma)
LINES = [('A thousand years ago, before there was a town, something ruled this valley.', .90, .5, .16),
         ('It was older than the stars. They called him… the Forsaken.', .88, .55, .3),
         ('He asked only that they kneel. And they knelt.', .90, .6, .1),
         ("Until one winter's night, when a few of them stood up.", .94, .4, .2),
         ("They had no army. They had fire, five magic flowers, and each other's names.", .92, .45, .22),
         ('They cast him down, into a dark place below. Buried deep. Hidden from view.', .88, .6, .2),
         ('Above him they built a town, and swore never to speak of it.', .96, .4, .16),
         ('The town was Newent. And in time, it forgot.', .94, .5, .12),
         ('But he did not forget. He lay in the dark, and listened. To the market. To the bells. To every name called home at dusk.', .92, .5, .2),
         ('The year is twenty twenty-seven.', .90, .4, .1),
         ('The lamps still burn. The fair still turns. And there is no one left to see.', .92, .5, .1),
         ('A thousand years is a long time to be hungry.', .90, .4, .1),
         ('He is back.', .78, .4, .1),
         ('One creature still remembers the old war. Find him.', 1.0, .4, .1),
         ('Wake what was planted. Find what was lost.', 1.0, .35, .1),
         ('And if you hear him calling, from beneath your feet… do not kneel.', .92, .4, .25),
         ('There is one thing nobody told you.', .92, .4, .1),
         ('You cannot leave.', .84, .4, .1),
         ('You never could.', .82, .4, .1)]


LOUDER, NOT_HIM = 1.45, {13}   # "he" and "him" are the Forsaken, and are leant on (Danny, 27 December 2026); line 13's "him" is the Beast


FARE = lambda p: re.sub(r'f([ˈˌ]?)eə(?!ɹ)', r'f\1ɛː', p)   # "fair" and "Fayre" as "fare", one steady vowel, not "fayer" (Danny, 1 January 2027)


def stressed(mouth, on=True):
    """Has the voice itself lean on "he" and "him", which it otherwise swallows."""
    t = mouth.k.tokenizer; plain = t.__dict__.setdefault('plain', t.phonemize)
    t.phonemize = (lambda *a, **k: re.sub(r'(?<![^\s])h[ˈˌ]?ɪm(?![^\s,.])', 'hˈɪːm', re.sub(r'(?<![^\s])h[ˈˌ]?iː(?![^\s,.])', 'hˈiːː', FARE(plain(*a, **k))))) if on else plain


def lean(x, words):
    """And a little louder there, coming and going softly."""
    g = np.ones(len(x)); t = np.arange(len(x)) / FS
    for (a, w), b in zip(words, [q for q, _ in words[1:]] + [len(x) / FS]):
        if w.strip('.,…').lower() in ('he', 'him'): g = np.maximum(g, 1 + (LOUDER - 1) * np.clip(np.minimum((t - a + .05) / .05, (b + .03 - t) / .06), 0, 1))
    return x * g


def trimmed(x): i = np.flatnonzero(np.abs(x) > .015 * np.abs(x).max()); a, b = max(0, i[0] - 240), min(len(x), i[-1] + 2400); return x[a:b], a / FS


def narrator(m, text, speed, sentence, clause):
    """The voice of the first trailer: bm_george a little lower, with a breath of a whisper inside it."""
    x, at = m.say(text, 'bm_george', speed, 1.10, sentence, clause, True); w, _ = m.say(text, 'af_nicole', speed, 1.10, sentence, clause); w = resample(w, len(x)); x = x + .24 * x.std() / w.std() * cut(w, 900, 'highpass'); x, lead = trimmed(finish(x)); return x, [[round(max(0, t - lead), 2), q] for t, q in at]


def kneel(m, rng):
    """One word, slow, from an enormous throat: a voice, the same voice an octave down, and a rumble that follows it."""
    x, _ = m.say('Kneel.', LORD, .55, 1.45); x, _ = trimmed(x); n = len(x); e = np.sqrt(np.convolve(x ** 2, np.hanning(2400) / 1200, 'same')); e /= e.max(); t = np.arange(n) / FS
    low, _ = trimmed(m.say('Kneel.', 'am_onyx', .62, 1.0)[0]); low = resample(low, n); rum = throat(np.interp(t, [0, t[-1] * .4, t[-1]], [46, 52, 34]), e, .6, rng); under = cut(x * (.5 + .5 * np.sin(2 * np.pi * 31 * t)), 420, 'lowpass')
    y = x / x.std() + .55 * under / under.std() + .35 * low / low.std() + .30 * rum / rum.std() * np.clip(e * 1.4, 0, 1); return soft(even(y, .2))


if __name__ == '__main__':
    models, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); m = Mouth(models); L = []
    for i, (text, speed, sentence, clause) in enumerate(LINES): stressed(m, i not in NOT_HIM); x, at = narrator(m, text, speed, sentence, clause); x = x if i in NOT_HIM else lean(x, at); sf.write(f'{out}/line{i:02d}.wav', x, FS); L.append(dict(text=text, length=round(len(x) / FS, 2), words=at)); print(i, L[-1]['length'], text, flush=True)
    stressed(m, False); x = kneel(m, np.random.default_rng(7)); sf.write(f'{out}/kneel.wav', x, FS); print('kneel', len(x) / FS); L.append(dict(text='Kneel.', length=round(len(x) / FS, 2), words=[])); json.dump(L, open(f'{out}/lines.json', 'w'), indent=0); print('all', sum(l['length'] for l in L))
