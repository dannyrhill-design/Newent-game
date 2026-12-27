"""Everything round the middle of Newent: ten kilometres of real hills with their fields, hedges and woods, every other house, the roads.

    python land.py TOWN.json WORLD.json TILES OUT          (TILES: a folder for the public height tiles, fetched when missing)
Heights: Environment Agency lidar through the public terrain tiles; houses, roads, water: map/public/data/world.json. Fields and woods beyond the town are invented.
OUT: SM_Country.glb (a sheet, vertex colour: field tint, alpha = wood), SM_Roads.glb, houses/SM_Type_*.fbx, trees/SM_Tree_*.glb and places/*.f32 with places.json
(rows of 12 float32: a 3 x 4 matrix, metres, x east, y north, z up, like the settlement's)."""
import json, math, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from mathutils import Vector
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
LAT, LON = 51.9303, -2.4049; KX, KY = 111320 * math.cos(math.radians(LAT)), 111250; Z = 14
class Hills:
    def __init__(s, folder, T, base, reach=5200):
        from skimage.io import imread
        os.makedirs(folder, exist_ok=True); f = lambda la, lo: ((lo + 180) / 360 * 2 ** Z, (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * 2 ** Z); (a, b), (c, d) = f(LAT + reach / KY, LON - reach / KX), f(LAT - reach / KY, LON + reach / KX); s.X0, s.Y0 = int(a), int(b); rows = []
        for y in range(s.Y0, int(d) + 1):
            r = []
            for x in range(s.X0, int(c) + 1):
                p = f'{folder}/{Z}_{x}_{y}.png'
                if not os.path.exists(p): urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png', p)
                q = imread(p)[..., :3].astype(np.float32); r.append(q[..., 0] * 256 + q[..., 1] + q[..., 2] / 256 - 32768)
            rows.append(np.concatenate(r, 1))
        s.M = gaussian_filter(np.concatenate(rows), 1.); s.b = T['box']; s.H = np.array(T['height']).reshape(s.b['z1'] - s.b['z0'] + 1, -1); s.base = 0.; gx, gz = np.meshgrid(np.arange(-120, 200, 10.), np.arange(-220, 70, 10.)); s.base = float(np.median(s.far(gx, gz) - s.near(gx, gz)))
    def near(s, x, z): return map_coordinates(s.H, [np.asarray(z, float) - s.b['z0'], np.asarray(x, float) - s.b['x0']], order=1, mode='nearest')
    def far(s, x, z): lo, la = LON + np.asarray(x) / KX, LAT - np.asarray(z) / KY; n = 2 ** Z * 256; return map_coordinates(s.M, [(1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n - s.Y0 * 256 - .5, (lo + 180) / 360 * n - s.X0 * 256 - .5], order=1, mode='nearest') - s.base
    def out(s, x, z): b = s.b; return np.maximum(np.maximum(b['x0'] - x, x - b['x1']), np.maximum(b['z0'] - z, z - b['z1'])) # metres outside the surveyed middle
    def __call__(s, x, z): w = np.clip(s.out(x, z) / 90 + .55, 0, 1); w = w * w * (3 - 2 * w); return s.far(x, z) * w + s.near(x, z) * (1 - w)
def sheet(name, V, F, uv, col, mat, out):
    me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); k = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F), dtype=np.int32) * k); me.update(); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.uv_layers.new(name='uv').data.foreach_set('uv', uv[F.ravel()].astype(np.float32).ravel()); me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', col.astype(np.float32).ravel()); me.color_attributes.active_color = me.color_attributes['Col']
    [me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m)) for m in ([mat] if isinstance(mat, str) else mat)]; o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def glb(objs, path): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_materials='EXPORT'); [bpy.data.objects.remove(o) for o in objs]
def matrices(xyz, yaw, sx, sy=None, sz=None):
    sy = sx if sy is None else sy; sz = sx if sz is None else sz; c, s = np.cos(yaw), np.sin(yaw); M = np.zeros((len(xyz), 3, 4), np.float32); M[:, 0, 0], M[:, 0, 1], M[:, 1, 0], M[:, 1, 1], M[:, 2, 2] = c * sx, -s * sy, s * sx, c * sy, sz; M[:, :, 3] = xyz; return M
