"""The Beast of Newent as the man he was: 1.88 m, burly, brown-haired, rugged, bare chest and feet, suede trousers laced in front.
Body and skin from MakeHuman's CC0 data (people/get-data.sh); every hair a strand; the trousers fall in Blender's cloth solver.

    python restored.py OUT view[,view] [width] [samples]      views: face, three, side, body, back
"""
import os, sys, math, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'people', 'src'))
import numpy as np, bpy
from mathutils import Vector
import body, rig as rg, look, mh
from figure import Figure, BODYF, BODYT, E_
from rig import IX
from scipy.spatial import cKDTree
H = 1.88; rng = np.random.default_rng(1027); TEX = f'{mh.DATA}/textures'; yz = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
MODS = {'head/head-square': .7, 'head/head-fat': -.35, 'chin/chin-width': .62, 'chin/chin-prominent': .45, 'chin/chin-bones': .95, 'chin/chin-height': .05, 'chin/chin-cleft': .35, 'cheek/l-cheek-bones': .55, 'cheek/l-cheek-volume': -.15, 'cheek/l-cheek-inner': -.2,
    'nose/nose-hump': .22, 'nose/nose-width1': -.15, 'nose/nose-point-width': -.2, 'nose/nose-scale-horiz': -.15, 'nose/nose-scale-vert': .1, 'eyebrows/eyebrows-trans': -.15, 'eyes/l-eye-scale': .25, 'eyes/l-eye-height2': .25, 'forehead/forehead-temple': .2, 'forehead/forehead-nubian': .25, 'mouth/mouth-scale-horiz': .2, 'mouth/mouth-lowerlip-volume': .1, 'mouth/mouth-upperlip-volume': -.2, 'mouth/mouth-laugh-lines': .4,
    'asym/asym-nose-1-l': .25, 'asym/asym-brown-1-r': .3, 'asym/asym-mouth-1-l': .2, 'asym/asym-jaw-1-l': .15, 'neck/neck-scale-horiz': .55, 'neck/neck-scale-depth': .35, 'torso/torso-muscle-pectoral': .55, 'torso/torso-muscle-dorsi': .5, 'torso/torso-vshape': .15, 'torso/torso-scale-depth': .45, 'torso/torso-scale-horiz': .15, 'measure/measure-waist-circ': .25, 'armslegs/l-upperleg-muscle': .4, 'armslegs/l-upperarm-shoulder-muscle': .6, 'armslegs/l-upperarm-muscle': .65, 'armslegs/l-lowerarm-muscle': .7, 'stomach/stomach-tone': .25}
SMILE = {E_ + 'mouth-corner-puller': .78,  E_ + 'eye-left-slit': .05}
def man():
    import figure; figure.flatten = lambda v, g: v.copy()        # nothing to hang clothes over
    f = Figure('restored', H, 1., gender=1, age=.60, muscle=.93, weight=.68, prop=.72, mods=MODS, morphs=())
    k = f.k; v = f.v
    for t, x in SMILE.items():
        for q in {t, t.replace('-left-', '-right-')}: i, z = body.target(q); v[i] += z * x * k * f.grow[i]
    hip = f.rig.J('hips'); side = lambda sg: dict(at=(sg * .375, .90, .03), dir=(sg * .06, -1, .12), palm=(-sg, .0, -.25), elbow=(sg * .6, -.2, -1), grip=(22, 27, 31, 35, 12), grab=False)
    R, P = f.rig.solve(dict(hips=hip + [.012, -.006, 0], hipr=(0, 4, 1.5), spine=(-2, -3, -2.), neck=(2, -3, 0), head=(0, -4, 2), look=(0, 6), shrugL=-1, shrugR=16, handL=side(1), handR=dict(at=(-.50, 1.86, .10), dir=(-.12, 1, .05), palm=(.1, 0, 1), elbow=(-1, -.55, .0), grip=(9, 7, 9, 14, 2), grab=False), footL=dict(at=(.17, 0, .07), yaw=17), footR=dict(at=(-.15, 0, -.03), yaw=-14)))
    if os.environ.get('APOSE'):   # straight and even, for carrying him over to another body: arms 37 degrees out, ankles 28 cm apart
        def arm_(sg): S_, E__, W_ = (f.rig.J(f'{b}.{"L" if sg > 0 else "R"}') for b in ('upperarm01', 'lowerarm01', 'wrist')); r_ = (np.linalg.norm(E__ - S_) + np.linalg.norm(W_ - E__)) * .995; d_ = np.array([sg * math.sin(math.radians(37)), -math.cos(math.radians(37)), 0]); return dict(at=tuple(S_ + d_ * r_), dir=tuple(d_), palm=(-sg * .8, -.6, 0), elbow=(0, 0, -1), grip=(8, 8, 8, 8, 4), grab=False)
        R, P = f.rig.solve(dict(hips=hip, hipr=(0, 0, 0), spine=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), look=(0, 0), shrugL=0, shrugR=0, handL=arm_(1), handR=arm_(-1), footL=dict(at=(.14, 0, 0), yaw=6), footR=dict(at=(-.14, 0, 0), yaw=-6)))
    f.R, f.P = R, P; f.pose = lambda v, W: rg.skin(v, W, f.rig, R, P)[0]; return f
def nt_of(m): return m.node_tree
def img(t, path, data=False):
    n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path, check_existing=True); n.interpolation = 'Cubic'
    if data: n.image.colorspace_settings.name = 'Non-Color'
    return n
class T:
    """A small hand for shader trees."""
    def __init__(s, m): m.use_nodes = True; s.t = m.node_tree; s.b = s.t.nodes.get('Principled BSDF')
    def put(s, a, v):
        if hasattr(v, 'is_output'): s.t.links.new(v, a)
        else: a.default_value = v if not isinstance(v, tuple) or len(v) != 3 or a.type == 'VECTOR' else (*v, 1)
    def n(s, k, i={}, **p):
        q = s.t.nodes.new('ShaderNode' + k)
        for a, b in p.items(): setattr(q, a, b)
        for a, b in i.items(): s.put(q.inputs[a], b)
        return q
    def m(s, op, a, b=0., c=None): return s.n('Math', {0: a, 1: b, **({} if c is None else {2: c})}, operation=op).outputs[0]
    def ss(s, x, a, b): q = s.n('MapRange', {'Value': x, 'From Min': a, 'From Max': b}, interpolation_type='SMOOTHSTEP'); return q.outputs[0]
    def mix(s, f, a, b, how='MIX'): q = s.n('Mix', data_type='RGBA', blend_type=how); I = [i for i in q.inputs if i.enabled]; [s.put(x, y) for x, y in zip(I, (f, a, b))]; return next(o for o in q.outputs if o.enabled)
    def noise(s, sc, det=4, v=None, rough=.55): return s.n('TexNoise', {'Scale': sc, 'Detail': det, 'Roughness': rough, **({'Vector': v} if v is not None else {})}).outputs[0]
    def at(s, name): return s.n('Attribute', attribute_name=name).outputs
