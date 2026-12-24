"""Cars and roadside things for the driving game. Metres, facing +z, y up, wheels on y = 0."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'people', 'src'))
from flesh import Flesh, Solid, c_
R = np.random.default_rng(4); sin, cos, pi = np.sin, np.cos, np.pi
def loft(st, col, n=40, two=None):
    """A smooth body through cross-sections (z, half width, bottom, top, squareness). two: (height, colour) paints everything above that height."""
    V, F, C = [], [], []; a = np.linspace(0, 2 * pi, n, endpoint=False)
    for z, w, y0, y1, p in st: q = 2 / p; x = np.sign(cos(a)) * np.abs(cos(a)) ** q * w; y = (y0 + y1) / 2 + np.sign(sin(a)) * np.abs(sin(a)) ** q * (y1 - y0) / 2; V += list(np.c_[x, y, np.full(n, z)])
    m = len(st)
    for j in range(m - 1):
        for i in range(n): k = (i + 1) % n; F += [(j * n + i, j * n + k, (j + 1) * n + k), (j * n + i, (j + 1) * n + k, (j + 1) * n + i)]
    for j, s in ((0, 1), (m - 1, -1)): c = len(V); V.append((0, (st[j][2] + st[j][3]) / 2, st[j][0])); F += [(c, j * n + (i + 1) % n, j * n + i)[::s] for i in range(n)]
    V = np.array(V, float); C = np.tile(c_(col), (len(V), 1))
    if two: C[V[:, 1] > two[0]] = c_(two[1])
    return V, np.array(F), C
def fine(st, k=6):
    """More cross-sections in between, on a smooth curve."""
    from scipy.interpolate import PchipInterpolator; st = np.array(st, float); t = np.arange(len(st)); return PchipInterpolator(t, st)(np.linspace(0, len(st) - 1, (len(st) - 1) * k + 1))
def box(s, at, size, col, rot=0., tip=0.):
    x, y, z = np.array(size) / 2; v = np.array([[a * x, b * y, c * z] for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]); f = np.array([(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]); w = v[f].reshape(-1, 3); c, q = cos(rot), sin(rot); w = w @ np.array([[c, 0, -q], [0, 1, 0], [q, 0, c]]); c, q = cos(tip), sin(tip); w = w @ np.array([[1, 0, 0], [0, c, q], [0, -q, c]]); s.add(w + at, np.arange(36).reshape(-1, 3), col)
def disc(s, at, r, w, col, axis=0, n=20, r2=None):
    """A drum. axis: 0 across, 1 upright, 2 along."""
    a = np.linspace(0, 2 * pi, n, endpoint=False); r2 = r if r2 is None else r2; v = np.vstack([np.c_[np.full(n, -w / 2), cos(a) * r, sin(a) * r], np.c_[np.full(n, w / 2), cos(a) * r2, sin(a) * r2], [[-w / 2, 0, 0], [w / 2, 0, 0]]]); f = []
    for i in range(n): k = (i + 1) % n; f += [(i, k, n + k), (i, n + k, n + i), (2 * n, k, i), (2 * n + 1, n + i, n + k)]
    v = np.roll(v, axis, 1) if axis else v; f = np.array(f); w_ = v[f].reshape(-1, 3); s.add(w_ + at, np.arange(len(w_)).reshape(-1, 3), col)
def wheel(s, x, z, r=.33, w=.2, rim='#d8d8e0'): sg = np.sign(x); disc(s, (x, r, z), r, w, '#1c1a20'); disc(s, (x + sg * .012, r, z), r * .62, w, rim); disc(s, (x + sg * .024, r, z), r * .2, w, '#6a6a78')
def lamp(s, x, y, z, w, h, col='#ff2a1a', d=.05): box(s, (x, y, z), (w, h, d), col)
def roadster(gust=0):
    """The player's car, open to the sun: driver, and a dog with its ears in the wind."""
    s = Solid(); c, l = '#12b8a8', '#fff2d0'; s.add(*loft(fine([(-2.05, .62, .42, .78, 3), (-1.9, .78, .3, .9, 3.6), (-1.2, .86, .24, .98, 3.6), (-.5, .84, .22, .92, 4), (.4, .83, .22, .9, 4), (1.2, .82, .22, .84, 3.4), (1.8, .72, .26, .7, 3), (2.05, .5, .34, .58, 2.6)]), c)); s.add(*loft(fine([(-.72, .66, .74, .93, 5), (.32, .64, .74, .915, 5)], 2), '#3a1e18')); box(s, (0, .5, 0), (1.76, .07, 3.6), l); box(s, (0, .945, 1.05), (.34, .02, 1.3), l, tip=.07); box(s, (0, .975, -1.45), (.34, .03, 1.0), l, tip=-.09)
    for x in (-1, 1): [wheel(s, x * .8, z) for z in (-1.3, 1.3)]; lamp(s, x * .58, .66, -2.03, .24, .13); lamp(s, x * .37, .66, -2.045, .12, .11, '#ffb82a'); disc(s, (x * .56, .6, 1.96), .12, .08, '#fff8d0', 2); s.flesh(Flesh().rod([(x * .8, 1.02, .34), (x * .94, 1.06, .36)], [.03, .06], l, .02), step=.02, grain=0); disc(s, (x * .36, .32, -2.06), .05, .12, '#c8c8d0', 2)
    box(s, (0, .5, -2.05), (1.3, .1, .08), '#d8d8e0'); box(s, (0, .62, -2.06), (.42, .13, .03), '#fff8d0'); box(s, (0, 1.12, .46), (1.3, .42, .02), '#a8d8e8', tip=.5); [box(s, (x * .66, 1.12, .46), (.045, .46, .05), l, tip=.5) for x in (-1, 1)]; box(s, (0, 1.31, .36), (1.36, .04, .05), l)
    for x in (-.36, .36): s.flesh(Flesh().rod([(x - .14, .86, -.62), (x + .14, .86, -.62)], .12, '#e8c89a', .03).rod([(x - .13, 1.08, -.66), (x + .13, 1.08, -.66)], .1, '#e8c89a', .06), step=.025, grain=0)
    g = .05 * gust; s.flesh(Flesh().rod([(-.36, .85, -.38), (-.36, 1.12, -.36)], [.17, .15], '#fff8f0', .03).rod([(-.5, 1.08, -.32), (-.52, .98, -.05), (-.44, 1.02, .16)], [.07, .05, .04], '#e8a888', .02).rod([(-.22, 1.08, -.32), (-.22, .98, -.05), (-.3, 1.02, .16)], [.07, .05, .04], '#e8a888', .02).ball((-.36, 1.36, -.3), .125, '#e8a888', .02).ball((-.36, 1.39, -.34), (.145, .14, .15), '#e8482a', .01).rod([(-.36, 1.33, -.44), (-.36, 1.34 + g, -.62), (-.36, 1.3 - g, -.78)], [.06, .05, .02], '#e8482a', .02), step=.016, grain=.03)
    s.flesh(Flesh().rod([(.36, .85, -.42), (.36, 1.08, -.3)], [.14, .11], '#d8a058', .03).ball((.36, 1.25, -.24), .11, '#d8a058', .03).rod([(.36, 1.23, -.16), (.36, 1.2, -.03)], [.07, .05], '#f4dcae', .02).rod([(.46, 1.3, -.26), (.54, 1.3 + g, -.42), (.55, 1.26 - g, -.54)], [.04, .055, .03], '#8a4a1c', .02).rod([(.26, 1.3, -.26), (.18, 1.3 - g, -.42), (.17, 1.26 + g, -.54)], [.04, .055, .03], '#8a4a1c', .02), step=.016, grain=.03); return s
