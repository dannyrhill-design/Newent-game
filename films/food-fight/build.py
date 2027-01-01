"""python build.py <record folder> <out folder>: the film's Blender file from what the browser wrote down (record.cjs), and film.npz with every movement.
Two scenes: `shop`, which looks as it does in the game, and `hall`, drawn like an animated film. render.py moves everything, picture by picture."""
import sys, os, json, base64, math, numpy as np, bpy, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nodes import *
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); R = json.load(open(f'{SRC}/record.json')); G = [json.loads(l) for l in open(f'{SRC}/shapes.jsonl')]; T = R['things']
F = lambda s, d=np.float32: np.frombuffer(base64.b64decode(s), d)
up = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)   # Three.js has y up, Blender z
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.preferences.filepaths.save_version = 0
SC = {'shop': bpy.context.scene}; SC['shop'].name = 'shop'; SC['hall'] = bpy.data.scenes.new('hall')
pics = []
for i, p in enumerate(R['pictures']):
    f = f'{SRC}/maps/{i}.png'
    if not p['flip']:    # the people's big pictures: as JPEG they are a fifth of the size
        from PIL import Image; q = Image.open(f)
        if q.mode != 'RGBA' or q.getchannel('A').getextrema()[0] == 255: f = f[:-3] + 'jpg'; q.convert('RGB').save(f, quality=93, subsampling=0)
    im = bpy.data.images.load(f); im.name = f'map{i}'; im.pack(); im.filepath = ''; pics.append(im)

# ---------------------------------------------------------------- the shop's surfaces: as in the game
def flesh_colour(q):
    """The game's own raw(): colour and height."""
    big, mid, small = noise(q, 3.1), noise(q, 9), noise(q, 34); vein = lambda s, o: (1 - absv(2 * noise(q * s + o + node(q.t, 'ShaderNodeTexNoise', 1, True, Vector=q * s * 1.7, Detail=0) * .55) - 1)) ** 9
    v1, v2, fat, rot, grain = vein(3.6, 0), vein(8.5, 4), smooth(.56, .8, noise(q * 6 + 17)), smooth(.5, .78, noise(q * 2.3 + 51)), noise(q * (60, 9, 60))
    c = mix((.3, .025, .022), (.6, .13, .1), clamp(big * .6 + mid * .5)); c = mix(c, (.74, .55, .3), fat * .6); c = mix(c, (.13, .15, .06), rot * .62); c = mix(c, (.045, .03, .03), rot * smooth(.55, .8, mid) * .85); c = mix(c, (.13, .02, .09), v1 * .85); c = mix(c, (.4, .01, .02), v2 * .5)
    return c * (.68 + .3 * small + .25 * grain), .55 * big + .32 * mid + .03 * small + .015 * grain + .16 * v1 + .03 * v2
def surface(t, out, colour, rough=.5, metal=0., height=None, bump=.05, coat=0., sss=0., coat_rough=.15, normal=None, alpha=None, spec=.5, base_normal=None):
    n = t.nodes.new('ShaderNodeBsdfPrincipled'); put(t, n.inputs['Base Color'], colour); put(t, n.inputs['Roughness'], rough); put(t, n.inputs['Metallic'], metal); put(t, n.inputs['Coat Weight'], coat); n.inputs['Coat Roughness'].default_value = coat_rough; n.inputs['Specular IOR Level'].default_value = spec
    if isinstance(sss, S) or sss: put(t, n.inputs['Subsurface Weight'], sss); n.inputs['Subsurface Radius'].default_value = (1, .25, .12); n.inputs['Subsurface Scale'].default_value = .03
    if height is not None:
        flatn = base_normal
        b = t.nodes.new('ShaderNodeBump'); b.inputs['Distance'].default_value = bump; put(t, b.inputs['Height'], height); (put(t, b.inputs['Normal'], flatn) if flatn else None); t.links.new(b.outputs[0], n.inputs['Normal']); t.links.new(b.outputs[0], n.inputs['Coat Normal'])
    if normal: t.links.new(normal, n.inputs['Normal'])
    if alpha is not None: put(t, n.inputs['Alpha'], alpha)
    t.links.new(n.outputs[0], out.inputs[0]); return n
