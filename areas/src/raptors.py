"""Six birds of prey for the ruined centre: python raptors.py

Each can sit or fly. They are drawn flying level, facing -y, with the middle of the body at nought, and one unit
long from beak to tail; `size` makes them life size. The map tips the body up and folds the wings to seat them.
"""
import sys, io, numpy as np
from PIL import Image
import sculpt
from lib import *
from surfaces import X, Y, S, N, u8, nor, orm
from sculpt import carve, Clay, biggest, normals, euler, hexc, mix, st, noise
from owls import blades, spread
NK = np.array([0, -.175, .020]); SIT = 57.          # where the head turns; how far the body tips up on a perch
KINDS = dict(
    kestrel=dict(size=.35, half=1.10, chord=.215, tail=.42, fork=0., tip='point', crown='#7f868c', back='#a8582c', breast='#d8b98c', mark='#1c1613', wing='#a8582c', prim='#2a2422', under='#d9c8ac', rump='#8b9198', band=1, face='falcon', eye='#17100c', leg='#d9a82e', thigh='#cfa878'),
    peregrine=dict(size=.46, half=1.14, chord=.225, tail=.30, fork=0., tip='point', crown='#23272f', back='#4c5663', breast='#dcd3c2', mark='#1b1b1e', wing='#46505c', prim='#24282f', under='#c3bfb6', rump='#66717d', band=4, face='falcon', eye='#120e0c', leg='#d9b02e', thigh='#d6cfc0'),
    goshawk=dict(size=.58, half=.98, chord=.30, tail=.44, fork=0., tip='round', crown='#353b42', back='#4d545b', breast='#cfccc4', mark='#3b3c3e', wing='#4d5359', prim='#3a3d40', under='#b9b6ae', rump='#5a6167', band=4, face='hawk', eye='#d8641c', leg='#d6ac34', thigh='#d2cfc8'),
    buzzard=dict(size=.55, half=1.16, chord=.33, tail=.29, fork=0., tip='finger', crown='#5a3f29', back='#4a3322', breast='#b99b74', mark='#3b2718', wing='#54392a', prim='#2b1f18', under='#c7b192', rump='#5f452f', band=6, face='hawk', eye='#7a4a22', leg='#cfa53a', thigh='#6b4a30'),
    kite=dict(size=.63, half=1.36, chord=.29, tail=.46, fork=.62, tip='finger', crown='#c9c3b8', back='#6b3a20', breast='#a4532a', mark='#2a1710', wing='#6f3f24', prim='#1f1814', under='#b8a48c', rump='#a9542a', band=2, face='hawk', eye='#d9b85a', leg='#d3a636', thigh='#9c4f2a'),
    eagle=dict(size=.86, half=1.24, chord=.36, tail=.33, fork=0., tip='finger', crown='#a87437', back='#3b281a', breast='#4a3220', mark='#20150e', wing='#4a3423', prim='#1d1511', under='#5e4733', rump='#4c3624', band=2, face='hawk', eye='#8a5423', leg='#d0a534', thigh='#4a3322'))


def _quill(bars):
    """One pale flight feather, root at the bottom, to be tinted; `bars` across it if it has them."""
    a = np.abs(X - .5) * 2; b = np.sin((Y * 44 + a * 7 + N(6, 20, 401, 2) * 3) * TAU) * .5 + .5; sh = np.exp(-(a / .05) ** 2); c = np.zeros((S, S, 3), np.float32) + .80; c = c * (.74 + .22 * b + .14 * N(8, 8, 402, 3))[..., None]; c = c * (1 - .35 * sh[..., None])
    if bars: k = st(.15, .55, np.sin((Y * 6 + a * .25 + .03 * N(9, 9, 403, 2)) * TAU)); c = c * (1 - .72 * k * st(.06, .10, a))[..., None]
    return u8(c), nor(b * .35 + sh * 1.2, 1.2), None
for k_, b_ in (('quill', False), ('quill-bar', True)): surface(k_, functools.partial(_quill, b_), 1., doubleSided=True, pbr=dict(roughnessFactor=.72))
surface('plume', None, 1., doubleSided=True, pbr=dict(roughnessFactor=.8, metallicFactor=0.)); surface('scale', None, 1., pbr=dict(roughnessFactor=.5, metallicFactor=0.))


