"""The onions of the life rules: python onions.py [red-1 red-2 red-3 green-1 green-2]

Each is grown as a very detailed mesh with its colours painted on the points, then thinned and
baked in Blender. The splits in the red ones, and the leaves of the green ones, glow a little,
so that they can be told apart in the dark. Metres, z up, standing on z = 0.
"""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'statues', 'src'))
import bpy, kit
kit.OUT = os.environ.get('OUT', os.path.join(HERE, '..', 'model')); TAU = 2 * np.pi
NEAR, FAR = (9000, 1024), (1100, 256)

smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda t, a, b: a * (1 - t[..., None]) + np.asarray(b, float) * t[..., None]
wrap = lambda a: (a + np.pi) % TAU - np.pi


class Body:
    """Points, triangles, and what is painted on each point: colour, glow (both linear) and roughness."""
    def __init__(s): s.v, s.f, s.c, s.g, s.r, s.n = [], [], [], [], [], 0
    def add(s, v, f, c, g=0., r=.6):
        k = len(v); s.v.append(v); s.f.append(f + s.n); s.n += k; s.c.append(np.broadcast_to(c, (k, 3))); s.g.append(np.broadcast_to(g, (k, 3))); s.r.append(np.broadcast_to(r, (k,)))
    def sheet(s, P, c, g=0., r=.6):
        """A closed tube of points (rows, columns, 3), its ends filled."""
        v, f = kit.grid(P); full = lambda a, w: np.concatenate([(b := np.broadcast_to(a, P.shape[:2] + ((w,) if w else ())).reshape((-1, w) if w else -1)), b[:1], b[-1:]]); s.add(v, f, full(c, 3), full(g, 3), full(r, 0))
    def done(s): return [np.concatenate(q) for q in (s.v, s.f, s.c, s.g, s.r)]


def tube(path, radius, n):
    """Rings round a path, without twist. Returns the points and the angle of each column."""
    p = np.asarray(path, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); x = np.cross((.3, 1, .1), t[0]); a = np.linspace(0, TAU, n, endpoint=False); out = []
    for q, d, r in zip(p, t, np.broadcast_to(radius, len(p))): x = x - d * (x @ d); x /= np.linalg.norm(x); y = np.cross(d, x); out.append(q + r * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y))
    return np.array(out), a


