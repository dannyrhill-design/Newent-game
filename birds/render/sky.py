"""Shots 9 to 12: the town in the sun again, seen from up among the birds, 41 seconds.

They are made out of cinematic-town-sun.blend, the trailer's prosperous town, which the PC has already, and birds-sky.blend, which holds
the birds and their building: open the first, then make(). Only what Blender itself brings is used here."""
import bpy, math, os
import numpy as np
from mathutils import Vector, Quaternion, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); FPS = 30; BASE = '14 the prosperous town'
SHOTS = {'09 the sky': (48.5 + 1., 14.), '10 the birds': (63.5, 8.), '11 the people': (71.5, 6.), '12 home': (77.5, 13.)}
EAGLE = dict(x=15.907, z=-317.967, fx=-.867, fz=.498)
V = lambda x, up, z: Vector((x, -z, up))
T = lambda t: t * 24 + 1.               # the scenes are written at 24 steps a second and shown at 30
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
# ---------------------------------------------------------------- tools
def curves(o): a = o.animation_data; return [c for l in a.action.layers for st in l.strips for b in st.channelbags for c in b.fcurves] if a and a.action else []
def key(o, path, pts, index=-1):
    for t, v in pts:
        if path[0] == '[': o[path[2:-2]] = v
        else: setattr(o, path, v)
        o.keyframe_insert(path, frame=T(t), index=index)
def bake(o, f, chans):
    """A key on every step, straight into the curves."""
    o.animation_data_create(); ad = o.animation_data; ad.action = ad.action or bpy.data.actions.new(o.name); a = ad.action; L = a.layers[0] if a.layers else a.layers.new('Layer'); st = L.strips[0] if L.strips else L.strips.new(type='KEYFRAME'); sl = ad.action_slot or a.slots.new(o.id_type, o.name); ad.action_slot = sl; b = st.channelbag(sl, ensure=True)
    for p, v in chans.items():
        for i in range(v.shape[1]): c = b.fcurves.new(p, index=i); c.keyframe_points.add(len(f)); c.keyframe_points.foreach_set('co', np.c_[f, v[:, i]].astype(np.float32).ravel()); c.keyframe_points.foreach_set('interpolation', [1] * len(f)); c.update()
def spline(ts, P, x):
    """Smooth through every point, without speeding up and slowing down at each."""
    ts, P = np.asarray(ts, float), np.asarray(P, float); n = len(ts); h = np.diff(ts); A = np.zeros((n, n)); B = np.zeros((n, P.shape[1])); d = np.diff(P, axis=0) / h[:, None]; A[0, 0], A[0, 1] = 2, 1; B[0] = 3 * d[0]; A[-1, -1], A[-1, -2] = 2, 1; B[-1] = 3 * d[-1]
    for i in range(1, n - 1): A[i, i - 1], A[i, i], A[i, i + 1] = h[i], 2 * (h[i - 1] + h[i]), h[i - 1]; B[i] = 3 * (h[i] * d[i - 1] + h[i - 1] * d[i])
    m = np.linalg.solve(A, B); i = np.clip(np.searchsorted(ts, x, 'right') - 1, 0, n - 2); w = ((x - ts[i]) / h[i])[:, None]; H = h[i][:, None]
    return (2 * w ** 3 - 3 * w ** 2 + 1) * P[i] + (w ** 3 - 2 * w ** 2 + w) * H * m[i] + (3 * w ** 2 - 2 * w ** 3) * P[i + 1] + (w ** 3 - w ** 2) * H * m[i + 1]
def steady(Q):
    for i in range(1, len(Q)):
        if np.dot(Q[i], Q[i - 1]) < 0: Q[i] = -Q[i]
    return Q
_g = {}
def G(x, z):
    """How high the town's ground is, in the game's x and z."""
    if 'H' not in _g:
        me = bpy.data.objects['Ground'].data; P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); lo = P[:, :2].min(0); n = np.ceil((P[:, :2].max(0) - lo) / 2).astype(int) + 1; i = ((P[:, :2] - lo) / 2).astype(int); k = i[:, 0] * n[1] + i[:, 1]; c = np.bincount(k, minlength=n[0] * n[1]); H = np.bincount(k, P[:, 2], minlength=n[0] * n[1]) / np.maximum(c, 1); H = np.where(c > 0, H, 0.).reshape(n); _g.update(lo=lo, n=n, H=H, hi=P[:, :2].max(0))
    u = (np.stack([np.ravel(np.asarray(x, float)), -np.ravel(np.asarray(z, float))], 1) - _g['lo']) / 2 - .5; u = np.clip(u, 0, _g['n'] - 2.001); i = u.astype(int); f = u - i; H = _g['H']; r = (H[i[:, 0], i[:, 1]] * (1 - f[:, 0]) + H[i[:, 0] + 1, i[:, 1]] * f[:, 0]) * (1 - f[:, 1]) + (H[i[:, 0], i[:, 1] + 1] * (1 - f[:, 0]) + H[i[:, 0] + 1, i[:, 1] + 1] * f[:, 0]) * f[:, 1]; return float(r[0]) if np.ndim(x) == 0 else r
