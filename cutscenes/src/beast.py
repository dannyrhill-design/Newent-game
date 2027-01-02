"""The Beast speaks: every line he has in the game (beast/voice/lines.tsv), one after another on one long timeline (render.py cuts them apart).

He is not the game's model here but the sculpture it was made from, with every hair a hair. How he moves and speaks is the
game's own acting (beast/src/acting.py), so voice and lips agree. First, in beast/: `all.sh 2048` and `face.sh 2048`.

    python beast.py OUT.blend
    python beast.py - PICTURE WIDTH SAMPLES beast@3.2       a single picture, seconds from the start of the first line"""
from common import *
import json, re
BEAST = os.path.join(HERE, '..', '..', 'beast'); sys.path.append(os.path.join(BEAST, 'src'))
from shape import EYE, EYE_R, HEAD_AT, HEAD_SCALE, to_world
from sdf import euler, noise, normals, smooth
FPS30 = 30; LOW = 1.22; VOICES = [q.split('\t')[0] for q in open(f'{BEAST}/voice/lines.tsv', encoding='utf-8').read().splitlines()[1:]]
CLIP = lambda v: 'say_open' if v == 'puzzles-are-open' else 'say_' + v.replace('-', '_')
def lines():
    """[(voice, first picture, how many)]"""
    L, at = [], 1
    for v in VOICES: n = int(round(json.load(open(f'{BEAST}/voice/{v}.json'))['length'] * FPS30)); L.append((v, at, n)); at += n
    return L
LINES = lines(); LENGTH = sum(n for *_, n in LINES)
M0 = np.array([to_world(e) - HEAD_AT for e in np.eye(3)]).T; local = lambda v: np.linalg.solve(M0, (np.asarray(v, float) - HEAD_AT).T).T
# the movements of his face, taken from the game's own script so that they can never differ
_src = open(f'{BEAST}/src/face.py', encoding='utf-8').read(); _ns = dict(np=np, euler=euler, smooth=smooth, EYE=EYE); exec(_src[_src.index('R17, P17'):_src.index('def coords')], _ns); fields = _ns['fields']

def around(f, n):
    from scipy.sparse import coo_matrix, diags
    e = np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]; A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; return diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def groups(o, W):
    """W: {bone: weight of every point}. Written a hundredth at a time, which is finer than skin can show."""
    for n, w in W.items():
        g = o.vertex_groups.new(name=n); q = np.round(np.clip(w, 0, 1) * 200).astype(int); order = np.argsort(q, kind='stable'); s = q[order]
        for x in np.unique(s):
            if x: a, b = np.searchsorted(s, [x, x + 1]); g.add(order[a:b].tolist(), x / 200, 'REPLACE')
def attach(o, rig): o.parent = rig; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = rig; return o

# ---------------------------------------------------------------- materials
def hide():
    m, nt = material('Hide'); p = nt.attr('rest').outputs['Vector']; col = nt.attr('col').outputs['Vector']; r = nt.attr('rough').outputs['Fac']; hairy = nt.attr('fur').outputs['Fac']; pore = nt.add('ShaderNodeTexVoronoi', {'Vector': p, 'Scale': 620.}).outputs[0]; pit = nt.ss(pore, .34, .04); fine = nt.noise(p, 1500, 4, .65); mid = nt.noise(p, 330, 5, .65); wrinkle = nt.ss(nt.add('ShaderNodeTexVoronoi', {'Vector': scaled(nt, p, (1, 1.5, 1)), 'Scale': 380.}, feature='DISTANCE_TO_EDGE').outputs[0], .10, .0)
    c = times_(nt, col, nt.m('ADD', .75, nt.m('MULTIPLY', mid, .55))); c = nt.mix(nt.m('MULTIPLY', pit, .5), c, (.006, .004, .004)); h = nt.m('ADD', nt.m('ADD', nt.m('MULTIPLY', pit, -.00022), nt.m('MULTIPLY', wrinkle, -.00012)), nt.m('ADD', nt.m('MULTIPLY', mid, .00034), nt.m('MULTIPLY', fine, .00008))); wet = nt.m('MULTIPLY', nt.ss(r, .42, .22), .9); sheen = nt.m('MULTIPLY', nt.ss(nt.noise(p, 45, 4, .6), .40, .70), .45)
    b = principled(nt, Base_Color=c, Roughness=nt.m('ADD', nt.m('MULTIPLY', r, .9), nt.m('MULTIPLY', fine, .12)), Subsurface_Weight=.22, Subsurface_Scale=.006, Coat_Weight=nt.m('MAXIMUM', wet, sheen), Coat_Roughness=.16, Specular_IOR_Level=.5); b.inputs['Subsurface Radius'].default_value = (1., .32, .2); nt.put(b.inputs['Normal'], nt.add('ShaderNodeBump', {'Height': h, 'Strength': 1., 'Distance': 1.}).outputs[0]); output(nt, b.outputs[0]); return m