def red(seed):
    """A prize red onion that has split its skin, with something hot inside."""
    q = np.random.default_rng(seed); B = Body(); R = .150 * q.uniform(.95, 1.06); squat = q.uniform(.80, .90)
    # the outline from the root plate up over the shoulder into the neck
    prof = np.array([(.0, .010), (.10, .004), (.30, .0), (.62, .16), (.90, .46), (1., .80), (.95, 1.14), (.76, 1.44), (.48, 1.66), (.26, 1.80), (.17, 1.94), (.135, 2.14), (.12, 2.36), (.10, 2.52)]) * [R, R * squat]
    p = kit.resample(prof, .0011, 3); a = np.linspace(0, TAU, 860, endpoint=False); h = np.linspace(0, 1, len(p)); z = p[:, 1:2] / (R * squat); A = a[None] + 0 * z; turn = A + .22 * z * np.sin(z * 2 + seed) # the veins lean as they climb
    unit = np.stack([np.cos(turn), np.sin(turn), z + 0 * A], -1); at = unit.reshape(-1, 3); nz = lambda sc, k, o=4: kit.noise(at * [1, 1, .16] if sc < .3 else at, sc, seed * 10 + k, o).reshape(A.shape)
    r = p[:, :1] + 0 * A; belly = smooth(z, .02, .35) * smooth(z, 1.86, 1.35); neck = smooth(z, 1.62, 1.95)
    vein = kit.noise(np.stack([np.cos(turn) * 6, np.sin(turn) * 6, z * .18 + 0 * A], -1).reshape(-1, 3), 1., seed + 3, 4).reshape(A.shape); lines = np.abs(vein) ** .6; fine = kit.noise(np.stack([np.cos(turn) * 26, np.sin(turn) * 26, z * .5 + 0 * A], -1).reshape(-1, 3), 1., seed + 4, 3).reshape(A.shape)
    lump = kit.noise(unit.reshape(-1, 3), 1.3, seed + 1, 2).reshape(A.shape); d = .010 * lump * belly + (.0014 * (lines - .5) + .0004 * fine) * belly
    # skin: dry and papery outside, torn away in places down to the shining layer under it
    tear = nz(.9, 5) + .35 * nz(.25, 6); bare = smooth(tear, .16, .19) * belly; lip = np.exp(-((tear - .165) / .028) ** 2) * belly; d += -.0022 * bare + .0030 * lip
    dry = np.array([.115, .018, .030]); under = np.array([.200, .010, .058]); c = mix(smooth(nz(.6, 7), -.3, .5), np.broadcast_to(dry, A.shape + (3,)), (.23, .060, .050)); c = mix(smooth(lines, .55, .05) * .65, c, (.045, .006, .014)); c = c * (1 + .55 * fine)[..., None]; c = mix(smooth(nz(.35, 8), .15, .6) * .5, c, (.34, .135, .085)); c = mix(bare, c, under * (1 + 1.3 * smooth(vein, 0, .5) + .5 * fine)[..., None]); c = mix(lip * .7, c, (.36, .17, .11))
    rough = .62 - .20 * bare + .12 * lip
    # splits, from the shoulder down, their edges curled back
    n = 3 + seed % 2; glow = np.zeros(A.shape + (3,)); base = q.uniform(0, TAU)
    for i in range(n):
        lo, hi = q.uniform(.16, .5), q.uniform(1.35, 1.66); mid = base + i * TAU / n + q.uniform(-.3, .3); w = q.uniform(.010, .021) * np.clip(np.sin(np.pi * np.clip((z - lo) / (hi - lo), 0, 1)), 0, 1) ** .7
        path = mid + .13 * np.sin(z * 4.3 + i * 2 + seed) + .05 * np.sin(z * 13 + i) + .012 * np.sin(z * 47 + i * 3); e = np.abs(wrap(A - path)) * p[:, :1]; jag = .0035 * nz(.12, 20 + i); inside = smooth(e + jag, w + .0012, w * .55) * (w > .002); curl = np.exp(-((e + jag - w - .003) / .0042) ** 2) * smooth(w, .002, .008)
        depth = .030 * np.sqrt(np.clip(1 - (e / np.maximum(w, 1e-4)) ** 2, 0, 1)) * smooth(w, .001, .012); rings = .5 + .5 * np.sin(depth * 900); d += .0062 * curl - depth * inside
        c = mix(curl * .75, c, (.30, .13, .10)); c = mix(inside, c, mix(rings, np.broadcast_to([.42, .02, .06], A.shape + (3,)), (.75, .30, .34))); rough = rough * (1 - inside) + .55 * inside
        hot = np.clip(depth / .030, 0, 1) * inside; glow += (hot ** 1.3)[..., None] * [1., .045, .035] + (hot ** 4)[..., None] * [.0, .28, .06] + (np.exp(-np.maximum(e - w, 0) / .010) * smooth(w, .002, .012) * (1 - inside) * .09)[..., None] * [1., .03, .05]
    # the neck dries into straw, twisted and bent over
    d += neck * .0030 * np.sin(turn * 9 + z * 9) + neck * .002 * nz(.2, 9); c = mix(neck * .85, c, mix(smooth(vein, -.3, .4), np.broadcast_to([.20, .10, .06], A.shape + (3,)), (.42, .27, .15))); rough = np.maximum(rough, neck * .85)
    c = mix(smooth(z, .16, .0) + 0 * A, c, (.10, .065, .045)); c = mix(smooth(nz(.5, 11) - z * .55, -.05, .35) * .75, c, (.035, .026, .019)); c = c * (.86 + .28 * smooth(nz(.1, 12), -.5, .5))[..., None]
    rr = np.maximum(r + d, .0008); P = np.stack([np.cos(A) * rr, np.sin(A) * rr, p[:, 1:2] + 0 * A - .3 * d * smooth(z, .4, 0.)], -1); bend = q.uniform(0, TAU); k = (np.clip(z - 1.75, 0, None) ** 1.7 * R * .75); P[..., 0] += k * np.cos(bend); P[..., 1] += k * np.sin(bend); P[..., 2] -= k * .55
    P[-1] = P[-1].mean(0) + (P[-1] - P[-1].mean(0)) * .5; B.sheet(P, np.clip(c, 0, 1), np.clip(glow, 0, 1), np.clip(rough, .4, 1))
    for i in range(46): # dead roots
        t = np.linspace(0, 1, 26); w = q.uniform(0, TAU); s = q.uniform(.015, .036); l = q.uniform(.05, .13); u = w + .8 * t * q.normal(); path = np.stack([np.cos(u) * (s + l * t), np.sin(u) * (s + l * t), .010 + .012 * np.sin(t * 5 + i) * t - .016 * t], 1); T, _ = tube(path, .0021 * (1 - .75 * t), 7); B.sheet(T, np.array([.27, .19, .12]) * q.uniform(.5, 1.1), 0., .9)
    # it leans, so that no two stand alike
    v, f, c, g, r = B.done(); lean = np.radians(q.uniform(8, 20)); w = q.uniform(0, TAU); y = np.array([np.cos(w), np.sin(w), 0]); K = np.cross(np.eye(3), y) * -1; M = np.eye(3) + np.sin(lean) * K + (1 - np.cos(lean)) * K @ K; v = v @ M.T; v[:, 2] -= np.percentile(v[:, 2], .6) + .012; return v, f, c, g, r


