"""Brings what export/ writes out of the game into Blender: shapes, scattered copies and materials."""
import bpy, hashlib, json, os, numpy as np, math, where, hires
from mathutils import Matrix, Quaternion, Vector
OUT = where.OUT
DT = {'Float32Array': np.float32, 'Uint32Array': np.uint32}
def conv(a):  # three.js (x, y up, z) to Blender (x, y, z up)
    b = np.empty_like(a); b[:, 0] = a[:, 0]; b[:, 1] = -a[:, 2]; b[:, 2] = a[:, 1]; return b
C = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], np.float64)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))

MIDDLE, REACH = (58., -142.), 255.  # the circle the glass stands on, in the game's x and z
# ---------------------------------------------------------------- node helpers
class NT:
    def __init__(s, tree): s.t = tree; s.n = tree.nodes; s.l = tree.links
    def add(s, kind, inputs=None, **kw):
        n = s.n.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        for k, v in (inputs or {}).items(): s.put(n.inputs[k], v)
        return n
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.l.new(v, sock)
        elif v is not None:
            if sock.type == 'RGBA' and hasattr(v, '__len__') and len(v) == 3: v = (*v, 1)
            sock.default_value = v
    def m(s, op, a, b=None, c=None, clamp=False):
        n = s.n.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b, c)):
            if v is not None: s.put(n.inputs[i], v)
        return n.outputs[0]
    def mix(s, f, a, b, mode='MIX', clamp=False):
        n = s.n.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; n.clamp_result = clamp
        s.put(n.inputs[0], f); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def ss(s, x, a, b, lo=0., hi=1.):
        n = s.n.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.put(n.inputs[0], x); s.put(n.inputs[1], a); s.put(n.inputs[2], b); s.put(n.inputs[3], lo); s.put(n.inputs[4], hi); return n.outputs[0]
    def noise(s, vec, scale, detail=2, rough=.5):
        n = s.n.new('ShaderNodeTexNoise'); s.put(n.inputs['Vector'], vec); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; return n.outputs[0]
    def attr(s, name, kind='GEOMETRY'): return s.add('ShaderNodeAttribute', attribute_type=kind, attribute_name=name)

def scene_value(nt, name): return nt.attr(name, 'VIEW_LAYER')  # a custom property of the scene

def group_snow():
    """How much snow lies here, 0 to 1: on what faces up, in patches. The scene's `snow` says how much there is."""
    g = bpy.data.node_groups.get('Newent snow')
    if g: return g
    g = bpy.data.node_groups.new('Newent snow', 'ShaderNodeTree'); g.interface.new_socket('Snow', in_out='OUTPUT', socket_type='NodeSocketFloat'); nt = NT(g)
    o = nt.add('NodeGroupOutput'); geo = nt.add('ShaderNodeNewGeometry'); sep = nt.add('ShaderNodeSeparateXYZ', {0: geo.outputs['True Normal']}); up = nt.ss(nt.m('ABSOLUTE', sep.outputs[2]), .3, .75)
    p = geo.outputs['Position']; n = nt.m('ADD', nt.m('MULTIPLY', nt.noise(p, .9, 1), .45), nt.m('MULTIPLY', nt.noise(p, 5, 3, .65), .55)); t = nt.m('SUBTRACT', .92, scene_value(nt, 'snow').outputs['Fac'])
    lies = nt.ss(nt.m('SUBTRACT', n, t), -.06, .1); far = nt.ss(nt.add('ShaderNodeCameraData').outputs['View Distance'], 70, 300); wide = nt.ss(nt.m('ADD', nt.noise(p, .035, 4, .6), nt.m('MULTIPLY', scene_value(nt, 'snow').outputs['Fac'], .35)), .42, .78, .45, .8); lies = nt.m('ADD', nt.m('MULTIPLY', lies, nt.m('SUBTRACT', 1, far)), nt.m('MULTIPLY', wide, far)); g.links.new(nt.m('MULTIPLY', up, lies), o.inputs[0]); return g

