"""Shots 25 to 31 and 37: the puzzles and what they give, in quick glimpses, and the title.

    python rooms.py all|title OUT.blend
    python rooms.py all|title - PICTURE W SPP 25@.6 ..."""
import sys
from kit import *
import shots as old, kit
_scene = old.scene
def _timed(name, n, **k): return clock(_scene(name, n, **k), name)
old.scene = _timed
def n(name): a, b = SPAN[name]; return int(math.ceil((b - a) * 24)) + 1
def glimpses():
    f = lambda s, fn, *a, **k: fn(s, n(s), *a, **k); e = {q[:2]: q for q in SPAN}; N = {k: n(v) for k, v in e.items()}
    f(e['25'], old.table, 'club', 7, [(1, (.22, 1.38, 1.0), (0, 1.08, -.55)), (N['25'], (.06, 1.34, .66), (0, 1.13, -.58))], 32, -.1)
    f(e['26'], old.table, 'river', 5, [(1, (-.8, 1.15, .95), (-.2, .85, -.05)), (N['26'], (.35, 1.05, .85), (.1, .82, -.05))], 32, .2)
    f(e['27'], old.table, 'pills', 14, [(1, (-.45, 1.12, .75), (0, .95, -.1)), (N['27'], (-.1, 1.18, .62), (0, .98, -.1))], 34, .1)
    f(e['28'], old.table, 'picture', 75, [(1, (.35, 1.75, .75), (0, .78, .02)), (N['28'], (.1, 1.7, .25), (0, .77, 0))], 34, -.35)
    s = f(e['29'], old.maze); m = N['29']; s.camera = None; camera(s, 'Maze run', [(1, (9.6, 1.5, -5.0), (2, 1.45, -5.0)), (m, (4.2, 1.5, -5.0), (-3, 1.4, -5.1))], 20, hand=1.2)
    f(e['30'], old.bloom, 'surgery', [(1, .06), (N['30'] + 4, .62)], [(1, (.05, 1.3, -3.6), (0, 1.07, -4.5)), (N['30'], (-.08, 1.33, -3.75), (0, 1.12, -4.5))], 44)
    coin(e['31'])
