"""Writes a figure and its movement as one .glb, and a light copy for far away."""
import io, json, os, struct
import numpy as np
from PIL import Image
import rig as rg, parts
from rig import NAMES, PAR, IX
def gather(fig, group, sides=True):
    """One indexed mesh per group."""
    V, N, U, W, F, M, k = [], [], [], [], [], {m: [] for m in fig.morphs}, 0
    for p in fig.pieces:
        if p.group != group or not len(p.f): continue
        vi = p.f.ravel(); uv = p.auv.reshape(-1, 2) if hasattr(p, 'auv') else np.zeros((len(vi), 2)); key = np.c_[vi, np.round(uv * 65535)].astype(np.int64); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); idx = vi[first]; V.append(p.v[idx]); N.append(p.n[idx]); U.append(uv[first]); W.append(p.W[idx]); F.append(inv.reshape(-1, 3) + k); k += len(idx); two = sides and p.two and group == 'body'
        if two: V.append(p.v[idx] - p.n[idx] * .0012); N.append(-p.n[idx]); U.append(uv[first]); W.append(p.W[idx]); F.append(inv.reshape(-1, 3)[:, ::-1] + k); k += len(idx)
        for m in M: M[m].append(p.morph[m][idx] if p.morph and m in p.morph else np.zeros((len(idx) * (2 if two else 1), 3)))
    if not V: return None
    return dict(v=np.vstack(V), n=np.vstack(N), uv=np.vstack(U), W=np.vstack(W), f=np.vstack(F), m={k: np.vstack(x) for k, x in M.items()} if group in ('head', 'face') else {})
