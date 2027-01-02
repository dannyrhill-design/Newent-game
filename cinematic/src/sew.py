"""Clothes that are cloth: cut round a body, pulled in by a belt, and let fall by Blender's own cloth solver, standing or walking.

A garment is a level set around the body (its own distance field, eased out, joined to a flared skirt), opened at neck, wrists and hem.
Everything is in metres, z up, the body looking towards -y. J holds joints: neck, shoulder, elbow, wrist, hip, knee, ankle (left ones at +x), waist."""
import bpy, numpy as np, math
import os
try:
    if os.environ.get('PLAIN'): raise ImportError
    from scipy.spatial import cKDTree; from skimage import measure; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.ndimage import gaussian_filter
except ImportError: from plain import cKDTree, measure, coo_matrix, connected_components, gaussian_filter # Blender with nothing installed
def body_points(V, F, n=260000, seed=1):
    """Points and outward normals spread evenly over a triangle mesh."""
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; N = np.cross(b - a, c - a); A = np.linalg.norm(N, axis=1); r = np.random.default_rng(seed); k = r.choice(len(F), n, p=A / A.sum()); u, v = r.random((2, n)); q = u + v > 1; u[q], v[q] = 1 - u[q], 1 - v[q]; return a[k] + (b[k] - a[k]) * u[:, None] + (c[k] - a[k]) * v[:, None], N[k] / A[k][:, None]
def seg(p, a, b): d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1), t
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def cut(V, F, J, ease=.028, sleeve=.026, hem=.55, flare=.17, arm=.93, neck=.035, collar=.098, h=.0105, long_sleeve=True, waist_ease=.02, near=.085):
    """Vertices and triangles of a pull-on tunic or gown. hem: height of its lower edge; arm: how far down the forearm it reaches."""
    P, N = body_points(V, F); T = cKDTree(P); sh, el, wr = (np.array(J[k], float) for k in ('shoulder', 'elbow', 'wrist')); w = float(J['waist'][2]); hip = float(J['hip'][2]); lo = np.array([-abs(wr[0]) - .06, -.55, hem - .04]); hi = np.array([abs(wr[0]) + .06, .55, J['neck'][2] + .10]); n = ((hi - lo) / h).astype(int) + 1; X = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1).reshape(-1, 3); out = np.full(len(X), .30, np.float32)
    tor = np.abs(V[:, 0]) < abs(sh[0]) * 1.02; ring = V[tor & (np.abs(V[:, 2] - hip) < .06)]; rx, y0, y1 = np.abs(ring[:, 0]).max() + ease + waist_ease, ring[:, 1].min() - ease - waist_ease, ring[:, 1].max() + ease + waist_ease; cy, ry = (y0 + y1) / 2, (y1 - y0) / 2
    for s in range(0, len(X), 400000):
        p = X[s:s + 400000]; d, i = T.query(p, distance_upper_bound=.16); ok = np.isfinite(d); f = np.full(len(p), .16); q = i[ok]; e = p[ok] - P[q]; f[ok] = np.where((e * N[q]).sum(1) > 0, 1, -1) * d[ok]; m = np.abs(p) * [1, 0, 0] + p * [0, 1, 1]; da, t1 = seg(m, sh, el); db, t2 = seg(m, el, wr); onarm = np.minimum(da, db) < near; f -= np.where(onarm & (np.abs(p[:, 0]) > abs(sh[0]) + .02), sleeve, ease)
        g = np.clip((w + .02 - p[:, 2]) / (w - hem), 0, 1); R = 1 + g * flare / rx * 1.0; r = np.sqrt((p[:, 0] / (rx * R)) ** 2 + ((p[:, 1] - cy) / ((ry + g * flare)) ) ** 2); sk = (r - 1) * np.minimum(rx, ry); sk = np.where(p[:, 2] < w + .02, sk, .16 + (p[:, 2] - w)); legs = p[:, 2] < hip - .10; out[s:s + 400000] = np.where(legs, sk, smin(f, sk, .05))
    v, t, _, _ = measure.marching_cubes(out.reshape(n), 0., spacing=(h,) * 3); v += lo; m = np.abs(v) * [1, 0, 0] + v * [0, 1, 1]; fw = wr - el; along = ((m - el) @ fw) / (fw @ fw); nk = np.array(J['neck'], float); drop = nk[2] - neck + .55 * (v[:, 1] - nk[1]); bad = (v[:, 2] < hem) | ((along > arm) & (seg(m, el, wr + fw)[0] < .13)) | ((v[:, 2] > drop) & (np.hypot(v[:, 0], (v[:, 1] - nk[1]) * .8) < collar)) | (v[:, 2] > nk[2] + .03); return tidy(v, t[~bad[t].any(1)])
