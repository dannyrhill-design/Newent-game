"""Small signed-distance sculpting kit: smooth-blended shapes on a voxel grid, then marching cubes."""
import numpy as np
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, np.float32)

def frame(d, up=(0, 0, 1)):
    """Rotation whose third column runs along d; first column is as sideways as possible."""
    z = np.asarray(d, float); z /= np.linalg.norm(z); up = np.asarray(up, float)
    x = np.cross(up, z)
    if np.linalg.norm(x) < 1e-4: x = np.cross((0, 1, 0), z)
    x /= np.linalg.norm(x); return np.stack([x, np.cross(z, x), z], 1).astype(np.float32)

def euler(x=0, y=0, z=0):
    x, y, z = np.radians([x, y, z]); c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]); Y = np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]); Z = np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(np.float32)

class Clay:
    def __init__(self, lo, hi, h):
        self.lo = np.asarray(lo, np.float32); self.h = h
        self.n = np.ceil((np.asarray(hi) - self.lo) / h).astype(int) + 1
        self.f = np.full(self.n, 0.2, np.float32)

    def _grid(self, lo, hi):
        i0 = np.clip(np.floor((lo - self.lo) / self.h).astype(int), 0, self.n); i1 = np.clip(np.ceil((hi - self.lo) / self.h).astype(int) + 1, 0, self.n)
        if (i1 <= i0).any(): return None, None
        ax = [self.lo[k] + self.h * np.arange(i0[k], i1[k], dtype=np.float32) for k in range(3)]
        return tuple(slice(a, b) for a, b in zip(i0, i1)), (ax[0][:, None, None], ax[1][None, :, None], ax[2][None, None, :])

    def _mix(self, s, d, k, op):
        a = self.f[s]
        if op == 'sub': a, d, sg = -a, d, -1
        else: sg = 1
        t = np.maximum(k - np.abs(a - d), 0) / k if k > 0 else 0
        self.f[s] = sg * (np.minimum(a, d) - t * t * k * 0.25)

    def cone(self, a, b, ra, rb, k=0.03, op='add'):
        a, b = V(*a), V(*b); m = max(ra, rb) + k + 3 * self.h
        s, p = self._grid(np.minimum(a, b) - m, np.maximum(a, b) + m)
        if s is None: return
        ba = b - a; q = [p[i] - a[i] for i in range(3)]
        t = np.clip((q[0] * ba[0] + q[1] * ba[1] + q[2] * ba[2]) / (ba @ ba), 0, 1)
        d = np.sqrt(sum((q[i] - t * ba[i]) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
        self._mix(s, d, k, op)

    def tube(self, pts, rs, k=0.02, op='add'):
        for i in range(len(pts) - 1): self.cone(pts[i], pts[i + 1], rs[i], rs[i + 1], k, op)

    def ball(self, c, r, R=None, k=0.03, op='add'):
        c = V(*c); r = V(*(r if np.ndim(r) else (r, r, r))); R = np.eye(3, dtype=np.float32) if R is None else R
        m = np.sqrt(((R * r) ** 2).sum(1)) + k + 3 * self.h
        s, p = self._grid(c - m, c + m)
        if s is None: return
        q = [p[i] - c[i] for i in range(3)]
        l = [sum(R[i, j] * q[i] for i in range(3)) for j in range(3)]
        k0 = np.sqrt(sum((l[j] / r[j]) ** 2 for j in range(3))); k1 = np.sqrt(sum((l[j] / r[j] ** 2) ** 2 for j in range(3)))
        self._mix(s, (k0 * (k0 - 1) / np.maximum(k1, 1e-6)).astype(np.float32), k, op)

    def muscle(self, a, b, w, t, k=0.025, up=(0, 1, 0), op='add'):
        a, b = V(*a), V(*b); d = b - a
        self.ball((a + b) / 2, (w, t, np.linalg.norm(d) * 0.55), frame(d, up), k, op)

    def mirror(self):
        """Grid starts exactly at x=0: reflect it."""
        self.f = np.concatenate([self.f[:0:-1], self.f], 0); self.lo = self.lo.copy(); self.lo[0] = -self.h * (self.n[0] - 1); self.n = np.array(self.f.shape); return self

    def mesh(self):
        v, f, n, _ = marching_cubes(np.pad(self.f, 1, constant_values=0.2), 0.0, spacing=(self.h,) * 3)
        v = v + self.lo - self.h
        return v.astype(np.float32), f.astype(np.int32)

def _h(ix, iy, iz, seed):
    n = (ix.astype(np.uint32) * np.uint32(374761393)) ^ (iy.astype(np.uint32) * np.uint32(668265263)) ^ (iz.astype(np.uint32) * np.uint32(2147483647)) ^ np.uint32(seed * 1274126177 & 0xffffffff)
    n = (n ^ (n >> np.uint32(13))) * np.uint32(1274126177); n = (n ^ (n >> np.uint32(16))) * np.uint32(2654435769); return ((n >> np.uint32(8)).astype(np.float32)) / 16777215.0

def noise(p, scale=1.0, seed=0, octaves=1, gain=0.5):
    """Gradient noise, roughly 0..1 round 0.5, at points p (n,3); scale may be per-axis (cycles per metre)."""
    out = 0; amp = 1; tot = 0; q = np.asarray(p, np.float32) * np.asarray(scale, np.float32) + 1000.37
    R = euler(31, 17, 43)
    for o in range(octaves):
        g = np.floor(q); i = g.astype(np.int32); f = q - g; w = f * f * f * (f * (f * 6 - 15) + 10); r = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    h = _h(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz, seed + o * 17); u = h * 2 - 1; a = np.modf(h * 4096)[0] * 6.2831853; s = np.sqrt(np.maximum(1 - u * u, 0))
                    r = r + (s * np.cos(a) * (f[:, 0] - dx) + s * np.sin(a) * (f[:, 1] - dy) + u * (f[:, 2] - dz)) * (w[:, 0] if dx else 1 - w[:, 0]) * (w[:, 1] if dy else 1 - w[:, 1]) * (w[:, 2] if dz else 1 - w[:, 2])
        out = out + amp * r; tot += amp * amp; amp *= gain; q = (q @ R) * 2.03 + 11.7
    return np.clip(.5 + .85 * out / np.sqrt(tot), 0, 1).astype(np.float32)

def normals(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; fn = np.cross(b - a, c - a); n = np.zeros_like(v)
    for i in range(3):
        for j in range(3): n[:, j] += np.bincount(f[:, i], fn[:, j], len(v)).astype(np.float32)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

def biggest(v, f):
    """Drop floating crumbs."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, l = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v),) * 2)); keep = l == np.bincount(l).argmax()
    m = np.cumsum(keep) - 1; return v[keep], m[f[keep[f[:, 0]]]].astype(np.int32)

smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
