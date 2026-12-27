"""Shots 1 to 8: what the dark has made of the last train, and the ride on it.

    python train.py OUT.blend                          all of them, in one file
    python train.py - PICTURE W SPP 3@5.2 ...          single pictures, to look at: PICTURE03-5.2.jpg (EEVEE=1 for the quick light)

The train, the station and the rails are the game's own (trains/*.glb, made by map/tools/export-train.html). Here they get skin, wet, breath and light."""
import os, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'cinematic', 'src')]
import film, kit
kit.SPAN.update(film.SPAN)
from village import *
from fx import *
import line, weather
from line import rail, spot, HALT, PARTS
G2B = lambda p: Vector((p[0], -p[2], p[1]))
def smooth_(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def own(s): c = bpy.data.collections.new(s.name + ' own'); s.collection.children.link(c); return c
def cam(s, pts, lens=28, **k): return camera(s, s.name, [(T(t), e, a, *r) for t, e, a, *r in pts], lens, **k)
BREATH = 3.7   # seconds

# ---------------------------------------------------------------- what it is made of
def pulse(nt, lo, hi): return nt.m('ADD', lo, nt.m('MULTIPLY', scene_value(nt, 'breath').outputs['Fac'], hi - lo))
def principled(nt, col, rough, height=None, strength=.8, normal=None, **k):
    b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': rough}); [nt.put(b.inputs[n.replace('_', ' ')], v) for n, v in k.items()]
    if normal is not None: t = nt.add('ShaderNodeTexImage', {0: nt.add('ShaderNodeUVMap').outputs[0]}); t.image = normal; nt.put(b.inputs['Normal'], nt.add('ShaderNodeNormalMap', {'Color': t.outputs[0], 'Strength': .9}).outputs[0])
    if height is not None: bump(nt, b, height, strength)
    return b
def flesh(old):
    """A new material for each of the train's own, by name; its carved relief is kept."""
    kind = old.name.split('.')[0]; pics = [n.image for n in old.node_tree.nodes if n.type == 'TEX_IMAGE']; nm = pics[0] if kind in ('hide', 'bone', 'pale') and pics else None
    if nm: nm.colorspace_settings.name = 'Non-Color'
    m, nt = material('Train ' + kind); p = nt.add('ShaderNodeTexCoord').outputs['Object']; v = nt.attr('Color').outputs['Color']; mul, add, sub = (lambda a, b: nt.m('MULTIPLY', a, b)), (lambda a, b: nt.m('ADD', a, b)), (lambda a, b: nt.m('SUBTRACT', a, b))
    big, mid, fine = nt.noise(p, 1.6, 5, .62), nt.noise(p, 11., 6, .65), nt.noise(p, 90., 4, .7); warp = nt.add('ShaderNodeVectorMath', {0: p, 1: scaled(nt, nt.add('ShaderNodeTexNoise', {0: scaled(nt, p, 6.), 'Detail': 4.}).outputs[1], .16)}).outputs[0]
    def veins(size, width): q = nt.add('ShaderNodeTexVoronoi', {0: warp}, feature='DISTANCE_TO_EDGE'); q.inputs['Scale'].default_value = size; return nt.ss(q.outputs[0], width, 0.)
    if kind == 'pale':      # dead skin, thin over what is under it, and wet
        ve = nt.m('MAXIMUM', mul(veins(7., .035), nt.ss(big, .38, .62)), mul(veins(19., .05), .45)); c = nt.mix(big, (.40, .335, .265), (.27, .205, .185)); c = nt.mix(mul(nt.ss(mid, .52, .74), .5), c, (.15, .085, .10)); c = nt.mix(mul(ve, .62), c, (.13, .085, .15)); c = nt.mix(mul(nt.ss(nt.noise(scaled(nt, p, (9., 9., 1.3)), 1., 5, .7), .56, .72), .55), c, (.12, .025, .018)); c = nt.mix(1, nt.mix(1, c, v, 'MULTIPLY'), v, 'MULTIPLY'); pores = nt.add('ShaderNodeTexVoronoi', {0: p}); pores.inputs['Scale'].default_value = 150.
        b = principled(nt, c, nt.m('SUBTRACT', .50, mul(nt.ss(mid, .35, .65), .26)), add(add(mul(mid, .006), mul(nt.ss(pores.outputs[0], .0, .5), .0016)), mul(ve, .0040)), .9, nm, Subsurface_Weight=.16, Subsurface_Radius=(.9, .28, .14), Subsurface_Scale=.03, Coat_Weight=.45, Coat_Roughness=.12)
    elif kind == 'hide':    # like a beetle's back, black until the light slides over it
        lw = nt.add('ShaderNodeLayerWeight', {0: .35}).outputs[1]; c = nt.mix(nt.ss(lw, .1, .8), nt.mix(big, (.010, .014, .013), (.030, .026, .020)), (.022, .060, .055)); c = nt.mix(mul(nt.ss(mid, .56, .74), .55), c, (.085, .050, .030)); b = principled(nt, nt.mix(.5, c, v, 'MULTIPLY'), add(.20, mul(nt.ss(mid, .35, .7), .34)), add(mul(mid, .009), mul(fine, .0016)), .9, nm, Coat_Weight=.7, Coat_Roughness=.10, Specular_IOR_Level=.6)
    elif kind == 'bone':
        c = nt.mix(big, (.36, .29, .20), (.24, .175, .11)); c = nt.mix(nt.ss(mid, .50, .72), c, (.075, .045, .028)); c = nt.mix(mul(nt.ss(fine, .60, .72), .6), c, (.045, .028, .02)); b = principled(nt, nt.mix(1, c, v, 'MULTIPLY'), add(.30, mul(mid, .42)), add(mul(mid, .0085), mul(fine, .0022)), .9, nm, Subsurface_Weight=.08, Subsurface_Radius=(.6, .35, .2), Subsurface_Scale=.03, Coat_Weight=.25, Coat_Roughness=.2)
    elif kind == 'gum':
        ve = veins(14., .05); c = nt.mix(big, (.30, .020, .018), (.17, .012, .020)); c = nt.mix(mul(ve, .7), c, (.055, .004, .018)); c = nt.mix(nt.ss(mid, .60, .75), c, (.42, .12, .09)); b = principled(nt, nt.mix(.6, c, v, 'MULTIPLY'), .17, add(mul(mid, .016), add(mul(ve, .004), mul(fine, .0014))), .9, Subsurface_Weight=.3, Subsurface_Radius=(1., .2, .1), Subsurface_Scale=.05, Coat_Weight=1., Coat_Roughness=.05); b.inputs['Emission Color'].default_value = (1, .06, .03, 1); nt.put(b.inputs['Emission Strength'], pulse(nt, .004, .035))
    elif kind == 'tooth':
        c = nt.mix(nt.ss(mid, .35, .7), (.56, .47, .30), (.30, .20, .095)); c = nt.mix(nt.ss(nt.noise(p, 26., 5, .7), .52, .70), c, (.10, .045, .022)); c = nt.mix(mul(nt.ss(big, .5, .68), .6), c, (.20, .018, .012)); b = principled(nt, c, .22, add(mul(fine, .0012), mul(mid, .003)), .8, Subsurface_Weight=.15, Subsurface_Radius=(.6, .4, .2), Subsurface_Scale=.02, Coat_Weight=.7, Coat_Roughness=.07)
    elif kind == 'sinew': c = nt.mix(mid, (.030, .016, .015), (.075, .030, .024)); b = principled(nt, nt.mix(.5, c, v, 'MULTIPLY'), add(.18, mul(mid, .3)), add(mul(mid, .005), mul(fine, .001)), .9, Coat_Weight=.8, Coat_Roughness=.10)
    elif kind == 'steel': c = nt.mix(nt.ss(mid, .42, .62), (.09, .095, .10), (.085, .032, .014)); b = principled(nt, c, add(.30, mul(mid, .5)), add(mul(mid, .004), mul(fine, .0014)), .8, Metallic=nt.ss(mid, .62, .42))
    elif kind in ('fire',): b = principled(nt, (.02, .01, .01, 1), 1.); q = nt.add('ShaderNodeVectorMath', {0: p, 1: nt.add('ShaderNodeCombineXYZ', {2: mul(flow(nt), -.6)}).outputs[0]}).outputs[0]; f = nt.ss(nt.noise(q, 7., 5, .65), .3, .7); nt.put(b.inputs['Emission Color'], nt.mix(f, (1, .10, .012), (1, .52, .13))); nt.put(b.inputs['Emission Strength'], mul(pulse(nt, .5, 2.6), add(.05, nt.m('POWER', f, 2.))))
    elif kind == 'eye': b = principled(nt, (.02, .01, .01, 1), .1); b.inputs['Emission Color'].default_value = (1, .42, .10, 1); nt.put(b.inputs['Emission Strength'], pulse(nt, 2., 6.))
    elif kind == 'caul':    # the skin between its ribs, with somebody behind it
        t = nt.add('ShaderNodeTexImage', {0: nt.add('ShaderNodeUVMap').outputs[0]}); t.image = pics[0]; ve = veins(6., .03); c = nt.mix(1, t.outputs[0], v, 'MULTIPLY'); b = principled(nt, nt.mix(mul(ve, .6), nt.mix(.5, c, (.30, .10, .05), 'MIX'), (.07, .010, .012)), add(.16, mul(mid, .2)), add(mul(mid, .010), mul(ve, .006)), .9, Subsurface_Weight=.3, Subsurface_Radius=(1., .3, .12), Subsurface_Scale=.06, Coat_Weight=.9, Coat_Roughness=.07); nt.put(b.inputs['Emission Color'], nt.mix(mul(ve, .75), nt.mix(1, c, (1., .36, .12), 'MULTIPLY'), (.05, .004, .002))); nt.put(b.inputs['Emission Strength'], pulse(nt, .10, .50))
    else:   # those who were caught in it
        ve = veins(12., .04); c = nt.mix(mid, (.40, .20, .13), (.24, .095, .07)); c = nt.mix(mul(ve, .6), c, (.09, .014, .02)); b = principled(nt, nt.mix(1, c, v, 'MULTIPLY'), .24, add(mul(mid, .005), mul(fine, .0012)), .9, Subsurface_Weight=.35, Subsurface_Radius=(1., .3, .15), Subsurface_Scale=.05, Coat_Weight=.9, Coat_Roughness=.08); nt.put(b.inputs['Emission Color'], nt.mix(1, c, v, 'MULTIPLY')); nt.put(b.inputs['Emission Strength'], pulse(nt, .02, .20))
    finish(nt, b.outputs[0]); m.diffuse_color = (.5, .5, .5, 1); return m
def misted(m):
    """The station's and the railway's own materials, in the mist like everything else."""
    if m.get('misted'): return
    m['misted'] = 1; nt = NT(m.node_tree); o = next(n for n in nt.n if n.type == 'OUTPUT_MATERIAL'); l = o.inputs[0].links[0].from_socket; b = next((n for n in nt.n if n.type == 'BSDF_PRINCIPLED'), None); g = nt.add('ShaderNodeGroup', node_tree=group_fog()); nt.put(g.inputs[0], l); nt.put(o.inputs[0], g.outputs[0])
    if b and not (b.inputs['Emission Strength'].default_value > 1.2): grain(nt, b, None, .8, .9)

# ---------------------------------------------------------------- bringing it in
def bring(name):
    was = set(bpy.data.objects); bpy.context.scene.render.fps = 24; bpy.ops.import_scene.gltf(filepath=f'{PARTS}/{name}.glb'); new = [o for o in bpy.data.objects if o not in was]
    for o in new: o.animation_data_clear(); [c.objects.unlink(o) for c in list(o.users_collection)]
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    return new
CARS = (('engine', 4.65), ('carriage-1', 17.2), ('carriage-2', 32.7)); RW = .705; THROAT = 1.22
_T = {}
def train_parts():
    if _T: return _T
    new = bring('train'); made = {}
    for o in new:
        if o.type != 'MESH': continue
        for i, m in enumerate(o.data.materials):
            if m.name not in made: made[m.name] = flesh(m)
            o.data.materials[i] = made[m.name]
    _T['roots'] = {n: next(o for o in new if o.name == n) for n, _ in CARS}
    # the teeth can close on something, and the face can cry out
    eng = [o for o in _T['roots']['engine'].children_recursive if o.type == 'MESH']; keep = next(o for o in eng if o.name.startswith('tooth')); P = co(keep); y = -P[:, 1] - 4.28; ring = np.where(y > -.115, 0, np.where(y > -.36, 1, 2)); a = np.arctan2(P[:, 0], P[:, 2] - THROAT); r = np.hypot(P[:, 0], P[:, 2] - THROAT); shape(keep, 'Basis', P)
    for k in range(3):
        for n, dr, tw, fw in (('close', -(.13, .11, .09)[k], (.16, -.20, .26)[k], .05), ('open', (.17, .15, .13)[k], 0., .10)):
            on = ring == k; Q = P.copy(); lean = np.clip(((.62, .52, .42)[k] - r) / .25, 0, 1); q = np.maximum(r + dr * (.35 + .65 * lean), .004); Q[on, 0] = (np.sin(a + tw) * q)[on]; Q[on, 2] = (THROAT + np.cos(a + tw) * q)[on]; Q[on, 1] -= fw * lean[on]; shape(keep, f'{n}{k}', Q)
    for o in eng:
        if o.name.startswith('steel') and o.parent.name.startswith('body'): P = co(o); on = (P[:, 1] < -3.55) & (P[:, 1] > -3.95) & (P[:, 2] > .65); P[on, 2] -= .27; o.data.vertices.foreach_set('co', P.astype(np.float32).ravel())   # its beam does not run through the mouth
    face = next(o for o in eng if o.name.startswith('pale')); P = co(face); low = P[:, 2] < 1.70; P[low, 1] += .10 * smooth_(1.70, 1.45, P[low, 2]); P[low, 2] = 1.70 + (P[low, 2] - 1.70) * .04; P = aged_(P); shape(face, 'Basis', P); face.modifiers.new('Finer', 'SUBSURF').render_levels = 1; h = P[:, 2]; x = P[:, 0]; mo = np.exp(-(x / .17) ** 2 - ((h - 1.80) / .075) ** 2); Q = P.copy(); low = smooth_(1.84, 1.70, h); Q[:, 2] -= .115 * low; Q[:, 1] += .15 * mo + .02 * low; Q[:, 2] += .035 * np.exp(-(x / .2) ** 2 - ((h - 1.90) / .05) ** 2); Q[:, 2] = np.maximum(Q[:, 2], 1.665); shape(face, 'cry', Q); Q = P.copy(); br = np.exp(-((np.abs(x) - .22) / .13) ** 2 - ((h - 2.42) / .07) ** 2); Q[:, 2] -= .05 * br; Q[:, 1] -= .035 * br; ck = np.exp(-((np.abs(x) - .30) / .10) ** 2 - ((h - 2.0) / .10) ** 2); Q[:, 1] += .06 * ck; Q[:, 0] *= 1 - .06 * ck; shape(face, 'hate', Q); _T['live'] = {keep.data.name, face.data.name}; return _T
def aged_(P):
    """Skin that has hung there too long: creases across the brow, folds down from the nose, hollow cheeks, and everything a little slack."""
    x, h = P[:, 0], P[:, 2]; a = np.abs(x); g = lambda u, w, cu, cw, su, sw: np.exp(-((u - cu) / su) ** 2 - ((w - cw) / sw) ** 2); w = fbm(np.stack([x * 5, h * 5, 0 * x], 1), 3, 4) - .45; d = -.016 * g(a, h, 0, 2.52, .34, .12) * (np.abs(np.sin((h + .10 * w + .10 * x * x) * 78)) ** .4 * -1 + 1)
    f = a - (.12 + .62 * (2.02 - h)); d -= .034 * np.exp(-(f / .018) ** 2) * smooth_(1.80, 1.86, h) * smooth_(2.04, 1.97, h); d += .020 * np.exp(-((f - .045) / .035) ** 2) * smooth_(1.80, 1.86, h) * smooth_(2.04, 1.97, h)   # from the nose down
    r = np.hypot((a - .236) / 1.25, h - 2.25); d += .016 * np.sin(r * 210) * np.exp(-((r - .15) / .035) ** 2) * (h < 2.27); d -= .055 * g(a, h, .40, 2.02, .10, .10); d += .028 * g(a, h, .43, 2.17, .10, .035); d -= .030 * g(a, h, .47, 2.40, .07, .12)
    d += .020 * (fbm(np.stack([x, h * .7, 0 * x], 1) * 7, 4, 9) - .47) + .006 * (fbm(np.stack([x, h, 0 * x], 1) * 26, 3, 2) - .45); up = np.exp(-((h - 1.83) / .05) ** 2) * (a < .24); d += .010 * np.sin(x * 190 + 6 * w) * up; Q = P.copy(); Q[:, 1] -= d; return Q
def co(o): v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3).astype(float)
def shape(o, name, P): k = o.shape_key_add(name=name, from_mix=False); k.data.foreach_set('co', P.astype(np.float32).ravel()); return k
def twin(o, c, parent=None):
    q = o.copy(); q.animation_data_clear(); c.objects.link(q)
    if o.data and o.data.name in _T.get('live', ()): q.data = o.data.copy()
    q.parent = parent; q.matrix_parent_inverse = o.matrix_parent_inverse.copy(); return [q] + [x for k in o.children for x in twin(k, c, q)]
