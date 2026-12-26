"""The doorway in the vault behind the coffin maker's: after The Gates of Hell by Auguste Rodin (1840-1917), at its
real size. Not a scan: the frame is drawn here and the figures come from damned.py, so it follows his plan (three
shades on top, the thinker over the doors, the damned pouring down both leaves) and not his every figure.

Worked out as seen from the front: x to the right, y up, z out of the wall towards you. The reliefs are height maps:
all their figures are looked at from straight ahead with rays, a finger-marked ground is raised to meet them, and the
result is both a thin mesh and one picture of the slopes (`gates`). The two leaves are parts of their own, hung at
their outer edges, so that the way to the catacombs can open one day.
"""
import io, os, hashlib, inspect, numpy as np, trimesh
from PIL import Image
from scipy import ndimage as nd
from trimesh.ray.ray_pyembree import RayMeshIntersector
import fit, lib, damned as D
from fit import *
from kit_noise import noise

DEN = 480; SIDE = 2048 # dots to the metre in the picture, and its size
LEAF_W, SILL, HEAD, LEDGE = 1.13, .26, 3.78, 3.90
TURN = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]]) # from this file's axes to the room's
blur = nd.gaussian_filter
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def Rz(a): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])
def Ry(a): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rx(a): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])

def noise2(X, Y, scale, seed, o=4): return noise(np.stack([X.ravel(), Y.ravel(), np.full(X.size, seed * 1.37)], 1), scale, seed % 89, o).reshape(X.shape)

def relief(w, h, figs, ground, deep, seed, rough=1.):
    """Heights over a panel w x h with its corner at 0, 0: figures [(points, triangles)] standing out of a restless ground."""
    nx, ny = round(w * DEN), round(h * DEN); X, Y = np.meshgrid((np.arange(nx) + .5) / DEN, h - (np.arange(ny) + .5) / DEN); H = np.full(X.size, -9.)
    if figs:
        k = np.cumsum([0] + [len(v) for v, _ in figs]); r = RayMeshIntersector(trimesh.Trimesh(np.concatenate([v for v, _ in figs]), np.concatenate([f + a for (_, f), a in zip(figs, k)]), process=False)); O = np.stack([X.ravel(), Y.ravel(), np.full(X.size, 3.)], 1); at, i, _ = r.intersects_location(O, np.tile([0, 0, -1.], (X.size, 1)), multiple_hits=False); H[i] = at[:, 2]
    H = H.reshape(X.shape); H = np.where(H > deep * .55, deep * (.55 + .45 * np.tanh((H / deep - .55) / .45)), H); W1, W2 = noise2(X, Y, .5, seed), noise2(X, Y, .45, seed + 1); f = noise2(X + W1 * .12, Y * .55 + W2 * .12, .36, seed + 2); g = ground * (.55 + .8 * f + .5 * (1 - np.abs(noise2(X + W2 * .15, Y * .4 + W1 * .2, .22, seed + 3))) ** 3)
    on = H > g; far = nd.distance_transform_edt(~on) / DEN; g = g + np.where(on, 0, np.exp(-far / .035) * .035 * rough) # clay gathers against whatever lies in it
    H = np.maximum(H, g); s = 9. / DEN
    for _ in range(26): # and nothing is cut so deep that it would show no side
        H = np.maximum(H, nd.maximum_filter(H, footprint=[[0, 1, 0], [1, 1, 1], [0, 1, 0]]) - s)
    return blur(H, .8) + (noise2(X, Y, .05, seed + 5, 3) * .0030 + noise2(X, Y, .012, seed + 6, 2) * .0010) * rough

def lie(v, k, x, y, z, roll=0, yaw=0, tip=0):
    """A posed figure at `k` of its size, turned and set down with its middle at x, y, z."""
    v = D.fine(v) if len(v) == D.N else v; m = (v.min(0) + v.max(0)) / 2; return (v - m) @ (Rz(roll) @ Rx(tip) @ Ry(yaw)).T * k + [x, y, z], D.T2

def crowd(q, w, h, n, size, z, y0=0., falling=.5, what=None):
    """n figures spread evenly over a panel, each as far from the others as can be."""
    P = []; out = []
    for i in range(n):
        c = np.stack([q.uniform(.06 * w, .94 * w, 60), q.uniform(y0, h, 60)], 1); P.append(c[0] if not P else c[np.argmax(np.min(np.linalg.norm(c[:, None] - np.array(P)[None], axis=2), 1))])
    for x, y in P: k = q.uniform(*size); up = q.random() > falling; out.append(lie(D.writhe(q, None if what is None else str(q.choice(what))), k, x, y, z + q.uniform(-.05, .05), q.normal(0, 28) if up else q.normal(180, 60), q.uniform(-70, 70), q.uniform(-25, 25)))
    return out