def glowing(t, out, colour): e = t.nodes.new('ShaderNodeEmission'); put(t, e.inputs[0], colour); t.links.new(e.outputs[0], out.inputs[0]); return e
MATS = {}
def shop_material(th):
    k = th['kind']; key = k if k != 'plain' else 'plain%s' % th['colour']
    if k == 'skinned': key = 'skin%s%s' % (th['who'], th['maps']['map'])
    if key in MATS: return MATS[key]
    m, t, out = material(key); MATS[key] = m; col = attr(t, 'col', v='c'); own = attr(t, 'own'); tc = scene(t, 'uTime')
    if k.startswith('batch:'):
        b = k[6:]; c = smin(col, (.92, .92, .92))
        if b == 'neon': glowing(t, out, col * 1.0)
        elif b == 'void': surface(t, out, (.004, .004, .006), .08)
        elif b == 'metal': surface(t, out, c * (.36, .35, .34), .3 + .22 * noise(own * (2, 40, 40)), .9, height=noise(own * (3, 120, 120)), bump=.0006)
        elif b == 'gloss': h = noise(own, 30, 2); surface(t, out, c * (.9 + .2 * h), .1 + .1 * noise(own, 9), coat=.5, height=h, bump=.0015)
        elif b == 'paint': h = noise(own, 70, 3); surface(t, out, c * (.93 + .1 * noise(own, 1.6, 3)) * (.96 + .08 * h), .5 + .2 * h, height=h, bump=.002)
        elif b == 'smooth': d = noise(own, 2.2, 4); surface(t, out, c * .62 * (.55 + .6 * d), .16 + .4 * d, height=noise(own, 24, 2), bump=.001)
        elif b in ('darkwood', 'wood', 'door'): g = noise(own * (3, 3, 30), 1, 4); surface(t, out, c * (.28, .17, .1) * (.5 + g), .5, height=g, bump=.003)
        else: h = noise(own, 40, 3); surface(t, out, c * {'pale': (.78, .75, .68), 'stone': (.5, .46, .4), 'red': (.3, .02, .015)}.get(b, (.6, .6, .6)) * (.85 + .3 * h), .6, height=h, bump=.002)
    elif k.startswith('flesh'): c, h = flesh_colour(own); surface(t, out, c * col, clamp(.27 + .25 * noise(own, 21) - .1, .08, 1), height=h, bump=.028, coat=.8, sss=.15, coat_rough=.2)
    elif k == 'skin':
        at, vn = attr(t, 'aAt'), attr(t, 'aVein'); X, Y = at.x, at.y; tip, live, reach, gape = (scene(t, n) for n in ('uTip', 'uLive', 'uReach', 'uGape')); q = vec(t, X, Y, 2.); d = absv(X); inside = node(t, 'ShaderNodeNewGeometry', 'Backfacing'); inside = scene(t, 'never') + inside
        cut = smooth(-.1, .06, Y - tip) * smooth(2.37, 2.23, Y); away = length(vec(t, d, smax(0., tip - Y) + smax(0., Y - 2.25), 0.)); raw_live = smooth(0., .55, (live - (away + .35 * (noise(q, 2.4) - .5))) / smax(live, .001)) * step_gt(live, .001)
        vein = smooth(1, .15, vn.x) * smooth(0, .25, reach - vn.y); m1, m2, fine = noise(q, 4), noise(q, 15), noise(q, 90)
        paint = col * (.95 + .1 * noise(q, 1.7)) * (.95 + .1 * fine); s = mix((.62, .36, .25), (.5, .2, .15), m1 * .7 + .3 * m2); s = mix(s, (.66, .5, .3), smooth(.55, .85, noise(q * 3 + 8)) * .6); s = mix(s, (.2, .2, .09), smooth(.56, .8, noise(q * 2.1 + 30)) * .6); s = mix(s, (.3, .05, .16), smooth(.5, .75, noise(q * 5 + 60)) * .45) * (.86 + .22 * fine)
        sore = cut * node(t, 'ShaderNodeMath', operation='EXPONENT', Value=-d / (.1 + .22 * gape)); s = mix(s, (.62, .03, .025), clamp(sore * 1.25)); s = mix(s, (.26, .008, .01), cut * smooth(.1, 0, d - .05 * m1) * .8); s = mix(s, mix((.16, .03, .17), (.08, .1, .05), smooth(.35, .7, m1)), vein * .78)
        run = cut * smooth(.62, .8, noise(vec(t, X * 26, Y * 1.1, 5.))) * smooth(.5, .05, d); s = mix(s, (.22, .01, .01), run); wet = raw_live * clamp(.35 + sore + run + .4 * vein); h = raw_live * (.25 * m1 + .22 * m2 + .045 * fine + .5 * vein + .3 * sore * m2) + .012 * noise(q, 160, 2)
        rc, rh = flesh_colour(vec(t, X * 1.2, Y, 1.)); flip = inside; surface(t, out, mix(mix(paint, s, raw_live), rc * 1.05, flip), mix(.72, .2 + .2 * m2, mix(wet, 1., flip)), height=mix(h, rh, flip), bump=.032, coat=mix(wet, 1., flip), sss=.08 * cut * raw_live, base_normal=node(t, 'ShaderNodeVectorTransform', 0, True, vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD', Vector=attr(t, 'nrm')) * (1 - 2 * flip))
    elif k == 'static':
        uv = attr(t, 'map'); U, V = uv.x, uv.y; bend = scene(t, 'uBend'); px, py = own.x, own.y - .5; push = bend * node(t, 'ShaderNodeMath', operation='EXPONENT', Value=(px * px + py * py) / -.42); tk = floor(tc * 24); a = (vec(t, floor(U * 230), floor(V * 190), mod(tk, 97.))); b = vec(t, floor(U * 76), floor(V * 95), mod(tk, 89.) + 300); roll = fract(V + tc * .19); bar = smooth(0, .05, roll) * smooth(.16, .08, roll)
        v = .05 + .95 * smooth(.3, .95, white(a) * .7 + white(b) * .4) + .22 * bar; c = vec(t, .72, .86, 1.06) * v * (.8 + .2 * sin(V * 1190)); c = c * (1 - .8 * smooth(.02, .3, push) * smooth(.95, .45, push)) + vec(t, .2, .34, .6) * smooth(.5, 1, push) * .5; glowing(t, out, c * 1.5 * scene(t, 'uOn'))
    elif k == 'eyes':
        o = norm(own); I = attr(t, 'iris'); a = acos(clamp(o.z, -1, 1)); ray = noise(vec(t, atan2(o.y, o.x) * 9, a * 3, I.x * 50)); vv = lambda s, off: (1 - absv(2 * noise(o * s + I * off) - 1)) ** 9; red = vv(3.3, 40) * smooth(.55, 1.3, a) + .8 * vv(7, 90) * smooth(.7, 1.6, a); c = mix((.82, .77, .66), (.72, .5, .36), smooth(.8, 2.2, a)); c = mix(c, (.5, .015, .015), clamp(red) * .85); c = mix(c, (.34, .04, .03), smooth(1.7, 2.5, a)); i = I * (.45 + 1.1 * ray) + .1 * smooth(.34, .22, a); i = i * (smooth(.54, .46, a) * .85 + .15); c = mix(i, c, smooth(.5, .55, a)); pup = .19 + .035 * sin(tc * 1.7 + I.y * 60); c = c * smooth(0, .03, a - pup); surface(t, out, c, .12, coat=1., coat_rough=.02, sss=.05)
    elif k == 'wet': surface(t, out, col, .16, coat=1., height=noise(own, 14, 2), bump=.01, sss=.15)
    elif k == 'grease': surface(t, out, (.34, .2, .05), .06, coat=1., height=noise(own, 7, 2), bump=.02, sss=.1)
    elif k == 'blade': surface(t, out, (.8, .82, .85), .16, 1.)
    elif k == 'skinned':
        def pic(w, c): n = t.nodes.new('ShaderNodeTexImage'); n.image = pics[th['maps'][w]]; n.image.colorspace_settings.name = 'sRGB' if c else 'Non-Color'; put(t, n.inputs[0], attr(t, 'map')); return n
        base = pic('map', True); alpha = S(t, base.outputs[1]) if th['alpha'] else None
        if 'normalMap' in th['maps']: nm = t.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'map'; nm.inputs[0].default_value = th['bump']; t.links.new(pic('normalMap', False).outputs[0], nm.inputs[1]); orm = S(t, pic('roughnessMap', False).outputs[0], True); surface(t, out, S(t, base.outputs[0], True), orm.y * th['rough'], orm.z * th['metal'], normal=nm.outputs[0], sss=.06)
        else: uv = attr(t, 'map'); st = noise(vec(t, uv.x * 260, uv.y * 5, 0.), 1, 2); surface(t, out, S(t, base.outputs[0], True) * (.55 + 1.1 * st) + .006 * st, .5 + .25 * st, alpha=step_gt(alpha, .35), spec=.25, height=st, bump=.002)
    else: surface(t, out, tuple(min(.9, x) for x in th['colour']), .45 if k == 'plain' else .7, height=noise(own, 40, 2), bump=.002, coat=.4)
    m.surface_render_method = 'DITHERED'; return m

# ---------------------------------------------------------------- the hall's surfaces: cel colours, in steps, with painted texture
def lines_out(t, flat=0.):
    """What the ink is drawn from: a number of its own for every thing, and which way it faces."""
    n = node(t, 'ShaderNodeVectorTransform', 0, True, vector_type='NORMAL', convert_from='WORLD', convert_to='CAMERA', Vector=node(t, 'ShaderNodeNewGeometry', 'Normal', True)); i = t.nodes.new('ShaderNodeObjectInfo'); a = t.nodes.new('ShaderNodeOutputAOV'); a.aov_name = 'ink'; put(t, a.inputs[0], vec(t, S(t, i.outputs['Random']), n.x * .5 + .5, n.y * .5 + .5))
def cel(name, mapped, coloured, painted):
    m, t, out = material(name); g = t.nodes.new('ShaderNodeNewGeometry'); P, N, E = (S(t, g.outputs[k], True) for k in ('Position', 'Normal', 'Incoming')); club, beat = scene(t, 'uClub'), scene(t, 'uBeat'); O = lambda n, v=False: attr(t, n, 'OBJECT', v); c = O('tone', True); hero = O('hero'); alpha = None
    if coloured: c = c * attr(t, 'col', v='c')
    if mapped is not None:
        uv = attr(t, 'map'); uv = vec(t, uv.x * O('ru') + O('look') * .25, uv.y * O('rv'), 0.); n = t.nodes.new('ShaderNodeTexImage'); n.image = pics[mapped]; n.extension = 'REPEAT'; put(t, n.inputs[0], uv); c = c * S(t, n.outputs[0], True); alpha = S(t, n.outputs[1])
    if painted: q = attr(t, 'own'); w = (q * .7 + P * .3); wash = noise(w, .55, 3); dab = noise(w * (1, 1, .35), 5.5, 2); c = c * (.86 + .2 * wash + .1 * smooth(.45, .55, dab)) * mix((.93, .9, 1.05), (1.05, 1.02, .95), wash)
    # the lamps that are really there, with their shadows, cut into steps
    d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (1, 1, 1, 1); s = t.nodes.new('ShaderNodeShaderToRGB'); t.links.new(d.outputs[0], s.inputs[0]); L = S(t, s.outputs[0], True); top = smax(smax(L.x, L.y), L.z); hue = L / smax(top, .001); lit = hue * (smooth(.2, .235, top) * .62 + smooth(.56, .6, top) * .38 + smax(0., top - 1.1) * .3)
    key = (.322, -.414, .828); half = dot(N, key) * .5 + .5; band = smooth(.40, .43, half) * .6 + smooth(.70, .73, half) * .4; face = dot(N, E); fres = 1 - smax(0., face)
    amb = mix(mix((.30, .22, .46), (.50, .42, .58), band), mix((.085, .06, .2), (.2, .15, .38), band), club); base = c * (amb + lit * mix(vec(t, .52, .5, .42), vec(t, 1., 1., 1.) * (.58 + .42 * hero), club))
    edge = smooth(.66, .74, fres) * hero; side = smooth(-.15, .15, node(t, 'ShaderNodeVectorTransform', 0, True, vector_type='NORMAL', convert_from='WORLD', convert_to='CAMERA', Vector=N).x); base = base + edge * (c * .5 + .12) * mix(vec(t, 1., .95, .8), mix((1., .16, .62), (.12, .75, 1.), side) * (.7 + .5 * beat), club)
    shine = O('shine') * smooth(.93, .95, dot(N, norm(E + key))); base = base + shine * mix(.9, .55, club)
    # the specks from the mirror ball
    q = norm(P - scene(t, 'uBall', True)); ph, th = atan2(-q.y, q.x) + scene(t, 'uSpin'), acos(clamp(q.z, -1, 1)); gx, gy = ph / 6.2832 * 34, th / 3.1416 * 17; ix, iy = mod(floor(gx), 34.), floor(gy); r = white(vec(t, ix, iy, 1.), True); ux, uy = fract(gx) - .5 + (r.x - .5) * .35, fract(gy) - .5 + (r.y - .5) * .35; speck = smooth(.16, .12, length(vec(t, ux * smax(.25, sin(th)), uy, 0.))) * step_gt(r.z, .35) * step_gt(dot(N, -q), 0.) * club; tint = .5 + .5 * node(t, 'ShaderNodeVectorMath', 0, True, operation='COSINE', Vector=vec(t, r.x, r.x + .33, r.x + .67) * 6.2832); base = base + speck * mix((1., 1., 1.), tint, .55) * (.25 + .75 * c) * .8
    ao = smooth(0., .55, node(t, 'ShaderNodeAmbientOcclusion', 'AO', Distance=.45)); base = base * mix((.62, .5, .78), (1., 1., 1.), ao)
    base = base + c * O('glow'); e = t.nodes.new('ShaderNodeEmission'); put(t, e.inputs[0], base); last = e.outputs[0]
    if alpha is not None: x = t.nodes.new('ShaderNodeMixShader'); put(t, x.inputs[0], step_gt(alpha, .35)); t.links.new(t.nodes.new('ShaderNodeBsdfTransparent').outputs[0], x.inputs[1]); t.links.new(last, x.inputs[2]); last = x.outputs[0]
    t.links.new(last, out.inputs[0]); lines_out(t); m.surface_render_method = 'DITHERED'; return m
def light_material(name, kind, th=None):
    """Beams, lasers, signs in the air and smoke: light added to what is behind."""
    m, t, out = material(name); O = lambda n, v=False: attr(t, n, 'OBJECT', v); club, beat, tc = scene(t, 'uClub'), scene(t, 'uBeat'), scene(t, 'uTime'); g = t.nodes.new('ShaderNodeNewGeometry'); dyn = O('dyn', True)
    if kind == 'beam': own = attr(t, 'own'); e = absv(dot(S(t, g.outputs['Normal'], True), S(t, g.outputs['Incoming'], True))) ** 1.6; dust = .6 + .8 * noise(S(t, g.outputs['Position'], True) + tc * .12, 1.1, 2); c = dyn * e * (1 + own.y) * .3 * dust * club * (.6 + .7 * beat) * smooth(1.5, 6, node(t, 'ShaderNodeCameraData', 'View Distance'))
    elif kind == 'laser': c = O('tone', True) * dyn.x * 2.4 * (.06 + .94 * smooth(3., 11., node(t, 'ShaderNodeCameraData', 'View Distance')))
    elif kind == 'smoke': c = None
    else:
        uv = attr(t, 'map'); U, V = uv.x, uv.y; n = t.nodes.new('ShaderNodeTexImage'); n.image = pics[th['map']]; put(t, n.inputs[0], uv); p = S(t, n.outputs[0], True); a, b, kk = th['inks']; w = U * .7 + V * .3; drawn = smooth(0, .03, dyn.x - w); hue = mix(a, b, .5 + .5 * sin(tc * 1.3 + U * 3 + kk * 6)); edge = smooth(0, .04, U) * smooth(0, .04, V) * smooth(0, .04, 1 - U) * smooth(0, .04, 1 - V); c = (hue * p.x * 1.9 + hue * p.z * .28) * drawn * club * (.75 + .6 * beat) * edge + smooth(.05, 0, absv(w - dyn.x)) * p.x * 4 * club * vec(t, 1., 1., 1.)
    tr = t.nodes.new('ShaderNodeBsdfTransparent'); e = t.nodes.new('ShaderNodeEmission')
    if c is None: put(t, e.inputs[0], (.8, .78, .95)); x = t.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .28; t.links.new(tr.outputs[0], x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2])
    else: put(t, e.inputs[0], c); x = t.nodes.new('ShaderNodeAddShader'); t.links.new(tr.outputs[0], x.inputs[0]); t.links.new(e.outputs[0], x.inputs[1])
    t.links.new(x.outputs[0], out.inputs[0]); m.surface_render_method = 'BLENDED'; return m
def hall_material(th, g):
    k = th['kind']
    if k == 'light': key = ('sign%d%s' % (th['map'], th['inks'][2]), 'sign') if th.get('inks') else ('laser', 'laser') if th['colour'] != [1, 1, 1] else ('beam', 'beam')
    elif k == 'smoke': key = ('smoke', 'smoke')
    else: key = ('cel', th['map'] if k == 'map' else None, bool(g['col']) and k != 'map', not th['who'] and not th.get('small'))
    if key not in MATS: MATS[key] = light_material(key[0], key[1], th) if k in ('light', 'smoke') else cel('cel%s%s%s' % key[1:], *key[1:])
    return MATS[key]

# ---------------------------------------------------------------- shapes
MESH = {}
def mesh(i, mat, many=None, own=True, fixed=False):
    """A shape, or `many` copies of it in one: matrices [n, 3, 4] and colours."""
    key = (i, mat.name, many is not None and id(many))
    if key in MESH: return MESH[key]
    g = G[i]; P = F(g['pos']).reshape(-1, 3); I = (F(g['idx'], np.uint32) if g['idx'] else np.arange(len(P), dtype=np.uint32)).reshape(-1, 3).astype(np.int64); N = F(g['nor']).reshape(-1, 3) if g['nor'] else None; extra = {}; n = len(P); k = 1; O = P
    good = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); I = I[good]; C = F(g['col']).reshape(-1, 3) if g.get('col') else None; U = F(g['uv']).reshape(-1, 2) if g.get('uv') else None
    if g.get('joint'): U = np.c_[U[:, 0], 1 - U[:, 1]]   # pictures of the people are the other way up
    if many is not None:
        M, tint = many; k = len(M); P = np.einsum('nij,vj->nvi', M[:, :, :3], P).reshape(-1, 3) + np.repeat(M[:, :, 3], n, 0); O = np.tile(O, (k, 1)); I = (I[None] + np.arange(k)[:, None, None] * n).reshape(-1, 3)
        if N is not None: N = np.einsum('nij,vj->nvi', M[:, :, :3], N).reshape(-1, 3); N /= np.maximum(1e-9, np.linalg.norm(N, axis=1, keepdims=True))
        if U is not None: U = np.tile(U, (k, 1))
        if C is not None: C = np.tile(C, (k, 1))
        if tint is not None: t_ = np.repeat(tint, n, 0); C = t_ if C is None else C * t_
        if g.get('aIris'): extra['iris'] = np.repeat(F(g['aIris']).reshape(-1, 3), n, 0)
    me = bpy.data.meshes.new(f'g{i}'); me.vertices.add(len(P)); me.vertices.foreach_set('co', up(P).ravel().astype(np.float32)); me.loops.add(I.size); me.loops.foreach_set('vertex_index', I.ravel().astype(np.int32)); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start', np.arange(0, I.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(I), bool))
    def put_(name, kind, v): a = me.attributes.new(name, kind, 'POINT'); a.data.foreach_set('color' if kind == 'FLOAT_COLOR' else 'vector', v.ravel().astype(np.float32))
    if C is not None: put_('col', 'FLOAT_COLOR', np.c_[C, np.ones(len(C))])
    if own: put_('own', 'FLOAT_VECTOR', O)
    if g.get('aAt'): put_('nrm', 'FLOAT_VECTOR', up(N))
    for q in ('aAt', 'aVein'):
        if g.get(q): a = F(g[q]).reshape(-1, 2); put_(q, 'FLOAT_VECTOR', np.c_[a, np.zeros(len(a))])
    for q, a in extra.items(): put_(q, 'FLOAT_VECTOR', a)
    if U is not None: l = me.uv_layers.new(name='map'); l.data.foreach_set('uv', U[I.ravel()].ravel().astype(np.float32))
    if N is not None and not fixed: me.normals_split_custom_set_from_vertices(up(N).astype(np.float32))
    me.materials.append(mat); MESH[key] = me; return me
