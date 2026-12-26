"""Cameras, light and weather for a scene."""
from nlib import *
MOON = Vector((-0.30, -0.80, 0.52)).normalized()
def scene(name, frames, fog=.012, fog_colour=(.030, .042, .062), fog_low=-3., snow=.45, moon=.55, sky=1., exposure=1.6, look='AgX - Medium High Contrast', world=None):
    s = bpy.data.scenes.get(name) or bpy.data.scenes.new(name); s.frame_start = 1; s.frame_end = frames; s.render.fps = 24; r = s.render; r.resolution_x, r.resolution_y = 3840, 2160; r.engine = 'CYCLES'; r.film_transparent = False
    s['fog'] = fog; s['fog_colour'] = list(fog_colour); s['fog_low'] = float(fog_low); s['snow'] = snow; s['sky'] = float(sky); s['rim'] = 0.; s['room'] = 0.; s['haze'] = 0.; s['moon'] = list(MOON); s['time'] = 0.; key(s, '["time"]', [(1, 0.), (frames, frames / 24)], linear=True)
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = look; s.view_settings.exposure = exposure; s.world = world or night(); return s
def leave_out(s, name):
    """Takes one of the town's collections out of this scene."""
    s.view_layers[0].update(); find = lambda l: l if l.name == name else next((x for x in map(find, l.children) if x), None); find(s.view_layers[0].layer_collection).exclude = True
def key(o, path, pts, linear=False, index=-1):
    """Keyframes: [(frame, value)]."""
    for f, v in pts:
        if index >= 0: getattr(o, path)[index] = v
        elif path.startswith('['): o[path[2:-2]] = v
        else: setattr(o, path, v)
        o.keyframe_insert(path, frame=f, index=index)
    for c in curves(o):
        if c.data_path.endswith(path) and (index < 0 or c.array_index == index):
            for k in c.keyframe_points: k.interpolation = 'LINEAR' if linear else 'BEZIER'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
def curves(o):
    o = o.id_data; a = o.animation_data and o.animation_data.action
    if not a: return []
    return [c for l in a.layers for st in l.strips for b in st.channelbags if b.slot == o.animation_data.action_slot for c in b.fcurves]
V = lambda x, y, z: Vector((x, -z, y))  # from the game's (x, height, z)
def camera(s, name, pts, lens=28, fstop=None, focus=None, hand=.0, ease=False):
    """pts: [(frame, eye, target[, lens])] in the game's coordinates (x, up, z). Smooth through all of them."""
    cd = bpy.data.cameras.new(name); cam = bpy.data.objects.new(name, cd); s.collection.objects.link(cam); s.camera = cam; cd.clip_end = 1500; cd.clip_start = .03; cd.sensor_width = 36; cd.lens = lens
    # worked out for every frame, so the path and the look are as smooth as each other
    F = [p[0] for p in pts]; ey = np.array([V(*p[1]) for p in pts]); tg = np.array([V(*p[2]) for p in pts]); ln = np.array([[p[3] if len(p) > 3 else lens] for p in pts]); n = s.frame_end; fr = np.arange(1, n + 1); D = hermite(F, np.c_[ey, tg, ln], fr, ease)
    if hand: # a little breathing in the hand
        t = fr / 24; w = lambda a: np.sin(t * 1.1 + a) * .5 + np.sin(t * 2.3 + a * 2.1) * .3 + np.sin(t * .53 + a * 3.3) * .6; D[:, :3] += np.c_[w(1), w(2), w(3)] * hand * .05; D[:, 3:6] += np.c_[w(4), w(5), w(6)] * hand * .06
    cam.rotation_mode = 'QUATERNION'; prev = None; Q = []
    for d in D:
        q = (Vector(d[3:6]) - Vector(d[:3])).to_track_quat('-Z', 'Y')
        if prev is not None and q.dot(prev) < 0: q = -q
        prev = q; Q.append(tuple(q))
    bake(cam, fr, {'location': D[:, :3], 'rotation_quaternion': np.array(Q)})
    if np.ptp(D[:, 6]) > .01: bake(cd, fr, {'lens': D[:, 6:7]})
    if fstop:
        cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
        fd = np.linalg.norm(D[:, 3:6] - D[:, :3], axis=1) if focus is None else np.interp(fr, [f for f, _ in focus], [v for _, v in focus]); bake(cd.dof, fr, {'focus_distance': fd[:, None]}, owner=cd, prefix='dof.')
    return cam
