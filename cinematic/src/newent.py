"""The game's town as the cinematic trailer needs it: clean and lived in, or as he leaves it, and everything in between.

A scene's own values steer it: `rot` (0 the prosperous town, 1 the one in the game), `snow`, `paved` (0 before there were streets)."""
from village import *
from fx import *
import town, places
from cast import model, put, play, talker, mouth
SV = lambda nt, n: scene_value(nt, n).outputs['Fac']
def aged(m, kind='wall'):
    """Puts the years between a material's colour and the light."""
    if not m or not m.node_tree or m.get('aged'): return
    nt = NT(m.node_tree); b = next((n for n in nt.n if n.type == 'BSDF_PRINCIPLED'), None)
    if not b: return
    m['aged'] = 1; i = b.inputs['Base Color']; src = i.links[0].from_socket if i.links else tuple(i.default_value); rot = SV(nt, 'rot'); g = nt.add('ShaderNodeNewGeometry'); p = g.outputs['Position']; mul, add = lambda a, b: nt.m('MULTIPLY', a, b), lambda a, b: nt.m('ADD', a, b)
    snowmix = next((n for n in nt.n if n.type == 'GROUP' and n.node_tree and n.node_tree.name == 'Newent snow'), None)
    hs = nt.add('ShaderNodeHueSaturation', {'Color': src, 'Saturation': 1.22, 'Value': 1.62}); clean = hs.outputs[0]
    # rain runs down, damp climbs up, moss holds on, and the rest flakes off
    run = nt.noise(scaled(nt, p, (3.2, 3.2, .16)), 1., 5, .62); damp = nt.noise(p, .55, 5, .65); fl = nt.noise(p, 1.5, 8, .68); streak = nt.ss(run, .50, .70); d = nt.mix(mul(streak, .72), src, times_(nt, src, .22)); d = nt.mix(mul(nt.ss(damp, .54, .70), .62), d, (.030, .036, .018))
    front = nt.ss(add(rot, mul(nt.m('SUBTRACT', fl, .5), .9)), .35, .68); peel = nt.ss(add(mul(rot, .30), fl), .80, .835) if kind == 'wall' else 0.
    if kind == 'wall': d = nt.mix(peel, d, nt.mix(nt.noise(p, 9, 3), (.075, .055, .042), (.20, .15, .115)))
    c = nt.mix(front, clean, d)
    if snowmix: c = nt.mix(mul(snowmix.outputs[0], .92), c, (.60, .65, .74))
    nt.put(i, c)
    if kind == 'wall': bump(nt, b, mul(mul(peel, rot), -.012), .8)
def aged_ground(m):
    """Swept paving and green grass, or leaves and mud; and before `paved`, a field with a track across it."""
    nt = NT(m.node_tree); b = next(n for n in nt.n if n.type == 'BSDF_PRINCIPLED'); i = b.inputs['Base Color']; src = i.links[0].from_socket; mask = next(n for n in nt.n if n.type == 'TEX_IMAGE' and n.image and 'mask' in n.image.name); s = nt.add('ShaderNodeSeparateColor', {0: mask.outputs[0]}); mul, add = lambda a, b: nt.m('MULTIPLY', a, b), lambda a, b: nt.m('ADD', a, b); hard = add(add(s.outputs[0], s.outputs[1]), s.outputs[2]); hard = nt.ss(hard, .3, .6); p = nt.add('ShaderNodeNewGeometry').outputs['Position']; n1, n2 = nt.noise(p, .4, 5, .6), nt.noise(p, 6., 5, .7); grass = times_(nt, nt.mix(nt.ss(n1, .3, .7), (.055, .105, .024, 1), (.115, .145, .042, 1)), add(.55, mul(n2, .9))); street = nt.add('ShaderNodeHueSaturation', {'Color': src, 'Saturation': .9, 'Value': 1.9}).outputs[0]; clean = nt.mix(hard, grass, street); track = nt.mix(nt.ss(mul(s.outputs[0], add(.5, n1)), .35, .6), nt.mix(nt.ss(n1, .35, .65), (.085, .088, .036, 1), (.13, .105, .055, 1)), times_(nt, (.15, .11, .075, 1), add(.5, n2)))
    sn = next(n for n in nt.n if n.type == 'GROUP' and n.node_tree and n.node_tree.name == 'Newent snow').outputs[0]; c = nt.mix(SV(nt, 'rot'), nt.mix(SV(nt, 'paved'), track, clean), src); c = nt.mix(mul(sn, nt.m('SUBTRACT', 1, SV(nt, 'rot'))), c, (.60, .65, .74)); nt.put(i, c); r = b.inputs['Roughness']; rs = r.links[0].from_socket; nt.put(r, nt.m('MAXIMUM', rs, nt.m('SUBTRACT', .74, mul(SV(nt, 'rot'), .74))))
