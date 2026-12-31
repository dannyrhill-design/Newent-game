"""Sculpts the Forsaken at full detail, part by part, into work/<part>.npz (points, triangles, colour, roughness, glow).

python sculpt.py body|head|robe|mantle|bone   (the head needs about a minute, the others less)
"""
import sys, functools
from shape import *

F = person(); J = F.rig.J; V0, T0 = F.v[:N], T
SKIN, PALE, CHAR, BLOOD = [np.array(c, np.float32) for c in ((.098, .086, .082), (.27, .24, .21), (.020, .017, .017), (.085, .010, .008))]
VOID = np.array([0, 1.395, .115]) # the hole where his heart was
EYE = np.array([.0335, 1.868, .128]); 
S = np.array([-1, 1, 1])

def save(part, v, f, col, rough, glow=None):
    col = np.clip(col, 0, 1).astype(np.float32); np.savez(f'{WORK}/{part}.npz', v=v.astype(np.float32), f=f.astype(np.int32), col=col, rough=np.clip(rough, .05, 1).astype(np.float32), glow=np.zeros(len(v), np.float32) if glow is None else glow.astype(np.float32)); print(part, len(v), len(f), v.min(0).round(3), v.max(0).round(3), flush=True)

def cracks(v, size, seed, wide=.10, warp=.35):
    """Dried-clay cracks: 1 in the crack, 0 elsewhere."""
    p = v / size; p = p + warp * (np.stack([noise(p, 1.3, seed + k, 2) for k in range(3)], 1) - .5) * 2; r = np.random.default_rng(seed); lo, hi = p.min(0) - 1.5, p.max(0) + 1.5; g = np.stack(np.meshgrid(*[np.arange(a, b) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3); g = g + r.uniform(-.45, .45, g.shape); d = cKDTree(g).query(p, k=2, workers=4)[0]; return smooth(wide, wide * .25, d[:, 1] - d[:, 0]).astype(np.float32)

def body():
    v, f = V0.copy(), T0; base = v.copy()
    # muscles and bones stand out: everything is pushed away from its smoothed self
    v = v + (v - even(v, f, 14, 1.)) * 1.0; m = (np.abs(v[:, 0]) < .075) & (v[:, 1] > .88) & (v[:, 1] < 1.10) & (v[:, 2] > .02); v[m, 2] = np.minimum(v[m, 2], .072 - 3 * v[m, 0] ** 2); v, f = divide(v, f); v, f = divide(v, f)
    h = .0024; c = Mould((0, -.02, -.22), (.72, 1.80, .53), h); c.solid(v, f, .004)
    # the head is a piece of its own, so the skull is cut away here above the throat
    chest = lambda x, y, z: np.array([x, y, z])
    for i, y in enumerate(np.linspace(1.50, 1.20, 7)): # ribs, sweeping down and round from the spine
        w = np.interp(y, [1.18, 1.32, 1.52], [.118, .150, .135]); q = curve([(.022 + .012 * i, y - .045 - .004 * i, .118 - .006 * i), (w * .62, y - .035, .095 - .004 * i), (w * 1.0, y + .010, .005), (w * .75, y + .050, -.085), (.02, y + .07, -.105)], 26); d, k = cKDTree(v).query(q); n = normals(v.astype(np.float32), f)[k]; q = v[k] - n * .0032; c.tube(q, np.interp(np.linspace(0, 1, 26), [0, .1, .8, 1], [.0050, .0085, .0085, .005]), .010)
    ne = normals(v.astype(np.float32), f); on = lambda p, up=0.: (lambda k: v[k] + ne[k] * up)(cKDTree(v).query(np.atleast_2d(p))[1])
    c.tube(on(curve([(.018, 1.60, .055), (.10, 1.625, .05), (.19, 1.62, .01), (.24, 1.60, -.005)], 16), -.001), np.linspace(.013, .011, 16), .012) # collar bone
    for y in np.linspace(.98, 1.66, 17): p = on((0, y, -.2))[0]; c.ball(p + [0, 0, .001], (.012, .014, .015), None, .012); c.cone(p, p + [0, -.012, -.016 - .010 * np.sin(y * 9) ** 2], .007, .0025, .008) # the spine breaks through
    c.tube(on([(.055, 1.545, -.1), (.115, 1.49, -.1), (.105, 1.36, -.1)], .0), [.010, .014, .008], .02) # shoulder blade
    c.ball((0, 1.225, .150), (.080, .080, .042), None, .06, 'sub') # starved belly
    for a, b in ((.055, .100), (.115, .085)): c.ball((a, 1.12, b + .02), (.012, .055, .010), None, .02)
    # the hole in the chest, with the ends of broken ribs round it
    c.ball(VOID + [0, 0, -.012], (.044, .078, .075), None, .008, 'sub'); c.ball(VOID + [0, -.01, -.03], (.058, .090, .045), None, .01, 'sub')
    for i, (y, x) in enumerate(((.068, .040), (.040, .052), (.008, .056), (-.024, .053), (-.056, .043))): p = on(VOID + [x + .012, y, 0])[0] - [0, 0, .005]; c.tube([p + [.02, .006, -.004], p, p + [-.018 - .004 * (i % 2), -.007, .010 + .005 * (i % 2)], p + [-.030 - .006 * (i % 2), -.013, .010]], [.0085, .0085, .0065, .002], .005)
    # claws grow out of the finger ends
    for i in range(1, 6):
        a, b = J(f'finger{i}-3.L'), F.rig.tail(f'finger{i}-3.L'); d = rg.nz(b - a); dn = rg.nz(np.array([-.35, -1, .05])); L = .034 if i > 1 else .026; r = .0062 if i > 1 else .0072; q = [b - d * .012, b + d * .004, b + d * L * .55 + dn * L * .08, b + d * L + dn * L * .38]; c.tube(q, [r, r * .86, r * .5, .0008], .004); [c.ball(J(f"finger{i}-{k}.L"), .0072 if i > 1 else .0085, None, .008) for k in (2, 3)]
    for i in range(5): # and out of the toes
        x = .160 + i * .021 + .02; p = np.array([x + .016, .016, .245 - .012 * i ** 1.4]); k = v[(np.abs(v[:, 0] - x) < .009) & (v[:, 1] < .04)]
        if len(k): e = k[k[:, 2].argmax()]; c.cone(e - [0, 0, .008], e + [.002, -.006, .022], .0062, .0012, .005)
    c.mirror(); v, f = c.mesh(); v, f = biggest(v, f); n = normals(v, f)
    k = (v[:, 1] < 1.70)[f].all(1); un = np.unique(f[k]); m = np.full(len(v), -1); m[un] = np.arange(len(un)); v, n, f = v[un], n[un], m[f[k]] # the head piece goes on from here
    # skin: dried and cracked like burnt clay, thin over the bones
    ax = np.abs(v[:, 0]); d1 = cracks(v, .034, 5, .07); d2 = cracks(v, .010, 6, .10); thin = noise(v, 5, 8, 3); vein = smooth(.90, 1., ridge(noise(v * (1, .45, 1), 26, 9, 2))) * smooth(.45, .6, noise(v, 6, 12, 2)); strand = noise(v * (1, .16, 1), 95, 10, 2)
    hand = smooth(.50, .60, ax) * (v[:, 1] > .9); deep = np.maximum(smooth(.60, .76, thin), .9 * smooth(.42, .62, ax) * (v[:, 1] > .9)); some = smooth(.42, .65, noise(v, 8, 16, 2)); d2 = d2 * some; dis = -.0015 * d1 * deep - .0004 * d2 + .0019 * vein + .0014 * (strand - .5) * (1 - hand) * 1.5 + .0006 * (noise(v, 160, 11, 2) - .5); v = v + n * (dis * (1 - .55 * hand))[:, None]
    q = (v - (VOID + [0, 0, -.02])) / (.062, .092, .085); hole = smooth(1.22, .80, np.linalg.norm(q, axis=1)); cut = v[:, 1] < 1.80
    tone = noise(v, 7, 13, 4)[:, None]; col = SKIN * (.55 + .9 * tone) * (1 - .5 * d2[:, None]); col = col + (PALE - col) * (.35 * smooth(.55, .8, noise(v, 11, 14, 3)))[:, None]; col = col * (1 - .75 * (d1 * deep)[:, None]); dark = np.maximum(smooth(.48, .66, ax) * (v[:, 1] > .9), smooth(.30, .02, v[:, 1]))[:, None]; col = col * (1 - .80 * dark) + CHAR * .8 * dark; col = col * (1 - .8 * hole[:, None]) + BLOOD * .5 * hole[:, None]
    glow = 3.2 * smooth(.95, .45, np.linalg.norm(q, axis=1)) * (.25 + .75 * ridge(noise(v, 55, 15, 2)) ** 3); save('body', v, f, col, .62 + .2 * tone[:, 0] - .18 * dark[:, 0], glow)

def head():
    v, f = V0.copy(), T0; v = v + (v - even(v, f, 10, 1.)) * .7
    # only what can be seen from outside: the inside of the mouth and the eye sockets are carved anew
    v, f = divide(v, f); v, f = divide(v, f); import bpy; from mathutils.bvhtree import BVHTree; n = normals(v.astype(np.float32), f); up = np.where((v[:, 1] > 1.66) & (np.abs(v[:, 0]) < .13))[0]; t = BVHTree.FromPolygons(v.tolist(), f.tolist()); from mathutils import Vector; inside = np.zeros(len(v), bool)
    r = np.random.default_rng(1); rays = [Vector(rg.nz(q + [0, 0, .6])) for q in r.normal(size=(48, 3))]
    for i in up: # what no ray from outside can reach is inside
        if v[i, 2] < .02 or abs(v[i, 0]) > .06: continue
        o = Vector(v[i] + n[i] * 6e-4); inside[i] = all(t.ray_cast(o, q, .5)[0] is not None for q in rays if q.dot(Vector(n[i])) > -.2)
    keep = ~inside; c = Mould((-.14, 1.60, -.13), (.14, 2.06, .26), .00125); m = np.cumsum(keep) - 1; ff = f[keep[f].all(1)]; V_, F_ = v[keep], m[ff]; nn = n[keep]; sel = V_[:, 1] > 1.55; q, p = c.near(V_[sel], .03); d, i = cKDTree(V_).query(p, k=4, distance_upper_bound=.08, workers=4); ok = np.isfinite(d[:, 0]); q, p, d, i = q[ok], p[ok], d[ok], np.minimum(i[ok], len(V_) - 1); w = 1 / (d + 1e-4) ** 2; w[~np.isfinite(d)] = 0; pl = (((p[:, None] - V_[i]) * nn[i]).sum(2) * w).sum(1) / w.sum(1); e = np.where(d[:, 0] > .012, np.sign(pl) * d[:, 0], pl); b = np.full(c.n, .2, np.float32); b[tuple(q.T)] = e
    # everything well inside is filled in
    core = Clay(c.lo, c.lo + c.h * (c.n - 1), c.h); core.ball((0, 1.875, .045), (.058, .082, .076), None, .02); core.ball((0, 1.80, .085), (.032, .055, .062), None, .03); core.cone((0, 1.58, .012), (0, 1.80, .045), .040, .038, .02); b = np.minimum(b, core.f); ins = nd.binary_fill_holes(b < 0); b[ins & (b > 0)] = -.02; c.f = b
    s2 = ((1, 1), (-1, 2))
    for s, _ in s2:
        E = EYE * (s, 1, 1); c.ball(E + [0, .001, .004], (.0215, .0165, .030), None, .010, 'sub'); c.ball(E + [s * .001, .0, -.012], (.0175, .0165, .02), None, .006, 'sub') # empty sockets
        c.tube([E + [-s * .024, .013, .022], E + [0, .0235, .023], E + [s * .026, .0195, .008]], [.0065, .0085, .0055], .012) # heavy brow
        c.ball((s * .050, 1.803, .098), (.0165, .034, .030), None, .022, 'sub'); c.ball((s * .0665, 1.905, .055), (.012, .030, .030), None, .02, 'sub') # hollow cheeks and temples
        c.tube([(s * .036, 1.846, .138), (s * .055, 1.843, .108), (s * .068, 1.855, .065)], [.0085, .0095, .007], .012) # cheekbone
        c.cone((s * .020, 1.725, .105), (s * .012, 1.62, .062), .0065, .0055, .010) # cords of the throat
    # the mouth: lipless, pulled back from the teeth, a little open
    c.tube([(-.034, 1.7810, .128), (-.018, 1.7790, .152), (0, 1.7785, .160), (.018, 1.7790, .152), (.034, 1.7810, .128)], [.0045, .0088, .0098, .0088, .0045], .004, 'sub'); c.ball((0, 1.7765, .118), (.030, .0165, .040), None, .006, 'sub')
    for s in (1, -1): # skin still strung across it
        for x, r in ((.021, .0016), (.027, .0019), (.0125, .0011)): c.tube([(s * x, 1.7950, .1585 - x * .55), (s * (x + .0008), 1.7795, .1545 - x * .62), (s * x, 1.7645, .1565 - x * .55)], [r * 2.1, r, r * 2.1], .003)
    # the crown is not worn: it grows. Roots of the thorns, and split skin round them
    for p, d, L in thorns(): c.tube([p - d * .02, p + d * .012, p + d * .03], [.012, .0105, .008], .010)
    v, f = c.mesh(); v, f = biggest(v, f); n = normals(v, f); ax = np.abs(v[:, 0]); y, z = v[:, 1], v[:, 2]
    sock = np.minimum(*[np.linalg.norm((v - EYE * (s, 1, 1)) / (1.25, 1, 1.4), axis=1) for s in (1, -1)]); mo = np.linalg.norm((v - (0, 1.7785, .145)) / (1.0, .62, 1.), axis=1)
    fore = smooth(1.895, 1.915, y) * smooth(1.99, 1.95, y) * smooth(.06, .03, ax) * (z > .06); wr = np.sin((y + .006 * noise(v, 30, 21) - ax * .10) / .0078 * 2 * np.pi); cheek = smooth(.018, .030, ax) * smooth(1.85, 1.82, y) * (z > .02); pull = ridge(noise(np.stack([ax * 1.0 + (y - 1.8) * .45, y * .35, z * .5], 1), 150, 22, 2)) # skin drawn tight
    lip = np.sin(v[:, 0] / .0052 * 2 * np.pi + 2 * noise(v, 60, 23)) * smooth(.030, .014, np.abs(y - 1.7795)) * smooth(.012, .018, np.abs(y - 1.7795) + .004) * smooth(.045, .03, ax) * (z > .11); neck = smooth(1.75, 1.72, y); cord = np.sin(np.arctan2(v[:, 0], z - .02) * 17 + 3 * noise(v, 14, 24, 2))
    d1 = cracks(v, .022, 25, .07); d2 = cracks(v, .0060, 26, .10) * smooth(.45, .65, noise(v, 13, 31, 2)); deep = smooth(.56, .72, noise(v, 11, 27, 3) + .10 * smooth(1.90, 1.95, v[:, 1])); dis = .0011 * fore * wr + .0016 * cheek * (pull - .55) + .0009 * lip + .0016 * neck * cord - .0012 * d1 * deep - .0003 * d2 + .0008 * (noise(v, 260, 28, 2) - .5); v = v + n * (dis * smooth(.012, .022, sock))[:, None]
    tone = noise(v, 11, 13, 4)[:, None]; col = SKIN * (.6 + .9 * tone) * (1 - .45 * d2[:, None]); bony = np.maximum.reduce([smooth(1.86, 1.93, y) * .55, smooth(.012, .004, np.abs(ax - .055)) * smooth(.02, .01, np.abs(y - 1.848)) * .5]); col = col + (PALE - col) * (bony * (.4 + .6 * noise(v, 18, 29, 3)))[:, None]; col *= (1 - .85 * d1 * deep)[:, None]
    so = smooth(.030, .017, sock)[:, None]; col = col * (1 - so) + so * CHAR * .8; mm = (smooth(.030, .012, mo) * smooth(.166, .155, z + ax * .55))[:, None]; col = col * (1 - .8 * mm) + .8 * mm * BLOOD * .5; tears = smooth(.007, .003, np.abs(ax - .036 - .004 * noise(v, 40, 30))) * smooth(1.862, 1.85, y) * smooth(1.70, 1.80, y) * (z > .06); col = col * (1 - .85 * tears[:, None]) + .85 * CHAR * tears[:, None]
    # ends where the mantle hides it
    keep = y > 1.612; k = keep[f].all(1); u = np.unique(f[k]); m = np.full(len(v), -1); m[u] = np.arange(len(u)); f = m[f[k]]; q = lambda a: a[u]; save('head', q(v), f, q(col), q(.55 + .25 * tone[:, 0] - .25 * so[:, 0] - .2 * tears), q(4. * smooth(.0065, .001, np.minimum(*[np.linalg.norm(v[:, :2] - EYE[:2] * (s, 1) - [s * .001, -.001], axis=1) for s in (1, -1)])) * smooth(.122, .112, z) * (z > .08)))

@functools.lru_cache(None)
def thorns():
    """Where the thorns of the crown leave the skull: place, direction, length."""
    r = np.random.default_rng(4); v = V0; out = []
    for i, a in enumerate(np.linspace(-150, 150, 13)):
        t = np.radians(a); d = np.array([np.sin(t), 0, np.cos(t)]); y = 1.945 - .022 * (1 - np.cos(t)) / 2 + .006 * (i % 2); m = np.where(np.abs(v[:, 1] - y) < .016)[0]; w = v[m] - [0, y, .045]; w = w / np.linalg.norm(w * [1, 0, 1], axis=1, keepdims=True); p = v[m[(w @ d).argmax()]]; L = (.13 + .06 * np.cos(t * 1.0) ** 2) * (1.18 if i % 2 == 0 else .68) * r.uniform(.85, 1.12); out.append((p * [1, 1, 1] - d * .004, rg.nz(d * .55 + [r.uniform(-.12, .12), .95, r.uniform(-.08, .08)]), L))
    return out

def cloth_paint(v, n, c0, c1, seed, hem):
    a = noise(v, 6, seed, 4)[:, None]; w = noise(v * (1, .22, 1), 60, seed + 1, 2)[:, None]; col = c0 * (1 - a) + c1 * a; col = col * (.55 + .9 * w); dust = (np.clip(hem, 0, 1) * (.4 + .6 * noise(v, 16, seed + 2, 3)))[:, None]; return col * (1 - .6 * dust) + .6 * dust * np.array([.11, .095, .08])
WEAVE = lambda v, s: .0007 * (noise(v * (1, .15, 1), 210, s, 1) - .5) + .0005 * (noise(v * (.2, 1, .2), 230, s + 1, 1) - .5)

def folds(a, t, seed, sharp=1.):
    """Hanging folds: broad waves that split into smaller ones, deeper towards the hem."""
    r = np.random.default_rng(seed); o = 0
    for n, k in ((7, 1.), (13, .55), (23, .28)): p = r.uniform(0, 6.28); w = np.sin(a * n + p + .55 * np.sin(a * 3 + t * 2.2 + p)); o = o + k * (1 - 2 * np.abs(w) ** (.75 * sharp)) * smooth(0, .25 + .2 * (n > 7), t)
    return o

@functools.lru_cache(None)
def girth():
    """How far the body reaches from its middle line, by angle and height."""
    v, f = divide(V0 + (V0 - even(V0, T0, 14, 1.)), T0); A = np.linspace(0, 2 * np.pi, 73); Y = np.linspace(.2, 1.22, 52); g = np.zeros((73, 52)); v = v[np.abs(v[:, 0]) < .34]; b = np.arctan2(v[:, 0], v[:, 2] + .03) % (2 * np.pi); rr = np.hypot(v[:, 0], v[:, 2] + .03)
    for i, a in enumerate(A):
        near_ = np.abs((b - a + np.pi) % (2 * np.pi) - np.pi) < .10
        for j, y in enumerate(Y): m = near_ & (np.abs(v[:, 1] - y) < .02); g[i, j] = rr[m].max() if m.any() else 0
    g = nd.maximum_filter(g, (5, 3), mode=('wrap', 'nearest')); return A, Y, nd.gaussian_filter(g, (2.5, 1.5), mode=('wrap', 'nearest'))
def fit(a, y): from scipy.interpolate import RegularGridInterpolator; A, Y, g = girth(); return RegularGridInterpolator((A, Y), g)(np.stack([a % (2 * np.pi), np.clip(y, Y[0], Y[-1])], 1))
def robe_surface(na=900, nt=700):
    """A long torn skirt from the hips to the floor, open over the right leg."""
    a, t = np.meshgrid(np.linspace(0, 2 * np.pi, na, endpoint=False), np.linspace(0, 1, nt), indexing='ij'); a, t = a.ravel(), t.ravel(); x, z = np.sin(a), np.cos(a) # 0 is the front, pi/2 his left
    rx, rz = np.interp(t, [0, .10, .3, 1], [.168, .190, .225, .345]), np.interp(t, [0, .10, .3, 1], [.128, .150, .20, .335]); g = folds(a, t, 3) * (.004 + .024 * t ** .8); y0 = 1.115 + .012 * z; long = 1. + .06 * smooth(-.2, -1, z); y0 = y0 + .035; y = y0 * (1 - t * long) + .004; R = 1 / np.sqrt((x / rx) ** 2 + (z / rz) ** 2); R = np.maximum(R, fit(a, y) + .016 - .05 * smooth(.5, 1, t)) + np.abs(g) * .35 + g * .65
    p = np.stack([x * R, y, -.03 + z * R - .06 * smooth(.3, 1, t) * smooth(.2, -1, z)], 1); low = p[:, 1] < .012; p[low, 1] = .012 + .006 * np.abs(np.sin(a[low] * 31)); return p, a, t
def robe():
    p, a, t = robe_surface(); q = np.stack([np.sin(a) * .4, t * 1.1, np.cos(a) * .4], 1); tear = noise(q * (1, .10, 1), 26, 41, 3); hem = .965 - .34 * smooth(.50, .86, tear) - .05 * noise(q, 30, 42, 2); d = (a - np.radians(328) + np.pi) % (2 * np.pi) - np.pi; slit = np.abs(d) < .05 + .52 * smooth(.16, .95, t) + .06 * (noise(q, 18, 43, 2) - .5); hole = (noise(q, 21, 44, 3) > .80) & (t > .35); ok = (t < hem) & ~slit & ~hole
    c = Mould((-.50, -.01, -.56), (.50, 1.22, .46), .0030); c.sheet(p[ok], np.full(ok.sum(), .0052) * (1 - .35 * t[ok]), .003)
    # rolls of cloth knotted round the hips
    for k, (y, r) in enumerate(((1.125, .017), (1.100, .021), (1.076, .015))): b = np.linspace(0, 2 * np.pi, 90); y = y + .035; yy = y + .014 * np.sin(b * 2 + k * 2.1) - .02 * np.cos(b); R = fit(b, yy) + .010 + .005 * np.sin(b * 5 + k); c.tube(np.stack([np.sin(b) * R, yy, -.03 + np.cos(b) * R], 1), np.full(90, r) * (1 + .15 * np.sin(b * 9 + k)), .006)
    kn = np.array([.055, 1.105, -.012 + float(fit(np.array([.35]), np.array([1.1]))[0])]); c.ball(kn, (.036, .032, .026), None, .012)
    for i, (dx, L, w) in enumerate(((.012, .74, .034), (-.040, .60, .029), (.052, .48, .024))): # the ends of the sash
        m = 60; s = np.linspace(0, 1, m); e = np.stack([kn[0] + dx * (.3 + .9 * s) + .012 * np.sin(s * 7 + i), kn[1] - s * L, kn[2] + .012 + .075 * s ** .7 + .10 * s ** 1.4 + .008 * np.sin(s * 9 + i * 2)], 1); u = np.linspace(-1, 1, 24); P = np.concatenate([e + np.outer(np.ones(m), [1, 0, 0]) * (w * k * (.75 + .5 * s))[:, None] + np.outer(.010 * np.cos(k * 5 + i + s * 3), [0, 0, 1]) for k in u]); K = np.repeat(u, m); SS = np.tile(s, 24); ok = SS < .97 - .14 * np.abs(np.sin(K * 7 + i)) - .05 * K; from_ = P[ok]; dense = np.concatenate([from_, from_ + [.0015, .004, 0]]); c.sheet(dense, np.full(len(dense), .0048), .003)
    v, f = c.mesh(); v, f = parts_over(v, f, 4000); n = normals(v, f); v = v + n * (WEAVE(v, 45) + .0012 * (noise(v, 45, 47, 3) - .5))[:, None]; sash = (np.hypot((v[:, 0]) / 1.25, v[:, 2] + .026) > .10) & (v[:, 1] > 1.05); hem = smooth(.45, .0, v[:, 1]); col = cloth_paint(v, n, np.array([.030, .012, .013]), np.array([.075, .022, .020]), 48, hem); save('robe', v, f, col, .86 - .1 * noise(v, 9, 49, 2))
def parts_over(v, f, least):
    """Leaves out crumbs of fewer than `least` points."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, l = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v),) * 2)); keep = np.bincount(l)[l] >= least; m = np.cumsum(keep) - 1; return v[keep], m[f[keep[f[:, 0]]]].astype(np.int32)

def mantle_surface(nu=1100, nt=900):
    """A great cloak that lies over both shoulders and falls behind him to the floor."""
    u, t = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nt), indexing='ij'); u, t = u.ravel(), t.ravel(); w = np.interp(t, [0, .16, .3, 1], [2.62, 2.35, 2.05, 1.95]); a = u * w; x, z = np.sin(a), -np.cos(a) # behind is u = 0
    k = np.clip(t / .16, 0, 1); q = np.sin(k * np.pi / 2); s = np.clip((t - .16) / .84, 0, 1); rx = .088 + (.300 - .088) * q + .20 * s ** 1.2; rz = .082 + (.150 - .082) * q + .22 * s ** 1.3; g = folds(a, t, 8) * (.003 + .030 * s ** .8)
    top = 1.722 - .02 * z; ysh = 1.640 - .020 * np.abs(x); y = top + (ysh - top) * k ** 1.7 - s * (1.66 - .03); back = .20 * smooth(.45, 1, s) ** 1.3 * smooth(.3, -1, z); p = np.stack([x * (rx + g), y, .010 + z * (rz + g) - back], 1); low = p[:, 1] < .014; p[low, 1] = .014 + .010 * np.abs(np.sin(a[low] * 23 + 9 * s[low])); p[:, 2] -= low * .10 * smooth(.9, 1, s); return p, u, t, a, s
def mantle():
    p, u, t, a, s = mantle_surface(); q = np.stack([np.sin(a) * .5, s * 1.6, np.cos(a) * .5], 1); tear = noise(q * (1, .08, 1), 22, 61, 3); hem = .985 - .30 * smooth(.52, .88, tear) - .04 * noise(q, 30, 62, 2); hole = (noise(q, 17, 63, 3) > .80) & (s > .30); ok = (s < hem) & ~hole
    c = Mould((-.62, -.01, -.86), (.62, 1.98, .30), .0034); c.sheet(p[ok], .0062 * (1 - .3 * s[ok]), .004)
    # the souls he has taken: faces pressing out through the cloth, and hands that hold it to his shoulders
    import figure as fg
    r = np.random.default_rng(12)
    def soul(kind, seed):
        g = dict(man=dict(gender=1., age=.7, muscle=.4, weight=.15), woman=dict(gender=0., age=.6, muscle=.4, weight=.2))[kind]; f = fg.Figure('soul', 1.7, morphs=('open', 'sad', 'worry'), mods={'cheek/l-cheek-inner': -1., 'head/head-fat': -.7}, **g); return f, (f.v + f.morphs['open'] * r.uniform(.5, 1.1) + f.morphs['sad'] * .8 + f.morphs['worry'] * .8)[:N]
    heads = [soul('man', 1), soul('woman', 2)]
    for i, (hu, hs) in enumerate(((-.10, .20), (.26, .34), (-.36, .40), (.02, .50), (.40, .62), (-.22, .66), (.17, .76), (-.46, .80))):
        f_, hv = heads[i % 2]; m = np.argmin((u - hu) ** 2 + (s - hs) ** 2 + (t < .16)); o = p[m]; aa = a[m]; out = rg.nz(np.array([np.sin(aa), r.uniform(-.15, .35), -np.cos(aa)])); yaw = np.arctan2(out[0], out[2]); R = rg.rot([0, 1, 0], yaw) @ rg.rot([1, 0, 0], -np.arcsin(out[1])) @ rg.rot([0, 0, 1], r.uniform(-.5, .5)); hc = f_.at((0, 6.95, .55)); k = np.linalg.norm(hv - f_.at((0, 7.1, .3)), axis=1) < .17; w = (hv - hc) * 1.02 @ R.T + o - out * .040; keep = k & (hv[:, 2] > hc[2] - .05); ff = T[keep[T].all(1)]; un, inv = np.unique(ff, return_inverse=True); vv, fi = w[un], inv.reshape(-1, 3); vv, fi = divide(vv, fi); vv, fi = divide(vv, fi); c.sheet(vv, np.full(len(vv), .0058), .024)
    v, f = c.mesh(); v, f = parts_over(v, f, 4000); n = normals(v, f); sm = smooth(.1, .9, v[:, 1]); v = v + n * (WEAVE(v, 65) + .0014 * (noise(v, 40, 67, 3) - .5))[:, None]; hem = smooth(.55, .0, v[:, 1]); col = cloth_paint(v, n, np.array([.016, .014, .017]), np.array([.045, .034, .036]), 68, hem); save('mantle', v, f, col, .88 - .1 * noise(v, 9, 69, 2))
    hands()
def hands():
    """Hands of the lost: they come up out of the mantle and grip his shoulders and arms like clasps."""
    import figure as fg
    f = fg.Figure('soul', 1.7, morphs=(), gender=1., age=.75, muscle=.35, weight=.05, mods={'armslegs/l-hand-fingers-length': .6, 'armslegs/l-hand-fingers-diameter': -.6}); rig = f.rig; base = dict(hips=(0, .9, 0), footL=dict(at=(.1, 0, 0)), footR=dict(at=(-.1, 0, 0))); out = []; r = np.random.default_rng(3)
    # place on the shoulder, which way the forearm comes from, palm down on the cloth
    where = [(+.075, 1.700, .085, (-.10, -.5, .9), 0), (+.150, 1.690, .075, (.15, -.6, .9), 1), (+.215, 1.668, .060, (.45, -.7, .8), 0), (+.268, 1.640, .015, (.95, -.9, .3), 1), (+.262, 1.655, -.055, (.8, -.6, -.7), 0), (+.165, 1.700, -.075, (.3, -.6, -1.), 1), (+.085, 1.715, -.070, (.05, -.5, -1.), 0)]
    for sg in (1, -1):
        for i, (x, y, z, d, flip) in enumerate(where):
            x, z = x + r.uniform(-.008, .008), z + r.uniform(-.008, .008); d = rg.nz(np.array(d) * [1, .18, 1]); into = d # the arm stays under the cloth, the fingers come out over it
            g = tuple(np.array([26, 30, 34, 38, 18]) * r.uniform(.8, 1.3) + r.uniform(-6, 6, 5)); up = rg.nz(np.array([x * .8, 1., z * 1.2])); palm = -rg.nz(up - into * np.dot(up, into)); H = dict(at=(.4, 1.2, .3), dir=into, palm=palm, grip=g, elbow=(.5, -1, -.35), grab=False)
            rig.tw = {}; R, Hd = rig.solve({**base, 'handL': H, 'handR': dict(at=(-.3, .8, 0), dir=(0, -1, 0), palm=(1, 0, 0))}); q = rg.skin(f.v[:N], f.W[:N], rig, R, Hd)[0]; names = [IX[b] for b in rg.NAMES if (b.startswith('finger') or b.startswith('wrist')) and b.endswith('.L')]; W = f.W[:N][:, names].sum(1); arm = rg.IX['lowerarm02.L']; along = (f.v[:N] - rig.J('wrist.L')) @ rg.nz(rig.J('wrist.L') - rig.J('lowerarm01.L')); keep = ((W + f.W[:N][:, arm]) > .35) & (along > -.075); w0 = R[IX['wrist.L']] @ (f.v[:N] - rig.J('wrist.L')).T; rest = w0.T; k_ = (W < .5)[:, None]; q = q - Hd[IX['wrist.L']]; q = q * ~k_ + rest * k_; ff = T[keep[T].all(1)]; un, inv = np.unique(ff, return_inverse=True); v = q[un]; fi = inv.reshape(-1, 3)
            v = v + (v - even(v, fi, 6, 1.)) * .9; v, fi = divide(v, fi); v, fi = divide(v, fi); mid = rg.nz(into) * .085; v = v * .84 - mid * .45 + [x, y - .016, z]
            if flip: # a right hand instead: mirrored across the line of the fingers
                sd = np.cross(into, palm); sd /= np.linalg.norm(sd); c0 = np.array([x, y, z]); v = v - 2 * ((v - c0) @ sd)[:, None] * sd; fi = fi[:, ::-1]
            if sg < 0: v = v * S; fi = fi[:, ::-1]
            out.append((v, fi))
    v = np.vstack([a for a, _ in out]); o = np.cumsum([0] + [len(a) for a, _ in out]); f_ = np.vstack([b + k for (_, b), k in zip(out, o)]); n = normals(v.astype(np.float32), f_); d1 = cracks(v, .012, 71, .12); v = v + n * (-.0006 * d1 + .0009 * (noise(v * (1, .3, 1), 120, 72, 2) - .5))[:, None]; tone = noise(v, 14, 73, 3)[:, None]; save('hands', v, f_, (np.array([.21, .195, .18]) * (.5 + .9 * tone)) * (1 - .6 * d1[:, None]), .7 + 0 * tone[:, 0])

def bone():
    """The thorns of the crown, the broken halo of bone behind his head, his teeth, and the irons he broke."""
    c = Mould((-.40, 1.55, -.24), (.40, 2.42, .24), .0022); r = np.random.default_rng(9)
    for p, d, L in thorns():
        out = rg.nz(p * [1, 0, 1] - [0, 0, .045]); q = curve([p - d * .012, p + d * L * .35 + out * L * .06, p + d * L * .7 - out * L * .02, p + rg.nz(d + [0, .5, 0]) * L - out * L * .10], 14); s = np.linspace(0, 1, 14); c.tube(q, .0098 * (1 - s) ** .8 * (L / .16) ** .4 + .0008, .003)
        for k in (4, 7): e = q[k]; sd = rg.nz(np.cross(d, out) * r.choice([-1, 1]) + out * r.uniform(0, .8) + d * .4); c.cone(e, e + sd * L * .13, .0045, .0008, .004)
    # halo: a ring of fused bone, broken at the upper right, set on a stem from the nape
    C = np.array([0, 1.935, -.105]); R0 = .265; gap = (28, 63); ang = np.linspace(gap[1], 360 + gap[0], 230); t = np.radians(ang); knob = .0125 + .0028 * np.sin(t * 24) + .004 * noise(np.stack([t * 3, 0 * t, 0 * t], 1), 3, 81, 2); end = np.minimum(1, np.minimum(ang - gap[0] - 360 + 14 + 360 - 360, 1)) ; P = C + np.stack([np.sin(t) * R0, np.cos(t) * R0, .010 * np.sin(t * 3)], 1); taper = np.clip(np.minimum(np.arange(230), 229 - np.arange(230)) / 14, .25, 1); c.tube(P, knob * taper, .006); c.tube(C + np.stack([np.sin(t) * (R0 - .038), np.cos(t) * (R0 - .038), 0 * t + .004], 1)[6:-9], np.full(215, .0058), .004)
    for i, a in enumerate(np.arange(66, 386, 11.4)): # rays, like the bones of fingers, some snapped short
        a = np.radians(a); d = np.array([np.sin(a), np.cos(a), 0]); L = (.115 if i % 2 == 0 else .062) * r.uniform(.8, 1.15); low = np.cos(a) < -.70
        if low: L *= .45
        snap = r.random() < .22; L *= .5 if snap else 1; o = C + d * (R0 + .004); wob = np.array([d[1], -d[0], 0]) * r.uniform(-.012, .012); q = [o, o + d * L * .32 + wob * .5, o + d * L * .62 + wob, o + d * L + wob * .4]; k = 1 if i % 2 == 0 else .72; c.tube(q, [.0088 * k, .0056 * k, .0062 * k, .0042 * k if snap else .0010], .004); c.ball(q[1], .0085 * k, None, .004); c.ball(q[2], .0078 * k, None, .004); c.cone(C + d * (R0 - .04), o, .0040, .0070, .004)
    for s in (1, -1): c.tube(curve([(s * .012, 1.70, -.055), (s * .045, 1.76, -.10), (s * .10, 1.80, -.118), (s * .155, 1.745, -.108)], 16), np.linspace(.013, .0095, 16), .008); c.tube(curve([(0, 1.68, -.07), (s * .02, 1.70, -.11), (0, 1.672, -.108)], 8), np.full(8, .012), .008)
    v, f = c.mesh(); v, f = parts_over(v, f, 600); n = normals(v, f); g = noise(v, 70, 82, 3); lng = noise(v * (1, .3, 1), 130, 83, 2); v = v + n * (.0016 * (g - .5) + .0011 * (lng - .5) - .0009 * cracks(v, .028, 84, .08))[:, None]; a = noise(v, 12, 85, 4)[:, None]; col = np.array([.40, .335, .24]) * (.42 + .8 * a) * (.6 + .7 * lng[:, None]); parts_ = [(v, f, col, .55 + .2 * g, 0 * g)]
    teeth_ = teeth(); n = len(teeth_[0]); parts_.append(teeth_); parts_.append(irons()); join('bone', parts_)
    np.savez(WORK + '/bone-kinds.npz', kind=np.repeat([0, 1, 2, 3], [len(v), UPPER, n - UPPER, len(parts_[2][0])]).astype(np.uint8)) # crown and halo, upper teeth, lower teeth, irons
def join(name, ps):
    o = np.cumsum([0] + [len(p[0]) for p in ps]); save(name, np.vstack([p[0] for p in ps]), np.vstack([p[1] + k for p, k in zip(ps, o)]), np.vstack([p[2] for p in ps]), np.concatenate([p[3] for p in ps]), np.concatenate([p[4] for p in ps]))
def teeth():
    r = np.random.default_rng(6); out = []
    for up in (1, -1): # each jaw by itself, so that they can part
        c = Mould((-.042, 1.7375, .085), (.042, 1.8175, .172), .0007); root = 1.7970 if up > 0 else 1.7610
        for i in range(-6, 7):
            if up < 0 and i == 3: continue
            a = i * .24 + r.uniform(-.02, .02); x, z = np.sin(a) * .0265, .1165 + np.cos(a) * .031 - (.0025 if up < 0 else 0); y0 = 1.7920 if up > 0 else 1.7660; w = np.interp(abs(i), [0, 2, 3, 6], [.0036, .0029, .0036, .0042]); L = (.0125 if abs(i) == 2 else .0095) * r.uniform(.9, 1.12); R = rg.rot([0, 1, 0], a) @ rg.rot([0, 0, 1], r.uniform(-.10, .10)); c.ball((x, y0 - up * L * .45, z), (w, L, .0030), R.astype(np.float32), .0006)
        q = np.linspace(-1.5, 1.5, 24); c.tube(np.stack([np.sin(q) * .0265, np.full(24, root), .1150 + np.cos(q) * .031], 1), np.full(24, .0052), .003); v, f = c.mesh(); g = noise(v, 90, 86, 2); m = smooth(.0075, .0045, np.abs(v[:, 1] - root))[:, None]; col = np.array([.36, .28, .17]) * (.5 + .7 * g[:, None]) * (1 - m) + m * np.array([.05, .012, .011]); out.append((v, f, col, .34 + .2 * g, 0 * g))
    global UPPER; UPPER = len(out[0][0]); return tuple(np.concatenate([out[0][k], out[1][k] + (UPPER if k == 1 else 0)]) for k in range(5))
def link(c, o, d, side, L, r):
    """One link of chain lying along d."""
    a = np.linspace(0, 2 * np.pi, 20); d, side = rg.nz(d), rg.nz(side - np.dot(side, rg.nz(d)) * rg.nz(d)); p = o + np.outer(np.cos(a) * L * .5, d) + np.outer(np.sin(a) * L * .30, side); c.tube(p, np.full(20, r), .001)
def irons():
    """Iron cuffs on both wrists, with a few links of broken chain hanging down."""
    ps = []; r = np.random.default_rng(5)
    for sg, n in ((1, 9), (-1, 6)):
        w, e = J('wrist.L') * [sg, 1, 1], J('lowerarm01.L') * [sg, 1, 1]; d = rg.nz(w - e); o = w - d * .045; lo, hi = o - .10, o + .10; lo[1] = o[1] - .46; c = Mould(lo, hi, .0021); x = rg.nz(np.cross(d, [0, 1, 0])); y = np.cross(d, x); a = np.linspace(0, 2 * np.pi, 40)
        for k, (s, q) in enumerate(((-.021, .0062), (-.011, .0046), (0, .0052), (.011, .0046), (.021, .0062))): c.tube(o + d * s + np.outer(np.cos(a), x) * .0385 + np.outer(np.sin(a), y) * .0345, np.full(40, q), .005)
        [c.ball(o + x * np.cos(b) * .044 + y * np.sin(b) * .040, .0062, None, .002) for b in np.arange(0, 6.28, .785)]; p = o - np.array([0, .043, 0]); L = .040
        link(c, p - [0, .010, 0], [0, -1, 0], x, .034, .0046); p = p - [0, .030, 0]
        for i in range(n): dr = rg.nz(np.array([r.uniform(-.10, .10), -1, r.uniform(-.10, .10)])); p = p + dr * L * .5; link(c, p, dr, x if i % 2 else d, L, .0045); p = p + dr * L * .26
        v, f = c.mesh(); n_ = normals(v, f); g = noise(v, 60, 87, 4); v = v + n_ * (.0012 * (g - .5))[:, None]; rust = smooth(.45, .65, noise(v, 30, 88, 3))[:, None]; ps.append((v, f, np.array([.055, .052, .052]) * (.6 + .8 * g[:, None]) * (1 - rust) + rust * np.array([.13, .050, .022]), .48 + .35 * rust[:, 0], 0 * g))
    o = len(ps[0][0]); return tuple(np.concatenate([ps[0][k], ps[1][k] + (o if k == 1 else 0)]) for k in range(5))
if __name__ == '__main__': [globals()[k]() for k in sys.argv[1:]]
