"""The ghost railway: python halt.py [object ...] for the halt, python halt.py train [object ...] for the train.

Everything on the line has its origin at rail-top height, on the middle of the track. Trains face -y here (+z in the game).
"""
import sys, inspect, numpy as np
import lib, surfaces, sculpt
from lib import *
from surfaces import st, N
from fayre import boards, torn, bulbs, CREAM, GREEN, RED

Ca = 'cabin/files/cabin-latin-700-normal'; Ry = 'rye/files/rye-latin-400-normal'; IM = 'im-fell-english/files/im-fell-english-latin-400-normal'; SIGN = {}; W_, K_, G_ = '#e8e0cc', '#181614', '#d9b45a'
def _rows():
    rows = []
    def put(name, x, y, w, h, g, words): SIGN[name] = (x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024, w / h); rows.append(((x, y, x + w - 1, y + h - 1), g, words))
    put('name', 0, 0, 1024, 270, W_, [('CULVER STREET', Ca, 128, K_, None, .33, 0), ('HALT', Ca, 128, K_, None, .75, 0)]); put('beware', 0, 270, 512, 250, W_, [('BEWARE', Ca, 84, '#9c2a1e', None, .27, 0), ('OF THE', Ca, 44, K_, None, .53, 0), ('TRAINS', Ca, 84, '#9c2a1e', None, .78, 0)])
    put('times', 512, 270, 340, 500, W_, [('TIME TABLE', IM, 54, K_, None, .10, 0), ('LEDBURY', Ca, 34, K_, None, .23, 0), ('DYMOCK', Ca, 34, K_, None, .32, 0), ('NEWENT', Ca, 34, K_, None, .41, 0), ('GLOUCESTER', Ca, 34, K_, None, .50, 0), ('LAST TRAIN', Ca, 44, '#9c2a1e', None, .67, 0), ('13 JULY 1959', IM, 46, K_, None, .78, 0), ('it does not stop', IM, 40, K_, None, .91, 0)])
    put('number', 0, 520, 512, 200, '#141414', [('1959', Ca, 190, G_, None, .5, 0)]); put('date', 0, 720, 512, 150, '#8f8674', [('1885', IM, 130, '#2a251e', None, .5, 0)]); put('third', 0, 870, 256, 130, '#4a2a1c', [('3', Ry, 120, G_, None, .5, 0)]); put('where', 256, 870, 600, 130, W_, [('NEWENT . NOWHERE', Ca, 56, K_, None, .5, 0)]); return rows
_R = _rows(); surface('halt-signs', lambda: surfaces.lettered(_R, (1024, 1024)), 1.); CREDIT = 'Made in Blender for Newent in 3D. Brick and concrete from Poly Haven (CC0). Letters: Cabin, Rye and IM Fell English (SIL Open Font Licence).'


def _ballast():
    a, b = surfaces.cells(26, 3); c2, d2 = surfaces.cells(47, 4); h = np.maximum(st(0, .35, b - a) * (1 - a * .5), st(0, .3, d2 - c2) * .7); t = N(26, 26, 5) * .6 + N(60, 60, 6) * .4; c = surfaces.mix((.16, .14, .12), (.44, .41, .37), t) * (.25 + .85 * h)[..., None]; c = surfaces.mix(c, (.30, .17, .09), st(.4, .7, N(5, 5, 7, 4)) * .55); c = surfaces.mix(c, (.13, .17, .06), st(.52, .7, N(4, 4, 8, 5)) * .85); return surfaces.u8(c), surfaces.nor(h, 5.), surfaces.orm(.92)
surface('ballast', _ballast, 1.6)
for k, c, r in (('loco-green', (.13, .27, .18), .38), ('loco-black', (.075, .075, .078), .38), ('loco-red', (.50, .10, .07), .36), ('coach-brown', (.27, .13, .08), .28), ('coach-cream', (.78, .70, .52), .30), ('coach-roof', (.36, .37, .37), .42)): surface(k, (lambda c, r, i: lambda: surfaces.iron(c, r, 40 + i, .15))(c, r, int(r * 100)), 1.4)
surface('window', None, 1., pbr=dict(baseColorFactor=[.75, .62, .36, .20], roughnessFactor=.12, metallicFactor=0.), emissiveFactor=[.30, .20, .08], alphaMode='BLEND', doubleSided=True); surface('inside', surfaces.timber, .9, emissiveFactor=[.55, .36, .15], glow=True); surface('fire', None, 1., pbr=dict(baseColorFactor=[.9, .3, .05, 1], roughnessFactor=1., metallicFactor=0.), emissiveFactor=[1., .32, .06])


def sign(name, w, h=None): x0, y0, x1, y1, r = SIGN[name]; return card(w, h or w / r, (x0, y0, x1, y1)).at((0, -.002, 0))
def rivets(pts, nr, r=.011): return [] if L.far else [lathe([(r, 0), (r * .8, r * .55), (0, r * .75)], 5, True).at(p, along(nr)) for p in pts]
def line(a, b, step): a, b = np.array(a, float), np.array(b, float); n = max(2, int(np.linalg.norm(b - a) / step) + 1); return [a + (b - a) * t for t in np.linspace(0, 1, n)]
def ylathe(prof, n, y0=0., x=0., z=0.): return lathe(prof, n).at((x, y0, z), rot(-90, 0, 0))     # (radius, y) pairs: a turned thing lying along y


# ---------- the train ----------
WHEEL, CRANK = .705, .305
def wheelset(r, spokes, crank=None, gauge=1.435, solid_=False):
    """Two wheels on an axle lying along x, centred. crank: angles of the pins (left, right) from straight up, turning forward."""
    out = {'rust': [], 'loco-black': [], 'iron': []}
    for s in (-1, 1):
        put = lambda m, dx=0.: m.at(R=rot(0, 90 * s, 0)).at((s * (gauge / 2 - .03 + dx), 0, 0)); seg = 40
        out['iron'].append(put(lathe([(r - .055, .0), (r + .028, .0), (r + .028, .022), (r + .002, .034), (r - .003, .135), (r - .055, .135)], seg))); out['loco-black'].append(put(lathe([(r - .10, .12), (r - .10, .015), (r - .055, .015)], seg))); out['loco-black'].append(put(lathe([(r - .055, .125), (r - .10, .12)], seg)))
        if solid_: out['loco-black'].append(put(lathe([(r - .09, .05), (r * .55, .085), (r * .3, .06), (.09, .09), (.09, .15), (0, .15)], 24))); out['loco-black'].append(put(lathe([(0, .0), (.09, .0), (r * .5, .04), (r - .09, .03)], 24)))
        else:
            for i in range(spokes): a = i * TAU / spokes; d = np.array([np.cos(a), np.sin(a), 0]); out['loco-black'].append(put(beam(d * .10 + [0, 0, .07], d * (r - .09) + [0, 0, .07], .050, .036, bev=.014)))
        out['loco-black'].append(put(lathe([(0, .0), (.125, .0), (.13, .02), (.13, .15), (.10, .17), (0, .17)], 20)))
        if crank is not None:
            a = crank[0 if s > 0 else 1]; p = np.array([0, -np.sin(a), np.cos(a)]) * CRANK; X = s * (gauge / 2 + .10); q = np.array([X, 0, 0]); out['loco-black'].append(beam(q, q + p * 1.28, .16, .14, (1, 0, 0), bev=.03)); out['iron'].append(rod(q + p, q + p + [s * .16, 0, 0], .045, 12)); out['iron'].append(rod(q + p + [s * .15, 0, 0], q + p + [s * .17, 0, 0], .062, 12))
            g = np.linspace(-.62, .62, 13) + a + np.pi; o = np.r_[np.stack([np.sin(g) * (r - .08), np.cos(g) * (r - .08)], 1), np.stack([np.sin(g) * (r - .27), np.cos(g) * (r - .27)], 1)[::-1]]; o = np.r_[np.stack([np.sin(g) * (r - .08), np.cos(g) * (r - .08)], 1), [[np.sin(a + np.pi + .55) * .40, np.cos(a + np.pi + .55) * .40], [np.sin(a + np.pi - .55) * .40, np.cos(a + np.pi - .55) * .40]]]; out['loco-black'].append(board(o * [-1, 1], .09, .012).at(R=rot(z=-90)).at((s * (gauge / 2 + .055), 0, 0)))
    out['iron'].append(rod((-gauge / 2, 0, 0), (gauge / 2, 0, 0), .075, 12)); return out