def tidy(v, t, rounds=12):
    """The largest piece only, its triangles evened out, its edges smooth."""
    g = coo_matrix((np.ones(len(t) * 3), (t.ravel(), np.roll(t, 1, 1).ravel())), (len(v),) * 2); _, l = connected_components(g, False); big = np.bincount(l[t[:, 0]]).argmax(); t = t[l[t[:, 0]] == big]; u, inv = np.unique(t, return_inverse=True); v, t = v[u], inv.reshape(-1, 3)
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); E, c = np.unique(e, axis=0, return_counts=True); B = E[c == 1]; rim = np.zeros(len(v), bool); rim[B] = True; A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (len(v),) * 2).tocsr(); AB = coo_matrix((np.ones(len(B) * 2), (np.r_[B[:, 0], B[:, 1]], np.r_[B[:, 1], B[:, 0]])), (len(v),) * 2).tocsr(); d, db = np.asarray(A.sum(1)).ravel(), np.maximum(np.asarray(AB.sum(1)).ravel(), 1)
    for _ in range(rounds): a = (A @ v) / d[:, None]; b = (AB @ v) / db[:, None]; v = np.where(rim[:, None], .5 * v + .5 * b, .45 * v + .55 * a)
    return v, t
def uvs(v, J):
    """Metres along the cloth: round the body and down it; along each sleeve."""
    sh, el, wr = (np.array(J[k], float) for k in ('shoulder', 'elbow', 'wrist')); m = np.abs(v) * [1, 0, 0] + v * [0, 1, 1]; da, t1 = seg(m, sh, el); db, t2 = seg(m, el, wr); arm = (np.minimum(da, db) < .11) & (np.abs(v[:, 0]) > abs(sh[0]) + .01); a = np.arctan2(v[:, 0], -v[:, 1]); uv = np.stack([a * .19, v[:, 2]], 1); L1, L2 = np.linalg.norm(el - sh), np.linalg.norm(wr - el); s = np.where(da < db, t1 * L1, L1 + t2 * L2); ax = np.where((da < db)[:, None], sh + t1[:, None] * (el - sh), el + t2[:, None] * (wr - el)); r = m - ax; uv[arm] = np.stack([np.arctan2(r[arm, 1], r[arm, 2]) * .06 + 2, -s[arm]], 1); return uv
