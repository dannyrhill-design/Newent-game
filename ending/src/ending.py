"""The ending at the lake: python ending.py [lake-door ferry-bell ferry ferry-pole]

The door that comes up out of the water, the bell on the jetty, and the ferry with its pole.
Written with the tools the haunted places use (areas/src): z up, fronts facing -y, metres.
The door, the ferry and the pole stand on the water's surface at z = 0, the bell on the boards of the jetty.
"""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'areas', 'src'))
os.environ.setdefault('OUT', os.path.join(HERE, '..', 'model'))
import lib, surfaces
from lib import *
from surfaces import st, N

IM = 'im-fell-english/files/im-fell-english-latin-400-normal'
CREDIT = 'Made in Blender for Newent in 3D. Stone from Poly Haven (CC0). Letters: IM Fell English (SIL Open Font Licence).'
surface('blackstone', lambda: surfaces.photo('concrete_wall_006', (.60, .62, .60)), 1.9)
surface('blackoak', lambda: _oak(), 1.0)
surface('bronze', lambda: _bronze(), .8)
surface('bell-board', lambda: surfaces.lettered([((0, 0, 1023, 383), '#d8ccab', [('RING FOR', IM, 170, '#231a12', None, .29, 0), ('THE FERRY', IM, 170, '#231a12', None, .70, 0)])], (1024, 384)), 1.)
surface('redglow', None, 1., pbr=dict(baseColorFactor=[.05, 0., 0., 1], roughnessFactor=1., metallicFactor=0.), emissiveFactor=[1., .035, .02], doubleSided=True)
surface('redcloth', None, 1., pbr=dict(baseColorFactor=[.42, .008, .010, 1], roughnessFactor=.9, metallicFactor=0.), emissiveFactor=[.20, .003, .003], doubleSided=True)
surface('weed', None, 1., pbr=dict(baseColorFactor=[.045, .075, .022, 1], roughnessFactor=.35, metallicFactor=0.), doubleSided=True)
surface('shell', None, 1., pbr=dict(baseColorFactor=[.52, .50, .44, 1], roughnessFactor=.8, metallicFactor=0.))
# the five puzzles' flowers, each lit in its own colour
FLOWERS = [('sunflower', (1., .62, .06), (.20, .09, .02)), ('carnation', (.98, .30, .38), (.98, .42, .46)), ('rose', (.85, .05, .10), (.55, .02, .05)), ('tulip', (1., .42, .08), (.98, .75, .10)), ('daffodil', (1., .86, .22), (1., .50, .05))]
for k, a, b in FLOWERS:
    surface(f'glow-{k}', None, 1., pbr=dict(baseColorFactor=[*a, 1], roughnessFactor=.6, metallicFactor=0.), emissiveFactor=list(a)); surface(f'heart-{k}', None, 1., pbr=dict(baseColorFactor=[*b, 1], roughnessFactor=.7, metallicFactor=0.), emissiveFactor=[v * .8 for v in b])


def _oak():
    """Bog oak: nearly black, wet in the grain, green where the water has stood."""
    f, split, knot = surfaces.grain(5); c = surfaces.mix((.055, .042, .032), (.20, .155, .115), f); c = surfaces.mix(c, (.10, .12, .06), st(.5, .8, N(6, 4, 212, 4)) * .55); c = surfaces.mix(c, (.015, .012, .010), np.clip(split + knot * .8, 0, 1)); return surfaces.u8(c), surfaces.nor(f * .55 - split * 1.3 - knot * .4, 5.), surfaces.orm(.46 + .30 * f)
def _bronze():
    """An old bell: brown metal, rubbed bright in places, verdigris running down."""
    m = N(7, 5, 220, 5, .6); run = N(50, 2, 221, 3); g = st(.46, .66, m * .6 + run * .4); c = surfaces.mix((.42, .27, .11), (.62, .44, .20), N(24, 24, 222, 3)); c = surfaces.mix(c, (.24, .42, .34), g * .85); c = surfaces.mix(c, (.10, .08, .05), st(.55, .8, N(12, 12, 223, 4)) * .6); return surfaces.u8(c), surfaces.nor(g * .3 + N(60, 60, 224, 2) * .3, 2.5), surfaces.orm(.34 + .45 * g, .85 * (1 - g))