def attr(o, name, x): a = o.data.attributes.new(name, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(x, np.float32))
def skin_mat():
    m = bpy.data.materials.new('Skin'); s = T(m); b = s.b; rest = s.n('Attribute', attribute_name='rest').outputs['Vector']; c = img(s.t, f'{TEX}/skin_middleage_caucasian_male_bare.jpg').outputs[0]
    old = img(s.t, f'{TEX}/skin_old_caucasian_male_bare.jpg').outputs[0]; c = s.mix(.38, c, old); lum = s.n('RGBToBW', {0: old}).outputs[0]
    # sun and weather: warm face, neck, forearms and shoulders; freckles; a few scars
    c = s.mix(1., c, (.84, .68, .55), 'MULTIPLY'); red = s.at('red')['Fac']; c = s.mix(s.m('MULTIPLY', red, .55), c, s.mix(1., c, (1.0, .70, .58), 'MULTIPLY')); mot = s.noise(38, 5, rest); c = s.mix(s.ss(mot, .5, .75), c, s.mix(1., c, (.98, .84, .78), 'MULTIPLY')); fr = s.n('TexVoronoi', {'Vector': rest, 'Scale': 260.}).outputs[0]; c = s.mix(s.m('MULTIPLY', s.m('MULTIPLY', s.ss(fr, .26, .12), s.ss(s.noise(60, 2, rest), .55, .7)), .30), c, (.30, .13, .06))
    c = s.mix(s.m('MULTIPLY', s.at('lip')['Fac'], .5), c, (.50, .19, .15)); c = s.mix(s.m('MULTIPLY', s.at('under')['Fac'], .8), c, (.055, .030, .018)); c = s.mix(s.m('MULTIPLY', s.at('shade')['Fac'], .30), c, (.16, .10, .075)); scar = s.at('scar')['Fac']; c = s.mix(s.m('MULTIPLY', scar, .6), c, (.78, .50, .42)); s.put(b.inputs['Base Color'], c)
    h = s.m('ADD', s.m('MULTIPLY', s.noise(900, 3, rest), .5), s.m('ADD', s.m('MULTIPLY', s.n('TexVoronoi', {'Vector': rest, 'Scale': 1100.}).outputs[0], .7), s.m('MULTIPLY', s.noise(210, 5, rest), .8))); bump = s.n('Bump', {'Strength': .6, 'Distance': .0008, 'Height': s.m('ADD', h, s.m('ADD', s.m('MULTIPLY', scar, 1.3), s.m('MULTIPLY', lum, 9.)))}); s.put(b.inputs['Normal'], bump.outputs[0])
    s.put(b.inputs['Roughness'], s.m('ADD', .46, s.m('MULTIPLY', s.noise(70, 4, rest), .22))); b.inputs['Subsurface Weight'].default_value = .16; b.inputs['Subsurface Radius'].default_value = (1., .32, .16); b.inputs['Subsurface Scale'].default_value = .008; b.inputs['Specular IOR Level'].default_value = .42; return m
def put_mesh(name, v, fs, ts=None, uv=None, m=None, sub=0):
    o = look.mesh(name, v, fs, ts, uv, m)
    if sub: q = o.modifiers.new('sub', 'SUBSURF'); q.levels = q.render_levels = sub
    return o
def flesh(f):
    """The well-muscled skin from the same data, which shares the plain one's picture."""
    p = body.Part('proxies/body_male_muscle_13290.pack'); W = p.weights(f.W); W /= W.sum(1, keepdims=True); v = p.fit(f.v); F = np.array([q if len(q) == 4 else [*q, q[-1]] for q in p.faces]); f.bv, f.bW, f.bF = v, W, F; f.pv = f.pose(v, W); f.tri = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); f.tri = f.tri[(f.tri[:, 1] != f.tri[:, 2])]
    f.e = (f.rig.J('eye.L') + f.rig.J('eye.R')) / 2; L = v - f.e; f.L = L; o = put_mesh('Body', f.pv, p.faces, p.fuv, p.uv, skin_mat(), 2); a = o.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', v.astype(np.float32).ravel())
    g = lambda q, r: np.exp(-(np.linalg.norm(L - q, axis=1) / r) ** 2); arm = W[:, [i for n, i in IX.items() if n.startswith(('lowerarm', 'wrist', 'finger'))]].sum(1)
    attr(o, 'red', np.clip(.9 * g((0, -.04, .045), .022) + .55 * (g((.045, -.035, .02), .028) + g((-.045, -.035, .02), .028)) + .22 * ss(-.32, -.14, L[:, 1]) + .30 * arm + .12 * ss(-.30, -.20, L[:, 1]) * ss(.0, -.02, np.abs(L[:, 0]) - .16), 0, 1)); attr(o, 'lip', ss(1.15, .8, np.hypot(L[:, 0] / .027, (L[:, 1] + .0675) / .0095)) * (L[:, 2] > .0))
    def line(a, b, w): a, b = np.array(a), np.array(b); d = b - a; u = np.clip((L - a) @ d / (d @ d), 0, 1); return ss(w, w * .3, np.linalg.norm(L - a - u[:, None] * d, axis=1))
    attr(o, 'scar', line((.05, -.52, .0), (.11, -.60, .02), .006) + line((-.19, -.31, .03), (-.145, -.36, .06), .005)); return o
def eyes(f):
    E = body.Part(mh.CAT['eyeMesh']); W = np.zeros((E.n, f.W.shape[1])); ev = E.fit(f.v); L = ev[:, 0] > 0; W[L, IX['eye.L']] = 1; W[~L, IX['eye.R']] = 1; ev = f.pose(ev, W); m = bpy.data.materials.new('Eye'); s = T(m); i = img(s.t, f'{TEX}/eyes_grey.png'); i2 = img(s.t, f'{TEX}/eyes_lightblue.png'); c = s.mix(.25, i.outputs[0], i2.outputs[0]); c = s.mix(1., c, (.52, .47, .47), 'MULTIPLY'); s.put(s.b.inputs['Base Color'], c); s.put(s.b.inputs['Alpha'], i.outputs[1]); s.b.inputs['Roughness'].default_value = .05; s.b.inputs['Specular IOR Level'].default_value = .7; s.b.inputs['Coat Weight'].default_value = 1.; s.b.inputs['Coat Roughness'].default_value = .0; put_mesh('Eyes', ev, E.faces, E.fuv, E.uv, m, 1)
    from figure import CAT; p = body.Part(CAT['eyelashes02']['file']); w = p.weights(f.W); w /= w.sum(1, keepdims=True); m = bpy.data.materials.new('Lashes'); s = T(m); i = img(s.t, f'{TEX}/eyelashes_eyelashes02.png'); s.put(s.b.inputs['Base Color'], (.16, .09, .045)); s.put(s.b.inputs['Alpha'], i.outputs[1]); put_mesh('Lashes', f.pose(p.fit(f.v), w), p.faces, p.fuv, p.uv, m)
    for id, t, col, r in (('teeth_base', 'teeth_teeth_base.png', (.86, .80, .70), .22),):
        from figure import CAT; p = body.Part(CAT[id]['file']); w = p.weights(f.W); w /= w.sum(1, keepdims=True); m = bpy.data.materials.new(id); s = T(m); s.put(s.b.inputs['Base Color'], s.mix(1., img(s.t, f'{TEX}/{t}').outputs[0], col, 'MULTIPLY')); s.b.inputs['Roughness'].default_value = r; put_mesh(id, f.pose(p.fit(f.v), w), p.faces, p.fuv, p.uv, m, 1)