def colours(H, seed, w, h):
    """Dark bronze that has stood in the damp: green in the hollows, worn on whatever hands and shoulders reach."""
    X, Y = np.meshgrid(np.arange(H.shape[1]) / DEN, np.arange(H.shape[0]) / DEN); hole = sum(np.maximum(0, blur(H, s * DEN) - H) / s * a for s, a in ((.012, .5), (.04, .55), (.11, .6))); lift = np.maximum(0, H - blur(H, .02 * DEN)) / .02
    ao = np.exp(-1.5 * hole); m = noise2(X, Y, .35, seed + 11) * .5 + .5; c = smix((.150, .098, .058), (.090, .066, .045), m); c = smix(c, (.105, .140, .105), sst(.10, .45, hole) * sst(.30, .75, m + .15) * .75); c = smix(c, (.36, .245, .125), sst(.08, .34, lift) * .75); return c * (.16 + .84 * ao)[..., None]

def panels():
    """Every relief: name -> (heights, width, height)."""
    q = rng(1880); out = {}
    for side, seed in (('left', 3), ('right', 8)): # the leaves
        w, h = LEAF_W, HEAD - SILL; F = crowd(q, w, h - .1, 34, (.30, .47), .07, .72, .6)
        if side == 'left': A, B = D.pair(q); F += [lie(A, .50, .60, 1.12, .17, 62, 20), lie(B, .50, .55, 1.10, .11, 62, 20), lie(D.writhe(rng(5), 'crawl'), .58, .50, 1.95, .14, 8, 50), lie(D.writhe(rng(9), 'fall'), .5, .72, 2.95, .13, 150, 20)]
        else: F += [lie(D.writhe(rng(21), 'fall'), .56, .55, 1.70, .14, 170, 30), lie(D.writhe(rng(13), 'crouch'), .55, .60, 2.65, .14, 0, -45), lie(D.writhe(rng(17), 'arch'), .55, .45, 3.2, .12, 20, 60)]
        H = relief(w, h, F, .075, .30, seed); X, Y = np.meshgrid((np.arange(H.shape[1]) + .5) / DEN, h - (np.arange(H.shape[0]) + .5) / DEN)
        # below them a tomb: a flat front with a mourning mask, and figures leaning on its ends
        L = [(v @ Ry(0).T * 1.05 + [w / 2, .36, .06], f) for v, f in [D.head('old', 4, head=(8, 0, 0))]] + [lie(D.writhe(rng(31 + seed), 'hide'), .37, .13, .34, .07, 0, 40), lie(D.writhe(rng(36 + seed), 'hide'), .37, w - .13, .34, .07, 0, -40)]
        tomb = relief(w, h, L, .035, .2, seed + 20, .6) + sst(.05, .02, np.abs(Y - .65)) * .055 + sst(.045, .02, np.abs(Y - .05)) * .04; k = sst(.74, .66, Y); H = H * (1 - k) + tomb * k
        ex = np.minimum(X, w - X); ey = np.minimum(Y, h - Y); out[side] = H * sst(0, .05, np.minimum(ex, ey)) + .035 * sst(.045, .03, np.minimum(ex, ey)), w, h
    for side, seed in (('west', 41), ('east', 46)): # the two pilasters: figures climbing in low relief
        w, h = .42, 3.6; H = relief(w, h, crowd(q, w, h, 22, (.25, .36), .035, .1, .25, ['reach', 'hang', 'kneel', 'hide', 'crouch', 'arch']), .028, .13, seed, .8); X = (np.arange(H.shape[1]) + .5) / DEN; out[side] = H * sst(0, .03, np.minimum(X, w - X)), w, h
    w, h = 2.28, .95; F = [] # the crowd behind the thinker
    for i, x in enumerate(np.linspace(.10, w - .10, 13)): F.append(lie(D.writhe(q, str(q.choice(['reach', 'hide', 'crouch', 'kneel', 'hang', 'arch']))), q.uniform(.42, .52), x, q.uniform(.36, .46), .02 + .04 * (i % 2), q.normal(0, 9), q.uniform(-60, 60)))
    for x in np.linspace(.06, w - .06, 15): F.append(lie(D.writhe(q), .40, x, q.uniform(.62, .82), -.03, q.normal(0, 50), q.uniform(-60, 60)))
    out['tympanum'] = relief(w, h, F, .05, .26, 61), w, h
    w, h = 3.2, .27; F = [] # heads along the lintel
    for i in range(19): v, f = D.head(str(q.choice(['old', 'lean', 'heavy', 'woman'])), i, head=(float(q.uniform(-15, 25)), float(q.uniform(-35, 35)), float(q.uniform(-25, 25)))); F.append((v * .74 + [.09 + i * (w - .18) / 18, h / 2 + q.uniform(-.015, .015), .015], f))
    out['heads'] = relief(w, h, F, .02, .14, 71, .7), w, h
    return out

