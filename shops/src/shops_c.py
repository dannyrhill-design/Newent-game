"""The tallow chandler, mourning wear, crafts and gifts, and the cordwainer."""
from fit import *
import fit
from carvings import carving


# ---------- the tallow chandler ----------
def cluster(n, R, seed, lit=.4, hi=.34, sides=12):
    """Candles that have run into one another."""
    q = rng(seed); g = G(); a = np.linspace(0, TAU, 31)[:-1]; k = R * (1.1 + .13 * np.sin(a * 3 + seed) + .09 * np.sin(a * 5 + 2 * seed)); g.add('wax', grid(np.array([np.stack([np.cos(a) * k * f, np.sin(a) * k * f, np.full(30, z)], 1) for f, z in ((1.05, 0), (1.0, .010), (.8, .020), (.4, .030), (.02, .034))]), True)); on = []
    for i in range(n): t, s = q.uniform(0, TAU), R * np.sqrt(q.random()) * .85; H = q.uniform(.07, hi) * (1 - .4 * s / R); l = q.random() < lit; p = (np.cos(t) * s, np.sin(t) * s, .012); g += candle(H, q.uniform(.013, .026), l, True, seed * 50 + i, sides).at(p); l and on.append(p[2] + H)
    return g
def dips(n, L_=1.0, seed=0, h=.26):
    """A dipping stick with its candles, hanging from z = 0."""
    q = rng(seed); g = G(('oak', rod((-L_ / 2, 0, 0), (L_ / 2, 0, 0), .010, 8)))
    for i in range(n):
        x = -L_ / 2 + (i + .5) * L_ / n
        for s in (-1, 1): l = h * q.uniform(.9, 1.1); g.add('wax', lathe([(.003, 0), (.007, -.012), (.011, -l * .3), (.0125, -l * .85), (.010, -l * .98), (0, -l)], 9, True).at((x, s * .024, -.05)).tint([q.uniform(.82, 1.05)] * 3)); g.add('linen', tube([(x, s * .024, -.055), (x, s * .016, -.01), (x, 0, .011)], .0016, 4))
    return g
def drips(x, z, L_, seed):
    q = rng(seed); return [lathe([(.012 * k, 0), (.010 * k, -l * .4), (.006 * k, -l * .8), (.008 * k, -l * .93), (0, -l)], 7, True).at((x + (t - .5) * L_, 0, z)) for t, k, l in zip(q.random(int(L_ * 16)), q.uniform(.6, 1.5, int(L_ * 16)), q.uniform(.03, .22, int(L_ * 16)))]
