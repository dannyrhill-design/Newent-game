"""The Forsaken's proportions and the tools for sculpting him.

He is built 2 m tall to the crown of the skull and scaled up afterwards (statue 3.2 m, pool statue 7 m, the films 30 m).
Axes while sculpting are those of people/: x to his left, y up, z the way he faces. The body underneath is a MakeHuman
one (CC0, see people/get-data.sh); everything that makes him the Forsaken is shaped here.
"""
import os, sys
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); WORK = os.path.join(HERE, '..', 'work'); os.makedirs(WORK, exist_ok=True)
sys.path[:0] = [os.path.join(ROOT, d, 'src') for d in ('people', 'beast')]
sys.path.insert(0, HERE)
import body, figure, rig as rg
from sdf import Clay, noise, smooth, normals, biggest, frame
IX = rg.IX; N = 13380; T = np.concatenate([figure.BODYF[:, [0, 1, 2]], figure.BODYF[:, [0, 2, 3]]])
lerp = lambda a, b, t: np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t

MODS = {'armslegs/l-lowerarm-scale-vert': .9, 'armslegs/l-upperarm-scale-vert': .5, 'armslegs/l-hand-scale': .55, 'armslegs/l-hand-fingers-length': 1., 'armslegs/l-hand-fingers-diameter': -.5,
        'armslegs/lowerlegs-height': .5, 'neck/neck-scale-vert': .8, 'torso/torso-vshape': .8, 'torso/torso-muscle-dorsi': .6, 'cheek/l-cheek-inner': -1., 'cheek/l-cheek-bones': 1., 'cheek/l-cheek-volume': -1.,
        'head/head-fat': -1., 'head/head-scale-vert': .55, 'head/head-invertedtriangular': .5, 'chin/chin-height': .6, 'chin/chin-prominent': .5, 'nose/nose-hump': .7, 'nose/nose-scale-vert': .5, 'nose/nose-width1': -.5}
_f = None
def person():
    """The body underneath, with its skeleton."""
    global _f
    if _f is None: _f = figure.Figure('forsaken', 2., morphs=(), gender=1., age=.66, muscle=.92, weight=.1, prop=.9, mods=MODS)
    return _f

def divide(v, f):
    """Every edge halved and the result evened out."""
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, i = np.unique(e, axis=0, return_inverse=True); m = len(v) + i.reshape(3, -1).T
    w = np.concatenate([v, (v[u[:, 0]] + v[u[:, 1]]) / 2]); f = np.concatenate([np.c_[f[:, 0], m[:, 0], m[:, 2]], np.c_[f[:, 1], m[:, 1], m[:, 0]], np.c_[f[:, 2], m[:, 2], m[:, 1]], m]); return even(w, f, 2), f
def even(v, f, n, k=.5):
    from scipy.sparse import coo_matrix, diags
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); a = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v),) * 2).tocsr(); a = a + a.T; a.data[:] = 1; a = diags(1 / np.asarray(a.sum(1)).ravel().clip(1)) @ a
    for _ in range(n): v = v + (a @ v - v) * k
    return v

class Mould(Clay):
    """Clay that can also take a finished surface: a solid mesh, or a sheet with a thickness."""
    def cone(s, a, b, *q, **k):
        if np.linalg.norm(np.asarray(b, float) - np.asarray(a, float)) > 1e-5: super().cone(a, b, *q, **k)
    def near(s, p, reach):
        """Grid cells within reach of the points: their indices and places."""
        c = 4; m = np.zeros((s.n + c - 1) // c + 1, bool); i = np.round((p - s.lo) / s.h / c).astype(int); ok = ((i >= 0) & (i < m.shape)).all(1); m[tuple(i[ok].T)] = True
        m = nd.distance_transform_edt(~m) <= reach / s.h / c + 1.5; q = np.argwhere(m); o = np.stack(np.meshgrid(*[np.arange(c)] * 3, indexing='ij'), -1).reshape(-1, 3); q = (q[:, None] * c + o[None] - c // 2).reshape(-1, 3); q = q[((q >= 0) & (q < s.n)).all(1)]; return q, (s.lo + q * s.h).astype(np.float32)
    def put(s, q, d, k):
        i = tuple(q.T); a = s.f[i]; t = np.maximum(k - np.abs(a - d), 0) / k if k > 0 else 0; s.f[i] = np.minimum(a, d) - t * t * k * .25
    def solid(s, v, f, k=.01, reach=.03):
        n = normals(v.astype(np.float32), f); q, p = s.near(v, reach); d, i = cKDTree(v).query(p, k=4, distance_upper_bound=reach * 2.5, workers=4); ok = np.isfinite(d[:, 0]); q, p, d, i = q[ok], p[ok], d[ok], np.minimum(i[ok], len(v) - 1); w = 1 / (d + 1e-4) ** 2; w[~np.isfinite(d)] = 0
        pl = ((p[:, None] - v[i]) * n[i]).sum(2); pl = (pl * w).sum(1) / w.sum(1); e = np.where(d[:, 0] > .012, np.sign(pl) * d[:, 0], pl); far = np.linalg.norm(np.c_[np.abs(p[:, 0]), p[:, 1:]] - person().rig.J('wrist.L'), axis=1); e = np.where((d[:, 0] > .0105 + .006 * (far < .10)) & (np.abs(p[:, 0]) > .50), d[:, 0], e); b = np.full(s.n, .2, np.float32); b[tuple(q.T)] = e; ins = nd.binary_fill_holes(np.pad(b < 0, 1, mode='constant'))[1:-1, 1:-1, 1:-1]; b[ins & (b > .1)] = -.2; t = np.maximum(k - np.abs(s.f - b), 0) / k; s.f = np.minimum(s.f, b) - t * t * k * .25
    def sheet(s, p, r, k=.008):
        """p: many points on the sheet; r: half its thickness at each."""
        q, x = s.near(p, float(np.max(r)) + .02); d, i = cKDTree(p).query(x, k=3, workers=4); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1, keepdims=True); c = (p[i] * w[..., None]).sum(1); d = np.minimum(np.linalg.norm(x - c, axis=1), d[:, 0]) - (r[i] * w).sum(1); s.put(q, d.astype(np.float32), k)

def curve(p, n):
    from scipy.interpolate import PchipInterpolator; p = np.asarray(p, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return PchipInterpolator(t / t[-1], p)(np.linspace(0, 1, n))
ridge = lambda x: 1 - np.abs(2 * x - 1)
