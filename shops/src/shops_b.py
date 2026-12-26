"""The coffin maker, the glass eyes, the museum of board games and the bird stuffer."""
from fit import *
import fit
from carvings import carving

AREAS = f'{fit.ROOT}/../areas/model'


# ---------- the coffin maker ----------
CO = [(-.17, 0), (.17, 0), (.31, 1.38), (.18, 1.92), (-.18, 1.92), (-.31, 1.38)]
def coffin(mat='oak', deep=.36, k=1., lined=False, seed=0):
    """Standing on its foot with its back to +y and nothing on the front; the open side is at y = 0."""
    o = [(x * k, z * k) for x, z in CO]; g = G((mat, board(o, .022).at((0, deep - .011, 0)).slide(seed)))
    for (a, b), (c, d) in zip(o, o[1:] + o[:1]): l = np.hypot(c - a, d - b); g.add(mat, box(l + .012, deep, .022, .003).slide(seed + a).at(((a + c) / 2, deep / 2, (b + d) / 2), rot(0, -np.degrees(np.arctan2(d - b, c - a)), 0)))
    if lined:
        i = [(x * .93, .03 + z * .968) for x, z in o]; g.add('velvet', board(i, .03, .012).at((0, deep - .05, 0)))
        for (a, b), (c, d) in zip(i, i[1:] + i[:1]): n = 14; g.add('velvet', fix(sheet(lambda u, v: np.stack([a + (c - a) * u, .02 + v * (deep - .07), b + (d - b) * u], -1) + np.array([-(a + c) / 2, 0, .95 * k - (b + d) / 2]) * (.03 + .022 * np.abs(np.sin(u * np.pi * n)) * (1 - .3 * v))[..., None], 28, 3), (-(a + c) / 2, 0, .95 * k - (b + d) / 2)))
        g.add('linen', box(.26 * k, .07, .20 * k, .03).at((0, deep - .10, 1.72 * k)))
    return g
def handles(k=1., mat='brass'):
    g = G()
    for s in (-1, 1):
        for z in (.45, .95, 1.42): x = np.interp(z, [0, 1.38, 1.92], [.17, .31, .18]) * k; g.add(mat, box(.012, .09, .06, .01).at((s * (x + .014), .18, z * k)), tube([(s * (x + .018), .13, z * k), (s * (x + .05), .13, z * k - .02), (s * (x + .05), .23, z * k - .02), (s * (x + .018), .23, z * k)], .007, 6))
    return g
def colid(mat='oak', k=1., cross=True, seed=0):
    o = [(x * k * 1.04, -.015 + z * k * 1.015) for x, z in CO]; i = [(x * .74, .14 * k + z * .86) for x, z in o]; g = G((mat, board(o, .024, .006).at((0, -.012, 0)).slide(seed), board(i, .022, .008).at((0, -.032, 0)).slide(seed + 1))); 
    if cross: g.add('brass', boxat(0, -.048, .72 * k, .035, .012, .62 * k, .003), boxat(0, -.049, 1.10 * k, .26 * k, .012, .035, .003), box(.20 * k, .008, .09 * k, .004).at((0, -.047, 1.52 * k)))
    g.add('brass', *[lathe([(.012, 0), (.009, .006), (0, .008)], 8).at((x * .9, -.024, .02 + z * .97), rot(90, 0, 0)) for x, z in o]); return g
LIE = rot(-90, 0, 0)
def plane_(): return G(('oak', boxat(0, 0, 0, .28, .065, .06, .008), tube([(.10, 0, .06), (.115, 0, .11), (.09, 0, .13)], [.018, .014, .012], 9), lathe([(.012, .06), (.02, .085), (0, .10)], 10).at((-.09, 0, 0))), ('steel', box(.05, .045, .10, .003).at((.02, 0, .08), rot(0, 35, 0))))
def saw_(): return G(('steel', board([(0, 0)] + [(i * .02, -.006 * (i % 2)) for i in range(1, 27)] + [(.54, .07), (0, .13)], .002, .0004)), ('oak', board([(-.13, .0), (.01, -.005), (.01, .14), (-.13, .15), (-.10, .08)], .022, .008, holes=[[(-.09, .045), (-.03, .035), (-.03, .11), (-.08, .115)]])))
def hammer_(): return G(('oak', rod((0, 0, 0), (0, 0, .28), .012, 8)), ('steel', box(.10, .028, .028, .006).at((0, 0, .29))))
def chisel_(l=.22): return G(('oak', lathe([(0, 0), (.013, 0), (.016, .04), (.010, .10), (0, .102)], 9)), ('steel', box(.018, .005, l - .10, .001).at((0, 0, l / 2 + .05))))
def shaving(q):
    r, t, w = q.uniform(.012, .03), q.uniform(1.2, 2.6), q.uniform(.015, .035); f = lambda u, v: np.stack([np.cos(u * t * TAU) * r * (1 + u * .4), (v - .5) * w + u * .02, r * 1.2 + np.sin(u * t * TAU) * r * (1 + u * .4)], -1); return sheet(f, 14, 1)
def headend(m, k, q):
    """A coffin pushed into a rack, seen from its head: all that shows is the end board and a plate."""
    o = [(-.18 * k, 0), (.18 * k, 0), (.20 * k, .17 * k), (.18 * k, .36 * k), (-.18 * k, .36 * k), (-.20 * k, .17 * k)]; return G((m, board(o, .03, .008).slide(q.integers(999)).tint([q.uniform(.6, 1.1)] * 3), boxat(0, .5, .01, .33 * k, .95, .32 * k, .02).slide(q.integers(999)).tint([.5] * 3)), ('brass', box(.13 * k, .008, .06 * k, .002).at((0, -.018, .24 * k)), tube([(-.06, -.016, .10), (-.05, -.05, .085), (.05, -.05, .085), (.06, -.016, .10)], .007, 3)))
def rack(n, tiers, q, w=.62, rise=.62, deep=1.05):
    """Shelves of coffins, n wide, climbing the wall. The back is at +y."""
    L = n * w; g = G()
    for i in range(0, n + 1, 3): g.add('oak', boxat(-L / 2 + i * w, -deep / 2 + .05, 0, .10, .10, tiers * rise + .25).slide(i))
    for t in range(tiers):
        z = .10 + t * rise; g.add('oak', boxat(0, 0, z - .06, L + .1, deep, .05).slide(t), boxat(0, -deep / 2 + .02, z - .10, L + .12, .06, .10).slide(t + 9))
        for i in range(n):
            if q.random() < .10: continue
            g += headend(['oak', 'oak', 'ebony', 'limed'][q.integers(4)], q.uniform(.95, 1.25), q).at((-L / 2 + (i + .5) * w + q.uniform(-.03, .03), -deep / 2 + q.uniform(-.02, .14), z - .01), rot(0, 0, q.uniform(-3, 3)))
    return g