things, MANY = [], {}
for i, th in enumerate(T):
    g = G[th['geo']]; m = (shop_material(th) if th['set'] == 'shop' else hall_material(th, g)); many = None
    if th['inst']: q = R['instances'][str(i)]; e = F(q['m']).reshape(-1, 4, 4)[:th['inst']]; many = MANY[i] = (e.transpose(0, 2, 1)[:, :3, :], F(q['c']).reshape(-1, 3) if q['c'] else None)
    bends = th.get('deform') or th['kind'] == 'skinned' or th['kind'].startswith('flesh') or (many and th['set'] == 'shop'); me = mesh(th['geo'], m, many, own=th['set'] == 'shop' or not th['who'] or th['kind'] == 'light', fixed=bends)
    o = bpy.data.objects.new(f't{i}', me); SC[th['set']].collection.objects.link(o); o.rotation_mode = 'QUATERNION'; things.append(o)
    if bends and me.users > 1: o.data = me.copy()
    if th['kind'] in ('light', 'smoke', 'static'): o.visible_shadow = False
    if th['set'] == 'hall':
        o['tone'] = [float(x) for x in th['colour']]; o['glow'] = float(th['glow']); o['shine'] = float(th['shine']); o['look'] = 0.; o['hero'] = 1. if th['who'] else .3 if th.get('guest') else 0.; rp = th.get('repeat', [1, 1]); o['ru'], o['rv'] = float(rp[0]), float(rp[1]); o['dyn'] = [0., 0., 0.]
    if th['set'] == 'hall' and not th['who'] and max(o.dimensions) > 9: o.visible_shadow = False   # the house itself: the light comes in as if there were no roof
    if th['kind'] == 'skinned': w = o.modifiers.new('weld', 'WELD'); w.merge_threshold = .0002
    if th['set'] == 'shop' and th['inst'] and th['kind'] in ('flesh:1', 'wet') and th['inst'] < 60: w = o.modifiers.new('weld', 'WELD'); w.merge_threshold = .0003; w = o.modifiers.new('round', 'SUBSURF'); w.levels = w.render_levels = 2   # what falls out comes close to the camera