def pelt():
    """Oily fur: nearly black, a little brown where the light goes through, and wet."""
    m, nt = material('Fur'); h = nt.add('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; i = nt.add('ShaderNodeHairInfo'); lock = nt.attr('lock').outputs['Fac']; k = nt.m('ADD', nt.m('MULTIPLY', i.outputs['Random'], .6), nt.m('MULTIPLY', lock, .4)); c = nt.mix(k, (.0035, .003, .0028), (.022, .017, .0145)); nt.put(h.inputs['Color'], nt.mix(nt.m('MULTIPLY', i.outputs['Intercept'], .35), c, (.040, .031, .025))); h.inputs['Roughness'].default_value = .19; h.inputs['Radial Roughness'].default_value = .28; h.inputs['Coat'].default_value = .5; output(nt, h.outputs[0]); return m
def eyeball():
    """A person's eye: veined white, a grey-blue iris that is amber round the pupil."""
    m, nt = material('Eyeball'); p = nt.attr('own').outputs['Vector']; s = nt.add('ShaderNodeSeparateXYZ', {0: p}); r = nt.m('SQRT', nt.m('ADD', nt.m('POWER', s.outputs[0], 2), nt.m('POWER', s.outputs[2], 2))); a = nt.m('ARCTAN2', s.outputs[2], s.outputs[0]); round_ = lambda k, d: nt.add('ShaderNodeCombineXYZ', {0: nt.m('MULTIPLY', nt.m('COSINE', a), k), 1: nt.m('MULTIPLY', nt.m('SINE', a), k), 2: nt.m('MULTIPLY', r, d)}).outputs[0]
    fib = nt.noise(round_(17., 2.6), 1., 6, .7); crypt = nt.noise(round_(5., 9.), 1., 4, .6); white = nt.mix(nt.noise(p, 3.5, 4), (.62, .56, .47), (.80, .76, .69)); v = nt.add('ShaderNodeTexVoronoi', {'Vector': nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, 7.), 1: scaled(nt, nt.add('ShaderNodeTexNoise', {'Vector': p, 'Scale': 9.}).outputs[1], 1.6)}).outputs[0], 'Scale': 1.}, feature='DISTANCE_TO_EDGE').outputs[0]; white = nt.mix(nt.m('MULTIPLY', nt.ss(v, .045, .0), nt.ss(r, .48, .95)), white, (.42, .045, .03)); white = nt.mix(nt.m('MULTIPLY', nt.ss(r, .6, 1.), .7), white, (.42, .13, .09))
    iris = nt.mix(nt.ss(fib, .30, .72), (.018, .055, .085), (.22, .46, .62)); iris = nt.mix(nt.m('MULTIPLY', nt.ss(nt.m('ADD', r, nt.m('MULTIPLY', crypt, .10)), .31, .20), .9), iris, nt.mix(fib, (.09, .045, .012), (.58, .34, .11))); iris = nt.mix(nt.ss(r, .355, .425), iris, (.012, .020, .027)); c = nt.mix(nt.ss(nt.m('ADD', r, nt.m('MULTIPLY', nt.m('SUBTRACT', fib, .5), .02)), .405, .445), iris, white); c = nt.mix(nt.ss(r, .150, .136), c, (.0015, .0015, .0015)); c = nt.mix(nt.m('GREATER_THAN', s.outputs[1], 0), c, (.4, .1, .07))
    b = principled(nt, Base_Color=c, Roughness=.38, Subsurface_Weight=.25, Subsurface_Scale=.003); nt.put(b.inputs['Normal'], nt.add('ShaderNodeBump', {'Height': nt.m('MULTIPLY', nt.m('MULTIPLY', fib, nt.ss(r, .42, .38)), .0009), 'Distance': 1.}).outputs[0]); output(nt, b.outputs[0]); return m
