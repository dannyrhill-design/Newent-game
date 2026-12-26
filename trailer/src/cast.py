"""People, creatures, machines, rooms, puzzles and flowers: everything that is not the town itself."""
from shotlib import *
import hires, water
GLB = where.GLB; LIB = {}
def yaw_of(fx, fz): return math.atan2(fx, fz)
def sharper(m):
    """Puts the larger picture, where hires.py made one, in place of the one in the file."""
    for n in m.node_tree.nodes if m.node_tree else ():
        im = n.image if n.type == 'TEX_IMAGE' else None
        if not im or not im.packed_file: continue
        tag = hires.digest(im.packed_file.data); p = hires.better(tag)
        if not p: continue
        q = bpy.data.images.get('hi ' + tag)
        if not q: q = bpy.data.images.load(p); q.name = 'hi ' + tag; q.colorspace_settings.name = im.colorspace_settings.name; q.alpha_mode = im.alpha_mode
        n.image = q
class Model:
    """One imported file: its parts by name, and its movements by name."""
    def __init__(s, path):
        before = {k: set(getattr(bpy.data, k)) for k in ('objects', 'actions', 'materials', 'collections')}; sc = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=path if '/' in path else f'{GLB}/{path}')
        new = [o for o in bpy.data.objects if o not in before['objects']]; s.acts = {}; tag = os.path.basename(path).split('.')[0]
        for a in bpy.data.actions:
            if a not in before['actions']: s.acts[a.name.split('.')[0]] = a; a.use_fake_user = True
        for m in bpy.data.materials:
            if m not in before['materials']: sharper(m); fogged(m)
        far = lambda o: o is not None and (o.name.split('.')[0].endswith('-far') or o.name.startswith('Icosphere') or far(o.parent)); s.parts = {}
        for o in new:
            if far(o) : continue
            s.parts[o.name.split('.')[0]] = o
        for o in new:
            for c in list(o.users_collection): c.objects.unlink(o)
            if o.animation_data: 
                for t in list(o.animation_data.nla_tracks): o.animation_data.nla_tracks.remove(t)
                o.animation_data.action = None
            o.hide_render = False; o.hide_viewport = False
        for c in list(bpy.data.collections):
            if c not in before['collections']: bpy.data.collections.remove(c)
        s.roots = [o for n, o in s.parts.items() if o.parent is None]; s.tag = tag
def model(path):
    if path not in LIB: LIB[path] = Model(path)
    return LIB[path]
def put(c, root, at, yaw=0, size=1, skip=(), name=None):
    """A copy of a part and all that hangs on it, at `at` (game coordinates). Returns {name: object}."""
    made = {}
    def go(o, parent):
        if o.name.split('.')[0] in skip or o.name.split('.')[0].endswith('-far') or o.name.startswith('Icosphere'): return
        q = o.copy(); made[o] = q; c.objects.link(q)
        if parent: q.parent = parent; q.parent_type = o.parent_type; q.parent_bone = o.parent_bone; q.matrix_parent_inverse = o.matrix_parent_inverse
        for k in o.children: go(k, q)
    go(root, None)
    for o, q in made.items():
        for m in q.modifiers:
            if m.type == 'ARMATURE' and m.object in made: m.object = made[m.object]
    e = bpy.data.objects.new(name or f'{root.name} here', None); e.empty_display_size = .3; e.location = V(*at); e.rotation_euler = (0, 0, yaw); e.scale = (size,) * 3; c.objects.link(e); made[root].parent = e; made[root].matrix_parent_inverse.identity(); r = {o.name.split('.')[0]: q for o, q in made.items()}; r['at'] = e; return r
def play(o, act, start=1, offset=0., repeat=60, speed=1., after=None):
    """Plays a movement over and over from frame `start`, already `offset` seconds in."""
    ad = o.animation_data_create(); t = ad.nla_tracks.new(); a, b = act.frame_range; n = max(1., b - a); st = t.strips.new(act.name, 1, act)
    if act.slots: st.action_slot = act.slots[0]
    st.action_frame_start = a; st.action_frame_end = b; st.scale = 1 / speed; st.repeat = repeat; st.frame_start = start - offset * 24; st.extrapolation = 'HOLD_FORWARD' if len(ad.nla_tracks) > 1 else 'HOLD'  # a second movement must not reach back over the first
    st.blend_type = 'REPLACE'; return st
def keep_going(o, path, per_second, frames, index=2, start=0.):
    key(o, path, [(1, start), (frames, start + per_second * frames / 24)], linear=True, index=index)

