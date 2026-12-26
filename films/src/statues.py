"""The seven statues of the Forsaken in their vial rooms: turning to gold in one film, crumbling in the other.
A room is the game's own (work/rooms/<name>.glb, with an empty called `statue` where he stands) when there is one, and until
then a niche in the same light."""
from kit import *
import room as R, rooms as G
ROOMS = [('banquet', (1, .62, .26)), ('skulls', (.95, .45, .22)), ('goya', (.85, .55, .36)), ('palms', (.45, .85, .50)), ('library', (1, .56, .24)), ('sandpit', (.55, .70, 1)), ('pool', (.30, .70, .95))]
GOLD = [(f'01 gold {i + 1} {n}', i * 5., i * 5. + 5) for i, (n, _) in enumerate(ROOMS)]
VIEWS = [((2.1, -5.4, 1.2), (.1, 0, 1.9), (1.4, -4.2, 1.6), (0, 0, 2.2), 30), ((3.0, -1.4, .7), (0, 0, 1.9), (2.6, -1.9, .9), (0, 0, 2.3), 22), ((1.2, -3.4, 3.4), (0, 0, 2.6), (.5, -2.4, 3.2), (0, 0, 3.0), 34), ((4.6, -4.4, 1.7), (0, 0, 1.7), (3.4, -4.6, 2.0), (0, 0, 2.0), 30), ((-1.0, -6.4, 2.0), (0, 0, 1.8), (-.6, -4.6, 2.2), (0, 0, 2.2), 32), ((3.0, -3.0, .5), (0, 0, 2.2), (2.1, -2.7, .6), (0, 0, 2.7), 24), ((-2.2, -8.4, 1.1), (0, 0, 3.7), (-1.5, -7.2, 1.1), (0, 0, 4.4), 19)]
def marble(seconds=3.4):
    """Old stone that becomes gold as a bright line runs over it, from the hands. The object's `turns`: the second it begins."""
    m = bpy.data.materials.get('Statue')
    if m: return m
    m = bpy.data.materials.new('Statue'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); p = nt.attr('rest').outputs['Vector']; n = nt.noise(p, 5, 7, .65); fine = nt.noise(p, 60, 4, .6); t = nt.m('DIVIDE', nt.m('SUBTRACT', nt.attr('time', 'VIEW_LAYER').outputs['Fac'], nt.attr('turns', 'OBJECT').outputs['Fac']), seconds); d = nt.m('SUBTRACT', nt.m('ADD', nt.m('SUBTRACT', nt.m('MULTIPLY', t, 1.25), .1), nt.m('MULTIPLY', nt.m('SUBTRACT', n, .5), .18)), nt.attr('burn').outputs['Fac']); k = nt.ss(d, 0, .03); line = nt.m('MULTIPLY', nt.ss(d, -.02, .01), nt.ss(d, .10, .015)); star = nt.m('MULTIPLY', nt.ss(nt.noise(p, 150, 2, .5), .66, .74), nt.m('MULTIPLY', nt.ss(d, 0, .05), nt.ss(d, .5, .1)))
    c = nt.mix(nt.m('MULTIPLY', n, 1.), (.050, .046, .044), (.21, .19, .175)); s = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .82}); g = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(nt.ss(n, .35, .6), (.42, .20, .035), (1., .62, .17)), 'Metallic': 1., 'Roughness': nt.m('ADD', .13, nt.m('MULTIPLY', n, .22))}); h = nt.m('ADD', nt.m('MULTIPLY', n, .010), nt.m('MULTIPLY', fine, .0022)); bump(nt, s, h); bump(nt, g, nt.m('MULTIPLY', h, .35)); mx = nt.add('ShaderNodeMixShader', {0: k, 1: s.outputs[0], 2: g.outputs[0]}); e = nt.add('ShaderNodeEmission', {'Color': nt.mix(star, (1, .52, .12), (1, .85, .55)), 'Strength': nt.m('ADD', nt.m('MULTIPLY', line, 4.5), nt.m('MULTIPLY', star, 8))}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeAddShader', {0: mx.outputs[0], 1: e.outputs[0]}).outputs[0]); return m
_mesh = {}
POINT = np.array([-.0467, -.882, 1.2587])   # the end of the finger he points with, on the figure of 2 m
def carved(kind='pointing', fine=True):
    """He himself in stone: the closed figure that points (work/pointing-full.npz), or the pool's, 7 m tall with both arms out.
    The pointing one is on its own scale of 2 m; `fine` False gives a tenth of the triangles, for the film where he crumbles."""
    k = (kind, fine)
    if k in _mesh: return _mesh[k]
    if kind == 'pool':
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{where.WORK}/statue-pool.glb'); new = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update(); f = Flat(next(o for o in new if o.name.startswith('statue') and 'far' not in o.name)); tips = [np.array(o.matrix_world.translation) for o in new if o.name.startswith('hand')]
        for o in new: bpy.data.objects.remove(o)
        P, F = f.P, f.F; d = np.min([np.linalg.norm(P - q, axis=1) for q in tips], axis=0) / 5.6
    else:
        z = np.load(f'{where.WORK}/pointing-full.npz'); P = z['v'][:, [0, 2, 1]] * [1, -1, 1]; F = z['f']; d = np.linalg.norm(P - POINT, axis=1) / 1.75
        if not fine:
            small = f'{where.WORK}/pointing-small.npz'
            if not os.path.exists(small):
                me = build('Small', P, F); o = bpy.data.objects.new('Small', me); s = bpy.data.scenes.new('Cutting'); s.collection.objects.link(o); m = o.modifiers.new('Fewer', 'DECIMATE'); m.ratio = .12; was = bpy.context.window.scene; bpy.context.window.scene = s; bpy.context.view_layer.update(); x = Flat(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); np.savez(small, v=x.P, f=x.F); bpy.context.window.scene = was; bpy.data.scenes.remove(s); bpy.data.objects.remove(o)
            z = np.load(small); P, F = z['v'], z['f']; d = np.linalg.norm(P - POINT, axis=1) / 1.75
    me = build(f'Statue {kind}', P, F, mats=[marble()], points={'burn': np.clip(d, 0, 1), 'rest': P / (3.5 if kind == 'pool' else 1)}, smooth=True); _mesh[k] = me; return me
def place(s, i, light=1., fine=True, steady=None):
    """The room itself, its lights, and the statue in its place. Returns the scene's own things and the statue."""
    n, col = ROOMS[i]; s.collection.children.link(G.room(n)); c = bpy.data.collections.new(f'{s.name} place'); s.collection.children.link(c); d = G.about(n); q = d['statue']; big = 1. if n == 'pool' else 1.6; o = bpy.data.objects.new('Statue', carved('pool' if n == 'pool' else 'pointing', fine)); o.location = G.at3(q); o.rotation_euler = (0, 0, q['ry']); o.scale = (big,) * 3; c.objects.link(o); o['turns'] = 1e6; M = Matrix.LocRotScale(o.location, o.rotation_euler, o.scale); o['at'] = list(o.location); s['room'] = 1.; W = lambda p: tuple(M.to_translation() + M.to_quaternion() @ Vector(p))
    k = 5. if n == 'pool' else 1.; spot(c, W((-3.0, -3.2, 4.6)), W((0, 0, 2 * (2. if n == 'pool' else 1))), col, 46 * light * k, .5, .8, .35, 'Key'); spot(c, W((2.6, 1.2, 4.0)), W((0, 0, 2.4)), (.50, .62, 1), 40 * light * k, .55, .8, .4, 'Edge'); return c, o, W
def gold(name, a, b, i):
    s = film_scene(name, a, b, fog=0, snow=0, sky=0., exposure=.55, look='AgX - Medium High Contrast'); c, o, W = place(s, i); o['turns'] = a + .5; e0, t0, e1, t1, ln = VIEWS[i]; shoot(s, name, [(a, W(e0), W(t0)), (b, W(e1), W(t1))], ln, fstop=5.6, hand=.12); G.light(s, c, ROOMS[i][0], .4, .3); l = lamp(c, W((0, -1.6, 2.4)), (1, .62, .22), 1, .8, 'Light off the gold'); l.data.use_shadow = False; flicker(l, s, 5, [(a, 0), (a + 1, .1), (a + 2.4, 1.2), (a + 4, .8), (b, .7)], .12); import fire; r = np.random.default_rng(i); n = 240; q = r.uniform(0, 6.283, n); h = r.uniform(0, 3.6, n); fire.puffs('Gold dust', c, s.camera, 'spark', np.c_[np.cos(q) * r.uniform(.3, 1.2, n), np.sin(q) * r.uniform(.3, .9, n), h] + np.array(o.location), a + 1. + r.uniform(0, 1.5, n), 1e6, r.uniform(1.5, 3, n), np.c_[np.zeros((n, 2)), r.uniform(.2, .8, n)], (.022, .006), heat=.55, swirl=.3, seed=i); return s
def crumble(name, a, b, i, at):
    """He cracks from the crown down, falls in on himself and is dust."""
    s = film_scene(name, a, b, fog=0, snow=0, sky=0., exposure=.45, look='AgX - Medium High Contrast'); c, o, W = place(s, i, .9, False); H = 7. if ROOMS[i][0] == 'pool' else 3.6; e0, t0, e1, t1, ln = VIEWS[i]; shoot(s, name, [(a, W(e1), W(t1)), (b, W(e0), W(t0))], ln, hand=.3, shake=[(at - .3, .8, 1.5)]); bpy.context.window.scene = s; bpy.context.view_layer.update(); f = Flat(o); T = Vector(o.location); zf = T.z; bpy.data.objects.remove(o)
    def plan(m, r): h = (m[:, 2] - zf) / H; return at + .85 * (1 - h) ** 1.3 + r.uniform(0, .22, len(m)), np.c_[(m[:, :2] - np.array(T)[:2]) * r.uniform(.2, 1.3, (len(m), 1)), r.uniform(-.4, .9, len(m))]
    ob = shatter('Crumbling', f, c, plan, .13, 9, .02, i, lambda x, y: np.where(np.hypot(x - T.x, y - T.y) < 1.0, zf, zf - (.45 if H < 5 else .9))); ob['turns'] = 1e6; Q = f.P[f.F[::max(1, len(f.F) // 420)]][:, 0]; import fire; r = np.random.default_rng(i); n = len(Q); h = (Q[:, 2] - zf) / H; t = at + .85 * (1 - h) ** 1.3 + r.uniform(0, .5, n); fire.puffs('Dust', c, s.camera, 'dust', Q, t, t + .4, r.uniform(1.6, 3.4, n), np.c_[r.normal(0, .7, (n, 2)), r.uniform(-1.6, .5, n)], (.25, r.uniform(1., 2.1, n)), heat=0., phase=0., seed=i)
    G.light(s, c, ROOMS[i][0], .4, .3, steady=[(0, 1), (at, 1), (at + .1, .45), (at + .5, .9), (at + 1.2, .5), (999, .4)]); return s
