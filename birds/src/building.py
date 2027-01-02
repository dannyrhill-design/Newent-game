"""The building shaped like an eagle, from the game's own (map/src/build/eagle.js): eagle.glb and eagle.json, made by map/tools/export-eagle.html."""
import json, math
from village import *
from fx import *
from line import PARTS
_E = {}
def parts():
    if _E: return _E
    was = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PARTS}/eagle.glb'); new = [o for o in bpy.data.objects if o not in was]
    for o in new: [c.objects.unlink(o) for c in list(o.users_collection)]
    _E['blade'] = next(o for o in new if o.name.startswith('blade')); _E['rest'] = [o for o in new if o.type == 'MESH' and o is not _E['blade']]; pic = {o.name.split('.')[0]: next((n.image for m in o.data.materials for n in m.node_tree.nodes if n.type == 'TEX_IMAGE'), None) for o in new if o.type == 'MESH'}
    def mat(name, f): m, nt = material('Eagle ' + name); p = nt.add('ShaderNodeTexCoord').outputs['Object']; b = f(nt, p, nt.add('ShaderNodeUVMap').outputs[0]); finish(nt, b.outputs[0] if hasattr(b, 'outputs') else b); return m
    def P(nt, c, r, h=None, **k):
        b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': r}); [nt.put(b.inputs[n.replace('_', ' ')], v) for n, v in k.items()]
        if h is not None: bump(nt, b, h, .8)
        return b
    mul, tex = (lambda nt, a, b: nt.m('MULTIPLY', a, b)), (lambda nt, uv, i: nt.add('ShaderNodeTexImage', {0: uv}))
    def feather(nt, p, uv): t = tex(nt, uv, 0); t.image = pic['blade']; w = nt.add('ShaderNodeNewGeometry').outputs['Position']; n = nt.noise(w, 2.2, 5, .65); tint = nt.attr('tint', 'INSTANCER').outputs['Color']; c = nt.mix(1, nt.mix(1, t.outputs[0], tint, 'MULTIPLY'), (1.7, 1.7, 1.7), 'MULTIPLY'); g = nt.ss(n, .58, .74); c = nt.mix(mul(nt, g, .55), c, (.065, .13, .10)); return P(nt, c, nt.m('ADD', .28, mul(nt, n, .4)), nt.m('ADD', mul(nt, nt.add('ShaderNodeRGBToBW', {0: t.outputs[0]}).outputs[0], .012), mul(nt, nt.noise(w, 38, 4), .003)), Metallic=.45, Coat_Weight=.2)
    def stone(nt, p, uv): t = tex(nt, uv, 0); t.image = pic['stone']; n = nt.noise(p, 3, 6, .7); return P(nt, times_(nt, t.outputs[0], nt.m('ADD', .45, n)), .85, nt.m('ADD', mul(nt, n, .03), mul(nt, nt.noise(p, 40, 4), .004)))
    wood = lambda c: lambda nt, p, uv: P(nt, times_(nt, c, nt.m('ADD', .5, nt.noise(scaled(nt, p, (8, 8, 1.)), 1, 6))), .6, mul(nt, nt.noise(scaled(nt, p, (20, 20, 1.5)), 1, 5), .008))
    def lit(col, k):
        def f(nt, p, uv): b = P(nt, (.05, .03, .01, 1), .2); b.inputs['Emission Color'].default_value = (*col, 1); nt.put(b.inputs['Emission Strength'], nt.m('MULTIPLY', nt.m('ADD', .45, nt.noise(p, 1.3, 3)), nt.m('MULTIPLY', nt.attr('lit', 'VIEW_LAYER').outputs['Fac'], k))); return b
        return f
    M = dict(blade=mat('feathers', feather), oak=mat('oak', wood((.06, .035, .02, 1))), doors=mat('doors', wood((.11, .055, .025, 1))), stone=mat('stone', stone), horn=mat('horn', lambda nt, p, uv: P(nt, times_(nt, (.50, .30, .07, 1), nt.m('ADD', .55, nt.noise(p, 5, 5))), .3, mul(nt, nt.noise(p, 18, 5), .008), Metallic=.55)), claw=mat('claw', lambda nt, p, uv: P(nt, (.012, .010, .009, 1), .22, mul(nt, nt.noise(p, 12, 4), .01), Coat_Weight=.6)), pupil=mat('pupil', lambda nt, p, uv: P(nt, (.004, .003, .002, 1), .05)), eyes=mat('eyes', lit((1, .30, .03), 9.)), panes=mat('panes', lit((1, .52, .16), 10.)))
    for o in new:
        if o.type == 'MESH': [o.data.materials.__setitem__(i, M[o.name.split('.')[0]]) for i in range(len(o.data.materials))]
    q = _E['blade']; md = q.modifiers.new('Finer', 'SUBSURF'); md.levels = md.render_levels = 2; so = q.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = .012; return _E