# where each lies in the picture, in dots from its top left; the tympanum lies on its side
def places(P):
    d = lambda n: P[n][0].shape; x = 4; out = {}
    for n in ('left', 'right', 'west', 'east'): out[n] = (x, 4, False); x += d(n)[1] + 6
    out['tympanum'] = (x, 4, True); out['heads'] = (4, 12 + max(d('left')[0], d('west')[0]), False); assert x + d('tympanum')[0] <= SIDE and out['heads'][1] + d('heads')[0] <= SIDE, (x, out); return out

def bake():
    """The picture and the heights, kept from last time if nothing they come from has changed."""
    tag = hashlib.md5(''.join(open(f'{D.HERE}/{f}').read() if f != 'gates.py' else inspect.getsource(panels) + inspect.getsource(relief) + inspect.getsource(colours) + inspect.getsource(crowd) + inspect.getsource(bake) for f in ('damned.py', 'gates.py')).encode()).hexdigest()[:10]; p = f'{fit.ROOT}/work/gates-{tag}.npz'
    if not os.path.exists(p):
        P = panels(); at = places(P); C = np.tile(np.float32([.10, .07, .045]), (SIDE, SIDE, 1)); Nn = np.zeros((SIDE, SIDE, 3), np.float32); Nn[..., 2] = 1
        for i, (n, (H, w, h)) in enumerate(P.items()):
            x, y, turned = at[n]; dy, dx = np.gradient(H, 1 / DEN); m = np.stack([-dx, dy, np.ones_like(H)], -1); m /= np.linalg.norm(m, axis=-1, keepdims=True); c = colours(H, i * 7, w, h)
            if turned: m, c = np.rot90(m), np.rot90(c); m = np.stack([-m[..., 1], m[..., 0], m[..., 2]], -1) # a quarter turn to the left, slopes and all
            C[y:y + c.shape[0], x:x + c.shape[1]] = c; Nn[y:y + c.shape[0], x:x + c.shape[1]] = m
        def webp(a, q): b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(b, 'WEBP', quality=q, method=5); return np.frombuffer(b.getvalue(), np.uint8)
        np.savez(p, colour=webp(C ** (1 / 2.2), 92), normal=webp(Nn * .5 + .5, 92), **{f'H-{n}': H.astype(np.float32) for n, (H, _, _) in P.items()})
    z = np.load(p); lib.SCULPT['gates'] = [z['colour'].tobytes(), z['normal'].tobytes(), b'']; P = {n[2:]: z[n] for n in z.files if n[:2] == 'H-'}; return {n: (H, H.shape[1] / DEN, H.shape[0] / DEN) for n, H in P.items()}

surface('gates', lambda: None, 1., pbr=dict(baseColorFactor=[1, 1, 1, 1], roughnessFactor=.46, metallicFactor=.30))
def bronze():
    m = N(6, 6, 900, 5, .6); f = N(38, 38, 901, 3); p = N(3, 5, 902, 4); c = smix((.150, .098, .058), (.090, .066, .045), m); c = smix(c, (.105, .140, .105), st(.55, .80, p) * .6); c = smix(c, (.30, .205, .105), st(.60, .85, f) * .35); return u8(c * 3.), nor(f * .35 + m * .5, 2.4), None
add('bronze', bronze, .8, pbr=dict(roughnessFactor=.46, metallicFactor=.30))

