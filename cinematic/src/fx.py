"""Skies, fire, smoke and sparks, and putting people into a scene. All of the moving fire is worked out as real glowing volume."""
from kit import *
import cast, json
B = lambda x, y, z: (x, z, -y)     # from Blender's axes to the game's, which the camera tools speak
_clock = {}
def flow(nt, speed=1.):
    """Seconds, for a material that never stands still."""
    v = nt.add('ShaderNodeValue'); s = v.outputs[0]; s.default_value = 0.; s.keyframe_insert('default_value', frame=0); s.default_value = 100. * speed; s.keyframe_insert('default_value', frame=2400)
    for c in curves_of(nt.t):
        for k in c.keyframe_points: k.interpolation = 'LINEAR'
        c.extrapolation = 'LINEAR'
    return s
def curves_of(tree): a = tree.animation_data.action; return [c for l in a.layers for st in l.strips for b in st.channelbags for c in b.fcurves]
def heavens(s, sun, sun_colour, low, high, cloud, cover=.5, glow=1., light=1., fill=None, stars=0.):
    """A sky for one scene. sun: direction towards it (Blender's axes). low, high: colours at the horizon and overhead; cloud: (dark, lit)."""
    w = bpy.data.worlds.new(s.name + ' sky'); w.use_nodes = True; nt = NT(w.node_tree); nt.n.clear(); d = nt.add('ShaderNodeTexCoord').outputs['Generated']; z = nt.add('ShaderNodeSeparateXYZ', {0: d}).outputs[2]; up = nt.m('MAXIMUM', z, 0.); D = Vector(sun).normalized(); dot = nt.m('MAXIMUM', nt.add('ShaderNodeVectorMath', {0: d, 1: tuple(D)}, operation='DOT_PRODUCT').outputs[1], 0.); c = nt.mix(nt.m('POWER', up, .5), low, high)
    flat = scaled(nt, d, 1.); q = nt.add('ShaderNodeVectorMath', {0: d, 1: nt.add('ShaderNodeCombineXYZ', {i: nt.m('DIVIDE', 1., nt.m('ADD', up, .12)) for i in range(3)}).outputs[0]}, operation='MULTIPLY').outputs[0]; q = nt.add('ShaderNodeVectorMath', {0: q, 1: nt.add('ShaderNodeCombineXYZ', {0: flow(nt, .018)}).outputs[0]}).outputs[0]; wr = nt.add('ShaderNodeVectorMath', {0: q, 1: scaled(nt, nt.add('ShaderNodeTexNoise', {0: scaled(nt, q, 1.3)}).outputs[1], .55)}).outputs[0]
    n = nt.noise(wr, .85, 9, .58); lit = nt.noise(nt.add('ShaderNodeVectorMath', {0: wr, 1: tuple(D * .16)}).outputs[0], .85, 6, .58); k = nt.ss(n, 1 - cover - .14, 1 - cover + .16); relief = nt.ss(nt.m('SUBTRACT', n, lit), -.03, .055); cl = nt.mix(relief, *cloud); cl = nt.mix(nt.m('MULTIPLY', nt.m('POWER', dot, 6), .75), cl, sun_colour)
    if stars: st = nt.add('ShaderNodeTexVoronoi', {0: d}); st.inputs['Scale'].default_value = 130; c = nt.mix(1, c, grey(nt, nt.m('MULTIPLY', nt.ss(st.outputs[0], .07, .02), nt.ss(z, .05, .4, 0, stars))), 'ADD')
    c = nt.mix(nt.m('MULTIPLY', k, nt.ss(z, -.01, .10)), c, cl); g = nt.m('MULTIPLY', nt.m('ADD', nt.m('MULTIPLY', nt.m('POWER', dot, 9), .35), nt.m('MULTIPLY', nt.m('POWER', dot, 180), 1.6)), glow); c = nt.mix(1, c, nt.add('ShaderNodeCombineColor', {i: nt.m('MULTIPLY', g, v) for i, v in enumerate(sun_colour)}).outputs[0], 'ADD'); hz = nt.ss(z, .075, -.015); c = nt.mix(nt.m('MULTIPLY', hz, .92), c, nt.attr('fog_colour', 'VIEW_LAYER').outputs['Color'])
    lp = nt.add('ShaderNodeLightPath').outputs['Is Camera Ray']; f = fill or [(a + 2 * b) / 3 for a, b in zip(low, high)]; A = nt.add('ShaderNodeBackground', {0: c, 1: 1.}); L = nt.add('ShaderNodeBackground', {0: tuple(f), 1: light}); nt.add('ShaderNodeOutputWorld', {0: nt.add('ShaderNodeMixShader', {0: lp, 1: L.outputs[0], 2: A.outputs[0]}).outputs[0]}); s.world = w; w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 256; return w