def bumps(x, y, size, seed=0, octaves=4):
    """Hills: smooth random heights, 0 to 1."""
    r = np.random.default_rng(seed).random((256, 256)); out, k = 0, .5
    for o in range(octaves): u, v = x / size * 2 ** o + 91.7 + 13 * o, y / size * 2 ** o + 57.3 + 7 * o; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); at = lambda p, q: r[p % 256, q % 256]; out = out + k * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); k /= 2
    return out / (1 - .5 ** octaves)
def mesh(name, v, f, mat, coll, points=()):
    me = bpy.data.meshes.new(name); f = np.asarray(f, np.int32); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, f.shape[1], dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); me.update(calc_edges=True); me.materials.append(mat); o = bpy.data.objects.new(name, me)
    for k, a in dict(points).items(): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(a, np.float32))
    coll.objects.link(o); return o
def shape_of(o):
    m = o.modifiers['Copies']; return getattr(m.properties.inputs, next(i for i in m.node_group.interface.items_tree if i.name == 'Shape').identifier).value
def copies(name, src, P, size, coll, seed=0, tilt=.9):
    """Many of one thing, turned every way, by the town's own way of doing it."""
    r = np.random.default_rng(seed); n = len(P); like = next(o for o in bpy.data.objects if o.name.startswith('Leaves by')); me = bpy.data.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); a = r.uniform(0, 6.283, n); ax = r.normal(size=(n, 3)) * tilt + [0, 0, 1]; ax /= np.linalg.norm(ax, axis=1, keepdims=True); Q = np.c_[np.cos(a / 2), ax * np.sin(a / 2)[:, None]]; me.attributes.new('turn', 'QUATERNION', 'POINT').data.foreach_set('value', Q.astype(np.float32).ravel()); me.attributes.new('size', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.repeat(size[:, None], 3, 1).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me); coll.objects.link(o); m = o.modifiers.new('Copies', 'NODES'); g = like.modifiers[0].node_group; m.node_group = g; getattr(m.properties.inputs, next(i for i in g.interface.items_tree if i.name == 'Shape').identifier).value = src; return o
# ---------------------------------------------------------------- summer
def summer(coll):
    """Leaves on every tree of the town: tufts of them at the ends of its branches."""
    leaf = bpy.data.objects['Leaves']; r = np.random.default_rng(5); P, S = [], []
    for o in list(bpy.data.collections['Town plants'].objects):
        if 'Copies' not in o.modifiers: continue
        q = shape_of(o); me = q.data if q else None
        if not me or len(me.vertices) < 300 or q.name.startswith('Leaves'): continue
        v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
        if np.ptp(v[:, 2]) < 2.5 or any(m and any(w in m.name for w in ('leaf', 'fern', 'grass', 'sedge')) for m in me.materials): continue
        hi = v[v[:, 2] > v[:, 2].min() + .36 * np.ptp(v[:, 2])]; d = np.hypot(*(hi[:, :2] - hi[:, :2].mean(0)).T); hi = hi[d > np.quantile(d, .3)]; m = o.data; n = len(m.vertices); at = np.empty(n * 3, np.float32); m.vertices.foreach_get('co', at); at = at.reshape(-1, 3); tq = np.empty(n * 4, np.float32); m.attributes['turn'].data.foreach_get('value', tq); tq = tq.reshape(-1, 4); sz = np.empty(n * 3, np.float32); m.attributes['size'].data.foreach_get('vector', sz); sz = sz.reshape(-1, 3)
        for p, q_, s in zip(at, tq, sz):
            if p[2] < -100: continue
            k = 150; t = hi[r.integers(0, len(hi), k)] * s; w, u = q_[0], q_[1:]; t = t + 2 * np.cross(u, np.cross(u, t) + w * t); P.append(t + p); S.append(r.uniform(1.6, 3.0, k))
    P, S = np.vstack(P), np.hstack(S); print(len(P), 'tufts of leaves', flush=True); return copies('Leaves of the whole town', leaf, P, S, coll, 3)
def clearing(r_=13.):
    """No tree stands where the building does."""
    for o in list(bpy.data.collections['Town'].all_objects):
        if o.type != 'MESH' or 'Copies' not in o.modifiers: continue
        n = len(o.data.vertices); v = np.empty(n * 3, np.float32); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); near = np.hypot(v[:, 0] - EAGLE['x'], v[:, 1] + EAGLE['z']) < r_
        if near.any(): v[near, 2] = -900; o.data.vertices.foreach_set('co', v.ravel()); o.data.update()
