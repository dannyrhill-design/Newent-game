"""The game's own rooms, brought into the films: work/rooms/<name>.glb with <name>.json beside it (metres, y up; in here
(x, -z, y)). Rooms share one copy of every picture and surface they have in common."""
from kit import *
import json
at3 = lambda q: (q['x'], -q['z'], q['y'])
def about(n): return json.load(open(f'{where.WORK}/rooms/{n}.json'))
base = lambda s: s.rsplit('.', 1)[0] if s[-4:-3] == '.' and s[-3:].isdigit() else s
def _share(images, mats):
    seen = {}
    for i in images:
        k = (base(i.name), tuple(i.size), i.packed_file.size if i.packed_file else 0); o = seen.setdefault(k, next((j for j in bpy.data.images if j not in images and (base(j.name), tuple(j.size), j.packed_file.size if j.packed_file else 0) == k), i))
        if o is not i: i.user_remap(o); bpy.data.images.remove(i)
    look = lambda m: (base(m.name), tuple(sorted(n.image.name for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)))
    old = {look(m): m for m in bpy.data.materials if m not in mats and m.node_tree and m.get('room')}
    for m in mats:
        o = old.get(look(m))
        if o: m.user_remap(o); bpy.data.materials.remove(m)
        else: m['room'] = 1; m.use_fake_user = False; dress(m)
def water(m):
    m.node_tree.nodes.clear(); nt = NT(m.node_tree); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; q = nt.add('ShaderNodeVectorMath', {0: p, 1: nt.add('ShaderNodeCombineXYZ', {0: nt.m('MULTIPLY', t, .10), 1: nt.m('MULTIPLY', t, .06), 2: nt.m('MULTIPLY', t, .35)}).outputs[0]}).outputs[0]; h = nt.m('ADD', nt.noise(q, 2.2, 3, .5), nt.m('MULTIPLY', nt.noise(q, 7., 3, .5), .3)); f = nt.add('ShaderNodeFresnel', {'IOR': 1.33}); g = nt.add('ShaderNodeBsdfGlossy', {'Color': (1, 1, 1, 1), 'Roughness': .02}); b = nt.add('ShaderNodeBump', {'Height': h, 'Strength': .6, 'Distance': .02}); nt.put(f.inputs['Normal'], b.outputs[0]); nt.put(g.inputs['Normal'], b.outputs[0]); under = nt.add('ShaderNodeBsdfTransparent', {'Color': (.50, .80, .80, 1)}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeMixShader', {0: f.outputs[0], 1: under.outputs[0], 2: g.outputs[0]}).outputs[0]); m.surface_render_method = 'BLENDED'
def dress(m):
    n = base(m.name)
    if n == 'water': return water(m)
    b = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if not b: return
    if n.startswith('lit:'):
        c, e = b.inputs['Base Color'], b.inputs['Emission Color']
        if c.links and not e.links: m.node_tree.links.new(c.links[0].from_socket, e)
        b.inputs['Emission Strength'].default_value = 5.
_got = {}
def room(n):
    """The room as a collection that several scenes can share."""
    if n in _got: return _got[n]
    o0, i0, m0 = set(bpy.data.objects), set(bpy.data.images), set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=f'{where.WORK}/rooms/{n}.glb'); c = bpy.data.collections.new(f'Room {n}')
    for o in [o for o in bpy.data.objects if o not in o0]:
        for k in list(o.users_collection): k.objects.unlink(o)
        c.objects.link(o)
    _share([i for i in bpy.data.images if i not in i0], [m for m in bpy.data.materials if m not in m0]); _got[n] = c; return c
def light(s, c, n, k=1., key_=1., flames=True, steady=None, out=1e6):
    """The room's lamps, its key light and its candle flames, for one scene. steady: [(second, share)] for all of it."""
    d = about(n); st = steady or [(0, 1), (999, 1)]
    for i, q in enumerate(d['lamps']): l = lamp(c, at3(q), tuple(q['colour']), 1, .15, f'Lamp of {n}'); flicker(l, s, q['power'] * k, st, .08, i)
    q = d.get('key')
    if q and key_: x = lambda v: (v[0], -v[2], v[1]); l = spot(c, x(q['from']), x(q['to']), tuple(q['colour']), 1, q['angle'], q['soft'], .4, 'Key of the room'); flicker(l, s, q['power'] * key_, st, .03)
    if flames and d['flames']:
        import fire; P = np.array([at3(f) for f in d['flames']]); z = np.array([f['size'] for f in d['flames']]) * .016; fire.puffs(f'Flames of {n}', c, s.camera, 'flame', P + np.c_[np.zeros((len(P), 2)), z * .4], 0, out, 60., (0, 0, 0), (z, z), heat=.8, seed=len(P))
    return d
def hub():
    """The start room, with its shallow disc taken out and a basin in its place that is deep enough for the blood."""
    import room as R; c = room('hub')
    if c.get('basin'): return c
    c['basin'] = 1; import bmesh
    for o in c.objects:
        if o.type != 'MESH' or base(o.name) not in ('black', 'stone', 'lit', 'inlay'): continue
        b = bmesh.new(); b.from_mesh(o.data); M = o.matrix_basis; gone = [f for f in b.faces if max((M @ v.co).z for v in f.verts) < .02 and all(math.hypot(*(M @ v.co)[:2]) < 2.03 for v in f.verts)]; bmesh.ops.delete(b, geom=gone, context='FACES'); b.to_mesh(o.data); b.free()
    R.turned('Basin', [(.001, -R.DEEP), (R.BOWL * .8, -R.DEEP), (R.BOWL * .93, -R.DEEP * .72), (R.BOWL, -.05), (R.BOWL + .06, .004)], R.surface('Chamber floor', (.10, .09, .09), .30, tex=R.FLOOR, size=2.4, coat=.25), c); return c
