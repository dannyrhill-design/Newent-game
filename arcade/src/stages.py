"""The places the fighting games are fought in: long strips that join up with themselves, in layers that slide past at different speeds."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import drive, heads
from drive import box, disc, loft, fine
from flesh import Flesh, Solid, c_
HERE = os.path.dirname(os.path.abspath(__file__)); W = f'{HERE}/../work'; cos, sin, pi = np.cos, np.sin, np.pi
class Strip:
    """L metres long; what sticks out at one end comes in at the other."""
    def __init__(s, L, seed=1): s.s, s.L, s.r = Solid(), L, np.random.default_rng(seed)
    def put(s, q, x, z=0., k=1., rot=0., y=0.):
        v, f, c = np.vstack(q.v) * k, np.vstack(q.f), np.vstack(q.c); a, b = cos(rot), sin(rot); v = v @ np.array([[a, 0, -b], [0, 1, 0], [b, 0, a]]); lo, hi = v[:, 0].min() + x, v[:, 0].max() + x; s.s.add(v + [x, y, z], f, c)
        if lo < 0: s.s.add(v + [x + s.L, y, z], f, c)
        if hi > s.L: s.s.add(v + [x - s.L, y, z], f, c)
    def ground(s, z0, z1, col, spots=(), step=.05, lump=.02, grain=.16):
        """spots: (colour, size in metres, how much, threshold)."""
        nx, nz = int(s.L / step), int((z1 - z0) / step); g = lambda q: (lambda a: a / a.std())(nd.gaussian_filter(s.r.normal(0, 1, (nz, nx)), q / step, mode=('nearest', 'wrap'))); C = np.tile(c_(col), (nz, nx, 1)) * (1 + grain * (g(.06) * .5 + g(.5) * .5))[..., None]
        for c, q, k, t in spots: m = np.clip((g(q) - t) * 3, 0, 1)[..., None] * k; C = C * (1 - m) + c_(c) * (1 + .1 * g(.05))[..., None] * m
        H = lump * g(.25); C = np.concatenate([C, C[:, :1]], 1); H = np.concatenate([H, H[:, :1]], 1); X, Z = np.meshgrid(np.linspace(0, s.L, nx + 1), np.linspace(z0, z1, nz)); v = np.stack([X, H, Z], -1).reshape(-1, 3); i = np.arange((nz - 1) * (nx + 1)).reshape(nz - 1, nx + 1)[:, :-1].ravel(); w = nx + 1; s.s.add(v, np.r_[np.c_[i, i + w, i + 1], np.c_[i + 1, i + w, i + w + 1]], np.clip(C.reshape(-1, 3), 0, 1))
    def row(s, make, n, z, k=(.9, 1.1), rot=.3, x0=0., jit=.3):
        for i in range(n): s.put(make() if callable(make) else make[i % len(make)], (x0 + (i + s.r.uniform(-jit, jit)) * s.L / n) % s.L, z + s.r.uniform(-.1, .1), s.r.uniform(*k), s.r.uniform(-rot, rot))
def one(fn): return fn()
def cross(): s = Solid(); box(s, (0, .75, 0), (.2, 1.5, .14), '#9a9ab8'); box(s, (0, 1.08, 0), (.74, .2, .14), '#9a9ab8'); box(s, (0, .1, 0), (.6, .2, .4), '#7a7a98'); return s
def fence(L=2.): s = Solid(); [box(s, (0, y, 0), (L, .05, .05), '#2a2a44') for y in (.25, .95)]; [(disc(s, (x, .6, 0), .02, 1.2, '#2a2a44', 1, 6), disc(s, (x, 1.24, 0), .045, .12, '#3a3a5a', 1, 6, .0)) for x in np.arange(-L / 2, L / 2, .2)]; return s
def angel(): f = Flesh().rod([(0, 0, 0), (0, .5, 0)], .3, '#8a8aa8').rod([(0, .5, 0), (0, 1.2, 0), (0, 1.65, 0)], [.3, .19, .16], '#b8b8d0', .06).ball((0, 1.92, .03), .12, '#b8b8d0').rod([(.15, 1.6, .05), (.12, 1.4, .25), (.02, 1.52, .28)], .05, '#b8b8d0', .03, mirror=True); [f.rod([(.08, 1.55 - i * .05, -.12), (.42 + .05 * i, 1.95 - i * .22, -.2), (.5, 1.5 - i * .2, -.22)], [.06, .07, .02], '#a8a8c4', .02, mirror=True) for i in range(5)]; return Solid().flesh(f, step=.03, rough=.008, grain=.12)
def church():
    s = Solid(); w, r, g = '#6a6a90', '#3a3a62', '#ffd27a'; box(s, (0, 1.6, 0), (7, 3.2, 3), w); v = np.array([(-3.6, 3.2, 1.7), (3.6, 3.2, 1.7), (3.6, 5, 0), (-3.6, 5, 0)]); s.add(v[[0, 1, 2, 0, 2, 3]], [(0, 1, 2), (3, 4, 5)], r); box(s, (-4.6, 3, 0), (2.4, 6, 2.4), w); f = [(-5.9, 6, 1.3), (-3.3, 6, 1.3), (-4.6, 12.6, 0), (-3.3, 6, -1.3), (-5.9, 6, -1.3)]; s.add(np.array(f)[[0, 1, 2, 1, 3, 2, 4, 0, 2]], np.arange(9).reshape(-1, 3), r)
    for x in (-2, -.4, 1.2, 2.8): box(s, (x, 1.7, 1.51), (.6, 1.5, .04), g); disc(s, (x, 2.45, 1.51), .3, .04, g, 2)
    box(s, (-4.6, 4.7, 1.22), (.7, 1.0, .04), '#1a1a34'); return s
def facetree(k=0):
    """A tree with a face in its bark."""
    q = np.random.default_rng(k + 5); b, d = '#6a5648', '#3a2c2c'; f = Flesh().rod([(0, -.2, 0), (.05, 1.2, 0), (-.08, 3, 0), (.1, 5.6, 0)], [.85, .62, .58, .5], b, .1); [f.rod([(cos(a) * .4, .5, sin(a) * .4), (cos(a) * 1.0, .12, sin(a) * 1.0), (cos(a) * 1.6, -.05, sin(a) * 1.5)], [.24, .16, .05], b, .1) for a in np.linspace(.1, 3.05, 5)]
    m = .1 + .16 * (k % 3); f.ball((.2, 2.3, .5), (.15, .1, .2), d, .04, mirror=True, cut=True).ball((.2, 2.3, .42), .07, '#b8ff5a', .003, mirror=True).rod([(.08, 2.5, .58), (.36, 2.62 - .08 * (k % 2), .48)], .07, b, .04, mirror=True).rod([(0, 2.25, .55), (0, 1.95, .72)], [.09, .13], b, .05).ball((0, 1.55, .56), (.27, m, .26), d, .05, cut=True); [f.rod([(x, 1.55 + m * .8, .52), (x, 1.55 + m * .2, .54)], [.045, .008], '#a88a62', .01) for x in (-.14, 0, .14)]
    for a, y in ((.2, 3.2), (2.9, 3.6), (.6, 4.4), (2.4, 4.8)): e = np.array([cos(a) * 1.9, y + .9, .2 + q.uniform(0, .5)]); f.rod([(0, y, 0), e * [.55, 1, .5] - [0, .4, 0], e], [.24, .14, .04], b, .08); [f.rod([e * [.6, 1, .6] - [0, .3, 0], e * [.6, 1, .6] + [q.uniform(-.7, .7), q.uniform(.2, .8), .1]], [.07, .015], b, .04) for _ in range(3)]
    return Solid().flesh(f, step=.05, rough=.035, grain=.22, seed=k)
def trunk(c='#4a4060'): f = Flesh().rod([(0, -.2, 0), (.1, 2, 0), (0, 7, 0)], [.5, .32, .26], c, .1).rod([(0, 3, 0), (.9, 4.2, 0)], [.14, .04], c, .1).rod([(0, 3.8, 0), (-1.0, 4.8, 0)], [.12, .04], c, .1); return Solid().flesh(f, step=.07, rough=.04, grain=.2)
def shroom(c='#5affc8', k=1.): f = Flesh().rod([(0, 0, 0), (.03, .34, 0)], [.05, .04], '#e8e4f0').ball((.03, .36, 0), (.2, .11, .2), c, .02).rod([(.24, 0, .05), (.24, .2, .05)], .03, '#e8e4f0').ball((.24, .21, .05), (.12, .07, .12), c, .01); return Solid().flesh(f, step=.022, grain=.1)
def fern(c='#3a8a5a'): f = Flesh(); [f.rod([np.array([cos(a) * t * .7, .5 * sin(t * 2.4), sin(a) * t * .5]) for t in np.linspace(0, 1, 5)], [.03, .07, .07, .05, .01], c, .01) for a in np.linspace(0, 6.28, 10)[:-1]]; return Solid().flesh(f, step=.028, grain=.2)
def crystal(c='#8ae8ff', k=0):
    s = Solid(); q = np.random.default_rng(k)
    for i in range(6): a, h, r, t = q.uniform(0, 6.28), q.uniform(.8, 2.6), q.uniform(.14, .3), q.uniform(0, .5); n = 6; b = np.array([[cos(j / n * 6.283) * r, 0, sin(j / n * 6.283) * r] for j in range(n)]); top = np.array([cos(a) * t * h * .5, h, abs(sin(a)) * t * h * .3]); v = np.vstack([b, b + top * .78, [top]]); f = [(j, n + j, (j + 1) % n) for j in range(n)] + [((j + 1) % n, n + j, n + (j + 1) % n) for j in range(n)] + [(n + j, 2 * n, n + (j + 1) % n) for j in range(n)]; f = np.array(f); w = v[f].reshape(-1, 3) + [q.uniform(-.5, .5), -.1, 0]; s.add(w, np.arange(len(w)).reshape(-1, 3), np.repeat(np.clip(c_(c) * q.uniform(.6, 1.2, (len(f), 1)), 0, 1), 3, 0))
    return s
def weed(c='#2a8a7a'): f = Flesh(); [f.rod([(x + .16 * sin(t * 5 + x * 4), t * (1.6 + .6 * sin(x * 9)), 0) for t in np.linspace(0, 1, 7)], [.05, .08, .08, .07, .06, .04, .01], c, .01, flat=(1, 1, .5)) for x in (-.4, -.15, .1, .38)]; return Solid().flesh(f, step=.035, grain=.15)
def shell(): f = Flesh(); [f.rod([(0, .05, 0), (cos(a) * .42, .08 + sin(a) * .4, .05)], [.05, .09], '#ffc8d8' if i % 2 else '#fff0e8', .015) for i, a in enumerate(np.linspace(.15, 3.0, 9))]; return Solid().flesh(f, step=.022, grain=.05)
def cottage(k=0):
    s = Solid(); w, t, r = ['#f0e0b8', '#e8c89a', '#d8d0c0'][k % 3], '#4a2c1c', ['#8a5a2a', '#a8703a', '#7a4a34'][k % 3]; B, H = 4.2 + .4 * (k % 2), 2.3; box(s, (0, H / 2, -1), (B, H, 2), w); [box(s, (x, H / 2, .02), (.14, H, .08), t) for x in np.linspace(-B / 2 + .07, B / 2 - .07, 6)]; [box(s, (0, y, .02), (B, .13, .08), t) for y in (.1, 1.2, H)]; [box(s, (x, 1.7, .02), (.09, 1.15, .07), t) for x in (-1.3, 1.3)]
    rf = [(-B / 2 - .3, H - .15, .4), (B / 2 + .3, H - .15, .4), (B / 2 - .1, H + 1.7, -1), (-B / 2 + .1, H + 1.7, -1)]; n = 9
    for i in range(n): a, b = i / n, (i + 1) / n; P = np.array(rf, float); L = lambda q, o: [P[0] + (P[3] - P[0]) * q + [0, o, o], P[1] + (P[2] - P[1]) * q + [0, o, o]]; A, C = L(a, .07), L(b, 0); s.add(np.array([A[0], A[1], C[1], A[0], C[1], C[0]]), [(0, 1, 2), (3, 4, 5)], np.clip(c_(r) * (.8 + .1 * (i % 3)), 0, 1)); s.add(np.array([L(a, .07)[0], L(a, 0)[0], L(a, 0)[1], L(a, .07)[0], L(a, 0)[1], L(a, .07)[1]]), [(0, 1, 2), (3, 4, 5)], '#4a2c1c')
    dx = -.45 if k % 2 else .45; box(s, (dx, .85, .05), (.8, 1.7, .08), '#6a3a1c'); [box(s, (dx + q, .85, .1), (.03, 1.66, .03), t) for q in (-.2, 0, .2)]; [(box(s, (x, 1.62, .06), (.62, .6, .06), '#ffc84a'), box(s, (x, 1.62, .1), (.05, .6, .04), t), box(s, (x, 1.62, .1), (.62, .05, .04), t), box(s, (x, 1.27, .16), (.74, .07, .2), t)) for x in (-1.45, 1.45)]; box(s, (1.3, H + 1.6, -1), (.5, 1.2, .5), '#8a8078'); return s
def barrel(): s = Solid(); [disc(s, (0, .14 + i * .14, 0), .27 + .05 * sin((i + .5) / 6 * pi), .14, '#9a6232', 1, 16, .27 + .05 * sin((i + 1.5) / 6 * pi)) for i in range(5)]; [disc(s, (0, y, 0), .325, .05, '#4a4a58', 1, 16) for y in (.2, .58)]; return s
def cart(): s = Solid(); box(s, (0, .8, 0), (1.9, .5, .9), '#8a5a2e'); box(s, (0, 1.06, .45), (2., .07, .07), '#5a3a1c'); [disc(s, (x, .45, .52), .45, .08, '#5a3a1c', 2, 18) for x in (-.55, .6)]; [disc(s, (x, .45, .57), .36, .06, '#2a1a10', 2, 18) for x in (-.55, .6)]; [disc(s, (x, .45, .6), .09, .1, '#8a5a2e', 2) for x in (-.55, .6)]; s.flesh(Flesh().ball((-.3, 1.15, 0), (.7, .3, .4), '#e8c05a').ball((.4, 1.1, 0), (.5, .28, .4), '#e8c05a'), step=.05, rough=.05); return s
def stone(k=0): f = Flesh().rod([(0, -.1, 0), (.08 * (k % 3 - 1), 1.7 + .3 * (k % 2), 0)], [.42, .3], '#9a98a8', flat=(1, 1, .6)).ball((0, .02, .3), (.6, .12, .3), '#5a8a4a', .05); f.rod([(-.1, 1.2, .24), (.1, 1.2, .24), (.1, 1.0, .25), (-.06, 1.0, .26)], .025, '#4a4860', .01, cut=True); return Solid().flesh(f, step=.045, rough=.03, grain=.18, seed=k)
def pillar():
    s = Solid(); c = '#a89c8a'; box(s, (0, .2, 0), (1.15, .4, 1.0), c); box(s, (0, 5.3, 0), (1.2, .5, 1.0), c); [disc(s, (0, .62 + i * .5, 0), .38 + .02 * (i % 2), .48, np.clip(c_(c) * (.88 + .08 * ((i * 7) % 3)), 0, 1), 1, 16) for i in range(9)]; [disc(s, (0, y, 0), .46, .12, '#c89a3a', 1, 16) for y in (1.0, 4.4)]; s.add(*(lambda v, f, c_: (v * 1.5 + [0, 2.6, .34], f, c_))(*heads.skull('#c8bca0', '#5affe0'))); return s
def wall(L, H=6.):
    s = Solid(); q = np.random.default_rng(6); y = 0
    while y < H:
        h = q.uniform(.45, .7); x = 0
        while x < L - .01: w = min(q.uniform(.6, 1.3), L - x); w = L - x if L - x - w < .4 else w; box(s, (x + w / 2, y + h / 2, -.2 + q.uniform(-.03, .05)), (w - .05, h - .05, .5), np.clip(c_('#6a6480') * q.uniform(.75, 1.12), 0, 1)); x += w
        y += h
    return s
def hoard(): f = Flesh(); q = np.random.default_rng(1); f.ball((0, 0, 0), (1.1, .5, .6), '#d8982a'); [f.ball((x := q.uniform(-1, 1), .5 * (1 - x * x) ** .5 * q.uniform(.5, 1.05), q.uniform(.1, .5)), (.07, .03, .07), '#ffd84a', .004) for _ in range(70)]; f.ball((.3, .52, .2), .1, '#e83a5a', .003).ball((-.35, .48, .25), .09, '#4ae0ff', .003); return Solid().flesh(f, step=.032, grain=.15)
def coffin(): s = Solid(); box(s, (0, .35, 0), (2.2, .7, .9), '#8a8298'); box(s, (.1, .76, .05), (2.35, .14, 1.0), '#a89fb8', rot=.08); [box(s, (x, .35, .46), (.4, .4, .04), '#5a5468') for x in (-.75, 0, .75)]; return s
def torch(): s = Solid(); box(s, (0, 2.1, .1), (.1, .6, .1), '#4a3a30', tip=.35); disc(s, (0, 2.42, .2), .1, .16, '#6a6a78', 1, 10, .16); return s
def hills(st, col, h, base=0., z=0., trees=None, seed=0):
    q = np.random.default_rng(seed); x = np.linspace(0, st.L, 160); y = sum(a * sin(2 * pi * k * x / st.L + q.uniform(0, 6)) for k, a in ((1, .5), (2, .3), (3, .18), (7, .05))); y = base + h * (y - y.min()) / np.ptp(y); v = np.r_[np.c_[x, y, x * 0 + z], np.c_[x, x * 0 - 1, x * 0 + z]]; i = np.arange(159); st.s.add(v, np.r_[np.c_[i, i + 160, i + 1], np.c_[i + 1, i + 160, i + 161]], col); return lambda X: np.interp(X, x, y)
D = drive
def moon1a(s): s.ground(-3.2, 3.8, '#2e5a52', [('#3a7a5a', .5, .6, .2), ('#6a6a78', .8, .8, .7)]); s.row(fence, 10, -2.9, (1, 1), 0, 0, 0); s.row(D.grave, 9, -2.2, (.75, 1.), .4, .5); s.row(cross, 5, -1.7, (.8, 1.1), .4, 1.5); s.put(one(angel), 7.4, -1.9, 1.2, .3); s.put(one(angel), 16.8, -1.9, 1.2, -.3); s.row(D.deadtree, 4, -2.6, (1.1, 1.5), 3, 1.); s.row(D.turnip, 2, -1.5, (.8, .9), .2, 4.); s.row(lambda: fern('#2a6a5a'), 9, -1.6, (.6, .9), 3, .2)
def moon1b(s): H = hills(s, '#2a2a5a', 1.2, 1.2, -4, seed=2); s.put(one(church), 8.5, -3, .72, .15, .9); s.row(D.deadtree, 7, -1.5, (1., 1.6), 3, .8); hills(s, '#22204a', .7, .5, 0, seed=3)
def moon1c(s): hills(s, '#3a3478', 2.4, 1.6, 0, seed=4)
def moon2a(s): s.ground(-3.2, 3.8, '#2a4a34', [('#4a7a3a', .4, .7, .1), ('#4a3a34', .6, .7, .6)], lump=.035); T = [facetree(i) for i in range(3)]; s.row(T, 5, -2.4, (.95, 1.15), .3, 1., .15); s.row(shroom, 11, -1.6, (.8, 1.7), 3, .3); s.row(lambda: shroom('#ff8ad8'), 7, -1.4, (.7, 1.3), 3, .9); s.row(fern, 14, -1.7, (.7, 1.1), 3, .6)
def moon2b(s): s.row(lambda: trunk('#4a5a70'), 9, -1, (.9, 1.3), 3); hills(s, '#22404a', .8, .5, .5, seed=5); s.row(lambda: fern('#2a6a62'), 14, .8, (1., 1.6), 3)
def moon2c(s): s.row(lambda: trunk('#3a5a78'), 15, 0, (.8, 1.2), 3); hills(s, '#2a4a62', .8, .8, .5, seed=6)
def moon3a(s): s.ground(-3.2, 3.8, '#8a9ac0', [('#b8c8e8', .5, .7, .2), ('#5a6a9a', .9, .7, .6)], lump=.04); C = [crystal(k=i) for i in range(4)] + [crystal('#c89aff', 9)]; s.row(C, 8, -2.4, (.8, 1.4), .6); s.row(lambda: weed('#2a9a8a'), 9, -1.9, (.7, 1.1), .6, .7); s.row(shell, 7, -1.4, (.7, 1.2), .6, .4); s.row(D.ruin, 2, -2.9, (.9, .9), .2, 5.)
def moon3b(s): s.put(one(D.market), 5.5, -1, .8, .1, .4); s.row(D.ruin, 2, -.5, (.9, 1.1), .5, 13.); s.row(lambda: weed('#2a7a9a'), 9, .6, (1.2, 2.2), .5); hills(s, '#4a5aa0', .8, .3, 1., seed=7)
def moon3c(s): s.row([crystal('#5a7ad8', i) for i in range(4)], 9, 0, (1.4, 2.6), 1); hills(s, '#4a5ab0', 1.4, .8, .8, seed=8)
def hill1a(s):
    s.ground(-2.4, 5.8, '#a08a78', [('#80705e', .5, .6, .3), ('#b8a48c', .9, .6, .5), ('#6a8a3a', .5, .8, 1.5)], lump=.015); [s.put(cottage(i), 3.2 + i * 6, -2.3, 1.12, 0) for i in range(4)]; B = one(barrel); [s.put(B, x, z, 1.1) for x, z in ((.1, -1.9), (.7, -1.6), (6.3, -1.8), (17.9, -1.7), (18.5, -1.5))]; s.put(one(cart), 12.3, -1.6, 1.); s.row(lambda: fern('#6a9a3a'), 8, -1.9, (.5, .7), 3)
def hill1c(s):
    H = hills(s, '#a84a5a', 2.6, .8, -1, seed=12); x = np.linspace(0, s.L, 160); t = x[np.argmax([H(q) for q in x])]; P = one(D.pine); [s.put(P, (t + d) % s.L, -.9, .14, 0, H((t + d) % s.L) - .1) for d in np.linspace(-.7, .7, 9)]; hills(s, '#8a3a52', 1.2, .5, 0, seed=13)
def hill2a(s): s.ground(-2.4, 5.8, '#7a9a42', [('#a8a04a', .7, .6, .3), ('#b88a58', 1.1, .85, .45), ('#4a7a34', .4, .6, .7)], lump=.02); s.row([stone(i) for i in range(4)], 8, -2., (1., 1.35), .4, 0., .25); P = one(D.pine); s.row([P], 5, -2.7, (.75, .95), 3, 1.5); s.row(lambda: fern('#5a8a34'), 14, -1.9, (.7, 1.1), 3); s.row(lambda: D.bush('#5a8a34', '#ffd23a'), 5, -2.2, (.6, .8), 1, 2.5)
def hill2b(s): P = one(D.pine); hills(s, '#6a7a4a', 1.0, .8, -.5, seed=9); s.row([P], 9, 0, (.55, .8), 3)
def hill2c(s): hills(s, '#c8788a', 2.6, 1.2, -1, seed=10); hills(s, '#a86a7a', 1.4, .8, 0, seed=11)
def hill3a(s): s.ground(-2.4, 5.8, '#5a546c', [('#6a6480', .8, .6, .2), ('#3a3448', .4, .6, .8)], lump=.0, grain=.08); s.put(wall(24), 12, -2.5) if 0 else s.s.add(*(lambda w: (np.vstack(w.v) + [0, 0, -2.4], np.vstack(w.f), np.vstack(w.c)))(wall(24))); P = one(pillar); [s.put(P, x, -1.9) for x in (2, 8, 14, 20)]; T = one(torch); [s.put(T, x, -2.1) for x in (5, 11, 17, 23)]; h = one(hoard); [s.put(h, x, -1.6, k) for x, k in ((3.9, .8), (12.4, 1.), (21.8, .9))]; c = one(coffin); [s.put(c, x, -1.6, .9, .06) for x in (6.4, 16.2)]
COLD = dict(sun=[-2.5, 4, 3], sunColour=0xb8ccff, sunPower=3.2, fill=1.0, sky=0x8a9aff, ground=0x4a3a6a, rim=[-4, 3, -2], rimColour=0xb87aff, rimPower=1.6); WARM = dict(sun=[-2, 3, 4], sunColour=0xffeedd, sunPower=2.9, fill=1.2, sky=0xffc8d8, ground=0x6a4a5a, rim=[-4, 2, -1], rimColour=0xff7a4a, rimPower=1.6); HALL = dict(sun=[-2, 4, 4], sunColour=0xffc890, sunPower=2.6, fill=1.1, sky=0x7a8ad8, ground=0x5a3a4a, rim=[-4, 2, -1], rimColour=0x5affe0, rimPower=1.2)
# name: maker, length, height, metres below the ground line, pitch, light, haze (colour, amount)
LAYERS = dict(moon1a=(moon1a, 20, 6.2, .75, 14, COLD, None), moon1b=(moon1b, 18, 9.6, .0, 0, COLD, ('#2c2a6a', .45)), moon1c=(moon1c, 16, 4.4, .0, 0, COLD, ('#3a3488', .6)), moon2a=(moon2a, 20, 6.2, .75, 14, {**COLD, 'sunColour': 0xc8ffd8, 'rimColour': 0x5affc8}, None), moon2b=(moon2b, 18, 6.6, .0, 0, COLD, ('#1f5a62', .45)), moon2c=(moon2c, 16, 6.4, .0, 0, COLD, ('#3a8a8a', .6)), moon3a=(moon3a, 20, 6.2, .75, 14, COLD, None), moon3b=(moon3b, 18, 6.4, .0, 0, COLD, ('#3a5ac0', .5)), moon3c=(moon3c, 16, 6.4, .0, 0, COLD, ('#6a8ae8', .6)),
    hill1a=(hill1a, 24, 7.2, 2.05, 24, WARM, None), hill1c=(hill1c, 16, 4.4, .0, 0, WARM, ('#d8605a', .35)), hill2a=(hill2a, 24, 7.2, 2.05, 24, WARM, None), hill2b=(hill2b, 18, 5.4, .0, 0, WARM, ('#c88a7a', .35)), hill2c=(hill2c, 16, 4.4, .0, 0, WARM, ('#ffb08a', .45)), hill3a=(hill3a, 24, 7.2, 2.05, 24, HALL, None))
PX = 50
def draw(names):
    import multiprocessing as mp; mp.Pool(4).map(build, names)
    J = [dict(px=PX * 4, w=LAYERS[n][1], h=LAYERS[n][2], foot=LAYERS[n][3], pitch=LAYERS[n][4], yaw=-90, rough=.8, light=LAYERS[n][5], out=f'{W}/frames/st-{n}', frames=[dict(file=f'/arcade/work/models/st-{n}.glb')]) for n in names]; json.dump(J, open('/tmp/st.json', 'w')); subprocess.run(['node', f'{HERE}/shoot.mjs', '/tmp/st.json'], check=True)
def build(n): fn, L = LAYERS[n][:2]; s = Strip(L, sum(map(ord, n))); fn(s); q = s.s; q.v = [v - [L / 2, 0, 0] for v in q.v]; q.save(f'{W}/models/st-{n}.glb')
def finish(n, out):
    """Small, few colours, hazier the further away."""
    import sheet; c, m = sheet.small(f'{W}/frames/st-{n}/000.png', 4, 1.1, 1.08); hz = LAYERS[n][6]
    if hz: c = c * (1 - hz[1]) + c_(hz[0]) * hz[1]
    f = np.dstack([c, m]).astype(np.float32); q = sheet.few([f], 96 if not hz else 32)[0]; ys = np.where(q[..., 3].any(1))[0]; q = q[ys[0]:]; Image.fromarray(q).save(f'{out}/{n}.webp', lossless=True, quality=100, method=6); foot = round((LAYERS[n][2] - LAYERS[n][3]) * PX) - int(ys[0]); return dict(w=q.shape[1], h=q.shape[0], foot=foot)
if __name__ == '__main__':
    names = [n for n in LAYERS if len(sys.argv) < 2 or any(n.startswith(a) for a in sys.argv[1:])]; draw(names); out = f'{HERE}/../../map/src/arcade/art'; p = f'{W}/stages.json'; info = json.load(open(p)) if os.path.exists(p) else {}; info.update({n: finish(n, out) for n in names}); json.dump(info, open(p, 'w')); print(info)