WHERE = [(3, -2), (80, -85), (60, -60), (100, -120), (30, -63), (60, -170), (110, -345), (45, -215), (130, -240), (0, 40), (30, 20)]
def _weeds_apart():
    """What has grown wild between the houses goes in a collection of its own: the prosperous town has none."""
    from nlib import Set as TS
    if getattr(TS, 'weeded', 0): return
    TS.weeded = 1; sc = TS.scatter; near = lambda a, b: np.hypot(np.asarray(a) - 45, np.asarray(b) + 40) < 135
    def scatter(s, objs, name, c, keep=None):
        if name != 'Trees and plants': return sc(s, objs, name, c, keep)
        both = lambda f: (lambda a, b: f(a, b) & (keep(a, b) if keep else True)); wild = [o for o in objs if o['tag'] == 'flora']; sc(s, [o for o in objs if o['tag'] != 'flora'], name, c, keep); sc(s, wild, 'Wild plants', c, both(lambda a, b: ~near(a, b))); return sc(s, wild, 'Weeds', coll('Town weeds', bpy.data.collections['Town']), both(near))
    TS.scatter = scatter; pl = TS.plain; late = lambda o: o['tag'] == 'street' or o.get('name') == 'red' or (o['tag'] == 'ground' and o.get('name') == 'lines')
    def plain(s, objs, name, c, *a, **k):
        if name != 'Buildings': return pl(s, objs, name, c, *a, **k)
        pl(s, [o for o in objs if late(o)], 'Street things', coll('Town street things', bpy.data.collections['Town']), *a, **k); return pl(s, [o for o in objs if not late(o)], name, c, *a, **k)
    TS.plain = plain
def tidy(s): leave_out(s, 'Town weeds'); leave_out(s, 'Town litter'); return s
def build(where_=WHERE, talking=(1, 6, 9), fill=True):
    """The whole town, with the years put into its materials. Returns its Set."""
    _weeds_apart(); F = places.DATA['faces']; S, x = town.build(where_, talking=[(F[i]['x'], F[i]['z']) for i in talking]); top = bpy.data.collections['Town']
    for i in talking: talker(i, coll('Town talking trees', top), S)
    places.lights(top)
    if fill: f0 = bpy.context.scene.render.fps; bpy.context.scene.render.fps = 24; places.fill(top); bpy.context.scene.render.fps = f0
    soft = ('glass', 'water', 'leaf', 'grass', 'fern', 'sedge', 'branch')
    for m in list(bpy.data.materials):
        if m.name == 'Ground': aged_ground(m)
        elif m.name.startswith('town ') and not any(q in m.name for q in soft): aged(m, 'wall' if any(q in m.name for q in ('plaster', 'brick', 'paint', 'pale', 'stone', 'concrete')) else 'other')
    return S
_g = {}
def G(x, z):
    """How high the town's ground is, in the game's x and z."""
    if not _g:
        from scipy.spatial import cKDTree
        me = bpy.data.objects['Ground'].data; P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); _g['P'] = P.reshape(-1, 3); _g['T'] = cKDTree(_g['P'][:, :2])
    d, i = _g['T'].query(np.stack([np.ravel(x), -np.ravel(z)], 1), k=4); w = 1 / (d + .01); r = (_g['P'][i, 2] * w).sum(1) / w.sum(1); return float(r[0]) if np.ndim(x) == 0 else r
