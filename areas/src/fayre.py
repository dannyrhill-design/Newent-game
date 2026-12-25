"""The abandoned Onion Fayre: python fayre.py [object ...]"""
import sys, functools, numpy as np
import lib, surfaces, rides, sculpt
from lib import *
from surfaces import st

RED, CREAM, GOLD, GREEN, BLUE, MAROON = '#c2352a', '#efe4c8', '#d9a53f', '#4a8566', '#4a72a0', '#9a3034'
_g = '#e8b94a'; _r = '#7d1d18'; _c = '#e6d9b8'; _k = '#1c1714'; Ry, Sa, Sm = 'rye/files/rye-latin-400-normal', 'sancreek/files/sancreek-latin-400-normal', 'smokum/files/smokum-latin-400-normal'
SIGN = {}
def _sheet():
    rows = []; y = 0
    def put(name, x, y, w, h, ground, words): SIGN[name] = (x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024, w / h); rows.append(((x, y, x + w - 1, y + h - 1), ground, words))
    put('arch', 0, 0, 2048, 230, _r, [('NEWENT ONION FAYRE', Sa, 190, _g, _k, .52, 0)])
    for i, (t, g) in enumerate((('ONION', _r), ('GALLOPERS', '#24476b'), ('NEWENT', '#2d5a42'), ('FAYRE', _r))): put(f'round{i}', i * 512, 230, 512, 150, g, [(t, Sa, 118, _g, _k, .5, 0)])
    put('helter', 0, 380, 1024, 130, _c, [('HELTER SKELTER', Ry, 100, '#a3261c', None, .5, 0)]); put('onions', 1024, 380, 1024, 130, '#2d5a42', [('PRIZE ONIONS', Ry, 96, _c, _k, .5, 0)])
    put('hoopla', 0, 510, 1024, 130, _r, [('HOOPLA  3 RINGS 6d', Ry, 86, _g, _k, .5, 0)]); put('teas', 1024, 510, 1024, 130, _c, [('HOT TEAS & ONION SOUP', Ry, 78, '#24476b', None, .5, 0)])
    put('pay', 0, 640, 512, 170, _c, [('PAY HERE', Ry, 92, '#a3261c', None, .5, 0)]); put('eat', 512, 640, 1024, 170, _c, [('ONION EATING CONTEST', Ry, 72, '#7d1d18', None, .33, 0), ('LADIES SKINNED  .  GENTS WHOLE', Sm, 50, _k, None, .74, 0)]); put('best', 1536, 640, 512, 170, '#24476b', [('FIRST', Sa, 88, _g, _k, .32, 0), ('PRIZE', Sa, 88, _g, _k, .74, 0)])
    put('closed', 0, 810, 700, 200, _c, [('CLOSED', Ry, 100, _k, None, .36, 0), ('UNTIL FURTHER NOTICE', Sm, 58, _k, None, .78, 0)]); put('round4', 700, 810, 512, 150, '#5a2350', [('ALL THE FUN', Sa, 90, _g, _k, .5, 0)])
    return rows
_ROWS = _sheet(); surface('signs', lambda: surfaces.lettered(_ROWS), 1.); CREDIT = 'Made in Blender for Newent in 3D. Letters: Rye, Sancreek and Smokum (SIL Open Font Licence).'


def sign(name, w, h=None, t=.03):
    """A lettered board, front only; put it on a plain one."""
    x0, y0, x1, y1, r = SIGN[name]; h = h or w / r; return card(w, h, (x0, y0, x1, y1), 1).at((0, -t / 2 - .001, 0))


def onion(r, seed=0, lie=None, green=False, n=11):
    """One onion, neck up. Some are pale, some have gone black."""
    q = np.random.default_rng(seed); k = q.uniform(.85, 1.1); pr = [(.10, -.90 * k), (.66, -.70 * k), (1., -.05), (.86, .46 * k), (.42, .82 * k), (.14, 1.08 * k), (.09, 1.42 * k)]
    m = lathe([(a * r, z * r) for a, z in pr], n, True); m.uv = np.stack([np.arctan2(m.v[:, 0], m.v[:, 1]) / TAU * .5 + q.random(), m.v[:, 2] / r * .22 + q.random()], 1); m = m.tint(np.array([1., .95, .9]) * q.uniform(.55, 1.05) if q.random() < .8 or lib.NEW else np.array([.22, .20, .17])); R = rot(*(q.uniform(-1, 1, 3) * (70 if lie is None else lie))); return m.at((0, 0, 0), R)


def onion_string(length, r=.042, seed=0):
    """Onions plaited on a cord, hanging down from the origin."""
    q = np.random.default_rng(seed); t = np.linspace(0, 1, 9); a = tube(np.stack([.006 * np.sin(t * 9), .006 * np.cos(t * 8), -t * length], 1), .009, 6); out = []; n = int(length / (r * .9))
    for i in range(n): w = i * 2.2 + q.uniform(-.3, .3); z = -length * .12 - (length * .88) * i / n; d = np.array([np.cos(w), np.sin(w), 0]); out.append(onion(r * q.uniform(.8, 1.15), seed * 50 + i, 0, n=8).at((0, 0, z) + d * r * 1.0, along(np.array([-d[0], -d[1], .9]))))
    return a, out


def boards(n, w, h, t, gap=.006, seed=0, gone=0., col=None, wob=.006):
    """Upright boards side by side, front facing -y, from z = 0, centred."""
    q = np.random.default_rng(seed); s = w / n; out = []
    for i in range(n):
        g, a, b, c = q.random(), q.normal(0, wob), q.normal(0, wob), q.uniform(.82, 1.08)
        if g < gone and not lib.NEW: continue
        out.append(box(s - gap, t, h * (1 if g > gone * 1.6 or lib.NEW else q.uniform(.5, .9)), .004).slide(seed * 31 + i).tint([c, c, c]).at((-w / 2 + s * (i + .5), a, h / 2 if g > gone * 1.6 or lib.NEW else h * .4), rot(0, b * 60, 0)))
    return out


def wheel(r, w=.07, n=12, hub=.09):
    """A wooden cartwheel, axle along x."""
    out = [lathe([(r - .055, -w / 2), (r - .012, -w / 2), (r - .012, w / 2), (r - .055, w / 2), (r - .055, -w / 2)], 32)]; out += [beam([0, 0, 0], [(r - .04) * np.cos(a), (r - .04) * np.sin(a), 0], .032, .045, bev=.008) for a in np.arange(n) * TAU / n]; out.append(lathe([(0, -w * 1.3), (hub * .7, -w * 1.3), (hub, -w * .6), (hub, w * .6), (hub * .7, w * 1.5), (0, w * 1.5)], 16)); tyre = lathe([(r - .013, -w / 2 - .002), (r, -w / 2 - .002), (r, w / 2 + .002), (r - .013, w / 2 + .002)], 32); R = rot(0, 90, 0); return [m.at(R=R) for m in out], tyre.at(R=R)


def bulbs(points, r=.03):
    return [lathe([(0, -r * 1.2), (r * .7, -r * .9), (r, 0), (r * .7, r * .7), (0, r)], 6, True).at(p) for p in points]


def torn(m, scale, level, seed, extra=0.):
    return m if lib.NEW else clip(m, noise(m.v, scale, seed, 4) + level + extra)