def on_rails(z):
    P, D = rail(z); a, b = rail(np.asarray(z) + 1.5)[0], rail(np.asarray(z) - 1.5)[0]; return P, np.arctan2(D[:, 0], D[:, 1]), np.arctan2(a[:, 1] - b[:, 1], 3.)
def train(s, c, front, way=on_rails, gnash=None, cry=None, hate=None, tremble=0., only=None):
    """The whole train in one scene. front(t): how far along its nose is, t seconds into the shot; `way` turns that into places. The rest: values over the same seconds."""
    train_parts(); n = s.frame_end; f = np.arange(0, n + 2); t = (f - 1) / 24; F = np.asarray(front(t), float) * np.ones(len(t)); off = s['begins']; br = .5 - .5 * np.cos((t + off) * 2 * np.pi / BREATH); bake(s, f, {'["breath"]': br[:, None]}); out = {}
    for i, (name, back) in enumerate(CARS):
        if only and name not in only: continue
        L_ = twin(_T['roots'][name], c); e = L_[0]; out[name] = e; P, yaw, up = way(F - back); w = np.sin(F * 2.23 + i) * .010 + np.sin(F * 1.37 + 2 * i) * .008; go = np.clip(np.abs(np.gradient(F, t)) / 6, 0, 1); shake = tremble * np.sin(t * 61 + i) * .004; e.rotation_mode = 'XYZ'; bake(e, f, {'location': np.stack([P[:, 0] + shake, -P[:, 2], P[:, 1] + .012 * go * np.sin(F * 3.1 + i)], 1), 'rotation_euler': np.stack([-up, w * go, yaw_(yaw)], 1)})
        for o in L_:
            b = o.name.split('.')[0]
            if b.startswith('axle'): o.rotation_mode = 'XYZ'; R_ = o.location.z; bake(o, f, {'rotation_euler': np.stack([F / R_, 0 * F, 0 * F], 1)}) if go.max() > 0 else None
            elif b.startswith('leg'):
                k = sorted(x.name for x in L_ if x.name.startswith('leg')).index(o.name); a = F / RW * .5 + k * 2.1; sg = 1 if o.location.x > 0 else -1; idle = .035 * np.sin((t + off) * 1.7 + k * 1.3); o.rotation_mode = 'XYZ'; bake(o, f, {'rotation_euler': np.stack([.2 * np.sin(a) * np.maximum(go, .25) + idle, -sg * .1 * np.maximum(0, np.cos(a)) - sg * .4 * np.abs(idle), 0 * a], 1)})
            elif b.startswith('rod'): sg = 1 if 'L' in b else -1; a = F / RW + (0 if sg > 0 else np.pi / 2); bake(o, f, {'location': np.stack([0 * a + sg * .9, -.305 * np.sin(a), RW + .305 * np.cos(a)], 1)})
            elif b.startswith('body'): q = np.sin((t + off) * 2 * np.pi / BREATH - i); bake(o, f, {'scale': np.stack([1 + .020 * q, 1 + 0 * q, 1 + .013 * q], 1)})
            if o.type == 'MESH' and o.data.shape_keys: talk_(o, f, t, off, gnash, cry, hate)
    out['F'] = F; return out