g_ = lambda x, z, h=0.: (x, G(x, z) + h, z)
def folk(c, who, move, x, z, yaw=0., **k):
    """A person in the town, in the game's x and z. yaw 0 looks towards +z."""
    return person(c, who, move, x, -z, G(x, z), yaw, **k)
def stroll(p, pts, speed=1., frames=400): return walk(p, [(x, -z) for x, z in pts], speed, 1, frames, z=lambda x, y: G(x, -y))
TF = [n for n in [f'tf-woman-{i}' for i in range(1, 9)] + [f'tf-man-{i}' for i in range(1, 9)] + [f'tf-child-{i}' for i in range(1, 5)] if os.path.exists(f'{WORK}/people/{n}.glb')]
def town_scene(name, rot=0., snow=0., paved=1., fog=.002, fog_colour=(.60, .66, .74), lights=True, **k):
    s = stage(name, fog=fog, fog_colour=fog_colour, snow=snow, **k); s['rot'] = float(rot); s['paved'] = float(paved); s.collection.children.link(bpy.data.collections['Town'])
    if not lights: leave_out(s, 'Town lights')
    if not rot: tidy(s)
    return s
def own(s): c = bpy.data.collections.new(s.name + ' own'); s.collection.children.link(c); return c
def day_sky(s, sun=(.45, -.62, .55), k=3.6, ex=.15, cover=.42, low=(.60, .68, .78)):
    s['fog_colour'] = list(low); w = heavens(s, sun, (1., .93, .80), low, (.085, .19, .46), ((.50, .55, .62), (1.05, 1.02, .97)), cover, .5, 1., (.34, .47, .72)); l = sunlight(s, sun, (1., .90, .74), k, .010); s.view_settings.exposure = ex; return w, l
def night_sky(s, moon=(-.35, .75, .38), k=1.3, ex=1.1, fog=(.030, .040, .058)):
    s['fog_colour'] = list(fog); w = heavens(s, moon, (.40, .48, .62), fog, (.005, .008, .017), ((.008, .010, .018), (.060, .072, .100)), .50, .8, .7, (.060, .082, .14), .35); l = sunlight(s, moon, (.58, .72, 1), k); s.view_settings.exposure = ex; return w, l
def street_lights(s, c, centre, r, pts=None, k=1., seed=0, shadows=True):
    """The lamps near one place as this scene's own, so they can be put out. pts: [(frame, share of full)]"""
    out = []
    for o in bpy.data.collections['Town lights'].objects:
        if (o.location - V(centre[0], 0, centre[1])).xy.length > r: continue
        q = o.copy(); q.data = o.data.copy(); c.objects.link(q); q.data.energy *= k; e = q.data.energy
        if pts: rg_ = R0(len(out) + seed); d = rg_.uniform(0, 10); key(q.data, 'energy', [(max(1, f + (d if 0 < i < len(pts) - 1 else 0)), e * v) for i, (f, v) in enumerate(pts)])
        out.append(q)
    return out