def arc(r, a0, a1, n, cz=0.): t = np.radians(np.linspace(a0, a1, n)); return np.stack([r * np.cos(t), cz + r * np.sin(t)], 1)
def rough(m, k=.02, scale=.25, seed=0): return m.bend(lambda v: v + np.stack([noise(v, scale, seed + i, 3) for i in range(3)], 1) * k)
def block(x, y, z, bev=.02, seed=0, sub=3): return rough(box(x, y, z, bev, sub), .010, .3, seed).slide(seed)


# ---------- the door ----------
W, SPRING, DEEP = 1.62, 3.55, 1.5          # half the opening, where the arch begins, and how thick the whole thing is
TOP = SPRING + W
def flower(kind, at, r):
    """A carved flower standing out of the stone, facing -y. Returns {surface: pieces}."""
    rings = dict(sunflower=((18, 1., .26, .10), (18, .80, .24, .16)), carnation=((14, 1., .30, .10), (12, .72, .30, .20), (9, .45, .28, .28)), rose=((6, 1., .62, .10), (5, .74, .60, .20), (4, .46, .55, .30)), tulip=((6, .95, .46, .24),), daffodil=((6, 1., .42, .08),))[kind]; out = []
    for j, (n, k, w, lift) in enumerate(rings):
        for i in range(n):
            a = TAU * (i + .5 * (j % 2)) / n
            def leaf(u, v, a=a, k=k, w=w, lift=lift):
                s = (u - .5) * 2; l = .16 + v * .84; ww = w * np.sin(np.clip(v * .92 + .08, 0, 1) * np.pi) ** .6 * (1 + (.12 * np.sin(s * 9) if kind == 'carnation' else 0)); x = s * ww * .5; y = -(lift * np.sin(v * 2.2) + .05 * (1 - s * s)); return r * np.stack([np.sin(a) * l * k + np.cos(a) * x, y, np.cos(a) * l * k - np.sin(a) * x], -1)
            out.append(sheet(leaf, 6, 7).both())
    q = {f'glow-{kind}': [m.at(at) for m in out]}
    c = dict(sunflower=lathe([(.40, .10), (.38, .17), (.22, .21), (0, .22)], 20, True), carnation=ball(.12, 10).at((0, 0, .30)), rose=lathe([(.20, .18), (.16, .36), (.07, .42), (0, .40)], 14, True), tulip=lathe([(.22, .10), (.20, .28), (.10, .34), (0, .34)], 12, True), daffodil=lathe([(.20, .06), (.22, .26), (.30, .40), (.27, .40), (.18, .22), (0, .18)], 18))[kind]
    q[f'heart-{kind}'] = [c.at(k=r).at(at, rot(90, 0, 0))]; return q


def leaf_outline(inset=.03):
    """One half of the pair, hung at x = 0 and reaching to +x."""
    w = W - .012; t = np.radians(np.linspace(90, 180, 15)); a = np.stack([w + (w - inset) * np.cos(t), SPRING + (w - inset) * np.sin(t)], 1); return np.r_[[(inset, -2.4), (w, -2.4)], a]


