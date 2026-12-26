"""The round starting room (the game's measurements: 11 m to the wall, 9 m to the top of the dome, seven plinths 1.1 m tall
on a ring of 4.2 m, a sunken disc of 2 m) and the seven vials that stand in it."""
from kit import *
import json
RING, BOWL, DEEP, TALL, WALL, TOP = 4.2, 2.0, .55, 1.1, 11., 9.
AT = [(RING * math.cos(i * 2 * math.pi / 7 + math.pi / 2), RING * math.sin(i * 2 * math.pi / 7 + math.pi / 2)) for i in range(7)]
def surface(name, colour, rough=.6, metal=0., tex=None, size=2., coat=0., rise=1.):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; c = (*colour, 1); r = rough; b = nt.add('ShaderNodeBsdfPrincipled', {'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': .15})
    if tex:
        uv = nt.add('ShaderNodeVectorMath', {0: p, 1: (1 / size,) * 3}, operation='MULTIPLY').outputs[0]
        def im(k): big = f'{where.WORK}/hi/t/{tex}_{k}_2k.jpg'; n = nt.add('ShaderNodeTexImage', {0: uv}, projection='BOX', projection_blend=.25); n.image = bpy.data.images.load(big if os.path.exists(big) else f'{where.TEX}/{tex}_{k}.webp', check_existing=True); n.image.colorspace_settings.name = 'sRGB' if k == 'diff' else 'Non-Color'; return n.outputs[0]
        d = im('diff'); c = nt.mix(1, d, c, 'MULTIPLY'); a = nt.add('ShaderNodeSeparateColor', {0: im('arm')}); r = nt.m('MULTIPLY', a.outputs[1], rough * 1.4, clamp=True); h = nt.add('ShaderNodeRGBToBW', {0: d}).outputs[0]
    else: h = nt.noise(p, 9, 6, .65)
    dirt = nt.noise(p, .7, 6, .62); c = nt.mix(1, c, nt.add('ShaderNodeCombineColor', {i: nt.m('ADD', .45, nt.m('MULTIPLY', dirt, 1.)) for i in range(3)}).outputs[0], 'MULTIPLY'); nt.put(b.inputs['Base Color'], c); nt.put(b.inputs['Roughness'], r); bump(nt, b, nt.m('MULTIPLY', h, .02 * rise)); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], b.outputs[0]); return m
def turned(name, prof, mat, c, at=(0, 0), n=160, smooth=True):
    P = np.array([[at[0] + r * math.cos(a), at[1] + r * math.sin(a), z] for r, z in prof for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]); k = len(prof); I = np.arange(k * n).reshape(k, n); J = np.roll(I, -1, 1); F = np.concatenate([np.stack([I[:-1], J[:-1], J[1:]], -1).reshape(-1, 3), np.stack([I[:-1], J[1:], I[1:]], -1).reshape(-1, 3)]); me = build(name, P, F, mats=[mat], smooth=smooth); o = bpy.data.objects.new(name, me); c.objects.link(o)
    if smooth: m = o.modifiers.new('Edges', 'NODES') if False else None; me.set_sharp_from_angle(angle=.6)
    return o
def boxes(name, L, mat, c, bevel=.03):
    """L: [(middle, half sizes, turn about z)]"""
    P, F = [], []
    for i, (m, h, a) in enumerate(L):
        q = np.array([(x, y, z) for z in (-1, 1) for y in (-1, 1) for x in (-1, 1)], float) * h; ca, sa = math.cos(a), math.sin(a); P.append(np.c_[q[:, 0] * ca - q[:, 1] * sa + m[0], q[:, 0] * sa + q[:, 1] * ca + m[1], q[:, 2] + m[2]]); F += [[i * 8 + k for k in f] for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))]
    me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(P).tolist(), [], F); me.materials.append(mat); o = bpy.data.objects.new(name, me); c.objects.link(o)
    if bevel: b = o.modifiers.new('Edge', 'BEVEL'); b.width = bevel; b.segments = 2
    return o
