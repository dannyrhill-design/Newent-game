"""One carrion crow, life size, that can perch or fly."""
import numpy as np
import sculpt, surfaces
from lib import *
from surfaces import X, Y, S, N, st, u8, nor, orm
from sculpt import carve, Clay, biggest, normals, smoothed, euler
from owls import blades, spread, noise as _n
NK = np.array([0, -.088, .245]); INK = np.array([.030, .032, .042])


def _feather():
    """One feather, root at the bottom: the shaft up the middle and the barbs sloping off it."""
    a = np.abs(X - .5) * 2; b = np.sin((Y * 60 + a * 9 + N(6, 20, 401, 2) * 3) * TAU) * .5 + .5; sh = np.exp(-(a / .035) ** 2); c = np.zeros((S, S, 3), np.float32) + (.085, .088, .105); c = c * (.65 + .5 * b + .3 * N(8, 8, 402, 3))[..., None] + sh[..., None] * .07; return u8(c), nor(b * .35 + sh * 1.2, 1.4), orm(.42 + .2 * b)
surface('feather', _feather, 1., doubleSided=True); surface('horn', None, 1., pbr=dict(baseColorFactor=[.012, .012, .014, 1], roughnessFactor=.35, metallicFactor=0.))


def quill(p, d, nn, ln, wd, curl=.10, seed=0):
    d = np.asarray(d, float) / np.linalg.norm(d); nn = np.asarray(nn, float); nn = nn - d * (nn @ d); nn /= np.linalg.norm(nn); x = np.cross(d, nn); r = np.random.default_rng(seed); k = r.uniform(.8, 1.1)
    def fn(u, v): w = wd * np.sin(np.pi * np.clip(.12 + .88 * v ** .8, 0, 1)) ** .4 * np.where(v > .98, .35, 1); return np.asarray(p, float) + d * (v * ln)[..., None] + x * ((u - .5) * 2 * w)[..., None] - nn * (curl * ln * v ** 2 + wd * .35 * (2 * u - 1) ** 2)[..., None]
    U = np.linspace(0, 1, 3); V_ = np.r_[np.linspace(0, .9, 5), 1.]; a, b = np.meshgrid(U, V_); m = grid(fn(a, b), uv=np.stack([a, b], -1)); m = m if (m.n @ nn).mean() > 0 else M(m.v, -m.n, m.uv, m.f[:, ::-1]); return m.tint(np.ones(3) * k)


def _plume(v, f, n, ok, size, seed, D):
    i = spread(v, ok, size * .26, seed); return blades(v[i] - n[i] * .001, D[i], n[i], size[i], size[i] * .30, size[i] * .10, lambda A, T, q: np.broadcast_to(INK, A.shape + (3,)) * (.75 + .7 * T + .35 * q.random((len(A), 1)))[..., None], seed)


def _join(parts, org, horn):
    k = np.cumsum([0] + [len(p[0]) for p in parts]); v = np.concatenate([p[0] for p in parts]); return v - org, np.concatenate([p[1] + a for p, a in zip(parts, k)]), dict(paint=np.concatenate([p[2] for p in parts])), np.r_[np.where(horn, .3, .6), np.full(k[-1] - k[1], .45)], None


def body():
    c = Clay((-.10, -.16, .02), (.10, .20, .34), .0024); c.ball((0, .005, .175), (.058, .115, .062), euler(24), k=.02); c.ball((0, -.045, .20), (.052, .058, .060), k=.03); c.cone((0, -.06, .21), (0, -.090, .25), .043, .034, .03); c.muscle((0, .08, .135), (0, .165, .085), .030, .014, .02)
    for s in (-1, 1): c.cone((s * .028, .012, .135), (s * .030, .006, .085), .021, .009, .015)
    v, f = biggest(*c.mesh()); n = normals(v, f); D = np.tile([0, .8, -.55], (len(v), 1)); z = np.zeros(len(v), bool); return _join([(v, f, np.tile(INK * .5, (len(v), 1))), _plume(v, f, n, ~z, np.full(len(v), .030), 3, D)], 0, z)