# ---------- carousel ----------
R_, DECK = 4.9, .55
def carousel():
    n = Node('carousel', solid=dict(shape='cylinder', radius=5.0, height=DECK), turns='clockwise seen from above', deck=DECK, slide=.22); q = np.random.default_rng(1)
    for i in range(8): a = i * TAU / 8 + .2; d = np.array([np.cos(a), np.sin(a), 0]); n.add('timber', beam(d * .9, d * 4.7 + [0, 0, 0], .16, .30, bev=.012, seed=i).at((0, 0, .02)))
    # centre: a ten sided drum of cracked mirrors in gilt frames
    k = 10; ri = 1.22
    for i in range(k):
        a = i * 360 / k; R = rot(z=a); w = 2 * ri * np.tan(np.pi / k); P = lambda x, y, z: R @ np.array([x, y - ri, z]); n.add('paint', box(w, .05, .70, .01).at(P(0, .0, .72), R), col=[MAROON, BLUE][i % 2]); n.add('paint', box(w, .05, .62, .01).at(P(0, 0, 4.02), R), col=[GREEN, MAROON][i % 2])
        if i not in (3, 7) or lib.NEW: n.add('mirror', box(w - .16, .012, 2.42, .001).slide(i).at(P(0, .01, 2.38), R))
        else: n.add('mirror', torn(sheet(lambda u, v: np.stack([(u - .5) * (w - .16), u * 0, v * 2.42], -1), 12, 30), .5, -.05, i).at(P(0, .01, 1.17), R)); n.add('timber', box(w - .1, .02, 2.5, .003).at(P(0, .04, 2.38), R))
        for s in (-1, 1): n.add('gold', tube([(s * (w / 2 - .055), -.02, z) for z in np.linspace(1.08, 3.70, 2)], .035, 8).at(P(0, 0, 0), R))
        for z in (1.12, 3.66): n.add('gold', beam((-w / 2 + .05, 0, z), (w / 2 - .05, 0, z), .06, .08, bev=.02).at(P(0, -.02, 0), R))
        t = np.linspace(0, np.pi, 9); n.add('gold', board(np.r_[np.stack([np.cos(t) * .26, np.sin(t) * .17 + .02], 1), [(-.30, -.03), (.30, -.03)]], .035, .008).at(P(0, -.05, 3.72), R)); n.add('gold', ball(.045, 10).at(P(0, -.06, .72), k=None), *[ball(.03, 8, (1, .4, 1)).at(P(x, -.04, z)) for x in (-.26, .26) for z in (.50, .94)])
        n.add('gold', beam((-w / 2, 0, 4.36), (w / 2, 0, 4.36), .09, .09, bev=.03).at(P(0, -.02, 0), R)); n.add('lamp', *bulbs([P(x, -.05, 4.08) for x in (-.24, 0, .24)], .032))
    n.add('dark', lathe([(ri * .96, .3), (ri * .96, 4.4)], 20)); n.add('iron', lathe([(.13, 0), (.13, 6.6)], 14), col='#4a3a34')
    T = n.kid(Node('turn'))
    # deck: two rings of radial frames and boards laid along them
    for i in range(24):
        a = i * TAU / 24; mid = a + TAU / 48; c = rot(z=np.degrees(mid)); h = np.pi / 24
        T.add('timber', beam([1.36 * np.cos(a), 1.36 * np.sin(a), DECK - .09], [4.86 * np.cos(a), 4.86 * np.sin(a), DECK - .09], .07, .12, bev=.008, seed=i))
        for j in range(19):
            r = 1.46 + j * .181; g = q.random(); t = q.uniform(.7, 1.05)
            if g < .035 and 3 < j < 17 and not lib.NEW: continue
            m = box(.174, 2 * r * np.tan(h) - .012, .028, 0).slide(i * 40 + j).tint([t, t * .97, t * .93]).at((r, 0, DECK - .014 + q.normal(0, .0015)), rot(0, q.normal(0, .5), q.normal(0, .3))); T.add('timber', m.at(R=c))
        rr = 4.90; T.add('paint', box(.035, 2 * rr * np.tan(h) + .01, .20, .006).slide(i).at((rr, 0, DECK - .09)).at(R=c), col=[RED, CREAM][i % 2]); T.add('gold', beam((rr + .01, -rr * np.tan(h), DECK + .015), (rr + .01, rr * np.tan(h), DECK + .015), .05, .035, bev=.012).at(R=c))
        if i % 24 != 5 or lib.NEW: T.add('timber', box(.27, 2 * 4.80 * np.tan(h) - .02, .035, .006).slide(i + 90).at((4.94, 0, .26)).at(R=c)); T.add('iron', *[tube([(4.86, y, DECK - .12), (4.90, y, .25), (5.02, y, .235)], .011, 6).at(R=c) for y in (-.4, .4)], col='#554a42')
    # roof: sweeps, tilt and rounding boards
    top, rim = 6.55, 4.62
    for i in range(24):
        a = i * TAU / 24; d = np.array([np.cos(a), np.sin(a), 0]); T.add('paint', beam(d * .25 + [0, 0, 4.92], d * 4.86 + [0, 0, 4.50], .07, .12, bev=.008, seed=i), col=CREAM if i % 2 else RED); T.add('timber', beam(d * .2 + [0, 0, top - .10], d * 4.86 + [0, 0, rim + .02], .05, .07, bev=.006, seed=i + 30))
        if i % 2: T.add('iron', rod(d * 2.4 + [0, 0, 4.72], d * 2.4 + [0, 0, 5.65], .012, 6), col='#665a50'); T.add('lamp', *bulbs([d * r + [0, 0, 4.83 - r * .0911 - .10] for r in (1.7, 2.4, 3.1, 3.8, 4.5)], .032)); T.add('iron', *[lathe([(.016, 0), (.016, .06)], 6).at(d * r + [0, 0, 4.83 - r * .0911 - .075]) for r in (1.7, 2.4, 3.1, 3.8, 4.5)], col='#4a4038')
    def tilt(i):
        lo, hi = i * TAU / 24, (i + 1) * TAU / 24
        def fn(u, v): r = 5.02 - v * 4.80; w = lo + (hi - lo) * u; z = rim + .06 + (top - rim) * v ** 1.08; s = np.sin(u * np.pi) * np.sin(np.clip(v * 1.05, 0, 1) * np.pi) * (.10 + .08 * np.sin(i * 7.)); return np.stack([r * np.cos(w), r * np.sin(w), z - s], -1)
        return sheet(fn, 6, 22, uv=lambda u, v: np.stack([u * 1.2, v * 5.1], -1))
    for i in range(24):
        m = tilt(i); lev = {4: -.35, 5: -.12, 13: .0, 14: -.30, 20: .1}.get(i, .42); T.add('canvas2', torn(m, .9, lev, 7), col='#b5402f' if i % 2 else '#eee6d2')
    for i in range(24):  # hanging valance
        lo = i * TAU / 24
        if i in (4, 14, 15) and not lib.NEW: continue
        def fn(u, v): w = lo + u * TAU / 24; return np.stack([(4.98 + .02 * np.sin(u * 19 + i)) * np.cos(w), (4.98 + .02 * np.sin(u * 19 + i)) * np.sin(w), rim + .05 - v * (.20 + .10 * np.abs(np.sin(u * np.pi * 3)))], -1)
        T.add('canvas2', sheet(fn, 18, 2), col='#eee6d2' if i % 2 else '#b5402f')
    npan = 16
    for i in range(npan):
        a = i * TAU / npan; h = TAU / npan / 2; rr = 5.06; name = ('round0', 'round1', 'round2', 'round3', 'round4')[(i * 3) % 5]; g = Node('p'); x0, y0, x1, y1, _ = SIGN[name]
        arc = lambda s, z, dr=0.: np.stack([(rr + dr) * np.sin(s * h), -(rr + dr) * np.cos(s * h) + rr, z], -1)
        def face(u, v): s = (u * 2 - 1) * .985; return arc(s, v * .56 + .0)
        front = sheet(face, 10, 1, uv=lambda u, v: np.stack([x0 + (x1 - x0) * u, y0 + (y1 - y0) * v], -1)); back = grid(np.stack([arc(np.linspace(-1, 1, 11) * .985, np.full(11, z), -.03) for z in (.56, .0)])); s = np.linspace(-1, 1, 33); crest = .60 + .20 * np.exp(-(s / .30) ** 2) + .07 * np.exp(-((np.abs(s) - .82) / .12) ** 2) - .03 * np.cos(s * 14); scr = grid(np.stack([arc(s * .985, np.full(33, .55), .015), arc(s * .985, crest, .015)])); scb = grid(np.stack([arc(s * .985, crest, -.03), arc(s * .985, np.full(33, .55), -.03)])); edge = grid(np.stack([arc(s * .985, crest, .015), arc(s * .985, crest, -.03)]))
        fin = [front]; gilt = [scr, scb, edge] + [tube(arc(s[::4] * .985, np.full(9, z), .012), .024, 6) for z in (.0, .56)]; lp = bulbs([arc(np.array(q_), np.array(.615), .06) for q_ in (-.6, -.3, .0, .3, .6)] + [arc(np.array(q_), np.array(-.03), .05) for q_ in (-.75, -.25, .25, .75)], .034)
        if i == 11 and not lib.NEW: continue
        R0 = rot(z=np.degrees(a) + 90); base = np.array([rr * np.cos(a), rr * np.sin(a), rim - .10]); Rl = R0 @ rot(y=-24) if i == 5 and not lib.NEW else R0; base = base + [0, 0, -.22] if i == 5 and not lib.NEW else base; put = lambda m: m.at(base, Rl)
        T.add('signs', *map(put, fin)); T.add('paint', put(back), col=MAROON); T.add('gold', *map(put, gilt)); T.add('lamp', *map(put, lp))
    # crown and onion finial
    T.add('paint', lathe([(.62, top - .28), (.66, top - .16), (.40, top + .02), (.30, top + .16), (.36, top + .22), (.20, top + .30)], 24), col=RED); T.add('gold', lathe([(.66, top - .19), (.70, top - .15), (.66, top - .11)], 24, True), lathe([(.36, top + .18), (.40, top + .22), (.36, top + .26)], 20, True))
    o = lathe([(.05, .0), (.20, .05), (.31, .20), (.33, .34), (.26, .52), (.12, .66), (.06, .78), (.045, .95), (.0, .98)], 24, True); o.uv = np.stack([np.arctan2(o.v[:, 0], o.v[:, 1]) / TAU, o.v[:, 2] * .8], 1); T.add('onion', o.at((0, 0, top + .28), rot(4, 7)))
    # cranks under the roof, brass poles, mounts
    outer = [('horse_a', 'cream'), ('pig', 'paint'), ('horse_b', 'chestnut'), ('cockerel', 'paint'), ('horse_a', 'black'), ('coach', 'paint'), ('horse_b', 'white'), ('hare', 'paint')]; inner = [('horse_b', 'blue'), ('horse_a', 'rose'), ('horse_b', 'dun'), ('horse_a', 'grey')]; places = [(4.02, i * 45 + 7.5, m) for i, m in enumerate(outer)] + [(2.35, i * 90 + 30, m) for i, m in enumerate(inner)]
    for i in range(6): a = i * TAU / 6 + .13; d = np.array([np.cos(a), np.sin(a), 0]); T.add('iron', rod(d * .3 + [0, 0, 4.62], d * 4.5 + [0, 0, 4.38], .028, 8), col='#5a4a40')
    kinds = {}
    for i, (r, deg, (what, how)) in enumerate(places):
        s = rides.load(what)[how]; p = np.array([r * np.cos(rad(deg)), r * np.sin(rad(deg)), DECK]); R = rot(z=deg); z = np.linspace(0, 3.95, 34); w = z * 11; tw = lathe([(.052, 0), (.052, .03), (.030, .05), (.023, .06)], 10); pole = grid(np.stack([np.stack([(.021 + .005 * np.cos(2 * (b - w_))) * np.cos(b), (.021 + .005 * np.cos(2 * (b - w_))) * np.sin(b), np.full(8, z_)], 1) for z_, w_ in zip(z, w) for b in [np.linspace(0, TAU, 8, endpoint=False)]]), True) if not L.far else rod((0, 0, 0), (0, 0, 3.95), .023)
        T.add('gold', pole.at(p), tw.at(p)); name = what.replace('_', '-'); m = T.kid(Node(f'mount-{i + 1:02d}', p + [0, 0, .02], R, ride=how if 'horse' in what else what)); keep = None
        if lib.NEW: m.x['seats'] = [[0, .72, .40], [0, .72, -.40]] if what == 'coach' else [[0, 1.17, 0]]; i = 99
        if i == 9: keep = lambda c: ~((c[:, 1] < -.445 - (c[:, 2] - 1.35) * .55) & (c[:, 2] > 1.18))
        if i == 4: keep = lambda c: ~((c[:, 2] < .60) & (c[:, 1] > .45) & (c[:, 0] > 0))
        if i == 6: keep = lambda c: ~((c[:, 2] < .62) & (c[:, 1] < -.60))
        m.add(s, sculpt.piece(name, keep))
        if i == 9: m.add('timber', *[box(q.uniform(.02, .045), q.uniform(.02, .04), q.uniform(.05, .13), .004).at((x, -.470 + abs(x) * .3 + y, 1.325 + y * .7 + q.uniform(-.01, .02)), rot(38, x * 90, 0)) for x in np.linspace(-.07, .07, 6) for y in (-.045, 0, .045)])
        if i in (4, 6): e = (.105, .60, .62) if i == 4 else (.098, -.60, .65); m.add('timber', ball(.036, 8).at(e), rod(e, np.array(e) + (0, .03 if i == 4 else .02, -.09), .009, 5))
        if what != 'coach': m.add('iron', rod((-.19, -.02 + (.02 if what != 'cockerel' else 0), .83), (.19, 0, .83), .012, 6), *[tube([(x * .175, 0, .83), (x * .205, 0, .70), (x * .205, -.03, .675), (x * .205, .03, .675), (x * .205, 0, .70)], .008, 5) for x in (-1, 1)], col='#8a7a60')
    return n