# ---------------------------------------------------------------- hair
def normals(v, F):
    n = np.zeros_like(v); q = np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]])
    for c in range(3): np.add.at(n, F[:, c], q)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def wave(p, fr, seed, n=6):
    r = np.random.default_rng(seed); k = r.normal(size=(n, 3)) * fr; return np.sin(p @ k.T + r.uniform(0, 6.28, n)).mean(1) * 1.4
class Skin:
    """Draws roots from the surface: `dens` (hairs per square metre) at every corner of it."""
    def __init__(s, f): s.f, s.N = f, normals(f.bv, f.tri); s.PN = normals(f.pv, f.tri); t = f.tri; s.A = np.maximum(*[np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1) / 2 for v in (f.bv, f.pv)])   # skin that folds when he stands still opens when he lifts an arm
    def roots(s, dens):
        f, t = s.f, s.f.tri; d = dens[t].mean(1) * s.A; n = rng.poisson(d); i = np.repeat(np.arange(len(t)), n); b = rng.dirichlet((1, 1, 1), len(i))[:, :, None]; g = lambda q: (q[t[i]] * b).sum(1); W = (f.bW[t[i]] * b).sum(1); return g(f.bv), unit(g(s.N)), g(f.pv), unit(g(s.PN)), W
def strands(name, P, r0, mat, tip=.25):
    """P: (hairs, points, 3) in the picture's own space, y up."""
    n, k = P.shape[:2]; c = bpy.data.hair_curves.new(name); c.add_curves([k] * n); c.points.foreach_set('position', yz(P).astype(np.float32).ravel()); u = np.linspace(0, 1, k); r = np.broadcast_to(r0, (n,))[:, None] * (1 - (1 - tip) * u ** 2.2); c.points.foreach_set('radius', r.astype(np.float32).ravel()); c.materials.append(mat); o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); return o
def hair_mat(name, mel, red, rough=.28, rand=.55, rad=.35, tint=(1, 1, 1, 1)):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); h = t.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'MELANIN'
    for k, v in {'Melanin': mel, 'Melanin Redness': red, 'Roughness': rough, 'Radial Roughness': rad, 'Random Color': rand, 'Random Roughness': .2, 'Tint': tint}.items(): h.inputs[k].default_value = v
    t.links.new(t.nodes.new('ShaderNodeHairInfo').outputs['Random'], h.inputs['Random']); t.links.new(h.outputs[0], t.nodes.new('ShaderNodeOutputMaterial').inputs[0]); return m
def grow(p, n, d0, length, field, k=12, clear=None, tree=None, sv=None, sn=None):
    """Lets each hair grow step by step: it starts along d0 and turns to what `field(place, step 0..1, direction)` wants, never into the skin."""
    q = p.copy(); d = unit(d0); out = [q.copy()]; h = (length / (k - 1))[:, None]
    for i in range(1, k):
        u = i / (k - 1); d = unit(field(q, u, d)); q = q + d * h
        if tree is not None:
            _, j = tree.query(q); a = ((q - sv[j]) * sn[j]).sum(1); c = clear * min(1., u * 2.2); push = np.maximum(0, c - a)[:, None]; q = q + sn[j] * push; d = unit(q - out[-1])
        out.append(q.copy())
    return np.stack(out, 1)
def clump(P, root, size, how, seed=0):
    """Hairs near each other draw together towards their tips, as unwashed hair does."""
    r = np.random.default_rng(seed); m = max(2, int(len(P) / size)); g = r.choice(len(P), m, False); _, j = cKDTree(root[g]).query(root); G = P[g][j]; u = np.linspace(0, 1, P.shape[1])[None, :, None]; w = np.broadcast_to(how, (len(P),))[:, None, None] * u ** 1.3 * r.uniform(.5, 1, (len(P), 1, 1)); off = (root - root[g][j])[:, None] * .35; return P * (1 - w) + (G + off) * w
def frizz(P, amp, turns, seed=0):
    r = np.random.default_rng(seed); n, k = P.shape[:2]; u = np.linspace(0, 1, k)[None, :]; a, b = r.normal(size=(2, n, 3)); T = unit(P[:, -1] - P[:, 0]); a = unit(np.cross(T, a)); b = np.cross(T, a); ph = r.uniform(0, 6.28, (n, 1)); tw = np.broadcast_to(turns, (n,))[:, None] * r.uniform(.6, 1.4, (n, 1)) * 6.28; e = (np.broadcast_to(amp, (n,))[:, None] * u)[..., None]; return P + e * (np.cos(tw * u + ph) - np.cos(ph))[..., None] * a[:, None] + e * (np.sin(tw * u + ph) - np.sin(ph))[..., None] * b[:, None]