def chamber(c):
    """A stand-in for the game's room, built to its measurements: black stone, bone-white ribs, a dome."""
    st = surface('Chamber stone', (.30, .27, .27), .75, tex=STONE, size=2.6); fl = surface('Chamber floor', (.34, .31, .31), .38, tex=FLOOR, size=2.4, coat=.25); rib = surface('Bone', (.30, .25, .19), .55)
    turned('Floor', [(0.001, -DEEP), (BOWL * .8, -DEEP), (BOWL * .93, -DEEP * .72), (BOWL, -.05), (BOWL + .05, .035), (BOWL + .34, .035), (BOWL + .38, 0), (WALL + .3, 0)], fl, c); n = 26; turned('Wall', [(WALL, 0), (WALL, 4.4)], st, c); turned('Dome', [(WALL - .1, 4.4)] + [((WALL - .1) * math.cos(a), 4.4 + (TOP - 4.4) * math.sin(a)) for a in np.linspace(0, math.pi / 2 - .002, n)[1:]], st, c)
    turned('Cornice', [(WALL, 4.1), (WALL - .30, 4.2), (WALL - .42, 4.45), (WALL - .42, 4.62), (WALL - .1, 4.8)], rib, c); R = []
    for i in range(14):
        a = i * 2 * math.pi / 14 + math.pi / 14; ca, sa = math.cos(a), math.sin(a); turned(f'Pillar {i}', [(.52, 0), (.52, .25), (.42, .34), (.30, .5), (.27, 2.2), (.30, 3.8), (.45, 3.95), (.52, 4.2)], rib, c, ((WALL - .5) * ca, (WALL - .5) * sa), 36)
        L = np.linspace(0, math.pi / 2 - .12, 40); p = np.array([[(WALL - .42) * math.cos(t) * ca, (WALL - .42) * math.cos(t) * sa, 4.4 + (TOP - 4.55) * math.sin(t)] for t in L]); side = np.array([-sa, ca, 0]); t_ = np.gradient(p, axis=0); t_ /= np.linalg.norm(t_, axis=1, keepdims=True); up = np.cross(side, t_); k = 10; g = np.linspace(0, 2 * math.pi, k, endpoint=False); w = .20 + .05 * np.sin(np.arange(40) * 1.57); Q = (p[:, None] + (np.cos(g)[None, :, None] * side + np.sin(g)[None, :, None] * up[:, None]) * w[:, None, None]).reshape(-1, 3); I = np.arange(40 * k).reshape(40, k); J = np.roll(I, -1, 1); c.objects.link(bpy.data.objects.new(f'Rib {i}', build(f'Rib {i}', Q, np.concatenate([np.stack([I[:-1], J[:-1], J[1:]], -1).reshape(-1, 3), np.stack([I[:-1], J[1:], I[1:]], -1).reshape(-1, 3)]), mats=[rib], smooth=True)))
    for i, (x, y) in enumerate(AT): turned(f'Plinth {i}', [(.46, 0), (.46, .10), (.36, .17), (.30, .25), (.28, .85), (.33, .95), (.36, 1.0), (.36, TALL), (.001, TALL)], fl, c, (x, y), 64)
def torches(c, s, k=1., n=7):
    import fire
    for i in range(n):
        a = i * 2 * math.pi / n + math.pi / 2 + math.pi / n; x, y = (WALL - 1.0) * math.cos(a), (WALL - 1.0) * math.sin(a); l = lamp(c, (x, y, 3.1), (1, .46, .16), 1, .12, 'Torch'); flicker(l, s, 17 * k, [(0, 1), (999, 1)], .13, i); turned(f'Bracket {i}', [(.02, 2.45), (.05, 2.5), (.10, 2.72), (.17, 2.80), (.15, 2.82), (.001, 2.7)], surface('Black iron', (.02, .02, .022), .4, 1.), c, (x, y), 24)
        fire.puffs(f'Torch fire {i}', c, s.camera, 'flame', [(x, y, 2.72)] * 3, 0, 1e6, 60., (0, 0, 0), ([.42, .34, .5], [.42, .34, .5]), heat=.8, seed=i)