def sunlight(s, d, colour, power, size=.02): return moonlight(s, power, Vector(d).normalized(), colour, size, s.name + ' sun')
def box(name, lo, hi, mat, coll):
    x, y, z = zip(lo, hi); v = [(x[i], y[j], z[k]) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; o = surface(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, smooth=False, coll=coll); o.visible_shadow = False; return o

FLAMES = {}
def flame_stuff(r, h, power, tongues=1., soot=0., seed=0):
    k = (r, h, power, tongues, soot, seed)
    if k in FLAMES: return FLAMES[k]
    m, nt = material(f'Fire {r} {h}'); FLAMES[k] = m; p = nt.add('ShaderNodeTexCoord').outputs['Object']; t = flow(nt); x = nt.add('ShaderNodeSeparateXYZ', {0: p}); u = nt.m('DIVIDE', x.outputs[2], h); f = 1 / r; mul, add = lambda a, b: nt.m('MULTIPLY', a, b), lambda a, b: nt.m('ADD', a, b)
    rise = nt.add('ShaderNodeCombineXYZ', {2: mul(t, -1.9 * max(h, .5) ** .5)}).outputs[0]; q = nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, (1, 1, .55)), 1: nt.add('ShaderNodeVectorMath', {0: rise, 1: (seed * 3.1, 0, 0)}).outputs[0]}).outputs[0]
    n1 = nt.add('ShaderNodeTexNoise', {0: scaled(nt, q, .9 * f), 'Detail': 3.}).outputs[1]; n2 = nt.add('ShaderNodeTexNoise', {0: scaled(nt, q, 2.6 * f), 'Detail': 4.}).outputs[1]; sway = lambda n, a: scaled(nt, nt.add('ShaderNodeVectorMath', {0: n, 1: (.5, .5, .5)}, operation='SUBTRACT').outputs[0], (a * r, a * r, 0)); wide = nt.ss(u, .02, .8); w = nt.add('ShaderNodeVectorMath', {0: sway(n1, 3.4), 1: sway(n2, 1.1)}).outputs[0]; w = nt.add('ShaderNodeVectorMath', {0: w}, operation='SCALE'); nt.put(w.inputs['Scale'], add(.12, wide)); P = nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeCombineXYZ', {0: x.outputs[0], 1: x.outputs[1]}).outputs[0], 1: w.outputs[0]}).outputs[0]; dist = nt.add('ShaderNodeVectorMath', {0: P}, operation='LENGTH').outputs[1]
    body = mul(nt.ss(u, -.02, .10, .55, 1.), nt.m('POWER', nt.m('MAXIMUM', nt.m('SUBTRACT', 1., u), 0.), .75)); d = nt.m('SUBTRACT', 1., nt.m('DIVIDE', dist, nt.m('MAXIMUM', mul(body, r), 1e-4))); tear = nt.noise(scaled(nt, q, 1.9 * f), 1., 5, .62); d = nt.m('SUBTRACT', d, mul(nt.ss(tear, .62, .34), mul(tongues, add(.25, u)))); hot = nt.ss(d, .0, .62); edge = nt.ss(d, -.02, .22)
    col = nt.mix(hot, (1., .115, .010), (1., .50, .13)); col = nt.mix(nt.ss(hot, .6, 1.), col, (1., .76, .36)); e = nt.add('ShaderNodeEmission', {0: col, 1: mul(add(mul(edge, .30), mul(nt.m('POWER', hot, 1.6), 1.)), power / r)}).outputs[0]
    if soot: ab = nt.add('ShaderNodeVolumePrincipled', {'Color': (.05, .045, .04, 1), 'Density': mul(edge, soot / r)}); e = nt.add('ShaderNodeAddShader', {0: e, 1: ab.outputs[0]}).outputs[0]
    output(nt, None, e); m.cycles.volume_sampling = 'DISTANCE'; m.cycles.volume_step_rate = .6; return m
