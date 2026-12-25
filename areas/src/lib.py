"""Shared tools for the four places: solid shapes with rounded edges, shade, and the game file.

Everything is drawn with z up and its front facing -y, in metres; the file turns that into y up, front +z.
A place is a list of `Node`s. Each is built twice by the same code: once in full, and once with FAR set,
when round things get fewer sides and anything small is left out.
"""
import os, sys, functools, json, struct, hashlib, io, numpy as np, trimesh
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'statues', 'src'))
import surfaces

HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('WORK', os.path.join(HERE, '..', 'work')); OUT = os.environ.get('OUT', os.path.join(HERE, '..', 'model'))
NEW = False   # True while fair.py makes the restored fair: nothing torn, missing or crooked
class L: far = False; small = .22     # what counts as too small to see from afar
rad = np.radians; TAU = 2 * np.pi


def lin(c, k=1.):
    """'#rrggbb' or (r, g, b) as seen on a screen, to the linear numbers the game wants."""
    c = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]) if isinstance(c, str) else np.asarray(c, float); return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) * k


def rot(x=0, y=0, z=0):
    x, y, z = np.radians([x, y, z]); c, s = np.cos, np.sin
    return np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]]) @ np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]) @ np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]])


def along(d, up=(0, 0, 1)):
    """A turn that lays the z axis along d, with y as near `up` as it can be."""
    z = np.asarray(d, float); z = z / np.linalg.norm(z); up = np.asarray(up, float); x = np.cross(up, z)
    if np.linalg.norm(x) < 1e-4: x = np.cross((0, 1, 0), z)
    x /= np.linalg.norm(x); return np.stack([x, np.cross(z, x), z], 1)


class M:
    """A piece of surface: points, normals, texture places (in metres until scaled), triangles, colour."""
    def __init__(s, v, n, uv, f, c=None, t=None): s.t = t; s.v, s.n, s.uv, s.f = np.asarray(v, float), np.asarray(n, float), np.asarray(uv, float), np.asarray(f, int); s.c = np.ones((len(s.v), 3)) if c is None else np.broadcast_to(c, (len(s.v), 3)).astype(float).copy()
    def at(s, p=(0, 0, 0), R=None, k=None):
        v, n = s.v, s.n
        if k is not None: k = np.broadcast_to(np.asarray(k, float), 3); v = v * k; n = n / k; n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        f = s.f if k is None or np.prod(k) > 0 else s.f[:, ::-1]
        if R is not None: v, n = v @ R.T, n @ R.T
        t = s.t if s.t is None or R is None else np.c_[s.t[:, :3] @ R.T, s.t[:, 3]]; return M(v + np.asarray(p, float), n, s.uv, f, s.c, t)
    def tint(s, c): return M(s.v, s.n, s.uv, s.f, s.c * (lin(c) if isinstance(c, str) else np.asarray(c, float)), s.t)
    def slide(s, seed): r = np.random.default_rng(abs(int(seed))); return M(s.v, s.n, s.uv + r.random(2) * 7, s.f, s.c)
    def bend(s, fn):
        """Moves every point by a function and works the normals out again from the old ones."""
        e = 1e-3; p = fn(s.v); t = np.where(np.abs(s.n[:, :1]) < .8, [[1., 0, 0]], [[0, 1., 0]]); a = np.cross(s.n, t); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(s.n, a)
        n = np.cross(fn(s.v + a * e) - p, fn(s.v + b * e) - p); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); return M(p, n, s.uv, s.f, s.c)
    def both(s): return cat([s, M(s.v, -s.n, s.uv, s.f[:, ::-1], s.c)])


def cat(ms):
    k = np.cumsum([0] + [len(m.v) for m in ms]); return M(np.concatenate([m.v for m in ms]), np.concatenate([m.n for m in ms]), np.concatenate([m.uv for m in ms]), np.concatenate([m.f + a for m, a in zip(ms, k)]), np.concatenate([m.c for m in ms]), np.concatenate([m.t for m in ms]) if all(m.t is not None for m in ms) else None)


def mirror_x(m): return m.at(k=(-1, 1, 1))


