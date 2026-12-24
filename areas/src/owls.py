"""Five owls: python owls.py [species ...] bakes them; mews.py puts them together.

Every feather is its own small curved blade on the detailed bird (three to four thousand a bird). They are baked
onto a smooth body, so the game draws a few thousand triangles. Sizes here are for a bird one unit tall.
"""
import sys, inspect, numpy as np
from sculpt import *
import sculpt

NECK = np.array([0, .005, .655])     # where the head turns
KINDS = dict(
    barn=dict(height=.36, head=(.172, .145, .165), disc=(.082, .088), eye=.026, legs=(.030, .017), belly='#efe6d2', back='#c48a45', wash='#8d8a86', mark='#4a3220', disc_c=('#f4ede0', '#e8dcc6'), rim='#a8713a', beak='#d9c7a8', foot='#b59a78', tufts=0),
    tawny=dict(height=.40, head=(.205, .175, .175), disc=(.088, .092), eye=.031, legs=(.044, .034), belly='#cdb591', back='#7a4e2a', wash='#a57b4c', mark='#2c1a10', disc_c=('#b39a78', '#8a6a48'), rim='#33200f', beak='#b8a26a', foot='#c4ae8a', tufts=0),
    eagle=dict(height=.68, head=(.180, .155, .150), disc=(.075, .078), eye=.030, legs=(.056, .046), belly='#c99b5e', back='#5e4024', wash='#b07f45', mark='#17100b', disc_c=('#b59a70', '#8c6e48'), rim='#1d130c', beak='#2a2724', foot='#bfa06c', tufts=1),
    snowy=dict(height=.62, head=(.165, .150, .150), disc=(.070, .072), eye=.026, legs=(.060, .056), belly='#f2f0ea', back='#eceae4', wash='#d9d6cf', mark='#3a3632', disc_c=('#f6f4ef', '#ebe8e0'), rim='#dcd8ce', beak='#25221f', foot='#f0ede6', tufts=0),
    grey=dict(height=.70, head=(.215, .185, .185), disc=(.100, .104), eye=.023, legs=(.050, .040), belly='#a9a59c', back='#6e6a64', wash='#96918a', mark='#2b2724', disc_c=('#b9b5ab', '#6f6b64'), rim='#2a2522', beak='#c9a63e', foot='#a09a8e', tufts=0))


def skin(c, level): v, f = biggest(*_iso(c, level)); return v, f


def _iso(c, level):
    from skimage.measure import marching_cubes
    v, f, _, _ = marching_cubes(np.pad(c.f, 1, constant_values=.2), level, spacing=(c.h,) * 3); return (v + c.lo - c.h).astype(np.float32), f.astype(np.int32)


def spread(v, ok, size, seed):
    """Picks points where `ok`, about `size` apart (size may differ from point to point)."""
    q = np.random.default_rng(seed); o = q.permutation(np.flatnonzero(ok)); from scipy.spatial import cKDTree; t = cKDTree(v); gone = np.zeros(len(v), bool); out = []
    for i in o:
        if gone[i]: continue
        out.append(i); gone[t.query_ball_point(v[i], size[i])] = True
    return np.array(out)


