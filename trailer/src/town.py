"""The whole of Newent as one collection, `Town`."""
from nlib import *
import sys, time
TEX = where.TEX

def ground_material(x):
    mat = bpy.data.materials.new('Ground'); mat.use_nodes = True; nt = NT(mat.node_tree); nt.n.clear(); geo = nt.add('ShaderNodeNewGeometry'); p = geo.outputs['Position']; cx, cz = x['maskAt']; sp = x['span']
    wob = nt.add('ShaderNodeTexNoise', {'Vector': p}); wob.inputs['Scale'].default_value = 2.7; q = nt.add('ShaderNodeVectorMath', {0: p, 1: nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeVectorMath', {0: wob.outputs[1], 1: (.5, .5, .5)}, operation='SUBTRACT').outputs[0], 1: (.5, .5, 0)}, operation='MULTIPLY').outputs[0]}).outputs[0]
    im = bpy.data.images.load(f'{OUT}/town/mask.png'); im.colorspace_settings.name = 'Non-Color'; mk = nt.add('ShaderNodeTexImage', {0: nt.add('ShaderNodeVectorMath', {0: q, 1: (1 / sp, 1 / sp, 0), 2: (.5 - cx / sp, .5 + cz / sp, 0)}, operation='MULTIPLY_ADD').outputs[0]}, extension='EXTEND'); mk.image = im; s = nt.add('ShaderNodeSeparateColor', {0: mk.outputs[0]}); r, g, b = s.outputs[0], s.outputs[1], s.outputs[2]
    gravel = nt.ss(nt.m('MINIMUM', r, g), .16, .42); litter = nt.ss(nt.noise(p, .5, 3), .56, .7)
    earth = nt.m('MAXIMUM', nt.m('SUBTRACT', 1, nt.m('ADD', nt.m('ADD', r, g), b), clamp=True), nt.m('MULTIPLY', litter, .8)); road = nt.m('MAXIMUM', r, gravel)
    def layer(n, size):
        uv = nt.add('ShaderNodeVectorMath', {0: p, 1: (1 / size, 1 / size, 0)}, operation='MULTIPLY').outputs[0]; o = []
        for k in ('diff', 'nor_gl', 'arm'):
            big = f'{where.WORK}/hi/t/{n}_{k}_2k.jpg'; i = bpy.data.images.load(big if k != 'arm' and os.path.exists(big) else f'{TEX}/{n}_{k}.webp', check_existing=True); i.colorspace_settings.name = 'sRGB' if k == 'diff' else 'Non-Color'; t = nt.add('ShaderNodeTexImage', {0: uv}); t.image = i; o.append(t.outputs[0])
        return o
    L = [layer('concrete_pavement', 2.6), layer('asphalt_02', 3.4), layer('floor_pattern_02', 2.3), layer('forest_leaves_03', 2.4)]; out = []
    for k in range(3):
        c = nt.mix(road, L[0][k], L[1][k]); c = nt.mix(nt.m('MULTIPLY', g, nt.m('SUBTRACT', 1, gravel)), c, L[2][k]); out.append(nt.mix(earth, c, L[3][k]))
    col, nor, arm = out; big = nt.noise(p, .3, 3); col = nt.mix(1, col, nt.add('ShaderNodeCombineColor', {i: nt.m('ADD', .35, nt.m('MULTIPLY', big, .8)) for i in range(3)}).outputs[0], 'MULTIPLY'); col = nt.mix(nt.m('MULTIPLY', gravel, r), col, nt.mix(1, col, (2.7, 2.35, 1.8), 'MULTIPLY'))
    shore = nt.m('ADD', nt.attr('shore').outputs['Fac'], nt.m('SUBTRACT', nt.noise(p, 1.5, 3), .5)); mud = nt.m('MULTIPLY', nt.ss(shore, 1.9, .5), nt.m('SUBTRACT', 1, nt.m('MAXIMUM', gravel, r))); col = nt.mix(nt.m('MULTIPLY', mud, .9), col, nt.mix(nt.noise(p, 9), (.036, .027, .017), (.072, .055, .034)))
    a = nt.add('ShaderNodeSeparateColor', {0: arm}); pud = nt.ss(nt.m('ADD', nt.noise(p, .5, 3), nt.m('MULTIPLY', nt.m('SUBTRACT', 1, earth), .06)), .57, .66); pud = nt.m('MULTIPLY', pud, nt.m('SUBTRACT', 1, mud))
    col = nt.mix(nt.m('MULTIPLY', pud, .6), nt.mix(1, col, (.62, .62, .62), 'MULTIPLY'), (.01, .01, .012)); sn = nt.m('MULTIPLY', nt.add('ShaderNodeGroup', node_tree=group_snow()).outputs[0], nt.m('MULTIPLY', nt.m('SUBTRACT', 1, pud), nt.ss(shore, .3, 1.4))); col = nt.mix(nt.m('MULTIPLY', sn, .92), col, (.60, .65, .74))
    rough = nt.m('ADD', nt.m('MULTIPLY', a.outputs[1], .62), nt.m('MULTIPLY', sn, .4), clamp=True); rough = nt.m('MULTIPLY', rough, nt.m('SUBTRACT', 1, nt.m('MULTIPLY', pud, .93))); nm = nt.add('ShaderNodeNormalMap', {'Color': nor, 'Strength': nt.m('MULTIPLY', nt.m('SUBTRACT', 1, pud), .9)}, uv_map='UVMap')
    d = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': rough, 'Normal': nm.outputs[0]}); finish(nt, d.outputs[0]); return mat

def lake_material():
    mat = bpy.data.materials.new('Lake'); mat.use_nodes = True; nt = NT(mat.node_tree); nt.n.clear(); p = nt.add('ShaderNodeNewGeometry').outputs['Position']
    t = nt.add('ShaderNodeAttribute', attribute_type='VIEW_LAYER', attribute_name='time').outputs['Fac']; w = nt.add('ShaderNodeTexNoise', {'Vector': p}, noise_dimensions='4D'); nt.put(w.inputs['W'], nt.m('MULTIPLY', t, .35)); w.inputs['Scale'].default_value = 1.6; w.inputs['Detail'].default_value = 3; b = nt.add('ShaderNodeBump', {'Height': w.outputs[0], 'Strength': .16, 'Distance': .12})
    d = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': (.004, .008, .010, 1), 'Roughness': .045, 'Normal': b.outputs[0]}); finish(nt, d.outputs[0]); return mat

def without(S, trees):
    """Takes single living trees out of the copies: `trees` are their places in the game's coordinates."""
    return lambda X, Z: ~np.any([(np.abs(X - x) < .02) & (np.abs(Z - z) < .02) for x, z in trees], axis=0)
def build(places, reach=75, talking=()):
    """places: [(x, z)] where the camera goes; leaves and grass are only laid near them."""
    t0 = time.time(); S = Set('town'); x = json.load(open(f'{OUT}/town/extra.json')); top = coll('Town'); O = S.meta['objs']; near = np.array(places, float)
    def nearby(X, Z, r=reach): return (np.hypot(X[:, None] - near[None, :, 0], Z[:, None] - near[None, :, 1]) < r).any(1)
    dead = lambda o: S.meta['mats'][o['m'][0]]
    still = [o for o in O if not o.get('im') and o['tag'] not in ('coarse', 'lake')]
    bulbs = [o for o in still if dead(o)['type'] == 'MeshBasicMaterial' and not dead(o)['name']]; glasses = [o for o in still if dead(o)['name'] == 'street_lamp_01_glass']; drop = {id(o) for o in bulbs + glasses}
    S.plain([o for o in still if id(o) not in drop], 'Buildings', coll('Town buildings', top)); print('buildings', time.time() - t0)
    # every street lamp shares one glass and one bulb
    for name, L in (('Lamp glass', glasses), ('Lamp bulbs', bulbs)):
        for o in L: o['m'] = [L[0]['m'][0]]
        for ob in S.plain(L, name, coll('Town buildings', top)):
            m = bpy.data.materials.new(name); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); e = nt.add('ShaderNodeEmission', {'Color': (1, .5, .17, 1), 'Strength': 7 if 'bulb' in name else 1.6}); finish(nt, e.outputs[0], None if 'bulb' in name else .35); ob.data.materials[0] = m; ob.visible_shadow = False
    g = [x_ for x_ in x['ground']]; P = conv(np.concatenate([S.arr(a['pos'], 3) for a in g])); N = conv(np.concatenate([S.arr(a['nor'], 3) for a in g])); sh = np.concatenate([S.arr(a['shore']) for a in g])
    key = np.round(P * 500).astype(np.int64); _, first, inv = np.unique(key[:, 0] * 4000037 * 4000037 + key[:, 1] * 4000037 + key[:, 2], return_index=True, return_inverse=True); P, N, sh = P[first], N[first], sh[first]; me = S.mesh('Ground', P, inv.ravel(), P[:, :2] / 2.5, None, N, [ground_material(x)], extra={'shore': sh}); c = coll('Town ground', top); c.objects.link(bpy.data.objects.new('Ground', me)); print('ground', len(P), time.time() - t0)
    lk = [o for o in O if o['tag'] == 'lake']; ob = S.plain(lk, 'Lake', coll('Town lake', top))[0]; ob.name = 'Lake'; ob.data.materials[0] = lake_material()
    copies = [o for o in O if o.get('im')]; S.scatter([o for o in copies if o['tag'] == 'litter'], 'Leaves and grass', coll('Town litter', top), nearby); S.scatter([o for o in copies if o['tag'] == 'sedge'], 'Lakeside plants', coll('Town litter', top), lambda a, b: nearby(a, b, 90)); print('litter', time.time() - t0)
    S.scatter([o for o in copies if o['tag'] not in ('litter', 'sedge')], 'Trees and plants', coll('Town plants', top), without(S, talking) if talking else None); print('plants', time.time() - t0); return S, x