def coin(name):
    """A gold coin turning in the lamplight, his crowned head on one side."""
    s = stage(name, fog=0, snow=0, sky=0., exposure=.1, look='AgX - Punchy'); c = old.own(s); r = np.linspace(0, 1, 420); a = np.arange(1440) / 1440 * 6.28318; R, A = np.meshgrid(r, a, indexing='ij'); X, Y = R * np.cos(A), R * np.sin(A); face = 0 * R
    sm = lambda a_, b_, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a_) / (b_ - a_), 0, 1)); ell = lambda cx, cy, rx, ry, e=.10: sm(1 + e, 1 - e, np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2)); bump_ = lambda cx, cy, rx, ry: np.sqrt(np.clip(1 - ((X - cx) / rx) ** 2 - ((Y - cy) / ry) ** 2, 0, 1))
    head = .62 * bump_(0, -.02, .30, .42); face = np.maximum(face, head); face -= .26 * (bump_(-.12, .06, .085, .06) + bump_(.12, .06, .085, .06)) + .16 * bump_(0, -.24, .13, .045) + .10 * (bump_(-.19, -.12, .07, .14) + bump_(.19, -.12, .07, .14)); face += .20 * bump_(0, -.06, .042, .13) + .10 * bump_(0, .15, .24, .035)
    for k in range(-4, 5): px = k * .078; h = .20 + .11 * (k % 2 == 0) - .012 * k * k; w_ = .030 * np.clip(1 - (Y - .27) / h, 0, 1); face = np.maximum(face, .42 * sm(w_ + .012, w_ - .004, np.abs(X - px)) * (Y > .24) * (Y < .27 + h))
    face = np.maximum(face, .40 * sm(.055, .035, np.abs(Y - .27)) * (np.abs(X) < .34)); an = np.degrees(A) % 360; halo = sm(.022, .010, np.abs(np.hypot(X, Y - .08) - .60)) * ((an > 20) & (an < 160)) * (np.sin(np.radians(an * 9)) > -.75); face = np.maximum(face, .26 * halo)
    # letters round the edge, cut from a real font
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('L', (4096, 256)); d = ImageDraw.Draw(im); txt = 'THE  NEWENT  HORROR   *   DO  NOT  KNEEL   *   '; ft = ImageFont.truetype(old.globe.FELL, 150); L = d.textlength(txt, ft); tmp = Image.new('L', (int(L), 256)); ImageDraw.Draw(tmp).text((0, 40), txt, 255, ft); from scipy.ndimage import gaussian_filter, map_coordinates; W = gaussian_filter(np.asarray(tmp.resize((4096, 256)), float) / 255, 1.2); u = ((np.pi - A) / 6.28318 % 1) * 4095; v = (.90 - R) / .17 * 255; face = np.maximum(face, .24 * map_coordinates(W, [v, u], order=1, cval=0)); rim = .42 * sm(.925, .945, R); face = np.maximum(face, rim); bead = .30 * np.clip(1 - np.hypot((R - .912) / .010, (((A * 180 / 6.28318) % 1) - .5) / .34), 0, 1); face = np.maximum(face, bead); from village import fbm
    wear = fbm(np.stack([X.ravel() * 9, Y.ravel() * 9, 0 * X.ravel()], 1), 5, 5).reshape(X.shape); face = face * (1 - .12 * wear) + .012 * wear; k_ = .016; Z = .045 + face * .075; top = np.stack([X, Y, Z], -1).reshape(-1, 3); bot = top * [1, -1, -1]; i = np.arange(420 * 1440).reshape(420, 1440); F = np.stack([i[:-1], i[1:], np.roll(i[1:], -1, 1), np.roll(i[:-1], -1, 1)], -1).reshape(-1, 4); e0 = i[-1]; m, nt = material('Old gold'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; geo = nt.add('ShaderNodeNewGeometry').outputs['Pointiness']; g1 = nt.noise(p, 30, 6, .7); crev = nt.ss(geo, .505, .46); q = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(nt.m('MULTIPLY', crev, .85), (.90, .52, .14), (.10, .045, .018)), 'Metallic': 1., 'Roughness': nt.m('ADD', .17, nt.m('MULTIPLY', g1, .22))}); scr = nt.noise(scaled(nt, p, (4, 160, 4)), 3, 3); nt.put(q.inputs['Normal'], nt.add('ShaderNodeBump', {'Height': nt.m('ADD', nt.m('MULTIPLY', scr, .003), nt.m('MULTIPLY', g1, .004)), 'Strength': .5}).outputs[0]); output(nt, q.outputs[0])
    rot = np.array(A[0]); ed = np.stack([np.cos(rot) * (1.004 - .004 * (np.arange(1440) % 8 < 4)), np.sin(rot) * (1.004 - .004 * (np.arange(1440) % 8 < 4))], 1); ring = np.vstack([np.c_[ed, np.full(1440, .045 + .42 * .075)], np.c_[ed, np.full(1440, -.045 - .42 * .075)]]); j = np.arange(1440); Fe = np.stack([j, j + 1440, (j + 1) % 1440 + 1440, (j + 1) % 1440], 1); V_ = np.vstack([top, bot, ring]); n_ = len(top); o = surface('Gold coin', V_ * .017, np.vstack([F, F + n_, Fe + 2 * n_]), m, coll=c); o.rotation_mode = 'XYZ'; o.location = (0, 0, 1.2); key(o, 'rotation_euler', [(1, 1.05), (T(.45), 1.62), (T(.8), 1.80)], index=0); key(o, 'rotation_euler', [(1, -1.5), (T(.45), -.22), (T(.8), .10)], index=2)
    area(c, (.10, -.16, 1.32), (0, 0, 1.2), (1, .72, .38), .55, .06, 'Lamp'); area(c, (-.15, -.10, 1.24), (0, 0, 1.2), (.35, .55, 1), .35, .10, 'Cold'); area(c, (0, .12, 1.34), (0, 0, 1.2), (1, .55, .22), .8, .05, 'Rim'); area(c, (0, -.30, 1.05), (0, 0, 1.2), (1, .8, .6), .12, .25, 'Fill'); rr = np.random.default_rng(3); mt, nt = material('Dust motes'); output(nt, nt.add('ShaderNodeEmission', {0: (1, .62, .28, 1), 1: .7}).outputs[0])
    import bmesh
    for q_ in range(46): me = bpy.data.meshes.new('Mote'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=1, radius=.00016 * rr.uniform(.4, 1.3)); b.to_mesh(me); b.free(); me.materials.append(mt); w = bpy.data.objects.new('Mote', me); c.objects.link(w); w.location = (rr.uniform(-.06, .06), rr.uniform(-.06, .10), 1.2 + rr.uniform(-.035, .035)); z = w.location.z; key(w, 'location', [(1, z), (T(.8), z - rr.uniform(0, .008))], index=2, linear=True)
    wd = bpy.data.worlds.new('Dark room'); wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.010, .007, .006, 1); s.world = wd; camera(s, 'Coin', [(1, (0, 1.203, .118), (0, 1.2, 0)), (T(.8), (0, 1.201, .098), (0, 1.2, 0))], 50, fstop=8., hand=.02); s.camera.data.clip_start = .005