def mesh(name, v, t, uv=None):
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); me.loops.add(t.size); me.loops.foreach_set('vertex_index', t.ravel().astype(np.int32)); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(len(t), dtype=np.int32) * 3); me.polygons.foreach_set('use_smooth', np.ones(len(t), bool)); me.update()
    if uv is not None:
        U = uv[t].copy(); w = 2 * math.pi * .19; a = U[:, :, 0]; wide = (a.max(1) - a.min(1) > w * .5) & (a.max(1) < 1.5); a[wide] = np.where(a[wide] < 0, a[wide] + w, a[wide]); w2 = 2 * math.pi * .06; q = (a.max(1) - a.min(1) > w2 * .5) & (a.min(1) > 1.5); a[q] = np.where(a[q] < 2, a[q] + w2, a[q]); me.uv_layers.new(name='uv').data.foreach_set('uv', U.astype(np.float32).ravel())
    me.validate(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def drape(o, bodies, belt=None, tight=.30, mass=.35, bend=.5, stretch=18., quality=7, gap=.004, squash=None):
    """Gives a garment its cloth. belt: (z, half height) of the girdle that gathers it."""
    for b in bodies:
        if not any(m.type == 'COLLISION' for m in b.modifiers): b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = gap; b.collision.cloth_friction = 12.
    m = o.modifiers.new('cloth', 'CLOTH'); s, c = m.settings, m.collision_settings; s.quality, s.mass, s.air_damping = quality, mass, 1.2; s.tension_stiffness = stretch; s.compression_stiffness = stretch if squash is None else squash; s.shear_stiffness, s.bending_stiffness = stretch * .5, bend; s.tension_damping = s.compression_damping = s.shear_damping = 8.; s.bending_damping = .6; c.collision_quality, c.distance_min, c.use_self_collision, c.self_distance_min = 4, gap, True, .003
    if belt:
        g = o.vertex_groups.new(name='belt'); z = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', z); z = z[2::3]; x = np.empty(len(z) * 3, np.float32); o.data.vertices.foreach_get('co', x); w = np.clip(1.4 - np.abs(z - belt[0]) / belt[1], 0, 1) * (np.abs(x[0::3]) < .27)
        for k in np.nonzero(w)[0]: g.add([int(k)], float(w[k]), 'REPLACE')
        s.vertex_group_shrink = 'belt'; s.shrink_min, s.shrink_max = 0., tight
    return m
def run(a, b):
    s = bpy.context.scene; s.frame_start, s.frame_end = a, b
    for o in s.objects:
        for m in o.modifiers:
            if m.type == 'CLOTH': m.point_cache.frame_start, m.point_cache.frame_end = a, b
    for f in range(a, b + 1): s.frame_set(f)
def skin_cut(V, F, keep, off=.006, puff=None):
    """The body's own surface under a piece worn close, hose or a shoe, moved outward. keep(v) says which vertices it covers."""
    k = keep(V); f = F[k[F].all(1)]; u, i = np.unique(f, return_inverse=True); n = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for c in range(3): np.add.at(n, F[:, c], fn)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; v = V[u] + n[u] * (off + (puff(V[u]) if puff else 0))[:, None] if puff else V[u] + n[u] * off; return v, i.reshape(-1, 3)
def cloak(J, hem=.35, r=.135, h=.014, spread=1.15, open_=.55):
    """A half circle of heavy wool, put on as a cone from the neck and left to fall. open_: radians left free at the front."""
    n = np.array(J['neck'], float) + [0, .01, .015]; L = n[2] - hem; R = int(L / h); A = int((2 * math.pi - open_) * (r + L * .45) / h); a = np.linspace(open_ / 2, 2 * math.pi - open_ / 2, A); s = np.linspace(0, 1, R); sh = abs(J['shoulder'][0]); x = r + (sh + .10 - r) * np.clip(s * L / .16, 0, 1) ** .8 + .28 * spread * np.clip((s * L - .16) / (L - .16), 0, 1); z = n[2] - .035 * np.clip(s * L / .16, 0, 1) - np.clip(s * L - .16, 0, None) * .97; y = np.where(s * L < .16, r + (.17 - r) * s * L / .16, .17 + .24 * spread * (s * L - .16) / (L - .16)); S, C = np.sin(a), np.cos(a); v = np.stack([np.outer(x, S), n[1] - np.outer(y, C), np.repeat(z[:, None], A, 1)], -1).reshape(-1, 3); i = np.arange(R * A).reshape(R, A); q = [i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()]; t = np.concatenate([np.stack([q[0], q[1], q[2]], 1), np.stack([q[0], q[2], q[3]], 1)]); uv = np.stack([np.outer(r + s * L * .45, a), np.repeat((s * L)[:, None], A, 1)], -1).reshape(-1, 2); return v, t, uv
def field(V, F, box, h, reach=.14):
    """Distance to the body on a grid over box (lo, hi): (grid points, distances, shape)."""
    lo, hi = np.array(box, float); n = ((hi - lo) / h).astype(int) + 1; X = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1).reshape(-1, 3); k = ((V > lo - reach) & (V < hi + reach)).all(1); P, N = body_points(V, F[k[F].any(1)], 160000); d, i = cKDTree(P).query(X); return X, np.where(((X - P[i]) * N[i]).sum(1) > 0, 1, -1) * d, tuple(n), lo
