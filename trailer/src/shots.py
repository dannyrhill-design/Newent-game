"""Every shot of the trailer, in order. Times are seconds of the finished film; each shot is a scene of its own."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import *
from weather import snowfall, resize
import globe
FPS = 24; SHOTS = {}; ORDER = []
def shot(name, a, b):
    ORDER.append((name, a, b))
    def w(fn): SHOTS[name] = (fn, int(round((b - a) * FPS))); return fn
    return w
_bvh = {}
def G(x, z):
    """How high the ground is at (x, z)."""
    from mathutils.bvhtree import BVHTree
    if not _bvh:
        me = bpy.data.objects['Ground'].data; P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); from scipy.spatial import cKDTree; P = P.reshape(-1, 3); _bvh['P'] = P; _bvh['T'] = cKDTree(P[:, :2])
    d, i = _bvh['T'].query((x, -z), k=4); w = 1 / (d + .01); return float((_bvh['P'][i, 2] * w).sum() / w.sum())
g = lambda x, z, h=0.: (x, G(x, z) + h, z)
def town(name, n, **k):
    s = scene(name, n, **{**dict(fog=.007, exposure=1.75, fog_colour=(.018, .028, .046)), **k}); s.collection.children.link(bpy.data.collections['Town']); return s
def own(s, name=None): c = bpy.data.collections.new(name or f'{s.name} things'); s.collection.children.link(c); return c
def shambles(x, z, h): X, Z = 51 + .8827 * x + .4699 * z, -45 - .4699 * x + .8827 * z; return g(X, Z, h)
ACTS = {}

@shot('01 market house', 0, 11)
def market(s, n):
    s = town(s, n); moonlight(s, 1.9); camera(s, 'Market', [(1, (22, .9, 9.5), (1, 3.4, -2)), (n, (15.2, 1.9, 7.6), (0, 3.7, -2))], 27, hand=.5); snowfall(s); return s
@shot('02 church street', 11, 20)
def street(s, n):
    s = town(s, n); moonlight(s, 2.0); camera(s, 'Street', [(1, (36, .75, -27.5), (88, 4, -66)), (90, (56, 1.6, -43), (98, 6, -86)), (155, (68, 7, -49.4), (96, 9, -110)), (n, (70, 19, -47), (92, 10, -122))], 26, ease=True); snowfall(s); return s
@shot('03 st marys', 20, 28)
def church(s, n):
    s = town(s, n, fog=.010); moonlight(s, 2.4); camera(s, 'Church', [(1, g(101.5, -94.5, 1.4), (91, 8.5, -118)), (n, g(97, -98, 2.2), (89, 15, -119))], 24, hand=.4); snowfall(s); return s
@shot('04 shambles', 28, 36)
def lanes(s, n):
    s = town(s, n, fog=.016, exposure=2.1); moonlight(s, 1.6); c = own(s); [lamp(c, V(*shambles(x, z, 2.7)), col, k * .4, .08, 'Lane lantern', 14) for x, z, col, k in ((-.8, -21.5, (1, .5, .18), 9), (-8.5, -23.0, (1, .55, .2), 9), (-14.6, -21.6, (.5, 1, .6), 9), (-19.5, -22.6, (1, .45, .16), 12))]; camera(s, 'Shambles', [(1, shambles(3.4, -22.2, 1.5), shambles(-6, -22.2, 2.0)), (n * .55, shambles(-4.5, -22.3, 1.5), shambles(-15, -22.3, 2.6)), (n, shambles(-12.5, -22.3, 1.6), shambles(-22, -22.0, 3.2))], 21, hand=.9); snowfall(s, 5000, size=.007); return s
def lit_tree(s, c, i, k=1.):
    f = places_()['faces'][i]; d = (math.sin(f['yaw']), math.cos(f['yaw'])); h = 1.65 * f['s']; P = lambda r, side=0, up=0: (f['x'] + d[0] * r + d[1] * side, f['y'] + h + up, f['z'] + d[1] * r - d[0] * side)
    spot(c, V(*P(3.2, 1.6, -1.2)), V(*P(.3)), (.45, 1, .55), 55 * k, .55, .8, .25, 'Tree glow'); spot(c, V(*P(3.6, -2.4, 2.2)), V(*P(.3)), (.55, .7, 1), 40 * k, .5, .8, .3, 'Tree moon'); return P
def places_(): return ACTS.setdefault('places', json.load(open(where.PLACES)))
def speak(ob, n, says, frown=.55):
    """says: [(frame, how wide)]"""
    k = ob.data.shape_keys.key_blocks; ob.data.shape_keys.name += ''; mouth(ob, 'Open', [(1, .05)] + says + [(n, .1)]); mouth(ob, 'Frown', [(1, frown)] + [(f, frown + (.30 if i % 2 else -.1)) for i, (f, w) in enumerate(says[5::7])] + [(n, frown)])
def whispers(n, begins):
    """How wide the tree's mouth is, out of the loudness of the whispers themselves: a key every other frame."""
    import soundfile as sf; w = np.zeros(n + 60)
    for i, (at, _, _) in enumerate(json.load(open(f'{where.WORK}/snd/lines.json'))[-4:]):
        x, fs = sf.read(f'{where.WORK}/snd/whisper{i}.wav'); x = x if x.ndim == 1 else x.mean(1); k = fs // 24; e = np.sqrt((x[:len(x) // k * k].reshape(-1, k) ** 2).mean(1)); a = int(round((at - begins) * 24)); m = min(len(e), len(w) - a); w[a:a + m] = np.maximum(w[a:a + m], np.clip(e[:m] / np.percentile(e, 92), 0, 1))
    w = np.convolve(w, [.2, .6, .2], 'same'); return [(f, float(.06 + .94 * w[f])) for f in range(3, n - 2, 2)]
