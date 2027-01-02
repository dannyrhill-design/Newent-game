"""St Mary's as solid blocks for its destruction (Triumph, 194.4 s). Needs numpy and scipy.

    python church_pieces.py OUT.npz [size]      size 1 is the film's, 2 makes blocks twice as large for a quick try

Walls with their thickness, gables, roofs, rafters, tower, spire and buttresses, from the same measures as map/src/build/church.js, cut
into uneven convex blocks: small round the place the fire hits, larger away from it. Blender's own coordinates (the film town's).
  V, VO     points of all blocks, where each block begins          F, FO   triangles (numbers within the block), where each begins
  C, M      middle, mass (kg)      K  kind: 0 wall, 1 roof slab, 2 rafter, 3 spire, 4 tower, 5 buttress      LINK  blocks that touch: a, b, area      SO  the wall or slab it was cut from"""
import sys, numpy as np
from scipy.spatial import ConvexHull, HalfspaceIntersection, cKDTree
OUT = sys.argv[1]; SIZE = float(sys.argv[2]) if len(sys.argv) > 2 else 1.; R = np.random.default_rng(1679)
CX, CZ, DX, DZ, BASE = 76.1, -111.4, .985, -.172, -.4
NAVE = (0, 21, 0, 23.6, 8.2, 6.2); CHANCEL = (20.6, 35.4, 6.7, 17.8, 5.6, 5.6); CHAPEL = (20.6, 31, 0, 6.7, 4.9, 4.1)      # x0 x1 y0 y1 eave rise; y north
TX, TY, TH, TOP, SPIRE, FLOOR = 8.3, -2.3, 3.75, 18.6, 46., .72
def world(p): p = np.asarray(p, float); return np.stack([CX + p[..., 0] * DX + p[..., 1] * DZ, -CZ - p[..., 0] * DZ + p[..., 1] * DX, p[..., 2] + BASE], -1)
HIT = np.array([85.5, 110., 14.]); B = np.array([[DX, DZ], [-DZ, DX]]); HITL = np.r_[np.linalg.solve(B, HIT[:2] - [CX, -CZ]), HIT[2] - BASE]
solids = []     # (points, kind, density, block size)
def prism(a, b, kind, dens=2300, size=1.): solids.append((np.r_[np.asarray(a, float), np.asarray(b, float)], kind, dens, size))
def box(c, half, kind, axes=None, **k):
    s = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * half; solids.append((np.asarray(c) + (s if axes is None else s @ np.asarray(axes, float)), kind, k.get('dens', 2300), k.get('size', 1.)))
def arched(x, y, w, h, n=3):
    """Left half of a pointed arch, from the springing line to the point."""
    sp = max(h - w * .87, h * .45); up = h - sp; r = (up * up + (w / 2) ** 2) / w; a1 = np.arcsin(min(1, up / r)); return [(x - w / 2 + r - r * np.cos(a1 * i / n), y + sp + r * np.sin(a1 * i / n)) for i in range(n + 1)]
def wall(o, u, L, top, thick, kind, holes=(), arches=(), low=-.6):
    """A wall from `o` along `u`, its outer face there, with its thickness to the left of `u` (inwards)."""
    o = np.array([*o, 0.]); u = np.array([*u, 0.], float); n = np.array([-u[1], u[0], 0]); up = np.array([0, 0, 1.]); P = lambda q: np.array([[o + u * a + up * b + n * t for a, b in q] for t in (0, thick)])
    H = [tuple(h) for h in holes] + [(x - w / 2, x + w / 2, y, y + h) for x, y, w, h in arches]; xs = sorted({0., L, *[np.clip(v, 0, L) for h in H for v in h[:2]]})
    for a, b in zip(xs[:-1], xs[1:]):
        if b - a < .02: continue
        z = low
        for h in sorted([h for h in H if h[0] < (a + b) / 2 < h[1]], key=lambda h: h[2]) + [(0, 0, top, top)]:
            if h[2] - z > .05: prism(*P([(a, z), (b, z), (b, h[2]), (a, h[2])]), kind)
            z = max(z, h[3])
    for x, y, w, h in arches:
        q = arched(x, y, w, h)
        for s in (1, -1):
            e = x - s * w / 2
            for (x0, y0), (x1, y1) in zip(q[:-1], q[1:]):
                f = [(e, y0), (x + s * (x0 - x), y0), (x + s * (x1 - x), y1), (e, y1)]; f = f if abs(x0 - (x - w / 2)) > .01 else [f[0], f[2], f[3]]; prism(*P(f), kind)
