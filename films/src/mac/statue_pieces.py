"""The stone Forsaken broken into solid pieces with rough insides (epic failure, 9 to 31 s). Needs numpy, scipy and bpy.

    python statue_pieces.py FIGURE.npz OUT.npz seed pieces turn burst-x burst-y burst-z [share of the triangles]

FIGURE.npz: v, f, a closed surface. He is 2 m here, faces -y, z up. `turn`: how far his head has turned (degrees, + to his left) before he
breaks. Pieces are smaller round the burst. OUT.npz: P points, F triangles, FP the piece of each, IN 1 on a fresh break, C middles, W
volume, H and HO points of a simple hull of each piece, REST where a point was before the head turned."""
import sys, os, numpy as np, bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from scipy.spatial import ConvexHull, cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
SRC, OUT, seed, WANT, turn = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), np.radians(float(sys.argv[5])); BURST = np.array([float(x) for x in sys.argv[6:9]]); SHARE = float(sys.argv[9]) if len(sys.argv) > 9 else .25; R = np.random.default_rng(seed)
small = OUT + f'.{os.path.basename(SRC)}.{SHARE}.small.npz' if '--own' in sys.argv else os.path.join(os.path.dirname(OUT), f'{os.path.basename(SRC)[:-4]}-{SHARE}.npz')
if not os.path.exists(small):
    z = np.load(SRC); v = z['v'][:, [0, 2, 1]] * [1, -1, 1]; me = bpy.data.meshes.new('m'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype('f4').ravel()); f = z['f'].astype('i4'); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3)); me.update(); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = SHARE; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); F = np.empty(len(e.loop_triangles) * 3, 'i4'); e.loop_triangles.foreach_get('vertices', F); np.savez(small, P=P.reshape(-1, 3), F=F.reshape(-1, 3))
z = np.load(small); P, F = z['P'].astype(float), z['F'].astype(np.int64)
def pose(P):
    """His head turns on his neck; the ring behind it and the cloak stay."""
    if not turn: return P
    ax = np.array([0., -.235]); s = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); along = (-.14 - P[:, 1]) * .66 + (P[:, 2] - 1.6) * .75; far = P[np.abs(P[:, 0]) > .245]; far = far[far[:, 2] > 1.72]; g = np.linalg.lstsq(np.c_[np.ones(len(far)), far[:, 0], far[:, 2]], far[:, 1], rcond=None)[0]; ring = g[0] + g[1] * P[:, 0] + g[2] * P[:, 2]; print('ring plane', g.round(3), 'off by', np.abs(far[:, 1] - np.c_[np.ones(len(far)), far[:, 0], far[:, 2]] @ g).max().round(3))
    w = s(along, .03, .105) * s(ring - P[:, 1], .012, .045) * np.where(P[:, 2] < 1.72, s(-np.abs(P[:, 0]), -.17, -.11), 1) * s(P[:, 2], 1.565, 1.605) * s(-np.abs(P[:, 0]), -.24, -.2); a = turn * w; q = P.copy(); d = P[:, :2] - ax; q[:, 0] = ax[0] + np.cos(a) * d[:, 0] - np.sin(a) * d[:, 1]; q[:, 1] = ax[1] + np.sin(a) * d[:, 0] + np.cos(a) * d[:, 1]; return q