def tinycar(c='#ff8a3a', roof='#fff2d0'):
    s = Solid(); s.add(*loft(fine([(-1.75, .5, .36, .6, 2.6), (-1.55, .72, .26, .84, 2.8), (-.9, .78, .22, .98, 3), (.6, .78, .22, .94, 3), (1.3, .7, .26, .8, 2.8), (1.7, .45, .36, .6, 2.4)]), c)); s.add(*loft(fine([(-1.35, .5, .8, .9, 2.6), (-1.0, .64, .8, 1.32, 3), (-.3, .66, .8, 1.5, 3.2), (.4, .64, .8, 1.42, 3), (.85, .56, .8, .95, 2.6)]), '#5a7a90', two=(1.36, roof))); s.add(*loft([(-1.24, .5, 1.0, 1.24, 3), (-1.1, .5, 1.0, 1.3, 3)], '#26344a'))
    for x in (-1, 1): [wheel(s, x * .72, z, .3, .18) for z in (-1.1, 1.1)]; disc(s, (x * .54, .6, -1.68), .1, .14, '#ff2a1a', 2); box(s, (x * .62, 1.12, -.35), (.06, .5, .07), roof)
    box(s, (0, .4, -1.74), (1.3, .09, .1), '#e0e0e8'); box(s, (0, .58, -1.72), (.4, .12, .05), '#fff8d0'); return s
