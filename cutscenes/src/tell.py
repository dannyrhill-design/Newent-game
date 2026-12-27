"""The narrator's new lines for the opening, in the voice of the cinematic trailer (cinematic/src/voices.py).
Usage: tell.py <folder with the Kokoro models> <folder to write to>"""
import importlib.util, os, re, sys, json
import numpy as np
import soundfile as sf
# (when in the film, words, how fast, rest after a full stop, rest after a comma)
LINES = [(1.0, 'A thousand years ago, something older than the stars ruled this valley.', .90, .5, .16),
         (7.0, "He asked only that they kneel. Until one winter's night, a few of them stood up.", .96, .5, .18),
         (14.2, 'With fire, and five magic flowers, they cast the Forsaken down, and buried him deep.', .92, .5, .16),
         (24.0, 'Above him they built a town. It was a merry one, and in time, it forgot.', .95, .45, .16),
         (32.0, 'He did not forget. In the winter of twenty twenty-seven, he began to dream.', .95, .45, .16),
         (39.3, 'He dreamed of glass. And Newent went dark, inside the dream.', .92, .4, .2)]
LOUDER = 1.45   # "He" and "him" are the Forsaken here, and are to be leant on (Danny, 27 December 2026)


def stressed(mouth):
    """Has the voice itself lean on "he" and "him", which it otherwise swallows."""
    t = mouth.k.tokenizer; plain = t.phonemize; t.phonemize = lambda *a, **k: re.sub(r'(?<![^\s])h[ˈˌ]?ɪm(?![^\s,.])', 'hˈɪːm', re.sub(r'(?<![^\s])h[ˈˌ]?iː(?![^\s,.])', 'hˈiːː', plain(*a, **k)))


def lean(x, words, fs):
    """And a little louder there, coming and going softly."""
    g = np.ones(len(x))
    for (a, w), b in zip(words, [q for q, _ in words[1:]] + [len(x) / fs]):
        if w.strip('.,').lower() in ('he', 'him'): t = np.arange(len(x)) / fs; g = np.maximum(g, 1 + (LOUDER - 1) * np.clip(np.minimum((t - a + .05) / .05, (b + .03 - t) / .06), 0, 1))
    return x * g


if __name__ == '__main__':
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'cinematic', 'src', 'voices.py'); q = importlib.util.spec_from_file_location('trailer_voices', p); v = importlib.util.module_from_spec(q); q.loader.exec_module(v); FS, Mouth, narrator = v.FS, v.Mouth, v.narrator   # two files here are called voices.py
    m = Mouth(sys.argv[1]); stressed(m); L = []
    for i, (at, text, *how) in enumerate(LINES): x, words = narrator(m, text, *how); x = lean(x, words, FS); sf.write(f'{sys.argv[2]}/tell{i}.wav', x, FS); L.append(dict(at=at, text=text, length=round(len(x) / FS, 2), words=words)); print(at, round(at + L[-1]['length'], 2), text)
    json.dump(L, open(f'{sys.argv[2]}/tell.json', 'w'), indent=0)