def group_fog():
    """Mist by distance and height, seen by the camera only. The scene's `fog`, `fog_colour`, `fog_low` steer it."""
    g = bpy.data.node_groups.get('Newent mist')
    if g: return g
    g = bpy.data.node_groups.new('Newent mist', 'ShaderNodeTree'); g.interface.new_socket('Shader', in_out='INPUT', socket_type='NodeSocketShader'); g.interface.new_socket('Shader', in_out='OUTPUT', socket_type='NodeSocketShader'); nt = NT(g)
    i = nt.add('NodeGroupInput'); o = nt.add('NodeGroupOutput'); lp = nt.add('ShaderNodeLightPath'); cam = nt.add('ShaderNodeCameraData'); geo = nt.add('ShaderNodeNewGeometry'); z = nt.add('ShaderNodeSeparateXYZ', {0: geo.outputs['Position']}).outputs[2]
    d = cam.outputs['View Distance']; low = scene_value(nt, 'fog_low').outputs['Fac']  # the height it thins out at
    thick = nt.m('ADD', .35, nt.m('MULTIPLY', nt.ss(nt.m('SUBTRACT', z, low), 14, -3), 1.1)); drift = nt.m('ADD', .55, nt.m('MULTIPLY', nt.noise(geo.outputs['Position'], .055, 2), .9))
    k = nt.m('SUBTRACT', 1, nt.m('EXPONENT', nt.m('MULTIPLY', nt.m('MULTIPLY', d, scene_value(nt, 'fog').outputs['Fac']), nt.m('MULTIPLY', nt.m('MULTIPLY', thick, drift), -1))))
    k = nt.m('MULTIPLY', k, lp.outputs['Is Camera Ray']); em = nt.add('ShaderNodeEmission', {'Color': scene_value(nt, 'fog_colour').outputs['Color']}); mx = nt.add('ShaderNodeMixShader', {0: k, 1: i.outputs[0], 2: em.outputs[0]})
    # with `rim` at 1 nothing is left of what lies outside the glass
    far = nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeVectorMath', {0: geo.outputs['Position'], 1: (1, 1, 0)}, operation='MULTIPLY').outputs[0], 1: (MIDDLE[0], -MIDDLE[1], 0)}, operation='DISTANCE').outputs[1]
    gone = nt.m('MULTIPLY', nt.ss(far, REACH - 1.5, REACH), scene_value(nt, 'rim').outputs['Fac']); gone = nt.m('MAXIMUM', gone, nt.m('MULTIPLY', nt.ss(far, REACH - 6, REACH + 70), scene_value(nt, 'haze').outputs['Fac'])); out = nt.add('ShaderNodeMixShader', {0: gone, 1: mx.outputs[0], 2: nt.add('ShaderNodeBsdfTransparent').outputs[0]}); g.links.new(out.outputs[0], o.inputs[0]); return g

def pile(nt, b, coords=None):
    """The nap of velvet: brushed patches, threads too small to count, and a sheen where it turns away."""
    p = coords or nt.add('ShaderNodeTexCoord').outputs['Object']; up = nt.add('ShaderNodeVectorMath', {0: p, 1: (1, 1, .22)}, operation='MULTIPLY').outputs[0]; big = nt.noise(up, 7, 3, .6); fine = nt.noise(up, 420, 2, .7); k = nt.m('ADD', .62, nt.m('ADD', nt.m('MULTIPLY', big, .5), nt.m('MULTIPLY', fine, .34))); c = b.inputs['Base Color']; src = c.links[0].from_socket if c.links else tuple(c.default_value)
    nt.put(c, nt.mix(1, src, nt.add('ShaderNodeCombineColor', {i: k for i in range(3)}).outputs[0], 'MULTIPLY')); bump(nt, b, nt.m('ADD', nt.m('MULTIPLY', fine, .0011), nt.m('MULTIPLY', nt.noise(up, 90, 2), .0016))); b.inputs['Sheen Weight'].default_value = .35; b.inputs['Sheen Roughness'].default_value = .4; b.inputs['Roughness'].default_value = .85