def van(c='#3a8ae0', top='#fff6e4'):
    s = Solid(); s.add(*loft(fine([(-2.1, .76, .34, 1.7, 5), (-2.0, .88, .26, 1.92, 5), (1.6, .88, .26, 1.92, 5), (2.0, .84, .3, 1.5, 4), (2.12, .7, .4, 1.0, 3.4)]), c, two=(1.08, top))); box(s, (0, 1.42, -2.09), (1.24, .46, .05), '#26344a'); box(s, (0, 1.09, 0), (1.79, .05, 4.0), '#e8e8f0')
    for x in (-1, 1): [wheel(s, x * .8, z, .34) for z in (-1.3, 1.35)]; lamp(s, x * .7, .8, -2.1, .16, .28); [box(s, (x * .885, 1.42, z), (.03, .42, .78), '#26344a') for z in (-1.2, -.2, .8)]; [box(s, (x * .5, 2.02, z), (.05, .16, .05), '#8a8a98') for z in (-1.4, .6)]
    box(s, (0, .42, -2.14), (1.7, .13, .1), '#e0e0e8'); box(s, (0, .66, -2.12), (.42, .13, .04), '#fff8d0')
    for x, k in ((-.4, '#ff5a7a'), (0, '#ffd23a'), (.4, '#5ae08a')): s.add(*loft(fine([(-1.5, .02, 2.08, 2.12, 2), (-.6, .15, 2.07, 2.13, 2), (.9, .12, 2.07, 2.13, 2), (1.5, .01, 2.12, 2.18, 2)]), k)) if 0 else box(s, (x, 2.12, -.3), (.22, .06, 2.7), k)
    return s
def lorry(c='#e8b02a'):
    s = Solid(); box(s, (0, 1.75, -.6), (2.1, 2.1, 4.6), '#f4ead8'); box(s, (0, .74, -.5), (2.1, .16, 4.8), '#4a4a58'); [box(s, (x, 1.75, -2.93), (.06, 2.06, .05), '#a89878') for x in (-1.02, 0, 1.02)]; [box(s, (0, y, -2.94), (2.1, .05, .05), '#a89878') for y in (.76, 2.78)]
    s.add(*loft(fine([(1.75, 1.0, .4, 2.3, 5), (2.9, 1.0, .4, 2.2, 5), (3.1, .9, .5, 1.4, 4)]), c)); disc(s, (0, 1.85, -2.96), .62, .02, '#e8782a', 2, 28); s.flesh(Flesh().rod([(0, 2.35, -2.97), (.14, 2.62, -2.97)], [.05, .12], '#4a9a3a', .02), step=.03, grain=0)
    for x in (-1, 1): [wheel(s, x * .92, z, .44, .3, '#c8c8d0') for z in (-1.9, -.95, 2.3)]; lamp(s, x * .86, .62, -2.93, .26, .13); lamp(s, x * .6, .62, -2.93, .14, .13, '#ffb82a'); box(s, (x * .8, .3, -2.8), (.5, .34, .03), '#26242c')
    return s
