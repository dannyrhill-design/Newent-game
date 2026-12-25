"""Water: the lake as a moving surface with real waves near the camera, and the river on the puzzle table."""
from shotlib import *
def _maths(g):
    """Short ways to write sums, for shader and geometry trees alike."""
    N, L = g.nodes, g.links
    def put(n, i, v):
        if isinstance(v, bpy.types.NodeSocket): L.new(v, n.inputs[i])
        else: n.inputs[i].default_value = v
    def m(op, *a):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate(a): put(n, i, v)
        return n.outputs[0]
    def v(op, *a):
        n = N.new('ShaderNodeVectorMath'); n.operation = op
        for i, q in enumerate(a): put(n, 'Scale' if op == 'SCALE' and i else i, q)
        return n.outputs[1] if op in ('LENGTH', 'DISTANCE', 'DOT_PRODUCT') else n.outputs[0]
    def noise(p, w, scale, detail=2., rough=.5):
        n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; put(n, 'Vector', p); put(n, 'W', w); put(n, 'Scale', scale); put(n, 'Detail', detail); put(n, 'Roughness', rough); return n.outputs[0]
    def ss(x, a, b, lo=0., hi=1.):
        n = N.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'
        for i, q in enumerate((x, a, b, lo, hi)): put(n, i, q)
        return n.outputs[0]
    return m, v, noise, ss
def train(m, v, p, t, waves):
    """Long-crested waves from one side: [(heading, length, height, speed)], each bent a little out of true."""
    h = 0.
    for a, l, k, sp in waves: h = m('ADD', h, m('MULTIPLY', m('SINE', m('ADD', m('MULTIPLY', v('DOT_PRODUCT', p, (math.cos(a), math.sin(a), 0)), 2 * math.pi / l), m('MULTIPLY', t, 2 * math.pi / l * sp))), k))
    return h
WIND = .55
SWELL = [(WIND + a, l, k, math.sqrt(9.81 * l / (2 * math.pi))) for a, l, k in ((0, 2.9, .010), (.42, 1.9, .0075), (-.5, 1.35, .006), (.85, .92, .0042), (-.95, .67, .0032), (.2, .47, .0024))]
def surface_group():
    """Lays a fan of points in front of the camera, close together near it, over the lake, and lifts it by the waves."""
    g = bpy.data.node_groups.get('Newent lake')
    if g: return g
    g = bpy.data.node_groups.new('Newent lake', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface; N, L = g.nodes, g.links; m, v, noise, ss = _maths(g)
    I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); I.new_socket('Lake', in_out='INPUT', socket_type='NodeSocketObject'); I.new_socket('Riser', in_out='INPUT', socket_type='NodeSocketObject'); I.new_socket('Rings', in_out='INPUT', socket_type='NodeSocketFloat'); I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); i, o = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    lake = N.new('GeometryNodeObjectInfo'); lake.transform_space = 'RELATIVE'; L.new(i.outputs['Lake'], lake.inputs['Object']); p = N.new('GeometryNodeInputPosition').outputs[0]; ray = N.new('GeometryNodeRaycast'); L.new(lake.outputs['Geometry'], ray.inputs[0])
    L.new(v('ADD', p, (0, 0, 3.)), ray.inputs['Source Position']); ray.inputs['Ray Direction'].default_value = (0, 0, -1); ray.inputs['Ray Length'].default_value = 6.
    dl = N.new('GeometryNodeDeleteGeometry'); dl.domain = 'POINT'; L.new(i.outputs[0], dl.inputs[0]); L.new(m('SUBTRACT', 1, next(s for s in ray.outputs if s.name == 'Is Hit')), dl.inputs['Selection'])
    t = N.new('GeometryNodeInputSceneTime').outputs['Seconds']; q = v('ADD', p, v('SCALE', v('SUBTRACT', N.new('ShaderNodeTexNoise').outputs[1], (.5, .5, .5)), 1.1)); wob = q.node.inputs[1].links[0].from_node.inputs[0].links[0].from_node.inputs[0].links[0].from_node; L.new(p, wob.inputs['Vector']); wob.inputs['Scale'].default_value = .16
    gust = ss(noise(p, m('MULTIPLY', t, .06), .045, 2.), .36, .66, .3, 1.15); h = m('ADD', m('MULTIPLY', train(m, v, q, t, SWELL), gust), m('MULTIPLY', m('SUBTRACT', noise(p, m('MULTIPLY', t, .5), 1.1, 3.), .5), m('MULTIPLY', gust, .030)))
    # what rises out of the lake pushes rings away from itself
    ri = N.new('GeometryNodeObjectInfo'); ri.transform_space = 'RELATIVE'; L.new(i.outputs['Riser'], ri.inputs['Object']); d = v('LENGTH', v('MULTIPLY', v('SUBTRACT', p, ri.outputs['Location']), (1, 1, 0))); ring = m('MULTIPLY', m('SINE', m('SUBTRACT', m('MULTIPLY', d, 7.2), m('MULTIPLY', t, 8.4))), m('MULTIPLY', m('MULTIPLY', ss(d, 13., 1.), ss(m('SUBTRACT', m('MULTIPLY', t, 1.9), d), -.6, 1.2)), .034)); h = m('ADD', h, m('MULTIPLY', ring, i.outputs['Rings']))
    cz = N.new('ShaderNodeCombineXYZ'); L.new(h, cz.inputs[2]); st = N.new('GeometryNodeSetPosition'); L.new(dl.outputs[0], st.inputs[0]); L.new(cz.outputs[0], st.inputs['Offset']); L.new(st.outputs[0], o.inputs[0]); return g