# ---------- shapes ----------
def box(x, y, z, bev=.006, sub=0):
    """A block with its edges taken off, centred. The grain runs along its longest side. `sub` cuts the long side so it can bend."""
    h = np.array([x, y, z]) / 2; b = min(bev, h.min() * .45); long = int(np.argmax(h)); V, N, U, F = [], [], [], []; k = 0; ns = 1 if L.far else sub + 1
    for a in range(3):
        i, j = [q for q in range(3) if q != a]
        if j != long and i == long: i, j = j, i          # j runs up the grain
        for sg in (-1, 1):
            t = np.linspace(-1, 1, ns + 1 if j == long else 2); m = len(t); p = np.zeros((m, 2, 3)); p[..., a] = sg * h[a]; p[:, 0, i] = -(h[i] - b); p[:, 1, i] = h[i] - b; p[..., j] = (t * (h[j] - b))[:, None]
            n = np.zeros((m * 2, 3)); n[:, a] = sg; p = p.reshape(-1, 3); q = np.arange(m - 1)[:, None] * 2; f = np.r_[q + [0, 1, 3], q + [0, 3, 2]]
            if np.cross(p[f[0, 1]] - p[f[0, 0]], p[f[0, 2]] - p[f[0, 0]])[a] * sg < 0: f = f[:, ::-1]
            V.append(p); N.append(n); U.append(np.stack([p[:, i] + a * .37 + sg * .21, p[:, j]], 1)); F.append(f + k); k += len(p)
    if L.far and bev < .05 or bev == 0:  # no bevels from afar: push the faces out to meet
        V = [np.sign(p) * h if True else p for p in V] if ns == 1 else V; return M(np.concatenate(V), np.concatenate(N), np.concatenate(U), np.concatenate(F))
    v, n = np.concatenate(V), np.concatenate(N); u = np.concatenate(U); f = np.concatenate(F)
    # strips along the edges and the corner triangles, sharing the faces' own points
    key = lambda p, nn: tuple(np.round(np.r_[p, nn] * 1e5).astype(int)); ix = {key(a, b): i for i, (a, b) in enumerate(zip(v, n))}; ex = []; ts = np.linspace(-1, 1, ns + 1)
    def pt(a, s): p = s * (h - b); p[a] = s[a] * h[a]; nn = np.zeros(3); nn[a] = s[a]; return p, nn
    for a in range(3):
        for c in range(a + 1, 3):
            j = 3 - a - c; tt = ts if j == long else np.array([-1., 1.])
            for sa in (-1., 1.):
                for sc in (-1., 1.):
                    row = []
                    for t in tt:
                        s = np.zeros(3); s[a], s[c] = sa, sc; pa = s * (h - b); pa[j] = t * (h[j] - b); pc = pa.copy(); pa[a] = sa * h[a]; pc[c] = sc * h[c]; na = np.zeros(3); na[a] = sa; nc = np.zeros(3); nc[c] = sc; row.append((ix[key(pa, na)], ix[key(pc, nc)]))
                    for (p, q), (r, w) in zip(row[:-1], row[1:]): ex += [(p, q, w), (p, w, r)]
    for s in np.array(np.meshgrid([-1., 1.], [-1., 1.], [-1., 1.])).T.reshape(-1, 3): ex.append([ix[key(*pt(a, s))] for a in range(3)])
    ex = np.array(ex); c = np.cross(v[ex[:, 1]] - v[ex[:, 0]], v[ex[:, 2]] - v[ex[:, 0]]); bad = (c * v[ex].mean(1)).sum(1) < 0; o = n[ex].sum(1); bad = (c * o).sum(1) < 0; ex[bad] = ex[bad][:, ::-1]; return M(v, n, u, np.r_[f, ex])


def beam(a, b, w, h, up=(0, 0, 1), bev=.006, sub=0, sag=0., seed=None, warp=0.):
    """A timber from a to b, w wide and h deep."""
    a, b = np.asarray(a, float), np.asarray(b, float); l = np.linalg.norm(b - a); m = box(w, h, l, bev, max(sub, 4 if (sag or warp) else 0))
    if sag or warp:
        r = np.random.default_rng(abs(seed or 0)).normal(0, 1, 2) * warp; m = m.bend(lambda v: v + np.stack([r[0] * (1 - (2 * v[:, 2] / l) ** 2), -sag * (1 - (2 * v[:, 2] / l) ** 2) + r[1] * (1 - (2 * v[:, 2] / l) ** 2), np.zeros(len(v))], 1))
    m = m.at((a + b) / 2, along(b - a, up)); return m.slide(seed) if seed is not None else m


def grid(P, closed=False, uv=None, hard=(), flip=False):
    """A sheet through a (rows, columns, 3) grid of points; `closed` joins the last column to the first. `hard`: rows with a crease."""
    P = np.asarray(P, float)
    if closed: P = np.concatenate([P, P[:, :1]], 1)
    if uv is None:
        du = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2).max(0))]; dv = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).max(1))]; uv = np.stack(np.meshgrid(du, dv), -1)
    if len(hard):
        cuts = [0] + sorted(hard) + [len(P) - 1]; return cat([grid(P[a:b + 1], False, uv[a:b + 1], (), flip) for a, b in zip(cuts[:-1], cuts[1:]) if b > a])
    gu = np.gradient(P, axis=1); gv = np.gradient(P, axis=0) if len(P) > 1 else P
    if closed and P.shape[1] > 3: gu[:, 0] = gu[:, -1] = (P[:, 1] - P[:, -2]) / 2
    n = np.cross(gu, gv); q = np.linalg.norm(n, axis=2, keepdims=True); bad = q[..., 0] < 1e-9
    if bad.any(): n[bad] = np.roll(n, 1, 0)[bad] + np.roll(n, -1, 0)[bad]; q = np.linalg.norm(n, axis=2, keepdims=True)
    n = n / np.maximum(q, 1e-12); r, c = P.shape[:2]; i = np.arange(r * c).reshape(r, c); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
    v = P.reshape(-1, 3); ar = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1); f = f[ar > 1e-10]; n = n.reshape(-1, 3)
    return M(v, -n if flip else n, uv.reshape(-1, 2), f[:, ::-1] if flip else f)