carousel.shade = dict(reach=1.4)



# ---------- stalls ----------
def awning(w, d, h0, h1, seed, cols=(RED, CREAM), k=8, tear=.36, sag=.10):
    """Striped cloth over a stall: high at the back, low at the front, with a scalloped edge."""
    out = []
    for i in range(k):
        a, b = i / k, (i + 1) / k; p = seed * 1.7
        def fn(u, v): U = a + (b - a) * u; return np.stack([(U - .5) * w, -d / 2 - .25 + v * (d + .28), h0 + (h1 - h0) * v - sag * np.sin(np.pi * v) * (.6 + .4 * np.sin(U * 3 + p)) - .05 * np.abs(np.sin(U * np.pi * 3)) * np.sin(np.pi * v)], -1)
        def hem(u, v): U = a + (b - a) * u; return np.stack([(U - .5) * w, -d / 2 - .25 - .02 * np.sin(U * 21 + p) * (1 - v), h0 - (1 - v) * (.10 + .17 * np.sin(np.pi * u) ** .6)], -1)
        out += [(torn(sheet(fn, 5, 22), .75, tear + (-.55 if (seed + i) % 7 == 3 else 0), seed), cols[i % 2]), (sheet(hem, 8, 3), cols[i % 2])]
    return out


def stall(name, seed, board_name, cols, front, side):
    n = Node(name, solid=solid_box(3.2, 2.9, 2.1)); q = np.random.default_rng(seed); w, d = 3.1, 2.1
    for x in (-1, 1):
        n.add('paint', beam((x * w / 2, -d / 2, -.1), (x * (w / 2 + q.normal(0, .02)), -d / 2 + q.normal(0, .03), 2.45), .075, .075, (0, 1, 0), seed=seed + 1), beam((x * w / 2, d / 2, -.1), (x * w / 2, d / 2 + q.normal(0, .03), 2.85), .075, .075, (0, 1, 0), seed=seed + 2), beam((x * w / 2, -d / 2 - .2, 2.42), (x * w / 2, d / 2, 2.84), .05, .07, seed=seed + 3), col=cols[1])
        n.add('paint', *[m.at((x * w / 2, 0, .02), rot(z=90 * x)) for m in boards(11, d - .1, .92, .022, seed=seed + 5 + x, gone=.06)], col=side)
    n.add('paint', beam((-w / 2, -d / 2, 2.44), (w / 2, -d / 2, 2.44), .05, .08, seed=seed), beam((-w / 2, d / 2, 2.84), (w / 2, d / 2, 2.84), .05, .08, seed=seed), beam((-w / 2, d / 2, 1.5), (w / 2, d / 2, 1.5), .04, .06, seed=seed), col=cols[1])
    n.add('paint', *[m.at((0, -d / 2, .02)) for m in boards(17, w - .08, .90, .022, seed=seed, gone=.07)], col=front); n.add('gold', beam((-w / 2, -d / 2 - .02, .93), (w / 2, -d / 2 - .02, .93), .03, .05, bev=.012))
    for j in range(4): t = q.uniform(.8, 1.05); n.add('timber', box(w + .1, .142, .035, .006).slide(seed * 9 + j).tint([t] * 3).at((0, -d / 2 - .06 + j * .148, .965 + q.normal(0, .003)), rot(0, q.normal(0, .3), 0)))
    n.add('canvas2', *[]); [n.add('canvas2', m, col=c) for m, c in awning(w + .16, d, 2.50, 2.90, seed, cols)]
    back = sheet(lambda u, v: np.stack([(u - .5) * w, d / 2 + .02 + .05 * np.sin(u * 17 + v * 3) * (1 - v) + .03 * np.sin(u * 31), .1 + v * 2.72], -1), 26, 24); n.add('canvas2', torn(back, 1.0, .28, seed + 3), col=CREAM if lib.NEW else '#b9b09a')
    for x in (-1, 1): side_ = sheet(lambda u, v: np.stack([x * (w / 2 + .015 + .03 * np.sin(u * 13) * (1 - v)), -d / 2 + .5 + u * (d - .5), .95 + v * 1.7], -1), 12, 14); n.add('canvas2', torn(side_, .8, .02, seed + 5 + x), col=CREAM if lib.NEW else '#b9b09a')
    s = sign(board_name, 2.6); R = rot(0, q.uniform(-4, 4), 0); at = (0, -d / 2 - .30, 2.62); n.add('paint', box(2.66, .03, .37, .01).at(at, R), col=cols[0]); n.add('signs', s.at((0, 0, -.165)).at(at, R)); n.add('gold', *[beam((-1.35, -.022, z), (1.35, -.022, z), .02, .03, bev=.008).at(at, R) for z in (-.185, .185)]); n.add('lamp', *bulbs([(x, -d / 2 - .22, 2.30) for x in (-1.2, -.4, .4, 1.2)], .035)); n.add('iron', *[rod((x, -d / 2 - .22, 2.33), (x, -d / 2 - .16, 2.52), .006, 5) for x in (-1.2, -.4, .4, 1.2)]); return n


def crate(w=.56, d=.40, h=.30, seed=0, fill=0):
    """A slatted crate, `fill` onions deep."""
    a = [box(w, .012, h / 3 - .014, .002).at((0, y * d / 2, h / 6 + h / 3 * i)) for i in range(3) for y in (-1, 1)] + [box(.012, d, h / 3 - .014, .002).at((x * w / 2, 0, h / 6 + h / 3 * i)) for i in range(3) for x in (-1, 1)] + [box(.03, .03, h, .003).at((x * (w / 2 - .02), y * (d / 2 - .02), h / 2)) for x in (-1, 1) for y in (-1, 1)] + [box(w, d / 4 - .01, .012, .002).at((0, (i - 1.5) * d / 4, .01)) for i in range(4)]
    q = np.random.default_rng(seed); on = [onion(q.uniform(.035, .05), seed * 90 + i, 60, n=8).at(((q.random() - .5) * (w - .12), (q.random() - .5) * (d - .12), h * (.62 + .10 * fill * q.random()))) for i in range(int(fill * 22))]; return [m.slide(seed + i) for i, m in enumerate(a)], on


def pile(rx, ry, h, n, seed, r=.042):
    q = np.random.default_rng(seed); out = []
    for i in range(n): a = i * 2.39996; t = np.sqrt((i + .5) / n); out.append(onion(q.uniform(.8, 1.25) * r, seed * 77 + i, 70, n=9).at((rx * t * np.cos(a), ry * t * np.sin(a), h * (1 - t ** 1.6) + r * .7)))
    return out


def stall_onions():
    n = stall('stall-onions', 3, 'onions', (GREEN, CREAM), '#5d9474', '#5d9474'); q = np.random.default_rng(3)
    for i, x in enumerate((-1.1, -.38, .38, 1.1)):
        n.add('onion', *[m.at((x, -.78, .985)) for m in pile(.27, .22, .20, 24, 30 + i)])
        if L.far: n.add('onion', ball(.27, 10, (1, .8, .8)).at((x, -.78, .985)))
    for i in range(6): c, o = onion_string(q.uniform(.7, 1.05), .040, i); p = (-1.25 + i * .5, 1.0 - .02, 2.45); n.add('hessian', c.at(p)); n.add('onion', *[m.at(p) for m in o])
    c, o = crate(seed=2, fill=1); R = rot(z=12); n.add('timber', *[m.at((-1.0, -1.42, 0), R) for m in c]); n.add('onion', *[m.at((-1.0, -1.42, 0), R) for m in o]); return n


def bottle(r, h, seed=0): return lathe([(0, 0), (r, 0), (r, h * .55), (r * .8, h * .66), (r * .32, h * .78), (r * .32, h * .95), (r * .4, h), (0, h)], 10)