def green(seed):
    """A clump of green onions that has pushed up through the ground."""
    q = np.random.default_rng(seed); B = Body(); n = 9
    # broken earth round their feet
    a = np.linspace(0, TAU, 300, endpoint=False); s = np.linspace(0, 1, 90)[:, None]; X, Y = np.cos(a) * s, np.sin(a) * s; pt = np.stack([X, Y, 0 * X], -1).reshape(-1, 3); big = kit.noise(pt, .7, seed, 3).reshape(X.shape); small = kit.noise(pt, .16, seed + 1, 3).reshape(X.shape); rim = .17 * (1 + .22 * big); H = .050 * (1 - s ** 2.2) + (.018 * np.abs(big) + .012 * small) * smooth(1 - s, 0, .35) + .007 * smooth(1 - s, 0, .2) * (crumb := kit.noise(pt, .045, seed + 2, 4).reshape(X.shape)) - .02 * smooth(s, .8, 1.)
    P = np.stack([X * rim, Y * rim, H], -1)[::-1]; B.sheet(P, mix(smooth(small[::-1], -.4, .5), np.broadcast_to([.022, .015, .010], X.shape + (3,)), (.075, .052, .034)) * (1 + .7 * crumb[::-1])[..., None], 0., .95)
    for i in range(n):
        w = i * 2.4 + q.uniform(-.3, .3); o = .058 * np.sqrt((i + .4) / n); foot = np.array([np.cos(w) * o, np.sin(w) * o, .028]); out = np.array([np.cos(w), np.sin(w)]); lean = q.uniform(.05, .22) + o * 1.6; size = q.uniform(.85, 1.15); stem = .15 * size
        t = np.linspace(0, 1, 170); path = foot + np.stack([out[0] * lean * stem * t ** 1.3, out[1] * lean * stem * t ** 1.3, stem * t], 1); r = (.0105 + .0085 * np.exp(-((t - .10) / .15) ** 2) - .0015 * t) * size; T, an = tube(path, r, 96); A = np.broadcast_to(an, T.shape[:2]); tt = t[:, None] + 0 * A
        rib = .5 + .5 * np.sin(A * 17 + 1.5 * np.sin(tt * 5)); T += (T - path[:, None]) * (.035 * rib * smooth(tt, .1, .3))[..., None]; v = kit.noise(np.stack([np.cos(A), np.sin(A), tt], -1).reshape(-1, 3), .5, seed * 7 + i, 3).reshape(A.shape)
        c = mix(smooth(tt + .10 * v, .28, .95), np.broadcast_to([.74, .74, .62], A.shape + (3,)), (.20, .42, .085)); c = mix(rib * .16, c, (.40, .52, .26)); c = mix(smooth(.16 - tt + .1 * v, 0, .2) * .8, c, (.10, .07, .045)); g = smooth(tt, .2, 1.)[..., None] * [.018, .080, .010]; B.sheet(T, c * (1 + .25 * v)[..., None], g, .38 + .2 * rib)
        tip = path[-1]; m = q.integers(3, 5)
        for j in range(m): # hollow leaves, some of them kinked and hanging
            u = w + j * TAU / m + q.uniform(-.4, .4); d = np.array([np.cos(u), np.sin(u)]) * .55 + out * .45; L = q.uniform(.24, .40) * size; t = np.linspace(0, 1, 200); fold = q.random() < .34; k = q.uniform(.45, .7); ang = q.uniform(.10, .30) + t * q.uniform(.1, .55) + (smooth(t, k - .03, k + .03) * q.uniform(1.4, 2.0) if fold else 0)
            step = L / 199; run = np.cumsum(np.sin(ang)) * step; up = np.cumsum(np.cos(ang)) * step; path = tip - [0, 0, .035] + np.stack([d[0] * run, d[1] * run, up], 1); r = .0078 * size * (smooth(t, -.25, .22)) * (1 - t ** 3.2 * .93); r = r * (1 - .45 * np.exp(-((t - k) / .025) ** 2)) if fold else r
            T, an = tube(path, r, 64); A = np.broadcast_to(an, T.shape[:2]); tt = t[:, None] + 0 * A; rib = .5 + .5 * np.sin(A * 13); T += (T - path[:, None]) * (.05 * rib)[..., None]; v = kit.noise(np.stack([np.cos(A), np.sin(A), tt * 3], -1).reshape(-1, 3), .7, seed * 90 + i * 7 + j, 3).reshape(A.shape)
            c = mix(smooth(tt, 0, .35), np.broadcast_to([.17, .37, .07], A.shape + (3,)), (.045, .140, .034)); c = mix(rib * .30, c, (.13, .30, .12)); c = mix(smooth(v, .1, .8) * .3, c, (.10, .24, .15)); old = smooth(tt + .07 * v, .90, .99) * (1 if fold or q.random() < .5 else .3); c = mix(old, c, (.36, .27, .10)); g = ((1 - old) * (.45 + .55 * smooth(v, -.5, .5)))[..., None] * [.018, .090, .012]; B.sheet(T, c * q.uniform(.75, 1.2) * (1 + .3 * v)[..., None], g, .36 + .25 * old)
    return B.done()