def coach(c='#e84a6a'):
    s = Solid(); s.add(*loft(fine([(-4.0, 1.05, .4, 2.7, 6), (-3.9, 1.18, .32, 2.86, 6), (3.7, 1.18, .32, 2.86, 6), (4.0, 1.05, .45, 2.6, 5)]), '#fff6e4')); [box(s, (0, y, 0), (2.38, h, 7.7), k) for y, h, k in ((1.02, .34, c), (.72, .1, '#ffc23a'))]; box(s, (0, 2.08, -3.97), (1.8, .74, .08), '#26344a')
    for x in (-1, 1): [wheel(s, x * 1.04, z, .46, .3, '#c8c8d0') for z in (-2.4, 2.4)]; lamp(s, x * .96, 1.02, -4.02, .16, .36); [box(s, (x * 1.18, 2.08, z), (.04, .7, 1.05), '#26344a') for z in np.arange(-3, 3.3, 1.2)]
    box(s, (0, .5, -4.02), (2.2, .16, .1), '#c8c8d0'); return s
def coupe(c='#d83a5a'):
    s = Solid(); s.add(*loft(fine([(-2.1, .74, .42, .8, 4), (-1.95, .86, .28, .9, 4), (-.8, .9, .22, .92, 4), (.8, .88, .22, .84, 4), (1.8, .78, .26, .68, 3.4), (2.15, .55, .34, .52, 2.6)]), c)); s.add(*loft(fine([(-1.5, .62, .8, .9, 3), (-.9, .68, .8, 1.16, 4), (-.2, .66, .8, 1.2, 4), (.75, .6, .78, .86, 3)]), '#26344a')); s.add(*loft(fine([(-.85, .62, 1.1, 1.2, 3), (-.1, .62, 1.1, 1.23, 3)], 3), c)); box(s, (0, 1.05, -2.02), (1.7, .05, .26), c); [box(s, (x * .7, .96, -2.0), (.06, .18, .2), c) for x in (-1, 1)]
    for x in (-1, 1): [wheel(s, x * .84, z, .33, .24) for z in (-1.35, 1.35)]; lamp(s, x * .56, .7, -2.11, .5, .12)
    box(s, (0, .44, -2.1), (1.5, .16, .08), '#26242c'); box(s, (0, .58, -2.12), (.42, .12, .04), '#fff8d0'); return s
# ------------------------------------------------------------- by the road
def frond(f, o, a, L, col, drop=.5, up=.45): pts = [np.array(o) + [cos(a) * L * t, up * sin(t * 2.2) * L * .5 - drop * L * t ** 2.4, sin(a) * L * t] for t in np.linspace(0, 1, 7)]; f.rod(pts, [.05, .16, .2, .19, .15, .1, .03], col, .01, flat=(1, .5, 1))
def palm():
    f = Flesh(); T = np.linspace(0, 1, 9); P = [np.array([.55 * t ** 2, 6.4 * t, 0]) for t in T]; f.rod(P, [.24, .19, .17, .16, .15, .14, .14, .14, .17], '#a87848', .01); [f.ball(P[0] + (P[-1] - P[0]) * [q ** 2, q, 0], (.185, .05, .185), '#7a5230', .01) for q in np.linspace(.08, .96, 16)]
    for i in range(13): frond(f, P[-1], i * 2.4, 2.4 + .3 * (i % 3), ['#3aa84a', '#2a8a3e', '#6ac84a'][i % 3], .55 + .3 * (i % 2), .5 + .3 * (i % 3))
    for i in range(4): f.ball(P[-1] + [cos(i * 1.6) * .24, -.22, sin(i * 1.6) * .24], .15, '#7a4a20', .01)
    return Solid().flesh(f, step=.055, grain=.1)
def crown(f, at, r, col, n, seed, k=.12, sq=1.):
    q = np.random.default_rng(seed)
    for i in range(n): d = q.normal(0, 1, 3); d /= np.linalg.norm(d); p = np.array(at) + d * np.array(r) * q.uniform(.4, .8); f.ball(p, np.array([1, sq, 1]) * max(r) * q.uniform(.3, .46), np.clip(c_(col) * q.uniform(.75, 1.25), 0, 1), k)
def pine():
    f = Flesh().rod([(0, 0, 0), (.1, 2.4, 0), (0, 4.4, 0)], [.24, .17, .13], '#8a5a3a', .02); [f.rod([(.06, 3.2 + i * .3, 0), (cos(i * 2.4) * 1.3, 4.6, sin(i * 2.4) * 1.3)], [.09, .05], '#8a5a3a', .04) for i in range(4)]; crown(f, (0, 5., 0), (2.1, .55, 2.1), '#2e8a4a', 34, 2, .12, .6); return Solid().flesh(f, step=.07, rough=.03, grain=.2)
