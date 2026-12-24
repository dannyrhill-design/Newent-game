"""Things made for these people rather than taken from MakeHuman: shells of cloth and leather, skirts, cloaks, locks of hair, and what they hold.
Every maker returns a Piece at rest (metres, y up)."""
import numpy as np
from scipy.spatial import cKDTree
import body, paint, rig as rg
IX = rg.IX
class Piece:
    def __init__(s, name, v, faces, fuv, uv, W, tex, group='body', dens=1., morph=None, cloth=None, two=False):
        """tex: dict(col=HxWx3/4 uint8, nrm, rough (picture or number), metal). group: head, body, face, hair, glass, glow. faces: arrays of 3 or 4."""
        s.name, s.v, s.uv, s.W, s.tex, s.group, s.dens, s.morph, s.cloth, s.two = name, np.asarray(v, float), np.asarray(uv, float), W, tex, group, dens, morph, cloth, two; T, U = [], []
        for f, t in zip(faces, fuv):
            for k in range(1, len(f) - 1): T.append((f[0], f[k], f[k + 1])); U.append((t[0], t[k], t[k + 1]))
        s.f, s.t = np.array(T, int), np.array(U, int)
def one(bone, n): W = np.zeros((n, len(rg.NAMES))); W[:, IX[bone]] = 1; return W
def normals(v, f):
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def edges_of(f): e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); return e
def smooth(v, f, it, lam=.5, hold=None):
    e = edges_of(f); e = np.unique(np.sort(e, 1), axis=0); n = np.bincount(e.ravel(), minlength=len(v)).clip(1); v = v.copy()
    for _ in range(it):
        a = np.zeros_like(v); np.add.at(a, e[:, 0], v[e[:, 1]]); np.add.at(a, e[:, 1], v[e[:, 0]]); q = v + (a / n[:, None] - v) * lam; v = q if hold is None else np.where(hold[:, None], v, q)
    return v