def stall_hoopla():
    n = stall('stall-hoopla', 5, 'hoopla', (RED, CREAM), '#c2352a', '#4a72a0'); q = np.random.default_rng(5)
    for j in range(3): n.add('paint', box(2.7, .42, .03, .006).slide(j).at((0, .05 + j * .32, 1.02 + j * .24)), box(2.7, .025, .22, .006).slide(j + 5).at((0, -.15 + j * .32, .90 + j * .24)), col=[BLUE, RED, CREAM][j])
    for i in range(15):
        j = i // 5; p = np.array([-1.1 + (i % 5) * .55 + q.normal(0, .03), .05 + j * .32, 1.035 + j * .24]); k = q.integers(4); n.add('paint', box(.15, .15, .06, .008).at(p + [0, 0, .03]), col=CREAM); p = p + [0, 0, .06]
        if k == 0: n.add('glass', bottle(.034, .22).at(p))
        elif k == 1: n.add('onion', onion(.055, i, 10).at(p + [0, 0, .05]))
        elif k == 2: n.add('gold', lathe([(0, 0), (.04, 0), (.035, .015), (.012, .03), (.012, .06), (.05, .10), (.055, .15), (.048, .15), (.04, .11), (0, .08)], 14).at(p), *[tube([(s * .05, 0, .14), (s * .085, 0, .13), (s * .075, 0, .095), (s * .04, 0, .085)], .005, 5).at(p) for s in (-1, 1)])
        else:  # a stuffed bear, one ear short
            n.add('cloth', ball(.055, 10, (1, .85, 1.15)).at(p + [0, 0, .06]), ball(.042, 10).at(p + [0, -.005, .155]), ball(.02, 6).at(p + [.03, 0, .195]), *[ball(.02, 6, (1, 1.9, 1)).at(p + [x * .04, -.04, .02]) for x in (-1, 1)], *[ball(.017, 6, (1, 1, 1.9)).at(p + [x * .06, -.01, .085], rot(0, x * -30, 0)) for x in (-1, 1)], ball(.018, 6).at(p + [0, -.043, .147]), col='#a87c4c'); n.add('dark', *[ball(.006, 5).at(p + [x * .015, -.040, .167]) for x in (-1, 1)])
    for i in range(9): a = np.linspace(0, TAU, 20, endpoint=False); p = (q.uniform(-1.2, 1.2), -1.0 + q.uniform(-.05, .3), .99 + .012) if i < 6 else (q.uniform(-1.2, 1.2), -1.5 + q.uniform(-.2, .2), .012); n.add('hessian', tube(np.stack([.09 * np.cos(a), .09 * np.sin(a), a * 0], 1), .009, 6, closed=True).at(p))
    return n


