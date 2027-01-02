"""The narrator's new lines for the opening, in the voice of the cinematic trailer (cinematic/src/voices.py).
Usage: tell.py <folder with the Kokoro models> <folder to write to>"""
import importlib.util, os, re, sys, json
import numpy as np
import soundfile as sf
# (when in the film, [(words, how fast, rest after them)]): told, not read out. Every phrase has its own pace, and no two rests are alike (Danny,
# 1 January 2027: "check all spoken dialog for fluidity, it should sound real, not scripted")
LINES = [(1.0, [('A thousand years ago, this valley belonged to something older than the stars.', .97, 0)]),
         (7.0, [('All he ever asked was that they kneel.', 1.0, .42), ("Then one winter's night, a few of them stood up.", 1.03, 0)]),
         (13.9, [('They had fire, and they had five magic flowers.', 1.04, .28), ('It was enough.', .93, .55), ('They buried the Forsaken, deep.', .93, 0)]),
         (24.0, [('They built a town on top of him.', 1.0, .30), ('A merry little place.', 1.06, .50), ('And after a while, it forgot.', .94, 0)]),
         (31.6, [("He didn't.", .88, .62), ('And in the winter of twenty twenty-seven, he began to dream.', 1.0, 0)]),
         (38.3, [('He dreamed of glass.', .93, .48), ('And inside the dream, Newent went dark.', .97, 0)])]
LOUDER = 1.2   # "He" and "him" are the Forsaken here, and are to be leant on (Danny, 27 December 2026)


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
    for i, (at, said) in enumerate(LINES):
        X, words, s = [], [], 0.
        for text, fast, rest in said:
            x, w = narrator(m, text, fast, .3, .05); x = lean(x, w, FS); words += [[round(s + float(q), 2), k] for q, k in w]; X += [x, np.zeros(int(rest * FS))]; s += len(x) / FS + rest
        x = np.concatenate(X); sf.write(f'{sys.argv[2]}/tell{i}.wav', x, FS); text = ' '.join(q[0] for q in said); L.append(dict(at=at, text=text, length=round(len(x) / FS, 2), words=words)); print(at, round(at + L[-1]['length'], 2), text)
    json.dump(L, open(f'{sys.argv[2]}/tell.json', 'w'), indent=0)