REST = P; P = pose(P)
def split(P, rest, F, inside, n, d):
    """Cuts a closed surface by the plane n.p = d. Two closed halves; the fresh faces are rough, and the same on both."""
    s = P @ n - d; s[np.abs(s) < 1e-7] = 1e-7; up = s > 0; k = up[F].sum(1)
    if k.max() == 0 or k.min() == 3: return None
    x = F[(k == 1) | (k == 2)]; xi = inside[(k == 1) | (k == 2)]; lone = np.where(k[(k == 1) | (k == 2)] == 1, 1, 0).astype(bool); c = (up[x] == lone[:, None]).argmax(1); x = np.stack([x[np.arange(len(x)), (c + j) % 3] for j in range(3)], 1)
    e = np.sort(np.concatenate([x[:, [0, 1]], x[:, [0, 2]]]), 1); u, inv = np.unique(e[:, 0] * len(P) + e[:, 1], return_inverse=True); a, b = u // len(P), u % len(P); t = (s[a] / (s[a] - s[b]))[:, None]; m = len(P); new = P[a] + (P[b] - P[a]) * t; nr = rest[a] + (rest[b] - rest[a]) * t; inv = inv.ravel() + m; p, q = inv[:len(x)], inv[len(x):]
    solo = np.stack([x[:, 0], p, q], 1); quad = np.concatenate([np.stack([p, x[:, 1], x[:, 2]], 1), np.stack([p, x[:, 2], q], 1)]); edge = np.stack([p, q], 1); edge[~lone] = edge[~lone][:, ::-1]                       # along the upper half's border
    AP = np.r_[P, new]; AR = np.r_[rest, nr]; ux = np.cross(n, [0, 0, 1.] if abs(n[2]) < .9 else [1., 0, 0]); ux /= np.linalg.norm(ux); uy = np.cross(n, ux); Q = np.c_[new @ ux, new @ uy]; E = edge - m; E = E[E[:, 0] != E[:, 1]]
    lo, hi = Q.min(0), Q.max(0); g = max(.012, np.sqrt(np.prod(hi - lo) / 1500)); gx, gy = np.meshgrid(np.arange(lo[0], hi[0], g), np.arange(lo[1], hi[1], g)); G = np.c_[gx.ravel(), gy.ravel()] + R.uniform(-.3, .3, (gx.size, 2)) * g; tr = cKDTree(Q); G = G[tr.query(G)[0] > g * .6]
    vv, _, ff, ov, *_ = delaunay_2d_cdt([Vector(p) for p in np.r_[Q, G]], [tuple(map(int, i)) for i in E], [], 1, 1e-9, True)
    if not len(ff): return None
    vv = np.array([tuple(w) for w in vv]); orig = np.array([w[0] if w else -1 for w in ov]); ff = np.array(ff); cc = vv[ff].mean(1)
    # inside or outside: how often the border winds round a triangle's middle
    A, B = Q[E[:, 0]], Q[E[:, 1]]; wn = np.zeros(len(cc))
    for i in range(0, len(cc), 400):
        h = cc[i:i + 400]; a0 = A[None] - h[:, None]; b0 = B[None] - h[:, None]; wn[i:i + 400] = np.arctan2(a0[..., 0] * b0[..., 1] - a0[..., 1] * b0[..., 0], (a0 * b0).sum(2)).sum(1) / (2 * np.pi)
    ff = ff[np.abs(wn) > .5]
    if not len(ff): return None
    far = tr.query(vv)[0]; lift = (np.sin(vv @ [41, 17] + seed) * .4 + np.sin(vv @ [-23, 52.]) * .35 + np.sin(vv @ [90, -71.]) * .25 + R.normal(0, .35, len(vv))) * np.minimum(far * .35, .016); ci = np.where((orig >= 0) & (orig < len(Q)), orig + m, -1); extra = np.where(ci < 0)[0]; ci[extra] = len(AP) + np.arange(len(extra)); xp = vv[extra] @ np.stack([ux, uy]) + n * (d + lift[extra])[:, None]; AP = np.r_[AP, xp]; j = tr.query(vv[extra])[1] if len(extra) else np.zeros(0, int); AR = np.r_[AR, xp + (nr[j] - new[j]) if len(extra) else xp]; cap = ci[ff]
    # which way it looks: the upper half's fresh face looks down the plane
    e1, e2 = vv[ff[:, 1]] - vv[ff[:, 0]], vv[ff[:, 2]] - vv[ff[:, 0]]; area = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; hand = np.sign(np.dot(np.cross(ux, uy), n)); cap[area * hand > 0] = cap[area * hand > 0][:, ::-1]
    res = []
    for top in (True, False):
        ks = k == (3 if top else 0); so, qu = solo[lone == top], quad[np.r_[lone, lone] != top]; f = np.concatenate([F[ks], so, qu, cap if top else cap[:, ::-1]]); i = np.concatenate([inside[ks], xi[lone == top], np.r_[xi, xi][np.r_[lone, lone] != top], np.ones(len(cap), 'u1')]); use, fi = np.unique(f, return_inverse=True); res.append((AP[use], AR[use], fi.reshape(-1, 3), i))
    return res