def cypress(): f = Flesh().rod([(0, 0, 0), (0, .6, 0)], .13, '#6a4a30'); f.rod([(0, .5, 0), (0, 1.6, 0), (0, 3.6, 0), (0, 5.6, 0)], [.4, .68, .52, .08], '#1f6a46', .05); return Solid().flesh(f, step=.06, rough=.09, grain=.3)
def round_tree(col='#5aa83a', seed=3, h=4.2): f = Flesh().rod([(0, 0, 0), (.05, h * .5, 0)], [.24, .16], '#7a5232', .04); crown(f, (0, h * .74, 0), (1.35, 1.1, 1.35), col, 32, seed); return Solid().flesh(f, step=.065, rough=.05, grain=.22)
def bush(col='#4a9a3a', bloom='#ff6aa0'):
    f = Flesh(); crown(f, (0, .5, 0), (.9, .42, .7), col, 16, 5); s = Solid().flesh(f, step=.045, rough=.03, grain=.2); g = Flesh(); q = np.random.default_rng(2); [g.ball((q.uniform(-.8, .8), q.uniform(.35, .85), q.uniform(-.62, -.4)), .075, bloom, .001) for _ in range(34)]; return s.flesh(g, step=.03, grain=.1)
def rock(c='#c89a70'): f = Flesh().ball((0, .5, 0), (1.1, .9, .8), c).ball((.8, .3, .1), (.7, .6, .6), c, .03).ball((-.7, .9, .1), (.5, .8, .5), c, .03).ball((.2, 1.6, .2), (.6, .8, .5), c, .03); return Solid().flesh(f, step=.055, rough=.07, grain=.16)
def cactus(): f = Flesh().rod([(0, 0, 0), (0, 2.8, 0)], [.26, .24], '#3a9a5a').rod([(0, 1.2, 0), (.75, 1.25, 0), (.8, 2.2, 0)], .17, '#3a9a5a', .05).rod([(0, 1.6, 0), (-.65, 1.65, 0), (-.7, 2.4, 0)], .16, '#3a9a5a', .05).ball((0, 3.05, 0), .12, '#ff5a8a', .01); return Solid().flesh(f, step=.045, rough=.02, grain=.2)
def parasol(a='#ff4a5a', b='#fff6e4'):
    s = Solid(); disc(s, (0, 1.1, 0), .035, 2.2, '#f4f4f4', 1); n = 12; v = [(0, 2.5, 0)] + [(cos(t) * 1.35, 1.95, sin(t) * 1.35) for t in np.linspace(0, 2 * pi, n + 1)]
    for i in range(n): s.add(np.array([v[0], v[i + 2], v[i + 1]]), [(0, 1, 2)], a if i % 2 else b); s.add(np.array([v[0], v[i + 1], v[i + 2]]) - [0, .01, 0], [(0, 1, 2)], '#a83a4a')
    box(s, (.75, .35, 0), (.6, .06, 1.5), '#3aa8e0', tip=.12); box(s, (.75, .6, .75), (.6, .7, .06), '#3aa8e0', tip=.5); return s
def hut(wall='#fff6e4', roof='#3a6ae0', dome=True):
    s = Solid(); box(s, (0, 1.4, 0), (3.6, 2.8, 3.2), wall); box(s, (1.3, 3.2, .4), (1.6, 1.4, 2), wall); box(s, (0, 2.85, 0), (3.8, .14, 3.4), '#e8dcc4'); f = Flesh()
    if dome: f.ball((-.6, 2.9, 0), (1.05, 1.0, 1.05), roof).ball((-.6, 3.95, 0), .1, '#ffd23a'); s.flesh(f, step=.06, grain=.03)
    for x, z, a in ((-1.0, -1.62, 0), (.3, -1.62, 0), (-1.82, -.6, 1), (-1.82, .7, 1)): box(s, (x, 1.7, z), (.62, .8, .06) if not a else (.06, .8, .62), '#3a5a8a'); box(s, (x, 1.22, z), (.8, .1, .16) if not a else (.16, .1, .8), roof)
    box(s, (1.2, .95, -1.62), (.8, 1.9, .06), roof); return s