def quill(p, d, nn, ln, wd, col, tip=None, curl=.08, finger=0., seed=0, point=.9):
    """A feather from p along d with its back to nn; `finger` narrows its outer half as in a buzzard's wing tip."""
    d = np.asarray(d, float) / np.linalg.norm(d); nn = np.asarray(nn, float); nn = nn - d * (nn @ d); nn /= np.linalg.norm(nn); x = np.cross(d, nn); k = np.random.default_rng(seed).uniform(.84, 1.08); U = np.linspace(0, 1, 2 if L.far else 3); V_ = np.array([0, .55, 1.]) if L.far else np.array([0, .25, .5, .7, .9, 1.]); u, v = np.meshgrid(U, V_)
    w = wd * np.sin(np.pi * np.clip(.14 + .86 * v ** point, 0, 1)) ** .38 * np.where(v > .98, .45, 1) * (1 - finger * st(.45, .70, v)); P = np.asarray(p, float) + d * (v * ln)[..., None] + x * ((u - .5) * 2 * w)[..., None] - nn * (curl * ln * v ** 2 + wd * .30 * (2 * u - 1) ** 2 * (not L.far))[..., None]
    m = grid(P, uv=np.stack([u, v], -1)); m = m if (m.n @ nn).mean() > 0 else M(m.v, -m.n, m.uv, m.f[:, ::-1]); a, b = lin(col), lin(tip or col); t = st(.35, .85, v).ravel()[:, None]; m.c = (a * (1 - t) + b * t) * k * (.62 if L.far else 1); return m   # the light copies have no picture to darken them


def _plume(v, f, n, ok, size, seed, D, colour):
    i = spread(v, ok, size * .27, seed); return blades(v[i] - n[i] * .001, D[i], n[i], size[i], size[i] * .30, size[i] * .11, colour(v[i]), seed)


def _join(parts, org, shine):
    k = np.cumsum([0] + [len(p[0]) for p in parts]); v = np.concatenate([p[0] for p in parts]); return v - org, np.concatenate([p[1] + a for p, a in zip(parts, k)]), dict(paint=np.clip(np.concatenate([p[2] for p in parts]), 0, 1)), np.r_[np.where(shine, .22, .8), np.full(k[-1] - k[1], .78)], None


def body(kind):
    k = KINDS[kind]; slim = .92 if k['face'] == 'falcon' else 1.; c = Clay((-.19, -.29, -.19), (.19, .27, .17), .0046); c.ball((0, -.045, -.006), (.098 * slim, .150, .096 * slim), k=.02); c.ball((0, .060, .002), (.078 * slim, .150, .070), k=.05); c.cone((0, -.12, .008), (0, -.185, .022), .076, .058, .05); c.muscle((0, .14, .010), (0, .235, .016), .050, .024, .03)
    for s in (-1, 1): c.ball((s * .078, -.085, .036), (.034, .070, .036), k=.04)
    v, f = biggest(*c.mesh()); n = normals(v, f); x, y, z = v.T; low = st(.018, -.012, z + .12 * np.maximum(0, .02 - np.abs(x)) * 0); base = mix(np.tile(hexc(k['back']), (len(v), 1)), hexc(k['breast']), low); D = np.tile([0, 1., 0], (len(v), 1)); mk = hexc(k['mark'])
    def colour(p):
        lo = st(.018, -.012, p[:, 2])[:, None]; r_ = st(.10, .16, p[:, 1])[:, None] * (1 - lo); neck = st(-.135, -.175, p[:, 1])[:, None]
        def fn(A, T, q):
            m = len(A); b = mix(mix(np.broadcast_to(hexc(k['back']), A.shape + (3,)), hexc(k['breast']), lo * np.ones(A.shape)), hexc(k['rump']), r_ * np.ones(A.shape)); b = mix(b, hexc(k['crown']) if kind != 'peregrine' else hexc(k['breast']), neck * np.ones(A.shape) * (.8 if kind != 'peregrine' else lo))
            some = q.random((m, 1)); bars = kind in ('peregrine', 'goshawk'); under = (np.abs(np.sin(T * (7 if kind == 'peregrine' else 10))) > .80) * 1. if bars else (np.abs(A) < .30 * (1.1 - T)) * (some < (.75 if kind != 'eagle' else .4)); over = (T > .55) * (T < .82) * (some < .8) if kind == 'kestrel' else (T < .60) * .35 + (T > .93) * -.0; t = np.clip(under * lo * .85 + over * (1 - lo) * .7, 0, 1); b = mix(b, mk, t); return b * (.84 + .28 * T)[..., None]
        return fn
    return _join([(v, f, base * .55), _plume(v, f, n, np.ones(len(v), bool), np.full(len(v), .056), 3, D, colour)], 0, np.zeros(len(v), bool))