def head():
    c = Clay((-.06, -.24, .16), (.06, .0, .33), .0016); c.ball((0, -.105, .268), (.030, .036, .029), k=.01); c.cone((0, -.086, .235), (0, -.100, .262), .034, .029, .02); c.tube([(0, -.128, .268), (0, -.158, .266), (0, -.182, .256), (0, -.194, .246)], [.0135, .0115, .0070, .0012], .010); c.tube([(0, -.126, .258), (0, -.158, .254), (0, -.180, .250)], [.0095, .0070, .0025], .004); c.cone((0, -.200, .2575), (0, -.135, .2605), .0012, .0012, .0005, 'sub')
    for s in (-1, 1): c.ball((s * .0265, -.119, .275), .0052, k=.001)
    v, f = biggest(*c.mesh()); n = normals(v, f); e = np.min([np.linalg.norm(v - [s * .0265, -.119, .275], axis=1) for s in (-1, 1)], 0) < .0060; horn = (v[:, 1] < -.142) | e; D = np.tile([0, .9, -.35], (len(v), 1)); col = np.tile(INK * .6, (len(v), 1)); col[horn] = (.045, .045, .05); col[e] = (.02, .012, .01); size = np.where(v[:, 1] < -.115, .012, .020); return _join([(v, f, col), _plume(v, f, n, ~horn & (v[:, 1] < -.05), size, 5, D)], NK, horn)


