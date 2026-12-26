"""Newent before there was a Newent: the valley, the huts, the fields, and everything lying about between them. All of it is worked out here; nothing is loaded.

Metres, z up, the green in the middle at 0, 0; the lane comes in from the south (-y) and the fields lie to the east."""
from kit import *
import weather
R0 = np.random.default_rng
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def value_noise(p, seed=0):
    """Smooth noise at points (n, 2 or 3), about -1 to 1."""
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * f * (f * (f * 6 - 15) + 10); d = p.shape[1]; out = 0
    for c in range(2 ** d):
        b = [(c >> k) & 1 for k in range(d)]; h = np.int64(seed * 7919 + 17)
        for k in range(d): h = (h ^ (i[:, k] + b[k])) * np.int64(0x9E3779B1 + 2 * k) & 0xFFFFFFFFFF; h ^= h >> 13
        h = (h * 0x5BD1E995) & 0xFFFFFFFF; h ^= h >> 15; w = 1.
        for k in range(d): w = w * (f[:, k] if b[k] else 1 - f[:, k])
        out = out + w * ((h & 0xFFFF) / 32767.5 - 1)
    return out
def fbm(p, octaves=4, seed=0, gain=.5): p = np.asarray(p, float); return sum(value_noise(p * 2 ** o + o * 13.7, seed + o) * gain ** o for o in range(octaves))

# ---------------------------------------------------------------- the lie of the land
LANE = np.array([(6, -140), (-4, -95), (3, -62), (-2, -38), (0, -20), (0, 0), (4, 22), (-3, 48), (8, 90), (-10, 150)], float)
def to_lane(x, y):
    """How far from the middle of the lane."""
    p = np.stack([x, y], -1).reshape(-1, 2); d = np.full(len(p), 1e9)
    for a, b in zip(LANE[:-1], LANE[1:]): t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); d = np.minimum(d, np.linalg.norm(p - a - t[:, None] * (b - a), axis=1))
    return d.reshape(np.shape(x))
def land(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float); s = np.shape(x); q = np.stack([x.ravel(), y.ravel()], 1); r = np.hypot(q[:, 0], q[:, 1]); t = q @ np.array([.92, -.39]) # across the valley
    h = sm(60, 700, np.abs(t)) * 52 * (1 + .5 * fbm(q / 340, 3, 5)) + sm(90, 1500, r) * 26 * fbm(q / 210, 4, 9) + 175 * np.exp(-(((q[:, 0] + 900) / 520) ** 2 + ((q[:, 1] - 1250) / 380) ** 2)) + sm(1200, 2600, r) * 70
    h += .9 * fbm(q / 38, 3, 2) * sm(20, 60, r) + .16 * fbm(q / 7, 3, 3); return h.reshape(s)
def ground(x, y):
    """Height, with the ruts and puddles near the houses: height, how muddy, how deep below its surroundings."""
    q = np.stack([np.ravel(x), np.ravel(y)], 1); d = to_lane(q[:, 0], q[:, 1]) + .8 * fbm(q / 5, 2, 4); r = np.hypot(q[:, 0], q[:, 1]); mud = np.maximum(sm(3.6, 1.8, d), sm(17, 11, r + 3 * fbm(q / 6, 3, 8))); rut = np.exp(-((np.abs(d) - .75) / .20) ** 2) * sm(9, 13, r); small = fbm(q / .55, 4, 6) * .030 + fbm(q / .16, 2, 7) * .010
    low = -.11 * rut * (1 + .5 * fbm(q / 2.2, 2, 12)) - .10 * mud * sm(.24, .56, fbm(q / 3.4, 3, 10)); flat = np.maximum(low, -.075); return (land(q[:, 0], q[:, 1]) + flat + small * (.5 + .9 * mud) * sm(-.082, -.055, low)).reshape(np.shape(x)), mud.reshape(np.shape(x)), low.reshape(np.shape(x))
at = lambda x, y: float(ground(np.array([x]), np.array([y]))[0][0])

# ---------------------------------------------------------------- shapes
def sweep(P, a, b=None, sides=8, sq=1., up=(0, 0, 1), caps=True, uvr=1.):
    """Lengths of wood: P (n, k, 3); a, b half widths (n, k) or a number; sq < 1 squares the section. Returns v, f, uv."""
    P = np.asarray(P, float); n, k = P.shape[:2]; a = np.broadcast_to(a, (n, k)).astype(float); b = a if b is None else np.broadcast_to(b, (n, k)).astype(float); t = np.gradient(P, axis=1); t /= np.linalg.norm(t, axis=2, keepdims=True) + 1e-9; up = np.broadcast_to(np.asarray(up, float), P.shape).copy(); bad = np.abs((t * up).sum(2)) > .97; up[bad] = (1, 0, 0); s = np.cross(t, up); s /= np.linalg.norm(s, axis=2, keepdims=True) + 1e-9; u = np.cross(s, t); th = np.arange(sides) / sides * 2 * np.pi + np.pi / sides; c, d = np.cos(th), np.sin(th); c, d = np.sign(c) * np.abs(c) ** sq, np.sign(d) * np.abs(d) ** sq
    v = P[:, :, None] + s[:, :, None] * (a[..., None] * c)[..., None] + u[:, :, None] * (b[..., None] * d)[..., None]; L = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); uv = np.stack([np.broadcast_to(np.arange(sides) / sides, (n, k, sides)) * uvr, np.broadcast_to(L[..., None], (n, k, sides))], -1)
    i = np.arange(n * k * sides).reshape(n, k, sides); A, B = i[:, :-1], i[:, 1:]; f = np.stack([A, np.roll(A, -1, 2), np.roll(B, -1, 2), B], -1).reshape(-1, 4); v = v.reshape(-1, 3); uv = uv.reshape(-1, 2)
    if caps:
        m = n * 2; ce = np.concatenate([P[:, 0], P[:, -1]]); j = len(v) + np.arange(m); e0, e1 = i[:, 0], i[:, -1]; f0 = np.stack([np.roll(e0, -1, 1), e0, np.repeat(j[:n, None], sides, 1), np.repeat(j[:n, None], sides, 1)], -1).reshape(-1, 4); f1 = np.stack([e1, np.roll(e1, -1, 1), np.repeat(j[n:, None], sides, 1), np.repeat(j[n:, None], sides, 1)], -1).reshape(-1, 4); v = np.vstack([v, ce]); uv = np.vstack([uv, np.zeros((m, 2))]); f = np.vstack([f, f0, f1])
    return v, f, uv
class Bag:
    """Gathers pieces that share a material into one mesh."""
    def __init__(s): s.p = {}
    def add(s, mat, v, f, uv=None, tone=None): s.p.setdefault(mat, []).append((v, f, np.zeros((len(v), 2)) if uv is None else uv, np.random.default_rng(len(s.p.get(mat, []))).random() if tone is None else tone))
    def wood(s, mat, pts, a, b=None, k=14, bend=.02, seed=0, **kw):
        """One piece from point to point, a little crooked."""
        p0 = np.asarray(pts, float); t = np.linspace(0, 1, k); T = np.linspace(0, 1, len(p0)); P = np.stack([np.interp(t, T, p0[:, i]) for i in range(3)], 1); r = R0(seed + int(abs(p0.sum()) * 1000) % 100000); L = np.linalg.norm(p0[-1] - p0[0]); w = bend * L * np.sin(np.pi * t)[:, None] * r.normal(size=3) * .5 + .004 * r.normal(size=(k, 3)); w[0] = w[-1] = 0; g = 1 + .10 * np.interp(t, np.linspace(0, 1, 5), r.normal(size=5)); s.add(mat, *sweep((P + w)[None], (a * g)[None], ((b or a) * g)[None], kw.pop('sides', 12), kw.pop('sq', 1.), **kw), tone=r.random())
    def plank(s, mat, a, b, w, t, seed=0, up=(0, 0, 1), **kw): s.wood(mat, [a, b], w / 2, t / 2, sq=.35, sides=16, bend=.006, seed=seed, up=up, **kw)
    def make(s, name, coll=None):
        o = []
        for mat, L in s.p.items():
            off = np.cumsum([0] + [len(q[0]) for q in L]); v = np.vstack([q[0] for q in L]); f = np.vstack([q[1] + k for q, k in zip(L, off)]); uv = np.vstack([q[2] for q in L]); tone = np.concatenate([np.full(len(q[0]), q[3]) for q in L]); q = mesh4(f'{name} {mat}', v, f, stuff(mat), uv, dict(tone=tone), coll); o.append(q)
        return o