def country(coll):
    """Fields, hedges and hills out to the horizon, where the game's glass stood."""
    G(0., 0.); lo, hi = _g['lo'] + 3, _g['hi'] - 3; mid = (lo + hi) / 2; R = np.r_[np.linspace(150, 700, 160), np.geomspace(706, 5200, 150)]; a = np.linspace(0, 2 * np.pi, 721)[:-1]; rr, aa = np.meshgrid(R, a, indexing='ij'); x, y = mid[0] + rr * np.cos(aa), mid[1] + rr * np.sin(aa); cx, cy = np.clip(x, lo[0], hi[0]), np.clip(y, lo[1], hi[1]); out = np.hypot(x - cx, y - cy); edge = G(cx.ravel(), -cy.ravel()).reshape(x.shape)
    hill = 95 * (bumps(x, y, 900, 3) - .40) * sm(120, 1300, out) + 150 * np.clip(bumps(x, y, 2300, 8, 3) - .42, 0, 1) * sm(900, 3600, out) + 7 * (bumps(x, y, 130, 5) - .5) * sm(0, 120, out); h = edge * (1 - sm(0, 420, out)) + hill - np.where(out <= 0, 2.5, .12 * (1 - sm(0, 14, out))); n0, n1 = x.shape; i = np.arange(x.size).reshape(x.shape); nx = np.roll(i, -1, 1); F = np.stack([i[:-1], i[1:], nx[1:], nx[:-1]], -1).reshape(-1, 4)
    m = bpy.data.materials.new('Fields'); m.use_nodes = True; T_ = m.node_tree; N, L = T_.nodes, T_.links; N.clear(); add = lambda k: N.new('ShaderNode' + k); geo = add('NewGeometry'); wrp = add('TexNoise'); wrp.inputs['Scale'].default_value = .006; L.new(geo.outputs['Position'], wrp.inputs[0]); mix = add('Mix'); mix.data_type = 'VECTOR'; mix.inputs[0].default_value = .5; mv = add('VectorMath'); mv.operation = 'MULTIPLY_ADD'; L.new(wrp.outputs[1], mv.inputs[0]); mv.inputs[1].default_value = (70, 70, 0); L.new(geo.outputs['Position'], mv.inputs[2]); fl = add('VectorMath'); fl.operation = 'MULTIPLY'; fl.inputs[1].default_value = (1, 1, 0); L.new(mv.outputs[0], fl.inputs[0])
    vo, ve = add('TexVoronoi'), add('TexVoronoi'); ve.feature = 'DISTANCE_TO_EDGE'
    for q in (vo, ve): q.inputs['Scale'].default_value = .0072; L.new(fl.outputs[0], q.inputs[0])
    sep = add('SeparateColor'); L.new(vo.outputs['Color'], sep.inputs[0]); ra = add('ValToRGB'); ra.color_ramp.interpolation = 'CONSTANT'; E = ra.color_ramp.elements; E[0].color = (.060, .110, .026, 1); E[1].position = .22; E[1].color = (.095, .150, .036, 1)
    for p, c in ((.42, (.17, .165, .055, 1)), (.56, (.052, .095, .024, 1)), (.72, (.25, .205, .080, 1)), (.82, (.085, .135, .034, 1)), (.93, (.12, .085, .048, 1))): e = E.new(p); e.color = c
    L.new(sep.outputs[0], ra.inputs[0]); fine = add('TexNoise'); fine.inputs['Scale'].default_value = .11; fine.inputs['Detail'].default_value = 7; L.new(geo.outputs['Position'], fine.inputs[0]); k = add('MapRange'); k.inputs[3].default_value = .55; k.inputs[4].default_value = 1.45; L.new(fine.outputs[0], k.inputs[0]); mu = add('VectorMath'); mu.operation = 'SCALE'; L.new(ra.outputs[0], mu.inputs[0]); L.new(k.outputs[0], mu.inputs['Scale']); hd = add('MapRange'); hd.interpolation_type = 'SMOOTHSTEP'; hd.inputs[1].default_value = .026; hd.inputs[2].default_value = .016; L.new(ve.outputs[0], hd.inputs[0]); mx = add('Mix'); mx.data_type = 'RGBA'; L.new(hd.outputs[0], mx.inputs[0]); L.new(mu.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.022, .042, .012, 1); own = add('Attribute'); own.attribute_name = 'far'; m2 = add('Mix'); m2.data_type = 'RGBA'; L.new(own.outputs['Fac'], m2.inputs[0]); m2.inputs[6].default_value = (.085, .125, .033, 1); L.new(mx.outputs[2], m2.inputs[7]); b = add('BsdfPrincipled'); b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = .15; L.new(m2.outputs[2], b.inputs['Base Color']); veil(m, b.outputs[0]); mesh('Fields', np.stack([x, y, h], -1).reshape(-1, 3), F, m, coll, dict(far=sm(4, 50, out).ravel()))
    # woods and hedge trees out there: whole crowns, for nobody comes nearer than a few hundred metres
    r = np.random.default_rng(2); ph = np.pi * (3 - 5 ** .5) * np.arange(900); z = 1 - 2 * (np.arange(900) + .5) / 900; import bmesh; q = bmesh.new(); bmesh.ops.create_icosphere(q, subdivisions=5, radius=1.); v = np.array([w.co[:] for w in q.verts]); F = np.array([[w.index for w in f.verts] for f in q.faces]); q.free(); d = .34 * (bumps(v[:, 0] * 10 + v[:, 2] * 7, v[:, 1] * 10 - v[:, 2] * 5, 3.2, 4) - .5) + .30 * (bumps(v[:, 0] * 40 + v[:, 2] * 31, v[:, 1] * 40 - v[:, 2] * 23, 2.4, 6) - .5); v = v * (1 + d)[:, None]; v = v * [4.6, 4.6, 4.2] + [0, 0, 5.4]; m = bpy.data.materials.new('Far crowns'); m.use_nodes = True; T_ = m.node_tree; N, L = T_.nodes, T_.links; N.clear(); tc = N.new('ShaderNodeTexCoord'); n_ = N.new('ShaderNodeTexNoise'); n_.inputs['Scale'].default_value = 2.6; n_.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], n_.inputs[0]); oi = N.new('ShaderNodeObjectInfo'); ra = N.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .3; ra.color_ramp.elements[0].color = (.016, .034, .009, 1); ra.color_ramp.elements[1].position = .72; ra.color_ramp.elements[1].color = (.095, .145, .035, 1); L.new(n_.outputs[0], ra.inputs[0]); hs = N.new('ShaderNodeHueSaturation'); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .7; mr.inputs[4].default_value = 1.35; L.new(oi.outputs['Random'], mr.inputs[0]); L.new(mr.outputs[0], hs.inputs['Value']); L.new(ra.outputs[0], hs.inputs['Color']); b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = .85; b.inputs['Specular IOR Level'].default_value = .2; L.new(hs.outputs[0], b.inputs['Base Color']); veil(m, b.outputs[0]); tree = mesh('Far tree', v, F, m, coll); tree.location = (0, 0, -900)
    X, Y = mid[0] + r.normal(0, 1300, 60000), mid[1] + r.normal(0, 1300, 60000); o = np.maximum(np.maximum(lo[0] - X, X - hi[0]), np.maximum(lo[1] - Y, Y - hi[1])); w = bumps(X, Y, 210, 11, 3); keep = (o > 6) & ((w > .60) | (r.random(len(X)) < .035)) & (np.hypot(X - mid[0], Y - mid[1]) < 4200); X, Y = X[keep][:15000], Y[keep][:15000]; rad = np.hypot(X - mid[0], Y - mid[1]); ang = np.arctan2(Y - mid[1], X - mid[0]) % (2 * np.pi); fi = np.interp(rad, R, np.arange(n0)); i0 = np.clip(fi.astype(int), 0, n0 - 2); j0 = (ang / (2 * np.pi) * n1).astype(int) % n1; H = h[i0, j0] * (1 - (fi - i0)) + h[i0 + 1, j0] * (fi - i0); copies('Far trees', tree, np.stack([X, Y, H - .6], 1), r.uniform(.7, 1.5, len(X)), coll, 9, .02)