def shop_coffins():
    """From the lane a small shop; inside, a hall as high as a church, and at the end of it the great doorway."""
    from gates import gates
    r = room('coffins', 51); w, d, h = r.w, r.d, r.h; q = r.q; K = 1.42; r.floor('flags', None, .75).walls('plaster-dark', 'limed', .62, 1.1).ceiling('plaster-dark', .35, None)
    for i in range(26): # the workshop still has its boards
        y = .02
        while y < 7.4: l = min(7.6 - y, q.uniform(1.6, 3.4)); r.node.add('boards', box(.245, l - .006, .03, .004).slide(q.integers(1e6)).tint([q.uniform(.5, .85)] * 3).at((-w / 2 + (i + .5) * w / 56 + 3.75, y + l / 2, -.012 + q.uniform(-.002, .002)))); y += l
    # great timbers: posts up both sides, braces, tie beams, and the roof lost above them
    for i, y in enumerate((3.4, 7.3, 10.9, 14.5)):
        for s in (-1, 1): r.node.add('oak', beam((s * (w / 2 - .20), y, 0), (s * (w / 2 - .20), y, h), .34, .34, bev=.03, sub=8, warp=.012, seed=i * 2 + s).tint([.62] * 3), *[beam(a, b, .22, .26, bev=.03, sub=4, seed=i + 5).tint([.6] * 3) for a, b in (((s * (w / 2 - .3), y, h - 4.4), (s * (w / 2 - 1.5), y, h - 2.6)), ((s * (w / 2 - 1.45), y, h - 2.7), (s * (w / 2 - 3.6), y, h - 1.75)))])
        r.node.add('oak', beam((-w / 2, y, h - 1.6), (w / 2, y, h - 1.6), .34, .42, bev=.03, sub=8, sag=.05, seed=i + 40).tint([.55] * 3))
    for x in (-4.4, -1.5, 1.5, 4.4): r.node.add('oak', beam((x, 0, h - 1.25), (x, d, h - 1.25), .2, .24, bev=.02, sub=8, seed=int(x * 9) + 70).tint([.5] * 3))
    # an avenue of coffins, racked up both walls
    for s in (-1, 1):
        for y, n, t in ((9.1, 5, 9), (12.7, 5, 11)): r.add(rack(n, t, q), (s * (w / 2 - .58), y, 0), -s * 90, solid=(n * .62 + .1, 1.1), tall=8)
    r.add(rack(5, 7, q), (-(w / 2 - .58), 5.5, 0), 90, solid=(3.2, 1.1), tall=5)
    r.node.add('flags', box(w, .02, h - .02).at((0, d - .012, h / 2)).tint([.62, .58, .56])) # the end wall is bare stone, older than the house
    # one open on trestles, to one side: the lid lifts
    c = (-2.3, 4.5, .72); r.add(coffin('oak', .40, 1., True, 3).at(R=LIE).at((0, 0, .40)) + handles().at(R=LIE).at((0, 0, .40)), (c[0], c[1] - .96, c[2])); r.block(c[0], c[1], .8, 2.0, 1.2)
    for y in (-.55, .60): r.add(G(('limed', box(.86, .08, .07, .008).at((0, 0, .685)), *[beam((s * .30, e * .02, .66), (s * .40, e * .24, 0), .05, .035, bev=.005) for s in (-1, 1) for e in (-1, 1)], *[box(.7, .02, .05, .004).at((0, e * .14, .30)) for e in (-1, 1)])), (c[0], c[1] + y, 0))
    r.kid('coffin-lid', colid('oak', 1., True, 5).at(R=LIE).at((.32, 0, .0)), (c[0] - .32, c[1] - .96, c[2] + .405), open=dict(name='lid', axis='z', angle=1.95, time=2.4)); does(r, (c[0], c[1] - .1, c[2] + .45), .8, 'Lift the lid', 'It is empty, and the lining is still warm.', opens='lid')
    # some stand by the way in
    for i, (x, k, m) in enumerate(((-6.4, 1.05, 'ebony'), (-5.5, .95, 'oak'), (-4.7, .7, 'limed'), (3.2, .9, 'ebony'), (4.1, 1.1, 'oak'))): r.add((coffin(m, .36, k, i in (1,), i) + handles(k) + (G() if i in (1,) else colid(m, k, i % 2 == 0, i))).at(R=rot(-6, 0, 0)), (x, .56, .0), 180 + q.uniform(-4, 4), solid=(.66 * k, .62), tall=2)
    # the bench, the tools above it, the timber
    b = (w / 2 - .42, 4.4); r.add(table(3.2, .72, .86, 'limed', 7, False), (b[0], b[1], 0), -90, solid=(3.2, .72), tall=.9); Z = .86; r.add(plane_(), (b[0] - .1, 3.8, Z), 70); r.add(hammer_().at(R=rot(90, 0, 0)).at((0, 0, .015)), (b[0] - .05, 5.2, Z), 30); r.add(G(('limed', box(1.3, .20, .022, .003).at((0, 0, .011)))), (b[0] + .05, 4.5, Z), 88); r.add(G(('steel', box(.03, .05, .12).at((0, 0, .06))), ('oak', rod((-.1, 0, .03), (.1, 0, .03), .008))), (b[0] - .25, 5.75, Z), 0); r.candle((b[0] + .1, 3.2, Z), .16, 3.4, 7, 5)
    r.add(G(('oak', boxat(0, -.015, 0, 2.8, .03, .10))) + many([(saw_().at(R=rot(0, 90, 0)).at((-1.2 + i * .30, -.04, .06)) if i < 3 else hammer_().at(R=rot(180, 0, 0)).at((-.25 + (i - 3) * .16, -.045, .1)) if i < 6 else chisel_(.2 + .02 * i).at(R=rot(180, 0, 0)).at((.35 + (i - 6) * .13, -.04, .10))) for i in range(13)]), (w / 2, 5.4, 1.62), -90)
    for i in range(9): x = w / 2 - .12 - .05 * (i % 4); r.add(G(('limed', box(.022, .24, 2.9 + .1 * (i % 3), .003).slide(i).at((0, 0, 1.45)))).at(R=rot(q.uniform(-1, 1), 5 + i * .4, 0)), (x - .18, 1.0 + i * .16, 0), 0)
    r.block(w / 2 - .3, 1.7, .7, 1.6, 2.8)
    for i in range(70): a = q.uniform(0, TAU); s = q.random() ** .7 * 1.5; x, y = b[0] - .85 + np.cos(a) * s * .75, b[1] + np.sin(a) * s * 1.3; x < w / 2 - .1 and r.add(G(('limed', shaving(q).tint((1.5, 1.35, 1.1)))), (x, y, .006), q.uniform(0, 360))
    r.kid('little-coffin', (coffin('ebony', .12, .33, False, 9) + colid('ebony', .33, True, 9)).at((0, -.06, -.95)) + G(('iron', rod((0, 0, -.31), (0, 0, 7.6), .004, 5))), (-1.5, 2.4, 3.1), rot(0, 0, 25), swing=dict(axis='z', amp=.05, period=4.4))
    # the great doorway. Its leaves are parts of their own (`gate-left`, `gate-right`): toggle them to open the way to the catacombs
    g, L, R = gates(); k = np.array([K] * 3); gy = d - .73; r.add(g.at(k=k), (0, gy, 0)); r.block(0, d - .55, 6.1, 2.4, 9)
    EMBER = (.34, .024, .003); L.add('glow', flatsheet(.018, 3.5, 9).at((1.127, .05, .01)), col=EMBER) # firelight, in the crack between them
    for n, s, l in (('left', -1, L), ('right', 1, R)): r.kid(f'gate-{n}', l.at(k=k), (s * 1.135 * K, gy + .04, .26 * K), open=dict(name=f'gate-{n}', axis='y', angle=s * 1.35, time=6.))
    r.node.add('glow', flatsheet(2.2 * K, .012, 9).at((0, gy - .02, .262 * K)), col=EMBER)
    does(r, (0, d - 1.75, 1.75), 1., 'Try the great doors', 'They do not move. Then, from the other side, something tries them too.', sound='rumble', name='gates')
    for s in (-1, 1): # candles that nobody has put there
        for i in range(9): x, y = s * (3.3 + q.uniform(0, 1.5)), d - 1.6 - q.uniform(-.9, 1.1); r.add(candle(q.uniform(.08, .38), q.uniform(.018, .034), seed=i, n=8), (x, y, 0))
        r.lamp((s * 3.8, d - 2.1, .55), (1, .52, .2), 6, 8, fire=True, halo=.16)
        for y in (8.4, 12.4): r.add(stick(1.1, 1.8) + candle(.2, .026, seed=int(y)).at((0, 0, 1.1)), (s * 2.6, y, 0), solid=(.2, .2), tall=1.2); r.lamp((s * 2.6, y, 1.42), (1, .55, .22), 4.5, 7, fire=True, halo=.13)
        r.lamp((s * 3.3, d - 4.4, 5.4), (1, .62, .34), 30, 13) # what picks the figures out
    r.lamp((0, d - 2.3, .6), (1, .12, .03), 17, 8, pulse=1.1); r.lamp((0, d - 2.2, 9.6), (.55, .72, 1), 22, 11)
    for x, y, z in ((-2.4, 3.2, 3.5), (3.0, 4.6, 3.6), (0, 7.6, 7.2)): r.add(lantern() + G(('iron', rod((0, 0, 0), (0, 0, h - 1.7 - z), .006, 5))), (x, y, z)); r.lamp((x, y, z - .44), (1, .64, .32), 32, 14, fire=True, halo=.12)
    for s in (-1, 1): r.lamp((s * 3.4, 10.5, 6.5), (.60, .72, 1), 14, 12)
    r.lamp((0, 4.5, 8.6), (.6, .72, 1), 10, 11); r.webs(4); r.fill = [.080, .072, .074]; r.haze = .42; spot(r, (0, 8.5, 9.4), (0, d - .4, 3.6), .62, (1, .80, .58), 230, 23); return r


