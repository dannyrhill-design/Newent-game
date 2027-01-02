"""Flames, smoke, sparks and what he throws: clouds of cards that turn to the camera, all worked out from the film's clock."""
from kit import *
def scarlet(nt, hot, where, seed=0.):
    """His fire (Danny, 1 January 2027): scarlet red, with licks of purple and neon green. hot: 0 dark to 1 at the heart."""
    q = nt.add('ShaderNodeVectorMath', {0: where, 1: nt.add('ShaderNodeCombineXYZ', {0: nt.m('MULTIPLY', seed, 61.), 1: nt.m('MULTIPLY', seed, 23.), 2: nt.m('MULTIPLY', nt.attr('time', 'VIEW_LAYER').outputs['Fac'], .5)}).outputs[0]}).outputs[0]; a = nt.noise(q, 2.6, 4, .6); lit = nt.ss(hot, .12, .45)
    c = nt.mix(nt.ss(hot, .05, .7), (.75, .004, .004), (1, .045, .022)); c = nt.mix(nt.ss(hot, .8, 1.25), c, (1, .30, .20)); edge = nt.ss(hot, 1.1, .5)
    c = nt.mix(nt.m('MULTIPLY', nt.ss(a, .58, .65), nt.m('MULTIPLY', lit, nt.m('ADD', .25, nt.m('MULTIPLY', edge, .6)))), c, (.36, .015, 1)); return nt.mix(nt.m('MULTIPLY', nt.ss(a, .38, .32), nt.m('MULTIPLY', lit, nt.m('ADD', .2, nt.m('MULTIPLY', edge, .5)))), c, (.07, 1, .05))
def magma():
    """A lump of it: black crust, broken, with the fire showing in the cracks."""
    m = bpy.data.materials.get('Magma')
    if m: return m
    m = bpy.data.materials.new('Magma'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); p = nt.add('ShaderNodeTexCoord').outputs['Object']; t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; w = nt.add('ShaderNodeVectorMath', {0: p, 1: nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeTexNoise', {'Vector': p, 'Scale': 2.2, 'Detail': 4}).outputs[1], 1: (.55,) * 3}, operation='MULTIPLY').outputs[0]}).outputs[0]
    e = lambda k: nt.add('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': k}, feature='DISTANCE_TO_EDGE').outputs[0]; big, small = nt.ss(e(1.5), .045, .004), nt.ss(e(4.5), .018, 0); n = nt.noise(nt.add('ShaderNodeVectorMath', {0: p, 1: nt.add('ShaderNodeCombineXYZ', {2: nt.m('MULTIPLY', t, .9)}).outputs[0]}).outputs[0], 1.7, 5, .6); k = nt.m('MULTIPLY', nt.m('MAXIMUM', big, nt.m('MULTIPLY', small, nt.ss(n, .45, .6))), nt.m('ADD', .35, nt.m('MULTIPLY', n, 1.3)))
    b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(nt.noise(p, 7, 6, .7), (.004, .003, .003), (.035, .026, .024)), 'Roughness': nt.m('SUBTRACT', .85, nt.m('MULTIPLY', nt.noise(p, 3, 3), .5)), 'Emission Color': scarlet(nt, nt.m('MULTIPLY', k, 1.25), p), 'Emission Strength': nt.m('MULTIPLY', nt.m('POWER', k, 1.6), 2.2)}); bump(nt, b, nt.m('SUBTRACT', nt.noise(p, 9, 8, .7), nt.m('MULTIPLY', big, .8))); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], b.outputs[0]); return m
def rocks():
    """Five different lumps, a metre in radius."""
    if 'Magma 0' in bpy.data.meshes: return [bpy.data.meshes[f'Magma {i}'] for i in range(5)]
    import bmesh; from mathutils import noise as mn
    for i in range(5):
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=6, radius=1.); o = Vector((i * 7.3, i * 3.1, 0))
        for v in b.verts:
            p = v.co.copy(); d = mn.voronoi(p * 1.5 + o)[0]; v.co = p * (.82 + .42 * (d[1] - d[0]) + .30 * mn.fractal(p * 1.1 + o, 1., 2., 4) + .07 * mn.fractal(p * 6 + o, .8, 2., 4))
        me = bpy.data.meshes.new(f'Magma {i}'); b.to_mesh(me); b.free(); me.materials.append(magma()); me.shade_smooth()
    return rocks()