def veil(m, shader):
    """The town's own mist over a new material."""
    T_ = m.node_tree; g = T_.nodes.new('ShaderNodeGroup'); g.node_tree = bpy.data.node_groups['Newent mist']; T_.links.new(shader, g.inputs[0]); o = T_.nodes.new('ShaderNodeOutputMaterial'); T_.links.new(g.outputs[0], o.inputs['Surface'])
# ---------------------------------------------------------------- the birds
def bring():
    with bpy.data.libraries.load(os.path.join(HERE, 'birds-sky.blend')) as (a, b): b.collections = ['Birds', 'Roost own']; b.scenes = []
    mist = bpy.data.node_groups['Newent mist']
    for g in list(bpy.data.node_groups):
        if g.name.startswith('Newent mist.'): g.user_remap(mist)
    e = bpy.data.objects['Eagle building']; e.location = V(EAGLE['x'], G(EAGLE['x'], EAGLE['z']) - .1, EAGLE['z']); e.rotation_euler = (0, 0, math.atan2(EAGLE['fx'], EAGLE['fz'])); return bpy.data.collections['Roost own']
def bird(c, kind, f, P, size=1.4, work=.5, seed=0, roll=None, look=0.):
    """One bird along P, a place for every step (Blender's axes): it turns into the way it goes, leans into its bends, and beats its wings when it climbs. work: how hard, 0 to 1, or one for every step."""
    K = {o['part']: o for o in bpy.data.collections['Birds'].objects if o.get('kind') == kind}; made = {}
    def go(o, parent):
        if o['part'] == 'folded': return
        q = o.copy(); q.animation_data_clear(); c.objects.link(q); q.parent = parent; q.matrix_parent_inverse = o.matrix_parent_inverse.copy(); q.hide_render = False; made[o['part']] = q; [go(k, q) for k in o.children]
    go(K['raptor-' + kind], None); t = (f - 1) / 24; v = np.gradient(P, t, axis=0); flat = np.hypot(v[:, 0], v[:, 1]); yaw = np.unwrap(np.arctan2(v[:, 0], -v[:, 1])); ker = np.hanning(15); ker /= ker.sum(); soft = lambda x: np.convolve(np.pad(x, 7, 'edge'), ker, 'valid'); yaw = soft(yaw); turn = np.gradient(yaw, t); bank = np.clip(-soft(turn) * flat / 9.8, -1.1, 1.1) if roll is None else roll; pitch = np.clip(np.arctan2(v[:, 2], np.maximum(flat, 3.)), -.9, .9) * .8 + .05
    root = made['raptor-' + kind]; root.scale = (size,) * 3; root.rotation_mode = 'QUATERNION'; Q = steady(np.array([tuple(Quaternion((0, 0, 1), y) @ Quaternion((1, 0, 0), -p) @ Quaternion((0, 1, 0), -b)) for y, p, b in zip(yaw, soft(pitch), bank)])); bake(root, f, {'location': P, 'rotation_quaternion': Q})
    big = kind in ('eagle', 'kite', 'buzzard'); ph = seed * 2.1 + np.cumsum(np.full(len(f), (7.2 if big else 12.) / 24)); effort = np.clip(work * np.ones(len(f)) + soft(v[:, 2]) * .10 + .55 * np.sin(t * .8 + seed * 1.7) - .25, 0, 1); effort = soft(effort); up = .10 + .62 * effort * np.sin(ph) + .025 * np.sin(t * 2.3 + seed); tip = -.05 + effort * (.12 + .55 * np.sin(ph - .9)) + .10 + .03 * np.sin(t * 3.7 + seed); back = .06 + .10 * (1 - effort) + .12 * effort * np.cos(ph)
    for s, k in ((1, 'l'), (-1, 'r')):
        w = made[f'wing-{k}']; w.rotation_mode = 'QUATERNION'; bake(w, f, {'rotation_quaternion': steady(np.array([tuple(Quaternion((0, -1, 0), s * a) @ Quaternion((0, 0, 1), s * b)) for a, b in zip(up, back)]))}); w = made[f'tip-{k}']; w.rotation_mode = 'QUATERNION'; bake(w, f, {'rotation_quaternion': steady(np.array([tuple(Quaternion((0, -1, 0), s * a) @ Quaternion((0, 0, 1), s * b * 1.2)) for a, b in zip(tip, back)]))})
    h = made['head']; h.rotation_mode = 'XYZ'; bake(h, f, {'rotation_euler': np.stack([.05 * np.sin(t + seed) - pitch * .5, bank * .55, look + .16 * np.sin(t * .7 + seed * 2)], 1)}); ta = made['tail']; ta.rotation_mode = 'XYZ'; bake(ta, f, {'rotation_euler': np.stack([.05 + .05 * np.sin(t * 1.9 + seed), -.35 * np.sin(t * 1.1 + seed) * .4 - bank * .25, 0 * t], 1)}); made['legs'].rotation_mode = 'XYZ'; made['legs'].rotation_euler = (1.45, 0, 0); return made