# ---------- the glass eyes ----------
def eye(iris, rings=10, seg=18):
    """An eye one metre in radius, looking to the front. The drawing is in its vertices."""
    T = [0, .13, .165, .19, .30, .40, .44, .49, .62, .9, 1.3, 1.8, 2.4, np.pi] if seg > 30 else [0, .165, .19, .33, .43, .49, .9, 1.5, 2.3, np.pi]; a = np.linspace(0, TAU, seg + 1)[:-1]; P, C = [], []; q = rng(int(iris[0] * 999)); iris = np.array(iris)
    for t in T:
        R = 1 + .05 * np.exp(-(t / .36) ** 4); P.append(np.stack([np.sin(t) * np.cos(a) * R, np.full(seg, -np.cos(t) * R), np.sin(t) * np.sin(a) * R], 1)); k = q.uniform(.65, 1.4, seg)[:, None]; w = np.array([.86, .82, .74])
        C.append(np.repeat([[.004, .004, .005]], seg, 0) if t < .17 else iris * 1.5 * k if t < .31 else iris * k * .8 if t < .41 else np.repeat([iris * .12], seg, 0) if t < .45 else np.repeat([w], seg, 0) if t < 1.2 else w * np.stack([np.ones(seg), 1 - .35 * (k[:, 0] > 1.05), 1 - .4 * (k[:, 0] > 1.05)], 1))
    m = agree(grid(np.array(P), True)); m = fix(m, (0, 0, 0)) if False else m; c = np.concatenate(C); n = len(m.v); c = c if len(c) == n else c[np.argmin(((m.v[:, None] - np.concatenate(P)[None]) ** 2).sum(-1), 1)]; nn = m.v / np.linalg.norm(m.v, axis=1, keepdims=True); s = np.sign((m.n * nn).sum()); return G(('gloss', M(m.v, nn, m.uv, m.f if s > 0 else m.f[:, ::-1], c)))
def _chart():
    im = Image.new('RGB', (512, 1024), (232, 224, 200)); d = ImageDraw.Draw(im); y = 60
    for i, t in enumerate(('N', 'E W', 'E N T', 'I S E E', 'Y O U S E', 'E M E D O Y O', 'U S E E H I M T O O')): h = [240, 180, 135, 100, 76, 56, 42][i]; d.text((256, y + h / 2), t, (20, 18, 20), surfaces.font(IM, h), 'mm'); y += h + 22
    a = np.asarray(im, np.float32) / 255 * (.8 + .25 * np.asarray(Image.fromarray(u8(N(8, 14, 700, 5, .6))).resize((512, 1024)))[..., None] / 255.); return u8(a), None, None
