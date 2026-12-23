"""Two ruined pergolas, overgrown: python pergolas.py timber|temple

timber: a weathered oak walk on stone feet, one rafter fallen, 2.7 m wide, 5.2 m long.
temple: a ring of stone columns under a rusted iron dome, one column broken off, 4.6 m across.
"""
import sys, json, numpy as np, bpy, kit, climbers
from PIL import Image

name = sys.argv[1]; test = '--test' in sys.argv
PH = 'Modelled for Newent in 3D. Textures and leaves from Poly Haven (CC0).'


def pic(tex, kind, size):
    import os
    f = [x for x in os.listdir(f'{kit.TEX}/{tex}/2k') if f'_{kind}_' in x][0]; return np.asarray(Image.open(f'{kit.TEX}/{tex}/2k/{f}').convert('RGB').resize((size, size), Image.LANCZOS))


def orm(tex, size):
    r = pic(tex, 'rough', size)[..., 0]; return np.stack([np.full_like(r, 255), r, np.zeros_like(r)], -1)


class Part:
    """Collects pieces that share a material."""
    def __init__(s): s.a = [[], [], [], [], []]; s.k = 0
    def add(s, v, n, uv, f, c):
        for l, x in zip(s.a, (v, n, uv, np.asarray(f) + s.k, c)): l.append(x)
        s.k += len(v)
    def prim(s, m): v, n, uv, f, c = (np.concatenate(x) for x in s.a); return v, n, uv, None, c, f, m


def shade(v, rng, base=1.):
    """Colour laid over a texture: green and dark near the ground, damp blotches, moss on what faces up."""
    d = kit.noise(v, .5, 5, 3); low = np.clip(1 - v[:, 2] / .7, 0, 1); c = np.ones((len(v), 3)) * base * (.82 + .22 * d[:, None]); g = np.clip(low * .8 + np.clip(d - .1, 0, 1) * .5, 0, 1)[:, None]
    return np.c_[(c * (1 - g) + c * g * np.array([.62, .74, .42])).clip(0, 1), np.ones(len(v))]


def beam(a, b, w, h, rng, up=(0, 0, 1), n=10, tail=0., bev=.12, bend=0., broken=False):
    """A sawn timber from a to b. `tail` cuts a curve under each end."""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); t = (b - a) / L; up = np.array(up, float); s = np.cross(t, up); s /= np.linalg.norm(s); u = np.cross(s, t)
    q = min(w, h) * bev; ring = np.array([(-w / 2 + q, -h / 2), (w / 2 - q, -h / 2), (w / 2, -h / 2 + q), (w / 2, h / 2 - q), (w / 2 - q, h / 2), (-w / 2 + q, h / 2), (-w / 2, h / 2 - q), (-w / 2, -h / 2 + q)]); rn = np.array([(0, -1), (0, -1), (1, 0), (1, 0), (0, 1), (0, 1), (-1, 0), (-1, 0)], float); m = 8
    x = np.linspace(0, 1, n + 1)
    if tail: e = tail / L; x = np.unique(np.r_[0, e * np.array([.25, .5, .75, 1.]), np.linspace(e, 1 - e, n), 1 - e * np.array([1., .75, .5, .25]), 1])
    P = np.zeros((len(x), m + 1, 3)); N = np.zeros_like(P); U = np.zeros((len(x), m + 1, 2)); per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[ring, ring[:1]], axis=0), axis=1))]; ou, ov = rng.uniform(0, 1, 2)
    for i, xx in enumerate(x):
        r = ring[np.r_[0:m, 0]].copy(); k = rn[np.r_[0:m, 0]]
        if tail:
            d = min(xx, 1 - xx) * L / tail
            if d < 1: r[:, 1] = np.where(r[:, 1] < 0, r[:, 1] * (.15 + .85 * np.sqrt(max(0, 1 - (1 - d) ** 2))) , r[:, 1])
        wob = rng.normal(0, .0025, 2); sag = -bend * 4 * xx * (1 - xx)
        P[i] = a + t * L * xx + (r[:, :1] + wob[0]) * s + (r[:, 1:] + wob[1] + sag) * u; N[i] = k[:, :1] * s + k[:, 1:] * u; U[i] = np.c_[per * 1.1 + ou, np.full(m + 1, xx * L * .8 + ov)]
    if broken: P[-1] += rng.uniform(-.14, .02, (m + 1, 1)) * t
    i = np.arange(len(x) * (m + 1)).reshape(len(x), -1); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); F = [q[:, [0, 2, 1]], q[:, [0, 3, 2]]]; V, Nn, Uu = [P.reshape(-1, 3)], [N.reshape(-1, 3)], [U.reshape(-1, 2)]; k = i.size
    for end, sg in ((0, -1), (-1, 1)):
        V.append(P[end][:m]); Nn.append(np.tile(t * sg, (m, 1))); Uu.append(ring * 1.5 + ou); tri = np.array([(0, j, j + 1) for j in range(1, m - 1)]) + k; F.append(tri[:, [0, 2, 1]] if sg > 0 else tri); k += m
    v, f = np.concatenate(V), np.concatenate(F); nn = np.concatenate(Nn)
    # turn every triangle to face the way its normals say
    c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); bad = (c * nn[f].mean(1)).sum(1) < 0; f[bad] = f[bad][:, [0, 2, 1]]; return v, nn, np.concatenate(Uu), f