# ---------------------------------------------------------------- the shots
def scene(name, sun=None, ex=None, sky=None, people=True):
    at, sec = SHOTS[name]; b = bpy.data.scenes[BASE]; s = b.copy(); s.name = name; s.animation_data_clear(); cam = s.camera; [s.collection.objects.unlink(o) for o in list(s.collection.objects)]; s.view_settings.look = 'AgX - Punchy'; s['begins'] = at; s['fog'] = .00042; s['fog_colour'] = [.56, .68, .84]; s['fog_low'] = 0.; s['pictures'] = int(round(sec * FPS)); s.frame_start, s.frame_end = 1, s['pictures']; s.render.fps, s.render.frame_map_old, s.render.frame_map_new = FPS, 24, FPS; key(s, '["time"]', [(0, at), (sec, at + sec)])
    for c in curves(s):
        for k in c.keyframe_points: k.interpolation = 'LINEAR'
    l0 = next(o for o in b.collection.objects if o.type == 'LIGHT'); l = l0.copy(); l.data = l0.data.copy(); s.collection.objects.link(l)
    if sun: d, col, k = sun; l.rotation_euler = Vector(d).normalized().to_track_quat('Z', 'Y').to_euler(); l.data.color = col; l.data.energy = k
    if ex is not None: s.view_settings.exposure = ex
    c = bpy.data.collections.new(name + ' own'); s.collection.children.link(c); s.collection.children.link(_g['summer']); s.collection.children.link(_g['roost']); old = bpy.data.collections[BASE + ' own']; near = [o for o in old.objects if o.name.startswith('Leaves by')]
    s.collection.children.unlink(old); [c.objects.link(o) for o in old.objects if people and o not in near]; return s, c, np.arange(1, int(math.ceil(sec * 24)) + 3)