surface('eye-chart', _chart, 1.)
def shop_eyes():
    r = room('eyes', 61); w, d, h = r.w, r.d, r.h; q = r.q; r.floor('boards', .12, .75).walls('paper-violet', 'ebony').ceiling('plaster', .5, 1.3, (.14, .16), wood='ebony'); W = [[] for _ in range(4)]
    def put(x, y, z, s, turn=0): W[q.integers(4)].append([round(float(v), 4) for v in (x, z, -y, s, np.radians(turn))])
    # cabinets of eyes on three walls, each in its own brass cup
    def cabinet(L_, p, a, seed):
        ys = [1.02, 1.32, 1.62, 1.92, 2.22]; g = drawers(L_, .90, round(L_ / .4), 5, .40, 'ebony', seed=seed, ajar=.05); g.add('ebony', boxat(0, 0, .90, L_ + .05, .44, .04, .012)); g += shelves(L_, 1.55, .20, [y - .94 for y in ys], 'ebony', seed=seed, bays=round(L_ / 1.1)).at((0, .09, .94)); R = rot(0, 0, a); n = round(L_ / .19)
        for j, y in enumerate(ys):
            for i in range(n):
                s = q.uniform(.024, .046); x = -L_ / 2 + (i + .5) * L_ / n
                if q.random() < .10: continue
                g.add('brass', lathe([(s * .85, 0), (s * .25, .008), (s * .20, .03), (s * .72, .05), (s * .80, .056), (s * .6, .052)], 9).at((x, .06, y))); c = R @ np.array([x, .06, 0]) + np.array(p); put(c[0], c[1], y + .046 + s * .72, s, a)
        r.add(g, p, a, solid=(L_, .46), tall=2.6); f = lambda x: R @ np.array([x, -.02, 0]) + np.array(p); r.node.add('jar', card(L_ - .1, 1.45).at(R=R).at(f(0) + [0, 0, .98]))
    cabinet(4.4, (0, d - .23, 0), 0, 1); cabinet(3.2, (-w / 2 + .23, 4.5, 0), 90, 2); cabinet(3.2, (w / 2 - .23, 4.5, 0), -90, 3)
    # the great eye on its stand
    c = (0, 5.0); r.add(G(('ebony', lathe([(.42, 0), (.42, .07), (.34, .11), (.12, .16), (.10, .30), (.17, .42), (.10, .52), (.13, .70), (.26, .78), (.28, .82), (0, .82)], 36)), ('brass', lathe([(.27, .80), (.40, .93), (.475, 1.08), (.49, 1.09), (.47, 1.11), (.38, .95)], 40).both(), tube([(np.cos(a) * .565, 0, 1.35 + np.sin(a) * .565) for a in np.linspace(0, TAU, 41)[:-1]], .014, 8, closed=True))), (*c, 0), solid=(.9, .9), tall=1.9); big = [[c[0], 1.35, -c[1], .50, 0.]]
    does(r, (c[0], c[1] - .3, 1.35), .55, 'Stare back', 'You blink first. So do two hundred others.'); r.lamp((c[0], c[1] - 1.3, 2.7), (.92, .90, 1), 1.25, 7)
    # the bench where they are blown: lamp, rods of coloured glass, a tray of blanks
    b = (w / 2 - .42, 1.9); r.add(table(1.7, .68, .80, 'ebony', 5), (*b, 0), -90, solid=(1.7, .68), tall=.85); Z = .80; r.candle((b[0] + .05, 2.3, Z), .15, 2.0, 6, 2); r.add(G(('oak', boxat(0, 0, 0, .34, .50, .03, .006))), (b[0], 1.6, Z))
    for i in range(12): put(b[0] - .11 + .11 * (i % 3), 1.42 + .12 * (i // 3), Z + .06, .034, q.uniform(-160, -20))
    for i in range(14): r.add(G(('gloss', rod((0, 0, .006), (.26, .02 * i % .05, .006), .005, 6).tint([(.3, .02, .02), (.02, .1, .35), (.05, .25, .08), (.4, .22, .05), (.7, .7, .66)][i % 5]))), (b[0] - .22, 2.45 + i * .013, Z))
    r.add(stool(.52), (b[0] - .75, 1.9, 0), solid=(.32, .32), tall=.55); r.add(chair('ebony'), (-2.6, 2.1, 0), 60, solid=(.45, .45), tall=1); r.add(G(('eye-chart', card(.62, 1.24).at((0, -.02, 0)))) + frame(.62, 1.24, .05, 'ebony'), (-w / 2, 2.0, 1.1), 90)
    # jars of them, and a mobile of eyes that looks down
    for i, (x, y) in enumerate(((-.6, 2.7),)): pass
    r.add(G(('ebony', lathe([(.30, 0), (.30, .03), (.05, .07), (.04, .66), (.32, .70), (.33, .73), (0, .73)], 28))), (-1.35, 3.2, 0), solid=(.6, .6), tall=.75); r.add(jar(.17, .42, None, 'brass'), (-1.35, 3.2, .73))
    for i in range(34): a, k = q.uniform(0, TAU), q.uniform(0, .115); put(-1.35 + np.cos(a) * k, 3.2 + np.sin(a) * k, .775 + .0098 * i * .9, .036, q.uniform(-60, 60))
    for i in range(11): a = i * 2.4; k = .25 + .09 * i ** .7 * 1.6; x, y, z = np.cos(a) * k * 1.4, 2.9 + np.sin(a) * k * 1.2, 2.45 + .06 * (i % 5); s = .055 + .012 * (i % 4); r.node.add('brass', rod((x, y, z + s), (x, y, h - .1), .0025, 4)); put(x, y, z, s, 0)
    for i, (ir, l) in enumerate(zip(((.10, .22, .42), (.09, .20, .07), (.20, .085, .02), (.30, .26, .16)), W)): r.kid(f'eyes-{i}', eye(ir), (0, 0, 0), watch=l)
    r.kid('great-eye', eye((.34, .20, .03), seg=72), (0, 0, 0), watch=big)
    r.add(lantern(), (-1.6, 5.6, h - .16)); r.lamp((-1.6, 5.6, h - .58), (1, .74, .48), 5.5, 8, fire=True, halo=.1); r.add(lantern(), (1.6, 5.6, h - .16)); r.lamp((1.6, 5.6, h - .58), (1, .74, .48), 5.5, 8, fire=True, halo=.1); r.lamp((0, d - 1.1, 2.0), (.80, .72, 1), 3, 5); r.lamp((-2.4, 1.6, 2.4), (.7, .6, 1), 2.5, 6); r.webs(4); r.shopwindow(-2.0, 1.4); r.shopwindow(2.0, 1.4); r.fill = [.058, .048, .070]; r.haze = .30; spot(r, (.3, 1.6, 3.2), (0, 5.4, 1.2), .8, (.95, .86, 1), 8, 11); return r


# ---------- the Museum of Board Games ----------
def _boards():
    im = Image.new('RGB', (2048, 1024), (60, 44, 30)); d = ImageDraw.Draw(im); F = lambda s: surfaces.font(IM, s); q = rng(5); ink = (30, 20, 16)
    def cell(i, bg): x, y = (i % 4) * 512, (i // 4) * 512; d.rectangle([x, y, x + 511, y + 511], bg); d.rectangle([x + 10, y + 10, x + 501, y + 501], None, ink, 4); return x, y
    x, y = cell(0, (214, 190, 140))
    for i in range(64): a, b = i % 8, i // 8; (a + b) % 2 and d.rectangle([x + 40 + a * 54, y + 40 + b * 54, x + 93 + a * 54, y + 93 + b * 54], (70, 26, 20))
    x, y = cell(1, (226, 206, 160))  # Shambles and ladders
    for i in range(64):
        a, b = i % 8, i // 8; n = (7 - b) * 8 + (a if b % 2 else 7 - a) + 1; X_, Y_ = x + 40 + a * 54, y + 40 + b * 54; d.rectangle([X_, Y_, X_ + 53, Y_ + 53], [(196, 120, 84), (120, 150, 120), (214, 184, 110), (228, 214, 180)][(a * 3 + b * 5) % 4], ink, 2); d.text((X_ + 6, Y_ + 2), str(n), ink, F(20))
    for a, b, c, e in ((90, 430, 160, 240), (300, 380, 250, 170), (400, 260, 440, 90)):
        v = np.array([c - a, e - b], float); v /= np.hypot(*v); p = np.array([-v[1], v[0]]) * 11; [d.line([x + a + s * p[0], y + b + s * p[1], x + c + s * p[0], y + e + s * p[1]], (60, 36, 20), 7) for s in (-1, 1)]; L_ = int(np.hypot(c - a, e - b)); [d.line([x + a + v[0] * t - p[0], y + b + v[1] * t - p[1], x + a + v[0] * t + p[0], y + b + v[1] * t + p[1]], (60, 36, 20), 5) for t in range(12, L_, 22)]
    for (a, b, c, e), col in (((200, 90, 120, 330), (40, 90, 50)), ((350, 130, 330, 440), (120, 30, 30))): d.line([(x + a + (c - a) * t + 24 * np.sin(t * 14), y + b + (e - b) * t) for t in np.linspace(0, 1, 50)], col, 15, 'curve'); d.ellipse([x + a - 13, y + b - 18, x + a + 15, y + b + 14], col)
    x, y = cell(2, (92, 58, 34))  # backgammon
    for i in range(12): X_ = x + 34 + i * 37; c = [(196, 160, 100), (120, 24, 24)][i % 2]; k = [(120, 24, 24), (196, 160, 100)][i % 2]; d.polygon([(X_, y + 30), (X_ + 36, y + 30), (X_ + 18, y + 225)], c); d.polygon([(X_, y + 482), (X_ + 36, y + 482), (X_ + 18, y + 287)], k)
    x, y = cell(3, (206, 186, 146))  # nine men's morris
    for k in (60, 125, 190): d.rectangle([x + k, y + k, x + 511 - k, y + 511 - k], None, ink, 7)
    for a, b, c, e in ((256, 60, 256, 190), (256, 321, 256, 451), (60, 256, 190, 256), (321, 256, 451, 256)): d.line([x + a, y + b, x + c, y + e], ink, 7)
    for k in (60, 125, 190): [d.ellipse([x + a - 12, y + b - 12, x + a + 12, y + b + 12], ink) for a in (k, 256, 511 - k) for b in (k, 256, 511 - k) if (a, b) != (256, 256)]
    x, y = cell(4, (60, 84, 78))  # the royal game of goose: a spiral
    for i in range(63): t = 6.2 * np.pi * np.sqrt(1 - i / 72); R = 36 * t / np.pi * .98; a, b = x + 256 + np.cos(t) * R, y + 256 + np.sin(t) * R; d.ellipse([a - 21, b - 21, a + 21, b + 21], [(222, 200, 150), (196, 120, 70), (150, 170, 140)][i % 3], ink, 2); d.text((a, b), str(i + 1), ink, F(22), 'mm')
    x, y = cell(5, (24, 20, 26))  # the Beast of Newent
    d.text((x + 256, y + 78), 'THE BEAST', (214, 60, 40), surfaces.font(UNI, 74), 'mm'); d.text((x + 256, y + 440), 'of Newent · 2 to 6 players', (214, 180, 110), F(36), 'mm'); d.ellipse([x + 140, y + 150, x + 372, y + 382], (50, 44, 56), (214, 180, 110), 5); [d.ellipse([x + c - 20, y + 232, x + c + 20, y + 272], (240, 220, 160)) or d.ellipse([x + c - 7, y + 244, x + c + 7, y + 262], (10, 5, 5)) for c in (212, 300)]; d.polygon([(x + 150, y + 200), (x + 120, y + 110), (x + 206, y + 162)], (50, 44, 56)); d.polygon([(x + 362, y + 200), (x + 392, y + 110), (x + 306, y + 162)], (50, 44, 56)); d.ellipse([x + 226, y + 290, x + 286, y + 330], (90, 60, 62))
    x, y = cell(6, (216, 194, 146))  # the spirit board
    d.text((x + 80, y + 70), 'YES', ink, surfaces.font(UNI, 50), 'mm'); d.text((x + 432, y + 70), 'NO', ink, surfaces.font(UNI, 50), 'mm')
    for j, s in enumerate(('ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ')): [d.text((x + 256 + np.sin((i - 6) * .155) * 220, y + 250 + j * 80 - np.cos((i - 6) * .155) * 110 + 60), c, ink, surfaces.font(IM, 48), 'mm') for i, c in enumerate(s)]
    d.text((x + 256, y + 395), '1 2 3 4 5 6 7 8 9 0', ink, F(44), 'mm'); d.text((x + 256, y + 460), 'NOT YET', ink, surfaces.font(UNI, 46), 'mm')
    x, y = cell(7, (222, 206, 166))  # a cross and circle race
    for i, (a, b, c) in enumerate(((0, 0, (150, 40, 34)), (1, 0, (44, 84, 60)), (1, 1, (190, 150, 60)), (0, 1, (40, 60, 110)))): X_, Y_ = x + 40 + a * 262, y + 40 + b * 262; d.rectangle([X_, Y_, X_ + 170, Y_ + 170], c, ink, 4); d.ellipse([X_ + 30, Y_ + 30, X_ + 140, Y_ + 140], (222, 206, 166), ink, 3)
    for i in range(11): [d.rectangle([a, b, a + 28, b + 38], None, ink, 2) for a, b in ((x + 213 + 29 * k, y + 40 + i * 39) for k in range(3))]; [d.rectangle([a, b, a + 38, b + 28], None, ink, 2) for a, b in ((x + 40 + i * 39, y + 213 + 29 * k) for k in range(3))]
    a = np.asarray(im, np.float32) / 255 * (.80 + .28 * np.asarray(Image.fromarray(u8(N(14, 7, 710, 5, .6))).resize((2048, 1024)))[..., None] / 255.); return u8(a), None, orm(.45)
surface('gameboards', _boards, 1.)
def gb(i): x, y = i % 4 / 4, 1 - (i // 4 + 1) / 2; return (x + .003, y + .005, x + .247, y + .495)
def boardgame(i, s=.44, folded=False): return G(('gameboards', fix(card(s, s, gb(i)).at((0, 0, -s / 2)).at(R=rot(-90, 0, 0)).at((0, 0, .019)), (0, 0, 1))), ('oak', boxat(0, 0, 0, s + .015, s + .015, .018, .004)))
def turned(p):
    """The corners of a turned shape rounded off, as sandpaper does."""
    from scipy.interpolate import PchipInterpolator as F; p = np.array(p, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) + 1e-6)]; t = np.sort(np.unique(np.r_[s, np.concatenate([np.linspace(a, b, 4)[1:-1] for a, b in zip(s, s[1:])])])); return [tuple(v) for v in np.c_[F(s, p[:, 0])(t), F(s, p[:, 1])(t)]]
def piece_(k, h, white):
    """A chessman of height h."""
    f = dict(pawn=[(0, 0), (.24, 0), (.25, .05), (.21, .09), (.23, .13), (.15, .19), (.09, .32), (.075, .56), (.16, .62), (.17, .65), (.09, .68), (.14, .76), (.155, .84), (.12, .94), (0, 1)], bishop=[(0, 0), (.20, 0), (.21, .04), (.17, .08), (.19, .11), (.12, .16), (.075, .30), (.065, .58), (.14, .63), (.07, .66), (.12, .74), (.115, .82), (.06, .92), (.02, .95), (.035, .97), (0, 1)], queen=[(0, 0), (.18, 0), (.19, .04), (.155, .07), (.17, .10), (.10, .15), (.065, .30), (.055, .64), (.12, .68), (.06, .71), (.09, .82), (.145, .92), (.12, .93), (.04, .95), (.035, .98), (0, 1)], king=[(0, 0), (.17, 0), (.18, .035), (.145, .065), (.16, .09), (.10, .14), (.062, .28), (.055, .62), (.115, .66), (.06, .69), (.085, .78), (.125, .88), (.06, .91), (0, .92)], rook=[(0, 0), (.24, 0), (.25, .05), (.20, .10), (.22, .14), (.14, .20), (.105, .36), (.10, .66), (.17, .73), (.18, .76), (.18, .88), (.12, .88), (.12, .84), (0, .84)])[k]
    m = 'limed' if white else 'ebony'; g = G((m, lathe(turned([(r_ * h, z * h) for r_, z in f]), 34, True)))
    if k == 'king': g.add(m, boxat(0, 0, .91 * h, .022 * h, .022 * h, .09 * h), boxat(0, 0, .945 * h, .07 * h, .02 * h, .022 * h))
    if k == 'queen': g.add(m, *[ball(.018 * h, 8).at((np.cos(a) * .125 * h, np.sin(a) * .125 * h, .935 * h)) for a in np.arange(8) * TAU / 8])
    if k == 'rook': g.add(m, *[box(.06 * h, .065 * h, .075 * h, .006).at((np.cos(a) * .15 * h, np.sin(a) * .15 * h, .905 * h), rot(0, 0, np.degrees(a) + 90)) for a in np.arange(6) * TAU / 6])
    if k == 'bishop': g.add('dark', box(.012 * h, .2 * h, .05 * h, 0).at((.05 * h, -.03 * h, .86 * h), rot(0, 28, 0)).at(k=(1, .5, 1)))
    return g
def die(s, seed=0):
    g = G(('gloss', box(s, s, s, s * .12).tint((.72, .66, .52)))); dots = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (1, 1), (-1, 1), (1, -1), (-1, 0), (1, 0)]}
    for n, R in ((1, rot(0, 0, 0)), (6, rot(180, 0, 0)), (2, rot(90, 0, 0)), (5, rot(-90, 0, 0)), (3, rot(0, 90, 0)), (4, rot(0, -90, 0))): g.add('flat', *[lathe([(s * .085, 0), (s * .05, .004 * s), (0, .004 * s)], 14).at((x * s * .25, y * s * .25, s * .5)).at(R=R).tint((.02, .015, .015)) for x, y in dots[n]])
    return g