def arc(p0, p1, t0, t1):
    """Where a thrown thing is at the seconds `t`."""
    p0, p1 = np.array(p0, float), np.array(p1, float); return lambda t: (lambda u: p0[None] * (1 - u) + p1[None] * u + np.array([0, 0, 1.])[None] * (4 * u * (1 - u)) * np.linalg.norm(p1 - p0) * .13)(np.clip((np.atleast_1d(np.asarray(t, float)) - t0) / (t1 - t0), 0, 1)[:, None])
def group_puffs():
    """Every point sends up a card, over and over: attributes p_on, p_off (seconds of the film), p_life, p_phase, p_rise,
    p_from and p_to (sizes), p_seed, p_heat."""
    g = bpy.data.node_groups.get('Films puffs')
    if g: return g
    g = bpy.data.node_groups.new('Films puffs', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface
    for n, t in (('Geometry', 'Geometry'), ('Camera', 'Object'), ('Card', 'Object'), ('Upright', 'Float'), ('Swirl', 'Float')): I.new_socket(n, in_out='INPUT', socket_type='NodeSocket' + t)
    I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N, L = g.nodes, g.links; i, o = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    def at(n, kind='FLOAT'):
        x = N.new('GeometryNodeInputNamedAttribute'); x.data_type = kind; x.inputs['Name'].default_value = n; return next(k for k in x.outputs if k.enabled and k.name == 'Attribute')
    def put(s, v):
        if isinstance(v, bpy.types.NodeSocket): L.new(v, s)
        else: s.default_value = v
    def mt(op, *a, clamp=False):
        n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for k, v in enumerate(a): put(n.inputs[k], v)
        return n.outputs[0]
    def vm(op, *a):
        n = N.new('ShaderNodeVectorMath'); n.operation = op
        for k, v in enumerate(a): put(n.inputs['Scale' if op == 'SCALE' and k else k], v)
        return n.outputs[0]
    now = N.new('GeometryNodeInputSceneTime').outputs['Seconds']; on, off, life, seed = at('p_on'), at('p_off'), at('p_life'), at('p_seed'); since = mt('SUBTRACT', now, on); age = mt('FRACT', mt('ADD', mt('DIVIDE', since, life), at('p_phase')))
    # a card that began before p_on is not there yet; one that began before p_off lives out its life
    born = mt('SUBTRACT', now, mt('MULTIPLY', age, life)); there = mt('MULTIPLY', mt('GREATER_THAN', born, mt('SUBTRACT', on, .001)), mt('LESS_THAN', born, off))
    keep = N.new('GeometryNodeDeleteGeometry'); keep.domain = 'POINT'; L.new(i.outputs['Geometry'], keep.inputs[0]); L.new(mt('LESS_THAN', there, .5), keep.inputs['Selection'])
    sw = N.new('ShaderNodeCombineXYZ'); w = mt('MULTIPLY', i.outputs['Swirl'], age); L.new(mt('MULTIPLY', w, mt('SINE', mt('ADD', mt('MULTIPLY', now, 1.7), mt('MULTIPLY', seed, 40.)))), sw.inputs[0]); L.new(mt('MULTIPLY', w, mt('SINE', mt('ADD', mt('MULTIPLY', now, 1.3), mt('MULTIPLY', seed, 71.)))), sw.inputs[1])
    slow = mt('SUBTRACT', 1., mt('POWER', mt('SUBTRACT', 1., age), 1.7)); sp = N.new('GeometryNodeSetPosition'); L.new(keep.outputs[0], sp.inputs['Geometry']); L.new(vm('ADD', vm('SCALE', at('p_rise', 'FLOAT_VECTOR'), slow), sw.outputs[0]), sp.inputs['Offset']); geo = sp.outputs[0]
    for nm, v in (('age', age), ('seed', seed), ('heat', at('p_heat'))): st = N.new('GeometryNodeStoreNamedAttribute'); st.data_type = 'FLOAT'; st.domain = 'POINT'; st.inputs['Name'].default_value = nm; L.new(geo, st.inputs['Geometry']); L.new(v, next(k for k in st.inputs if k.name == 'Value' and k.enabled)); geo = st.outputs[0]
    cam = N.new('GeometryNodeObjectInfo'); cam.transform_space = 'RELATIVE'; L.new(i.outputs['Camera'], cam.inputs['Object']); P = N.new('GeometryNodeInputPosition').outputs[0]; to = vm('SUBTRACT', cam.outputs['Location'], P); up = N.new('ShaderNodeMix'); up.data_type = 'VECTOR'; L.new(i.outputs['Upright'], next(k for k in up.inputs if k.enabled and k.name == 'Factor')); A, B = [k for k in up.inputs if k.enabled and k.name in 'AB']; L.new(to, A); L.new(vm('MULTIPLY', to, (1., 1., 0.)), B)
    al = N.new('FunctionNodeAlignRotationToVector'); al.axis = 'Z'; al.pivot_axis = 'AUTO'; L.new(next(k for k in up.outputs if k.enabled), al.inputs['Vector']); al2 = N.new('FunctionNodeAlignRotationToVector'); al2.axis = 'Y'; al2.pivot_axis = 'Z'; al2.inputs['Vector'].default_value = (0, 0, 1); L.new(al.outputs[0], al2.inputs['Rotation'])
    turn = N.new('FunctionNodeRotateRotation'); turn.rotation_space = 'LOCAL'; e = N.new('FunctionNodeEulerToRotation'); c = N.new('ShaderNodeCombineXYZ'); L.new(mt('MULTIPLY', mt('SUBTRACT', 1., i.outputs['Upright']), mt('ADD', mt('MULTIPLY', seed, 6.28), mt('MULTIPLY', age, .8))), c.inputs[2]); L.new(c.outputs[0], e.inputs[0]); L.new(al2.outputs[0], turn.inputs[0]); L.new(e.outputs[0], turn.inputs[1])
    size = mt('ADD', at('p_from'), mt('MULTIPLY', mt('SUBTRACT', at('p_to'), at('p_from')), slow)); io = N.new('GeometryNodeInstanceOnPoints'); m2p = N.new('GeometryNodeMeshToPoints'); L.new(geo, m2p.inputs[0]); L.new(m2p.outputs[0], io.inputs['Points']); card = N.new('GeometryNodeObjectInfo'); card.inputs['As Instance'].default_value = True; L.new(i.outputs['Card'], card.inputs['Object']); L.new(card.outputs['Geometry'], io.inputs['Instance']); L.new(turn.outputs[0], io.inputs['Rotation']); L.new(size, io.inputs['Scale']); L.new(io.outputs[0], o.inputs[0]); return g

def card(kind):
    """The picture on a card: `flame`, `puff` (fire that turns to smoke as it ages) or `spark`."""
    ob = bpy.data.objects.get('Card ' + kind)
    if ob: return ob
    lo = 0 if kind == 'flame' else -.5; me = bpy.data.meshes.new('Card ' + kind); me.from_pydata([(-.5, lo, 0), (.5, lo, 0), (.5, lo + (1.5 if kind == 'flame' else 1), 0), (-.5, lo + (1.5 if kind == 'flame' else 1), 0)], [], [(0, 1, 2, 3)]); l = me.uv_layers.new(name='UVMap'); l.uv.foreach_set('vector', [0, 0, 1, 0, 1, 1, 0, 1]); m = bpy.data.materials.new('Card ' + kind); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); me.materials.append(m)
    uv = nt.add('ShaderNodeUVMap', uv_map='UVMap').outputs[0]; s = nt.add('ShaderNodeSeparateXYZ', {0: uv}); u, v = s.outputs[0], s.outputs[1]; at = lambda n: nt.attr(n, 'INSTANCER').outputs['Fac']; age, seed, heat = at('age'), at('seed'), at('heat'); t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; clear = nt.add('ShaderNodeBsdfTransparent').outputs[0]; add = lambda e: nt.add('ShaderNodeAddShader', {0: e, 1: clear}).outputs[0]
    if kind == 'flame':
        q = nt.add('ShaderNodeCombineXYZ', {0: nt.m('ADD', nt.m('MULTIPLY', u, 2.3), nt.m('MULTIPLY', seed, 91.)), 1: nt.m('SUBTRACT', nt.m('MULTIPLY', v, 1.9), nt.m('MULTIPLY', t, 1.55)), 2: nt.m('ADD', nt.m('MULTIPLY', t, .35), nt.m('MULTIPLY', seed, 37.))}).outputs[0]; warp = nt.noise(q, 1.1, 2); q = nt.add('ShaderNodeVectorMath', {0: q, 1: nt.add('ShaderNodeCombineXYZ', {0: nt.m('MULTIPLY', nt.m('SUBTRACT', warp, .5), 1.1)}).outputs[0]}).outputs[0]; no = nt.noise(q, 1.7, 5, .58); w = nt.m('ABSOLUTE', nt.m('SUBTRACT', u, .5)); f = nt.m('SUBTRACT', nt.m('ADD', nt.m('MULTIPLY', nt.m('SUBTRACT', 1, v), .92), nt.m('MULTIPLY', nt.m('SUBTRACT', no, .5), 2.0)), nt.m('MULTIPLY', w, nt.m('ADD', 1.35, nt.m('MULTIPLY', v, 1.2)))); k = nt.m('MULTIPLY', nt.m('MULTIPLY', nt.ss(f, .16, .55), nt.ss(w, .5, .30)), nt.m('MULTIPLY', nt.ss(v, 0, .10), nt.ss(v, 1, .72))); k = nt.m('MULTIPLY', k, nt.m('MULTIPLY', nt.ss(age, 0, .15), nt.ss(age, 1, .8)))
        c = scarlet(nt, f, uv, seed); out = add(nt.add('ShaderNodeEmission', {'Color': c, 'Strength': nt.m('MULTIPLY', nt.m('MULTIPLY', k, nt.m('ADD', .10, nt.m('MULTIPLY', nt.ss(f, .2, 1.1), .95))), nt.m('MULTIPLY', heat, 1.7))}).outputs[0]); m.surface_render_method = 'BLENDED'
    elif kind == 'puff':
        c0 = nt.add('ShaderNodeVectorMath', {0: uv, 1: (.5, .5, 0)}, operation='DISTANCE').outputs[1]; q = nt.add('ShaderNodeCombineXYZ', {0: nt.m('ADD', u, nt.m('MULTIPLY', seed, 53.)), 1: nt.m('ADD', v, nt.m('MULTIPLY', seed, 17.)), 2: nt.m('ADD', nt.m('MULTIPLY', age, .55), nt.m('MULTIPLY', seed, 29.))}).outputs[0]; no = nt.noise(q, 3.2, 6, .62); a = nt.ss(nt.m('ADD', nt.m('SUBTRACT', .44, c0), nt.m('MULTIPLY', nt.m('SUBTRACT', no, .5), .62)), 0, .20); a = nt.m('MULTIPLY', a, nt.ss(c0, .5, .40)); a = nt.m('MULTIPLY', a, nt.m('MULTIPLY', nt.ss(age, 0, .06), nt.ss(age, 1, .45)))
        T = nt.m('MULTIPLY', heat, nt.m('SUBTRACT', nt.m('ADD', 1.05, nt.m('MULTIPLY', nt.m('SUBTRACT', no, .5), 1.5)), nt.m('MULTIPLY', age, 2.1))); c = scarlet(nt, T, uv, seed); fire = nt.add('ShaderNodeEmission', {'Color': c, 'Strength': nt.m('MULTIPLY', nt.m('POWER', nt.m('MAXIMUM', T, 0), 1.6), 2.6)}).outputs[0]; under = nt.m('MULTIPLY', nt.ss(v, .9, .1), nt.ss(age, .8, 0)); smoke = nt.add('ShaderNodeEmission', {'Color': nt.mix(nt.m('MULTIPLY', under, nt.m('ADD', .15, nt.m('MULTIPLY', no, .7))), (.0065, .0045, .0050), (.055, .0045, .0060)), 'Strength': 1.}).outputs[0]
        body = nt.add('ShaderNodeAddShader', {0: fire, 1: smoke}).outputs[0]; out = nt.add('ShaderNodeMixShader', {0: nt.m('MULTIPLY', a, .80), 1: clear, 2: body}).outputs[0]; m.surface_render_method = 'BLENDED'
    elif kind == 'dust':
        c0 = nt.add('ShaderNodeVectorMath', {0: uv, 1: (.5, .5, 0)}, operation='DISTANCE').outputs[1]; q = nt.add('ShaderNodeCombineXYZ', {0: nt.m('ADD', u, nt.m('MULTIPLY', seed, 53.)), 1: nt.m('ADD', v, nt.m('MULTIPLY', seed, 17.)), 2: nt.m('ADD', nt.m('MULTIPLY', age, .5), nt.m('MULTIPLY', seed, 29.))}).outputs[0]; no = nt.noise(q, 2.6, 6, .62); a = nt.ss(nt.m('ADD', nt.m('SUBTRACT', .40, c0), nt.m('MULTIPLY', nt.m('SUBTRACT', no, .5), .7)), 0, .42); a = nt.m('MULTIPLY', nt.m('MULTIPLY', a, nt.ss(c0, .5, .34)), nt.m('MULTIPLY', nt.ss(age, 0, .10), nt.ss(age, 1, .35))); a = nt.m('MULTIPLY', a, nt.ss(nt.add('ShaderNodeCameraData').outputs['View Distance'], .8, 3.))
        col = nt.mix(no, (.30, .25, .20), (.62, .54, .45)); lit = nt.add('ShaderNodeMixShader', {0: .5, 1: nt.add('ShaderNodeBsdfDiffuse', {'Color': col}).outputs[0], 2: nt.add('ShaderNodeBsdfTranslucent', {'Color': col}).outputs[0]}).outputs[0]; out = nt.add('ShaderNodeMixShader', {0: nt.m('MULTIPLY', nt.m('MULTIPLY', a, .42), nt.m('SUBTRACT', 1, heat)), 1: clear, 2: lit}).outputs[0]; m.surface_render_method = 'BLENDED'
    else:
        c0 = nt.add('ShaderNodeVectorMath', {0: uv, 1: (.5, .5, 0)}, operation='DISTANCE').outputs[1]; out = add(nt.add('ShaderNodeEmission', {'Color': nt.mix(nt.ss(seed, .90, .91), nt.mix(nt.ss(seed, .78, .79), (1, .06, .03), (.42, .03, 1)), (.10, 1, .06)), 'Strength': nt.m('MULTIPLY', nt.ss(c0, .5, .05), nt.m('MULTIPLY', nt.ss(age, 1, .5), nt.m('MULTIPLY', heat, 30)))}).outputs[0])
    nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], out); ob = bpy.data.objects.new('Card ' + kind, me); ob.visible_shadow = False; return ob