def hair(f):
    S = Skin(f); L = f.L; x, y, z = np.abs(L[:, 0]), L[:, 1], L[:, 2]; hd = f.P[IX['head']]; Rh = f.R[IX['head']]; J = f.rig.J('head'); toworld = lambda P: (P + f.e - J) @ Rh.T + hd; q = float(os.environ.get('HAIR', 1)); near = y > -.25; HV, HN = L[near], S.N[near]
    # twice as fine a surface to lie on
    T_ = f.tri[near[f.tri].all(1)]; HV = np.concatenate([HV, L[T_].mean(1)]); HN = np.concatenate([HN, unit(S.N[T_].mean(1))]); tree = cKDTree(HV)
    head = hair_mat('Hair of his head', .89, .14, .27, .3); dark = hair_mat('Stubble', .91, .14, .34, .35); bodym = hair_mat('Body hair', .91, .14, .34, .3)
    az = np.degrees(np.arctan2(x, z + .085)); AZ, LN = [0, 14, 26, 38, 52, 64, 74, 84, 96, 108, 120, 135, 180], [.056, .057, .062, .061, .045, .020, -.012, -.004, .022, .018, -.022, -.054, -.068]; line = np.interp(az, AZ, LN) + .004 * wave(L, 160, 5); ear = (x > .078) & (z < -.055) & (z > -.115) & (y < .025) & (y > -.06); scalp = ss(-.004, .005, y - line) * (y > -.1) * ~ear
    p, n, _, _, W = S.roots(scalp * 1.5e6 * q); p = p - f.e; a = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] + .085)); ok = p[:, 1] - np.interp(a, AZ, LN) - .003 * wave(p, 300, 51) > rng.uniform(-.001, .0045, len(p)); p, n, a = p[ok], n[ok], a[ok]; up = ss(.03, .085, p[:, 1]); front = ss(75, 15, a) * up; nape = ss(110, 150, a) * ss(.02, -.05, p[:, 1]); sd = np.tanh((p[:, 0] - .022) / .035)
    top = ss(.030, .062, p[:, 1]) * ss(118, 95, a + 40 * ss(.05, .09, p[:, 1]) * 0); top = np.maximum(top, ss(.060, .080, p[:, 1])); ln = (.0075 + .009 * ss(-.01, .04, p[:, 1]) + .044 * top + .012 * front) * rng.uniform(.86, 1.06, len(p)); ln = np.where((a < 84) & (p[:, 1] < .015), .008, ln); clear = .0012 + (.0095 * top + .0045 * front + .0030 * ss(-.03, .03, p[:, 1])) * rng.uniform(.10, 1.05, len(p)) ** .7 * (1 + .22 * wave(p, 80, 8))
    sway = (wave(p, 55, 11) * .22 + wave(p, 150, 12) * .30)[:, None] * np.array([1., .25, 0])
    def field(q_, u, d):
        m = HN[tree.query(q_)[1]]; back = np.stack([sd * .20, np.zeros(len(q_)), np.full(len(q_), -1.)], 1) + sway; flat = back - m * (back * m).sum(1)[:, None]; w = np.clip(np.linalg.norm(flat, axis=1), 0, 1)[:, None]; side = (ss(40, 85, a) * (1 - up))[:, None]; fall = np.where((m[:, 2] > .12) & (q_[:, 1] > .03), .9, -1.)[:, None]; t = flat + np.array([0, 1., 0]) * fall * (1.25 * (1 - w) + .50 * side + .35 * u * (fall < 0)) + m * .04; k = .42 + .25 * u; return d * (1 - k) + unit(t) * k
    lift = n * .35 + np.stack([sd * .10, -.5 * (1 - top) + 1.0 * front, -.9 * np.ones(len(p))], 1); P = grow(p, n, lift, ln, field, 14, clear, tree, HV, HN); P = clump(P, p, 30, .15 + .62 * top, 1); P = frizz(P, .0009 + .0008 * top, .8, 3); strands('Hair', toworld(P), .000046, head, .45); nh = len(P)
    attr(f.body, 'under', np.clip(.85 * scalp, 0, 1))
    # beard and moustache: as long as each other
    chk = np.interp(az, [0, 20, 32, 45, 60, 72, 84], [-.05, -.052, -.060, -.052, -.034, -.006, .0]); low = np.interp(az, [0, 30, 60, 84, 100], [-.150, -.146, -.128, -.105, -.085]); be = ss(.006, -.008, y - chk) * ss(-.020, .022, y - low) * (az < 88) * (z > -.088) * ~ear; lips = np.hypot(L[:, 0] / .030, (y + .0685) / .0118) < 1.; st = (x < .037) & (y < -.050 - .22 * np.maximum(0, x - .010)) & (y > -.0655 - .3 * np.maximum(0, x - .018)) & (z > .0); under = np.exp(-((x - .012) / .007) ** 2 - ((y + .084) / .005) ** 2) * (z > 0); be = np.where(x < .038, be * (y < -.0805), be) * (1 - .7 * under); be = np.where(lips & ~st, 0, be); corner = (np.abs(x - .036) < .010) & (y < -.055) & (y > -.088) & (z > 0); be = np.maximum(be, corner * .9); inside = (z < .018) & (x < .024) & (y > -.078) & (y < -.03); be = np.where(inside, 0, be); st = st & ~inside
    attr(f.body, 'shade', np.clip(np.maximum(be, st * 1.), 0, 1))
    for nm, mask, lo in (('Beard', be * 8.5e5, .0028), ('Moustache', st * 9e5, .0030)):
        p, n, _, _, W = S.roots(mask * q); p = p - f.e; s_ = np.sign(p[:, 0]); m = nm == 'Moustache'; ln = lo * rng.uniform(.65, 1.15, len(p)) * (1 if m else .72 + .4 * ss(-.07, -.11, p[:, 1])); want = np.stack([s_ * (.85 if m else .12), np.full(len(p), -1.), np.full(len(p), .1)], 1) + .25 * rng.normal(size=(len(p), 3)); fl = lambda q_, u, d, want=want: d * .72 + unit(want) * .28
        P = grow(p, n, n * .75 + want * .5, ln, fl, 7, np.full(len(p), .0006) * rng.uniform(.5, 2, len(p)), tree, HV, HN); strands(nm, toworld(P), .000045, dark, .7); nh += len(P)
    # brows
    bx = np.interp(x, [.008, .016, .034, .050, .060], [.0125, .0150, .0205, .0185, .0125]); wd = np.interp(x, [.006, .012, .034, .050, .060], [.0016, .0036, .0036, .0024, .0008]); br = ss(1.15, .6, np.abs(y - bx) / wd) * (x > .008) * (x < .054) * (z > -.03); p, n, _, _, W = S.roots(br * 2.0e6 * q); p = p - f.e; s_ = np.sign(p[:, 0]); ax = np.abs(p[:, 0]); want = np.stack([s_ * 1., np.interp(ax, [.008, .02, .04, .06], [.8, .30, -.05, -.45]), np.full(len(p), .0)], 1) + .16 * rng.normal(size=(len(p), 3)); ln = np.interp(ax, [.008, .03, .06], [.008, .0105, .006]) * rng.uniform(.7, 1.15, len(p)); P = grow(p, n, want + n * .5, ln, lambda q_, u, d: d * .8 + unit(want) * .2, 6, np.full(len(p), .0012), tree, HV, HN); strands('Brows', toworld(P), .000046, hair_mat('Brow hair', .88, .16, .32, .4)); nh += len(P)
    # body: dense on the chest, a line down the stomach, forearms, armpits
    v = f.bv; X, Y, Z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; fr = ss(.02, .07, Z) * (Y < 1.56); patch = 1 + .45 * wave(v, 34, 21); pit = np.minimum(*[np.linalg.norm(v - (f.rig.J(f'upperarm01.{s_}') + np.array([-sg * .010, -.108, .008])), axis=1) for s_, sg in (('L', 1), ('R', -1))]); arm = lambda *b: f.bW[:, [IX[f'{q_}.{s_}'] for q_ in b for s_ in 'LR']].sum(1)
    # the cover after Danny's pictures (endings/reference): light and even, skin between the hairs everywhere; fuller only down the middle and along the chest's lower edge; almost bare below it, then a thin line that widens at the navel
    mark = lambda x_, y_: (lambda g: v[np.argmin(np.where(g[:, 2] > 0, np.hypot(g[:, 0] - x_, g[:, 1] - y_), 9))])(f.pv); tl, tr, nv, nk = mark(.083, 1.344), mark(-.083, 1.344), mark(0, 1.160), mark(0, 1.505); ty, ny, ky = (tl[1] + tr[1]) / 2, nv[1], nk[1]; tx = (abs(tl[0]) + abs(tr[0])) / 2; g_ = lambda t, w: np.exp(-(t / w) ** 2); far = np.minimum(np.linalg.norm(v - tl, axis=1), np.linalg.norm(v - tr, axis=1))
    w1, w2 = .012 * wave(v, 38, 61), .014 * wave(v, 30, 62); low = ty - .020 + .016 * g_(X, .030) + .30 * np.maximum(0, X - tx); over = Y - low + .5 * w1
    chest = ss(-.010, .020, over) * ss(ky + .035, ky - .055, Y + w1 + .10 * X) ** 1.2 * ss(tx + .078, tx - .005, X + w2) ** 1.2 * fr; chest = chest * (.74 + .20 * g_(X + .5 * w2, .045) * ss(ky, ky - .06, Y) + .40 * g_(over - .020, .020) + .25 * g_(far - .020, .012)) * ss(.006, .0125, far) * (1 + .28 * wave(v, 55, 21))
    wide = np.interp(Y, [ny - .10, ny, ny + .05, ny + .12, ty - .02], [.050, .030, .016, .010, .012]); mid = ss(ty + .02, ty - .01, Y) * g_(X + .4 * w1, wide) * fr * (.75 + .3 * wave(v, 60, 22)) + .07 * ss(ty, ty - .05, Y) * ss(.13, .05, X) * fr; armpit = ss(.050, .026, pit); fore = arm('lowerarm01', 'lowerarm02') * ss(.9, .6, arm('wrist')); up_ = arm('upperarm02') * .18
    # the arms of an average man: about 35 roots to the square centimetre of forearm (Gilbert and others, 2017, doi 10.1038/s41598-017-02308-9; mean of 35.5, give or take 10), part of them strong hairs, the rest fine. Most on
    # the back and outside, more towards the wrist; the inside nearly bare; a few on the back of the hand and the first finger bones; the upper arm only down
    G = f.bv; along = np.zeros(len(v)); inner = np.zeros(len(v)); ROUND = np.zeros((len(v), 3)); DOWN = np.zeros((len(v), 3))
    for s_ in 'LR':
        K = lambda b: np.array(f.rig.J(f'{b}.{s_}')); a_ = f.rig.h[s_]; EL, WR, ax, palm = K('lowerarm01'), K('wrist'), a_['l'], a_['hn']; us = (G[:, 0] > 0) == (EL[0] > 0); h = (G - EL) @ ax; rad = unit(G - EL - h[:, None] * ax)
        bend = np.cross(a_['n'], ax); bend /= np.linalg.norm(bend); u_ = h / a_['Ll']; c_ = np.clip(u_, 0, 1)[:, None]; fl = unit(bend * (1 - c_) + palm * c_); ul = -a_['ac']   # the inside: where the forearm folds to at the elbow, the palm at the wrist; `ul`: towards the little finger
        along[us] = u_[us]; inner[us] = (rad * fl).sum(1)[us]; side = ul - rad * (rad @ ul)[:, None]; ROUND[us] = side[us]; DOWN[us] = ax
    back = ss(.45, -.35, inner + .12 * wave(G, 40, 91)); fore_ = arm('lowerarm01', 'lowerarm02') ; hand_ = arm('wrist') * ss(.2, -.5, inner) * ss(1.45, 1.05, along); finger_ = arm('finger2-1', 'finger3-1', 'finger4-1', 'finger5-1') * ss(.0, -.6, inner)
    strong = (fore_ * (.10 + .90 * back) * np.interp(along, [-.1, .1, .5, .9, 1.05], [.25, .55, .9, 1.15, .9]) + .32 * hand_ + .12 * finger_ + .05 * arm('upperarm02') * ss(-.35, -.05, along)) * (.72 + .28 * patch); fine = fore_ * (.45 + .55 * back) + .35 * hand_ + .16 * arm('upperarm02')
    swirl = lambda q_: .75 * wave(q_, 26, 71) + .45 * wave(q_, 70, 72)
    trunk = f.bW[:, [IX[b] for b in ('spine01', 'spine02', 'spine03', 'spine04', 'spine05', 'hips')]].sum(1)
    for nm, dens, lo, turn, rr, lay in (('Chest hair', chest * 5.75e5 + mid * 5.25e5, .029, 1.25, .000047, .36), ('Armpit hair', armpit * 2.2e5 * (1 + .3 * patch), .031, .6, .000050, .5), ('Arm hair', strong * 3.0e5, .021, .5, .000036, .28), ('Arm down', fine * 1.3e5, .0085, .25, .000016, .30), ('Down', trunk * 1.2e4 * ss(.95, 1.0, Y), .007, .2, .000020, .3)):
        p, n, pp, pn, W = S.roots(np.maximum(dens, 0) * q)
        if nm == 'Armpit hair': ok = p[:, 1] - f.rig.J('upperarm01.L')[1] > -.118 + .010 * rng.uniform(-1, 1, len(p)) ** 3 + .004 * wave(p, 160, 74); p, n, pp, pn, W = p[ok], n[ok], pp[ok], pn[ok], W[ok]   # only in the hollow, not down his side (Danny)
        if nm in ('Chest hair', 'Down'): a = np.interp(p[:, 1], [ny, ty - .03, ty + .02, ty + .09, ky], [-1.35, -1.25, -.55, .05, .45]) + swirl(p); w = np.stack([-np.tanh((p[:, 0] + .012 * wave(p, 40, 73)) / .055) * np.cos(a), np.sin(a), np.zeros(len(p))], 1)   # from the sides to the middle, up towards the neck, down below the chest, in swirls
        elif nm == 'Armpit hair': w = np.tile([0, -1., .35], (len(p), 1))
        else: j = cKDTree(f.bv).query(p)[1]; w = DOWN[j] * .80 + ROUND[j] * (.75 + .5 * wave(p, 22, 92))[:, None]
        M = np.einsum('vb,bij->vij', W, f.R); w = np.einsum('vij,vj->vi', M, unit(w)); w = unit(w - pn * (w * pn).sum(1)[:, None]) + .35 * rng.normal(size=(len(p), 3)); g = np.array([0, -1., 0]) * (.55 if nm == 'Armpit hair' else .12); ln = lo * rng.uniform(.45, 1.2, len(p)); P = grow(pp, pn, pn * lay + w * .8, ln, lambda q_, u, d, w=w, pn=pn, g=g: d * .8 + unit(w + pn * .10 + g) * .2, 9); P = clump(P, pp, 5, .28, 6); P = frizz(P, lo * .11, turn, 7); strands(nm, P, rr, bodym); nh += len(P)
    print('HAIRS', nh, flush=True)