def door_leaf(s):
    """The half hung on its own post; s = 1 opens on the left as you face it. Closed, it reaches across from x = 0."""
    n = Node('leaf-l' if s > 0 else 'leaf-r', (-s * W, -.30, 0)); at = lambda m: m if s > 0 else mirror_x(m); q = np.random.default_rng(3 + s); w = W - .012; k = 6; pw = w / k
    if s > 0: n.add('redglow', beam((W - .02, .085, -2.4), (W - .02, .085, TOP - .06), .06, .012, (0, 1, 0), bev=0))  # what shows through the crack goes with this leaf when it opens
    top = lambda x: SPRING + np.sqrt(max((w - .03) ** 2 - (w - x) ** 2, 0))
    for i in range(k):  # planks, each cut to the arch
        x0, x1 = .03 + i * (w - .03) / k, .03 + (i + 1) * (w - .03) / k - .010; xs = np.linspace(x1, x0, 5); o = np.r_[[(x0, -2.4), (x1, -2.4)], [(x, top(x)) for x in xs]]; t = q.uniform(.78, 1.12); n.add('blackoak', at(rough(board(o, .11, .012), .006, .12, i).slide(i * 7 + (s > 0)).tint([t, t, t]).at((0, q.normal(0, .004), 0))))
    n.add('blackoak', *[at(beam((.10, .085, z), (w - .06, .085, z), .06, .26, bev=.012, seed=int(z * 10))) for z in (-.3, 1.2, 2.7)], at(beam((.12, .085, -.2), (w - .1, .085, 1.15), .05, .18, seed=4)), at(beam((.12, .085, 1.3), (w - .1, .085, 2.6), .05, .18, seed=5)))
    for z in (.55, 1.95, 3.35):  # strap hinges that end in a curl
        n.add('rust', at(board(np.array([(.0, z - .075), (.9, z - .055), (1.22, z - .02), (1.32, z), (1.22, z + .02), (.9, z + .055), (.0, z + .075)]), .025, .006).at((0, -.068, 0)))); n.add('rust', *[at(tube([(1.0 + .24 * np.cos(a) * (1 - .55 * u) + .05, -.070, z + d * (.05 + .20 * u + .10 * np.sin(a) * (1 - u))) for u, a in zip(np.linspace(0, 1, 14), np.linspace(np.pi, -1.2 * np.pi, 14))], np.linspace(.020, .010, 14), 7)) for d in (-1, 1)])
        n.add('iron', *[at(lathe([(.034, 0), (.030, .018), (.014, .030), (0, .032)], 9, True).at((x, -.080, z), along((0, -1, 0)))) for x in (.12, .34, .56, .78, 1.0)], at(rod((0, -.05, z - .16), (0, -.05, z + .16), .045, 14)))
    n.add('iron', *[at(lathe([(.026, 0), (.022, .014), (0, .024)], 7, True).at((.03 + (i + .5) * (w - .03) / k, -.056, z), along((0, -1, 0)))) for i in range(k) for z in np.arange(.15, 5.0, .35) if z < top(.03 + (i + .5) * (w - .03) / k) - .12 and min(abs(z - h) for h in (.55, 1.95, 3.35)) > .12])
    # a ring held in a beast's mouth: brow, snout and two tusks
    c = np.array([w - .24, -.055, 1.45]); n.add('bronze', at(lathe([(.15, 0), (.15, .02), (.12, .05), (.07, .06)], 20, True).at(c, along((0, -1, 0)))), at(ball(.085, 16, (1, .9, .85)).at(c + [0, -.06, .02])), at(lathe([(.055, 0), (.052, .05), (.045, .06), (0, .058)], 14).at(c + [0, -.12, -.005], along((0, -1, -.1)))), *[at(ball(.020, 9).at(c + [d * .040, -.135, .060])) for d in (-1, 1)], *[at(tube([c + [d * .07, -.05, .07], c + [d * .11, -.06, .12], c + [d * .10, -.07, .17]], [.022, .016, .004], 7)) for d in (-1, 1)], at(tube([c + [.135 * np.sin(a), -.13 - .02 * np.cos(a), -.135 - .135 * np.cos(a)] for a in np.linspace(0, TAU, 33)][:-1], .018, 9, closed=True)))
    return n