def blades(P, D, N, ln, wd, lift, colour, seed, cup=.25, tip=.5, na=9, nt=15, thick=.0):
    """Feathers rooted at P, lying along D with their backs to N. colour(across -1..1, along 0..1, one row a feather)."""
    D = D - N * (D * N).sum(1, keepdims=True); D /= np.maximum(np.linalg.norm(D, axis=1, keepdims=True), 1e-9); X = np.cross(D, N); m = len(P); a = np.linspace(-1, 1, na); t = np.linspace(0, 1, nt); A, T = np.meshgrid(a, t); A, T = A.ravel(), T.ravel(); w = np.sin(np.pi * np.clip(.10 + .90 * T ** .75, 0, 1)) ** tip; w = np.where(T > .97, w * .55 + .03, w)
    q = np.random.default_rng(seed); jit = q.normal(0, 1, (m, 3)); ln, wd, lift = (np.broadcast_to(k, m)[:, None] for k in (ln, wd, lift)); along = T * (1 - .10 * np.abs(A) ** 2)
    barb = np.sin((T * 1.0 + np.abs(A) * .35) * 46 + jit[:, :1] * 3) * .5 + .5; up = lift * (T ** 1.2 * .95 + .10) + wd * (-cup * A ** 2) + ln * .010 * (barb - .5) + ln * .018 * np.exp(-(A / .12) ** 2); V_ = P[:, None] + D[:, None] * (ln * along)[..., None] + X[:, None] * (wd * A * w + ln * .05 * jit[:, 1:2] * T)[..., None] + N[:, None] * up[..., None]
    C = colour(np.broadcast_to(A, (m, len(A))), np.broadcast_to(T, (m, len(T))), q) * (.86 + .20 * barb + .06 * jit[:, 2:3])[..., None]; i = np.arange(na * nt).reshape(nt, na); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); F = (f[None] + (np.arange(m) * na * nt)[:, None, None]).reshape(-1, 3); V_ = V_.reshape(-1, 3)
    c = np.cross(V_[F[:, 1]] - V_[F[:, 0]], V_[F[:, 2]] - V_[F[:, 0]]).reshape(m, -1, 3).mean(1); F = F.reshape(m, -1, 3); bad = (c * N).sum(1) < 0; F[bad] = F[bad][:, :, ::-1]; return V_, F.reshape(-1, 3), np.clip(C, 0, 1).reshape(-1, 3)


def pattern(kind, region, P):
    """How each species' feathers are marked, in each part of the bird."""
    k = KINDS[kind]; b, bk, wa, mk = (hexc(k[q]) for q in ('belly', 'back', 'wash', 'mark')); patch = st(-.15, .45, noise(P, .16, 5, 3))[:, None, None]
    def colour(A, T, q):
        m = len(A); r = q.random((m, 1)); base = {'breast': b, 'leg': hexc(k['foot'])}.get(region, None); c = np.broadcast_to(base, A.shape + (3,)).copy() if base is not None else bk * (1 - patch) + wa * patch; c = np.broadcast_to(c, A.shape + (3,)).copy(); mark = np.zeros(A.shape); some = np.where(q.random((m, 1)) < (.42 if region == 'breast' else .8), 1., .12)
        if kind == 'barn':
            if region == 'breast': mark = .75 * (np.hypot(A * .9, (T - .80) * 3) < .26) * (r < .30)
            elif region in ('back', 'head', 'wing'): mark = .85 * (np.hypot(A, (T - .72) * 3.0) < .34); white = np.hypot(A, (T - .86) * 4) < .30; c = mix(c, (.93, .90, .84), white * .9); mark = mark * ~white
            else: mark = .45 * (np.sin(T * 26 + r) > .55)
        elif kind == 'tawny':
            mark = .9 * some * (np.abs(A) < .20 * (1.1 - T)) + .45 * (np.sin(T * (13 if region != 'flight' else 24) + r * 2 + np.abs(A) * 1.4) > .50) * (T > .3); c = mix(c, hexc('#e9dabd'), (r < .10) * (np.abs(A) > .3) * .8 * (region in ('back', 'wing')))
        elif kind == 'eagle':
            mark = .95 * some * (np.abs(A) < (.42 if region in ('back', 'head') else .24) * (1.1 - .6 * T)) + .45 * (np.sin(T * (20 if region != 'flight' else 26) + r * 3) > .62) * (np.abs(A) > .2)
        elif kind == 'snowy': mark = .85 * (np.abs(np.sin(T * 5.5 + .8)) < .28) * (np.abs(A) < .8) * (r < (.55 if region in ('back', 'wing', 'flight') else .45 if region == 'breast' else .2)) * (T > .35)
        else: mark = .75 * some * (np.abs(A) < .20) + .45 * (np.sin(T * (17 if region != 'flight' else 24) + r * 6) > .35)
        c = mix(c, mk, np.clip(mark, 0, 1)); return c * (.90 + .16 * T)[..., None]
    return colour