# ---------------------------------------------------------------- trousers
def suede():
    m = bpy.data.materials.new('Suede'); s = T(m); p = s.n('TexCoord').outputs['Object']; big = s.noise(5, 5, p); nap = s.noise(38, 6, p, .7); fine = s.noise(900, 3, p); c = s.mix(big, (.120, .048, .020), (.215, .096, .042)); c = s.mix(s.m('MULTIPLY', s.ss(nap, .40, .80), .28), c, (.265, .130, .062)); wear = s.at('wear')['Fac']; c = s.mix(s.m('MULTIPLY', wear, .45), c, (.30, .19, .115)); c = s.mix(s.m('MULTIPLY', s.at('dirt')['Fac'], s.m('MULTIPLY', .8, s.ss(s.noise(16, 5, p), .35, .65))), c, (.060, .040, .027)); c = s.mix(s.m('MULTIPLY', s.at('gap')['Fac'], .75), c, (.035, .017, .009)); s.put(s.b.inputs['Base Color'], c); s.b.inputs['Roughness'].default_value = .97; s.b.inputs['Specular IOR Level'].default_value = .12; s.b.inputs['Sheen Weight'].default_value = .35; s.b.inputs['Sheen Roughness'].default_value = .55; s.b.inputs['Sheen Tint'].default_value = (.62, .42, .28, 1)
    s.put(s.b.inputs['Normal'], s.n('Bump', {'Strength': .45, 'Distance': .0012, 'Height': s.m('ADD', s.m('MULTIPLY', fine, .5), s.m('ADD', nap, s.m('MULTIPLY', s.noise(140, 4, p), .7)))}).outputs[0]); return m
