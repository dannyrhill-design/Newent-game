"""How anybody in this game says more than one sentence: told, not read out.

A voice model that is given a whole paragraph goes through it at one pace, with the same rest after every full stop, and that is what
sounds like reading aloud. So each sentence is spoken by itself, at a pace of its own: short ones are given time, long ones run on, a
question lifts away. And no two rests are alike. The same words always come out the same."""
import re, zlib
import numpy as np

ENDS = re.compile(r'(?<=[.!?])["\u201d\u2019]?\s+')


def sentences(text): return [s for s in ENDS.split(text.strip()) if s]


def plan(text, wide=1.):
    """[(words, how fast beside the voice's own pace, seconds of rest after)]. wide: how long this person's rests are."""
    said = sentences(text); g = np.random.default_rng(zlib.crc32(text.encode())); out = []; last = 0
    for i, s in enumerate(said):
        n = len(s.split()); fast = (.93 if n <= 2 else .97 if n <= 4 else 1.0 if n <= 8 else 1.05) * (1.03 if s.endswith('?') else 1) * g.uniform(.97, 1.04)
        if n > 2 and i and len(said[i - 1].split()) > 8: fast *= .97   # a breath after a long one
        after = len(said[i + 1].split()) if i + 1 < len(said) else 0; rest = (.16 if n <= 2 else .27) + .13 * (after > 7) + .1 * s.endswith('?') + g.uniform(0, .16)
        if abs(rest - last) < .05: rest += .09
        last = rest; out.append((s, float(fast), float(rest * wide) if after else 0.))
    return out


def told(say, text, fs, wide=1.):
    """say(words, how fast) gives the sound of one sentence, trimmed. All of them, with their rests: (sound, [when each begins])."""
    parts, at, t = [], [], 0.
    for s, fast, rest in plan(text, wide): x = np.asarray(say(s, fast), float); at.append(round(t, 3)); parts += [x, np.zeros(int(rest * fs))]; t += len(x) / fs + rest
    return np.concatenate(parts), at