# ---------------------------------------------------------------- rooms
ROOM = {'roadhouse': (72.50291511726871, 300, -41.3683916153095), 'tavern': (177.21236, 340, -94.94336), 'gastro': (-14.8284, 380, -7.0238)}
def room(name, power=1.):
    c = coll(f'{name} room'); S = Set(name, snowy=False); S.plain(S.meta['objs'], name, c); 
    if name not in ROOM: return c, S, None
    x = json.load(open(f'{OUT}/{name}/extra.json'))
    for l in x['lamps'] + [dict(x['key'], x=x['key']['at'][0], y=x['key']['at'][1], z=x['key']['at'][2], room=1)]:
        at = (l['x'], l['y'], l['z'])
        if l.get('room'): t = Vector(l['to']) - Vector(l['at']); spot(c, V(*at), V(*l['to']), l['colour'], l['power'] * power, l.get('angle', 1), .7, .12, f'{name} key')
        elif l.get('cut'): d = l['dir']; spot(c, V(*at), V(*(a + b for a, b in zip(at, d))), l['colour'], l['power'] * power, math.acos(l['cut']) if l['cut'] < 1 else .5, .7, .08, f'{name} spot')
        else: lamp(c, V(*at), l['colour'], l['power'] * power, .07, f'{name} lamp', l.get('reach', 8) * 1.6)
    return c, S, x
def spots():
    import re; t = open(where.REGULARS).read(); pi = math.pi; env = dict(L=-pi / 2, R=pi / 2, IN=pi, OUT=0); out = {}
    for r in ROOM:
        b = t[t.index(f'  {r}: ['):]; b = b[:b.index('\n  ]')]; out[r] = {m[1]: (float(m[2]), float(m[4]), float(m[3]), float(env.get(m[5], 0) if m[5] in env else m[5])) for m in re.finditer(r"id: '([\w-]+)'.*?x: ([-\d.]+), z: ([-\d.]+), y: ([-\d.]+).*?face: ([-\w.]+)", b)}
    return out
def people(c, name, only=None):
    o = ROOM[name]; S = spots()[name]; out = {}; n = 0
    for f in sorted(os.listdir(f'{GLB}/people')):
        if not f.startswith(name) or f.endswith('-far.glb'): continue
        i = f[len(name) + 1:-4]; n += 1
        if only and i not in only: continue
        x, y, z, face = S[i]; new = f'{where.WORK}/hi/people/{f}'; m = model(new if os.path.exists(new) else f'{GLB}/people/{f}'); arm = next(r for r in m.roots if r.type == 'ARMATURE'); p = put(c, arm, (o[0] + x, o[1] + y, o[2] + z), face, name=f'{name} {i}'); play(p[arm.name.split('.')[0]], m.acts['loop'], offset=n * 1.7); out[i] = p
    return out