# ---------------------------------------------------------------- leaves for the town's trees
def leafage(S, c, near, reach=60, per=260, seed=0, pts=None, tint=None):
    """Summer on the bare trees round a place: clusters of leaves at the ends of their branches. pts: [(frame, size)] to let them fall."""
    r = R0(seed); m = bpy.data.materials.get('leaf') or _leaf(); q = bpy.data.objects.get('Leaves')
    if not q:
        n = 26; P = r.normal(0, .22, (n, 3)); a = r.normal(size=(n, 3)); a /= np.linalg.norm(a, axis=1, keepdims=True); b_ = np.cross(a, r.normal(size=(n, 3))); b_ /= np.linalg.norm(b_, axis=1, keepdims=True); L, W_ = .075, .034; u = np.array([-1, -.35, .35, 1]); prof = np.array([.05, 1, .85, .02]); nn = np.cross(a, b_); v = P[:, None, None] + a[:, None, None] * (u[None, :, None, None] * L) + b_[:, None, None] * (np.array([-1, 1])[None, None, :, None] * prof[None, :, None, None] * W_) + nn[:, None, None] * (np.array([.012, .012])[None, None, :, None] - .02 * (u ** 2)[None, :, None, None]); i = np.arange(n * 8).reshape(n, 4, 2); f = np.stack([i[:, :-1, 0], i[:, :-1, 1], i[:, 1:, 1], i[:, 1:, 0]], -1).reshape(-1, 4); q = mesh4('Leaves', v.reshape(-1, 3), f, m, None, dict(tone=np.repeat(r.random(n), 8)))
    P = []
    for o in S.meta['objs']:
        if o['tag'] not in ('tree', 'living') or not o.get('im'): continue
        X = np.array(o['x'], float).reshape(4, 4).T @ S.arr(o['im']).reshape(-1, 4, 4).transpose(0, 2, 1); d = np.hypot(X[:, 0, 3] - near[0], X[:, 2, 3] - near[1]); p = S.at(S.meta['geos'][o['g']], 'position')
        if len(p) < 300 or np.ptp(p[:, 1]) < 2: continue
        hi = p[p[:, 1] > p[:, 1].min() + .38 * np.ptp(p[:, 1])]; rad = np.hypot(hi[:, 0], hi[:, 2]); hi = hi[rad > np.quantile(rad, .35)]
        for M in X[d < reach]: t = hi[r.integers(0, len(hi), per)]; P.append(conv(t @ M[:3, :3].T + M[:3, 3]))
    if not P: return None
    P = np.vstack(P); o = copies(f'Leaves by {near}', q, P[:, :2], c, (.8, 1.7), seed, .9, z=P[:, 2])
    if pts: # they shrink one after another: held by the size of the copied shape
        z = q.copy(); c.objects.link(z); z.hide_render = False; z.location = (0, 0, -500); md = o.modifiers[0]; setattr(getattr(md.properties.inputs, next(i for i in md.node_group.interface.items_tree if i.name == 'Shape').identifier), 'value', z); key(z, 'scale', [(f, (v,) * 3) for f, v in pts])
    return o
def _leaf():
    m, nt = material('leaf'); MADE['leaf'] = m; k = nt.attr('tone').outputs['Fac']; n = nt.noise(nt.add('ShaderNodeNewGeometry').outputs['Position'], .5, 3); c = nt.mix(k, (.045, .095, .018), (.13, .19, .040)); c = times_(nt, c, nt.m('ADD', .6, n)); c = nt.mix(nt.ss(SV(nt, 'rot'), .0, .5), c, nt.mix(k, (.16, .07, .02), (.25, .14, .04))); b = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .5}); t = nt.add('ShaderNodeBsdfTranslucent', {'Color': c}); finish(nt, nt.add('ShaderNodeMixShader', {0: .4, 1: b.outputs[0], 2: t.outputs[0]}).outputs[0]); return m