def hermite(F, D, fr, ease=False):
    F = np.array(F, float); D = np.array(D, float)
    if len(F) == 1: return np.repeat(D, len(fr), 0)
    n = len(F); M = np.zeros_like(D)
    for i in range(1, n - 1): h0, h1 = F[i] - F[i - 1], F[i + 1] - F[i]; M[i] = ((D[i] - D[i - 1]) / h0 * h1 + (D[i + 1] - D[i]) / h1 * h0) / (h0 + h1)
    if not ease: M[0] = 1.5 * (D[1] - D[0]) / (F[1] - F[0]) - M[1] / 2 if n > 2 else (D[1] - D[0]) / (F[1] - F[0]); M[-1] = 1.5 * (D[-1] - D[-2]) / (F[-1] - F[-2]) - M[-2] / 2 if n > 2 else M[0]
    o = []
    for f in fr:
        f = min(max(f, F[0]), F[-1]); i = min(n - 2, max(0, np.searchsorted(F, f, 'right') - 1)); h = F[i + 1] - F[i]; t = (f - F[i]) / h; o.append((2 * t**3 - 3 * t**2 + 1) * D[i] + (t**3 - 2 * t**2 + t) * h * M[i] + (-2 * t**3 + 3 * t**2) * D[i + 1] + (t**3 - t**2) * h * M[i + 1])
    return np.array(o)
def bake(o, fr, chans, owner=None, prefix=''):
    """A key on every frame, written straight into the curves."""
    ow = owner or o; ow.animation_data_create(); ad = ow.animation_data
    if not ad.action: ad.action = bpy.data.actions.new(ow.name)
    a = ad.action; L = a.layers[0] if a.layers else a.layers.new('Layer'); st = L.strips[0] if L.strips else L.strips.new(type='KEYFRAME'); sl = ad.action_slot or (a.slots[0] if a.slots else a.slots.new(ow.id_type, ow.name)); ad.action_slot = sl; b = st.channelbag(sl, ensure=True)
    for p, vals in chans.items():
        for i in range(vals.shape[1]):
            c = b.fcurves.new(prefix + p, index=i if vals.shape[1] > 1 else 0); c.keyframe_points.add(len(fr)); c.keyframe_points.foreach_set('co', np.c_[fr, vals[:, i]].astype(np.float32).ravel()); c.keyframe_points.foreach_set('interpolation', [1] * len(fr)); c.update()
