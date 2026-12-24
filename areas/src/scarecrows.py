"""The scarecrows of The Butts and The Crofts: python scarecrows.py

Five figures, their empty pole and a crow. Each figure is one skinned shape near and one far on the same bones,
with a clip for every pose it can be caught in.
"""
import sys, numpy as np
import heads, sculpt, crow, kit
from clothes import *
SIZE = {1: 1.06, 2: 1.04, 3: 1.05, 4: 1.0, 5: .97}


# ---------- pieces ----------
def stalks(P, D, ln, seed, spread_=.35, w=.0021):
    """Loose straws, each a thin bent strip."""
    r = np.random.default_rng(seed); P, D = np.atleast_2d(P), np.atleast_2d(D); m = len(P); D = D / np.linalg.norm(D, axis=1, keepdims=True) + r.normal(0, spread_, (m, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); ln = ln * r.uniform(.45, 1.25, m); x = np.cross(D, r.normal(0, 1, (m, 3))); x /= np.linalg.norm(x, axis=1, keepdims=True); t = np.linspace(0, 1, 4)
    q = P[:, None] + D[:, None] * (ln[:, None] * t)[..., None] + (np.cross(D, x) * r.normal(0, .22, (m, 1)))[:, None] * (ln[:, None] * t ** 2)[..., None] - np.array([0, 0, .25]) * (ln[:, None] * t ** 2)[..., None] ; W = x[:, None] * (w * (1 - .55 * t))[None, :, None]; V = np.stack([q - W, q + W], 2).reshape(-1, 3); nn = np.cross(x, D); nn = np.repeat(nn, 8, 0); i = np.arange(m)[:, None] * 8; f = np.concatenate([np.r_[i + np.array([a, a + 1, a + 3]), i + np.array([a, a + 3, a + 2])] for a in (0, 2, 4)]); c = np.array([lin('#c2a05c'), lin('#a5834a'), lin('#8a7146'), lin('#d3b878')])[r.integers(0, 4, m)] * r.uniform(.5, 1., (m, 1)); return agree(M(V, nn, np.zeros((len(V), 2)), f, np.repeat(c, 8, 0)))


def tuft(at, d, r, count, ln, seed, spread_=.35):
    if L.far: count = max(6, count // 6)
    q = np.random.default_rng(seed); a, k = q.random(count) * TAU, np.sqrt(q.random(count)) * r; R = along(d); off = (np.cos(a) * k)[:, None] * R[:, 0] + (np.sin(a) * k)[:, None] * R[:, 1]; return stalks(np.asarray(at, float) + off, np.asarray(d, float) / np.linalg.norm(d) + off / r * .5, ln, seed, spread_, .0021 if not L.far else .006)


def clay(name, c, tris, uv=.2):
    """A small modelled piece, thinned, with its surface wrapped from the sides."""
    v, f = biggest(*c.mesh()); a, b = kit.thin(v.astype(float), f, tris if not L.far else max(60, tris // 9)); n = normals(a.astype(np.float32), b.astype(np.int32)); return M(a, n, np.stack([np.arctan2(a[:, 0], -a[:, 1]) * uv, a[:, 2]], 1), b)


def stuffing(fat=0., legs=False):
    c = Clay((-.86, -.42, -.03), (.86, .42, 1.66), .014); straw_body(c, fat, legs); m = clay('body', c, 1900 if legs else 1300, .16); w = noise(m.v, .05, 5, 3); return M(m.v - m.n * (.024 + .006 * w)[:, None], m.n, m.uv, m.f)


def boot(s, high=.33, big=1., heel=.0):
    c = Clay((-.09, -.24, -.01), (.09, .12, high + .04), .006); c.tube([(0, .02, high), (.002, .018, high * .5), (0, .012, .09)], [.058 * big, .050 * big, .047 * big], .02); c.tube([(0, .02, .045), (0, -.06, .042), (s * .008, -.145, .036)], [.045, .044, .044 * big], .03); c.ball((0, -.05, -.030), (.09, .25, .035), k=.004, op='sub'); c.ball((0, .02, high + .02), (.047 * big, .047 * big, .05), k=.004, op='sub'); m = clay('boot', c, 900); m = m.bend(lambda v: v + np.stack([0 * v[:, 0], .006 * np.sin(v[:, 2] * 75) * st(.09, .16, v[:, 2]), 0 * v[:, 0]], 1)) if high > .2 else m; so = board([(s * a, b) for a, b in ((-.040, .068), (0, .078), (.040, .066), (.038, 0), (.046, -.09), (.052, -.15), (.030, -.192), (-.006, -.198), (-.036, -.18), (-.046, -.13), (-.036, -.05))], .022, .003).at(R=rot(90)).at((0, 0, .012)); g = noise(m.v, .05, int(s + 5), 4); m.c = lin('#23231f') * (1 - .75 * st(.16, .02, m.v[:, 2] - .04 * g))[:, None] + lin('#5b452e') * (.75 * st(.16, .02, m.v[:, 2] - .04 * g))[:, None]; return cat([m, so.tint('#3a2c1e')]).at((s * .105, .01, 0))


def hand_frame(s): k = 'l' if s > 0 else 'r'; d = ARM * [s, 1, 1]; return J[f'hand-{k}'], along(d, (0, 0, 1))   # local z runs out along the hand, y is up


def twigs(s, seed, long=.19, fingers=4):
    o, R = hand_frame(s); q = np.random.default_rng(seed); out = []
    for i in range(fingers + 1):
        a = np.linspace(-.42, .42, fingers)[i] if i < fingers else -1.05 * 1; l = long * (q.uniform(.85, 1.15) if i < fingers else .62); x = a * .075; k = np.array([[x * .25, 0, -.07], [x * .7, .004, .01], [x, .006, .05], [x + a * .05 + q.normal(0, .006), .010 + q.normal(0, .004), .05 + l * .38], [x + a * .085 + q.normal(0, .008), -.012, .05 + l * .72], [x + a * .075, -.050 + q.normal(0, .01), .05 + l]]); out.append(tube(k, [.0085, .0085, .0088, .0068, .0056, .0014], 7))
        for j in (3, 4):
            if q.random() < .6: d = q.normal(0, 1, 3) * [1, 1, .4] + [0, 0, .6]; out.append(tube([k[j], k[j] + d / np.linalg.norm(d) * q.uniform(.02, .045)], [.004, .001], 5))
    return [m.at(o, R).slide(seed + i) for i, m in enumerate(out)], cat([tube([(np.cos(t) * .026, np.sin(t) * .020, z + .002 * t) for t in np.linspace(0, TAU, 13)], .0036, 5) for z in (-.022, -.013, -.004)]).at(o, R)


def glove(s, long=.085, thin_=1.):
    o, R = hand_frame(s); c = Clay((-.10, -.06, -.07), (.10, .06, .23), .0042); c.tube([(0, 0, -.05), (0, 0, .0)], [.040 * thin_, .032 * thin_], .02); c.ball((0, 0, .045), (.040 * thin_, .022, .045), k=.02)
    for i, (x, l) in enumerate(((-.029, .8), (-.010, 1.), (.010, .95), (.029, .72))): c.tube([(x * thin_, 0, .07), (x * 1.25 * thin_, .004, .075 + long * l * .5), (x * 1.3 * thin_, -.014, .08 + long * l)], [.0125 * thin_, .0115 * thin_, .0095 * thin_], .006)
    c.tube([(-.026 * s, 0, .02), (-.062 * s, -.004, .052), (-.072 * s, -.014, .085)], [.014 * thin_, .0125 * thin_, .010 * thin_], .012); m = clay('glove', c, 1100, .06); return m.at(o, R)


def fork(s):
    o, R = hand_frame(s); t = [tube([(x * .4, 0, .075), (x, .002, .10), (x, .010, .15), (x * .92, -.020, .235)], [.0055, .0055, .0050, .0015], 7) for x in (-.034, 0, .034)]; return [m.at(o, R) for m in t + [tube([(0, 0, -.02), (0, 0, .08)], .0075, 8), lathe([(.0095, 0), (.011, .01), (.011, .03), (.0085, .035)], 10).at((0, 0, -.012))]], [lathe([(.008, -.16), (.017, -.15), (.016, -.06), (.013, -.02), (.009, -.012)], 12).at(o, R)]


def hat(kind):
    """Sits with its band at nought."""
    if kind == 'felt': m = lathe([(.245, -.012), (.20, -.004), (.150, .004), (.118, .006), (.117, .03), (.112, .075), (.094, .112), (.050, .118), (0, .100)], 44, True); m = m.bend(lambda v: v + np.stack([v[:, 0] * 0, v[:, 1] * 0, -.075 * st(.13, .25, np.hypot(v[:, 0], v[:, 1])) * (.55 + .45 * np.sin(2 * np.arctan2(v[:, 1], v[:, 0]) + .6)) + .016 * noise(v, .11, 3, 3) - .035 * np.exp(-(v[:, 0] / .03) ** 2) * st(.07, .11, v[:, 2])], 1)); m = clip(m, .243 - np.hypot(m.v[:, 0], m.v[:, 1]) + .035 * noise(m.v, .06, 8, 3)); return [('cloth2', m, '#66543f'), ('cloth', lathe([(.121, .006), (.121, .034)], 40, True), '#15110d')]
    if kind == 'top':
        dent = lambda v: v + np.stack([-.022 * np.exp(-(((v[:, 2] - .10) / .035) ** 2)) * np.sign(v[:, 0]) * (v[:, 0] > 0), .006 * np.sin(v[:, 2] * 70), .018 * noise(v * [1, 1, .4], .10, 4, 2) - .018 * st(.12, .18, np.abs(v[:, 0])) * -1], 1)
        P = lathe([(.178, .004), (.170, .0), (.122, .0), (.112, .006), (.106, .06), (.108, .12), (.118, .185)], 44, True); P = P.bend(dent); P = clip(P, .192 - P.v[:, 2] + .02 * noise(P.v, .05, 5, 3)); return [('cloth2', P, '#4a4a4e'), ('cloth', lathe([(.1125, .012), (.1105, .046)], 40, True).bend(dent), '#5a1c1c'), ('cloth2', lathe([(.114, 0), (.10, .006), (0, .008)], 36, True).at((-.075, .06, .245), rot(18, -58, 0)), '#45454a')]
    if kind == 'straw':
        m = lathe([(.285, -.03), (.23, -.012), (.17, .0), (.128, .004), (.122, .04), (.112, .085), (.080, .108), (.050, .112)], 52, True); m = m.bend(lambda v: v + np.stack([0 * v[:, 0], 0 * v[:, 0], .024 * noise(v, .12, 7, 3) + .045 * np.sin(2 * np.arctan2(v[:, 1], v[:, 0])) * st(.13, .28, np.hypot(v[:, 0], v[:, 1]))], 1)); a = np.arctan2(m.v[:, 1], m.v[:, 0]); r = np.hypot(m.v[:, 0], m.v[:, 1]); m = clip(m, .272 - r + .04 * noise(m.v, .05, 9, 3)); a = np.arctan2(m.v[:, 1], m.v[:, 0]); r = np.hypot(m.v[:, 0], m.v[:, 1]); m = clip(m, np.maximum(np.abs(((a - 2.2 + np.pi) % TAU) - np.pi) * r - .004 - .10 * st(.16, .28, r) * .3, .165 - r)); m.uv = np.stack([r_ := np.hypot(m.v[:, 0], m.v[:, 1]) + m.v[:, 2], np.arctan2(m.v[:, 1], m.v[:, 0]) * .13], 1); a = np.linspace(0, TAU, 60, endpoint=False); e = np.stack([np.cos(a), np.sin(a), 0 * a - .15], 1); return [('straw', m.both(), '#fff2d0'), ('cloth', lathe([(.1275, .008), (.1235, .034)], 40, True), '#4a2020'), ('stalk', stalks(e * .235 * [1, 1, 0] + [0, 0, -.004], e, .085, 6, .30), None)]
    m = lathe([(.121, -.012), (.122, .02), (.108, .065), (.066, .098), (0, .104)], 40, True); m.uv = np.stack([np.arctan2(m.v[:, 1], m.v[:, 0]) * .175, m.v[:, 2]], 1); pk = sheet(lambda u, v: np.stack([np.sin((u - .5) * 2.1) * (.119 + .068 * v * np.cos((u - .5) * 2.6)), -np.cos((u - .5) * 2.1) * (.119 + .068 * v * np.cos((u - .5) * 2.6)), -.010 - .028 * v - .020 * v * (2 * u - 1) ** 2], -1), 20, 5); return [('stripe', m, '#d8d4ca'), ('cloth2', pk, '#343c4e'), ('cloth', ball(.011, 10).at((0, 0, .106)), '#343c4e')]


def put_hat(n, kind, at, R, k=1.):
    for mat, m, c in hat(kind): n.add(mat, m.at(k=k).at(np.asarray(at, float) + J['head'], R), col=c)


def collar(dye, seed, deep=.075, gap=.30, tall=.045):
    def fn(u, v):
        a = gap + (TAU - 2 * gap) * u; t = v; r = np.interp(t, [0, .35, .5, 1], [0, .004, .016, .016 + deep * .62]); z = np.interp(t, [0, .35, .5, 1], [0, tall, tall * .98, tall - deep]); fr = np.exp(-((np.minimum(a, TAU - a) - gap) / .35) ** 2); z = z - fr * .055 * t; q = noise(np.stack([a * .1, t * .1, t * 0], -1).reshape(-1, 3), .05, seed, 3).reshape(a.shape) * .008; return np.stack([np.sin(a) * (.098 + r + q), -np.cos(a) * (.082 + r + q) + .012, 1.490 + z + q], -1)
    return sheet(fn, 40, 9).tint(dye)


def girdle(m, z, r=.008, seed=0, ends=True):
    """A cord tied round over the cloth, following its folds."""
    ok = (np.abs(m.rest[:, 2] - z) < .03) & (np.abs(m.rest[:, 0]) < .27); v, n = m.v[ok], m.n[ok]; a = np.arctan2(v[:, 0], -v[:, 1]); P = []; zz = v[:, 2].mean()
    for t in np.linspace(0, TAU, 49)[:-1]: d = np.abs((a - t + np.pi) % TAU - np.pi); w = np.exp(-(d / .09) ** 2) + 1e-9; rr = (np.hypot(v[:, 0], v[:, 1]) * w).sum() / w.sum() + r * .9; P.append((np.sin(t) * rr, -np.cos(t) * rr, zz + .006 * np.sin(2 * t + seed)))
    P = np.array(P); out = [tube(np.r_[P, P[:1]], r, 7, False), tube(np.r_[P, P[:1]] + [0, 0, r * 1.8], r, 7, False)]; K = P[2] + [0, -.012, 0]
    if ends: out += [ball(r * 2.2, 10).at(K), tube([K, K + [.02, -.012, -.09], K + [.012, -.004, -.19], K + [.03, .0, -.26]], r * .9, 7), tube([K, K + [-.02, -.012, -.06], K + [-.03, -.004, -.15]], r * .9, 7)]
    return cat(out)


def head_on(n, k, at=(0, 0, 0)): n.add(heads.load(k), sculpt.piece(f'head-{k}').at(J['head'] + at))


def front_only(m, w, top=2., low=0.): m = M(m.v - m.n * .011, m.n, m.uv, m.f, m.c); return clip(clip(m, w - np.abs(m.v[:, 0])), np.where(m.n[:, 1] < .3, 1., -1.)) if not L.far else M(m.v, m.n, m.uv, m.f[:0], m.c)


def wear(n, name, mat, tris_far=500, part=None):
    m = garment(name, CUTS[name]); rest = m.rest
    if part is not None: k = part(rest); m = M(m.v, m.n, m.uv, m.f[k[m.f].all(1)], m.c); m.rest = rest
    if L.far: n.add(mat, thinner(m, tris_far)); return m
    n.add(mat, m); return m


def sew(n, m, mat, col, *spots):
    if L.far: return
    for i, (at, w, h, t) in enumerate(spots):
        q, stc = patch(m, at, w, h, t, seed=i + 3)
        if len(q.f): n.add(mat, q, col=col)
        if stc is not None: n.add('stalk', stc, col='#c9bb98')


def ends(n, seed, neck=70, cuffs=46, feet=0, dz=0.):
    n.add('stalk', tuft((0, 0, 1.52 + dz), (0, 0, .25), .07, neck, .13, seed, .75)); g = ['l', 'r']
    for i, k in enumerate(g):
        s = 1 - 2 * i; d = ARM * [s, 1, 1]; n.add('stalk', tuft(J[f'arm-{k}'] + d * .50, d, .032, cuffs, .115, seed + 1 + i, .26))
        if feet: n.add('stalk', tuft((s * .105, .01, .20), (0, 0, -1), .05, feet, .13, seed + 5 + i, .3))


# ---------- the five ----------
def one(n):     # the sack man in a dead farmer's greatcoat
    n.add('straw', stuffing()); m = wear(n, 'coat', 'cloth2', 900); s = garment('shirt', CUTS['shirt']); n.add('check', front_only(s, .13)); wear(n, 'trousers', 'cloth2', 160, lambda r: r[:, 2] < .66); sew(n, m, 'check', '#cfc6b4', ((.10, -.15, .80), .12, .13, 8), ((-.42, -.05, 1.33), .09, .11, -12)); sew(n, m, 'sacking', '#efe9dc', ((-.12, -.15, 1.02), .13, .15, -6), ((.05, .15, .95), .15, .17, 14))
    if not L.far: n.add('rubber', *[button(m, (.035, -.15, z), .014) for z in (1.36, 1.27, 1.17, 1.06)], col='#2c2118')
    n.add('cloth2', collar('#75644f', 3)); n.add('hessian', girdle(m, 1.04, .008)); n.add('rubber', boot(1), boot(-1)); n.add('cloth', glove(1, .10), glove(-1, .10), col='#6b5236'); head_on(n, 'sack'); put_hat(n, 'felt', (0, .016, .222), rot(-7, -6, 0), 1.10); ends(n, 100, 60, 46)


def two(n):     # the turnip gentleman
    n.add('straw', stuffing()); m = wear(n, 'tails', 'cloth2', 620); s = garment('shirt', CUTS['shirt']); n.add('plain', front_only(s, .125)); wear(n, 'strides', 'cloth2', 260); sew(n, m, 'floral', '#b9ad98', ((.34, -.05, 1.36), .08, .09, 10)); n.add('cloth2', collar('#4b5955', 5, .085, .34, .035))
    if not L.far:
        n.add('rubber', *[button(m, (sx * .062, -.15, z), .010) for sx in (-1, 1) for z in (1.24, 1.16, 1.08)], col='#7a6a3a')
        for sx in (-1, 1): n.add('cloth2', sheet(lambda u, v: np.stack([sx * (.006 + u * .062), -.128 - .010 * np.sin(np.pi * u) * np.cos(v * 9), 1.487 + (v - .5) * (.012 + .036 * u) + .004 * np.sin(u * 7)], -1), 8, 5).tint('#5a1c1c'))
        n.add('cloth', ball(.010, 10).at((0, -.131, 1.487)), col='#5a1c1c')
    t, w = twigs(1, 4); n.add('timber', *t, col='#6f5c48'); n.add('hessian', w); a, b = fork(-1); n.add('rust', *a); n.add('timber', *b); n.add('rubber', boot(1, .15), boot(-1, .15)); head_on(n, 'turnip', (0, 0, .010)); put_hat(n, 'top', (0, .010, .218), rot(-4, 9, 0), 1.0); ends(n, 200, 60, 40, 30)


def three(n):   # the pumpkin in a sacking smock
    n.add('straw', stuffing(.03)); m = wear(n, 'smock', 'sacking', 800); wear(n, 'trousers', 'cloth2', 240, lambda r: r[:, 2] < .80); sew(n, m, 'check', '#cfc6b4', ((.09, -.2, .84), .13, .12, -9)); sew(n, m, 'stripe', '#cfc6b4', ((-.07, -.2, 1.27), .10, .11, 7)); n.add('hessian', girdle(m, 1.03, .010))
    for s in (1, -1): o, R = hand_frame(s); d = ARM * [s, 1, 1]; n.add('stalk', tuft(o - d * .05, d, .030, 130, .24, 310 + s, .13)); n.add('hessian', cat([tube([(np.cos(t) * .030, np.sin(t) * .030, z + .0015 * t) for t in np.linspace(0, TAU, 13)], .0045, 5) for z in (.0, .011)]).at(o, R)); n.add('timber', beam((s * .105, .01, .012), (s * .100, .0, .55), .050, .045, (0, 1, 0), bev=.008, seed=int(s + 9)), col='#a8967c')
    head_on(n, 'pumpkin', (0, 0, -.012)); put_hat(n, 'straw', (-.018, .038, .178), rot(-19, -7, 25), 1.06); ends(n, 300, 80, 20, 46)


def four(n):    # the china doll
    n.add('straw', stuffing()); m = wear(n, 'dress', 'floral', 1100); sew(n, m, 'plain', '#b9b2a2', ((0, -.2, .86), .27, .36, 2)); sew(n, m, 'sacking', '#efe9dc', ((-.36, -.05, 1.35), .08, .09, 20), ((.12, -.2, .52), .10, .12, -14)); n.add('plain', girdle(m, 1.08, .013, 1), col='#7f7666'); n.add('plain', collar('#c9c2b2', 9, .070, .12, .030))
    if not L.far: n.add('rubber', *[button(m, (0, -.15, z), .008) for z in (1.40, 1.33, 1.26, 1.19)], col='#e8e2d0')
    n.add('cloth', glove(1, .15, .74), glove(-1, .15, .74), col='#b7b0a0'); n.add('rubber', boot(1, .15, .9), boot(-1, .15, .9)); head_on(n, 'doll'); ends(n, 400, 40, 34)


def five(n):    # the patchwork boy in a school blazer
    n.add('straw', stuffing(0, True)); m = wear(n, 'blazer', 'stripe', 560); s = garment('shirt', CUTS['shirt']); n.add('plain', front_only(s, .12)); w = wear(n, 'shorts', 'cloth2', 240); sew(n, m, 'check', '#cfc6b4', ((-.36, -.05, 1.35), .085, .10, 12)); sew(n, w, 'floral', '#b9ad98', ((.09, -.15, .72), .10, .11, -8)); sew(n, m, 'cloth2', '#1d2536', ((.09, -.15, 1.22), .075, .085, 0)); n.add('stripe', collar('#d8d4ca', 13, .07, .32, .03))
    tie = lambda u, v: np.stack([(u - .5) * np.interp(v, [0, .07, .12, .85, 1], [.030, .034, .024, .066, .004]) + .012 * np.sin(v * 5), -.122 - .020 * np.sin(np.pi * v) - .006 * np.cos((u - .5) * 3) - .012 * v, 1.495 - .33 * v], -1); n.add('stripe', sheet(tie, 5, 18, uv=lambda u, v: np.stack([u * .05 + v * .3, v * .33 - u * .05], -1)))
    if not L.far: n.add('rubber', *[button(m, (.03, -.15, z), .011) for z in (1.10, 1.02)], col='#9a8240')
    for s_ in (1, -1):
        p = [(s_ * .1045, .010, .10), (s_ * .1035, .010, .22), (s_ * .1015, .004, .34 if s_ > 0 else .27), (s_ * .1010, .003, .43 if s_ > 0 else .32)]; k = tube(p, [.050, .058, .067, .066], 20, False); k = k.bend(lambda v: v + noise(v * [1, 1, 3.], .06, 5, 3)[:, None] * [.005, .005, 0]); n.add('cloth', k, col='#565b62'); n.add('rubber', boot(s_, .11, .92)); n.add('timber', *twigs(s_, 40 + s_, .15)[0], col='#7c6a52')
    head_on(n, 'patch'); put_hat(n, 'cap', (0, .016, .222), rot(-9, 7, 14), 1.02); ends(n, 500, 60, 46)
WHO = {1: one, 2: two, 3: three, 4: four, 5: five}


# ---------- bones ----------
def weigh(size):
    """How much each bone pulls on each point: worked out from where the point is in the rest pose."""
    def w(v):
        v = v / size; x, y, z = v.T; ax = np.abs(x); W = np.zeros((len(v), len(BONES))); I = {b: i for i, b in enumerate(BONES)}; al = (ax - .175) * ARM[0] + (z - 1.425) * ARM[2]; off = np.hypot((ax - .175) * -ARM[2] + (z - 1.425) * ARM[0], y); head = st(1.535, 1.575, z) * st(.42, .36, ax); lim = .13 + .35 * al + 2 * np.maximum(al - .45, 0); arm = np.where(z > .7, st(-.06, .11, al) * st(lim + .035, lim - .025, off), 0) * (1 - head)
        body = 1 - arm - head; leg = st(.98, .80, z) * body; t = body - leg; a, b, c = st(.97, 1.09, z), st(1.13, 1.30, z), st(1.47, 1.53, z); W[:, I['hips']] = t * (1 - a); W[:, I['spine']] = t * a * (1 - b); W[:, I['chest']] = t * a * b * (1 - c); W[:, I['neck']] = t * a * b * c; W[:, I['head']] = head; r = st(-.05, .05, x)
        for k, sd, al_ in (('l', r, x > 0), ('r', 1 - r, x <= 0)):
            e, h = st(.23, .35, al), st(.535, .585, al); q = arm * al_; W[:, I[f'arm-{k}']] = q * (1 - e); W[:, I[f'fore-{k}']] = q * e * (1 - h); W[:, I[f'hand-{k}']] = q * h; l = leg * sd; e, h = st(.58, .42, z), st(.125, .075, z); W[:, I[f'thigh-{k}']] = l * (1 - e); W[:, I[f'shin-{k}']] = l * e * (1 - h); W[:, I[f'foot-{k}']] = l * h
        j = np.argsort(-W, 1)[:, :4]; q = np.take_along_axis(W, j, 1); j[q <= 0] = 0; return j, q
    return dict(weigh=w)


def swing(a, b):
    """The least turn that takes direction a to b."""
    a, b = np.asarray(a, float) / np.linalg.norm(a), np.asarray(b, float) / np.linalg.norm(b); c = np.cross(a, b); d = a @ b; k = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + k + k @ k / (1 + d) if d > -.999 else rot(180)


# directions are for the figure's own left, right; x is to its left, -y ahead. Turns are (nod, lean, twist) in degrees.
POSES = dict(
    cross=dict(chest=(4, 0, 0), head=(26, 9, 6), arm=((1, 0, .03), (-1, 0, .05)), fore=((1, -.04, -.02), (-1, .02, -.03)), hand=((.8, -.1, -.7), (-.8, -.1, -.6)), thigh=((-.02, 0, -1), (.03, 0, -1)), shin=((-.05, .02, -1), (.05, .05, -1)), foot=38, lift=.10),
    stand=dict(chest=(6, 0, 0), head=(10, -13, 0), arm=((.20, -.03, -1), (-.24, .02, -1)), fore=((.10, -.16, -1), (-.12, -.10, -1)), hand=((.02, -.12, -1), (-.05, -.10, -1)), thigh=((.05, 0, -1), (-.05, -.02, -1)), shin=((.03, .03, -1), (-.03, .02, -1))),
    reach=dict(hips=(4, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), head=(-14, 6, 0), arm=((.32, -1, -.12), (-.34, -1, -.30)), fore=((.02, -1, .10), (-.06, -1, .02)), hand=((-.05, -1, -.15), (.05, -1, -.10)), thigh=((.05, -.38, -1), (-.06, .22, -1)), shin=((.02, .10, -1), (-.02, .42, -1))),
    stoop=dict(hips=(16, 0, 0), spine=(26, 0, 4), chest=(24, 5, 6), head=(-46, 12, -8), arm=((.24, -.30, -1), (-.30, -.42, -1)), fore=((.06, -.42, -1), (-.02, -.62, -1)), hand=((0, -.5, -1), (.02, -.7, -1)), thigh=((.14, -.48, -1), (-.14, -.36, -1)), shin=((.04, .34, -1), (-.06, .40, -1))),
    peer=dict(hips=(3, 4, 0), spine=(4, 10, 4), chest=(6, 13, 10), head=(4, 27, -14), arm=((.70, -.35, -.75), (-.22, .02, -1)), fore=((-.18, -.62, .80), (-.10, -.10, -1)), hand=((-.35, -.40, .85), (-.05, -.15, -1)), thigh=((.12, -.06, -1), (-.03, .02, -1)), shin=((.06, .10, -1), (-.03, .03, -1))))


def pose(p, size):
    """Turns for every bone, each within its parent, and where the hips go so that the feet stand on the ground."""
    G = {}; out = {}; at = {}
    for b in BONES:
        up = UP[b]; k = b[-1]; nm = b[:-2] if b[-2:] in ('-l', '-r') else b; i = 0 if k == 'l' else 1; base = G[up] if up else np.eye(3)
        if nm in ('hips', 'spine', 'chest', 'neck', 'head'): R = base @ rot(*p.get(nm, (0, 0, 0)))
        elif nm in ('arm', 'fore', 'hand'): R = swing(ARM * [1 - 2 * i, 1, 1], p[nm][i])
        elif nm == 'thigh': R = swing(J[f'shin-{k}'] - J[b], p[nm][i])
        elif nm == 'shin': R = swing(J[f'foot-{k}'] - J[b], p[nm][i])
        else: R = rot(p.get('foot', 0))
        G[b] = R; out[b] = base.T @ R; at[b] = (at[up] + base @ (J[b] - J[up])) if up else J[b].copy()
    low = min(at['foot-l'][2], at['foot-r'][2]) - J['foot-l'][2]; return out, (J['hips'] + [0, 0, p.get('lift', 0) - low]) * size


def pole():
    n = Node('scarecrow-pole', solid=dict(shape='cylinder', radius=.08, height=2.1)); n.add('timber', beam((0, .03, -.35), (.015, .0, 2.10), .075, .065, (0, 1, 0), bev=.010, seed=3, warp=.012), beam((-.86, -.055, 1.49), (.84, -.050, 1.55), .055, .045, bev=.008, seed=8, warp=.015)); a = np.linspace(0, TAU * 4, 90 if not L.far else 14); n.add('hessian', tube(np.stack([.052 * np.cos(a) * 1.05 + .012, .062 * np.sin(a) - .022, 1.52 + .050 * np.sin(a * .5 + .8) + .004 * a / TAU], 1), .0055, 6), tube([(.05, -.07, 1.49), (.075, -.085, 1.36), (.066, -.075, 1.18), (.085, -.08, 1.10)], .005, 5))
    for s in (-1, 1): n.add('hessian', cat([tube([(s * .70 + .004 * t, -.052 + .036 * np.cos(t), 1.52 + s * .024 + .042 * np.sin(t)) for t in np.linspace(0, TAU * 2, 25)], .0045, 5), tube([(s * .70, -.09, 1.50), (s * .715, -.10, 1.40), (s * .705, -.09, 1.31)], .0042, 5)]))
    n.add('stalk', tuft((0, -.03, 1.55), (0, -.3, .1), .07, 50, .12, 71, .8), tuft((.70, -.05, 1.52), (.6, 0, -.6), .04, 26, .10, 72, .6), tuft((0, 0, .02), (0, 0, 1), .20, 90, .13, 73, 1.4)); n.add('sacking', clip(m := sheet(lambda u, v: np.stack([-.62 + u * .16 + .012 * np.sin(v * 9), -.082 - .010 * np.sin(u * 8) * v, 1.525 - v * .27], -1), 14, 20), (.5 - np.abs(m.uv[:, 0] / .16 - .5)) * .16 + .25 - m.uv[:, 1] + .06 * noise(m.v, .05, 9, 3) - .02), col='#efe9dc'); return n


def main():
    g = Glb('Made in Blender for Newent in 3D.')
    for i, who in WHO.items():
        if sys.argv[1:] and str(i) not in sys.argv[1:]: continue
        size = SIZE[i]; name = f'scarecrow-{i}'; top = len(g.d['nodes']); g.d['nodes'].append(dict(name=name, extras=dict(solid=dict(shape='cylinder', radius=.3, height=1.9 * size)), children=[])); g.d['scenes'][0]['nodes'].append(top); hold = []
        for far in (False, True):
            L.far, L.small = far, 0; n = Node(name + ('-far' if far else '-near')); who(n)
            for k, ms in n.parts.items(): n.parts[k] = [m.at(k=size) for m in ms]
            n.skin = weigh(size); shade(n, rays=12 if far else 36, reach=.7, strength=.78, damp=.18); L.far, L.small = False, .22; a = g.node(n, top=False); hold.append(a); print(f'  {n.name:20s}{g.tris(a):7d} tris {len(n.parts)} draws', max(m.v[:, 2].max() for l in n.parts.values() for m in l).round(2), 'm', flush=True)
        sk, nd = g.rig(i, BONES, UP, J, size, None); g.d['nodes'][top]['children'] = hold + [nd['hips']]
        for a in hold: g.d['nodes'][a]['skin'] = sk
        for p, q in POSES.items(): R, h = pose(q, size); g.clip(f'{p}-{i}', [(nd[b], 'rotation', [0, .1], [R[b]] * 2) for b in BONES] + [(nd['hips'], 'translation', [0, .1], [h] * 2)])
    if not sys.argv[1:] or 'pole' in sys.argv:
        for far in (False, True): L.far = far; n = pole(); L.far = False; shade(n, rays=30); a = g.node(n, '-far' if far else ''); print(f'  {n.name:20s}{g.tris(a):7d} tris')
    if not sys.argv[1:] or 'crow' in sys.argv: n = crow.crow(); shade(n, **crow.crow.shade); a = g.node(n); print(f'  crow {g.tris(a)} tris'); crow.clips(g)
    g.save(f'{OUT}/scarecrows{"-" + sys.argv[1] if sys.argv[1:] else ""}.glb')


if __name__ == '__main__': main()