class Fields:
    """Crooked fields of two to six hectares: every point knows its field and how far off the hedge is."""
    def __init__(s, r, R=5200, d=205.): g = np.arange(-R - 400, R + 400, d); x, z = np.meshgrid(g, g); s.P = np.stack([x.ravel(), z.ravel()], 1) + r.uniform(-.42, .42, (x.size, 2)) * d; s.t = cKDTree(s.P); n = len(s.P); s.kind = r.choice(6, n, p=(.38, .2, .14, .12, .06, .10)); s.tint = r.uniform(.8, 1.2, n)
    def __call__(s, x, z): q = np.stack([x, z], -1).reshape(-1, 2); q = q + 14 * np.sin(q[:, ::-1] / 47); d, i = s.t.query(q, k=2); a, b = s.P[i[:, 0]], s.P[i[:, 1]]; e = ((d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(a - b, axis=1) + 1e-6)); return i[:, 0].reshape(np.shape(x)), e.reshape(np.shape(x)), i[:, 1].reshape(np.shape(x))
CROP = np.array([(.075, .115, .030), (.055, .100, .028), (.30, .235, .115), (.135, .092, .058), (.36, .33, .06), (.030, .048, .018)]) # pasture, ley, stubble, plough, rape, wood
def country(H, W, f, r, out):
    s = [1000.]; st = 5.
    while s[-1] < 5000: st = min(st * 1.03, 26); s.append(s[-1] + st)
    g = np.concatenate([-np.array(s[:0:-1]), np.arange(-1000, 1001, 5.), s[1:]]); x, z = np.meshgrid(g, g); y = H(x, z); i, e, _ = f(x, z); town = np.clip((1050 - np.hypot(x + 20, z - 60)) / 160, 0, 1); k = f.kind[i]; c = CROP[k] * f.tint[i][..., None]; lawn = np.array((.062, .098, .030)); c = c * (1 - town[..., None]) + lawn * town[..., None]; edge = np.clip(1 - e / 3, 0, 1)[..., None] * (1 - town[..., None]); c = c * (1 - edge * .6) + np.array((.05, .07, .025)) * edge * .6; wood = ((k == 5) & (town < .3)).astype(float); inside = H.out(x, z) < -6; y = np.where(inside, y - 3.5, y)
    n = len(g); V = np.stack([x, -z, y], -1).reshape(-1, 3); q = np.arange(n * n).reshape(n, n); F = np.stack([q[1:, :-1], q[1:, 1:], q[:-1, 1:], q[:-1, :-1]], -1).reshape(-1, 4); glb([sheet('SM_Country', V, F, V[:, :2] / 2, np.concatenate([c, wood[..., None]], -1).reshape(-1, 4), 'M_country', out)], f'{out}/SM_Country.glb'); print('country', len(V), flush=True)
def roads(H, W, T, out):
    V, F, U, C = [], [], [], []; n = 0; half = dict(secondary=3.3, tertiary=3.1, residential=2.7, unclassified=2.5, service=1.9)
    for ro in W['roads']:
        p = np.array(ro['pts'], float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        if L[-1] < 4: continue
        s = np.linspace(0, L[-1], int(L[-1] / 3) + 2); q = np.stack([np.interp(s, L, p[:, i]) for i in (0, 1)], 1); d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; m = np.stack([-d[:, 1], d[:, 0]], 1); h = half.get(ro['cls'], 2.4); o = np.array([-h - .25, -h, -h * .4, h * .4, h, h + .25]); P = q[:, None] + m[:, None] * o[None, :, None]; y = H(P[..., 0], P[..., 1]); y = np.maximum(y, y.mean(1, keepdims=True) - .04) + np.array([-.35, .06, .09, .09, .06, -.35]); k = H.out(P[..., 0], P[..., 1]).max(1) > -2; v = np.stack([P[..., 0], -P[..., 1], y], -1).reshape(-1, 3); a = np.arange(len(q) * 6).reshape(-1, 6) + n; ok = k[1:] & k[:-1]; F.append(np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]], -1)[ok].reshape(-1, 4)[:, ::-1]); V.append(v); U.append(np.stack([np.tile(o, len(q)), np.repeat(s, 6)], 1)); C.append(np.tile([1, 1, 1, .5], (len(v), 1))); n += len(v)
    V, F = np.concatenate(V), np.concatenate(F); t = V[F]; up = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])[:, 2].mean() > 0; F = F if up else F[:, ::-1]; glb([sheet('SM_Roads', V, F, np.concatenate(U), np.concatenate(C), 'M_asphalt', out)], f'{out}/SM_Roads.glb'); print('roads', len(V), flush=True)