def apart(P, rest, F, i):
    n, l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(len(P),) * 2))
    if n == 1: return [(P, rest, F, i)]
    o = []; fl = l[F[:, 0]]
    for j in range(n):
        f = F[fl == j]; u, g = np.unique(f, return_inverse=True); o.append((P[u], rest[u], g.reshape(-1, 3), i[fl == j]))
    return o
vol = lambda P, F: np.einsum('ij,ij->i', P[F[:, 0]], np.cross(P[F[:, 1]], P[F[:, 2]])).sum() / 6
def long(p): q = p[0]; c = q.mean(0); return np.ptp(q, axis=0).max() / (.45 + .55 * min(1.6, np.linalg.norm(c - BURST) / .8))
todo = [(P, REST, F, np.zeros(len(F), 'u1'))]; whole = vol(P, F); tries = 0
while len(todo) < WANT and tries < WANT * 3:
    L = [long(p) if len(p[0]) > 60 else 0 for p in todo]; j = int(np.argmax(L)); p = todo.pop(j); tries += 1; q = p[0]; c = q.mean(0); w, E = np.linalg.eigh(np.cov((q - c)[::max(1, len(q) // 4000)].T)); n = E[:, 2] + R.normal(0, .33, 3); n /= np.linalg.norm(n); a, b = np.quantile(q @ n, [.3, .7]); got = None
    try: got = split(*p, n, R.uniform(a, b))
    except Exception as e: print('cut failed', str(e)[:80])
    if not got or abs(sum(vol(g[0], g[2]) for g in got) - vol(p[0], p[2])) > .05 * abs(vol(p[0], p[2])) + 2e-5: todo.append(p); R.random(3); continue
    for g in got: todo += [x for x in apart(*g) if len(x[0]) > 8]
kept = sum(vol(p[0], p[2]) for p in todo); C, W, H = [], [], []
for p in todo:
    c = p[0].mean(0); h = p[0][ConvexHull(p[0], qhull_options='QJ').vertices]
    if len(h) > 40:                                                                       # enough for a hull: the points farthest out in forty directions
        u = R.normal(size=(40, 3)); h = h[np.unique((h @ u.T).argmax(0))]
    C.append(c); W.append(abs(vol(p[0], p[2]))); H.append(h)
o = np.r_[0, np.cumsum([len(p[0]) for p in todo])]
np.savez_compressed(OUT, P=np.concatenate([p[0] for p in todo]).astype('f4'), REST=np.concatenate([p[1] for p in todo]).astype('f4'), F=np.concatenate([p[2] + a for p, a in zip(todo, o)]).astype('i4'), FP=np.repeat(np.arange(len(todo)), [len(p[2]) for p in todo]).astype('i2'), IN=np.concatenate([p[3] for p in todo]).astype('u1'), C=np.array(C), W=np.array(W), H=np.concatenate(H).astype('f4'), HO=np.r_[0, np.cumsum([len(h) for h in H])], BURST=BURST)
print(len(todo), 'pieces', 'volume kept %.4f' % (kept / whole), 'largest %.2f m' % max(np.ptp(p[0], axis=0).max() for p in todo), 'points', o[-1])