def liquid():
    m = bpy.data.materials.get('Blood')
    if m: return m
    m = bpy.data.materials.new('Blood'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); f = nt.add('ShaderNodeLayerWeight', {'Blend': .35}).outputs['Facing']; b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(f, (.125, .0010, .0014), (.030, .0004, .0006)), 'Roughness': .07, 'IOR': 1.40, 'Specular IOR Level': .62, 'Coat Weight': .4, 'Coat Roughness': .03, 'Emission Color': (.6, .004, .003, 1), 'Emission Strength': .012}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], b.outputs[0]); return m
def glass():
    m = bpy.data.materials.get('Vial glass')
    if m: return m
    m = bpy.data.materials.new('Vial glass'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); f = nt.add('ShaderNodeFresnel', {'IOR': 1.5}).outputs[0]; g = nt.add('ShaderNodeBsdfGlossy', {'Color': (1, 1, 1, 1), 'Roughness': .03}); t = nt.add('ShaderNodeBsdfTransparent', {'Color': (.93, .96, .95, 1)}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeMixShader', {0: nt.m('ADD', nt.m('MULTIPLY', f, .9), .03, clamp=True), 1: t.outputs[0], 2: g.outputs[0]}).outputs[0]); m.surface_render_method = 'BLENDED'; return m
OUTER = [(.001, 0), (.085, 0), (.105, .02), (.118, .07), (.118, .24), (.098, .31), (.050, .36), (.040, .39), (.040, .45), (.056, .465), (.056, .485), (.040, .49)]
def vials(c, s, breaks=None):
    """The seven vials, each with its blood and a glow; `breaks`: the second they burst."""
    for i, (x, y) in enumerate(AT):
        g = turned(f'Vial {i}', OUTER, glass(), c, (x, y), 72); g.location.z = TALL + .005; stop = turned(f'Stopper {i}', [(.001, .43), (.038, .43), (.044, .50), (.062, .53), (.058, .58), (.03, .62), (.001, .63)], surface('Old gold', (.75, .48, .16), .28, 1.), c, (x, y), 40); stop.location.z = TALL + .005; q = turned(f'Blood {i}', [(.001, .012), (.080, .012), (.098, .03), (.110, .075), (.110, .225), (.092, .295), (.001, .295)], liquid(), c, (x, y), 64); q.location.z = TALL + .005; l = lamp(c, (x, y, TALL + .75), (1, .05, .03), 1, .1, 'Glow of a vial', 7); l.data.use_shadow = False; flicker(l, s, 1.2, [(0, .7), (37, .7), (46.5, 2.4), (breaks or 900, 3.5), ((breaks or 900) + .3, .5), (999, .5)], .3, i)
        if breaks:
            for o, big in ((g, .045), (stop, .5)):
                bpy.context.view_layer.update(); o.matrix_world = Matrix.Translation(o.location); t0 = breaks + i % 3 / 24
                def plan(m, rng, t0=t0): d = m - np.array([x, y, TALL + .2]); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), .05); return np.full(len(m), t0), d * rng.uniform(.8, 2.6, (len(m), 1)) + [0, 0, .8]
                shatter(o.name + ' breaks', Flat(o), c, plan, big, .04 if big < .1 else 9, .0025 if big < .1 else 0, i, lambda a, b: np.where(np.hypot(a - x, b - y) < .3, TALL, 0.)); bpy.data.objects.remove(o)
            q.hide_render = False; q.keyframe_insert('hide_render', frame=1); q.hide_render = True; q.keyframe_insert('hide_render', frame=fr(breaks + i % 3 / 24) + 1)
def pool(c, kind, begins, finest=None):
    """Baked liquid (blood.py), its first frame at `begins` seconds of the film; the finest bake there is, unless told."""
    import blood; n = finest or max(int(d.split('-')[1]) for d in os.listdir(f'{where.WORK}/blood') if d.startswith(kind + '-')); K = blood.KINDS[kind]; me = bpy.data.meshes.new(f'Blood {kind}'); me.materials.append(liquid()); o = bpy.data.objects.new(me.name, me); o.location = K['at']; c.objects.link(o); o['liquid'] = f'{kind}-{n}'; o['liquid_from'] = fr(begins); o['liquid_last'] = K['frames']; o['liquid_size'] = max(K['size']); return o
STONE, FLOOR = 'stone_brick_wall_001', 'concrete_wall_006'
def dusty(c, s): pass
