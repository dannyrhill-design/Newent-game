"""Newent for the winning film: corrupted, then swallowed at its middle, then burnt. Blender's own coordinates throughout."""
from kit import *
from shots import G as _G, places_
import town as _town
MID = np.array([0., 2.])                    # the Market House
ground = lambda x, y: _G(x, -y)
FALLS = 92.                                 # the second the Market House goes
def rim(a):
    """How far the crater reaches in the direction `a`."""
    return 15.5 + 1.5 * np.sin(a * 3 + 1) + 1.0 * np.sin(a * 5 + 4) + .7 * np.sin(a * 9 + 2) + .4 * np.sin(a * 17)
def polar(x, y): dx, dy = x - MID[0], y - MID[1]; return np.hypot(dx, dy), np.arctan2(dy, dx)
# what he throws: second it lands, where, how far it reaches. In the order they fall
HITS = [(180.4, 34, 34, 17), (181.6, -38, 22, 16), (183.2, 62, 62, 19), (184.6, -70, 46, 18), (186.0, 27, -36, 17), (187.3, 112, 74, 18), (188.4, -34, -34, 17), (194.4, 91, 118, 25), (190.4, 60, 6, 18), (192.8, -96, 18, 18), (194.0, 118, 58, 20), (195.2, 60, 104, 18), (196.4, -60, 84, 18), (197.6, 150, 96, 21), (198.9, 16, 66, 17), (200.1, -120, 60, 20), (201.2, 92, 24, 19), (202.4, 36, 128, 19), (203.6, -20, 110, 19), (204.8, 128, 140, 21), (206.0, 178, 60, 21), (207.0, -84, -20, 19), (208.0, 60, -44, 19), (209.0, 190, 130, 22), (210.0, 110, 180, 22), (211.0, 0, 150, 20), (212.0, 230, 100, 23), (213.0, -150, 100, 22), (214.0, 150, 10, 21), (215.0, 60, 170, 21)]

# houses that would hide him: they go over after the Market House, with no fire
TOPPLE = [(94.2, 4, -32, 15), (95.0, 18, -34, 15), (95.8, -12, -34, 12), (115.9, -4.6, -21, 9), (116.1, 4.6, -21, 9)]
ASH = (.105, .088, .086)
def corrupt():
    """Once, to every material in the file: ash where the snow lay, red light behind the windows, black veins in the ground."""
    n = 0
    for m in bpy.data.materials:
        if not m.node_tree: continue
        for nd in m.node_tree.nodes:
            for k in nd.inputs:
                if k.type == 'RGBA' and not k.links and all(abs(a - b) < .004 for a, b in zip(k.default_value, (.60, .65, .74))): k.default_value = (*ASH, 1); n += 1
        if m.name.startswith('town glass') or m.name.startswith('town leaded') or m.name.startswith('town moonglass'):
            nt = NT(m.node_tree); b = next((x for x in nt.n if x.type == 'BSDF_PRINCIPLED'), None)
            if b: p = nt.add('ShaderNodeNewGeometry').outputs['Position']; k = nt.ss(nt.noise(p, .12, 1), .47, .60); nt.put(b.inputs['Emission Color'], (1, .045, .012, 1)); nt.put(b.inputs['Emission Strength'], nt.m('MULTIPLY', k, nt.m('ADD', .5, nt.m('MULTIPLY', nt.noise(p, 1.3, 2), 2.6))))
    veins(bpy.data.materials['Ground']); print('ash in', n, 'places')