AXLES = (-2.30, -.06, 2.42)
def engine():
    n = Node('ghost-engine', wheelRadius=WHEEL, crankRadius=CRANK, axleZ=[2.30, .06, -2.42], pins=dict(l=[CRANK, 0], r=[0, CRANK]), solid=solid_box(2.6, 3.6, 9.2)); g, k = 'loco-green', 'loco-black'; q = np.random.default_rng(1)
    for i, y in enumerate(AXLES): a = n.kid(Node(f'axle-{i + 1}', (0, y, WHEEL))); [a.add(m, *l) for m, l in wheelset(WHEEL, 14, (0., np.pi / 2)).items()]
    for s, nm, o in ((1, 'l', (0, 0, CRANK)), (-1, 'r', (0, -CRANK, 0))):
        r = n.kid(Node(f'rod-{nm}', (s * .900, 0 + o[1], WHEEL + o[2])))
        for a, b in zip(AXLES[:-1], AXLES[1:]): r.add('iron', beam((0, a + .10, 0), (0, b - .10, 0), .035, .105, bev=.012), beam((s * .012, a + .16, 0), (s * .012, b - .16, 0), .028, .055, bev=.006))
        r.add('iron', *[lathe([(.0, -.035), (.105, -.035), (.115, -.02), (.115, .02), (.105, .035), (0, .035)], 18).at((0, a, 0), rot(0, 90, 0)) for a in AXLES], *[box(.05, .06, .07, .012).at((0, a, .125)) for a in AXLES])
    # frames, running plate, buffer beams
    for s in (-1, 1): n.add(k, board([(-4.0, .55), (4.05, .50), (4.05, 1.26), (-4.0, 1.26)], .03, .004).at(R=rot(z=90)).at((s * .60, 0, 0)), beam((s * 1.27, -4.0, 1.18), (s * 1.27, 4.1, 1.18), .025, .17, bev=.004)); n.add('rust', *[box(.20, .34, .30, .02).at((s * .68, y, WHEEL)) for y in AXLES])
    n.add(k, box(2.58, 8.1, .035, .006).at((0, .05, 1.27))); n.add('loco-red', *[box(2.50, .06, .46, .012).at((0, y, 1.04)) for y in (-4.05, 4.12)])
    for y, s in ((-4.08, -1), (4.15, 1)):
        R = rot(90 if s < 0 else -90, 0, 0)
        for x in (-.87, .87): n.add(k, lathe([(.17, 0), (.17, .03), (.12, .05), (.115, .20), (.095, .22), (.095, .32)], 20).at((x, y, 1.06), R)); n.add('iron', lathe([(.06, .30), (.06, .42), (.20, .43), (.215, .45), (.20, .475), (.10, .495), (0, .50)], 24).at((x, y, 1.06), R)); n.add(k, *rivets([(x + .13 * a, y + s * .03, 1.06 + .13 * b) for a in (-1, 1) for b in (-1, 1)], (0, s, 0), .018))
        n.add('iron', tube([(0, y, 1.06), (0, y + s * .14, 1.08), (.03, y + s * .20, 1.02), (0, y + s * .17, .94), (-.02, y + s * .11, .97)], .024, 8), *[tube([(0, y + s * .16, .95 - i * .075), (.016 * (-1) ** i, y + s * .17, .91 - i * .075), (0, y + s * .16, .875 - i * .075)], .014, 6) for i in range(4)]); n.add(k, tube([(.35, y, .92), (.35, y + s * .10, .95), (.35, y + s * .16, .86), (.36, y + s * .13, .62), (.33, y + s * .05, .56)], .028, 8))
        n.add(k, *rivets([p for x in (-1.15, -.45, .45, 1.15) for p in line((x, y + s * .03, .88), (x, y + s * .03, 1.22), .11)], (0, s, 0)))
    # boiler, smokebox and door
    B = 2.14; n.add(g, ylathe([(.66, -2.75), (.66, 1.4)], 40, z=B), ylathe([(.675, -1.3), (.675, -1.22)], 40, z=B)); n.add(k, ylathe([(.0, -3.66), (.62, -3.66), (.72, -3.64), (.735, -3.60), (.735, -2.75), (.66, -2.74)], 44, z=B), board([(-.72, 1.28), (.72, 1.28), (.60, B - .3), (-.60, B - .3)], .8, .01).at((0, -3.18, 0)))
    n.add(k, ylathe([(0, -3.86), (.18, -3.85), (.36, -3.80), (.47, -3.73), (.50, -3.66)], 36, z=B), *[beam((-.50, -3.73, B + z), (.06, -3.855, B + z), .03, .055, (0, 0, 1), bev=.01) for z in (-.19, .19)], rod((-.50, -3.71, B - .30), (-.50, -3.71, B + .30), .022, 8)); n.add('iron', rod((0, -3.84, B), (0, -3.94, B), .025, 10), beam((0, -3.92, B), (.10, -3.92, B - .22), .022, .03, (0, 1, 0)), beam((0, -3.95, B), (-.14, -3.95, B - .16), .022, .03, (0, 1, 0))); n.add(k, *rivets([(.665 * np.cos(a), -3.655, B + .665 * np.sin(a)) for a in np.linspace(0, TAU, 40, endpoint=False)], (0, -1, 0)))
    n.add(k, box(.62, .03, .19, .006).at((0, -3.80, B + .395), rot(14, 0, 0))); n.add('halt-signs', sign('number', .60, .18).at((0, -.016, -.09)).at((0, -3.80, B + .395), rot(14, 0, 0)))
    # chimney, dome, safety valve, whistle
    n.add(k, lathe([(.36, 2.74), (.27, 2.84), (.215, 2.94), (.20, 3.10), (.205, 3.40)], 28).at((0, -3.18, 0))); n.add('gold', lathe([(.205, 3.38), (.26, 3.42), (.275, 3.47), (.255, 3.56), (.20, 3.60), (.17, 3.58), (.165, 3.4)], 28).at((0, -3.18, 0))); n.add('dark', disc(.168, 20).at((0, -3.18, 3.42))); n.add(g, lathe([(.42, 2.70), (.34, 2.80), (.31, 2.90), (.31, 3.10), (.27, 3.24), (.16, 3.33), (0, 3.36)], 30, True).at((0, -1.0, 0))); n.add('gold', lathe([(.27, 2.74), (.19, 2.84), (.135, 2.98), (.115, 3.14), (.135, 3.20), (.11, 3.25), (.09, 3.18), (0, 3.18)], 24).at((0, .62, 0)), *[lathe([(.0, 0), (.02, 0), (.02, .07), (.034, .08), (.034, .18), (.02, .20), (0, .21)], 10).at((x, 1.18, 2.80 + (x > 0) * .03)) for x in (-.14, .14)])
    # panniers with rounded tops
    for s in (-1, 1):
        t = np.linspace(0, np.pi / 2, 7); o = np.r_[[(.50, 1.72), (1.17, 1.72), (1.20, 1.76)], np.stack([1.05 + .15 * np.cos(t), 2.52 + .15 * np.sin(t)], 1), [(.46, 2.67)]]; o = o * [s, 1]; n.add(g, board(o, 4.6, .012).at((0, -1.02, 0))); n.add(g, *[beam((s * .62, y, 2.70), (s * .62, y + .001, 2.76), .22, .28, (0, 1, 0), bev=.02) for y in (-2.6,)]); n.add(g, lathe([(.17, 0), (.17, .07), (.12, .10), (0, .11)], 20).at((s * .86, -2.45, 2.67)))
        for y in (-3.27, -2.1, -.95, .2, 1.22): n.add(g, *rivets(line((s * 1.202, y, 1.80), (s * 1.202, y, 2.50), .075), (s, 0, 0), .010))
        n.add(g, *rivets(line((s * 1.202, -3.27, 1.79), (s * 1.202, 1.22, 1.79), .085) + line((s * 1.202, -3.27, 2.51), (s * 1.202, 1.22, 2.51), .085), (s, 0, 0), .010)); n.add('iron', rod((s * 1.27, -3.1, 2.42), (s * 1.27, 1.0, 2.42), .016, 8), *[rod((s * 1.20, y, 2.42), (s * 1.27, y, 2.42), .014, 6) for y in (-3.05, -1.7, -.4, .95)]); n.add('rust', tube([(s * .74, 1.0, 1.62), (s * .95, .6, 1.52), (s * .97, -1.6, 1.52), (s * .78, -2.4, 1.70)], .032, 8), tube([(s * 1.02, 1.5, 1.24), (s * 1.02, 1.5, .85), (s * .92, 1.3, .72), (s * .92, .7, .72)], .028, 8), lathe([(.07, 0), (.09, .04), (.09, .18), (.05, .24), (0, .24)], 12).at((s * 1.02, 1.5, .78)))
        n.add(k, *[beam((s * 1.02, y, z), (s * 1.24, y, z), .30, .03, bev=.006) for y in (2.1, -3.5) for z in (.52, .86)], *[beam((s * 1.02, y + e, 1.25), (s * 1.02, y + e, .5), .02, .04, (0, 1, 0)) for y in (2.1, -3.5) for e in (-.14, .14)], box(.34, .5, .35, .02).at((s * .92, -1.2, 1.46)))
    # cab and bunker
    for s in (-1, 1):
        t = np.linspace(0, np.pi / 2, 6); cut = [(1.75, 3.05), (1.75, 2.16)] + [(1.75 + .10 * (1 - np.cos(a)) , 2.16 - .10 * np.sin(a)) for a in t[1:]] + [(2.55 + .10 * np.sin(a), 2.06 + .10 * (1 - np.cos(a))) for a in t] + [(2.65, 3.05)]; side = [(1.30, 1.28), (4.05, 1.28), (4.05, 2.50), (2.98, 2.62), (2.98, 3.05)]; o = [(1.30, 1.28), (4.05, 1.28), (4.05, 2.48), (3.05, 2.60), (2.95, 3.05), (2.65, 3.05)] + cut[::-1][1:-1] + [(1.75, 3.05), (1.30, 3.05)]; n.add(g, board(np.array(o), .035, .006).at(R=rot(z=90)).at((s * 1.20, 0, 0))); n.add('iron', *[rod((s * 1.245, y, 1.45), (s * 1.245, y, 2.95), .017, 8) for y in (1.68, 2.72)]); n.add(k, box(.035, .66, .27, .008).at((s * 1.232, 3.45, 1.95))); n.add('halt-signs', sign('number', .62, .235).at((0, 0, -.118)).at(R=rot(z=90 * s)).at((s * 1.254, 3.45, 1.95)))
    port = [np.stack([x + .19 * np.cos(np.linspace(0, TAU, 22)[:-1]), 2.72 + .19 * np.sin(np.linspace(0, TAU, 22)[:-1])], 1) for x in (-.78, .78)]; tt = np.linspace(0, np.pi, 15); arch_ = np.stack([1.19 * np.cos(tt), 3.05 + .28 * np.sin(tt)], 1); n.add(g, board(np.r_[[(-1.19, 1.28), (1.19, 1.28)], arch_], .03, .004, holes=port).at((0, 1.31, 0)), board(np.r_[[(-1.19, 1.28), (1.19, 1.28)], [(1.19, 2.3), (-1.19, 2.3)]], .03, .004).at((0, 3.02, 0)), board(np.r_[[(-1.19, 1.28), (1.19, 1.28)], [(1.19, 2.50), (-1.19, 2.50)]], .035, .006).at((0, 4.06, 0))); n.add('gold', *[tube(np.stack([p[:, 0], p[:, 0] * 0 + 1.285, p[:, 1]], 1), .016, 6, closed=True) for p in port]); n.add('glass', *[disc(.18, 16).at((x, 1.30, 2.72), rot(90, 0, 0)) for x in (-.78, .78)])
    rf = sheet(lambda u, v: np.stack([(u - .5) * 2.68, 1.05 + v * 2.15, 3.06 + .31 * np.cos((u - .5) * np.pi) ** .8], -1), 20, 3); n.add(k, rf, M(rf.v - [0, 0, .03], -rf.n, rf.uv, rf.f[:, ::-1]), *[tube(np.stack([(np.linspace(0, 1, 17) - .5) * 2.68, np.full(17, y), 3.05 + .31 * np.cos((np.linspace(0, 1, 17) - .5) * np.pi).clip(0) ** .8], 1), .025, 6) for y in (1.05, 3.2)])
    n.add('dark', box(2.2, .02, 1.7).at((0, 1.36, 2.1))); n.add('iron', box(1.1, .04, 1.2, .02).at((0, 1.40, 2.05)), *[lathe([(0, 0), (.075, 0), (.085, .02), (.075, .035), (0, .035)], 14).at((x, 1.43, z), rot(-90, 0, 0)) for x, z in ((-.3, 2.75), (0, 2.8), (.3, 2.75), (-.55, 2.5))], *[tube([(x, 1.42, z), (x, 1.62, z + .05), (x + .15, 1.68, z + .02)], .016, 6) for x, z in ((-.4, 2.4), (.35, 2.45), (0, 2.55))], rod((.0, 1.43, 1.62), (.55, 1.50, 2.2), .02, 6)); n.add('fire', disc(.17, 14).at((0, 1.43, 1.78), rot(-90, 0, 0))); n.add('lamp', *[]); q2 = np.random.default_rng(3); coal = []
    for i in range(60 if not L.far else 14): a = q2.uniform(.10, .22) * (1 if not L.far else 2); m = ball(a, 6); m = m.bend(lambda v: v * (1 + .35 * np.sign(noise(v + i, .2, 4))[:, None] * .4)); coal.append(m.at((q2.uniform(-1.0, 1.0), q2.uniform(3.2, 3.95), 2.42 + q2.uniform(-.05, .16))))
    n.add('dark', *coal, box(2.2, .95, .1, 0).at((0, 3.54, 2.36)))
    for x, y, z in ((-.72, -4.0, 1.52), (.72, -4.0, 1.52), (0, -3.60, 2.98)): L_ = [lathe([(.10, -.14), (.11, -.12), (.11, .10), (.075, .15), (.045, .17), (.045, .21), (0, .22)], 14).at((x, y, z)), tube([(x - .09, y, z + .10), (x - .08, y, z + .29), (x + .08, y, z + .29), (x + .09, y, z + .10)], .010, 5)]; n.add(k, *L_, lathe([(.088, 0), (.088, .05), (.075, .05)], 16).at((x, y - .09, z), rot(90, 0, 0)), box(.09, .03, .16).at((x, y, z - .19))); n.add('lamp', lathe([(.076, .0), (.06, .02), (0, .03)], 14, True).at((x, y - .12, z), rot(90, 0, 0)))
    n.add('rust', *[beam((x, y, 1.0), (x, y, .28), .05, .09, (0, 1, 0), bev=.01) for x in (-.72, .72) for y in (-3.75, 3.85)]); return n