def shell(fig, name, pick, tex, off=.012, it=6, tile=3., rim=.012, group='body', dens=1., puff=None, tidy=14):
    """Cloth or leather that follows the body: the faces where pick(base position in dm) is true, moved outwards."""
    P = body.P0; F = body.FACES; ok = (F.max(1) < 13380); c = P[F].mean(1); m = ok & pick(c)
    if 2.6 < np.abs(c[m, 0]).max() < 4.5: fw = fig.W[:, [i for i, n in enumerate(rg.NAMES) if n.startswith('finger')]].sum(1); m &= fw[np.minimum(F, 13379)].max(1) < .05 # the thumb reaches as far back as the cuff
    F, T = F[m], body.FUV[m]; ids, inv = np.unique(F, return_inverse=True); F = inv.reshape(F.shape); v = fig.v[ids]; base = Piece('x', v, F, F, v[:, :2], None, None); N = normals(fig.v, fig.tri)[ids]
    o = np.full(len(v), off) if puff is None else off + puff(P[ids]); v = v + N * o[:, None]; v = smooth(v, base.f, it); n2 = normals(v, base.f); d = ((v - fig.v[ids]) * N).sum(1); v += N * np.maximum(0, o * .75 - d)[:, None]
    e0 = np.sort(edges_of(base.f), 1); u0, c0 = np.unique(e0, axis=0, return_counts=True); be = u0[c0 == 1] # even out the cut edges, which follow the mesh in steps
    if len(be) and tidy:
        nb = np.zeros(len(v)); np.add.at(nb, be.ravel(), 1); on = nb > 0
        for _ in range(tidy): a = np.zeros_like(v); np.add.at(a, be[:, 0], v[be[:, 1]]); np.add.at(a, be[:, 1], v[be[:, 0]]); v[on] = .4 * v[on] + .6 * a[on] / nb[on][:, None]
        W0 = fig.W[ids].copy()
        for _ in range(8): a = np.zeros_like(W0); np.add.at(a, be[:, 0], W0[be[:, 1]]); np.add.at(a, be[:, 1], W0[be[:, 0]]); W0[on] = .4 * W0[on] + .6 * a[on] / nb[on][:, None]
        inner = ~on; v = np.where(on[:, None], v, smooth(v, base.f, 3, .5, on))
        d = ((v - fig.v[ids]) * N).sum(1); v += N * np.maximum(0, o * .95 - d)[:, None]
    e = np.sort(edges_of(base.f), 1); d1 = edges_of(base.f); u, cnt = np.unique(e, axis=0, return_counts=True); bd = {tuple(x) for x in u[cnt == 1]}; W = (W0 if len(be) and tidy else fig.W[ids]).copy()
    if 2.6 < np.abs(P[ids, 0]).max() < 4.5: # a sleeve stays with the forearm when the wrist bends
        for S in 'LR': j = [i for i, n in enumerate(rg.NAMES) if n == 'wrist.' + S or (n.startswith('finger') and n.endswith(S))]; W[:, IX['lowerarm02.' + S]] += W[:, j].sum(1); W[:, j] = 0
    F = list(F); T2 = list(T * 0); 
    # planar-ish picture coordinates: round the body for torso, along the limb otherwise
    q = P[ids]; uv = cyl(q) * tile; per = .9 * tile; faces = [f for f in F]; k = len(v); rimv, rimW, rimu, mp = [], [], [], {}
    for a, b in d1:
        if (min(a, b), max(a, b)) in bd:
            for x in (a, b):
                if x not in mp: mp[x] = k + len(rimv); rimv.append(v[x] - n2[x] * rim); rimW.append(W[x]); rimu.append(uv[x] + .02)
            faces.append(np.array([b, a, mp[a], mp[b]]))
    A = np.zeros(len(P), bool); A[ids] = True; edge = np.zeros(len(P), bool); edge[ids[[x for x in mp]]] = True
    for _ in range(2): z = edge[body.FACES[ok]].any(1); edge[body.FACES[ok][z].ravel()] = True
    fig.hide |= A & ~edge
    if rimv: v = np.vstack([v, rimv]); W = np.vstack([W, rimW]); uv = np.vstack([uv, rimu])
    fu = []; ex = {}; uv = list(uv)
    for f in faces: # don't let a face straddle the seam down the back
        u0 = np.array([uv[x][0] for x in f]); g = list(f)
        if np.ptp(u0) > per * .5:
            for j, x in enumerate(f):
                if u0[j] < u0.max() - per * .5:
                    if x not in ex: ex[x] = len(uv); uv.append(uv[x] + [per, 0])
                    g[j] = ex[x]
        fu.append(np.array(g))
    return Piece(name, v, faces, fu, np.array(uv), W, tex, group, dens)
def cyl(q):
    a = np.stack([.5 + np.arctan2(q[:, 0], q[:, 2] - .2) / 6.283 * .9, .5 + q[:, 1] / 9], 1); arm = (np.abs(q[:, 0]) > 1.75) & (q[:, 1] > 0); a[arm] = np.stack([.5 + q[arm, 2] / 9 + np.sign(q[arm, 0]) * .2, .5 + (q[arm, 1] - np.abs(q[arm, 0])) / 13], 1); return a
def grid(nu, nv, closed):
    f = []; w = nu if closed else nu - 1; f = [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv - 1) for i in range(w)]; return f
def tube(name, rings, W, tex, group='body', tile=(1, 1), closed=True, dens=1., cloth=None, two=True):
    """rings: list of loops [[x, y, z] * n], top to bottom."""
    n = len(rings[0]); v = np.array(rings, float).reshape(-1, 3); nv = len(rings); m = n + 1 if closed else n; uv = np.array([[i / (m - 1) * tile[0], 1 - j / (nv - 1) * tile[1]] for j in range(nv) for i in range(m)]); f = grid(n, nv, closed); t = [(j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i) for j in range(nv - 1) for i in range(n if closed else n - 1)]; f = [q[::-1] for q in f]; t = [q[::-1] for q in t]; return Piece(name, v, f, t, uv, W, tex, group, dens, cloth=cloth, two=two)
