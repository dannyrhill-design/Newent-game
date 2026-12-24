"""Carved things: a very detailed shape is thinned in Blender and its carving and paint baked into pictures.

`carve(name, v, f, paints)` returns {paint: surface name} and keeps its results in work/sculpt, so a place can be
put together again without baking. `piece(name, paint)` gives the thinned mesh, near or far.
"""
import os, sys, io, hashlib, numpy as np
from PIL import Image
import lib
from lib import M, L, SCULPT, KIND, SCALE, WORK
from surfaces import st
from kit_noise import noise
sys.path.insert(0, os.path.join(lib.HERE, '..', '..', 'tentacle', 'src'))
from sdf import Clay, V, frame, euler, normals, biggest
from scipy.sparse import coo_matrix

MESH = {}


def neighbours(v, f):
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); a = coo_matrix((np.ones(len(e), np.float32), (e[:, 0], e[:, 1])), (len(v),) * 2).tocsr(); a = a + a.T; w = 1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1); return lambda q: (a @ q) * (w[:, None] if q.ndim > 1 else w)


def proud(v, f, n, rounds=12, size=.003):
    """How far each point stands out (1) or lies in a hollow (-1) of its surroundings."""
    a = neighbours(v, f); q = v
    for _ in range(rounds): q = q * .4 + .6 * a(q)
    return np.clip(((v - q) * n).sum(1) / size, -1, 1)


def smoothed(v, f, k=4):
    a = neighbours(v, f)
    for _ in range(k): v = v * .5 + .5 * a(v)
    return v