def film(s, c, f, pts, fstop=None, focus=None, sway=.0, roll=None):
    """pts: [(second, eye, target, lens)] in the game's x, height, z."""
    t = (f - 1) / 24; sec = s['pictures'] / FPS; D = spline([p[0] for p in pts], [[*V(*p[1]), *V(*p[2]), p[3]] for p in pts], np.minimum(t, sec)); cd = bpy.data.cameras.new(s.name); o = bpy.data.objects.new(s.name, cd); s.collection.objects.link(o); s.camera = o; cd.clip_start, cd.clip_end, cd.sensor_width = .05, 9000, 36; o.rotation_mode = 'QUATERNION'; w = lambda a: np.sin(t * 1.1 + a) * .5 + np.sin(t * 2.3 + a * 2.1) * .3 + np.sin(t * .53 + a * 3.3) * .6; D[:, :3] += np.stack([w(1), w(2), w(3)], 1) * sway; Q = []
    for i, d in enumerate(D): q = (Vector(d[3:6]) - Vector(d[:3])).to_track_quat('-Z', 'Y'); Q.append(tuple(q @ Quaternion((0, 0, 1), float(roll[i])) if roll is not None else q))
    bake(o, f, {'location': D[:, :3], 'rotation_quaternion': steady(np.array(Q))}); bake(cd, f, {'lens': D[:, 6:7]}) if np.ptp(D[:, 6]) > .01 else setattr(cd, 'lens', pts[0][3])
    if fstop: cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.focus_distance = 10.; [setattr(cd.dof, 'focus_distance', float(v)) or cd.dof.keyframe_insert('focus_distance', frame=T(a)) for a, v in focus]
    return D
def beside(D, f, side, up, ahead, seed=0, loose=1.):
    """A place that keeps station by a flying camera: metres to its right, up and ahead."""
    t = (f - 1) / 24; d = D[:, 3:6] - D[:, :3]; g = d * [1, 1, 0]; g /= np.linalg.norm(g, axis=1, keepdims=True); r = np.stack([g[:, 1], -g[:, 0], 0 * t], 1); w = seed * 1.7; S = side + loose * .9 * np.sin(t * .55 + w); U = up + loose * .7 * np.sin(t * .7 + 3 * w); A = ahead + loose * 1.6 * np.sin(t * .4 + 2 * w); return D[:, :3] + r * np.reshape(S, (-1, 1)) + g * np.reshape(A, (-1, 1)) + [0, 0, 1] * np.reshape(U, (-1, 1))
SUN = ((.36, .52, .60), (1., .87, .66), 8.6)
def sky9():
    s, c, f = scene('09 the sky', SUN, .55); e, y = EAGLE, G(EAGLE['x'], EAGLE['z']); key(s.view_settings, 'exposure', [(0, 9.), (.35, 6.), (1.5, 1.6), (2.8, .85)]); t = (f - 1) / 24
    D = film(s, c, f, [(0, (e['x'] + 1, y + 21, e['z'] + 1), (40, y + 30, -250), 24), (2.4, (22, y + 34, -300), (50, y + 24, -215), 24), (5., (38, y + 47, -262), (62, 14, -150), 24), (8., (54, y + 45, -205), (66, 8, -90), 24), (11., (62, y + 36, -146), (52, 6, -40), 24), (14., (56, y + 29, -92), (24, 5, 10), 24)], sway=.12, roll=.10 * np.sin(t * .55) * sm(2, 5, t))
    F = [('eagle', 3.6, -.2, 9.5), ('kite', -4.4, .8, 10), ('peregrine', 1.4, -1.9, 7.5), ('goshawk', -1.9, -1.5, 8.2), ('buzzard', -8.6, 2.0, 15), ('kite', 8.8, 2.4, 17), ('peregrine', -10.5, -2.2, 18), ('eagle', -13, 3.6, 26), ('buzzard', 14, 3.4, 27), ('goshawk', 6.6, -3.4, 21), ('kite', 4.6, 4.6, 32), ('buzzard', -5.6, 4.4, 24)]
    for i, (k, a, b, d) in enumerate(F): here = sm(1.0 + i * .18, 4.4 + i * .28, t); P = beside(D, f, a * (1.5 - .5 * here), b - 8 * (1 - here), d - 30 * (1 - here), i); bird(c, k, f, P, 1.35, .45, i)
    return s
