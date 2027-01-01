"""Newent before shop fronts: every house of the centre and every far house type again, as they might have stood about 1650.

    blender -b --python old_town.py -- town.json OUTFOLDER [first last]      same file names and places as townkit.py's, so they swap one for one
    python old_town.py town.json OUTFOLDER types                             the far types of land.py (SM_Type_00 and on)
    python old_town.py town.json - STILL.png x z yaw [width samples]         a look
Oak frames, rubble stone and limewash; leaded lights, plank doors; clay tiles or thatch (slot M_straw, as in the settlement). For shots 10 and 12 (Danny, 1 January 2027)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
import townkit as tk
from townkit import House, CBag, UP, tiles as clay_tiles
from real import beam, slab
OAK = (.30, .23, .17)
def thatch(bag, o, along, up, length, slope, r, *_, keep=None):
    """A thick combed coat over one slope: a soft sheet with a rounded eave, and loose straws on it."""
    along, up = np.array(along, float), np.array(up, float); up /= np.linalg.norm(up); n = np.cross(along, up); n /= np.linalg.norm(n); O = np.array(o, float); T = .30
    wave = lambda x, y: .035 * np.sin(x * 1.9 + y * .7 + ph[0]) + .025 * np.sin(x * 4.3 - y * 1.1 + ph[1]) + .02 * np.sin(y * 5.2 + ph[2]) - .05 * np.sin(np.pi * np.clip(x / length, 0, 1)); ph = r.random(3) * 6.28
    X, Y = np.linspace(0, length, max(3, int(length / .12))), np.linspace(0, slope, max(3, int(slope / .12))); x, y = np.meshgrid(X, Y); lim = (lambda a, b: keep(a.ravel(), b.ravel()).reshape(a.shape)) if keep else lambda a, b: np.ones(a.shape, bool)
    h = T * np.sqrt(np.clip(y / .35, 0, 1)) + wave(x, y) + r.normal(0, .008, x.shape); V = O + x[..., None] * along + y[..., None] * up + h[..., None] * n; i = np.arange(x.size).reshape(x.shape); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1); cx, cy = (x[:-1, :-1] + x[1:, 1:]) / 2, (y[:-1, :-1] + y[1:, 1:]) / 2; F = F[lim(cx, cy)]
    bag.raw(V.reshape(-1, 3), F, np.stack([x, y], -1).reshape(-1, 2)[F], .5 + .25 * r.random(x.size))
    for e, sg in ((0., 1), (length, -1)): # the cut ends at the gables
        if keep: continue
        j = np.where(x.ravel() == (X[0] if sg > 0 else X[-1]))[0]; a = V.reshape(-1, 3)[j]; b = O + e * along + Y[:, None] * up - .02 * n; m = len(Y); f = np.array([(q, q + 1, m + q + 1, m + q) for q in range(m - 1)]); bag.raw(np.r_[a, b], f if sg > 0 else f[:, ::-1], np.zeros((m - 1, 4, 2)), np.full(2 * m, .2))
    N = int(length * slope * 420); px, py = r.random(N) * length, (np.floor(r.random(N) * 12) / 12 + r.normal(0, .02, N)).clip(0, 1) * slope; k = lim(px, py); px, py = px[k], py[k]; N = len(px); l = r.uniform(.3, .6, N); w = r.uniform(.006, .012, N); sk = r.normal(0, .08, N); lift = .01 + r.random(N) ** 2 * .05; y1 = np.maximum(py - l, -.12); P = lambda a, b, h: O + a[:, None] * along + b[:, None] * up + h[:, None] * n
    h0, h1 = T * np.sqrt(np.clip(py / .35, 0, 1)) + wave(px, py) + .004, T * np.sqrt(np.clip(y1 / .35, 0, 1)) + wave(px, y1) + lift; V = np.stack([P(px, py, h0), P(px + w, py, h0), P(px + w + sk * l, y1, h1), P(px + sk * l, y1, h1)], 1).reshape(-1, 3); q = np.arange(N * 4).reshape(N, 4)[:, ::-1]; bag.raw(V, q, np.tile([(0, 0), (1, 0), (1, 1), (0, 1)], (N, 1, 1)).astype(float), np.repeat(r.random(N), 4))
class OldHouse(House):
    def __init__(s, p): s.straw = p['roof'] == 'thatch'; super().__init__(p)
    def col(s, k, c):
        if s.straw and k == 'clay': k, c = 'straw', None
        if k not in s.b: s.b[k] = CBag()
        return super().col(k, c)
    def window(s, o, d, bars, trim, sill=True, deep=.11):
        """Oak frame and mullions, small leaded panes, a shutter now and then."""
        x0, x1, z0, z1 = o[:4]; w = x1 - x0; B = lambda a, b, e, f, i, t: s.box('oak', a, b, e, f, d + i, d + t); B(x0 - .07, x1 + .07, z0 - .09, z0, -.10, .05); B(x0 - .05, x1 + .05, z1, z1 + .10, -.10, .035); n = max(2, round(w / .38))
        for i in range(n + 1): x = x0 + w * i / n; B(x - .035, x + .035, z0, z1, -.10, .01)
        g = s.b['glass']; g.tint = (.8, .9, .8); ld = s.col('lead', None)
        for i in range(n):
            a, b = x0 + w * i / n + .035, x0 + w * (i + 1) / n - .035; nx, nz = 3, max(3, round((z1 - z0) / .17))
            for j in range(nz): t = s.r.normal(0, .02, 2); slab(g, s.P(a, z0 + (z1 - z0) * j / nz, d - .06), (s.ux + s.n * t[0]).normalized(), (UP + s.n * t[1]).normalized(), b - a, (z1 - z0) / nz, 0)
            for j in range(1, nz): z = z0 + (z1 - z0) * j / nz; s.box('lead', a, b, z - .005, z + .005, d - .062, d - .052)
            for j in range(1, nx): x = a + (b - a) * j / nx; s.box('lead', x - .005, x + .005, z0, z1, d - .062, d - .052)
        slab(s.col('dark', None), s.P(x0 - .1, z0 - .1, d - .5), s.ux, UP, w + .2, z1 - z0 + .2, 0)
        if s.r.random() < .3 and len(o) > 4 and o[4] == 'w':
            for sg in (-1, 1): a = x0 - .09 - w / 2 if sg < 0 else x1 + .09; [s.box('oak', a + w / 2 * i / 3 + .004, a + w / 2 * (i + 1) / 3 - .004, z0, z1, d + .03, d + .06) for i in range(3)]
    def door(s, o, d, c, light=True):
        x0, x1, z0, z1 = o[:4]; B = lambda a, b, e, f, i, t: s.box('oak', a, b, e, f, d + i, d + t); B(x0 - .06, x0 + .05, z0, z1, -.16, .02); B(x1 - .05, x1 + .06, z0, z1, -.16, .02); B(x0 - .1, x1 + .1, z1 - .06, z1 + .14, -.16, .035); n = 5; a, b = x0 + .05, x1 - .05
        for i in range(n): B(a + (b - a) * i / n + .003, a + (b - a) * (i + 1) / n - .003, z0, z1 - .06, -.14, -.10 + .004 * s.r.random())
        for z in (.35, 1.55): s.box('iron', a, b - .15, z0 + z, z0 + z + .045, d - .10, d - .09, (.03, .03, .032))
        s.box('stone', x0 - .15, x1 + .15, z0 - .20, z0, d - .2, d + .30)
    def chimney(s, x, d, z, h, k, c):
        """One broad stack, with no pots."""
        w, t = .95, .70; h *= .85; k = 'stone' if s.p['wall'] == 'stone' else 'brick'; c = None if k == 'stone' else (.80, .66, .60); s.box(k, x - w / 2, x + w / 2, z - 1.4, z + h, d - t / 2, d + t / 2, c); [s.box(k, x - w / 2 - e, x + w / 2 + e, z + h + i * .08, z + h + i * .08 + .08, d - t / 2 - e, d + t / 2 + e, c) for i, e in enumerate((.04, .08, .05))]; s.box('dark', x - w / 2 + .15, x + w / 2 - .15, z + h + .24, z + h + .25, d - t / 2 + .15, d + t / 2 - .15)
    def lintel(s, o, d, p): s.box('oak', o[0] - .18, o[1] + .18, o[3], o[3] + .17, d - .05, d + .02)
def old(p):
    """The same plot, three or four hundred years younger."""
    r = np.random.default_rng(p['seed'] + 1650); q = {k: p[k] for k in ('w', 'x', 'y', 'z', 'dx', 'dz', 'depth', 'seed', 'first', 'last', 'dist', 'terrace')}; w = 'timber' if p['wall'] == 'timber' or r.random() < .58 else 'stone' if r.random() < .55 else 'plaster'; W = p['w']
    q.update(wall=w, storeys=min(p['storeys'], 2), roof='clay' if p['storeys'] > 2 or r.random() < .45 else 'thatch', paint=dict(timber=[(1., .95, .84), (.97, .88, .72), (1.02, 1., .93), (.93, .80, .62)][r.integers(4)], plaster=[(.96, .90, .76), (.92, .80, .60)][r.integers(2)]).get(w), trim=OAK, sag=float(r.uniform(.04, .09)), windows=1 if W < 5.5 else max(2, round(W / 3.3)), old=True, band=False, tall=float(r.uniform(-.25, .15)))
    if w == 'timber' and q['storeys'] > 1 and r.random() < .6: q['jetty'] = .35
    if w == 'timber' and q['roof'] == 'clay' and W < 8 and (p.get('cross') or r.random() < .18): q['cross'] = True
    return {k: v for k, v in q.items() if v is not None}
def _tiles(bag, *a, **k): return (thatch if H_[0].straw else clay_tiles)(bag, *a, **k)
H_ = [None]; tk.tiles = _tiles
_build = House.build
def build(s): H_[0] = s; _build(s); sides(s)
def sides(s):
    """The back and the open gables, which a town seen from above shows: frames, windows, a tie and a king post."""
    p, W, D, r = s.p, s.W, s.D, s.r; at, ux, n = s.at, s.ux, s.n; top = tk.STOREY0; H = top + (p['storeys'] - 1) * tk.STOREY1 + .15 + p.get('tall', 0); rise = min(4.2, D / 2 * 1.02); jet = p.get('jetty', 0); T = p['wall'] == 'timber'; F = [(s.P(W, 0, -D), -ux, -n, W, 0)]
    if p['first']: F.append((s.P(0, 0, -D), n, -ux, D, 1))
    if p['last']: F.append((s.P(W, 0, 0), -n, ux, D, 1))
    for a, u, m, L, gable in F:
        s.at, s.ux, s.n = a, u, m; c = max(1, round(L / 4.2))
        for k in range(p['storeys']):
            z0, z1 = (.35, top) if k == 0 else (top + (k - 1) * tk.STOREY1, H if k == p['storeys'] - 1 else top + k * tk.STOREY1); hs = []
            for i in range(c):
                if r.random() < (.35 if gable else .7): x = L * (i + .5) / c + r.uniform(-.3, .3); w = r.uniform(.35, .5); b = z0 + .75; hs.append((x - w, x + w, b, min(b + .95, z1 - .3)))
            T and s.timber(0, L, z0, z1, 0, hs, r.random() < .25); [s.window(h, .11, None, None) for h in hs]
        if gable and T:
            o = s.b['oak']; beam(o, s.P(0, H + .02, .01), s.P(L, H + .02, .01), .24, .14, s.n, .01); beam(o, s.P(L / 2, H, .01), s.P(L / 2, H + rise - .35, .01), .2, .13, s.n, .01)
            for q in (.25, .75): beam(o, s.P(L * q, H, .01), s.P(L * q, H + rise * .46, .01), .16, .12, s.n, .01)
            beam(o, s.P(L * .24, H + rise * .46, .01), s.P(L * .76, H + rise * .46, .01), .17, .13, s.n, .01)
            for q in (0, 1): beam(o, s.P(L * q, H - .02, .015), s.P(L / 2, H + rise - .1, .015), .2, .12, s.n, .01)
    s.at, s.ux, s.n = at, ux, n
OldHouse.build = build
def types(T, out):
    """The far houses: widths as in land.py, so its places fit."""
    import land
    os.makedirs(out, exist_ok=True)
    for i, t in enumerate(land.TYPES):
        p = old(dict(dict(storeys=2, x=0., y=0., z=0., dx=1., dz=0., depth=8., seed=7919 * (900 + i), first=True, last=True, dist=0, terrace='type'), **t)); p['roof'] = ('thatch', 'clay')[i % 2]; p.pop('cross', None); save(p, f'SM_Type_{i:02d}', out)
def save(p, name, out): bpy.ops.wm.read_factory_settings(use_empty=True); O = OldHouse(p).make(); bpy.context.view_layer.objects.active = O[0]; [o.select_set(True) for o in O]; bpy.ops.object.join(); o = O[0]; o.name = name; bpy.ops.export_scene.fbx(filepath=f'{out}/{name}.fbx', use_selection=True, mesh_smooth_type='FACE', use_triangles=True, colors_type='LINEAR', add_leaf_bones=False, bake_anim=False); print(name, p['wall'], p['roof'], len(o.data.vertices), flush=True)
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; T = json.load(open(A[0]))
    if A[1] == '-':
        import real
        _m = real.materials
        def mats(*a, **k): m = _m(*a, **k); q = bpy.data.materials.new('straw'); q.use_nodes = True; n = q.node_tree; at, rp = n.nodes.new('ShaderNodeAttribute'), n.nodes.new('ShaderNodeValToRGB'); at.attribute_name = 'Col'; rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (.10, .085, .06, 1), (.30, .22, .11, 1); n.links.new(at.outputs['Alpha'], rp.inputs[0]); n.links.new(rp.outputs[0], n.nodes['Principled BSDF'].inputs['Base Color']); m['straw'] = q; return m
        real.materials = mats; bpy.ops.wm.read_factory_settings(use_empty=True); T['plots'] = [old(p) for p in T['plots']]; tk.House = OldHouse; tk.look(T, A[2], *map(float, A[3:6]), *map(int, A[6:8]))
    elif A[2:3] == ['types']: types(T, A[1])
    else:
        os.makedirs(A[1], exist_ok=True)
        for p in T['plots'][slice(*(map(int, A[2:4]) if A[2:] else (0, 999)))]: save(old(p), f"SM_{p['terrace']}_{p['seed'] // 7919}".replace('-', '_'), A[1])