TYPES = [dict(w=6.4, windows=2, wall='brick', roof='clay'), dict(w=6.8, windows=2, wall='whitebrick', roof='slate', hipped=True), dict(w=7.6, windows=2, wall='plaster', roof='clay'), dict(w=8.6, windows=3, wall='brick', roof='slate', doorcase=True), dict(w=9.6, windows=3, wall='brick', roof='clay', dormers=2), dict(w=10.4, windows=3, wall='plaster', roof='slate', hipped=True), dict(w=11.5, windows=4, wall='whitebrick', roof='clay'), dict(w=13., windows=4, wall='brick', roof='clay', quoins=True), dict(w=15., windows=5, wall='brick', roof='slate', hipped=True), dict(w=12., windows=4, wall='timber', roof='clay'), dict(w=18., windows=6, wall='brick', roof='clay'), dict(w=8., windows=2, wall='brick', roof='clay', storeys=1), dict(w=14., windows=4, wall='brick', roof='clay', storeys=1)]
def houses(H, W, T, r, out, only=None):
    import townkit; os.makedirs(out + '/houses', exist_ok=True); J = {}
    for i, t in enumerate(TYPES):
        name = f'SM_Type_{i:02d}'; pick = [.95, .94, .9]; p = dict(dict(storeys=2, paint=[(1.05, 1.03, .98), (1.05, .88, .8), (1.04, .98, .82)][i % 3], front=[(.95, .94, .9), (.12, .27, .23), (.36, .09, .13), (.08, .08, .085)][i % 4], trim=pick, x=0., y=0., z=0., dx=1., dz=0., depth=8., seed=7919 * (900 + i), first=True, last=True, dist=0, terrace='type', shop=None), **t); p = {k: v for k, v in p.items() if v is not None}
        if only is None or i in only:
            bpy.ops.wm.read_factory_settings(use_empty=True); O = townkit.House(p).make(); bpy.context.view_layer.objects.active = O[0]; [o.select_set(True) for o in O]; len(O) > 1 and bpy.ops.object.join(); O[0].name = name; bpy.ops.export_scene.fbx(filepath=f'{out}/houses/{name}.fbx', use_selection=True, mesh_smooth_type='FACE', use_triangles=True, colors_type='LINEAR', bake_anim=False); print(name, len(O[0].data.vertices), flush=True)
    B = [b for b in W['buildings'] if b[4] * b[5] > 26 and min(b[4], b[5]) > 3.4]; P = {i: [] for i in range(len(TYPES))}; mid = np.array([(p['x'] + p['dx'] * p['w'] / 2 + p['dz'] * p['depth'] / 2, p['z'] + p['dz'] * p['w'] / 2 - p['dx'] * p['depth'] / 2) for p in T['plots']]); near = cKDTree(mid); K = T['market']; kept = []
    for b in B:
        x, z, nx, nz, w, d, h, c = *b[:7], W['classes'][b[7]]
        if near.query((x, z))[0] < 8 or math.hypot(x - K['x'], z - K['z']) < 14 or (H.out(x, z) < 0 and near.query((x, z))[0] < 13): continue
        low = w * d < 48 or 0 < h < 3.4 or c in ('garage', 'garages', 'shelter', 'roof'); e = [abs(math.log(w / t['w'])) + abs(math.log(d / 8.)) * 0 + (3 if (t.get('storeys', 2) == 1) != low else 0) + r.random() * .28 for t in TYPES]; i = int(np.argmin(e)); dx, dz = nz, -nx; sx = w / TYPES[i]['w']; sy = d / 8.; sz = min(1.25, max(.75, (sx * sy) ** .25)); px, pz = x + nx * d / 2 - dx * w / 2, z + nz * d / 2 - dz * w / 2; corners = [(x + a * dx * w / 2 + k * nx * d / 2, z + a * dz * w / 2 + k * nz * d / 2) for a in (-1, 1) for k in (-1, 1)]; y = float(np.mean(H(*np.array(corners).T))); P[i].append((px, -pz, y + .05, math.atan2(-dz, dx), sx, sy, sz)); kept.append((x, z, max(w, d) / 2))
    os.makedirs(out + '/places', exist_ok=True)
    for i, q in P.items():
        if q: q = np.array(q); matrices(q[:, :3], q[:, 3], q[:, 4], q[:, 5], q[:, 6]).tofile(f'{out}/places/SM_Type_{i:02d}.f32'); J[f'SM_Type_{i:02d}'] = len(q)
    print('houses placed', len(kept), J, flush=True); return np.array(kept), J