# ---------------------------------------------------------------- lamps, cameras, what lies over the picture
def lamp(sc, name, kind, **k): l = bpy.data.lights.new(name, kind); o = bpy.data.objects.new(name, l); SC[sc].collection.objects.link(o); [setattr(l, q, v) for q, v in k.items()]; return o
for i, q in enumerate(R['lamps']):
    o = lamp('shop', f'lamp{i}', 'POINT', color=q['c'], energy=max(0, q['power']) * 4 * math.pi, shadow_soft_size=.05 if not q['way'] else .16); o.location = (q['x'], -q['z'], q['y']); o.data.use_custom_distance = True; o.data.cutoff_distance = q['reach'] * 1.6
face = lamp('shop', 'face', 'AREA', color=(1, .93, .84), energy=5., size=.5); face.data.shape = 'DISK'; face.location = (-.55, 4.2, 1.95); face.rotation_mode = 'QUATERNION'
k = lamp('shop', 'key', 'SPOT', color=(1, .95, .86), energy=2.6 * 4 * math.pi * 1.6, spot_size=2.5, spot_blend=.7, shadow_soft_size=.35); k.location = (.8, 2.5, 2.9); k.rotation_euler = (math.radians(-31), 0, 0)
sun = lamp('hall', 'sun', 'SUN', energy=math.pi, angle=.02); sun.rotation_mode = 'QUATERNION'; sun.rotation_quaternion = mathutils.Vector((.322, -.414, .828)).to_track_quat('Z', 'Y')
for i in range(4): o = lamp('hall', f'spot{i}', 'SPOT', energy=4000, spot_size=2 * math.acos(.967), spot_blend=.12, shadow_soft_size=.04); o.rotation_mode = 'QUATERNION'
for n, sc in SC.items():
    c = bpy.data.cameras.new(n); o = bpy.data.objects.new(f'camera-{n}', c); sc.collection.objects.link(o); sc.camera = o; c.sensor_fit = 'VERTICAL'; c.clip_start = .03; c.clip_end = 120; o.rotation_mode = 'QUATERNION'; w = bpy.data.worlds.new(n); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (1, .95, .88, 1) if n == 'shop' else (0, 0, 0, 1); b.inputs[1].default_value = .09 if n == 'shop' else 0
    for q, v in dict(uTime=0., uTip=9., uLive=0., uReach=-1., uGape=0., uOn=0., uBend=0., uClub=0., uBeat=0., uSpin=0., uBall=[0., 0., 7.6], rush=0., focus=0., flash=0., fade=0., snow=0., tick=0., wide=16 / 9, never=0., rushwarm=[1., .98, 1.]).items(): sc[q] = v
    # a pane just in front of the lens: speed lines, static, a flash, darkness
    m, t, out = material(f'pane-{n}'); uv = attr(t, 'map'); px, py = (uv.x - .5) * scene(t, 'wide'), uv.y - .5; tk, rush = scene(t, 'tick'), scene(t, 'rush'); a = atan2(py, px) * 29; idn = floor(a); rr = length(vec(t, px, py, 0.)) / scene(t, 'wide'); h1 = white(vec(t, idn, tk * 7, 3.)); h2 = white(vec(t, idn, tk, 9.)); thin = 1 - smooth(.04, .5, absv(fract(a) - .5) / (.35 + .65 * h1)); li = smooth(0, .07, rr - (.66 - .36 * h1 * rush)) * step_gt(.62, h2) * thin * rush * .9
    sn = scene(t, 'snow'); st = white(vec(t, floor(uv.x * scene(t, 'wide') * 200), floor(uv.y * 200), floor(scene(t, 'uTime') * 24))); flash, fade = scene(t, 'flash'), scene(t, 'fade'); c = mix(scene(t, 'rushwarm', True), vec(t, .55, .66, .8) * st * 1.3, sn); c = mix(c, (1., 1., 1.), flash); al = 1 - (1 - li) * (1 - sn) * (1 - flash); al2 = 1 - (1 - al) * (1 - fade); e = t.nodes.new('ShaderNodeEmission'); put(t, e.inputs[0], c * (1 - fade)); x = t.nodes.new('ShaderNodeMixShader'); put(t, x.inputs[0], al2); t.links.new(t.nodes.new('ShaderNodeBsdfTransparent').outputs[0], x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], out.inputs[0]); m.surface_render_method = 'BLENDED'
    me = bpy.data.meshes.new('pane'); me.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); l = me.uv_layers.new(name='map'); [setattr(l.data[j], 'uv', q) for j, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; me.materials.append(m); p = bpy.data.objects.new(f'pane-{n}', me); sc.collection.objects.link(p); p.parent = o; p.location = (0, 0, -.05); p.visible_shadow = False
# the names, as they slam in
font = bpy.data.fonts.load('/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf')
def flat(name, colour, strength=1.):
    m, t, out = material(name); glowing(t, out, tuple(x * strength for x in colour)); a = t.nodes.new('ShaderNodeOutputAOV'); a.aov_name = 'ink'; a.inputs[0].default_value = (.5, .5, .5, 1); return m
white_, ink_ = flat('card-white', (1, 1, 1), 1.05), flat('card-ink', (.012, .006, .022))
def card(key, words, hue):
    root = bpy.data.objects.new(f'card-{key}', None); SC['hall'].collection.objects.link(root); root.parent = SC['hall'].camera; root.location = (0, 0, -1)
    cu = bpy.data.curves.new(key, 'FONT'); cu.body = words; cu.font = font; cu.size = .17; cu.space_character = .96; cu.align_y = 'CENTER'; tmp = bpy.data.objects.new('tmp', cu); SC['hall'].collection.objects.link(tmp); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    with bpy.context.temp_override(scene=SC['hall'], view_layer=SC['hall'].view_layers[0]): SC['hall'].view_layers[0].update(); dg = SC['hall'].view_layers[0].depsgraph; me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp); xs = [v.co.x for v in me.vertices]; w = max(xs)
    def part(m_, at, mat, s=1): o = bpy.data.objects.new(f'{key}-{mat.name}', m_); SC['hall'].collection.objects.link(o); o.parent = root; o.location = at; o.scale = (s, s, 1); o.data.materials.clear(); o.data.materials.append(mat); o.visible_shadow = False; return o
    part(me, (0, 0, 0), white_); part(me.copy(), (.011, -.013, -.004), ink_)
    for (x0, x1, y0, y1, sk, z, mat) in ((-3, w + .12, -.115, .115, .06, -.012, flat(f'bar-{key}', hue)), (-3, w + .2, -.135, .1, .06, -.016, ink_), (-3, w + .28, .125, .137, .0, -.01, white_)):
        b = bpy.data.meshes.new('bar'); b.from_pydata([(x0, y0, 0), (x1, y0, 0), (x1 + sk, y1, 0), (x0, y1, 0)], [], [(0, 1, 2, 3)]); part(b, (0, 0, z), mat)
    root['wide'] = w