def crow():
    if L.far: return None
    n = Node('crow', solid=None); mb, mh = carve('crow-body', body, 1500, 512, .012, 200)['paint'], carve('crow-head', head, 900, 512, .008, 120)['paint']; L.small = 0; b = n.kid(Node('crow-body', (0, 0, .15))); O = np.array([0, 0, .15]); b.add(mb, sculpt.piece('crow-body').at(-O)); h = b.kid(Node('crow-head', NK - O)); h.add(mh, sculpt.piece('crow-head'))
    b.add('feather', *[quill((.012 * t, .115, .118 - .003 * abs(t)), (.16 * t, 1, -.42), (.10 * t, .4, 1), .175 - .006 * abs(t), .017, .02, i).at(-O) for i, t in enumerate(np.linspace(-1, 1, 9))])
    lg = n.kid(Node('crow-legs', (0, .006, .105)))
    for s in (-1, 1):
        F = np.array([s * .030, -.012, .006]); lg.add('horn', *[m.at((0, -.006, -.105)) for m in [tube([(s * .030, .004, .105), (s * .030, .010, .062), F + [0, .004, .004]], [.0058, .0040, .0040], 7)] + [tube([F, F + np.array([np.sin(a), -np.cos(a), 0]) * l * .55 + [0, 0, .004], F + np.array([np.sin(a), -np.cos(a), 0]) * l + [0, 0, -.004]], [.0036, .0032, .0012], 6) for a, l in ((-.45, .036), (0, .044), (.45, .036), (np.pi, .034))]])
    fo = b.kid(Node('crow-folded'))
    for s in (-1, 1):
        N_ = lambda t: (s, .1, .35 + .5 * t); P = lambda y, z, o=0: np.array([s * (.060 + o - .10 * max(y, 0)), y, z]) - O
        fo.add('feather', *[quill(P(.02 + .010 * i, .190 - .006 * i, .002 + .0008 * i), (-s * .13, 1, -.40 + .015 * i), N_(.8), .195 - .008 * i, .017, .03, 20 + i) for i in range(8)], *[quill(P(-.020 + .012 * i, .165 + .004 * i, .004 + .0006 * i), (-s * .06, 1, -.42), N_(.1 + .1 * i), .115, .017, .05, 40 + i) for i in range(8)], *[quill(P(-.055 + .013 * (i % 7), .165 + .016 * (i // 7) + .004 * (i % 7), .006 + .001 * (i // 7)), (0, 1, -.45), N_(.1 * (i % 7)), .060, .014, .10, 60 + i) for i in range(21)])
    for s, k in ((1, 'l'), (-1, 'r')):
        A = np.array([s * .040, -.045, .222]) - O; W = np.array([s * .150, -.030, .012]); w = b.kid(Node(f'crow-wing-{k}', A)); T = w.kid(Node(f'crow-tip-{k}', W)); U = (0, .05, 1)
        w.add('feather', tube([(0, 0, 0), W * .5 + [0, -.012, 0], W], [.014, .011, .008], 7), *[quill(W * t + [0, .002, -.002], (s * .10 * t, 1, -.03), U, .150 + .01 * t, .019, .05, 100 + i) for i, t in enumerate(np.linspace(0, 1, 10))], *[quill(W * t + [0, -.010, .004 + .002 * j], (s * .10, 1, -.05), U, .085 - .028 * j, .016, .06, 120 + i + 20 * j) for j in range(2) for i, t in enumerate(np.linspace(0, 1, 9))])
        T.add('feather', tube([(0, 0, 0), (s * .055, .012, 0)], [.008, .004], 6), *[quill((s * .055 * t, .012 * t, -.001), (s * np.sin(rad(12 + 76 * t)), np.cos(rad(12 + 76 * t)), 0), U, .165 + .055 * np.sin(np.pi * min(t * .75 + .1, 1)), .0155, .05, 150 + i) for i, t in enumerate(np.linspace(0, 1, 10))], *[quill((s * .055 * t, .012 * t - .008, .004), (s * np.sin(rad(8 + 70 * t)), np.cos(rad(8 + 70 * t)), 0), U, .085, .015, .06, 170 + i) for i, t in enumerate(np.linspace(0, 1, 8))])
    L.small = .22; return n
crow.shade = dict(rays=20, ground=False, reach=.06, strength=.5, damp=0)


def clips(g):
    """`loop`: perched, looking about. `fly`: one wingbeat and a bit of rise and fall."""
    nd = {d['name']: i for i, d in enumerate(g.d['nodes'])}; one, none = [1, 1, 1], [1e-4] * 3; hold = [0, 4.]; B = np.array([0, 0, .15]); H = [(0, (0, 0, 0)), (.7, (0, 0, 0)), (.82, (4, 0, 48)), (1.5, (4, 0, 48)), (1.6, (-6, 14, 20)), (2.3, (-6, 14, 20)), (2.42, (6, -8, -55)), (3.1, (6, -8, -55)), (3.2, (22, 0, -20)), (3.5, (22, 0, -20)), (3.65, (0, 0, 0)), (4., (0, 0, 0))]; tr = [(nd['crow-head'], 'rotation', [a for a, _ in H], [rot(*r) for _, r in H]), (nd['crow-body'], 'rotation', [0, 1.55, 1.7, 2.4, 2.6, 4], [rot(*r) for r in ((0, 0, 0), (0, 0, 0), (-5, 0, 0), (-5, 0, 0), (0, 0, 0), (0, 0, 0))]), (nd['crow-body'], 'translation', hold, [B, B]), (nd['crow-legs'], 'rotation', hold, [rot()] * 2), (nd['crow-folded'], 'scale', hold, [one, one])] + [(nd[f'crow-wing-{k}'], 'scale', hold, [none, none]) for k in 'lr'] + [(nd[f'crow-{p}-{k}'], 'rotation', hold, [rot()] * 2) for k in 'lr' for p in ('wing', 'tip')]
    g.clip('loop', tr); t = np.linspace(0, .56, 15); w = t / .56 * TAU; up = 14 + 40 * np.cos(w); tip = 4 + 26 * np.cos(w + .95); tr = [(nd['crow-head'], 'rotation', [0, .56], [rot(-20)] * 2), (nd['crow-body'], 'rotation', [0, .56], [rot(20)] * 2), (nd['crow-body'], 'translation', t, B + np.stack([0 * t, 0 * t, -.022 * np.cos(w - .5)], 1)), (nd['crow-legs'], 'rotation', [0, .56], [rot(82)] * 2), (nd['crow-folded'], 'scale', [0, .56], [none, none])]
    for s, k in ((1, 'l'), (-1, 'r')): tr += [(nd[f'crow-wing-{k}'], 'scale', [0, .56], [one, one]), (nd[f'crow-wing-{k}'], 'rotation', t, [rot(y=-s * a) for a in up]), (nd[f'crow-tip-{k}'], 'rotation', t, [rot(y=-s * a) for a in tip])]
    g.clip('fly', tr)