_G = [(f'g{i}', t.split('|'), c, k, f) for i, (t, c, k, f) in enumerate((('FOX &|GEESE', '#4a1c18', '#e0c080', IM), ('SHAMBLES|& LADDERS', '#20402f', '#e8d09a', IM), ('THE BEAST', '#17131c', '#d24a30', UNI), ('LAST ORDERS', '#5a3a18', '#f0dcae', IM), ('MONKS', '#26304a', '#d8c890', UNI), ('BLACK DOG', '#111111', '#c8b080', UNI), ('LAKE', '#1c3c46', '#c8dcd0', IM), ('ONION FAYRE', '#5a2440', '#f0d0c0', IM), ('DRAUGHTS', '#7a2a1a', '#f2deb0', IM), ('LOST|CHILDREN', '#c2b48c', '#2a1c14', IM), ('MOONSKIN', '#3a3a5a', '#e6e2ff', IM), ('GOOSE', '#8a7a3a', '#20180c', IM), ('YOUR TURN', '#d8ccb0', '#7a1a14', IM), ('STILL|YOUR TURN', '#d8ccb0', '#7a1a14', IM), ('WHIST', '#28442a', '#e8d8a0', IM), ('SARDINES', '#3a4a58', '#e8e0c8', IM)))]
GT = lettering('gamebox', _G)
def gamebox(q, w=.36):
    k = q.integers(16); h = q.uniform(.045, .085); c = [_G[k][2]]; return G(('flat', box(w, .26, h, .004).at((0, 0, h / 2)).tint(c[0])), ('gamebox', card(w * .96, h * .94, GT[f'g{k}']).at((0, -.1312, h * .03)))), h