def lake_water():
    """Still, dark, peaty water: a mirror at a low angle, nearly black from above, with ripples too small for the mesh."""
    m_ = bpy.data.materials.get('Lake water')
    if m_: return m_
    m_ = bpy.data.materials.new('Lake water'); m_.use_nodes = True; nt = NT(m_.node_tree); nt.n.clear(); m, v, noise, ss = _maths(m_.node_tree); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; d = nt.add('ShaderNodeCameraData').outputs['View Distance']
    gust = ss(noise(p, m('MULTIPLY', t, .06), .045, 2.), .36, .66, .25, 1.2); fine = m('ADD', train(m, v, v('ADD', p, v('SCALE', nt.add('ShaderNodeTexNoise', {'Vector': p, 'Scale': 1.3}).outputs[1], .25)), t, [(WIND + a, l, k, .23 + .35 * l) for a, l, k in ((.3, .21, .0010), (-.6, .15, .0008), (1.1, .11, .0006))]), m('MULTIPLY', noise(p, m('MULTIPLY', t, 1.1), 7., 3., .55), .0050))
    b = nt.add('ShaderNodeBump', {'Height': m('MULTIPLY', fine, gust), 'Strength': ss(d, 70., 4., .12, 1.), 'Distance': 1.}); k = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(ss(noise(p, 0., .09, 2.), .35, .7), (.0030, .0062, .0066), (.0062, .0098, .0078)), 'Roughness': ss(d, 6., 140., .025, .16), 'IOR': 1.333, 'Normal': b.outputs[0]}); finish(nt, k.outputs[0]); return m_
def lake(s, c, riser=None, rows=620, columns=760):
    """The lake for one shot: takes the plain one out of this scene and puts the moving one in, fanned out from where the camera is."""
    old = bpy.data.objects['Lake']; z = max((old.matrix_world @ Vector(k)).z for k in old.bound_box); cam = s.camera; P = []
    for f in (s.frame_start, s.frame_end): P.append((cam_at(cam, f)))
    look = P[0][1] + P[1][1]; head = math.atan2(look.y, look.x); a = (P[0][0] + P[1][0]) / 2; a = a - Vector((math.cos(head), math.sin(head), 0)) * ((P[1][0] - P[0][0]).length / 2 + .8)
    r = .5 * (220 / .5) ** np.linspace(0, 1, rows); w = np.linspace(-.92, .92, columns) + head; R, W = np.meshgrid(r, w, indexing='ij'); co = np.stack([a.x + R * np.cos(W), a.y + R * np.sin(W), np.full(R.shape, z)], -1).reshape(-1, 3); q = np.arange(rows * columns).reshape(rows, columns); F = np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('Lake surface'); me.vertices.add(len(co)); me.vertices.foreach_set('co', co.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth(); me.materials.append(lake_water()); ob = bpy.data.objects.new(f'{s.name} lake', me); c.objects.link(ob)
    md = ob.modifiers.new('Waves', 'NODES'); md.node_group = surface_group(); ids = {i.name: i.identifier for i in md.node_group.interface.items_tree if i.in_out == 'INPUT'}
    for k, val in dict(Lake=old, Riser=riser, Rings=1. if riser else 0.).items(): getattr(md.properties.inputs, ids[k]).value = val
    ex = s.view_layers[0].layer_collection
    def find(l): return l if l.name == 'Town lake' else next((x for x in map(find, l.children) if x), None)
    find(ex).exclude = True; return ob
def cam_at(cam, f):
    """Where the camera is and which way it looks at frame `f`, out of its own curves."""
    g = {}
    for k in curves(cam): g.setdefault(k.data_path, {})[k.array_index] = k.evaluate(f)
    from mathutils import Quaternion
    return Vector([g['location'][i] for i in range(3)]), Quaternion([g['rotation_quaternion'][i] for i in range(4)]) @ Vector((0, 0, -1))
def river_water(mat, boat=None):
    """The painted river of the puzzle becomes green water you can see a little way into, running past the boat."""
    nt = NT(mat.node_tree); nt.n.clear(); m, v, noise, ss = _maths(mat.node_tree); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; run = v('ADD', p, nt.add('ShaderNodeCombineXYZ', {1: m('MULTIPLY', t, .055)}).outputs[0]); bend = v('ADD', run, v('SCALE', nt.add('ShaderNodeTexNoise', {'Vector': run, 'Scale': 9.}).outputs[1], .05))
    h = m('ADD', m('MULTIPLY', noise(v('MULTIPLY', bend, (1., .45, 1.)), m('MULTIPLY', t, .35), 34., 3., .5), .0052), m('MULTIPLY', noise(bend, m('MULTIPLY', t, .8), 95., 2., .5), .0011))
    if boat:
        q = nt.add('ShaderNodeTexCoord', object=boat).outputs['Object']; d = v('LENGTH', v('MULTIPLY', q, (1., .35, 0.))); h = m('ADD', h, m('MULTIPLY', m('SINE', m('SUBTRACT', m('MULTIPLY', d, 22.), m('MULTIPLY', t, 9.))), m('MULTIPLY', m('MULTIPLY', ss(d, 1.7, .5), ss(d, .30, .42)), .0010)))
    b = nt.add('ShaderNodeBump', {'Height': h, 'Strength': 1., 'Distance': 1.}); deep = ss(noise(v('MULTIPLY', bend, (1., .3, 1.)), 0., 7., 3.), .3, .7); k = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(deep, (.004, .022, .020), (.014, .050, .036)), 'Roughness': .035, 'IOR': 1.333, 'Normal': b.outputs[0], 'Specular IOR Level': .7}); finish(nt, k.outputs[0], fog=False)