def lake_door():
    n = Node('lake-door', opening=[2 * W, TOP], solid=solid_box(5.6, 8, DEEP)); q = np.random.default_rng(8); S = 'blackstone'; f = -DEEP / 2
    # the posts, in courses that do not quite line up, and the ring of stones over them
    for s in (-1, 1):
        z = -2.6; i = 0
        while z < SPRING - .02:
            h = min(q.uniform(.40, .58), SPRING - z); h = SPRING - z if SPRING - z - h < .25 else h; t = q.uniform(.75, 1.05); n.add(S, block(.84 + q.normal(0, .010), DEEP + q.normal(0, .014), h - .014, .022, i * 2 + (s > 0) + 5).tint([t, t, t]).at((s * (W + .42), 0, z + h / 2))); z += h; i += 1
        # a round shaft against the post, with rings, a foot and a cap of leaves
        x = s * (W + .30); y = f - .06; n.add(S, lathe([(.24, -2.6), (.24, .30), (.27, .34), (.27, .42), (.20, .46), (.155, .52), (.150, 1.8), (.185, 1.84), (.19, 1.92), (.150, 1.96), (.145, SPRING - .55), (.18, SPRING - .52), (.18, SPRING - .46), (.15, SPRING - .43), (.23, SPRING - .12), (.27, SPRING - .06), (.27, SPRING + .02)], 22).at((x, y, 0)))
        for j in range(8):
            a = TAU * j / 8; d = np.array([np.cos(a), np.sin(a)]); n.add(S, sheet(lambda u, v, d=d: np.stack([x + d[0] * (.15 + .16 * v ** 1.5) - d[1] * (u - .5) * .15 * np.sin(np.clip(v + .12, 0, 1) * 2.7), y + d[1] * (.15 + .16 * v ** 1.5) + d[0] * (u - .5) * .15 * np.sin(np.clip(v + .12, 0, 1) * 2.7), SPRING - .44 + .40 * v - .09 * v ** 4], -1), 4, 7).both())
        # the outer pier, stepped in as it climbs, and its spike
        X = s * (W + 1.10); n.add(S, *[block(w_, DEEP * d_, h, .03, 40 + k + (s > 0) * 9, 4).at((X, 0, z0 + h / 2)) for k, (w_, d_, z0, h) in enumerate(((.62, 1.16, -2.6, 3.5), (.54, 1.06, .9, 1.9), (.48, .98, 2.8, 2.1), (.42, .88, 4.9, 1.35)))]); n.add(S, *[box(w_ + .10, DEEP * d_ + .10, .11, .03).at((X, 0, z_)) for w_, d_, z_ in ((.62, 1.16, .92), (.54, 1.06, 2.82), (.48, .98, 4.92), (.42, .88, 6.28))])
        n.add(S, lathe([(.30, 6.32), (.26, 6.42), (.13, 6.9), (.05, 7.6), (0, 7.75)], 8).at((X, 0, 0)), *[ball(.065, 8).at((X + (.20 - .19 * u) * np.cos(a), (.20 - .19 * u) * np.sin(a), 6.55 + u * .95)) for u in (0, .33, .66) for a in np.arange(4) * TAU / 4 + .4], lathe([(.0, 7.62), (.08, 7.70), (.09, 7.78), (.04, 7.86), (0, 7.92)], 10, True).at((X, 0, 0)))
    m = 13
    for i in range(m):
        a0, a1 = 180 * i / m + .35, 180 * (i + 1) / m - .35; key = i == m // 2; o = np.r_[arc(W, a0, a1, 5, SPRING), arc(W + (.98 if key else .80), a1, a0, 5, SPRING)]; t = q.uniform(.75, 1.05); n.add(S, rough(board(o, DEEP + (.22 if key else q.uniform(0, .03)), .022), .008, .3, 60 + i).slide(i).tint([t, t, t]))
    for r, w_ in ((W + .10, .055), (W + .66, .07)): n.add(S, tube(np.c_[arc(r, 0, 180, 41, SPRING)[:, 0], np.full(41, f - .02), arc(r, 0, 180, 41, SPRING)[:, 1]], w_, 10))
    # the wall above, up to a gable, with a band of zigzag under it
    gable = np.array([(-W - .86, SPRING), (-W - .86, 5.05), (-1.2, 5.75), (-.42, 6.75), (0, 7.05), (.42, 6.75), (1.2, 5.75), (W + .86, 5.05), (W + .86, SPRING)]); inner = arc(W + .72, 0, 180, 25, SPRING); n.add(S, rough(board(np.r_[gable, inner], DEEP * .84, .03), .010, .5, 80))
    edge = [(-W - .95, 5.00), (-1.22, 5.86), (-.46, 6.86), (0, 7.20), (.46, 6.86), (1.22, 5.86), (W + .95, 5.00)]; n.add(S, *[beam((a[0], 0, a[1]), (b[0], 0, b[1]), DEEP * 1.02, .17, (0, 1, 0), bev=.03).at() if False else beam((a[0], 0, a[1]), (b[0], 0, b[1]), .17, DEEP * 1.02, (0, 1, 0), bev=.03, seed=i) for i, (a, b) in enumerate(zip(edge[:-1], edge[1:]))], lathe([(0, 7.95), (.05, 7.80), (.13, 7.62), (.05, 7.46), (.16, 7.38), (.10, 7.2), (.18, 7.1)][::-1], 10).at((0, 0, 0)))
    # an owl looks out from the point of the gable
    y = -DEEP * .42; O = np.array([0, y, 6.12]); n.add(S, ball(1, 20, (.21, .13, .31)).at(O), ball(1, 20, (.185, .14, .155)).at(O + [0, -.03, .33]), *[lathe([(.095, 0), (.088, .03), (.05, .035), (.038, .015), (0, .02)], 16, True).at(O + [d * .078, -.135, .36], along((d * .22, -1, .05))) for d in (-1, 1)], *[tube([O + [d * .08, -.06, .44], O + [d * .13, -.07, .53], O + [d * .15, -.05, .60]], [.05, .03, .006], 8) for d in (-1, 1)], lathe([(.03, 0), (.018, .05), (0, .08)], 7).at(O + [0, -.16, .32], along((0, -.7, -1))), *[ball(1, 12, (.075, .10, .27)).at(O + [d * .20, -.02, -.04], rot(0, d * -10, 0)) for d in (-1, 1)], block(.62, .34, .10, .02, 90).at(O + [0, -.10, -.34]), *[lathe([(.018, 0), (.012, .05), (0, .07)], 6).at(O + [d * .08 + e * .025, -.17, -.25], along((0, -1, -.5))) for d in (-1, 1) for e in (-1, 0, 1)])
    n.add('redglow', *[ball(.024, 8).at(O + [d * .083, -.165, .362]) for d in (-1, 1)])
    # five flowers, one for each puzzle
    for (kind, _, _), a in zip(FLOWERS, (152, 121, 90, 59, 28)):
        r = W + .40; p = np.array([r * np.cos(np.radians(a)), f - (.13 if a == 90 else .02), SPRING + r * np.sin(np.radians(a))]); n.add(S, lathe([(.27, 0), (.27, .035), (.235, .05), (.215, .02), (0, .02)], 24).at(p, along((0, -1, 0))))
        for mat, ms in flower(kind, p + [0, -.02, 0], .19).items(): n.add(mat, *ms)
    # behind the doors: folds of red cloth, and light
    def folds(u, v): x = (u - .5) * 2 * (W + .05); return np.stack([x, .32 + .075 * np.sin(x * 15 + .8 * np.sin(x * 3)) + .02 * np.sin(x * 37), -2.4 + v * (TOP + 2.45)], -1)
    c = sheet(folds, 110, 6); d = .40 + .75 * st(.40, .24, c.v[:, 1]); c.c = c.c * d[:, None]; n.add('redcloth', c); n.add('redglow', tube(np.c_[arc(W + .01, 0, 180, 31, SPRING)[:, 0], np.full(31, -.18), arc(W + .01, 0, 180, 31, SPRING)[:, 1]], .035, 6))
    n.add('blackoak', *[m_.at((0, DEEP * .36, 0)) for m_ in [board(np.r_[[(-W - .02, -2.4), (W + .02, -2.4)], arc(W + .02, 0, 180, 21, SPRING)], .10, .01).slide(9)]]); n.add('rust', *[beam((-W, DEEP * .36 + .07, z), (W, DEEP * .36 + .07, z), .03, .13, bev=.008) for z in (.6, 2.0, 3.4)])
    # what the lake has left on it: shells low down, weed hanging from every ledge
    pts = []
    for _ in range(170 if not L.far else 0):
        s = q.choice([-1, 1]); z = q.uniform(-.2, 2.6) * q.uniform(.3, 1); x = s * q.uniform(W + .04, W + 1.36); y = f - (.08 if abs(x) > W + .80 else .0); pts.append((x, y, z)); r = q.uniform(.018, .045); n.add('shell', lathe([(r, 0), (r * .85, r * .5), (r * .45, r * 1.05), (r * .28, r * .85), (0, r * .7)], 7).at((x, y + .008, z), along((q.normal(0, .2), -1, q.normal(0, .2)))))
    def strand(p, l, w_, sd):
        r = np.random.default_rng(sd); g = r.normal(0, 1, 3); return sheet(lambda u, v: np.stack([p[0] + (u - .5) * w_ * (1 - v * .7) + .06 * g[0] * np.sin(v * 5 + g[1]), p[1] - .03 - .05 * v * (1 - v) * 4 * abs(g[2]) + .012 * np.sin(v * 17 + sd), p[2] - l * v], -1), 1, 9)
    k = 0
    for z, xs, y in ((SPRING + .02, (-W - .5, -W - .1), f - .16), (SPRING + .02, (W + .1, W + .5), f - .16), (4.88, (-W - 1.3, -W - .9), f - .02), (4.88, (W + .9, W + 1.3), f - .02), (2.76, (-W - 1.38, -W - .86), f - .10), (2.76, (W + .86, W + 1.38), f - .10), (.88, (-W - 1.4, -W - .8), f - .16), (.88, (W + .8, W + 1.4), f - .16)):
        for _ in range(11): k += 1; n.add('weed', strand((q.uniform(*xs), y - q.uniform(0, .03), z), q.uniform(.25, 1.1), q.uniform(.03, .075), k))
    for _ in range(46): k += 1; a = q.uniform(8, 172); r = W + .02; n.add('weed', strand((r * np.cos(np.radians(a)), q.uniform(f, f + .35), SPRING + r * np.sin(np.radians(a))), q.uniform(.15, .8) * (1 - .4 * abs(a - 90) / 90), q.uniform(.02, .06), k))
    n.kid(door_leaf(1)); n.kid(door_leaf(-1)); return n
