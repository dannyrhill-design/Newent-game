"""Shot 36: the Forsaken's face fills the screen, and he says one word. Usage: kneel.py <file.blend> [still.jpg seconds width samples]"""
from kit import *
from sdf_noise import cKDTree, noise, smooth
SHOT = '36 kneel'; SAY = 2.3   # the word begins this long into the shot
PIVOT = np.array([0, 1.838, .035]); EYE = np.array([.0335, 1.868, .128])
up = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)   # from the axes he was sculpted in to Blender's
gauss = lambda v, at, r: np.exp(-(((v - np.asarray(at)) / r) ** 2).sum(1))


def hanging(v):
    """How far each point goes with the jaw, 0 to 1."""
    a = np.degrees(np.arctan2(v[:, 1] - PIVOT[1], v[:, 2] - PIVOT[2])); ax = np.abs(v[:, 0]); w = 2.2 + 13 * np.maximum(smooth(.028, .062, ax), smooth(.125, .085, v[:, 2])); low = -27.4 - 5 * smooth(.03, .065, ax); return smooth(low + w, low - w, a) * smooth(1.655, 1.725, v[:, 1] + (v[:, 2] - .09) * .9) * (v[:, 2] > PIVOT[2] - .01)
def drop(v, w, deg): a = np.radians(deg) * w; y, z = v[:, 1] - PIVOT[1], v[:, 2] - PIVOT[2]; return np.stack([v[:, 0], PIVOT[1] + y * np.cos(a) - z * np.sin(a), PIVOT[2] + y * np.sin(a) + z * np.cos(a) - .004 * w * deg / 12], 1)
def faces(v):
    """The movements his skin can make: {name: where every point goes}."""
    s = np.sign(v[:, 0]) + (v[:, 0] == 0); wide = sum(gauss(v, (k * .036, 1.781, .130), .021)[:, None] * [k * .0085, .0035, -.0045] for k in (1, -1)); wide = wide + (gauss(v, (0, 1.7950, .160), (.030, .009, .03)) * .0025)[:, None] * [0, 1, 0] - (gauss(v, (0, 1.7640, .155), (.030, .008, .03)) * .0025)[:, None] * [0, 1, 0]
    sneer = sum(gauss(v, (k * .017, 1.802, .155), (.013, .012, .03))[:, None] * [k * .001, .0060, .0010] + gauss(v, (k * .045, 1.835, .125), (.018, .016, .03))[:, None] * [0, .0045, .0035] for k in (1, -1)); brow = sum(gauss(v, (k * .014, 1.893, .155), (.014, .011, .04))[:, None] * [-k * .0040, -.0060, .0035] for k in (1, -1))
    return dict(Jaw=drop(v, hanging(v), 12), Wide=v + wide, Sneer=v + sneer, Brow=v + brow)


def skin():
    m, nt = material('Dead skin'); p = nt.attr('rest').outputs['Vector']; col = nt.attr('col').outputs['Vector']; wet = nt.attr('wet').outputs['Fac']; dead = nt.attr('dead').outputs['Fac']
    pore = nt.add('ShaderNodeTexVoronoi', {'Vector': p, 'Scale': 1250.}); pit = nt.ss(pore.outputs['Distance'], .42, .05); some = nt.ss(nt.noise(p, 60, 3), .35, .65); fine = nt.noise(p, 2600, 4, .65); grain_ = nt.noise(p, 640, 5, .62); blot = nt.noise(p, 210, 5, .6); lines = nt.add('ShaderNodeTexVoronoi', {'Vector': scaled(nt, p, (1, 1.7, 1)), 'Scale': 900.}, feature='DISTANCE_TO_EDGE').outputs[0]; fold = nt.ss(lines, .09, .0)
    c = times_(nt, col, nt.m('ADD', .62, nt.m('ADD', nt.m('MULTIPLY', blot, .5), nt.m('MULTIPLY', grain_, .28)))); c = nt.mix(nt.m('MULTIPLY', nt.m('MULTIPLY', pit, some), .55), c, (.10, .06, .05)); red = nt.ss(nt.noise(p, 330, 4, .7), .60, .74); c = nt.mix(nt.m('MULTIPLY', red, .35), c, (.32, .07, .05))
    h = nt.m('ADD', nt.m('ADD', nt.m('MULTIPLY', pit, nt.m('MULTIPLY', some, -.00016)), nt.m('MULTIPLY', fold, -.00006)), nt.m('ADD', nt.m('MULTIPLY', grain_, .00034), nt.m('MULTIPLY', fine, .00006))); h = nt.m('ADD', h, nt.m('MULTIPLY', nt.m('MULTIPLY', dead, nt.noise(p, 480, 6, .72)), .0011)); bu = nt.add('ShaderNodeBump', {'Height': h, 'Strength': 1., 'Distance': 1.})
    sheen = nt.ss(nt.noise(p, 95, 4, .6), .38, .66); w = nt.m('MAXIMUM', wet, nt.m('MULTIPLY', sheen, .55)); rough = nt.m('SUBTRACT', nt.m('ADD', .52, nt.m('MULTIPLY', grain_, .2)), nt.m('MULTIPLY', w, .30))
    b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rough, 'Normal': bu.outputs[0], 'Subsurface Weight': nt.m('MULTIPLY', nt.m('SUBTRACT', 1, dead), .42), 'Subsurface Scale': .0038, 'Coat Weight': nt.m('MULTIPLY', w, .8), 'Coat Roughness': .13, 'Specular IOR Level': .5}); b.inputs['Subsurface Radius'].default_value = (1., .35, .2); output(nt, b.outputs[0]); return m
