"""The bookshop, the clock mender, the butcher and the apothecary."""
from fit import *
import fit
from carvings import carving


# ---------- Toadstools Bookshop ----------
def toadstool(h, r, seed=0, cap='#a32a1c', lit=.026, tall=.55):
    q = rng(seed); b = q.normal(0, .05, 2) * h; sway = lambda v: v + np.stack([b[0] * (v[:, 2] / h) ** 2, b[1] * (v[:, 2] / h) ** 2, v[:, 2] * 0], 1); c = h - r * tall * .5; n = 26 if r > .1 else 14; big = r > .3
    stem = lathe([(r * .30, -.01), (r * .26, h * .06), (r * .17, h * .25), (r * .14, h * .55), (r * .15, c), (0, c + .01)], n, True).bend(sway); ring = lathe([(r * .15, h * .62), (r * .30, h * .585), (r * .31, h * .57), (r * .15, h * .60)], n, True).bend(sway); t = np.linspace(0, np.pi / 2, 12); dome = lathe(np.stack([np.cos(t) * r * (1 + .03 * np.sin(t * 9)), c + np.sin(t) * r * tall], 1), n * 2 if big else n, True)
    k = 40 if big else 18; a = np.linspace(0, TAU, k * 2 + 1)[:-1]; gill = grid(np.stack([np.stack([np.cos(a) * rr, np.sin(a) * rr, np.full(k * 2, z) + (np.arange(k * 2) % 2) * dz], 1) for rr, z, dz in ((r * .15, c + r * .02, 0), (r * .6, c + r * .13, -r * .07), (r * .985, c + .002, 0))]), True); gill = agree(gill); gill = fix(gill, (0, 0, -1)); off = np.array([b[0], b[1], 0]); g = G(('linen', stem.tint((.86, .84, .74)), ring.tint((.8, .76, .62))), ('gloss', dome.at(off).tint(cap)), ('glow', gill.at(off).tint(np.array([.42, 1., .30]) * lit)))
    for i in range(int(18 if r > .1 else 7)): a, e = q.uniform(0, TAU), q.uniform(.25, 1.35); p = np.array([np.cos(a) * np.cos(e) * r, np.sin(a) * np.cos(e) * r, c + np.sin(e) * r * tall]); nn = np.array([np.cos(a) * np.cos(e) * tall, np.sin(a) * np.cos(e) * tall, np.sin(e)]); s = r * q.uniform(.05, .11); g.add('linen', lathe([(s, -s * .1), (s * .9, s * .25), (0, s * .42)], 7, True).at(p + off, along(nn)).tint((.95, .92, .82)))
    return g
def ring_of(n, R, seed, lo=.08, hi=.3): q = rng(seed); return many([toadstool(h := q.uniform(lo, hi), h * q.uniform(.32, .5), seed + i, ['#a32a1c', '#a32a1c', '#8a5a2a', '#6f3a6a'][q.integers(4)]).at((np.cos(a) * R * q.uniform(.4, 1), np.sin(a) * R * q.uniform(.4, 1), 0), rot(q.normal(0, 9), q.normal(0, 9))) for i, a in enumerate(q.uniform(0, TAU, n))])
def bookcase(w, h, seed, d=.3, rows=None, full=.93):
    ys = np.linspace(.10, h - .42, rows or max(3, round(h / .40))); step = ys[1] - ys[0]; g = shelves(w, h, d, ys, bays=max(1, round(w / 1.15)), seed=seed, back=True); n = max(1, round(w / 1.15)); s = w / n
    for i in range(n):
        for j, z in enumerate(ys): g += books(s - .06, min(step - .045, .33), seed * 100 + i * 20 + j, .21, full).at((-w / 2 + s * (i + .5), -.015, z))
    return g
def armchair():
    m = 'leather'; g = G((m, box(.56, .60, .20, .06).at((0, -.02, .36)), box(.50, .52, .13, .055).at((0, -.05, .50)))); 
    g.add(m, sheet(lambda u, v: np.stack([(u - .5) * (.70 + .10 * np.sin(v * np.pi)), .24 + .16 * v ** 1.4 - .10 * (np.abs(u - .5) * 2) ** 2.5 - .012 * np.cos(u * TAU * 4) * np.cos(v * TAU * 4), .42 + v * .78 - .05 * (np.abs(u - .5) * 2) ** 3], -1), 26, 22), sheet(lambda u, v: np.stack([(.5 - u) * (.74 + .10 * np.sin(v * np.pi)), .33 + .14 * v ** 1.4 - .08 * (np.abs(u - .5) * 2) ** 2.5, .20 + v * 1.0 - .05 * (np.abs(u - .5) * 2) ** 3], -1), 12, 8), tube([(-.37, .25, 1.12), (-.2, .33, 1.18), (0, .36, 1.20), (.2, .33, 1.18), (.37, .25, 1.12)], .045, 9))
    for s in (-1, 1): g.add(m, box(.13, .60, .30, .05).at((s * .33, -.02, .42)), tube([(s * .34, -.36, .60), (s * .34, -.1, .61), (s * .35, .22, .64)], [.075, .07, .06], 14), lathe([(0, 0), (.075, 0), (.07, .02), (.02, .03), (0, .03)], 16).at((s * .34, -.36, .60), rot(90, 0, 0))); g.add('oak', *[lathe([(.018, 0), (.026, .03), (.020, .07), (.03, .14), (0, .15)], 10).at((s * .27, y, .12), rot(180, 0, 0)).at((0, 0, .0)) for y in (-.28, .24)])
    for i in range(-2, 3): g.add('brass', *[lathe([(.011, 0), (.007, .006), (0, .007)], 8).at((i * .14, .24 + .16 * v ** 1.4 - .10 * (abs(i * .14) / .39) ** 2.5 - .006, .42 + v * .78), rot(80, 0, 0)) for v in (.42, .68)])
    return g