def cornea():
    m, nt = material('Cornea'); g = nt.add('ShaderNodeBsdfGlossy', {'Color': (1, 1, 1, 1), 'Roughness': .015}); fr = nt.add('ShaderNodeFresnel', {'IOR': 1.45}).outputs[0]; output(nt, nt.add('ShaderNodeMixShader', {0: fr, 1: nt.add('ShaderNodeBsdfTransparent').outputs[0], 2: g.outputs[0]}).outputs[0]); return m
def inside():
    """Teeth, gums and tongue, all wet."""
    m, nt = material('Mouth'); c = nt.attr('Color').outputs['Color']; p = nt.attr('rest').outputs['Vector']; s = nt.add('ShaderNodeSeparateColor', {0: c}); soft = nt.ss(nt.m('DIVIDE', s.outputs[0], nt.m('ADD', s.outputs[1], .001)), 1.9, 3.); n = nt.noise(p, 300, 5, .7); f = nt.noise(p, 1300, 3, .65); buds = nt.ss(nt.add('ShaderNodeTexVoronoi', {'Vector': p, 'Scale': 640.}).outputs[0], .45, .05); c = times_(nt, c, nt.m('ADD', .75, nt.m('MULTIPLY', n, .9)))
    b = principled(nt, Base_Color=c, Roughness=nt.m('ADD', .22, nt.m('MULTIPLY', n, .25)), Subsurface_Weight=.35, Subsurface_Scale=.004, Coat_Weight=.9, Coat_Roughness=.06); nt.put(b.inputs['Normal'], nt.add('ShaderNodeBump', {'Height': nt.m('ADD', nt.m('MULTIPLY', f, .00016), nt.m('MULTIPLY', nt.m('MULTIPLY', buds, soft), .00045)), 'Distance': 1.}).outputs[0]); output(nt, b.outputs[0]); return m

# ---------------------------------------------------------------- hair that goes with the skin
def rider():
    """Each hair remembers the little triangle it grew from and how it stood to it, and stands to it the same way wherever the skin goes."""
    g = bpy.data.node_groups.get('Grows from')
    if g: return g
    g = bpy.data.node_groups.new('Grows from', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface; I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); I.new_socket('Skin', in_out='INPUT', socket_type='NodeSocketObject'); I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N, L = g.nodes, g.links; i, o = N.new('NodeGroupInput'), N.new('NodeGroupOutput'); skin = N.new('GeometryNodeObjectInfo'); skin.transform_space = 'RELATIVE'; L.new(i.outputs['Skin'], skin.inputs['Object']); pos = N.new('GeometryNodeInputPosition').outputs[0]; live = lambda q: next(x for x in q if x.enabled)
    def named(n, kind): a = N.new('GeometryNodeInputNamedAttribute'); a.data_type = kind; a.inputs['Name'].default_value = n; return next(x for x in a.outputs if x.enabled and x.name == 'Attribute')
    def corner(n): s = N.new('GeometryNodeSampleIndex'); s.data_type = 'FLOAT_VECTOR'; s.domain = 'POINT'; L.new(skin.outputs['Geometry'], s.inputs['Geometry']); L.new(pos, next(x for x in s.inputs if x.enabled and x.name == 'Value')); L.new(named(n, 'INT'), s.inputs['Index']); return live(s.outputs)
    def vm(op, a, b=None):
        n = N.new('ShaderNodeVectorMath'); n.operation = op; L.new(a, n.inputs[0])
        if b is not None: L.new(b, n.inputs['Scale' if op == 'SCALE' else 1])
        return n.outputs[0]
    A, B, C = (corner(n) for n in ('i0', 'i1', 'i2')); x = vm('NORMALIZE', vm('SUBTRACT', B, A)); z = vm('NORMALIZE', vm('CROSS_PRODUCT', x, vm('SUBTRACT', C, A))); y = vm('CROSS_PRODUCT', z, x); s = N.new('ShaderNodeSeparateXYZ'); L.new(named('stand', 'FLOAT_VECTOR'), s.inputs[0]); p = A
    for a, k in zip((x, y, z), s.outputs): p = vm('ADD', p, vm('SCALE', a, k))
    e = N.new('GeometryNodeSetPosition'); L.new(i.outputs['Geometry'], e.inputs['Geometry']); L.new(p, e.inputs['Position']); L.new(e.outputs[0], o.inputs[0]); return g