class Glb:
    def __init__(s): s.b = bytearray(); s.j = dict(asset=dict(version='2.0', generator='Newent pub people'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], skins=[], animations=[], extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'])
    def view(s, data, target=None):
        while len(s.b) % 4: s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(data)); s.b += data
        if target: v['target'] = target
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, a, ty, norm=False, target=None, mm=False, stride=None):
        ct = {'int8': 5120, 'uint8': 5121, 'int16': 5122, 'uint16': 5123, 'uint32': 5125, 'float32': 5126}[a.dtype.name]; n = len(a); q = a.reshape(n, -1); raw = q
        if stride: raw = np.zeros((n, stride // a.itemsize), a.dtype); raw[:, :q.shape[1]] = q
        d = dict(bufferView=s.view(np.ascontiguousarray(raw).tobytes(), target), componentType=ct, count=n, type=ty)
        if stride: s.j['bufferViews'][-1]['byteStride'] = stride
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = [float(x) for x in q.min(0)], [float(x) for x in q.max(0)]
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1
    def sparse(s, a):
        """Shape-key offsets: mostly zero, so only the vertices that move are stored."""
        i = np.where(np.abs(a).max(1) > 2.5e-4)[0]; a = np.round(np.clip(a, -1, 1) * 32767).astype(np.int16); d = dict(componentType=5122, normalized=True, count=len(a), type='VEC3', min=[int(x) for x in a.min(0)], max=[int(x) for x in a.max(0)])
        if len(i): d['sparse'] = dict(count=len(i), indices=dict(bufferView=s.view(i.astype(np.uint16 if len(a) < 65536 else np.uint32).tobytes()), byteOffset=0, componentType=5123 if len(a) < 65536 else 5125), values=dict(bufferView=s.view(a[i].tobytes()), byteOffset=0))
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1
    def tex(s, img, q=80, name=''):
        f = io.BytesIO(); Image.fromarray(img).save(f, 'WEBP', quality=q, method=5, alpha_quality=80); s.j['images'].append(dict(bufferView=s.view(f.getvalue()), mimeType='image/webp', name=name)); s.j['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(s.j['images']) - 1)))); return len(s.j['textures']) - 1
    def save(s, path):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]; j = json.dumps({k: v for k, v in s.j.items() if v not in ([], {})}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(s.b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(s.b), b'BIN\0') + s.b)
def weights4(W): i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); return i.astype(np.uint8), q.astype(np.uint8)
def shrink(img, n): return np.asarray(Image.fromarray(img).resize((n, n), Image.LANCZOS)) if img.shape[0] != n else img
def write(fig, clips, path, sizes=(2048, 1024, 512), hsizes=(1024, 512), q=(77, 76), meshes=None, extras=None, step=15, quick={}):
    """clips: {name: (seconds, pose function)}. step: how many poses a second, and quick: {name: how many} for movements that need more."""
    g = Glb(); J = g.j; H = fig.rig.head
    J['nodes'] += [dict(name=n, translation=[float(x) for x in (H[i] - (H[PAR[i]] if PAR[i] >= 0 else 0))]) for i, n in enumerate(NAMES)]
    for i, p in enumerate(PAR):
        if p >= 0: J['nodes'][p].setdefault('children', []).append(i)
    ib = np.zeros((len(NAMES), 4, 4), np.float32); ib[:] = np.eye(4); ib[:, 3, :3] = -H; J['skins'].append(dict(joints=list(range(len(NAMES))), skeleton=0, inverseBindMatrices=g.acc(ib.reshape(-1, 16), 'MAT4')))
    mat = {}; m = fig.maps['solid']; J['materials'].append(dict(name='solid', pbrMetallicRoughness=dict(baseColorTexture=dict(index=g.tex(shrink(m['col'], sizes[0]), q[0], 'colour')), metallicRoughnessTexture=dict(index=g.tex(shrink(m['orm'], sizes[2]), 80, 'rough'))), normalTexture=dict(index=g.tex(shrink(m['nrm'], sizes[1]), q[1], 'normal')))); mat['head'] = mat['body'] = 0
    if meshes: J['materials'][0]['doubleSided'] = True
    if 'hair' in fig.maps: h = fig.maps['hair']; mat['hair'] = mat['face'] = len(J['materials']); J['extensionsUsed'].append('KHR_materials_specular'); J['materials'].append(dict(name='hair', extensions=dict(KHR_materials_specular=dict(specularFactor=.35)), alphaMode='MASK', alphaCutoff=.42, doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.82, baseColorTexture=dict(index=g.tex(shrink(h['col'], hsizes[0]), 72, 'hair')))))
    roots = [0]; tris = 0; names = list(fig.morphs)
    M = meshes or {k: gather(fig, k) for k in ('head', 'body', 'face', 'hair')}; P = []
    for k, d in M.items():
        if d is not None: P.append((k, d, mat[k]))
    if meshes is None:
        for k in ('glass', 'glow'):
            for p in [p for p in fig.pieces if p.group == k]:
                c = p.tex['col'][0, 0] / 255.; lin = [float(x ** 2.2) for x in c[:3]]; q_ = p.group; p.group = 'tmp'; d = gather(fig, 'tmp'); p.group = q_; pic = p.tex.get('screen')
                if pic is not None: vi = p.f.ravel(); 
                a = dict(name=p.name, alphaMode='BLEND', doubleSided=True, pbrMetallicRoughness=dict(baseColorFactor=lin + [p.tex.get('alpha', .3)], metallicFactor=0, roughnessFactor=p.tex.get('rough', .05))) if k == 'glass' else dict(name=p.name, pbrMetallicRoughness=dict(baseColorFactor=[0, 0, 0, 1], roughnessFactor=.3, metallicFactor=0), emissiveFactor=lin)
                if pic is not None:
                    vi = p.f.ravel(); uv = p.uv[p.t.ravel()]; key = np.c_[vi, np.round(uv * 65535)].astype(np.int64); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); idx = vi[first]; d = dict(v=p.v[idx], n=p.n[idx], uv=np.c_[uv[first][:, 0], 1 - uv[first][:, 1]], W=p.W[idx], f=inv.reshape(-1, 3), m={}); a['emissiveTexture'] = dict(index=g.tex(pic, 80, 'screen')); a['emissiveFactor'] = [1, 1, 1]
                J['materials'].append(a); P.append((p.name, d, len(J['materials']) - 1))
    morphed = []
    for k, d, mi in P:
        ji, jw = weights4(d['W']); nn = np.clip(np.round(d['n'] * 127), -127, 127).astype(np.int8); pr = dict(attributes=dict(POSITION=g.acc(d['v'].astype(np.float32), 'VEC3', target=34962, mm=True), NORMAL=g.acc(nn, 'VEC3', True, 34962, stride=4), TEXCOORD_0=g.acc(np.clip(np.round(d['uv'] * 65535), 0, 65535).astype(np.uint16), 'VEC2', True, 34962), JOINTS_0=g.acc(ji, 'VEC4', target=34962), WEIGHTS_0=g.acc(jw, 'VEC4', True, 34962)), indices=g.acc(d['f'].astype(np.uint16 if len(d['v']) < 65536 else np.uint32).reshape(-1, 1), 'SCALAR', target=34963), material=mi); me = dict(name=k, primitives=[pr]); tris += len(d['f'])
        if d['m']: pr['targets'] = [dict(POSITION=g.sparse(d['m'][n])) for n in names]; me['weights'] = [0.] * len(names); me['extras'] = dict(targetNames=names)
        J['meshes'].append(me); J['nodes'].append(dict(name=k, mesh=len(J['meshes']) - 1, skin=0)); roots.append(len(J['nodes']) - 1)
        if d['m']: morphed.append(len(J['nodes']) - 1)
    J['nodes'].append(dict(name=fig.name, children=roots, extras=extras or {})); J['scenes'][0]['nodes'] = [len(J['nodes']) - 1]
    for cn, (dur, fn) in clips.items():
        n = int(round(dur * (sp := quick.get(cn, step)))); T = np.arange(n + 1) / sp; T[-1] = dur; Q = np.zeros((n + 1, len(NAMES), 4)); X = np.zeros((n + 1, 3)); MW = np.zeros((n + 1, len(names)))
        for i, t in enumerate(T):
            p = fn(t % dur if cn == 'loop' else t); R, HH = fig.rig.solve(p); X[i] = HH[0]
            for b in range(len(NAMES)): Q[i, b] = rg.quat(R[b] if PAR[b] < 0 else R[PAR[b]].T @ R[b])
            for m_, w in p.get('face', {}).items():
                if m_ in names: MW[i, names.index(m_)] = w
        for i in range(1, n + 1): f = (Q[i] * Q[i - 1]).sum(1) < 0; Q[i][f] *= -1
        ta = g.acc(T.astype(np.float32).reshape(-1, 1), 'SCALAR', mm=True); a = dict(name=cn, samplers=[], channels=[])
        def ch(node, path, data, ty, tm=ta, norm=False): a['samplers'].append(dict(input=tm, output=g.acc(data, ty, norm), interpolation='LINEAR')); a['channels'].append(dict(sampler=len(a['samplers']) - 1, target=dict(node=node, path=path)))
        t1 = None
        ch(0, 'translation', X.astype(np.float32), 'VEC3')
        for b in range(len(NAMES)):
            q = Q[:, b]
            if np.abs(q - q[0]).max() < 2e-3:
                if t1 is None: t1 = g.acc(np.array([[0.]], np.float32), 'SCALAR', mm=True)
                ch(b, 'rotation', np.round(q[:1] * 32767).astype(np.int16), 'VEC4', t1, True)
            else: ch(b, 'rotation', np.round(q * 32767).astype(np.int16), 'VEC4', norm=True)
        for nd_ in morphed: ch(nd_, 'weights', MW.astype(np.float32).reshape(-1, 1), 'SCALAR')
        J['animations'].append(a)
    if step == 15 and os.environ.get('SIZES'): print({'pics': sum(J['bufferViews'][i['bufferView']]['byteLength'] for i in J['images']), 'each': [(i['name'], J['bufferViews'][i['bufferView']]['byteLength']) for i in J['images']], 'verts': sum(len(d['v']) for _, d, _ in P), 'all': len(g.b)})
    g.save(path); return tris, os.path.getsize(path)