def gable(o, u, L, eave, rise, thick, kind=0): o = np.array([*o, 0.]); u = np.array([*u, 0.]); n = np.array([-u[1], u[0], 0]); prism(*[[o + n * t + [0, 0, eave], o + u * L + n * t + [0, 0, eave], o + u * L / 2 + n * t + [0, 0, eave + rise]] for t in (0, thick)], kind)
def buttress(o, u, x, h):
    o = np.array([*o, 0.]); u = np.array([*u, 0.]); n = np.array([-u[1], u[0], 0]); box(o + u * x - n * .5 + [0, 0, h * .3 - .2], [.4, .5, h * .3 + .4], 5, [u, n, [0, 0, 1]]); box(o + u * x - n * .3 + [0, 0, h * .78], [.35, .28, h * .21], 5, [u, n, [0, 0, 1]])
def hall(h, sides, t=.6, skip=()):
    x0, x1, y0, y1, e, rise = h; W = {'s': ((x0, y0), (1, 0), x1 - x0), 'e': ((x1, y0), (0, 1), y1 - y0), 'n': ((x1, y1), (-1, 0), x1 - x0), 'w': ((x0, y1), (0, -1), y1 - y0)}
    for k, (o, u, L) in W.items():
        if k in skip: continue
        s = sides.get(k, {})
        if k in 'ns': o = (o[0] + u[0] * t, o[1]); L2 = L - 2 * t; f = lambda q: [(v[0] - t, *v[1:]) for v in q]; g = lambda q: [(max(v[0] - t, 0), min(v[1] - t, L2), *v[2:]) for v in q]
        else: L2 = L; f = g = lambda q: q
        wall(o, u, L2, e, t, 0, g(s.get('holes', [])), f(s.get('arches', [])))
        if k in 'ew': gable(o, u, L, e, rise + .1, t)
        for x, hh in s.get('butt', []): buttress(W[k][0], u, x, hh)
    ym = (y0 + y1) / 2; d = (y1 - y0) / 2; sl = np.hypot(d, rise); off = .24
    for s in (-1, 1):                                                                       # two slopes of slate on boards, and the rafters under them
        lo, hi = np.array([ym + s * (d + .28), e - .28 * rise / d]), np.array([ym, e + rise]); nn = np.array([s * rise, d]) / sl; q = [lo + nn * .02, hi + nn * .02 - [s * .0, 0], hi + nn * (.02 + off), lo + nn * (.02 + off)]
        q[1] = np.array([ym + s * .01, e + rise + .03]); q[2] = np.array([ym + s * .01, e + rise + .03 + off * sl / d]); prism([[x0 + .05, *v] for v in q], [[x1 - .05, *v] for v in q], 1, 1500, 1.15)
        n = int((x1 - x0 - 1.4) / 1.5)
        for x in np.linspace(x0 + .9, x1 - .9, n): a, b = np.array([ym + s * (d - .65), e - .0]), np.array([ym + s * .15, e + rise - .28]); g = (b - a) / np.linalg.norm(b - a); m = np.array([-g[1], g[0]]) * .1; prism([[x - .09, *(a + m)], [x - .09, *(b + m)], [x - .09, *(b - m)], [x - .09, *(a - m)]], [[x + .09, *(a + m)], [x + .09, *(b + m)], [x + .09, *(b - m)], [x + .09, *(a - m)]], 2, 750, 1.6)
g = lambda w, L, y, ww, h: (L * w, y, ww, h)
w = 23.6; hall(NAVE, dict(s=dict(arches=[(x, 1.9, 2.3, 5.3) for x in (2.1, 15.4, 18.9)], holes=[(TX - TH, TX + TH, -2, 8.3)], butt=[(13.1, 6.4)]), n=dict(arches=[(21 * (i + .5) / 4, 1.9, 2.3, 5.3) for i in range(4)], butt=[(21 * i / 4, 6.6) for i in (1, 2, 3)]),
    w=dict(arches=[(w / 2, 2.4, 3.6, 7.6 - 2.3), (w * .2, 2, 2.3, 5), (w * .8, 2, 2.3, 5)], butt=[(.4, 6.8), (w - .4, 6.8)]), e=dict(arches=[(12.25, FLOOR, 9.1, 6.6)], holes=[(.9, 5.9, FLOOR, 4.4)])))