def head(kind):
    k = KINDS[kind]; fal = k['face'] == 'falcon'; big = 1.22 if kind == 'eagle' else 1.; c = Clay((-.10, -.37, -.09), (.10, -.10, .13), .0026); o = np.array([0, -.222, .034]); c.ball(o, (.052, .060, .049), k=.01); c.cone((0, -.165, .014), (0, -.205, .030), .056, .049, .03)
    b0 = o + [0, -.050, -.006]; R_ = .0172 * big; beak = [b0, b0 + [0, -.016 * big, .000], b0 + [0, -.029 * big, -.006 * big], b0 + [0, -.036 * big, -.017 * big], b0 + [0, -.035 * big, -.032 * big]]; c.tube(beak, [R_, R_ * .86, R_ * .62, R_ * .36, .0010], .006); c.tube([b0 + [0, .004, -.012], b0 + [0, -.024 * big, -.015]], [R_ * .7, R_ * .35], .004)
    ex = .0415; e0 = o + [0, -.028, .006]
    for s in (-1, 1): c.muscle(e0 + [s * .030, -.016, .017], e0 + [s * .045, .016, .021], .0085, .0065, .010); c.ball(e0 + [s * ex, 0, 0], .0115 if fal else .0100, k=.0015)
    v, f = biggest(*c.mesh()); n = normals(v, f); x, y, z = v.T; e = np.min([np.linalg.norm(v - (e0 + [s * ex, 0, 0]), axis=1) for s in (-1, 1)], 0); er = .0130 if fal else .0113; eye = e < er; ring = (e < er * 1.42) & ~eye; hy = y - b0[1]; bk = (hy < -.004) & (np.abs(x) < R_ * 1.15) & (z < b0[2] + R_ * 1.2); cere = bk & (hy > -.012 * big); col = np.tile(hexc(k['crown']) * .6, (len(v), 1)); col[bk] = (.05, .05, .06); col[cere] = hexc('#d9b23a')
    col[ring] = hexc('#cfaa3a') if fal else (.05, .04, .03); col[eye] = hexc(k['eye']); side = np.min([np.hypot(y - e0[1], z - e0[2]) + 9 * (np.sign(x) != s) for s in (-1, 1)], 0); col[eye & (side < er * .52)] = (.008, .008, .008); g = eye & (np.hypot(y - e0[1] + .004, z - e0[2] - .005) < .0026); col[g] = (.95, .95, .95); free = ~bk & (e > er * 1.35)
    def colour(p):
        X_, Y_, Z_ = p.T; ax = np.abs(X_); th = st(-.010, -.030, Z_ - o[2] + .25 * (Y_ - o[1])); mous = np.exp(-((Y_ - e0[1] - .004) / .010) ** 2) * (Z_ < e0[2] - .008) * (ax > .018); cheek = (Z_ < e0[2] - .010) * (ax > .012) * (Y_ > e0[1] + .012) * (Y_ < e0[1] + .050)
        def fn(A, T, q):
            b = np.broadcast_to(hexc(k['crown']), A.shape + (3,)); one = np.ones(A.shape)
            if fal: b = mix(b, hexc('#e4dac6'), np.clip(th + cheek, 0, 1)[:, None] * one * .95); b = mix(b, hexc('#1a181a'), np.clip(mous * (1.5 if kind == 'peregrine' else 1.), 0, 1)[:, None] * one)
            elif kind == 'goshawk': b = mix(b, hexc('#e2dfd6'), np.clip(th + (Z_ > e0[2] + .014) * (Z_ < e0[2] + .024) * (ax > .02) * (Y_ < o[1] + .04), 0, 1)[:, None] * one * .9)
            elif kind == 'eagle': b = mix(b, hexc('#d09a4c'), st(o[1] - .005, o[1] + .035, Y_)[:, None] * one * .75); b = mix(b, hexc('#3a2617'), th[:, None] * one * .8)
            b = mix(b, hexc(k['mark']), (np.abs(A) < .22) * (.55 if kind in ('kite', 'buzzard') else .18)); return b * (.80 + .32 * T)[..., None]
        return fn
    D = np.tile([0, 1., -.12], (len(v), 1)); size = .017 + .020 * st(o[1] - .02, o[1] + .05, y); return _join([(v, f, col), _plume(v, f, n, free, size, 5, D, colour)], NK, eye)