def puffs(name, c, cam, kind, P, on, off, life, rise, size, heat=1., phase=None, upright=None, swirl=0., seed=0, body=None):
    """P: (n, 3). on, off, life, heat: one or n values; rise: (3) or (n, 3); size: (from, to), each one or n values."""
    rng = np.random.default_rng(seed); P = np.asarray(P, float).reshape(-1, 3); n = len(P); fill = lambda v: np.broadcast_to(np.asarray(v, float), (n,)); me = bpy.data.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set('co', P.astype(np.float32).ravel())
    for k, v in dict(p_on=on, p_off=off, p_life=life, p_from=size[0], p_to=size[1], p_heat=heat, p_seed=rng.uniform(0, 1, n), p_phase=rng.uniform(0, 1, n) if phase is None else phase).items(): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', fill(v).astype(np.float32))
    me.attributes.new('p_rise', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.broadcast_to(np.asarray(rise, float), (n, 3)).astype(np.float32).ravel()); ob = bpy.data.objects.new(name, me); c.objects.link(ob); ob.visible_shadow = False; dress(ob, cam, kind, upright, swirl); return ob
def dress(ob, cam, kind, upright=None, swirl=0.):
    m = ob.modifiers.new('Puffs', 'NODES'); m.node_group = group_puffs(); I = {i.name: i.identifier for i in m.node_group.interface.items_tree if i.in_out == 'INPUT'}
    for k, v in (('Camera', cam), ('Card', card(kind)), ('Upright', float(kind == 'flame') if upright is None else upright), ('Swirl', swirl)): getattr(m.properties.inputs, I[k]).value = v