def sky10():
    s, c, f = scene('10 the birds', SUN, .75, people=False); t = (f - 1) / 24; A = np.array([18., 268., 47.]); B = np.array([64., 158., 41.]); go = (B - A) / 8.; fwd = go / np.linalg.norm(go); r = np.array([fwd[1], -fwd[0], 0]); u = np.array([0, 0, 1.]); away = np.maximum(0, t - 6.1); P = A + go * t[:, None] + u * (.35 * np.sin(t * .9))[:, None] + r * (.35 * np.sin(t * .6))[:, None] + r * (1.9 * away ** 2)[:, None] - u * (1.3 * away ** 2)[:, None] + fwd * (2.2 * away ** 2)[:, None]
    bird(c, 'eagle', f, P, 1.25, np.interp(t, [0, 1.6, 2.4, 4.4, 5.2, 6.2, 8], [.15, .1, .75, .7, .05, .0, .0]), 1, look=-.35 * (1 - sm(4.6, 5.6, t)), roll=.10 * np.sin(t * .8) + 1.0 * sm(5.9, 6.8, t)); base = A + go * t[:, None]
    off = spline([0, 2.5, 5., 6.4, 8.], [[-2.0, 2.5, .15, 0], [-2.7, 1.4, .40, 0], [-2.9, -.4, .75, 0], [-2.9, -2.2, 1.1, 0], [-2.7, -3.4, 1.4, 0]], np.minimum(t, 8.)); eye = base + r * off[:, :1] + fwd * off[:, 1:2] + u * off[:, 2:3]; tg = np.stack([np.interp(t, [0, 5.8, 8], [0, .3, 9.]), np.interp(t, [0, 3, 5.8, 8], [.35, .3, 1.5, 40.]), np.interp(t, [0, 5.8, 8.], [.05, .0, -14.])], 1); tg = base + r * tg[:, :1] + fwd * tg[:, 1:2] + u * tg[:, 2:3]
    cam = film(s, c, f, [(0, (0, 0, 0), (1, 0, 0), 46), (8, (0, 0, 0), (1, 0, 0), 46)]); o = s.camera; o.animation_data_clear(); bake(o, f, {'location': eye, 'rotation_quaternion': steady(np.array([tuple((Vector(b) - Vector(a)).to_track_quat('-Z', 'Y')) for a, b in zip(eye, tg)]))}); d = o.data.dof; d.use_dof = True; d.aperture_fstop = 2.; [setattr(d, 'focus_distance', v) or d.keyframe_insert('focus_distance', frame=T(a)) for a, v in ((0, 2.9), (2.5, 2.9), (5., 2.9), (6.4, 5.), (8., 30.))]
    for i, (k, a, b, h) in enumerate((('kite', 8.5, 6., 1.8), ('buzzard', 13., 15., 3.2), ('peregrine', 5.4, 13, -2.4), ('kite', 21., 24., 4.6), ('goshawk', 2.5, 21., -4.2), ('eagle', 27., 38., 6.2))): bird(c, k, f, base + r * (a + .9 * np.sin(t * .5 + i))[:, None] + fwd * (b + 1.5 * np.sin(t * .4 + 2 * i))[:, None] + u * (h + .6 * np.sin(t * .7 + 3 * i))[:, None], 1.35, .4, i + 3)
    return s