def enamel():
    m, nt = material('Rotten teeth'); p = nt.attr('rest').outputs['Vector']; c = nt.attr('col').outputs['Vector']; g = nt.attr('gum').outputs['Fac']; n = nt.noise(scaled(nt, p, (1, .2, 1)), 1900, 4, .6); q = nt.noise(p, 700, 5, .7); c = times_(nt, c, nt.m('ADD', .6, nt.m('ADD', nt.m('MULTIPLY', n, .35), nt.m('MULTIPLY', q, .4)))); bu = nt.add('ShaderNodeBump', {'Height': nt.m('ADD', nt.m('MULTIPLY', n, .00012), nt.m('MULTIPLY', q, .0003)), 'Strength': 1., 'Distance': 1.})
    b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': nt.m('ADD', .16, nt.m('MULTIPLY', q, .3)), 'Normal': bu.outputs[0], 'Subsurface Weight': .35, 'Subsurface Scale': .0025, 'Coat Weight': .7, 'Coat Roughness': .06}); output(nt, b.outputs[0]); return m
def flesh(name, col, rough=.3):
    m, nt = material(name); p = nt.add('ShaderNodeTexCoord').outputs['Object']; n = nt.noise(p, 420, 5, .7); q = nt.add('ShaderNodeTexVoronoi', {'Vector': p, 'Scale': 900.}).outputs[0]; c = times_(nt, (*col, 1), nt.m('ADD', .5, n)); bu = nt.add('ShaderNodeBump', {'Height': nt.m('ADD', nt.m('MULTIPLY', n, .0004), nt.m('MULTIPLY', q, .0003)), 'Strength': 1., 'Distance': 1.}); b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rough, 'Normal': bu.outputs[0], 'Subsurface Weight': .4, 'Subsurface Scale': .004, 'Coat Weight': .8, 'Coat Roughness': .08}); output(nt, b.outputs[0]); return m