def shop_books():
    r = room('books', 11); r.floor('boards', .19).walls('paper-green', tint=.9).ceiling('plaster-green', .8, 1.35); w, d, h = r.w, r.d, r.h
    H = 3.9; r.add(bookcase(7.5, H, 1), (0, d - .17, 0), solid=(7.6, .36), tall=H); r.add(bookcase(6.1, H, 2), (-w / 2 + .17, 5.35, 0), 90, solid=(6.1, .36), tall=H); r.add(bookcase(3.0, H, 3), (w / 2 - .17, 7.2, 0), -90, solid=(3.0, .36), tall=H); r.add(bookcase(2.4, 2.4, 5, rows=5), (w / 2 - .17, 1.9, 0), -90, solid=(2.4, .36), tall=2.4)
    r.add(ladder(3.7).at(R=rot(-14, 0, 0)), (1.3, 8.05, 0)); r.block(1.3, 8.4, .5, .9, 3)
    # the great toadstool, and the chair somebody reads in beneath it
    r.add(toadstool(2.55, .98, 41, lit=.030, tall=.62), (3.0, 4.55, 0), solid=(.5, .5), tall=2.2); r.lamp((3.0, 4.35, 1.72), (.42, 1, .30), 2.6, 5.5, halo=.10); r.add(armchair(), (2.75, 3.72, 0), -38, solid=(.8, .8), tall=1.2); r.add(ring_of(9, .55, 50), (3.35, 5.25, 0)); r.add(ring_of(5, .3, 57, .06, .16), (2.3, 4.8, 0))
    # a round table with a book left open, and towers that ought to have fallen over
    r.add(G(('oak', lathe([(.0, .71), (.58, .71), (.60, .725), (.60, .745), (.58, .76), (0, .76)], 40), lathe([(.30, 0), (.30, .04), (.10, .09), (.055, .16), (.085, .34), (.05, .52), (.10, .70), (0, .71)], 20))), (.35, 4.7, 0), solid=(1.0, 1.0), tall=.8); r.add(openbook(.46, .32), (.30, 4.62, .76), 12); r.candle((.70, 4.92, .76), .16, 2.0, 5.5, 4); r.add(ring_of(3, .07, 61, .05, .1), (.05, 5.0, .76)); does(r, (.30, 4.62, .80), .38, 'Read the open book', 'The page describes somebody reading a page. The next one is still wet.')
    for i, (x, y, n) in enumerate(((-1.35, 3.6, 26), (-2.4, 7.9, 34), (.1, 7.3, 22), (2.4, 7.9, 30), (-3.1, 1.35, 20), (1.0, 2.0, 15), (3.0, 3.0, 8))):
        g, z = stack(n, 70 + i, 20); lean = rng(i).normal(0, 1.5, 2); r.add(g.at(R=rot(*lean)), (x, y, 0), solid=(.34, .30), tall=z); 
        if i % 2 == 0: r.add(ring_of(4, .09, 80 + i, .05, .13), (x, y, z - .02))
    for i in range(16): x, y = r.q.uniform(-2.8, 2.8), r.q.uniform(2, 8); r.add((openbook(.3, .22) if i % 3 == 0 else stack(1, 90 + i)[0]), (x, y, 0), r.q.uniform(0, 360))
    for i, (x, y, z) in enumerate(((-3.7, 3.3, 1.55), (-3.7, 6.2, 2.4), (3.72, 6.5, 1.52), (3.7, 7.7, 2.7), (-2.6, d - .3, 2.42), (2.3, d - .3, 1.52), (.4, d - .3, 3.1))): r.add(ring_of(4, .10, 100 + i, .05, .15), (x, y, z))
    r.candle((-3.62, 4.0, .56), .12, 1.0, 4, 8); r.candle((1.02, 2.02, .56), .13, 1.4, 4.5, 9); r.add(lantern(), (-1.6, 3.0, h - .2)); r.lamp((-1.6, 3.0, h - .62), (1, .6, .28), 5.5, 8, fire=True, halo=.12); r.add(lantern(), (.6, 7.0, h - .2)); r.lamp((.6, 7.0, h - .62), (1, .6, .28), 5.5, 8, fire=True, halo=.12)
    for p in ((-3.5, 3.3, 1.7), (3.5, 6.6, 1.7), (-2.6, 9.0, 2.6), (3.3, 7.7, 2.9), (-3.4, 6.2, 2.6)): r.lamp(p, (.42, 1, .30), .5, 2.6)
    n = r.kid('flying-book', openbook(.4, .28), (-1.35, 5.9, 2.35), rot(18, 0, 30), swing=dict(axis='z', amp=.10, period=5.3)); r.add(G(('iron', rod((-1.35, 5.9, 2.4), (-1.35, 5.9, h), .0025, 4)))); r.webs(6); r.shopwindow(1.7, 1.4)
    r.fill = [.055, .060, .040]; r.haze = .45; r.lamp((-2.9, 6.6, 2.6), (1, .66, .36), 4.5, 7); r.lamp((1.6, 8.0, 2.9), (1, .66, .36), 4.5, 7); r.lamp((-2.9, 3.6, 2.6), (1, .66, .36), 3.5, 6); spot(r, (.4, 3.6, 4.1), (.3, 5.2, 0), .95, (1, .72, .42), 26, 13); return r