def fire(name, at, r, h, power, coll, **k):
    o = box(name, (-r * 2.1, -r * 2.1, -.02 * h), (r * 2.1, r * 2.1, h), flame_stuff(r, h, power, **k), coll); o.location = at; return o
def flicker(l, frames, strength, seed=0, amount=.25):
    """A light that breathes like fire."""
    f = np.arange(0, frames + 2); t = f / 24; r = np.random.default_rng(seed); n = sum(a * np.sin(t * w * 6.283 + p) for a, w, p in zip((.5, .35, .25, .2), r.uniform((1.3, 2.7, 4.6, 7.1), (2.1, 3.9, 6.3, 9.5)), r.uniform(0, 6.28, 4))); bake(l, f, {'energy': (strength * (1 + amount * n))[:, None]}); return l
def smoke_stuff(r, h, density, speed=.6, lean=(.25, .1), seed=0, colour=(.55, .52, .50), glow=0.):
    m, nt = material(f'Smoke {seed}'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; t = flow(nt, speed); x = nt.add('ShaderNodeSeparateXYZ', {0: p}); z = x.outputs[2]; u = nt.m('DIVIDE', z, h); mul, add = lambda a, b: nt.m('MULTIPLY', a, b), lambda a, b: nt.m('ADD', a, b); q = nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, (1, 1, .7)), 1: nt.add('ShaderNodeCombineXYZ', {0: seed * 5.3, 2: mul(t, -1.)}).outputs[0]}).outputs[0]
    n = nt.add('ShaderNodeTexNoise', {0: scaled(nt, q, .55 / r), 'Detail': 4.}).outputs[1]; w = nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeVectorMath', {0: n, 1: (.5, .5, .5)}, operation='SUBTRACT').outputs[0]}, operation='SCALE'); nt.put(w.inputs['Scale'], mul(nt.ss(u, 0., .5), 5. * r)); axis = nt.add('ShaderNodeCombineXYZ', {0: nt.m('SUBTRACT', x.outputs[0], mul(mul(u, u), lean[0] * h)), 1: nt.m('SUBTRACT', x.outputs[1], mul(mul(u, u), lean[1] * h))}).outputs[0]; dist = nt.add('ShaderNodeVectorMath', {0: scaled(nt, nt.add('ShaderNodeVectorMath', {0: axis, 1: w.outputs[0]}).outputs[0], (1, 1, 0))}, operation='LENGTH').outputs[1]; R = mul(r, add(.55, mul(u, 3.2)))
    d = nt.ss(nt.m('DIVIDE', dist, R), 1., .15); d = mul(d, nt.ss(nt.noise(scaled(nt, q, 1.5 / r), 1., 6, .62), .40, .66)); d = mul(mul(d, nt.ss(u, 1., .55)), nt.m('DIVIDE', density, add(1., mul(u, 3.)))); v = nt.add('ShaderNodeVolumePrincipled', {'Color': (*colour, 1), 'Density': d, 'Anisotropy': .3})
    if glow: v.inputs['Emission Color'].default_value = (1, .22, .04, 1); nt.put(v.inputs['Emission Strength'], mul(mul(d, glow), nt.ss(u, .5, 0.)))
    output(nt, None, v.outputs[0]); m.cycles.volume_step_rate = 1.; return m
def smoke(name, at, r, h, density, coll, **k): lean = k.get('lean', (.25, .1)); w = r * 4.2; o = box(name, (min(0, lean[0] * h) - w, min(0, lean[1] * h) - w, 0), (max(0, lean[0] * h) + w, max(0, lean[1] * h) + w, h), smoke_stuff(r, h, density, **k), coll); o.location = at; return o

