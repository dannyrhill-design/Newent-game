"""The seven statues of the Forsaken in their vial rooms: turning to gold in one film, crumbling in the other.
A room is the game's own (work/rooms/<name>.glb, with an empty called `statue` where he stands) when there is one, and until
then a niche in the same light."""
from kit import *
import room as R
ROOMS = [('banquet', (1, .62, .26)), ('skulls', (.95, .45, .22)), ('goya', (.85, .55, .36)), ('palms', (.45, .85, .50)), ('library', (1, .56, .24)), ('sandpit', (.55, .70, 1)), ('pool', (.30, .70, .95))]
GOLD = [(f'01 gold {i + 1} {n}', i * 5., i * 5. + 5) for i, (n, _) in enumerate(ROOMS)]
VIEWS = [((2.1, -5.4, 1.2), (.1, 0, 1.9), (1.4, -4.2, 1.6), (0, 0, 2.2), 30), ((-3.4, -3.8, .7), (0, 0, 2.0), (-2.2, -3.4, .9), (0, 0, 2.6), 28), ((1.2, -3.4, 3.4), (0, 0, 2.6), (.5, -2.4, 3.2), (0, 0, 3.0), 34), ((4.6, -4.4, 1.7), (0, 0, 1.7), (3.4, -4.6, 2.0), (0, 0, 2.0), 30), ((-1.0, -6.4, 2.0), (0, 0, 1.8), (-.6, -4.6, 2.2), (0, 0, 2.2), 32), ((3.0, -3.0, .5), (0, 0, 2.2), (2.1, -2.7, .6), (0, 0, 2.7), 24), ((0, -8.2, 1.4), (0, 0, 2.0), (0, -5.2, 1.7), (0, 0, 2.3), 28)]
def marble(seconds=3.4):
    """Old stone that becomes gold as a bright line runs over it, from the hands. The object's `turns`: the second it begins."""
    m = bpy.data.materials.get('Statue')
    if m: return m
    m = bpy.data.materials.new('Statue'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); p = nt.attr('rest').outputs['Vector']; n = nt.noise(p, 5, 7, .65); fine = nt.noise(p, 60, 4, .6); t = nt.m('DIVIDE', nt.m('SUBTRACT', nt.attr('time', 'VIEW_LAYER').outputs['Fac'], nt.attr('turns', 'OBJECT').outputs['Fac']), seconds); d = nt.m('SUBTRACT', nt.m('ADD', nt.m('SUBTRACT', nt.m('MULTIPLY', t, 1.25), .1), nt.m('MULTIPLY', nt.m('SUBTRACT', n, .5), .18)), nt.attr('burn').outputs['Fac']); k = nt.ss(d, 0, .03); line = nt.m('MULTIPLY', nt.ss(d, -.02, .01), nt.ss(d, .10, .015)); star = nt.m('MULTIPLY', nt.ss(nt.noise(p, 150, 2, .5), .66, .74), nt.m('MULTIPLY', nt.ss(d, 0, .05), nt.ss(d, .5, .1)))
    c = nt.mix(nt.m('MULTIPLY', n, 1.), (.050, .046, .044), (.21, .19, .175)); s = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .82}); g = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(nt.ss(n, .35, .6), (.42, .20, .035), (1., .62, .17)), 'Metallic': 1., 'Roughness': nt.m('ADD', .13, nt.m('MULTIPLY', n, .22))}); h = nt.m('ADD', nt.m('MULTIPLY', n, .010), nt.m('MULTIPLY', fine, .0022)); bump(nt, s, h); bump(nt, g, nt.m('MULTIPLY', h, .35)); mx = nt.add('ShaderNodeMixShader', {0: k, 1: s.outputs[0], 2: g.outputs[0]}); e = nt.add('ShaderNodeEmission', {'Color': nt.mix(star, (1, .52, .12), (1, .85, .55)), 'Strength': nt.m('ADD', nt.m('MULTIPLY', line, 7), nt.m('MULTIPLY', star, 16))}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeAddShader', {0: mx.outputs[0], 1: e.outputs[0]}).outputs[0]); return m
_mesh = {}
def carved(act='idle', frame=40):
    """He himself, held still in one moment, as a mesh: work/statue.blend's when there is one."""
    if _mesh: return _mesh['me']
    import giant; f = f'{where.WORK}/{giant.FILE}'
    with bpy.data.libraries.load(f) as (a, b): b.objects = list(a.objects); b.actions = list(a.actions)
    arm = next(o for o in b.objects if o and o.type == 'ARMATURE'); body = [o for o in b.objects if o and o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)]; s = bpy.data.scenes.new('Carving'); [s.collection.objects.link(o) for o in [arm] + body]; arm.animation_data_clear(); arm.animation_data_create(); x = next(x for x in b.actions if x.name.split('.')[0] == act); arm.animation_data.action = x
    if x.slots: arm.animation_data.action_slot = x.slots[0]
    s.frame_set(frame); dg = s.view_layers[0].depsgraph; dg.update(); V_, F_, B_, Q_, n = [], [], [], [], 0
    for o in body:
        e = o.evaluated_get(dg).data; e.calc_loop_triangles(); P = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', P); T = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', T); w = np.array(o.matrix_world); P = P.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]; b_ = np.empty(len(P), np.float32); e.attributes['burn'].data.foreach_get('value', b_); q = np.empty(len(P) * 3, np.float32); e.attributes['rest'].data.foreach_get('vector', q); V_.append(P); F_.append(T.reshape(-1, 3) + n); B_.append(b_); Q_.append(q.reshape(-1, 3)); n += len(P)
    me = build('Statue', np.concatenate(V_) * 1.6, np.concatenate(F_), mats=[marble()], points={'burn': np.concatenate(B_), 'rest': np.concatenate(Q_)}, smooth=True); bpy.data.scenes.remove(s); _mesh['me'] = me; return me