def grow(name, skin, v, tri, P, radii, mat, coll, lock=None):
    """P: (hairs, points, 3) as they lie while he rests; tri: the three points of the skin each one grows from."""
    a, b, c = (v[tri[:, k]] for k in range(3)); u = lambda q: q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-12); x = u(b - a); z = u(np.cross(x, c - a)); y = np.cross(z, x); d = P - a[:, None]; Q = np.stack([(d * e[:, None]).sum(-1) for e in (x, y, z)], -1); o = strands(name, P, radii, mat, coll); h = o.data; h.attributes.new('stand', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', Q.astype(np.float32).ravel()); [h.attributes.new(f'i{k}', 'INT', 'CURVE').data.foreach_set('value', tri[:, k].astype(np.int32)) for k in range(3)]
    if lock is not None: h.attributes.new('lock', 'FLOAT', 'CURVE').data.foreach_set('value', lock.astype(np.float32))
    m = o.modifiers.new('Grows from', 'NODES'); m.node_group = rider(); getattr(m.properties.inputs, next(q.identifier for q in m.node_group.interface.items_tree if q.in_out == 'INPUT' and q.name == 'Skin')).value = skin; return o
def coat(v, f, g, hairy, length, lift, n, seed, clump, points=12):
    """Matted hair over a surface: hairs in locks that stick together at the ends. g: which way it lies. Returns triangles, hairs, locks."""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); nn = normals(v.astype(np.float32), f).astype(float); area_ = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1); q = area_ * smooth(.18, .7, hairy[f].mean(1)); t = r.choice(len(f), n, p=q / q.sum()); b = r.dirichlet((1, 1, 1), n); I = f[t]; mixed = lambda a: (a[I] * (b[..., None] if a.ndim > 1 else b)).sum(1); root = mixed(v); N_ = mixed(nn); G = mixed(g.astype(float)); unit = lambda x: x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-9); N_ = unit(N_); G = unit(G - N_ * (G * N_).sum(1, keepdims=True)); L = mixed(length) * r.uniform(.65, 1.2, n); up = mixed(lift) * r.uniform(.6, 1.5, n)
    size = int((area_ * .5 * (hairy[f].mean(1) > .3)).sum() / clump ** 2); heads = r.choice(n, min(size, n // 6), False); tree = cKDTree(root[heads]); _, k = tree.query(root); lead = heads[k]; s = np.linspace(0, 1, points)[None, :, None]; wave = r.normal(0, 1, (n, 1, 3)) * .035; bend = np.array([0, 0, -.30])
    path = lambda j: root[j][:, None] - N_[j][:, None] * .0012 + L[j][:, None, None] * (G[j][:, None] * s + N_[j][:, None] * up[j][:, None, None] * (1.7 * s - 1.05 * s ** 2) + bend * up[j][:, None, None] * s ** 2)
    own = path(np.arange(n)) + L[:, None, None] * wave * s * np.sin(s * 5 + r.uniform(0, 6, (n, 1, 1))); go = path(lead) + (N_[lead] * r.normal(0, .0006, (n, 1)) + r.normal(0, .00045, (n, 3)))[:, None]; stick = np.where(r.random(n) < .07, .12, r.uniform(.84, .985, n))[:, None, None] * smooth(.02, .62, s); return I, own * (1 - stick) + go * stick, r.random(n)[lead]

# ---------------------------------------------------------------- him
def beast(c):
    with bpy.data.libraries.load(os.path.join(BEAST, 'work', 'face_animated.blend')) as (a, b): b.objects = [n for n in a.objects if n in ('BeastRig', 'Beast_ClawsTeethTongue')]; b.actions = [n for n in a.actions if n.startswith('say_')]
    rig = bpy.data.objects['BeastRig']; bits = bpy.data.objects['Beast_ClawsTeethTongue']; [c.objects.link(o) for o in (rig, bits)]; rig.hide_render = True
    for x in (rig, bits.data.shape_keys): [x.animation_data.nla_tracks.remove(t) for t in list(x.animation_data.nla_tracks)]; x.animation_data.action = None
    n_ = lambda o: len(o.data.vertices); q = np.empty(n_(bits) * 3, np.float32); bits.data.vertices.foreach_get('co', q); bits.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', q); bits.data.materials.clear(); bits.data.materials.append(inside()); m = bits.modifiers.new('Rounder', 'SUBSURF'); m.levels = 0; m.render_levels = 2; bits.data.shade_smooth()
    skin = hide(); fur = pelt()
    # the head: a stiff skull, a jaw that swings, ears that flop, as beast/src/build.py has it
    d = np.load(f'{BEAST}/work/head_hi.npz'); v, f = d['v'].astype(float), d['f']; l = local(v); line = -.047 - .27 * np.clip(-l[:, 1] - .04, 0, 1); jw = smooth(line + .012, line - .016, l[:, 2]) * smooth(.035, -.06, l[:, 1]); mid = -.052 - .33 * np.clip(-l[:, 1] - .05, 0, 1); jw = np.where(l[:, 1] < -.09, (l[:, 2] < mid) * 1., jw); A = around(f, len(v)); back = l[:, 1] > -.115
    for _ in range(320): jw = np.where(back, .5 * jw + .5 * (A @ jw), jw)
    head = surface('Head', v, f, skin, dict(rest=v, col=d['col'], rough=d['rough'], fur=d['fur']), coll=c); er = smooth(.085, .15, np.abs(l[:, 0])) * smooth(-.02, .02, l[:, 2]) * (1 - jw); left = l[:, 0] > 0; groups(head, {'jaw': jw, 'head': (1 - jw) * (1 - er / np.maximum(1 - jw, 1e-6) * (jw < .999)), 'ear.L': er * left, 'ear.R': er * ~left}); attach(head, rig)
    head.shape_key_add(name='Basis', from_mix=False)
    for name, D in fields(l, jw).items():
        for s in (1, -1): p = l + D - EYE * (s, 1, 1); r = np.linalg.norm(p, axis=1); near = np.linalg.norm(l - EYE * (s, 1, 1), axis=1) >= EYE_R + .0002; D = D + p * (np.maximum((EYE_R + .0006) / np.maximum(r, 1e-6) - 1, 0) * near)[:, None]
        k = head.shape_key_add(name=name, from_mix=False); k.slider_max = 2; k.points.foreach_set('co', (v + D @ M0.T).astype(np.float32).ravel())
    import ast   # which way the hair lies is worked out in beast/src/sculpt.py, which cannot be imported without sculpting
    tree = ast.parse(open(f'{BEAST}/src/sculpt.py').read()); from shape import J; ns = dict(np=np, noise=noise, smooth=smooth, J=J); exec(compile(ast.Module([q for q in tree.body if isinstance(q, ast.FunctionDef) and q.name in ('flow', 'headflow')], []), 'sculpt', 'exec'), ns)
    nn = normals(v.astype(np.float32), f); g = ns['headflow'](l.astype(np.float32), nn) @ M0.T; bk = smooth(-.08, .06, l[:, 1]); inner = smooth(.10, .14, np.abs(l[:, 0])) * (l[:, 2] > 0) * (nn[:, 1] < .2); h = d['fur'] * (1 - .8 * inner)
    muzzle = smooth(-.10, -.18, l[:, 1]); I, P, lock = coat(v, f, g, np.clip(h, 0, 1), .017 + .042 * bk - .006 * muzzle, .20 + .16 * bk, 330000, 12, .0072); grow('Head fur', head, v, I, P, np.linspace(.000095, .000030, P.shape[1]), fur, c, lock)
    r = np.random.default_rng(4); w = smooth(-.17, -.24, l[:, 1]) * smooth(.012, .028, np.abs(l[:, 0])) * smooth(-.075, -.05, l[:, 2]) * smooth(.012, -.01, l[:, 2]) * (jw < .5) * (nn[:, 1] < .5); t = r.choice(len(f), 90, p=(q := w[f].mean(1)) / q.sum()); I = f[t]; at = v[I].mean(1); k = np.linspace(0, 1, 26)[None, :, None]; L = r.uniform(.035, .10, 90)[:, None, None]; dr = nn[I].mean(1) * .8 + np.stack([np.sign(at[:, 0]) * .9, -.3 + 0 * at[:, 0], r.normal(-.1, .2, 90)], 1); dr /= np.linalg.norm(dr, axis=1, keepdims=True); grow('Whiskers', head, v, I, at[:, None] + L * (dr[:, None] * k + np.array([0, .10, -.45]) * k ** 2.2), np.linspace(.00017, .00002, 26), fur, c, r.random(90))
    # neck, shoulders and chest
    d = np.load(f'{BEAST}/work/body_hi.npz'); v, f = d['v'].astype(float), d['f']; keep = v[:, 2] > LOW; f = f[keep[f].all(1)]; u = np.unique(f); at = np.zeros(len(v), int); at[u] = np.arange(len(u)); v, f = v[u], at[f]; col, ro, h = d['col'][u], d['rough'][u], d['fur'][u]; body = surface('Body', v, f, skin, dict(rest=v, col=col, rough=ro, fur=h), coll=c)
    with bpy.data.libraries.load(os.path.join(BEAST, 'work', 'face_animated.blend')) as (a, b): b.objects = ['Beast_Body']
    from scipy.spatial import cKDTree
    lo = bpy.data.objects['Beast_Body']; q = np.empty(n_(lo) * 3, np.float32); lo.data.vertices.foreach_get('co', q); W = np.zeros((n_(lo), len(lo.vertex_groups))); [W.__setitem__((i, e.group), e.weight) for i, p in enumerate(lo.data.vertices) for e in p.groups]; dist, j = cKDTree(q.reshape(-1, 3)).query(v, k=6); s = 1 / (dist + .002) ** 2; s /= s.sum(1, keepdims=True); W = (W[j] * s[..., None]).sum(1); A = around(f, len(v))
    for _ in range(40): W = .5 * W + .5 * (A @ W)
    W /= W.sum(1, keepdims=True); groups(body, {g_.name: W[:, g_.index] for g_ in lo.vertex_groups if W[:, g_.index].max() > .004}); attach(body, rig); bpy.data.objects.remove(lo)
    nn = normals(v.astype(np.float32), f); g = ns['flow'](v.astype(np.float32), nn); ax = np.abs(v[:, 0]); z = v[:, 2]; mane = smooth(1.60, 1.70, z + .35 * (v[:, 1] - .02)) * (ax < .33); big = np.maximum(mane, .35 * smooth(1.5, 1.6, z) * (ax < .4)); I, P, lock = coat(v, f, g, np.clip(h, 0, 1), .066 + .052 * big, .30 + .20 * big, 420000, 11, .0150, 13); grow('Body fur', body, v, I, P, np.linspace(.000140, .000040, P.shape[1]), fur, c, lock)
    # eyes: the ball, the clear bulge in front of it, a lid and its lashes
    R = EYE_R * HEAD_SCALE; e = to_world(EYE); th = np.linspace(0, np.pi, 90)[:, None]; ph = np.linspace(0, 2 * np.pi, 128, endpoint=False)[None]; D = np.stack([np.sin(th) * np.cos(ph), -np.cos(th) * np.ones_like(ph), np.sin(th) * np.sin(ph)], -1); i = np.arange(90 * 128).reshape(90, 128); F = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)[:, ::-1]; dish = 1 - .055 * np.clip(1 - (th / .43) ** 2, 0, 1); bulge = 1.002 + .060 * np.clip(1 - (th / .50) ** 2, 0, 1) ** 1.2; ball, clear = eyeball(), cornea()
    a = np.linspace(0, np.pi, 160)[None]; b_ = np.radians(np.linspace(18, 100, 60))[:, None]; Ld = np.stack([np.cos(a) * np.ones_like(b_), -np.sin(a) * np.cos(b_), np.sin(a) * np.sin(b_)], -1); i = np.arange(60 * 160).reshape(60, 160); LF = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    for S, s in (('.L', 1), ('.R', -1)):
        E = e * (s, 1, 1)
        for nm, k, mt in (('Eye', dish, ball), ('Cornea', bulge, clear)): o = surface(nm + S, (D * k[..., None] * R).reshape(-1, 3) + E, F, mt, dict(own=D.reshape(-1, 3)), coll=c); groups(o, {'eye' + S: np.ones(90 * 128)}); attach(o, rig); o.visible_shadow = nm == 'Eye'
        lp = (Ld * R * 1.078).reshape(-1, 3); fold = noise(lp.astype(np.float32), (90, 420, 420), 9, 3); lp *= (1 + .012 * (fold - .5) + .008 * np.sin(np.repeat(np.linspace(0, 1, 60), 160) * 34))[:, None]; lv = lp + E; t = np.repeat(np.linspace(0, 1, 60), 160); lc = np.array([.046, .031, .027]) * (.5 + fold)[:, None]; lc = lc * smooth(0, .12, t)[:, None] + (1 - smooth(0, .12, t))[:, None] * (.12, .028, .022); lid = surface('Lid' + S, lv, LF, skin, dict(rest=lv, col=lc, rough=.42 - .16 * (1 - smooth(0, .1, t)), fur=0 * t), coll=c); m = lid.modifiers.new('Thick', 'SOLIDIFY'); m.thickness = .0014; m.offset = 0; groups(lid, {'lid' + S: np.ones(len(lv))}); attach(lid, rig); lid.modifiers.move(1, 0)
        bare = surface('Lash line' + S, lv, LF, None, coll=c); groups(bare, {'lid' + S: np.ones(len(lv))}); attach(bare, rig); bare.hide_render = True; n = 95; r = np.random.default_rng(6 + s); j = r.integers(18, 141, n); I = np.stack([j, j + 1, j + 160], 1); at = lv[I].mean(1); d_ = at - E; d_ /= np.linalg.norm(d_, axis=1, keepdims=True); k = np.linspace(0, 1, 12)[None, :, None]; L = r.uniform(.006, .0125, n)[:, None, None]; grow('Lashes' + S, bare, lv, I, at[:, None] + L * ((d_ + r.normal(0, .14, (n, 3)) + [0, -.15, -.30])[:, None] * k + np.array([0, -.1, .75]) * k ** 2), np.linspace(.00012, .00002, 12), fur, c, r.random(n))
    # his lines, end to end
    for owner, tail in ((rig, ''), (bits.data.shape_keys, '_Beast_ClawsTeethTongue'), (head.data.shape_keys, '_Beast_Head')):
        ad = owner.animation_data_create(); tr = ad.nla_tracks.new(); tr.name = 'Lines'
        for v_, at_, n in LINES: act = bpy.data.actions[CLIP(v_) + tail]; st = tr.strips.new(v_, at_, act); st.action_slot = act.slots[0]; st.action_frame_start, st.action_frame_end = 0, n; st.frame_start, st.frame_end = at_, at_ + n; st.extrapolation = 'HOLD' if at_ == 1 else 'NOTHING'
    return rig

# ---------------------------------------------------------------- where he stands: the lake on a snowy night, the orbs about him
def lake(s, c):
    m, nt = material('Black water'); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; b = principled(nt, Base_Color=(.004, .007, .010, 1), Roughness=.07); tm = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; q = nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, (1, 2.4, 1)), 1: nt.add('ShaderNodeCombineXYZ', {0: nt.m('MULTIPLY', tm, .15), 1: nt.m('MULTIPLY', tm, .3)}).outputs[0]}).outputs[0]; bump(nt, b, nt.m('MULTIPLY', nt.noise(q, 2.2, 4, .6), .05), 1.); finish(nt, b.outputs[0]); surface('Lake', [(-120, 3, 0), (120, 3, 0), (120, 160, 0), (-120, 160, 0)], [(0, 1, 2, 3)], m, coll=c)
    bark, nt = material('Far trees'); finish(nt, nt.add('ShaderNodeBsdfDiffuse', {0: (.030, .032, .034, 1)}).outputs[0]); r = np.random.default_rng(8); P, rad = [], []
    def branch(a, d, L, w, depth):
        k = np.linspace(0, 1, 9)[:, None]; e = d + r.normal(0, .16, 3) + [0, 0, .10]; q = a + d * L * k + (e - d) * L * k ** 2; P.append(q); rad.append(np.linspace(w, w * .55, 9))
        if depth:
            for _ in range(4 if depth > 2 else 3): j = r.integers(3, 9); v = d * .7 + r.normal(0, .55, 3); branch(q[j], v / np.linalg.norm(v), L * r.uniform(.5, .75), w * .5, depth - 1)
    for i in range(26): x = -17 + 34 * i / 25 + r.normal(0, .6); y = r.uniform(17, 27); h = r.uniform(3.2, 5.); branch(np.array([x, y, 0.]), np.array([r.normal(0, .07), 0, 1.]), h, r.uniform(.10, .22), 4)
    strands('Far trees', np.array(P), np.array(rad), bark, c); snow = weather.snowfall(s, 5200, (7, 9, 5), (.30, .12, -.85), .0042, 5, near=.55); far = weather.snowfall(s, 9000, (26, 30, 12), (.4, .2, -1.), .010, 6, near=6.)
    t = np.arange(1, LENGTH + 1) / FPS30; T_ = LENGTH / FPS30; PALE = [(.12, 1, .2), (1, .36, .05), (.78, 1, .46)]; import bmesh; M = []
    for i, q in enumerate(PALE): m, nt = material(f'Orb {i}'); lw = nt.add('ShaderNodeLayerWeight', {'Blend': .4}).outputs['Facing']; output(nt, nt.add('ShaderNodeEmission', {0: nt.mix(nt.ss(lw, .02, .45), (1, 1, .80), q), 1: 3.2}).outputs[0]); a = bpy.data.meshes.new('Orb'); b_ = bmesh.new(); bmesh.ops.create_uvsphere(b_, u_segments=48, v_segments=32, radius=1); b_.to_mesh(a); b_.free(); a.materials.append(m); a.shade_smooth(); M.append(a)
    def drift(at, far_, k): a, b1, d = r.uniform(0, 6.28, 3); w = r.uniform(.25, .55, 3); return np.stack([at[0] + far_ * (np.sin(t * w[0] + a) + .4 * np.sin(t * w[1] * 2.3 + b1)), at[1] + far_ * .8 * np.sin(t * w[1] + b1), at[2] + far_ * .7 * (np.sin(t * w[2] + d) + .3 * np.sin(t * w[0] * 2.9 + a))], 1)
    fr = np.arange(1, LENGTH + 1)
    for i in range(20):
        near = i < 4; at = [(-.50, .30, 1.98), (.52, .42, 1.70), (-.62, .75, 1.62), (.70, .95, 2.12)][i] if near else (r.uniform(-4.6, 4.6), r.uniform(3.2, 13), r.uniform(1.1, 3.5)); o = bpy.data.objects.new('Orb', M[i % 3]); c.objects.link(o); size = .017 if near else r.uniform(.028, .055); p = drift(at, .07 if near else .5, i); glow = 1 + .18 * np.sin(t * r.uniform(1.2, 2.6) + i); bake(o, fr, {'location': p, 'scale': np.repeat((size * glow)[:, None], 3, 1)})
        if near: q = lamp(c, at, PALE[i % 3], .009, .03, 'Orb light'); bake(q, fr, {'location': p})