hall(CHANCEL, dict(e=dict(holes=[(11.1 / 2 - 3.1, 11.1 / 2 + 3.1, 1.7, 5.6)], butt=[(.45, 5), (10.65, 5)]), n=dict(arches=[(14.8 * .3, 1.8, 1.9, 3.1), (14.8 * .7, 1.8, 1.9, 3.1)], butt=[(7.4, 4.6)]), s=dict(arches=[(12.6, 2.1, 1.4, 2.6)], holes=[(1.4, 9.4, FLOOR, 3.6)])), skip='w')
hall(CHAPEL, dict(e=dict(holes=[(6.7 / 2 - 1, 6.7 / 2 + 1, 1.6, 4.9)], butt=[(.4, 4.2), (6.3, 4.2)]), s=dict(arches=[(2.3, 1.5, 1.9, 3), (8.3, 1.5, 1.9, 3)])), skip='wn')
t = .9; bel = (TH, 14, 2, 3.3)                                                              # the tower: thick walls, two floors, belfry openings
for k, o, u, L in (('s', (TX - TH, TY - TH), (1, 0), 7.5), ('e', (TX + TH, TY - TH), (0, 1), 7.5), ('n', (TX + TH, TY + TH), (-1, 0), 7.5), ('w', (TX - TH, TY + TH), (0, -1), 7.5)):
    a = [bel] + {'s': [(TH, .68, 2.2, 3.9), (TH, 5.75, .9, 1.4)], 'n': [(TH, FLOOR, 2.1, 3.3)]}.get(k, [(TH, 8.4, 1, 2.4)])
    if k in 'ns': o = (o[0] + u[0] * t, o[1]); L -= 2 * t; a = [(q[0] - t, *q[1:]) for q in a]
    wall(o, u, L, TOP, t, 4, arches=a); wall((o[0] - (.05 * -u[1]) * 0, o[1]), u, L, TOP + .62, .45, 4, low=TOP)
    for i in range(5): q = np.array([*o, 0.]) + np.array([*u, 0.]) * (.5 + i * (L - 1.) / 4) + np.array([-u[1], u[0], 0]) * .22; box(q + [0, 0, TOP + 1.], [.42, .22, .37], 4, [[*u, 0], [-u[1], u[0], 0], [0, 0, 1]], size=3)
for z in (7.2, 12.9, TOP - .15): box([TX, TY, z], [TH - t, TH - t, .16], 4, dens=1200, size=1.3)
for sx in (-1, 1):
    c = .5 ** .5; ax = [[sx * c, -c, 0], [c, sx * c, 0], [0, 0, 1]]
    for z0, z1, d in ((-.6, 7.4, 1.5), (7.4, 13.1, 1.05), (13.1, 16.6, .65)): box([TX + sx * (TH + (d / 2 - .1) * c), TY - TH - (d / 2 - .1) * c, (z0 + z1) / 2], [d / 2, .47, (z1 - z0) / 2], 5, ax, size=1.2)
sy, sh = TOP + .1, SPIRE - TOP - .1; ring = lambda a, t, dr=0.: [TX + np.cos(a) * max(.02, 3.35 * (1 - t * .985) - dr), TY + np.sin(a) * max(.02, 3.35 * (1 - t * .985) - dr), sy + sh * t]
for i in range(8):                                                                          # the spire: eight leaning slabs, solid at the top
    a, c = (i - .5) * np.pi / 4, (i + .5) * np.pi / 4; prism([ring(a, 0), ring(c, 0), ring(c, .86), ring(a, .86)], [ring(a, 0, .3), ring(c, 0, .3), ring(c, .86, .3), ring(a, .86, .3)], 3, 2300, .95)
prism([ring((i - .5) * np.pi / 4, .86) for i in range(8)], [ring((i - .5) * np.pi / 4, 1.) for i in range(8)], 3, 2300, 1.)