# passengers ------------------------------------------------------------------------------------------
def _ghost(kind):
    """A pale seated passenger facing -y, turned to look out, seat at z = 0. Kinds: man (hat), woman (cloche), child, clerk (no face)."""
    from sculpt import Clay, V, euler, biggest, smoothed, normals, proud, mix, hexc
    c = Clay((-.36, -.62, -.20), (.36, .26, 1.02), .0052); k = .78 if kind == 'child' else 1.; c.ball((0, .02, .10 * k), (.17 * k, .15 * k, .13 * k), k=.05); c.ball((0, .03, .34 * k), (.165 * k, .115 * k, .24 * k), k=.06); c.ball((0, .02, .48 * k), (.195 * k, .10 * k, .10 * k), k=.06); c.cone((0, .015, .54 * k), (0, .0, .66 * k), .055 * k, .05 * k, .03)
    for s in (-1, 1): c.tube([(s * .19 * k, .02, .49 * k), (s * .235 * k, -.02, .26 * k), (s * .12 * k, -.24 * k, .17 * k), (s * .05 * k, -.31 * k, .15 * k)], [.058 * k, .047 * k, .038 * k, .034 * k], .025); c.tube([(s * .09 * k, .0, .06), (s * .10 * k, -.40 * k, .08), (s * .10 * k, -.44 * k, -.18)], [.085 * k, .068 * k, .05 * k], .03); [c.cone((s * (.05 + .012 * i) * k, -.32 * k, .155 * k), (s * (.02 + .012 * i) * k, -.375 * k, .13 * k), .012 * k, .009 * k, .008) for i in range(4)]
    h = V(0, -.015, .775 * k); K = 1.12 if kind == 'child' else 1.; r = V(.078, .096, .108) * k * K; c.ball(h, r, k=.02); c.ball(h + V(0, -.028, -.052) * k, (.058 * k, .066 * k, .068 * k), k=.03); c.cone(h + V(0, -.088, .010) * k, h + V(0, -.114, -.030) * k, .010 * k, .015 * k, .012)
    if kind != 'clerk':
        for s in (-1, 1): c.ball(h + V(s * .033, -.094, .012) * k, (.023 * k, .022 * k, .019 * k), k=.014, op='sub')
        c.ball(h + V(0, -.098, -.066) * k, (.020 * k, .016 * k, (.022 if kind == 'woman' else .010) * k), k=.008, op='sub')
    if kind in ('man', 'clerk'): c.ball(h + V(0, .0, .070) * k, (.125, .140, .012), euler(-4), k=.01); c.cone(h + V(0, .005, .075), h + V(0, .01, .155), .092, .078, .012)
    if kind == 'woman': c.ball(h + V(0, .012, .030), (.100, .112, .108), k=.012); c.ball(h + V(0, -.02, .012), (.112, .125, .016), euler(-14), k=.012); [c.ball(h + V(s * .080, .0, -.035), (.028, .05, .05), k=.02) for s in (-1, 1)]; c.ball(h + V(.075, -.04, .035), .026, k=.008)
    if kind == 'child': c.ball(h + V(0, .02, .03) * k, (.092, .108, .102), k=.012); [c.tube([h + V(s * .08, .03, .0), h + V(s * .115, .035, -.06), h + V(s * .105, .02, -.15)], [.024, .022, .008], .012) for s in (-1, 1)]
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); cl = v[:, 2] < .60 * k; v = v + n * (cl * (noise(v * [1, 1, .35], .06, 4, 3) * .008))[:, None]; n = normals(v, f); p = proud(v, f, n, 14, .004); col = np.tile(hexc('#b9c4c6'), (len(v), 1)); col[cl] = hexc({'man': '#6d777c', 'woman': '#8f9a98', 'child': '#a3aaa4', 'clerk': '#565f66'}[kind]); hat = v[:, 2] > h[2] + .052 * k; col[hat & (kind != 'child')] = hexc('#4a5257'); col = col * (.80 + .35 * p)[:, None]
    if kind != 'clerk': e = np.min([np.linalg.norm(v - (h + V(s * .033, -.090, .012) * k), axis=1) for s in (-1, 1)], 0); col = mix(col, (.02, .02, .025), st(.026 * k, .015 * k, e)); col = mix(col, (.04, .04, .05), st(.020, .010, np.linalg.norm(v - (h + V(0, -.098, -.066) * k), axis=1)))
    return v, f, dict(pale=np.clip(col, 0, 1)), np.full(len(v), .9)