def stall_teas():
    n = stall('stall-teas', 8, 'teas', (BLUE, CREAM), CREAM, CREAM); q = np.random.default_rng(8)
    n.add('gold', lathe([(0, 0), (.15, 0), (.15, .03), (.12, .05), (.14, .09), (.17, .14), (.18, .40), (.165, .47), (.12, .51), (.05, .54), (.02, .57), (.03, .60), (0, .62)], 22, False).at((-1.05, -.78, .985)), rod((-1.05, -.95, 1.10), (-1.05, -1.02, 1.10), .014, 8), rod((-1.05, -1.0, 1.10), (-1.05, -1.0, 1.05), .010, 6), tube([(-1.22, -.78, 1.32), (-1.30, -.78, 1.36), (-1.30, -.78, 1.42), (-1.21, -.78, 1.44)], .010, 6), tube([(-.88, -.78, 1.32), (-.80, -.78, 1.36), (-.80, -.78, 1.42), (-.89, -.78, 1.44)], .010, 6))
    cup = lambda: cat([lathe([(.018, 0), (.024, .002), (.036, .03), (.042, .06), (.039, .06), (.032, .03), (0, .008)], 12), tube([(.036, 0, .05), (.060, 0, .045), (.056, 0, .022), (.032, 0, .02)], .004, 5), lathe([(0, 0), (.03, .001), (.062, .012), (.062, .015), (.03, .005), (0, .004)], 14)])
    for i in range(13): n.add('paint', cup().at((-.6 + (i % 7) * .27 + q.normal(0, .02), -.86 + (i // 7) * .2, .985), rot(0, 0, q.uniform(0, 360)) if i % 5 else rot(90, 0, 30)), col='#f4efe2')
    for i in range(7): n.add('paint', lathe([(0, 0), (.07, .002), (.115, .014), (.115, .018), (.07, .008), (0, .006)], 18).at((1.12, -.72, .985 + i * .011), rot(q.normal(0, 1), q.normal(0, 1), 0)), col='#eee6d4')
    pot = lathe([(0, 0), (.17, 0), (.19, .03), (.19, .24), (.20, .25), (.18, .25), (.175, .04), (0, .03)], 22); n.add('iron', pot.at((.55, -.50, .985)), *[tube([(.55 + s * .19, -.50, 1.19), (.55 + s * .245, -.50, 1.20), (.55 + s * .245, -.50, 1.15), (.55 + s * .19, -.50, 1.14)], .009, 6) for s in (-1, 1)], tube([(.55, -.50, 1.05), (.62, -.60, 1.30), (.66, -.66, 1.38)], .007, 6), col='#6a6660'); n.add('dark', disc(.177, 18).at((.55, -.50, 1.165)))
    n.add('timber', box(2.8, .22, .03).at((0, .9, 1.55)), box(2.8, .22, .03).at((0, .9, 1.95)), *[box(.03, .2, .15).at((x, .9, 1.47)) for x in (-1.2, 0, 1.2)])
    for i in range(12): p = (-1.25 + i * .22 + q.normal(0, .02), .88, 1.565 if i % 2 else 1.965); n.add('iron' if i % 3 == 0 else 'glass', lathe([(0, 0), (.055, 0), (.055, .13), (.045, .15), (.045, .17), (0, .17)], 12).at(p), col='#b84a3a' if i % 3 == 0 else None)
    return n


# ---------- the rest ----------
def arch():
    n = Node('fayre-arch', solid=dict(shape='posts', at=[[-2.85, 0], [2.85, 0]], radius=.62, height=4.6)); q = np.random.default_rng(6)
    for s in (-1, 1):
        for x in (-.5, .5):
            for y in (-.34, .34): n.add('paint', beam((s * 2.85 + x, y, -.25), (s * 2.85 + x * .92, y * .92, 3.62), .11, .11, (0, 1, 0), bev=.012, seed=int(x * 4 + y * 9 + s + 20)), col=RED)
        for z in (.25, 1.4, 2.5, 3.55): n.add('paint', *[beam((s * 2.85 - .5, y, z), (s * 2.85 + .5, y, z), .06, .09, seed=int(z * 7)) for y in (-.33, .33)], *[beam((s * 2.85 + x, -.33, z), (s * 2.85 + x, .33, z), .06, .09, seed=int(z * 9)) for x in (-.48, .48)], col=CREAM)
        for a, b in ((.25, 1.4), (1.4, 2.5), (2.5, 3.55)): n.add('timber', *[beam((s * 2.85 - k * .46, -.36, a), (s * 2.85 + k * .46, -.36, b), .05, .025, (0, 1, 0), seed=int(a * 9 + k)) for k in (-1, 1)])
        n.add('paint', *[m.at((s * 2.85, -.30, .28)) for m in boards(8, .92, 1.05, .02, seed=9 + s, gone=.08)], col=GREEN); o = onion(.30, 4 + s, 4, n=18); n.add('onion', o.at((s * 2.85, 0, 4.35))); n.add('paint', lathe([(.0, 3.62), (.50 - .16 * lib.NEW, 3.62), (.50 - .16 * lib.NEW, 3.72), (.38, 3.80), (.26, 3.98), (.30, 4.06), (.18, 4.12), (0, 4.12)], 20).at((s * 2.85, 0, 0)), col=RED)
        c, os = onion_string(1.3, .055, 60 + s); n.add('hessian', c.at((s * 2.25, -.30, 3.35))); n.add('onion', *[m.at((s * 2.25, -.30, 3.35)) for m in os])
    n.add('paint', *[beam((-3.35, y, z), (3.35, y, z), .08, .14, bev=.012, seed=int(z)) for y in (-.28, .28) for z in (3.55, 4.32)], col=CREAM); R = rot(0, -1.2, 0)
    x = np.linspace(-3.4, 3.4, 61); top = 4.40 + .22 * np.cos(x / 3.4 * np.pi / 2) + .10 * np.exp(-(x / .8) ** 2); out = np.r_[np.stack([x, x * 0 + 3.46], 1), np.stack([x, top], 1)[::-1]]; n.add('paint', board(out, .05, .012).at((0, -.36, 0)), col=MAROON); n.add('gold', tube(np.stack([x, x * 0 - .40, top], 1), .032, 8), tube([(-3.4, -.40, 3.46), (3.4, -.40, 3.46)], .032, 8))
    n.add('signs', sign('arch', 6.5).at((0, -.375, 3.555))); n.add('lamp', *bulbs([(x_, -.43, 3.40) for x_ in np.linspace(-3.2, 3.2, 17)] + [(x_, -.43, 4.475 + .22 * np.cos(x_ / 3.4 * np.pi / 2) + .10 * np.exp(-(x_ / .8) ** 2)) for x_ in np.linspace(-3.2, 3.2, 17)], .036)); o = lathe([(.05, 0), (.30, .06), (.47, .26), (.50, .44), (.40, .70), (.20, .88), (.09, 1.02), (.07, 1.22), (0, 1.25)], 26, True); o.uv = np.stack([np.arctan2(o.v[:, 0], o.v[:, 1]) / TAU, o.v[:, 2] * .7], 1); n.add('onion', o.at((0, -.05, 4.62), rot(0, -9, 0)).at(k=(1, 1, 1)))
    if lib.NEW: return n
    n.add('paint', box(1.05, .03, .46, .008).at((1.6, -.42, 3.05), rot(0, 14, 0)), col=CREAM); n.add('signs', sign('closed', 1.0).at((0, -.02, -.14)).at((1.6, -.42, 3.05), rot(0, 14, 0))); n.add('hessian', rod((1.2, -.42, 3.46), (1.22, -.42, 3.32), .008, 5), rod((2.05, -.42, 3.46), (2.02, -.42, 3.12), .008, 5)); return n


def _giant():
    from sculpt import Clay, V, biggest, smoothed, normals, proud, mix, hexc
    c = Clay((-1.18, -1.18, .45), (1.18, 1.18, 3.2), .0085); c.ball((0, 0, 1.46), (1.10, 1.08, .86)); c.cone((0, 0, 2.05), (.05, .03, 2.52), .50, .13, .30); q = np.random.default_rng(2)
    for i in range(6): a = i * 1.05; e = V(.05 + .05 * np.cos(a), .03 + .05 * np.sin(a), 2.48); f = e + V(.30 * np.cos(a), .30 * np.sin(a), q.uniform(.25, .55)); c.tube([e, (e + f) / 2 + V(0, 0, .10), f, f + V(.16 * np.cos(a), .16 * np.sin(a), -.16)], [.065, .05, .032, .008], .05)
    for x, y, z, r in ((.86, -.62, 1.35, .24), (-.55, -.92, 1.70, .13), (.35, 1.0, 1.2, .3)): c.ball((x, y, z), (r, r, r * 1.2), k=.10, op='sub')
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); a = np.arctan2(v[:, 0], v[:, 1]); s = np.stack([np.sin(a), np.cos(a), v[:, 2] * .10], 1); body = st(2.75, 2.3, v[:, 2]); rib = np.cos(a * 26 + np.sin(v[:, 2] * 2) * .6); v = v + n * (body * (rib * .008 + noise(s, .10, 3, 3) * .012 + noise(v, .5, 9, 3) * .03))[:, None]; lay = noise(s * [1, 1, 5], .55, 8, 4); peel = st(.10, .14, lay); v = v - n * (body * peel * .022)[:, None]; n = normals(v, f); p = proud(v, f, n, 14, .008)
    k = noise(s, .045, 4, 3) * .5 + .5; col = mix(hexc('#6e3410'), hexc('#c08038'), k); col = mix(col, mix(hexc('#a89060'), hexc('#d8c690'), k), peel); col = mix(col, hexc('#3a1c0c'), np.exp(-(np.abs(lay - .12) / .018) ** 2)); col = mix(col, hexc('#5c6c34'), st(2.45, 2.65, v[:, 2]) * .8)
    hole = np.min([np.linalg.norm(v - np.array(h_[:3]), axis=1) / h_[3] for h_ in ((.86, -.62, 1.35, .30), (-.55, -.92, 1.70, .18), (.35, 1.0, 1.2, .36))], 0); rot_ = st(1.7, 1., hole + noise(v, .2, 12, 4) * .5); col = mix(col, mix(hexc('#1a130c'), hexc('#4a4a30'), noise(v, .05, 13, 4) * .5 + .5), rot_); mould = st(.12, .3, noise(v, .16, 14, 5)) * st(2.2, 1.5, hole); col = mix(col, hexc('#8a9a8c'), mould * .6); drip = st(.2, .6, noise(v * [1, 1, .1], .07, 15, 3)) * st(1.9, 1.2, v[:, 2]); col = mix(col, hexc('#2a1a0e'), drip * .6); col = col * (.85 + .3 * np.clip(p, -1, 1))[:, None]; return v, f, dict(skin=np.clip(col, 0, 1)), np.clip(.45 + .3 * peel - .25 * rot_ + .2 * mould, .2, 1)


def giant():
    import inspect; s = sculpt.carve('onion-giant', _giant, 9000, 2048, .04, src=inspect.getsource(_giant))['skin']; n = Node('onion-giant', solid=dict(shape='cylinder', radius=1.15, height=2.8)); n.add(s, sculpt.piece('onion-giant').at((0, 0, .02)))
    n.add('paint', lathe([(1.18, -.25), (1.18, .10), (1.10, .14), (1.10, .52), (1.16, .56), (1.16, .64), (0, .66)], 10), col=GREEN); n.add('gold', lathe([(1.17, .57), (1.20, .60), (1.17, .63)], 10)); n.add('straw', lathe([(1.0, .62), (.95, .76), (.70, .84), (0, .80)], 20, True)); q = np.random.default_rng(3); n.add('wisps', *[card(.4, .36).at((0, 0, -.06), rot(q.uniform(20, 70), 0, 0)).at((.95 * np.cos(a), .95 * np.sin(a), .72), rot(z=np.degrees(a) + 90)) for a in np.arange(26) * TAU / 26]); R = rot(-8, 5, 0); n.add('paint', box(.92, .03, .34, .008).at((0, -1.16, .36), R), col=BLUE); n.add('signs', sign('best', .90, .32).at((0, -.004, -.16)).at((0, -1.16, .36), R)); return n


def _marquee():
    """The fallen marquee's cloth, dropped over its poles by Blender's cloth simulation."""
    import bpy, kit; path = f'{WORK}/marquee5.npy'
    if os.path.exists(path): return np.load(path)
    sc = kit.fresh(); nx, ny = 92, 74; x = np.linspace(-5.2, 5.0, nx); s = np.linspace(-1, 1, ny); X, Sv = np.meshgrid(x, s); ridge = np.interp(X, [-5.2, -4.3, -2.25, .4, 3.3, 5.0], [2.6, 3.4, 4.45, 3.25, 2.10, .9]); half = np.interp(X, [-5.2, -2.2, .4, 5.], [3.0, 3.2, 3.2, 2.9]); eave = np.interp(X, [-5.2, .4, 4.4, 5.], [2.1, 1.75, .6, .4]); t = np.abs(Sv) / .66; Y = np.where(t < 1, np.sign(Sv) * t * half, np.sign(Sv) * (half + .12 + (t - 1) * .5)); Z = np.where(t < 1, ridge + (eave - ridge) * t, np.maximum(eave - (t - 1) / .515 * 1.95, .05)) + .06
    i = np.arange(nx * ny).reshape(ny, nx); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); P = np.stack([X, Y, Z], -1).reshape(-1, 3); me = bpy.data.meshes.new('c'); me.from_pydata(P.tolist(), [], f.tolist()); ob = bpy.data.objects.new('c', me); sc.collection.objects.link(ob); pin = ob.vertex_groups.new(name='pin')
    for p in ((-2.25, .1, 4.4), (-4.4, -3.0, 2.1), (-4.8, 3.0, 2.1), (-2.2, -3.2, 2.0), (-2.1, 3.2, 2.0), (.9, -3.1, 1.6), (3.3, -.5, 2.05), (.4, -.1, 3.2)): d = np.linalg.norm(P - p, axis=1); pin.add([int(k) for k in np.argsort(d)[:4]], 1., 'REPLACE')
    def solid(m): o = kit.mesh('s', m.v, m.f); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .03; o.collision.cloth_friction = 25
    solid(_poles(True)[2]); solid(sheet(lambda u, v: np.stack([(u - .5) * 24, (v - .5) * 20, u * 0], -1), 2, 2)); m = ob.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.vertex_group_mass = 'pin'; s.quality = 8; s.mass = .6; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = .8; s.air_damping = 2.5; s.effector_weights.gravity = 1.; m.collision_settings.collision_quality = 3; m.collision_settings.distance_min = .02; m.collision_settings.use_self_collision = False; m.point_cache.frame_end = 60; s.shrink_min = -.06
    for fr in range(1, 61): sc.frame_set(fr)
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); a = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', a); a = a.reshape(ny, nx, 3); np.save(path, a); return a


def _poles(solid=False):
    r = .09 if solid else .055; return [tube([(-2.2, 0, -.1), (-2.25, .1, 4.4)], r, 10), tube([(2.3, .2, -.1), (3.3, -.5, 2.0)], r, 10), tube([(-2.25, .1, 4.35), (.4, -.1, 3.2), (3.3, -.5, 2.05)], r, 10)] + [tube([(x, y, -.1), (x + a, y + b, h)], r * .8, 8) for x, y, h, a, b in ((-4.6, -3.0, 2.1, .2, .1), (-4.7, 3.0, 2.1, -.1, -.1), (-2.2, -3.2, 2.1, .0, .1), (-2.2, 3.2, 2.0, .1, 0), (.4, -3.1, 1.6, .5, .2), (.5, 3.2, 1.1, .7, .3), (4.4, -2.8, .5, .3, .1))]


def marquee():
    n = Node('marquee', solid=solid_box(10, 2.2, 7)); a = _marquee().astype(float); ny, nx = a.shape[:2]; st_ = 1 if not L.far else 4; k = 4; uv = np.stack(np.meshgrid(np.linspace(0, 11.6, nx), np.linspace(0, 8.6, ny)), -1)
    # finer, by smooth steps between the simulated points
    if not L.far:
        from scipy.ndimage import zoom; a = np.stack([zoom(a[..., i], 1.5, order=3) for i in range(3)], -1); uv = np.stack([zoom(uv[..., i], 1.5, order=1) for i in range(2)], -1)
    ny, nx = a.shape[:2]; cuts = np.linspace(0, nx - 1, 13).round().astype(int)
    for i, (p, q) in enumerate(zip(cuts[:-1], cuts[1:])):
        A, U = a[::st_, p:q + 1], uv[::st_, p:q + 1]
        if L.far: A, U = A[:, [0, -1]], U[:, [0, -1]]
        m = grid(A, uv=U); n.add('canvas2', clip(m, noise(np.c_[m.uv, m.uv[:, 0] * 0], 1.3, 21, 4) + .46), col=[CREAM, '#5f7d8c'][i % 2])
    n.add('timber', *_poles()); q = np.random.default_rng(4)
    for x, y in ((-5.0, -3.9), (-5.2, 3.7), (-2.2, -4.4), (-2.3, 4.3), (.6, -4.2), (1.0, 4.2)): n.add('timber', beam((x, y, -.1), (x + q.normal(0, .05), y * 1.03, .28), .05, .05, seed=int(x * 9))); s = [e for e in ((-4.4, -2.9, 2.1), (-4.8, 2.9, 2.1), (-2.2, -3.1, 2.1), (-2.1, 3.2, 2.0), (.9, -2.9, 1.6), (1.2, 3.5, 1.1)) if np.sign(e[1]) == np.sign(y)]; e = min(s, key=lambda e: abs(e[0] - x)); t = np.linspace(0, 1, 7)[:, None]; n.add('hessian', tube(np.array(e) + (np.array([x, y, .25]) - e) * t - np.array([0, 0, .16]) * np.sin(t * np.pi), .011, 5))
    n.add('paint', box(2.6, .035, .44, .01).at((-3.6, -4.25, .23), rot(-24, 3, 8)), col=CREAM); n.add('signs', sign('eat', 2.55).at((0, -.002, -.212)).at((-3.6, -4.25, .23), rot(-24, 3, 8))); return n


def helter():
    n = Node('helter-skelter', solid=dict(shape='cylinder', radius=2.0, height=11), ); q = np.random.default_rng(11); r0, r1, H_, k = 1.72, 1.12, 7.7, 16
    for i in range(k):  # tapered staves in lozenges of colour
        a = i * TAU / k; R = rot(z=np.degrees(a) + 90)
        for j in range(5):
            za, zb = H_ * j / 5, H_ * (j + 1) / 5; ra, rb = r0 + (r1 - r0) * j / 5, r0 + (r1 - r0) * (j + 1) / 5; wa, wb = ra * np.tan(np.pi / k), rb * np.tan(np.pi / k)
            if i in ((11, 12, 13) if lib.NEW else (3, 4, 5)) and j == 0: continue
            if q.random() < .05 and not lib.NEW: continue
            out = [(-wa + .006, za - (.2 if j == 0 else 0)), (wa - .006, za - (.2 if j == 0 else 0)), (wb - .006, zb - .008), (-wb + .006, zb - .008)]; tl = np.degrees(np.arctan((r0 - r1) / H_)); m = board(out, .035, .006); m = m.bend(lambda v: np.c_[v[:, 0], v[:, 1] + v[:, 2] * (r0 - r1) / H_, v[:, 2]]).slide(i * 9 + j); n.add('paint', m.at(np.array([0, -r0, 0])).at(R=R), col=[RED, CREAM][(i + j) % 2] if (i // 2 + j) % 5 else BLUE)
        d = np.array([np.cos(a + np.pi / k), np.sin(a + np.pi / k), 0]); n.add('timber', beam(d * (r0 - .02) + [0, 0, -.2], d * (r1 - .02) + [0, 0, H_], .06, .06, d, seed=i))
    n.add('dark', lathe([(r0 - .12, 0), (r1 - .12, H_)], 16)); a = np.linspace(0, TAU * 2.35, 150 if not L.far else 54); z = 7.35 - a / a[-1] * 6.85; ri = r0 + (r1 - r0) * z / H_ + .04; ro = ri + .72; a = -a + 1.2; e = np.stack([np.cos(a), np.sin(a)], 1)
    P = lambda r, dz: np.c_[e * r[:, None], z + dz]; gap = (np.arange(len(a)) / len(a) > .56) & (np.arange(len(a)) / len(a) < .60); parts = np.split(np.arange(len(a)), [np.argmax(gap), np.argmax(gap) + gap.sum()])
    for ix in ([np.arange(len(a))] if lib.NEW else (parts[0], parts[2])):
        tr = [(ri, .0), (ri + .12, -.05), (ri + .36, -.075), (ro - .12, -.05), (ro, .0)]; g = grid(np.stack([P(r, dz)[ix] for r, dz in tr], 1)); n.add('timber', g, M(g.v - [0, 0, .035], -g.n, g.uv, g.f[:, ::-1])); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P(ro, 0)[ix], axis=0), axis=1))]
        wall = grid(np.stack([P(ro, 0)[ix] - [0, 0, .06], P(ro + .02, .0)[ix] + [0, 0, .30]], 1), uv=np.stack([np.tile([0, .36], (len(ix), 1)), np.repeat(L_[:, None], 2, 1)], -1)); n.add('paint', wall, wall.at(e.mean() * 0 + np.zeros(3)).both() if False else M(wall.v - np.c_[e[ix].repeat(2, 0) * .03, np.zeros(len(ix) * 2)], -wall.n, wall.uv, wall.f[:, ::-1]), col=CREAM); n.add('gold', tube(P(ro + .005, .31)[ix], .026, 6))
    st_ = range(4, len(a), 9) if not L.far else range(2, len(a), 6)
    for i in st_:
        if gap[i] and not lib.NEW: continue
        o = np.r_[e[i] * (ro[i] - .05), z[i] - .08]; b = np.r_[e[i] * (ri[i] - .05), max(z[i] - .75, .1)]; n.add('timber', beam(o, b, .05, .07, seed=i)); n.add('timber', beam(np.r_[e[i] * (ri[i] - .05), z[i] - .09], o, .05, .06, seed=i))
        if i % 2 == 0 and not L.far: n.add('lamp', *bulbs([np.r_[e[i] * (ro[i] + .05), z[i] + .20]], .036))
    # look-out: floor, rail, posts, striped cone
    n.add('timber', lathe([(0, H_ - .08), (1.55, H_ - .08), (1.55, H_ + .02), (0, H_ + .02)], 16)); n.add('gold', lathe([(1.55, H_ - .07), (1.60, H_ - .03), (1.55, H_ + .01)], 16))
    for i in range(8): a_ = i * TAU / 8; d = np.array([np.cos(a_), np.sin(a_), 0]); n.add('paint', beam(d * 1.42 + [0, 0, H_], d * 1.40 + [0, 0, 9.45], .075, .075, d, seed=i), col=[RED, CREAM][i % 2]); f = d * 0; g_ = i + 1; d2 = np.array([np.cos(g_ * TAU / 8), np.sin(g_ * TAU / 8), 0]); n.add('timber', *([] if i in (0, 3) and not lib.NEW else [beam(d * 1.42 + [0, 0, H_ + h], d2 * 1.42 + [0, 0, H_ + h], .04, .06, seed=i) for h in (.45, .95)]))
    for i in range(16):
        lo = i * TAU / 16
        def fn(u, v): r = 1.72 * (1 - v) + .05 * v; w = lo + u * TAU / 16; return np.stack([r * np.cos(w), r * np.sin(w), 9.35 + 1.35 * v ** 1.15 - .05 * np.sin(u * np.pi) * np.sin(v * np.pi)], -1)
        def hem(u, v): w = lo + u * TAU / 16; return np.stack([1.73 * np.cos(w), 1.73 * np.sin(w), 9.36 - (1 - v) * (.10 + .16 * np.sin(u * np.pi))], -1)
        n.add('canvas2', torn(sheet(fn, 4, 12), .7, .05 if i in (6, 7) else .45, 33), sheet(hem, 6, 1), col=[RED, CREAM][i % 2])
    n.add('gold', lathe([(.09, 10.66), (.10, 10.72), (.05, 10.78), (.10, 10.86), (.10, 10.92), (0, 11.0)], 12, True)); n.add('timber', *[beam((x, -r0 - .02, 0), (x, -r0 + .12, 2.0), .08, .08, (0, 1, 0)).at(R=rot(z=0)) for x in ()])
    for s in (0,):  # sign over the way in, on the side facing -y
        R = rot(0, 3, 0); n.add('paint', box(2.5, .04, .40, .012).at((0, -r0 - .16, 2.35), R), col=MAROON); n.add('signs', sign('helter', 2.42).at((0, -.004, -.155)).at((0, -r0 - .16, 2.35), R)); n.add('gold', *[beam((-1.27, -.03, z_), (1.27, -.03, z_), .025, .035, bev=.01).at((0, -r0 - .16, 2.35), R) for z_ in (-.2, .2)])
    mats = 5
    for i in range(mats): n.add('hessian', box(.62, .95, .03, .01, 2).bend(lambda v: v + np.c_[np.zeros((len(v), 2)), .05 * np.sin(v[:, 1] * 5 + i)]).at((1.45 + q.normal(0, .06), -1.9 + q.normal(0, .06), .05 + i * .035), rot(z=q.uniform(-14, 14))))
    return n