yaw_ = lambda a: np.unwrap(a)
def talk_(o, f, t, off, gnash, cry, hate):
    K = o.data.shape_keys; have = {k.name for k in K.key_blocks}
    if 'close0' in have:
        g = np.interp(t, *zip(*gnash)) if gnash else np.zeros(len(t))   # -1 wide open, 1 shut
        for k in range(3): x = g + .22 * np.sin((t + off) * 2 * np.pi / BREATH + k * .9) + .05 * np.sin((t + off) * 9.1 + k * 2.); bake(K, f, {f'key_blocks["close{k}"].value': np.clip(x, 0, 1)[:, None], f'key_blocks["open{k}"].value': np.clip(-x, 0, 1)[:, None]})
    else:
        for n, v, w in (('cry', cry, .10), ('hate', hate, .15)): x = (np.interp(t, *zip(*v)) if v else np.zeros(len(t))) + w * (.5 - .5 * np.cos((t + off) * 2 * np.pi / BREATH)); bake(K, f, {f'key_blocks["{n}"].value': np.clip(x, 0, 1.2)[:, None]})
def clear(lo=.0): m, nt = material('Spittle'); b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': (.80, .74, .66, 1), 'Roughness': .06, 'Alpha': .42, 'Specular IOR Level': 1., 'Coat Weight': 1., 'Coat Roughness': .03}); finish(nt, b.outputs[0]); return m
def spittle(c, engine, n=34, seed=3):
    """Strings of it between the teeth and from the lip, stretching as the mouth moves."""
    r = R0(seed); m = MADE.setdefault('spittle', None) or clear(); MADE['spittle'] = m; bag = []
    for i in range(n):
        a = r.uniform(-1.9, 1.9); q = r.choice([.60, .50, .30], p=[.45, .3, .25]); z0 = -4.28 - (.06 if q > .55 else .03 if q > .4 else -.02); top = np.array([math.sin(a) * q, z0 - r.uniform(0, .03), THROAT + math.cos(a) * q * .97 - .07]); L = r.uniform(.07, .42) * (1 if i % 3 else 1.5); t = np.linspace(0, 1, 40); P = top + np.stack([.006 * np.sin(t * 5 + i), .008 * np.sin(t * 4 + 2 * i), -L * t], 1); ra = .0016 + .0055 * np.exp(-t * 16) + .0058 * np.exp(-((t - .955) / .035) ** 2) * r.uniform(.6, 1.2) + .0016 * np.exp(-((t - r.uniform(.3, .7)) / .03) ** 2); V_, F_, _ = sweep(P[None] - top, ra[None], sides=10); o = mesh4('Spittle', V_, F_, m, None, (), c); o.parent = engine; o.location = top; f = np.arange(0, 400); u = f / 24; w = r.uniform(.5, 1.1); d = 1 + .30 * np.sin(u * w * 1.7 + i) + .12 * np.sin(u * 2.9 + 2 * i); bake(o, f, {'scale': np.stack([1 / np.sqrt(d), 1 / np.sqrt(d), d], 1), 'rotation_euler': np.stack([.05 * np.sin(u * 2.1 + i), .05 * np.sin(u * 1.6 + 3 * i), 0 * u], 1)})