def body(kind):
    k = KINDS[kind]; r1, r2 = k['legs']; c = Clay((-.34, -.34, -.10), (.34, .42, .80), .0042); c.ball((0, .02, .42), (.195, .180, .275), euler(-9), k=.05); c.ball((0, -.035, .50), (.175, .150, .19), k=.08); c.cone((0, .0, .60), (0, .005, .69), .168, .135, .07); c.ball((0, .09, .25), (.115, .12, .14), k=.08)
    for x in (-1, 1):
        c.ball((x * .160, .050, .455), (.055, .150, .215), euler(-13, x * 6, 0), k=.04); c.cone((x * .078, .0, .22), (x * .082, -.028, .055), r1 * 1.55, r2 * 1.1, .05)
        F = (x * .082, -.03, .032); c.ball(F, (r2 * 1.1, r2 * 1.2, .026), k=.02)
        for a, ln in ((-26 * x, .092), (4 * x, .105), (36 * x, .088), (172, .060)): t = np.radians(a); d = V(np.sin(t), -np.cos(t), 0); p = V(*F) + d * .02; e = p + d * ln * .85; c.tube([p, (p + e) / 2 + V(0, 0, .010), e - V(0, 0, .008)], [.0165, .0150, .0145], .012); c.tube([e - V(0, 0, .002), e + d * .022 + V(0, 0, .004), e + d * .044 - V(0, 0, .018)], [.0105, .0075, .0015], .004)
    c.muscle((0, .13, .30), (0, .235, .02), .075, .022, .03)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); foot = (v[:, 2] < .062); talon = np.zeros(len(v), bool)
    for x in (-1, 1): e = v - [x * .082, -.03, .032]; talon |= (np.hypot(e[:, 0], e[:, 1]) > .108) & foot & (np.abs(e[:, 0]) < .1)
    tal2 = foot & (v[:, 1] > .048) & (v[:, 1] < .11); talon |= tal2; col = np.tile(hexc(k['foot']) * .8, (len(v), 1)); col *= (.75 + .35 * noise(v, .012, 3, 2))[:, None].clip(.4, 1.2); col[talon] = (.05, .045, .04); parts = [(v, f, np.clip(col, 0, 1))]
    # plumage
    x, y, z = v.T; ax = np.abs(x); side = st(.115, .150, ax) * st(-.10, -.02, y) * st(.17, .25, z) * st(.67, .60, z); backp = st(.02, .08, y + (ax > .1) * .03); region = np.where(z < .20, 3, np.where(side > .5, 2, np.where(backp > .5, 1, 0))); sk = np.array([hexc(k['belly']), hexc(k['back']), hexc(k['back']), hexc(k['foot'])])[region] * .72; up_ = z > (.055 if r2 > .03 else .115); col[up_] = sk[up_]; parts[0] = (v, f, np.clip(col, 0, 1)); feathered = (z > (.055 if r2 > .03 else .115)) & ~((z < .20) & (y > .10) & (ax < .1)); ly = np.array([.062, .072, .078, .040])[region] * (1 + .25 * noise(v, .3, 8, 1)) * np.random.default_rng(6).uniform(.8, 1.25, len(v)); size = ly * .235; pick = spread(v, feathered, size, 7)
    D = np.tile([0, .10, -1.], (len(v), 1)); D[:, 0] = -np.sign(x) * .12 * backp; D += np.random.default_rng(5).normal(0, .13, D.shape); w = np.array(['breast', 'back', 'wing', 'leg'])
    for g in range(4): i = pick[region[pick] == g]; parts.append(blades(v[i] - n[i] * .003, D[i], n[i], ly[i], ly[i] * (.30 if g != 3 else .22), ly[i] * (.13 if g != 3 else .24), pattern(kind, w[g], v[i]), g))
    # flight feathers: three tiers down each wing, then the tail
    for s in (-1, 1):
        for tier, (m, z0, z1, ln, wd, off) in enumerate(((11, .52, .33, .17, .024, .016), (11, .47, .27, .25, .027, .010), (9, .43, .30, .37, .025, .004))):
            t = np.linspace(0, 1, m); P = np.stack([s * (.200 - .05 * t ** 2 + off), -.04 + .19 * t, z0 + (z1 - z0) * t * .55], 1); N_ = np.stack([s * (1 - .55 * t), .25 + .8 * t, .12 + t * 0], 1); N_ /= np.linalg.norm(N_, axis=1, keepdims=True); D_ = np.stack([-s * (.10 + .22 * t), .42 - .12 * t, -1 + t * 0], 1); parts.append(blades(P, D_, N_, ln * (1 - .15 * t), wd, .012, pattern(kind, 'flight', P), 20 + tier + s, .20, .32, 11, 40))
    t = np.linspace(-1, 1, 9); P = np.stack([.060 * t, .155 - .02 * np.abs(t), .24 - .01 * np.abs(t)], 1); parts.append(blades(P, np.stack([.10 * t, .42 + 0 * t, -1 + 0 * t], 1), np.stack([.35 * t, 1 + 0 * t, .4 + 0 * t], 1) / 1.1, .245 - .02 * np.abs(t), .026, .004, pattern(kind, 'flight', P), 31, .15, .30, 11, 40)); return parts, _iso(c, .0085), .8