def eye():
    """A drowned eye that something burns behind. The iris looks along -y."""
    m, nt = material('Eye'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; s = nt.add('ShaderNodeSeparateXYZ', {0: p}); r = nt.m('DIVIDE', nt.m('SQRT', nt.m('ADD', nt.m('POWER', s.outputs[0], 2), nt.m('POWER', s.outputs[2], 2))), .0150); front = nt.m('LESS_THAN', s.outputs[1], 0); a = nt.m('ARCTAN2', s.outputs[2], s.outputs[0]); ray = nt.noise(nt.add('ShaderNodeCombineXYZ', {0: nt.m('MULTIPLY', nt.m('SINE', a), 9), 1: nt.m('MULTIPLY', nt.m('COSINE', a), 9), 2: nt.m('MULTIPLY', r, 1.6)}).outputs[0], 1., 5, .7)
    vein = nt.ss(nt.add('ShaderNodeTexVoronoi', {'Vector': nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, 260), 1: scaled(nt, nt.add('ShaderNodeTexNoise', {'Vector': p, 'Scale': 380.}).outputs[1], 1.5)}).outputs[0], 'Scale': 1.}, feature='DISTANCE_TO_EDGE').outputs[0], .07, .0); white = nt.mix(nt.noise(p, 180, 4), (.42, .33, .17), (.60, .53, .38)); white = nt.mix(nt.m('MULTIPLY', vein, nt.ss(r, .35, .9)), white, (.30, .025, .015)); white = nt.mix(nt.ss(r, .55, 1.), white, (.22, .05, .03))
    iris = nt.mix(ray, (.035, .008, .003), (.42, .13, .03)); iris = nt.mix(nt.ss(r, .27, .40), iris, (.02, .008, .004)); inside = nt.m('MULTIPLY', nt.ss(nt.m('ADD', r, nt.m('MULTIPLY', ray, .06)), .46, .41), front); col = nt.mix(inside, white, iris); pupil = nt.m('MULTIPLY', nt.ss(nt.m('ADD', r, nt.m('MULTIPLY', ray, .05)), .19, .15), front); col = nt.mix(pupil, col, (.002, .001, .001))
    burn = nt.m('MULTIPLY', nt.m('MULTIPLY', inside, nt.m('MULTIPLY', nt.ss(r, .36, .15), nt.m('POWER', ray, 4.))), nt.m('MULTIPLY', nt.m('SUBTRACT', 1, pupil), nt.attr('burn', 'OBJECT').outputs['Fac'])); cloud = nt.m('MULTIPLY', nt.ss(nt.noise(p, 150, 5, .7), .5, .8), .35); col = nt.mix(nt.m('MULTIPLY', cloud, inside), col, (.45, .42, .36))
    b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': .35, 'Subsurface Weight': .3, 'Subsurface Scale': .003, 'Coat Weight': 1., 'Coat Roughness': .02, 'Coat IOR': 1.38, 'Emission Color': (1, .20, .025, 1), 'Emission Strength': burn}); output(nt, b.outputs[0]); return m
def water(name='Sweat', col=(1, 1, 1), rough=.0):
    m, nt = material(name); g = nt.add('ShaderNodeBsdfGlass', {'Color': (*col, 1), 'Roughness': rough, 'IOR': 1.34}); lp = nt.add('ShaderNodeLightPath').outputs['Is Shadow Ray']; output(nt, nt.add('ShaderNodeMixShader', {0: lp, 1: g.outputs[0], 2: nt.add('ShaderNodeBsdfTransparent', {'Color': (.96, .96, .96, 1)}).outputs[0]}).outputs[0]); return m