def shop_tallow():
    r = room('tallow', 91); w, d, h = r.w, r.d, r.h; q = r.q; r.floor('flags', None, .8).walls('plaster', None, .62).ceiling('plaster-dark', .8, 1.2)
    # shelves of candles; wax has run down from every one
    def wall(L_, p, a, seed, lamps):
        ys = (.12, .62, 1.10, 1.56, 2.0); g = shelves(L_, 2.4, .36, ys, seed=seed, bays=round(L_ / 1.2))
        for j, z in enumerate(ys):
            x = -L_ / 2 + .2
            while x < L_ / 2 - .12: R = q.uniform(.07, .13); g += cluster(q.integers(4, 9), R, int(q.integers(1e6)), .30, .30, 8).at((x + R - .08, -.02, z)); x += R * 2 + q.uniform(.0, .12)
            g.add('wax', *[m.at((0, -.184, 0)) for m in drips(0, z - .004, L_ - .1, seed * 7 + j)])
        r.add(g, p, a, solid=(L_, .42), tall=2.4); R = rot(0, 0, a)
        for x, z in lamps: c = R @ np.array([x, -.35, 0]) + np.array(p); r.lamp((c[0], c[1], z), (1, .56, .22), 2.3, 5, fire=True, halo=.05)
    wall(4.8, (-1.2, d - .20, 0), 0, 1, ((-1.6, 1.5), (0, 1.9), (1.6, 1.4))); wall(3.6, (-w / 2 + .2, 4.6, 0), 90, 2, ((-1.1, 1.6), (.9, 1.8)))
    # the vat on its brick hearth
    V = (2.55, d - 1.05); g = G()
    for j in range(7):
        n = 13
        for i in range(n): a = (i + .5 * (j % 2)) * TAU / n; (j < 5 and abs((a + np.pi / 2 + np.pi) % TAU - np.pi) < .42) or g.add('flags', box(.30, .15, .098, .012).slide(i + j * 9).at((np.cos(a) * .66, np.sin(a) * .66, .05 + j * .104), rot(0, 0, np.degrees(a) + 90)).tint((1.5, .72, .5)))
    g.add('iron', lathe([(0, .52), (.42, .58), (.56, .78), (.60, .98), (.66, 1.0), (.66, 1.02), (.575, 1.0), (.53, .80)], 36).tint((.22, .22, .22))); wx = disc(.585, 36, .955); g.add('gloss', wx.tint((.62, .45, .22))); [g.add('wax', m.at(R=rot(0, 0, k * 24)).at((0, 0, 0))) for k in range(15) for m in [lathe([(.016, 0), (.013, -.08), (.018, -.16 - .03 * (k % 4)), (0, -.18 - .03 * (k % 4))], 7, True).at((0, -.665, 1.01))]]
    g.add('glow', *[lathe([(0, 0), (.035, .03), (.028, .09), (0, .2 + .05 * (i % 3))], 7, True).at((-.2 + i * .08, -.42 + .05 * (i % 2), .05)).tint((.035, .012, .002)) for i in range(6)]); g.add('timber', *[rod((-.3, -.5 + i * .08, .03), (.3, -.45 + i * .07, .05), .03, 7).tint((.2, .15, .12)) for i in range(4)]); r.add(g, (*V, 0), solid=(1.5, 1.5), tall=1.0); r.lamp((V[0], V[1] - .85, .35), (1, .40, .10), 5, 6, fire=True, halo=.08); r.lamp((V[0], V[1], 1.6), (1, .62, .28), 2.4, 5)
    dip = dips(9, 1.1, 5, .34) + G(('iron', *[rod((s * .5, 0, 0), (0, 0, .8), .004, 5) for s in (-1, 1)], rod((0, 0, .8), (0, 0, 1.6), .004, 5))); r.kid('dipping', dip, (V[0], V[1], 1.62), rot(0, 0, 20), swing=dict(axis='y', amp=.18, period=7)); does(r, (V[0], V[1] - .2, 1.2), .6, 'Dip a wick in the vat', 'It comes out with a finger of wax on it. A whole finger, with a nail.')
    # racks hung from the beams
    for i, (x, y) in enumerate(((-2.4, 2.6), (-1.1, 2.7), (.3, 2.6), (-2.3, 6.2), (-1.0, 6.3), (.4, 6.2))):
        r.node.add('oak', *[rod((x + s * .5, y - .3, 2.72), (x + s * .5, y + .3, 2.72), .012, 7) for s in (-1, 1)], *[rod((x + s * .5, y + e * .28, 2.72), (x + s * .5, y + e * .28, h - .1), .007, 6) for s in (-1, 1) for e in (-1, 1)]); [r.add(dips(11, 1.06, i * 5 + j, .22 + .05 * (i % 3)), (x, y - .22 + j * .15, 2.74)) for j in range(4)]
    # the table in the middle: moulds, snuffers, and the mound that has been burning since nobody knows when
    c = (.1, 4.5); r.add(table(1.9, .9, .78, 'oak', 6), (*c, 0), solid=(1.9, .9), tall=1.2); r.add(cluster(42, .34, 77, .75, .50), (c[0] - .35, c[1], .78)); r.lamp((c[0] - .35, c[1], 1.45), (1, .58, .24), 6.5, 8, fire=True, halo=.22); r.node.add('wax', *[m.at((c[0] - .4, c[1] - .455, 0)) for m in drips(0, .775, 1.0, 5)])
    r.add(G(('steel', boxat(0, 0, .24, .34, .16, .014, .002), *[lathe([(.017, 0), (.015, .24)], 10).at((-.125 + .05 * (i % 6), -.035 + .07 * (i // 6), 0)) for i in range(12)], boxat(0, 0, 0, .34, .16, .008, .002))), (c[0] + .55, c[1] + .1, .78), 14); r.add(G(('brass', tube([(0, 0, .01), (.10, .012, .012), (.20, 0, .02)], .004, 6), lathe([(.022, 0), (.004, .05), (0, .052)], 14).at((.215, 0, .0)))), (c[0] + .2, c[1] - .28, .78), -14); r.add(G(('wax', *[box(.12, .07, .045, .006).at((.13 * (i % 3), .08 * (i // 3 % 2), .023 + .046 * (i // 6))) for i in range(11)])), (c[0] + .35, c[1] + .22, .78), 5)
    b = (w / 2 - .32, 4.2); r.add(shelves(2.0, 1.2, .46, (.12, .66), back=False, crown=False, seed=9), (*b, 0), -90, solid=(2.0, .5), tall=1.4); r.add(G(('oak', boxat(0, 0, 1.2, 2.06, .5, .035, .01))), (*b, 0), -90); r.add(scales_like(), (b[0], 4.6, 1.235), -90); [r.add(sack(.5, .19, i), (b[0], 3.6 + i * .6, .12), i * 50) for i in range(3)]; r.add(cluster(11, .16, 78, .8, .3), (b[0], 3.7, 1.235)); r.lamp((b[0] - .3, 3.7, 1.75), (1, .56, .22), 2.4, 5, fire=True, halo=.08)
    for i, (x, y, n) in enumerate(((-3.2, 1.0, 16), (3.2, 1.9, 14), (3.25, 6.0, 12), (-3.3, 7.0, 14), (1.35, d - .4, 10))): r.add(cluster(n, .24, 90 + i, .7, .42), (x, y, 0)); r.lamp((x * .93, y, .7), (1, .54, .20), 1.8, 4.5, fire=True, halo=.07); r.block(x, y, .45, .45, .5)
    r.webs(4); r.shopwindow(-1.4, 1.5); r.fill = [.085, .055, .028]; r.haze = .55; spot(r, (.4, 2.4, 3.3), (0, 6.0, .8), .85, (1, .66, .32), 22, 11, fire=True); return r
def scales_like(): from shops_a import scales; return scales()


# ---------- mourning wear ----------
def gown(seed, H=1.62, hat=0, veil=False, wide=1.):
    """A black dress of the 1870s on a stand, facing the front, with nobody in it."""
    q = rng(seed); z = np.array([.02, .10, .35, .65, .90, 1.02, 1.08, 1.16, 1.28, 1.38, 1.44, 1.47]) * H / 1.62; rx = np.array([.43, .42, .36, .29, .21, .135, .118, .135, .165, .175, .12, .058]) * [wide] * np.ones(12); fy = np.array([.36, .36, .31, .24, .175, .115, .100, .125, .140, .118, .085, .054]); by = np.array([.55, .53, .48, .43, .36, .17, .105, .105, .112, .108, .080, .054]); n = 96; a = np.linspace(0, TAU, n + 1)[:-1]; zz = np.linspace(0, 1, 44); Z = np.interp(zz, np.linspace(0, 1, 12), z); P = []
    for t, h_ in zip(zz, Z):
        k = np.interp(h_, z, rx), np.interp(h_, z, fy), np.interp(h_, z, by); pl = np.clip((1.0 * H / 1.62 - h_) / (H * .55), 0, 1); w_ = 1 + pl * (.055 * np.sin(a * 22 + np.sin(a * 3 + seed) * 2) + .03 * np.sin(a * 9 + seed)); fl = .02 * np.sin(h_ * 90) * (h_ < .42 * H / 1.62); s = np.sin(a); y = np.where(s < 0, s * k[1], s * k[2]); P.append(np.stack([np.cos(a) * k[0] * (w_ + fl), y * (w_ + fl), np.full(n, h_)], 1))
    g = G(('black', agree(grid(np.array(P), True)))); g.add('black', *[tube([(s * .15, 0, 1.40 * H / 1.62), (s * .225, .0, 1.30 * H / 1.62), (s * .235, -.03, 1.12 * H / 1.62), (s * .17, -.13, 1.00 * H / 1.62), (s * .06, -.165, 1.02 * H / 1.62)], [.052, .062, .048, .036, .030], 12) for s in (-1, 1)]); g.add('gloss', *[ball(.008, 7).at((0, -np.interp(zq, z, fy) - .004, zq)).tint((.01, .01, .012)) for zq in np.linspace(1.05, 1.42, 9) * H / 1.62]); T = 1.47 * H / 1.62
    g.add('linen', lathe([(.060, T - .012), (.052, T + .035), (.056, T + .038), (.064, T - .008)], 22).tint((.55, .53, .5))); g.add('ebony', lathe([(.046, T - .02), (.044, T + .07), (.03, T + .085), (.016, T + .10), (.022, T + .12), (0, T + .14)], 18))
    if hat: g += bonnet(hat).at((0, 0, T + .10))
    if veil:
        n2 = 60; b = np.linspace(0, TAU, n2 + 1)[:-1]; V = [np.stack([np.cos(b) * k * (1 + .07 * np.sin(b * 11 + 3 * t) * t), np.sin(b) * k * (1 + .07 * np.sin(b * 11 + 3 * t) * t), np.full(n2, T + .26 - .75 * t)], 1) for t, k in ((0, .01), (.03, .07), (.10, .115), (.22, .13), (.40, .155), (.60, .20), (.80, .25), (1, .28))]; g.add('veil', agree(grid(np.array(V), True)))
    return g
def bonnet(k=1): g = G(('black', agree(lathe([(0, .13), (.07, .125), (.095, .08), (.10, .02), (.105, .0), (.19, -.012), (.195, -.006), (.105, .012)], 30))), ('velvet', lathe([(.101, .015), (.106, .018), (.105, .048), (.099, .05)], 30).tint((.10, .10, .13)))); q = rng(k); return g + many([G(('black', *[ball(.018, 7, (1, .6, 1)).at((.09 + .02 * np.cos(a), -.05 + .02 * np.sin(a), .045 + .012 * i)) for i, a in enumerate(q.uniform(0, TAU, 4))])), G(('black', tube([(.09, .0, .04), (.12, .05, .14), (.10, .13, .20), (.06, .18, .17)], [.006, .022, .020, .004], 7)))])
def wreath(R=.24):
    q = rng(4); g = G()
    for i in range(110): a, b = q.uniform(0, TAU), q.uniform(0, TAU); c = np.array([np.cos(a), 0, np.sin(a)]); p = c * (R + .045 * np.cos(b)) + np.array([0, -.03 + .04 * np.sin(b), 0]); g.add('black', sheet(lambda u, v: np.stack([(u - .5) * .05 * np.sin(v * np.pi + .1), -.012 * np.sin(v * 3), v * .09], -1), 2, 3).at(R=rot(q.uniform(-60, 60), q.uniform(0, 360), 0)).at(p).tint([q.uniform(.8, 1.9)] * 3))
    g.add('velvet', *[tube([(s * .01, -.08, -R - .02), (s * .05, -.09, -R - .16), (s * .035, -.085, -R - .34)], [.012, .016, .010], 5).at(k=(1.6, .4, 1)).tint((.15, .15, .2)) for s in (-1, 1)]); return g
_M = [(f'm{i}', t.split('|'), '#e8e2d0', '#14110f', f) for i, (t, f) in enumerate((('GOING IN', IM), ('FIRST YEAR', IM), ('SECOND YEAR', IM), ('HALF|MOURNING', IM), ('EVERYDAY', IM), ('FOR SOMEBODY|ELSE', IM), ('FOR YOU', IM), ('NOT DEAD YET', IM)))]
MT = lettering('cards', _M, 4, 2, (1024, 256))
def shop_mourning():
    r = room('mourning', 101); w, d, h = r.w, r.d, r.h; q = r.q; r.floor('boards', .15, .6).walls('paper-violet', 'ebony', 1.0).ceiling('plaster', .45, 1.4, wood='ebony'); r.add(G(('rug-blue', fix(flatsheet(2.6, 4.6, 9, ).at(R=rot(-90, 0, 0)), (0, 0, 1)))), (0, 2.6, .006))
    m = r.node.g if hasattr(r.node, 'g') else None
    # the women who are not there: they turn to look when you do not
    for i, (x, y, H, hat, v) in enumerate(((-1.95, 3.3, 1.66, 1, True), (1.95, 3.5, 1.60, 0, True), (-2.1, 5.3, 1.56, 2, False), (2.1, 5.5, 1.70, 3, True), (-.9, 7.0, 1.62, 0, False), (.95, 7.1, 1.20, 4, True))): r.kid(f'gown-{i}', gown(i, H, hat, v), (x, y, 0), rot(0, 0, q.uniform(-60, 60)), face=1); r.block(x, y, .75, .75, 1.7)
    # mirrors, draped as they should be
    for i, y in enumerate((2.4, 4.4)): r.add(G(('silver', card(.8, 1.9).at((0, -.01, 0)).tint((.10, .10, .12)))) + frame(.8, 1.9, .09, 'ebony') + G(('black', sheet(lambda u, v: np.stack([(u - .5) * (1.02 + .1 * v) , -.07 - .03 * np.sin(u * 40 + v * 3) * (1 - v * .3) - .02, 2.06 - v * (.75 + .85 * u ** 1.6)], -1), 50, 16))), (-w / 2, y, .5), 90)
    # a wall of drawers and boxes, hats on stands, black ribbon by the yard
    g = drawers(5.4, 1.0, 14, 4, .45, 'ebony', 'silver', 3, .05, ('cards', list(MT.values()))); g.add('ebony', boxat(0, 0, 1.0, 5.46, .52, .04, .012)); g += shelves(5.4, 1.45, .3, (.42, .92), 'ebony', seed=4, bays=5).at((0, .08, 1.04)); r.add(g, (0, d - .25, 0), solid=(5.5, .55), tall=2.4)
    for i, x in enumerate(np.linspace(-2.45, 2.45, 8)): r.add(G(('ebony', lathe([(.07, 0), (.07, .012), (.012, .02), (.010, .20), (.05, .24), (0, .30)], 16))) + bonnet(i).at((0, 0, .19)), (x, d - .28, 1.04), q.uniform(-30, 30))
    for i in range(22): x = -2.55 + .245 * i; r.add(G(('black', lathe([(0, 0), (.055, 0), (.055, .10), (0, .10)], 18).tint([(1, 1, 1), (1.8, 1.2, 2.2), (2.2, 2.2, 2.4)][i % 3])), ('ebony', lathe([(.068, -.008), (.068, 0), (.02, .001), (.02, .10), (.068, .10), (.068, .108), (0, .108)], 18))), (x, d - .2, 1.47)); (i % 2 == 0) and r.add(G(('flat', boxat(0, 0, 0, .36, .26, .17, .01).tint((.022, .02, .026)), boxat(0, 0, .15, .375, .275, .035, .006).tint((.035, .03, .04)))), (x + .1, d - .2, 1.97), q.uniform(-6, 6))
    # the jet case, and the wreath above the counter
    c = (w / 2 - .42, 4.5); r.add(counter(2.6, .62, .86, 'ebony', 'ebony', seed=6), (*c, 0), -90, solid=(2.7, .7), tall=1.2); r.add(G(('jar', boxat(0, 0, 0, 1.5, .5, .20, 0)), ('silver', *[rod((sx * .75, sy * .25, .20), (-sx * .75 if e else sx * .75, sy * .25 if e else -sy * .25, .20), .005, 5) for sx, sy, e in ((-1, -1, 1), (-1, 1, 1), (-1, -1, 0), (1, -1, 0))], *[rod((sx * .75, sy * .25, 0), (sx * .75, sy * .25, .20), .005, 5) for sx in (-1, 1) for sy in (-1, 1)]), ('velvet', boxat(0, 0, 0, 1.46, .46, .015, .003).tint((.35, .3, .5)))), (c[0], 4.7, .87), -90)
    for i in range(7): y = 4.1 + i * .2; r.add(G(('gloss', *[ball(.008 + .004 * np.sin(t / 2), 7).at((np.cos(t) * .055, np.sin(t) * .07, .010)).tint((.008, .008, .010)) for t in np.linspace(.4, TAU - .4, 19)])) if i % 2 else G(('silver', lathe([(.030, 0), (.034, .006), (.028, .008)], 20).at(k=(.8, 1, 1))), ('gloss', ball(.026, 12, (.8, 1, .3)).at((0, 0, .006)).tint((.008, .008, .01)))), (c[0], y, .887), 90)
    r.candle((c[0] + .05, 3.5, .87), .20, 2.0, 6, 3); r.candle((c[0] + .05, 5.6, .87), .14, 1.6, 5, 4); r.add(wreath(), (w / 2 - .02, 4.5, 2.15), -90); r.add(G(('silver', card(.46, .6).at((0, -.01, 0)).tint((.1, .1, .12)))) + frame(.46, .6, .06, 'silver'), (w / 2, 5.7, 1.45), -90); does(r, (-1.95, 3.3, 1.55), .42, 'Lift the veil', 'There is no face. She waits politely until you put it back.')
    for i, x in enumerate((-.62, .62)): r.add(chair('ebony'), (x * 1.0 + (0 if i else 0), 1.0 + 8 * 0 + 4.35, 0), 180 - 30 * x, solid=(.45, .45), tall=1)
    for i in range(3): r.add(G(('black', sheet(lambda u, v: np.stack([(u - .5) * 1.5, -.06 - .045 * (1 + np.sin(u * 48 + np.sin(v * 5 + i) * 1.6)), h - .1 - v * (h - .16)], -1), 90, 10))), (w / 2 - .0, .9 + 1.45 * 0 + i * .0 + 1.0, 0), -90) if i == 0 else None
    r.add(G(('black', sheet(lambda u, v: np.stack([(u - .5) * 1.5, -.06 - .045 * (1 + np.sin(u * 48 + np.sin(v * 5) * 1.6)), h - .1 - v * (h - .16)], -1), 90, 10))), (w / 2, 7.1, 0), -90)
    # a chandelier with black crystals
    g = G(('silver', lathe([(.02, .5), (.03, .3), (.06, .22), (.03, .12), (.05, .04), (0, 0)], 16))); 
    for a in np.arange(6) * TAU / 6: e = np.array([np.cos(a), np.sin(a), 0]); g.add('silver', tube([e * .03 + [0, 0, .16], e * .20 + [0, 0, .06], e * .36 + [0, 0, .12], e * .38 + [0, 0, .18]], .008, 7), lathe([(.012, .18), (.035, .19), (.036, .2), (0, .195)], 12).at(e * .38)); g += candle(.11, .012, True, True, int(a * 9)).at(e * .38 + [0, 0, .195]); g.add('gloss', *[lathe([(0, 0), (.008, -.02), (.005, -.045), (0, -.055)], 6).at(e * k + [0, 0, .06 + .05 * abs(k - .2)]).tint((.01, .01, .014)) for k in (.12, .2, .28, .36)])
    r.kid('chandelier', g.at((0, 0, -.6)) + G(('silver', rod((0, 0, -.12), (0, 0, .5), .005, 5))), (0, 4.3, h - .55), swing=dict(axis='z', amp=.012, period=6)); r.lamp((0, 4.3, h - .80), (1, .74, .50), 8, 9, fire=True, halo=.22)
    r.lamp((-2.4, 6.4, 2.6), (.62, .58, 1), 3, 6); r.lamp((2.2, 6.6, 2.7), (.62, .58, 1), 3, 6); r.lamp((0, 1.4, 2.8), (.7, .66, 1), 2.6, 6); r.webs(5); r.shopwindow(-2.2, 1.6); r.shopwindow(2.2, 1.6); r.fill = [.066, .058, .088]; r.haze = .40; spot(r, (.2, 1.5, 3.5), (0, 5.6, .8), .85, (.84, .80, 1), 27, 12); return r


# ---------- crafts and gifts ----------
def cottage(w=1., d=.8, h=.7, col=(.7, .6, .45), roof=(.30, .10, .07), seed=0, lit=True):
    """A model house, one unit wide."""
    K = w; w, d, h = 1., d / K, h / K; q = rng(seed); g = G(('flat', boxat(0, 0, 0, w, d, h, .01).tint(col), *[boxat(x, -d / 2 - .004, 0, .05, .02, h, 0).tint((.05, .03, .02)) for x in (-w / 2 + .03, w / 2 - .03, 0)], *[boxat(0, -d / 2 - .004, z, w, .02, .05, 0).tint((.05, .03, .02)) for z in (h * .5, h - .05)])); pr = board([(-d / 2 - .1, h), (d / 2 + .1, h), (0, h + d * .75)], w + .12, .004).at(R=rot(0, 0, 90)); g.add('flat', pr.tint(roof), boxat(w * .3, .05, h + .2, .16, .16, d * .75, .004).tint((.35, .13, .09))); m = board([(-d / 2 - .14, h - .02), (0, h + d * .75 + .02), (d / 2 + .14, h - .02), (d / 2 + .12, h + .06), (0, h + d * .75 + .10), (-d / 2 - .12, h + .06)], w + .16, .004).at(R=rot(0, 0, 90)); g.add('linen', m.tint((1.0, 1.02, 1.1)))
    if lit: g.add('glow', *[boxat(x, -d / 2 - .01, z, .16, .012, .17, 0).tint((.050, .026, .008)) for x in (-w * .25, w * .25) for z in (h * .12, h * .60) if q.random() < .8])
    return g.at(k=(K,) * 3)
def fir(h): return G(('flat', *[lathe([(h * .30 * k, h * z), (0, h * (z + .42))], 9).tint((.02, .06, .03)) for z, k in ((.12, 1), (.34, .78), (.56, .52))], rod((0, 0, 0), (0, 0, h * .15), h * .04, 5).tint((.06, .03, .02))), ('linen', *[lathe([(h * .16 * k, h * (z + .20)), (0, h * (z + .44))], 9).tint((1, 1, 1.08)) for z, k in ((.12, 1), (.34, .8), (.56, .55))]))
def steeple(k=1.): return G(('flat', boxat(0, 0, 0, .5, .5, 1.3, .01).tint((.42, .38, .32)), boxat(.75, 0, 0, 1.1, .6, .55, .01).tint((.42, .38, .32)), lathe([(.33, 1.3), (0, 3.0)], 8).tint((.22, .23, .25)), board([(-.36, .55), (.36, .55), (0, 1.0)], 1.12, .004).at(R=rot(0, 0, 90)).at((.75, 0, 0)).tint((.2, .1, .08))), ('glow', boxat(0, -.255, .7, .14, .01, .26, 0).tint((.05, .028, .01)))).at(k=(k,) * 3)
def snow(R, h=.12, seed=0): return G(('linen', fix(sheet(lambda u, v: np.stack([np.cos(u * TAU) * v * R, np.sin(u * TAU) * v * R, h * R * (1 - v * v) + .03 * R * np.sin(u * TAU * 3 + seed) * v * (1 - v)], -1), 28 if R > .3 else 12, 6 if R > .3 else 2), (0, 0, 1)).tint((1, 1.02, 1.1))))
def snowglobe(R, inside, seed=0, base='oak'):
    """The glass ball sits on a turned base; what is inside stands on z = 0 and is scaled to a radius of one."""
    q = rng(seed); b = R * .62; g = G((base, lathe([(0, 0), (R * 1.02, 0), (R * 1.05, b * .12), (R * .98, b * .25), (R * .86, b * .45), (R * .92, b * .78), (R * .80, b * .95), (0, b * .95)], 34))); c = b * .95 + R * .72; g += (snow(R * .70, .14, seed) + inside.at(k=(R,) * 3).at((0, 0, R * .07))).at((0, 0, b * .95 - .0)); g.add('dome', ball(R, 34 if R > .3 else 14).at((0, 0, c))); P = q.normal(size=(int(8 + R * 260), 3)); P = P / np.linalg.norm(P, axis=1)[:, None] * (q.random(len(P)) ** .4)[:, None] * R * .9; g.add('linen', *[ball(max(.0011, R * .012), 6 if R > .3 else 3).at(p + [0, 0, c]).tint((1, 1, 1.1)) for p in P if p[2] > -R * .5]); g.add('brass', box(R * .7, .004, b * .26, .001).at((0, -R * .90, b * .60))); return g
def scene(i):
    q = rng(i); k = i % 5
    if k == 0: return cottage(.62, .5, .42, seed=i).at((.05, .05, 0)) + fir(.6).at((-.42, .08, 0)) + fir(.42).at((.42, .22, 0))
    if k == 1: return steeple(.34).at((-.18, .05, 0)) + fir(.4).at((.35, -.25, 0)) + fir(.5).at((-.45, -.1, 0))
    if k == 2: return many([fir(q.uniform(.35, .8)).at((q.uniform(-.5, .5), q.uniform(-.35, .4), 0)) for _ in range(7)])
    if k == 3: return G(('flat', ball(.30, 14, (1, .9, 1)).at((0, 0, .26)).tint((.30, .06, .14)), tube([(0, 0, .5), (.02, 0, .68), (.10, 0, .80)], [.10, .04, .02], 8).tint((.24, .30, .08))), ('gloss', *[ball(.04, 8).at((s * .10, -.25, .32)).tint((.9, .85, .7)) for s in (-1, 1)], *[ball(.018, 6).at((s * .10, -.287, .32)).tint((.01, .01, .01)) for s in (-1, 1)]))
    return G(('flat', *[lathe([(.05, 0), (.045, .3), (0, .62)], 6).at((x, y, 0), rot(q.uniform(-8, 8), q.uniform(-8, 8), 0)).tint((.045, .035, .03)) for x, y in ((-.3, 0), (.1, .2), (.35, -.1), (-.05, -.25))], *[tube([(x, y, .3), (x + s * .15, y, .48), (x + s * .13, y, .62)], [.02, .012, .003], 5).tint((.045, .035, .03)) for x, y in ((-.3, 0), (.1, .2), (.35, -.1), (-.05, -.25)) for s in (-1, 1)]))
def townlet():
    """Newent, very small: the church, the market house on its legs, lanes of houses."""
    q = rng(12); g = steeple(.20).at((-.30, .22, 0)) + G(('flat', *[rod((x, y, 0), (x, y, .13), .012, 6).tint((.05, .03, .02)) for x in (-.1, 0, .1) for y in (-.06, .06)])) + cottage(.26, .17, .12, (.72, .66, .52), seed=3).at((0, 0, .13))
    for i, (x, y, a) in enumerate(((-.42, -.12, 20), (-.24, -.22, 8), (-.06, -.30, 0), (.14, -.30, -5), (.32, -.20, -20), (.44, -.02, -70), (.40, .18, -90), (.24, .30, 180), (.06, .36, 170), (-.50, .06, 60), (.24, .06, 95), (-.20, .02, 85), (-.08, .52, 10), (-.56, .30, 40))): g += cottage(.17, .12, q.uniform(.09, .15), [(.7, .62, .48), (.42, .15, .10), (.62, .56, .5)][i % 3], [(.28, .09, .06), (.10, .10, .12)][i % 2], i).at((x, y, 0), rot(0, 0, a))
    return g + many([fir(q.uniform(.08, .17)).at((np.cos(a) * R, np.sin(a) * R, 0)) for a, R in zip(q.uniform(0, TAU, 34), q.uniform(.58, .70, 34))])
def puppet(seed):
    """A marionette hung by its strings from z = 0."""
    q = rng(seed); c = np.array([(.35, .04, .04), (.04, .10, .30), (.05, .22, .08), (.35, .22, .03), (.18, .05, .25)][seed % 5]); T = -.62; g = G(('limed', ball(.048, 14, (.9, .95, 1.12)).at((0, 0, T)), lathe([(.010, 0), (.004, .035), (0, .036)], 8).at((0, -.044, T - .004), rot(90, 0, 0)), *[ball(.016, 7).at((s * .13, -.03, T - .24)) for s in (-1, 1)]), ('gloss', *[ball(.0085, 7).at((s * .018, -.040, T + .012)).tint((.01, .01, .01)) for s in (-1, 1)]), ('flat', board([(-.02, 0), (.02, 0), (.013, -.012), (-.013, -.012)], .006, .001).at((0, -.043, T - .022)).tint((.2, .01, .01)), lathe([(.053, .018), (.05, .05), (0, .15)], 12).at((0, 0, T)).tint(c * 1.3)), ('linen', lathe([(.03, -.05), (.06, -.09), (.055, -.20), (.10, -.27), (.09, -.268), (0, -.10)], 16).at((0, 0, T)).tint(c), *[tube([(s * .05, 0, T - .08), (s * .10, .01, T - .16), (s * .13, -.02, T - .23)], [.022, .018, .018], 7).tint(c) for s in (-1, 1)], *[tube([(s * .03, 0, T - .25), (s * .035, -.02, T - .36), (s * .035, .0, T - .46)], [.018, .015, .013], 7).tint(c * .5) for s in (-1, 1)]), ('ebony', *[box(.032, .075, .026, .01).at((s * .035, -.018, T - .47)) for s in (-1, 1)], boxat(0, 0, -.01, .20, .018, .014), boxat(0, 0, -.01, .018, .16, .014)))
    g.add('linen', *[rod(a, b, .0008, 3) for a, b in (((0, 0, 0), (0, 0, T + .05)), ((-.095, 0, 0), (-.13, -.03, T - .23)), ((.095, 0, 0), (.13, -.03, T - .23)), ((0, -.075, 0), (-.035, -.02, T - .34)), ((0, .075, 0), (.035, -.02, T - .34)))]); return g
def _cards():
    im = Image.new('RGB', (1024, 512)); d = ImageDraw.Draw(im); q = rng(8)
    for i in range(8):
        x, y = i % 4 * 256, i // 4 * 256; sky = [(40, 50, 80), (90, 60, 70), (30, 60, 60), (120, 90, 60)][i % 4]; d.rectangle([x, y, x + 255, y + 255], (232, 222, 196)); d.rectangle([x + 12, y + 12, x + 243, y + 190], sky); d.ellipse([x + 170, y + 30, x + 206, y + 66], (236, 228, 190)); d.polygon([(x + 12, y + 190), (x + 12, y + 140), (x + 90, y + 110), (x + 160, y + 145), (x + 243, y + 120), (x + 243, y + 190)], tuple(c // 2 for c in sky)); X_ = x + 60 + 20 * (i % 3)
        d.rectangle([X_, y + 100, X_ + 26, y + 180], (18, 18, 24)); d.polygon([(X_ - 4, y + 100), (X_ + 30, y + 100), (X_ + 13, y + 34)], (18, 18, 24)); [d.rectangle([X_ + 32 + k * 26, y + 150 - 8 * (k % 2), X_ + 54 + k * 26, y + 186], (24, 20, 22)) or d.rectangle([X_ + 39 + k * 26, y + 160, X_ + 45 + k * 26, y + 168], (240, 180, 80)) for k in range(5)]
        d.text((x + 128, y + 220), ['WELCOME TO NEWENT', 'WISH YOU WERE HERE', 'YOU ARE HERE', 'STILL HERE', 'THE LAKE BY NIGHT', 'NOBODY LEAVES', 'HAVING A LOVELY TIME', 'COME BACK SOON'][i], (90, 20, 20), surfaces.font(IM, 22), 'mm')
    return np.asarray(im), None, orm(.4)
surface('postcards', _cards, 1.)
def pc(i): return (i % 4 / 4 + .002, .5 - i // 4 * .5 + .004, i % 4 / 4 + .248, 1 - i // 4 * .5 - .004)
def shop_gifts():
    r = room('gifts', 111); w, d, h = r.w, r.d, r.h; q = r.q; r.floor('boards', .15, 1.).walls('paper-red', 'limed', .9).ceiling('plaster', .7, 1.3)
    # the great globe, turning, with the town in it
    c = (0, 4.9); R = .62; r.add(G(('oak', lathe([(.55, 0), (.55, .06), (.44, .10), (.20, .16), (.15, .30), (.24, .42), (.44, .47), (.46, .52), (0, .52)], 40))), (*c, 0), solid=(1.2, 1.2), tall=1.7); b = R * .62; g = snowglobe(R, townlet(), 3); inside = G(); shell = G(); [((shell if (m == 'dome' or m == 'oak' or m == 'brass') else inside).add(m, a)) for m, a in g.l]; r.add(shell, (*c, .52)); r.kid('little-town', inside, (*c, .52), turn=dict(axis='y', speed=.05)); r.lamp((c[0], c[1], .52 + b + R * 1.05), (1, .80, .58), 1.6, 2.6); r.lamp((c[0], c[1] - 1.0, 2.6), (.70, .82, 1), 4, 6); does(r, (c[0], c[1] - .2, 1.4), .65, 'Shake the snow globe', 'High over the roof, something enormous is shaken too.', sound='rumble')
    # shelves of globes on both sides and behind
    def wall(L_, p, a, seed):
        ys = (.12, .56, .98, 1.38, 1.76); g = shelves(L_, 2.15, .34, ys, 'limed', seed=seed, bays=round(L_ / 1.2))
        for j, z in enumerate(ys):
            x = -L_ / 2 + .13
            while x < L_ / 2 - .13:
                R = q.uniform(.055, .095); k = q.integers(100)
                if k < 78: g += snowglobe(R, scene(int(q.integers(99))), int(k), ['oak', 'ebony', 'limed'][k % 3]).at((x + R * .4, -.02, z))
                else: g += cottage(.17, .13, .12, [(.7, .62, .48), (.42, .15, .10)][k % 2], seed=int(k)).at((x + .05, -.02, z))
                x += R * 2 + q.uniform(.03, .09)
        r.add(g, p, a, solid=(L_, .4), tall=2.2); Q = rot(0, 0, a); [r.lamp(tuple(Q @ np.array([x, -.75, 0]) + np.array(p) + [0, 0, 2.3]), (1, .78, .50), 3.0, 5) for x in (-L_ * .28, L_ * .28)]
    wall(5.0, (.9, d - .2, 0), 0, 1); wall(3.4, (w / 2 - .2, 4.6, 0), -90, 2)
    # puppets on a rail
    r.node.add('oak', rod((-w / 2 + .55, 2.6, 2.55), (-w / 2 + .55, 7.2, 2.55), .02, 9), *[rod((-w / 2 + .55, y, 2.55), (-w / 2 + .55, y, h - .1), .008, 6) for y in (3.0, 4.9, 6.8)])
    for i, y in enumerate(np.linspace(2.9, 6.9, 7)): r.kid(f'puppet-{i}', puppet(i).at(k=(1.35,) * 3), (-w / 2 + .55, y, 2.53 - .12 * (i % 2)), rot(0, 0, 90 + q.uniform(-25, 25)), swing=dict(axis='y', amp=.20, period=5.5 + i * .4, at=i))
    r.add(counter(3.0, .55, .80, 'limed', 'oak', seed=5), (-w / 2 + .35, 4.9, 0), 90, solid=(3.0, .6), tall=.85); Z = .81
    for i in range(6): r.add(cottage(.24, .18, .17, [(.7, .62, .48), (.42, .15, .10), (.55, .55, .5)][i % 3], [(.28, .09, .06), (.10, .10, .12)][i % 2], i), (-w / 2 + .35, 3.7 + i * .30, Z), 90 + q.uniform(-15, 15))
    g = G(('paint-green', boxat(0, 0, 0, .34, .30, .13, .02), boxat(0, .05, .13, .34, .18, .20, .02)), ('brass', *[lathe([(.014, 0), (.015, .01), (0, .012)], 10).at((-.12 + .06 * (k % 5), -.10 + .05 * (k // 5), .13)) for k in range(10)], box(.36, .012, .12, .01).at((0, -.045, .33)))); r.add(g, (-w / 2 + .35, 5.85, Z), 90); r.candle((-w / 2 + .5, 6.25, Z), .12, 1.4, 5, 3)
    # postcards that turn
    p = (1.9, 2.3); g = G(('iron', rod((0, 0, .3), (0, 0, 1.75), .012, 8))); 
    for j in range(5):
        for a in range(6): g += G(('postcards', card(.20, .20, pc(int(q.integers(8)))).at((0, -.17, .46 + j * .25), rot(-8, 0, 0)))).at(R=rot(0, 0, a * 60)); g.add('iron', tube([(-.10, -.185, .455 + j * .25), (.10, -.185, .455 + j * .25)], .003, 4).at(R=rot(0, 0, a * 60)))
    r.kid('postcards', g, (*p, 0), turn=dict(axis='y', speed=.12)); r.add(G(('iron', lathe([(.24, 0), (.24, .02), (.03, .05), (.02, .32), (0, .32)], 20).tint((.3, .3, .3)))), (*p, 0), solid=(.5, .5), tall=1.7)
    # a rocking horse nobody is on
    k = carving('knight'); g = G(('paint-cream', lathe([(0, -.32), (.10, -.29), (.135, -.12), (.12, .10), (.14, .26), (.08, .33), (0, .34)], 20, True).at(R=rot(90, 0, 0)).at((0, 0, .62)), *[tube([(s * .08, y, .58), (s * .11, y * 1.35, .34), (s * .13, y * 1.55, .12)], [.05, .032, .022], 9) for s in (-1, 1) for y in (-.22, .24)]), ('linen', tube([(0, .33, .68), (0, .45, .66), (0, .50, .45)], [.02, .045, .01], 8).tint((.12, .09, .07))), ('leather', box(.20, .20, .05, .02).at((0, .02, .755))), ('paint-red', *[tube([(s * .15, y, .10 + .55 * (y / .75) ** 4 * .35 + .06 * (y / .75) ** 2) for y in np.linspace(-.72, .72, 13)], .024, 7) for s in (-1, 1)], *[rod((-.15, y, .12), (.15, y, .12), .014, 7) for y in (-.36, .36)])); kk = k; z0 = [m.v[:, 2].max() for _, m in kk.l]; hz = max(z0); s_ = .52 / hz; g += G(*[('paint-cream', M(m.v, m.n, m.v[:, [0, 2]], m.f)) for _, m in kk.l]).at(k=(s_ * .62, s_ * .8, s_)).at((0, -.26, .62)); r.kid('rocking-horse', g, (-1.75, 2.2, 0), rot(0, 0, 35), swing=dict(axis='x', amp=.07, period=2.6)); r.block(-1.75, 2.2, .8, .9, 1.0)
    for i, x in enumerate((1.2, 2.2, 3.1, -1.2)): r.kid(f'star-{i}', G(('paint-yellow' if 'paint-yellow' in fit.surfaces.__dict__.get('KIND', {}) else 'brass', board([(np.cos(a) * (.16 if n % 2 == 0 else .065), np.sin(a) * (.16 if n % 2 == 0 else .065)) for n, a in enumerate(np.linspace(np.pi / 2, np.pi / 2 + TAU, 11)[:-1])], .012, .003).at((0, 0, -.5 - .15 * (i % 2)))), ('iron', rod((0, 0, -.34 - .15 * (i % 2)), (0, 0, 0), .0015, 3))), (x, 3.2 + .8 * (i % 2), h - .2), turn=dict(axis='y', speed=.3 + .1 * i))
    r.add(lantern(), (.2, 2.8, h - .2)); r.lamp((.2, 2.8, h - .62), (1, .72, .42), 6, 8, fire=True, halo=.10); r.lamp((-2.0, 6.0, 2.7), (1, .55, .35), 4, 7); r.webs(5); r.shopwindow(1.6, 1.6); r.fill = [.075, .055, .050]; r.haze = .28; spot(r, (1.2, 2.6, 3.5), (-.2, 5.2, .9), .8, (1, .84, .64), 24, 11); return r


# ---------- the cordwainer ----------
def _foot(w=1., hi=1.):
    """Stations from toe to heel: y, half width, height of the top, height of the sole."""
    return np.array([(-.150, .010, .018, .012), (-.146, .024, .032, .008), (-.128, .036, .042, .006), (-.095, .044, .050, .006), (-.050, .045, .064, .008), (-.005, .038, .086, .016), (.040, .032, .104, .026), (.080, .032, .112, .028), (.112, .029, .108, .028), (.126, .018, .098, .030), (.130, .005, .075, .045)]) * [1, w, hi, 1]
def footshape(mat, w=1., s=1, n=26, m=34):
    S = _foot(w); a = np.linspace(0, TAU, n + 1)[:-1]; ys = np.linspace(0, 1, m); k = np.linspace(0, 1, len(S)); P = []
    for t in ys: y, hw, top, sole = [np.interp(t, k, S[:, i]) for i in range(4)]; m, H = (top + sole) / 2, (top - sole) / 2; bend = s * .012 * np.sin(np.clip((y + .15) / .28, 0, 1) * np.pi) ; q = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** np.where(np.sin(a) < 0, .45, 1.); P.append(np.stack([np.cos(a) * hw * np.where(np.sin(a) < 0, 1.02, 1.) + bend, np.full(n, y), m + q * H], 1))
    return G((mat, agree(grid(np.array(P), True))))
def last(s=1): return footshape('limed', .95, s, 12, 14) + G(('limed', lathe([(.030, .0), (.026, .06), (.024, .075), (0, .078)], 9, True).at(k=(1, 1.3, 1)).at((s * .006, .070, .095))), ('steel', lathe([(.009, 0), (.006, .001), (0, .001)], 8).at((s * .006, .070, .174))))
def boot(h=.30, mat='leather-black', s=1, heel=.03, laces=True, fine=False):
    """A boot 28 cm long, its toe to the front."""
    N1, N2, N3 = (30, 40, 26) if fine else (16, 18, 9); g = footshape(mat, 1., s, N1, N2).at((0, 0, heel)); n = N1; a = np.linspace(0, TAU, n + 1)[:-1]; P = []
    for t in np.linspace(0, 1, N3): z = .05 + t * (h - .05 - heel); R = np.interp(t, [0, .25, .5, 1], [.044, .040, .046, .058]); cy = np.interp(t, [0, .3, 1], [.066, .074, .078]); cr = .0022 * np.sin(z * 210 + np.sin(a * 2) * 2) * (t < .45); P.append(np.stack([np.cos(a) * (R * .84 + cr) + s * .005, cy + np.sin(a) * (R * np.where(np.sin(a) < 0, 1.25 - .35 * t, 1.) + cr), np.full(n, z + heel)], 1))
    g.add(mat, agree(grid(np.array(P), True))); g.add('dark', disc(.045, 18, h - .02).at(k=(1, 1.2, 1)).at((0, .076, 0))); top = P[-1]; g.add(mat, tube([tuple(p) for p in top[::2]], .004, 5, closed=True))
    S = _foot(1.); out = [(s * .012 * np.sin(np.clip((y + .15) / .28, 0, 1) * np.pi) + e * (hw * 1.04 + .003), -y) for e in (1, -1) for y, hw in ([(r_[0], r_[1]) for r_ in S] if e == 1 else [(r_[0], r_[1]) for r_ in S[::-1]])]; g.add('leather-tan', board(out, .009, .002).at(R=rot(90, 0, 0)).at((0, 0, heel + .008)).tint((.4, .35, .3))); he = [(np.cos(t) * .031 + s * .004, -.092 + np.sin(t) * .036) for t in np.linspace(0, TAU, 17)[:-1]]; g.add('leather-black', board(he, heel + .02, .002).at(R=rot(90, 0, 0)).at((0, 0, heel / 2 + .008)))
    if laces: 
        for i in range(6): z = heel + .085 + i * min(.026, (h - .13) / 6); y = .066 - np.interp((z - heel - .05) / (h - .05 - heel), [0, .25, .5, 1], [.055, .049, .051, .055]) - .003; g.add('linen', tube([(-.016, y + .002, z), (0, y - .003, z + .010), (.016, y + .002, z + .003)], .0018, 3).tint((.25, .18, .12)), tube([(.016, y + .002, z), (0, y - .002, z + .009), (-.016, y + .002, z + .003)], .0018, 3).tint((.25, .18, .12)))
    return g
def shop_boots():
    r = room('boots', 121); w, d, h = r.w, r.d, r.h; q = r.q; r.floor('boards', .2, .9).walls('plaster', 'oak', .9, 1.0).ceiling('plaster', .6, 1.2); L1, L2 = last(1), last(-1); V = {(m, H, s): boot(H, m, s) for m, H in (('leather-black', .30), ('leather', .24), ('leather-tan', .19), ('leather', .36), ('leather-black', .15)) for s in (1, -1)}; kinds = [(m, H) for m, H in (('leather-black', .30), ('leather', .24), ('leather-tan', .19), ('leather', .36), ('leather-black', .15))]
    # a wall of wooden feet, a pair for everyone who ever lived here
    for j in range(8):
        r.node.add('oak', boxat(0, d - .02, .98 + j * .27, 6.6, .04, .035, .004).slide(j)); 
        for i in range(27):
            if q.random() < .06: continue
            x = -3.15 + i * .24; k = q.uniform(.72, 1.08); r.add((L1 if i % 2 else L2).at((0, -.07, -.17)).at(R=rot(-90 + q.uniform(-4, 4), 0, 0), k=(k,) * 3), (x - (.045 if i % 2 else -.045), d - .06, 1.00 + j * .27), q.uniform(-4, 4)) if False else r.add((L1 if i % 2 else L2).at((0, -.13, 0)).at(k=(k,) * 3).at(R=rot(90, 0, 0)).at((0, -.05 - .10 * k, 0)), (x - (.045 if i % 2 else -.045), d + .02, 1.00 + j * .27 + .0), q.uniform(-5, 5))
    # boots on shelves, in pairs that face the door
    for a, p, L_ in ((90, (-w / 2 + .2, 5.0, 0), 3.8),):
        ys = (.10, .56, 1.02, 1.44, 1.80); g = shelves(L_, 2.2, .36, ys, seed=2, bays=3)
        for z in ys:
            x = -L_ / 2 + .16
            while x < L_ / 2 - .12: m, H = kinds[q.integers(5)]; k = q.uniform(.85, 1.08); H * k < .40 and [g.__iadd__(V[m, H, s].at(k=(k,) * 3).at((x + s * -.055, -.0, z), rot(0, 0, q.uniform(-6, 6)))) for s in (1, -1)]; x += .29
        r.add(g, p, a, solid=(L_, .42), tall=2.3)
    # the giant's boot, in for repair
    b = (1.95, 5.75); g = boot(.34, 'leather', 1, .03, fine=True).at(k=(5.4,) * 3); r.add(g, (*b, 0), -32, solid=(.95, 1.35), tall=1.9); r.add(ladder(2.3).at(R=rot(-16, 0, 0)), (b[0] - .55, b[1] - .72, 0), 58)
    r.add(G(('leather-tan', sheet(lambda u, v: np.stack([(u - .5) * .30, -.006 - .02 * np.sin(u * np.pi), v * .26], -1), 6, 5).both())), (b[0] - .48, b[1] - .28, .72), -100) if False else None
    # the cobbler's bench: low seat, tools, a shoe on the iron foot
    c = (.1, 4.0); r.add(table(1.5, .72, .56, 'oak', 6, False), (*c, 0), solid=(1.5, .72), tall=.75); Z = .56; r.add(G(('iron', lathe([(.09, 0), (.09, .02), (.02, .05), (.018, .26), (0, .26)], 16).tint((.3, .3, .3)))) + footshape('iron', .9).at(R=rot(180, 0, 0)).at((0, 0, .36)).at(k=(1, 1, 1)), (c[0] + .45, c[1], Z), 20); r.add(V['leather-tan', .19, 1].at(R=rot(0, 90, 0)).at((0, 0, .05)), (c[0] - .1, c[1] + .12, Z), 60); r.add(L1, (c[0] - .45, c[1] + .15, Z), -30)
    from shops_b import hammer_, chisel_; r.add(hammer_().at(R=rot(90, 0, 0)).at((0, 0, .015)), (c[0] + .1, c[1] + .1, Z), 70); [r.add(chisel_(.16 + .01 * i).at(R=rot(90, 0, 0)).at((0, 0, .015)), (c[0] - .30 + .06 * i, c[1] - .05, Z), 5 * i - 8) for i in range(5)]; r.add(saucer() + G(('steel', *[rod((x, y, .012), (x + .012, y + .006, .012), .0012, 4) for x, y in q.uniform(-.03, .03, (30, 2))])), (c[0] + .05, c[1] - .22, Z)); r.candle((c[0] + .66, c[1] + .26, Z), .13, 2.2, 6, 4); r.add(stool(.40, .19), (c[0], c[1] + .78, 0), solid=(.36, .36), tall=.45)
    for i in range(44): r.add(G(('leather-tan' if i % 3 else 'leather', sheet(lambda u, v: np.stack([(u - .5) * (.05 + .05 * v), (v - .5) * .12, .004 + .012 * np.sin(u * 3 + i) ** 2], -1), 2, 3))), (c[0] + q.normal(0, .75), c[1] + q.normal(.1, .7), .002 + i * 1e-4), q.uniform(0, 360))
    # the pair that wants trying on, on a stool of its own under a lamp
    t = (-1.2, 2.35); r.add(G(('oak', boxat(0, 0, 0, .52, .46, .05, .01), boxat(0, 0, .05, .44, .38, .28, .01), boxat(0, 0, .33, .54, .48, .035, .012)), ('velvet', box(.46, .40, .06, .028).at((0, 0, .39)))), (*t, 0), solid=(.54, .48), tall=.75); [r.add(boot(.30, 'leather', s, fine=True), (t[0] - s * .075, t[1], .42), 4 * s) for s in (1, -1)]; does(r, (t[0], t[1], .56), .34, 'Try on the boots', 'They fit. They know the way. You take them off before they set out.'); r.lamp((t[0], t[1] - .1, 1.9), (1, .74, .44), 2.6, 4)
    # hides, thread, laces hanging
    for i, y in enumerate((2.3, 3.1, 3.9)): r.add(G((['leather', 'leather-tan', 'leather-black'][i], sheet(lambda u, v: np.stack([(u - .5) * (.62 + .22 * np.sin(v * 9 + i) * v + .1 * np.cos(v * 17)), -.05 - .03 * np.sin(u * 9 + i) * v, -v * 1.25 + .10 * np.sin(u * 13 + i) * v], -1), 16, 18)), ('oak', rod((-.4, -.05, .0), (.4, -.05, .0), .014, 8))), (w / 2, y, 2.35), -90)
    r.add(table(1.7, .62, .84, 'oak', 9), (w / 2 - .36, 3.1, 0), -90, solid=(1.7, .62), tall=.9); [r.add(G(('oak', lathe([(0, 0), (.032, 0), (.032, .008), (.014, .012), (.014, .07), (.032, .074), (.032, .082), (0, .082)], 14)), ('linen', lathe([(.026, .013), (.028, .04), (.026, .069)], 14).tint([(.5, .35, .2), (.05, .05, .05), (.4, .08, .05), (.6, .5, .35)][i % 4]))), (w / 2 - .30 - .10 * (i % 3), 2.5 + .11 * i, .84)) for i in range(9)]; [r.add(V[kinds[i % 5] + (1 if i % 2 else -1,)], (w / 2 - .42, 3.55 + .14 * i, .84), -80 + 12 * i) for i in range(2)]; r.candle((w / 2 - .25, 2.42, .84), .10, 1.2, 4.5, 6)
    # boots hung by their laces from the beams
    for i, (x, y) in enumerate(((-2.0, 3.0), (-1.7, 3.05), (.8, 3.0), (1.1, 6.6), (-1.0, 6.6), (-.6, 6.55), (2.6, 4.2))): m, H = kinds[i % 5]; k = q.uniform(.9, 1.1); r.kid(f'boot-{i}', V[m, H, 1 if i % 2 else -1].at((0, -.076, -H)).at(k=(k,) * 3).at(R=rot(14, 0, 0)).at((0, 0, -.55 - .1 * (i % 3))) + G(('linen', *[rod((s * .015, -.0, -.55 - .1 * (i % 3) - .01), (0, 0, 0), .0022, 4) for s in (-1, 1)])), (x, y, h - .19), rot(0, 0, q.uniform(0, 360)), swing=dict(axis='x', amp=.05, period=3 + .3 * i, at=i))
    r.add(lantern(), (-.4, 4.4, h - .2)); r.lamp((-.4, 4.4, h - .62), (1, .66, .34), 6.5, 9, fire=True, halo=.12); r.lamp((-2.2, 6.6, 2.4), (1, .64, .34), 3.6, 6); r.lamp((1.2, 7.2, 2.7), (1, .68, .38), 4.5, 7); r.lamp((2.6, 1.6, 2.4), (1, .62, .32), 2.4, 5); r.lamp((-2.4, 4.6, 2.3), (1, .66, .36), 4, 6); r.webs(6); r.shopwindow(-1.5, 1.5); r.fill = [.060, .046, .034]; r.haze = .32; spot(r, (-.4, 2.6, 3.2), (.6, 6.4, .8), .85, (1, .74, .44), 26, 12); return r