def spark_group():
    g = bpy.data.node_groups.get('Sparks')
    if g: return g
    g = bpy.data.node_groups.new('Sparks', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface; I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); I.new_socket('Spark', in_out='INPUT', socket_type='NodeSocketObject'); [I.new_socket(n, in_out='INPUT', socket_type='NodeSocketFloat') for n in ('Ring', 'Height', 'Rate', 'Size', 'Spread')]; I.new_socket('Wind', in_out='INPUT', socket_type='NodeSocketVector'); I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); nt = NT(g); i, o = nt.add('NodeGroupInput'), nt.add('NodeGroupOutput'); m = nt.m
    own = nt.add('GeometryNodeInputNamedAttribute', data_type='FLOAT_VECTOR'); own.inputs['Name'].default_value = 'own'; x = nt.add('ShaderNodeSeparateXYZ', {0: next(q for q in own.outputs if q.enabled)}).outputs; two = nt.add('GeometryNodeInputNamedAttribute', data_type='FLOAT_VECTOR'); two.inputs['Name'].default_value = 'two'; y = nt.add('ShaderNodeSeparateXYZ', {0: next(q for q in two.outputs if q.enabled)}).outputs
    t = m('DIVIDE', nt.add('GeometryNodeInputSceneTime').outputs['Frame'], 24.); u = m('FRACT', m('ADD', m('MULTIPLY', m('MULTIPLY', t, i.outputs['Rate']), m('ADD', .6, m('MULTIPLY', x[1], .8))), x[0])); a = m('MULTIPLY', x[2], 6.283); rr = m('MULTIPLY', m('ADD', i.outputs['Ring'], m('MULTIPLY', u, i.outputs['Spread'])), m('SQRT', y[0])); sw = lambda k, f: m('MULTIPLY', m('SINE', m('ADD', m('MULTIPLY', u, f), m('MULTIPLY', y[k], 6.283))), m('MULTIPLY', u, m('MULTIPLY', i.outputs['Spread'], .35)))
    P = nt.add('ShaderNodeCombineXYZ', {0: m('ADD', m('MULTIPLY', m('COSINE', a), rr), sw(1, 14.)), 1: m('ADD', m('MULTIPLY', m('SINE', a), rr), sw(2, 11.)), 2: m('MULTIPLY', m('POWER', u, .8), m('MULTIPLY', i.outputs['Height'], m('ADD', .5, m('MULTIPLY', y[1], .7))))}).outputs[0]; wd = nt.add('ShaderNodeVectorMath', {0: i.outputs['Wind']}, operation='SCALE'); nt.put(wd.inputs['Scale'], m('MULTIPLY', u, u)); P = nt.add('ShaderNodeVectorMath', {0: P, 1: wd.outputs[0]}).outputs[0]; sp = nt.add('GeometryNodeSetPosition', {'Geometry': i.outputs[0], 'Position': P}); size = m('MULTIPLY', m('MULTIPLY', i.outputs['Size'], m('ADD', .35, y[2])), m('POWER', m('SUBTRACT', 1.001, u), .6)); inf = nt.add('GeometryNodeObjectInfo', {'Object': i.outputs['Spark']}); inf.inputs['As Instance'].default_value = True
    io = nt.add('GeometryNodeInstanceOnPoints', {'Points': sp.outputs[0], 'Instance': inf.outputs['Geometry'], 'Scale': size}); nt.put(o.inputs[0], io.outputs[0]); return g