def shop_games():
    r = room('games', 71); w, d, h = r.w, r.d, r.h; q = r.q; r.floor('boards', .16, .7).walls('paper-blue', 'oak').ceiling('plaster', .6, 1.4); 
    # the floor of the room is the board
    S = .95; cx, cy = 0, 4.85
    for i in range(8):
        for j in range(8): x, y = cx + (i - 3.5) * S, cy + (j - 3.5) * S; dark = (i + j) % 2; r.node.add('ebony' if dark else 'limed', box(S - .012, S - .012, .02, .004).slide(i * 9 + j).at((x, y, .001)).tint([q.uniform(.8, 1.1) * (1.6 if dark else 1.)] * 3))
    r.node.add('oak', *[boxat(*p, .0, *s, .016, .004) for p, s in (((cx, cy - 4 * S - .06), (8 * S + .24, .10)), ((cx, cy + 4 * S + .06), (8 * S + .24, .10)), ((cx - 4 * S - .06, cy), (.10, 8 * S)), ((cx + 4 * S + .06, cy), (.10, 8 * S)))])
    kn = carving('knight'); K = {}; at = lambda c, n: (cx + ('abcdefgh'.index(c) - 3.5) * S, cy + (n - 4.5) * S); hs = dict(pawn=.95, bishop=1.55, queen=1.72, king=1.88, rook=1.22, knight=1.4)
    # a game that was left with one move to go
    for k, sq, wh in (('king', 'h8', 0), ('rook', 'g8', 0), ('pawn', 'h7', 0), ('pawn', 'g7', 0), ('knight', 'f7', 1), ('queen', 'a8', 0), ('pawn', 'a7', 0), ('bishop', 'b7', 0), ('pawn', 'b6', 0), ('knight', 'c6', 0), ('king', 'g1', 1), ('rook', 'f1', 1), ('pawn', 'h2', 1), ('pawn', 'g2', 1), ('pawn', 'a2', 1), ('bishop', 'b2', 1), ('rook', 'a1', 1), ('pawn', 'c4', 1), ('queen', 'h4', 1)):
        g = kn[wh] if isinstance(kn, (list, tuple)) else kn; x, y = at(sq[0], int(sq[1])); turn = (180 if wh else 0) + q.uniform(-9, 9); hh = hs[k]
        if k == 'knight': z = max(m.v[:, 2].max() for _, m in g.l); g = G(*[('limed' if wh else 'ebony', M(m.v, m.n, m.v[:, [0, 2]] * 1.1, m.f, (m.c * 1.0 if m.c is not None else None))) for _, m in g.l]).at(k=(hh / z,) * 3)
        else: g = piece_(k, hh, wh)
        r.add(g, (x, y, .01), turn, solid=(.44, .44), tall=hh)
    fallen = piece_('pawn', .95, 1).at(R=rot(90, 0, 0)).at((0, .45, .22)); r.add(fallen, (*at('e', 5), .01), 35)
    # cases of old boards round the walls
    for i, (x, b) in enumerate(((-3.3, 0), (-2.2, 4), (-1.1, 7), (0, 5), (1.1, 1), (2.2, 3), (3.3, 2))): s = .86 if b != 5 else 1.05; r.add(G(('gameboards', card(s, s, gb(b)).at((0, -.012, 0)))) + frame(s, s, .06, 'oak' if i % 2 else 'brass'), (x, d, 1.62 + .05 * (i % 2)))
    for i, y in enumerate((2.6, 4.6, 6.6)):
        g = shelves(1.7, 2.3, .34, (.10, .48, .86, 1.24, 1.62, 2.0), seed=i, bays=2)
        for z in (.10, .48, .86, 1.24, 1.62, 2.0):
            for x in (-.42, .42):
                top = z
                while top < z + (.27 if z < 2 else .16) and q.random() < .93: b, t = gamebox(q, q.uniform(.34, .5)); g += b.at((x + q.uniform(-.1, .1), .0, top), rot(0, 0, q.uniform(-7, 7))); top += t
        r.add(g, (w / 2 - .2, y, 0), -90, solid=(1.8, .4), tall=2.3)
    for y in (2.4, 6.2): r.add(counter(1.8, .5, .78, 'oak', seed=int(y)), (-w / 2 + .3, y, 0), 90, solid=(1.8, .6), tall=.95); r.add(boardgame(3 if y < 3 else 2, .42), (-w / 2 + .3, y - .4, .79), 85); r.add(boardgame(0 if y < 3 else 4, .42), (-w / 2 + .3, y + .35, .79), 95); [r.add(G(('gloss', lathe([(0, 0), (.018, 0), (.019, .006), (.016, .009), (0, .008)], 14).tint((.02, .02, .02) if i % 2 else (.75, .7, .58)))), (-w / 2 + .3 + q.uniform(-.18, .18), y + q.uniform(-.6, .55), .81)) for i in range(16)]
    # the spirit board
    t = (-w / 2 + .72, 4.35); r.add(G(('oak', lathe([(.0, .68), (.42, .68), (.44, .70), (.42, .725), (0, .725)], 36), lathe([(.24, 0), (.24, .03), (.07, .08), (.045, .4), (.08, .66), (0, .68)], 18))), (*t, 0), solid=(.8, .8), tall=.75); r.add(boardgame(6, .54), (*t, .725), 90); p = [(np.cos(a) * .055, np.sin(a) * .055 + .025 * np.sin(a) ** 3 * -1) for a in np.linspace(0, TAU, 19)[:-1]]; r.kid('planchette', G(('ebony', board(p, .010, .003, holes=[[(np.cos(a) * .017, np.sin(a) * .017) for a in np.linspace(0, TAU, 11)[:-1]]]).at(R=rot(-90, 0, 0)).at((.13, 0, .022))), ('brass', *[ball(.006, 7).at((.13 + np.cos(a) * .04, np.sin(a) * .04, .012)) for a in (1, 3, 5)])), (t[0] - .05, t[1], .745), swing=dict(axis='y', amp=.75, period=11)); r.candle((t[0] - .22, t[1] + .33, .725), .10, 1.6, 5, 4); does(r, (*t, .78), .34, 'Put a finger on the planchette', 'It spells out your next move, then your last one.')
    for i, (x, y, s) in enumerate(((3.15, 1.35, .42), (2.75, .95, .30), (-3.3, d - .55, .5))): r.add(die(s, i).at(R=rot([0, 90, 180][i], 90 * i, 0)), (x, y, s / 2), [18, -30, 40][i], solid=(s * 1.2, s * 1.2), tall=s)
    for x, y in ((-1.9, 3.2), (1.9, 3.2), (-1.9, 6.6), (1.9, 6.6)): r.add(lantern(), (x, y, h - .2)); r.lamp((x, y, h - .62), (1, .70, .40), 5, 8, fire=True, halo=.09)
    r.lamp((0, d - 1.2, 3.0), (1, .75, .48), 4, 7); r.webs(6); r.shopwindow(-2.6, 1.5); r.shopwindow(2.3, 1.5); r.fill = [.050, .058, .072]; r.haze = .32; spot(r, (-2.6, 1.8, 3.8), (1.2, 6.2, .5), .85, (.80, .86, 1), 30, 13); return r


