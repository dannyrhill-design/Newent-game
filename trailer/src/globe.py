"""The glass over the town, the stand it is on, and the dark room round it. One metre in the town is one metre here."""
from cast import *
MX, MZ = MIDDLE; LIFT = 92.; BALL = math.hypot(REACH, LIFT); TOP = LIFT + BALL  # the ball's middle is LIFT above the streets
def lathe(name, prof, n, mat, c):
    P = np.array([[r * math.cos(a), -r * math.sin(a), y] for r, y in prof for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]); k = len(prof); F = []
    for i in range(k - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; F.append((a, b, b + n, a + n))
    me = bpy.data.meshes.new(name); me.from_pydata(P.tolist(), [], F); me.materials.append(mat); me.shade_smooth(); ob = bpy.data.objects.new(name, me); ob.location = V(MX, 0, MZ); c.objects.link(ob); return ob
def simple(name, col, rough=.4, metal=0., tex=None, size=1., coat=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); cc = (*col, 1)
    if tex:
        uv = nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeTexCoord').outputs['Object'], 1: (1 / size,) * 3}, operation='MULTIPLY').outputs[0]; i = nt.add('ShaderNodeTexImage', {0: uv}, projection='BOX', projection_blend=.3); i.image = bpy.data.images.load(f'{where.TEX}/{tex}', check_existing=True); cc = nt.mix(1, i.outputs[0], cc, 'MULTIPLY')
    b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': cc, 'Roughness': rough, 'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': .2}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeMixShader', {0: scene_value(nt, 'room').outputs['Fac'], 1: nt.add('ShaderNodeBsdfTransparent').outputs[0], 2: b.outputs[0]}).outputs[0]); return m  # not there until the scene's `room` is 1
def glass_material():
    """Clear glass that is only there below the height in the object's own property `up`, with a burning edge while it grows."""
    m = bpy.data.materials.new('Globe glass'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); geo = nt.add('ShaderNodeNewGeometry'); z = nt.add('ShaderNodeSeparateXYZ', {0: geo.outputs['Position']}).outputs[2]; up = nt.attr('up', 'OBJECT').outputs['Fac']
    d = nt.m('SUBTRACT', nt.m('ADD', up, nt.m('MULTIPLY', nt.m('SUBTRACT', nt.noise(geo.outputs['Position'], .022, 3), .5), 15)), z); here = nt.ss(d, 0, 1.5); lw = nt.add('ShaderNodeLayerWeight', {'Blend': .5}).outputs['Facing']; rim = nt.m('POWER', lw, 3.2)
    lp = nt.add('ShaderNodeLightPath'); see = nt.m('MULTIPLY', nt.m('ADD', .035, nt.m('MULTIPLY', rim, .8)), nt.m('MULTIPLY', here, lp.outputs['Is Camera Ray'])); frost = nt.ss(nt.noise(geo.outputs['Position'], .012, 6, .65), .5, .75)
    gl = nt.add('ShaderNodeBsdfGlossy', {'Color': (.8, .9, 1, 1), 'Roughness': .06}); hz = nt.add('ShaderNodeEmission', {'Color': (.35, .55, .9, 1), 'Strength': nt.m('MULTIPLY', nt.m('ADD', nt.m('MULTIPLY', rim, .18), nt.m('MULTIPLY', nt.m('MULTIPLY', frost, rim), .22)), 1)}); body = nt.add('ShaderNodeAddShader', {0: gl.outputs[0], 1: hz.outputs[0]})
    base = nt.add('ShaderNodeMixShader', {0: see, 1: nt.add('ShaderNodeBsdfTransparent').outputs[0], 2: body.outputs[0]}); line = nt.m('MULTIPLY', nt.m('MULTIPLY', nt.ss(d, 0, .3), nt.ss(d, 1.1, .3)), 1.5); glow = nt.m('MULTIPLY', nt.m('MULTIPLY', nt.ss(d, 0, .4), nt.m('POWER', nt.ss(d, 46, 0), 3)), nt.m('ADD', .035, nt.m('MULTIPLY', nt.ss(nt.noise(geo.outputs['Position'], .07, 6, .7), .42, .72), .16)))  # a fine bright line, and below it a glow like frost that fades
    edge = nt.m('MULTIPLY', nt.m('ADD', line, glow), nt.attr('edge', 'OBJECT').outputs['Fac']); fire = nt.add('ShaderNodeEmission', {'Color': (.36, .66, 1, 1), 'Strength': edge}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeAddShader', {0: base.outputs[0], 1: fire.outputs[0]}).outputs[0]); m.surface_render_method = 'BLENDED'; return m
def ground_heights(n=360, r=REACH - 1.2):
    g = bpy.data.objects['Ground']; P = np.empty(len(g.data.vertices) * 3, np.float32); g.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); from scipy.spatial import cKDTree; T = cKDTree(P[:, :2]); a = np.linspace(0, 2 * math.pi, n, endpoint=False); return P[T.query(np.c_[MX + r * np.cos(a), -MZ - r * np.sin(a)])[1], 2]