# ---------- the clock mender ----------
def _faces():
    im = Image.new('RGB', (1024, 1024), (90, 70, 40)); d = ImageDraw.Draw(im); R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    for k, (bg, ink, f, roman) in enumerate((((226, 214, 184), (28, 22, 18), IM, 1), ((190, 150, 78), (30, 20, 12), IM, 1), ((236, 232, 216), (16, 18, 30), CAB, 0), ((34, 32, 36), (206, 176, 104), UNI, 1))):
        cx, cy = 256 + 512 * (k % 2), 256 + 512 * (k // 2); d.rectangle([cx - 256, cy - 256, cx + 255, cy + 255], bg); q = surfaces.font(f, 50 if roman else 62)
        for e in (244, 236, 176): d.ellipse([cx - e, cy - e, cx + e, cy + e], None, ink, 3)
        for m in range(60): a = m * TAU / 60; b = 244; c = 228 if m % 5 else 214; d.line([cx + np.sin(a) * b, cy - np.cos(a) * b, cx + np.sin(a) * c, cy - np.cos(a) * c], ink, 6 if m % 5 == 0 else 2)
        for i in range(12):
            a = i * TAU / 12; t = Image.new('L', (170, 80), 0); ImageDraw.Draw(t).text((85, 40), R[i] if roman else str(i or 12), 255, q, 'mm'); t = t.rotate(-np.degrees(a) if roman else 0, expand=True, resample=Image.BICUBIC); im.paste(ink, (int(cx + np.sin(a) * 196 - t.size[0] / 2), int(cy - np.cos(a) * 196 - t.size[1] / 2)), t)
        d.text((cx, cy - 82), 'NEWENT', ink, surfaces.font(IM, 30), 'mm'); d.ellipse([cx - 60, cy - 30, cx + 60, cy + 90] if k == 3 else [cx - 9, cy - 9, cx + 9, cy + 9], None if k == 3 else ink, ink, 2)
    w = N(9, 9, 400, 5, .6); c = smix(np.asarray(im, np.float32) / 255 * (.84 + .22 * w)[..., None], (.36, .28, .17), st(.55, .85, w) * .6); return u8(c), None, orm(.4)
surface('faces', _faces, 1.)
def hands(r, hh, mm, col=(.03, .025, .02)):
    a, b = -(hh % 12 + mm / 60) * 30, -mm * 6; f = lambda l, w: board([(-w * .5, -l * .18), (w * .5, -l * .18), (w * .35, l * .50), (w * 1.5, l * .62), (w * .3, l * .74), (0, l), (-w * .3, l * .74), (-w * 1.5, l * .62), (-w * .35, l * .50)], .004, .001)
    return G(('flat', f(r * .56, r * .055).at((0, -.010, 0), rot(0, -a, 0)), f(r * .86, r * .040).at((0, -.016, 0), rot(0, -b, 0)), lathe([(r * .05, 0), (r * .04, .010), (0, .012)], 10).at((0, -.012, 0), rot(90, 0, 0))), ).at() if col is None else G(('flat', *[m.tint(col) for m in (f(r * .56, r * .055).at((0, -.010, 0), rot(0, -a, 0)), f(r * .86, r * .040).at((0, -.016, 0), rot(0, -b, 0)), lathe([(r * .05, 0), (r * .04, .010), (0, .012)], 10).at((0, -.012, 0), rot(90, 0, 0)))]))
def face(r, k, hh, mm, n=28):
    """A dial of radius r in the plane y = 0, facing -y."""
    a = np.linspace(0, TAU, n + 1); u, v = .25 + .5 * (k % 2), .75 - .5 * (k // 2); P = np.stack([np.stack([np.cos(a) * q * r, a * 0, np.sin(a) * q * r], 1) for q in (0, 1)]); U = np.stack([np.stack([u + np.cos(a) * q * .239, v + np.sin(a) * q * .239], 1) for q in (0, 1)]); return G(('faces', fix(grid(P, uv=U), (0, -1, 0)))) + hands(r, hh, mm, (.6, .42, .14) if k == 3 else (.03, .025, .02))
def bezel(r, t=.03, mat='brass', deep=.05): return G((mat, lathe([(r * .97, 0), (r * .98, deep * .7), (r + t * .4, deep), (r + t, deep * .5), (r + t, -deep), (r * .9, -deep)], 40).at(R=rot(90, 0, 0))))
def pendulum(l, r=.055): return G(('brass', lathe([(0, -.014), (r * .7, -.010), (r, 0), (r * .7, .010), (0, .014)], 24).at((0, 0, -l), rot(90, 0, 0)), box(.012, .004, l, .001).at((0, 0, -l / 2))))
_t = np.linspace(0, 1, 9); SWAN = [(-.25, 0), (.25, 0)] + [(.25 - .20 * t, .03 + .15 * t * t * (3 - 2 * t)) for t in _t] + [(.045, .11), (.03, .07), (-.03, .07), (-.045, .11)] + [(-.05 - .20 * t, .18 - .15 * t * t * (3 - 2 * t)) for t in _t]
def longcase(k, hh, mm, h=2.15, mat='oak'):
    g = G((mat, boxat(0, 0, 0, .50, .28, .10, .012), boxat(0, 0, .10, .46, .25, .48, .008), boxat(0, 0, .58, .52, .29, .035, .012), *[boxat(s * .155, 0, .61, .05, .22, .92, .006) for s in (-1, 1)], boxat(0, .10, .61, .30, .02, .92, 0), boxat(0, -.09, .61, .28, .03, .06), boxat(0, -.09, 1.47, .28, .03, .06), boxat(0, 0, 1.53, .50, .28, .035, .012), boxat(0, .02, 1.565, .46, .22, .50, .006), boxat(0, 0, 2.05, .54, .30, .04, .014), board(SWAN, .04).at((0, -.10, 2.08)), box(.20, .012, .34, .02).at((0, -.128, .33)))); g.add('jar', card(.26, .80).at((0, -.095, .67))); g += face(.185, k, hh, mm).at((0, -.095, 1.82)); g += bezel(.185, .018, 'brass', .018).at((0, -.095, 1.82)); g.add('brass', *[lathe([(.018, 0), (.025, .015), (.02, .04), (.006, .06), (0, .09)], 10).at((x, -.10, 2.09 + z)) for x, z in ((-.22, .02), (.22, .02), (0, .17))]); return g.at(k=(1, 1, h / 2.15))
def wallclock(k, r, hh, mm, kind=0):
    g = face(r, k, hh, mm).at((0, -.07, 0)) + bezel(r, .035, 'oak' if kind else 'brass', .055).at((0, -.05, 0))
    if kind == 1: g.add('oak', board([(-r * .55, -r * 2.5), (r * .55, -r * 2.5), (r * .75, -r * .5), (-r * .75, -r * .5)], .07).at((0, -.035, 0)), board([(-r * .9, r * .8), (r * .9, r * .8), (0, r * 1.75)], .06).at((0, -.03, 0))); g.add('jar', card(r * .7, r * 1.2).at((0, -.073, -r * 2.25)))
    if kind == 2:  # a cuckoo clock, with its little door open
        g.add('oak', board([(-r * 1.4, -r * 1.7), (r * 1.4, -r * 1.7), (r * 1.4, r * 1.3), (-r * 1.4, r * 1.3)], .14).at((0, .02, 0)), *[box(.02, .26, r * 2.4, .005).at((s * r * .85, -.02, r * 1.75), rot(0, s * -52, 0)) for s in (-1, 1)], *[box(.02, .02, r * .5).at((s * r * .3, -.07, r * 1.55), rot(0, 0, s * 60)) for s in (-1, 1)]); g.add('dark', boxat(0, -.055, r * 1.32, r * .5, .01, r * .5)); g.add('paint-blue', ball(.022, 9, (1, 1.5, 1)).at((0, -.12, r * 1.55))); g.add('iron', *[rod((s * r * .5, -.02, -r * 1.7), (s * r * .5, -.02, -r * (4.4 + s * .8)), .0025, 4) for s in (-1, 1)], *[lathe([(0, -.05), (.018, -.04), (.022, 0), (.014, .045), (0, .06)], 9, True).at((s * r * .5, -.02, -r * (4.4 + s * .8))) for s in (-1, 1)])
    return g
def gear(r, n, t=.03, hub=.12, spokes=5, mat='brass'):
    a = np.arange(n) * TAU / n; k = TAU / n; o = np.concatenate([[(np.cos(q + e * k) * rr, np.sin(q + e * k) * rr) for e, rr in ((0, r * .90), (.22, r * .91), (.36, r), (.60, r), (.74, r * .91))] for q in a]); holes = []
    for i in range(spokes):
        b = np.linspace(i * TAU / spokes + .17, (i + 1) * TAU / spokes - .17, 7); c = np.linspace((i + 1) * TAU / spokes - .45, i * TAU / spokes + .45, 3); holes.append([(np.cos(q) * r * .76, np.sin(q) * r * .76) for q in b] + [(np.cos(q) * r * .26, np.sin(q) * r * .26) for q in c])
    return G((mat, board(o, t, .002, holes=holes)), ('steel', lathe([(r * hub * .6, -t * 1.6), (r * hub, -t * .8), (r * hub, t * .8), (r * hub * .6, t * 1.6), (0, t * 1.6)], 14).at(R=rot(90, 0, 0)), lathe([(0, -t * 1.6), (r * hub * .6, -t * 1.6)], 14).at(R=rot(90, 0, 0))))
def shop_clocks():
    r = room('clocks', 21); w, d, h = r.w, r.d, r.h; r.floor('boards', .15, .9).walls('paper-red', 'oak').ceiling('plaster', .55, 1.4); q = r.q; T = lambda: (11, int(q.integers(55, 60)))
    # the great movement, filling the back wall: iron frame, wheels that turn a tooth a second, a pendulum taller than a person
    Y = d - .55; r.add(G(('ebony', *[beam((x, Y + y, 0), (x, Y + y, 3.0), .09, .06, bev=.01) for x in (-1.75, 1.75) for y in (-.22, .32)], *[beam((-1.85, Y + y, z), (1.85, Y + y, z), .06, .10, bev=.01) for y in (-.22, .32) for z in (.22, 1.62, 2.95)]), ('steel', *[rod((x, Y - .30, z), (x, Y + .40, z), .022, 10) for x, z in ((-.95, 1.62 + .62), (.02, 2.26), (.86, 2.10), (-1.25, .98), (1.18, .95))]), ('brass', *[box(.2, .02, .12, .01).at((x, Y - .26, z)) for x in (-1.75, 1.75) for z in (.22, 1.62, 2.95)])), (0, 0, 0)); r.block(0, Y, 3.7, 1.0, 3)
    for i, (x, z, R, n, s, o) in enumerate(((-.95, 2.24, .62, 48, 1, 0), (.02, 2.26, .37, 28, -1, .0), (.86, 2.10, .50, 38, 1, 0), (-1.25, .98, .54, 42, -1, .14), (1.18, .95, .44, 34, -1, .14))): r.kid(f'gear-{i}', gear(R, n, .045), (x, Y - .10 + o, z), turn=dict(axis='z', speed=s * TAU / n, step=True))
    r.kid('great-pendulum', pendulum(1.75, .20), (.02, Y - .34, 2.26), swing=dict(axis='z', amp=.20, period=2)); r.add(face(.46, 0, 11, 57, 48).at((0, 0, 0)) + bezel(.46, .06), (.02, Y - .46, 2.98)); r.add(G(('iron', rod((-.95, Y + .02, 1.62), (-.95, Y + .02, .75), .006, 5), rod((1.18, Y + .02, .9), (1.18, Y + .02, .5), .006, 5), lathe([(0, 0), (.09, 0), (.09, .34), (.02, .37), (0, .38)], 16).at((-.95, Y + .02, .40)))))
    # longcase clocks shoulder to shoulder, none of them quite agreeing
    for i, y in enumerate((2.2, 2.95, 3.75, 4.5, 5.3, 6.1)): hh = float(q.uniform(1.98, 2.35)); r.add(longcase(i % 4, *T(), hh, 'ebony' if i % 3 == 1 else 'oak'), (-w / 2 + .16, y, 0), 90, solid=(.52, .3), tall=2.2); r.kid(f'long-{i}', pendulum(.62, .062), (-w / 2 + .17, y, 1.36 * hh / 2.15), rot(0, 0, 90), swing=dict(axis='x', amp=.09, period=2, at=i * .9))
    spots = []
    for i in range(60):
        R = float(q.uniform(.085, .22)); y, z = q.uniform(2.4, 7.4), q.uniform(1.45, 3.2)
        if all(np.hypot(y - a, z - b) > R + c + .16 for a, b, c in spots): spots.append((y, z, R))
    for i, (y, z, R) in enumerate(spots): kind = 0 if z < 1.7 else int(q.integers(0, 3)); R = min(R, .13) if kind else R; r.add(wallclock(i % 4, R, *T(), kind), (w / 2, y, z), -90)
    for i, (x, z, R, k) in enumerate(((-2.6, 2.5, .24, 0), (-2.9, 1.75, .14, 0), (2.75, 2.45, .20, 1), (3.2, 1.55, .13, 0))): r.add(wallclock(i, R, *T(), k), (x, d, z))
    for i, (x, z, R) in enumerate(((-2.9, 2.6, .20), (-1.9, 2.75, .26), (-.9, 2.6, .17), (-2.4, 3.3, .14), (2.9, 2.5, .22), (-.2, 2.9, .13))): r.add(wallclock(i, R, *T(), 0), (x, 0, z), 180)
    # the bench, with a clock in pieces on it
    b = (w / 2 - .42, 4.4, 0); r.add(table(2.6, .75, .82, n=4, seed=3), b, -90, solid=(2.6, .75), tall=.85); r.add(drawers(.5, .5, 1, 4, .55, seed=5), (w / 2 - .4, 3.45, .10), -90); Z = .82; x = b[0]
    for i in range(13): R = float(q.uniform(.02, .085)); r.add(gear(R, int(R * 240) + 9, .006, spokes=4).at(R=rot(90, 0, 0)), (x + q.uniform(-.28, .2), 4.4 + q.uniform(-1.1, 1.0), Z + .006 + i * .0004), q.uniform(0, 90))
    r.add(face(.15, 2, 3, 0) + bezel(.15, .02), (x + .12, 5.2, Z + .18), -68); r.add(G(('oak', *[lathe([(0, 0), (.012, 0), (.015, .05), (.009, .08), (0, .085)], 9).at((0, i * .05, 0), rot(0, 90, 0)).at((0, 0, .015)) for i in range(5)]), ('steel', *[rod((.08, i * .05, .015), (.16 + .01 * i, i * .05, .006), .003, 5) for i in range(5)])), (x - .25, 3.7, Z), 8); r.add(G(('brass', lathe([(.025, 0), (.032, .03), (.028, .034), (.02, .004)], 16)), ('jar', disc(.027, 14, .02))), (x - .2, 4.9, Z)); r.add(stick(.16), (x + .1, 4.05, Z)); r.candle((x + .1, 4.05, Z + .16), .12, 2.2, 6, 3); r.add(stool(.6), (x - .85, 4.4, 0), solid=(.34, .34), tall=.6)
    # a glass case of watches in the middle
    c = (.3, 3.9, 0); r.add(counter(1.9, .7, .82, seed=8), c, solid=(2.0, .8), tall=1.12); r.add(G(('jar', boxat(0, 0, 0, 1.8, .62, .24, 0)), ('brass', *[rod((sx * .9, sy * .31, 0), (sx * .9, sy * .31, .24), .007, 6) for sx in (-1, 1) for sy in (-1, 1)], *[rod((-.9, sy * .31, .24), (.9, sy * .31, .24), .007, 6) for sy in (-1, 1)], *[rod((sx * .9, -.31, .24), (sx * .9, .31, .24), .007, 6) for sx in (-1, 1)]), ('velvet', boxat(0, 0, .0, 1.76, .58, .02, .004))), (c[0], c[1], .85))
    for i in range(24): p = (c[0] - .78 + (i % 8) * .22, c[1] - .18 + (i // 8) * .18, .876); r.add((face(.032, i % 4, *T(), 14) + bezel(.032, .006, 'silver' if i % 3 else 'brass', .008)).at(R=rot(-90, 0, 0)) + G(('brass', tube([(0, .036, .004), (.02, .06, .003), (-.01, .085, .003), (.03, .10, .003)], .0016, 4))), p, q.uniform(-20, 20))
    does(r, (c[0], c[1], 1.0), .55, 'Listen to the watches', 'Forty watches, all ticking. Then, for one second, none of them.', sound='tick'); r.add(lantern(), (.3, 3.6, h - .2)); r.lamp((.3, 3.6, h - .62), (1, .62, .3), 7, 9, fire=True, halo=.12); r.add(lantern(), (-1.6, 6.2, h - .2)); r.lamp((-1.6, 6.2, h - .62), (1, .62, .3), 5, 8, fire=True, halo=.1); r.lamp((0, Y - .9, .7), (1, .5, .2), 3, 6); r.lamp((2.6, 6.8, 2.4), (1, .6, .3), 3, 6); r.lamp((-2.2, 1.4, 2.4), (1, .6, .3), 2.4, 6)
    r.webs(5); r.shopwindow(-1.7, 1.5); r.fill = [.060, .042, .032]; r.haze = .32; spot(r, (.6, 3.0, 3.7), (.0, 7.6, 1.4), .75, (1, .70, .40), 34, 13); return r


# ---------- the butcher ----------
def sausage(n, r=.022, l=.13, seed=0, sag=.35):
    q = rng(seed); g = G(); W = n * l * .72; pts = [np.array([(t - .5) * W, 0, -sag * (1 - (2 * t - 1) ** 2)]) for t in np.linspace(0, 1, n + 1)]
    for a, b in zip(pts[:-1], pts[1:]): m = (a + b) / 2 + [0, q.normal(0, .004), -.012]; g.add('meat', tube([a, a * .8 + b * .2 + [0, 0, -.007], m, a * .2 + b * .8 + [0, 0, -.007], b], [.004, r * .9, r, r * .9, .004], 9).tint([q.uniform(.75, 1.15)] * 3))
    return g
def ham(k=1.): return G(('meat', lathe([(0, 0), (.06, .01), (.11, .08), (.125, .18), (.09, .30), (.045, .40), (.03, .46), (0, .47)], 18, True).at(k=(k, k * .8, k))), ('linen', lathe([(.034, .455), (.042, .49), (.022, .52), (.03, .55), (0, .55)], 12).at(k=(k, k, k))))
def hook(l=.16): return G(('steel', tube([(0, 0, 0), (0, .0, -l * .45), (0, -.02, -l * .75), (0, -.045, -l * .9), (0, -.07, -l * .72), (0, -.068, -l * .6)], [.006, .006, .006, .006, .005, .002], 7), tube([(0, 0, 0), (0, .02, .018), (0, .03, -.005)], .006, 6)))
def cleaver(): return G(('steel', board([(0, 0), (.20, .0), (.205, .09), (.03, .105), (0, .085)], .005, .002, holes=[[(.17, .072), (.185, .072), (.185, .085), (.17, .085)]])), ('oak', tube([(-.13, 0, .055), (-.06, 0, .058), (0, 0, .05)], [.014, .012, .013], 9)))
def knife(l=.24): return G(('steel', board([(0, 0), (l * .8, .004), (l, .026), (l * .7, .034), (0, .034)], .003, .001)), ('ebony', box(.11, .018, .026, .006).at((-.055, 0, .017))))
def shop_butcher():
    r = room('butcher', 31); w, d, h = r.w, r.d, r.h; r.floor('flags', None, .95).walls('tiles').ceiling('plaster-dark', .9, 1.5, (.15, .17), wood='boards'); q = r.q; sd = carving('side'); pig = carving('pig')
    r.node.add('paint-maroon', *[boxat(0, 0, 0, L_, .012, .11, .003).at(R=rot(0, 0, a)).at(p) for L_, a, p in ((w, 0, (0, d - .004, 1.95)), (d, 90, (-w / 2 + .004, d / 2, 1.95)), (d, -90, (w / 2 - .004, d / 2, 1.95)))])
    # rails, and what hangs from them
    for x in (-2.75, -1.15, 1.5): r.node.add('steel', rod((x, 2.4, 2.62), (x, d - .3, 2.62), .024, 10), *[rod((x, y, 2.62), (x, y, h - .1), .012, 7) for y in (2.7, 4.4, 6.0, 7.7)])
    sides = [(-2.75, 3.4, 20), (-2.75, 4.35, -8), (-2.75, 5.3, 12), (-2.75, 6.3, 0), (-1.15, 6.9, 170), (-1.15, 5.9, -14)]
    for i, (x, y, a) in enumerate(sides): g = sd.at(k=(1 if i % 2 else -1, 1, 1)) + hook(.2).at((0, .03, 2.06)); r.kid(f'side-{i}', g.at((0, 0, -2.06 - .0)), (x, y, 2.60), rot(0, 0, a + 90), swing=dict(axis='x', amp=.012 + .01 * (i == 5) * 3, period=4.1 + i * .37, at=i * 1.3)); r.block(x, y, .5, .5, 2.4)
    for i, (y, k) in enumerate(((3.0, 1.), (3.5, .85), (4.1, 1.1), (4.6, .9), (5.2, 1.))): r.add(hook().at((0, 0, 0)) + ham(k).at(R=rot(180, 0, 0)).at((0, -.04, -.14 + .02)).at((0, 0, .02)), (1.5, y, 2.60), 90)
    for i, y in enumerate((5.9, 6.5)): r.add(sausage(9, seed=i, sag=.55), (1.5, y + .2, 2.55), 90)
    # the counter, marble topped, with the day's meat gone off on it
    X = 1.35; r.add(counter(3.0, .75, .92, 'paint-cream', 'tiles', seed=3), (X, 3.25, 0), 0, solid=(3.1, .85), tall=1.0); Z = .95; r.add(pig, (X + .95, 3.2, Z), 12); r.add(G(('steel', lathe([(0, .004), (.22, .004), (.25, .02), (.255, .018), (.225, 0), (0, 0)], 30).at(k=(1.2, .8, 1)))), (X + .95, 3.2, Z))
    does(r, (X + .95, 3.1, Z + .18), .3, 'Look the pig in the eye', 'It is a perfectly ordinary pig. It reminds you of someone by the lake.')
    r.add(G(('steel', lathe([(0, .004), (.26, .004), (.29, .02), (.295, .018), (.265, 0), (0, 0)], 30).at(k=(1.2, .7, 1)))) + many([G(('meat', board([(np.cos(a) * .10 * (1 + .25 * np.sin(a * 2 + i)), np.sin(a) * .07) for a in np.linspace(0, TAU, 15)[:-1]], .022, .006).at(R=rot(86, 0, 0)))).at((-.22 + i * .1, 0, .025 + i * .004), rot(0, -16, q.uniform(-20, 20))) for i in range(5)]), (X - .1, 3.2, Z)); r.add(sausage(7, seed=9, sag=.0).at(k=(.6, 1, 1)), (X - .1, 2.98, Z + .036))
    g = G(('paint-green', boxat(0, 0, 0, .30, .24, .10, .02), boxat(0, .05, .10, .10, .06, .28, .01)), ('brass', lathe([(0, .0), (.13, .0), (.155, .02), (.16, .018), (.135, -.004), (0, -.004)], 24).at((0, -.02, .42)))) + face(.10, 2, 6, 0).at((0, -.03, .28)) + bezel(.10, .012, 'brass', .02).at((0, -.02, .28)); r.add(g, (X - 1.05, 3.3, Z), 0)
    # the block, worn hollow
    B = (-.3, 5.0, 0); top = sheet(lambda u, v: np.stack([(u - .5) * .8, (v - .5) * .7, .80 - .055 * np.exp(-(((u - .55) / .25) ** 2 + ((v - .45) / .28) ** 2))], -1), 16, 14); r.add(G(('limed', fix(top, (0, 0, 1)), boxat(0, 0, .42, .798, .698, .34, .012), boxat(0, 0, .735, .80, .70, .065, 0).at(k=(1, 1, 1))), ('oak', *legs(.8, .7, .44, .10, False, .02)), ('steel', *[boxat(0, 0, z, .81, .71, .03, .002) for z in (.48, .68)])), B, 0, solid=(.8, .7), tall=.85); r.add(cleaver().at((-.03, 0, 0)).at(R=rot(0, 78, 0)).at((0, 0, .02)), (B[0] + .1, B[1], .93), 25); r.add(ham(.8).at(R=rot(90, 0, 0)).at((0, .2, .08)), (B[0] - .2, B[1] - .05, .77), 40); r.lamp((B[0], B[1] - .2, 2.0), (1, .42, .22), 2.2, 5)
    # knives, saws, aprons; a rack at the back; the cash box
    r.add(G(('oak', boxat(0, -.02, 0, 1.5, .03, .09))) + many([(knife(.18 + .02 * (i % 4)) if i % 3 else cleaver()).at(R=rot(0, 90, 0)).at((-.62 + i * .155, -.05, .03)) for i in range(9)]), (.7, d, 1.55)); r.add(G(('steel', board([(0, 0), (.5, .02), (.5, .06), (0, .09)], .003, .0005), tube([(0, 0, .08), (.02, 0, .18), (.45, 0, .16), (.5, 0, .05)], .007, 6)), ('oak', box(.12, .025, .07, .012).at((-.05, 0, .05)))), (1.9, d - .03, 1.5))
    r.add(table(2.2, .7, .85, 'limed', 5, False), (1.9, d - .42, 0), 0, solid=(2.2, .7), tall=.9); r.add(pig.at(k=(-1, 1, 1)), (1.3, d - .4, .85), -20); [r.add(ham(.75 + .1 * i).at(R=rot(90, 0, 0)).at((0, .2, .1)), (1.9 + .28 * i, d - .45, .85), 160 + 15 * i) for i in range(3)]; r.add(G(('steel', lathe([(0, 0), (.15, 0), (.19, .28), (.195, .28), (.155, 0)], 22).both())), (-.6, d - .5, 0), solid=(.4, .4), tall=.3); r.add(G(('steel', lathe([(0, 0), (.15, 0), (.19, .28), (.195, .28), (.155, 0)], 22).both()), ('liquid', disc(.18, 20, .20).tint((.10, .004, .004)))), (-3.2, 2.0, 0), solid=(.4, .4), tall=.3)
    for i in range(2): r.add(G(('linen', sheet(lambda u, v: np.stack([(u - .5) * (.28 + .34 * np.clip((1 - v) * 1.7, 0, 1)), -.03 - .035 * (1 + np.sin(u * 11 + i + v * 2)) * (1 - v * .7), v * 1.05], -1), 16, 14)), ('paint-maroon', )), (w / 2, 5.0 + i * .75, .85), -90)
    drain = G(('iron', lathe([(.0, .006), (.12, .006), (.14, .003)], 20), *[box(.2, .012, .008, 0).at((0, y, .010)) for y in (-.06, -.02, .02, .06)])); r.add(drain, (-1.95, 4.9, 0)); 
    for i in range(420): x, y = r.q.normal(-.2, 1.5), r.q.uniform(1.4, 8.0); a = q.uniform(0, TAU); (abs(x) < 3.5) and r.node.add('straw', card(.06, .010).at(R=rot(-90, 0, np.degrees(a))).at((x, y, .004 + i * 1e-5)))
    for i, (x, y) in enumerate(((-2.75, 3.4), (-2.75, 5.3), (-1.15, 5.9), (-.25, 4.75), (-1.9, 4.9), (-1.15, 6.9))): a = np.linspace(0, TAU, 30)[:-1]; R = .22 * (1 + .35 * np.sin(a * 3 + i) + .2 * np.sin(a * 7 + i * 2)); o = np.stack([np.cos(a) * R, np.sin(a) * R, a * 0], 1); r.node.add('liquid', M(np.r_[[[0, 0, 0]], o] + [x, y, .0035], np.tile([0, 0, 1.], (30, 1)), np.zeros((30, 2)), [[0, 1 + j, 1 + (j + 1) % 29] for j in range(29)], (.022, .001, .001)))
    r.add(lantern(), (X, 2.9, h - .17)); r.lamp((X, 2.9, h - .58), (1, .50, .26), 7, 8, fire=True, halo=.12); r.add(lantern(), (-1.95, 6.6, h - .17)); r.lamp((-1.95, 6.6, h - .58), (1, .22, .12), 9, 9, fire=True, halo=.16); r.lamp((-3.2, 3.0, 1.4), (1, .16, .10), 2.5, 6); r.lamp((1.9, d - 1.0, 2.2), (1, .45, .24), 4, 7); r.candle((X - .7, 3.4, Z), .12, 1.4, 5, 6)
    r.webs(3); r.shopwindow(-1.4, 1.5); r.fill = [.075, .048, .044]; r.haze = .30; spot(r, (-.2, 4.0, 3.1), (-2.5, 5.0, .6), .85, (1, .42, .28), 26, 11); return r


# ---------- the apothecary ----------
_L = [(k, [k], '#e6d9b4', '#241a12', IM) for k in ('ARSENIC', 'LEECHES', 'MOONWORT', 'HENBANE', 'BAT WING', 'NIGHTSHADE', 'EYE BRIGHT', 'LAKE MUD', 'FOG', 'TEARS', 'SALTS', 'MUMMIA', 'NEWT', 'GOOSE FAT', 'ONION', 'SLEEP')] + [(k, k.split('|'), '#2a2018', '#d8b868', IM) for k in ('RHUBARB', 'SENNA', 'ORRIS', 'MYRRH', 'CLOVES', 'SULPHUR', 'POPPY', 'WORMWOOD', 'MOSS', 'ASHES', 'TEETH', 'HAIR', 'RUE', 'YARROW', 'POISON', 'DO NOT|OPEN')]
AT = lettering('labels', _L); PALE = [AT[k] for k, *_ in _L[:16]]; DARK = [AT[k] for k, *_ in _L[16:]]
def herbs(seed, l=.5):
    q = rng(seed); g = G(('hessian', tube([(0, 0, .02), (0, 0, -.05)], .02, 7))); c = [(.16, .19, .09), (.24, .21, .12), (.28, .20, .24), (.13, .16, .10)][q.integers(4)]
    for i in range(22):
        a = q.uniform(0, TAU); s = q.uniform(.05, .17); L_ = l * q.uniform(.65, 1.); p = [(0, 0, 0), (np.cos(a) * s * .35, np.sin(a) * s * .35, -L_ * .45), (np.cos(a) * s, np.sin(a) * s, -L_)]; g.add('flat', tube(p, .0022, 4).tint(np.array(c) * .6))
        for t in np.linspace(.35, 1, 7): b = np.array(p[1]) * (2 * t * (1 - t)) + np.array(p[2]) * t * t; b[2] = -L_ * t; e = q.uniform(0, 360); g.add('linen', sheet(lambda u, v: np.stack([(u - .5) * .024 * np.sin(v * np.pi + .2), .012 * v * v, -v * .055], -1), 1, 2).at(R=rot(q.uniform(-50, -10), 0, e)).at(b).tint(np.array(c) * q.uniform(.7, 1.5)))
    return g
def carboy(r, h, col): return G(('jar', lathe([(0, 0), (r * .9, 0), (r, h * .08), (r, h * .42), (r * .75, h * .58), (r * .22, h * .70), (r * .20, h * .90), (r * .28, h * .92)], 26, True)), ('liquid', lathe([(0, .006), (r * .87, .006), (r * .96, h * .09), (r * .96, h * .42), (r * .72, h * .56), (0, h * .56)], 22, True).tint(col)), ('glow', lathe([(0, h * .03), (r * .6, h * .05), (r * .72, h * .10), (r * .72, h * .38), (r * .5, h * .47), (0, h * .50)], 22, True).tint(np.array(col) * .018)), ('jar', lathe([(r * .15, h * .90), (r * .26, h * .97), (r * .05, h * 1.12), (0, h * 1.15)], 16, True)))
def scales():
    g = G(('brass', lathe([(0, 0), (.11, 0), (.12, .012), (.03, .03), (.012, .06), (.016, .24), (.010, .30), (.02, .43), (0, .47)], 20), tube([(-.24, 0, .42), (-.12, 0, .445), (0, 0, .43), (.12, 0, .425), (.24, 0, .39)], [.004, .007, .009, .007, .004], 7)))
    for x, z in ((-.24, .42), (.24, .39)): g.add('brass', *[rod((x, 0, z), (x + np.cos(a) * .07, np.sin(a) * .07, z - .24), .0014, 4) for a in np.arange(3) * TAU / 3 + .5], lathe([(0, -.022), (.05, -.014), (.078, .004), (.08, .004), (.052, -.018), (0, -.026)], 20, True).both().at((x, 0, z - .245)))
    return g
def mortar(k=1.): return G(('flat', lathe([(0, 0), (.07, 0), (.075, .015), (.05, .035), (.06, .06), (.10, .13), (.11, .165), (.10, .167), (.085, .13), (.04, .06), (0, .055)], 26).tint((.62, .60, .55)), tube([(.02, 0, .07), (.09, .02, .20), (.12, .03, .26)], [.026, .013, .018], 10).tint((.70, .68, .62)))).at(k=(k,) * 3)
def shop_apothecary():
    r = room('apothecary', 41); w, d, h = r.w, r.d, r.h; r.floor('boards', .18, .85).walls('plaster-green', 'oak', .95).ceiling('plaster-green', .7, 1.2); q = r.q; sk = carving('skull')
    # drawers below, jars above, all along the back and down one side
    def dresser(L_, p, a, seed):
        g = drawers(L_, .92, round(L_ / .30), 4, .42, tags=('labels', DARK), seed=seed, ajar=.08); g.add('oak', boxat(0, -.01, .92, L_ + .04, .48, .04, .012)); ys = [0, .36, .72, 1.08, 1.44]; g += shelves(L_, 2.0, .26, [y + .03 for y in ys], bays=round(L_ / 1.2), seed=seed + 1).at((0, .08, .96))
        for j, y in enumerate(ys):
            x = -L_ / 2 + .10
            while x < L_ / 2 - .10:
                R = q.uniform(.038, .068); H = q.uniform(.15, .27); x += R; k = q.random(); c = np.array([(.30, .22, .08), (.08, .16, .07), (.45, .34, .20), (.35, .05, .04), (.10, .13, .26), (.55, .50, .38)][q.integers(6)]) * q.uniform(.6, 1.2); z = .99 + y
                if k < .06 and j < 3: g += sk.at((x + .05, .06, z + .005), rot(0, 0, q.uniform(-25, 25))); x += .17; continue
                if k < .60: g += (jar(R, H, ('linen' if k < .3 else 'liquid', c), 'brass' if k < .4 else 'oak', q.uniform(.4, .85)) + (label('labels', PALE[q.integers(16)], R * 1.35, R * .7).at((0, -R - .001, H * .32)) if j < 3 else G())).at((x, .05, z))
                elif k < .92: g += bottle(R * .8, H, c * .9, 0).at((x, .05, z))
                x += R + .02
        r.add(g, p, a, solid=(L_, .5), tall=2.9)
    dresser(6.6, (.0, d - .24, 0), 0, 1); dresser(3.6, (w / 2 - .24, 5.2, 0), -90, 30)
    # the counter, with the great coloured carboys glowing
    r.add(counter(3.0, .68, .98, seed=4), (-.25, 5.0, 0), solid=(3.1, .78), tall=1.05); Z = 1.0; r.add(scales(), (-.35, 5.0, Z), 8); r.add(mortar(), (.35, 5.05, Z), 30); r.add(openbook(.42, .3), (.85, 4.95, Z), -10); r.add(sk, (-1.0, 5.0, Z), 12); r.candle((-1.35, 5.1, Z), .15, 2.0, 6, 3); r.candle((1.2, 5.15, Z), .10, 1.4, 5, 5); r.add(jar(.10, .26, G(('liquid', lathe([(0, .008), (.09, .008), (.093, .02), (.093, .19), (0, .19)], 18).tint((.16, .22, .13))), ('leather-black', *[tube([(np.cos(a) * .078, np.sin(a) * .078, z), (np.cos(a + .25) * .082, np.sin(a + .25) * .082, z + .025), (np.cos(a + .5) * .080, np.sin(a + .5) * .080, z + .03)], [.003, .008, .004], 6) for a, z in zip(rng(3).uniform(0, TAU, 9), rng(4).uniform(.03, .14, 9))])), None) + label('labels', AT['LEECHES'], .13, .06).at((0, -.101, .08)), (.0, 4.88, Z))
    does(r, (.0, 4.88, Z + .13), .16, 'Tap on the leech jar', 'They all turn to face you. They have no faces.')
    r.add(shelves(2.4, .95, .42, (.05, .92), back=False, crown=False, seed=9), (-w / 2 + .24, 3.0, 0), 90, solid=(2.4, .45), tall=1.6)
    for i, (y, R, H, c) in enumerate(((2.2, .15, .62, (.9, .10, .05)), (3.0, .18, .74, (.10, .85, .30)), (3.8, .15, .62, (.12, .35, .95)))): r.add(carboy(R, H, c), (-w / 2 + .26, y, .92)); r.lamp((-w / 2 + .55, y, 1.25), c, 2.6, 4.6, halo=.05)
    for i, (y, R, H) in enumerate(((2.15, .12, .3), (2.55, .10, .34), (3.0, .14, .4), (3.5, .11, .3), (3.9, .13, .36))): r.add(jar(R, H, ('linen', (.35, .28, .16)), 'oak', .8), (-w / 2 + .24, y, .05))
    for i in range(16): x, y = q.uniform(-2.9, 2.6), 2.0 + 1.2 * (i % 4) + q.uniform(-.2, .2); r.add(herbs(i, q.uniform(.4, .65)), (x, 1.2 * (round(y / 1.2)) + .0 - .02, h - .2))
    # a stuffed crocodile, as every proper apothecary had
    t = np.linspace(0, 1, 34); path = np.stack([.10 * np.sin(t * 5), (t - .42) * 2.3, .05 * np.sin(t * 4) + 0 * t], 1); rad_ = np.interp(t, [0, .05, .16, .22, .30, .45, .60, .75, 1], [.035, .055, .075, .10, .10, .155, .12, .07, .008]); n_ = 26; a = np.linspace(0, TAU, n_ + 1)[:-1]; ridge = 1 + .10 * np.maximum(0, np.sin(a)) * np.abs(np.sin(a * 4)); P = np.stack([np.stack([path[i, 0] + np.cos(a) * rad_[i] * 1.15 * ridge, np.full(n_, path[i, 1]), path[i, 2] + np.sin(a) * rad_[i] * .72 * ridge + (.014 * (i % 2)) * (np.sin(a) > .4)], 1) for i in range(34)]); g = G(('leather', agree(grid(P, True)).tint((.55, .75, .38))))
    for s in (-1, 1):
        for y in (-.32, .42): g.add('leather', tube([(s * .10, y, 0), (s * .24, y + .03, -.06), (s * .30, y - .05, -.15), (s * .33, y - .12, -.16)], [.05, .04, .028, .012], 9).tint((.55, .75, .38)), *[lathe([(.008, 0), (0, .035)], 5).at((s * (.325 + .012 * c), y - .10, -.155), rot(140, s * 14 * c, 0)).tint((.2, .17, .12)) for c in (-1, 0, 1)])
        g.add('linen', *[lathe([(.008, 0), (0, .026)], 5).at((s * (.055 + .002 * i), -.94 + i * .035, -.018), rot(180, 0, 0)) for i in range(8)]); g.add('gloss', ball(.012, 8).at((s * .055, -.60, .07)).tint((.5, .35, .02)))
    r.kid('crocodile', g + G(('iron', rod((0, -.35, .05), (0, 0, .75), .003, 4), rod((0, .35, .08), (0, 0, .75), .003, 4))), (.6, 3.35, h - .95), rot(0, 0, 62), swing=dict(axis='y', amp=.06, period=9))
    r.add(chair(), (2.3, 2.0, 0), -150, solid=(.45, .45), tall=1.0); r.add(lantern(), (-1.5, 3.6, h - .2)); r.lamp((-1.5, 3.6, h - .62), (1, .66, .34), 4.5, 8, fire=True, halo=.1); r.lamp((1.6, 7.2, 2.6), (1, .68, .36), 4.5, 7); r.lamp((-1.8, 7.2, 2.6), (1, .68, .36), 4.5, 7); r.lamp((2.4, 5.2, 2.5), (1, .68, .36), 3.5, 6); r.lamp((2.4, 2.0, 2.4), (.5, 1, .7), 2.2, 6); r.webs(6); r.shopwindow(-2.1, 1.4); r.shopwindow(2.1, 1.4)
    r.fill = [.040, .058, .045]; r.haze = .42; spot(r, (-1.7, 2.6, 3.5), (.3, 6.6, .9), .8, (1, .78, .50), 26, 12); return r