def head(kind):
    k = KINDS[kind]; rx, ry, rz = k['head']; du, dz = k['disc']; er = k['eye']; o = np.array([0, -.02, .80]); c = Clay((-.29, -.32, .46), (.29, .26, 1.14), .0032); c.ball(o, (rx, ry, rz), k=.02); c.cone((0, .005, .640), (0, -.005, .72), .168, .155, .06); ex = du * .80; ey = o[1] - ry * .80; ez = o[2] + .006
    for s in (-1, 1): c.ball((s * ex, ey - ry * .62 + .015, ez), (du * 1.02, ry * .60, dz * 1.10), k=.045, op='sub')
    c.muscle((0, ey - .010, ez + .085), (0, ey - .030, ez - .045), .017, .020, .035)
    for s in (-1, 1): c.muscle((s * .012, ey - .012, ez + .030), (s * (ex + .055), ey + .012, ez + .050 + (.018 if k['tufts'] else .006)), .019, .017, .028); c.ball((s * ex, ey + er * .55, ez), er * 1.18, k=.012, op='sub')
    B = V(0, ey - .030, ez - .040); beak = [B + V(0, .012, .022), B + V(0, -.018, .004), B + V(0, -.022, -.022), B + V(0, -.012, -.044)]; c.tube(beak, [.0165, .0155, .0100, .0020], .006); c.cone(B + V(0, .004, -.016), B + V(0, -.006, -.034), .010, .004, .004)
    if k['tufts']:
        for s in (-1, 1): c.tube([(s * .085, -.075, .925), (s * .125, -.060, .985), (s * .150, -.035, 1.045)], [.036, .024, .006], .03)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); x, y, z = v.T; near = np.min([np.linalg.norm(v - (B + np.array(q) - B), axis=1) for q in [b * (1 - t) + a * t for a, b in zip(beak[1:], beak[:-1]) for t in np.linspace(0, 1, 6)]], 0); bk = (near < .0185) & (y < ey - .016) & (z < ez - .012); col = np.tile(hexc(k['back']) * .72, (len(v), 1)); col[y < -.09] = hexc(k['disc_c'][1]) * .75; col[(z < .72) & (y < -.02)] = hexc(k['belly']) * .75; col[bk] = hexc(k['beak']) * (.8 + .3 * noise(v[bk], .01, 3, 2))[:, None].clip(.6, 1.1)
    E = np.array([[-ex, ey, ez], [ex, ey, ez]]); de = np.stack([np.hypot((v[:, 0] - e[0]) / du, (v[:, 2] - e[2]) / dz) for e in E], 1); near_e = de.argmin(1); d = de.min(1); front = n[:, 1] < .35; disc = front & (d < 1.32) & (y < o[1] - ry * .20); hole = np.linalg.norm(v - (E[near_e] + [0, er * .55, 0]), axis=1) < er * 1.26; col[hole] = (.03, .025, .02); parts = [(v, f, np.clip(col, 0, 1))]; free = ~hole & ~bk & (z > .56)
    # face: fine rays round each eye; then a dark ruff; then the crown
    size = np.where(disc, .0046 + .0025 * np.clip(d, 0, 1), .0098); pick = spread(v, free, size, 9); a = pick[disc[pick] & (d[pick] < 1.12)]; r = pick[disc[pick] & (d[pick] >= 1.12)]; b = pick[~disc[pick]]; ray = v - E[near_e]; ray[:, 1] = 0; c0, c1 = (hexc(q) for q in k['disc_c']); rim = hexc(k['rim'])
    def face(i):
        dd = d[i][:, None]
        def colour(A, T, q):
            e = dd + T * .20; w = st(.35, 1.0, e); c = mix(np.broadcast_to(c0, A.shape + (3,)), c1, w)
            if kind == 'grey': c = mix(c, hexc('#2e2a27'), (np.sin(e * 29) > .25) * .8); c = mix(c, hexc('#eceae2'), ((np.abs(v[i, 0]) < .042) & (d[i] > .55))[:, None] * np.ones(A.shape) * .9); c = mix(c, (.04, .035, .03), ((np.abs(v[i, 0]) < .030) & (v[i, 2] < ez - .078))[:, None] * np.ones(A.shape))
            if kind in ('tawny', 'eagle'): c = mix(c, hexc(k['mark']), (np.sin(e * 24 + 1) > .6) * .35); c = mix(c, hexc('#e6d8bc'), ((np.abs(v[i, 0]) < .030) & (d[i] > .5))[:, None] * np.ones(A.shape) * .7)
            if kind == 'barn': c = mix(c, hexc('#a0683a'), st(.55, .30, e) * .55 * (np.abs(v[i, 0]) < ex)[:, None])
            return mix(c, rim, st(.93, 1.10, e))
        return colour
    parts.append(blades(v[a], ray[a], n[a], .034, .0052, .0030, face(a), 40, .1, .6, 5, 12)); parts.append(blades(v[r], ray[r], n[r], .024, .009, .009, lambda A, T, q: np.broadcast_to(rim, A.shape + (3,)) * (.8 + .5 * q.random((len(A), 1)))[..., None], 41, .2, .6, 5, 9))
    D = np.stack([-x * .2, np.full(len(v), .75), -.45 - .9 * st(.80, .66, z)], 1); D[y < -.06, 1] = .15; ln = .038 + .022 * st(.80, .66, z)
    if k['tufts']: tu = (z > .945) & (np.abs(x) > .09); D[tu] = np.stack([np.sign(x[tu]) * .35, .25 + 0 * x[tu], 1 + 0 * x[tu]], 1); ln[tu] = .06
    region = np.where((y < -.02) & (z < .72), 0, 1)
    for g, nm in enumerate(('breast', 'head')): i = b[region[b] == g]; parts.append(blades(v[i] - n[i] * .002, D[i], n[i], ln[i], ln[i] * .27, ln[i] * .18, pattern(kind, nm, v[i]), 50 + g))
    return parts, _iso(c, .0052), .8


def _made(fn, kind):
    def make():
        parts, low, rough = fn(kind); H = KINDS[kind]['height']; k = np.cumsum([0] + [len(p[0]) for p in parts]); v = np.concatenate([p[0] for p in parts]); f = np.concatenate([p[1] + a for p, a in zip(parts, k)]); c = np.concatenate([p[2] for p in parts]); org = NECK if fn is head else np.zeros(3); r = np.full(len(v), rough); dark = c.max(1) < .07; r[dark] = .35; return (v - org) * H, f, dict(paint=c), r, None, ((low[0] - org) * H, low[1])
    make.__module__ = __name__; return make


def load(name):
    kind, part = name.split('_') if '_' in name else name.split('-'); H = KINDS[kind]['height']; return carve(f'{kind}-{part}', _made(dict(body=body, head=head)[part], kind), 5200 if part == 'body' else 4000, 1024, .022 * H)


if __name__ == '__main__':
    for k in sys.argv[1:] or KINDS: load(k + '-body'); load(k + '-head')