for k_, w_, h_ in (('horse', 'BAD HORSE', (.32, .03, .75)), ('lips', 'LIVER LIPS', (.0, .5, .3)), ('event', 'THE EVENT', (.9, .32, .0)), ('blob', 'BLOBBER', (.9, .03, .35)), ('lord', 'THE FORSAKEN', (.55, .0, .02)), ('dj', 'DJ T-REX', (.0, .42, .12))): card(k_, w_, h_)

# ---------------------------------------------------------------- how each is rendered, and the ink
for n, sc in SC.items():
    r = sc.render; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.fps = 2560, 1440, R['FRAMES'] and 30; r.film_transparent = False; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 15; r.use_persistent_data = True; r.use_compositing = True; r.dither_intensity = 1; sc.frame_start, sc.frame_end = 0, R['FRAMES'] - 1
    e = sc.eevee; e.taa_render_samples = 32 if n == 'shop' else 24; e.use_raytracing = n == 'shop'; e.use_fast_gi = n == 'shop'; e.use_shadows = True; e.shadow_ray_count = 1; e.shadow_step_count = 4; e.fast_gi_distance = 2.; e.shadow_pool_size = '1024'; e.clamp_surface_indirect = 4.; e.clamp_surface_direct = 12.
    sc.view_settings.view_transform = 'AgX' if n == 'shop' else 'Standard'; sc.view_settings.look = 'AgX - Medium High Contrast' if n == 'shop' else 'None'; vl = sc.view_layers[0]
    t = bpy.data.node_groups.new(f'finish-{n}', 'CompositorNodeTree'); t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); sc.compositing_node_group = t; out = t.nodes.new('NodeGroupOutput'); rl = t.nodes.new('CompositorNodeRLayers'); rl.scene = sc; C = lambda kind, **k: node(t, kind, 0, True, **k)
    if n == 'hall':
        vl.use_pass_z = True; a = vl.aovs.add(); a.name = 'ink'; a.type = 'COLOR'; vl.update(); img = S(t, rl.outputs['Image'], True); ink = S(t, rl.outputs['ink'], True); z = S(t, rl.outputs['Depth'])
        so = node(t, 'CompositorNodeFilter', 0, True, Image=ink, Type='Sobel'); near = smooth(26, 5, z); inv = node(t, 'CompositorNodeFilter', 0, True, Image=1 / smax(z, .05), Type='Laplace').x * z; e_ = smax(smax(smooth(.05, .3, so.x), smooth(.95, 1.9, smax(so.y, so.z)) * near), smooth(.05, .16, absv(inv)) * near); e_ = e_ * (.35 + .65 * near); dark = img * (.16, .1, .2) + (.006, .002, .012); pic = mix(img, dark, e_ * .94)
    else: pic = S(t, rl.outputs['Image'], True)
    g = t.nodes.new('CompositorNodeGlare'); put(t, g.inputs['Image'], pic); g.inputs['Type'].default_value = 'Bloom'; g.inputs['Quality'].default_value = 'High' if n == 'shop' else 'Medium'; g.inputs['Threshold'].default_value = 1.1 if n == 'shop' else .92; g.inputs['Strength'].default_value = .28 if n == 'shop' else .5; g.inputs['Size'].default_value = .55; g.inputs['Maximum'].default_value = 8; pic = S(t, g.outputs[0], True); g.name = 'bloom'
    if n == 'hall':   # the soft light that hangs over an animated film: a blurred copy laid over by screen
        b = t.nodes.new('CompositorNodeBlur'); put(t, b.inputs['Image'], pic); b.inputs['Size'].default_value = (38, 38) if len(b.inputs['Size'].default_value) == 2 else (38, 38, 0); b.name = 'soft'; pic = pic + S(t, b.outputs[0], True) * .13 * smax(1 - pic, 0.) * (1.0, .92, 1.08); m_ = dot(pic, (.3, .59, .11)); pic = smax(mix(vec(t, m_, m_, m_), pic, 1.16), 0.); pic = pic * (.74 + .34 * smooth(0., .62, m_))
    ic = t.nodes.new('CompositorNodeImageCoordinates'); t.links.new(rl.outputs['Image'], ic.inputs[0]); q = S(t, ic.outputs['Normalized'], True) - .5; r2 = q.x * q.x + q.y * q.y; pic = pic * (1 - r2 * (.55 if n == 'shop' else .38)); iv = t.nodes.new('ShaderNodeMath'); iv.name = 'negative'; iv.operation = 'ADD'; iv.inputs[0].default_value = 0; iv.inputs[1].default_value = 0; neg = S(t, iv.outputs[0]); grey = dot(pic, (.3, .59, .11)); pic = mix(pic, (1 - smooth(.02, .3, grey)) * vec(t, 1., .06, .05), neg); t.links.new(pic.k, out.inputs[0])