def cloud(D):
    """Every feather's place, turn, size and colour as a mesh of points."""
    A = np.array(D['m']).reshape(-1, 4, 4).transpose(0, 2, 1); n = len(A); C3 = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]]); X = A[:, :3, :3]; sz = np.linalg.norm(X, axis=1); Q = X / sz[:, None]; Q = C3 @ Q @ C3.T; at_ = A[:, :3, 3] @ C3.T; return n, at_, Q, sz[:, [0, 2, 1]], np.array(D['c']).reshape(-1, 3)
def tinted_spread():
    g = bpy.data.node_groups.get('Feathers')
    if g: return g
    g = bpy.data.node_groups.new('Feathers', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface; I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); I.new_socket('Shape', in_out='INPUT', socket_type='NodeSocketObject'); I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); nt = NT(g); i, o = nt.add('NodeGroupInput'), nt.add('NodeGroupOutput')
    def named(n, t): q = nt.add('GeometryNodeInputNamedAttribute', data_type=t); q.inputs['Name'].default_value = n; return next(x for x in q.outputs if x.enabled and x.name == 'Attribute')
    ob = nt.add('GeometryNodeObjectInfo', {0: i.outputs['Shape'], 1: True}); p = nt.add('GeometryNodeMeshToPoints', {0: i.outputs[0]}); ins = nt.add('GeometryNodeInstanceOnPoints', {0: p.outputs[0], 'Instance': ob.outputs['Geometry'], 'Rotation': named('turn', 'QUATERNION'), 'Scale': named('size', 'FLOAT_VECTOR')}); nt.put(o.inputs[0], ins.outputs[0]); return g
def eagle(c, glow=1.):
    E_ = parts(); s = bpy.data.scenes[c.name[:-4]]; s['lit'] = float(glow); e = bpy.data.objects.new('Eagle', None); c.objects.link(e)
    for q in E_['rest']: k = bpy.data.objects.new(q.name, q.data); c.objects.link(k); k.parent = e; (k.visible_shadow.__class__)
    n, at_, Q, sz, col = cloud(json.load(open(f'{PARTS}/eagle.json'))); me = bpy.data.meshes.new('Feathers'); me.vertices.add(n); me.vertices.foreach_set('co', at_.astype(np.float32).ravel()); me.attributes.new('turn', 'QUATERNION', 'POINT').data.foreach_set('value', quats(Q).astype(np.float32).ravel()); me.attributes.new('size', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', sz.astype(np.float32).ravel()); me.attributes.new('tint', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel()); f = bpy.data.objects.new('Feathers', me); c.objects.link(f); f.parent = e; md = f.modifiers.new('Feathers', 'NODES'); md.node_group = tinted_spread(); getattr(md.properties.inputs, next(i for i in md.node_group.interface.items_tree if i.name == 'Shape').identifier).value = E_['blade']; return e