@shot('05 living forest', 36, 46)
def forest(s, n):
    s = town(s, n, fog=.024, fog_colour=(.016, .032, .034), exposure=1.8, snow=.30); moonlight(s, 1.6); c = own(s); P = lit_tree(s, c, 1, .4); speak(bpy.data.objects['Tree 1'], n, whispers(n, 36))
    camera(s, 'Forest', [(1, P(9.5, 2.6, .3), P(0, .3, .3)), (n * .5, P(4.4, .7, -.1), P(0, 0, .05)), (n, P(2.5, -.2, 0), P(0, 0, 0))], 28, hand=.7); snowfall(s, 5000); return s
def scare(s, c, who, at, yaw, pose, pole=None):
    m = model('scarecrows.glb'); a = put(c, m.parts[f'scarecrow-{who}'], at, yaw, name=f'Scarecrow {who}'); play(a[f'scarecrow-{who}'], m.acts[f'{pose}-{who}'], repeat=1); return a
def field(): return [i for i in places_()['items'] if i['ground'] == 'butts' and i['name'] == 'scarecrow-pole' and not i.get('stray')]
def crows(s, c, about, n, start=1, count=9, seed=2):
    m = model('scarecrows.glb'); r = np.random.default_rng(seed)
    for k in range(count):
        q = put(c, m.parts['crow'], (0, 0, 0), 0, 1.15, skip=('crow-folded', 'crow-legs'), name='Flying crow'); a0 = r.uniform(0, 6.3); d = np.array([math.sin(a0), math.cos(a0)]); p0 = np.array(about) + [r.uniform(-4, 4), 0, r.uniform(-4, 4)]; sp = r.uniform(5, 7.5); up = r.uniform(1.6, 2.8); f = np.arange(start, n + 1); t = (f - start) / 24; L = np.array([V(p0[0] + d[0] * sp * x, p0[1] + .3 + up * x, p0[2] + d[1] * sp * x) for x in t]); bake(q['at'], f, {'location': L}); q['at'].rotation_euler = (0, 0, a0)
        ph = r.uniform(0, 6); w = np.sin(t * 2 * math.pi * 3.8 + ph)[:, None]
        for nm, sg in (('crow-wing-l', 1), ('crow-wing-r', -1), ('crow-tip-l', 1), ('crow-tip-r', -1)):
            if nm in q: o = q[nm]; o.rotation_mode = 'XYZ'; bake(o, f, {'rotation_euler': np.c_[np.zeros(len(f)), -sg * (.75 if 'wing' in nm else .5) * (w if 'wing' in nm else np.sin(t * 2 * math.pi * 3.8 + ph - .8)[:, None]), np.zeros(len(f))]})
@shot('06 scarecrows a', 46, 49.5)
def scarecrows(s, n, near=False):
    s = town(s, n, fog=.020, exposure=1.7); moonlight(s, 2.4, Vector((.55, .55, .5)).normalized()); c = own(s)
    F = field(); eye = (293, -152)
    for k, i in enumerate(F): 
        y = yaw_of(i['fx'], i['fz']); x, z = i['x'] + i['fx'] * .2, i['z'] + i['fz'] * .2; scare(s, c, k % 5 + 1, (x, i['y'], z), y, 'cross')
    crows(s, c, (276, G(276, -150) + 1, -150), n, 20)
    camera(s, 'Scarecrows', [(1, g(281.4, -149.0, 1.2), g(275.6, -146.0, 1.75)), (n, g(279.2, -147.2, 1.45), g(275.8, -145.6, 1.8))], 26, hand=.8); snowfall(s, 5000); return s