def hair():
    m, nt = material('Lank hair'); h = nt.add('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; r = nt.add('ShaderNodeHairInfo').outputs['Random']; nt.put(h.inputs['Color'], nt.mix(r, (.012, .010, .008), (.085, .075, .06))); h.inputs['Roughness'].default_value = .22; h.inputs['Radial Roughness'].default_value = .3; output(nt, h.outputs[0]); return m


def beads(v, n, wet, r):
    """Sweat: where each drop sits, which way is out, how big it is."""
    ax = np.abs(v[:, 0]); seen = (v[:, 2] > .03) & (n[:, 2] > .05); like = smooth(1.885, 1.91, v[:, 1]) * 1.2 + .55 * gauss(v, (0, 1.803, .165), (.026, .009, .03)) + .4 * smooth(.02, .04, ax) * smooth(1.80, 1.84, v[:, 1]) + .10 + .3 * gauss(v, (0, 1.735, .14), (.03, .015, .05)); like = like * (.15 + smooth(.42, .6, noise(v, 55, 71, 2))) * seen; i = r.choice(len(v), 5200, False, like / like.sum()); size = .00027 * np.exp(r.normal(0, .55, len(i))) * (1 + 3. * (r.random(len(i)) < .05)); size = np.clip(size, 0.00014, .0017); keep = []
    for k in np.argsort(-size):   # big ones have drunk the small ones beside them
        if len(keep) == 0 or cKDTree(v[i[keep]]).query(v[i[k]])[0] > size[k] * 1.3 + size[keep[-1]]: keep.append(k)
        if len(keep) > 2600: break
    return i[keep], size[keep]
def sweat(c, v, n, wet, bind, r):
    """The drops as one mesh that goes with the skin (`bind` makes the same shape keys from the points they sit on)."""
    i, size = beads(v, n, wet, r); a = np.linspace(0, 2 * np.pi, 13)[:-1]; ring = [(1., 0.), (.93, .34), (.72, .60), (.40, .76)]; dome = np.array([(x * np.cos(q), x * np.sin(q), h) for x, h in ring for q in a] + [(0, 0, .80), (0, 0, -.25)]); m = 12; F = [(j * m + k, j * m + (k + 1) % m, (j + 1) * m + (k + 1) % m) for j in range(3) for k in range(m)] + [(j * m + k, (j + 1) * m + (k + 1) % m, (j + 1) * m + k) for j in range(3) for k in range(m)] + [(36 + k, 36 + (k + 1) % m, 48) for k in range(m)] + [((k + 1) % m, k, 49) for k in range(m)]; F = np.array(F)
    P = []; own = []
    for k, (j, s) in enumerate(zip(i, size)):
        z = n[j]; down = np.array([0, -1., 0]); y = down - z * (down @ z); y /= np.linalg.norm(y) + 1e-6; x = np.cross(y, z); d = dome.copy(); sag = 1 + 1.1 * smooth(.0004, .0011, s); d[:, 1] = np.where(d[:, 1] > 0, d[:, 1], d[:, 1] * sag); P.append(v[j] - z * s * .12 + (d * s) @ np.stack([x, y, z])); own.append(np.full(len(d), j))
    P = np.concatenate(P); own = np.concatenate(own); F = np.concatenate([F + 50 * k for k in range(len(i))]); o = surface('Sweat', up(P), F, water(), coll=c); keyed(o, P, {q: P + (w[own] - v[own]) for q, w in bind.items()}); return o
def runs(c, tree, v, n, r):
    """A few drops that have grown too heavy: each runs down the skin and leaves a wet line."""
    W = water('Running sweat'); out = []
    for x, y, t0, sp in ((.026, 1.930, .2, .020), (-.012, 1.925, 1.6, .026), (-.047, 1.900, .0, .014), (.052, 1.872, 1.1, .017), (-.030, 1.845, 2.6, .019)):
        q = np.array([x, y, .19]); path = []
        for k in range(150):
            d, j = tree.query(q, k=14); p = v[j].mean(0); nn = n[j].mean(0); nn /= np.linalg.norm(nn); path.append(p + nn * .0001); g = np.array([.18 * np.sin(k * .23 + x * 90), -1, 0]); g -= nn * (g @ nn); q = p + g / np.linalg.norm(g) * .00045
        path = np.array(path); cu = bpy.data.curves.new('Run', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .00055; cu.bevel_resolution = 4; sp_ = cu.splines.new('POLY'); sp_.points.add(len(path) - 1); u = up(path); sp_.points.foreach_set('co', np.c_[u, np.ones(len(u))].ravel()); sp_.points.foreach_set('radius', np.linspace(.35, .9, len(path)) * (1 + .25 * np.sin(np.arange(len(path)) * .4))); cu.use_fill_caps = True; o = bpy.data.objects.new('Run', cu); cu.materials.append(W); c.objects.link(o); L = 150 * .00045; key(cu, 'bevel_factor_end', [(T(max(0, t0)), .12), (T(t0 + L / sp), 1.)]); out.append(o)
        me = bpy.data.meshes.new('Drop'); import bmesh; b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=24, v_segments=14, radius=.00115); b.to_mesh(me); b.free(); me.shade_smooth(); me.materials.append(W); dr = bpy.data.objects.new('Drop', me); dr.scale = (1, .75, 1.35); c.objects.link(dr); fr = np.arange(1, 160); k = np.interp((fr - T(t0)) / (L / sp * 24), [0, 1], [.12, .995]) * 149; bake(dr, fr, {'location': np.stack([np.interp(k, np.arange(150), u[:, d]) for d in range(3)], 1)}); out.append(dr)
    return out
def keyed(o, base, shapes):
    o.shape_key_add(name='Basis')
    for q, w in shapes.items(): k = o.shape_key_add(name=q, from_mix=False); k.points.foreach_set('co', up(w).astype(np.float32).ravel()); k.slider_max = 2; k.slider_min = -1


def locks(v, n, r):
    """Thin wet hair: clumps from the scalp that hang over the temples and cheeks, brows, lashes and a dead man's beard."""
    tree = cKDTree(v); long, short, low = [], [], []
    ax = np.abs(v[:, 0]); sc = np.flatnonzero((v[:, 1] > 1.925) & ((v[:, 2] < .115) | (ax > .035)) & (n[:, 1] > -.2) & (noise(v, 34, 91, 2) > .46)); K = 34
    for j in r.choice(sc, 330):
        a = v[j]; L = r.uniform(.07, .24); side = np.sign(a[0]) or 1; fwd = a[2] > .03; P = np.zeros((K, 3)); q = a - n[j] * .002; d = n[j] * .6 + np.array([side * .5, .1, .25 if fwd else -.4]); d /= np.linalg.norm(d)
        for k in range(K):   # it falls, lies on what it meets, and goes on
            P[k] = q; d = d * .80 + np.array([.07 * np.sin(k * .5 + j), -.34, .02 * np.cos(k * .4 + j)]); d /= np.linalg.norm(d); q = q + d * L / K; dist, m = tree.query(q); off = (q - v[m]) @ n[m]
            if off < .0014 and dist < .02: q = q + n[m] * (.0014 - off)
        m = r.integers(9, 34); sp = r.normal(0, .0016, (m, 1, 3)) * np.interp(np.linspace(0, 1, K), [0, .25, .8, 1], [1.6, .75, .35, 1.])[None, :, None]; cut = r.uniform(.7, 1, (m, 1)); t = np.linspace(0, 1, K)[None] * cut * (K - 1); lo = np.minimum(t.astype(int), K - 2); fr = (t - lo)[..., None]; B = P[lo] * (1 - fr) + P[lo + 1] * fr + sp + .0005 * np.sin(t[..., None] * r.uniform(.3, .9, (m, 1, 3)) + r.uniform(0, 6, (m, 1, 3))); long.append(B)
    def tuft(at, d, L, bend, k=8): t = np.linspace(0, 1, k)[:, None]; return at + d * L * t + bend * L * t ** 2
    for s in (1, -1):
        for _ in range(120): x = r.uniform(.008, .060); y = 1.8935 + .006 * np.sin(x * 45) + r.normal(0, .0022); j = tree.query([s * x, y, .17])[1]; short.append(tuft(v[j] - n[j] * .0008, n[j] * .55 + [s * .75, .25, 0], r.uniform(.006, .015), np.array([s * .2, -.5, 0])))
        for _ in range(34): x = r.uniform(-.018, .020); j = tree.query([s * (.0335 + x), 1.868 + .0165 * math.sqrt(max(0, 1 - (x / .024) ** 2)), .150])[1]; short.append(tuft(v[j], n[j] * .8 + [s * .2, .3, .2], r.uniform(.004, .009), np.array([0, .45, 0])))
    be = np.flatnonzero((v[:, 1] < 1.768) & (v[:, 1] > 1.69) & (v[:, 2] > .04) & (n[:, 2] > -.2) & (noise(v, 48, 93, 2) > .5)); [low.append(tuft(v[j] - n[j] * .001, n[j] * .5 + [0, -.7, .1] + r.normal(0, .18, 3), r.uniform(.008, .045) * (1 + (abs(v[j, 0]) < .02)), np.array([r.normal(0, .3), -.5, -.1]), 12)) for j in r.choice(be, 620)]
    mu = np.flatnonzero((v[:, 1] < 1.808) & (v[:, 1] > 1.794) & (v[:, 2] > .12) & (ax < .036)); [short.append(tuft(v[j] - n[j] * .0008, n[j] * .4 + [np.sign(v[j, 0]) * .4, -.8, 0], r.uniform(.004, .013), np.array([0, -.3, 0]))) for j in r.choice(mu, 170)]
    return np.concatenate(long), np.array(short), np.array(low)


def build():
    from sdf_noise import normals
    s = stage(SHOT, fog=0, snow=0, sky=0., exposure=.35, look='AgX - Punchy'); s['room'] = 1.; c = s.collection; r = np.random.default_rng(3); z = np.load(f'{WORK}/face.npz'); v = z['v'].astype(np.float64); f = z['f']; n = normals(v.astype(np.float32), f).astype(np.float64); shapes = faces(v)
    F = surface('Forsaken face', up(v), f, skin(), dict(rest=v, col=z['col'], wet=z['wet'], dead=z['dead']), coll=c); keyed(F, v, shapes); tree = cKDTree(v)
    t = np.load(f'{WORK}/teeth.npz'); tv = t['v'].astype(np.float64); E = surface('Forsaken teeth', up(tv), t['f'], enamel(), dict(rest=tv, col=t['col'], gum=t['gum']), coll=c); keyed(E, tv, dict(Jaw=drop(tv, t['lower'].astype(float), 12)))
    # the tongue: a grey slug that rises to the teeth for the n and the l
    u, w = np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 2 * np.pi, 40, endpoint=False), indexing='ij'); a = .019 * np.sqrt(np.clip(1 - ((u - .35) / .66) ** 2, 0, 1)); G = lambda lift: np.stack([a * np.cos(w), 1.7600 + .0085 * np.sin(w) * np.sqrt(np.clip(a / .019, 0, 1)) - .0035 * np.exp(-(a * np.cos(w) / .003) ** 2) * (np.sin(w) > 0) + lift * .0225 * u ** 2.2, .062 + .074 * u - .005 * lift * u], -1).reshape(-1, 3); q = np.arange(60 * 40).reshape(60, 40); fc = np.stack([q[:-1], np.roll(q, -1, 1)[:-1], np.roll(q, -1, 1)[1:], q[1:]], -1).reshape(-1, 4); To = surface('Tongue', up(G(0)), fc, flesh('Tongue', (.17, .06, .065)), coll=c); g0 = G(0); keyed(To, g0, dict(Jaw=drop(g0, np.full(len(g0), .8), 12), Lift=G(1)))
    for sg in (1, -1):   # eyes
        me = bpy.data.meshes.new('Eye'); import bmesh; b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=96, v_segments=64, radius=.0162); b.to_mesh(me); b.free(); me.shade_smooth()
        for p in me.vertices:   # the clear bulge over the iris
            d = math.hypot(p.co.x, p.co.z)
            if p.co.y < 0 and d < .0078: p.co.y -= .0011 * (1 - (d / .0078) ** 2) ** 1.5
        me.materials.append(eye()); o = bpy.data.objects.new('Eye', me); o.location = up(np.array([EYE * [sg, 1, 1] + [0, .0005, -.0072]]))[0]; c.objects.link(o); o['burn'] = 1.; key(o, '["burn"]', [(1, 3.), (T(SAY - .5), 5.), (T(SAY + .25), 15.), (T(SAY + 1.4), 10.), (T(4.6), 9.)])
        jit = [(1, 3., 2.), (T(.7), 3., 2.), (T(.8), -2., 1.), (T(1.5), -1.8, 1.2), (T(1.58), 0., -1.), (T(6), 0., -.5)]; [key(o, 'rotation_euler', [(a_, math.radians(b_[k])) for a_, *b_ in jit], index=(2, 0)[k]) for k in (0, 1)]
    lo, sh, be = locks(v, n, r); H = hair(); strands('Lank hair', up(lo.reshape(-1, 3)).reshape(lo.shape), np.linspace(.000075, .000035, lo.shape[1]), H, c); strands('Brows and lashes', up(sh.reshape(-1, 3)).reshape(sh.shape), np.linspace(.000050, .000012, sh.shape[1]), H, c); B = strands('Beard', up(be.reshape(-1, 3)).reshape(be.shape), np.linspace(.000048, .000014, be.shape[1]), H, c)
    pv = bpy.data.objects.new('Jaw joint', None); pv.location = up(PIVOT[None])[0]; c.objects.link(pv); B.parent = pv; B.location = -Vector(pv.location)
    # the word: breath in, n, ee, l, and the mouth left a little open
    k = lambda ob, name, pts: name in ob.data.shape_keys.key_blocks and key(ob.data.shape_keys.key_blocks[name], 'value', [(T(a_), b_) for a_, b_ in pts])
    Sw = sweat(c, v, n, z['wet'], shapes, r); runs(c, tree, v, n, r); q = SAY; jaw = [(0, .10), (.9, .12), (q - .75, .42), (q - .12, .30), (q + .10, .22), (q + .38, .50), (q + .85, .44), (q + 1.12, .30), (q + 1.45, .46), (5.4, .20)]
    for ob in (F, E, To, Sw):
        k(ob, 'Jaw', jaw); k(ob, 'Wide', [(0, .1), (q - .1, .05), (q + .12, .3), (q + .40, 1.35), (q + .9, 1.1), (q + 1.2, .35), (5.4, .2)]); k(ob, 'Sneer', [(0, 0.), (q - .6, .15), (q + .3, 1.), (q + 1.0, .85), (q + 1.6, .35), (5.4, .3)]); k(ob, 'Brow', [(0, 0.), (q - .3, .3), (q + .3, 1.2), (q + 1.6, .8), (5.4, .7)]); k(ob, 'Lift', [(0, 0.), (q - .35, 0.), (q - .05, 1.), (q + .12, 1.), (q + .32, .12), (q + .82, .15), (q + 1.05, 1.), (q + 1.3, .9), (q + 1.6, .0)])
    key(pv, 'rotation_euler', [(T(a_), math.radians(12 * b_)) for a_, b_ in jaw], index=0)
    import json   # crown and mantle, dark and out of focus
    bz = np.load(f'{FORSAKEN}/bone.npz'); kind = np.load(f'{FORSAKEN}/bone-kinds.npz')['kind']; keep_ = (kind == 0)[bz['f']].all(1); part = lambda nm, vv, ff, cc, rr: surface(nm, up(vv), ff, plain(nm, rr), dict(col=cc, rest=vv), coll=c); part('Crown', bz['v'], bz['f'][keep_], bz['col'], .5)
    for nm in ('mantle', 'hands'): m = np.load(f'{FORSAKEN}/{nm}.npz'); part(nm.title(), m['v'], m['f'], m['col'] * .8, .7)
    P = lambda x, y, z_: Vector((x, -z_, y)); area(c, P(.42, 2.16, .62), P(0, 1.85, .1), (1, .78, .56), 5.2, .22, 'Key'); area(c, P(-.62, 1.95, .05), P(0, 1.85, .08), (.42, .62, 1), 5., .25, 'Cold side'); area(c, P(.05, 1.42, .50), P(0, 1.8, .12), (1, .30, .09), 2.6, .25, 'Glow from below'); area(c, P(.30, 2.25, -.45), P(0, 1.9, 0), (.65, .8, 1), 5, .25, 'Back')
    head = [(1, (.13, 1.800, 1.22), (.006, 1.850, .10)), (T(SAY - .2), (.085, 1.785, .92), (.004, 1.812, .11)), (T(SAY + .5), (.070, 1.782, .82), (.003, 1.805, .11)), (T(5.6), (.055, 1.780, .76), (.002, 1.803, .11))]; cam = camera(s, 'Kneel', head, 85, fstop=9., hand=.012)
    a0, b0 = SPAN[SHOT]; n_ = s.frame_end; foc = np.linalg.norm(np.array([.0, 0, 0]))
    d = [np.linalg.norm(np.array(e) - np.array([.012, 1.83, .152])) for _, e, _ in head]; fr = np.arange(1, n_ + 1); [cam.data.animation_data.action.layers[0].strips[0].channelbags[0].fcurves.remove(q_) for q_ in list(curves(cam.data)) if 'focus' in q_.data_path]; bake(cam.data.dof, fr, {'focus_distance': np.interp(fr, [h[0] for h in head], d)[:, None]}, owner=cam.data, prefix='dof.'); s['fade'] = 1.; s['fade_out'] = [4.6, 5.5]; return s
def plain(name, rough):
    m, nt = material(name); c = nt.attr('col').outputs['Vector']; p = nt.attr('rest').outputs['Vector']; n = nt.noise(p, 700, 5, .6); w = nt.noise(p, 60, 5, .65); c = times_(nt, c, nt.m('ADD', .45, nt.m('ADD', nt.m('MULTIPLY', n, .5), nt.m('MULTIPLY', w, .6)))); b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rough, 'Normal': nt.add('ShaderNodeBump', {'Height': nt.m('ADD', nt.m('MULTIPLY', n, .0005), nt.m('MULTIPLY', w, .002)), 'Distance': 1.}).outputs[0]}); output(nt, b.outputs[0]); return m
FORSAKEN = os.environ.get('FORSAKEN_WORK', os.path.join(HERE, '..', '..', 'forsaken', 'work'))
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); s = build(); bpy.context.window.scene = s
    if len(sys.argv) > 2: [still(s, sys.argv[2].replace('.jpg', f'-{t}.jpg'), float(t), int(sys.argv[4]), int(sys.argv[5])) for t in sys.argv[3].split(',')]
    if sys.argv[1] != '-': bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[1]), compress=True)