def eyeball():
    m, nt = material('Its eyes'); MADE['eyeball'] = m; p = nt.add('ShaderNodeTexCoord').outputs['Object']; x = nt.add('ShaderNodeSeparateXYZ', {0: scaled(nt, p, 1 / .078)}); r = nt.m('SQRT', nt.m('ADD', nt.m('MULTIPLY', x.outputs[0], x.outputs[0]), nt.m('MULTIPLY', x.outputs[1], x.outputs[1]))); front = nt.m('GREATER_THAN', x.outputs[2], 0.); mul = lambda a, b: nt.m('MULTIPLY', a, b); an = nt.m('ARCTAN2', x.outputs[1], x.outputs[0]); fib = nt.noise(nt.add('ShaderNodeCombineXYZ', {0: mul(an, 9.), 1: mul(r, 2.5)}).outputs[0], 1.6, 4, .7); w = nt.add('ShaderNodeVectorMath', {0: p, 1: scaled(nt, nt.add('ShaderNodeTexNoise', {0: scaled(nt, p, 40.)}).outputs[1], .012)}).outputs[0]; v = nt.add('ShaderNodeTexVoronoi', {0: w}, feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value = 48.; red = mul(nt.ss(v.outputs[0], .05, 0.), nt.ss(r, .3, .85)); c = nt.mix(red, nt.mix(nt.noise(p, 30, 4), (.46, .37, .24), (.34, .24, .16)), (.26, .010, .008)); iris = nt.mix(fib, (.05, .11, .10), (.34, .44, .36)); iris = nt.mix(nt.ss(r, .30, .40), iris, (.012, .014, .012)); c = nt.mix(mul(front, nt.ss(r, .415, .385)), c, iris); c = nt.mix(mul(front, nt.ss(r, .115, .095)), c, (.0005, .0005, .0005)); b = principled(nt, c, .12, Coat_Weight=1., Coat_Roughness=.015, Subsurface_Weight=.1, Subsurface_Radius=(1, .3, .2), Subsurface_Scale=.01); finish(nt, b.outputs[0]); return m
def eyes_(c, engine, look, blinks=(), wide=1.):
    """Living eyes, deep in its sockets, that follow you. look: [(second, place in the game's metres)]"""
    from mathutils import Euler
    t = bpy.data.objects.new('What it looks at', None); c.objects.link(t); [setattr(t, 'location', G2B(p)) or t.keyframe_insert('location', frame=T(a)) for a, p in look]
    for q in curves(t):
        for k in q.keyframe_points: k.interpolation = 'LINEAR'
    for o in engine.children_recursive:
        if o.name.startswith('eye'): o.hide_render = True
    def ball(r_, cut=None, n=48):
        u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 2 * n), np.linspace(0, np.pi, n)); P = np.stack([np.sin(v) * np.cos(u), np.sin(v) * np.sin(u), np.cos(v)], -1); i = np.arange(u.size).reshape(u.shape); F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); P = P.reshape(-1, 3); F = F if cut is None else F[(P[F].mean(1) @ np.array(cut[0])) > cut[1]]; return P * r_, F
    pale = next(o for o in engine.children_recursive if o.name.startswith('pale')).data.materials[0]
    for sg in (-1, 1):
        at_ = (sg * .236, -4.030, 2.250); V_, F_ = ball(.078); o = surface('Eyeball', V_, F_, MADE.get('eyeball') or eyeball(), coll=c); o.parent = engine; o.location = at_; k = o.constraints.new('DAMPED_TRACK'); k.target = t; k.track_axis = 'TRACK_Z'
        for up, rest, shut in ((1, .72, -.12), (-1, -.95, -.10)):   # lids: half shells that meet when it blinks
            V_, F_ = ball(.0855, ((0, 0, up), .0)); V_ = V_ * (1 + .02 * fbm(V_ * 40, 3, 5)[:, None]); l = surface('Lid', V_, F_, pale, coll=c); l.parent = engine; l.location = at_; l.rotation_mode = 'XYZ'; f = np.arange(0, 330); u = f / 24; y = np.full(len(u), rest * wide)
            for b_ in blinks: g = np.exp(-((u - b_) / .075) ** 4); y = y * (1 - g) + shut * g
            bake(l, f, {'rotation_euler': np.stack([-y, 0 * y, 0 * y + sg * .10], 1)})