def sky11():
    s, c, f = scene('11 the people', SUN, .9, people=False); t = (f - 1) / 24; old = bpy.data.collections[BASE + ' own']; r = np.random.default_rng(7); look = (30., 20.); n = 0
    for o in old.objects:
        if not (o.parent or o.name.startswith(('Leaves by', 'tf-'))): c.objects.link(o)
        elif o.parent and not any(q.name.startswith('tf-') for q in (o.parent, o.parent.parent or o.parent, (o.parent.parent and o.parent.parent.parent) or o.parent)): c.objects.link(o)
    for o in [o for o in old.objects if o.parent is None and o.name.startswith('tf-')]:   # everyone stops, looks up and waves
        L_ = {}
        def go(q, parent):
            k = q.copy(); L_[q] = k; c.objects.link(k); k.parent = parent; k.matrix_parent_inverse = q.matrix_parent_inverse.copy(); [go(j, k) for j in q.children if j.name in old.objects]
        go(o, None); e = L_[o]; e.animation_data_clear(); x, z = o.location.x, -o.location.y
        for q, k in L_.items():
            for m in k.modifiers:
                if m.type == 'ARMATURE' and m.object in L_: m.object = L_[m.object]
            if q.type == 'ARMATURE' and q.animation_data and q.animation_data.nla_tracks:
                was = q.animation_data.nla_tracks[0].strips[0].action.name; tail = '.' + was.split('.')[1] if '.' in was else ''; act = bpy.data.actions.get(('wave' if n % 3 else 'awe') + tail) or bpy.data.actions.get('wave' + tail)
                if act: k.animation_data_clear(); ad = k.animation_data_create(); st = ad.nla_tracks.new().strips.new(act.name, 1, act); st.action_slot = act.slots[0]; st.repeat = 30; st.frame_start = 1 - r.uniform(0, 60); st.scale = r.uniform(.9, 1.15)
        e.rotation_euler = (0, 0, math.atan2(look[0] - x, look[1] - z) + r.normal(0, .25)); e.location.z = G(x, z) + (o.location.z - G(x, z) if abs(o.location.z - G(x, z)) < .3 else 0); n += 1
    film(s, c, f, [(0, (21.6, G(21.6, 11.) + 1.15, 11.), (8., 4.6, 1.2), 24), (3., (20.6, G(20.6, 10.4) + 1.3, 10.4), (6., 6.2, -.5), 24), (6., (19.6, G(19.6, 9.8) + 1.5, 9.8), (3., 8.4, -4.), 24)], sway=.012)
    for i, (k, w, h, a, b) in enumerate((('eagle', .9, 5.4, 0., 2.1), ('kite', 1.5, 6.8, 2.6, 2.4), ('peregrine', 1.9, 5.8, -2.4, 1.7), ('buzzard', 2.4, 8., 1.2, 2.6), ('kite', 3.0, 7.2, -3.4, 2.4), ('goshawk', 3.3, 6., 3.4, 2.0), ('eagle', 3.8, 9., -.6, 2.4), ('buzzard', 4.4, 8., 4., 2.6))):
        q = (t - w) / b; A = np.array([22 + .6 * a, -(12 - .8 * a), h + .6]); d = np.array([-19.5, 11.5, 2.2]); P = A + d * q[:, None] + np.array([.5, .85, 0]) * (1.1 * np.sin(q * 1.6 + i))[:, None] + [0, 0, 1] * (.9 * np.maximum(0, q) ** 2 + 2.2 * np.maximum(0, -q) ** 1.5)[:, None]; bird(c, k, f, P, 1.25, .5, i)
    return s
def sky12():
    s, c, f = scene('12 home', ((-.80, .12, .40), (1., .74, .44), 8.4), .8); t = (f - 1) / 24; e = EAGLE; y = G(e['x'], e['z']); s['fog'] = .0006; s['fog_colour'] = [.80, .70, .56]
    D = film(s, c, f, [(0, (e['x'] - 26, y + 11, e['z'] - 3), (e['x'] + 2, y + 13.5, e['z'] + 4), 26), (4., (e['x'] - 33, y + 17, e['z'] - 22), (e['x'] + 8, y + 13, e['z'] + 18), 26), (8.5, (e['x'] - 34, y + 25, e['z'] - 42), (e['x'] + 12, y + 16, e['z'] + 34), 28), (13., (e['x'] - 30, y + 36, e['z'] - 66), (e['x'] + 22, y + 18, e['z'] + 80), 30)], sway=.05)
    for i, k in enumerate(('eagle', 'kite', 'buzzard', 'peregrine', 'kite', 'goshawk', 'eagle', 'buzzard', 'kite', 'peregrine', 'buzzard', 'goshawk', 'kite', 'eagle')):
        R_ = 9.5 + (i % 5) * 4.2; w = (1 if i % 2 else -1) * 9.2 / R_; a = i * 1.7 + w * t; P = np.stack([e['x'] + 2 + R_ * np.cos(a), -e['z'] + R_ * np.sin(a), y + 21.5 + (i % 6) * 2.4 + 1.1 * np.sin(a * 2 + i) + .35 * t], 1); bird(c, k, f, P, 2., .35, i)
    return s
def make(only=None):
    bpy.context.preferences.filepaths.use_relative_paths = False; _g['summer'] = bpy.data.collections.new('Summer'); _g['summer'].use_fake_user = True; _g['roost'] = bring(); clearing(); summer(_g['summer']); country(_g['summer'])
    for n, fn in (('09', sky9), ('10', sky10), ('11', sky11), ('12', sky12)):
        if not only or n in only: fn(); print('made', n, flush=True)
