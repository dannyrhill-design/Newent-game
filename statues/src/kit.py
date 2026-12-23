"""Shared tools: turn a very detailed mesh into a browser model that keeps the detail.

A detailed mesh is thinned, unwrapped, and its fine carving, colour and roughness are
baked from the detailed mesh into textures. Weathering is worked out in Blender from the
shape itself: dirt gathers in the folds, rain leaves streaks, moss sits on the tops.
Units are metres, z up, front facing -y (Blender), which becomes y up, front +z in the game.
"""
import io, json, os, struct, time
import bpy, numpy as np, fast_simplification, xatlas
from PIL import Image
from scipy.ndimage import map_coordinates
from scipy.sparse import coo_matrix

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.environ.get('TEXTURES', os.path.join(HERE, '..', 'work', 'textures'))
SCANS = os.environ.get('SCANS', os.path.join(HERE, '..', 'work', 'scans'))
OUT = os.environ.get('OUT', os.path.join(HERE, '..', 'model'))


FOOTING = .15  # how far everything goes below ground, so it can stand on a slope


# ---------- shapes ----------
def noise(p, scale, seed=0, octaves=4):
    """Smooth 3D noise, about -1..1, at points p (n, 3); `scale` is the size of the largest lumps in metres."""
    g = np.random.default_rng(seed).uniform(-1, 1, (32, 32, 32)).astype(np.float32); out = 0; amp = 1; tot = 0
    for o in range(octaves):
        out = out + amp * map_coordinates(g, ((p / scale) * 2 ** o + 7.3 * o + 16).T, order=1 if o > 1 else 3, mode='grid-wrap'); tot += amp; amp *= .5
    return out / tot * 1.6


def normals(v, f):
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for i in range(3):
        for k in range(3): n[:, k] += np.bincount(f[:, i], c[:, k], len(v))
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def grid(P, wrap_u=True, cap=True):
    """Triangles for a (rows, columns, 3) grid of points going up in rows, anticlockwise in columns."""
    r, c = P.shape[:2]; i = np.arange(r * c).reshape(r, c); j = np.roll(i, -1, 1) if wrap_u else i[:, 1:]; a = i if wrap_u else i[:, :-1]
    q = np.stack([a[:-1], j[:-1], j[1:], a[1:]], -1).reshape(-1, 4); f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); v = P.reshape(-1, 3)
    if cap:
        n = len(v); v = np.concatenate([v, [P[0].mean(0)], [P[-1].mean(0)]]); e = np.arange(c); nx = (e + 1) % c
        f = np.concatenate([f, np.stack([np.full(c, n), nx, e], 1), np.stack([np.full(c, n + 1), (r - 1) * c + e, (r - 1) * c + nx], 1)])
    return v.astype(np.float64), f


def join(*parts):
    v, f, n = [], [], 0
    for a, b in parts: v.append(a); f.append(b + n); n += len(a)
    return np.concatenate(v), np.concatenate(f)


def resample(profile, step, soft=0):
    """Points every `step` metres along a (radius, height) line, its corners cut `soft` times into curves."""
    p = np.array(profile, float)
    for _ in range(soft): p = np.concatenate([p[:1], np.stack([p[:-1] * .75 + p[1:] * .25, p[:-1] * .25 + p[1:] * .75], 1).reshape(-1, 2)[1:-1], p[-1:]])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; t = np.linspace(0, d[-1], int(d[-1] / step) + 2)
    return np.stack([np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])], 1)


def worn(v, f, amount=.004, size=.12, chips=.012, seed=0):
    """Years outside: a slightly uneven face, with bites knocked out of the edges."""
    n = normals(v, f); d = noise(v, size, seed) * amount + noise(v, size * .15, seed + 1) * amount * .25
    # find the outward corners: points that stand proud of their smoothed surroundings
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); a = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v),) * 2).tocsr(); a = a + a.T; w = 1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1); q = v
    for _ in range(30): q = q * .4 + .6 * (a @ q) * w[:, None]
    proud = np.clip(((v - q) * n).sum(1) / .0022, 0, 1)
    for _ in range(4): proud = np.maximum(proud, (a @ proud) * w)
    c = noise(v, size * .45, seed + 2, 4); d -= np.clip(c - .34, 0, .4) * chips * 1.8 * proud
    return v + n * d[:, None], f