def section(fig, y, n=48, off=.012, xmax=None):
    """Outline of the body at height y (metres, at rest), as n points going round from the front."""
    p = fig.v[:13380]; b = p[np.abs(p[:, 1] - y) < .022]; 
    if xmax: b = b[np.abs(b[:, 0]) < xmax]
    c = np.array([0, y, (b[:, 2].max() + b[:, 2].min()) / 2]); a = np.linspace(0, 2 * np.pi, n, endpoint=False); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); r = np.array([(b - c) @ q for q in d]).max(1); r = np.convolve(np.r_[r[-3:], r, r[:3]], np.ones(7) / 7, 'valid'); return c, d, r + off
def skirt(fig, name, tex, y0, y1, flare=.12, n=64, rows=22, off=.012, folds=9, tile=(6, 3), open_=0., sim=True, dens=1., over=None, gap=.008, ragged=0.):
    """Hangs from height y0 (share of the body's height) to y1. open_: gap at the front in radians."""
    H = fig.h; c, d, r = section(fig, y0 * H, n + 1 if open_ else n, off, .3 * H / 1.7); rings, W = [], []; a = np.linspace(open_ / 2, 2 * np.pi - open_ / 2, n) if open_ else np.linspace(0, 2 * np.pi, n, endpoint=False); aa = np.linspace(0, 2 * np.pi, len(r), endpoint=False); r = np.interp(a, aa, r, period=2 * np.pi); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1)
    for j in range(rows):
        t = j / (rows - 1); y = (y0 + (y1 - y0) * t * (1 + ragged * (np.sin(a * 5 + 1) + .7 * np.sin(a * 13) + .5 * np.sin(a * 23 + 2)))) * H; q = p_max(fig, np.mean(y), a, r, off) if t > 0 else r; r2 = np.maximum(r, q) + flare * t * H * (1 + .28 * np.sin(a * folds + .7) * t) * .5; rings.append(np.stack([d[:, 0] * r2, np.full(n, y), c[2] + d[:, 2] * r2], 1))
        k = np.clip((t - .08) * 1.15, 0, .9); l = 1 / (1 + np.exp(-np.sin(a) * 6)); w = np.zeros((n, len(IX))); w[:, IX['hips']] = 1 - k; w[:, IX['upperleg02.L']] = k * l; w[:, IX['upperleg02.R']] = k * (1 - l)
        kn = np.clip((t * (y0 - y1) - (y0 - .29)) / .12, 0, 1)
        for S in 'LR': x = w[:, IX['upperleg02.' + S]] * kn; w[:, IX['upperleg02.' + S]] -= x; w[:, IX['lowerleg01.' + S]] += x
        W.append(w)
    pin = np.concatenate([np.full(n, max(0, 1 - j / 2.)) for j in range(rows)]); return tube(name, rings, np.concatenate(W), tex, tile=tile, closed=not open_, cloth=dict(pin=pin, sim=sim, gap=gap), dens=dens)
def p_max(fig, y, a, r, off):
    try: c, d, q = section(fig, y, len(a), off, .3); return np.minimum(q, r * 1.35)
    except ValueError: return r