def mesh4(name, v, f, mat, uv=None, points=(), coll=None, smooth=True):
    """Quads whose last corner may repeat (then it is a triangle)."""
    f = np.asarray(f); tri = f[:, 2] == f[:, 3] if f.shape[1] == 4 else np.ones(len(f), bool); n = np.where(tri, 3, 4); loops = np.concatenate([f[~tri].ravel(), f[tri][:, :3].ravel()]).astype(np.int32); n = np.r_[n[~tri], n[tri]]; me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops); me.polygons.add(len(n)); me.polygons.foreach_set('loop_start', np.r_[0, np.cumsum(n)[:-1]].astype(np.int32)); me.polygons.foreach_set('use_smooth', np.full(len(n), smooth)); me.update(calc_edges=True)
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uv, np.float32)[loops].ravel())
    for k, a in dict(points).items(): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(a, np.float32).ravel())
    if mat: me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    if coll: coll.objects.link(o)
    return o
def copies(name, src, xy, coll, scale=(.8, 1.2), seed=0, tilt=.08, z=None, yaw=None, sink=0.):
    """Many of one thing on the ground."""
    r = R0(seed); n = len(xy)
    if not n: return
    xy = np.asarray(xy, float); z = (ground(xy[:, 0], xy[:, 1])[0] if z is None else z) - sink; s = r.uniform(*scale, n); yaw = r.uniform(0, 6.283, n) if yaw is None else np.broadcast_to(yaw, n); a, b = r.normal(size=(2, n)) * tilt; c, d = np.cos(yaw), np.sin(yaw); o, l = np.zeros(n), np.ones(n); Rz = np.stack([np.stack([c, -d, o], 1), np.stack([d, c, o], 1), np.stack([o, o, l], 1)], 1); Rx = np.stack([np.stack([l, o, o], 1), np.stack([o, np.cos(a), -np.sin(a)], 1), np.stack([o, np.sin(a), np.cos(a)], 1)], 1); Ry = np.stack([np.stack([np.cos(b), o, np.sin(b)], 1), np.stack([o, l, o], 1), np.stack([-np.sin(b), o, np.cos(b)], 1)], 1); M = Ry @ Rx @ Rz
    me = bpy.data.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set('co', np.c_[xy, z].astype(np.float32).ravel()); me.attributes.new('turn', 'QUATERNION', 'POINT').data.foreach_set('value', quats(M).astype(np.float32).ravel()); me.attributes.new('size', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.repeat(s[:, None], 3, 1).astype(np.float32).ravel()); ob = bpy.data.objects.new(name, me); coll.objects.link(ob); md = ob.modifiers.new('Copies', 'NODES'); md.node_group = spread_group(); getattr(md.properties.inputs, next(i for i in md.node_group.interface.items_tree if i.name == 'Shape').identifier).value = src; return ob
def group_of(name, objs, coll, at, yaw=0., size=1.):
    """Another copy of something already made, sharing its shape."""
    e = bpy.data.objects.new(name, None); e.location = at; e.rotation_euler = (0, 0, yaw); e.scale = (size,) * 3; coll.objects.link(e); o = []
    for q in objs: c = bpy.data.objects.new(f'{name} {q.name}', q.data); coll.objects.link(c); c.parent = e; o.append(c)
    return e

# ---------------------------------------------------------------- what things are made of
MADE = {}
def dress(nt, col, rough, height=None, strength=.8, snow=True, spec=.3, through=None):
    """Colour and roughness, snow on what faces up, then the mist."""
    if snow: sn = nt.add('ShaderNodeGroup', node_tree=group_snow()).outputs[0]; col = nt.mix(nt.m('MULTIPLY', sn, .94), col, (.62, .67, .76)); rough = nt.m('ADD', nt.m('MULTIPLY', rough, nt.m('SUBTRACT', 1, sn)), nt.m('MULTIPLY', sn, .7))
    b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': rough, 'Specular IOR Level': spec})
    if height is not None: bump(nt, b, height, strength)
    s = b.outputs[0]
    if through: t = nt.add('ShaderNodeBsdfTranslucent', {'Color': col}); s = nt.add('ShaderNodeMixShader', {0: through, 1: s, 2: t.outputs[0]}).outputs[0]
    finish(nt, s); return b
def picture(nt, name, vec, colour=True):
    p = f'{os.environ["TRAILER_WORK"]}/hi/t/{name}_2k.jpg'; i = bpy.data.images.load(p, check_existing=True); i.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'; t = nt.add('ShaderNodeTexImage', {0: vec}); t.image = i; return t.outputs[0]
def ramp(nt, x, *stops):
    c = stops[0][1]
    for (a, _), (b, d) in zip(stops, stops[1:]): c = nt.mix(nt.ss(x, a, b), c, d)
    return c