def cord(name, pts, r, m, res=10):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.resolution_u = res; sp = c.splines.new('NURBS'); pts = yz(np.asarray(pts, float)); sp.points.add(len(pts) - 1); sp.points.foreach_set('co', np.c_[pts, np.ones(len(pts))].astype(np.float32).ravel()); sp.use_endpoint_u = True; sp.order_u = 3; c.materials.append(m); o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); return o
def trousers(f):
    TOP, HEM = 1.085, .125; v, W = f.bv, f.bW; F = f.bF; leg = W[:, [i for n, i in IX.items() if n.startswith(('hips', 'upperleg', 'lowerleg', 'foot', 'spine05', 'spine04'))]].sum(1); ok = (leg > .5) & (v[:, 1] < TOP + .035) & (v[:, 1] > HEM - .03); fs = F[ok[F].all(1)]; u, inv = np.unique(fs, return_inverse=True); fs = inv.reshape(-1, 4); p = f.pv[u]; rest = v[u]; n = normals(f.pv, f.tri)[u]
    # hangs free of the legs: the shell is eased out, and everything the cloth must not show is smoothed away
    import scipy.sparse as sp_; e = np.concatenate([fs[:, [i, (i + 1) % 4]] for i in range(4)]); A = sp_.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(u),) * 2).tocsr(); A = ((A + A.T) > 0).astype(float); A = sp_.diags(1 / np.asarray(A.sum(1)).ravel()) @ A; deg = np.ones(len(u)); ec = np.sort(e, 1); uq, ct = np.unique(ec, axis=0, return_counts=True); rim = np.unique(uq[ct == 1]); edge = np.zeros(len(u), bool); edge[rim] = True
    crotch = np.exp(-((rest[:, 0]) / .09) ** 2 - ((rest[:, 1] - .90) / .09) ** 2) * (rest[:, 2] > -.02); p = p + n * (.012 + .016 * ss(.60, .30, rest[:, 1]) + .006 * ss(.9, .7, rest[:, 1]))[:, None]
    front = np.exp(-(rest[:, 0] / .062) ** 2 - ((rest[:, 1] - .945) / .060) ** 2) * ss(.02, .07, rest[:, 2]); under = np.exp(-(rest[:, 0] / .055) ** 2 - ((rest[:, 1] - .885) / .035) ** 2); p = p + front[:, None] * [0, -.004, .026] + under[:, None] * [0, -.045, 0]
    for _ in range(40): p = np.where(edge[:, None], p, p + (.10 + .10 * crotch)[:, None] * (A @ p - p))
    o = look.mesh('Trousers', p, fs, m=suede()); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='s'); nv = len(o.data.vertices); co = np.empty(nv * 3, np.float32); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    bm = look.mesh('Solid', f.pv, f.tri); bm.modifiers.new('c', 'COLLISION'); bm.collision.thickness_outer = .004; bm.collision.cloth_friction = 25; g = o.vertex_groups.new(name='pin'); w = ss(TOP - .065, TOP - .03, co[:, 2]); [g.add([int(i)], float(w[i]), 'REPLACE') for i in np.nonzero(w > 0)[0]]
    m = o.modifiers.new('cloth', 'CLOTH'); s, c = m.settings, m.collision_settings; s.quality = 8; s.mass = .5; s.vertex_group_mass = 'pin'; s.tension_stiffness = s.compression_stiffness = 30; s.shear_stiffness = 15; s.bending_stiffness = .5; s.bending_damping = 1.; s.tension_damping = s.compression_damping = s.shear_damping = 10; s.air_damping = 2; s.shrink_min = -.07; c.distance_min = .003; c.collision_quality = 4; c.use_self_collision = True; c.self_distance_min = .002; sc = bpy.context.scene; m.point_cache.frame_end = 45; t = time.time()
    kept = os.environ.get('CLOTH'); have = kept and os.path.exists(kept)
    for k in range(1, 1 if have else int(os.environ.get('FALL', 45)) + 1): sc.frame_set(k)
    dg = bpy.context.evaluated_depsgraph_get(); E = o.evaluated_get(dg).data; buf = np.empty(nv * 3, np.float32); E.vertices.foreach_get('co', buf); buf = np.load(kept) if have else buf; kept and not have and np.save(kept, buf); co = buf.reshape(-1, 3); o.modifiers.clear(); o.data.vertices.foreach_set('co', buf); bpy.data.objects.remove(bm); sc.frame_set(1); print('CLOTH', round(time.time() - t, 1), flush=True)
    el = np.array([tuple(q.vertices) for q in o.data.edges]); B_ = sp_.coo_matrix((np.ones(len(el) * 2), (np.r_[el[:, 0], el[:, 1]], np.r_[el[:, 1], el[:, 0]])), (nv,) * 2).tocsr(); B_ = sp_.diags(1 / np.maximum(np.asarray(B_.sum(1)).ravel(), 1)) @ B_; c3 = buf.reshape(-1, 3).astype(float); hx = f.P[IX['hips']][0]; soft = .9 * np.exp(-((c3[:, 0] - hx) / .055) ** 2 - ((c3[:, 2] - .935) / .055) ** 2) * (c3[:, 1] < .03); inner_ = (c3[:, 2] > HEM + .03) & (c3[:, 2] < TOP)
    for i in range(36): c3 = c3 + (np.maximum(soft, .35 * (i < 3)) * inner_)[:, None] * (B_ @ c3 - c3)
    c3[:, 1] -= .011 * soft
    # creases a worn pair keeps: fanning out from the fork over the hips, bunched behind and at the knees
    dx, dz = np.abs(c3[:, 0] - hx), c3[:, 2] - .895; sd = np.sign(c3[:, 0] - hx); r_ = np.hypot(dx, dz); an = np.arctan2(dz, dx); wob = .10 * np.sin(23 * r_ + 1.7 * sd) + .05 * np.sin(61 * r_ + sd); ridge = lambda q: 1 - np.abs(((q + .5) % 1.) * 2 - 1) ** 1.5
    fan = (ridge((an + wob) * 3.1 + .3 * sd) - .45) * ss(.02, .06, r_) * ss(.21, .10, r_) * ss(-.9, -.5, an) * ss(1.25, .8, an)
    knee = (ridge((c3[:, 2] + .35 * dx * sd + .012 * np.sin(40 * dx + sd)) * 27) - .45) * np.exp(-((c3[:, 2] - .50) / .075) ** 2); hem = (ridge((c3[:, 2] - .25 * dx * sd + .010 * np.sin(47 * dx)) * 31) - .45) * np.exp(-((c3[:, 2] - .20) / .07) ** 2)
    pull_ = (ridge((c3[:, 0] * 14 + 1.6 * c3[:, 2] + .25 * np.sin(9 * c3[:, 2]))) - .45) * ss(.84, .74, c3[:, 2]) * ss(.50, .62, c3[:, 2]); tr0 = np.array([(q.vertices[0], q.vertices[i], q.vertices[i + 1]) for q in o.data.polygons for i in range(1, len(q.vertices) - 1)]); nn = normals(c3, tr0); nn *= np.sign((nn * (c3 - c3.mean(0))).sum() or 1)
    c3 = c3 + nn * (.0050 * fan + .0055 * knee + .0060 * hem + .0022 * pull_)[:, None] * inner_[:, None]
    for i in range(2): c3 = c3 + .3 * inner_[:, None] * (B_ @ c3 - c3)
    buf = c3.astype(np.float32).ravel(); o.data.vertices.foreach_set('co', buf); import bmesh; b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.bisect_plane(b_, geom=[*b_.verts, *b_.edges, *b_.faces], plane_co=(0, 0, TOP - .006), plane_no=(0, 0, 1), clear_outer=True); b_.to_mesh(o.data); b_.free(); nv = len(o.data.vertices); buf = np.empty(nv * 3, np.float32); o.data.vertices.foreach_get('co', buf); co = buf.reshape(-1, 3)
    attr(o, 'wear', np.clip(.9 * np.exp(-((co[:, 2] - .55) / .07) ** 2) * ss(-.02, -.10, co[:, 1]) + .5 * ss(.8, .9, co[:, 2]) * ss(.03, -.1, co[:, 1]) * .5, 0, 1)); attr(o, 'dirt', ss(.42, .14, co[:, 2])); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .0022; q.offset = 1; q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1
    V = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); tr = np.array([(q.vertices[0], q.vertices[i], q.vertices[i + 1]) for q in o.data.polygons for i in range(1, len(q.vertices) - 1)]); vn = normals(V, tr); K = cKDTree(V); cx = f.P[IX['hips']][0]
    from mathutils.bvhtree import BVHTree; B = BVHTree.FromPolygons(V.tolist(), tr.tolist())
    def on(x, y, out=.0, d=(0, 0, 1.)):
        d = np.array(d); h = B.ray_cast(Vector(np.array([x, y, 0.]) + np.array([0, 0, 0]) + d * .6), Vector(-d)); 
        if not h[0]: j = K.query([x, y, V[:, 2].max()])[1]; return V[j] * [0, 0, 1] + [x, y, out + .0022]
        return np.array(h[0]) + np.array(h[1]) * np.sign(np.dot(h[1], d)) * (out + .0022)
    lace = bpy.data.materials.new('Thong'); lace.use_nodes = True; lace.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.055, .026, .013, 1); lace.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .75; thread = lace.copy(); thread.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.42, .27, .14, 1); lea = bpy.data.materials['Suede'].copy(); lea.name = 'Suede thong'; dark = bpy.data.materials.new('Eyelet'); dark.use_nodes = True; dark.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.10, .065, .035, 1); dark.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .8; dark.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .5
    # waistband, following the body round
    a = np.linspace(0, 2 * np.pi, 181)[:-1]; ring = []
    for y in np.linspace(TOP - .048, TOP + .004, 7):
        r = []
        for t_ in a: d = np.array([np.sin(t_), 0, np.cos(t_)]); h = B.ray_cast(Vector(np.array([cx, min(y, TOP - .012), f.P[IX['hips']][2] + .02]) + d * .6), Vector(-d)); r.append((np.array(h[0]) + d * (.0052 if TOP - .046 < y < TOP else .003)) * [1, 0, 1] + [0, y, 0])
        ring.append(r)
    R_ = np.array(ring).reshape(-1, 3); nA = len(a); gap = 3; fb = [(i * nA + j, i * nA + (j + 1) % nA, (i + 1) * nA + (j + 1) % nA, (i + 1) * nA + j) for i in range(6) for j in range(nA) if min(j, nA - 1 - j) >= gap]; b = look.mesh('Waistband', R_, fb, m=bpy.data.materials['Suede']); q = b.modifiers.new('t', 'SOLIDIFY'); q.thickness = .003; q = b.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2
    # the fly: a tongue behind, two thick edges lying over it, eyelets in pairs, one thong through all of them
    ys = np.linspace(TOP - .022, TOP - .098, 5); low_ = TOP - .114; half = lambda y: .0075 + .0065 * ss(low_, TOP, y); c_ = np.array([v_ for v_ in V]); attr(o, 'gap', ss(.0035, -.001, np.abs(c_[:, 0] - cx) - np.array([half(q_) for q_ in c_[:, 1]])) * (c_[:, 2] > f.P[IX['hips']][2]) * ss(low_ - .002, low_ + .004, c_[:, 1]))
    for sg in (1, -1):
        yy = np.linspace(TOP + .003, low_ - .012, 40); G = []
        for k_, w_ in enumerate((0, .0012, .010, .020, .0285, .030)):
            for y in yy: pull = .0016 * max(np.exp(-((y - q_) / .006) ** 2) for q_ in ys); e_ = half(y) - pull; w2 = w_ * (1 if y > low_ + .01 else max(.35, 1 - (low_ + .01 - y) / .030)); b_y = min(y, TOP - .008); z_ = on(cx + sg * (e_ + w2), b_y, 0.)[2] + (.0010 if k_ in (0, 5) else .0052 if y > TOP - .05 else .0036); G.append([cx + sg * (e_ + w2), y, z_])
        G = np.array(G); n_ = len(yy); fq = [(i * n_ + j, i * n_ + j + 1, (i + 1) * n_ + j + 1, (i + 1) * n_ + j) for i in range(5) for j in range(n_ - 1)]; fl = look.mesh('Fly edge', G, fq if sg < 0 else [q_[::-1] for q_ in fq], m=lea); q = fl.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1
        for off in (.0235, .0262):
            pts_ = [on(cx + sg * (half(y) + off * (1 if y > low_ + .01 else .6)), min(y, TOP - .008), 0.) * [1, 0, 1] + [0, y, .0054 if y > TOP - .05 else .0040] for y in np.linspace(TOP - .004, low_ - .004, 46)]
            for a_, b_ in zip(pts_[::2], pts_[1::2]): cord('Stitch', [a_, (a_ + b_) / 2 + [0, 0, .0004], b_], .00042, thread, 3)
    eye_ = {(i, sg): on(cx + sg * (half(y) + .0085), y, 0.) * [1, 0, 1] + [0, y, .0062 if y > TOP - .05 else .0046] for i, y in enumerate(ys) for sg in (1, -1)}
    for P_ in eye_.values(): bpy.ops.mesh.primitive_torus_add(major_radius=.0034, minor_radius=.0010, location=yz(P_), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(dark); bpy.ops.object.shade_smooth()
    seam = [on(cx, y, .0008) for y in np.linspace(low_ - .008, .905, 16)]; cord('Seam', seam, .0011, lea)
    up = np.array([0, 0, .0036]); cord('Lace', [eye_[(4, 1)] - up * .6, eye_[(4, 1)] + up * .5, (eye_[(4, 1)] + eye_[(4, -1)]) / 2 + up * .6, eye_[(4, -1)] + up * .5, eye_[(4, -1)] - up * .6], .0019, lace)
    for i in range(4):
        for sg in (1, -1): A_, B_ = eye_[(i + 1, sg)], eye_[(i, -sg)]; md = (A_ + B_) / 2 + up * (1.3 if sg > 0 else .7); cord('Lace', [A_ - up * .6, A_ + up * .5, md, B_ + up * .5, B_ - up * .6], .0019, lace)
    kn = (eye_[(0, 1)] + eye_[(0, -1)]) / 2 + up * 1.6
    for sg in (1, -1):
        cord('Lace', [eye_[(0, sg)] - up * .5, eye_[(0, sg)] + up * .8, kn], .0019, lace); cord('Bow', [kn, kn + [sg * .018, .010, .006], kn + [sg * .040, .002, .007], kn + [sg * .043, -.014, .004], kn + [sg * .024, -.013, .006], kn + [0, 0, .004]], .0019, lace)
        tail = [kn, kn + [sg * .008, -.014, .006]] + [on(cx + sg * (.012 + .016 * t_), kn[1] - .03 - .085 * t_, .003) for t_ in np.linspace(0, 1, 5)]; cord('Lace end', tail, .0018, lace)
    for sg, S in ((1, 'L'), (-1, 'R')): # the outer seam down each leg
        pts = []
        for y in np.linspace(TOP - .05, HEM + .01, 60):
            kx = np.interp(y, [f.P[IX[f'foot.{S}']][1], f.P[IX[f'lowerleg01.{S}']][1], f.P[IX[f'upperleg01.{S}']][1]], [f.P[IX[f'{b}.{S}']][0] for b in ('foot', 'lowerleg01', 'upperleg01')]); kz = np.interp(y, [f.P[IX[f'foot.{S}']][1], f.P[IX[f'lowerleg01.{S}']][1], f.P[IX[f'upperleg01.{S}']][1]], [f.P[IX[f'{b}.{S}']][2] for b in ('foot', 'lowerleg01', 'upperleg01')]); d = unit(np.array([sg * 1., 0, .30])); h = B.ray_cast(Vector(np.array([kx, y, kz]) + d * .4), Vector(-d))
            if h[0]: pts.append(np.array(h[0]) + d * .0018)
        cord('Seam', pts, .0012, lea)
def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .50, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .22
    for loc, e, size, c in (((1.9, -2.6, 3.0), 150, 1.3, (1, .95, .88)), ((-2.9, -1.6, 1.7), 38, 2.2, (.78, .88, 1)), ((-1.3, 2.3, 2.7), 55, .8, (1, .93, .84)), ((1.7, 2.1, 2.3), 12, .8, (.85, .92, 1))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, size, c; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.35)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    n = 60; a = np.linspace(-12, 12, 2); prof = np.array([(-8, 0), *[(2.0 + 2.5 * math.sin(t), 2.5 - 2.5 * math.cos(t)) for t in np.linspace(0, math.pi / 2, 24)], (4.5, 12)]); v = np.array([(x, y, z) for y, z in prof for x in a]); k = len(prof); m = bpy.data.materials.new('Backdrop'); q = T(m); q.put(q.b.inputs['Base Color'], (.085, .080, .075)); q.b.inputs['Roughness'].default_value = .9; look.mesh('Backdrop', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k - 1)], m=m, yup=False)