def plate(P, at, n, tris, p):
    """A relief as a mesh, its lower left corner at p. All normals point straight out: the picture holds the slopes."""
    import fast_simplification as fs
    H, w, h = P[n]; k = 5; g = blur(H, 1.6)[::k, ::k]; ys, xs = np.meshgrid(np.arange(g.shape[0]) * k, np.arange(g.shape[1]) * k, indexing='ij'); ys = np.minimum(ys, H.shape[0] - 1); i = np.arange(g.size).reshape(g.shape); f = np.concatenate([np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 3), np.stack([i[1:, :-1], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 3)])
    v = np.stack([(xs + .5) / DEN, h - (ys + .5) / DEN, g], -1).reshape(-1, 3); v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=tris); v = v.astype(float); px, py = v[:, 0] * DEN, (h - v[:, 1]) * DEN; x, y, turned = at[n]; u, t = (x + py, y + H.shape[1] - px) if turned else (x + px, y + py)
    return G(('gates', M((v + p) @ TURN.T, np.tile([0, -1., 0], (len(v), 1)), np.stack([u / SIDE, 1 - t / SIDE], 1), f)))
def boxuv(v, n): a = np.argmax(np.abs(n), 1); return np.where((a == 0)[:, None], v[:, [1, 2]], np.where((a == 1)[:, None], v[:, [0, 2]], v[:, [0, 1]]))
def cast(v, f, n, dark=1.):
    """A free-standing figure in bronze: hollows green and dark, the rest worn."""
    from scipy.spatial import cKDTree
    d, i = cKDTree(v).query(v, 14); inn = ((v[i] - v[:, None]) * n[:, None]).sum(2).mean(1) / np.maximum(d.mean(1), 1e-6); k = np.clip(.66 - inn * 1.6, .2, 1.)[:, None] * dark; v, n = v @ TURN.T, n @ TURN.T; return G(('bronze', M(v, n, boxuv(v, n) + .37, f, k * [1, 1, 1])))
def stand(v, k, p, yaw=0, roll=0, tris=4000, tip=0): R = Rz(roll) @ Rx(tip) @ Ry(yaw); w, f, n = D.skinny(v, tris); return cast(w @ R.T * k + p, f, n @ R.T)
def slab(x0, x1, y0, y1, z0, z1, bev=.012, t=.5): return G(('bronze', box(x1 - x0, z1 - z0, y1 - y0, bev).at(((x0 + x1) / 2, -(z0 + z1) / 2, (y0 + y1) / 2)).slide(int(x0 * 90 + y0 * 700)).tint([t] * 3)))
def thorns(x0, x1, y, z, n, seed):
    q = rng(seed); g = G()
    for i in range(n):
        t = np.linspace(0, 1, 15); a = q.uniform(0, TAU, 4); p = np.stack([x0 + (x1 - x0) * t, -(z + .035 * np.sin(t * q.uniform(9, 17) + a[0]) + .02), y + .035 * np.sin(t * q.uniform(8, 16) + a[1])], 1); g.add('bronze', tube(p, .011, 5), col=(.5, .5, .5))
        for s in q.uniform(.02, .98, 9): c = np.array([np.interp(s, t, p[:, j]) for j in range(3)]); d = q.normal(size=3) * [.6, 1, 1]; d /= np.linalg.norm(d); g.add('bronze', tube([c, c + d * .055], [.007, .001], 4, False), col=(.7, .7, .7))
    return g