def stuff(name):
    """The material of that name."""
    if name in MADE: return MADE[name]
    m, nt = material(name); MADE[name] = m; p = nt.add('ShaderNodeTexCoord').outputs['Object']; uv = nt.add('ShaderNodeUVMap').outputs[0]; w = nt.add('ShaderNodeNewGeometry').outputs['Position']; tone = nt.attr('tone').outputs['Fac']; mm = lambda a, k: nt.m('MULTIPLY', a, k); ad = lambda a, b: nt.m('ADD', a, b)
    if name in ('timber', 'char', 'bark'):
        g = nt.add('ShaderNodeCombineXYZ', {0: nt.add('ShaderNodeSeparateXYZ', {0: uv}).outputs[0], 1: nt.add('ShaderNodeSeparateXYZ', {0: uv}).outputs[1], 2: mm(tone, 40.)}).outputs[0]; fibre = nt.noise(scaled(nt, g, (26, 2.2, 1)), 1., 6, .65); split = nt.ss(nt.noise(scaled(nt, g, (9, .55, 1)), 1., 3), .60, .68); fine = nt.noise(scaled(nt, g, (160, 9, 1)), 1., 3, .6); rot = nt.noise(p, 1.7, 4, .6)
        c = ramp(nt, fibre, (.30, (.055, .040, .028)), (.55, (.17, .13, .095)), (.72, (.30, .25, .195))); c = times_(nt, c, ad(.55, mm(tone, .7))); c = nt.mix(split, c, (.012, .009, .007)); c = nt.mix(mm(nt.ss(rot, .52, .72), .6), c, (.05, .062, .030)); h = nt.m('SUBTRACT', ad(mm(fibre, .006), mm(fine, .0012)), mm(split, .014)); ro = .82
        if name == 'char': c = nt.mix(nt.ss(rot, .3, .7), (.010, .009, .009), (.035, .031, .028)); v = nt.add('ShaderNodeTexVoronoi', {0: scaled(nt, g, (6, 5, 1))}, feature='DISTANCE_TO_EDGE').outputs[0]; h = ad(mm(nt.ss(v, 0, .12), .02), mm(fibre, .003)); ro = .6
        if name == 'bark': im = picture(nt, 'jolcham_oak_bark_01_diff', scaled(nt, uv, (2, 1.1, 1))); c = times_(nt, im, ad(.35, mm(rot, .6))); h = mm(nt.add('ShaderNodeRGBToBW', {0: picture(nt, 'jolcham_oak_bark_01_disp', scaled(nt, uv, (2, 1.1, 1)), False)}).outputs[0], .05); ro = .9
        dress(nt, c, ro, h)
    elif name == 'withy': f = nt.noise(scaled(nt, uv, (12, 4, 1)), 1., 4); c = times_(nt, ramp(nt, f, (.3, (.075, .052, .034)), (.7, (.22, .165, .11))), ad(.5, mm(tone, .8))); dress(nt, c, .8, mm(f, .002))
    elif name == 'daub':
        big = nt.noise(p, 1.3, 5, .6); fine = nt.noise(p, 55, 4, .7); v = nt.add('ShaderNodeTexVoronoi', {0: nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, 4.2), 1: nt.add('ShaderNodeTexNoise', {0: scaled(nt, p, 3)}).outputs[1]}).outputs[0]}, feature='DISTANCE_TO_EDGE').outputs[0]; crack = nt.m('MULTIPLY', nt.ss(v, .035, .0), nt.ss(big, .38, .56)); st = nt.noise(scaled(nt, p, (9, 9, 60)), 1., 2); z = nt.add('ShaderNodeSeparateXYZ', {0: p}).outputs[2]; damp = nt.ss(ad(z, mm(big, .7)), 1.0, .25)
        c = ramp(nt, big, (.3, (.20, .150, .100)), (.65, (.36, .30, .22))); c = times_(nt, c, ad(.75, mm(fine, .5))); c = nt.mix(nt.ss(st, .66, .72), c, (.42, .34, .18)); c = nt.mix(mm(damp, .8), c, (.060, .050, .032)); c = nt.mix(crack, c, (.02, .015, .01)); dress(nt, c, .93, nt.m('SUBTRACT', ad(mm(fine, .010), mm(big, .02)), mm(crack, .02)))
    elif name in ('straw', 'corn', 'grass'):
        a = nt.add('ShaderNodeHairInfo') if name == 'straw' else None; k = a.outputs['Random'] if a else tone; along = a.outputs['Intercept'] if a else nt.attr('up').outputs['Fac']; patch = nt.noise(w, .8, 4, .6)
        if name == 'straw': c = ramp(nt, k, (0., (.075, .058, .038)), (.5, (.20, .155, .095)), (1., (.36, .29, .175))); c = nt.mix(mm(nt.ss(patch, .5, .68), .75), c, (.040, .046, .022)); c = times_(nt, c, ad(.55, mm(along, .5)))
        if name == 'corn': c = ramp(nt, k, (0., (.032, .024, .018)), (.45, (.115, .080, .046)), (1., (.27, .20, .105))); c = nt.mix(mm(nt.ss(patch, .46, .62), .85), c, (.018, .015, .014)); c = times_(nt, c, ad(.55, mm(along, .6)))
        if name == 'grass': c = ramp(nt, k, (0., (.050, .052, .024)), (.5, (.135, .110, .055)), (1., (.27, .215, .12))); c = times_(nt, c, ad(.35, mm(along, .85)))
        dress(nt, c, .75, None, snow=name != 'straw', through=.3)
    elif name == 'under': c = times_(nt, (.10, .076, .045, 1), ad(.4, nt.noise(scaled(nt, uv, (40, 3, 1)), 1., 3))); dress(nt, c, .95)
    elif name == 'stone': b = nt.noise(p, 2.2, 6, .6); f = nt.noise(p, 40, 4, .7); c = times_(nt, ramp(nt, b, (.3, (.10, .092, .080)), (.7, (.27, .25, .215))), ad(.7, mm(f, .5))); c = nt.mix(mm(nt.ss(nt.noise(p, 3.1, 4), .55, .68), .8), c, (.075, .088, .030)); dress(nt, c, .88, ad(mm(f, .008), mm(b, .03)))
    elif name == 'skin': b = nt.noise(p, 5, 4, .6); dress(nt, ramp(nt, b, (.3, (.13, .080, .050)), (.7, (.30, .215, .145))), .7, mm(b, .01), through=.25)
    elif name == 'sack': a = nt.noise(scaled(nt, uv, (300, 300, 1)), 1., 1); dress(nt, ramp(nt, nt.noise(p, 3, 4), (.3, (.12, .092, .058)), (.7, (.25, .20, .135))), .95, mm(a, .002))
    elif name == 'iron': dress(nt, ramp(nt, nt.noise(p, 14, 5, .7), (.35, (.035, .032, .030)), (.65, (.13, .060, .030))), .7, mm(nt.noise(p, 60, 3), .001))
    elif name == 'hearth': e = nt.add('ShaderNodeEmission', {0: (1, .33, .07, 1), 1: 5.}); finish(nt, e.outputs[0])
    elif name == 'dark': dress(nt, (.006, .005, .004, 1), 1., snow=False)
    elif name == 'mud':
        mud, low, wet = nt.attr('mud').outputs['Fac'], nt.attr('low').outputs['Fac'], nt.attr('field').outputs['Fac']; n1 = nt.noise(w, .35, 5, .6); n2 = nt.noise(w, 4.5, 5, .65); xy = scaled(nt, w, (.42, .42, 0)); leaf = picture(nt, 'forest_leaves_03_diff', xy); lh = nt.add('ShaderNodeRGBToBW', {0: picture(nt, 'forest_leaves_03_disp', xy, False)}).outputs[0]
        earth = ramp(nt, ad(mm(n1, .5), mm(n2, .5)), (.35, (.040, .028, .019)), (.62, (.105, .076, .050))); turf = times_(nt, nt.mix(nt.ss(n1, .35, .65), (.105, .088, .045, 1), (.060, .062, .030, 1)), ad(.5, mm(n2, .9))); k = nt.ss(ad(mud, mm(nt.m('SUBTRACT', n2, .5), .7)), .32, .62); c = nt.mix(k, nt.mix(.45, turf, leaf), earth); dead = ramp(nt, n2, (.35, (.045, .034, .026)), (.65, (.12, .095, .068))); c = nt.mix(wet, c, dead)
        water = mm(nt.ss(ad(low, mm(nt.m('SUBTRACT', n2, .5), .006)), -.070, -.080), k); damp = mm(nt.ss(low, .0, -.07), k); c = times_(nt, c, nt.m('SUBTRACT', 1, mm(damp, .55))); far = nt.ss(nt.add('ShaderNodeCameraData').outputs['View Distance'], 60, 400); fc = nt.mix(nt.ss(nt.noise(w, .012, 5, .6), .4, .6), (.075, .068, .036, 1), (.035, .036, .022, 1)); c = nt.mix(far, c, fc)
        sn = mm(nt.add('ShaderNodeGroup', node_tree=group_snow()).outputs[0], nt.m('SUBTRACT', 1, mm(k, .55))); c = nt.mix(mm(sn, .94), nt.mix(water, c, (.012, .010, .008)), (.62, .67, .76)); ro = nt.m('SUBTRACT', .92, nt.m('ADD', mm(water, .88), mm(damp, .25))); ro = nt.m('MAXIMUM', ro, .03); h = mm(ad(mm(lh, .035), mm(n2, .03)), nt.m('SUBTRACT', 1, water)); b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': ro, 'Specular IOR Level': .35}); bump(nt, b, h, .9); finish(nt, b.outputs[0])
    else: raise KeyError(name)
    return m

# ---------------------------------------------------------------- the ground
FIELD = (34., 92., -46., 30.)  # x0, x1, y0, y1 of the failing corn
def in_field(x, y): return sm(-1, 1, x - FIELD[0] + fbm(np.stack([x, y], -1).reshape(-1, 2) / 6, 2, 21).reshape(np.shape(x)) * 2) * sm(-1, 1, FIELD[1] - x) * sm(-1, 1, y - FIELD[2]) * sm(-1, 1, FIELD[3] - y)
def lay_ground(c, hole=0.):
    """Rings that widen with distance: a hand's width by the houses, tens of metres on the hills. `hole`: how much of the middle is left out."""
    r = [max(hole, .02)]
    while r[-1] < 4200: r.append(r[-1] + max(.085, .0075 * r[-1] if r[-1] < 90 else .0125 * r[-1]))
    r = np.array(r); n = 1440; a = np.arange(n) / n * 2 * np.pi; X, Y = r[:, None] * np.cos(a), r[:, None] * np.sin(a); z, mud, low = ground(X, Y); fl = in_field(X, Y); z = z + fl * .07 * np.sin(X * 2 * np.pi / .8); i = np.arange(len(r) * n).reshape(len(r), n); f = np.stack([i[:-1], i[1:], np.roll(i[1:], -1, 1), np.roll(i[:-1], -1, 1)], -1).reshape(-1, 4)
    return mesh4('Ground', np.stack([X, Y, z], -1).reshape(-1, 3), f, stuff('mud'), None, dict(mud=mud, low=low, field=fl), c)

