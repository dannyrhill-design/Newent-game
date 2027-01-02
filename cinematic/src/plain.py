"""The few things sew.py wants of scipy and scikit-image, in numpy alone, so that Blender can cut clothes with nothing installed."""
import numpy as np
from types import SimpleNamespace
class cKDTree:
    def __init__(s, P):
        from mathutils.kdtree import KDTree
        s.P = np.asarray(P, float); s.t = KDTree(len(s.P)); [s.t.insert(p, i) for i, p in enumerate(s.P.tolist())]; s.t.balance()
    def query(s, X, k=1, distance_upper_bound=np.inf):
        X = np.asarray(X, float)
        if k == 1: r = [s.t.find(x)[1:] for x in X.tolist()]; r = np.array(r); d = r[:, 1]; return np.where(d < distance_upper_bound, d, np.inf), r[:, 0].astype(int)
        r = np.array([[(q[2], q[1]) for q in s.t.find_n(x, k)] for x in X.tolist()]); return r[..., 0], r[..., 1].astype(int)
def marching_cubes(f, level=0., spacing=(1, 1, 1)):
    """Surface nets: one point in every cell the surface crosses, one square over every grid edge it cuts."""
    f = np.asarray(f, np.float32) - level; ins = f < 0; n = np.array(f.shape); corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; cut = lambda a, c: a[tuple(slice(o, m - 1 + o) for o, m in zip(c, n))]; cnt = sum(cut(ins, c).astype(np.int8) for c in corners); cell = np.argwhere((cnt > 0) & (cnt < 8)); at = np.full(n - 1, -1, np.int64); at[tuple(cell.T)] = np.arange(len(cell)); S, W = np.zeros((len(cell), 3)), np.zeros(len(cell)); I, J, K = cell.T
    for a in corners:
        for ax in range(3):
            if a[ax]: continue
            b = list(a); b[ax] = 1; p, q = f[I + a[0], J + a[1], K + a[2]], f[I + b[0], J + b[1], K + b[2]]; m = (p < 0) != (q < 0); t = p[m] / (p[m] - q[m]); e = np.tile(np.array(a, float), (m.sum(), 1)); e[:, ax] = t; S[m] += e; W[m] += 1
    v = (cell + S / W[:, None]) * spacing; T = []
    for ax in range(3):
        u, w = [(1, 2), (2, 0), (0, 1)][ax]; lo = [slice(None)] * 3; hi = [slice(None)] * 3; lo[ax], hi[ax] = slice(0, -1), slice(1, None); a, b = ins[tuple(lo)], ins[tuple(hi)]; g = np.argwhere(a != b); g = g[(g[:, u] > 0) & (g[:, w] > 0) & (g[:, u] < n[u] - 1) & (g[:, w] < n[w] - 1)]; flip = a[tuple(g.T)]; q = []
        for du, dw in ((-1, -1), (0, -1), (0, 0), (-1, 0)): c = g.copy(); c[:, u] += du; c[:, w] += dw; q.append(at[tuple(c.T)])
        q = np.stack(q, 1); q[~flip] = q[~flip][:, ::-1]; T += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    return v, np.concatenate(T), None, None
measure = SimpleNamespace(marching_cubes=marching_cubes)
class coo_matrix:
    """Just enough of a sparse matrix: rows, columns, sums and products."""
    def __init__(s, a, shape): (s.d, (s.r, s.c)), s.shape = a, shape
    def tocsr(s): return s
    def sum(s, axis): return np.bincount(s.r, s.d, s.shape[0])[:, None]
    def __matmul__(s, x): x = np.asarray(x); return np.bincount(s.r, s.d * x[s.c], s.shape[0]) if x.ndim == 1 else np.stack([np.bincount(s.r, s.d * x[s.c, i], s.shape[0]) for i in range(x.shape[1])], 1)
def connected_components(g, directed=False):
    l = np.arange(g.shape[0])
    while True:
        m = np.minimum(l[g.r], l[g.c]); k = l.copy(); np.minimum.at(k, g.r, m); np.minimum.at(k, g.c, m); k = k[k]
        if (k == l).all(): break
        l = k
    _, l = np.unique(l, return_inverse=True); return l.max() + 1, l
def gaussian_filter(q, s):
    r = int(4 * s + .5); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for ax in range(q.ndim): p = np.moveaxis(np.pad(q, [(r, r) if i == ax else (0, 0) for i in range(q.ndim)], 'symmetric'), ax, 0); q = np.moveaxis(sum(w * p[i:len(p) - 2 * r + i] for i, w in enumerate(k)), 0, ax)
    return q