def ghost(kind):
    s = sculpt.carve(f'ghost-{kind}', lambda: _ghost(kind), 1700, 512, .012, 260, src=inspect.getsource(_ghost) + kind)['pale']; KIND[s] = (None, dict(emissiveFactor=[.34, .42, .46], glow=True)); return s, sculpt.piece(f'ghost-{kind}')


def coach():
    n = Node('ghost-coach', wheelRadius=.50, solid=solid_box(2.7, 3.7, 15.)); H = 7.4; W = 1.32; z0, z1 = 1.08, 3.10; br, cr, k = 'coach-brown', 'coach-cream', 'loco-black'; wins = [(-6.55, .5), (-4.75, 1.0), (-3.05, 1.0), (-1.35, 1.0), (.35, 1.0), (2.05, 1.0), (3.75, 1.0), (6.35, .8)]; doors = (-5.75, 5.25)
    def rect(c, w, a, b, r=.05): t = np.linspace(0, np.pi / 2, 4); X, Z = w / 2 - r, (b - a) / 2 - r; m = (a + b) / 2; return np.concatenate([np.stack([c + sx * X + r * np.cos(t + o), m + sz * Z + r * np.sin(t + o)], 1) for sx, sz, o in ((1, 1, 0), (-1, 1, np.pi / 2), (-1, -1, np.pi), (1, -1, 1.5 * np.pi))])
    for s in (-1, 1):
        R = rot(z=90 * s); at = lambda m: m.at(R=R).at((s * W, 0, 0)); holes = [rect(s * y, w, 1.98, 2.80) for y, w in wins] + [rect(s * y, .5, 1.98, 2.80) for y in doors]; n.add(br, at(board([(-H, z0), (H, z0), (H, 1.90), (-H, 1.90)], .05, .004))); n.add(cr, at(board([(-H, 1.90), (H, 1.90), (H, z1), (-H, z1)], .05, .004, holes=holes)))
        n.add(br, *[at(beam((-H, -.035, z), (H, -.035, z), .02, .045, bev=.006)) for z in (1.12, 1.90, 2.88, 3.06)], *[at(tube(np.c_[h_[:, 0], np.full(len(h_), -.03), h_[:, 1]], .014, 5, closed=True)) for h_ in holes]); xs = sorted([y + d * (w / 2 + .14) for y, w in wins for d in (-1, 1)]); n.add(br, *[at(beam((s * y, -.032, 1.12), (s * y, -.032, 3.06), .035, .016, (0, 1, 0), bev=.004)) for y in xs])
        for y in doors: n.add(k, *[at(beam((s * y + d, -.028, 1.10), (s * y + d, -.028, 2.92), .010, .008, (0, 1, 0), bev=0)) for d in (-.34, .34)]); n.add('gold', at(tube([(s * y + .42, -.03, 1.70), (s * y + .42, -.09, 1.74), (s * y + .42, -.09, 2.36), (s * y + .42, -.03, 2.40)], .013, 6)), at(ball(.022, 8).at((s * y + .27, -.05, 1.80)))); n.add('halt-signs', at(sign('third', .26, .14).at((s * y, -.028, 1.50)))); n.add(k, at(box(.75, .22, .03).at((s * y, -.12, .72))))
        n.add('window', *[at(card(w, .82).at((s * y, 0, 1.98))) for y, w in wins + [(y, .5) for y in doors]]); n.add('halt-signs', at(sign('where', 1.5, .19).at((s * -.5, -.034, 2.885)))); n.add(k, beam((s * 1.1, -H, .98), (s * 1.1, H, .98), .10, .22, bev=.012), at(box(14.2, .28, .035).at((0, -.05, .44))))
        n.add(k, *[beam((s * 1.0, a, .88), (s * .9, b, .42), .04, .06) for a, b in ((-2.4, -1.3), (2.4, 1.3))], beam((s * .9, -1.3, .42), (s * .9, 1.3, .42), .05, .07))
    for s in (-1, 1):
        t = np.linspace(0, np.pi, 17); n.add(br, board(np.r_[[(-W, z0), (W, z0)], np.stack([W * np.cos(t), z1 + .44 * np.sin(t)], 1)], .05, .006).at((0, s * H, 0))); n.add(k, box(2.5, .08, .34, .012).at((0, s * (H + .05), 1.0)))
        for x in (-.87, .87): R = rot(90 if s < 0 else -90, 0, 0); n.add('iron', lathe([(.11, 0), (.10, .06), (.05, .08), (.05, .20), (.20, .21), (.21, .23), (.18, .25), (0, .27)], 20).at((x, s * (H + .09), 1.06), R))
        n.add(k, tube([(.4, s * (H + .05), 1.0), (.4, s * (H + .2), 1.02), (.4, s * (H + .22), .7)], .03, 8)); n.add('iron', tube([(-.95, s * (H + .03), 1.3), (-.95, s * (H + .09), 1.3), (-.95, s * (H + .09), 3.0)], .012, 6))
    w = lambda u: (u - .5) * 2.76; r = sheet(lambda u, v: np.stack([w(u), (v - .5) * (2 * H + .1), z1 + .46 * np.clip(1 - (w(u) / 1.40) ** 2, 0, 1) ** .62 + .01], -1), 22, 14); n.add('coach-roof', r); n.add('inside', M(r.v - [0, 0, .05], -r.n, r.uv, r.f[:, ::-1])); n.add('coach-roof', *[lathe([(.09, 0), (.13, .02), (.13, .06), (.05, .10), (0, .10)], 14).at((x, y, z1 + .40)) for y in np.linspace(-6, 6, 7) for x in (-.42, .42)], *[rod((s * W, -H, z1 - .0), (s * W, H, z1 - .0), .025, 6) for s in (-1, 1)])
    # inside: floor, seats back to back, lamps
    n.add('inside', box(2.5, 14.7, .04, 0).at((0, 0, 1.12)), *[box(2.5, .04, 2.0, 0).at((0, y, 2.1)) for y in (-5.32, 4.82)]); n.add('cloth', *[box(.98, .46, .14, .03).at((s * .72, y + d * .40, 1.52)) for y in SEATS for d in (-1, 1) for s in (-1, 1)], *[box(.98, .12, .80, .03).at((s * .72, y, 1.92)) for y in SEATS for s in (-1, 1)], col='#6a3a34'); n.add('lamp', *[ball(.07, 10).at((0, y, 3.28)) for y in (-3.9, -2.2, -.5, 1.2, 2.9)])
    for i, y in enumerate((-4.9, 4.9)):
        b = n.kid(Node(f'bogie-{i + 1}', (0, y, 0)))
        for s in (-1, 1): b.add(k, board([(-1.75, .56), (-1.45, .72), (-.5, .74), (-.35, .52), (.35, .52), (.5, .74), (1.45, .72), (1.75, .56), (1.75, .74), (1.2, .92), (-1.2, .92), (-1.75, .74)], .05, .008).at(R=rot(z=90)).at((s * .98, 0, 0))); b.add('rust', *[box(.18, .26, .28, .03).at((s * 1.04, a, .50)) for a in (-1.2, 1.2)], *[lathe([(.09, i_ * .05) if i_ % 2 else (.055, i_ * .05) for i_ in range(8)], 12).at((s * .98, a, .48)) for a in (-.2, .2)], *[tube([(s * .98, a - .5, .86), (s * .98, a, .78), (s * .98, a + .5, .86)], .03, 6) for a in (-1.2, 1.2)])
        b.add(k, box(2.0, .5, .2, .02).at((0, 0, .82)))
        for j, a in enumerate((-1.2, 1.2)): x = b.kid(Node(f'bogie-{i + 1}-axle-{j + 1}', (0, a, .50))); [x.add(m, *l) for m, l in wheelset(.50, 0, None, solid_=True).items() if l]
    kinds = ('man', 'woman', 'child', 'clerk')
    for nm, plan in (('ghosts-a', ((0, 1, 1, 0), (1, -1, -1, 1), (2, 1, -1, 3), (2, -1, 1, 1), (3, 1, 1, 2), (4, -1, -1, 0), (4, 1, 1, 1))), ('ghosts-b', ((0, -1, 1, 3), (1, 1, 1, 2), (1, 1, -1, 1), (3, -1, -1, 0), (3, 1, -1, 0), (4, -1, 1, 1)))):
        g = n.kid(Node(nm))
        for seat, side, d, kd in plan: s, m = ghost(kinds[kd]); g.add(s, m.at((side * .80, SEATS[seat] + d * .36, 1.60), rot(z=side * 72)))
    return n