def scene_():
    kit.SPAN['beast'] = (0., LENGTH / FPS30); s = shotlib_scene('beast', LENGTH, fog=.030, fog_colour=(.010, .015, .023), fog_low=-1., snow=.2, sky=.45, exposure=.55, look='AgX - Punchy'); s.render.fps = FPS30; s.render.resolution_x, s.render.resolution_y = 2560, 1440; s['begins'] = 0.; s['straight'] = 1; s['pictures'] = LENGTH; key(s, '["time"]', [(1, 0.), (LENGTH, LENGTH / FPS30)], linear=True); c = s.collection
    camera(s, 'His face', [(1, (0, 1.88, 1.62), (0, 1.835, .10))], 49, fstop=5.6, focus=[(1, 1.40)], hand=.035); lake(s, c); beast(c); to = (0, -.10, 1.88)
    area(c, (-1.05, -2.1, 2.75), to, (1, .84, .66), 52, .42, 'Warm, from the upper left'); area(c, (1.55, -1.7, 1.55), to, (.66, .78, 1), 24, .5, 'Cold, from the right'); area(c, (1.30, 1.45, 2.75), to, (.55, .72, 1), 20, .45, 'Moon behind him'); area(c, (-1.6, 1.25, 2.35), to, (.55, .72, 1), 6, .45, 'The other rim'); return s
import shotlib, weather
shotlib_scene = shotlib.scene
if __name__ == '__main__': cli(lambda n: scene_(), ['beast'])