def cloak(fig, name, tex, y1=.06, hood=False, n=56, rows=34, flare=.2, tile=(5, 5), gap=1.1, dens=1.):
    """Lies on the shoulders and falls to y1 (share of height)."""
    H = fig.h; rig = fig.rig; nk = rig.J('neck01'); sh = rig.J('upperarm01.L'); wide = sh[0] + .055 * H / 1.7; a = np.linspace(gap / 2, 2 * np.pi - gap / 2, n); rings, W = [], []; top = nk[1] + .035 * H / 1.7; ysh = sh[1] + .035 * H / 1.7
    for j in range(rows):
        t = j / (rows - 1)
        if t < .2: k = t / .2; q = np.sin(k * np.pi / 2); rx, rz = .085 * H / 1.7 + (wide - .085 * H / 1.7) * q, .085 * H / 1.7 + .075 * H / 1.7 * q; y = top + (ysh - top) * k ** 2.2 
        else: k = (t - .2) / .8; g = flare * H * k * .5 * (1 + .25 * np.sin(a * 8)); rx, rz = wide + .01 + g, .165 * H / 1.7 + g; y = ysh + (y1 * H - ysh) * k
        rings.append(np.stack([np.sin(a) * rx, np.full(n, y), nk[2] + .015 + np.cos(a) * rz], 1)); w = np.zeros((n, len(IX))); s = np.abs(np.sin(a)) * min(1, t / .2) * .6; L = np.sin(a) > 0; w[:, IX['spine01']] = 1 - s; w[L, IX['clavicle.L']] = s[L]; w[~L, IX['clavicle.R']] = s[~L]
        if t >= .2: k = (t - .2) / .8; w *= max(0, 1 - k * 1.6); w[:, IX['spine03']] += np.minimum(1, k * 1.6) * (1 - max(0, k - .4)); w[:, IX['hips']] += np.minimum(1, k * 1.6) * max(0, k - .4)
        W.append(w)
    pin = np.concatenate([np.full(n, 1. if j / rows < .17 else max(0, .6 - (j / rows - .17) * 6)) for j in range(rows)]); return tube(name, rings, np.concatenate(W), tex, tile=tile, closed=False, cloth=dict(pin=pin, sim=True, gap=.045), dens=dens)
def hood(fig, name, tex, n=40, rows=18, big=1., tile=(3, 2), dens=1.):
    """Round the head, open at the face."""
    r = fig.rig; h = r.J('head'); top = fig.v[:13380][:, 1].max(); s = (top - h[1]); c = np.array([0, h[1] + s * .45, h[2] + s * .28]); rings, W = [], []
    for j in range(rows):
        t = j / (rows - 1); th = np.radians(48 + 132 * t) # from the face round to the back
        a = np.linspace(-2.55, 2.55, n); R = s * (.86 + .1 * np.sin(t * 3)) * big; ring = np.stack([np.sin(a) * np.sin(th) * R * .86, np.cos(a) * np.sin(th) * R * 1.05, np.cos(th) * R * 1.02 * np.ones(n)], 1) + c; low = np.clip((np.abs(a) - 1.75) / .8, 0, 1)[:, None]; ring = ring * (1 - low) + low * np.stack([np.sign(a) * s * (.5 - .28 * t) , np.full(n, h[1] - s * .5), h[2] + s * (.62 - 1.15 * t) * np.ones(n)], 1); rings.append(ring); w = np.zeros((n, len(IX))); w[:, IX['head']] = 1 - low[:, 0] * .8; w[:, IX['spine01']] = low[:, 0] * .8; W.append(w)
    p = tube(name, rings, np.concatenate(W), tex, tile=tile, closed=False, dens=dens); p.f = p.f[:, ::-1]; p.t = p.t[:, ::-1]; return p