def place(s, i, light=1.):
    c = bpy.data.collections.new(f'{s.name} place'); s.collection.children.link(c); n, col = ROOMS[i]; own = f'{where.WORK}/rooms/{n}.glb'; o = bpy.data.objects.new('Statue', carved()); c.objects.link(o); o['turns'] = 1e6
    if os.path.exists(own):
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=own); new = [q for q in bpy.data.objects if q not in old]; at = next((q for q in new if q.name.startswith('statue')), None)
        for q in new:
            for k in list(q.users_collection): k.objects.unlink(q)
            c.objects.link(q)
        if at: o.matrix_world = at.matrix_world.copy()
    else:
        st = R.surface('Chamber stone', (.30, .27, .27), .75, tex=R.STONE, size=2.6); fl = R.surface('Chamber floor', (.34, .31, .31), .38, tex=R.FLOOR, size=2.4, coat=.25); rib = R.surface('Bone', (.30, .25, .19), .55); R.boxes('Floor', [((0, 0, -.45), (12, 12, .1), 0)], fl, c, 0); R.boxes('Plinth', [((0, 0, -.18), (1.25, 1.1, .18), 0), ((0, 0, -.30), (1.45, 1.3, .08), 0)], fl, c); R.boxes('Back', [((0, 3.4, 3), (12, .3, 4), 0)], st, c, 0); L = []
        for x in (-7.2, -4.4, -2.0, 2.0, 4.4, 7.2): L += [((x, 2.8, 2.6), (.32, .32, 3.1), 0), ((x, 2.8, -.2), (.48, .48, .2), 0), ((x, 2.8, 5.3), (.5, .5, .16), 0)]
        R.boxes('Pillars', L, rib, c); R.boxes('Beam', [((0, 2.8, 5.75), (12, .55, .32), 0)], rib, c)
    spot(c, (-3.4, -3.2, 5.4), (0, 0, 2), col, 62 * light, .5, .8, .35, 'Key'); spot(c, (3.6, 1.9, 4.4), (0, 0, 2.4), (.50, .62, 1), 75 * light, .55, .8, .4, 'Edge'); spot(c, (2.8, -4.4, .5), (0, 0, 2), tuple(v * .8 + .2 for v in col), 12 * light, .6, .8, .8, 'Low'); return c, o
def gold(name, a, b, i):
    s = film_scene(name, a, b, fog=0, snow=0, sky=0., exposure=.55, look='AgX - Medium High Contrast'); c, o = place(s, i); o['turns'] = a + .5; e0, t0, e1, t1, ln = VIEWS[i]; shoot(s, name, [(a, e0, t0), (b, e1, t1)], ln, fstop=5.6, hand=.12); l = lamp(c, (0, -1.6, 2.4), (1, .62, .22), 1, .8, 'Light off the gold'); l.data.use_shadow = False; flicker(l, s, 9, [(a, 0), (a + 1, .1), (a + 2.4, 1.2), (a + 4, .8), (b, .7)], .12); import fire; r = np.random.default_rng(i); n = 240; q = r.uniform(0, 6.283, n); h = r.uniform(0, 3.6, n); fire.puffs('Gold dust', c, s.camera, 'spark', np.c_[np.cos(q) * r.uniform(.3, 1.2, n), np.sin(q) * r.uniform(.3, .9, n), h], a + 1. + r.uniform(0, 1.5, n), 1e6, r.uniform(1.5, 3, n), np.c_[np.zeros((n, 2)), r.uniform(.2, .8, n)], (.022, .006), heat=.55, swirl=.3, seed=i); return s
def crumble(name, a, b, i, at):
    """He cracks from the crown down, falls in on himself and is dust."""
    s = film_scene(name, a, b, fog=0, snow=0, sky=0., exposure=.45, look='AgX - Medium High Contrast'); c, o = place(s, i, .9); bpy.context.view_layer.update(); f = Flat(o); T = o.matrix_world.translation; zf = T.z; bpy.data.objects.remove(o)
    def plan(m, r): h = (m[:, 2] - zf) / 3.8; return at + .85 * (1 - h) ** 1.3 + r.uniform(0, .22, len(m)), np.c_[(m[:, :2] - np.array(T)[:2]) * r.uniform(.2, 1.3, (len(m), 1)), r.uniform(-.4, .9, len(m))]
    ob = shatter('Crumbling', f, c, plan, .13, 9, .02, i, lambda x, y: np.where(np.hypot(x - T.x, y - T.y) < 1.1, zf, zf - .36)); Q = f.P[f.F[::max(1, len(f.F) // 420)]][:, 0]; import fire; r = np.random.default_rng(i); n = len(Q); h = (Q[:, 2] - zf) / 3.8; t = at + .85 * (1 - h) ** 1.3 + r.uniform(0, .5, n); fire.puffs('Dust', c, s.camera, 'puff', Q, t, t + .4, r.uniform(1.6, 3.4, n), np.c_[r.normal(0, .7, (n, 2)), r.uniform(-1.6, .5, n)], (.25, r.uniform(1., 2.1, n)), heat=0., phase=0., seed=i); R.dusty(c, s)
    e0, t0, e1, t1, ln = VIEWS[i]; shoot(s, name, [(a, e1, t1), (b, e0, t0)], ln, hand=.3, shake=[(at - .3, .8, 1.5)]); return s
