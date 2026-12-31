"""The five films in which a puzzle's flowers come back to life, one for each lobby. Lengths and timing as in map/src/build/lobbies.js.

    node flowers.mjs ../work/flowers                      first, the flowers themselves
    python flowers.py OUT.blend [rose ...]                the scenes
    python flowers.py - PICTURE WIDTH SAMPLES rose@5.2    single pictures"""
from common import *
LENGTH = 8.5; TALL, VASE = .78, .22; KEEP = 2   # every second step of what flowers.mjs wrote
KINDS = dict(sunflower=((.02, .075, .5), (.25, .45, 1)), carnation=((.012, .23, .06), (.3, 1, .45)), rose=((.17, .018, .36), (.7, .3, 1)), tulip=((.55, .30, .012), (1, .8, .25)), daffodil=((.40, .15, .022), (1, .68, .3)))
MADE = {}
def once(name, fn):
    if name not in MADE: MADE[name] = fn()
    return MADE[name]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------------------------------------------------------------- materials
def wood():
    m, nt = material('Mahogany'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; w = nt.noise(scaled(nt, p, (1.2, 1.2, 1.2)), 3, 4); q = nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, (2.2, 34, 34)), 1: grey(nt, nt.m('MULTIPLY', w, 5))}).outputs[0]; g = nt.noise(q, 1., 7, .62); pores = nt.noise(scaled(nt, p, (45, 1500, 1500)), 1., 3, .7); c = nt.mix(nt.ss(g, .34, .68), (.036, .0085, .004), (.20, .058, .024)); c = nt.mix(nt.ss(pores, .58, .70), c, (.012, .004, .002))
    b = principled(nt, Base_Color=c, Roughness=nt.m('ADD', .30, nt.m('MULTIPLY', pores, .15)), Coat_Weight=.85, Coat_Roughness=nt.m('ADD', .05, nt.m('MULTIPLY', nt.noise(p, 28, 5, .7), .14))); bump(nt, b, nt.m('MULTIPLY', pores, .00016)); output(nt, b.outputs[0]); return m