# ---------------------------------------------------------------- houses
def wall(bag, a, b, h, seed, door=None, gable=0.):
    """Wattle and daub between two corners: stakes, woven sticks, clay over them, broken away in places."""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); d = (b - a) / L; nrm = np.array([d[1], -d[0]]); r = R0(seed); nu, nv = int(L / .035), int((h + gable) / .035); U, Vv = np.meshgrid(np.linspace(0, L, nu), np.linspace(0, 1, nv)); top = h + gable * (1 - np.abs(U / L * 2 - 1)); Z = Vv * top; q = np.stack([U.ravel(), Z.ravel()], 1) + seed * 7.3; lump = fbm(q / .7, 4, seed) * .035 + fbm(q / .12, 2, seed + 3) * .008; gone = sm(.50, .62, fbm(q / .85, 3, seed + 9) - .12 * (Z.ravel() / h) + .30 * sm(.5, .0, Z.ravel())); off = .055 + lump - gone * .13
    for sg, o in ((1, off), (-1, np.full(len(q), -.05) - gone * 0)):
        P = np.c_[a + U.ravel()[:, None] * d + nrm * (o * 1.)[:, None], Z.ravel()]; i = np.arange(nu * nv).reshape(nv, nu); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); keep = np.ones(len(f), bool)
        if door: uc = U.ravel()[f].mean(1); zc = Z.ravel()[f].mean(1); keep &= ~((np.abs(uc - door[0]) < door[1] / 2) & (zc < door[2]))
        if sg > 0: keep &= gone[f].mean(1) < .93
        bag.add('daub', P, f[keep] if sg > 0 else f[keep][:, ::-1])
    ok = lambda u, z: not (door and abs(u - door[0]) < door[1] / 2 + .02 and z < door[2])
    for u in np.arange(.15, L, .30): t = h + gable * (1 - abs(u / L * 2 - 1)); z0 = door[2] if door and abs(u - door[0]) < door[1] / 2 else 0; bag.wood('withy', [(*(a + d * u), z0), (*(a + d * u), t)], .016, k=5, seed=seed)
    us = np.linspace(0, L, max(8, int(L / .1))); rows = np.arange(.03, h + gable, .034); W = np.stack([np.stack([np.where((np.round(us / .30).astype(int) + j) % 2 == 0, 1, -1) * .020 * np.abs(np.cos(np.pi * us / .30)), np.full(len(us), z) + r.normal(0, .003, len(us))], -1) for j, z in enumerate(rows)]); P = np.concatenate([a + us[None, :, None] * d + nrm * W[..., :1], W[..., 1:]], -1); lim = h + gable * (1 - np.abs(us / L * 2 - 1)); P[..., 2] = np.minimum(P[..., 2], lim); ra = np.full(P.shape[:2], .010)
    if door: ra = np.where((np.abs(us - door[0]) < door[1] / 2 + .03)[None] & (P[..., 2] < door[2]), 1e-4, ra)
    bag.add('withy', *sweep(P, ra, sides=5, caps=False))
def thatch(name, quads, coll, n=62000, seed=0, length=.95, radius=.0032):
    """Straw laid in courses down slopes. quads: (ridge a, ridge b, eave b, eave a)."""
    r = R0(seed); S, area_ = [], [np.linalg.norm(np.cross(np.subtract(q[1], q[0]), np.subtract(q[3], q[0]))) for q in quads]
    for q, A in zip(quads, area_):
        q = np.array(q, float); m = int(n * A / sum(area_)); u = r.random(m); v = np.minimum(1.0, np.floor(r.random(m) * 13) / 12.4 + r.normal(0, .012, m)); at_ = lambda u, v: (q[0] * (1 - u)[:, None] + q[1] * u[:, None]) * (1 - v)[:, None] + (q[3] * (1 - u)[:, None] + q[2] * u[:, None]) * v[:, None]; P0 = at_(u, v); dn = at_(u, np.ones(m)) - at_(u, np.zeros(m)); Ls = np.linalg.norm(dn, axis=1, keepdims=True); dn = dn / Ls; nr = np.cross(q[1] - q[0], q[3] - q[0]); nr = nr / np.linalg.norm(nr); nr = nr if nr[2] > 0 else -nr; side = np.cross(nr, dn); sag = .05 * fbm(P0[:, :2] / 1.1, 2, seed)
        t = np.linspace(0, 1, 5); l = length * r.uniform(.6, 1.1, m); sk = r.normal(0, .07, m) + .05 * fbm(P0[:, :2] / .5, 1, seed + 1); lift = r.random(m) ** 2 * .06; th = r.random(m) * .10; loose = (r.random(m) < .02) * r.uniform(.05, .25, m)
        P = P0[:, None] + dn[:, None] * (t[None, :, None] * l[:, None, None] - .30) + side[:, None] * (t[None, :, None] ** 1.5 * (l * sk)[:, None, None]) + nr * (th + sag)[:, None, None] + nr * (t[None, :, None] * (lift + loose)[:, None, None]); over = np.maximum(0, ((P - P0[:, None]) * dn[:, None]).sum(2) + (v * Ls[:, 0])[:, None] - Ls); P[..., 2] -= over ** 2 * .5; S.append(P)
    return strands(name, np.vstack(S), np.array([1, 1, .95, .8, .4]) * radius, stuff('straw'), coll)
