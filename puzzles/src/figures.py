"""The river crossing's painted figures: wolf, goat, cabbage, ferryman and boat. python3 figures.py [name ...] writes ../out/<name>.glb"""
import os, sys
import numpy as np
from carve import Carving
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out')
def tufts(p, k=.05, f=5.): return k * (np.abs(np.sin(p[..., 1] * f * .6 + p[..., 2] * f + 1.3 * np.sin(p[..., 0] * 3))) - .5)
def furred(c, k=.05, f=5., where=None):
    """Scores the whole figure with a knife, as fur."""
    old = c.one
    def one(q, p): d = old(q, p); return d + (tufts(p, k, f) * (1 if where is None else where(p)) if q[6] >= .2 else 0)
    c.one = one; return c
def eyes(c, at, r, iris='#d9a21c'): c.ball(at, r, iris, .02, True); a = np.array(at) + [r * .35, 0, r * .62]; return c.ball(a, r * .55, '#060505', .01, True)
def wolf():
    c = Carving(); G, D, L, B = '#5a5c62', '#2b2c31', '#a7a093', '#0c0b0c'
    c.ball((0, 4.6, -.2), (1.35, 1.55, 2.3), G, .5).ball((0, 5.0, 1.7), (1.45, 1.8, 1.35), G, .8).ball((0, 4.4, 2.45), (.95, 1.3, .75), L, .5).ball((0, 4.6, -2.3), (1.2, 1.35, 1.2), G, .6).cap((0, 6.1, -2.3), (0, 6.5, 1.6), .5, .75, D, .6)
    c.cap((0, 5.6, 2.1), (0, 7.3, 3.1), 1.35, .95, G, .7).ball((0, 7.6, 3.5), (1.12, .98, 1.05), G, .35).cap((0, 7.35, 4.2), (0, 7.05, 5.55), .62, .36, G, .35).cap((0, 6.95, 4.1), (0, 6.78, 5.3), .46, .24, L, .2).ball((0, 7.22, 5.78), (.24, .2, .2), B, .05).ball((.62, 7.05, 3.75), (.5, .55, .6), L, .25, True)
    c.cap((.62, 8.2, 3.2), (.86, 9.5, 2.95), .46, .08, D, .2, (1, 1, .5), True).cap((.66, 8.25, 3.36), (.84, 9.1, 3.12), .24, .05, '#6d5650', .05, (1, 1, .5), True); eyes(c, (.52, 7.78, 4.28), .17); c.cap((.3, 8.02, 4.45), (.85, 8.2, 4.1), .13, .1, D, .1, m=True)
    for x in (-1, 1): c.cap((x * .2, 6.72, 5.2), (x * .24, 6.4, 5.2), .09, .02, '#efe6cf', .02)
    c.cap((.72, 4.4, 1.9), (.78, 2.2, 1.75), .62, .36, G, .35, m=True).cap((.78, 2.2, 1.75), (.8, .4, 1.95), .34, .27, L, .2, m=True).ball((.8, .28, 2.2), (.42, .3, .6), G, .2, True)
    c.cap((.75, 4.2, -2.2), (.85, 2.6, -1.7), .85, .5, G, .4, m=True).cap((.85, 2.6, -1.7), (.82, 1.6, -2.7), .42, .28, G, .3, m=True).cap((.82, 1.6, -2.7), (.82, .4, -2.4), .27, .25, L, .2, m=True).ball((.82, .28, -2.1), (.42, .3, .6), G, .2, True)
    c.line([(0, 5.1, -3.2), (.15, 4.1, -4.3), (.3, 2.7, -4.8), (.3, 1.9, -5.3)], [.4, .72, .62, .12], G, .4).cap((.3, 2.6, -4.85), (.3, 1.75, -5.4), .5, .1, D, .3)
    return furred(c, .11, 4.2, lambda p: np.where(p[..., 1] > 1, 1, .2) * np.where((p[..., 2] > 3.6) & (p[..., 1] > 6.4), .1, 1)), 12000