def level(f, n, lo, h, bad=None, rounds=8, blur=0.):
    q = f.reshape(n); q = gaussian_filter(q, blur) if blur else q; v, t, _, _ = measure.marching_cubes(np.pad(q, 1, constant_values=.1), 0., spacing=(h,) * 3); v += lo - h; t = t if bad is None else t[~bad(v)[t].any(1)]; return tidy(v, t, rounds)
def shoe(V, F, ankle, top=.135, h=.0045):
    """A turnshoe of soft leather: the toes lost in one rounded shape, a thin sole, a low collar."""
    s = np.sign(ankle[0]); a = np.array(ankle, float); X, d, n, lo = field(V, F, ((a[0] - .10, a[1] - .24, -.03), (a[0] + .10, a[1] + .12, top + .02)), h); f = d - .0075 - .004 * np.clip((.05 - X[:, 2]) / .05, 0, 1); return level(np.maximum(f, -.009 - X[:, 2]), n, lo, h, lambda v: v[:, 2] > top + .012 * np.sin(v[:, 1] * 40), 6, 1.6)
def hood(V, F, J, ease=.034, h=.011, face=.092, cape=.20):
    """Hood and shoulder cape in one, open at the face. A veil is the same with less ease."""
    k = np.array(J['neck'], float); hd = np.array(J['head'], float); top = V[:, 2].max(); sh = abs(J['shoulder'][0]); X, d, n, lo = field(V, F, ((-.36, -.32, k[2] - cape - .03), (.36, .34, top + .09)), h); chin = hd[2] - .015; hull = np.sqrt((X[:, 0] / .125) ** 2 + ((X[:, 1] - hd[1] + .012) / .150) ** 2 + ((X[:, 2] - top + .125) / .165) ** 2); g = smin(d - ease, (hull - 1) * .125 - ease * .55, .05); neck_ = np.sqrt((X[:, 0] / .115) ** 2 + ((X[:, 1] - k[1]) / .125) ** 2); tube = np.where((X[:, 2] > k[2] - .04) & (X[:, 2] < top - .12), (neck_ - 1) * .115 - .010, .1); g = smin(g, tube, .05); cy = top - .128
    bad = lambda v: (v[:, 2] < k[2] - cape + .25 * np.abs(v[:, 0]) * 0) | ((v[:, 1] < hd[1] - .045) & (((v[:, 0] / face) ** 2 + ((v[:, 2] - cy) / (face * 1.32)) ** 2) < 1)) | (np.abs(v[:, 0]) > sh + .135); return level(g, n, lo, h, bad, 10, .8)
def belt(garment, z, w=.034, off=.004, seg_=220):
    """A leather strap laid round what the garment has become at height z, its end tucked through and hanging."""
    P = np.array([garment.matrix_world @ v.co for v in garment.data.vertices]); P = P[(np.abs(P[:, 2] - z) < .02) & (np.abs(P[:, 0]) < .21)]; c = (P.min(0) + P.max(0)) / 2; a = np.arctan2(P[:, 0] - c[0], -(P[:, 1] - c[1])); r = np.hypot(P[:, 0] - c[0], P[:, 1] - c[1]); th = np.linspace(-math.pi, math.pi, seg_, endpoint=False); R = np.array([np.percentile(r[np.abs((a - t + math.pi) % (2 * math.pi) - math.pi) < .12], 92) for t in th])
    for _ in range(6): R = np.maximum(R, (np.roll(R, 1) + np.roll(R, -1)) / 2)
    R += off; pts = [(c[0] + R[i] * math.sin(t), c[1] - R[i] * math.cos(t), z) for i, t in enumerate(th)]; rows = [-w / 2, -w / 6, w / 6, w / 2]; v = [(x, y, q + k) for x, y, q in pts for k in rows]; t = []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.array(pts), axis=0), axis=1))]; uv = [(L[i], k) for i in range(seg_) for k in rows]
    for i in range(seg_):
        for j in range(3): p, q = i * 4 + j, (i + 1) % seg_ * 4 + j; t += [(p, q, q + 1), (p, q + 1, p + 1)]
    return np.array(v), np.array(t), np.array(uv)