def hut(name, seed, W=4.6, L=7.4, h=1.75, ridge=4.3, straws=62000):
    """A house with its door in the long side facing -y. Returns its parts (to be copied with group_of)."""
    c = coll('Making'); bag = Bag(); r = R0(seed); x, y = L / 2, W / 2; dw = (L * .5 + .3, .95, 1.62); wall(bag, (-x, -y), (x, -y), h, seed + 1, dw); wall(bag, (x, y), (-x, y), h, seed + 2); wall(bag, (x, -y), (x, y), h, seed + 3, gable=ridge - h - .35); wall(bag, (-x, y), (-x, -y), h, seed + 4, gable=ridge - h - .35); dx = dw[0] - x
    for px in np.linspace(-x, x, 5):
        for sy in (-1, 1):
            if sy < 0 and abs(px - dx) < .6: px = dx - .62
            bag.wood('timber', [(px, sy * (y + .03), -.2), (px + r.normal(0, .03), sy * (y + .02), h + .12)], .085, seed=seed, sq=.7)
    for sx in (-1, 1):
        for sy in (-1, 1): bag.wood('timber', [(sx * (x + .10), sy * (y + .06), 0), (sx * (x + .10), sy * y * .86, h * .95), (sx * (x + .10), 0, ridge - .05)], .10, k=24, seed=seed, sq=.7) # the crucks
        bag.wood('timber', [(sx * (x + .10), -y * .72, h + .2), (sx * (x + .10), y * .72, h + .2)], .075, seed=seed, sq=.6)
    for sy in (-1, 1): bag.wood('timber', [(-x - .5, sy * (y + .06), h + .10), (x + .5, sy * (y + .06), h + .10)], .080, k=20, seed=seed, sq=.7)
    bag.wood('timber', [(-x - .55, 0, ridge), (x + .55, 0, ridge)], .085, k=20, seed=seed); ov = .55; sl = (ridge - h - .12) / y; e = y + ov; ze = ridge - e * sl
    for px in np.linspace(-x - .4, x + .4, 13):
        for sy in (-1, 1): bag.wood('bark', [(px, 0, ridge + .07), (px + r.normal(0, .05), sy * (e - .08), ze + .05)], .035, k=6, seed=seed)
    for px in (dx - .52, dx + .52): bag.plank('timber', (px, -y - .06, 0), (px, -y - .06, 1.70), .13, .16, seed)
    bag.plank('timber', (dx - .62, -y - .06, 1.70), (dx + .62, -y - .06, 1.70), .14, .16, seed); a = 1.15 + .4 * r.random(); hx, hy = np.cos(a), -np.sin(a)
    for j in range(5): u = .05 + j * .185; bag.plank('timber', (dx - .46 + hx * u, -y - .10 + hy * u, .05), (dx - .46 + hx * u, -y - .10 + hy * u, 1.58 + r.normal(0, .015)), .178, .035, seed + j, up=(-hy, hx, 0))
    for z in (.35, 1.25): bag.plank('timber', (dx - .46 + .04 * hy, -y - .10 - .04 * hx, z), (dx - .46 + hx * .88 + .04 * hy, -y - .10 + hy * .88 - .04 * hx, z), .11, .03, seed)
    bag.plank('stone', (dx - .6, -y - .28, .02), (dx + .6, -y - .28, .02), .42, .13, seed)
    # what is inside is dark, with the hearth glowing at the back
    gx = np.array([[-x + .1, y - .6, 0], [x - .1, y - .6, 0], [x - .1, y - .6, 2.4], [-x + .1, y - .6, 2.4]]); bag.add('dark', gx, np.array([[0, 1, 2, 3]])); bag.add('hearth', np.array([[dx - .35, y - 1.2, .02], [dx + .35, y - 1.2, .02], [dx + .30, y - .8, .30], [dx - .30, y - .8, .30]]), np.array([[0, 1, 2, 3]]))
    q = []
    for sy in (-1, 1):
        A, B, C_, D = (-x - .5, 0, ridge + .10), (x + .5, 0, ridge + .10), (x + .5, sy * e, ze + .10), (-x - .5, sy * e, ze + .10); q.append((A, B, C_, D)); U, Vv = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 1, 24)); P = np.array(A) + U[..., None] * (np.array(B) - A) + Vv[..., None] * (np.array(D) - A); P[..., 2] += .05 * fbm(np.stack([P[..., 0].ravel(), P[..., 1].ravel()], 1) / 1.1, 2, seed).reshape(U.shape); i = np.arange(U.size).reshape(U.shape); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); uv = np.stack([U.ravel(), Vv.ravel()], 1); v = P.reshape(-1, 3)
        for dz in (0, -.16): bag.add('under', v + [0, 0, dz], f, uv)
        bag.add('under', *(lambda e0: (np.vstack([e0, e0 - [0, 0, .16]]), np.stack([np.arange(39), np.arange(1, 40), np.arange(41, 80), np.arange(40, 79)], 1)))(P[-1]))
        for t in (.16, .40): a0, b0 = [np.array(A) + (np.array(D) - A) * t + s * (np.array(B) - A) + [0, 0, .20] for s in (0, 1)]; bag.wood('withy', [a0, b0], .018, k=30, seed=seed + 5, bend=.004) # rods that hold the straw down
    for px in np.linspace(-x - .3, x + .3, 16):
        for s in (-1, 1): bag.wood('withy', [(px, -.55 * s, ridge - .55 * sl + .30), (px + .28 * s, 0, ridge + .36), (px + .34 * s, .2 * s, ridge - .2 * sl + .33)], .014, k=6, seed=seed)
    o = bag.make(name, c); rr = R0(seed + 77); m = straws // 6; t = np.linspace(-1, 1, 5); X0 = rr.uniform(-x - .5, x + .5, m); th = rr.random(m) * .20; P = np.stack([X0[:, None] + rr.normal(0, .05, (m, 1)) * t, t[None] * .52 + rr.normal(0, .05, (m, 1)), ridge + .34 - th[:, None] - (np.abs(t[None]) ** 1.4) * .50 * sl], -1); o += [thatch(name + ' thatch', q, c, straws, seed), strands(name + ' ridge', P, np.array([.5, 1, 1, 1, .5]) * .0034, stuff('straw'), c)]; return o

# ---------------------------------------------------------------- things
def rock(seed, r=.2, squash=.7):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=1.); v = np.array([q.co[:] for q in b.verts]); f = np.array([[l.index for l in q.verts] for q in b.faces]); b.free(); n = fbm(v * 1.2 + seed * 9.1, 4, seed); q = v * (1 + .32 * n[:, None]); cut = R0(seed).normal(size=(6, 3)); cut /= np.linalg.norm(cut, axis=1, keepdims=True)
    for k in cut: d = q @ k - .82; q -= np.maximum(d, 0)[:, None] * k * .85
    return q * [r, r * .85, r * squash], np.c_[f, f[:, 2]]
def well(name='Well'):
    bag = Bag(); r = R0(3)
    for j in range(6):
        for i in range(15): a = (i + .5 * (j % 2)) / 15 * 2 * np.pi; v, f = rock(j * 15 + i, .165, .55); c, s = np.cos(a), np.sin(a); v = v @ np.array([[-s, c, 0], [c, s, 0], [0, 0, 1]]) + [c * .78, s * .78, .06 + j * .145]; bag.add('stone', v, f)
    for sx in (-1, 1): bag.wood('timber', [(sx * .95, 0, -.2), (sx * .93, 0, 2.15)], .075, seed=5, sq=.7)
    bag.wood('timber', [(-1.15, 0, 1.55), (1.25, 0, 1.55)], .07, seed=6); bag.wood('timber', [(1.25, 0, 1.55), (1.25, .30, 1.40)], .025); bag.wood('timber', [(1.25, .30, 1.40), (1.55, .30, 1.40)], .022); t = np.linspace(0, 1, 90); bag.add('withy', *sweep(np.stack([-.3 + .6 * t, .085 * np.cos(t * 75), 1.55 + .085 * np.sin(t * 75)], 1)[None], .013, sides=6)); bag.wood('withy', [(.31, -.08, 1.55), (.31, -.08, .95)], .012, bend=.0); bucket(bag, (.31, -.08, .62)); q = []
    for sy in (-1, 1): q.append(((-1.2, 0, 2.55), (1.2, 0, 2.55), (1.2, sy * .8, 1.95), (-1.2, sy * .8, 1.95))); [bag.wood('bark', [(px, 0, 2.5), (px, sy * .78, 1.92)], .03, k=5) for px in (-1, -.35, .35, 1)]
    bag.wood('timber', [(-1.1, 0, 2.47), (1.1, 0, 2.47)], .05); c = coll('Making'); return bag.make(name, c) + [thatch(name + ' thatch', q, c, 9000, 5, .7)]
def bucket(bag, at_, r=.16, h=.30):
    at_ = np.array(at_); 
    for i in range(14): a = i / 14 * 2 * np.pi; c, s = np.cos(a), np.sin(a); bag.plank('timber', at_ + [c * r * .86, s * r * .86, 0], at_ + [c * r, s * r, h], .070, .018, i, up=(c, s, 0), k=5)
    t = np.linspace(0, 2 * np.pi, 40); [bag.add('withy', *sweep(np.stack([np.cos(t) * q, np.sin(t) * q, np.full(40, z)], 1)[None] + at_, .010, .013, 6)) for z, q in ((.06, r * .90 + .012), (.22, r * .98 + .010))]; u = np.linspace(0, np.pi, 20); bag.add('withy', *sweep(np.stack([np.cos(u) * r, np.zeros(20), h + np.sin(u) * .16], 1)[None] + at_, .007, sides=6)); bag.add('dark', *(lambda p: (np.vstack([p, [[0, 0, h * .8]]]) + at_, np.array([[i, (i + 1) % 20, 20, 20] for i in range(20)])))(np.stack([np.cos(np.arange(20) / 20 * 6.283) * r * .93, np.sin(np.arange(20) / 20 * 6.283) * r * .93, np.full(20, h * .8)], 1)))