def locks(fig, name, pick, sheet, n=300, length=.08, width=.018, flow=(0, -1, .15), lift=.25, curl=0., segs=4, seed=0, off=.002, group='hair', jitter=.13, taper=None, bone=None, vary=.35, morph=True, grav=.6, dens=1., density=None, coil=None):
    """Hair or beard: strips that start where pick(base positions) is true. length may be a function of the base position."""
    r = np.random.default_rng(seed); P = body.P0; F = body.FACES; ok = (F.max(1) < 13380); c = P[F].mean(1); m = np.where(ok & pick(c))[0]; q = fig.v[F[m]]; ar = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 3] - q[:, 0]), axis=1); ar = ar * (density(c[m]) if density else 1); pickf = r.choice(len(m), n, p=ar / ar.sum()); N = normals(fig.v, fig.tri); v, W, uv, fs, own, rn = [], [], [], [], [], []; S = fig.h / 1.7
    for i, k in enumerate(pickf):
        f = F[m[k]]; a, b = r.random(2); w4 = np.array([(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b]); p = w4 @ fig.v[f]; nn = rg.nz(w4 @ N[f]); bp = w4 @ P[f]; fl = np.asarray(flow(bp) if callable(flow) else flow, float); L = (length(bp) if callable(length) else length) * S * r.uniform(1 - vary, 1 + vary); d = rg.nz(rg.nz(fl - nn * np.dot(fl, nn)) + nn * lift + r.normal(0, jitter, 3)); side = rg.nz(np.cross(d, nn)); wd = (width * S) * r.uniform(.7, 1.3); own_v = f[int(np.argmax(w4))]; p = p + nn * off * S; ph = r.uniform(0, 6.28); var = r.integers(0, 4); wt = w4 @ fig.W[f]; cr = curl * r.uniform(.7, 1.3) * (1 if r.random() < .5 else -1); base = len(v)
        for j in range(segs + 1):
            t = j / segs; z = wd * (1 if taper is None else taper(t)); o = side * z * .5; pd = p if coil is None else p + (side * np.sin(ph + t * coil[1] * 6.283) + nn * (1 + np.cos(ph + t * coil[1] * 6.283))) * coil[0] * S * min(1, t * 3); v += [pd - o, pd + o]; W += [wt, wt]; uv += [[(var + .04) / 4, 1 - t], [(var + .96) / 4, 1 - t]]; own += [own_v, own_v]; rn += [nn, nn]
            if j: b0 = base + 2 * j; fs.append((b0 - 2, b0 - 1, b0 + 1, b0))
            d = rg.nz(d + (np.array([0, -1, 0]) * grav + fl * .15) / segs * 1.4); 
            if curl: ax = side; d = rg.rot(ax, cr * 1.3 / segs * 5) @ d; side = rg.nz(side + r.normal(0, .12, 3)); side = rg.nz(side - d * np.dot(side, d))
            p = p + d * L / segs; tr = fig.tree; dd, ii = tr.query(p); nm = N[ii]; g = np.dot(p - fig.v[ii], nm); 
            if g < off * S and dd < .06 * S: p = p + nm * (off * S - g)
    v = np.array(v); P2 = Piece(name, v, fs, fs, uv, np.array(W) if not bone else one(bone, len(v)), dict(col=sheet, rough=.62), group, dens, two=True)
    P2.rn = np.array(rn)
    if morph: own = np.array(own); P2.morph = {k: d[own] for k, d in fig.morphs.items()}
    return P2
def braid(fig, name, path, r0, tex, bone, group='body', turns=9, n=6, W=None, dens=1.):
    """A plait along a path of points."""
    path = np.array(path, float); t = np.linspace(0, 1, len(path)); T = np.linspace(0, 1, turns * 5); c = np.stack([np.interp(T, t, path[:, k]) for k in range(3)], 1); c = smooth_line(c); pieces = []
    V, F, U = [], [], []
    for s in range(3):
        rings = []; ph = s * 2.094
        for i, q in enumerate(c):
            d = rg.nz(c[min(i + 1, len(c) - 1)] - c[max(i - 1, 0)]); x = rg.nz(np.cross(d, [0, .2, 1.])); y = np.cross(d, x); w = T[i] * turns * 6.283 / 2 + ph; R = r0 * (1 - .45 * T[i]) * (1 if i < len(c) - 3 else .5); o = q + x * np.sin(w) * R * .62 + y * np.sin(2 * w) * R * .3; a = np.linspace(0, 6.283, n, endpoint=False); rings.append(o + (np.outer(np.cos(a), x) + np.outer(np.sin(a), y)) * R * .55)
        b = len(V) * 0 + sum(len(z) for z in V); V.append(np.array(rings).reshape(-1, 3)); F += [tuple(b + z for z in g) for g in grid(n, len(c), True)]; U.append(np.array([[i / n * .24 + s * .25 + .02, 1 - j / len(c)] for j in range(len(c)) for i in range(n)]))
    v = np.vstack(V); return Piece(name, v, F, F, np.vstack(U), one(bone, len(v)) if W is None else W(v), tex, group, dens)
def smooth_line(c):
    for _ in range(3): c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4
    return c
# --- things in the hand and round the body. Built round their own origin and put in place by the figure.
def flat(c, rough=.5, metal=0., n=32, kind=None, seed=0):
    if kind: im, nm, r = fabric_cached(kind, c, seed); return dict(col=im, nrm=nm, rough=r if rough is None else rough, metal=metal)
    im = np.empty((n, n, 3), np.uint8); im[:] = (paint.col(c) * 255).astype(np.uint8); return dict(col=im, rough=rough, metal=metal)
def fabric_cached(kind, c, seed): return paint.fabric(kind, c, 512, seed=seed)
def wood(c='#6b4526', seed=0, rough=.5, n=512, gloss=0):
    g = paint.noise(n, 60, seed, 3, (.05, 1)) * .6 + paint.noise(n, 7, seed + 1, 4, (.2, 1)) * .4; k = .55 + g * .9; return dict(col=(np.clip(paint.col(c) * k[..., None], 0, 1) * 255).astype(np.uint8), nrm=paint.bump(g, 1.2), rough=rough, metal=0.)
def metal(c='#9a958c', rough=.35, seed=0, n=512, dents=.3):
    g = paint.noise(n, 30, seed, 4); k = .75 + g * .5; return dict(col=(np.clip(paint.col(c) * k[..., None], 0, 1) * 255).astype(np.uint8), nrm=paint.bump(paint.noise(n, 9, seed + 3, 3), 6 * dents), rough=np.clip(rough + (g - .5) * .5, .08, 1), metal=1.)
class Prop:
    """Collects simple solids: lathe, box, rod. .pieces() turns them into Pieces on one bone."""
    def __init__(s): s.items = []
    def lathe(s, prof, tex, n=28, at=(0, 0, 0), R=None, group='body', arc=6.2832, tile=(1, 1)):
        a = np.linspace(0, arc, n + 1); rings = [np.stack([np.sin(a) * r, np.full(n + 1, y), np.cos(a) * r], 1) for r, y in prof]; v = np.array(rings).reshape(-1, 3); m = n + 1; f = [(j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i) for j in range(len(prof) - 1) for i in range(n)]; L = np.r_[0, np.cumsum([np.hypot(prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]) for k in range(len(prof) - 1)])]; L = L / max(L[-1], 1e-9); uv = np.array([[i / n * tile[0], L[j] * tile[1]] for j in range(len(prof)) for i in range(m)]); s.items.append(s.place(v, f, uv, tex, at, R, group)); return s
    def place(s, v, f, uv, tex, at, R, group): v = v if R is None else v @ np.asarray(R).T; return [v + np.asarray(at, float), f, uv, tex, group]
    def box(s, size, tex, at=(0, 0, 0), R=None, group='body', r=.0):
        x, y, z = np.array(size) / 2; v, f, uv = [], [], []
        for ax, u, w, sg in ((0, 2, 1, 1), (0, 2, 1, -1), (1, 0, 2, 1), (1, 0, 2, -1), (2, 0, 1, 1), (2, 0, 1, -1)):
            h = [x, y, z]; b = len(v)
            for a1, a2 in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = [0, 0, 0]; p[ax] = sg * h[ax]; p[u] = a1 * h[u]; p[w] = a2 * h[w]; v.append(p); uv.append([(a1 + 1) / 2, (a2 + 1) / 2])
            q = np.array(v[b:]); g = np.cross(q[1] - q[0], q[2] - q[0])[ax] * sg; f.append((b, b + 1, b + 2, b + 3) if g > 0 else (b + 3, b + 2, b + 1, b))
        s.items.append(s.place(np.array(v), f, np.array(uv), tex, at, R, group)); return s
    def rod(s, pts, r, tex, n=10, group='body', tile=(1, 1), caps=True):
        pts = np.array(pts, float); r = np.broadcast_to(np.asarray(r, float), (len(pts),)); rings = []; x = None
        for i, q in enumerate(pts):
            d = rg.nz(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]); x = rg.nz(np.cross(d, [.13, .2, 1.])) if x is None else rg.nz(x - d * np.dot(x, d)); y = np.cross(d, x); a = np.linspace(0, 6.2832, n + 1); rings.append(q + (np.outer(np.cos(a), x) + np.outer(np.sin(a), y)) * r[i])
        if caps: rings = [np.repeat(pts[:1], n + 1, 0)] + rings + [np.repeat(pts[-1:], n + 1, 0)]
        m = n + 1; v = np.array(rings).reshape(-1, 3); k = len(rings); f = [((j + 1) * m + i, (j + 1) * m + i + 1, j * m + i + 1, j * m + i)[::-1] for j in range(k - 1) for i in range(n)]; uv = np.array([[i / n * tile[0], j / (k - 1) * tile[1]] for j in range(k) for i in range(m)]); s.items.append([v, f, uv, tex, group]); return s
    def plate(s, outline, thick, tex, at=(0, 0, 0), R=None, group='body', bulge=0.):
        """A flat shape, outline in x, y, with thickness in z."""
        o = np.array(outline, float); n = len(o); c = o.mean(0); lo, hi = o.min(0), o.max(0); v, uv = [], []
        for z in (1, -1):
            for q, k in [(o, 1.), (c + (o - c) * .55, 1.)]: v += [[p[0], p[1], z * (thick / 2 + (bulge if q is not o else 0))] for p in q]; uv += [((p - lo) / (hi - lo)).tolist() for p in q]
            v.append([c[0], c[1], z * (thick / 2 + bulge * 1.2)]); uv.append(((c - lo) / (hi - lo)).tolist())
        m = 2 * n + 1; f = []
        for i in range(n): j = (i + 1) % n; f += [(i, j, n + j, n + i), (n + i, n + j, 2 * n), (m + j, m + i, m + n + i, m + n + j), (m + n + j, m + n + i, m + 2 * n), (j, i, m + i, m + j)]
        area = np.sum(o[:, 0] * np.roll(o[:, 1], -1) - np.roll(o[:, 0], -1) * o[:, 1]); f = f if area > 0 else [q[::-1] for q in f]; s.items.append(s.place(np.array(v), f, np.array(uv), tex, at, R, group)); return s
    def pieces(s, name, bone, R=np.eye(3), at=(0, 0, 0), scale=1., W=None):
        out = []
        for i, (v, f, uv, tex, g) in enumerate(s.items): q = v * scale @ np.asarray(R).T + np.asarray(at, float); out.append(Piece(f'{name}{i}', q, f, f, uv, one(bone, len(q)) if W is None else W(q), tex, g, dens=tex.get('dens', .5)))
        return out

_thin = {}
def thinned(key, v, faces, fuv, ratio):
    """Fewer triangles, using only vertices that were already there, so weights and shape keys still fit. Blender picks which."""
    if key not in _thin:
        import bpy, look; bpy.ops.wm.read_factory_settings(use_empty=True); f = [(q[0], q[k], q[k + 1]) for q in faces for k in range(1, len(q) - 1)]; t = [(q[0], q[k], q[k + 1]) for q in fuv for k in range(1, len(q) - 1)]; o = look.mesh('m', v, f, yup=False); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True; me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); co = np.array([x.co[:] for x in me.vertices]); near = cKDTree(v).query(co)[1]; ff = np.array([near[list(p.vertices)] for p in me.polygons]); ff = ff[(ff[:, 0] != ff[:, 1]) & (ff[:, 1] != ff[:, 2]) & (ff[:, 0] != ff[:, 2])]; uvi = np.zeros(len(v), int)
        for a, b in zip(f, t):
            for x, y in zip(a, b): uvi[x] = y
        _thin[key] = (list(ff), list(uvi[ff]))
    return _thin[key]