def bump(nt, b, height, strength=.8):
    n = b.inputs['Normal']; q = nt.add('ShaderNodeBump', {'Height': height, 'Strength': strength, 'Distance': 1.})
    if n.links: nt.put(q.inputs['Normal'], n.links[0].from_socket)
    nt.put(n, q.outputs[0])
def grain(nt, b, coords=None, scale=1., k=1.):
    """Fine unevenness for a surface that has no picture of its own: brush marks, dust, wear."""
    p = coords or nt.add('ShaderNodeTexCoord').outputs['Object']; a = nt.noise(p, 260 * scale, 3, .6); w = nt.noise(p, 14 * scale, 5, .62); c = b.inputs['Base Color']; src = c.links[0].from_socket if c.links else tuple(c.default_value); v = nt.m('ADD', 1 - .22 * k, nt.m('ADD', nt.m('MULTIPLY', w, .30 * k), nt.m('MULTIPLY', a, .14 * k))); nt.put(c, nt.mix(1, src, nt.add('ShaderNodeCombineColor', {i: v for i in range(3)}).outputs[0], 'MULTIPLY'))
    r = b.inputs['Roughness']; rs = r.links[0].from_socket if r.links else r.default_value; nt.put(r, nt.m('ADD', nt.m('MULTIPLY', rs, .86), nt.m('MULTIPLY', w, .16), clamp=True)); bump(nt, b, nt.m('ADD', nt.m('MULTIPLY', a, .00035 * k / scale), nt.m('MULTIPLY', w, .0012 * k / scale)))

def finish(nt, shader, alpha=None, fog=True):
    if fog: g = nt.add('ShaderNodeGroup', node_tree=group_fog()); nt.put(g.inputs[0], shader); shader = g.outputs[0]
    if alpha is not None: t = nt.add('ShaderNodeBsdfTransparent'); shader = nt.add('ShaderNodeMixShader', {0: alpha, 1: t.outputs[0], 2: shader}).outputs[0]
    o = nt.add('ShaderNodeOutputMaterial'); nt.put(o.inputs['Surface'], shader); return o