# ---------------------------------------------------------------- where it stands
def lie(X, Z):
    """The height of the ground by the line: level for the rails and the station, then as it likes."""
    x, z = line.across(X, Z); y = rail(np.maximum(z, 0))[0][:, 1]; yard = smooth_(84, 92, z) * (1 - smooth_(144, 152, z)); side = np.where(x < 0, 2.4 + 5.6 * yard, 2.4); out = np.abs(x) - side; k = smooth_(0, 9, out); n = fbm(np.stack([X, Z], 1) / 17, 5, 3); hill = 3.4 * smooth_(6, 60, out) * (n - .35); return y - .40 + k * ((n - .42) * 1.5 + hill) + .03 * fbm(np.stack([X, Z], 1) * 1.7, 3, 5)
_L = {}
def snowy(c, z0, z1, x0=-85, x1=34, step=.55, trees=70, tufts=2600, seed=0, bare=lambda x, z: np.zeros(len(x), bool)):
    """Snow, dead grass and bare trees along a piece of the line."""
    r = R0(seed); u, w = np.arange(x0, x1, step), np.arange(z0, z1, step); gx, gz = np.meshgrid(u, w); P, D = rail(gz.ravel()); X = P[:, 0] + D[:, 1] * gx.ravel(); Z = P[:, 2] - D[:, 0] * gx.ravel(); H = lie(X, Z); i = np.arange(gx.size).reshape(gx.shape); m = _L.get('snow') or snow_stuff(); _L['snow'] = m; surface('Snow', np.stack([X, -Z, H], 1), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), m, coll=c)
    if 'tufts' not in _L: _L['tufts'] = [blades(f'Dead grass {k}', 'grass', 60, .5 + .12 * k, .16, .0036, k, .8) for k in range(4)]; _L['trees'] = [tree(f'Bare tree {k}', 40 + k, 7.5 + 1.6 * k, True, 5) for k in range(3)]
    def place(n, lo, pad, scale, src, k, far=1.): x = r.uniform(x0 + 3, x1 - 2, n * 3); z = r.uniform(z0 + 2, z1 - 2, n * 3); ok = (np.abs(x) > lo) & ~((x < 0) & (x > -11) & (z > 86) & (z < 150)) & ~bare(x, z); x, z = x[ok][:n], z[ok][:n]; P, D = rail(z); X = P[:, 0] + D[:, 1] * x; Z = P[:, 2] - D[:, 0] * x; return np.stack([X, -Z], 1), lie(X, Z)
    for k, q in enumerate(_L['tufts']): xy, h = place(tufts // 4, 2.6, 0, 1, q, k); copies(f'Grass {k}', q, xy, c, (.6, 1.6), seed + k, .15, z=h, sink=.02)
    for k, g in enumerate(_L['trees']):
        xy, h = place(trees // 3, 9., 0, 1, g, k)
        for q in g: copies(f'Trees {k} {q.name}', q, xy, c, (.7, 1.35), seed + 10 + k, .05, z=h, sink=.15)
def snow_stuff():
    m, nt = material('Snow'); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; a, b_, d = nt.noise(p, .5, 5, .6), nt.noise(p, 7., 5, .65), nt.noise(p, 160., 3, .7); thin = nt.ss(nt.m('ADD', a, nt.m('MULTIPLY', b_, .35)), .74, .88); c = nt.mix(thin, nt.mix(a, (.62, .67, .76), (.72, .76, .84)), (.075, .060, .042)); b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': nt.m('ADD', .45, nt.m('MULTIPLY', b_, .3)), 'Specular IOR Level': .4}); bump(nt, b, nt.m('ADD', nt.m('ADD', nt.m('MULTIPLY', a, .10), nt.m('MULTIPLY', b_, .030)), nt.m('MULTIPLY', d, .0018)), .9); finish(nt, b.outputs[0]); return m
def place_parts(name):
    key_ = 'c ' + name
    if key_ in _L: return _L[key_]
    new = bring(name); c = bpy.data.collections.new(name); _L[key_] = c; [c.objects.link(o) for o in new]
    for m in {m for o in new if o.type == 'MESH' for m in o.data.materials}:
        if name == 'station' and m.node_tree.nodes.get('Principled BSDF') and m.name.startswith('Material_9'): television(m)
        misted(m)
    return c
def television(m):
    nt = NT(m.node_tree); b = next(n for n in nt.n if n.type == 'BSDF_PRINCIPLED'); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; t = nt.m('FLOOR', nt.m('MULTIPLY', flow(nt), 24.)); w = nt.add('ShaderNodeTexWhiteNoise', {0: nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, 170.)}, operation='FLOOR').outputs[0]}, noise_dimensions='4D'); nt.put(w.inputs['W'], t); nt.put(b.inputs['Emission Strength'], nt.m('MULTIPLY', w.outputs[0], 5.))
def station(s, c, k=1.):
    s.collection.children.link(place_parts('station')); s.collection.children.link(place_parts('railway'))
    for i, l in enumerate(line.DATA['lamps']): o = lamp(c, G2B((l['x'], l['y'], l['z'])), l['tint'], l['power'] * 1.5 * k, .16, f'Station lamp {i}'); (flicker(o.data, 400, l['power'] * 1.5 * k * 39.5, i, .16) if i in (2, 4) else None)
def rails_only(s): s.collection.children.link(place_parts('railway'))
def night_scene(n, fog=.018, colour=(.030, .042, .060), moon=(-.62, .30, .42), power=1.5, ex=1.0, snow=9000, low=8.):
    """moon: the way to it, in the game's x, height, z."""
    s = stage(n, fog=fog, fog_colour=colour, snow=.5); s['breath'] = 0.; s['fog_low'] = low; d = Vector((moon[0], -moon[2], moon[1])); heavens(s, d, (.42, .52, .68), colour, (.004, .007, .015), ((.003, .004, .008), (.022, .029, .043)), .55, .8, .5, (.040, .058, .10), .35); sunlight(s, d, (.55, .70, 1), power, .012); s.view_settings.exposure = ex; return s