V, F, C, M, K, SO = [], [], [], [], [], []; BAD = []; WH = []; rho = lambda p: np.clip(.55 + .05 * np.linalg.norm((p - HITL) * [1, 1, .75], axis=-1), .55, 1.5) * SIZE        # how long a block is, by its way from the hit
for P, kind, dens, size in solids:
    hull = ConvexHull(P); eq = np.unique(hull.equations.round(9), axis=0); WH.append(hull.volume * dens); lo, hi = P.min(0), P.max(0); ctr = P.mean(0)
    # seeds: no closer together than the blocks are long
    s = float(rho(ctr)) * size; n = int(min(60000, max(200, np.prod(hi - lo) / min(s, .6) ** 3 * 60))); q = R.uniform(lo, hi, (n, 3)); q = q[(q @ eq[:, :3].T + eq[:, 3] < -.02).all(1)]
    if not len(q): q = ctr[None]
    d = rho(q) * size * .86; keep = []; T = cKDTree(q); dead = np.zeros(len(q), bool)
    for i in range(len(q)):
        if dead[i]: continue
        keep.append(i); dead[T.query_ball_point(q[i], d[i])] = True
    q = q[keep]; T = cKDTree(q)
    for i, c in enumerate(q):
        j = T.query(c, k=min(len(q), 28))[1]; j = np.atleast_1d(j); j = j[j != i]; dn = q[j] - c; L = np.linalg.norm(dn, axis=1)[:, None]; h = np.r_[eq, np.c_[dn / L, -((q[j] + c) / 2 * dn / L).sum(1)]]
        try: x = HalfspaceIntersection(h, c).intersections; x = x[np.isfinite(x).all(1)]; u = ConvexHull(x)
        except Exception as e: BAD.append(str(e)[:60]); continue
        if u.volume < 2e-4: continue
        v = x[u.vertices]; u = ConvexHull(v); f = u.simplices.copy(); nn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); fl = (nn * u.equations[:, :3]).sum(1) < 0; f[fl] = f[fl][:, ::-1]
        m = (v[f] * 1).mean(1); tet = np.einsum('ij,ij->i', v[f[:, 0]] - c, np.cross(v[f[:, 1]] - c, v[f[:, 2]] - c)) / 6; mid = c + (tet[:, None] * ((v[f].sum(1) - 3 * c) / 4)).sum(0) / tet.sum(); V.append(world(v)); F.append(f); C.append(world(mid)); M.append(u.volume * dens); K.append(kind); SO.append(len(WH))
C = np.array(C); M = np.array(M); K = np.array(K); SO = np.array(SO); VO = np.r_[0, np.cumsum([len(v) for v in V])]; FO = np.r_[0, np.cumsum([len(f) for f in F])]
# who touches whom: sample points on every block's faces and look whose lie close
S, W = [], []
for i, (v, f) in enumerate(zip(V, F)):
    a = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) / 2; n = np.clip((a.sum() / .02).astype(int), 20, 400); k = R.choice(len(f), n, p=a / a.sum()); r = R.random((n, 2)); r = np.where(r.sum(1)[:, None] > 1, 1 - r, r); S.append(v[f[k, 0]] + (v[f[k, 1]] - v[f[k, 0]]) * r[:, :1] + (v[f[k, 2]] - v[f[k, 0]]) * r[:, 1:]); W.append(np.full(n, a.sum() / n))
ID = np.repeat(np.arange(len(S)), [len(s) for s in S]); S = np.concatenate(S); W = np.concatenate(W); pr = cKDTree(S).query_pairs(.09, output_type='ndarray'); a, b = ID[pr[:, 0]], ID[pr[:, 1]]; k = a != b; key = np.minimum(a, b)[k].astype(np.int64) * len(C) + np.maximum(a, b)[k]
# the share of a block's points that have a neighbour is the area in touch
side = np.r_[pr[k][:, 0], pr[k][:, 1]]; kk = np.r_[key, key]; un = np.unique(np.stack([kk, side], 1), axis=0); u, inv = np.unique(un[:, 0], return_inverse=True); area = np.bincount(inv.ravel(), W[un[:, 1]]) / 2; ok = area > .012
LINK = np.c_[u[ok] // len(C), u[ok] % len(C), area[ok]]
np.savez_compressed(OUT, V=np.concatenate(V).astype('f4'), VO=VO, F=np.concatenate(F).astype('i4'), FO=FO, C=C, M=M, K=K, SO=SO, LINK=LINK)
print(len(C), 'blocks', {int(k): int((K == k).sum()) for k in np.unique(K)}, 'tonnes %.0f' % (M.sum() / 1000), 'links', len(LINK), 'share of the stone kept %.4f' % (M.sum() / sum(WH)), 'failed', len(BAD), 'hit, local', HITL.round(2))