# ---------- the bird stuffer ----------
def glassdome(R, H): t = np.linspace(0, np.pi / 2, 9); return G(('dome', lathe([(R, .03)] + [(R * np.cos(a), H - R + np.sin(a) * R) for a in t], 32, True)), ('ebony', lathe([(0, 0), (R * 1.14, 0), (R * 1.16, .014), (R * 1.10, .028), (R * 1.04, .032), (0, .032)], 36)))
def perch(h, seed=0): q = rng(seed); return G(('timber', tube([(0, 0, 0), (.01, .01, h * .5), (-.01, 0, h - .012)], [.022, .016, .018], 8), tube([(-.12, .01, h - .012), (0, 0, h - .010), (.12, -.01, h - .014)], [.012, .017, .011], 8), tube([(0, 0, h * .55), (.06, .03, h * .75), (.10, .05, h * .78)], [.012, .008, .003], 6))) + many([G(('linen', ball(.03, 7, (1, 1, .4)).at((np.cos(a) * .06, np.sin(a) * .06, .004)).tint((.14, .2, .07)))) for a in q.uniform(0, TAU, 5)])
def feather(l=.2, col=(.2, .14, .1)): return G(('linen', sheet(lambda u, v: np.stack([(u - .5) * l * .20 * np.sin(np.clip(v * 1.15 + .02, 0, 1) * np.pi) ** .6, l * .10 * v * v - .01 * np.abs(u - .5), l * v], -1), 4, 9).tint(col)), ('wax', tube([(0, 0, -l * .15), (0, l * .1 * .25, l * .5), (0, l * .1, l)], [.0016, .0011, .0003], 4)))
def nest(seed):
    q = rng(seed); g = G()
    for i in range(80): a = q.uniform(0, TAU); s = q.uniform(.5, 1.1); z = q.uniform(0, .05); R = .055 + z * .8 + q.uniform(0, .02); g.add('timber', tube([(np.cos(a + t * s) * R, np.sin(a + t * s) * R, z + q.uniform(-.008, .008)) for t in (0, .33, .66, 1)], .0022, 3))
    c = [(.25, .42, .42), (.55, .45, .32), (.6, .58, .5)][seed % 3]; return g + many([G(('gloss', lathe([(.0145 * np.sin(t) * (1 + .16 * np.cos(t)), -.020 * np.cos(t)) for t in np.linspace(0, np.pi, 9)], 12, True).at((np.cos(a) * .02, np.sin(a) * .02, .024), rot(80, 0, np.degrees(a))).tint(c))) for a in (0, 2.1, 4.2)])
