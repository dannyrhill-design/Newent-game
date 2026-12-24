"""Heads and whole creatures as blended round shapes, painted by the shapes they come from. y up, facing +z, metres."""
import numpy as np
from skimage.measure import marching_cubes
from scipy import ndimage as nd
def c_(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) / 255 if isinstance(c, str) else np.asarray(c, float)
class Flesh:
    """Shapes melt into those added before them by k metres. cut() takes away. hard shapes (k = 0) keep their edges."""
    def __init__(s): s.p = []
    def rod(s, pts, r, col, k=.02, mirror=False, flat=(1, 1, 1), cut=False):
        """A chain of tapering limbs through pts. r: one radius or one for each point. flat: squashes along x, y, z."""
        pts = np.atleast_2d(np.asarray(pts, float)); r = np.broadcast_to(np.asarray(r, float), (len(pts),)); s.p.append((pts, r, c_(col), k, np.asarray(flat, float), cut))
        if mirror: s.p.append((pts * [-1, 1, 1], r, c_(col), k, np.asarray(flat, float), cut))
        return s
    def ball(s, at, r, col, k=.02, **kw):
        """r: a radius, or three for an egg shape."""
        if np.ndim(r): m = max(r); return s.rod([at], m, col, k, flat=np.asarray(r, float) / m, **kw)
        return s.rod([at], r, col, k, **kw)
    def field(s, X):
        D = np.full(X.shape[:3], 9., np.float32); C = np.zeros(X.shape, np.float32)
        for pts, r, col, k, fl, cut in s.p:
            c = pts.mean(0); R = np.linalg.norm(pts - c, axis=1).max() + r.max(); lo = c - (R + k * 2 + .03); hi = c + (R + k * 2 + .03); ix = [np.clip(np.searchsorted(X[tuple(slice(None) if j == a else 0 for j in range(3)) + (a,)], (lo[a], hi[a])), 0, X.shape[a]) for a in range(3)]; sl = tuple(slice(*i) for i in ix)
            if any(i[0] >= i[1] for i in ix): continue
            q = X[sl]; d = np.full(q.shape[:3], 9., np.float32)
            if len(pts) == 1: d = (np.linalg.norm((q - pts[0]) / fl, axis=-1) - r[0]) * (fl.min() ** .5)
            for i in range(len(pts) - 1):
                a, b = pts[i], pts[i + 1]; ab = b - a; t = np.clip(((q - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); e = (np.linalg.norm((q - a - t[..., None] * ab) / fl, axis=-1) - (r[i] + (r[i + 1] - r[i]) * t)) * (fl.min() ** .5); d = np.minimum(d, e)
            o = D[sl]
            if cut: h = np.clip(.5 - .5 * (o + d) / max(k, 1e-4), 0, 1); D[sl] = o * (1 - h) - d * h + k * h * (1 - h); C[sl] = C[sl] * (1 - h[..., None]) + col * h[..., None]
            else: h = np.clip(.5 + .5 * (o - d) / max(k, 1e-4), 0, 1); D[sl] = o * (1 - h) + d * h - k * h * (1 - h); h2 = np.clip(.5 + .5 * (o - d) / max(k * .5, .004), 0, 1)[..., None]; C[sl] = C[sl] * (1 - h2) + col * h2
        return D, C
    def mesh(s, step=.012, rough=0., seed=0, grain=.12, scale=None):
        """Triangles and a colour for every corner. rough: how lumpy, in metres. grain: mottling of the colour."""
        lo = np.min([p.min(0) - r.max() for p, r, *_ in s.p], 0) - .05; hi = np.max([p.max(0) + r.max() for p, r, *_ in s.p], 0) + .05; n = np.ceil((hi - lo) / step).astype(int) + 1; ax = [(lo[i] + np.arange(n[i]) * step).astype(np.float32) for i in range(3)]; X = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D, C = s.field(X); r = np.random.default_rng(seed); g = lambda q: nd.zoom(r.normal(0, 1, tuple(np.ceil(n / q).astype(int) + 3)).astype(np.float32), q, order=1)[:n[0], :n[1], :n[2]]
        if rough: D = D + rough * (g(3) * .6 + g(7) * .6)
        v, f, nn, _ = marching_cubes(D, 0.); col = np.stack([nd.map_coordinates(C[..., i], v.T, order=1) for i in range(3)], 1); m = nd.map_coordinates(g(2) * .6 + g(6), v.T, order=1)
        return v * step + lo, f, np.clip(col * (1 + grain * m[:, None]), 0, 1)
class Solid:
    """Joins meshes with corner colours, and writes them as a .glb."""
    def __init__(s): s.v, s.f, s.c, s.m = [], [], [], []
    def add(s, v, f, c, metal=0.):
        c = np.broadcast_to(c_(c) if isinstance(c, str) else np.asarray(c, float), (len(v), 3)); s.f.append(np.asarray(f, int) + sum(len(q) for q in s.v)); s.v.append(np.asarray(v, float)); s.c.append(c); return s
    def flesh(s, fl, **kw): return s.add(*fl.mesh(**kw))
    def part(s, prop, R=np.eye(3), at=(0, 0, 0), scale=1.):
        """A Prop from people/src/parts.py: its corners take the picture's colours."""
        for v, f, uv, tex, g in prop.items:
            im = tex['col'][..., :3].astype(float) / 255; h, w = im.shape[:2]; uv = np.asarray(uv, float); c = im[((1 - uv[:, 1] % 1) * (h - 1)).astype(int), (uv[:, 0] % 1 * (w - 1)).astype(int)]; T = []
            for q in f: T += [(q[0], q[k], q[k + 1]) for k in range(1, len(q) - 1)]
            s.add(np.asarray(v) * scale @ np.asarray(R).T + np.asarray(at, float), T, c)
        return s
    def save(s, path):
        import trimesh; v, f, c = np.vstack(s.v), np.vstack(s.f), np.vstack(s.c); a = np.c_[(np.clip(c, 0, 1) ** 1.9 * 255).astype(np.uint8), np.full(len(c), 255, np.uint8)]; trimesh.Trimesh(v, f, vertex_colors=a, process=False).export(path); return path