def veins(m):
    """Black roots under the ground, spreading from the Market House, with something red alight in them."""
    nt = NT(m.node_tree); b = next(x for x in nt.n if x.type == 'BSDF_PRINCIPLED'); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; flat = nt.add('ShaderNodeVectorMath', {0: p, 1: (1, 1, 0)}, operation='MULTIPLY').outputs[0]
    w = nt.add('ShaderNodeTexNoise', {'Vector': flat, 'Scale': .35, 'Detail': 4}); q = nt.add('ShaderNodeVectorMath', {0: flat, 1: nt.add('ShaderNodeVectorMath', {0: w.outputs[1], 1: (4.5, 4.5, 0)}, operation='MULTIPLY').outputs[0]}).outputs[0]
    def web(scale): v = nt.add('ShaderNodeTexVoronoi', {'Vector': q, 'Scale': scale}, feature='DISTANCE_TO_EDGE'); return v.outputs[0]
    far = nt.add('ShaderNodeVectorMath', {0: flat, 1: (*MID, 0)}, operation='DISTANCE').outputs[1]; near = nt.ss(far, 210, 8); wide = nt.m('ADD', .008, nt.m('MULTIPLY', near, .050)); big = nt.ss(web(.11), wide, 0); small = nt.ss(web(.42), nt.m('MULTIPLY', wide, 1.1), 0); k = nt.m('MAXIMUM', big, nt.m('MULTIPLY', small, .8)); heart = nt.m('MAXIMUM', nt.ss(web(.11), nt.m('MULTIPLY', wide, .16), 0), nt.m('MULTIPLY', nt.ss(web(.42), nt.m('MULTIPLY', wide, .10), 0), .35))
    c = b.inputs['Base Color']; nt.put(c, nt.mix(nt.m('MULTIPLY', k, .95), c.links[0].from_socket, (.004, .002, .003))); r = b.inputs['Roughness']; nt.put(r, nt.m('SUBTRACT', r.links[0].from_socket, nt.m('MULTIPLY', k, .35), clamp=True)); t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']
    beat = nt.m('ADD', .65, nt.m('MULTIPLY', nt.m('SINE', nt.m('SUBTRACT', nt.m('MULTIPLY', t, 2.6), nt.m('MULTIPLY', far, .12))), .35)); nt.put(b.inputs['Emission Color'], (1, .03, .008, 1)); nt.put(b.inputs['Emission Strength'], nt.m('MULTIPLY', nt.m('MULTIPLY', heart, beat), nt.m('MULTIPLY', near, 3.2)))

def sky():
    """Low red cloud turning over the town, with a dull red moon behind it."""
    w = bpy.data.worlds.get('Corrupted sky')
    if w: return w
    w = bpy.data.worlds.new('Corrupted sky'); w.use_nodes = True; nt = NT(w.node_tree); nt.n.clear(); d = nt.add('ShaderNodeTexCoord').outputs['Generated']; z = nt.add('ShaderNodeSeparateXYZ', {0: d}).outputs[2]; up = nt.m('MAXIMUM', z, 0); t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']
    q = nt.add('ShaderNodeVectorMath', {0: d, 1: nt.add('ShaderNodeCombineXYZ', {i: nt.m('DIVIDE', 1, nt.m('ADD', up, .16)) for i in range(3)}).outputs[0]}, operation='MULTIPLY').outputs[0]
    turn = nt.add('ShaderNodeVectorRotate', {'Vector': q, 'Angle': nt.m('MULTIPLY', t, .012)}, rotation_type='Z_AXIS').outputs[0]; warp = nt.add('ShaderNodeTexNoise', {'Vector': turn, 'Scale': .9, 'Detail': 3}).outputs[1]; q2 = nt.add('ShaderNodeVectorMath', {0: turn, 1: nt.add('ShaderNodeVectorMath', {0: warp, 1: (1.5, 1.5, 0)}, operation='MULTIPLY').outputs[0]}).outputs[0]; f = nt.noise(q2, 1.1, 8, .6)
    lit = nt.ss(f, .40, .72); c = nt.mix(lit, (.0015, .0012, .0025), (.034, .0055, .0050)); c = nt.mix(nt.m('MULTIPLY', nt.ss(f, .60, .80), .8), c, (.17, .030, .012)); low = nt.ss(z, .30, -.02); c = nt.mix(nt.m('MULTIPLY', low, .75), c, (.050, .0085, .0062))
    m = nt.m('MAXIMUM', nt.add('ShaderNodeVectorMath', {0: d, 1: nt.attr('moon', 'VIEW_LAYER').outputs['Vector']}, operation='DOT_PRODUCT').outputs[1], 0); c = nt.mix(1, c, nt.add('ShaderNodeCombineColor', {i: nt.m('MULTIPLY', nt.m('ADD', nt.m('MULTIPLY', nt.ss(m, .9995, .9997), .5), nt.m('MULTIPLY', nt.m('POWER', m, 90), .07)), v) for i, v in enumerate((1.5, .22, .10))}).outputs[0], 'ADD')
    c = nt.mix(nt.attr('room', 'VIEW_LAYER').outputs['Fac'], c, (.0022, .0018, .0020))
    A = nt.add('ShaderNodeBackground', {0: c, 1: 1.}); B = nt.add('ShaderNodeBackground', {0: (.080, .066, .088, 1), 1: nt.m('MULTIPLY', nt.attr('sky', 'VIEW_LAYER').outputs['Fac'], .55)}); nt.put(nt.add('ShaderNodeOutputWorld').inputs[0], nt.add('ShaderNodeMixShader', {0: nt.add('ShaderNodeLightPath').outputs['Is Camera Ray'], 1: B.outputs[0], 2: A.outputs[0]}).outputs[0]); return w