def windmill():
    s = Solid(); disc(s, (0, 2, 0), 1.3, 4, '#fff6e4', 1, 24, .95); disc(s, (0, 4.5, 0), 1.15, 1.1, '#c84a3a', 1, 24, .05)
    for i in range(4):
        a = i * pi / 2 + .4; d = np.array([cos(a), sin(a)]); n = np.array([-d[1], d[0]])
        for q in np.linspace(.5, 2.7, 9): p = d * q + n * .32; box(s, (p[0], 3.9 + p[1], -1.35), (.16 + abs(n[0]) * .5, .16 + abs(n[1]) * .5, .03), '#f4e4c0')
        for q in np.linspace(0, 2.8, 24): box(s, (d[0] * q, 3.9 + d[1] * q, -1.3), (.1, .1, .06), '#6a4a30')
    box(s, (0, .9, -1.22), (.7, 1.8, .1), '#6a4a30'); return s
def lighthouse():
    s = Solid(); [disc(s, (0, .8 + i * 1.3, 0), 1.2 - i * .11, 1.3, '#fff6f0' if i % 2 else '#e8383a', 1, 24, 1.09 - i * .11) for i in range(5)]; disc(s, (0, 6.72, 0), .95, .16, '#3a3a48', 1, 24); disc(s, (0, 7.22, 0), .5, .9, '#fff29a', 1, 16); disc(s, (0, 8.0, 0), .75, .7, '#e8383a', 1, 20, .05); return s
def arrow(c='#e8383a'):
    s = Solid(); [box(s, (x, .5, 0), (.09, 1.0, .09), '#c8c8d0') for x in (-.7, .7)]; box(s, (0, 1.35, 0), (2.1, .95, .07), '#fff6f0')
    for k in (-.6, 0, .6):
        for j in range(8): t = j / 8 * .36; [box(s, (k + .2 - t, 1.35 + g * t, -.05), (.18, .06, .04), c) for g in (-1, 1)]
    return s
def billboard(kind):
    s = Solid(); [box(s, (x, 1, .1), (.16, 2.2, .16), '#7a5232') for x in (-1.5, 1.5)]; bg, a, b = dict(orange=('#3ac8c0', '#ff9a2a', '#4a9a3a'), fish=('#ffe08a', '#3a8ae0', '#ff5a5a'), moon=('#2a2a5a', '#fff2b0', '#8a6ae0'))[kind]; box(s, (0, 2.9, 0), (4.2, 2.1, .1), '#fff6e4'); box(s, (0, 2.9, -.04), (3.95, 1.85, .08), bg); f = Flesh()
    if kind == 'orange': f.ball((-.6, 2.85, -.1), (.68, .68, .1), a).ball((.55, 2.7, -.1), (.55, .55, .1), a, .01).rod([(-.6, 3.45, -.12), (-.2, 3.7, -.12)], [.05, .16], b, .01)
    elif kind == 'fish': f.ball((-.2, 2.9, -.1), (1., .5, .1), a).rod([(.7, 2.9, -.1), (1.3, 3.3, -.1)], [.1, .22], a, .03).rod([(.7, 2.9, -.1), (1.3, 2.5, -.1)], [.1, .22], a, .03).ball((-.8, 3.0, -.2), .1, '#fff', .001) if 0 else f.ball((-.2, 2.9, -.1), (1., .5, .1), a).rod([(.7, 2.9, -.1), (1.3, 3.3, -.1)], [.1, .22], a, .03).rod([(.7, 2.9, -.1), (1.3, 2.5, -.1)], [.1, .22], a, .03).ball((-.8, 3.0, -.2), .1, '#ffffff', .001)
    else: f.ball((.5, 2.95, -.1), (.72, .72, .1), a).ball((.85, 3.1, -.2), (.6, .6, .3), a, .001, cut=True).ball((-1., 2.6, -.1), (.3, .3, .1), b).rod([(-1.1, 2.8, -.12), (-1.15, 3.3, -.12)], .07, b, .02).rod([(-.92, 2.8, -.12), (-.85, 3.3, -.12)], .07, b, .02)
    return s.flesh(f, step=.045, grain=.03)