def key_light(c, a, b, col, watts, size, name='Key'): return area(c, G2B(a), G2B(b), col, watts * (.35 if 'rim' in name or 'back' in name else .12), size, name)
def firelight(c, engine, k=1.):
    """What burns at the bottom of its throat lights its own teeth, and the snow before it."""
    for at_, w, r in (((0, -3.62, THROAT), 1.5, .10), ((0, -4.95, THROAT - .15), 1.1, .22)): w *= .34; l = lamp(c, at_, (1, .34, .08), w * k, r, 'Throat'); l.parent = engine; n = 400; f = np.arange(0, n); t = f / 24; b = .5 - .5 * np.cos((t + bpy.data.scenes[c.name[:-4]]['begins']) * 2 * np.pi / BREATH); bake(l.data, f, {'energy': (w * k * 39.5 * (.45 + .75 * b + .10 * np.sin(t * 13) + .07 * np.sin(t * 23.1)))[:, None]})
def vapour(c, engine, moving=0., mouth=1.):
    """Breath out of its mouth and up its chimneys."""
    k = 1 + moving
    for at_, r, h, d, lean in (((0, 1.42, 3.70), .17, 3.6, 1.5, (.05, .10 + .75 * moving)), ((.52, 3.1, 2.7), .08, 1.6, 1.4, (.2, .15 + .8 * moving)), ((-.52, 3.1, 2.7), .08, 1.6, 1.4, (-.2, .15 + .8 * moving))): o = smoke('Steam', at_, r, h, d, c, speed=.8 * k, lean=lean, seed=int(at_[1] * 10 + at_[0] * 3), colour=(.62, .66, .74)); o.parent = engine
    for i, (x, y) in enumerate(((.95, -2.9), (-.95, -2.9), (1.0, 1.4), (-1.0, 1.4))): o = smoke('Low steam', (x, y, .25), .16, 1.5, .8, c, speed=.6, lean=(.55 * np.sign(x), .15 + .6 * moving), seed=60 + i, colour=(.60, .64, .72)); o.parent = engine
def still_at(z): return lambda t: z + 0 * t

# ---------------------------------------------------------------- the shots
S_ = lambda x, h, z: spot(x, h, z)
def s01():
    s = night_scene('01 the station', fog=.024, ex=.85); c = own(s); station(s, c); snowy(c, 60, 190); q = train(s, c, still_at(HALT)); vapour(c, q['engine']); firelight(c, q['engine']); cam(s, [(0, S_(-3.4, 1.75, 88), S_(-1.3, 2.6, 104)), (6., S_(-2.9, 2.35, 97.5), S_(-1.1, 2.5, 113))], 24, hand=.3, fstop=4, focus=[(1, 16), (T(6), 12)])
    key_light(c, S_(9, 6, 108), S_(0, 2, 118), (.45, .62, 1), 900, 3., 'Cold rim'); weather.snowfall(s, 9000, (26, 26, 12), (.5, .3, -1.0), .009); return s
def s02():
    s = night_scene('02 its side', fog=.016, ex=1.05); c = own(s); station(s, c, .8); snowy(c, 80, 170); q = train(s, c, still_at(HALT)); firelight(c, q['engine']); vapour(c, q['engine'])
    cam(s, [(0, S_(-2.9, 2.75, 101.6), S_(-1.1, 2.5, 104.2)), (2.6, S_(-2.45, 2.50, 106.6), S_(-1.2, 2.42, 108.6)), (4., S_(-2.6, 2.55, 113.2), S_(-1.2, 2.42, 116.4)), (6., S_(-2.2, 2.45, 118.6), S_(-1.2, 2.40, 120.0)), (9., S_(-2.4, 2.35, 123.2), S_(-1.1, 2.3, 125.6))], 28, hand=.25, fstop=2.8, focus=[(1, 2.9), (T(2.6), 1.9), (T(4), 3.), (T(6), 1.45), (T(9), 1.9)])
    key_light(c, S_(-4.4, 3.9, 106), S_(-1, 2.3, 107), (1, .62, .38), 90, .6, 'Warm side'); key_light(c, S_(-4.2, 4.0, 121), S_(-1, 2.2, 122), (1, .40, .26), 70, .5, 'Red side'); key_light(c, S_(3, 5.2, 114), S_(0, 2.6, 114), (.45, .62, 1), 500, 2.4, 'Cold rim'); weather.snowfall(s, 5000, (18, 18, 9), (.4, .2, -.8), .006); return s
def s03():
    s = night_scene('03 the face', fog=.014, ex=.75, moon=(-.35, .45, -.75), power=.8); c = own(s); station(s, c, .8); snowy(c, 95, 185); q = train(s, c, still_at(HALT), gnash=[(0, .15), (2.5, .5), (3.6, -.35), (5., .65), (6.2, .1), (7., .75), (8.2, -.9), (9, -1.)], cry=[(0, 0), (5.4, .0), (7.2, .35), (8.3, 1.), (9, 1.1)], hate=[(0, 0), (4.5, .2), (6.5, 1.), (9, 1.)], tremble=1.); firelight(c, q['engine'], .9); vapour(c, q['engine']); spittle(c, q['engine']); eyes_(c, q['engine'], [(0, S_(-6, 2, 160)), (3.3, S_(-6, 2, 160)), (3.5, S_(-1.8, 1.35, 143.2)), (6., S_(-.55, 1.02, 143.4)), (9., S_(.12, .98, 142.8))], (1.6, 3.4, 6.1), 1.)
    cam(s, [(0, S_(-2.9, 2.0, 141.6), S_(-.15, 1.95, 140.0)), (3., S_(-1.95, 1.45, 143.1), S_(0, 1.86, 140.5)), (6., S_(-.55, 1.02, 143.35), S_(0, 1.78, 140.6)), (9., S_(.12, .98, 142.75), S_(0, 1.68, 140.6))], 30, hand=.25, fstop=3.2, focus=[(1, 2.9), (T(3), 3.0), (T(6), 2.75), (T(9), 2.2)])
    key_light(c, S_(-3.2, 3.6, 143.6), S_(0, 2.1, 140.6), (1, .72, .50), 120, .5, 'Lamp on its face'); key_light(c, S_(3.4, 3.2, 141.2), S_(0, 2., 140.3), (.40, .58, 1), 260, .9, 'Cold rim'); key_light(c, S_(-.5, 5.4, 137.4), S_(0, 2.6, 139.6), (.45, .62, 1), 380, 1.2, 'Over its back'); weather.snowfall(s, 4000, (14, 14, 8), (.3, .1, -.7), .005); return s
def s04():
    s = night_scene('04 the mouth', fog=.012, ex=1.0, moon=(-.35, .45, -.75)); c = own(s); station(s, c, .8); snowy(c, 110, 170, trees=30); q = train(s, c, still_at(HALT), gnash=[(0, -.6), (.7, .55), (1.3, -.9), (2.2, -1.), (3.0, -1.), (3.35, .9)], cry=[(0, 1.1), (3.5, 1.2)], hate=[(0, 1), (4, 1)], tremble=3.); firelight(c, q['engine'], 1.2); spittle(c, q['engine'])
    cam(s, [(0, S_(.10, 1.05, 142.4), S_(0, 1.42, 140.5)), (1.5, S_(.03, 1.18, 141.35), S_(0, 1.26, 139.6)), (3.5, S_(0, 1.22, 140.05), S_(0, 1.22, 138.6))], 24, hand=.5, fstop=4, focus=[(1, 1.8), (T(1.5), .9), (T(3.5), .5)]); key(s.view_settings, 'exposure', [(1, 1.), (T(2.9), 1.), (T(3.4), -10.)])
    key_light(c, S_(-2.6, 3.2, 143.2), S_(0, 1.6, 140.6), (1, .70, .48), 90, .5, 'Lamp on its face'); key_light(c, S_(3.4, 3.2, 141.2), S_(0, 2., 140.3), (.40, .58, 1), 200, .9, 'Cold rim'); return s