def sides(n): return max(5, int(n * .34)) if L.far else n


def lathe(prof, n=24, soft=False, a0=0., a1=TAU):
    """A turned shape from (radius, height) pairs going up the outside. Corners sharper than 35 degrees stay crisp unless `soft`."""
    p = np.array(prof, float); n = sides(n); a = np.linspace(a0, a1, n + 1); d = np.diff(p, axis=0); g = np.degrees(np.arctan2(d[:, 1], d[:, 0])); turn = np.abs((np.diff(g) + 180) % 360 - 180); hard = [] if soft else [i + 1 for i, t in enumerate(turn) if t > 35]
    P = np.stack([p[:, :1] * np.cos(a), p[:, :1] * np.sin(a), np.repeat(p[:, 1:], n + 1, 1)], -1); rm = max(p[:, 0].max(), 1e-6); s = np.r_[0, np.cumsum(np.hypot(*d.T))]; uv = np.stack(np.meshgrid(a * rm, s), -1); cuts = [0] + hard + [len(p) - 1]; out = []
    for i, j in zip(cuts[:-1], cuts[1:]):   # faces that lie flat take their surface straight from above, not in spokes
        if j > i: q = P[i:j + 1]; flat = np.ptp(p[i:j + 1, 0]) > 1.3 * np.ptp(p[i:j + 1, 1]) and np.ptp(p[i:j + 1, 0]) > .04; out.append(grid(q, uv=q[..., :2] if flat else uv[i:j + 1]))
    return out[0] if len(out) == 1 else cat(out)


def tube(path, r, n=8, cap=True, up=(0, 0, 1), closed=False):
    """A round bar or rope along a path; r may be one number or one for each point."""
    p = np.asarray(path, float); r = np.broadcast_to(np.asarray(r, float), len(p)); n = max(4, int(n * .5)) if L.far else n
    if L.far and len(p) > 6 and not closed: k = np.unique(np.linspace(0, len(p) - 1, max(3, len(p) // 3)).astype(int)); p, r = p[k], r[k]
    t = np.gradient(p, axis=0) if not closed else np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); x = np.cross(up, t[0]); x = np.cross((0, 1, 0), t[0]) if np.linalg.norm(x) < .05 else x; x /= np.linalg.norm(x); rows = []; a = np.linspace(0, TAU, n, endpoint=False)
    for q, tt, rr in zip(p, t, r): x = x - tt * (x @ tt); x /= np.linalg.norm(x); y = np.cross(tt, x); rows.append(q + rr * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y))
    if closed: rows.append(rows[0])
    m = grid(np.array(rows), True)
    if not cap or closed: return m
    ends = []
    for e, sg in ((0, -1), (-1, 1)):
        ring = rows[e]; f = np.array([(0, i, i + 1) for i in range(1, n - 1)]); ends.append(M(ring, np.tile(t[e] * sg, (n, 1)), np.stack([np.cos(a), np.sin(a)], 1) * r[e], f if sg > 0 else f[:, ::-1]))
    return cat([m] + ends)


def rod(a, b, r, n=10): return tube([a, b], r, n)


def disc(r, n=24, z=0.): return lathe([(r, z), (0, z)], n)


def board(outline, t, bev=.004, holes=(), sag=None):
    """A flat shape cut from board: outline in (x, z), front facing -y, t thick. The grain runs up z."""
    import mapbox_earcut as ec
    def area(p): x, y = p.T; return .5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)
    def inset(p, d):
        e = np.roll(p, -1, 0) - p; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); nr = np.stack([-e[:, 1], e[:, 0]], 1); m = nr + np.roll(nr, 1, 0); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), .5); return p + m * d
    loops = [np.asarray(outline, float)] + [np.asarray(q, float) for q in holes]; loops = [(p if (area(p) > 0) == (i == 0) else p[::-1]) for i, p in enumerate(loops)]; out = []; b = 0 if L.far else bev
    ins = [inset(p, b) for p in loops]; al = np.concatenate(ins); tri = ec.triangulate_float64(al, np.cumsum([len(p) for p in ins]).astype(np.uint32)).reshape(-1, 3).astype(int)
    A = al[tri]; bad = (A[:, 1, 0] - A[:, 0, 0]) * (A[:, 2, 1] - A[:, 0, 1]) - (A[:, 1, 1] - A[:, 0, 1]) * (A[:, 2, 0] - A[:, 0, 0]) < 0; tri[bad] = tri[bad][:, ::-1]
    for y, sg in ((-t / 2, -1), (t / 2, 1)): out.append(M(np.c_[al[:, 0], np.full(len(al), y), al[:, 1]], np.tile([0, sg, 0], (len(al), 1)), al * [1, 1], tri if sg < 0 else tri[:, ::-1]))
    for p, q in zip(loops, ins):
        c = np.r_[p, p[:1]]; cq = np.r_[q, q[:1]]; dd = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
        e = np.diff(c, axis=0); e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); nr = np.stack([e[:, 1], -e[:, 0]], 1); k = len(p)
        for i in range(k):  # each side is its own flat strip, with its front and back edges taken off
            j = (i + 1) % k; nn = np.array([nr[i, 0], 0, nr[i, 1]]); np_, nq = (nr[i] + nr[i - 1]), (nr[i] + nr[j]); same_p, same_q = nr[i] @ nr[i - 1] > .7, nr[i] @ nr[j] > .7
            na = np.array([np_[0], 0, np_[1]]) / np.linalg.norm(np_) if same_p else nn; nb = np.array([nq[0], 0, nq[1]]) / np.linalg.norm(nq) if same_q else nn; y0, y1 = -t / 2 + b, t / 2 - b
            V = [(c[i, 0], y0, c[i, 1]), (c[i + 1, 0], y0, c[i + 1, 1]), (c[i + 1, 0], y1, c[i + 1, 1]), (c[i, 0], y1, c[i, 1])]; N_ = [na, nb, nb, na]; U = [(y0, dd[i]), (y0, dd[i + 1]), (y1, dd[i + 1]), (y1, dd[i])]; F = [(0, 1, 2), (0, 2, 3)]
            if b:
                f0, f1 = np.array([0, -1., 0]), np.array([0, 1., 0]); V += [(cq[i, 0], -t / 2, cq[i, 1]), (cq[i + 1, 0], -t / 2, cq[i + 1, 1]), (cq[i + 1, 0], t / 2, cq[i + 1, 1]), (cq[i, 0], t / 2, cq[i, 1])]; N_ += [f0, f0, f1, f1]; U += [(y0 - b, dd[i]), (y0 - b, dd[i + 1]), (y1 + b, dd[i + 1]), (y1 + b, dd[i])]; F += [(4, 5, 1), (4, 1, 0), (3, 2, 6), (3, 6, 7)]
            out.append(M(V, N_, U, F))
    return agree(cat(out))