VIEWS = dict(front=(('mid', 0, 0), 5.2, 0, 0, 80, (9, 16)), face=(('head', .085, .02), 1.05, 7, 2, 85, (4, 5)), three=(('head', .06, 0), 1.35, 42, 3, 85, (4, 5)), side=(('head', .05, 0), 1.5, 88, 1, 85, (4, 5)), hips=(('hip', 0, 0), 2.3, 8, 1, 70, (4, 5)), bust=(('head', -.17, 0), 2.5, 4, 1, 70, (4, 5)), body=(('mid', 0, 0), 5.2, 12, 1.5, 80, (9, 16)), back=(('mid', 0, 0), 5.2, 200, 1.5, 80, (9, 16)))
def shoot(f, out, view, W, spp):
    (w, up, _), d, yaw, pitch, lens, (a, b) = VIEWS[view]; s = bpy.context.scene; p = f.P[IX['head']] + [0, up, .05] if w == 'head' else np.array([0, .955 if w == 'mid' else .86, 0]); s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .008; s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 24; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .25; s.render.threads_mode = 'AUTO'; s.cycles.use_fast_gi = False
    t = time.time(); look.shot(f'{out}-{view}.jpg', p, d, yaw, pitch, (W, W * b // a), lens); print('OK', view, round(time.time() - t, 1), flush=True)
def build(parts=('hair', 'trousers')):
    parts = tuple(parts) + (() if 'trousers' in parts or os.environ.get('HEADONLY') else ('trousers',)); studio(); f = man(); f.body = flesh(f); eyes(f)
    if 'trousers' in parts and 'trousers' in globals(): trousers(f)
    if 'hair' in parts and 'hair' in globals(): hair(f)
    return f
if __name__ == '__main__':
    out, views = sys.argv[1], sys.argv[2].split(','); W = int(sys.argv[3]) if len(sys.argv) > 3 else 480; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 24; f = build(tuple(os.environ.get('PARTS', 'hair,trousers').split(',')))
    for v in views: shoot(f, out, v, W, spp)