# ---------------------------------------------------------------- recorded puzzles
def recording(name, c, at=(0, 0, 0), start=1, from_=0, step=2):
    """A puzzle as it was played in the game, frame by frame, beginning at frame `start` from recorded frame `from_`."""
    S = Set(name, snowy=False); x = json.load(open(f'{OUT}/{name}/extra.json')); n = x['frames']; root = bpy.data.objects.new(f'{name} table', None); root.location = V(*at); c.objects.link(root)
    still = [o for o in S.meta['objs'] if 'T' not in o and 'D' not in o and 'V' not in o and not o.get('im')]
    for ob in S.plain(still, name, c): ob.parent = root
    fr = np.arange(from_, n) - from_ + start; C4 = np.eye(4); C4[:3, :3] = C
    for i, o in enumerate(S.meta['objs']):
        if o in still: continue
        if o.get('im'): 
            for ob in S.scatter([o], name, c): ob.parent = root
            continue
        g = S.meta['geos'][o['g']]; ix = S.arr(g['i']) if g.get('i') else np.arange(g['n']); u = S.at(g, 'uv'); col = S.at(g, 'color'); mats = [S.material(m) for m in o['m']]; mi = None
        if len(o['m']) > 1:
            mi = np.zeros(len(ix) // 3, np.int32)
            for q in g['groups']: mi[q['start'] // 3:(q['start'] + q['count']) // 3] = q.get('materialIndex', 0)
        if 'D' in o:
            D = [conv(S.arr(d, 3)) for d in o['D']]; pick = list(range(from_, n, step)); me = S.mesh(f'{name} {o["name"]}', D[pick[0]], ix, u, col, None, mats, mi); me.shade_smooth(); ob = bpy.data.objects.new(me.name, me); c.objects.link(ob); ob.shape_key_add(name='Basis')
            for k in pick[1:]: sk = ob.shape_key_add(name=str(k), from_mix=False); sk.points.foreach_set('co', D[k].astype(np.float32).ravel())
            K = me.shape_keys; K.use_relative = False
            for b in K.key_blocks: b.interpolation = 'KEY_LINEAR'
            fs = [b.frame for b in K.key_blocks]; key(K, 'eval_time', [(start, fs[0]), (start + pick[-1] - from_, fs[-1])], linear=True)
        else:
            p = S.at(g, 'position'); nr = S.at(g, 'normal'); me = S.mesh(f'{name} {o["name"]} {i}', conv(p), ix, u, col, conv(nr) if nr is not None else None, mats, mi); ob = bpy.data.objects.new(me.name, me); c.objects.link(ob); T = (S.arr(o['T']).reshape(-1, 4, 4) if 'T' in o else np.array([o['x']] * n).reshape(-1, 4, 4)).transpose(0, 2, 1); L, Q, Z = [], [], []; pv = None
            for k in range(from_, n):
                a, q, z = Matrix(C4 @ T[k] @ C4.T).decompose()
                if pv is not None and q.dot(pv) < 0: q = -q
                pv = q; L.append(a); Q.append(tuple(q)); Z.append(z)
            ob.rotation_mode = 'QUATERNION'
            if 'T' in o: bake(ob, fr, {'location': np.array(L), 'rotation_quaternion': np.array(Q), 'scale': np.array(Z)})
            else: ob.location, ob.rotation_quaternion, ob.scale = L[0], Q[0], Z[0]
        if 'V' in o:
            v = o['V'][from_:]; ob.hide_render = not v[0]; ob.keyframe_insert('hide_render', frame=start)
            for k in range(1, len(v)):
                if v[k] != v[k - 1]: ob.hide_render = not v[k]; ob.keyframe_insert('hide_render', frame=int(fr[k]))
            for q in curves(ob):
                if q.data_path == 'hide_render':
                    for kp in q.keyframe_points: kp.interpolation = 'CONSTANT'
        ob.parent = root
        if name == 'river' and o['m'][0] == 12 and 'T' in o: ob['boat'] = 1
    for l in x['lights']:
        if l['t'] == 'SpotLight': spot(c, V(*l['p']) + V(*at), V(*(l['to'] or (0, .8, 0))) + V(*at), l['c'], max(l['I']), l['angle'], l.get('pen') or .5, .06, f'{name} spot')
        elif l['t'] == 'PointLight' and l['I'][0] > .02: lamp(c, V(*l['p']) + V(*at), l['c'], l['I'][0], .1, f'{name} lamp')
    return root, x

# ---------------------------------------------------------------- flowers
def petal(nt, b):
    p = nt.attr('rest').outputs['Vector']; v = nt.add('ShaderNodeTexVoronoi', {'Vector': nt.add('ShaderNodeVectorMath', {0: p, 1: (1, 1, .28)}, operation='MULTIPLY').outputs[0], 'Scale': 330.}, feature='DISTANCE_TO_EDGE').outputs[0]; vein = nt.ss(v, .0, .16); spots = nt.noise(p, 75, 4, .65); fine = nt.noise(p, 900, 3, .6); k = nt.m('MULTIPLY', nt.m('ADD', .80, nt.m('MULTIPLY', vein, .20)), nt.m('ADD', .72, nt.m('ADD', nt.m('MULTIPLY', spots, .42), nt.m('MULTIPLY', fine, .16)))); c = b.inputs['Base Color']; src = c.links[0].from_socket; nt.put(c, nt.mix(1, src, nt.add('ShaderNodeCombineColor', {i: k for i in range(3)}).outputs[0], 'MULTIPLY')); bump(nt, b, nt.m('ADD', nt.m('MULTIPLY', vein, .00022), nt.m('ADD', nt.m('MULTIPLY', spots, .0008), nt.m('MULTIPLY', fine, .00012))))
def posy(kind, c, at, steps=(0, 6, 12, 18, 24, 30, 36, 42, 48), size=1.):
    """A flower that goes from dead to alive; its own property `life`, 0 to 1."""
    S = Set('posies', snowy=False); J = json.load(open(f'{OUT}/posies/posies.json'))[kind]; idx = S.arr(J['idx']); uv = S.arr(J['uv'], 2) if J.get('uv') else None; L = J['steps']; P = [conv(S.arr(L[k][0], 3)) for k in steps]; N0 = conv(S.arr(L[steps[0]][1], 3)); cols = [S.arr(L[k][2], 3) for k in steps]
    me = S.mesh(f'{kind}', P[0], idx, uv, None, None); me.shade_smooth(); a = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', P[-1].astype(np.float32).ravel())
    for i, k in enumerate(cols): a = me.color_attributes.new(f'c{i}', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[k, np.ones(len(k))].astype(np.float32).ravel())
    mat = bpy.data.materials.get(f'Flower {len(steps)}')
    if not mat:
        mat = bpy.data.materials.new(f'Flower {len(steps)}'); mat.use_nodes = True; nt = NT(mat.node_tree); nt.n.clear(); life = nt.m('MULTIPLY', nt.attr('life', 'OBJECT').outputs['Fac'], len(steps) - 1); col = nt.attr('c0').outputs['Color']
        for i in range(1, len(steps)): col = nt.mix(nt.m('ADD', nt.m('SUBTRACT', life, i - 1), 0, clamp=True), col, nt.attr(f'c{i}').outputs['Color'])
        b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': .5}); petal(nt, b); col = b.inputs['Base Color'].links[0].from_socket; tr = nt.add('ShaderNodeBsdfTranslucent', {'Color': col}); finish(nt, nt.add('ShaderNodeMixShader', {0: .25, 1: b.outputs[0], 2: tr.outputs[0]}).outputs[0], fog=False)
    me.materials.append(mat); ob = bpy.data.objects.new(kind, me); c.objects.link(ob); ob.shape_key_add(name='Basis')
    for i, p in enumerate(P[1:]): sk = ob.shape_key_add(name=f'{i + 1}', from_mix=False); sk.points.foreach_set('co', p.astype(np.float32).ravel())
    K = me.shape_keys; K.use_relative = False
    for b in K.key_blocks: b.interpolation = 'KEY_LINEAR'
    q = ob.modifiers.new('Rounder', 'SUBSURF'); q.levels = 0; q.render_levels = 1; q.boundary_smooth = 'PRESERVE_CORNERS'
    ob['life'] = 0.; ob.location = V(*at); ob.scale = (size,) * 3; return ob
def alive(ob, pts):
    """[(frame, life)]"""
    key(ob, '["life"]', pts); K = ob.data.shape_keys; key(K, 'eval_time', [(f, v * K.key_blocks[-1].frame) for f, v in pts])

# ---------------------------------------------------------------- trees that talk
def talker(n, c, S):
    """The nth living tree as a shape of its own, with `Open` and `Frown` to move its face. `S` is the town's Set."""
    L = [(o, k) for o in S.meta['objs'] if 'aOpen' in S.meta['geos'][o['g']]['a'] for k in range(o['count'])]; P = json.load(open(where.PLACES))['faces'][n]
    best = min(L, key=lambda q: (lambda M: abs(M[0, 3] - P['x']) + abs(M[2, 3] - P['z']))(np.array(q[0]['x']).reshape(4, 4).T @ S.arr(q[0]['im']).reshape(-1, 4, 4)[q[1]].T)); o, k = best; X = np.array(o['x'], float).reshape(4, 4).T @ S.arr(o['im']).reshape(-1, 4, 4)[k].T; g = S.meta['geos'][o['g']]; p = S.at(g, 'position'); nr = S.at(g, 'normal'); A, F = S.at(g, 'aOpen'), S.at(g, 'aFrown'); R = X[:3, :3]
    w = lambda q: conv(q @ R.T + X[:3, 3]); me = S.mesh(f'Tree {n}', w(p), S.arr(g['i']) if g.get('i') else np.arange(g['n']), S.at(g, 'uv'), S.at(g, 'color'), conv(nr @ np.linalg.inv(R)), [S.material(o['m'][0]).copy()], extra={'dark_o': np.clip(A[:, 3], 0, 1), 'dark_f': np.clip(F[:, 3], 0, 1)}); ob = bpy.data.objects.new(me.name, me); c.objects.link(ob); ob.shape_key_add(name='Basis')
    for nm, a in (('Open', A), ('Frown', F)): sk = ob.shape_key_add(name=nm, from_mix=False); sk.points.foreach_set('co', w(p + a[:, :3]).astype(np.float32).ravel())
    ob['open'] = 0.; ob['frown'] = 0.; nt = NT(me.materials[0].node_tree); b = next(x for x in nt.n if x.type == 'BSDF_PRINCIPLED'); s = b.inputs['Base Color'].links[0].from_socket; d = nt.m('SUBTRACT', 1, nt.m('MULTIPLY', nt.m('ADD', nt.m('MULTIPLY', nt.attr('dark_o').outputs['Fac'], nt.attr('open', 'OBJECT').outputs['Fac']), nt.m('MULTIPLY', nt.attr('dark_f').outputs['Fac'], nt.attr('frown', 'OBJECT').outputs['Fac']), clamp=True), .93)); nt.put(b.inputs['Base Color'], nt.mix(1, s, nt.add('ShaderNodeCombineColor', {i: d for i in range(3)}).outputs[0], 'MULTIPLY'))
    return ob, P, (o['g'], X)
def mouth(ob, name, pts):
    """name: Open or Frown. [(frame, how far)]"""
    key(ob.data.shape_keys.key_blocks[name], 'value', pts); key(ob, f'["{name.lower()}"]', pts)