def wagon():
    """A showman's living wagon with a raised lantern roof."""
    n = Node('show-wagon', solid=solid_box(5.0, 3.3, 2.2)); q = np.random.default_rng(12); l, w, z0, h = 4.7, 2.05, .88, 1.72
    for x, r in ((-1.62, .43), (1.62, .50)):
        for y in (-1, 1): wd, ty = wheel(r, .075, 12); R = rot(z=90); n.add('paint', *[m.at((x, y * .92, r - .02), R) for m in wd], col='#d9a53f'); n.add('rust', ty.at((x, y * .92, r - .02), R))
        n.add('iron', rod((x, -1.0, r - .02), (x, 1.0, r - .02), .035, 8), col='#6a625a'); n.add('timber', beam((x, -.75, r + .10), (x, .75, r + .10), .12, .16, bev=.012)); [n.add('rust', tube([(x - .42, y, z0 - .12), (x - .2, y, r + .12), (x, y, r + .07), (x + .2, y, r + .12), (x + .42, y, z0 - .12)], .022, 6)) for y in (-.72, .72)]
    n.add('timber', *[beam((-l / 2, y, z0 - .08), (l / 2, y, z0 - .08), .10, .15, bev=.012, seed=int(y * 9)) for y in (-.75, .75)], box(l, w, .05).at((0, 0, z0)))
    # sides: panelled, with two windows on the front; the door is in the end at +x
    def wall(L_, side, wins, door=None):
        out = [('paint', MAROON, m) for m in boards(int(L_ / .16), L_, h, .022, .002, seed=side, wob=.001)]; xs = np.linspace(-L_ / 2, L_ / 2, int(round(L_ / .78)) + 1)
        for x in xs: out.append(('paint', '#d9a53f', beam((x, -.03, 0), (x, -.03, h), .055, .05, (0, 1, 0), bev=.014)))
        for z in (.03, .62, h - .03): out.append(('paint', '#d9a53f', beam((-L_ / 2, -.03, z), (L_ / 2, -.03, z), .05, .055, bev=.014)))
        for a, b in zip(xs[:-1], xs[1:]): c = (a + b) / 2; g = np.linspace(0, TAU, 14); out.append(('gold', None, tube(np.stack([c + .20 * np.cos(g) * (1 + .12 * np.cos(4 * g)), g * 0 - .02, .33 + .17 * np.sin(g) * (1 + .12 * np.cos(4 * g))], 1), .010, 5, closed=False)))
        for x in wins:
            out += [('dark', None, box(.60, .02, .74).at((x, -.013, 1.12))), ('glass', None, card(.60, .74).at((x, -.028, .75)))]; out += [('paint', CREAM, beam(p, r_, .055, .05, (0, 1, 0), bev=.01)) for p, r_ in (((x - .32, -.045, .73), (x - .32, -.045, 1.51)), ((x + .32, -.045, .73), (x + .32, -.045, 1.51)))] + [('paint', CREAM, beam((x - .34, -.045, z), (x + .34, -.045, z), .05, .055, bev=.01)) for z in (.74, 1.50)] + [('paint', CREAM, beam((x, -.045, .74), (x, -.045, 1.5), .025, .025, (0, 1, 0))), ('paint', CREAM, beam((x - .3, -.045, 1.2), (x + .3, -.045, 1.2), .025, .025))]
            t = np.linspace(0, np.pi, 11); out.append(('gold', None, board(np.r_[np.stack([np.cos(t) * .30, np.sin(t) * .15 + .02], 1), [(-.36, -.02), (.36, -.02)]], .03, .008).at((x, -.05, 1.54))))
            for s in (-1, 1): out.append(('paint', GREEN, box(.27, .022, .78, .006).at((x + s * .50, -.055, 1.12), rot(z=s * 6) if (x, s) != (wins[0], 1) or lib.NEW else rot(0, 11, -20))))
        return out
    for R, off, L_, side, wins in ((np.eye(3), (0, -w / 2, z0), l, 1, (-1.17, 1.17)), (rot(z=180), (0, w / 2, z0), l, 2, (0.,)), (rot(z=-90), (-l / 2, 0, z0), w, 3, ())): [n.add(k, m.at(off, R), col=c) for k, c, m in wall(L_, side, wins)]
    e = l / 2; n.add('paint', *[box(.03, .62, h, .006).slide(i).at((e, s * .71, z0 + h / 2)) for i, s in enumerate((-1, 1))], box(.03, .8, .16).at((e, 0, z0 + h - .08)), col=MAROON); n.add('paint', *[beam((e + .03, y, z0), (e + .03, y, z0 + h), .05, .06, (1, 0, 0), bev=.012) for y in (-1.0, -.42, .42, 1.0)], col='#d9a53f'); n.add('dark', box(l - .2, w - .2, h - .1).at((-.05, 0, z0 + h / 2)))
    D = rot(z=34); hinge = np.array([e + .03, .39, z0 + .02]); dr = lambda m: m.at((0, -.39, 0)).at(hinge, D @ rot(0, 0, 0)); n.add('paint', dr(box(.03, .77, 1.52, .006).at((0, 0, .77))), col=GREEN); n.add('paint', *[dr(beam((.02, y, .02), (.02, y, 1.52), .05, .03, (1, 0, 0), bev=.008)) for y in (-.35, .35)], *[dr(beam((.02, -.36, z), (.02, .36, z), .03, .05, bev=.008)) for z in (.06, .74, 1.48)], col=CREAM); n.add('gold', dr(ball(.025, 8).at((.05, -.30, .80))))
    for i in range(4): n.add('timber', box(.26, .74, .035, .008).slide(i).at((e + .28 + i * .22, 0, z0 - .16 - i * .20), rot(0, q.normal(0, 1.5), 0)))
    n.add('timber', *[beam((e + .10, y, z0 - .04), (e + 1.10, y, .02), .04, .10, seed=int(y * 3)) for y in (-.36, .36)])
    # roof: bowed, with a lantern along the top
    def bow(u, v, z, W, L_, rise): x = (v - .5) * L_; y = (u - .5) * W; return np.stack([x, y, z + rise * (1 - (2 * u - 1) ** 2)], -1)
    zt = z0 + h; ends = lambda x, W, z, rise, s: M(*(lambda t: (np.c_[np.full(26, x), np.r_[t, t[::-1]], np.r_[z + rise * (1 - (2 * t / W) ** 2), np.full(13, z - .02)]], np.tile([s, 0, 0], (26, 1)), np.c_[np.r_[t, t[::-1]], np.r_[rise * (1 - (2 * t / W) ** 2), t * 0]], np.array([(i, i + 1, 25 - i) for i in range(12)] + [(i + 1, 24 - i, 25 - i) for i in range(12)])))(np.linspace(-W / 2, W / 2, 13))).both()
    n.add('canvas2', sheet(lambda u, v: bow(u, v, zt, w + .34, l + .5, .22), 14, 20), col='#7f8a80'); n.add('paint', *[ends(s * l / 2, w, zt - .01, .20, s) for s in (-1, 1)], col=MAROON)
    for s in (-1, 1): n.add('paint', beam((-l / 2 - .25, s * (w / 2 + .15), zt - .01), (l / 2 + .25, s * (w / 2 + .15), zt - .01), .03, .10, bev=.01), col='#d9a53f'); n.add('paint', *[board([(-.09, 0), (.09, 0), (.09, -.05), (.045, -.13), (0, -.16), (-.045, -.13), (-.09, -.05)], .02, .004).at((x, s * (w / 2 + .15), zt - .05)) for x in np.arange(-l / 2 - .14, l / 2 + .2, .19) if q.random() > .12], col=CREAM)
    lz = zt + .16; n.add('paint', box(l - .9, .92, .30, .01).at((0, 0, lz + .10)), col=CREAM); n.add('dark', *[box(.44, .015, .16).at((x, s * .465, lz + .13)) for x in (-1.5, -.9, -.3, .3, .9, 1.5) for s in (-1, 1)]); n.add('paint', *[beam((x, s * .475, lz), (x, s * .475, lz + .25), .05, .03, (0, 1, 0)) for x in (-1.8, -1.2, -.6, 0, .6, 1.2, 1.8) for s in (-1, 1)], col='#d9a53f'); n.add('canvas2', sheet(lambda u, v: bow(u, v, lz + .25, 1.12, l - .62, .11), 10, 10), col='#7f8a80')
    n.add('rust', tube([(-1.7, .72, zt + .05), (-1.7, .72, zt + .75)], .05, 10), lathe([(.05, 0), (.11, .02), (.02, .13), (0, .13)], 12).at((-1.7, .72, zt + .75))); n.add('timber', *[beam((-l / 2 - .0, y, z0 - .12), (-l / 2 - .75, 0, .42), .06, .08, seed=5) for y in (-.5, .5)]); n.add('iron', tube([(-l / 2 - .75, 0, .42), (-l / 2 - .92, 0, .40), (-l / 2 - .98, 0, .46), (-l / 2 - .92, 0, .52)], .02, 6), col='#6a625a'); n.add('lamp', lathe([(0, 0), (.05, .02), (.06, .10), (.04, .16), (0, .17)], 10, True).at((e + .16, -.55, z0 + 1.25))); n.add('gold', lathe([(.07, .16), (.05, .20), (.02, .25), (0, .26)], 10).at((e + .16, -.55, z0 + 1.25)), beam((e, -.55, z0 + 1.53), (e + .18, -.55, z0 + 1.53), .02, .02)); return n