# ---------------------------------------------------------------- every movement, small
P = [json.loads(l) for l in open(f'{SRC}/moves.jsonl')]; out = {}
for s in ('shop', 'hall'):
    st = [p for p in P if p['set'] == s]; ids = [i for i, th in enumerate(T) if th['set'] == s]; A = np.stack([F(p['mat']).reshape(-1, 12) for p in st]); V = np.stack([F(p['state'], np.uint8).reshape(-1, 2) for p in st]); moving = np.abs(A - A[:1]).max((0, 2)) > 1e-5; out[f'{s}_first'] = next(i for i, p in enumerate(P) if p['set'] == s); out[f'{s}_ids'] = np.array(ids); out[f'{s}_still'] = A[0]; out[f'{s}_moving'] = np.flatnonzero(moving); out[f'{s}_mat'] = A[:, moving].astype(np.float32); out[f'{s}_state'] = V; print(s, len(st), 'steps', len(ids), 'things', moving.sum(), 'moving')
    for k in ('wall',): out[f'{s}_wall'] = np.array([p['wall'] + [p['tv'], p['bend']] for p in st], np.float32)
    out[f'{s}_club'] = np.array([[p['club'], p['beat'], p['spin'], *p['ball']] for p in st], np.float32); out[f'{s}_lamps'] = np.array([p['lamps'] for p in st], np.float32); out[f'{s}_spots'] = np.array([np.r_[np.ravel(p['from']), np.ravel(p['aim']), np.ravel(p['hue'])] for p in st], np.float32)
    dy = sorted({q[0] for p in st for q in p['dyn']}); D = np.full((len(st), len(dy), 3), np.nan, np.float32)
    for j, p in enumerate(st):
        for q in p['dyn']: D[j, dy.index(q[0]), :len(q) - 1] = q[1:]
    out[f'{s}_dyn_ids'] = np.array(dy); out[f'{s}_dyn'] = D
    if s == 'shop':
        for kind in ('inst', 'bent'):
            for i in sorted({q[0] for p in st for q in p[kind]}):
                X = {j: F(q[1], np.float32 if kind == 'inst' else np.int16) for j, p in enumerate(st) for q in p[kind] if q[0] == i}; js = sorted(X); a = np.stack([X[j] for j in js]); 
                if kind == 'inst': a = a.reshape(len(js), -1, 4, 4).transpose(0, 1, 3, 2)[:, :, :3, :]
                else: d = a.astype(np.int32); d[1:] -= a[:-1]; assert np.abs(d).max() < 32768 * 2; a = d.astype(np.int16)   # the change from step to step packs smaller
                out[f'{kind}_{i}'] = a; out[f'{kind}_{i}_at'] = np.array(js)
        for w in ('server', 'you'): out[f'bones_{w}'] = np.stack([F(p['skins'][w][0]) for p in st]); out[f'morphs_{w}'] = np.array([p['skins'][w][1] for p in st], np.float32)