def paint(ob, c, g, r):
    """The painted points as a Blender material. Returns it, and a switch to the glow alone."""
    for name, a in (('col', c), ('glow', g), ('rough', np.repeat(r[:, None], 3, 1))): ob.data.color_attributes.new(name, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[a, np.ones(len(a))].astype(np.float32).ravel())
    N = kit.Nodes('onion'); at = {}
    for k in ('col', 'glow', 'rough'): at[k] = N.new('ShaderNodeVertexColor', layer_name=k).outputs[0]
    N.link(at['col'], N.bsdf.inputs['Base Color']); N.link(N.grey(at['rough']), N.bsdf.inputs['Roughness']); return N.mat, lambda: N.link(at['glow'], N.bsdf.inputs['Base Color'])


def make(name):
    kind, seed = name.split('-'); v, f, c, g, r = (red if kind == 'red' else green)(int(seed)); print(name, len(f), 'triangles before thinning; size', np.round(np.ptp(v, 0), 3), flush=True); tall = float(v[:, 2].max())
    for suffix, (tris, size) in (('', NEAR), ('-far', FAR)):
        kit.fresh(); hi = kit.mesh('high', v, f); mat, glowing = paint(hi, c, g, r); a, b = kit.thin(v, f, tris); vm, idx, uv, use = kit.unwrap(a, b, size); lo = kit.mesh('low', a, vm[idx], uv, idx.ravel()); pics = kit.bake(hi, lo, size, mat, .006); glowing(); light = only(hi, lo, size, mat)
        orm = np.stack([pics['AO'][..., 0], pics['ROUGHNESS'][..., 0], np.zeros((size, size), np.uint8)], -1); G = kit.Glb(); G.d['asset']['generator'] = 'Newent onions'
        m = G.material('onion', pics['DIFFUSE'], pics['NORMAL'], orm, emissiveTexture=G.tex(light), emissiveFactor=[1., 1., 1.]); P, n, u, t, i = kit.corners(lo); n, t = sound(P, n, t); G.mesh(name, [(P, n, u, None if suffix else t, None, i, m)], dict(tall=round(tall, 3))); G.save(f'{kit.OUT}/{name}{suffix}.glb')


def sound(P, n, t):
    """Thinning can leave a sliver whose points face nowhere, which the game would draw as a glaring white spot: they face outwards instead."""
    bad = np.linalg.norm(n, axis=1) < .5; out = P - P.mean(0); n = np.where(bad[:, None], out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6), n); d = t[:, :3]; flat = (np.linalg.norm(d, axis=1) < .5) | bad
    side = np.cross(n, [0, 0, 1.]) + [1e-3, 0, 0]; side /= np.linalg.norm(side, axis=1, keepdims=True); return n, np.c_[np.where(flat[:, None], side, d), np.where(t[:, 3] < 0, -1., 1.)]


def only(hi, lo, size, mat):
    """The colour pass by itself, for the glow."""
    sc = bpy.context.scene; node = lo.data.materials[0].node_tree.nodes.active; img = bpy.data.images.new('glow', size, size); node.image = img; hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo; sc.cycles.samples = 4; bpy.ops.object.bake(type='DIFFUSE')
    a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a); return (a.reshape(size, size, 4)[::-1, :, :3] * 255 + .5).clip(0, 255).astype(np.uint8)


if __name__ == '__main__':
    for n in sys.argv[1:] or ['red-1', 'red-2', 'red-3', 'green-1', 'green-2']: make(n)