def ball(r, n=16, k=(1, 1, 1)):
    a = np.linspace(-np.pi / 2, np.pi / 2, max(4, sides(n) // 2 + 1)); return lathe(np.stack([np.cos(a) * r, np.sin(a) * r], 1).clip(0 * r - 9, 9), n, True).at(k=k)


def card(w, h, uv=(0, 0, 1, 1), nx=1):
    """A flat picture standing on z = 0, facing -y; uv in parts of the picture (v up)."""
    x = np.linspace(-.5, .5, nx + 1); P = np.stack([np.stack([x * w, x * 0, x * 0 + z], -1) for z in (0, h)]); U = np.stack(np.meshgrid(uv[0] + (uv[2] - uv[0]) * (x + .5), [uv[1], uv[3]]), -1); return grid(P, uv=U)


def noise(p, scale, seed=0, octaves=3):
    import kit_noise; return kit_noise.noise(np.asarray(p, float), scale, seed, octaves)


def clip(m, field, lift=None):
    """Cuts a sheet along field = 0 and keeps the positive side: for tears and ragged hems."""
    d = np.asarray(field, float); d = np.where(np.abs(d) < 1e-9, 1e-9, d); keep = d > 0; k = keep[m.f].sum(1); f = [m.f[k == 3]]; A = np.c_[m.v, m.n, m.uv, m.c]; new = []; base = len(A)
    for want in (1, 2):
        t = m.f[k == want]; s = keep[t] if want == 1 else ~keep[t]; i = s.argmax(1); r = np.arange(len(t)); a, b, c = t[r, i], t[r, (i + 1) % 3], t[r, (i + 2) % 3]
        if not len(t): continue
        ab = A[a] + (A[b] - A[a]) * (d[a] / (d[a] - d[b]))[:, None]; ac = A[a] + (A[c] - A[a]) * (d[a] / (d[a] - d[c]))[:, None]; p = base + np.arange(len(t)); q = p + len(t); base += 2 * len(t); new += [ab, ac]
        f += [np.stack([a, p, q], 1)] if want == 1 else [np.stack([p, b, c], 1), np.stack([p, c, q], 1)]
    A = np.concatenate([A] + new); f = np.concatenate(f); u = np.unique(f); g = np.zeros(len(A), int); g[u] = np.arange(len(u)); A = A[u]; n = A[:, 3:6]; return M(A[:, :3], n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9), A[:, 6:8], g[f], A[:, 8:11])


def agree(m):
    """Turns every triangle to face the way its normals say."""
    c = np.cross(m.v[m.f[:, 1]] - m.v[m.f[:, 0]], m.v[m.f[:, 2]] - m.v[m.f[:, 0]]); b = (c * m.n[m.f].sum(1)).sum(1) < 0; m.f = m.f.copy(); m.f[b] = m.f[b][:, ::-1]; return m


def sheet(fn, nu, nv, u=(0, 1), v=(0, 1), uv=None):
    """A sheet from a function of (u, v) arrays giving (..., 3) points, nu x nv squares."""
    if L.far: nu, nv = max(1, nu // 4), max(1, nv // 4)
    U, V_ = np.meshgrid(np.linspace(*u, nu + 1), np.linspace(*v, nv + 1)); return grid(fn(U, V_), uv=None if uv is None else uv(U, V_))


# ---------- a place ----------
class Node:
    def __init__(s, name, at=(0, 0, 0), R=None, **extras): s.name, s.p, s.R, s.parts, s.kids, s.x, s.skin = name, np.asarray(at, float), R, {}, [], extras, None
    def add(s, mat, *ms, col=None):
        """Adds pieces in a material, tinted `col`. Paint has a surface for each colour, so that the bare wood under it stays wood."""
        if mat == 'paint' and col is not None: mat, col = paint_like(col), None
        for m in ms:
            if not len(m.f) or L.far and np.linalg.norm(np.ptp(m.v, axis=0)) < L.small: continue
            s.parts.setdefault(mat, []).append(m if col is None else m.tint(col))
        return s
    def kid(s, k): s.kids.append(k); return k
    def walk(s, T=np.eye(4)):
        A = np.eye(4); A[:3, 3] = s.p; A[:3, :3] = np.eye(3) if s.R is None else s.R; T = T @ A; yield s, T
        for k in s.kids: yield from k.walk(T)


def shade(root, rays=40, reach=1.6, ground=True, strength=.74, damp=.5, skip=('lamp', 'eyes', 'window', 'fire', 'ghost')):
    """Darkens corners and undersides by looking round from every point, and greens what is near the ground."""
    ms = [(n, T, k, i, m) for n, T in root.walk() for k, l in n.parts.items() for i, m in enumerate(l)]
    V = [m.v @ T[:3, :3].T + T[:3, 3] for _, T, _, _, m in ms]; solid = [j for j, q in enumerate(ms) if q[2] not in ('netting', 'wisps', 'lamp', 'window', 'ghost', 'glass')]
    k = np.cumsum([0] + [len(V[j]) for j in solid]); v = np.concatenate([V[j] for j in solid]); f = np.concatenate([ms[j][4].f + a for j, a in zip(solid, k)])
    if ground: q = 60.; v = np.r_[v, [[-q, -q, -.002], [q, -q, -.002], [q, q, -.002], [-q, q, -.002]]]; f = np.r_[f, [[len(v) - 4, len(v) - 3, len(v) - 2], [len(v) - 4, len(v) - 2, len(v) - 1]]]
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    t = RayMeshIntersector(trimesh.Trimesh(v, f, process=False)); rng = np.random.default_rng(1); u = (np.arange(rays) + .5) / rays; ph = np.arange(rays) * 2.399963; D = np.stack([np.sqrt(u) * np.cos(ph), np.sqrt(u) * np.sin(ph), np.sqrt(1 - u)], 1)
    P = np.concatenate(V); NN = np.concatenate([m.n @ T[:3, :3].T for _, T, _, _, m in ms]); occ = np.zeros(len(P)); a = np.where(np.abs(NN[:, :1]) < .8, [[1., 0, 0]], [[0, 1., 0]]); a = np.cross(NN, a); a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); b = np.cross(NN, a)
    # points are pulled a little towards the middle of their own triangles, so that edges do not see themselves
    mid = np.zeros_like(P); cnt = np.zeros(len(P)); o = 0
    for (_, _, _, _, m), w in zip(ms, V):
        c = w[m.f].mean(1)
        for i in range(3): np.add.at(mid, m.f[:, i] + o, c); np.add.at(cnt, m.f[:, i] + o, 1)
        o += len(w)
    mid = np.where(cnt[:, None] > 0, mid / np.maximum(cnt, 1)[:, None], P); d = mid - P; l = np.linalg.norm(d, axis=1, keepdims=True); O = P + d * np.minimum(1, .02 / np.maximum(l, 1e-9)) + NN * .004
    for d in D:
        w = a * d[0] + b * d[1] + NN * d[2]; h = t.intersects_first(O, w); hit = h >= 0; occ += hit * .55
        near = t.intersects_first(O + w * reach, -w); occ += (hit & (near >= 0)) * .45        # nearly: things close by count for more
    occ = 1 - strength * (occ / rays) ** 1.15; o = 0
    for (n, T, k, i, m), w in zip(ms, V):
        if k not in skip:
            q = occ[o:o + len(w)]; g = noise(w, .7, 3) * .5 + .5; g2 = noise(w, .16, 5) * .5 + .5; low = np.clip(1 - w[:, 2] / .55, 0, 1) * damp if ground else np.zeros(len(w)); up = np.clip(m.n @ T[:3, :3].T @ [0, 0, 1], 0, 1); grn = np.clip(low * (.5 + .7 * g2) + damp * .7 * np.clip(g - .55, 0, 1) * (1 - q + .4 * up), 0, .75)[:, None]
            m.c = m.c * q[:, None] * (.80 + .28 * g)[:, None]; m.c = m.c * (1 - grn) + m.c * grn * [.55, .72, .38]
        o += len(w)
    return root


# ---------- surfaces ----------
SCULPT = {}  # pictures of carved things, filled in by sculpt.py
SCALE = {}  # metres for one repeat of a surface
KIND = {}
def surface(name, make, size=1., **kw): KIND[name] = (make, kw); SCALE[name] = size
for n, f, k in (('timber', surfaces.timber, .9), ('paint', surfaces.paint, .9), ('iron', surfaces.iron, 1.1), ('canvas', surfaces.canvas, 1.3), ('hessian', surfaces.hessian, .35), ('cloth', surfaces.cloth, .5), ('straw', surfaces.straw, .8), ('gold', surfaces.gold, .7), ('mirror', surfaces.mirror, 1.), ('onion', surfaces.onion, 1.)): surface(n, f, k)
PAINTS = dict(red='#b02a20', cream='#ece0c4', green='#3f7d5c', blue='#3b6594', maroon='#7c2226', ochre='#d2983a')


def paint_like(c):
    """The nearest of the painted surfaces to a colour."""
    return 'paint-' + min(PAINTS, key=lambda k: np.abs(np.sqrt(lin(PAINTS[k])) - np.sqrt(lin(c))).sum())


for k, c in PAINTS.items(): surface(f'paint-{k}', functools.partial(surfaces.paint, 20, .48, tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))), .9)
surface('rust', lambda: surfaces.iron((.45, .24, .13), .8, 44), 1.1); surface('canvas2', surfaces.canvas, 1.3, doubleSided=True); surface('rust2', lambda: surfaces.iron((.50, .50, .48), .62, 47), 1.1, doubleSided=True); surface('cloth2', surfaces.cloth, .5, doubleSided=True)
surface('wisps', surfaces.wisps, 1., doubleSided=True, alphaMode='MASK', alphaCutoff=.4); surface('netting', surfaces.netting, .55, doubleSided=True, alphaMode='MASK', alphaCutoff=.3)
surface('brick', lambda: surfaces.photo('red_bricks_04', (.62, .52, .48)), 2.); surface('concrete', lambda: surfaces.photo('concrete_wall_006', 1.), 2.4); surface('slate', lambda: surfaces.photo('grey_roof_01'), 2.2)
surface('lamp', None, 1., pbr=dict(baseColorFactor=[.9, .78, .55, 1], roughnessFactor=.25, metallicFactor=0.), emissiveFactor=[1., .62, .25]); surface('glass', None, 1., pbr=dict(baseColorFactor=[.05, .06, .065, .55], roughnessFactor=.1, metallicFactor=0.), alphaMode='BLEND', doubleSided=True); surface('dark', None, 1., pbr=dict(baseColorFactor=[.012, .011, .010, 1], roughnessFactor=.9, metallicFactor=0.), doubleSided=True)