def mix(a, b, t): t = np.asarray(t)[..., None]; return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
def hexc(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def aged(v, n, p, base, seed=0, wear=.5, wood=((.20, .15, .11), (.48, .40, .31)), rough=.55):
    """Fairground enamel after decades outside: crazed, flaked to the wood where it stands proud, black in the hollows."""
    g = noise(v * [1, 1, .35], .02, seed + 1, 3) * .5 + .5; m = noise(v, .16, seed, 5) * .55 + noise(v, .03, seed + 2, 3) * .25 + np.clip(p, 0, 1) * .38; t = .50 - wear * .5; on = st(t + .03, t - .03, m); craze = np.exp(-(noise(v, .035, seed + 3, 2) / .035) ** 2) * st(-.3, .3, m)
    dirt = np.clip(-p, 0, 1) * .8 + st(.1, .7, noise(v * [1, 1, .2], .07, seed + 4, 3)) * .5; dirt = np.clip(dirt + .25 * np.clip(-n[:, 2], 0, 1), 0, .92)
    base = base * .82 + base.mean(1, keepdims=True) * .13; c = base * (.86 + .22 * g)[:, None]; c = mix(c, (.10, .085, .065), dirt); c = mix(c, (.12, .10, .08), craze * .55); primer = mix((.62, .56, .46), (.42, .36, .28), g); c = mix(mix(mix(*wood, g), (.07, .06, .05), dirt * .7), c, on); rim = st(t + .08, t + .02, m) - on; c = mix(c, primer, np.clip(rim, 0, 1) * .8)
    green = st(.25, .75, noise(v, .22, seed + 6, 4)) * np.clip(n[:, 2] * .6 + .3, 0, 1); c = mix(c, (.16, .19, .08), green * .55); return np.clip(c, 0, 1), np.clip(rough + .4 * (1 - on) + .25 * dirt, 0, 1), on


def carve(name, make, tris=4500, size=1024, cage=.012, far=None, version=1, src=None):
    """`make()` gives (points, triangles, {paint: colours seen on screen}, roughness[, metal])."""
    import inspect
    code = hashlib.md5(((inspect.getsource(sys.modules[make.__module__]) if src is None else src) + inspect.getsource(aged)).encode() + f'{tris}{size}{version}'.encode()).hexdigest()[:10]; os.makedirs(f'{WORK}/sculpt', exist_ok=True); path = f'{WORK}/sculpt/{name}-{code}.npz'
    if not os.path.exists(path):
        import kit, bpy
        out = make(); v, f, paints, rough = out[:4]; metal = out[4] if len(out) > 4 else None; print(name, len(f), 'triangles carved', flush=True); kit.fresh(); f = f[:, ::1]; hi = kit.mesh('high', v, f)
        def attr(k, c): a = hi.data.color_attributes.new(k, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[c, np.ones(len(c))].astype(np.float32).ravel())
        for k, c in paints.items(): attr(f'p-{k}', lib.lin(c))
        attr('rough', np.stack([rough, rough * 0 if metal is None else metal, rough * 0], 1)); N = kit.Nodes('m'); at = N.new('ShaderNodeVertexColor'); ro = N.new('ShaderNodeVertexColor', layer_name='rough'); se = N.new('ShaderNodeSeparateColor'); at.layer_name = f'p-{next(iter(paints))}'; N.link(at.outputs[0], N.bsdf.inputs['Base Color']); N.link(ro.outputs[0], se.inputs[0]); N.link(se.outputs[0], N.bsdf.inputs['Roughness'])
        a, b = kit.thin(*((v.astype(float), f) if len(out) < 6 else (out[5][0].astype(float), out[5][1])), tris); vm, idx, uv, use = kit.unwrap(a, b, size); lo = kit.mesh('low', a, vm[idx], uv, idx.ravel()); pics = kit.bake(hi, lo, size, N.mat, cage); cols = {next(iter(paints)): pics['DIFFUSE']}; sc = bpy.context.scene; node = [q for q in lo.data.materials[0].node_tree.nodes if q.type == 'TEX_IMAGE'][0]
        def again(kind='DIFFUSE'):
            img = bpy.data.images.new('x', size, size); img.colorspace_settings.name = 'sRGB' if kind == 'DIFFUSE' else 'Non-Color'; node.image = img; sc.cycles.samples = 2; bpy.ops.object.bake(type=kind); q = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(q); return (q.reshape(size, size, 4)[::-1, :, :3] * 255 + .5).clip(0, 255).astype(np.uint8)
        for k in list(paints)[1:]: at.layer_name = f'p-{k}'; cols[k] = again()
        met = np.zeros((size, size), np.uint8)
        if metal is not None: em = N.new('ShaderNodeEmission'); N.link(se.outputs[1], em.inputs[0]); N.t.links.new(em.outputs[0], [q for q in N.t.nodes if q.type == 'OUTPUT_MATERIAL'][0].inputs[0]); met = again('EMIT')[..., 0]
        ao = pics['AO'][..., :1] / 255.; P, n, u, t, i = kit.corners(lo); m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = (far or max(260, tris * .11)) / len(i); m.use_symmetry = False; ev = lo.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(ev); fo = bpy.data.objects.new('far', me); sc.collection.objects.link(fo); Pf, nf, uf, tf, jf = kit.corners(fo)
        def w(x, q): b = io.BytesIO(); Image.fromarray(x).save(b, 'WEBP', quality=q, method=5); return np.frombuffer(b.getvalue(), np.uint8)
        d = dict(P=P, n=n, u=u, t=t, i=i, Pf=Pf, nf=nf, uf=uf, jf=jf, normal=w(pics['NORMAL'], 86), orm=w(np.asarray(Image.fromarray(np.stack([pics['AO'][..., 0], pics['ROUGHNESS'][..., 0], met], -1)).resize((size // 2,) * 2)), 80))
        for k, c in cols.items(): d[f'c-{k}'] = w((c * (.40 + .60 * ao)).astype(np.uint8), 86)
        np.savez(path, **d); print('  baked; use', round(use, 2), flush=True)
    z = np.load(path); MESH[name] = {k: z[k] for k in ('P', 'n', 'u', 't', 'i', 'Pf', 'nf', 'uf', 'jf')}; out = {}
    for k in z.files:
        if k.startswith('c-'): s = f'{name}-{k[2:]}'; SCULPT[s] = [z[k].tobytes(), z['normal'].tobytes(), z['orm'].tobytes()]; KIND[s] = (None, {}); SCALE[s] = 1.; out[k[2:]] = s
    return out


def piece(name, keep=None):
    """The carved mesh. `keep(points)` can leave part of it out, for broken things."""
    m = MESH[name]; q = M(m['Pf'], m['nf'], m['uf'], m['jf']) if L.far else M(m['P'], m['n'], m['u'], m['i'], None, m['t'])
    if keep is not None: q.f = q.f[keep(q.v[q.f].mean(1))]
    return q