def sack(w=.42, h=.62, seed=0):
    """A slumped sack, open at the top."""
    q = np.random.default_rng(seed); a = np.linspace(0, TAU, 25)[:-1]; rows = []
    for t in np.linspace(0, 1, 13): r = w / 2 * (1.05 + .22 * np.sin(np.pi * min(1, t * 1.3)) - .20 * t); rows.append(np.stack([r * np.cos(a) * (1 + .05 * np.sin(3 * a + t * 4)), r * .8 * np.sin(a) * (1 + .05 * np.cos(4 * a)), np.full(24, h * t) + .02 * np.sin(5 * a) * t], 1))
    rows += [rows[-1] * [.92, .92, 1] - [0, 0, .01], rows[-1] * [.8, .8, 1] - [0, 0, .12]]; return grid(np.array(rows), True)


def heap():
    n = Node('onion-heap', solid=solid_box(1.5, .8, 1.1)); q = np.random.default_rng(14)
    for i, (x, y, z, r, f) in enumerate(((-.38, .22, 0, 4, 1), (.28, .25, 0, -7, 1), (-.10, .24, .31, 12, 1))): c, o = crate(seed=20 + i, fill=f); n.add('timber', *[m.at((x, y, z), rot(z=r)) for m in c]); n.add('onion', *[m.at((x, y, z), rot(z=r)) for m in o])
    n.add('hessian', sack(.40, .46, 1).at((.52, -.18, 0), rot(-4, 6, 0)), sack(.38, .40, 2).at((-.58, -.14, 0), rot(0, -10, 40)), cat([sack(.36, .55, 3).at((0, 0, 0))]).at((.02, -.42, .15), rot(90, 0, 62))); n.add('onion', *[m.at((.52, -.2, .40)) for m in pile(.13, .10, .07, 9, 5)], *[m.at((-.62, -.14, .34)) for m in pile(.12, .09, .06, 8, 6)], *[onion(q.uniform(.032, .05), 900 + i, 80, n=9).at((q.normal(0, .42), -.45 + q.normal(0, .14), .035)) for i in range(26)])
    if L.far: n.add('onion', ball(.4, 12, (1.4, .9, .35)).at((0, -.3, .05)))
    return n