def s05():
    s = night_scene('05 it walks', fog=.020, ex=1.1, moon=(.75, .40, .2)); c = own(s); rails_only(s); snowy(c, 125, 235); f = lambda t: 166 + 2.2 * t + .85 * t ** 2; q = train(s, c, f, gnash=[(0, .2), (5, -.4)]); firelight(c, q['engine'], 1.5); vapour(c, q['engine'], .5)
    cam(s, [(t, S_(-3.0 + .1 * t, .60 + .05 * t, f(t) - 3.0 - .75 * t), S_(-.4, 1.05 + .06 * t, f(t) - 4.6 - .55 * t)) for t in np.linspace(0, 5, 11)], 21, hand=.7, fstop=4, focus=[(1, 2.6), (T(5), 2.8)]); key_light(c, S_(8, 5, 172), S_(0, 1, 172), (.45, .62, 1), 1500, 3., 'Cold rim'); key_light(c, S_(-7, 4, 176), S_(0, 1, 171), (.7, .8, 1), 1500, 2.5, 'Snowlight'); weather.snowfall(s, 9000, (22, 22, 9), (.8, .3, -1.), .008); return s
def s06():
    s = night_scene('06 round the town', fog=.0135, ex=1.25, moon=(-.85, .22, .1)); c = own(s); rails_only(s); snowy(c, 285, 450, trees=130); f = lambda t: 352 + 15.5 * t; q = train(s, c, f, gnash=[(0, -.5), (5, -.8)], cry=[(0, .6), (5, .6)]); firelight(c, q['engine'], 2.2); vapour(c, q['engine'], 1.)
    cam(s, [(0, S_(-4.6, 1.25, 398.), S_(-.5, 1.9, 362)), (2.2, S_(-4.8, 1.3, 399.5), S_(-.2, 1.9, 386)), (3.3, S_(-5.0, 1.45, 401), S_(-.1, 2., 401)), (5., S_(-5.2, 1.7, 403), S_(0, 2.2, 424))], 26, hand=.8, fstop=5.6, focus=[(1, 30), (T(2.2), 13), (T(3.3), 5), (T(5), 18)]); key_light(c, S_(12, 8, 392), S_(0, 1, 392), (.45, .62, 1), 5200, 5., 'Cold rim'); weather.snowfall(s, 11000, (28, 28, 11), (.9, .3, -1.1), .010); return s
def s07():
    s = night_scene('07 under the fair', fog=.020, colour=(.030, .012, .008), ex=1.35, power=0., snow=0); c = own(s); rails_only(s); f = lambda t: 702 + 13. * t; q = train(s, c, f, gnash=[(0, -.6), (2, .4), (3.4, -.8), (4.6, .5), (6, -1.)], cry=[(0, .5), (6, 1.1)], hate=[(0, 1), (6, 1)], tremble=2.); firelight(c, q['engine'], 2.6); vapour(c, q['engine'], 1.); spittle(c, q['engine'], 16); eyes_(c, q['engine'], [(t, S_(.95 - .16 * t, 1.3, 714.5 + 11.65 * t)) for t in np.linspace(0, 6, 25)], (2.2, 4.4))
    g = lambda t: 13. * t - 1.0 * t - .0 * t; cam(s, [(t, S_(.95 - .16 * t, 1.35 - .05 * t, 714.5 + 13. * t - 1.35 * t), S_(0, 1.75, 700.5 + 13. * t)) for t in np.linspace(0, 6, 9)], 24, hand=1., fstop=4, focus=[(1, 12.5), (T(6), 4.4)])
    for i, z in enumerate(np.arange(690, 800, 11.)): lamp(c, G2B(S_(-1.9 if i % 2 else 1.9, 2.9, z)), (1, .16, .07), 1.6, .12, 'Tunnel light')
    return s
# the way off the rails: at LEAVE it goes up on rails of light and into the eagle's breast
EAGLE = dict(x=15.907, z=-317.967, fx=-.867, fz=.498, y=-.4); BREAST = 9.5; LEAVE = 470.
def last_way():
    a, D = rail(LEAVE); b = np.array([EAGLE['x'] + EAGLE['fx'] * 3.0, EAGLE['y'] + BREAST - 2.4, EAGLE['z'] + EAGLE['fz'] * 3.0]); z = np.arange(LEAVE - 120, LEAVE, 1.); P0 = rail(z)[0]; t = np.linspace(0, 1, 400)[:, None]; k = np.linalg.norm(b - a[0]); da = np.array([D[0, 0], .02, D[0, 1]]); db = np.array([-EAGLE['fx'], -.05, -EAGLE['fz']]); B_ = (1 - t) ** 3 * a[0] + 3 * (1 - t) ** 2 * t * (a[0] + da * k / 3) + 3 * (1 - t) * t ** 2 * (b - db * k / 3) + t ** 3 * b; B_[:, 1] += 9. * np.sin(np.pi * t[:, 0]) ** 2; P = np.vstack([P0, B_, b + db * np.arange(1, 60)[:, None]]); s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return s_, P, s_[len(P0) + 399]
