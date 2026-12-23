"""Four smaller finds from open scans and models: python others.py veiled|nymph|cat|gnome"""
import os, sys, numpy as np, bpy, kit
from PIL import Image

ART = os.environ.get('ART', os.path.join(kit.HERE, '..', 'work', 'art'))
PHAV = 'from Poly Haven (CC0), https://polyhaven.com/a/{}. Set up for Newent in 3D.'


def read(ob):
    """Points, normals, texture places and triangles of a Blender object, one vertex for each corner."""
    me = ob.data; me.calc_loop_triangles(); M = np.array(ob.matrix_world); n = len(me.loop_triangles); li = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', li); L = len(me.loops)
    def g(src, k, w): a = np.empty(len(src) * w, np.float32); src.foreach_get(k, a); return a.reshape(-1, w)
    vi = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', vi); v = g(me.vertices, 'co', 3)[vi]; nn = np.empty(L * 3, np.float32); me.corner_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); uv = g(me.uv_layers[0].data, 'uv', 2)
    full = np.c_[v @ M[:3, :3].T + M[:3, 3], nn, uv]; _, i, inv = np.unique(np.c_[vi, np.round(uv * 16384), np.round(nn * 100)].astype(np.int64), axis=0, return_index=True, return_inverse=True); q = full[i]; return q[:, :3], q[:, 3:6], q[:, 6:8], inv[li].reshape(-1, 3)


def load(path):
    b = set(bpy.data.objects); (bpy.ops.import_scene.fbx if path.endswith('fbx') else bpy.ops.import_scene.gltf)(filepath=path); bpy.context.view_layer.update(); return [o for o in bpy.data.objects if o not in b and o.type == 'MESH'][0]


def seat(v, height):
    k = height / np.ptp(v[:, 2]); v = v * k; v[:, 2] -= v[:, 2].min(); foot = v[v[:, 2] < height * .05]; v[:, :2] -= (foot[:, :2].min(0) + foot[:, :2].max(0)) / 2; return v, k


def fewer(ob, share):
    if share < 1: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = share; bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='d')


def stand(size, seed, look, h, tris, px):
    """A baked stone plinth for a model that brings its own textures."""
    v, f = kit.plinth(*size, max(.005, size[0] / 190), seed=seed); hi = kit.mesh('h', v, f); a, b = kit.thin(v, f, tris); vm, idx, uv, _ = kit.unwrap(a, b, px); lo = kit.mesh('l', a, vm[idx], uv, idx.ravel()); p = kit.bake(hi, lo, px, kit.stone('stone', h, .06, *look), .012); o = np.stack([p['AO'][..., 0], p['ROUGHNESS'][..., 0], np.zeros((px, px), np.uint8)], -1); c = kit.corners(lo); bpy.data.objects.remove(hi); bpy.data.objects.remove(lo); return c, (p['DIFFUSE'], p['NORMAL'], o)


def ready(name, model, height, size=None, look=(.8, .9, .7, 3, (.45, .43, .38)), share=1., paint=None, glow=None):
    """A Poly Haven model with its own textures, on one of our plinths."""
    H = height + (size[2] if size else 0)
    for suffix, keep, px, st in (('', share, 2048, (1800, 1024)), ('-far', share * .1, 512, (200, 256))):
        kit.fresh(); ob = load(f'{ART}/{model}/2k/{model}_2k.gltf'); fewer(ob, keep); v, n, uv, f = read(ob); v, _ = seat(v, height); v[:, 2] += size[2] - .004 if size else 0
        pic = lambda k: np.asarray(Image.open(f'{ART}/{model}/2k/textures/{model}_{k}_2k.jpg').convert('RGB').resize((px, px), Image.LANCZOS)); d, nm, arm = pic('diff'), pic('nor_gl'), pic('arm'); g = kit.Glb(); kw = {}
        if glow: e = glow(d); kw = dict(emissiveTexture=g.tex(e), emissiveFactor=[1., 1., 1.])
        if paint: d, arm = paint(d, arm)
        prims = [(v, n, uv, None, None, f, g.material(name, d, nm, arm, **kw))]
        if size: (a, b, c, t, i), (pd, pn, po) = stand(size, 40 + len(name), look, H, *st); prims.append((a, b, c, None if suffix else t, None, i, g.material('plinth', pd, pn, po)))
        r = float(np.abs(v[:, :2]).max()); g.mesh('statue-' + name, prims, dict(height=round(H, 2), solid=dict(shape='box', size=[size[0], H, size[1]]) if size else dict(shape='cylinder', radius=round(r * .8, 2), height=H))); g.save(f'{kit.OUT}/statue-{name}{suffix}.glb', f'"{model}" ' + PHAV.format(model))