SEATS = (-3.9, -2.2, -.5, 1.2, 2.9)
engine.shade = coach.shade = dict(ground=False, damp=.35, reach=.9, strength=.62)


# ---------- the halt ----------
def platform():
    """Six metres of timber platform; the edge towards the line faces -y, top at 0.95."""
    n = Node('halt-platform', solid=solid_box(6, .95, 3), top=.95); q = np.random.default_rng(2)
    for i in range(20):
        if i in (13,): continue
        t = q.uniform(.75, 1.05); n.add('timber', box(.292, 2.86, .05, .007, 2).slide(i).tint([t, t, t]).at((-3 + .15 + i * .30, .06, .925 + q.normal(0, .003)), rot(q.normal(0, .3), 0, q.normal(0, .25))))
    n.add('paint', *[box(1.98, .16, .055, .01).slide(i).at((-2 + i * 2, -1.42, .925)) for i in range(3)], col=CREAM); n.add('timber', *[beam((-3, y, .80), (3, y, .80), .12, .20, bev=.012, seed=int(y * 3 + 9)) for y in (-1.25, 0, 1.25)], *[beam((x, y, -.35), (x, y, .72), .20, .20, (0, 1, 0), bev=.015, seed=int(x + y * 3 + 20)) for x in (-2.0, 0, 2.0) for y in (-1.25, 1.25)], *[beam((x, -1.15, .15), (x, 1.15, .65), .05, .14, seed=int(x + 4)) for x in (-2., 0, 2.)], *[beam((x, y, .72), (x + d * .55, y, .25), .07, .10, seed=int(x + 7)) for x in (-2., 0, 2.) for y in (-1.33,) for d in (-1, 1) if abs(x + d) < 3]); n.add('dark', box(5.9, .02, .7, 0).at((0, 1.05, .30)))
    n.add('paint', *[beam((x, 1.42, .3), (x, 1.42, 2.05), .10, .10, (0, 1, 0), bev=.012, seed=int(x + 5)) for x in (-2., 0, 2.)], *[beam((-3, 1.42, z), (3 if z > 1.6 else 1.1, 1.42, z - (0 if z > 1.6 else .0)), .05, .11, bev=.01, seed=int(z * 9), sag=.02) for z in (1.48, 1.98)], col=CREAM); return n


def ramp():
    """Three metres down to the ground, from the platform's end at x = -1.5 to x = 1.5."""
    n = Node('halt-ramp', top=.95, solid=dict(shape='ramp', size=[3, .95, 3])); q = np.random.default_rng(4); R = rot(0, np.degrees(np.arctan(.95 / 3)), 0)
    for i in range(10): t = q.uniform(.75, 1.05); n.add('timber', box(.308, 2.86, .05, .007).slide(i).tint([t] * 3).at((-1.5 + .15 + i * .30, .06, .925 - (.15 + i * .30) * .95 / 3), R))
    n.add('timber', *[beam((-1.5, y, .80), (1.5, y, -.15), .12, .18, seed=int(y * 5 + 9)) for y in (-1.25, 0, 1.25)], *[beam((-.6, y, -.3), (-.6, y, .5), .18, .18, (0, 1, 0), seed=3) for y in (-1.25, 1.25)]); n.add('paint', beam((-1.5, 1.42, .3), (-1.5, 1.42, 2.05), .1, .1, (0, 1, 0)), beam((1.35, 1.42, -.2), (1.35, 1.42, 1.15), .1, .1, (0, 1, 0)), beam((-1.5, 1.42, 1.98), (1.4, 1.42, 1.08), .05, .11), beam((-1.5, 1.42, 1.48), (1.4, 1.42, .58), .05, .11), beam((-1.5, -1.42, .925), (1.5, -1.42, -.02), .16, .055), col=CREAM); return n