lake_door.shade = dict(ground=False, damp=.55, reach=1.2, strength=.70, skip=('redglow', 'weed', 'shell') + tuple(f'glow-{k}' for k, _, _ in FLOWERS) + tuple(f'heart-{k}' for k, _, _ in FLOWERS))


# ---------- the bell ----------
def ferry_bell():
    n = Node('ferry-bell', solid=solid_box(.3, 2.6, .3)); n.add('timber', rough(beam((0, 0, -.6), (0, 0, 2.55), .17, .17, (0, 1, 0), bev=.022, sub=8, seed=2), .008, .2, 1), beam((0, .04, 2.36), (0, -.72, 2.36), .11, .13, bev=.016, seed=3), beam((0, -.02, 1.84), (0, -.46, 2.31), .075, .09, bev=.012, seed=5)); n.add('blackoak', box(.27, .27, .07, .02).at((0, 0, 2.58)), box(.20, .20, .06, .02).at((0, 0, 2.64)))
    n.add('rust', *[beam((s * .088, y0, z0), (s * .088, y1, z1), .008, .05, bev=.002) for s in (-1, 1) for y0, z0, y1, z1 in ((.06, 2.36, -.30, 2.36),)], *[lathe([(.018, 0), (.014, .012), (0, .016)], 7, True).at((s * .092, y, 2.36), along((s, 0, 0))) for s in (-1, 1) for y in (.0, -.12, -.24)], *[tube([(s * .045, -.58, 2.29), (s * .045, -.58, 2.20), (s * .06, -.58, 2.17)], .012, 7) for s in (-1, 1)], rod((-.10, -.58, 2.175), (.10, -.58, 2.175), .015, 10))
    n.add('bell-board', card(.62, .2325).at((0, -.106, 1.42))); n.add('timber', box(.66, .024, .27, .006).at((0, -.092, 1.536)), box(.66, .024, .27, .006).at((0, .092, 1.536))); n.add('bell-board', card(.62, .2325).at(R=rot(z=180)).at((0, .106, 1.42)))
    b = n.kid(Node('bell', (0, -.58, 2.175))); b.add('bronze', lathe([(0, -.045), (.052, -.050), (.085, -.075), (.098, -.11), (.106, -.17), (.120, -.245), (.150, -.315), (.186, -.355), (.190, -.372), (.176, -.378), (.150, -.355), (.112, -.29), (.096, -.20), (.082, -.11), (0, -.085)], 40, False), *[tube([(.128 * k * np.cos(a), .128 * k * np.sin(a), z) for a in np.linspace(0, TAU, 33)[:-1]], .0045, 6, closed=True) for k, z in ((1.0, -.262), (.84, -.165), (1.20, -.325))], tube([(-.030, 0, -.05), (-.028, 0, .012), (0, 0, .026), (.028, 0, .012), (.030, 0, -.05)], .014, 8))
    c = b.kid(Node('clapper', (0, 0, -.09))); c.add('iron', rod((0, 0, 0), (0, 0, -.235), .009, 8), ball(.032, 12).at((0, 0, -.25)), rod((0, 0, -.27), (0, 0, -.315), .010, 8)); p = [(.004 * np.sin(z * 30), .006 * np.sin(z * 11), z) for z in np.linspace(-.31, -.80, 14)]; c.add('hessian', tube(p, .013, 8), ball(.026, 9, (1, 1, 1.3)).at((0, 0, -.80)), *[tube([(0, 0, -.82), (.02 * np.cos(a), .02 * np.sin(a), -.90), (.026 * np.cos(a), .026 * np.sin(a), -.95)], [.007, .006, .002], 5) for a in np.linspace(0, TAU, 8)[:-1]]); return n