def goat():
    c = Carving(); W, C, H, B = '#d8cfbb', '#8a5a34', '#57493a', '#14100e'
    c.ball((0, 4.9, -.2), (1.5, 1.6, 2.5), W, .5).ball((0, 5.1, 1.6), (1.3, 1.5, 1.1), W, .6).ball((0, 5.2, -2.1), (1.3, 1.4, 1.1), C, .5).cap((0, 6.35, -2.2), (0, 6.35, 1.2), .35, .35, C, .4)
    c.cap((0, 5.7, 1.9), (0, 7.7, 2.9), 1.0, .62, W, .6).ball((0, 8.1, 3.3), (.74, .78, .85), W, .3).cap((0, 7.9, 3.8), (0, 7.3, 4.9), .55, .4, W, .3).cap((0, 8.25, 3.95), (0, 7.62, 5.05), .22, .2, C, .15).ball((.16, 7.36, 5.24), (.09, .06, .07), B, .03, True).cap((0, 7.06, 5.15), (.0, 7.02, 5.2), .13, .13, '#b98d80', .1)
    c.cap((0, 6.95, 4.5), (0, 5.7, 4.75), .3, .03, '#efe8d6', .15).cap((.62, 8.3, 3.05), (1.75, 7.9, 2.75), .27, .1, C, .12, (1, 1, .6), True); eyes(c, (.55, 8.25, 3.85), .15, '#caa53a')
    t = np.linspace(0, 1, 9); c.line([(.3 + .32 * k, 8.75 + 1.75 * np.sin(k * 2.1), 3.15 - 2.0 * k ** 1.3) for k in t], .27 * (1 - t) + .06, H, .03, True)
    c.cap((.72, 4.5, 1.6), (.72, 2.6, 1.6), .5, .28, W, .3, m=True).cap((.72, 2.6, 1.6), (.72, .7, 1.7), .25, .2, W, .15, m=True).cap((.72, .5, 1.72), (.72, .2, 1.8), .27, .33, B, .08, m=True)
    c.cap((.75, 4.5, -2.0), (.8, 2.8, -1.8), .75, .36, W, .35, m=True).cap((.8, 2.8, -1.8), (.78, 1.9, -2.4), .3, .24, W, .2, m=True).cap((.78, 1.9, -2.4), (.78, .7, -2.25), .22, .2, W, .15, m=True).cap((.78, .5, -2.22), (.78, .2, -2.12), .27, .33, B, .08, m=True).cap((0, 5.9, -3.0), (0, 6.6, -3.5), .28, .1, W, .2)
    ring = lambda p: .025 * np.sin(p[..., 1] * 11 + p[..., 2] * 9) * (p[..., 1] > 8.85); old = c.one; c.one = lambda q, p: old(q, p) + (ring(p) if q[6] == .03 else 0)
    c.fn(boxed(lambda p: np.maximum(np.hypot(np.hypot(p[..., 0], (p[..., 2] - 2.35) * .95 + (p[..., 1] - 6.6) * .3) - .87, (p[..., 1] - 6.6) * 1.0 + (p[..., 2] - 2.35) * .45) - .13, -9), (-1.2, 5.8, 1), (1.2, 7.4, 3.6)), '#7a1f1a', .05).ball((0, 5.72, 3.35), .27, '#c9992f', .03)
    return furred(c, .07, 3.6, lambda p: np.where((p[..., 1] > 2.8) & (p[..., 1] < 7.2), 1, 0)), 12000
def boxed(f, lo, hi): f.box = (lo, hi); return f
def cabbage():
    c = Carving(); c.ball((0, 2.4, 0), (1.75, 1.75, 1.75), '#a9c77a', .1); r = np.random.default_rng(4)
    def leaf(d, R, wide, tilt, seed):
        d = d / np.linalg.norm(d); up = np.array([0, 1., 0]); x = np.cross(up, d); x /= np.linalg.norm(x) + 1e-9; y = np.cross(d, x); o = np.array([0, 2.4, 0]) + d * tilt
        def f(p):
            q = p - o; n = np.linalg.norm(q, axis=-1); u, v, w = q @ x, q @ y, q @ d; a = np.arctan2(u, v); ang = np.arctan2(np.hypot(u, v), w); vein = .05 * (np.exp(-(u / .07) ** 2) + .6 * np.exp(-((np.abs(np.sin(v * 2.6 - np.abs(u) * 1.8))) / .16) ** 2)) * (ang < wide); ruff = .11 * np.sin(a * 11 + seed) * np.clip(ang / wide - .55, 0, 1) * 2
            shell = np.abs(n - R - ruff - .35 * np.clip(ang / wide - .5, 0, 1) ** 2) - .075 - vein; return np.maximum(shell, (ang - wide * (1 + .06 * np.sin(a * 7 + seed))) * R) * .7
        return boxed(f, o - R - .6, o + R + .6)
    for i in range(5): a = i * 1.257 + .3; c.fn(leaf(np.array([np.sin(a), .55 + .25 * (i % 2), np.cos(a)]), 1.86 + .035 * i, .95, .05, i), ['#8fb35c', '#7ea64e'][i % 2], .05)
    for i in range(6): a = i * 1.047; c.fn(leaf(np.array([np.sin(a), -.05 + .2 * (i % 2), np.cos(a)]), 2.05 + .05 * i, 1.0, .12 + .05 * (i % 3), i + 9), ['#4f7f38', '#3f6f33', '#5e8c3f'][i % 3], .05)
    c.cap((0, .15, 0), (0, .9, 0), .55, .7, '#c9cfa0', .2); return c, 16000