def sunflowers():
    f = Flesh(); q = np.random.default_rng(3)
    for i in range(12): x, z, h = q.uniform(-1.2, 1.2), q.uniform(-.4, .4), q.uniform(1.1, 1.7); f.rod([(x, 0, z), (x, h, z)], .035, '#4a8a2a', .01).ball((x, h + .1, z - .06), (.25, .25, .06), '#ffc81a', .01).ball((x, h + .1, z - .12), (.11, .11, .05), '#5a3018', .002).ball((x + .12, h * .55, z), (.16, .05, .1), '#5aa83a', .01)
    return Solid().flesh(f, step=.035, grain=.1)
def lavender():
    f = Flesh(); q = np.random.default_rng(3)
    for i in range(44): x, z = q.uniform(-1.3, 1.3), q.uniform(-.4, .4); h = q.uniform(.5, .85); f.rod([(x * .9, 0, z), (x, h * .5, z)], .04, '#6a8a5a', .02).rod([(x, h * .5, z), (x * 1.04, h, z)], [.055, .035], '#9a6ae0', .01)
    return Solid().flesh(f, step=.03, grain=.2)
def ruin():
    s = Solid(); c = '#e8d8b8'
    for x, h in ((-1.6, 3.4), (0, 3.4), (1.6, 1.8)): disc(s, (x, h / 2 + .2, 0), .32, h, c, 1, 14, .27); box(s, (x, .1, 0), (.9, .22, .9), c); (h > 3) and box(s, (x, h + .3, 0), (.85, .24, .85), c)
    box(s, (-.8, 3.98, 0), (2.7, .45, .8), c); box(s, (1.1, .25, -.9), (1.0, .4, .5), c, rot=.5); return s
def snowpine():
    s = Solid(); disc(s, (0, .4, 0), .16, .8, '#6a4a30', 1)
    for i in range(5): f = Flesh(); r = 1.5 - i * .27; [f.rod([(0, 1.5 + i * .85, 0), (cos(a) * r, .85 + i * .85, sin(a) * r)], [.3, .16], '#2a6a5a', .05) for a in np.arange(9) * .698 + i]; [f.rod([(cos(a) * r * .3, 1.55 + i * .85, sin(a) * r * .3), (cos(a) * r * .95, 1.0 + i * .85, sin(a) * r * .95)], [.12, .1], '#f4f8ff', .03) for a in np.arange(9) * .698 + i]; s.flesh(f, step=.06, rough=.02, grain=.1)
    return s
def deadtree():
    f = Flesh().rod([(0, 0, 0), (.1, 1.4, 0), (-.05, 2.6, 0)], [.3, .2, .14], '#6a6488', .02)
    for a, y, L, u in ((.3, 1.5, 1.4, 1.1), (3.4, 1.9, 1.5, 1.2), (1.2, 2.4, 1.1, 1.5), (4.4, 2.5, 1.2, 1.4), (2.4, 2.6, .8, 1.5)): e = np.array([cos(a) * L, y + u, sin(a) * L]); m = np.array([cos(a) * L * .6, y + u * .35, sin(a) * L * .6]); f.rod([(0, y, 0), m, e], [.11, .07, .02], '#6a6488', .04); f.rod([m, m + [cos(a + .8) * .7, .7, sin(a + .8) * .7]], [.05, .012], '#6a6488', .03)
    return Solid().flesh(f, step=.045, rough=.02, grain=.2)