def brass():
    m, nt = material('Brass'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; n = nt.noise(p, 22, 6, .68); q = nt.ss(n, .48, .74); b = principled(nt, Base_Color=nt.mix(q, (.80, .50, .19), (.27, .14, .045)), Metallic=1., Roughness=nt.m('ADD', .14, nt.m('MULTIPLY', n, .30))); bump(nt, b, nt.m('MULTIPLY', nt.noise(p, 480, 3), .00008)); output(nt, b.outputs[0]); return m
def china(kind, tint):
    """Old white porcelain under a crazed glaze, with bands of the lobby's colour and thin gold lines beside them."""
    m, nt = material(f'China {kind}'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; z = nt.add('ShaderNodeSeparateXYZ', {0: p}).outputs[2]; band = lambda at, half, e=.0004: nt.ss(nt.m('ABSOLUTE', nt.m('SUBTRACT', z, at)), half + e, half); most = lambda L: L[0] if len(L) == 1 else nt.m('MAXIMUM', L[0], most(L[1:])); B = ((.090, .0052), (.110, .0022), (.2145, .0034), (.0105, .0036)); blue = most([band(a, h) for a, h in B]); gold = most([band(a + s * (h + .0013), .00042, .0002) for a, h in B[:3] for s in (1, -1)])
    x = nt.add('ShaderNodeTexVoronoi', {'Vector': nt.add('ShaderNodeVectorMath', {0: p, 1: scaled(nt, nt.add('ShaderNodeTexNoise', {'Vector': p, 'Scale': 60.}).outputs[1], .006)}).outputs[0], 'Scale': 105.}, feature='DISTANCE_TO_EDGE').outputs[0]; craze = nt.m('MULTIPLY', nt.ss(x, .018, .004), nt.ss(nt.noise(p, 14, 3), .40, .62)); c = nt.mix(nt.noise(p, 9, 4), (.80, .77, .69), (.88, .86, .80)); c = nt.mix(nt.m('MULTIPLY', craze, .5), c, (.30, .20, .11)); c = nt.mix(blue, c, tuple(v * .8 + .004 for v in tint))
    b = principled(nt, Base_Color=c, Roughness=.22, Subsurface_Weight=nt.m('MULTIPLY', nt.m('SUBTRACT', 1, blue), .35), Subsurface_Scale=.004, Coat_Weight=1., Coat_Roughness=.025); g = principled(nt, Base_Color=(.86, .56, .19, 1), Metallic=1., Roughness=.2); output(nt, nt.add('ShaderNodeMixShader', {0: gold, 1: b.outputs[0], 2: g.outputs[0]}).outputs[0]); return m
def velvet(kind, tint):
    m, nt = material(f'Curtain {kind}'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; b = principled(nt, Base_Color=(*tint, 1)); pile(nt, b, p); b.inputs['Sheen Tint'].default_value = (*[min(1, v * 1.4 + .12) for v in tint], 1); output(nt, b.outputs[0]); return m
def floor():
    m, nt = material('Chevrons'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; s = nt.add('ShaderNodeSeparateXYZ', {0: p}); zig = nt.m('PINGPONG', nt.m('DIVIDE', s.outputs[0], .475), 1.); v = nt.m('FRACT', nt.m('ADD', nt.m('DIVIDE', s.outputs[1], .62), nt.m('MULTIPLY', zig, .55))); k = nt.ss(nt.m('ABSOLUTE', nt.m('SUBTRACT', v, .5)), .254, .246); vein = nt.ss(nt.m('ABSOLUTE', nt.m('SUBTRACT', nt.noise(p, 1.8, 5, .55), .5)), .012, 0.); c = nt.mix(k, nt.mix(nt.m('MULTIPLY', vein, .4), (.010, .008, .008), (.16, .13, .10)), nt.mix(nt.m('MULTIPLY', vein, .55), (.60, .54, .42), (.30, .24, .18)))
    b = principled(nt, Base_Color=c, Roughness=nt.m('ADD', .07, nt.m('MULTIPLY', nt.noise(p, 11, 6, .7), .22))); output(nt, b.outputs[0]); return m
def linen():
    m, nt = material('Lace'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; b = principled(nt, Base_Color=(.70, .64, .50, 1), Roughness=.85, Subsurface_Weight=.2, Subsurface_Scale=.002); bump(nt, b, nt.m('MULTIPLY', nt.noise(p, 2600, 2, .7), .0004)); output(nt, b.outputs[0]); return m
def glowing(name, col, k):
    m, nt = material(name); output(nt, nt.add('ShaderNodeEmission', {0: (*col, 1), 1: k}).outputs[0]); return m
def petals(steps):
    """Brown and papery while dead, then moist: light comes through, and every petal has its veins."""
    m, nt = material('Living petals'); life = nt.attr('life', 'OBJECT').outputs['Fac']; at = nt.m('MULTIPLY', life, steps - 1); col = nt.attr('c0').outputs['Color']
    for i in range(1, steps): col = nt.mix(nt.m('SUBTRACT', at, i - 1, clamp=True), col, nt.attr(f'c{i}').outputs['Color'])
    uv = nt.add('ShaderNodeUVMap', uv_map='UVMap').outputs[0]; rest = nt.attr('rest').outputs['Vector']; s = nt.add('ShaderNodeSeparateXYZ', {0: uv}); vx = nt.m('ADD', nt.m('MULTIPLY', s.outputs[0], 34), nt.m('MULTIPLY', nt.noise(scaled(nt, uv, (4, 5, 1)), 1., 3), 5.)); veins = nt.m('POWER', nt.m('ABSOLUTE', nt.m('SINE', vx)), 5.); cells = nt.add('ShaderNodeTexVoronoi', {'Vector': rest, 'Scale': 2300.}).outputs[0]; blot = nt.noise(rest, 190, 5, .65); crisp = nt.noise(rest, 620, 6, .72)
    k = nt.m('SUBTRACT', nt.m('ADD', .78, nt.m('MULTIPLY', blot, .42)), nt.m('MULTIPLY', veins, .13)); c = times_(nt, col, k); dry = nt.ss(life, .75, .25); c = nt.mix(nt.m('MULTIPLY', dry, nt.ss(crisp, .50, .68)), c, times_(nt, col, .35)); h = nt.m('ADD', nt.m('ADD', nt.m('MULTIPLY', veins, .00009), nt.m('MULTIPLY', cells, .00005)), nt.m('MULTIPLY', nt.m('MULTIPLY', dry, crisp), .0011))
    b = principled(nt, Base_Color=c, Roughness=nt.m('ADD', .44, nt.m('MULTIPLY', dry, .35)), Sheen_Weight=nt.m('MULTIPLY', nt.m('SUBTRACT', 1, dry), .25), Sheen_Roughness=.35, Coat_Weight=nt.m('MULTIPLY', nt.m('SUBTRACT', 1, dry), .10), Coat_Roughness=.3); bump(nt, b, h, 1.); tr = nt.add('ShaderNodeBsdfTranslucent', {'Color': nt.mix(.35, c, col), 'Normal': b.inputs['Normal'].links[0].from_socket}); output(nt, nt.add('ShaderNodeMixShader', {0: nt.m('SUBTRACT', .34, nt.m('MULTIPLY', dry, .2)), 1: b.outputs[0], 2: tr.outputs[0]}).outputs[0]); return m

# ---------------------------------------------------------------- things
def posy(kind, c, at):
    d = f'{WORK_}/flowers/{kind}'; import json; J = json.load(open(d + '.json')); n = J['points']; pick = range(0, J['steps'], KEEP); P = np.memmap(d + '-pos.bin', np.float32, 'r', shape=(J['steps'], n, 3)); C = np.memmap(d + '-col.bin', np.float32, 'r', shape=(J['steps'], n, 3)); f = np.fromfile(d + '-idx.bin', np.uint32).reshape(-1, 3); uv = np.fromfile(d + '-uv.bin', np.float32).reshape(-1, 2); turn = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1); steps = len(pick)
    o = surface(kind.title(), turn(P[0]), f, once('petals', lambda: petals(steps)), dict(rest=turn(P[-1])), coll=c); me = o.data; me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[f.ravel()].ravel())
    for i, k in enumerate(pick): me.color_attributes.new(f'c{i}', 'BYTE_COLOR', 'POINT').data.foreach_set('color', np.c_[np.clip(C[k], 0, 1), np.ones(n)].astype(np.float32).ravel())
    o.shape_key_add(name='0')
    for i, k in list(enumerate(pick))[1:]: o.shape_key_add(name=str(i), from_mix=False).points.foreach_set('co', turn(P[k]).ravel())
    K = me.shape_keys; K.use_relative = False
    for b in K.key_blocks: b.interpolation = 'KEY_CATMULL_ROM'
    fr = np.arange(1, int(T(LENGTH)) + 2); life = sm(1.2, 6.2, (fr - 1) / 24); fs = np.array([b.frame for b in K.key_blocks]); bake(K, fr, {'eval_time': np.interp(life * (steps - 1), np.arange(steps), fs)[:, None]}); o['life'] = 0.; bake(o, fr, {'["life"]': life[:, None]}); o.location = at; return o
def table(c):
    W, B = once('wood', wood), once('brass', brass); s = .92; h = TALL; leg = s / 2 - .09; import bmesh
    def box(x, y, z, a, b_, d, e=.004): me = bpy.data.meshes.new('Table'); q = bmesh.new(); bmesh.ops.create_cube(q, size=1); bmesh.ops.scale(q, vec=(a, b_, d), verts=q.verts); q.to_mesh(me); q.free(); me.materials.append(W); o = bpy.data.objects.new('Table', me); o.location = (x, y, z); m = o.modifiers.new('Edge', 'BEVEL'); m.width = e; m.segments = 4; c.objects.link(o)
    box(0, 0, h - .016, s, s, .032, .010); box(0, 0, h - .042, s - .035, s - .035, .022); box(0, 0, h - .06, s - .07, s - .07, .018)
    for x, y in ((0, 1), (0, -1), (1, 0), (-1, 0)): box(x * leg, y * leg, h - .13, .03 if x else 2 * leg, .03 if y else 2 * leg, .13)
    for e in (1, -1):
        for g in (1, -1): box(e * leg, g * leg, h - .13, .085, .085, .14); lathe('Leg', [(.022, .07), (.026, .12), (.041, .31), (.045, .40), (.036, .46), (.024, .475), (.043, .495), (.043, .51), (.024, .525), (.03, .56), (.043, .582)], W, c, (e * leg, g * leg, 0), 64); lathe('Foot', [(.012, 0), (.024, .008), (.026, .024), (.02, .04), (.024, .05), (.024, .07)], B, c, (e * leg, g * leg, 0), 48)
def lace(c):
    """A crocheted mat: every thread is a thread."""
    a = np.linspace(0, 2 * np.pi, 2400); L = [(.050 + .0016 * np.sin(a * 60), 0), (.066 + .006 * np.sin(a * 30), 0), (.066 - .006 * np.sin(a * 30), .0005), (.080 + .0010 * np.sin(a * 90), 0), (.0965 + .013 * np.abs(np.sin(a * 14)), 0), (.0965 + .013 * np.abs(np.cos(a * 14)), .0005), (.0905 + .006 * np.sin(a * 56), .0003), (.1130 + .0010 * np.sin(a * 120), 0), (.1240 + .009 * np.sin(a * 42), 0), (.1240 - .009 * np.sin(a * 42), .0005), (.1350 + .0010 * np.sin(a * 140), 0), (.137 + .026 * np.abs(np.sin(a * 14)) ** .8, 0), (.137 + .018 * np.abs(np.sin(a * 14)) ** .8, .0004), (.139 + .021 * np.abs(np.sin(a * 14)) ** 4 + .004 * np.sin(a * 112), .0002)]
    P = np.stack([np.stack([r * np.cos(a), r * np.sin(a), .0011 + z + .0003 * np.sin(a * 211 + i)], 1) for i, (r, z) in enumerate(L)]) + [0, 0, TALL]; strands('Lace', P, .00062, once('linen', linen), c)
def curtains(kind, tint, c):
    """Velvet from ceiling to floor all round, in deep uneven folds that gather towards the bottom."""
    from sdf_noise import noise
    h, H = 4.5, 4.7; m = velvet(kind, tint); nu, nv = 1500, 90
    for k in range(4):
        u = np.linspace(-h, h, nu); v = np.linspace(0, 1, nv); U, Z = np.meshgrid(u, v, indexing='ij'); q = np.stack([U.ravel() * .8, np.full(U.size, k * 9.), Z.ravel() * .5], 1).astype(np.float32); w = noise(q, 1.6, 3 + k, 3).reshape(U.shape) - .5; ph = 2 * np.pi * (U / .30 + 1.5 * w); d = .22 + .085 * np.sin(ph) + .030 * np.sin(2 * ph + 1.3 + 3 * w) + .02 * np.sin(ph * 3.1 + Z * 2) * (1 - Z); d += .05 * (1 - Z) ** 3 * np.sin(ph * .5 + 2); x = U + .035 * np.cos(ph); p = np.stack([x, h - d, Z * H], -1); R = [(1, 0, 0, 1), (0, -1, 1, 0), (-1, 0, 0, -1), (0, 1, -1, 0)][k]; X = p[..., 0] * R[0] + p[..., 1] * R[1]; Y = p[..., 0] * R[2] + p[..., 1] * R[3]
        i = np.arange(nu * nv).reshape(nu, nv); surface('Curtain', np.stack([X, Y, p[..., 2]], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), m, coll=c)
def motes(glow, c, seed):
    """Lights that rise round the flowers as they wake, and scatter when they are done."""
    r = np.random.default_rng(seed); fr = np.arange(1, int(T(LENGTH)) + 2); t = (fr - 1) / 24; rise = sm(.2, 1.6, t); burst = sm(6.4, 8.2, t); M = [glowing(f'Mote {i} {seed}', col, k) for i, (col, k) in enumerate(((glow, 3), ((1, .42, .07), 3.4), ((1, .72, .34), 4)))]; import bmesh; me = []
    for m in M: a = bpy.data.meshes.new('Mote'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=.0017); b.to_mesh(a); b.free(); a.materials.append(m); a.shade_smooth(); me.append(a)
    for i in range(380):
        x, y, z, w = r.random(4); f = (x + t * (.09 + .1 * z)); f0 = f % 1; a = y * 6.2832 + f0 * (3 + 4 * w) + t * .4; R = .05 + (.10 + .26 * z) * np.sin(np.pi * np.minimum(1, f0 * .8 + .08)) ** .8 + burst * (.25 + .9 * w); p = np.stack([np.cos(a) * R, np.sin(a) * R, TALL + VASE + .05 - .18 + f0 * (.75 + .5 * w) + burst * (z - .3) * .9], 1); size = rise * np.sin(np.pi * f0) * (w < rise * 1.02) * (1 - burst ** 2) * (.6 + .4 * np.sin(t * (3 + 5 * z) + x * 40)) * (.45 + 1.5 * z ** 3)
        o = bpy.data.objects.new('Mote', me[i % 3]); c.objects.link(o); bake(o, fr, {'location': p, 'scale': np.repeat(np.maximum(size, 0)[:, None], 3, 1)}); o.visible_shadow = False
def torch(x, y, c):
    B = once('brass', brass); lathe('Torch', [(.16, 0), (.165, .015), (.13, .035), (.05, .055), (.022, .09), (.018, .5), (.028, .53), (.018, .56), (.016, 1.4), (.03, 1.44), (.05, 1.47), (.13, 1.52), (.2, 1.6), (.205, 1.61), (.19, 1.605), (.12, 1.535)], B, c, (x, y, 0), 96); lathe('Flame bowl', [(.175, 1.585), (.15, 1.62), (.08, 1.65), (.002, 1.66)], once('bowl', lambda: glowing('Lamp bowl', (1, .52, .20), 14)), c, (x, y, 0), 64)

def lobby(kind):
    tint, glow = KINDS[kind]; s = film(kind, LENGTH, fog=0, snow=0, sky=0., exposure=.6, look='AgX - Punchy'); s['room'] = 1.; c = s.collection; curtains(kind, tint, c); q = 5.; surface('Floor', [(-q, -q, 0), (q, -q, 0), (q, q, 0), (-q, q, 0)], [(0, 1, 2, 3)], once('floor', floor), coll=c); table(c); lace(c)
    lathe('Vase', [(.0, .004), (.030, .004), (.036, 0), (.043, .004), (.04, .014), (.034, .022), (.04, .036), (.054, .062), (.062, .09), (.0605, .116), (.05, .142), (.036, .166), (.0285, .186), (.029, .202), (.036, .216), (.0385, .2195), (.0365, .2195), (.0275, .204), (.026, .187), (.034, .165), (.047, .14), (.055, .11), (.05, .07), (.03, .03), (0, .025)], china(kind, tint), c, (0, 0, 0), 256).location = (0, 0, TALL + .002)
    posy(kind, c, (0, 0, TALL + VASE)); motes(glow, c, list(KINDS).index(kind)); [torch(e * 1.55, 2.5, c) for e in (1, -1)]
    # the lamps go down while the flowers wake, and come up again
    t = lambda *p: [(T(a), b) for a, b in p]; dim = lambda o, e: key(o.data, 'energy', t((0, e), (1.4, e * .62), (5.6, e * .62), (6.8, e * 1.05), (8.5, e)))
    dim(k := area(c, (1.35, -1.05, 3.3), (0, 0, 1.05), (1, .87, .68), 62, .28, 'Key'), 62); k.visible_glossy = False   # else it burns a white patch into the polished table
    dim(area(c, (-1.9, 1.5, 2.5), (0, 0, 1.15), (.62, .76, 1), 26, .7, 'Rim'), 26); dim(area(c, (-1.6, -2.2, 1.7), (0, 0, 1.1), (1, .80, .62), 9, 1.4, 'Fill'), 9)
    for e in (1, -1): dim(k := lamp(c, (e * 1.55, 2.5, 1.95), (1, .60, .28), 2.4, .16, 'Torchlight'), 2.4 * 39.5); k.visible_glossy = False; dim(k := area(c, (e * 2.4, 1.2, 4.3), (e * 2.6, 4.3, 1.4), (1, .84, .66), 11, .8, 'On the curtain'), 11); k.visible_glossy = False
    b = lamp(c, (0, -.10, 1.42), glow, 1, .10, 'Out of the flowers'); f = np.arange(1, int(T(LENGTH)) + 2); x = (f - 1) / 24; bake(b.data, f, {'energy': (5.5 * sm(.2, 1.6, x) * (1 - .85 * sm(6.4, 8.2, x)) + 26 * np.exp(-((x - 6.25) / .42) ** 2))[:, None]})
    up = dict(sunflower=.05, tulip=.02).get(kind, 0.); camera(s, f'{kind} camera', [(T(0), (.58, 1.62 + up, 1.95), (0, 1.05 + up, 0)), (T(2.5), (.36, 1.42 + up, 1.22), (0, 1.07 + up, 0)), (T(6.3), (-.22, 1.32 + up, 1.12), (0, 1.09 + up, 0)), (T(8.5), (-.40, 1.38 + up, 1.30), (0, 1.09 + up, 0))], 42, fstop=2.0, hand=.05); return s
if __name__ == '__main__': cli(lobby, list(KINDS))