def _made(fn, kind):
    def make(): return fn(kind)
    make.__module__ = __name__; return make


def surfaces_of(kind):
    b, h = carve(f'raptor-{kind}-body', _made(body, kind), 1500, 512, .016, 220)['paint'], carve(f'raptor-{kind}-head', _made(head, kind), 1500, 512, .009, 230)['paint']; return b, h


def dyed(surface_, m):
    """The far copy's colours, taken from the near copy's picture so that it needs none of its own."""
    im = np.asarray(Image.open(io.BytesIO(sculpt.SCULPT[surface_][0])).convert('RGB')) / 255.; h, w = im.shape[:2]; m.c = lin(im[np.clip(((1 - m.uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((m.uv[:, 0] * w).astype(int), 0, w - 1)]); m.t = None; return m


# ---------- parts ----------
def tail(k):
    n = 12 if not L.far else 7; t = np.linspace(-1, 1, n); w = .031 if k['fork'] else .027; bar = 'quill-bar' if k['band'] > 1 else 'quill'; fan = .34 if not k['fork'] else .30
    return bar, [quill((.030 * a, .195, .016 - .004 * abs(a)), (fan * a, 1, -.03), (.12 * a, 0, 1), k['tail'] * (1 - .05 * abs(a) - k['fork'] * .42 * (1 - abs(a)) ** .8), w * (1.7 if L.far else 1), k['rump'], k['mark'] if k['band'] == 1 else k['rump'], .03, 0, i, .8) for i, a in enumerate(t)]


def wing(k, s):
    """An open wing from the shoulder: the arm with its secondaries and coverts, and the hand with its primaries."""
    half = k['half'] - .07; U = (0, .02, 1); W = np.array([s * half * .40, -.050, .012]); ch = k['chord']; arm, tip = [], []; far = L.far; ns, np_ = (5, 5) if far else (13, 10); wd = 2.1 if far else 1.
    for i, t in enumerate(np.linspace(-.08, 1, ns)): arm.append(('b', quill(W * t + [0, .010, -.004], (s * .10 * t, 1, -.02), U, ch * (1 - .10 * t), .030 * wd, k['wing'], k['prim'], .06, 0, 100 + i)))
    hand = np.array([s * half * .13, .004, .002])
    for i, t in enumerate(np.linspace(0, 1, np_)):
        a = rad(8 + (76 if k['tip'] != 'point' else 74) * t ** .9); full = half * .47
        ln = ch * .92 + (full - ch * .92) * (dict(point=t ** 1.15, round=np.sin(np.pi * min(t * .62 + .02, .5)) * .95, finger=np.sin(np.pi * min(t * .60 + .02, .5)))[k['tip']]) if t < .93 or k['tip'] == 'point' else full * (.86 if k['tip'] == 'finger' else .74); tip.append(('b' if t < .55 else 'p', quill(hand * t + [0, .006, -.003 - .004 * t], (s * np.sin(a), np.cos(a), 0), U, ln, (.026 if k['tip'] != 'point' else .023) * wd * (1 + ch), k['wing'] if t < .55 else k['prim'], k['prim'], .06, (.42 if k['tip'] == 'finger' and t > .35 else 0) * (not far), 150 + i, .9 if k['tip'] != 'point' else 1.1)))
    rows = 1 if far else 3; m = 4 if far else 11
    for j in range(rows):
        for i, t in enumerate(np.linspace(-.05, 1, m)): arm.append(('q', quill(W * t + [0, -.012, .004 + .003 * j], (s * .10, 1, -.05), U, ch * (.62 - .16 * j), .026 * wd, k['wing'] if j < 2 else k['back'], k['back'], .07, 0, 200 + i + 20 * j)))
        for i, t in enumerate(np.linspace(0, 1, m - 3 if not far else 3)): a = rad(8 + 70 * t); tip.append(('q', quill(hand * t + [0, -.010, .003 + .003 * j], (s * np.sin(a), np.cos(a), 0), U, ch * (.58 - .15 * j), .022 * wd, k['wing'], k['prim'] if j == 0 else k['wing'], .07, 0, 260 + i + 20 * j)))
    # pale underneath: the lining lies just below, facing down
    if not far:
        for i, t in enumerate(np.linspace(0, 1, 9)): arm.append(('q', quill(W * t + [0, -.010, -.014], (s * .10, 1, .0), (0, 0, -1), ch * .46, .032, k['under'], k['under'], -.10, 0, 320 + i)))
        for i, t in enumerate(np.linspace(0, 1, 6)): a = rad(8 + 70 * t); tip.append(('q', quill(hand * t + [0, -.008, -.014], (s * np.sin(a), np.cos(a), 0), (0, 0, -1), ch * .46, .026, k['under'], k['under'], -.10, 0, 340 + i)))
    p = np.array([[0, -.004, 0], W * .5 + [0, -.022, .004], W + [0, -.006, 0]]); arm.append(('l', tube(p, [.030, .024, .018], 7).tint(k['wing']))); tip.append(('l', tube([(0, -.006, 0), hand * .6 + [0, -.006, 0], hand + [s * .02, 0, 0]], [.018, .013, .005], 7).tint(k['wing']))); return W, arm, tip


def folded(k):
    """Both wings shut, lying along the back with their tips over the tail."""
    out = []; lng = min(.62, k['half'] * .46); far = L.far; wd = 1.7 if far else 1
    for s in (-1, 1):
        P = lambda y, z, o=0.: np.array([s * (.086 + o - .30 * max(y - .02, 0) * .55), y, z]); N_ = lambda t: (s, 0, .25 + .55 * t)
        for i in range(4 if far else 9): t = i / (3 if far else 8); out.append(('b' if t > .5 else 'p', quill(P(.02 + .05 * t, .022 + .030 * t, .004 + .003 * t), (-s * (.17 - .03 * t), 1, .02 - .03 * t), N_(.5 + t), lng * (1 - .42 * t), .026 * wd, k['prim'] if t < .5 else k['wing'], k['prim'], .02, 0, 400 + i)))
        for r_ in range(1 if far else 3):
            for i in range(4 if far else 8): t = i / (3 if far else 7); out.append(('q', quill(P(-.115 + .020 * r_ * -1 + .055 * t, -.030 + .082 * t, .012 + .004 * r_), (-s * .04, 1, .02), N_(t), .25 - .055 * r_, .030 * wd, k['wing'] if r_ < 2 else k['back'], k['prim'] if r_ == 0 else k['wing'], .05, 0, 440 + i + 20 * r_)))
    return out


def legs(k, tint=True):
    """Standing on a perch whose top is at nought: hips at the top, trousers of feathers, scaled shanks and talons."""
    H = .165; q, sc, hn = [], [], []; far = L.far
    for s in (-1, 1):
        for i, a in enumerate(np.linspace(0, TAU, 5 if far else 11)[:-1]): d = np.array([np.sin(a), -np.cos(a), 0]); q.append(quill(np.array([s * .046, .004, H + .045]) + d * .026, d * .06 + [0, .02, -1], d, .150, .026 * (1.6 if far else 1), k['thigh'], k['thigh'], .06, 0, 500 + i))
        F = np.array([s * .050, -.012, .012]); sc.append(tube([(s * .047, .008, H * .72), (s * .049, .004, .06), F], [.0135, .0105, .0115], 7))
        for a, l in ((-.42 * s, .062), (.12 * s, .070), (.62 * s, .058), (np.pi, .046)):
            d = np.array([np.sin(a), -np.cos(a), 0]); e = F + d * l; sc.append(tube([F, F + d * l * .5 + [0, 0, .008], e + [0, 0, -.004]], [.0100, .0090, .0072], 6)); hn.append(tube([e + [0, 0, -.002], e + d * .014 + [0, 0, -.002], e + d * .022 + [0, 0, -.020]], [.0065, .0045, .0008], 5))
    return q, [m.tint(k['leg']) for m in sc], [m.tint('#141210') for m in hn]


NAME = dict(b='quill-bar', q='quill', p='quill', l='plume')
def bird(kind):
    k = KINDS[kind]; z = k['size']; sz = lambda m: m.at(k=z); keep = L.small; L.small = 0; b, h = surfaces_of(kind); hip = .165
    if not L.far:
        n = Node(f'raptor-{kind}', size=z, sit=(hip + .055) * z, tip=SIT, span=2 * k['half'] * z); B = n.kid(Node('body')); B.add(b, sz(sculpt.piece(f'raptor-{kind}-body'))); H = B.kid(Node('head', NK * z)); H.add(h, sz(sculpt.piece(f'raptor-{kind}-head'))); T = B.kid(Node('tail', (0, .19 * z, .014 * z))); mt, q = tail(k); T.add(mt, *[sz(m.at((0, -.19, -.014))) for m in q]); fo = B.kid(Node('folded'))
        for t, m in folded(k): fo.add(NAME[t], sz(m))
        for s, a in ((1, 'l'), (-1, 'r')):
            W, arm, tip = wing(k, s); w = B.kid(Node(f'wing-{a}', np.array([s * .062, -.085, .045]) * z)); t_ = w.kid(Node(f'tip-{a}', W * z)); [w.add(NAME[t], sz(m)) for t, m in arm]; [t_.add(NAME[t], sz(m)) for t, m in tip]
        g = n.kid(Node('legs', (0, 0, 0))); q, sc, hn = legs(k); g.add('quill', *[sz(m.at((0, 0, -hip))) for m in q]); g.add('scale', *[sz(m.at((0, 0, -hip))) for m in sc + hn])
    else:   # two light copies in one material each: `-far` flies, `-sat` is on its perch
        bod = [dyed(b, sculpt.piece(f'raptor-{kind}-body')), dyed(h, sculpt.piece(f'raptor-{kind}-head')).at(NK), *tail(k)[1]]; n = Node(f'raptor-{kind}-air'); n.add('plume', *[sz(m) for m in bod])
        for s, a in ((1, 'l'), (-1, 'r')): W, arm, tip = wing(k, s); w = n.kid(Node(f'wing-{a}', np.array([s * .062, -.085, .045]) * z)); w.add('plume', *[sz(m) for _, m in arm], *[sz(m.at(W)) for _, m in tip])
        R = rot(-SIT); n2 = Node(f'raptor-{kind}-sat'); up = np.array([0, 0, hip + .055]); hd = dyed(h, sculpt.piece(f'raptor-{kind}-head')).at(R=rot(SIT * .94)).at(NK); q, sc, hn = legs(k); n2.add('plume', *[sz(m.at(R=R).at(up)) for m in [bod[0], hd, *bod[2:], *[m for _, m in folded(k)]]], *[sz(m) for m in q + sc + hn]); n = [n, n2]
    L.small = keep; return n


def main():
    g = Glb('Made in Blender for Newent in 3D.')
    for kind in KINDS:
        if sys.argv[1:] and kind not in sys.argv[1:]: continue
        for far in (False, True):
            L.far = far; ns = bird(kind); L.far = False
            for n in ns if far else [ns]:
                shade(n, rays=10 if far else 20, ground=False, reach=.10, strength=.5, damp=0, skip=('plume',) if far else ()); a = g.node(n); print(f'  {n.name:22s}{g.tris(a):6d} tris', flush=True)
    g.save(f'{OUT}/raptors{"-" + sys.argv[1] if sys.argv[1:] else ""}.glb')


if __name__ == '__main__': main()