def plinth(w, d, h, step=.006, seed=0, panel=True):
    """A moulded square plinth with a blank sunk panel on the front, ready for words."""
    b = min(w, d) * .5; s = h
    prof = [(1.0, -FOOTING), (1.0, .16 * s), (.985, .175 * s), (.94, .19 * s), (.93, .21 * s), (.90, .235 * s), (.885, .25 * s), (.88, .27 * s),
            (.88, .80 * s), (.89, .815 * s), (.92, .83 * s), (.95, .86 * s), (.985, .875 * s), (.99, .89 * s), (.99, .985 * s), (.975, s)]
    p = resample([(b * a, z) for a, z in prof], step); per = np.linspace(0, 1, int((w + d) * 2 / step), endpoint=False)
    # walk the outline: front, right, back, left
    P = np.zeros((len(p), len(per), 3)); ex, ey = w / 2 - b, d / 2 - b
    k = per * 4; side = k.astype(int); t = (k - side) * 2 - 1
    for i, (r, z) in enumerate(p):
        hx, hy = ex + r, ey + r
        x = np.choose(side, [t * hx, hx, -t * hx, -hx]); y = np.choose(side, [-hy, t * hy, hy, -t * hy]); P[i] = np.stack([x, y, np.full_like(x, z)], 1)
    if panel:
        fx = np.abs(P[..., 0]) / (w * .33); z = P[..., 2]; m = (side[None] == 0) & (z > .3 * s) & (z < .76 * s)
        edge = np.minimum((1 - fx) * w * .33, np.minimum(z - .33 * s, .73 * s - z)); P[..., 1] += m * np.clip(edge / .012, 0, 1) * .014
    # flat top and bottom, filled with rings so the wear shows there too
    top = P[-1]; mid = top.mean(0); rings = [mid + (top - mid) * q for q in np.linspace(1, .02, int(b / step / 2))[1:]]
    return worn(*grid(np.concatenate([P, np.array(rings)])), amount=.0025, chips=.02, size=.14, seed=seed)


# ---------- Blender ----------
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    w = bpy.data.worlds.new('w'); sc.world = w; return sc


def mesh(name, v, f, uv=None, uvidx=None):
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel())
    me.loops.add(len(f) * 3); me.loops.foreach_set('vertex_index', np.asarray(f, np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f), dtype=np.int32) * 3)
    me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); me.update(calc_edges=True)
    if uv is not None: me.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uv[uvidx], np.float32).ravel())
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob


