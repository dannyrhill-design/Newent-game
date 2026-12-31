"""Makes the bones of the catacombs small enough to be drawn by the hundred, from BodyParts3D (CC BY 4.0) as packed by @dagno/anatomy-model.
   npm pack @dagno/anatomy-model, unpack it, then: python3 bones.py <package/model>    needs bpy, numpy"""
import bpy, gzip, json, os, struct, sys
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../map/src/catacombs/files/models'); os.makedirs(OUT, exist_ok=True)
SKULL = ('Frontal bone', 'Ethmoid', 'Vomer', 'Occipital bone', 'Sphenoid bone', 'lacrimal bone', 'maxilla', 'nasal bone', 'parietal bone', 'temporal bone', 'zygomatic bone', 'inferior nasal concha', 'palatine bone', 'Mandible', 'tooth')
atlas = json.load(open(f'{SRC}/atlas.json')); chunks = {}
def parts(names):
    V, F, n = [], [], 0
    for p in atlas['parts']:
        if not p['name'].endswith(names): continue
        c = p['chunk']; chunks[c] = chunks.get(c) or gzip.open(f"{SRC}/{atlas['chunks'][c]['gzip']}").read(); v = np.frombuffer(chunks[c], '<f4', p['vertexCount'] * 3, p['positions']).reshape(-1, 3).astype(float); f = np.frombuffer(chunks[c], '<u4', p['indexCount'], p['indices']).reshape(-1, 3).astype(int); V.append(v); F.append(f + n); n += len(v)
    return np.concatenate(V), np.concatenate(F)