def s08():
    W, P, end = last_way(); at_ = lambda s_: np.stack([np.interp(s_, W, P[:, i]) for i in range(3)], 1)
    def way(s_): s_ = np.asarray(s_, float); a, b = at_(s_ + 1.5), at_(s_ - 1.5); d = a - b; return at_(s_), np.arctan2(d[:, 0], d[:, 2]), np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2]))
    s = night_scene('08 the eagle', fog=.0055, ex=1.0, moon=(-.6, .42, .45), low=2.); c = own(s); rails_only(s); start = end - 214.; go = lambda t: start + (end + 1.5 - start) * (np.clip(t / 6., 0, 1) ** 1.45) + 3.65; q = train(s, c, go, way, only=('engine',), tremble=4.); firelight(c, q['engine'], 1.5); vapour(c, q['engine'], 1.3); [setattr(o, 'hide_render', True) for o in q['engine'].children_recursive if o.name.startswith('eye')]
    gx, gz = np.meshgrid(np.arange(-260, 130, 1.3), np.arange(-430, -90, 1.3)); X, Z = gx.ravel(), gz.ravel(); H = wide(X, Z); i = np.arange(gx.size).reshape(gx.shape); m = _L.get('snow') or snow_stuff(); _L['snow'] = m; surface('Snow', np.stack([X, -Z, H], 1), np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), m, coll=c); wood(c, P)
    e = eagle(c, .6); glow_rails(c, P[(W > start - 10) & (W < end + 1.5)])
    f = np.arange(1, s.frame_end + 1); t = (f - 1) / 24; g = go(t) - 3.65; E_, yw, up = way(g); A, _, _ = way(np.minimum(g + 9 + 26 * (t / 6), end + 4)); rush = (t / 6) ** 1.3; j = lambda a, b_: np.sin(t * a) * np.sin(t * b_ + 1); E_ = way(g - 1.5)[0]; E_[:, 1] += 4.45 + .035 * rush * j(41, 27); A[:, 1] += .9 + rush * 2.6 + .10 * rush * j(33, 19); A[:, 0] += .16 * rush * j(29, 17); pts = [(float(a), tuple(b_), tuple(d)) for a, b_, d in zip(t, E_, A)]; ln = [26 - 9 * float(r) for r in rush]; cam(s, [(a, b_, d, l) for (a, b_, d), l in zip(pts, ln)], 26, fstop=8, focus=[(1, 30), (T(6), 14)])
    key(s.view_settings, 'exposure', [(1, -9.), (T(.35), 1.25), (T(5.6), 1.5), (T(5.85), 4.), (T(6), 9.)]); weather.snowfall(s, 9000, (30, 30, 16), (.9, .3, -1.1), .010, follow=.86); return s
def wide(X, Z):
    """Open country between the line and the eagle."""
    P = np.stack([X, Z], 1); d = np.hypot(X - EAGLE['x'], Z - EAGLE['z']); n = fbm(P / 26, 5, 4); x, z = line.across(X, Z); y = rail(np.maximum(z, 0))[0][:, 1] - .4; near = 1 - smooth_(3, 34, np.abs(x)); far = -.9 + 3.2 * (n - .4); h = far * (1 - near) + y * near; h = np.maximum(h, y - 2. + 9.2 * np.exp(-(x / 11) ** 4) * smooth_(588, 596, z) * (1 - smooth_(936, 944, z))); return h + (EAGLE['y'] - h) * (1 - smooth_(6, 22, d)) + .10 * fbm(P / 1.6, 3, 8)
def wood(c, P, seed=8):
    r = R0(seed); snow_tufts = _L.get('tufts')
    if not snow_tufts: _L['tufts'] = [blades(f'Dead grass {k}', 'grass', 60, .5 + .12 * k, .16, .0036, k, .8) for k in range(4)]; _L['trees'] = [tree(f'Bare tree {k}', 40 + k, 7.5 + 1.6 * k, True, 5) for k in range(3)]
    from scipy.spatial import cKDTree
    way_ = cKDTree(P[:, [0, 2]])
    for n, src, gap, sc in ((130, _L['trees'], 7.5, (.8, 1.5)), (6000, [[q] for q in _L['tufts']], 1.8, (.7, 1.8))):
        for k, g in enumerate(src): p = np.stack([r.uniform(-250, 120, n), r.uniform(-420, -100, n)], 1); d, _ = way_.query(p); ok = (d > gap) & (np.hypot(p[:, 0] - EAGLE['x'], p[:, 1] - EAGLE['z']) > 20); p = p[ok]; h = wide(p[:, 0], p[:, 1]); [copies(f'Wood {k} {q.name}', q, np.stack([p[:, 0], -p[:, 1]], 1), c, sc, seed + k, .06, z=h, sink=.12) for q in g]
def glow_rails(c, P):
    """Rails of light, and the sleepers under them, only a shimmer."""
    m, nt = material('Rails of light'); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; k = nt.m('ADD', .7, nt.m('MULTIPLY', nt.noise(p, .5, 3), .7)); output(nt, nt.add('ShaderNodeEmission', {0: (.14, 1., .80, 1), 1: nt.m('MULTIPLY', k, 9.)}).outputs[0]); m2, nt = material('Sleepers of light'); output(nt, nt.add('ShaderNodeEmission', {0: (.05, .50, .42, 1), 1: .55}).outputs[0]); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); sd = np.stack([-d[:, 2], 0 * d[:, 0], d[:, 0]], 1); sd /= np.linalg.norm(sd, axis=1, keepdims=True); cv = lambda Q: np.stack([Q[:, 0], -Q[:, 2], Q[:, 1]], 1)
    for x in (-.72, .72): V_, F_, _ = sweep(cv(P + sd * x)[None], np.full((1, len(P)), .045), sides=8); mesh4('Rail of light', V_, F_, m, None, (), c)
    b = Bag(); s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; V_, F_ = [], []
    for j, q in enumerate(np.arange(0, s_[-1], .9)): i = np.array([np.interp(q, s_, P[:, k]) for k in range(3)]); u = np.array([np.interp(q, s_, sd[:, k]) for k in range(3)]); f = np.array([np.interp(q, s_, d[:, k]) for k in range(3)]); i[1] -= .12; V_.append(cv(np.array([i - u * 1.15 - f * .09, i + u * 1.15 - f * .09, i + u * 1.15 + f * .09, i - u * 1.15 + f * .09]))); F_.append(np.arange(4) + 4 * j)
    mesh4('Sleepers of light', np.vstack(V_), np.array(F_), m2, None, (), c, False)
def eagle(c, glow=1.):
    import building
    e = building.eagle(c, glow); e.location = G2B((EAGLE['x'], EAGLE['y'], EAGLE['z'])); e.rotation_euler = (0, 0, math.atan2(EAGLE['fx'], EAGLE['fz'])); at_ = lambda r_, h, a=0: G2B((EAGLE['x'] + EAGLE['fx'] * r_ - EAGLE['fz'] * a, EAGLE['y'] + h, EAGLE['z'] + EAGLE['fz'] * r_ + EAGLE['fx'] * a))
    lamp(c, at_(7.5, 10), (1, .48, .14), 130 * glow, .9, 'Its windows'); lamp(c, at_(6.5, 1.6), (1, .45, .13), 60 * glow, .5, 'Its door'); [lamp(c, at_(7, 15, a), (1, .55, .2), 80 * glow, 1., 'Under its wings') for a in (-8, 8)]; return e
ALL = dict(zip(('01', '02', '03', '04', '05', '06', '07', '08'), (s01, s02, s03, s04, s05, s06, s07, s08)))
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True); out = sys.argv[1]
    if out != '-':
        for k in ALL: print(k, flush=True); ALL[k]()
        kit.save(out); return
    pic, w, spp = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); done = {}
    for a in sys.argv[5:]:
        k, t = a.split('@'); k = k.zfill(2); s = done.get(k) or ALL[k](); done[k] = s
        if os.environ.get('EEVEE'): import peek; peek.quick(s, w, spp); peek.one(s, f'{pic}{k}-{t}.jpg', float(t))
        else: still(s, f'{pic}{k}-{t}.jpg', float(t), w, spp)
        print(pic + k, t, flush=True)
if __name__ == '__main__': main()