@shot('06 scarecrows b', 49.5, 53)
def scarecrows2(s, n):
    s = town(s, n, fog=.020, exposure=1.7); moonlight(s, 2.4, Vector((.55, .55, .5)).normalized()); c = own(s); e = (288.5, -149.4); T = [(1, 285.6, -150.6, 'reach'), (3, 284.2, -147.6, 'stoop'), (5, 282.6, -151.9, 'peer'), (2, 280.0, -149.3, 'stand')]
    for w, x, z, p in T: scare(s, c, w, g(x, z), yaw_of(e[0] - x, e[1] - z), p)
    spot(c, V(*g(290, -146.5, 2.6)), V(*g(284.5, -149.8, 1.4)), (.6, .75, 1), 60, .6, .8, .3); camera(s, 'Scarecrows close', [(1, g(288.5, -149.4, 1.55), g(284, -149.9, 1.4)), (n, g(287.5, -149.5, 1.6), g(284, -149.9, 1.45))], 30, hand=1.6); snowfall(s, 5000); return s
@shot('07 onion fayre', 53, 62)
def fayre(s, n):
    s = town(s, n, fog=.012, fog_colour=(.030, .030, .044), exposure=1.5); moonlight(s, 1.6); cx, cz = 109, -328.1; q = lambda a, r, h: g(cx + r * math.sin(a), cz + r * math.cos(a), h)
    camera(s, 'Fayre', [(1, q(3.05, 17, 1.0), g(cx, cz, 2.6)), (n * .5, q(2.62, 12.5, 1.5), g(cx, cz, 2.7)), (n, q(2.15, 9.5, 2.1), g(cx, cz, 2.6))], 24, hand=.5); snowfall(s); return s
def train(s, c, n, x0, speed=11.):
    m = model('train.glb'); T = ACTS.get('train'); f = np.arange(1, n + 1); y = lambda x: 4.62 - (98.5 - x) * (4.6 - .7) / 197
    for part, back in (('ghost-engine', 4.7), ('ghost-coach', 17.3), ('ghost-coach', 33.1)):
        a = put(c, m.parts[part], (0, 0, 0), yaw_of(-1, 0), name=f'Train {part}'); X = x0 - speed * (f - 1) / 24 + back; bake(a['at'], f, {'location': np.array([V(x, y(x), 62) for x in X])})
        for k, o in a.items():
            if 'axle' in k: r0 = o.rotation_euler.copy(); o.rotation_mode = 'XYZ'; bake(o, f, {'rotation_euler': np.c_[r0[0] + speed * (f - 1) / 24 / .705, np.full(n, r0[1]), np.full(n, r0[2])]})
        if part == 'ghost-engine':
            l = spot(c, Vector((0, -4.9, 2.9)), Vector((0, -40, .5)), (.75, 1, .85), 2600, .42, .7, .12, 'Engine lamp'); l.parent = a['at']; g2 = lamp(c, Vector((0, -5.3, 2.9)), (.7, 1, .85), 45, .2, 'Engine glow'); g2.parent = a['at']
            fb = lamp(c, Vector((0, 3.4, 1.9)), (1, .35, .1), 70, .3, 'Firebox'); fb.parent = a['at']
        else:
            for z in (-5, 0, 5): w = lamp(c, Vector((0, z, 2.3)), (.55, 1, .8), 26, .4, 'Carriage light'); w.parent = a['at']
@shot('08 ghost train', 62, 69)
def halt(s, n):
    s = town(s, n, fog=.016, fog_colour=(.022, .036, .044), exposure=1.6); moonlight(s, 1.4); c = own(s); train(s, c, n, 62, 12); camera(s, 'Halt', [(1, (-3.5, 4.75, 66.2), (30, 4.6, 62.6)), (n * .5, (-4.2, 4.8, 66.3), (18, 4.7, 62.4)), (n, (-5.0, 4.9, 66.5), (-22, 4.4, 61.5))], 25, hand=.8); snowfall(s); return s