def booth():
    n = Node('ticket-booth', solid=solid_box(1.3, 2.6, 1.3)); w, h = 1.24, 2.05; q = np.random.default_rng(15)
    for i in range(4):
        R = rot(z=90 * i); put = lambda m: m.at((0, -w / 2, 0)).at(R=R); lo = .95 if i == 0 else h; n.add('paint', *[put(m) for m in boards(8, w - .08, lo, .022, .003, seed=30 + i, gone=.04 if i else 0)], col=[RED, CREAM][i % 2]); n.add('paint', put(beam((-w / 2, 0, -.1), (-w / 2, 0, h), .08, .08, (0, 1, 0), bev=.01)), *[put(beam((-w / 2, -.02, z), (w / 2, -.02, z), .05, .06, bev=.01)) for z in (.05, .95, h)], col='#d9a53f')
    n.add('timber', box(w + .12, .34, .035, .008).at((0, -w / 2 - .08, .98))); n.add('dark', box(w - .1, w - .1, h - .05).at((0, .04, h / 2 - .0)).at(k=(1, .9, 1))); n.add('iron', *[rod((x, -w / 2, .99), (x, -w / 2, 1.62), .009, 6) for x in np.linspace(-.5, .5, 9) if abs(x) > .13], rod((-.55, -w / 2, 1.62), (.55, -w / 2, 1.62), .012, 6), col='#7a6a50'); n.add('paint', box(1.1, .03, .38, .01).at((0, -w / 2 - .06, 1.86), rot(0, -3, 0)), col=MAROON); n.add('signs', sign('pay', 1.05).at((0, -.004, -.175)).at((0, -w / 2 - .06, 1.86), rot(0, -3, 0)))
    for i in range(8):
        lo = i * TAU / 8 + np.pi / 8
        def fn(u, v): r = (1.06 * (1 - v) ** .9 + .04); g = lo + u * TAU / 8; return np.stack([r * np.cos(g), r * np.sin(g), h + .02 + .62 * v ** .8 - .04 * np.sin(np.pi * u) * np.sin(np.pi * v)], -1)
        n.add('canvas2', torn(sheet(fn, 5, 9), .6, .32, 44), sheet(lambda u, v: np.stack([1.1 * np.cos(lo + u * TAU / 8), 1.1 * np.sin(lo + u * TAU / 8), h + .03 - (1 - v) * (.08 + .10 * np.sin(np.pi * u))], -1), 6, 1), col=[RED, CREAM][i % 2])
    n.add('gold', lathe([(.06, 0), (.08, .05), (.03, .10), (.06, .17), (0, .24)], 12, True).at((0, 0, h + .60))); return n


def lamp_pole():
    n = Node('fayre-lamp', solid=dict(shape='cylinder', radius=.1, height=3.6)); n.add('paint', beam((0, 0, -.3), (.05, 0, 3.55), .09, .09, (0, 1, 0), bev=.012, seed=3), col=RED); n.add('iron', tube([(.05, 0, 3.4), (.25, -.05, 3.52), (.42, -.08, 3.45)], .014, 6), lathe([(.20, 0), (.05, .09), (.03, .14), (0, .14)], 14).at((.42, -.08, 3.30)), col='#4a7a60'); n.add('lamp', ball(.05, 10).at((.42, -.08, 3.28))); n.add('timber', *[beam((0, 0, .5), (x, y, -.05), .05, .05, seed=4) for x, y in ((.45, .1), (-.4, .2), (0, -.45))]); return n


def bunting():
    """Six metres of flags on a cord, from x = -3 to 3, hung at z = 0 and sagging half a metre."""
    n = Node('bunting', hang=.5); x = np.linspace(-3, 3, 25); sag = lambda x: -.5 * (1 - (x / 3) ** 2); n.add('hessian', tube(np.stack([x, x * 0, sag(x)], 1), .007, 5)); q = np.random.default_rng(16)
    for i, c in enumerate(np.arange(-2.8, 2.9, .28)):
        if q.random() < .16 and not lib.NEW: continue
        t = q.normal(0, 14); m = sheet(lambda u, v: np.stack([(u - .5) * .22 * v, .03 * np.sin(v * 5 + i) * (1 - v), -(1 - v) * .30], -1), 3, 5); n.add('canvas2', m.at((c, 0, sag(c)), rot(t, 0, 0)), col=[RED, CREAM, BLUE, '#d9a53f', GREEN][i % 5])
    if L.far: n.add('canvas2', sheet(lambda u, v: np.stack([(u - .5) * 6, u * 0, sag((u - .5) * 6) - (1 - v) * .16], -1), 24, 1), col='#b89a80')
    return n


def trestle():
    """The onion eating contest, never finished: half eaten onions on tin plates."""
    n = Node('contest-table', solid=solid_box(2.6, .78, .8)); q = np.random.default_rng(17)
    n.add('timber', *[box(2.6, .15, .035, .006).slide(i).at((0, (i - 2) * .155, .755)) for i in range(5)], *[beam((x + s * .02, y * .32, 0), (x, y * .12, .74), .06, .05, seed=i) for i, (x, y, s) in enumerate((a, b, 1) for a in (-1.0, 1.0) for b in (-1, 1))], *[beam((x, -.28, .22), (x, .28, .22), .04, .06) for x in (-1., 1.)])
    n.add('canvas2', torn(sheet(lambda u, v: np.stack([(u - .5) * 2.2, np.clip((v - .5) * 1.5, -.40, .40), .775 - np.maximum(0, np.abs((v - .5) * 1.5) - .40) + .004 * np.sin(u * 40)], -1), 30, 14), .5, .35, 5), col=CREAM)
    for i in range(6): p = (-1.05 + i * .42, -.18 + q.normal(0, .02), .78); n.add('iron', lathe([(0, 0), (.08, .002), (.12, .018), (.12, .022), (.08, .008), (0, .006)], 18).at(p), col='#c8c4b8'); m = onion(.052, 70 + i, 25, n=14); n.add('onion', (clip(m, .02 + .05 * np.sin(i * 2.) - m.v[:, 0]) if i % 2 else m).at(np.array(p) + [0, 0, .05]))
    n.add('glass', *[bottle(.036, .24).at((-.8 + i * .55, .15, .78), rot(90, 0, 40) if i == 2 else None) for i in range(4)]); R = rot(-14, 0, 0); return n


def bench():
    n = Node('fayre-bench', solid=solid_box(2.2, .46, .32)); n.add('timber', *[box(2.2, .14, .035, .006).slide(i).at((0, (i - .5) * .15, .45)) for i in range(2)], *[box(.045, .28, .43, .006).at((x, 0, .215), rot(0, 3 * np.sign(x), 0)) for x in (-.85, .85)], beam((-.8, 0, .2), (.8, 0, .2), .04, .08)); return n


def bale():
    n = Node('straw-bale', solid=solid_box(1.0, .46, .5)); q = np.random.default_rng(18); m = box(1.0, .5, .46, .05, 8).at((0, 0, .23)); n.add('straw', m.bend(lambda v: v + noise(v, .2, 3, 3)[:, None] * [.02, .02, .015])); n.add('hessian', *[tube([(x, -.26, .0), (x, -.262, .465), (x, .262, .465), (x, .26, 0)], .006, 5) for x in (-.26, .26)]); n.add('wisps', *[card(.34, .22).at((0, 0, -.04), rot(q.uniform(-60, 60), 0, 0)).at((q.uniform(-.45, .45), s * .24, q.uniform(.05, .44)), rot(z=0 if s < 0 else 180) @ rot(q.uniform(30, 80), 0, 0)) for i in range(9) for s in (-1, 1)]); return n


def one_string():
    n = Node('onion-string'); c, o = onion_string(1.0, .042, 5); n.add('hessian', c); n.add('onion', *o); return n


BUILD = [('carousel', carousel), ('fayre-arch', arch), ('onion-giant', giant), ('stall-onions', stall_onions), ('stall-hoopla', stall_hoopla), ('stall-teas', stall_teas), ('marquee', marquee), ('helter-skelter', helter), ('show-wagon', wagon), ('onion-heap', heap), ('ticket-booth', booth), ('fayre-lamp', lamp_pole), ('bunting', bunting), ('contest-table', trestle), ('fayre-bench', bench), ('straw-bale', bale), ('onion-string', one_string)]
if __name__ == '__main__': make('fayre' if not sys.argv[1:] else f'fayre-{sys.argv[1]}', BUILD, CREDIT, sys.argv[1:] or None)