def rock():
    m = bpy.data.materials.get('Torn earth')
    if m: return m
    m = bpy.data.materials.new('Torn earth'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; z = nt.add('ShaderNodeSeparateXYZ', {0: p}).outputs[2]; a = nt.noise(p, .55, 8, .65); bed = nt.noise(nt.add('ShaderNodeCombineXYZ', {2: nt.m('ADD', nt.m('MULTIPLY', z, .55), nt.m('MULTIPLY', a, 1.2))}).outputs[0], 1.6, 4)
    c = nt.mix(bed, (.020, .010, .008), (.115, .045, .028)); c = nt.mix(nt.m('MULTIPLY', a, .8), c, (.012, .008, .008)); cr = nt.add('ShaderNodeTexVoronoi', {'Vector': nt.add('ShaderNodeVectorMath', {0: p, 1: nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeTexNoise', {'Vector': p, 'Scale': .5}).outputs[1], 1: (3, 3, 3)}, operation='MULTIPLY').outputs[0]}).outputs[0], 'Scale': .24}, feature='DISTANCE_TO_EDGE').outputs[0]; hot = nt.m('MULTIPLY', nt.ss(cr, .035, 0), nt.ss(z, -4, -22))
    b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .9, 'Emission Color': (1, .03, .015, 1), 'Emission Strength': nt.m('MULTIPLY', hot, 3.2)}); bump(nt, b, nt.m('MULTIPLY', nt.noise(p, 1.7, 8, .7), .5)); finish(nt, b.outputs[0]); return m
def fire_colour(nt, hot, where): import fire; return fire.scarlet(nt, hot, where)
def ember_floor():
    m = bpy.data.materials.new('Fire below'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; t = nt.attr('time', 'VIEW_LAYER').outputs['Fac']; q = nt.add('ShaderNodeVectorMath', {0: p, 1: nt.add('ShaderNodeCombineXYZ', {2: nt.m('MULTIPLY', t, 1.2)}).outputs[0]}).outputs[0]; f = nt.noise(q, .32, 6, .6); e = nt.add('ShaderNodeEmission', {'Color': fire_colour(nt, nt.ss(f, .45, .7), nt.add('ShaderNodeVectorMath', {0: q, 1: (.12,) * 3}, operation='MULTIPLY').outputs[0]), 'Strength': nt.m('MULTIPLY', nt.ss(f, .38, .72), 6)}); nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], e.outputs[0]); return m
DEEP = 46.
def crater(c):
    """Takes the ground out of the middle of the town: a lid that breaks and falls, and the pit beneath it."""
    ob = bpy.data.objects['Ground']; f = Flat(ob); mid = f.P[f.F].mean(1); r, a = polar(mid[:, 0], mid[:, 1]); inside = r < rim(a)
    lid = f.pick(inside); rest = f.pick(~inside); shore = np.empty(len(ob.data.vertices), np.float32); ob.data.attributes['shore'].data.foreach_get('value', shore); u = np.unique(rest.F)
    me = rest.mesh('Ground, open'); me.attributes.new('shore', 'FLOAT', 'POINT').data.foreach_set('value', shore[u]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); ob.data = me
    def plan(m, rng): r, a = polar(m[:, 0], m[:, 1]); n = len(m); return FALLS + .25 + .11 * r + rng.uniform(0, .45, n), np.c_[rng.normal(0, .5, n), rng.normal(0, .5, n), rng.uniform(-1.5, .6, n)]
    L = shatter('Ground that falls', lid, c, plan, 2.6, 1.2, .55, 3, lambda x, y: np.full(len(np.atleast_1d(x)), -DEEP), FALLS + 9); A = L.data.attributes.new('shore', 'FLOAT', 'POINT'); A.data.foreach_set('value', np.full(len(L.data.vertices), 9., np.float32)); L.data.materials.append(rock()); L.modifiers['Thick'].material_offset = 1; L.modifiers['Thick'].material_offset_rim = 1
    # the pit
    n, k = 420, 150; th = np.linspace(-math.pi, math.pi, n, endpoint=False); d = np.linspace(0, 1, k) ** 1.25; from mathutils import noise as mn; P = []
    for q in d:
        z = -DEEP * q; R0 = (rim(th) + .9 * (1 - min(1, q * 30))) * (1 - .20 * q) + 1.2 * np.sin(q * 9 + th * 2) * min(1, q * 12)
        for t, R in zip(th, R0): v = Vector((math.cos(t) * R, math.sin(t) * R, z)); g = mn.fractal(v * .16, 1., 2., 6) * 1.9 * min(1, q * 14) + (abs(mn.noise(v * .5)) - .3) * 1.1 * min(1, q * 20); P.append((MID[0] + math.cos(t) * (R + g), MID[1] + math.sin(t) * (R + g), z))
    P = np.array(P); top = P[:n]; top[:, 2] = [ground(x, y) - .12 for x, y in top[:, :2]]; I = np.arange(k * n).reshape(k, n); J = np.roll(I, -1, 1); F = np.concatenate([np.stack([I[:-1], I[1:], J[1:]], -1).reshape(-1, 3), np.stack([I[:-1], J[1:], J[:-1]], -1).reshape(-1, 3)])
    c.objects.link(bpy.data.objects.new('The pit', build('The pit', P, F, mats=[rock()], smooth=True))); q = np.concatenate([P[-n:], [[*MID, -DEEP]]]); c.objects.link(bpy.data.objects.new('Fire below', build('Fire below', q, np.stack([np.arange(n), np.roll(np.arange(n), -1), np.full(n, n)], 1), mats=[ember_floor()])))

def blow(m, rng):
    """When each piece in the burning town breaks and which way it goes."""
    n = len(m); when = np.full(n, 1e9); th = np.zeros((n, 3)); j = rng.uniform(.75, 1.1, n)
    for t, x, y, R in TOPPLE + HITS:
        d = np.c_[m[:, 0] - x, m[:, 1] - y]; r = np.hypot(*d.T); w = t + r / 45; q = (r < R * j) & (w < when); when[q] = w[q]; k = (1 - r / (R * 1.25))[q][:, None]; g = rng.uniform(.4, 1.3, (q.sum(), 1)); th[q] = np.c_[d[q] / np.maximum(r[q][:, None], 2) * k * g * 17, k * g * 15 + 1] * (.28 if t < 100 else .5 if t < 120 else 1)
    return when, th
def swallow(m, rng):
    r, a = polar(m[:, 0], m[:, 1]); n = len(m); q = r < rim(a) + .6; b = blow(m, rng); when = np.where(q, FALLS + np.where(r < 7, 0, .3 + .11 * r) + rng.uniform(0, .5, n) + np.maximum(m[:, 2], 0) * .05 * rng.uniform(.3, 1.2, n), b[0]); th = np.where(q[:, None], np.c_[-(m[:, 0] - MID[0]) * .12 + rng.normal(0, .5, n), -(m[:, 1] - MID[1]) * .12 + rng.normal(0, .5, n), rng.uniform(-1.2, .3, n)], b[1]); return when, th
def break_town(c):
    """Every building that is hit, or stands where the crater opens, becomes pieces; the rest stays as it was."""
    H = np.array(TOPPLE + HITS); tot = 0; src = [o for o in bpy.data.collections['Town buildings'].objects if o.type == 'MESH']; far = lambda x, y: np.array([0.] * len(np.atleast_1d(x)))
    zg = _ground_grid()
    for o in src:
        f = Flat(o); m = f.P[f.F].mean(1); r, a = polar(m[:, 0], m[:, 1]); pit = r < rim(a) + 1.2; hit = np.zeros(len(m), bool)
        for t, x, y, R in H: hit |= np.hypot(m[:, 0] - x, m[:, 1] - y) < R * 1.12
        hit &= ~pit; go = pit | hit
        if not go.any(): continue
        nm = o.name; fine = any(k in nm for k in ('car', 'lamp', 'iron', 'fern', 'branch', 'tyre', 'wire', 'gloss', 'brass'))
        for tag, sel, plan, cell, longest, thick in (('falls', pit, swallow, .95, .8, 0), ('burns', hit, blow, 2.1, 1.9, 0)):
            if not sel.any(): continue
            floor = (lambda x, y: np.where(polar(x, y)[0] < rim(polar(x, y)[1]) + .6, -DEEP, zg(x, y))) if tag == 'falls' else zg
            ob = shatter(f'{nm} {tag}', f.pick(sel), c, plan, cell * (1.6 if fine else 1), 9 if fine else longest, thick, 5, floor); tot += len(ob.data.polygons)
        keep = f.pick(~go)
        if len(keep.F):
            me = keep.mesh(nm)
            if keep.col is not None: pass
            o.data = me
        else: bpy.data.objects.remove(o)
    print('pieces of the town:', tot, 'triangles')
def _ground_grid():
    from scipy.spatial import cKDTree
    me = bpy.data.objects['Ground'].data; P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); T = cKDTree(P[:, :2]); return lambda x, y: P[T.query(np.c_[np.atleast_1d(x), np.atleast_1d(y)])[1], 2]
def tidy():
    """Lamps, leaves, trees and furniture that stand where the crater opens."""
    for o in list(bpy.data.collections['Town'].all_objects):
        if o.type == 'LIGHT' and polar(o.location.x, o.location.y)[0] < 17: # they go out as they fall
            e = o.data.energy; o.data = o.data.copy(); key(o.data, 'energy', [(1, e), (fr(FALLS + .2), e), (fr(FALLS + .5), 0)])
        if o.type == 'MESH' and any(m.name == 'Copies' for m in o.modifiers):
            me = o.data; P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); r, a = polar(P[:, 0], P[:, 1]); go = r < rim(a) + .3
            if go.any(): # copies in the way are thrown too, whole
                import bmesh; b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.verts[i] for i in np.where(go)[0]], context='VERTS'); b.to_mesh(me); b.free()