def shelter():
    """A corrugated iron pagoda, 5.5 x 2.4, open at the front, standing on the platform (its floor is z = 0)."""
    n = Node('halt-shelter', solid=dict(shape='walls', at=[[0, 1.12, 5.2, .1], [-2.6, 0, .1, 2.3], [2.6, 0, .1, 2.3], [-1.95, -1.12, 1.3, .1], [1.95, -1.12, 1.3, .1]], height=2.2)); w, d, h = 2.6, 1.12, 2.15; q = np.random.default_rng(5)
    def cor(a, b, z0, z1, seed, dent=.0):  # an upright corrugated wall from a to b
        a, b = np.array(a, float), np.array(b, float); l = np.linalg.norm(b - a); t = (b - a) / l; nn = np.array([t[1], -t[0]]); k = int(l / .076)
        def f(u, v): o = .012 * np.sin(u * k * TAU) + dent * np.exp(-((u - .4) / .15) ** 2 - ((v - .35) / .2) ** 2); return np.stack([a[0] + t[0] * u * l + nn[0] * o, a[1] + t[1] * u * l + nn[1] * o, z0 + (z1 - z0) * v], -1)
        return sheet(f, k * 4, 5) if not L.far else grid(np.stack([f(np.array([0, 1.]), np.array([v, v])) for v in (0, 1.)]))
    n.add('rust2', cor((w, d), (-w, d), 0, h, 1, .06), cor((-w, d), (-w, -d), 0, h, 2), cor((w, -d), (w, d), 0, h, 3, -.05), cor((-w, -d), (-1.3, -d), 0, h, 4), cor((1.3, -d), (w, -d), 0, h, 5, .05), cor((-1.3, -d), (1.3, -d), 1.95, h, 6)); n.add('timber', *[beam((x, y, 0), (x, y, h), .08, .08, (0, 1, 0), seed=int(x * 3 + y)) for x in (-w + .05, -1.3, 0, 1.3, w - .05) for y in (d - .06, -d + .06) if (x, y) != (0, -d + .06)], *[beam((-w, y, z), (w, y, z), .07, .07, seed=int(z * 5)) for y in (d - .05, -d + .05) for z in ((h - .04,) if y < 0 else (.9, h - .04))])
    # the roof: skirts that sweep outward, then a steeper cap with a ridge
    def skirt(p, q_, r, s_, bow):  # p-q lower edge, s-r upper edge
        p, q_, r, s_ = (np.array(e, float) for e in (p, q_, r, s_)); l = np.linalg.norm(q_ - p); k = int(l / .09)
        def f(u, v): v = np.asarray(v, float); lo = p + (q_ - p) * u[..., None]; up = s_ + (r - s_) * u[..., None]; m = lo + (up - lo) * v[..., None]; m[..., 2] += -bow * np.sin(np.pi * v) + .012 * np.sin(u * k * TAU) + .10 * (np.abs(u * 2 - 1) ** 4) * (1 - v) ** 2; return m
        return sheet(f, k * 4, 6) if not L.far else sheet(f, 8, 12)
    E, F, zb, zt = w + .30, d + .32, h - .02, 2.72; a, b, zr = 2.0, .34, 3.02
    for s in (1, -1): n.add('rust2', skirt((s * E, s * -F, zb)[:3] if False else (-s * E, -s * F, zb), (s * E, -s * F, zb), (s * a, -s * b, zt), (-s * a, -s * b, zt), .12), skirt((s * E, -s * F, zb), (s * E, s * F, zb), (s * a, s * b, zt), (s * a, -s * b, zt), .12), skirt((-s * a, -s * b, zt), (s * a, -s * b, zt), (s * 1.85, 0, zr), (-s * 1.85, 0, zr), .03), skirt((s * a, -s * b, zt), (s * a, s * b, zt), (s * 1.85, 0, zr), (s * 1.85, 0, zr), .02))
    n.add('rust', tube([(-1.95, 0, zr + .06), (-1.8, 0, zr), (1.8, 0, zr), (1.95, 0, zr + .06)], .045, 8), *[tube([(x * E, y * F, zb + .10), (x * (E + a) / 2, y * (F + b) / 2, (zb + zt) / 2 - .10), (x * a, y * b, zt)], .03, 6) for x in (-1, 1) for y in (-1, 1)]); n.add('timber', box(4.6, .36, .04).at((0, .86, .46)), *[box(.05, .32, .44).at((x, .86, .22)) for x in (-2., 0, 2.)], *[box(.17, 2.2, .03, .004).slide(i).at((-2.5 + i * .18, 0, .015)) for i in range(29) if i != 9]); n.add('timber', box(.62, .03, .9).at((-1.95, -1.17, 1.35))); n.add('halt-signs', sign('times', .56, .82).at((-1.95, -1.19, .94))); n.add('lamp', ball(.05, 10).at((0, 0, 2.05))); n.add('iron', rod((0, 0, 2.08), (0, 0, 2.7), .008, 5), lathe([(.16, 0), (.04, .08), (0, .1)], 14).at((0, 0, 2.08)), col='#4a7a60'); return n


def nameboard():
    n = Node('halt-sign', solid=solid_box(3.1, 2.4, .2)); n.add('paint', *[beam((x, .06, -.3), (x, .06, 2.38), .11, .11, (0, 1, 0), bev=.012, seed=int(x + 4)) for x in (-1.35, 1.35)], *[lathe([(.0, 2.38), (.08, 2.38), (.07, 2.42), (.03, 2.45), (.055, 2.51), (0, 2.57)], 12).at((x, .06, 0)) for x in (-1.35, 1.35)], col=CREAM); n.add('timber', *[box(.28, .035, 3.0, .006).at(R=rot(0, 90, 0)).slide(i).at((0, -.015, 1.52 + i * .283)) for i in range(3)]); n.add('halt-signs', sign('name', 2.94, .80).at((0, -.036, 1.40))); n.add('loco-black', *[beam((-1.52, -.03, z), (1.52, -.03, z), .05, .05, bev=.01) for z in (1.37, 2.23)], *[beam((x, -.03, 1.37), (x, -.03, 2.23), .05, .05, (0, 1, 0), bev=.01) for x in (-1.5, 1.5)]); return n


def lamp():
    n = Node('halt-lamp', solid=dict(shape='cylinder', radius=.12, height=3.)); n.add('iron', lathe([(.13, -.2), (.13, .18), (.09, .22), (.075, .26), (.055, .7), (.07, .74), (.045, .80), (.038, 2.25), (.06, 2.28), (.03, 2.34), (.03, 2.42)], 14), rod((-.28, 0, 2.18), (.28, 0, 2.18), .013, 6), *[beam([.10 * np.cos(a), .10 * np.sin(a), 2.42], [.17 * np.cos(a), .17 * np.sin(a), 2.80], .014, .014) for a in np.arange(6) * TAU / 6], lathe([(.20, 2.80), (.19, 2.83), (.09, 2.95), (.07, 2.97), (.07, 3.02), (.03, 3.06), (0, 3.10)], 6), lathe([(0, 2.42), (.115, 2.42), (.115, 2.44)], 6), col='#5d7a6c'); n.add('glass', lathe([(.10, 2.44), (.165, 2.80)], 6)); n.add('lamp', lathe([(0, 2.47), (.035, 2.50), (.045, 2.58), (.02, 2.68), (0, 2.69)], 10, True)); n.add('paint', box(.62, .02, .13, .004).at((0, -.18, 2.52)), col=CREAM); return n