def build(c):
    h = ground_heights(); n = len(h); wood = simple('Globe stand', (.62, .30, .15), .34, tex=WOOD, size=420, coat=.6); brass = simple('Brass', (.78, .55, .24), .28, 1.); s = REACH / 4.85
    # the earth the town stands on, cut off cleanly inside the glass
    a = np.linspace(0, 2 * math.pi, n, endpoint=False); r = REACH - .7; P = [(r * math.cos(t), -r * math.sin(t), y + .15) for t, y in zip(a, h)] + [(r * math.cos(t), -r * math.sin(t), -26.) for t in a]; me = bpy.data.meshes.new('Earth'); me.from_pydata(P, [], [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]); me.materials.append(simple('Snowy earth', (.32, .35, .42), .9)); e = bpy.data.objects.new('Earth', me); e.location = V(MX, 0, MZ); c.objects.link(e)
    prof = [(4.80, .2), (4.98, .12), (5.1, .02), (5.12, -.12), (5.02, -.2), (4.9, -.26), (4.92, -.5), (5.05, -.95), (5.35, -1.35), (5.75, -1.6), (5.9, -1.72), (5.92, -1.95), (5.8, -2.1), (5.95, -2.18), (5.95, -2.3)]; drop = -14.
    lathe('Globe stand', [(x * s, y * s + drop) for x, y in prof], 256, wood, c)
    t = lathe('Brass ring', [((4.97 + .07 * math.cos(q)) * s, (.17 + .07 * math.sin(q)) * s + drop) for q in np.linspace(0, 2 * math.pi, 13)], 256, brass, c)
    tb = lathe('Table', [(.01, -2.3 * s + drop), (4000, -2.3 * s + drop)], 128, simple('Table', (.30, .17, .10), .42, tex=WOOD, size=900, coat=.3), c)
    cur = bpy.data.curves.new('Plate words', 'FONT'); cur.body = 'NEWENT'; cur.font = bpy.data.fonts.load(FELL, check_existing=True); cur.align_x = 'CENTER'; cur.align_y = 'CENTER'; cur.size = 34; cur.extrude = 1.2; cur.bevel_depth = .35; cur.space_character = 1.25; w = bpy.data.objects.new('Plate words', cur); w.data.materials.append(brass); w.location = V(MX, -.75 * s + drop, MZ + 5.03 * s); w.rotation_euler = (math.radians(77), 0, 0); c.objects.link(w)
    # the glass
    q = np.linspace(math.acos(LIFT * -1. / BALL), 0, 90); prof = [(BALL * math.sin(x), LIFT + BALL * math.cos(x)) for x in q]; g = lathe('Glass', prof, 256, glass_material(), c); g['up'] = -30.; g['edge'] = 1.; g.visible_shadow = False
    lit = []  # the room: a warm lamp far off to one side, a cold window to the other, and faint shapes out of focus
    for nm, at, col, e, sz in (('Room lamp', (MX - 900, 900, MZ + 500), (1, .62, .32), 4.2e6, 260), ('Room window', (MX + 1300, 900, MZ - 900), (.45, .62, 1), 1.3e7, 420)):
        l = bpy.data.lights.new(nm, 'AREA'); l.energy = e; l.color = col; l.size = sz; o = bpy.data.objects.new(nm, l); o.location = V(*at); o.rotation_euler = (V(MX, 40, MZ) - V(*at)).to_track_quat('-Z', 'Y').to_euler(); c.objects.link(o); lit.append((l, e))
    r = np.random.default_rng(3)
    for k in range(34):
        warm = k % 3; col = ((1, .55, .2), (1, .3, .12), (.4, .6, 1))[warm]; m = simple(f'Far light {k}', col); m.node_tree.nodes.clear(); nt = NT(m.node_tree); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeEmission', {'Color': (*col, 1), 'Strength': nt.m('MULTIPLY', scene_value(nt, 'room').outputs['Fac'], float(r.uniform(.3, 1.6)))}).outputs[0]); a = r.uniform(-.75, .75); d = r.uniform(2600, 3400); me = bpy.data.meshes.new(f'Far light {k}'); import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=float(r.uniform(5, 12))); b.to_mesh(me); b.free(); me.materials.append(m); o = bpy.data.objects.new(me.name, me); o.location = V(MX + d * math.sin(a), r.uniform(100, 1300), MZ - d * math.cos(a)); c.objects.link(o); o.visible_shadow = False
    return g, lit
FELL = f'{where.FONTS}/IMFell.ttf'
WOOD = 'medieval_wood_diff.webp'
