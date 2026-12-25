"""The onions of the life rules: python onions.py [green-1 green-2]

Each is grown as a very detailed mesh with its colours painted on the points, then thinned and
baked in Blender. The leaves glow a little, so that they can be
found in the dark. Metres, z up, standing on z = 0.
"""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'statues', 'src'))
import bpy, kit
kit.OUT = os.environ.get('OUT', os.path.join(HERE, '..', 'model')); TAU = 2 * np.pi
NEAR, FAR = (9000, 1024), (1100, 256)

smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda t, a, b: a * (1 - t[..., None]) + np.asarray(b, float) * t[..., None]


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
    v, f, c, g, r = green(int(name.split('-')[1])); print(name, len(f), 'triangles before thinning; size', np.round(np.ptp(v, 0), 3), flush=True); tall = float(v[:, 2].max())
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
    for n in sys.argv[1:] or ['green-1', 'green-2']: make(n)