def bench():
    n = Node('halt-bench', solid=solid_box(1.8, .85, .55)); n.add('paint', *[box(1.8, .075, .03, .006).slide(i).at((0, -.18 + i * .088, .44 + (.012 if i in (0, 4) else 0))) for i in range(5)], *[box(1.8, .03, .085, .006).slide(i + 9).at((0, .235 + i * .025, .56 + i * .115), rot(-12, 0, 0)) for i in range(3)], col=GREEN)
    for x in (-.78, 0, .78): n.add('iron', tube([(x, -.22, 0), (x, -.19, .16), (x, -.24, .30), (x, -.20, .42), (x, .16, .42), (x, .24, .58), (x, .30, .86)], .020, 8), tube([(x, .26, 0), (x, .20, .20), (x, .16, .42)], .020, 8), tube([(x, -.20, .42), (x, -.23, .60), (x, -.10, .66), (x, .22, .64)], .015, 6), tube([(x + .07 * 0, -.06 + .09 * np.cos(t), .22 + .09 * np.sin(t)) for t in np.linspace(0, TAU, 16)], .011, 5), col='#6a6660')
    return n


def signal():
    n = Node('halt-signal', solid=dict(shape='cylinder', radius=.2, height=6.)); n.add('paint', beam((0, 0, -.5), (0, 0, 5.75), .24, .24, (0, 1, 0), bev=.02, seed=3).bend(lambda v: v * np.c_[1 - v[:, 2:3] * .05, 1 - v[:, 2:3] * .05, v[:, 2:3] * 0 + 1]), col=CREAM); n.add('loco-black', lathe([(.13, 5.72), (.15, 5.78), (.07, 5.86), (.05, 5.95), (.09, 6.03), (.07, 6.13), (.015, 6.25), (.01, 6.5), (0, 6.52)], 14)); n.add('iron', *[rod((x, .30, -.1), (x, .22, 5.0), .016, 6) for x in (-.15, .15)], *[rod((-.15, .29 - i * .004, .3 + i * .29), (.15, .29 - i * .004, .3 + i * .29), .011, 5) for i in range(17)], rod((.19, 0, .5), (.14, 0, 5.1), .010, 5), col='#6a625a'); n.add('loco-black', box(.10, .20, .24, .01).at((.24, .14, 5.06)), lathe([(.06, .0), (.075, .04), (.02, .10), (0, .10)], 10).at((.24, .14, 5.18))); n.add('lamp', disc(.05, 12).at((.24, .035, 5.06), rot(90, 0, 0)))
    a = n.kid(Node('arm', (.06, -.17, 5.28), rot(0, 0, 0), up=0, down=.8)); a.add('loco-red', board([(-.05, -.10), (-1.25, -.14), (-1.25, .14), (-.05, .10)], .025, .004)); a.add('paint', box(.10, .004, .272).at((-1.03, -.0155, 0)), col=CREAM); a.add('loco-black', board(np.r_[[(-.08, -.12), (-.08, .12)], [(.12, .13), (.29, .06), (.30, -.42), (.16, -.46), (.04, -.30)]][::-1], .02, .004, holes=[np.stack([.18 + .075 * np.cos(np.linspace(0, TAU, 14)[:-1]), z + .075 * np.sin(np.linspace(0, TAU, 14)[:-1])], 1) for z in (-.09, -.30)]), lathe([(0, -.03), (.05, -.03), (.05, .06), (0, .06)], 12).at(R=rot(-90, 0, 0))); return n


def churns():
    n = Node('milk-churns', solid=solid_box(.8, .75, .6)); ch = lambda: [lathe([(0, 0), (.165, 0), (.175, .02), (.17, .04), (.165, .06), (.15, .44), (.16, .46), (.145, .48), (.10, .58), (.095, .64), (.12, .67), (.12, .69)], 20), lathe([(.125, .69), (.13, .71), (.10, .74), (.03, .745), (.03, .77), (0, .775)], 18), *[tube([(s * .15, 0, .44), (s * .20, 0, .47), (s * .19, 0, .55), (s * .12, 0, .55)], .010, 6) for s in (-1, 1)]]; [n.add('iron', *[m.at(p, R) for m in ch()], col='#a8a49a') for p, R in (((-.2, .08, 0), None), ((.2, .12, 0), rot(z=50)), ((.12, -.32, .16), rot(88, 0, 65)))]; return n


def trolley():
    n = Node('luggage-trolley', solid=solid_box(1.7, .9, .8)); n.add('timber', *[box(1.6, .13, .035).slide(i).at((0, (i - 2) * .145, .50)) for i in range(5)], *[beam((-.8, y, .44), (.8, y, .44), .06, .08) for y in (-.28, .28)], *[beam((x, -.36, .44), (x, .36, .44), .05, .07) for x in (-.7, 0, .7)]); n.add('rust', *[m.at((x, y, .19), rot(z=90)) for x in (-.55, .55) for y in (-.34, .34) for m in (lathe([(.19, -.025), (.19, .025), (.16, .025), (.16, -.025), (.19, -.025)], 20).at(R=rot(0, 90, 0)), *[beam((0, 0, 0), (0, .17 * np.cos(a), .17 * np.sin(a)), .02, .02) for a in np.arange(6) * TAU / 6])], *[rod((x, -.36, .19), (x, .36, .19), .018, 8) for x in (-.55, .55)], tube([(.8, -.25, .46), (1.05, -.25, .80), (1.10, 0, .86), (1.05, .25, .80), (.8, .25, .46)], .018, 8), tube([(-.8, -.3, .46), (-.8, -.3, .95), (-.8, .3, .95), (-.8, .3, .46)], .018, 8))
    n.add('cloth', box(.62, .34, .38, .035).at((-.35, 0, .71), rot(z=8)), box(.50, .30, .20, .03).at((-.36, .02, 1.00), rot(z=-14)), col='#7a4a2c'); n.add('timber', box(.52, .42, .34, .01).at((.36, .02, .69), rot(z=-6))); n.add('gold', *[beam((-.35 + x, -.18, .54), (-.35 + x, -.18, .90), .04, .012, (0, 1, 0)).at() for x in (-.2, .2)]); return n


def track():
    """Ten metres of old track along y, rail top at z = 0; pieces join end to end."""
    n = Node('track', length=10); q = np.random.default_rng(6); prof = [(-.069, -.146), (.069, -.146), (.069, -.120), (.012, -.105), (.012, -.045), (.035, -.032), (.035, -.006), (.025, 0), (-.025, 0), (-.035, -.006), (-.035, -.032), (-.012, -.045), (-.012, -.105), (-.069, -.120)]
    for s in (-1, 1): n.add('rust', board(np.array(prof) + [s * .7525, 0], 10., 0)); n.add('iron', box(.045, 10, .003, 0).at((s * .752, 0, .0005)), col='#8a8078'); n.add('rust', *[box(.02, .46, .07, .004).at((s * .7525 + e * .024, 1.7, -.075)) for e in (-1, 1)])
    for i in range(13): y = -5 + 10 / 13 * (i + .5); t = q.uniform(.55, .85); n.add('timber', box(2.55, .25, .13, .012).slide(i).tint([t, t * .95, t * .9]).at((q.normal(0, .02), y, -.235), rot(q.normal(0, .8), q.normal(0, .3), q.normal(0, .8)))); [n.add('rust', box(.36, .19, .035, .008).at((s * .7525, y, -.158)), box(.05, .11, .10, .012).at((s * .7525 - .065, y, -.10)), box(.05, .11, .10, .012).at((s * .7525 + .065, y, -.10))) or n.add('timber', box(.035, .16, .05, .006).at((s * (.7525 + .045), y, -.075))) for s in (-1, 1)]
    def bed(u, v): x = (u - .5) * 4.0; y = (v - .5) * 10; e = np.sin(v * np.pi) ** .3; return np.stack([x, y, -.215 - .24 * st(1.35, 2.0, np.abs(x)) + .035 * noise(np.stack([x, y, x * 0], -1).reshape(-1, 3), .35, 5).reshape(x.shape) * e], -1)
    n.add('ballast', sheet(bed, 24, 50)); r = np.random.default_rng(8); n.add('wisps', *[card(.35, r.uniform(.16, .34)).at((r.uniform(-1.8, 1.8), r.uniform(-4.9, 4.9), -.27), rot(z=r.uniform(0, 360))) for i in range(46)], col='#8a9450'); return n