def cart(name='Cart'):
    bag = Bag(); t = np.linspace(0, 2 * np.pi, 61)
    for sy in (-1, 1):
        y = sy * .82; bag.add('timber', *sweep(np.stack([np.cos(t) * .58, np.full(61, y), np.sin(t) * .58 + .62], 1)[None], .042, .055, 12, .5, up=(0, 1, 0))); bag.add('iron', *sweep(np.stack([np.cos(t) * .632, np.full(61, y), np.sin(t) * .632 + .62], 1)[None], .030, .006, 8, .5, up=(0, 1, 0))); bag.wood('timber', [(0, y - .13, .62), (0, y + .13, .62)], .10, sides=20)
        for i in range(10): a = i / 10 * 2 * np.pi + .1; bag.wood('timber', [(np.cos(a) * .08, y, .62 + np.sin(a) * .08), (np.cos(a) * .56, y, .62 + np.sin(a) * .56)], .024, k=5, bend=0)
    bag.wood('timber', [(0, -1., .62), (0, 1., .62)], .05); [bag.wood('timber', [(-1.15, sy * .52, .74), (1.1, sy * .52, .76), (3.0, sy * .40, .52)], .05, k=24, bend=.004, sq=.6) for sy in (-1, 1)]
    for i in range(8): y = -.56 + i * .16; bag.plank('timber', (-1.15, y, .82), (1.10, y, .83), .152, .035, i)
    for sy in (-1, 1):
        for z in (1.02, 1.20): bag.plank('timber', (-1.15, sy * .66, z), (1.10, sy * .66, z), .035, .15, int(z * 9) + sy)
        for px in (-1.0, 0, 1.0): bag.wood('timber', [(px, sy * .62, .75), (px, sy * .70, 1.35)], .03, k=6)
    return bag.make(name, coll('Making'))
def woodpile(name='Woodpile'):
    bag = Bag(); r = R0(8)
    for j in range(6):
        for i in range(13 - j % 2): q = r.uniform(.060, .085); y0 = r.normal(0, .05); bag.wood('bark', [(-.95 + i * .155 + (j % 2) * .075, -.45 + y0, .08 + j * .135), (-.95 + i * .155 + (j % 2) * .075 + r.normal(0, .02), .45 + y0, .08 + j * .135)], q, k=5, seed=j * 20 + i, sides=14)
    for sx in (-1.1, 1.1): bag.wood('timber', [(sx, 0, -.2), (sx * 1.02, 0, 1.15)], .05)
    return bag.make(name, coll('Making'))
def barrel(name='Barrel'):
    bag = Bag(); z = np.linspace(0, .85, 12); R_ = .25 + .07 * np.sin(np.pi * z / .85)
    for i in range(18): a = i / 18 * 2 * np.pi; c, s = np.cos(a), np.sin(a); w = np.pi * R_ / 18 * 1.04; bag.add('timber', *sweep(np.stack([c * R_, s * R_, z], 1)[None], w[None], .014, 12, .35, up=(c, s, 0)))
    t = np.linspace(0, 2 * np.pi, 50); [bag.add('withy', *sweep(np.stack([np.cos(t) * q, np.sin(t) * q, np.full(50, h)], 1)[None], .012, .020, 8)) for h, q in ((.08, .285), (.2, .315), (.65, .315), (.77, .285))]; [bag.plank('timber', (-.24, -.18 + i * .09, .80), (.24, -.18 + i * .09, .80), .088, .02, i) for i in range(5)]; return bag.make(name, coll('Making'))
def basket(bag, r=.24, h=.26, at_=(0, 0, 0)):
    t = np.linspace(0, 2 * np.pi, 97); n = 24
    for j in range(16): z = j / 15 * h; q = r * (.72 + .28 * np.sin(z / h * 1.6)); w = .008 * np.cos(n / 2 * t + np.pi * (j % 2)); bag.add('withy', *sweep(np.stack([np.cos(t) * (q + w), np.sin(t) * (q + w), np.full(97, z)], 1)[None] + at_, .0085, sides=5, caps=False), tone=.5 + .3 * np.sin(j))
    for i in range(n): a = i / n * 2 * np.pi; zz = np.linspace(0, h * 1.03, 6); q = r * (.72 + .28 * np.sin(zz / h * 1.6)); bag.add('withy', *sweep(np.stack([np.cos(a) * q, np.sin(a) * q, zz], 1)[None] + at_, .006, sides=5))
def sack(bag, at_=(0, 0, 0), seed=0, s=1.):
    u, v = np.meshgrid(np.arange(48) / 48 * 2 * np.pi, np.linspace(0, 1, 30)); R_ = np.interp(v, [0, .05, .25, .6, .85, .92, 1], [.10, .22, .27, .25, .12, .07, .12]); fold = 1 + .05 * np.sin(u * 9 + seed) * sm(.5, .9, v) + .06 * fbm(np.stack([np.cos(u).ravel() * 2 + seed, np.sin(u).ravel() * 2, v.ravel() * 3], 1), 3, seed).reshape(u.shape); P = np.stack([np.cos(u) * R_ * fold, np.sin(u) * R_ * fold * .85, v * .62 - .03 * (R_ > .2)], -1) * s; i = np.arange(u.size).reshape(u.shape); f = np.stack([i[:-1], np.roll(i[:-1], -1, 1), np.roll(i[1:], -1, 1), i[1:]], -1).reshape(-1, 4); bag.add('sack', P.reshape(-1, 3) + at_, f, np.stack([u.ravel() / 6.28, v.ravel()], 1))
def goods(name='Goods'):
    bag = Bag(); basket(bag); basket(bag, .19, .20, (.52, .1, 0)); sack(bag, (-.55, .05, .02), 1); sack(bag, (-.50, .55, .02), 2, .9); sack(bag, (0, .62, .02), 3, 1.05); bucket(bag, (.55, -.42, .02))
    for i in range(26): a, q = R0(i).uniform(0, 6.28), .15 * R0(i + 99).random() ** .5; v, f = rock(i, .038, .9); bag.add('sack', v + [np.cos(a) * q, np.sin(a) * q, .16 + .05 * (.15 - q) / .15], f)
    return bag.make(name, coll('Making'))
def hurdle(name='Hurdle', L=2.1, h=1.05):
    bag = Bag(); us = np.linspace(-L / 2, L / 2, 50); r = R0(2); P = []
    for u in np.linspace(-L / 2, L / 2, 8): bag.wood('bark', [(u, 0, -.25), (u + r.normal(0, .02), r.normal(0, .02), h + .12 * r.random())], .024, k=6)
    for j, z in enumerate(np.arange(.06, h, .036)): P.append(np.stack([us + r.normal(0, .02), (1 if j % 2 else -1) * .028 * np.cos(np.pi * (us + L / 2) / (L / 7)), z + .014 * np.sin(us * 2 + j) + r.normal(0, .004, 50)], 1))
    bag.add('withy', *sweep(np.array(P), r.uniform(.011, .016, (len(P), 1)), sides=6)); return bag.make(name, coll('Making'))
def rick(name='Rick'):
    r = R0(6); n = 26000; a = r.uniform(0, 6.283, n); z = r.random(n) ** .8 * 2.6; R_ = np.interp(z, [0, .4, 1.4, 2.2, 2.6], [1.25, 1.45, 1.35, .7, .15]) - r.random(n) * .12; t = np.linspace(0, 1, 5)[None]; l = r.uniform(.4, .9, n)[:, None]; sk = r.normal(0, .3, n)[:, None]; P = np.stack([np.cos(a[:, None] + sk * t * .4) * (R_[:, None] + .10 * t * l), np.sin(a[:, None] + sk * t * .4) * (R_[:, None] + .10 * t * l), np.maximum(z[:, None] - t * l * .8, .02)], -1); c = coll('Making'); o = strands(name, P, np.array([.7, 1, 1, .9, .5]) * .0036, stuff('straw'), c); u, v = np.meshgrid(np.arange(40) / 40 * 6.283, np.linspace(0, 2.55, 14)); q = np.interp(v, [0, .4, 1.4, 2.2, 2.6], [1.16, 1.33, 1.22, .55, .02]); i = np.arange(u.size).reshape(u.shape); b = Bag(); b.add('under', np.stack([np.cos(u) * q, np.sin(u) * q, v], -1).reshape(-1, 3), np.stack([i[:-1], np.roll(i[:-1], -1, 1), np.roll(i[1:], -1, 1), i[1:]], -1).reshape(-1, 4)); b.wood('timber', [(0, 0, 2.2), (.03, 0, 3.0)], .04); return [o] + b.make(name + ' body', c)
