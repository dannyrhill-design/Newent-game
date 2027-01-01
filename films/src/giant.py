"""The Forsaken, 30 metres tall, on the film's clock: out of the pit, up, the roar, the fire, the throwing."""
from kit import *
import newent as N, fire
SIZE = 15.                                                      # his model is 2 m tall
EDGE = MID_Y = None
CLIMB, LOOK, ROAR, BURN, LAUGH, THROW, END = 108., 129., 140., 152., 169.5, 178., 290.
SPEED = dict(climb=10 / (LOOK - CLIMB), look=6 / (ROAR - LOOK), roar=6 / (BURN - ROAR), burn=6 / (LAUGH - BURN), laugh=.5, throw=.45)
edge = float(N.MID[1] - N.rim(np.array(-math.pi / 2)))         # where the ground ends in front of him
FROM = np.array([0., edge + .42 * SIZE]); STAND = FROM + [0, -SIZE]
grown = lambda t: 1 + .75 * ease((np.asarray(t, float) - 171.5) / 34)
FILE = 'forsaken.blend' if os.path.exists(f'{where.WORK}/forsaken.blend') else 'forsaken-rough.blend'
def strip(o, act, a, b, speed, loop=False, blend=0.):
    t = o.animation_data_create().nla_tracks.new(); t.name = act.name; x, y = act.frame_range; st = t.strips.new(act.name, 1, act)
    if act.slots: st.action_slot = act.slots[0]
    st.action_frame_start, st.action_frame_end = x, y; st.scale = 1 / speed; st.repeat = (b - a) * FPS * speed / (y - x) if loop else 1; st.frame_start = a * FPS + 1; st.frame_end = b * FPS + 1; st.extrapolation = 'NOTHING'; st.blend_type = 'REPLACE'; st.blend_in = blend * FPS; return st
def alight(m, rate=.45):
    """His own surface turns to fire as the front passes: `burn` runs 0 at the finger ends to 1 at the hem."""
    if m.get('alight'): return
    m['alight'] = 1; nt = NT(m.node_tree); b = next(x for x in nt.n if x.type == 'BSDF_PRINCIPLED'); t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; q = nt.add('ShaderNodeVectorMath', {0: nt.attr('rest').outputs['Vector'], 1: nt.add('ShaderNodeCombineXYZ', {2: nt.m('MULTIPLY', t, -rate * .5)}).outputs[0]}).outputs[0]
    n = nt.noise(q, 7., 7, .62); r = nt.m('ABSOLUTE', nt.m('SUBTRACT', nt.noise(q, 4.2, 5, .6), .5)); front = nt.m('ADD', nt.m('DIVIDE', nt.m('SUBTRACT', t, BURN + 1.5), LAUGH - BURN - 2.), nt.m('MULTIPLY', nt.m('SUBTRACT', n, .5), .16)); d = nt.m('SUBTRACT', front, nt.attr('burn').outputs['Fac']); on = nt.ss(d, 0, .05); line = nt.m('MULTIPLY', nt.ss(d, 0, .02), nt.ss(d, .12, .03)); hot = nt.m('ADD', nt.m('MULTIPLY', nt.ss(r, .10, 0), .9), nt.m('MULTIPLY', nt.ss(n, .46, .70), .55)); k = nt.m('MULTIPLY', on, nt.m('ADD', nt.m('ADD', hot, .05), nt.m('MULTIPLY', line, 1.6)))
    c, e, s = b.inputs['Base Color'], b.inputs['Emission Color'], b.inputs['Emission Strength']; old = lambda i: i.links[0].from_socket if i.links else (tuple(i.default_value) if i.type == 'RGBA' else i.default_value)
    glow = fire.scarlet(nt, k, nt.add('ShaderNodeVectorMath', {0: q, 1: (3., 3., 3.)}, operation='MULTIPLY').outputs[0]); was = nt.add('ShaderNodeEmission', {'Color': old(e), 'Strength': old(s)}); nt.put(c, nt.mix(nt.m('MULTIPLY', on, .93), old(c), (.010, .006, .005))); now = nt.add('ShaderNodeEmission', {'Color': glow, 'Strength': nt.m('MULTIPLY', k, 1.9)}); 
    for i in (e, s):
        for l in list(i.links): nt.l.remove(l)
    s.default_value = 0; out = next(x for x in nt.n if x.type == 'OUTPUT_MATERIAL'); src = out.inputs['Surface'].links[0].from_socket; g = nt.add('ShaderNodeGroup', node_tree=group_fog()); nt.put(g.inputs[0], nt.add('ShaderNodeAddShader', {0: src, 1: nt.add('ShaderNodeAddShader', {0: was.outputs[0], 1: now.outputs[0]}).outputs[0]}).outputs[0]); nt.put(out.inputs['Surface'], g.outputs[0])