class Nodes:
    """Short names for building a Blender material."""
    def __init__(s, name):
        s.mat = bpy.data.materials.new(name); s.mat.use_nodes = True; s.t = s.mat.node_tree; s.bsdf = s.t.nodes['Principled BSDF']; s.bsdf.inputs['Specular IOR Level'].default_value = .5
        s.pos = s.new('ShaderNodeNewGeometry')
    def new(s, kind, **kw):
        n = s.t.nodes.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def link(s, a, b):
        if hasattr(a, 'is_output'): s.t.links.new(a, b)
        else: b.default_value = a
    def math(s, op, a, b=0., c=None, clamp=False):
        n = s.new('ShaderNodeMath', operation=op, use_clamp=clamp); s.link(a, n.inputs[0]); s.link(b, n.inputs[1])
        if c is not None: s.link(c, n.inputs[2])
        return n.outputs[0]
    def step(s, x, lo, hi, to=(0., 1.)):
        n = s.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.link(x, n.inputs[0])
        for i, q in enumerate((lo, hi) + tuple(to)): n.inputs[i + 1].default_value = q
        return n.outputs[0]
    def mix(s, t, a, b, mode='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.link(t, n.inputs[0]); s.link(a if hasattr(a, 'is_output') else (*a, 1), n.inputs[6]); s.link(b if hasattr(b, 'is_output') else (*b, 1), n.inputs[7]); return n.outputs[2]
    def at(s, scale):
        n = s.new('ShaderNodeVectorMath', operation='MULTIPLY'); s.link(s.pos.outputs['Position'], n.inputs[0]); n.inputs[1].default_value = scale if hasattr(scale, '__len__') else (scale,) * 3; return n.outputs[0]
    def noise(s, scale, detail=6., rough=.55, warp=0.):
        n = s.new('ShaderNodeTexNoise'); s.link(s.at(scale), n.inputs['Vector']); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = warp; return n.outputs[0]
    def image(s, name, kind, size):
        """A Poly Haven texture, repeated every `size` metres from three sides."""
        f = [x for x in os.listdir(f'{TEX}/{name}/2k') if f'_{kind}_' in x][0]; img = bpy.data.images.load(f'{TEX}/{name}/2k/{f}', check_existing=True)
        if kind != 'diff': img.colorspace_settings.name = 'Non-Color'
        n = s.new('ShaderNodeTexImage', projection='BOX', projection_blend=.35); n.image = img; s.link(s.at(1 / size), n.inputs[0]); return n.outputs[0]
    def grey(s, c):
        n = s.new('ShaderNodeRGBToBW'); s.link(c, n.inputs[0]); return n.outputs[0]


def stone(kind='marble', height=2., reach=.12, moss=.5, dirt=1., lichen=.5, seed=0., tint=(.66, .63, .57), streaks=26.):
    """Weathered stone. `reach` is how far from a fold its dirt spreads; `height` is the object's height, both in metres."""
    N = Nodes('stone'); z = N.new('ShaderNodeSeparateXYZ'); N.link(N.pos.outputs['Position'], z.inputs[0]); z = z.outputs[2]
    up = N.new('ShaderNodeSeparateXYZ'); N.link(N.pos.outputs['Normal'], up.inputs[0]); up = up.outputs[2]
    ao = N.new('ShaderNodeAmbientOcclusion', samples=8); ao.inputs['Distance'].default_value = reach; ao = ao.outputs[1]
    fold = N.step(ao, .95, .38); big = N.noise(2.6 + seed * .01); fine = N.noise(38.); mid = N.noise(9., warp=.6)
    if kind == 'marble':
        tex = N.grey(N.image('marble_rock_01', 'diff', .9)); grain = N.image('rock_01', 'disp', .35)
        vein = N.math('ABSOLUTE', N.math('SUBTRACT', N.noise(3.1, 5., .5, 2.2), .5)); vein = N.step(vein, .035, .0)
        c = N.mix(N.step(big, .35, .7), tint, tuple(q * .84 for q in tint)); c = N.mix(N.math('MULTIPLY', vein, .30), c, (.33, .33, .35))
        c = N.mix(.35, c, N.mix(1., c, N.mix(N.step(tex, .12, .55), (.55, .54, .5), (1.12, 1.1, 1.06)), 'MULTIPLY')); rough = .56; relief = .0024
    else:
        t = N.image('worn_rock_natural_01', 'diff', .8); grain = N.image('rock_pitted_mossy', 'disp', .6); c = N.mix(.45, t, tint); c = N.mix(N.step(big, .3, .7, (0., .5)), c, (.30, .28, .24)); rough = .84; relief = .003
    # rain: streaks that run down the steep faces, worst under ledges
    streak = N.noise((streaks, streaks, streaks * .042), 5., .6); steep = N.step(N.math('ABSOLUTE', up), .85, .35)
    s1 = N.math('MULTIPLY', N.math('MULTIPLY', N.step(streak, .49, .66), steep), N.step(big, .30, .55))
    soot = N.math('ADD', N.math('MULTIPLY', fold, 1.05), N.math('MULTIPLY', s1, .80)); soot = N.math('MULTIPLY', N.math('ADD', soot, N.math('MULTIPLY', N.step(mid, .50, .74), .34)), dirt, clamp=True)
    c = N.mix(soot, c, N.mix(N.step(fine, .3, .7), (.050, .050, .044), (.115, .108, .088)))
    # green film, thickest low down and in damp folds
    low = N.step(z, min(1.6, height * .55), 0.); film = N.math('MULTIPLY', N.math('ADD', N.math('MULTIPLY', low, .55), N.math('MULTIPLY', fold, .35)), N.math('MULTIPLY', N.step(mid, .32, .60), moss * 1.7), clamp=True)
    c = N.mix(film, c, N.mix(N.step(fine, .35, .65), (.085, .105, .050), (.17, .19, .10)))
    # lichen: round pale and ochre crusts
    vor = N.new('ShaderNodeTexVoronoi', feature='F1'); N.link(N.at(15.), vor.inputs['Vector']); vor.inputs['Scale'].default_value = 1
    ring = N.math('ADD', vor.outputs['Distance'], N.math('MULTIPLY', N.math('SUBTRACT', fine, .5), 1.0)); spot = N.math('MULTIPLY', N.step(ring, .30, .20), N.step(N.noise(3.7), .58 - .16 * lichen, .68 - .16 * lichen))
    spot = N.math('MULTIPLY', spot, .70 * min(1., lichen * 1.6)); c = N.mix(spot, c, N.mix(N.step(N.noise(5.3), .54, .60), (.46, .48, .40), (.45, .33, .10)))
    # moss: cushions on tops and ledges
    mossy = N.math('ADD', N.math('MULTIPLY', N.step(up, .35, .95), .62), N.math('ADD', N.math('MULTIPLY', fold, .30), N.math('MULTIPLY', low, .16)))
    mm = N.math('MULTIPLY', N.step(N.math('ADD', mossy, N.math('ADD', N.math('MULTIPLY', N.math('SUBTRACT', mid, .5), 1.3), N.math('MULTIPLY', N.math('SUBTRACT', N.noise(55., 5., .65), .5), 1.1))), .80 - .26 * moss, 1.02 - .26 * moss), min(1., moss * 4))
    mc = N.mix(N.step(N.noise(4.3), .4, .62, (0., .5)), N.mix(.35, N.mix(N.step(fine, .3, .72), (.022, .034, .009), (.085, .108, .028)), N.image('moss_wood', 'diff', .5)), (.095, .080, .035)); c = N.mix(mm, c, mc)   # green, browner in patches
    r = N.math('ADD', rough, N.math('MULTIPLY', soot, .30)); r = N.math('ADD', r, N.math('MULTIPLY', N.math('ADD', mm, spot), .3), clamp=True); r = N.math('ADD', r, N.math('MULTIPLY', N.math('SUBTRACT', N.grey(grain), .5), .15), clamp=True)
    h = N.math('ADD', N.math('MULTIPLY', N.grey(grain), relief), N.math('MULTIPLY', N.math('MULTIPLY', mm, N.math('ADD', .5, N.noise(110., 3.))), .008)); h = N.math('ADD', h, N.math('MULTIPLY', spot, .0012))
    b = N.new('ShaderNodeBump'); b.inputs['Distance'].default_value = 1.; b.inputs['Strength'].default_value = 1.; N.link(h, b.inputs['Height'])
    N.link(c, N.bsdf.inputs['Base Color']); N.link(r, N.bsdf.inputs['Roughness']); N.link(b.outputs[0], N.bsdf.inputs['Normal']); return N.mat


def thin(v, f, tris):
    if len(f) <= tris: return v, f
    a, b = v.astype(np.float32), f.astype(np.int32)
    a, b = fast_simplification.simplify(a, b, target_count=int(tris), agg=3)   # quick and gentle, but can stop short
    if len(b) > tris * 1.03:
        o = mesh('thin', a, b); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(b); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
        a = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', a); a = a.reshape(-1, 3); b = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', b); b = b.reshape(-1, 3); bpy.data.objects.remove(o)
    return a.astype(np.float64), b