def nymph():
    """A seated marble nymph. The scan's own carved detail and shade are read in, then it is weathered like David."""
    kit.fresh(); ob = load(f'{ART}/Nymph/Nymph.fbx'); v, n, uv, f = read(ob); v, _ = seat(v, 1.38); w, d, h = .92, .92, .55; v[:, 2] += h - .01; bpy.data.objects.remove(ob)
    pv, pf = kit.plinth(w, d, h, .005, seed=77); mat = kit.stone('marble', 1.9, .08, .6, 1., .7); hi = kit.mesh('h', v, f, uv, f.ravel()); hi.data.normals_split_custom_set_from_vertices(n.tolist()); carved = kit.stone('marble', 1.9, .08, .6, 1., .7)
    t = carved.node_tree; im = t.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{ART}/Nymph/Nymph_normals.png'); im.image.colorspace_settings.name = 'Non-Color'; nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(im.outputs[0], nm.inputs['Color']); b = [q for q in t.nodes if q.type == 'BUMP'][0]; t.links.new(nm.outputs[0], b.inputs['Normal'])
    ph = kit.mesh('p', pv, pf); ph.data.materials.append(mat); ph.select_set(True)
    a0, b0 = weld(v, f)
    for suffix, tris, px in (('', 23000, 2048), ('-far', 2300, 512)):
        a, b = kit.join(kit.thin(a0, b0, tris * .92), kit.thin(pv, pf, tris * .08)); vm, idx, u, use = kit.unwrap(a, b, px); lo = kit.mesh('l', a, vm[idx], u, idx.ravel()); p = kit.bake([(hi, carved), (ph, mat)], lo, px, None, .012); o = np.stack([p['AO'][..., 0], p['ROUGHNESS'][..., 0], np.zeros((px, px), np.uint8)], -1); g = kit.Glb(); m = g.material('stone', p['DIFFUSE'], p['NORMAL'], o); P, nn, u, tt, i = kit.corners(lo); g.mesh('statue-nymph', [(P, nn, u, None if suffix else tt, None, i, m)], dict(height=1.92, solid=dict(shape='box', size=[w, 1.92, d]))); g.save(f'{kit.OUT}/statue-nymph{suffix}.glb', 'Nymph, scan by Three D Scans (no copyright), https://threedscans.com, prepared by Keijiro Takahashi, https://github.com/keijiro/ThreeDScans. Weathered for Newent in 3D.'); bpy.data.objects.remove(lo)


def weld(v, f):
    _, i, inv = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1)[f]; return v[i], f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]


def faded(d, arm):
    """Years in the rain: paint gone chalky and grimy, darker in the creases."""
    x = d.astype(np.float32) / 255; g = x.mean(2, keepdims=True); n = d.shape[0]; rng = np.random.default_rng(1); blot = np.asarray(Image.fromarray((rng.random((24, 24)) * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)).astype(np.float32)[..., None] / 255; speck = np.asarray(Image.fromarray((rng.random((n // 4, n // 4)) * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)).astype(np.float32)[..., None] / 255
    x = x * .42 + g * .58; x = x * .72 + .05; ao = arm[..., :1].astype(np.float32) / 255; grime = np.clip((1 - ao) * 2.4 + np.clip(blot * .8 + speck * .5 - .55, 0, 1) * 1.7, 0, .85); x = x * (1 - grime) + np.array([.085, .095, .055]) * grime; a = arm.astype(np.float32); a[..., 1] = np.clip(a[..., 1] * .6 + 110, 0, 255); return (x.clip(0, 1) * 255).astype(np.uint8), a.astype(np.uint8)


def lantern(d):
    """Only the lantern's yellow panes give light."""
    x = d.astype(np.float32) / 255; r, g, b = x[..., 0], x[..., 1], x[..., 2]; m = np.clip((np.minimum(r, g * 1.25) - b - .32) * 6, 0, 1) * (r > .45) * (g > .30) * (r > g * 1.02); return (np.stack([m * 1., m * .62, m * .20], -1) * 255).astype(np.uint8)


if __name__ == '__main__':
    n = sys.argv[1]
    if n == 'veiled': ready('veiled', 'gothic_statue', 1.95, (2.10, 2.10, .34), share=.86)
    if n == 'cat': ready('cat', 'concrete_cat_statue', .42, (.44, .44, .40))
    if n == 'gnome': ready('gnome', 'garden_gnome', .60, share=.8, paint=faded, glow=lantern)
    if n == 'nymph': nymph()
