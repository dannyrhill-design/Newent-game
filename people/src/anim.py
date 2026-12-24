"""Movement: small helpers for poses that change with time and come round again."""
import numpy as np
def ease(x): x = np.clip(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10)
def lerp(a, b, k):
    if isinstance(a, dict): return {q: lerp(a[q], b[q], k) if q in a and q in b and not isinstance(a[q], str) else (a.get(q, b.get(q)) if k < .5 else b.get(q, a.get(q))) for q in {**a, **b}}
    return np.asarray(a, float) * (1 - k) + np.asarray(b, float) * k
def track(keys, dur, t, hands=False):
    """keys: [(time, value)], each held or eased to the next; loops. A third item is how long the change into it takes."""
    keys = sorted(keys, key=lambda k: k[0]); prev = keys[-1]
    for k in keys:
        if t < k[0]: break
        prev = k
    i = keys.index(prev); 
    if t < keys[0][0]: prev, nxt, t0 = keys[-1], keys[0], keys[-1][0] - dur
    else: nxt = keys[(i + 1) % len(keys)]; t0 = prev[0]
    t1 = nxt[0] if nxt[0] > t0 else nxt[0] + dur; mv = nxt[2] if len(nxt) > 2 else min(1.2, t1 - t0); k = float(ease((t - (t1 - mv)) / max(mv, 1e-6))); arc = nxt[3] if len(nxt) > 3 else (0, 0, 0)
    if hands: return prev[1] if k <= 0 else nxt[1] if k >= 1 else dict(mix=(prev[1], nxt[1], k), arc=arc)
    return lerp(prev[1], nxt[1], k)
class Wob:
    """Smooth noise that repeats every dur seconds."""
    def __init__(s, dur, seed=0): r = np.random.default_rng(seed); s.d = dur; s.r = r; s.c = {}
    def __call__(s, name, t, lo=.1, hi=.6, n=4):
        if name not in s.c:
            a, b = max(1, int(round(lo * s.d))), max(2, int(round(hi * s.d))); f = s.r.integers(a, b + 1, n); s.c[name] = (f, s.r.uniform(0, 6.283, n), s.r.uniform(.4, 1, n))
        f, p, a = s.c[name]; return float((a * np.sin(6.283185 * f * t / s.d + p)).sum() / a.sum() * 1.3)
    def beat(s, t, every, phase=0.): n = max(1, round(s.d / every)); return 6.283185 * (n * t / s.d + phase)
def blink(t, times, w=.16):
    b = 0.
    for x in times: b = max(b, 1 - abs(t - x) / w)
    return float(np.clip(b * 1.6, 0, 1))
def talk(t, spans, seed=0):
    """Mouth opening while speaking, 0 to 1."""
    for a, b in spans:
        if a < t < b: e = min(1, (t - a) / .2, (b - t) / .2); return float(e * np.clip(.42 + .38 * np.sin(t * 17 + seed) * np.sin(t * 5.3 + seed * 2) + .3 * np.sin(t * 11.1), .03, 1))
    return 0.
def pulse(t, a, b, r=.35): return float(ease((t - a) / r) * ease((b - t) / r))
