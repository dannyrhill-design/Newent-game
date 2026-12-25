"""Falling snow that goes with the camera."""
from shotlib import *
def _value(N, kind, op, *a, **kw):
    n = N.new(kind); setattr(n, 'operation', op)
    return n
def snow_group():
    g = bpy.data.node_groups.get('Newent snowfall')
    if g: return g
    g = bpy.data.node_groups.new('Newent snowfall', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface
    I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); I.new_socket('Camera', in_out='INPUT', socket_type='NodeSocketObject'); I.new_socket('Flake', in_out='INPUT', socket_type='NodeSocketObject'); I.new_socket('Box', in_out='INPUT', socket_type='NodeSocketVector'); I.new_socket('Wind', in_out='INPUT', socket_type='NodeSocketVector'); I.new_socket('Size', in_out='INPUT', socket_type='NodeSocketFloat'); I.new_socket('Ball', in_out='INPUT', socket_type='NodeSocketFloat'); I.new_socket('Eye', in_out='INPUT', socket_type='NodeSocketObject'); I.new_socket('Near', in_out='INPUT', socket_type='NodeSocketFloat'); I.new_socket('Follow', in_out='INPUT', socket_type='NodeSocketFloat'); I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = g.nodes, g.links; i, o = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    def vm(op, *a):
        n = N.new('ShaderNodeVectorMath'); n.operation = op
        for k, v in enumerate(a):
            if isinstance(v, bpy.types.NodeSocket): L.new(v, n.inputs['Scale' if op == 'SCALE' and k else k])
            elif op == 'SCALE' and k: n.inputs['Scale'].default_value = v
            else: n.inputs[k].default_value = v
        return n.outputs[1] if op in ('LENGTH', 'DOT_PRODUCT') else n.outputs[0]
    def mt(op, *a):
        n = N.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate(a):
            if isinstance(v, bpy.types.NodeSocket): L.new(v, n.inputs[k])
            else: n.inputs[k].default_value = v
        return n.outputs[0]
    cam = N.new('GeometryNodeObjectInfo'); cam.transform_space = 'RELATIVE'; L.new(i.outputs['Camera'], cam.inputs['Object']); C0 = cam.outputs['Location']
    t = N.new('GeometryNodeInputSceneTime').outputs['Seconds']; p = N.new('GeometryNodeInputPosition').outputs[0]; r = N.new('GeometryNodeInputNamedAttribute'); r.data_type = 'FLOAT_VECTOR'; r.inputs['Name'].default_value = 'own'; own = next(x for x in r.outputs if x.enabled and x.name == 'Attribute')
    s = N.new('ShaderNodeSeparateXYZ'); L.new(own, s.inputs[0]); ti = mt('ADD', t, 40.)
    drop = vm('MULTIPLY', i.outputs['Wind'], N.new('ShaderNodeCombineXYZ').outputs[0]); c = drop.node.inputs[1].links[0].from_node; sp = mt('MULTIPLY', ti, mt('ADD', .7, mt('MULTIPLY', s.outputs[0], .6)))
    for k in range(3): L.new(sp, c.inputs[k])
    sw = N.new('ShaderNodeCombineXYZ'); L.new(mt('MULTIPLY', mt('SINE', mt('ADD', mt('MULTIPLY', ti, 1.3), mt('MULTIPLY', s.outputs[1], 40.))), .22), sw.inputs[0]); L.new(mt('MULTIPLY', mt('SINE', mt('ADD', mt('MULTIPLY', ti, 1.05), mt('MULTIPLY', s.outputs[2], 40.))), .22), sw.inputs[1])
    box = i.outputs['Box']; q = vm('DIVIDE', vm('SUBTRACT', vm('ADD', vm('ADD', vm('MULTIPLY', p, box), drop), sw.outputs[0]), vm('SCALE', C0, mt('SUBTRACT', 1, i.outputs['Follow']))), box); q = vm('SUBTRACT', vm('FRACTION', q), (.5, .5, .5)); at = vm('ADD', vm('MULTIPLY', q, box), C0)
    set_ = N.new('GeometryNodeSetPosition'); L.new(at, set_.inputs['Position'])
    a = N.new('ShaderNodeSeparateXYZ'); L.new(vm('ABSOLUTE', q), a.inputs[0]); edge = mt('MAXIMUM', mt('MAXIMUM', a.outputs[0], a.outputs[1]), a.outputs[2]); fade = N.new('ShaderNodeMapRange'); L.new(edge, fade.inputs[0]); fade.inputs[1].default_value = .5; fade.inputs[2].default_value = .4
    near = N.new('ShaderNodeMapRange'); eye = N.new('GeometryNodeObjectInfo'); eye.transform_space = 'RELATIVE'; L.new(i.outputs['Eye'], eye.inputs['Object']); L.new(mt('DIVIDE', vm('LENGTH', vm('SUBTRACT', at, eye.outputs['Location'])), i.outputs['Near']), near.inputs[0]); near.inputs[1].default_value = 1.0; near.inputs[2].default_value = 2.6
    ball = mt('MAXIMUM', mt('LESS_THAN', i.outputs['Ball'], .01), mt('LESS_THAN', vm('LENGTH', vm('SUBTRACT', at, C0)), i.outputs['Ball'])); store = N.new('GeometryNodeStoreNamedAttribute'); store.data_type = 'FLOAT'; L.new(i.outputs['Geometry'], store.inputs['Geometry']); L.new(store.outputs[0], set_.inputs['Geometry']); store.inputs['Name'].default_value = 'sz'; mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; L.new(mt('MULTIPLY', mt('MULTIPLY', mt('MULTIPLY', mt('MULTIPLY', fade.outputs[0], ball), near.outputs[0]), i.outputs['Size']), mt('ADD', .5, s.outputs[1])), mx.inputs[0]); mx.inputs[1].default_value = 1e-5; L.new(mx.outputs[0], store.inputs['Value'])  # never quite nothing, and always the same flakes, or they smear from one frame to the next
    fl = N.new('GeometryNodeObjectInfo'); fl.inputs['As Instance'].default_value = True; L.new(i.outputs['Flake'], fl.inputs['Object']); rd = N.new('GeometryNodeInputNamedAttribute'); rd.data_type = 'FLOAT'; rd.inputs['Name'].default_value = 'sz'
    io = N.new('GeometryNodeInstanceOnPoints'); L.new(set_.outputs[0], io.inputs['Points']); L.new(fl.outputs['Geometry'], io.inputs['Instance']); L.new(next(x for x in rd.outputs if x.enabled and x.name == 'Attribute'), io.inputs['Scale']); L.new(io.outputs[0], o.inputs[0]); return g