def sparks(name, at, coll, n=500, ring=.6, height=7., rate=.4, size=.012, spread=1.6, wind=(1., .4, 0), seed=0, heat=30., kind='Spark'):
    """kind: Spark glows; Ash is grey and barely does; Flake is snow thrown up."""
    q = bpy.data.objects.get(kind)
    if not q:
        import bmesh
        me = bpy.data.meshes.new(kind); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=1, radius=1.); b.to_mesh(me); b.free(); m, nt = material(kind); output(nt, nt.add('ShaderNodeEmission', {0: (1, .27, .04, 1), 1: heat}).outputs[0] if kind == 'Spark' else nt.add('ShaderNodeBsdfDiffuse', {0: (.75, .80, .88, 1)}).outputs[0] if kind == 'Flake' else nt.add('ShaderNodeBsdfPrincipled', {'Base Color': (.10, .09, .085, 1), 'Roughness': .9, 'Emission Color': (1, .25, .05, 1), 'Emission Strength': .35}).outputs[0]); m.cycles.emission_sampling = 'NONE'; me.materials.append(m); q = bpy.data.objects.new(kind, me)
    r = np.random.default_rng(seed); me = bpy.data.meshes.new(name); me.vertices.add(n); [me.attributes.new(k, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', r.random(n * 3).astype(np.float32)) for k in ('own', 'two')]; o = bpy.data.objects.new(name, me); o.location = at; coll.objects.link(o); md = o.modifiers.new('Sparks', 'NODES'); md.node_group = spark_group(); ids = {i.name: i.identifier for i in md.node_group.interface.items_tree if i.in_out == 'INPUT'}
    for k, v in dict(Spark=q, Ring=ring, Height=height, Rate=rate, Size=size, Spread=spread, Wind=wind).items(): getattr(md.properties.inputs, ids[k]).value = v
    o.visible_shadow = False; return o

# ---------------------------------------------------------------- people
GRIP = None
def grips():
    global GRIP
    GRIP = GRIP or json.load(open(f'{WORK}/people/grips.json')); return GRIP
def person(c, who, move, x, y, z, yaw=0., offset=0., speed=1., face=False, close=False, size=1., repeat=60, start=1):
    """One of villagers.py's people at a spot, turned `yaw` (0 looks towards -y)."""
    f0 = bpy.context.scene.render.fps; bpy.context.scene.render.fps = 24; m = cast.model(f'{WORK}/people/{who}.glb'); bpy.context.scene.render.fps = f0; arm = next(o for o in m.parts.values() if o.type == 'ARMATURE'); p = cast.put(c, arm, (x, z, -y), yaw, size, name=f'{who} {move}'); A = p[arm.name.split('.')[0]]; act = m.acts[move]; cast.play(A, act, start, offset, repeat, speed); p['body armature'] = A
    for o in list(p.values()):
        if o.type != 'MESH': continue
        if (face or close) and (o.data.shape_keys or close): o.data = o.data.copy()
        if face and o.data.shape_keys:
            K = o.data.shape_keys; name = o.name.split('.')[0]; ad = K.animation_data_create(); ad.action = None; [ad.nla_tracks.remove(t) for t in list(ad.nla_tracks)]; sl = [q for q in act.slots if q.target_id_type == 'KEY']; q = next((q for q in sl if name in q.identifier), sl[0] if sl else None)
            if q: t = ad.nla_tracks.new(); a, b = act.frame_range; st = t.strips.new(act.name, 1, act); st.action_slot = q; st.action_frame_start, st.action_frame_end = a, b; st.scale = 1 / speed; st.repeat = repeat; st.frame_start = start - offset * 24; st.extrapolation = 'HOLD'
        if close and not o.name.startswith(('hair', 'face')): w = o.modifiers.new('Weld', 'WELD'); w.merge_threshold = 1e-5; q = o.modifiers.new('Round', 'SUBSURF'); q.levels = 0; q.render_levels = 1
    p['who'] = who; p['move'] = move; return p
def walk(p, pts, speed=1., start=1, frames=400, z=None):
    """Along a line at the pace of the feet. pts: [(x, y)] in Blender's axes."""
    e = p['at']; G = grips()[p['who']]['speed'] * e.scale[0] * speed; P = np.array(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; f = np.arange(start, start + frames); s = np.minimum((f - start) / 24 * G, L[-1]); x, y = np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1]); xa, ya = np.interp(s + .4, L, P[:, 0]), np.interp(s + .4, L, P[:, 1]); end = s + .4 > L[-1]; h = np.unwrap(np.arctan2(xa - x, -(ya - y))); h[end] = h[~end][-1] if (~end).any() else 0; zz = z(x, y) if z else np.full(len(x), e.location[2]); bake(e, f, {'location': np.stack([x, y, zz], 1), 'rotation_euler': np.stack([h * 0, h * 0, h], 1)}); return p
CB = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)
def hand(p, obj, S='R', turn=None, slide=0.):
    """Puts something (modelled along its own z) into a closed hand."""
    A = p['body armature']; g = grips()[p['who']][S]; M = np.eye(4); M[:3, :3] = CB @ np.array(g['axes']) @ CB.T; M[:3, 3] = CB @ np.array(g['at']); b = A.data.bones[f'wrist.{S}'] if f'wrist.{S}' in A.data.bones else next(q for q in A.data.bones if q.name.startswith('wrist') and q.name.endswith(S)); obj.parent = A; obj.parent_type = 'BONE'; obj.parent_bone = b.name; R = Matrix(M) @ (turn or Matrix.Identity(4)) @ Matrix.Translation((0, 0, slide)); obj.matrix_parent_inverse = (b.matrix_local @ Matrix.Translation((0, b.length, 0))).inverted(); obj.matrix_basis = R; return obj