def make(name, v, f, voxel, tris, seed=0):
    """One closed skin over everything, thinned to `tris`, darkened where little light gets in."""
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True; dg = bpy.context.evaluated_depsgraph_get(); high = o.evaluated_get(dg).to_mesh(); hv = np.empty(len(high.vertices) * 3); high.vertices.foreach_get('co', hv); hv = hv.reshape(-1, 3); high.calc_loop_triangles(); hf = np.empty(len(high.loop_triangles) * 3, int); high.loop_triangles.foreach_get('vertices', hf); hf = hf.reshape(-1, 3); tree = BVHTree.FromPolygons([tuple(x) for x in hv], hf.tolist())
    # outside only: what no ray from far away can reach is inside
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / len(hf)); dg.update(); low = o.evaluated_get(dg).to_mesh(); low.calc_loop_triangles(); n = len(low.vertices); lv = np.empty(n * 3); low.vertices.foreach_get('co', lv); lv = lv.reshape(-1, 3); lf = np.empty(len(low.loop_triangles) * 3, int); low.loop_triangles.foreach_get('vertices', lf); lf = lf.reshape(-1, 3); ln = np.empty(n * 3); low.vertices.foreach_get('normal', ln); ln = ln.reshape(-1, 3)
    r = np.random.default_rng(1); dirs = r.normal(size=(40, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True); size = np.ptp(lv, axis=0).max(); ao = np.zeros(n)
    for i in range(n):
        q = Vector(lv[i] + ln[i] * voxel * 1.2); hit = tot = 0
        for e in dirs:
            if e @ ln[i] < .1: continue
            tot += 1; hit += tree.ray_cast(q, Vector(e), size * .6)[0] is None
        ao[i] = hit / max(1, tot)
    keep = ao[lf].max(1) > .02; lf = lf[keep]; used = np.unique(lf); re = np.full(n, -1); re[used] = np.arange(len(used)); lf = re[lf]; lv, ln, ao = lv[used], ln[used], ao[used]; shade = .12 + .88 * np.clip(ao * 1.25, 0, 1) ** .8
    uv = np.stack([lv[:, 0] + lv[:, 2] * .7, lv[:, 1]], 1); head = json.dumps({'n': len(lv), 'i': int(lf.size)}).encode(); head += b' ' * (-len(head) % 4)
    q = lambda a, t: a.astype(t).tobytes(); body = q(lv, '<f4') + q(uv, '<f4') + b''.join(q(np.c_[np.round(ln * 127), np.zeros(len(ln))], 'i1') for _ in [0]) + q(np.c_[np.repeat(np.round(shade * 255)[:, None], 3, 1), np.full(len(lv), 255)], 'u1') + q(lf.ravel(), '<u2')
    open(f'{OUT}/{name}.bin', 'wb').write(struct.pack('<I', len(head)) + head + body); print(name, len(lf), 'triangles', len(body) // 1024, 'KB', np.ptp(lv, axis=0).round(3))
v, f = parts(SKULL); lo, hi = v.min(0), v.max(0); v = v - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; make('skull', v, f, .0016, 2600); make('skullfar', v, f, .003, 420)
v, f = parts(('Left femur',)); v = v - [v[:, 0].mean(), 0, v[:, 2].mean()]; v[:, 1] -= (v[:, 1].min() + v[:, 1].max()) / 2; make('femur', v, f, .003, 260)
v, f = parts(('hip bone', 'Sacrum')); lo, hi = v.min(0), v.max(0); v = v - (lo + hi) / 2; make('pelvis', v, f, .003, 700)
# --- walls of bones, as flat pictures with their shapes: a colour picture and a second one of which way it leans, how rough, how much metal
from PIL import Image, ImageFilter
from scipy import ndimage as nd
def wall(name, v, f, places, size=768, deep=.16):
    """`places`: (x, y, matrix, tint) for each, on a tile a metre across that repeats. Seen from +z."""
    tree = BVHTree.FromPolygons([tuple(x) for x in v], f.tolist()); H = np.full((size, size), -deep); T = np.zeros((size, size)); D = Vector((0, 0, -1)); r = np.random.default_rng(3)
    for x, y, M, tint in places:
        I = np.linalg.inv(M); b = (np.array([[a, b_, c] for a in (v[:, 0].min(), v[:, 0].max()) for b_ in (v[:, 1].min(), v[:, 1].max()) for c in (v[:, 2].min(), v[:, 2].max())]) @ M.T); x0, x1, y0, y1 = b[:, 0].min(), b[:, 0].max(), b[:, 1].min(), b[:, 1].max(); d = Vector(I @ np.array([0, 0, -1.]))
        for j in range(int(np.floor((y + y0) * size)), int(np.ceil((y + y1) * size))):
            for i in range(int(np.floor((x + x0) * size)), int(np.ceil((x + x1) * size))):
                o = np.array([(i + .5) / size - x, (j + .5) / size - y, .5]); hit = tree.ray_cast(Vector(I @ o), d)
                if hit[0] is None: continue
                h = (M @ np.array(hit[0]))[2]; a, c = j % size, i % size
                if h > H[a, c]: H[a, c] = h; T[a, c] = tint
    wide = lambda a, s: nd.gaussian_filter(a, s, mode='wrap'); gx, gy = (np.roll(H, 1, 1) - np.roll(H, -1, 1)) * size / 2, (np.roll(H, 1, 0) - np.roll(H, -1, 0)) * size / 2; gx, gy = np.clip(gx, -2.5, 2.5), np.clip(gy, -2.5, 2.5); L = np.sqrt(1 + gx ** 2 + gy ** 2)
    ao = np.clip(1 + sum((H - wide(H, s)) * k for s, k in ((4, 26), (12, 12), (34, 5))) * .8, .03, 1.15); spot = wide(r.random((size, size)), 9); spot = (spot - spot.mean()) / spot.std(); fine = wide(r.random((size, size)), 1.2); fine = (fine - fine.mean()) / fine.std()
    c = np.array([.80, .70, .50])[None, None] * ((.80 + .3 * T)[..., None]) * (1 + .07 * spot + .045 * fine)[..., None]; c = c * np.stack([ao ** p for p in (1.0, 1.12, 1.3)], 2)
    out = os.path.join(OUT, '../pictures'); img = lambda a, n, q: Image.fromarray((np.clip(a[::-1], 0, 1) * 255).round().astype(np.uint8)).save(f'{out}/{n}.webp', quality=q, method=6)
    img(c, name, 74); img(np.stack([gx / L * .5 + .5, gy / L * .5 + .5, np.full_like(H, .78)], 2), name + '-n', 80); print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, os.path.getsize(f'{out}/{name}-n.webp') // 1024, 'KB')
def turn(x, y, z, s=1.):
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z); return s * np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
r = np.random.default_rng(5); v, f = parts(SKULL); v = v - (v.min(0) + v.max(0)) / 2
wall('skullwall', v, f, [((i + (j % 2) / 2) / 6 + r.normal(0, .006), (j + .5) / 5 + r.normal(0, .006), turn(r.normal(.05, .1), r.normal(0, .22), r.normal(0, .09), r.uniform(.96, 1.1)), r.random()) for j in range(5) for i in range(6)])
v, f = parts(('Left femur',)); v = v - (v.min(0) + v.max(0)) / 2; v[:, 1] -= v[:, 1].max()
wall('bonewall', v, f, [((i + (j % 2) / 2) / 13 + r.normal(0, .006), (j + .5) / 17 + r.normal(0, .005), turn(np.pi / 2 + r.normal(0, .04), r.normal(0, .04), 0) @ turn(0, r.choice([0, np.pi]) + r.normal(0, .5), 0), r.random()) for j in range(17) for i in range(13)])