def unwrap(v, f, size):
    n = normals(v, f); at = xatlas.Atlas(); at.add_mesh(v.astype(np.float32), f.astype(np.uint32), n.astype(np.float32)); co = xatlas.ChartOptions(); co.max_iterations = 1; co.max_cost = 4.; po = xatlas.PackOptions(); po.padding = max(2, size // 512); po.resolution = size; po.bilinear = True; po.bruteForce = False
    at.generate(co, po); vm, idx, uv = at[0]; return vm, idx.astype(np.int64), uv, at.utilization


def bake(high, low, full, mat, cage, samples=4):
    """Bakes colour, normal, roughness and shade from `high` (one mesh, or a list of meshes with their materials) onto `low`; returns them as pictures."""
    sc = bpy.context.scene; highs = high if isinstance(high, list) else [(high, mat)]; m = bpy.data.materials.new('target'); m.use_nodes = True; low.data.materials.clear(); low.data.materials.append(m); node = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = node
    for o in bpy.data.objects: o.select_set(False)
    for o, q in highs: o.data.materials.clear(); o.data.materials.append(q); o.select_set(True)
    low.select_set(True); bpy.context.view_layer.objects.active = low; b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = cage; b.max_ray_distance = cage * 3; b.margin = max(4, full // 128); b.use_pass_direct = b.use_pass_indirect = False; b.use_pass_color = True
    out = {}
    for kind, n, size in (('DIFFUSE', samples, full), ('NORMAL', 2, full), ('ROUGHNESS', 2, full), ('AO', 16, full // 2)):
        t0 = time.time(); img = bpy.data.images.new(kind, size, size, float_buffer=False); img.colorspace_settings.name = 'sRGB' if kind == 'DIFFUSE' else 'Non-Color'; node.image = img; sc.cycles.samples = n
        bpy.ops.object.bake(type=kind); a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a); a = (a.reshape(size, size, 4)[::-1, :, :3] * 255 + .5).clip(0, 255).astype(np.uint8)
        out[kind] = a if size == full else np.asarray(Image.fromarray(a).resize((full, full), Image.BICUBIC)); print(f'  {kind} {time.time() - t0:.0f}s', flush=True)
    return out


# ---------- game file ----------
def webp(a, q=88):
    b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', quality=q, method=4); return b.getvalue()


class Glb:
    def __init__(s): s.bin = bytearray(); s.d = dict(asset=dict(version='2.0', generator='Newent statues'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp'])
    def view(s, raw, target=None):
        while len(s.bin) % 4: s.bin.append(0)
        s.d['bufferViews'].append(dict(buffer=0, byteOffset=len(s.bin), byteLength=len(raw), **({'target': target} if target else {}))); s.bin += raw; return len(s.d['bufferViews']) - 1
    def acc(s, a, idx=False):
        a = np.ascontiguousarray(a, np.float32 if not idx else (np.uint16 if a.max() < 65535 else np.uint32)); d = dict(bufferView=s.view(a.tobytes(), 34963 if idx else 34962), componentType={'f': 5126, 'H': 5123, 'I': 5125}[a.dtype.char], count=len(a), type='SCALAR' if a.ndim == 1 else f'VEC{a.shape[1]}')
        if a.ndim == 2 and a.shape[1] == 3: d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        s.d['accessors'].append(d); return len(s.d['accessors']) - 1
    def tex(s, a, q=88):
        raw = a if isinstance(a, bytes) else webp(a, q); s.d['images'].append(dict(bufferView=s.view(raw), mimeType='image/webp')); s.d['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(s.d['images']) - 1)))); return dict(index=len(s.d['textures']) - 1)
    def material(s, name, color=None, normal=None, orm=None, ao=True, **kw):
        m = dict(name=name, pbrMetallicRoughness=dict(metallicFactor=0. if orm is None else 1., roughnessFactor=1.)); p = m['pbrMetallicRoughness']; p.update(kw.pop('pbr', {}))
        if color is not None: p['baseColorTexture'] = s.tex(color)
        if normal is not None: m['normalTexture'] = s.tex(normal, 92)
        if orm is not None: p['metallicRoughnessTexture'] = s.tex(orm); m.update(occlusionTexture=dict(p['metallicRoughnessTexture'])) if ao else 0
        m.update(kw); s.d['materials'].append(m); return len(s.d['materials']) - 1
    def mesh(s, name, prims, extras=None):
        """prims: list of (position, normal, uv, tangent or None, colour or None, indices, material), z up."""
        ps = []
        for v, n, uv, t, col, f, m in prims:
            r = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); at = dict(POSITION=s.acc(r(v)), NORMAL=s.acc(r(n)))
            if uv is not None: at['TEXCOORD_0'] = s.acc(np.stack([uv[:, 0], 1 - uv[:, 1]], 1))
            if t is not None: at['TANGENT'] = s.acc(np.c_[r(t[:, :3]), t[:, 3]])
            if col is not None: at['COLOR_0'] = s.acc(col)
            ps.append(dict(attributes=at, indices=s.acc(np.asarray(f).ravel(), True), material=m))
        s.d['meshes'].append(dict(name=name, primitives=ps)); s.d['nodes'].append(dict(name=name, mesh=len(s.d['meshes']) - 1, **({'extras': extras} if extras else {}))); s.d['scenes'][0]['nodes'].append(len(s.d['nodes']) - 1)
    def save(s, path, credit=''):
        if credit: s.d['asset']['copyright'] = credit
        while len(s.bin) % 4: s.bin.append(0)
        s.d['buffers'] = [dict(byteLength=len(s.bin))]; j = json.dumps({k: v for k, v in s.d.items() if v != []}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as o: o.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(s.bin)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s.bin), 0x004E4942) + s.bin)
        tris = sum(s.d['accessors'][p['indices']]['count'] for m in s.d['meshes'] for p in m['primitives']) // 3; print(os.path.basename(path), tris, 'triangles', round(os.path.getsize(path) / 1e6, 2), 'MB', flush=True); return tris


def corners(ob):
    """One vertex for each distinct corner of a Blender mesh, with the tangents its normal map was baked against."""
    me = ob.data; me.calc_tangents(uvmap=me.uv_layers[0].name); L = len(me.loops)
    def g(k, w, src=me.loops): a = np.empty(L * w, np.float32); src.foreach_get(k, a); return a.reshape(L, w) if w > 1 else a
    vi = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); uv = g('uv', 2, me.uv_layers[0].data)
    t = np.c_[g('tangent', 3), g('bitangent_sign', 1)]; n = g('normal', 3); full = np.c_[co.reshape(-1, 3)[vi], n, uv, t]; key = np.c_[vi, np.round(uv * 16384), np.round(t * 8)].astype(np.int64); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    q = full[i]; return q[:, :3], q[:, 3:6], q[:, 6:8], q[:, 8:12], inv.reshape(-1, 3)


def finish(name, v, f, mat, levels, cage, credit='', extras=None, blend=False, extra=None):
    """Makes <name>.glb and <name>-far.glb. levels: (suffix, triangles, texture size)."""
    hi = mesh('high', v, f); res = {}
    for suffix, tris, size in levels:
        t0 = time.time(); a, b = thin(v, f, tris); vm, idx, uv, use = unwrap(a, b, size); t1 = time.time(); lo = mesh('low', a, vm[idx], uv, idx.ravel()); pics = bake(hi, lo, size, mat, cage); orm = np.stack([pics['AO'][..., 0], pics['ROUGHNESS'][..., 0], np.zeros((size, size), np.uint8)], -1)
        g = Glb(); m = g.material('stone', pics['DIFFUSE'], pics['NORMAL'], orm); P, n, u, t, i = corners(lo); g.mesh(name, [(P, n, u, None if suffix else t, None, i, m)], extras)
        if extra: extra(g, suffix)
        g.save(f'{OUT}/{name}{suffix}.glb', credit); print(f'  unwrap {t1-t0:.0f}s use {use:.2f}, bake {time.time()-t1:.0f}s, corners {len(P)}', flush=True); bpy.data.objects.remove(lo)
    bpy.data.objects.remove(hi)