def fogged(mat):
    """Puts the mist into a material made elsewhere (an imported figure, say)."""
    if not mat or not mat.node_tree or mat.get('fogged'): return
    mat['fogged'] = 1; nt = NT(mat.node_tree); out = next((n for n in nt.n if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None)
    if not out or not out.inputs['Surface'].links: return
    l = out.inputs['Surface'].links[0]; src = l.from_socket; nt.l.remove(l)
    n = src.node  # keep see-through parts see-through: slip the mist in under a mix with Transparent
    if n.type == 'MIX_SHADER' and any(k.links and k.links[0].from_node.type == 'BSDF_TRANSPARENT' for k in n.inputs[1:]):
        k = next(k for k in n.inputs[1:] if k.links and k.links[0].from_node.type != 'BSDF_TRANSPARENT'); inner = k.links[0].from_socket; g = nt.add('ShaderNodeGroup', node_tree=group_fog()); nt.put(g.inputs[0], inner); nt.put(k, g.outputs[0]); nt.put(out.inputs['Surface'], src)
    elif n.type == 'BSDF_PRINCIPLED' and (n.inputs['Alpha'].links or n.inputs['Alpha'].default_value < 1):
        a = n.inputs['Alpha']; val = a.links[0].from_socket if a.links else a.default_value
        for k in list(a.links): nt.l.remove(k)
        a.default_value = 1; g = nt.add('ShaderNodeGroup', node_tree=group_fog()); nt.put(g.inputs[0], src); t = nt.add('ShaderNodeBsdfTransparent'); mx = nt.add('ShaderNodeMixShader', {0: val, 1: t.outputs[0], 2: g.outputs[0]}); nt.put(out.inputs['Surface'], mx.outputs[0])
    else: g = nt.add('ShaderNodeGroup', node_tree=group_fog()); nt.put(g.inputs[0], src); nt.put(out.inputs['Surface'], g.outputs[0])

# ---------------------------------------------------------------- one exported set
class Set:
    def __init__(s, name, snowy=True):
        s.name = name; s.dir = f'{OUT}/{name}'; s.meta = json.load(open(f'{s.dir}/meta.json')); s.bin = np.memmap(f'{s.dir}/data.bin', np.uint8, 'r'); s.snowy = snowy; s.images = {}; s.mats = {}; s.src = {}
    def arr(s, r, k=1):
        o, n, t = r; d = DT[t]; a = np.frombuffer(s.bin, d, n, o); return a.reshape(-1, k) if k > 1 else a
    def at(s, g, name):
        a = g['a'].get(name); return s.arr(a['d'], a['k']) if a else None
    def image(s, t, colour=True):
        if not t: return None
        key = (t['id'], colour)
        if key not in s.images:
            p = f"{s.dir}/img{t['id']}.png"
            if not os.path.exists(p): return None
            own = hires.digest(open(p, 'rb').read()); p = hires.better(own) or p; tag = own + ('' if colour else ' data'); im = bpy.data.images.get(tag)  # the rooms and the town share most of their pictures
            if not im: im = bpy.data.images.load(p); im.name = tag; im.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
            s.images[key] = im
        return s.images[key]
    def tex(s, nt, t, colour=True):
        im = s.image(t, colour)
        if not im: return None
        uv = nt.add('ShaderNodeUVMap', uv_map='UVMap').outputs[0]; rx, ry = t['repeat']; ox, oy = t['offset']
        if not t['flipY']: uv = nt.add('ShaderNodeVectorMath', {0: uv, 1: (rx, -ry, 1), 2: (ox, 1 - oy, 0)}, operation='MULTIPLY_ADD').outputs[0]
        elif (rx, ry, ox, oy) != (1, 1, 0, 0): uv = nt.add('ShaderNodeVectorMath', {0: uv, 1: (rx, ry, 1), 2: (ox, oy, 0)}, operation='MULTIPLY_ADD').outputs[0]
        n = nt.add('ShaderNodeTexImage', {0: uv}); n.image = im; return n
    def material(s, i, inst=False, tint=None):
        key = (i, inst, tint)
        if key in s.mats: return s.mats[key]
        m = s.meta['mats'][i]; k = m.get('key') or ''; name = m['name'] or k.split('-')[-1] or m['type']; mat = bpy.data.materials.new(f'{s.name} {name}'); mat.use_nodes = True; nt = NT(mat.node_tree); nt.n.clear(); s.mats[key] = mat
        basic = m['type'] == 'MeshBasicMaterial'; col = nt.add('ShaderNodeRGB').outputs[0]; col.default_value = (*(tint or m.get('color') or [1, 1, 1]), 1); alpha = None
        if m.get('vc'): col = nt.mix(1, col, nt.attr('Col').outputs['Color'], 'MULTIPLY')
        if inst: col = nt.mix(1, col, nt.attr('tint', 'INSTANCER').outputs['Color'], 'MULTIPLY')
        t = s.tex(nt, m.get('map'))
        if t: col = nt.mix(1, col, t.outputs[0], 'MULTIPLY')
        if t and m.get('alphaTest'): alpha = nt.m('GREATER_THAN', t.outputs[1], m['alphaTest'])
        elif m.get('transparent') and m.get('opacity', 1) < 1: alpha = m['opacity']
        if basic:
            e = nt.add('ShaderNodeEmission', {'Color': col, 'Strength': 1.0}); s.out = finish(nt, e.outputs[0], alpha); mat['glow'] = 1; return mat
        if m['type'] == 'ShaderMaterial' and m['name'] == 'pub-fire': col = (.006, .004, .003, 1)  # the back of a hearth: the flames are put in by hand
        rough = m.get('rough') if m.get('rough') is not None else 1; metal = m.get('metal') or 0; r = s.tex(nt, m.get('rou'), False)
        if r: sp = nt.add('ShaderNodeSeparateColor', {0: r.outputs[0]}); col = nt.mix(.6, col, sp.outputs[0], 'MULTIPLY'); rough = nt.m('MULTIPLY', sp.outputs[1], rough); metal = nt.m('MULTIPLY', sp.outputs[2], metal)
        geo = nt.add('ShaderNodeNewGeometry')
        if s.snowy and 'newent-' in k:
            pos = geo.outputs['Position']; grime = nt.noise(pos, .8, 3, .6); col = nt.mix(1, col, nt.add('ShaderNodeCombineColor', {i: nt.m('ADD', .42, nt.m('MULTIPLY', grime, .75)) for i in range(3)}).outputs[0], 'MULTIPLY')
            rough = nt.m('MULTIPLY', rough, .72); 
            if m['name'] not in ('water',): sn = nt.add('ShaderNodeGroup', node_tree=group_snow()).outputs[0]; col = nt.mix(nt.m('MULTIPLY', sn, .92), col, (.60, .65, .74)); rough = nt.m('ADD', rough, nt.m('MULTIPLY', sn, .5), clamp=True); metal = nt.m('MULTIPLY', metal, nt.m('SUBTRACT', 1, sn))
        b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': rough, 'Metallic': metal}); n = s.tex(nt, m.get('nor'), False)
        if n: nm = nt.add('ShaderNodeNormalMap', {'Color': n.outputs[0], 'Strength': m.get('ns') or 1}, uv_map='UVMap'); nt.put(b.inputs['Normal'], nm.outputs[0])
        if m.get('emi') and max(m['emi']) > 0 and (m.get('emiI') or 0) > 0:
            e = (*m['emi'], 1); em = s.tex(nt, m.get('em')); nt.put(b.inputs['Emission Color'], nt.mix(1, e, em.outputs[0], 'MULTIPLY') if em else e); b.inputs['Emission Strength'].default_value = m['emiI']
        if any(w in name for w in ('drape', 'velvet')) or (s.name in ('club', 'pills', 'picture') and (m.get('rough') or 0) >= .9): pile(nt, b)
        elif not n and not s.snowy and not inst: grain(nt, b)
        finish(nt, b.outputs[0], alpha); return mat
    # shapes -------------------------------------------------------------
    def mesh(s, name, pos, idx, uv=None, col=None, nor=None, mats=(), matidx=None, extra=None):
        """pos etc. are already Blender's way up. Corners share their point's normal."""
        me = bpy.data.meshes.new(name); idx = np.asarray(idx, np.int64); f = idx.reshape(-1, 3); ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f = f[ok]; idx = f.ravel(); nf = len(f)
        me.vertices.add(len(pos)); me.vertices.foreach_set('co', pos.astype(np.float32).ravel()); me.loops.add(nf * 3); me.loops.foreach_set('vertex_index', idx.astype(np.int32)); me.polygons.add(nf); me.polygons.foreach_set('loop_start', np.arange(0, nf * 3, 3, dtype=np.int32))
        if matidx is not None: me.polygons.foreach_set('material_index', matidx[ok].astype(np.int32))
        if uv is not None: l = me.uv_layers.new(name='UVMap'); l.uv.foreach_set('vector', uv[idx].astype(np.float32).ravel())
        if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); q = np.ones((len(col), 4), np.float32); q[:, :3] = col[:, :3]; a.data.foreach_set('color', q.ravel())
        for k, v in (extra or {}).items(): a = me.attributes.new(k, 'FLOAT', 'POINT'); a.data.foreach_set('value', v.astype(np.float32))
        for m in mats: me.materials.append(m)
        me.update(calc_edges=True)
        if nor is not None: me.normals_split_custom_set_from_vertices(nor.astype(np.float32))
        return me
    def plain(s, objs, name, coll, tint=None, keep=None, split=False):
        """Many still meshes into one object for each material."""
        by = {}
        for o in objs: by.setdefault(o['m'][0], []).append(o)
        out = []
        for mi, L in by.items():
            P, N, U, K, I = [], [], [], [], []; base = 0
            for o in L:
                g = s.meta['geos'][o['g']]; M = np.array(o['x'], np.float64).reshape(4, 4).T; p = s.at(g, 'position'); 
                if keep is not None and not keep(M, p): continue
                n = s.at(g, 'normal'); R = M[:3, :3]; p2 = p @ R.T + M[:3, 3]; n = np.zeros_like(p) + [0, 1, 0] if n is None else n; n2 = n @ np.linalg.inv(R + np.eye(3) * 1e-12); n2 /= np.maximum(np.linalg.norm(n2, axis=1, keepdims=True), 1e-9)
                ix = s.arr(g['i']) if g.get('i') else np.arange(g['n']); ix = ix.astype(np.int64)
                if np.linalg.det(R) < 0: ix = ix.reshape(-1, 3)[:, ::-1].ravel()
                P.append(conv(p2)); N.append(conv(n2)); u = s.at(g, 'uv'); U.append(u if u is not None else np.zeros((len(p), 2), np.float32)); c = s.at(g, 'color'); K.append(c[:, :3] if c is not None else np.ones((len(p), 3), np.float32)); I.append(ix + base); base += len(p)
            if not P: continue
            mat = s.material(mi, tint=tint.get(s.meta['mats'][mi]['name']) if tint else None); me = s.mesh(f'{name} {mat.name}', np.concatenate(P), np.concatenate(I), np.concatenate(U), np.concatenate(K), np.concatenate(N), [mat]); ob = bpy.data.objects.new(me.name, me); coll.objects.link(ob); out.append(ob)
        return out
    def source(s, gi, mi, inst=True):
        key = (gi, mi, inst)
        if key in s.src: return s.src[key]
        g = s.meta['geos'][gi]; p = s.at(g, 'position'); n = s.at(g, 'normal'); c = s.at(g, 'color'); u = s.at(g, 'uv'); ix = s.arr(g['i']) if g.get('i') else np.arange(g['n'])
        if 'aOpen' in g['a']: # a tree with a face, at rest with a scowl
            a, f = s.at(g, 'aOpen'), s.at(g, 'aFrown'); p = p + a[:, :3] * .16 + f[:, :3] * .55; n = n + s.at(g, 'aOpenN') * .16 + s.at(g, 'aFrownN') * .55; c = c * (1 - .93 * np.clip(a[:, 3:4] * .16 + f[:, 3:4] * .55, 0, 1))
        me = s.mesh(f'{s.name} shape {gi}', conv(p), ix, u if u is not None else np.zeros((len(p), 2), np.float32), c, conv(n) if n is not None else None, [s.material(mi, inst)]); ob = bpy.data.objects.new(me.name, me); s.src[key] = ob; return ob
    def scatter(s, objs, name, coll, keep=None):
        """Copies: a cloud of points for each shape, and one of the shape put on every point."""
        by = {}
        for o in objs: by.setdefault((s.canon(o['g']), o['m'][0]), []).append(o)
        out = []
        for (gi, mi), L in by.items():
            T, K = [], []
            for o in L:
                X = np.array(o['x'], np.float64).reshape(4, 4).T; m = s.arr(o['im']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64); m = X @ m; k = s.arr(o['ic'], 3) if o.get('ic') else np.ones((len(m), 3), np.float32)
                if keep is not None: q = keep(m[:, 0, 3], m[:, 2, 3]); m = m[q]; k = k[q]
                T.append(m); K.append(k)
            T = np.concatenate(T); K = np.concatenate(K)
            if not len(T): continue
            out.append(cloud(f'{name} {gi}', s.source(gi, mi), T, K, coll))
        return out
    def canon(s, gi):
        """The same shape is sometimes held twice under two numbers."""
        if not hasattr(s, 'same'): s.same = {}; s.first = {}
        if gi in s.same: return s.same[gi]
        g = s.meta['geos'][gi]; p = s.at(g, 'position'); key = (g['n'], (g.get('i') or [0, 0])[1], hash(p[:: max(1, len(p) // 97)].tobytes())); s.same[gi] = s.first.setdefault(key, gi); return s.same[gi]

def spread_group():
    g = bpy.data.node_groups.get('Newent copies')
    if g: return g
    g = bpy.data.node_groups.new('Newent copies', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface; I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); I.new_socket('Shape', in_out='INPUT', socket_type='NodeSocketObject'); I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = g.nodes, g.links; i, o = N.new('NodeGroupInput'), N.new('NodeGroupOutput'); info = N.new('GeometryNodeObjectInfo'); info.inputs['As Instance'].default_value = True; L.new(i.outputs[1], info.inputs['Object']); io = N.new('GeometryNodeInstanceOnPoints'); L.new(i.outputs[0], io.inputs['Points']); L.new(info.outputs['Geometry'], io.inputs['Instance'])
    r = N.new('GeometryNodeInputNamedAttribute'); r.data_type = 'QUATERNION'; r.inputs['Name'].default_value = 'turn'; c = N.new('GeometryNodeInputNamedAttribute'); c.data_type = 'FLOAT_VECTOR'; c.inputs['Name'].default_value = 'size'; L.new(next(x for x in r.outputs if x.enabled), io.inputs['Rotation']); L.new(next(x for x in c.outputs if x.enabled), io.inputs['Scale']); L.new(io.outputs[0], o.inputs[0]); return g

def quats(R):
    """Rotation matrices (n, 3, 3) to quaternions (w, x, y, z)."""
    m = R; t = np.stack([1 + m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2], 1 + m[:, 0, 0] - m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] + m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] - m[:, 1, 1] + m[:, 2, 2]], 1); k = t.argmax(1); q = np.empty((len(m), 4))
    a, b, c = m[:, 2, 1] - m[:, 1, 2], m[:, 0, 2] - m[:, 2, 0], m[:, 1, 0] - m[:, 0, 1]; d, e, f = m[:, 1, 0] + m[:, 0, 1], m[:, 0, 2] + m[:, 2, 0], m[:, 2, 1] + m[:, 1, 2]
    for j, v in enumerate([(t[:, 0], a, b, c), (a, t[:, 1], d, e), (b, d, t[:, 2], f), (c, e, f, t[:, 3])]):
        w = k == j; q[w] = np.stack(v, 1)[w]
    return q / np.linalg.norm(q, axis=1, keepdims=True)

def cloud(name, src, T, K, coll):
    """T: matrices (n, 4, 4), three.js's way up."""
    R = C @ T[:, :3, :3] @ C.T; P = conv(T[:, :3, 3]); S = np.linalg.norm(R, axis=1); neg = np.linalg.det(R) < 0; S[neg, 0] *= -1; Q = quats(R / S[:, None, :])
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); a = me.attributes.new('turn', 'QUATERNION', 'POINT'); a.data.foreach_set('value', Q.astype(np.float32).ravel()); a = me.attributes.new('size', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', S.astype(np.float32).ravel()); a = me.attributes.new('tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[K[:, :3], np.ones(len(K))].astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me); coll.objects.link(ob); md = ob.modifiers.new('Copies', 'NODES'); md.node_group = spread_group(); getattr(md.properties.inputs, next(i for i in md.node_group.interface.items_tree if i.name == 'Shape').identifier).value = src; return ob

def coll(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if parent and c.name not in parent.children: parent.children.link(c)
    return c