ferry_bell.shade = dict(ground=True, damp=.35, reach=.8, strength=.6, skip=('bell-board',))


# ---------- the ferry ----------
LEN, HALF, SIDE, FLOOR = 6.6, .80, .46, .06
def ferry():
    """A long flat boat, square at both ends, bow at -y. The boards inside are at z = 0.06, the stern deck at 0.30."""
    n = Node('ferry', floor=FLOOR, stern=.30, bow=-LEN / 2); q = np.random.default_rng(12); M_ = 'blackoak'; h = LEN / 2
    keel = lambda y: -.26 + .46 * np.clip((np.abs(y) - 2.15) / (h - 2.15), 0, 1) ** 1.5; sheer = lambda y: SIDE + .13 * (np.abs(y) / h) ** 2.4; wide = lambda y: HALF - .10 * (np.abs(y) / h) ** 3
    for s in (-1, 1):
        for k in range(3):  # three strakes each side, lapped
            def strake(u, v, k=k, s=s): y = -h + u * LEN; lo, hi = keel(y), sheer(y); z = lo + (hi - lo) * (k + v * 1.10) / 3; x = wide(y) + .06 * (z - lo) + .018 * (1 - v) + .010; return np.stack([s * x, y, z], -1)
            m = sheet(strake, 34, 2, uv=lambda u, v, k=k: np.stack([v * .27 + k * .31, u * LEN], -1)); m = agree(m if ((m.n * [s, 0, 0]).sum() > 0) else M(m.v, -m.n, m.uv, m.f)); t = q.uniform(.8, 1.1); n.add(M_, m.tint([t] * 3)); b = M(m.v - [s * .032, 0, 0], -m.n, m.uv, m.f[:, ::-1]); n.add(M_, agree(b).tint([t * .8] * 3))
        n.add(M_, *[beam((s * (wide(a) + .035), a, sheer(a) + .02), (s * (wide(b) + .035), b, sheer(b) + .02), .11, .05, bev=.014, seed=3) for a, b in zip(np.linspace(-h, h, 13)[:-1], np.linspace(-h, h, 13)[1:])])
        for y in np.linspace(-2.5, 2.1, 8): n.add(M_, beam((s * (wide(y) - .02), y, FLOOR), (s * (wide(y) - .015), y, sheer(y) - .02), .055, .07, (0, 1, 0), bev=.010, seed=int(y * 9 + 40))); n.add('iron', *[lathe([(.013, 0), (.010, .008), (0, .011)], 6, True).at((s * (wide(y) + .035 + .03 * z), y, z), along((s, 0, 0))) for z in (.0, .16, .32)])
        n.add('rust', *[tube([(s * (wide(y) + .06), y - .06, sheer(y) - .02), (s * (wide(y) + .13), y - .05, sheer(y) - .07), (s * (wide(y) + .13), y + .05, sheer(y) - .07), (s * (wide(y) + .06), y + .06, sheer(y) - .02)], .010, 6) for y in (-2.6, 2.6)])
    def bottom(u, v): y = -h + v * LEN; return np.stack([(u - .5) * 2 * (wide(y) + .02), y, keel(y)], -1)
    b = sheet(bottom, 2, 30); n.add(M_, M(b.v, -np.abs(b.n) * [0, 0, 1] + [0, 0, -1e-3], b.uv, b.f[:, ::-1])) if False else n.add(M_, b.both())
    for e in (-1, 1): y = e * h; n.add(M_, box(2 * wide(y) + .16, .075, sheer(y) - keel(y) + .09, .018).at((0, y, (sheer(y) + keel(y)) / 2 + .01)), box(2 * wide(y) + .22, .30, .05, .014).at((0, y - e * .13, sheer(y) + .025))); n.add('rust', *[beam((x, y + e * .042, keel(y) + .02), (x, y + e * .042, sheer(y)), .05, .010, (0, 1, 0), bev=.002) for x in (-.5, .5)])
    # boards underfoot, a seat across the middle, and the deck he stands on
    ys = np.arange(-2.75, 1.30, .205); n.add('timber', *[box(1.50, .193, .035, .007).slide(i + 60).tint([q.uniform(.42, .66)] * 3).at((q.normal(0, .004), y, FLOOR - .018 + q.normal(0, .002)), rot(q.normal(0, .3), 0, q.normal(0, .3))) for i, y in enumerate(ys)])
    ys = np.arange(1.42, 3.10, .205); n.add('timber', *[box(1.52, .193, .045, .008).slide(i + 90).tint([q.uniform(.42, .62)] * 3).at((0, y, .30 - .022)) for i, y in enumerate(ys)]); n.add(M_, box(1.50, .04, .27, .008).at((0, 1.32, .165)))
    n.add('timber', box(1.56, .30, .045, .010).slide(5).tint([.6] * 3).at((0, .15, .37)), box(.05, .24, .30, .008).at((-.60, .15, .20)), box(.05, .24, .30, .008).at((.60, .15, .20)))
    # rope, an old cushion and a coin box with a slot
    n.add('hessian', *[tube([(-.42 + (.17 - .012 * j) * np.cos(a), -2.35 + (.17 - .012 * j) * np.sin(a), FLOOR + .02 + .030 * j) for a in np.linspace(0, TAU, 25)[:-1]], .017, 7, closed=True) for j in range(5)], tube([(-.28, -2.35, .20), (-.32, -2.65, .24), (-.45, -2.95, .52), (-.52, -3.18, .62)], .016, 7))
    n.add('rust', box(.22, .16, .15, .012).at((.46, 1.20, .52)), box(.24, .18, .025, .008).at((.46, 1.20, .60))); n.add(M_, box(.10, .10, .42, .01).at((.46, 1.22, .26))); n.add('gold', box(.085, .028, .008, .002).at((.46, 1.20, .614))); n.add('dark', box(.060, .010, .004, 0).at((.46, 1.20, .6195)))
    # the lantern on its crook at the bow
    p = [(.60, -2.98, .20), (.60, -2.98, 1.35), (.60, -3.02, 1.62), (.60, -3.14, 1.76), (.60, -3.28, 1.74), (.60, -3.33, 1.64)]; n.add('iron', tube(p, .017, 9), *[beam((.60, -2.98, z), (.72, -2.98, z), .05, .03) for z in (.28, .44)]); c = np.array([.60, -3.33, 1.34])
    l = n.kid(Node('lantern', c + [0, 0, .30])); o = np.array([0, 0, -.30]); l.add('iron', tube([o + [.05 * np.cos(a), 0, .245 + .05 * np.sin(a)] for a in np.linspace(0, TAU, 17)[:-1]], .006, 6, closed=True), lathe([(.030, .205), (.045, .19), (.05, .17), (.105, .13), (.110, .115), (.09, .11)], 6).at(o), lathe([(.10, -.13), (.11, -.115), (.10, -.10), (0, -.10)], 6).at(o), lathe([(.0, -.14), (.10, -.13)], 6).at(o), *[rod(o + [.092 * np.cos(a), .092 * np.sin(a), -.11], o + [.092 * np.cos(a), .092 * np.sin(a), .12], .006, 5) for a in np.arange(6) * TAU / 6]); l.add('glass', lathe([(.086, -.10), (.086, .115)], 6).at(o)); l.add('lamp', lathe([(.028, -.10), (.028, -.04), (.0, -.035)], 10).at(o), lathe([(.004, -.035), (.016, -.005), (.010, .025), (0, .055)], 8, True).at(o)); return n