def night():
    w = bpy.data.worlds.get('Night')
    if w: return w
    w = bpy.data.worlds.new('Night'); w.use_nodes = True; nt = NT(w.node_tree); nt.n.clear(); d = nt.add('ShaderNodeTexCoord').outputs['Generated']; z = nt.add('ShaderNodeSeparateXYZ', {0: d}).outputs[2]; up = nt.m('MAXIMUM', z, 0)
    c = nt.mix(nt.m('POWER', up, .45), (.020, .028, .045), (.003, .005, .012)); dot = nt.add('ShaderNodeVectorMath', {0: d, 1: tuple(MOON)}, operation='DOT_PRODUCT'); nt.put(dot.inputs[1], nt.attr('moon', 'VIEW_LAYER').outputs['Vector']); dot = dot.outputs[1]; m = nt.m('MAXIMUM', dot, 0)
    st = nt.add('ShaderNodeTexVoronoi', {0: d}); st.inputs['Scale'].default_value = 130; c = nt.mix(1, c, nt.add('ShaderNodeCombineColor', {i: nt.m('MULTIPLY', nt.ss(st.outputs[0], .07, .02), nt.ss(z, .05, .4, 0, .22)) for i in range(3)}).outputs[0], 'ADD')
    q = nt.add('ShaderNodeVectorMath', {0: d, 1: nt.add('ShaderNodeCombineXYZ', {i: nt.m('DIVIDE', 1, nt.m('ADD', up, .18)) for i in range(3)}).outputs[0]}, operation='MULTIPLY').outputs[0]; q = nt.add('ShaderNodeVectorMath', {0: q, 1: nt.add('ShaderNodeCombineXYZ', {0: nt.m('MULTIPLY', nt.attr('time', 'VIEW_LAYER').outputs['Fac'], .02)}).outputs[0]}).outputs[0]
    f = nt.noise(q, 1.2, 6, .55); cl = nt.m('MULTIPLY', nt.ss(f, .42, .68), nt.ss(z, -.02, .12)); disc = nt.ss(dot, .99984, .99987); mare = nt.noise(d, 45, 5, .6); glow = nt.m('ADD', nt.m('MULTIPLY', nt.m('POWER', m, 260), .55), nt.m('MULTIPLY', nt.m('POWER', m, 28), .05))
    moon = nt.mix(1, nt.add('ShaderNodeCombineColor', {i: nt.m('MULTIPLY', nt.m('MULTIPLY', disc, nt.m('ADD', .35, mare)), v) for i, v in enumerate((7, 6.7, 6))}).outputs[0], nt.add('ShaderNodeCombineColor', {i: nt.m('MULTIPLY', glow, v) for i, v in enumerate((.55, .6, .68))}).outputs[0], 'ADD'); c = nt.mix(1, c, moon, 'ADD')
    lit = nt.add('ShaderNodeCombineColor', {i: nt.m('ADD', a, nt.m('MULTIPLY', nt.m('ADD', nt.m('MULTIPLY', nt.m('POWER', m, 60), .8), nt.m('MULTIPLY', nt.m('POWER', m, 9), .08)), b)) for i, (a, b) in enumerate(((.010, .45), (.014, .52), (.022, .62)))}).outputs[0]; c = nt.mix(nt.m('MULTIPLY', cl, .9), c, lit)
    # what the camera sees is the sky above; what lights the town is a plain, dim blue
    lp = nt.add('ShaderNodeLightPath').outputs['Is Camera Ray']; near = nt.ss(z, .22, -.02); seen = nt.mix(nt.m('MULTIPLY', near, .8), c, nt.attr('fog_colour', 'VIEW_LAYER').outputs['Color']); seen = nt.mix(nt.attr('room', 'VIEW_LAYER').outputs['Fac'], seen, (.0022, .0018, .0020)); A = nt.add('ShaderNodeBackground', {0: seen, 1: 1.}); B = nt.add('ShaderNodeBackground', {0: (.075, .10, .16, 1), 1: nt.m('MULTIPLY', nt.attr('sky', 'VIEW_LAYER').outputs['Fac'], .55)}); mx = nt.add('ShaderNodeMixShader', {0: lp, 1: B.outputs[0], 2: A.outputs[0]}); nt.put(nt.add('ShaderNodeOutputWorld').inputs[0], mx.outputs[0]); return w
def moonlight(s, k=1.6, d=MOON, colour=(.60, .74, 1), size=.02, name='Moonlight'):
    l = bpy.data.lights.new(name, 'SUN'); l.energy = k; l.color = colour; l.angle = size; o = bpy.data.objects.new(name, l); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(o); return o
def lamp(c, at, colour, candela, radius=.06, name='Lamp', reach=None):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = candela * 39.5; l.color = [min(1, v / max(colour)) for v in colour]; l.shadow_soft_size = radius; o = bpy.data.objects.new(name, l); o.location = at; c.objects.link(o)
    if reach: l.use_custom_distance = True; l.cutoff_distance = reach
    return o
def spot(c, at, to, colour, candela, angle, blend=.6, radius=.08, name='Spot'):
    l = bpy.data.lights.new(name, 'SPOT'); l.energy = candela * 39.5; l.color = [min(1, v / max(colour)) for v in colour]; l.spot_size = angle * 2; l.spot_blend = blend; l.shadow_soft_size = radius; o = bpy.data.objects.new(name, l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); c.objects.link(o); return o
def draft(s, path, w=640, spp=8, frame=None):
    r = s.render; r.resolution_x, r.resolution_y = w, w * 9 // 16; r.resolution_percentage = 100; c = s.cycles; c.samples = spp; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transparent_max_bounces = 48; c.use_adaptive_sampling = False; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 2; c.sample_clamp_direct = 20; r.filepath = path; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 93
    a, b = s.frame_start, s.frame_end; f = frame or s.frame_current; s.frame_start = s.frame_end = f; r.filepath = path + '~'; bpy.ops.render.render(animation=True, scene=s.name); s.frame_start, s.frame_end = a, b; os.replace(f'{path}~{f:04d}.jpg', path)