_him = {}
def him():
    """The one figure that all the town's scenes share."""
    if _him: return _him
    with bpy.data.libraries.load(f'{where.WORK}/{FILE}') as (a, b): b.objects = list(a.objects); b.actions = list(a.actions)
    c = bpy.data.collections.new('The Forsaken'); acts = {x.name.split('.')[0]: x for x in b.actions}; arm = next(o for o in b.objects if o and o.type == 'ARMATURE'); body = [o for o in b.objects if o and o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)]
    for o in [arm] + body: c.objects.link(o)
    for m in {s.material for o in body for s in o.material_slots if s.material}: alight(m)
    arm.animation_data_clear(); arm.animation_data_create(); z = N._ground_grid(); arm.rotation_mode = 'XYZ'; arm.rotation_euler = (0, 0, 0); h0, h1 = float(z(0, edge - 1.5)[0]), float(z(*STAND)[0]); root = bpy.data.objects.new('Where he stands', None); c.objects.link(root); arm.parent = root; arm.matrix_parent_inverse.identity(); arm.location = (0, 0, 0); arm.scale = (1, 1, 1)
    f = np.arange(fr(CLIMB), fr(END) + 1); t = (f - 1) / FPS; w = (t >= LOOK - 1e-6)[:, None]; bake(root, f, {'location': np.c_[np.where(w, STAND, FROM), np.where(w[:, 0], h1, h0)], 'scale': np.repeat((SIZE * grown(t))[:, None], 3, 1)})
    for k in [k for x in curves(root) for k in x.keyframe_points]: k.interpolation = 'CONSTANT' if False else 'LINEAR'
    strip(arm, acts['climb'], CLIMB, LOOK, SPEED['climb']); strip(arm, acts['look'], LOOK, ROAR + 1.2, SPEED['look']); strip(arm, acts['roar'], ROAR, BURN + 1.4, SPEED['roar'], blend=1.2); strip(arm, acts['burn'], BURN, LAUGH + 1.4, SPEED['burn'], blend=1.4); strip(arm, acts['laugh'], LAUGH, THROW + 1.4, SPEED['laugh'], True, 1.4); strip(arm, acts['throw'], THROW, 206.4, SPEED['throw'], True, 1.4); strip(arm, acts['laugh'], 205., 215.4, SPEED['laugh'], True, 1.4); strip(arm, acts['throw'], 214., 226., SPEED['throw'], True, 1.4); strip(arm, acts['laugh'], 226., END, SPEED['laugh'], True)
    for o in [root] + body: # not there before he climbs
        o.hide_render = True; o.keyframe_insert('hide_render', frame=1); o.hide_render = False; o.keyframe_insert('hide_render', frame=fr(CLIMB))
    _him.update(c=c, arm=arm, body=body, root=root); return _him
def releases():
    """The seconds at which a hand lets go, and which hand."""
    out = []; L = 4 / SPEED['throw']
    for a, b in ((THROW, 205.5), (214., 226.)):
        t = a
        while t < b: out += [(t + .95 / SPEED['throw'], 'R'), (t + 2.95 / SPEED['throw'], 'L')]; t += L
    return [(t, h) for t, h in sorted(out) if t < 224]
def hand(t, side):
    """Where a hand is at a second of the film, in the world."""
    h = him(); s = bpy.context.scene; s.frame_set(fr(t)); bpy.context.view_layer.update(); a = h['arm'].evaluated_get(bpy.context.evaluated_depsgraph_get()); return np.array((a.matrix_world @ a.pose.bones[f'finger3-1.{side}'].head)[:])
def flames(s, c, n=900, seed=3):
    """Fire that stands off his body wherever the front has passed, for this scene's camera."""
    h = him(); rng = np.random.default_rng(seed)
    for o in h['body']:
        if 'teeth' in o.name or 'irons' in o.name: continue
        me = o.data; k = len(me.vertices); m = min(k, int(n * dict(mantle=.34, robe=.22, hands=.12).get(o.name.split()[-1].split('.')[0], .2))); i = np.sort(rng.choice(k, m, False)); B = np.empty(k, np.float32); me.attributes['burn'].data.foreach_get('value', B); q = o.copy(); q.data = me.copy(); q.data.materials.clear(); q.animation_data_clear(); q.name = 'Flames on ' + o.name
        import bmesh; b = bmesh.new(); b.from_mesh(q.data); b.verts.ensure_lookup_table(); keep = np.zeros(k, bool); keep[i] = True; bmesh.ops.delete(b, geom=[b.verts[j] for j in np.where(~keep)[0]], context='VERTS'); b.to_mesh(q.data); b.free(); B = B[i]; k = m
        on = BURN + 1.7 + B * (LAUGH - BURN - 2.) + rng.uniform(0, .6, k); size = rng.uniform(.05, .15, k) * np.where(rng.uniform(0, 1, k) < .12, 1.9, 1); at = dict(p_on=on, p_off=np.full(k, 1e6), p_life=rng.uniform(.8, 1.9, k), p_phase=rng.uniform(0, 1, k), p_from=size * .7, p_to=size * 1.35, p_seed=rng.uniform(0, 1, k), p_heat=np.full(k, .19))
        for a, v in at.items(): q.data.attributes.new(a, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
        q.data.attributes.new('p_rise', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.c_[np.zeros((k, 2)), rng.uniform(.03, .13, k)].astype(np.float32).ravel()); c.objects.link(q); q.visible_shadow = False; q.hide_render = False; fire.dress(q, s.camera, 'flame'); 
    for z, r, w, cn in ((1.35, .5, 1., 1000), (.7, .6, .8, 700)): l = lamp(c, (0, -.35, z), (1, .09, .06), 1, 2.5, 'His own light'); l.data.use_shadow = False; l.parent = h['root']; l.matrix_parent_inverse.identity(); flicker(l, s, cn, [(0, 0), (BURN + 2, 0), (BURN + 6, .25), (LAUGH, 1), (999, 1.6)], .15, z)
def into(s, c, burning=True):
    s.collection.children.link(him()['c'])
    if burning: flames(s, c)
