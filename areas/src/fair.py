"""The Onion Fair put right, for the endings: python fair.py [object ...]

The same stalls and rides as fayre.py makes, by the same code with `lib.NEW` set, so that nothing is torn, missing or
crooked, in clean paint. With them a circus big top, a maypole, a big wheel, swing boats and a tent that stands up.
"""
import os, sys
os.environ['WORK'] = os.path.join(os.environ.get('WORK', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work')), 'fair')
os.environ.setdefault('FONTS', os.path.join(os.path.dirname(os.environ['WORK']), 'fonts', 'node_modules', '@fontsource'))
import functools, numpy as np
import lib, surfaces, sculpt, rides
from lib import *
from surfaces import st, S, X, Y, N, mix, u8, nor, orm, grain, lettered
lib.NEW = True
import fayre
from fayre import RED, CREAM, GOLD, GREEN, BLUE, Ry, Sa, Sm, bulbs, sign, boards, onion, SIGN

WHITE, SKY, ROSE, LEAF = '#fbf7ea', '#3f86c4', '#e5688a', '#4c9148'
GAY = [RED, GOLD, SKY, ROSE, LEAF, WHITE]     # ribbons, flags and flowers


# ---------- clean surfaces, half the size of the old ones ----------
def wood(col=(.74, .56, .36)):
    f, split, knot = grain(1); c = mix(np.array(col) * .74, np.array(col) * 1.12, f); c = mix(c, np.array(col) * .42, np.clip(knot * .8 + split * .25, 0, 1)); return u8(c), nor(f * .35, 3.), orm(.62 + .1 * f)
def gloss(seed=20, keep=0, col=(1, 1, 1)):
    f, _, _ = grain(3); c = np.array(col) * (.95 + .07 * f)[..., None]; return u8(c), nor(f * .10 + N(6, 3, seed, 2) * .5, 2.), orm(.34 + .06 * f)
def weave(col=(.70, .69, .665)):
    w = (np.sin(X * np.pi * 2 * 128) * .5 + .5) * (np.sin(Y * np.pi * 2 * 128) * .5 + .5); return u8(np.array(col) * (.95 + .05 * w)[..., None]), nor(N(9, 6, 65, 3) * 3., 2.6), orm(1.)
def bright(col, rough, metal): f = N(40, 40, 7, 2); return u8(np.array(col) * (.95 + .08 * f)[..., None]), nor(f * .15, 1.), orm(rough + .06 * f, metal)
def skin():
    f = N(90, 2, 120, 3, .7, (N(4, 2, 121) - .5) * .06); c = mix((.70, .36, .11), (.95, .66, .30), f); return u8(mix(c, (.98, .82, .52), st(.6, .8, N(12, 3, 122, 3)) * .5)), nor(f * .3, 2.), orm(.38)
def letters(rows, size):
    im = Image.new('RGB', size, (250, 245, 230)); d = surfaces.ImageDraw.Draw(im)
    for (x0, y0, x1, y1), ground, words in rows:
        d.rectangle([x0, y0, x1, y1], ground)
        for text, name, h, col, line, cy, _ in words:
            f = surfaces.font(name, h); f = surfaces.font(name, int(h * min(1, (x1 - x0) * .92 / f.getlength(text)))); d.text(((x0 + x1) / 2, y0 + (y1 - y0) * cy), text, col, f, 'mm', stroke_width=max(1, int(h * .045)) if line else 0, stroke_fill=line)
    return np.asarray(im), None, None


BRIGHT = {fayre._r: '#b3241c', fayre._g: '#ffd35a', fayre._c: '#fff3d2'}
def _old(): return [(b, BRIGHT.get(g, g), [(t, f, h, BRIGHT.get(c, c), l, y, a) for t, f, h, c, l, y, a in w]) for b, g, w in fayre._ROWS]
def _new():
    rows = []; y = 0
    for name, h, g, words in (('circus', 150, '#b3241c', [('THE GRAND ONION CIRCUS', Sa, 124, '#ffd35a', '#3a0d0a', .52, 0)]), ('wheel', 106, '#24568c', [('THE GREAT WHEEL', Sa, 84, '#ffd35a', '#10243c', .52, 0)])):
        SIGN[name] = (0, 1 - (y + h) / 256, 1, 1 - y / 256, 1024 / h); rows.append(((0, y, 1023, y + h - 1), g, words)); y += h
    return rows


NEWROWS = _new(); hue = lambda c: tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
surface('timber', wood, .9); surface('iron', functools.partial(bright, (.93, .93, .93), .42, .2), 1.1); surface('rust', functools.partial(bright, (.20, .21, .24), .45, .5), 1.1); surface('gold', functools.partial(bright, (.98, .74, .28), .28, .75), .7)
surface('mirror', functools.partial(bright, (.86, .90, .92), .06, 1.), 1.); surface('onion', skin, 1.); surface('hessian', functools.partial(weave, (.72, .58, .38)), .35); surface('cloth', functools.partial(weave, (.95, .92, .88)), .5); surface('cloth2', functools.partial(weave, (.95, .92, .88)), .5, doubleSided=True); surface('straw', functools.partial(wood, (.86, .70, .36)), .5); surface('canvas', weave, 1.3); surface('canvas2', weave, 1.3, doubleSided=True)
for k, c in dict(red='#d2281e', cream='#fff3d6', green='#3f9a63', blue='#2f78bd', maroon='#a3242c', ochre='#f0b03c').items(): surface(f'paint-{k}', functools.partial(gloss, 20, 0, hue(c)), .9)
surface('signs', functools.partial(letters, _old(), (2048, 1024)), 1.); surface('signs2', functools.partial(letters, NEWROWS, (1024, 256)), 1.); surface('glow', None, 1., pbr=dict(baseColorFactor=[.35, .01, .012, 1], roughnessFactor=.9, metallicFactor=0.), emissiveFactor=[.55, .02, .02], doubleSided=True)
_pics = lib.pictures; lib.pictures = lambda name, size=512: _pics(name, size)


def clean(v, n, p, base, seed=0, wear=0., **k):
    """Fairground enamel, new this morning: only the hollows a little darker."""
    d = np.clip(-p, 0, 1) * .30; c = np.clip(base * 1.10 + .02, 0, 1); return c * (1 - d)[:, None], np.full(len(v), .30) + .2 * d, np.ones(len(v))
rides.aged = clean; rides.carve = functools.partial(sculpt.carve, size=512)


# whole millimetres or so: the file packs far smaller
_turn, _cat = Glb.turn, lib.cat
lib.Glb.turn = staticmethod(lambda a: np.round(_turn(a) * 1024) / 1024 if np.abs(a).max() > 1.01 else np.round(_turn(a) * 4096) / 4096)
_acc = Glb.acc
def acc(s, a, kind=None, **k): return _acc(s, (np.round(a * 512) / 512).astype(np.float32) if kind is None and getattr(a, 'ndim', 1) == 2 and a.shape[1] == 2 and a.dtype == np.float32 else a, kind, **k)
lib.Glb.acc = acc


# ---------- small things ----------
def flower(r, col, seed=0, n=5):
    """An open flower facing up: petals round a gold heart."""
    out = []
    for i in range(n): a = i * TAU / n + seed; p = np.array([(0, 0, 0), (.55, -.32, .22), (1., -.20, .30), (1., .20, .30), (.55, .32, .22)]) * r; out.append(M(p, np.tile([0, 0, 1.], (5, 1)), p[:, :2], [(0, 1, 2), (0, 2, 3), (0, 3, 4)]).at(R=rot(z=np.degrees(a))).tint(col))
    return out


def blooms(points, normals_, r=.07, seed=0): return [m.at(p, along(n)) for i, (p, n) in enumerate(zip(points, normals_)) for m in flower(r, GAY[(i * 5 + seed) % 6], i)]


def garland(path, r=.07, seed=0, out=None):
    """Leaves and flowers wound along a path; returns (leaves, flowers)."""
    p = np.asarray(path, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; k = max(2, int(d[-1] / (r * (3.2 if L.far else 1.5)))); t = np.linspace(0, d[-1], k); q = np.stack([np.interp(t, d, p[:, i]) for i in range(3)], 1); g = np.random.default_rng(seed); w = g.normal(0, 1, (k, 3)) if out is None else np.tile(out, (k, 1)) + g.normal(0, .35, (k, 3)); w /= np.linalg.norm(w, axis=1, keepdims=True)
    return tube(q, r * .55, 5).tint(LEAF), blooms(q + w * r * .5, w, r, seed)


def pennant(l=1.2, h=.5, col=RED): return sheet(lambda u, v: np.stack([u * l, .10 * l * np.sin(u * 5.5) * u, (v - .5) * h * (1 - u)], -1), 10, 3).tint(col)


# ---------- the big top ----------
RT, EAVE, PEAK, GORES = 7.5, 3.0, 9.0, 24; WINE = '#a8121a'
def big_top():
    """A round tent 15 m across. The way in is at the front, through a porch with two curtains: `curtain-l` and `curtain-r` slide or shrink away along x."""
    n = Node('big-top', solid=dict(shape='cylinder', radius=RT + .1, height=PEAK), door=dict(z=RT + 1.4, width=2.4, height=2.7), ropes=9.0); h = TAU / GORES; front = -np.pi / 2
    top = lambda v: (RT + .15) * (1 - v) + .55 * v; lift = lambda v: EAVE + (PEAK - EAVE) * (v * .55 + .45 * v ** 2.6)
    for i in range(GORES):
        lo = front + (i - .5) * h; col = WINE if i % 2 else '#f3ead2'
        def fn(u, v): w = lo + u * h; r = top(v); b = np.sin(np.pi * u) * np.sin(np.pi * np.clip(v, 0, 1)) * .16; return np.stack([r * np.cos(w), r * np.sin(w), lift(v) - b], -1)
        def hem(u, v): w = lo + u * h; r = RT + .19 + .02 * np.sin(u * 12); return np.stack([r * np.cos(w), r * np.sin(w), EAVE + .02 - (1 - v) * (.34 + .16 * np.sin(np.pi * ((u * 2) % 1)))], -1)
        n.add('canvas2', sheet(fn, 6, 16), col=col); n.add('canvas2', sheet(hem, 12, 1), col=GOLD if i % 2 else WINE); e = np.linspace(0, 1, 9)[:, None] * h + lo; n.add('gold', tube(np.c_[(RT + .20) * np.cos(e), (RT + .20) * np.sin(e), np.full(9, EAVE + .02)], .03, 6))
        if i:  # the wall, hanging in folds
            def wall(u, v): w = lo + u * h; r = RT + .045 * np.sin(u * np.pi * 8) * (1.2 - v); return np.stack([r * np.cos(w), r * np.sin(w), v * EAVE], -1)
            n.add('canvas2', sheet(wall, 28, 2), col=col)
        c = np.array([np.cos(lo), np.sin(lo), 0]); n.add('timber', rod(c * (RT - .05), c * (RT - .05) + [0, 0, EAVE], .045, 8))
        if i != 0 and i != 1:
            a, b = c * (RT + .15) + [0, 0, EAVE], c * 8.86 + [0, 0, .25]; n.add('hessian', rod(a, b, .014, 5)); n.add('timber', rod(c * 8.84 + [0, 0, .36], c * 8.96 + [0, 0, -.25], .04, 7))
        if i % 2 == 0 and i: n.add('lamp', *bulbs([np.array([np.cos(w) * (RT + .24), np.sin(w) * (RT + .24), EAVE + .08]) for w in (lo + h * .25, lo + h * .75)], .05))
    # the crown, with its mast and flags
    n.add('canvas2', lathe([(.75, PEAK - .30), (.62, PEAK + .02), (.30, PEAK + .22), (.10, PEAK + .30)], 24, True), col=GOLD); n.add('gold', lathe([(.0, PEAK + 1.9), (.09, PEAK + 1.83), (.12, PEAK + 1.74), (.09, PEAK + 1.65), (.04, PEAK + 1.6)], 14, True), lathe([(.60, PEAK - .02), (.66, PEAK + .02), (.60, PEAK + .06)], 24, True)); n.add('timber', rod((0, 0, 0), (0, 0, PEAK + 1.65), .11, 12))
    f = n.kid(Node('flag', (0, 0, PEAK + 1.32))); f.add('canvas2', pennant(1.9, .62, RED).at((.06, 0, 0)))
    for i in range(0, GORES, 3): a = front + (i - .5 + .0) * h; d = np.array([np.cos(a), np.sin(a), 0]); k = d * (RT + .05); n.add('timber', rod(k + [0, 0, EAVE - .1], k + [0, 0, EAVE + 1.15], .025, 6)); n.add('canvas2', pennant(.75, .34, GAY[i % 5]).at(k + [0, 0, EAVE + .96], rot(z=20 * np.sin(i))))
    # strings of flags from the crown to the edge
    for i in range(1, GORES, 6):
        a = front + (i + .5) * h; d = np.array([np.cos(a), np.sin(a), 0]); t = np.linspace(0, 1, 23); pts = d * (.6 + 8.2 * t)[:, None] + np.c_[t * 0, t * 0, PEAK + 1.2 - (PEAK - .8) * t - 1.1 * np.sin(np.pi * t)]; pts[:, 2] = np.maximum(pts[:, 2], lift(np.clip((RT - np.hypot(*pts[:, :2].T)) / (RT - .55), 0, 1)) + .25) * (np.hypot(*pts[:, :2].T) < RT) + pts[:, 2] * (np.hypot(*pts[:, :2].T) >= RT); n.add('hessian', tube(pts, .010, 5)); n.add('canvas2', *[sheet(lambda u, v: np.stack([(u - .5) * .30 * v, u * 0, -(1 - v) * .38], -1), 2, 2).tint(GAY[j % 6]).at(p, rot(z=np.degrees(a))) for j, p in enumerate(pts[1:-1])])
    # the porch: poles, a rounded front with the name, side walls and a striped roof
    y0, y1, w = -RT + .35, -RT - 1.4, 1.55; H = 3.05
    for s in (-1, 1):
        n.add('gold', *[tube([(s * w, y, 0), (s * w, y, H)], .06, 10) for y in (y1,)]); n.add('gold', ball(.13, 14).at((s * w, y1, H + .92)), rod((s * w, y1, H), (s * w, y1, H + .85), .045, 8)); n.add('canvas2', *[sheet(lambda u, v: np.stack([s * w + .04 * np.sin(u * np.pi * 4 + j) , y1 + (y0 - y1) * (j + u) / 5, v * H], -1), 8, 2).tint(['#f3ead2', WINE][j % 2]) for j in range(5)])
        n.add('canvas2', pennant(.8, .36, GOLD).at((s * w, y1, H + .72)))
    for j in range(6): a0, a1 = np.pi - j * np.pi / 6, np.pi - (j + 1) * np.pi / 6; n.add('canvas2', sheet(lambda u, v: np.stack([(w + .08) * np.cos(a0 + (a1 - a0) * u), y1 + (y0 - .6 - y1) * v, H + .62 * np.sin(a0 + (a1 - a0) * u)], -1), 4, 2).tint([WINE, '#f3ead2'][j % 2]))
    t = np.linspace(0, np.pi, 25); face = np.r_[np.stack([np.cos(t) * 2.0, H - .10 + .55 + np.sin(t) * .62], 1), [(-2.0, H - .12), (2.0, H - .12)]]; n.add('paint', board(face, .06, .015).at((0, y1 - .05, 0)), col='#b3241c'); n.add('gold', tube(np.c_[np.cos(t) * 2.0, t * 0 + y1 - .09, H + .45 + np.sin(t) * .62], .04, 7), beam((-2.02, y1 - .09, H - .12), (2.02, y1 - .09, H - .12), .06, .07, bev=.02))
    n.add('signs2', sign('circus', 3.7).at((0, y1 - .082, H + .02))); n.add('gold', *[m.at((0, y1 - .10, H + .83)) for m in star(.17)]); n.add('lamp', *bulbs([(np.cos(q) * 1.86, y1 - .12, H + .47 + np.sin(q) * .52) for q in np.linspace(.12, np.pi - .12, 17)] + [(x, y1 - .12, H - .02) for x in np.linspace(-1.85, 1.85, 15)], .042))
    n.add('glow', card(2 * w - .06, H - .02).at((0, y0 - .05, .01)))        # red light behind the curtains
    for s, k in ((-1, 'l'), (1, 'r')):
        c = n.kid(Node(f'curtain-{k}', (s * (w - .03), y1 + .22, 0), hang=H)); c.add('cloth2', sheet(lambda u, v: np.stack([-s * u * (w - .03), .055 * np.sin(u * np.pi * 11) * (1.15 - .5 * v), .02 + v * (H - .03)], -1), 44, 3).tint('#b0151c')); c.add('gold', tube(np.c_[-s * np.linspace(0, w - .03, 23), .055 * np.sin(np.linspace(0, np.pi * 11, 23)) * 1.15, np.full(23, .07)], .022, 5))
    return n


def star(r, t=.03):
    a = np.arange(10) * TAU / 10 + np.pi / 2; k = np.where(np.arange(10) % 2, .42, 1.) * r; return [board(np.stack([np.cos(a) * k, np.sin(a) * k], 1), t, .006)]


# ---------- the maypole ----------
RIBBONS, TOP = 12, 5.2
def maypole():
    """A striped pole with a ring of flowers. The ribbons are apart: `maypole-ribbon` is one metre of ribbon hanging down from its tie."""
    n = Node('maypole', solid=dict(shape='cylinder', radius=.28, height=TOP), ribbons=RIBBONS, ties=dict(radius=.62, height=TOP - .06)); z = np.linspace(0, TOP, 41 if not L.far else 14)
    for i in range(6): lo = i * TAU / 6; n.add('paint', grid(np.stack([np.stack([(.085 - .02 * z / TOP) * np.cos(lo + u * TAU / 6 + z * 2.1), (.085 - .02 * z / TOP) * np.sin(lo + u * TAU / 6 + z * 2.1), z], -1) for u in (0, .5, 1.)], 1)), col=['#d2281e', CREAM, BLUE, CREAM, GREEN, CREAM][i])
    a = np.linspace(0, TAU, 37); ring = np.c_[.62 * np.cos(a), .62 * np.sin(a), np.full(37, TOP - .06)]; n.add('timber', *[rod((0, 0, TOP - .06), (.60 * np.cos(b), .60 * np.sin(b), TOP - .06), .02, 6) for b in np.arange(4) * TAU / 4]); g, f = garland(ring, .085, 3); n.add('cloth2', g, *f)
    for k in range(4): b = k * TAU / 4; t = np.linspace(0, 1, 9); g, f = garland(np.c_[.62 * (1 - t) * np.cos(b), .62 * (1 - t) * np.sin(b), TOP - .06 + .42 * np.sin(t * np.pi / 2)], .06, 10 + k); n.add('cloth2', g, *f)
    n.add('gold', ball(.13, 16).at((0, 0, TOP + .34))); n.add('paint', lathe([(.62, 0), (.62, .16), (.40, .20), (.40, .34), (.12, .40)], 20), col=GREEN); n.add('gold', lathe([(.62, .13), (.65, .16), (.60, .19)], 20, True)); b = np.linspace(0, TAU, 25); g, f = garland(np.c_[.50 * np.cos(b), .50 * np.sin(b), np.full(25, .24)], .08, 30, (0, 0, 1.)); n.add('cloth2', g, *f); return n


def maypole_ribbon():
    """A ribbon a metre long and white: colour it, stretch it along y and turn it to a hand."""
    n = Node('maypole-ribbon', length=1.); n.add('canvas2', sheet(lambda u, v: np.stack([(u - .5) * .055, .004 * np.sin(v * 9), -v], -1), 1, 16)); return n


# ---------- rides ----------
WR, WH, CARS = 4.6, 5.9, 10
def big_wheel():
    """Ten open cars on a wheel. `turn` turns about z; each `car-1`.. hangs at its rim, so give it the opposite turn."""
    n = Node('big-wheel', solid=solid_box(4.4, 11, 3.6), radius=WR, hub=WH, cars=CARS); T = n.kid(Node('turn', (0, 0, WH), radius=WR))
    for y in (-.72, .72):
        a = np.linspace(0, TAU, 61); [T.add('paint', tube(np.c_[r * np.cos(a), a * 0 + y, r * np.sin(a)], .04, 6, closed=False), col=c) for r, c in ((WR, RED), (WR - .55, CREAM))]
        for i in range(CARS * 2):
            b = i * TAU / CARS / 2; d = np.array([np.cos(b), 0, np.sin(b)]); e = np.array([np.cos(b + TAU / CARS / 2), 0, np.sin(b + TAU / CARS / 2)]); Yv = np.array([0, y, 0]); T.add('paint', rod(d * (WR - .55) + Yv, e * WR + Yv, .018, 5) if i % 2 else rod(d * WR + Yv, e * (WR - .55) + Yv, .018, 5), col=CREAM)
            if i % 2 == 0: T.add('paint', beam(d * .25 + Yv * .8, d * WR + Yv, .055, .055, (0, 1, 0)), col=[RED, GOLD, BLUE, GREEN, CREAM][i // 2 % 5])
            T.add('lamp', *bulbs([d * (WR + .05) + Yv * 1.08], .05))
        T.add('gold', *[m.at((0, y * 1.02, 0)) for m in star(.95, .05)]); T.add('gold', lathe([(0, 0), (.24, 0), (.24, .08), (0, .14)], 16).at((0, y * 1.05, 0), rot(x=90 * -np.sign(y))))
        for s in (-1, 1): n.add('paint', beam((s * 2.05, y * 2.1, -.1), (s * .10, y * 1.5, WH + .1), .15, .15, (0, 1, 0), bev=.02), col=BLUE)
        n.add('paint', beam((-1.35, y * 1.9, 2.1), (1.35, y * 1.9, 2.1), .09, .09), beam((-.75, y * 1.68, 4.0), (.75, y * 1.68, 4.0), .08, .08), col=CREAM); n.add('timber', beam((-2.2, y * 2.1, .06), (2.2, y * 2.1, .06), .2, .16, bev=.015))
    n.add('iron', rod((0, -1.25, WH), (0, 1.25, WH), .10, 14)); T.add('iron', rod((0, -.8, 0), (0, .8, 0), .17, 14))
    for i in range(CARS):
        b = i * TAU / CARS - np.pi / 2; c = T.kid(Node(f'car-{i + 1}', (WR * np.cos(b), 0, WR * np.sin(b)), seats=[[-.24, -.93, .02], [.24, -.93, .02]])); col = GAY[i % 5]; c.add('iron', rod((0, -.74, 0), (0, .74, 0), .025, 6), *[rod((s * .44, y, -.62), (0, y, 0), .016, 5) for s in (-1, 1) for y in (-.42, .42)])
        t = np.linspace(0, np.pi, 11); hull = np.r_[np.stack([np.cos(t) * .56, -.86 - np.sin(t) * .42], 1), [(-.60, -.62), (.60, -.62)]]
        c.add('paint', *[board(hull, .03, .006).at((0, y, 0)) for y in (-.44, .44)], grid(np.stack([np.stack([np.cos(t) * .56, t * 0 + y, -.86 - np.sin(t) * .42], 1) for y in (-.44, .44)], 1)).both(), col=[RED, BLUE, GREEN, '#d2983a', '#7c2226'][i % 5]); c.add('timber', box(.98, .42, .035).at((0, .12, -.95))); c.add('gold', *[tube([(-.60, y, -.61), (.60, y, -.61)], .02, 6) for y in (-.44, .44)])
        for j in range(8): q, q1 = j * TAU / 8, (j + 1) * TAU / 8; c.add('canvas2', sheet(lambda u, v: np.stack([.70 * (1 - v) * np.cos(q + (q1 - q) * u), .62 * (1 - v) * np.sin(q + (q1 - q) * u), .02 + .32 * v ** .8], -1), 2, 3).tint(WHITE if j % 2 else col))
    n.add('timber', box(3.6, 1.5, .10, .01).at((0, -1.2, .30)), *[box(1.8, .3, .05).at((0, -2.1 - j * .28, .24 - j * .10)) for j in range(2)], *[beam((x, -1.2 + s * .6, 0), (x, -1.2 + s * .6, .26), .08, .08) for x in (-1.6, 0, 1.6) for s in (-1, 1)]); n.add('paint', box(2.9, .04, .34, .01).at((0, -1.78, 2.36)), col=BLUE); n.add('signs2', sign('wheel', 2.8).at((0, -1.785, 2.215))); n.add('paint', *[beam((s * 1.45, -1.76, .3), (s * 1.45, -1.76, 2.55), .07, .07) for s in (-1, 1)], col=RED); return n


def swing_boats():
    """Three boats hung from a frame. `boat-1`.. swing about x, up to 0.9 or so."""
    n = Node('swing-boats', solid=solid_box(5.4, 4.2, 2.8), swing=.9); H = 3.75
    for x in (-2.55, -.85, .85, 2.55): n.add('paint', *[beam((x, s * 1.35, -.1), (x, s * .06, H + .05), .10, .10, (1, 0, 0), bev=.015) for s in (-1, 1)], beam((x, -.72, 1.9), (x, .72, 1.9), .07, .07), col=RED if abs(x) > 1 else CREAM); n.add('gold', ball(.10, 12).at((x, 0, H + .28)))
    n.add('paint', beam((-2.75, 0, H), (2.75, 0, H), .14, .16, bev=.02), col=BLUE); x = np.linspace(-2.7, 2.7, 46); n.add('paint', board(np.r_[np.stack([x, H + .10 + 0 * x], 1), np.stack([x, H + .34 + .10 * np.abs(np.sin(x * np.pi / 1.7 + np.pi / 2))], 1)[::-1]], .05, .012).at((0, -.09, 0)), col=CREAM); n.add('lamp', *bulbs([(k, -.15, H + .24) for k in np.linspace(-2.5, 2.5, 16)], .038))
    for i, x in enumerate((-1.7, 0, 1.7)):
        b = n.kid(Node(f'boat-{i + 1}', (x, 0, H - .10), seats=[[0, -2.42, .62], [0, -2.42, -.62]])); col = [RED, BLUE, GREEN][i]; ys = np.linspace(-1.25, 1.25, 17); u = ys / 1.25; keel = -2.95 + .62 * np.abs(u) ** 2.6; rim = -2.22 + .42 * u ** 2; wd = .40 * (1 - np.abs(u) ** 3) + .03
        rows = [np.stack([wd * np.sin(g) * (1 if g < 1.57 else 1), ys, keel + (rim - keel) * (1 - np.cos(g)) if abs(g) > 0 else keel], 1) for g in np.linspace(-np.pi / 2, np.pi / 2, 9)]; P = np.stack(rows); hull = agree(grid(P, flip=True)); b.add('paint', hull.both(), col=col)
        for s in (-1, 1): b.add('gold', tube(np.stack([s * wd, ys, rim + .01], 1), .028, 7)); b.add('iron', *[rod((s * .30, y, -2.15), (s * .10, 0, 0), .017, 6) for y in (-.62, .62)]); b.add('canvas2', *[pennant(.3, .2, GOLD).at((0, s * 1.25, -1.72), rot(z=90))])
        b.add('timber', *[box(.50, .28, .035).at((0, s * .62, -2.44)) for s in (-1, 1)], box(.24, .8, .03).at((0, 0, -2.82))); b.add('iron', rod((-.12, 0, 0), (.12, 0, 0), .06, 10))
        for s in (-1, 1): b.add('cloth2', tube([(0, s * .10, -.1), (0, s * .30, -1.75)], .015, 5).tint(['#e5688a', '#3f86c4'][(s + 1) // 2]), lathe([(0, 0), (.035, -.03), (.045, -.14), (0, -.17)][::-1], 7, True).at((0, s * .30, -1.72)).tint(WHITE))
    n.add('timber', *[box(1.4, .5, .07).at((x, -1.55, .10)) for x in (-1.7, 0, 1.7)]); return n


# ---------- the fair's own things, where the old code cannot simply be asked for new ones ----------
def marquee():
    """The tea tent, up again: open along the front, with tables laid."""
    n = Node('marquee', solid=solid_box(10, 4.1, 6.4)); W, D, E, P = 4.8, 3.1, 2.25, 4.0; k = 12; ridge = 3.2
    for i in range(k):
        a, b = -W + 2 * W * i / k, -W + 2 * W * (i + 1) / k; col = SKY if i % 2 else WHITE
        for s in (-1, 1):
            n.add('canvas2', sheet(lambda u, v: np.stack([(a + (b - a) * u) * (1 - v) + np.clip(a + (b - a) * u, -ridge, ridge) * v, s * D * (1 - v), E + (P - E) * v ** 1.25 - .06 * np.sin(np.pi * u) * np.sin(np.pi * v)], -1), 4, 10), sheet(lambda u, v: np.stack([a + (b - a) * u, s * (D + .03) + u * 0, E - (1 - v) * (.12 + .15 * np.sin(np.pi * u) ** .6)], -1), 6, 1), col=col)
        n.add('canvas2', sheet(lambda u, v: np.stack([a + (b - a) * u, D + .04 * np.sin(u * np.pi * 4) * (1 - v), v * E], -1), 12, 1), col=col)
    for s in (-1, 1):
        n.add('canvas2', *[sheet(lambda u, v: np.stack([s * (W + (ridge - W) * v), (u - .5) * 2 * D * (1 - v), E + (P - E) * v ** 1.25], -1), 6, 10).tint(WHITE)], *[sheet(lambda u, v: np.stack([s * W + .04 * np.sin(u * np.pi * 4), -D + 2 * D * (j + u) / 8, v * E], -1), 8, 1).tint(SKY if j % 2 else WHITE) for j in range(8)]); n.add('timber', rod((s * ridge, 0, 0), (s * ridge, 0, P + .55), .06, 9)); n.add('gold', ball(.09, 10).at((s * ridge, 0, P + .6))); n.add('canvas2', pennant(.9, .4, RED).at((s * ridge, 0, P + .38)))
    for x in np.linspace(-W, W, 5): n.add('timber', rod((x, -D, 0), (x, -D, E), .045, 8)); n.add('hessian', rod((x, -D, E), (x * 1.04, -D - 1.1, .15), .012, 5)); g, f = garland([(x, -D - .06, z) for z in (E - .1, .9)], .05, int(x * 9) + 90, (0, -1., 0)); n.add('cloth2', g, *f)
    q = np.random.default_rng(3); pot = lambda: lathe([(0, 0), (.09, 0), (.12, .08), (.09, .17), (.03, .20), (0, .22)], 12, True)
    for x in (-3.0, 0, 3.0):
        n.add('timber', box(2.3, .8, .04).at((x, .9, .74)), *[beam((x + a, .9 + b, 0), (x + a, .9 + b, .74), .06, .06) for a in (-1., 1.) for b in (-.3, .3)], *[box(2.2, .26, .04).at((x, .9 + s * .75, .44)) for s in (-1, 1)], *[beam((x + a, .9 + s * .75, 0), (x + a, .9 + s * .75, .43), .05, .16) for a in (-.9, .9) for s in (-1, 1)]); n.add('canvas2', sheet(lambda u, v: np.stack([x + (u - .5) * 2.4, .9 + np.clip((v - .5) * 1.5, -.42, .42), .768 - np.maximum(0, np.abs((v - .5) * 1.5) - .42)], -1), 8, 14).tint(WHITE))
        n.add('paint', pot().at((x - .2, .9, .772)), col=[RED, BLUE, GREEN][int(x / 3) + 1]); n.add('paint', *[lathe([(0, 0), (.07, .004), (.075, .012), (.03, .014), (.042, .065), (.036, .065), (.02, .02)], 10).at((x - .9 + j * .36, .9 + (-.24 if j % 2 else .24), .772)) for j in range(6)], col=CREAM); n.add('timber', lathe([(0, 0), (.16, 0), (.16, .07), (0, .09)], 16).at((x + .35, .9, .772))); n.add('cloth2', *blooms([(x + .7 + a, .9 + b, .95) for a, b in q.normal(0, .06, (6, 2))], [(0, 0, 1.)] * 6, .06, int(x))); n.add('glass', lathe([(0, 0), (.05, 0), (.04, .14), (.05, .16)], 10).at((x + .7, .9, .772)))
    R = rot(-14, 0, 0); n.add('paint', box(2.6, .035, .44, .01).at((0, -D - .1, E + .52)), col=CREAM); n.add('signs', sign('eat', 2.55).at((0, -D - .12, E + .31))); return n


def giant():
    n = Node('onion-giant', solid=dict(shape='cylinder', radius=1.15, height=2.8)); a = np.linspace(0, TAU, 53 if not L.far else 15); pr = np.array([(.05, .60), (.55, .64), (.95, .95), (1.10, 1.42), (1.02, 1.85), (.72, 2.15), (.36, 2.36), (.17, 2.62), (.13, 2.9)]); from scipy.interpolate import CubicSpline; t = np.linspace(0, 1, 34 if not L.far else 9); q = CubicSpline(np.linspace(0, 1, len(pr)), pr)(t); rib = 1 + .018 * np.cos(a * 13)
    n.add('onion', grid(np.stack([np.stack([r * rib * np.cos(a), r * rib * np.sin(a), a * 0 + z], 1) for r, z in q]), True, uv=None)); n.add('cloth2', *[tube([(0, 0, 2.8), (.10 * np.cos(b), .10 * np.sin(b), 3.0), (.32 * np.cos(b), .32 * np.sin(b), 3.2 + .1 * np.sin(b * 3)), (.5 * np.cos(b), .5 * np.sin(b), 3.12)], [.06, .05, .035, .01], 6).tint(LEAF) for b in np.arange(6) * 1.05])
    n.add('paint', lathe([(1.18, -.25), (1.18, .10), (1.10, .14), (1.10, .52), (1.16, .56), (1.16, .64), (0, .66)], 10), col=GREEN); n.add('gold', lathe([(1.17, .57), (1.20, .60), (1.17, .63)], 10)); b = np.linspace(0, TAU, 33); g, f = garland(np.c_[1.0 * np.cos(b), 1.0 * np.sin(b), np.full(33, .70)], .09, 5, (0, 0, 1.)); n.add('cloth2', g, *f); return n


BUILD = [('big-top', big_top), ('maypole', maypole), ('maypole-ribbon', maypole_ribbon), ('big-wheel', big_wheel), ('swing-boats', swing_boats), ('marquee', marquee), ('onion-giant', giant)] + [(k, f) for k, f in fayre.BUILD if k not in ('marquee', 'onion-giant', 'onion-string')]
_add = Node.add; Node.add = lambda s, mat, *ms, col=None: s if mat == 'wisps' else _add(s, mat, *ms, col=col)   # no loose straw
_shade = lib.shade; lib.shade = lambda root, **kw: _shade(root, **{**kw, 'damp': 0., 'strength': .5, 'ground': kw.get('ground', True)})
lib.L.small = .22
if __name__ == '__main__': make('fair' if not sys.argv[1:] else f'fair-{sys.argv[1]}', BUILD, fayre.CREDIT, sys.argv[1:] or None)
