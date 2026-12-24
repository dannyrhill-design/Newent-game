"""Carves small painted wooden figures out of soft solids: a list of capsules, balls and leaves is blended into one shape,
skinned, thinned in Blender, shaded where light does not reach, and written as a .glb with the paint in its vertices."""
import json, struct
import numpy as np
from skimage import measure
def srgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2
class Carving:
    """Units: centimetres, y up, facing +z."""
    def __init__(s): s.parts, s.cuts = [], []
    def cap(s, a, b, ra, rb, c, k=.25, sq=(1, 1, 1), m=False):
        """A tapering limb from a to b. sq squashes it along x, y, z. m mirrors it across x."""
        for g in ((1, -1) if m else (1,)): s.parts.append(('cap', np.array(a, float) * [g, 1, 1], np.array(b, float) * [g, 1, 1], ra, rb, srgb(c), k, np.array(sq, float)))
        return s
    def ball(s, a, r, c, k=.25, m=False):
        """An egg with radii r."""
        for g in ((1, -1) if m else (1,)): s.parts.append(('ball', np.array(a, float) * [g, 1, 1], np.array(r, float) * np.ones(3), None, None, srgb(c), k, None))
        return s
    def fn(s, f, c, k=.1): s.parts.append(('fn', f, None, None, None, srgb(c), k, None)); return s
    def cut(s, f): s.cuts.append(f); return s
    def line(s, pts, r, c, k=.15, m=False):
        r = np.broadcast_to(r, (len(pts),))
        for i in range(len(pts) - 1): s.cap(pts[i], pts[i + 1], r[i], r[i + 1], c, k, m=m)
        return s
    def one(s, q, p):
        t = q[0]
        if t == 'cap':
            _, a, b, ra, rb, _, _, sq = q; w = (p - a) / sq; e = (b - a) / sq; h = np.clip((w @ e) / max(e @ e, 1e-9), 0, 1); return (np.linalg.norm(w - h[..., None] * e, axis=-1) - (ra + (rb - ra) * h)) * sq.min()
        if t == 'ball': w = (p - q[1]) / q[2]; n = np.linalg.norm(w, axis=-1); return (n - 1) * q[2].min()
        return q[1](p)
    def field(s, p, colour=False):
        d = None; col = None
        for q in s.parts:
            e = s.one(q, p); k = q[6]
            if d is None: d = e; col = np.broadcast_to(q[5], e.shape + (3,)).copy() if colour else None; continue
            if colour: w = np.clip(.5 + (d - e) / (2 * .07), 0, 1)[..., None]; col = col * (1 - w) + q[5] * w # paint has a firmer edge than wood
            h = np.clip(.5 + .5 * (d - e) / k, 0, 1); d = d * (1 - h) + e * h - k * h * (1 - h)
        for f in s.cuts: d = np.maximum(d, -f(p))
        return (d, col) if colour else d
    def build(s, path, step=.07, tris=9000, grain=.35, rough=.6, seed=1):
        lo, hi = [], []
        for q in s.parts:
            if q[0] == 'cap': r = max(q[3], q[4]) * q[7].max(); lo.append(np.minimum(q[1], q[2]) - r); hi.append(np.maximum(q[1], q[2]) + r)
            elif q[0] == 'ball': lo.append(q[1] - q[2]); hi.append(q[1] + q[2])
            else: lo.append(np.array(q[1].box[0], float)); hi.append(np.array(q[1].box[1], float))
        lo, hi = np.min(lo, 0) - .3, np.max(hi, 0) + .3; ax = [np.arange(a, b, step) for a, b in zip(lo, hi)]; vol = np.empty([len(a) for a in ax], np.float32); Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
        for i, x in enumerate(ax[0]): vol[i] = s.field(np.stack([np.full_like(Y, x), Y, Z], -1))
        v, f, *_ = measure.marching_cubes(vol, 0, spacing=(step,) * 3); v = v + lo; v, f = thin(v, f, tris); e = .03
        n = np.stack([s.field(v + np.eye(3)[k] * e) - s.field(v - np.eye(3)[k] * e) for k in range(3)], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        if (g * n[f].mean(1)).sum() < 0: f = f[:, ::-1]
        col = s.field(v, True)[1]; ao = np.ones(len(v))
        for h, w in ((.15, 1.), (.4, .8), (.9, .6), (1.8, .35)): ao -= w * np.clip(h - s.field(v + n * h), 0, h) / h * .42
        r = np.random.default_rng(seed); ph = r.uniform(0, 6, 6); g = np.sin(v[:, 1] * 9 + 2 * np.sin(v[:, 0] * 1.7 + ph[0]) + 1.5 * np.sin(v[:, 2] * 2.1 + ph[1])) * .5 + np.sin(v[:, 1] * 23 + v[:, 0] * 3 + ph[2]) * .3; up = np.clip(n[:, 1] * .15 + 1, .85, 1.15); col = np.clip(col * (np.clip(ao, .12, 1) * up * (1 + grain * .3 * g))[:, None], 0, 1)
        return write(path, v / 100, n, col, f, rough)
def thin(v, f, target):
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SMOOTH'); m.factor = .4; m.iterations = 2; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, target / len(f)); m.use_collapse_triangulate = True; q = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    co = np.zeros(len(q.vertices) * 3, np.float32); q.vertices.foreach_get('co', co); q.calc_loop_triangles(); t = np.zeros(len(q.loop_triangles) * 3, np.int32); q.loop_triangles.foreach_get('vertices', t); return co.reshape(-1, 3).astype(float), t.reshape(-1, 3)
def write(path, v, n, c, f, rough):
    lo, hi = v.min(0), v.max(0); mid, half = (lo + hi) / 2, float((hi - lo).max() / 2); q = np.zeros((len(v), 4), np.int16); q[:, :3] = np.round((v - mid) / half * 32767); m = np.zeros((len(v), 4), np.int8); m[:, :3] = np.round(n * 127); k = np.full((len(v), 4), 65535, np.uint16); k[:, :3] = np.round(c * 65535)
    out, views, acc = b'', [], []
    for a, ty, ct, tgt, norm in ((q, 'VEC3', 5122, 34962, True), (m, 'VEC3', 5120, 34962, True), (k, 'VEC4', 5123, 34962, True), (f.astype(np.uint16 if len(v) < 65536 else np.uint32).reshape(-1, 1), 'SCALAR', 5123 if len(v) < 65536 else 5125, 34963, False)):
        out += b'\0' * (-len(out) % 4); w = dict(buffer=0, byteOffset=len(out), byteLength=a.nbytes, target=tgt); d = dict(bufferView=len(views), componentType=ct, count=len(a), type=ty)
        if tgt == 34962 : w['byteStride'] = a.shape[1] * a.itemsize
        if norm: d['normalized'] = True
        if ct == 5122: d['min'], d['max'] = a[:, :3].min(0).tolist(), a[:, :3].max(0).tolist()
        views.append(w); acc.append(d); out += a.tobytes()
    out += b'\0' * (-len(out) % 4); j = dict(asset=dict(version='2.0', generator='Newent puzzles'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, translation=mid.tolist(), scale=[half] * 3)], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, COLOR_0=2), indices=3, material=0)])], materials=[dict(pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=rough))], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(out))])
    j = json.dumps(j, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + out); return len(f), len(out)