def rack(name='Rack'):
    """A hide stretched to dry."""
    bag = Bag(); [bag.wood('bark', [(sx * .85, 0, -.2), (sx * .8, .05, 1.9)], .035) for sx in (-1, 1)]; [bag.wood('bark', [(-.95, .03, z), (.95, .03, z)], .03) for z in (.35, 1.75)]; u, v = np.meshgrid(np.linspace(-1, 1, 40), np.linspace(-1, 1, 40)); edge = 1 - .16 * np.cos(u * 3.2) * v ** 4 - .15 * np.cos(v * 4) * u ** 4; P = np.stack([u * .62 * edge, .03 + .03 * np.sin(u * 3) * np.cos(v * 2), 1.05 + v * .58 * edge], -1); i = np.arange(1600).reshape(40, 40); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); bag.add('skin', P.reshape(-1, 3), f, np.stack([u.ravel(), v.ravel()], 1))
    for a in np.linspace(0, 2 * np.pi, 16, False): e = np.array([np.cos(a), np.sin(a)]) * [.60, .56] * (1 if abs(np.sin(2 * a)) < .5 else 1.05); o = np.array([np.sign(np.cos(a)) * .83 if abs(np.cos(a)) > .7 else np.cos(a) * .8, np.sign(np.sin(a)) * .70 if abs(np.cos(a)) <= .7 else np.sin(a) * .66]); bag.wood('withy', [(e[0], .03, 1.05 + e[1]), (o[0], .03, 1.05 + o[1])], .005, k=3, bend=0)
    return bag.make(name, coll('Making'))

# ---------------------------------------------------------------- what grows, or did
def blades(name, mat, n, h, spread, w, seed, droop=.5, ears=False, k=6):
    """A tuft: flat blades that bend over."""
    r = R0(seed); a = r.uniform(0, 6.283, n); q = spread * r.random(n) ** .5; P0 = np.stack([np.cos(a) * q, np.sin(a) * q, np.full(n, -.03)], 1); H = h * r.uniform(.45, 1.1, n); d = a + r.normal(0, .8, n); D = droop * r.uniform(.3, 1.4, n); t = np.linspace(0, 1, k); P = P0[:, None] + np.stack([np.cos(d)[:, None] * (D * H)[:, None] * t ** 2.2, np.sin(d)[:, None] * (D * H)[:, None] * t ** 2.2, H[:, None] * (t - .45 * np.minimum(D, 1.2)[:, None] * t ** 3)], -1); wd = w * (1 - t ** 2 * (.45 if ears else .92))[None] * r.uniform(.7, 1.3, (n, 1)); s = np.stack([-np.sin(d), np.cos(d), np.zeros(n)], 1)[:, None]; v = np.stack([P - s * wd[..., None], P + s * wd[..., None]], 2).reshape(-1, 3); i = np.arange(n * k * 2).reshape(n, k, 2); f = np.stack([i[:, :-1, 0], i[:, :-1, 1], i[:, 1:, 1], i[:, 1:, 0]], -1).reshape(-1, 4); up = np.repeat(np.tile(t, n), 2); tone = np.repeat(r.random(n), 2 * k)
    if ears: # heavy, blighted heads
        m = n; e = P[:, -1]; dr = P[:, -1] - P[:, -2]; dr /= np.linalg.norm(dr, axis=1, keepdims=True); L = r.uniform(.05, .085, m); tt = np.linspace(0, 1, 7); C_ = e[:, None] + dr[:, None] * (tt[None, :, None] * L[:, None, None]) + np.array([0, 0, -1]) * (tt ** 2)[None, :, None] * .03; ra = np.interp(tt, [0, .15, .5, .85, 1], [.002, .0065, .0075, .005, .001]) * (1 + .25 * np.sin(tt * 40)); v2, f2, _ = sweep(C_, np.broadcast_to(ra, (m, 7)), sides=6, caps=False); aw = r.normal(0, .35, (m * 9, 3)); b0 = np.repeat(C_[:, 3], 9, 0) + aw * .006; b1 = b0 + (np.repeat(dr, 9, 0) + aw + [0, 0, -.2]) * .075; sd = np.cross(b1 - b0, [0, 0, 1.]); sd /= np.linalg.norm(sd, axis=1, keepdims=True) + 1e-9; v3 = np.stack([b0 - sd * .0007, b0 + sd * .0007, b1], 1).reshape(-1, 3); j = np.arange(len(v3)).reshape(-1, 3); f3 = np.c_[j, j[:, 2]]; f = np.vstack([f, f2 + len(v), f3 + len(v) + len(v2)]); up = np.r_[up, np.ones(len(v2) + len(v3))]; tone = np.r_[tone, np.repeat(r.random(m), 42), np.repeat(r.random(m), 27)]; v = np.vstack([v, v2, v3])
    return mesh4(name, v, f, stuff(mat), None, dict(tone=tone, up=up), coll('Making'))
def tree(name, seed, H=9., twigs=True, levels=5):
    """A bare oak: a trunk that forks and forks again, each limb crooked and reaching for the light."""
    r = R0(seed); k = 9; P0, D0, L0, R_ = np.zeros((1, 3)), np.array([[r.normal(0, .08), r.normal(0, .08), 1.]]), np.array([H * .34]), np.array([H * .036]); bag = Bag(); thin = []
    for lv in range(levels + 1):
        n = len(P0); t = np.linspace(0, 1, k); D = D0 / np.linalg.norm(D0, axis=1, keepdims=True); w = r.normal(size=(n, k, 3)) * (.05 + .06 * lv); w[:, 0] = 0; Q = np.zeros((n, k, 3)); d = D.copy(); Q[:, 0] = P0; ds = [d]
        for j in range(1, k): d = d + w[:, j] * 2.4 + [0, 0, .05 * (lv > 0)]; d /= np.linalg.norm(d, axis=1, keepdims=True); Q[:, j] = Q[:, j - 1] + d * (L0 / (k - 1))[:, None]; ds.append(d)
        ta = 1 - .42 * t; rad = R_[:, None] * ta
        if lv == 0: rad = rad * (1 + .9 * np.exp(-t * 9))
        if lv <= 2: bag.add('bark', *sweep(Q, rad, sides=(20, 12, 7)[lv], uvr=(3, 1, 1)[lv]), tone=.5)
        else: thin.append((Q, rad))
        if lv == levels: break
        m = (4, 5, 5, 5, 4)[lv]; at_ = np.concatenate([np.full((n, 1), 1.), np.clip(r.uniform(.42 if lv == 0 else .22, 1., (n, m - 1)), 0, 1)], 1); j = np.minimum((at_ * (k - 1)).astype(int), k - 1); I = np.arange(n)[:, None]; base = Q[I, j]; dd = np.stack(ds, 1)[I, j]; side = r.normal(size=(n, m, 3)); side -= (side * dd).sum(2, keepdims=True) * dd; side /= np.linalg.norm(side, axis=2, keepdims=True); an = r.uniform(.45, 1.15, (n, m)); an[:, 0] = r.uniform(.1, .35, n); nd_ = dd * np.cos(an)[..., None] + side * np.sin(an)[..., None] + [0, 0, .10]; f = r.uniform(.5, .85, (n, m)); P0 = base.reshape(-1, 3); D0 = nd_.reshape(-1, 3); L0 = (L0[:, None] * f).ravel(); R_ = (rad[I, j] * np.where(np.arange(m) == 0, .9, .55)).ravel()
    c = coll('Making'); o = bag.make(name, c)
    if twigs: P = np.vstack([q[0] for q in thin]); o.append(strands(name + ' twigs', P, np.maximum(np.vstack([q[1] for q in thin]), .0022), stuff('withy_hair') if 'withy_hair' in MADE else hair_bark(), c))
    return o