def burning(c, cam, places, zg, seed=0, k=1.):
    """places: [(second, x, y, how far it reaches)]: a blast, then fire that stays, smoke and sparks."""
    rng = np.random.default_rng(seed)
    F, S, B, K = [], [], [], []
    for t, x, y, R in places:
        for _ in range(int(16 * k)): r = R * rng.uniform(0, 1) ** .6 * .85; a = rng.uniform(0, 6.283); F.append((x + r * math.cos(a), y + r * math.sin(a), 0, t + r / 45 + rng.uniform(.1, 1.6), rng.uniform(.7, 1.6) * R / 17 * (5.2 if r < R * .5 else 3.4)))
        for _ in range(int(10 * k)): r = R * rng.uniform(0, .7); a = rng.uniform(0, 6.283); S.append((x + r * math.cos(a), y + r * math.sin(a), 0, t + rng.uniform(.5, 2.), R))
        for _ in range(int(20 * k)): d = rng.normal(size=3); d[2] = abs(d[2]) * .9 + .2; d /= np.linalg.norm(d); B.append((x + d[0], y + d[1], 1.5, t + rng.uniform(0, .10), *(d * R * rng.uniform(.35, 1.)), R))
        for _ in range(int(46 * k)): d = rng.normal(size=3); d[2] = abs(d[2]) + .5; d /= np.linalg.norm(d); K.append((x, y, 1., t + rng.uniform(0, 7), *(d * R * rng.uniform(.6, 1.9)), R))
    F, S, B, K = map(np.array, (F, S, B, K)); F[:, 2] = zg(F[:, 0], F[:, 1]) - .3; S[:, 2] = zg(S[:, 0], S[:, 1]) + 3; B[:, 2] += zg(B[:, 0], B[:, 1]); K[:, 2] += zg(K[:, 0], K[:, 1])
    puffs('Fires', c, cam, 'flame', F[:, :3], F[:, 3], 1e6, 60., (0, 0, 0), (F[:, 4], F[:, 4]), phase=0., seed=seed)
    puffs('Smoke', c, cam, 'puff', S[:, :3], S[:, 3], 1e6, rng.uniform(7, 11, len(S)), np.c_[rng.uniform(4, 12, len(S)), rng.uniform(3, 9, len(S)), rng.uniform(26, 52, len(S))], (S[:, 4] * .28, S[:, 4] * 1.0), heat=.34, seed=seed + 1)
    puffs('Blasts', c, cam, 'puff', B[:, :3], B[:, 3], B[:, 3] + .5, rng.uniform(1.3, 2.4, len(B)), B[:, 4:7], (B[:, 7] * .20, B[:, 7] * .62), heat=1.25, phase=0., seed=seed + 2)
    puffs('Sparks', c, cam, 'spark', K[:, :3], K[:, 3], 1e6, rng.uniform(1.4, 4.5, len(K)), K[:, 4:7] + [0, 0, 7], (.24, .06), swirl=1.6, seed=seed + 3)