def climb(posts, top, rng, n):
    """Paths for stems: wind up a post, then wander across the roof points `top`."""
    out = []
    for i in range(n):
        x, y, r = posts[rng.integers(len(posts))]; a = rng.uniform(0, 7); turns = rng.uniform(.8, 2.2) * rng.choice([-1, 1]); h = top[0][2]; pts = []
        for z in np.linspace(0, h, 9): k = r * rng.uniform(1., 1.3); w = a + turns * 2 * np.pi * z / h; pts.append([x + k * np.cos(w), y + k * np.sin(w), z])
        p = np.array(pts[-1]); d = np.array(top); d = d[np.argsort(np.linalg.norm(d - p, axis=1) + rng.uniform(0, .9, len(d)))][:rng.integers(3, 7)]; pts += [q + rng.normal(0, .05, 3) for q in d]; out.append(climbers.smooth(pts, 46))
    return out


def green(g, stems, rng, count, size, sides, tex, fallen=()):
    bark = Part()
    for s in stems:
        r = np.linspace(.024, .005, len(s)) * rng.uniform(.6, 1.15); s2 = s[::1 if sides > 4 else 3]; r = r[::1 if sides > 4 else 3]; v, n, uv, f = climbers.tube(s2, r, sides); bark.add(v, n, uv, f, np.tile([.8, .78, .7, 1.], (len(v), 1)))
    g.mesh('stems', [bark.prim(g.material('bark', pic('bark_willow', 'diff', tex // 2), pic('bark_willow', 'nor_gl', tex // 2), pbr=dict(metallicFactor=0., roughnessFactor=.95)))])
    hang = [s[8:] for s in stems] + [s[18:] for s in stems] + list(fallen); im, nm = climbers.leaf_picture(tex); V, N, U, F, C = climbers.leaves(rng, hang, count, size, climbers.leaf_kinds(6 if sides > 4 else 4))
    g.mesh('leaves', [(V, N, U, None, C, F, g.material('leaves', im, nm, doubleSided=True, pbr=dict(metallicFactor=0., roughnessFactor=.62)))])


def timber(suffix):
    far = bool(suffix); rng = np.random.default_rng(12); W, L, H = 2.3, 4.5, 2.34; g = kit.Glb(); T = 512 if far else 2048; seg = 2 if far else 9
    wood, stone = Part(), Part(); posts = []; solids = []
    def put(*a, **k): v, n, u, f = beam(*a, rng, n=k.pop('n', seg), **k); wood.add(v, n, u, f, shade(v, rng, .92))
    for ix in (-1, 1):
        for iy in range(4):
            x, y = ix * W / 2, (iy / 3 - .5) * L; lean = rng.normal(0, .012, 2); posts.append((x, y, .10)); solids.append([round(x, 2), round(-y, 2), .2])
            if not far:
                v, f = kit.plinth(.36, .36, .30, .02, seed=iy + ix * 5 + 20, panel=False); v, f = kit.thin(v, f, 420); n = kit.normals(v, f); a = np.abs(n); uv = np.where((a[:, 2] > .6)[:, None], v[:, :2], np.where((a[:, 0] > a[:, 1])[:, None], v[:, 1:], v[:, [0, 2]])) * 1.4 + iy * .3; v = v + [x, y, 0]
            else: v, n, uv, f = beam((x, y, -kit.FOOTING), (x, y, .28), .33, .33, rng, up=(0, 1, 0), n=1)
            stone.add(v, n, uv, f, shade(v, rng, .85) * [.52, .60, .76, 1.]); put((x, y, .27), (x + lean[0], y + lean[1], H), .15, .15, up=(0, 1, 0))
            if not far:
                for d in (-1, 1):
                    if 0 <= iy + d < 4:   # curved braces up to the long beam
                        p = [np.array([x, y + d * (.05 + .42 * np.sin(q)), H - .47 + .45 * (1 - np.cos(q))]) for q in np.linspace(0, np.pi / 2, 5)]
                        for i in range(4): put(p[i], p[i + 1] + (p[i + 1] - p[i]) * .06, .055, .075, up=(0, -d, 1), n=1)
        for off in (-.062, .062): put((ix * W / 2 + ix * off * 1.5, -L / 2 - .36, H - .06), (ix * W / 2 + ix * off * 1.5, L / 2 + .36, H - .06), .05, .19, tail=.22, bend=.012)
    top = []; ys = np.linspace(-L / 2 - .2, L / 2 + .2, 11)
    for i, y in enumerate(ys):
        top += [np.array([x, y, H + .17]) for x in np.linspace(-W / 2 - .2, W / 2 + .2, 6)]
        if i == 7: put((-W / 2 - .25, y, H + .10), (W * .12, y + .05, H - .52), .06, .15, tail=.18, broken=True); continue     # snapped, hanging by one end
        if i == 3: put((-W / 2 - .15, y - .3, .065), (W / 2 - .55, y + .5, .105), .06, .15, tail=.2, up=(0, .75, .7)); continue            # fallen to the ground
        put((-W / 2 - .38, y + rng.normal(0, .012), H + .105), (W / 2 + .38, y + rng.normal(0, .02), H + .105 + rng.normal(0, .008)), .06, .16, tail=.24, bend=rng.uniform(0, .02))
    for x in np.linspace(-W / 2 + .1, W / 2 - .1, 6): put((x + rng.normal(0, .02), -L / 2 - .42, H + .205), (x + rng.normal(0, .05), L / 2 + rng.choice([.42, -.3, .2]), H + .205), .045, .038, n=2 if far else 6, bend=.01, bev=.05)
    if not far:   # a broken trellis between two posts
        y0, y1 = -L / 2 + .08, -L / 6 - .08
        for q in np.linspace(.42, 1.75, 8): put((-W / 2, y0, q), (-W / 2, y1 - (rng.random() < .3) * rng.uniform(.3, .8), q + rng.normal(0, .015)), .014, .036, n=2, up=(0, 0, 1))
        for q in np.linspace(y0 + .1, y1 - .1, 7): put((-W / 2 + .016, q, .35), (-W / 2 + .016, q + rng.normal(0, .02), 1.85 - (rng.random() < .3) * .7), .036, .014, n=2, up=(1, 0, 0))
    k = T if far else 1024; mw = g.material('weathered oak', pic('rough_wood', 'diff', T), pic('rough_wood', 'nor_gl', T), orm('rough_wood', T), ao=False); ms = g.material('stone', pic('worn_rock_natural_01', 'diff', k), pic('worn_rock_natural_01', 'nor_gl', k), orm('worn_rock_natural_01', k), ao=False)
    g.mesh('pergola-timber', [wood.prim(mw), stone.prim(ms)], dict(height=2.6, solid=dict(shape='posts', radius=.18, height=2.6, at=[[a, b] for a, b, _ in solids])))
    green(g, climb(posts, top, rng, 6 if far else 18), rng, 220 if far else 1900, .20 if far else .125, 3 if far else 5, 256 if far else 1024); g.save(f'{kit.OUT}/pergola-timber{suffix}.glb', PH)


def column():
    """One fluted column with a leafless Roman capital, 2.35 m tall."""
    from baths import turn
    base = kit.plinth(.40, .40, .10, .005, seed=31, panel=False); cap = kit.plinth(.36, .36, .07, .005, seed=33, panel=False)[0:2]; cv = cap[0] * [1, 1, -1] + [0, 0, 2.35]; cf = cap[1][:, [0, 2, 1]]
    prof = [(.19, .095), (.195, .115), (.19, .145), (.172, .155), (.165, .17), (.172, .185), (.18, .20), (.172, .215), (.150, .225), (.143, .26), (.143, .9), (.138, 1.5), (.124, 2.14), (.13, 2.15), (.138, 2.16), (.13, 2.175), (.122, 2.185), (.124, 2.215), (.15, 2.235), (.172, 2.265), (.172, 2.285), (.004, 2.29)]
    def flute(R, Z, A, S): m = np.clip(np.minimum(Z - .30, 2.10 - Z) / .05, 0, 1); return R - m * .0125 * np.abs(np.sin(10 * A)) ** .55, Z
    return kit.join(kit.worn(*turn(prof, .005, flute, 640), .0022, .16, .022, 35), base, (cv, cf))


def block(a0, a1, r0, r1, z0, z1, step, seed, open_ends=True):
    """A curved stone with a moulded outer face, from angle a0 to a1."""
    p = kit.resample([(r0, z0), (r1 - .03, z0), (r1 - .03, z0 + (z1 - z0) * .45), (r1 - .015, z0 + (z1 - z0) * .5), (r1 - .015, z0 + (z1 - z0) * .72), (r1 + .03, z0 + (z1 - z0) * .82), (r1 + .035, z1), (r0, z1), (r0, z0)], step)[:-1]; n = max(3, int((a1 - a0) * r1 / step)); a = np.linspace(a0, a1, n)
    P = np.stack([p[None, :, 0] * np.cos(a)[:, None], p[None, :, 0] * np.sin(a)[:, None], np.repeat(p[None, :, 1], n, 0)], -1); v, f = kit.grid(P); v, f = v, f
    c = v.mean(0); vol = np.einsum('ij,ij->', v[f[:, 0]] - c, np.cross(v[f[:, 1]] - c, v[f[:, 2]] - c)); return kit.worn(v, f if vol > 0 else f[:, [0, 2, 1]], .003, .2, .03, seed)


def cut_off(cols, f, n, d, rng, size=.03):
    """Keeps the part of a mesh where p . n < d and closes it with a rough broken face. cols: [points, normals, uv, tangents]."""
    n = np.array(n, float) / np.linalg.norm(n); h = cols[0] @ n - d; A = np.concatenate(cols, 1); out, tris, k = [], [], 0; edge = []
    whole = (h[f] < 0).all(1); out.append(A); tris.append(f[whole]); k = len(A)
    for t in f[(h[f] < 0).any(1) & ~whole]:
        poly, on = [], []
        for i in range(3):
            a, b = t[i], t[(i + 1) % 3]
            if h[a] < 0: poly.append(A[a])
            if (h[a] < 0) != (h[b] < 0): q = h[a] / (h[a] - h[b]); poly.append(A[a] + (A[b] - A[a]) * q); on.append(poly[-1])
        out.append(np.array(poly)); tris.append(np.array([[0, i, i + 1] for i in range(1, len(poly) - 1)]) + k); k += len(poly); edge += on
    e = np.array(edge); c = e[:, :3].mean(0); u = np.cross(n, [.3, .8, .1]); u /= np.linalg.norm(u); w = np.cross(n, u); q = e[:, :3] - c; ang = np.arctan2(q @ w, q @ u); e = e[np.argsort(ang)][::2]; m = len(e); rings = []
    for s_, amp in ((1., 0), (.72, 1.), (.4, 1.2), (.02, .6)):
        r_ = e.copy(); r_[:, :3] = c + (e[:, :3] - c) * s_ + n * (np.interp(np.linspace(0, 1, m), np.linspace(0, 1, 9), np.r_[(z := rng.normal(0, size, 8)), z[:1]]) * amp)[:, None]; r_[:, 3:6] = n; r_[:, 6:8] = e[:1, 6:8] + (e[:, :2] - c[:2]) * s_ * .1; rings.append(r_)
    out.append(np.concatenate(rings)); i = np.arange(4 * m).reshape(4, m); j = np.roll(i, -1, 1); g = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); tris.append(np.concatenate([g[:, [0, 1, 2]], g[:, [0, 2, 3]]]) + k); A = np.concatenate(out); f = np.concatenate(tris)
    used, inv = np.unique(f, return_inverse=True); A = A[used]; return [A[:, :3], A[:, 3:6], A[:, 6:8], A[:, 8:12]], inv.reshape(-1, 3)


def temple(levels):
    n = 8; R = 1.95; ang = np.arange(n) * 2 * np.pi / n + np.pi / n; broken = 6; kit.fresh(); rng = np.random.default_rng(8); Zf = .30
    cv, cf = column(); mc = kit.stone('stone', 2.6, .06, .65, 1., .75, 3, (.56, .53, .46)); hc = kit.mesh('column high', cv, cf)
    # floor: two round steps of worn slabs; ring: curved blocks, two of them down
    fl = [(2.45, -kit.FOOTING), (2.45, .13), (2.43, .145), (2.27, .15), (2.27, .28), (2.25, .30), (.004, .30)]; p = kit.resample(fl, .012); a = np.linspace(0, 2 * np.pi, 1300, endpoint=False); rr, aa = np.meshgrid(p[:, 0], a, indexing='ij'); zz = np.repeat(p[:, 1][:, None], 1300, 1); ringid = np.digitize(rr, [.45, 1.05, 1.65]); cnt = np.array([1, 7, 12, 18])[ringid]; joint = np.minimum(np.abs(rr - np.array([.45, 1.05, 1.65])[:, None, None]).min(0), np.where(ringid > 0, np.abs(((aa * cnt / (2 * np.pi) + ringid * .37) % 1) - .5) * 0 + np.minimum((aa * cnt / (2 * np.pi) + ringid * .37) % 1, 1 - (aa * cnt / (2 * np.pi) + ringid * .37) % 1) * 2 * np.pi / cnt * rr, 9)); slab = np.floor(aa * cnt / (2 * np.pi) + ringid * .37) + ringid * 50; zz = zz - .02 * np.exp(-(joint / .011) ** 2) * (zz > .29) + (zz > .29) * .008 * np.sin(slab * 12.9)
    floor = kit.worn(*kit.grid(np.stack([rr * np.cos(aa), rr * np.sin(aa), zz], -1)), .004, .3, .03, 41); top = Zf + 2.35; parts = [floor]; s = 2 * np.pi / n
    for i in range(n):
        if i in (broken - 1, broken): continue
        parts.append(block(ang[i] + .006, ang[i] + s - .006, R - .17, R + .17, top - .005, top + .27, .011, 50 + i))
    def lay(q, tilt, yaw, at): t, y = tilt, yaw; A = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]); B = np.array([[np.cos(y), -np.sin(y), 0], [np.sin(y), np.cos(y), 0], [0, 0, 1]]); w = (q[0] - q[0].mean(0)) @ (B @ A).T; w[:, 2] -= w[:, 2].min(); return w + at, q[1]
    fall = ang[broken]; parts.append(lay(block(0, s * .8, R - .17, R + .17, 0, .27, .011, 61), .07, fall + .8, [3.25 * np.cos(fall + .62), 3.25 * np.sin(fall + .62), -.07]))
    bv, bf = kit.join(*parts); hb = kit.mesh('ring high', bv, bf); mb = kit.stone('stone', 2.9, .08, .8, .9, .8, 5, (.56, .53, .46))
    for suffix, sizec, sizeb, tc, tb in levels:
        far = bool(suffix); g = kit.Glb(); prims = []; packs = []
        for hi, v, f, m, tris, size, cage in ((hc, cv, cf, mc, tc, sizec, .012), (hb, bv, bf, mb, tb, sizeb, .02)):
            a, b = kit.thin(v, f, tris); vm, idx, uv, use = kit.unwrap(a, b, size); lo = kit.mesh('low', a, vm[idx], uv, idx.ravel()); pics = kit.bake(hi, lo, size, m, cage); o = np.stack([pics['AO'][..., 0], pics['ROUGHNESS'][..., 0], np.zeros((size, size), np.uint8)], -1); packs.append((kit.corners(lo), g.material(['columns', 'stone'][hi is hb], pics['DIFFUSE'], pics['NORMAL'], o))); bpy.data.objects.remove(lo)
        (v, nn, u, t, f), m = packs[0]; V, N, U, TT, F = [], [], [], [], []; k = 0
        def place(v, nn, t, M, at):
            nonlocal k; V.append(v @ M.T + at); N.append(nn @ M.T); TT.append(np.c_[t[:, :3] @ M.T, t[:, 3]]); U.append(u); return
        rot = lambda q: np.array([[np.cos(q), -np.sin(q), 0], [np.sin(q), np.cos(q), 0], [0, 0, 1]])
        for i in range(n):
            at = np.array([R * np.cos(ang[i]), R * np.sin(ang[i]), Zf - .003]); M = rot(ang[i] + np.pi / 2 * i)
            if i != broken: place(v, nn, t, M, at); F.append(f + k); k += len(v); continue
            for nn_, d, B, off in (([.22, .1, 1], .92, M, at), ([-.22, -.1, -1], -.98, rot(fall - .35) @ np.array([[0., 0, 1], [0, 1, 0], [-1, 0, 0]]), np.array([(R - .25) * np.cos(fall) + .1, (R - .25) * np.sin(fall) - .35, .165]))):
                (a, b, c, e), ff = cut_off([v, nn, u, t], f, nn_, d / np.linalg.norm(nn_), rng); V.append(a @ B.T + off); N.append(b @ B.T); U.append(c); TT.append(np.c_[e[:, :3] @ B.T, np.sign(e[:, 3:]) + (e[:, 3:] == 0)]); F.append(ff + k); k += len(a)
        (bv2, bn, bu, bt, bi), bm = packs[1]; col = (np.concatenate(V), np.concatenate(N), np.concatenate(U), np.concatenate(TT), None, np.concatenate(F), m)
        used, inv = np.unique(col[5], return_inverse=True); col = tuple(x[used] if x is not None else None for x in col[:4]) + (None, inv.reshape(-1, 3), m)
        if far: col = col[:3] + (None,) + col[4:]; bt = None
        g.mesh('pergola-temple', [col, (bv2, bn, bu, bt, None, bi, bm)], dict(height=4.0, solid=dict(shape='posts', radius=.21, height=2.9, at=[[round(float(R * np.cos(q)), 2), round(float(-R * np.sin(q)), 2)] for q in ang]), fallen=dict(shape='posts', radius=.3, height=.35, at=[[round(float(x), 2), round(float(-y), 2)] for x, y in [((R - .25) * np.cos(fall) + .1 + q * np.cos(fall - .35), (R - .25) * np.sin(fall) - .35 + q * np.sin(fall - .35)) for q in (1.15, 1.6, 2.1)] + [(3.25 * np.cos(fall + .62) + q * np.cos(fall + .8 + np.pi / 2 + .3), 3.25 * np.sin(fall + .62) + q * np.sin(fall + .8 + np.pi / 2 + .3)) for q in (-.4, .4)]]), floor=dict(shape='steps', radii=[2.45, 2.27], heights=[.15, .30])))
        # rusted iron dome
        iron = Part(); sd = 3 if far else 6; Zt = top + .26; dome = lambda q, t: np.array([R * np.cos(t) * np.cos(q), R * np.cos(t) * np.sin(q), Zt + 1.0 * np.sin(t) ** .9]); roof = []
        def rod(p, r): v, nn, u, f = climbers.tube(p, r, sd); iron.add(v, nn, u, f, np.tile([1., 1., 1., 1.], (len(v), 1)))
        for i in range(16):
            q = i * np.pi / 8 + np.pi / 8; end = np.pi / 2 - .05
            if i in (11, 12): lo_, hi_ = (.45, end)
            else: lo_, hi_ = 0, end
            w = np.linspace(lo_, hi_, 5 if far else 13); path = np.array([dome(q, t) for t in w])
            if i == 12: path[:4] += np.array([[0, 0, -.30], [0, 0, -.16], [0, 0, -.06], [0, 0, 0]]) if not far else 0
            rod(path, .013 if i % 2 else .017); roof += [dome(q, t) for t in (.15, .5, .9, 1.2)]
        for t in (.42, .82, 1.18): rod(np.array([dome(q, t) for q in np.linspace(0, 2 * np.pi, 13 if far else 41)]), .011)
        rod([[0, 0, Zt + .92], [0, 0, Zt + 1.05], [0, 0, Zt + 1.12], [0, 0, Zt + 1.17], [0, 0, Zt + 1.24], [0, 0, Zt + 1.45]], np.array([.05, .025, .055, .055, .02, .002]))
        g.mesh('dome', [iron.prim(g.material('rusted iron', pbr=dict(baseColorFactor=[.115, .058, .033, 1], metallicFactor=.35, roughnessFactor=.86)))])
        rng2 = np.random.default_rng(5); posts = [(R * np.cos(q), R * np.sin(q), .17) for i, q in enumerate(ang) if i != broken]; low = [np.array([(R + .1) * np.cos(q), (R + .1) * np.sin(q), top + .2]) for q in ang if abs(q - fall) > 1.]; green(g, climb(posts, low + [r for r in roof if r[2] < Zt + .95], rng2, 4 if far else 10), rng2, 160 if far else 1400, .20 if far else .125, 3 if far else 5, 256 if far else 1024); g.save(f'{kit.OUT}/pergola-temple{suffix}.glb', PH)


if name == 'timber':
    for s in ([''] if test else ['', '-far']): timber(s)
else: temple([('', 1024, 1024, 900, 5600)] if test else [('', 1024, 2048, 900, 5600), ('-far', 256, 512, 120, 700)])