def hair_bark():
    m, nt = material('withy_hair'); MADE['withy_hair'] = m; dress(nt, times_(nt, (.075, .060, .046, 1), nt.m('ADD', .5, nt.add('ShaderNodeHairInfo').outputs['Random'])), .85); return m
def one_object(name, objs):
    """Something to copy by the thousand: a collection's worth of parts as one object with children cannot be, so meshes are joined."""
    return objs[0] if len(objs) == 1 else objs

# ---------------------------------------------------------------- all of it, in its place
HUTS = [(-15, 15, 2.5, 0), (3, 24, 3.2, 1), (19, 13, 3.95, 2), (22, -7, 4.7, 0), (-22, -3, 1.45, 1), (-15, -21, .75, 2), (13, -24, 5.55, 1), (-12, -40, 1.35, 0), (12, -44, 4.85, 2), (-31, 16, 2.1, 2), (33, 36, 3.9, 0), (-6, 42, 2.9, 1), (-34, -26, 1.1, 0)]
def free(xy, pad=0.):
    ok = np.ones(len(xy), bool)
    for x, y, a, _ in HUTS: d = xy - [x, y]; c, s = np.cos(a), np.sin(a); u = d @ [c, s]; v = d @ [-s, c]; ok &= ~((np.abs(u) < 4.2 + pad) & (np.abs(v) < 2.8 + pad))
    return ok
def build(far_trees=5200, green=True):
    """The valley, all its houses and everything else, in one collection."""
    top = coll('Village'); mk = coll('Making'); g = coll('Village ground', top); lay_ground(g, 0. if green else 7.68); H = [hut(f'Hut {i}', 100 + 20 * i, *q) for i, q in enumerate(((4.6, 7.4, 1.75, 4.3), (4.2, 6.2, 1.6, 4.0), (5.0, 8.6, 1.9, 4.8)))]; hs = coll('Village houses', top)
    for i, (x, y, a, k) in enumerate(HUTS): group_of(f'House {i}', H[k], hs, (x, y, at(x, y) - .06), a)
    th = coll('Village things', top); W_, Ca, Wo, Ba, Go, Hu, Ri, Ra = well(), cart(), woodpile(), barrel(), goods(), hurdle(), rick(), rack()
    def put_(name, o, x, y, a=0., s=1.): return group_of(name, o, th, (x, y, at(x, y) - .02), a, s)
    put_('The well', W_, -7.5, 4.5, .3); put_('The cart', Ca, 6.5, -13.5, 2.2); put_('Another cart', Ca, -26, -13, .6); put_('Wood by the door', Wo, -13.5, -16.2, .8); put_('Wood', Wo, 16.2, 9.0, 2.4); put_('Wood', Wo, 7.6, 21.5, 3.2)
    for i, (x, y, a) in enumerate(((-9.5, 12.0, 1), (17.6, -10.2, 2), (-9.6, -17.5, 4), (8.4, -20.5, 5), (-17.5, 3.6, .4))): put_(f'Goods {i}', Go, x, y, a)
    for i, (x, y) in enumerate(((-10.6, 11.0), (18.2, -11.4), (-10.6, -16.8), (15.2, 7.6), (15.8, 8.0), (-18.0, 2.2))): put_(f'Barrel {i}', Ba, x, y, i * 1.3)
    for i, (x, y) in enumerate(((30, 6), (31.5, 11.5), (-36, 2), (-24, -36))): put_(f'Rick {i}', Ri, x, y, i)
    put_('Hide', Ra, -19.5, 9.2, 2.2); put_('Hide', Ra, 12.4, -16.8, .4)
    def fence(pts):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            L = math.hypot(x1 - x0, y1 - y0); n = max(1, round(L / 2.1)); r = R0(int(abs(x0 * 13 + y0)))
            for i in range(n):
                t = (i + .5) / n; x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t; e = put_('Hurdle', Hu, x, y, math.atan2(y1 - y0, x1 - x0) + r.normal(0, .03)); e.rotation_euler[0] = r.normal(0, .06)
                if r.random() < .07: e.rotation_euler[0] = 1.25; e.location[2] += .15
    fence([(5, -30), (6, -50), (7, -66)]); fence([(-6, -30), (-7, -50), (-4, -66)]); fence([(28, -40), (31, -20), (31, 0), (31.5, 20)]); fence([(-26, 6), (-38, 8), (-42, 22), (-34, 28)]); fence([(8, 30), (9, 50)]); fence([(20, 24), (28, 30)])
    r = R0(12); pl = coll('Village plants', top); tufts = [blades(f'Tuft {i}', 'grass', 46, .30 + .05 * i, .13, .0022, i, .8) for i in range(4)]; big = blades('Tussock', 'grass', 120, .62, .20, .0028, 9, .9)
    q = r.uniform(-1, 1, (150000, 2)) * 62; q = np.vstack([q, r.normal(0, 62, (150000, 2))]); q = q[(np.hypot(*q.T) < 62) | (np.arange(len(q)) >= 150000)]; _, mud, _ = ground(q[:, 0], q[:, 1]); q = q[(r.random(len(q)) > mud * 1.15) & free(q, -.1) & (in_field(q[:, 0], q[:, 1]) < .4)]
    for i in range(4): copies(f'Grass {i}', tufts[i], q[i::4], pl, (.5, 1.25), i, .15)
    a = r.uniform(0, 6.283, 30000); d = 40 + 230 * r.random(30000) ** .8; q = np.stack([np.cos(a) * d, np.sin(a) * d], 1); q = q[(to_lane(q[:, 0], q[:, 1]) > 3.5) & free(q, .5) & (in_field(q[:, 0], q[:, 1]) < .1)]; copies('Tussocks', big, q, pl, (.6, 1.6), 31, .15)
    corn = [blades(f'Corn {i}', 'corn', 15, .82, .075, .0024, 40 + i, .55 + .25 * i, True, 8) for i in range(4)]; gx = np.arange(FIELD[0], FIELD[1], .27); gy = np.arange(FIELD[2], FIELD[3], .20); X, Y = np.meshgrid(gx, gy); q = np.stack([X.ravel(), Y.ravel()], 1) + r.normal(0, .06, (X.size, 2)); hole = fbm(q / 4.5, 3, 44); q = q[(in_field(q[:, 0], q[:, 1]) > .6) & (r.random(len(q)) < .86 - .75 * sm(.05, .45, hole))]
    for i in range(4): copies(f'Corn field {i}', corn[i], q[i::4], pl, (.7, 1.12), 50 + i, .17)
    st = []
    for i in range(3): b = Bag(); v, f = rock(200 + i, .10, .7); b.add('stone', v, f); st += b.make(f'Stone {i}', mk)
    q = r.uniform(-1, 1, (3600, 2)) * 60; q = q[free(q)]; [copies(f'Stones {i}', st[i], q[i::3], pl, (.12, .9), 60 + i, .5, sink=.02) for i in range(3)]
    T = [tree(f'Oak {i}', 70 + i, 9 + 1.5 * i) for i in range(3)]; tr = coll('Village trees', top); near = [(-24, 29, 0), (27, 27, 1), (-29, -10, 2), (28, -31, 1), (-22, -52, 0), (20, -60, 2), (-45, 40, 1), (12, 58, 0), (47, 44, 2), (-52, -8, 1), (-16, 60, 2)]
    for i, (x, y, k) in enumerate(near): group_of(f'Tree {i}', T[k], tr, (x, y, at(x, y) - .1), i * 1.7, .85 + .1 * (i % 4))
    n = far_trees * 3; a = r.uniform(0, 6.283, n); d = 75 + 1900 * r.random(n) ** 1.5; q = np.stack([np.cos(a) * d, np.sin(a) * d], 1); wood_ = fbm(q / 170, 3, 90); q = q[(wood_ > .06) & (to_lane(q[:, 0], q[:, 1]) > 7) & (in_field(q[:, 0], q[:, 1]) < .1)][:far_trees]
    for i in range(3):
        for part in T[i]: copies(f'Wood {i} {part.name}', part, q[i::3], tr, (.7, 1.35), 80 + i, .05, sink=.2)
    return top