def pictures(name, size=1024):
    if name in SCULPT: return SCULPT[name]
    # the surface's pictures as WebP, kept from last time if the code that makes them is the same
    make = KIND[name][0]
    if make is None: return None
    os.makedirs(f'{WORK}/surf', exist_ok=True); tag = hashlib.md5((open(f'{HERE}/surfaces.py').read() + str(size) + (repr((make.func.__name__, make.args)) if isinstance(make, functools.partial) else repr(make.__code__.co_consts) + repr(make.__closure__ and [c.cell_contents for c in make.__closure__]))).encode()).hexdigest()[:10]; p = f'{WORK}/surf/{name}-{tag}.npz'
    if not os.path.exists(p):
        out = []
        for i, a in enumerate(make()):
            if a is None: out.append(np.zeros(0, np.uint8)); continue
            im = Image.fromarray(a); b = io.BytesIO(); im = im if max(im.size) <= size or i == 0 and max(im.size) > 1024 else im.resize((size, size * im.size[1] // im.size[0]), Image.LANCZOS); im = im.resize((512, 512 * im.size[1] // im.size[0]), Image.LANCZOS) if i == 2 else im
            im.save(b, 'WEBP', quality=(82, 74, 74)[i], method=5, exact=True); out.append(np.frombuffer(b.getvalue(), np.uint8))
        np.savez(p, *out)
    z = np.load(p); return [z[k].tobytes() for k in z.files]


class Glb:
    def __init__(s, credit): s.bin = bytearray(); s.mats = {}; s.seen = {}; s.d = dict(asset=dict(version='2.0', generator='Newent areas', copyright=credit), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], textures=[], images=[], skins=[], animations=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], extensionsUsed=['EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired=['EXT_texture_webp', 'KHR_mesh_quantization'])
    def view(s, raw, target=None):
        while len(s.bin) % 4: s.bin.append(0)
        s.d['bufferViews'].append(dict(buffer=0, byteOffset=len(s.bin), byteLength=len(raw), **({'target': target} if target else {}))); s.bin += raw; return len(s.d['bufferViews']) - 1
    def acc(s, a, kind=None, norm=False, target=34962, box=False, stride=None):
        a = np.ascontiguousarray(a); d = dict(bufferView=s.view(a.tobytes(), target), componentType={'f': 5126, 'H': 5123, 'I': 5125, 'B': 5121, 'b': 5120}[a.dtype.char], count=len(a), type=kind or ('SCALAR' if a.ndim == 1 else f'VEC{a.shape[1]}'))
        if norm: d['normalized'] = True
        if stride: s.d['bufferViews'][-1]['byteStride'] = stride
        if box: a = a.reshape(len(a), -1); d.update(min=[float(x) for x in a.min(0)], max=[float(x) for x in a.max(0)])
        s.d['accessors'].append(d); return len(s.d['accessors']) - 1
    def tex(s, raw, name):
        h = hash(raw)
        if h in s.seen: return dict(index=s.seen[h])
        s.seen[h] = len(s.d['textures']); s.d['images'].append(dict(name=name, bufferView=s.view(raw), mimeType='image/webp')); s.d['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(s.d['images']) - 1)))); return dict(index=len(s.d['textures']) - 1)
    def material(s, name):
        if name in s.mats: return s.mats[name]
        kw = dict(KIND[name][1]); twin = {'canvas2': 'canvas', 'cloth2': 'cloth'}.get(name); m = dict(name=name, pbrMetallicRoughness=dict(metallicFactor=0., roughnessFactor=.95)); m['pbrMetallicRoughness'].update(kw.pop('pbr', {}))
        if twin and twin in s.mats: o = s.d['materials'][s.mats[twin]]; m.update({k: json.loads(json.dumps(v)) for k, v in o.items() if k != 'name'})
        else:
            p = pictures(name)
            if p: q = m['pbrMetallicRoughness']; q['baseColorTexture'] = s.tex(p[0], f'{name}_colour')
            if p and kw.pop('glow', None): m['emissiveTexture'] = dict(q['baseColorTexture'])
            if p and p[1]: m['normalTexture'] = s.tex(p[1], f'{name}_normal')
            if p and p[2]: q.update(metallicRoughnessTexture=s.tex(p[2], f'{name}_orm'), metallicFactor=1., roughnessFactor=1.)
        m.update(kw); s.d['materials'].append(m); s.mats[name] = len(s.d['materials']) - 1; return s.mats[name]
    small = staticmethod(lambda a: np.round(np.c_[a, np.zeros((len(a), 4 - a.shape[1]))] * 127).clip(-127, 127).astype(np.int8))
    turn = staticmethod(lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype(np.float32))
    def node(s, n, suffix='', top=True):
        ps = []
        for k, l in n.parts.items():
            m = cat(l); used = np.unique(m.f); re = np.zeros(len(m.v), int); re[used] = np.arange(len(used)); f = re[m.f]; v, nn, uv, c = m.v[used], m.n[used], m.uv[used], m.c[used]; uv = uv / SCALE[k]
            at = dict(POSITION=s.acc(s.turn(v), box=True), NORMAL=s.acc(s.small(s.turn(nn)), norm=True, kind='VEC3', stride=4), TEXCOORD_0=s.acc(np.stack([uv[:, 0], 1 - uv[:, 1]], 1).astype(np.float32)), COLOR_0=s.acc(np.c_[(np.clip(c, 0, 1) * 255 + .5).astype(np.uint8), np.full(len(c), 255, np.uint8)], norm=True))
            if m.t is not None and not suffix: t = m.t[used]; at['TANGENT'] = s.acc(s.small(np.c_[s.turn(t[:, :3]), t[:, 3]]), norm=True)
            if n.skin: j, w = n.skin['weigh'](v); at['JOINTS_0'] = s.acc(j.astype(np.uint8)); at['WEIGHTS_0'] = s.acc((w / w.sum(1, keepdims=True)).astype(np.float32))
            ps.append(dict(attributes=at, indices=s.acc(f.ravel().astype(np.uint16 if len(v) < 65535 else np.uint32), target=34963), material=s.material(k)))
        i = len(s.d['nodes']); d = dict(name=n.name + suffix); s.d['nodes'].append(d)
        if np.abs(n.p).max() > 0: d['translation'] = [float(n.p[0]), float(n.p[2]), float(-n.p[1])]
        if n.R is not None: from scipy.spatial.transform import Rotation as Q; q = Q.from_matrix(n.R).as_quat(); d['rotation'] = [float(q[0]), float(q[2]), float(-q[1]), float(q[3])]
        if ps: s.d['meshes'].append(dict(name=n.name + suffix, primitives=ps)); d['mesh'] = len(s.d['meshes']) - 1
        if n.x: d['extras'] = json.loads(json.dumps(n.x, default=float))
        if top: s.d['scenes'][0]['nodes'].append(i)
        ks = [s.node(k, '', False) for k in n.kids]
        if ks: d['children'] = ks
        return i
    def rig(s, name, bones, parent, at, size, rest):
        """Bones, all lying square in the rest pose, and the skin that ties a mesh to them. Returns (skin, {bone: node})."""
        P = {b: np.asarray(at[b], float) * size for b in bones}; n = {}
        for b in bones: n[b] = len(s.d['nodes']); d = P[b] - (P[parent[b]] if parent[b] else 0); s.d['nodes'].append(dict(name=f'{b}-{name}', translation=[float(d[0]), float(d[2]), float(-d[1])]))
        for b in bones:
            if parent[b]: s.d['nodes'][n[parent[b]]].setdefault('children', []).append(n[b])
        ib = np.tile(np.eye(4), (len(bones), 1, 1)); ib[:, 3, :3] = -s.turn(np.stack([P[b] for b in bones])); s.d['skins'].append(dict(name=f'skin-{name}', skeleton=n[bones[0]], joints=[n[b] for b in bones], inverseBindMatrices=s.acc(ib.reshape(-1, 16).astype(np.float32), 'MAT4', target=None))); return len(s.d['skins']) - 1, n
    def clip(s, name, tracks):
        """tracks: (node, 'rotation' | 'translation' | 'scale', times, values, z up)."""
        from scipy.spatial.transform import Rotation as Q; sm, ch, seen = [], [], {}
        for nd, path, t, val in tracks:
            val = np.asarray(val, float)
            if path == 'rotation':
                q = Q.from_matrix(val).as_quat()
                for i in range(1, len(q)): q[i] *= -1 if q[i] @ q[i - 1] < 0 else 1
                o = np.stack([q[:, 0], q[:, 2], -q[:, 1], q[:, 3]], 1)
            else: o = s.turn(val) if path == 'translation' else val[:, [0, 2, 1]]
            k = tuple(np.round(t, 5)); seen[k] = seen[k] if k in seen else s.acc(np.asarray(t, np.float32), box=True, target=None); sm.append(dict(input=seen[k], output=s.acc(o.astype(np.float32), target=None), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=nd, path=path)))
        s.d['animations'].append(dict(name=name, samplers=sm, channels=ch))
    def tris(s, i): n = s.d['nodes'][i]; return (sum(s.d['accessors'][p['indices']]['count'] for p in s.d['meshes'][n['mesh']]['primitives']) // 3 if 'mesh' in n else 0) + sum(s.tris(k) for k in n.get('children', []))
    def save(s, path):
        while len(s.bin) % 4: s.bin.append(0)
        s.d['buffers'] = [dict(byteLength=len(s.bin))]; j = json.dumps({k: v for k, v in s.d.items() if v != []}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as o: o.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(s.bin)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s.bin), 0x004E4942) + s.bin)
        print(os.path.basename(path), round(os.path.getsize(path) / 1e6, 2), 'MB', len(s.d['materials']), 'materials', flush=True)


def solid_box(x, h, y): return dict(shape='box', size=[x, h, y])


def make(place, builders, credit='Made in Blender for Newent in 3D. Some surfaces from Poly Haven (CC0).', only=None, **kw):
    """Builds every object near and far, and writes <place>.glb."""
    g = Glb(credit)
    for name, b in builders:
        if only and name not in only: continue
        for far in (False, True):
            L.far = far; n = b(); L.far = False
            if n is None: continue
            shade(n, **{'rays': 14 if far else 40, **kw, **getattr(b, 'shade', {})}); i = g.node(n, '-far' if far else ''); pts = np.concatenate([np.concatenate([m.v for l in q.parts.values() for m in l]) @ T[:3, :3].T + T[:3, 3] for q, T in n.walk() if q.parts]); lo, hi = pts.min(0), pts.max(0)
            print(f"  {n.name + ('-far' if far else ''):24s}{g.tris(i):8d} tris  {hi[0]-lo[0]:.2f} x {hi[2]:.2f} ({lo[2]:.2f}) x {hi[1]-lo[1]:.2f}  {sum(len(q.parts) for q, _ in n.walk())} draws", flush=True)
    g.save(f'{OUT}/{place}.glb'); return g