def grave(): s = Solid(); s.add(*loft([(-.1, .42, -.4, 1.3, 2.8), (.1, .42, -.4, 1.3, 2.8)], '#a8a8c0')); box(s, (0, .9, -.12), (.08, .4, .05), '#5a5a78'); box(s, (0, .96, -.12), (.26, .08, .05), '#5a5a78'); s.flesh(Flesh().ball((0, .05, -.3), (.7, .12, .6), '#4a5a5a'), step=.05); return s
def turnip(): import heads; v, f, c = heads.lantern(); s = Solid(); s.add(v * 2.2 * [1, 1, -1] + [0, 1.5, 0], f[:, ::-1], c); disc(s, (0, .65, 0), .05, 1.3, '#5a4a3a', 1); return s
def lamppost(): s = Solid(); disc(s, (0, 2, 0), .06, 4, '#3a4a58', 1); f = Flesh().rod([(0, 3.9, 0), (.3, 4.3, 0), (.75, 4.2, 0)], .05, '#3a4a58').ball((.75, 4.0, 0), .2, '#fff2a0', .01); return s.flesh(f, step=.04, grain=0)
def market():
    """Newent's Market House, at the end of the last road."""
    s = Solid(); w, t = '#f4ecd8', '#3a2a24'; [box(s, (x, 1.2, z), (.26, 2.4, .26), t) for x in np.linspace(-3.4, 3.4, 6) for z in (-1.3, 1.3)]; box(s, (0, 3.5, 0), (7.4, 2.2, 3.1), w); [box(s, (x, 3.5, -1.57), (.14, 2.2, .06), t) for x in np.linspace(-3.6, 3.6, 13)]; [box(s, (0, y, -1.58), (7.4, .16, .08), t) for y in (2.45, 3.5, 4.55)]
    [box(s, (x, 3.95, -1.6), (.85, .6, .05), '#ffd27a') for x in (-2.2, 0, 2.2)]; r = np.array([[-3.9, 4.5, -1.9], [3.9, 4.5, -1.9], [3.9, 6.2, 0], [-3.9, 6.2, 0], [3.9, 4.5, 1.9], [-3.9, 4.5, 1.9]]); s.add(r[[0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]], np.arange(12).reshape(-1, 3), '#8a4a3a'); return s
def gull():
    f = Flesh().rod([(0, 0, -.25), (0, .02, .2)], [.07, .1], '#ffffff').rod([(.05, .04, 0), (.45, .22, -.03), (.95, .08, -.15)], [.07, .07, .02], '#e8f0ff', .02, mirror=True, flat=(1, .5, 1)); return Solid().flesh(f, step=.025, grain=0)
def bouquet(): f = Flesh().ball((0, .5, 0), .4, '#ffd23a'); return Solid().flesh(f)
CARS = dict(roadster=roadster, tiny=tinycar, tiny2=lambda: tinycar('#f4f4f4', '#3a8ae0'), van=van, van2=lambda: van('#e8683a'), lorry=lorry, coach=coach, coupe=coupe, coupe2=lambda: coupe('#7a4ae0'))
ROADSIDE = dict(palm=(palm, 6.4, 8.8, 22), pine=(pine, 5.6, 6.4, 22), cypress=(cypress, 2., 6.2, 22), tree=(round_tree, 4.4, 5.4, 24), autumn=(lambda: round_tree('#e8882a', 6), 4.4, 5.4, 24), bush=(bush, 2.8, 1.7, 34), broom=(lambda: bush('#7a9a3a', '#ffe03a'), 2.8, 1.7, 34), rock=(rock, 4., 2.9, 26), redrock=(lambda: rock('#e07a48'), 4., 2.9, 26), cactus=(cactus, 2.4, 3.5, 30), parasol=(parasol, 3.2, 2.9, 32), parasol2=(lambda: parasol('#3a8ae0'), 3.2, 2.9, 32), hut=(hut, 5.4, 4.6, 26), house=(lambda: hut('#ffd8a0', '#d85a3a', False), 5.4, 4.6, 26), windmill=(windmill, 6.6, 7.2, 22), lighthouse=(lighthouse, 3.4, 9.4, 20), arrow=(arrow, 2.6, 2.1, 36), orange=(lambda: billboard('orange'), 4.7, 4.3, 28), fish=(lambda: billboard('fish'), 4.7, 4.3, 28), moonboard=(lambda: billboard('moon'), 4.7, 4.3, 28), sunflowers=(sunflowers, 3.2, 2.3, 34), lavender=(lavender, 3.2, 1.3, 34), ruin=(ruin, 5.4, 4.6, 26), snowpine=(snowpine, 3.8, 6.2, 22), deadtree=(deadtree, 4., 4.6, 26), grave=(grave, 1.6, 1.6, 36), turnip=(turnip, 1.3, 2.7, 36), lamp=(lamppost, 2.4, 4.8, 24), market=(market, 9., 7.4, 24), gull=(gull, 2.2, 1.0, 20))