def fireballs(c, cam, s, throws, keep=.0):
    """throws: [(second it lands, (x, y, z) landed on, second it leaves, (x, y, z) left from, size)]: a burning ball, its light and its tail."""
    rng = np.random.default_rng(7); T = []; L = rocks()
    for t1, p1, t0, p0, R in throws:
        a = np.arange(max(s.frame_start, fr(t0)), min(s.frame_end, fr(t1)) + 1)
        if len(a) < 2: continue
        path = arc(p0, p1, t0, t1); k = int(t1 * 10) % 5
        o = bpy.data.objects.new('Thrown fire', L[k]); c.objects.link(o); o.visible_shadow = False; o.scale = (R,) * 3; bake(o, a, {'location': path((a - 1) / FPS), 'rotation_euler': ((a - 1) / FPS - t0)[:, None] * np.array([[1.7, .9, .6]]) * (1 - .15 * k) + k}); l = lamp(c, (0, 0, 0), (1, .08, .05), 900 * R, R, 'Light of thrown fire'); l.data.use_shadow = False; l.parent = o; l.matrix_parent_inverse.identity(); l.scale = (1 / R,) * 3
        for q in (o, l): q.hide_render = True; q.keyframe_insert('hide_render', frame=fr(t0) - 1); q.hide_render = False; q.keyframe_insert('hide_render', frame=fr(t0)); q.hide_render = True; q.keyframe_insert('hide_render', frame=fr(t1) + 1)
        n = int(34 + 22 * max(0, t1 - t0 - 3)); u = np.linspace(0, 1, n); T.append(np.c_[path(t0 + u * (t1 - t0)) + rng.normal(0, R * .25, (n, 3)), t0 + u * (t1 - t0), np.full(n, R)])
    if T: T = np.concatenate(T); n = len(T); puffs('Tails of fire', c, cam, 'puff', T[:, :3], T[:, 3], T[:, 3] + .3, rng.uniform(.45, .95, n), rng.normal(0, 1, (n, 3)) * T[:, 4:5] * .5 + [0, 0, 1.5], (T[:, 4] * 1.2, T[:, 4] * 2.0), heat=.8, phase=0., seed=9)
def flashes(c, s, places, zg, k=1.):
    for t, x, y, R in places:
        if t > s.frame_end / FPS + 1: continue
        l = lamp(c, (x, y, float(np.ravel(zg(x, y))[0]) + 8), (1, .07, .045), 1, 3., 'Light of the blast', 95); l.data.use_shadow = False; flicker(l, s, 1500 * k * R / 17, [(0, 0), (t - .02, 0), (t + .05, 7.), (t + .5, 2.2), (t + 2, .42), (999, .30)], .16, x)