def ferryman():
    c = Carving(); K, S = '#23262c', '#a98a6e'
    c.cap((0, .7, 0), (0, 4.6, 0), 1.75, 1.15, K, .4).cap((0, 4.5, 0), (0, 6.2, .1), 1.2, 1.0, K, .5).ball((0, 6.3, .05), (1.75, .8, 1.0), K, .5).ball((0, 7.75, .2), (1.15, 1.3, 1.2), K, .4).cap((0, 8.6, -.2), (0, 9.2, -.75), .7, .15, K, .4)
    c.cut(boxed(lambda p: np.maximum(np.linalg.norm((p - [0, 7.6, 1.15]) / [.8, 1.0, 1.0], axis=-1) - 1, -9) * .8, (0, 0, 0), (0, 0, 0)))
    c.cap((1.45, 6.2, .1), (1.7, 4.9, 1.1), .62, .55, K, .35, m=True).cap((1.7, 4.9, 1.1), (1.1, 5.1, 2.1), .55, .62, K, .3, m=True).ball((1.0, 5.1, 2.35), (.3, .32, .32), S, .08, True).ball((0, .2, 0), (1.95, .35, 1.95), K, .3)
    fold = lambda p: .09 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 13 + p[..., 1] * .5) * np.clip((5.5 - p[..., 1]) / 3, 0, 1); old = c.one; c.one = lambda q, p: old(q, p) + (fold(p) if q[6] >= .3 else 0); return c, 9000
def face():
    """What is under the hood: two small lights are added by the game."""
    c = Carving(); c.ball((0, 0, 0), (.62, .85, .6), '#3a3230', .1).cap((0, .05, .55), (0, -.12, .78), .1, .14, '#3a3230', .15); return c, 1200
def boat():
    L, W, H = 11.5, 3.9, 2.5; c = Carving(); wood, pale, dark = '#6a4527', '#8d6237', '#3a2414'
    wide = lambda z: W * np.sqrt(np.clip(1 - np.abs(z / L) ** 2.6, 0, 1)) + .001
    sheer = lambda z: H + 1.5 * np.abs(z / L) ** 2.5
    def hull(p, inn=0.): x, y, z = p[..., 0], p[..., 1], p[..., 2]; b = wide(z) - inn; k = np.clip((y - inn) / H, 0, 2); w = b * np.clip(k + .02, 0, 1) ** .42; d = np.maximum(np.abs(x) - w, inn - y); return d * .62
    plank = lambda p: .06 * (np.abs((p[..., 1] * 1.55) % 1 - .5) * 2) ** 6
    c.fn(boxed(lambda p: np.maximum(np.maximum(np.maximum(hull(p) + plank(p), -hull(p, .38)), p[..., 1] - sheer(p[..., 2])), np.abs(p[..., 2]) - L + .1), (-W - .4, -.3, -L - .4), (W + .4, H + 2, L + .4)), wood, .05)
    c.fn(boxed(lambda p: np.maximum(np.hypot(np.abs(p[..., 0]) - wide(p[..., 2]) + .12, p[..., 1] - sheer(p[..., 2])) * .7 - .2, np.abs(p[..., 2]) - L + .25), (-W - .5, 1, -L - .4), (W + .5, H + 2, L + .4)), pale, .06)
    def slab(z0, z1, y, t=.16): return boxed(lambda p: np.maximum(np.maximum(np.abs(p[..., 1] - y) - t, np.abs(p[..., 2] - (z0 + z1) / 2) - (z1 - z0) / 2), hull(p) + .12), (-W, y - .3, z0), (W, y + .3, z1))
    for z0, z1, y in ((-9.6, -6.2, 1.95), (7.2, 9.6, 2.1)): c.fn(slab(z0, z1, y), pale, .03)
    for i in range(7): c.fn(slab(-6.0 + i * 1.9, -4.25 + i * 1.9, .62, .12), dark if i % 2 else wood, .02)
    for z in (-L + .2, L - .2): c.cap((0, .7, z * .93), (0, 5.2, z * 1.02), .34, .26, dark, .12)
    return c, 14000
ALL = dict(wolf=wolf, goat=goat, cabbage=cabbage, ferryman=ferryman, face=face, boat=boat)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[1:] or ALL: c, t = ALL[n](); print(n, c.build(f'{OUT}/{n}.glb', dict(boat=.1, face=.05).get(n, .075), t, rough=.55), flush=True)