# ---------------------------------------------------------------- growing up
def grow_group():
    g = bpy.data.node_groups.get('Grow')
    if g: return g
    g = bpy.data.node_groups.new('Grow', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface; I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); I.new_socket('Takes', in_out='INPUT', socket_type='NodeSocketFloat'); I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); nt = NT(g); i, o = nt.add('NodeGroupInput'), nt.add('NodeGroupOutput')
    def at_(n): q = nt.add('GeometryNodeInputNamedAttribute', data_type='FLOAT'); q.inputs['Name'].default_value = n; return next(x for x in q.outputs if x.enabled and x.name == 'Attribute')
    t = nt.m('DIVIDE', nt.m('SUBTRACT', nt.add('GeometryNodeInputSceneTime').outputs['Frame'], 1.), 24.); born, foot = at_('born'), at_('foot'); u = nt.m('DIVIDE', nt.m('SUBTRACT', t, born), i.outputs['Takes'], clamp=True); k = nt.m('SUBTRACT', 1., nt.m('POWER', nt.m('SUBTRACT', 1., u), 3.)); p = nt.add('GeometryNodeInputPosition').outputs[0]; s = nt.add('ShaderNodeSeparateXYZ', {0: p}).outputs; z = nt.m('ADD', nt.m('SUBTRACT', foot, 1.2), nt.m('MULTIPLY', nt.m('ADD', nt.m('SUBTRACT', s[2], foot), 1.2), k)); P = nt.add('ShaderNodeCombineXYZ', {0: s[0], 1: s[1], 2: z}).outputs[0]; sp = nt.add('GeometryNodeSetPosition', {'Geometry': i.outputs[0], 'Position': P}); de = nt.add('GeometryNodeDeleteGeometry', {'Geometry': sp.outputs[0], 'Selection': nt.m('LESS_THAN', t, born)}, domain='POINT'); nt.put(o.inputs[0], de.outputs[0]); return g
def growing(born_of, colls=('Town buildings', 'Town street things', 'Town places'), takes=.9):
    """Every building gets the moment it is put up. born_of(x, y) -> seconds, for arrays of places."""
    from scipy import ndimage as nd
    objs = [o for k in colls if k in bpy.data.collections for o in bpy.data.collections[k].all_objects if o.type == 'MESH' and len(o.data.vertices)]; pts = []
    for o in objs: v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); pts.append(v.reshape(-1, 3))
    allp = np.vstack([p for o, p in zip(objs, pts) if o.name.startswith('Buildings')]); lo = allp[:, :2].min(0) - 4; n = np.ceil((allp[:, :2].max(0) + 4 - lo) / .8).astype(int); H = np.zeros(n, bool); i = ((allp[:, :2] - lo) / .8).astype(int); H[i[:, 0], i[:, 1]] = True; lab, m = nd.label(H, np.ones((3, 3))); big = np.bincount(lab.ravel()); print('separate buildings', m); cell = 13.
    def cluster(p):
        """A terrace is one lump: it is cut into houses of a street's usual width."""
        j = np.clip(((p[:, :2] - lo) / .8).astype(int), 0, n - 1); l = lab[j[:, 0], j[:, 1]]; c = np.floor(p[:, :2] / cell).astype(int); own_ = (l == 0) | (big[l] * .64 > 260); return np.where(own_, -(c[:, 0] * 10007 + c[:, 1]) - 1, l), own_
    ids, _ = cluster(allp); u, inv = np.unique(ids, return_inverse=True); cnt = np.bincount(inv); mid = np.stack([np.bincount(inv, allp[:, k]) / cnt for k in (0, 1)], 1); foot = np.full(len(u), 1e9); np.minimum.at(foot, inv, allp[:, 2]); T_ = born_of(mid[:, 0], mid[:, 1]); look = dict(zip(u.tolist(), range(len(u))))
    from scipy.spatial import cKDTree; tr = cKDTree(mid)
    for o, p in zip(objs, pts):
        if o.name.startswith('Buildings') or o.name.startswith(('Lamp', 'Street')): d, _ = cluster(p); k = np.array([look.get(q, -1) for q in d.tolist()]); bad = k < 0; k[bad] = tr.query(p[bad, :2])[1] if bad.any() else 0; b, f = T_[k], foot[k]
        else: b = born_of(p[:, 0], p[:, 1]) + .5; f = p[:, 2]
        o.data.attributes.new('born', 'FLOAT', 'POINT').data.foreach_set('value', b.astype(np.float32)); o.data.attributes.new('foot', 'FLOAT', 'POINT').data.foreach_set('value', f.astype(np.float32)); md = o.modifiers.new('Grow', 'NODES'); md.node_group = grow_group(); getattr(md.properties.inputs, next(q for q in md.node_group.interface.items_tree if q.name == 'Takes').identifier).value = takes
        if len(o.modifiers) > 1: o.modifiers.move(len(o.modifiers) - 1, 0)