def orbs(s, c, n, about, count=26, spread=(14, 2.2, 10), seed=5, near=None, light=True):
    """The small lights of the lake, wandering like fireflies."""
    r = np.random.default_rng(seed); m = bpy.data.materials.get('Orb')
    if not m: m = bpy.data.materials.new('Orb'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); f = nt.m('SUBTRACT', 1, nt.add('ShaderNodeLayerWeight', {'Blend': .5}).outputs['Facing']); k = nt.m('ADD', nt.m('MULTIPLY', nt.ss(f, .82, .97), 7.), nt.m('MULTIPLY', nt.m('POWER', nt.m('MAXIMUM', f, 0), 5), .9)); e = nt.add('ShaderNodeEmission', {'Color': nt.mix(nt.ss(f, .8, 1.), (1, .50, .13), (1, .80, .46)), 'Strength': k}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeAddShader', {0: e.outputs[0], 1: nt.add('ShaderNodeBsdfTransparent').outputs[0]}).outputs[0]); m.surface_render_method = 'BLENDED'  # a bright heart in a soft glow
    me = bpy.data.meshes.get('Orb')
    if not me: import bmesh; me = bpy.data.meshes.new('Orb'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=.13); b.to_mesh(me); b.free(); me.materials.append(m); me.shade_smooth()
    f = np.arange(1, n + 1); t = f / 24
    for k in range(count):
        o = bpy.data.objects.new('Orb', me); c.objects.link(o); o.visible_shadow = False; p = np.array(about) + r.uniform(-1, 1, 3) * spread; a = r.uniform(0, 6.3, 6); w = r.uniform(.35, .9, 6); X = p[0] + 1.1 * np.sin(t * w[0] + a[0]) + .4 * np.sin(t * 2.3 * w[1] + a[1]); Y = p[1] + .45 * np.sin(t * w[2] + a[2]) + .15 * np.sin(t * 2.9 * w[3] + a[3]); Z = p[2] + 1.1 * np.sin(t * w[4] + a[4]) + .4 * np.sin(t * 2.1 * w[5] + a[5]); bake(o, f, {'location': np.c_[X, -Z, Y]})
        if light and k % 2 == 0: l = lamp(c, Vector((0, 0, 0)), (1, .66, .26), 3.2, .05, 'Orb light', 12); l.parent = o
WATER = -4.09
def moon_at(s, k, turn, up):
    """The moon where the camera sees it over the water, and its light from there. Degrees: turn from east, height."""
    a, e = math.radians(turn), math.radians(up); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); s['moon'] = list(d); return moonlight(s, k, d)
@shot('09 lake a', 69, 75)
def lake(s, n):
    s = town(s, n, fog=.010, fog_colour=(.018, .030, .042), exposure=2.0); moon_at(s, 2.2, -7, 15); c = own(s); orbs(s, c, n, (119, WATER + 1.5, -230), 34, (13, 1.1, 11)); camera(s, 'Lake', [(1, (92, WATER + .5, -238), (140, WATER + 2.4, -226)), (n, (103, WATER + .9, -233), (150, WATER + 2.6, -221))], 26, hand=.4); water.lake(s, c); snowfall(s); return s
@shot('09 lake b tentacle', 75, 83)
def tentacle(s, n):
    s = town(s, n, fog=.010, fog_colour=(.018, .030, .042), exposure=2.0); moon_at(s, 2.4, -2, 17); c = own(s); m = model('lake-tentacle.glb'); at = (138, WATER, -222); e = (118, -229); a = put(c, m.parts['ArmRig'], at, yaw_of(e[0] - at[0], e[1] - at[2]) + .5, size=1.3, name='Tentacle'); rig = a['ArmRig']; r = m.acts['rise']; play(rig, r, 14, repeat=1); play(rig, m.acts['sway'], 14 + int(r.frame_range[1]), repeat=3)
    orbs(s, c, n, (128, WATER + 1.7, -226), 20, (8, 1.1, 7), 8); spot(c, V(124, WATER + 5, -206), V(138, WATER + 4, -222), (.55, .75, 1), 900, .4, .8, .5, 'Moon on the arm'); spot(c, V(122, WATER + 1.5, -238), V(138, WATER + 4, -222), (.5, .9, .75), 170, .4, .8, .5, 'Low light')
    camera(s, 'Tentacle', [(1, (117, WATER + .7, -229.6), (138, WATER + 1.4, -222)), (70, (118, WATER + .75, -229.2), (138, WATER + 2.6, -222)), (n, (121, WATER + .7, -228.2), (138, WATER + 5.4, -222))], 24, hand=1.0); water.lake(s, c, a['at']); snowfall(s); return s

def inside(s, n, pub, pts, lens, ex, only=None, **k):
    s = scene(s, n, fog=0, snow=0, sky=0., exposure=ex, look='AgX - Punchy', **k); 
    if pub not in ACTS: c, S, x = room(pub, 1.); people(c, pub); ACTS[pub] = c
    s.collection.children.link(ACTS[pub]); o = ROOM[pub]; camera(s, pub.title(), [(f, tuple(a + b for a, b in zip(o, e)), tuple(a + b for a, b in zip(o, t))) for f, e, t in pts], lens, hand=.4); return s
@shot('10 the george', 83, 88)
def george(s, n): return inside(s, n, 'roadhouse', [(1, (-4.6, 1.35, -10.2), (-2, 1.75, -17.4)), (n, (-1.7, 1.5, -13.0), (-2, 1.85, -17.3))], 30, -.55)
@shot('10 the black dog', 88, 93)
def blackdog(s, n):
    s = inside(s, n, 'tavern', [(1, (3.4, 1.5, -5.4), (.9, 1.0, -10)), (n, (2.6, 1.25, -5.9), (.6, 1.05, -10))], 27, .9)
    if 'fire' not in ACTS: ACTS['fire'] = 1; flames(ACTS['tavern'], [(177.21236 + 1.2 + x, 340.42 + y, -109.55 + z, w, h) for x, y, z, w, h in ((-.45, 0, .1, .7, 1.0), (.1, 0, 0, .95, 1.35), (.6, 0, .12, .65, .9), (-.1, 0, .25, .6, .7))])
    return s