for i, th in enumerate(T):
    if th['inst'] and th['set'] == 'shop': out[f'base_{i}'] = F(G[th['geo']]['pos']).reshape(-1, 3)
    if th['kind'].startswith('flesh') or th['kind'] in ('eyes',): out[f'base_{i}'] = F(G[th['geo']]['pos']).reshape(-1, 3); out[f'nor_{i}'] = F(G[th['geo']]['nor']).reshape(-1, 3)
    if th['kind'] == 'skinned':
        g = G[th['geo']]; out[f'base_{i}'] = F(g['pos']).reshape(-1, 3); out[f'joint_{i}'] = F(g['joint']).reshape(-1, 4).astype(np.uint8); out[f'weight_{i}'] = F(g['weight']).reshape(-1, 4); out[f'bind_{i}'] = F(g['bind']).reshape(4, 4).T
        for j, q in enumerate(g['morphs']): a = F(q).reshape(-1, 3); w = np.flatnonzero(np.abs(a).max(1) > 1e-6); out[f'morph_{i}_{j}_at'] = w.astype(np.int32); out[f'morph_{i}_{j}'] = a[w]
info = dict(things=[{k: th.get(k) for k in ('set', 'kind', 'who', 'inst', 'deform')} for th in T], camera=R['camera'], AT=R['AT'], FRAMES=R['FRAMES'], STEP=R['STEP'])
np.savez_compressed(f'{OUT}/food-fight-entrance.npz', info=np.array(json.dumps(info)), **out)
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'{OUT}/food-fight-entrance.blend'), compress=True); print({f: round(os.path.getsize(f'{OUT}/{f}') / 1e6, 1) for f in os.listdir(OUT)}, 'MB')