def gates():
    """(the frame and all that is fixed, the left leaf, the right leaf). Each leaf's origin is its hinge at the sill."""
    P = bake(); at = places(P); g = G(); q = rng(77); OUT = 2.0
    for s in (-1, 1):
        a = lambda x0, x1: (x0, x1) if s > 0 else (-x1, -x0)
        g += slab(*a(1.13, 1.63), SILL, 5.0, -.5, .26, .01, .42); g += plate(P, at, 'east' if s > 0 else 'west', 4200, (1.16 if s > 0 else -1.58, .72, .255))
        g += slab(*a(1.13, 1.66), SILL, .70, .20, .36); g += slab(*a(1.11, 1.68), .66, .73, .20, .40, .02, .6); g += slab(*a(1.11, 1.68), 4.32, 4.44, .20, .38, .02, .6); g += slab(*a(1.13, 1.17), .7, 4.35, .2, .315, .008, .6); g += slab(*a(1.57, 1.61), .7, 4.35, .2, .315, .008, .6)
        for i, (x, r, z) in enumerate(((1.665, .035, .30), (1.735, .055, .33), (1.825, .040, .30), (1.905, .060, .26), (1.972, .032, .18))): # the bundled shafts at the edges
            f = [(r * 1.5, .26), (r * 1.55, .34), (r * 1.1, .38), (r, .44)] + [(r * (1 + .05 * np.sin(y * 7 + i)), y) for y in np.linspace(.6, 4.3, 7)] + [(r * 1.1, 4.42), (r * 1.6, 4.50), (r * 1.5, 4.56), (0, 4.57)]; g.add('bronze', lathe(f, 10).at((s * x, -z, 0)), col=(.5, .5, .5))
        g += slab(*a(1.60, OUT), SILL, 5.0, -.5, .24, .02, .36); g += slab(*a(1.62, OUT + .03), 4.55, 4.70, .1, .42, .02, .55)
        g += slab(*a(1.08, 1.70), 4.44, 4.80, .20, .33, .01, .42)
    g += slab(-OUT - .12, OUT + .12, 0, .13, -.5, .78, .02, .45); g += slab(-OUT - .05, OUT + .05, .13, SILL, -.5, .62, .02, .5) # two steps
    g += slab(-1.16, 1.16, HEAD, LEDGE, -.5, .46, .025, .6); g += slab(-1.13, 1.13, HEAD - .05, HEAD, -.1, .36, .015, .5) # the ledge over the doors
    g += plate(P, at, 'tympanum', 13000, (-1.14, LEDGE, -.30)); g += slab(-1.2, 1.2, LEDGE, 4.9, -.52, -.36, .01, .3)
    g += slab(-OUT, OUT, 4.84, 5.14, -.5, .30, .015, .4); g += plate(P, at, 'heads', 6500, (-1.6, 4.855, .295)); g += thorns(-1.62, 1.62, 4.83, .36, 5, 3); g += thorns(-1.1, 1.1, LEDGE + .02, .40, 3, 5)
    for i, (y0, y1, z, x) in enumerate(((5.12, 5.18, .42, .05), (5.18, 5.27, .52, .10), (5.27, 5.33, .60, .16), (5.33, 5.37, .55, .12))): g += slab(-OUT - x, OUT + x, y0, y1, -.5, z, .014, .5 + .04 * (i % 2))
    g += slab(-.72, .72, 5.37, 5.44, -.35, .42, .03, .5)
    # the three shades: one man three times, seen from three sides, their hands meeting
    v = D.shade(); m = v * [1, 1, 1]; 
    for x, z, yaw in ((-.36, .02, 58), (0., -.06, 6), (.38, .06, -62)): g += stand(m, .56, (x, 5.44, z), yaw, tris=3600)
    # the thinker on his rock
    g += stand(D.thinker(), .66, (0, LEDGE + .03, .20), -14, tris=6500); r = ball(.21, 14, (1.15, .85, .72)); g.add('bronze', M(r.v + r.n * (noise(r.v, .12, 3, 3) * .03)[:, None], r.n, r.uv, r.f).at((0, -.10, LEDGE + .14)), col=(.45, .45, .45)); g += slab(-.30, .30, LEDGE, LEDGE + .04, -.05, .52, .015, .5)
    # some who have come right out of the metal
    for what, seed, k, p, yaw, roll in (('hide', 3, .50, (-.92, LEDGE + .43, .10), 40, 6), ('reach', 14, .47, (.90, LEDGE + .45, .10), -35, -8), ('kneel', 8, .50, (-.55, LEDGE + .28, .13), 30, 0), ('crouch', 6, .50, (.57, LEDGE + .26, .16), -30, 0), ('reach', 24, .50, (1.40, 4.02, .40), -20, -10), ('crouch', 27, .52, (-1.40, 4.70, .40), 25, 0), ('crouch', 32, .50, (1.42, 4.70, .40), -20, 0)): g += stand(D.writhe(rng(seed), what), k, p, yaw, roll, 2500)
    leaves = []
    for s, n in ((-1, 'left'), (1, 'right')):
        x0 = 0 if s < 0 else -LEAF_W; l = plate(P, at, n, 17000, (x0, 0, 0)) + slab(x0 + .004, x0 + LEAF_W - .008, 0, HEAD - SILL, -.12, .006, .006, .3); d = x0 + (0 if s < 0 else 0)
        spill = ((('fall', 41, .54, (.50, 2.35, .24), 25, 160), ('hang', 44, .50, (.78, 1.62, .22), -20, 12), ('crawl', 47, .52, (.42, .93, .20), 65, 10)) if s < 0 else (('fall', 52, .56, (.62, 2.10, .24), 0, 200), ('reach', 55, .50, (.35, 1.25, .22), 25, -12), ('arch', 58, .52, (.70, 2.95, .22), 50, 35)))
        for what, seed, k, p, yaw, roll in spill: l += stand(D.writhe(rng(seed), what), k, (d + p[0], p[1], p[2]), yaw, roll, 2700)
        leaves.append(l)
    return g, leaves[0], leaves[1]