@shot('10 the red lion', 93, 97.5)
def redlion(s, n):
    s = inside(s, n, 'gastro', [(1, (-5.6, 1.5, -4.2), (-9.6, 1.15, -7.4)), (n, (-6.3, 1.45, -5.4), (-9.8, 1.15, -8.0))], 28, .55); c = own(s); o = ROOM['gastro']
    for x, z, k in ((-5.0, -3.4, 9), (-9.5, -4.0, 7)): lamp(c, V(o[0] + x, o[1] + 2.7, o[2] + z), (1, .74, .46), k, .7, 'Soft light', 9)
    return s
def flames(c, L):
    m = bpy.data.materials.new('Flames'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); uv = nt.add('ShaderNodeSeparateXYZ', {0: nt.add('ShaderNodeUVMap', uv_map='UVMap').outputs[0]}); u, v = uv.outputs[0], uv.outputs[1]; t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; P = nt.add('ShaderNodeNewGeometry').outputs['Position']
    q = nt.add('ShaderNodeVectorMath', {0: P, 1: nt.add('ShaderNodeCombineXYZ', {2: nt.m('MULTIPLY', t, -1.9)}).outputs[0]}).outputs[0]; q = nt.add('ShaderNodeVectorMath', {0: q, 1: (3.4, 3.4, 1.7)}, operation='MULTIPLY').outputs[0]; no = nt.noise(q, 1., 4, .55); w = nt.m('ABSOLUTE', nt.m('SUBTRACT', u, .5)); sh = nt.m('SUBTRACT', nt.m('ADD', nt.m('MULTIPLY', nt.m('SUBTRACT', 1, v), .95), nt.m('MULTIPLY', nt.m('SUBTRACT', no, .5), 1.7)), nt.m('MULTIPLY', w, 1.9)); k = nt.m('MULTIPLY', nt.ss(sh, .12, .55), nt.ss(w, .5, .36))
    col = nt.mix(nt.ss(sh, .3, 1.), (1, .16, .02), (1, .62, .18)); e = nt.add('ShaderNodeEmission', {'Color': col, 'Strength': nt.m('MULTIPLY', k, 9)}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeAddShader', {0: e.outputs[0], 1: nt.add('ShaderNodeBsdfTransparent').outputs[0]}).outputs[0]); m.surface_render_method = 'BLENDED'
    for x, y, z, w_, h in L:
        me = bpy.data.meshes.new('Flame'); me.from_pydata([V(x - w_ / 2, y, z), V(x + w_ / 2, y, z), V(x + w_ / 2, y + h, z), V(x - w_ / 2, y + h, z)], [], [(0, 1, 2, 3)]); l = me.uv_layers.new(name='UVMap'); l.uv.foreach_set('vector', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(m); o = bpy.data.objects.new('Flame', me); o.visible_shadow = False; c.objects.link(o)

@shot('11 beast walks', 97.5, 103)
def beast(s, n):
    s = town(s, n, fog=.018, fog_colour=(.018, .032, .040), exposure=1.8); moonlight(s, 1.6, Vector((.3, .8, .5)).normalized()); c = own(s); m = model('beast-of-newent.glb'); x0, z0 = 47, -178.; d = (-.35, .937); y = yaw_of(*d); a = put(c, m.parts['BeastRig'], (x0, 0, z0), y, name='The Beast'); w = m.acts['walk_wave']; play(a['BeastRig'], w, 1, repeat=4); f = np.arange(1, n + 1); D = 1.07 * (f - 1) / 24; bake(a['at'], f, {'location': np.array([V(x0 + d[0] * q, G(x0 + d[0] * q, z0 + d[1] * q), z0 + d[1] * q) for q in D])})
    orbs(s, c, n, (x0 - 1, G(x0, z0) + 1.7, z0 + 3), 9, (2.2, .8, 3), 11); spot(c, V(*g(x0 + 5, z0 + 2, 3.8)), V(*g(x0 - 1, z0 + 3, 1.4)), (.6, .78, 1), 130, .6, .8, .3, 'Rim'); spot(c, V(*g(x0 - 1.5, z0 + 12, 2.6)), V(*g(x0 - 1.5, z0 + 4.5, 1.3)), (1, .72, .45), 70, .36, .8, .3, 'Warm')
    e = (x0 + d[0] * 11.5, z0 + d[1] * 11.5); camera(s, 'Beast', [(1, g(e[0] + .8, e[1], 1.1), g(x0, z0, 1.55)), (n, g(e[0] + .3, e[1] - .8, 1.15), g(x0 + d[0] * 5.5, z0 + d[1] * 5.5, 1.75))], 34, hand=.6); snowfall(s); return s
@shot('11 beast speaks', 103, 109)
def beastface(s, n):
    s = town(s, n, fog=.03, fog_colour=(.018, .034, .042), exposure=1.55); moonlight(s, 1.0, Vector((.3, .8, .5)).normalized()); c = own(s); m = model('beast-face.glb'); x, z = 46, -172.; y = yaw_of(-.35, .937); gy = G(x, z); a = put(c, m.parts['BeastRig'], (x, gy, z), y, name='The Beast close'); play(a['BeastRig'], m.acts['say_open'], 10, repeat=1); W = lambda X, Y, Z: (x + X * math.cos(y) + Z * math.sin(y), gy + Y, z - X * math.sin(y) + Z * math.cos(y))
    spot(c, V(*W(1.3, 2.7, 1.5)), V(*W(0, 1.85, .1)), (1, .82, .6), 13, .5, .8, .25, 'Key'); spot(c, V(*W(-1.6, 1.4, 1.2)), V(*W(0, 1.8, .1)), (.35, .75, 1), 7, .6, .8, .25, 'Fill'); spot(c, V(*W(-.8, 2.9, -1.2)), V(*W(0, 1.9, 0)), (.6, .8, 1), 26, .6, .8, .2, 'Back'); orbs(s, c, n, W(0, 1.9, -2.2), 7, (1.6, .6, .8), 4)
    camera(s, 'Beast face', [(1, W(.14, 1.86, 1.95), W(0, 1.86, .1)), (n, W(0, 1.88, 1.42), W(0, 1.865, .1))], 50, hand=.25, fstop=2.8); snowfall(s, 5000); return s

def dye(mt, col):
    """Curtains in another colour."""
    if 'drape' not in mt.name: return
    nt = NT(mt.node_tree); b = next(q for q in nt.n if q.type == 'BSDF_PRINCIPLED'); i = b.inputs['Base Color']
    for l in list(i.links): nt.l.remove(l)
    i.default_value = (*col, 1)
DOORS = dict(market=0, library=1, surgery=2, club=3, church=4)
def lobby(which):
    """One of the five small curtained rooms, in its own colour, with its table; -z goes in, the table is at z -4.5."""
    k = f'lobby {which}'
    if k in ACTS: return ACTS[k]
    p = json.load(open(f'{OUT}/maze/extra.json'))['PUZZLES'][DOORS[which]]; c = coll(k.title()); S = Set('lobby', snowy=False)
    if 'lobby' not in ACTS: ACTS['lobby'] = S
    S = ACTS['lobby']; S.mats = {q: v for q, v in S.mats.items() if q[0] != 2}; objs = [o for o in S.meta['objs']]
    for ob in S.plain(objs, k, c, tint={}):
        mt = ob.data.materials[0]
        dye(mt, p['tint'])
    lamp(c, V(0, 4.2, -4.5), p['glow'], 7, .3, 'Lobby glow'); spot(c, V(.6, 4.5, -3.4), V(0, .9, -4.5), (1, .86, .66), 120, .24, .5, .05, 'Lobby spotlight'); ACTS[k] = c, p; return ACTS[k]
def bloom(s, n, which, life, pts, lens, fstop=2.4, ex=.2):
    s = scene(s, n, fog=0, snow=0, sky=0., exposure=ex, look='AgX - Punchy'); c, p = lobby(which); s.collection.children.link(c); c2 = own(s); f = posy(p['flower'], c2, (0, 1.0, -4.5), size=1.); alive(f, life); camera(s, f'{p["flower"].title()}', pts, lens, fstop=fstop, hand=.2); return s
@shot('12 lobby', 109, 112)
def lobbyshot(s, n): return bloom(s, n, 'market', [(1, 0.)], [(1, (0, 1.65, -.7), (0, 1.35, -4.5)), (n, (0, 1.5, -1.9), (0, 1.2, -4.5))], 24, None)
def dress(rec, root, c):
    """What a recorded table needs beyond what the game drew."""
    if rec != 'river': return
    q = [o for o in root.children if o.type == 'MESH']; w = next(o for o in q if any(m and m.name.startswith('river (s)') for m in o.data.materials)); water.river_water(w.data.materials[0], next((o for o in q if o.get('boat')), None))
    l = bpy.data.lights.new('Night over the river', 'AREA'); l.shape = 'RECTANGLE'; l.size = 1.6; l.size_y = .5; l.energy = 24; l.color = (.6, .78, 1); l.diffuse_factor = .12; o = bpy.data.objects.new(l.name, l); o.location = V(.2, 1.75, -1.5); o.rotation_euler = (V(0, .8, 0) - o.location).to_track_quat('-Z', 'Y').to_euler(); c.objects.link(o)
def table(s, n, rec, from_, pts, lens, ex=.1, fstop=None):
    s = scene(s, n, fog=0, snow=0, sky=.0, exposure=ex, look='AgX - Punchy'); c = own(s); root = recording(rec, c, from_=from_)[0]; dress(rec, root, c); camera(s, rec.title(), pts, lens, hand=.25, fstop=fstop); return s
@shot('12 fortune teller', 112, 119)
def club(s, n): return table(s, n, 'club', 6, [(1, (.35, 1.42, 1.3), (0, 1.0, -.5)), (80, (.12, 1.33, .75), (0, 1.12, -.55)), (n, (0, 1.34, .74), (0, 1.12, -.6))], 30, -.1)
@shot('12 river', 119, 123.5)
def river(s, n): return table(s, n, 'river', 4, [(1, (-1.0, 1.15, .95), (-.25, .85, -.05)), (n, (.55, 1.22, 1.05), (.1, .82, -.05))], 32, .2)
@shot('12 antidote', 123.5, 127)
def pills(s, n): return table(s, n, 'pills', 14, [(1, (-.55, 1.25, .95), (0, .95, -.1)), (n, (-.05, 1.35, 1.0), (0, .98, -.1))], 34, .1)
@shot('12 picture', 127, 131.5)
def picture(s, n): return table(s, n, 'picture', 74, [(1, (.35, 1.75, .75), (0, .78, .02)), (n, (.0, 2.1, .25), (0, .77, 0))], 34, -.35)
@shot('12 maze', 131.5, 136.5)
def maze(s, n):
    s = scene(s, n, fog=.03, fog_colour=(.004, .010, .045), snow=0, fog_low=-3., sky=0., exposure=.5, look='AgX - Punchy'); c = own(s); S = Set('maze', snowy=False); x = json.load(open(f'{OUT}/maze/extra.json'))
    for ob in S.plain(S.meta['objs'], 'maze', c):
        for q in ob.data.materials:
            dye(q, (.03, .10, .62))
    for b in (b for b in x['bulbs'] if -8 < b[2] < -2): lamp(c, V(b[0], b[1] - .25, b[2]), (1, .78, .5), 7, .05, 'Maze bulb', 9).data.shadow_maximum_resolution = .01  # always the same detail, or the light flickers as the camera passes
    # only the lamps beside this passage: with all of them the shadows do not fit in the card's memory and light leaks in and out
    for x_ in range(-14, 16, 4): lamp(c, V(x_, 2.2, -5), (.62, .74, 1), .5, .5, 'Maze glow', 7).data.use_shadow = False
    camera(s, 'Maze', [(1, (13.6, 1.5, -5.0), (6, 1.45, -5.0)), (n * .6, (5.6, 1.5, -5.0), (-2, 1.4, -5.1)), (n, (-.4, 1.5, -5.0), (-8, 1.4, -5.2))], 21, hand=1.0); return s
@shot('13 rose', 136.5, 141.5)
def rose(s, n): return bloom(s, n, 'surgery', [(1, 0.), (26, 0.), (n + 30, .60)], [(1, (.05, 1.3, -3.45), (0, 1.05, -4.5)), (n, (-.1, 1.34, -3.7), (0, 1.12, -4.5))], 42)
@shot('13 daffodil', 141.5, 144.5)
def daffodil(s, n): return bloom(s, n, 'church', [(1, .12), (n + 20, .56)], [(1, (-.45, 1.25, -3.65), (0, 1.1, -4.5)), (n, (-.2, 1.37, -3.6), (0, 1.13, -4.5))], 42)
@shot('13 sunflower', 144.5, 147)
def sunflower(s, n): return bloom(s, n, 'market', [(1, .2), (n + 26, .62)], [(1, (.4, 1.25, -3.5), (0, 1.12, -4.5)), (n, (.2, 1.3, -3.45), (0, 1.16, -4.5))], 40)
CUT = 9.  # seconds into the dome: from here on nobody can see grass, or which way a lamp throws a shadow
@shot('14 dome', 147, 147 + CUT)
def dome_near(s, n): s = dome(s); s.frame_end = n; return s
@shot('14 dome from above', 147 + CUT, 173)
def dome_far(s, n):
    s = dome(s); s.frame_start = s.frame_end - n + 1; c = own(s, 'Dome lights from above')
    for k in ('Town litter', 'Town lights'): leave_out(s, k)
    for o in bpy.data.collections['Town lights'].objects: q = o.copy(); q.data = o.data.copy(); q.data.use_shadow = False; c.objects.link(q)
    return s
def dome(s):
    n = 26 * 24; s = town(s, n, fog=.006, exposure=1.5); s['haze'] = 1.; m1 = moonlight(s, 1.5); m1.name = 'Moonlight over the globe'; c = own(s); gl, lit = globe.build(c); F = lambda t: int(t * 24) + 1
    camera(s, 'Dome', [(1, (15, 1.8, 12), (0, 5, -4)), (F(3.2), (24, 16, 24), (14, 6, -40)), (F(7.5), (46, 88, 72), (52, 4, -90)), (F(12), (60, 205, 205), (58, 10, -125)), (F(17), (58, 330, 470), (58, 45, -142)), (F(21), (58, 325, 730), (58, 85, -142)), (n, (58, 285, 860), (58, 100, -142))], 27, ease=True)
    key(gl, '["up"]', [(1, -40.), (F(10), -40.), (F(17), 378.)], linear=True); key(gl, '["edge"]', [(1, 1.), (F(16.9), 1.), (F(18), 0.)]); key(s, '["rim"]', [(1, 0.), (F(12), 0.), (F(15), 1.)]); key(s, '["fog"]', [(1, .006), (F(5), .0045), (F(12), .0011), (F(16), 0.)]); key(s, '["room"]', [(1, 0.), (F(12), 0.), (F(16), 1.)]); key(s, '["sky"]', [(1, 1.), (F(12), 1.), (F(17), .55)])
    for l, e in lit: key(l, 'energy', [(1, 0.), (F(12), 0.), (F(16.5), e)])
    for x, y, z, tp, px, pz, glow, iron in places_()['lamps']:  # seen from so high up the street lamps need help
        if glow != 'dead' and tp and math.hypot(px - 58, pz + 142) < 250: q = lamp(c, V(px, tp + .8, pz), (1, .46, .16), 1, .5, 'Glow from above', 45); key(q.data, 'energy', [(1, 0.), (F(3), 0.), (F(12), 9000.), (n, 16000.)]); q.data.use_shadow = False
    f = snowfall(s, follow=.85); resize(f, [(1, .009), (F(3.5), .009), (F(7.5), 0.)]); f.hide_render = False; f.keyframe_insert('hide_render', frame=1); f.hide_render = True; f.keyframe_insert('hide_render', frame=F(7.6)); e = bpy.data.objects.new('Middle of the globe', None); e.location = V(globe.MX, globe.LIFT, globe.MZ); c.objects.link(e); b = snowfall(s, 9000, (560, 560, 560), (9, 5, -14), .75, 7, e, globe.BALL - 6, 70.); b.name = 'Snow in the globe'; resize(b, [(1, .05), (F(3), .07), (F(7.5), .22), (F(12), .36), (F(17), .75)])  # flakes as big as snow looks from the street, then as big as they are in a globe
    return s
@shot('15 title', 173, 180)
def title(s, n):
    s = scene(s, n, fog=0, snow=0, sky=0., exposure=.4); s['room'] = 1.; c = own(s)
    def words(t, font, size, y, col, k, a, b, sp=1.):
        cu = bpy.data.curves.new(t, 'FONT'); cu.body = t; cu.font = bpy.data.fonts.load(font, check_existing=True); cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = size; cu.space_character = sp; cu.extrude = size * .02; m = bpy.data.materials.new(t[:20]); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); f = nt.attr('show', 'OBJECT').outputs['Fac']; P = nt.add('ShaderNodeNewGeometry').outputs['Position']; no = nt.noise(P, 3.5, 5, .6); w = nt.ss(nt.m('SUBTRACT', nt.m('MULTIPLY', f, 1.5), no), 0, .35)
        nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeMixShader', {0: w, 1: nt.add('ShaderNodeBsdfTransparent').outputs[0], 2: nt.add('ShaderNodeEmission', {'Color': (*col, 1), 'Strength': k}).outputs[0]}).outputs[0]); cu.materials.append(m); o = bpy.data.objects.new(t[:20], cu); o.location = V(0, y, 0); o.rotation_euler = (math.pi / 2, 0, 0); o['show'] = 0.; c.objects.link(o); key(o, '["show"]', [(a, 0.), (b, 1.)]); return o
    words('The Newent\nHorror', TITLE, 1.45, .8, (.86, .84, .74), 1.7, 6, 48); words('Solve the puzzles.  Save Newent.', globe.FELL, .42, -1.55, (.62, .72, .80), 1.2, 60, 92, 1.08); words('thenewenthorror.uk', globe.FELL, .30, -2.25, (.80, .62, .36), 1.1, 96, 120, 1.15)
    camera(s, 'Title', [(1, (0, 0, 9.6), (0, 0, 0)), (n, (0, 0, 8.7), (0, 0, 0))], 36); snowfall(s, 5000, (18, 18, 12), size=.012); lamp(c, V(0, 5, 6), (.6, .75, 1), 60, 1); return s
TITLE = f'{where.FONTS}/Eater.ttf'
LENGTH = 180
def make(names=None):
    for nm, a, b in ORDER:
        if names and not any(q in nm for q in names): continue
        fn, n = SHOTS[nm]; s = fn(nm, n); s['begins'] = float(a); print('made', nm, n, flush=True)
if __name__ == '__main__':
    bad = 0; t = 0
    for nm, a, b in ORDER: bad |= a != t; t = b
    assert not bad and t == LENGTH, 'the shots do not follow on'