def flake():
    ob = bpy.data.objects.get('Snowflake')
    if ob: return ob
    import bmesh
    me = bpy.data.meshes.new('Snowflake'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1.5); b.to_mesh(me); b.free(); m = bpy.data.materials.new('Snowflake'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear()
    d = nt.add('ShaderNodeBsdfDiffuse', {'Color': (.85, .9, 1, 1)}); e = nt.add('ShaderNodeEmission', {'Color': (.5, .62, .85, 1), 'Strength': .05}); a = nt.add('ShaderNodeAddShader', {0: d.outputs[0], 1: e.outputs[0]}); f = nt.add('ShaderNodeLayerWeight', {'Blend': .5}).outputs['Facing']; finish(nt, a.outputs[0], nt.m('MULTIPLY', nt.ss(f, .92, .18), .85)); me.shade_smooth(); me.materials.append(m); ob = bpy.data.objects.new('Snowflake', me); return ob
def snowfall(s, n=9000, box=(26, 26, 13), wind=(.55, .25, -1.25), size=.009, seed=1, about=None, ball=0., near=1., follow=0.):
    """`follow`: how much of the camera's own movement the flakes share, so that a fast camera does not draw them out into lines."""
    r = np.random.default_rng(seed); me = bpy.data.meshes.new(f'{s.name} snow'); me.vertices.add(n); me.vertices.foreach_set('co', r.random((n, 3)).astype(np.float32).ravel()); a = me.attributes.new('own', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', r.random((n, 3)).astype(np.float32).ravel())
    ob = bpy.data.objects.new(me.name, me); s.collection.objects.link(ob); md = ob.modifiers.new('Snowfall', 'NODES'); md.node_group = snow_group(); ids = {i.name: i.identifier for i in md.node_group.interface.items_tree if i.in_out == 'INPUT'}
    for k, v in dict(Camera=about or s.camera, Eye=s.camera, Near=near, Follow=follow, Ball=ball, Flake=flake(), Box=box, Wind=wind, Size=size).items(): getattr(md.properties.inputs, ids[k]).value = v
    ob.visible_shadow = False; return ob
def resize(ob, pts):
    """Lets the flakes grow or shrink: [(frame, size)]."""
    md = ob.modifiers['Snowfall']; q = getattr(md.properties.inputs, next(i.identifier for i in md.node_group.interface.items_tree if i.in_out == 'INPUT' and i.name == 'Size'))
    for f, v in pts: q.value = v; q.keyframe_insert('value', frame=f)