def tunnel():
    """Brick tunnel mouth facing -y, origin at rail-top height; three metres deep and black inside."""
    n = Node('tunnel-mouth', solid=dict(shape='walls', at=[[-3.4, 0, 2.2, .9], [3.4, 0, 2.2, .9]], height=6.3)); t = np.linspace(0, np.pi, 25); r = 2.3; sp = 4.9 - r; o = np.r_[[(r - .12, -.5), (r, .8)], np.stack([r * np.cos(t), sp + r * np.sin(t)], 1), [(-r, .8), (-r + .12, -.5)]]; f = np.r_[[(-4.5, -.5), (-r + .12, -.5)], o[::-1][1:-1], [(r - .12, -.5), (4.5, -.5), (4.5, 5.75), (-4.5, 5.75)]]; n.add('brick', board(f, .5, .01).at((0, .25, 0)))
    for i in range(37): a = np.pi * (i + .5) / 37; c, s_ = np.cos(a), np.sin(a); n.add('brick', *[box(.21, .60, .30, .012).slide(i * 3 + j).tint([.7 + .25 * ((i * 7 + j) % 5) / 5] * 3).at(((r + .15 + j * .315) * c, .22, sp + (r + .15 + j * .315) * s_), rot(0, 90 - np.degrees(a), 0)) for j in range(2)])
    n.add('concrete', box(9.2, .85, .28, .03).at((0, .2, 5.88)), box(9.0, .62, .12, .02).at((0, .2, 5.62)), box(.46, .72, .82, .04).at((0, .2, 5.12)), *[box(1.05, 1.0, .25, .03).at((x, .1, 5.90)) for x in (-4.05, 4.05)]); n.add('halt-signs', sign('date', .8, .24).at((0, -.13, 5.76)))
    n.add('brick', *[board([(-.45, -.5), (.45, -.5), (.40, 5.78), (-.40, 5.78)], .5, .02).at((x, -.08, 0)) for x in (-4.05, 4.05)], *[box(9.0, .5, .14, .02).at((0, .06, 6.09)), box(8.9, .4, .30, .02).at((0, .06, 6.28))])
    m = sheet(lambda u, v: np.stack([np.interp(u, np.linspace(0, 1, len(o)), o[:, 0]), .2 + v * 2.9, np.interp(u, np.linspace(0, 1, len(o)), o[:, 1])], -1), 28, 6, uv=lambda u, v: np.stack([v * 2.9, u * 11.], -1)); m = m if (m.n * ([0, 1.5, 2.] - m.v)).sum() > 0 else M(m.v, -m.n, m.uv, m.f[:, ::-1]); m.c *= (np.clip(1 - (m.v[:, 1] - .2) / 2.4, 0, 1) ** 1.7)[:, None]; n.add('brick', m); n.add('dark', board(o, .02, 0).at((0, 3.1, 0))); q = np.random.default_rng(9)
    n.add('wisps', *[card(q.uniform(.4, .8), q.uniform(.4, .9)).at(R=rot(172, 0, 0)).at((x, -.28 + q.uniform(-.05, .02), q.uniform(5.7, 6.4)), rot(z=q.uniform(-20, 20))) for x in np.linspace(-4.3, 4.3, 26)], col='#6a7a34'); return n
tunnel.shade = dict(ground=False, damp=.7, reach=2.)


def gate():
    n = Node('crossing-gate', solid=solid_box(4.2, 1.4, .2)); n.add('paint', beam((-2.1, 0, -.4), (-2.1, 0, 1.75), .22, .22, (0, 1, 0), bev=.02), lathe([(.13, 1.75), (.14, 1.79), (.05, 1.9), (0, 1.91)], 12).at((-2.1, 0, 0)), col=CREAM); g = n.kid(Node('gate', (-1.95, 0, 0), rot(z=-16))); put = [beam((0, 0, z), (3.9, 0, z - .06), .06, .10, bev=.01, seed=int(z * 9)) for z in (.30, .72, 1.22)] + [beam((x, 0, .25), (x, 0, 1.28), .06, .08, (0, 1, 0), bev=.01) for x in (.03, 1.3, 2.6, 3.87)] + [beam((.1, -.04, 1.2), (3.8, -.04, .3), .03, .08)]; g.add('paint', *put, col=CREAM); a = np.linspace(0, TAU, 25)[:-1]; g.add('loco-red', board(np.stack([1.95 + .30 * np.cos(a), .75 + .30 * np.sin(a)], 1), .02, .003).at((0, -.07, 0))); g.add('timber', box(.62, .03, .46).at((3.1, -.07, .78))); g.add('halt-signs', sign('beware', .58, .42).at((3.1, -.088, .57))); return n


def pole():
    n = Node('telegraph-pole', solid=dict(shape='cylinder', radius=.16, height=7.)); n.add('timber', lathe([(.15, -.5), (.14, 0), (.10, 7.0), (0, 7.06)], 14), *[box(1.7, .09, .09, .01).slide(i).at((0, -.12, 6.55 - i * .45), rot(0, (0, 5)[i], 0)) for i in range(2)]); n.add('paint', *[lathe([(.02, 0), (.045, .02), (.045, .06), (.03, .07), (.035, .11), (0, .13)], 10).at((x, -.12, 6.60 - i * .45 - x * (.0, .087)[i])) for x in (-.75, -.45, .45, .75) for i in range(2)], col=CREAM); n.add('rust', tube([(.75, -.12, 6.7), (1.2, -.3, 5.2), (1.0, -.4, 3.0), (1.4, -.5, .4), (2.0, -.3, .02)], .007, 5), tube([(-.75, -.12, 6.7), (-1.5, .1, 4.5), (-1.3, .3, 2.2)], .007, 5)); return n


def stop():
    n = Node('buffer-stop', solid=solid_box(2.6, 1.4, 1.2)); n.add('loco-red', box(2.6, .26, .34, .02).at((0, -.5, 1.05))); n.add('rust', *[tube([(x, .9, 0), (x, -.2, 1.05), (x, -.35, 1.05)], .05, 8) for x in (-.75, .75)], *[tube([(x, -1.1, -.0), (x, -.38, .9)], .05, 8) for x in (-.75, .75)], rod((-.75, .3, .55), (.75, .3, .55), .035, 8)); n.add('lamp', disc(.07, 12).at((0, -.65, 1.42), rot(90, 0, 0))); n.add('loco-black', box(.2, .2, .28, .02).at((0, -.53, 1.38))); return n


BUILD = [('halt-platform', platform), ('halt-ramp', ramp), ('halt-shelter', shelter), ('halt-sign', nameboard), ('halt-lamp', lamp), ('halt-bench', bench), ('halt-signal', signal), ('milk-churns', churns), ('luggage-trolley', trolley), ('track', track), ('tunnel-mouth', tunnel), ('crossing-gate', gate), ('telegraph-pole', pole), ('buffer-stop', stop)]
track.shade = dict(ground=False, damp=.4, reach=.4)
TRAIN = [('ghost-engine', engine), ('ghost-coach', coach)]
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['train']: make('train' if not a[1:] else f'train-{a[1]}', TRAIN, CREDIT, a[1:] or None)
    else: make('halt' if not a else f'halt-{a[0]}', BUILD, CREDIT, a or None)