def shop_birds():
    r = room('birds', 81); w, d, h = r.w, r.d, r.h; q = r.q; r.floor('boards', .16, .8).walls('paper-green', 'oak', .8).ceiling('plaster', .55, 1.3); P = f'{AREAS}/mews.glb'
    B = {k: many(list(borrow(P, f'owl-{k}', 'owl').values())) for k in ('barn', 'tawny', 'eagle', 'snowy', 'grey')}; C = many(list(borrow(f'{AREAS}/scarecrows.glb', 'crow', 'crow').values()))
    size = lambda g: (min(m.v[:, 2].min() for _, m in g.l), max(m.v[:, 2].max() for _, m in g.l), max(np.abs(m.v[:, :2]).max() for _, m in g.l)); print({k: [round(float(x), 2) for x in size(g)] + [sum(len(m.f) for _, m in g.l)] for k, g in {**B, 'crow': C}.items()}, flush=True); B['crow'] = C
    def dome(k, x, y, z, turn, i, watch=True, ph=.12, turnable=True):
        g = B[k]; lo, hi, rr = size(g); feet = max(0., 0. - lo) if lo > -.02 else 0.; R = rr + .05; H = ph + hi + .10
        r.add(glassdome(R, H) + perch(ph, i).at((0, 0, .03)), (x, y, z)); r.kid(f'bird-{i}', g, (x, y, z + .03 + ph), rot(0, 0, turn), **(dict(face=1) if watch else {}))
    # a long case down the middle of the room, and stands round it
    r.add(counter(2.6, .8, .74, 'oak', seed=2), (.1, 5.3, 0), solid=(2.7, .9), tall=1.4); Z = .75; dome('barn', -.75, 5.3, Z, 20, 0); dome('tawny', .1, 5.35, Z, -15, 1); dome('grey', .95, 5.28, Z, 40, 2)
    for i, (k, x, y, tn) in enumerate((('eagle', -2.7, 6.9, 40), ('snowy', 2.7, 7.0, -40))): r.add(G(('ebony', lathe([(.32, 0), (.32, .05), (.22, .09), (.18, .60), (.30, .66), (.31, .70), (0, .70)], 32))), (x, y, 0), solid=(.65, .65), tall=1.5); dome(k, x, y, .70, tn, 3 + i)
    # crows along a beam and on the shelves
    for i, (x, tn) in enumerate(((-2.2, 30), (-1.2, -10), (.9, 15), (1.7, -35))): r.kid(f'crow-{i}', C, (x, 3.23, 2.82), rot(0, 0, tn), face=1)
    r.node.add('oak', beam((-w / 2, 3.25, 2.77), (w / 2, 3.25, 2.77), .09, .09, bev=.01, sub=6, sag=.01, seed=4))
    g = shelves(6.2, 2.2, .40, (.10, .72, 1.34), seed=3, bays=5); r.add(g, (0, d - .22, 0), solid=(6.2, .42), tall=2.3); 
    for i, x in enumerate(np.linspace(-2.75, 2.75, 9)): (r.add(nest(i), (x, d - .25, .72)) if i % 3 else r.add(jar(.08, .30, many([feather(.3, c).at((np.cos(a) * .03, np.sin(a) * .03, .03), rot(8, 0, np.degrees(a))) for a, c in zip(np.arange(7), [(.2, .14, .1), (.5, .45, .36), (.05, .05, .07)] * 3)]), None), (x, d - .25, .72)))
    for i, x in enumerate((-2.4, -1.2, 1.2, 2.4)): k = ['snowy', 'barn', 'tawny', 'barn'][i]; dome(k, x, d - .27, 1.34, [20, 5, -10, -25][i], 9 + i, ph=.05)
    for i in range(6): r.add(jar(.09, .28, ('liquid', (.35, .30, .14)), 'brass', .8), (-2.8 + i * 1.12, d - .25, .10)); r.add(jar(.07, .2, ('linen', [(.4, .3, .2), (.6, .55, .45), (.12, .1, .1)][i % 3]), 'oak', .7), (-2.5 + i * 1.12, d - .22, .10))
    # the bench: wire, glass eyes, a bird not yet finished
    b = (w / 2 - .42, 4.5); r.add(table(2.4, .72, .82, 'oak', 4), (*b, 0), -90, solid=(2.4, .72), tall=.85); Z = .82; lo, hi, rr = size(B['tawny']); r.add(B['tawny'].at((0, 0, -lo)).at(R=rot(88, 0, 0)).at((0, .15, .10)), (b[0] - .02, 4.4, Z), -100); r.candle((b[0] + .15, 3.6, Z), .15, 2.0, 6, 3); r.add(G(('steel', *[tube([(.02 * i, 0, .003), (.03 + .02 * i, .10, .005), (.02 * i, .2, .003)], .0012, 4) for i in range(6)])), (b[0] - .22, 5.0, Z)); r.add(G(('gloss', *[ball(.008, 8).at((q.uniform(-.05, .05), q.uniform(-.05, .05), .010)).tint((.35, .16, .01)) for i in range(18)])) + saucer(), (b[0] - .2, 3.95, Z)); r.add(crate(.3, .24, .14, 8), (b[0], 5.45, Z), 15); [r.add(feather(q.uniform(.1, .2), [(.2, .14, .1), (.5, .45, .36), (.05, .05, .07)][i % 3]).at(R=rot(88, 0, 0)), (b[0] - .3 - q.random() ** 2 * 1.6, 4.5 + q.uniform(-1.3, 1.3), .012 + i * 2e-4), q.uniform(0, 360)) for i in range(38)]
    r.add(G(('steel', *[tube([(0, -.10, .06), (0, -.02, .10), (0, .10, .05), (0, .20, .0)], .004, 5), tube([(0, -.05, .10), (0, -.09, .19), (0, -.12, .20)], .004, 5), tube([(0, 0, .09), (.09, .04, .13), (.24, .10, .09), (.32, .16, .05)], .003, 4), tube([(0, 0, .09), (-.09, .04, .13), (-.24, .10, .09), (-.32, .16, .05)], .003, 4), rod((0, 0, .09), (0, 0, -.12), .004, 5)]), ('oak', boxat(0, 0, -.14, .12, .12, .02))), (b[0] + .05, 5.0, Z + .14), -70)
    r.add(stool(.55), (b[0] - .78, 4.5, 0), solid=(.34, .34), tall=.6); does(r, (.1, 5.3, 1.15), .5, 'Tap on the glass', 'Nothing moves. When you look away, something taps back.')
    for i, (y, z) in enumerate(((2.0, 1.5), (2.7, 1.5), (6.0, 1.5), (6.7, 1.5), (2.35, 2.2), (6.35, 2.2))): 
        g = frame(.44, .54, .05, 'ebony') + G(('linen', card(.44, .54).at((0, .0, 0)).tint((.75, .68, .52)))) + many([feather(.26, [(.2, .14, .1), (.45, .4, .32), (.05, .05, .07), (.35, .2, .08)][(i + j) % 4]).at(k=(1, .15, 1)).at((-.12 + .08 * j, -.012, .12)) for j in range(4)]); r.add(g, (-w / 2, y, z - .25), 90)
    r.add(shelves(2.2, 1.1, .36, (.10, .58), seed=8, bays=2), (-w / 2 + .2, 4.35, 0), 90, solid=(2.2, .4), tall=1.7); dome('tawny', -w / 2 + .26, 3.85, 1.18, 90, 20, ph=.05); dome('barn', -w / 2 + .26, 4.75, 1.18, 90, 21, ph=.05)
    for i in range(6): r.add(nest(10 + i), (-w / 2 + .22, 3.45 + .36 * i, .58 if i % 2 else .10))
    r.add(lantern(), (.1, 4.4, h - .2)); r.lamp((.1, 4.4, h - .62), (1, .70, .40), 6.5, 9, fire=True, halo=.11); r.lamp((-2.6, 6.2, 2.6), (1, .72, .42), 3.4, 6); r.lamp((2.6, 6.2, 2.6), (1, .72, .42), 3.4, 6); r.lamp((0, d - 1.2, 2.5), (1, .74, .46), 4, 6); r.lamp((-2.4, 1.8, 2.5), (.6, .78, 1), 2.4, 6); r.lamp((2.6, 4.2, 2.5), (1, .70, .40), 4, 6); r.lamp((-2.7, 4.4, 2.3), (1, .70, .40), 3, 5); r.webs(6); r.shopwindow(1.6, 1.5); r.fill = [.050, .055, .042]; r.haze = .35; spot(r, (.4, 2.6, 3.5), (0, 6.0, .9), .8, (1, .82, .58), 26, 12); return r