def roots(c, seed=4):
    """Black thorned roots that have come up through the streets and climb the houses."""
    m = bpy.data.materials.new('Black root'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(nt.noise(p, 3, 4), (.006, .004, .005), (.040, .016, .014)), 'Roughness': .42}); bump(nt, b, nt.m('MULTIPLY', nt.noise(p, 6, 5, .7), .06)); finish(nt, b.outputs[0]); rng = np.random.default_rng(seed); V_, F_ = [], []; n0 = 0
    def tube(path, R, sides=9):
        nonlocal n0
        path = np.array(path); t = np.gradient(path, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); up = np.array([.31, .22, .92]); s = np.cross(t, up); s /= np.linalg.norm(s, axis=1, keepdims=True); u = np.cross(s, t); a = np.linspace(0, 2 * np.pi, sides, endpoint=False); k = len(path); w = 1 + .22 * np.sin(np.arange(k) * 1.3)[:, None] * np.cos(a * 3)[None]
        V_.append((path[:, None] + (np.cos(a)[None, :, None] * s[:, None] + np.sin(a)[None, :, None] * u[:, None]) * (R[:, None] * w)[..., None]).reshape(-1, 3)); I = np.arange(k * sides).reshape(k, sides) + n0; J = np.roll(I, -1, 1); F_.append(np.concatenate([np.stack([I[:-1], J[:-1], J[1:]], -1).reshape(-1, 3), np.stack([I[:-1], J[1:], I[1:]], -1).reshape(-1, 3)])); n0 += k * sides
    for i in range(150):
        a = rng.uniform(0, 6.283); r = 20 + 150 * rng.uniform(0, 1) ** 1.5; x, y = MID[0] + r * math.cos(a), MID[1] + r * math.sin(a); L = rng.uniform(7, 20); arch = rng.uniform(1.5, 7.5); d = a + rng.normal(0, .7); k = 46; q = np.linspace(0, 1, k); g0 = ground(x, y); bend = rng.normal(0, 3); path = np.c_[x + np.cos(d) * L * q - np.sin(d) * bend * np.sin(q * 3.1), y + np.sin(d) * L * q + np.cos(d) * bend * np.sin(q * 3.1), g0 - .8 + arch * np.sin(np.pi * np.minimum(q * 1.15, 1)) ** .8 + .25 * np.sin(q * 17 + i)]; R = rng.uniform(.16, .5) * (1 - q * .86); tube(path, R)
        for j in range(5, k - 4, 3): # thorns
            e = rng.normal(size=3); e[2] = abs(e[2]); e /= np.linalg.norm(e); h = R[j] * rng.uniform(1.8, 3.4); tube([path[j], path[j] + e * h * .5, path[j] + e * h + [0, 0, h * .15]], np.array([R[j] * .55, R[j] * .28, .004]), 5)
    ob = bpy.data.objects.new('Black roots', build('Black roots', np.concatenate(V_), np.concatenate(F_), mats=[m], smooth=True)); c.objects.link(ob); return ob