def far(fig, clips, path, target=5000, extras=None):
    """A light copy: Blender thins the meshes, and the pictures are small."""
    import bpy, look; out = {}
    tot = sum(len(d['f']) for k in ('head', 'body', 'face', 'hair') if (d := gather(fig, k, False)))
    for k, grp in (('body', ('head', 'body')), ('hair', ('face', 'hair'))):
        ds = [d for d in (gather(fig, x, False) for x in grp) if d]
        if not ds: continue
        off = np.cumsum([0] + [len(d['v']) for d in ds]); v, n, uv, W = [np.vstack([d[q] for d in ds]) for q in ('v', 'n', 'uv', 'W')]; f = np.vstack([d['f'] + o for d, o in zip(ds, off)]); bpy.ops.wm.read_factory_settings(use_empty=True)
        # join vertices that only differ in their picture coordinates, so thinning opens no seams
        u, first, inv = np.unique(np.round(v, 6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); ff = inv[f]; ok = (ff[:, 0] != ff[:, 1]) & (ff[:, 1] != ff[:, 2]) & (ff[:, 0] != ff[:, 2]); ff, fo = ff[ok], f[ok]; o = look.mesh('m', v[first], ff, fo, uv, yup=False); _, ui = np.unique(np.sort(ff, 1), axis=0, return_index=True)
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, target * (len(ff) / tot) / len(ff)); m.use_collapse_triangulate = True; me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); nv, nl = len(me.vertices), len(me.loops); co = np.zeros(nv * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); li = np.zeros(nl, np.int32); me.loops.foreach_get('vertex_index', li); lu = np.zeros(nl * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', lu); lu = lu.reshape(-1, 2)
        from scipy.spatial import cKDTree; i = cKDTree(v).query(co)[1]; key = np.c_[li, np.round(lu * 65535)].astype(np.int64); uq, fi, iv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = li[fi]; out[k] = dict(v=co[vi], n=n[i][vi], uv=lu[fi], W=W[i][vi], f=iv.reshape(-1, 3), m={})
    return write(fig, clips, path, (512, 256, 256), (256, 256), (76, 70), out, extras, 10)