def tree(seed, kind):
    """A grown tree with every leaf its own small blade; or bare, or a hedge's thorn bush."""
    r = np.random.default_rng(seed); H = dict(oak=11., ash=14., thorn=2.6)[kind]; k = 7; lv_ = 5 if kind != 'thorn' else 4; P0 = np.zeros((1, 3)) if kind != 'thorn' else r.normal(0, .35, (9, 3)) * [1, 1, 0]; n = len(P0); D0 = r.normal(0, .08 if kind != 'thorn' else .45, (n, 3)) + [0, 0, 1.]; L0 = np.full(n, H * (.30 if kind != 'thorn' else .5)); R0 = np.full(n, H * (.034 if kind != 'thorn' else .009)); V, F, U, tips = [], [], [], []; tot = 0
    for lv in range(lv_ + 1):
        n = len(P0); t = np.linspace(0, 1, k); d = D0 / np.linalg.norm(D0, axis=1, keepdims=True); Q = [P0]; ds = [d]
        for j in range(1, k): d = d + r.normal(size=(n, 3)) * (.09 + .10 * lv) + [0, 0, .045 * (lv > 0)]; d /= np.linalg.norm(d, axis=1, keepdims=True); Q.append(Q[-1] + d * (L0 / (k - 1))[:, None]); ds.append(d)
        Q, ds = np.stack(Q, 1), np.stack(ds, 1); rad = R0[:, None] * (1 - .45 * t) * (1 + (.8 * np.exp(-t * 9) if lv == 0 else 0)); sides = (12, 8, 6, 4, 3, 3)[lv]; a = np.cross(ds, [.31, .22, .92]); a /= np.linalg.norm(a, axis=2, keepdims=True) + 1e-9; b = np.cross(ds, a); th = np.linspace(0, 2 * math.pi, sides + 1); ring = Q[:, :, None] + rad[..., None, None] * (np.cos(th)[:, None] * a[:, :, None] + np.sin(th)[:, None] * b[:, :, None]); m = sides + 1; i = np.arange(n * k * m).reshape(n, k, m) + tot; V.append(ring.reshape(-1, 3)); F.append(np.stack([i[:, :-1, :-1], i[:, :-1, 1:], i[:, 1:, 1:], i[:, 1:, :-1]], -1).reshape(-1, 4)); uv = np.stack(np.broadcast_arrays(th / 6.283 * max(1, 3 - lv), (t * 1.)[:, None] * L0.mean()), -1); U.append(np.tile(uv.reshape(-1, 2), (n, 1))); tot += n * k * m
        if lv >= lv_ - 1: tips.append((Q[:, 1:].reshape(-1, 3), ds[:, 1:].reshape(-1, 3)))
        if lv == lv_: break
        c = (5, 5, 5, 4, 4)[lv]; at = np.concatenate([np.ones((n, 1)), r.uniform(.45 if lv == 0 else .2, 1, (n, c - 1))], 1); j = np.minimum((at * (k - 1)).astype(int), k - 1); I = np.arange(n)[:, None]; dd = ds[I, j]; sd = r.normal(size=(n, c, 3)); sd -= (sd * dd).sum(2, keepdims=True) * dd; sd /= np.linalg.norm(sd, axis=2, keepdims=True); an = r.uniform(.5, 1.2, (n, c)); an[:, 0] = r.uniform(.1, .35, n); P1 = Q[I, j].reshape(-1, 3); D0 = (dd * np.cos(an)[..., None] + sd * np.sin(an)[..., None] + [0, 0, .08]).reshape(-1, 3); L0 = (L0[:, None] * r.uniform(.52, .85, (n, c))).ravel(); R0 = (rad[I, j] * np.where(np.arange(c) == 0, .9, .55)).ravel(); P0 = P1
    wood = (np.concatenate(V), np.concatenate(F), np.concatenate(U)); T_, D_ = (np.concatenate(q) for q in zip(*tips)); N = dict(oak=70000, ash=64000, thorn=16000)[kind]; g = r.integers(0, len(T_), N); s = r.uniform(.6, 1.15, N) * dict(oak=.10, ash=.092, thorn=.042)[kind]; p = T_[g] + r.normal(0, .05 if kind != 'thorn' else .03, (N, 3)); ax = D_[g] + r.normal(0, .8, (N, 3)) + [0, 0, -.25]; ax /= np.linalg.norm(ax, axis=1, keepdims=True); w = np.cross(ax, r.normal(0, .5, (N, 3)) + [0, 0, 1.]); w /= np.linalg.norm(w, axis=1, keepdims=True) + 1e-9; nn = np.cross(ax, w); sh = np.array([(0, 0, 0), (.42, -.30, .06), (.42, .30, .06), (1., 0, -.10)]); lv = p[:, None] + s[:, None, None] * (sh[None, :, 0:1] * ax[:, None] + sh[None, :, 1:2] * w[:, None] + sh[None, :, 2:3] * nn[:, None]); i = np.arange(N * 4).reshape(N, 4); lf = np.concatenate([i[:, [0, 1, 2]], i[:, [1, 3, 2]]]); lc = np.repeat(np.concatenate([np.stack([r.uniform(.75, 1.2, N), r.uniform(.85, 1.1, N), r.uniform(.7, 1.1, N)], 1), r.random((N, 1))], 1), 4, 0); return wood, (lv.reshape(-1, 3), lf, np.tile(sh[:, :2], (N, 1)), lc)