ferry.shade = dict(ground=False, damp=.35, reach=.7, strength=.62, skip=('lamp', 'glass'))


def ferry_pole():
    """5.4 m of ash with an iron foot; it stands on z = 0 and its hands go wherever the Beast's do."""
    n = Node('ferry-pole', length=5.4); z = np.linspace(.0, 5.4, 26); n.add('timber', tube(np.stack([.010 * np.sin(z * 1.3), .012 * np.sin(z * .9 + 1), z], 1), .027 - .0016 * z, 12).tint([.74, .62, .48])); n.add('rust', lathe([(0, -.06), (.022, -.02), (.034, .02), (.034, .26), (.028, .28)], 12), *[tube([(s * .02, 0, .02), (s * .055, 0, -.05), (s * .060, 0, -.12)], [.013, .011, .004], 6) for s in (-1, 1)]); n.add('hessian', *[tube([(.030 * np.cos(a), .030 * np.sin(a), 3.2 + j * .018) for a in np.linspace(0, TAU, 13)[:-1]], .009, 5, closed=True) for j in range(16)]); return n
ferry_pole.shade = dict(ground=False, damp=.2)

if __name__ == '__main__': make('ending', [('lake-door', lake_door), ('ferry-bell', ferry_bell), ('ferry', ferry), ('ferry-pole', ferry_pole)], CREDIT, sys.argv[1:] or None)