def title():
    """The old trailer's card, with the name in the game's own letters: Pirata One, bone white, a faint green glow."""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    e = '37 title'; s = old.title(e, n(e)); first = next(o for o in s.collection.all_objects if o.name.startswith('The Newent')); c = first.users_collection[0]; m = first.data.materials[0]; bone = [((v / 255 + .055) / 1.055) ** 2.4 for v in (0xe6, 0xdf, 0xcd)]
    em = next(q for q in m.node_tree.nodes if q.type == 'EMISSION'); em.inputs['Color'].default_value = (*bone, 1); font = os.path.join(HERE, '..', 'fonts', 'PirataOne.ttf')
    for body, size, y in (('The Newent', 1.42, 1.62), ('Horror', 2.62, .12)):
        cu = first.data.copy(); cu.body = body; cu.font = bpy.data.fonts.load(font, check_existing=True); cu.size = size; cu.extrude = .02 * size; o = first.copy(); o.data = cu; o.name = body; o.animation_data_clear(); o.location = kit.V(0, y, 0); c.objects.link(o); o['show'] = 0.; show = [(6, 0.), (48, 1.)]; key(o, '["show"]', show)
        s.view_layers[0].update(); bb = np.array(o.bound_box); x0, y0, x1, y1 = bb[:, 0].min(), bb[:, 1].min(), bb[:, 0].max(), bb[:, 1].max(); ft = ImageFont.truetype(font, 400); l, u, r, d = ft.getbbox(body); k = (r - l) / (x1 - x0); pad = int(.9 * k); im = Image.new('L', (r - l + 2 * pad, d - u + 2 * pad)); ImageDraw.Draw(im).text((pad - l, pad - u), body, 255, ft); near, far = (np.asarray(im.filter(ImageFilter.GaussianBlur(float(q * k))), 'f') / 255 for q in (.07, .24)); g = .55 * near + .75 * far; h, w = g.shape
        im = bpy.data.images.new('Glow of ' + body, w, h, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.repeat(g[::-1, :, None], 4, 2).clip(0, 1).ravel()); im.pack(); P = pad / k; gm, nt = material('Glow of ' + body); tx = nt.add('ShaderNodeTexImage', {0: nt.add('ShaderNodeTexCoord').outputs['UV']}, image=im).outputs[0]; ad = nt.add('ShaderNodeAddShader', {0: nt.add('ShaderNodeBsdfTransparent').outputs[0], 1: nt.add('ShaderNodeEmission', {'Color': (.16, .62, .34, 1), 'Strength': nt.m('MULTIPLY', nt.m('MULTIPLY', tx, .20), nt.attr('show', 'OBJECT').outputs['Fac'])}).outputs[0]}); output(nt, ad.outputs[0])
        z = -.12 if y > 1 else -.16; me = bpy.data.meshes.new('Glow'); me.from_pydata([(x0 - P, y0 - P, z), (x1 + P, y0 - P, z), (x1 + P, y1 + P, z), (x0 - P, y1 + P, z)], [], [(0, 1, 2, 3)]); me.uv_layers.new().data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(gm); q = bpy.data.objects.new('Glow of ' + body, me); q.location = o.location; q.rotation_euler = o.rotation_euler; c.objects.link(q); q['show'] = 0.; key(q, '["show"]', show)
    bpy.data.objects.remove(first)
def main():
    which, out = sys.argv[1:3]; bpy.ops.wm.read_factory_settings(use_empty=True); import addon_utils; addon_utils.enable('cycles', default_set=True); kit._no_snow_means_none(); dict(all=glimpses, title=title)[which](); print('BUILT', flush=True)
    if out == '-':
        for q in sys.argv[6:]: a, t = q.split('@'); s = next(s for s in bpy.data.scenes if s.name.startswith(a)); still(s, f'{sys.argv[3]}{a}-{t}.jpg', float(t), int(sys.argv[4]), int(sys.argv[5])); print('STILL', a, t, flush=True)
    else: save(out)
if __name__ == '__main__': main()