def trees(H, W, f, r, kept, out):
    os.makedirs(out + '/trees', exist_ok=True); J = {}; bpy.ops.wm.read_factory_settings(use_empty=True)
    for q, (kind, seed) in dict(Oak_0=('oak', 1), Oak_1=('oak', 2), Oak_2=('oak', 7), Ash_0=('ash', 3), Ash_1=('ash', 4), Thorn_0=('thorn', 5), Thorn_1=('thorn', 6)).items(): (v, fc, uv), (lv, lf, lu, lc) = tree(seed, kind); a = sheet(f'SM_Tree_{q}', v, fc, uv, np.ones((len(v), 4)), 'M_bark', out); b = sheet(f'SM_Leaves_{q}', lv, lf, lu, lc, 'M_leaf', out); glb([a], f'{out}/trees/SM_Tree_{q}.glb'); glb([b], f'{out}/trees/SM_Leaves_{q}.glb'); print(q, len(v), len(lv), flush=True)
    road = cKDTree(np.concatenate([np.array(q['pts'], float)[:-1] + (np.array(q['pts'], float)[1:] - np.array(q['pts'], float)[:-1]) * t for q in W['roads'] if len(q['pts']) > 1 for t in np.linspace(0, 1, 12)])); hs = cKDTree(kept[:, :2]); R = 4700
    q = r.uniform(-R, R, (1500000, 2)); i, e, o = f(q[:, 0], q[:, 1]); town = np.hypot(q[:, 0] + 20, q[:, 1] - 60) < 1000; same = (f.kind[i] == 5) & (f.kind[o] == 5); dist = np.hypot(*q.T); hedge = q[(e < 1.3) & ~town & ~same & (dist < 4300)]; line = r.random(len(hedge)) < .06; wood = q[(f.kind[i] == 5) & ~town & (r.random(len(q)) < .16)]; g = r.uniform(-1000, 1000, (60000, 2)) + [-20, 60]; g = g[(np.hypot(g[:, 0] + 20, g[:, 1] - 60) < 1000) & (hs.query(g)[0] > 9) & (hs.query(g)[0] < 60)]; big = np.concatenate([hedge[line], wood, g[:8000]]); small = np.concatenate([hedge, g[8000:18000]])
    for nm, p, ks, lo, hi in (('big', big, ('Oak_0', 'Oak_1', 'Oak_2', 'Ash_0', 'Ash_1'), .6, 1.25), ('small', small, ('Thorn_0', 'Thorn_1'), .7, 1.35)):
        p = p[(road.query(p)[0] > (4.6 if nm == 'big' else 3.6)) & (H.out(p[:, 0], p[:, 1]) > 2)]; w = r.integers(0, len(ks), len(p)); y = H(p[:, 0], p[:, 1])
        for j, k in enumerate(ks): m = w == j; s = r.uniform(lo, hi, m.sum()); matrices(np.stack([p[m, 0], -p[m, 1], y[m] - .08], 1), r.uniform(0, 6.283, m.sum()), s).tofile(f'{out}/places/SM_Tree_{k}.f32'); J[f'SM_Tree_{k}'] = int(m.sum())
    print('trees', J, flush=True); return J
if __name__ == '__main__':
    A = sys.argv[1:]; T, W = json.load(open(A[0])), json.load(open(A[1])); out = A[3]; os.makedirs(out, exist_ok=True); r = np.random.default_rng(1066); H = Hills(A[2], T, W['baseHeight']); print('base', H.base, 'heights', H.far(np.array([0, 3000, -4000]), np.array([0, 0, 3000]))); f = Fields(r); bpy.ops.wm.read_factory_settings(use_empty=True); country(H, W, f, r, out); roads(H, W, T, out); kept, J = houses(H, W, T, r, out, eval(os.environ.get('ONLY', 'None'))); J.update(trees(H, W, f, r, kept, out)); json.dump(J, open(out + '/places.json', 'w'), indent=1)
