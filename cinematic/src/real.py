"""Buildings that hold up beside a photograph: scanned materials (Poly Haven, CC0), and every tile, timber, brick reveal and pane a thing of its own.

    python real.py OUT.png [WIDTH SAMPLES]        a test still: the Market House's corner by day

$SCANS holds the scans, NAME_{diff,nor_gl,rough,disp}.jpg at 4K, and sky.hdr."""
import os, sys, math, bpy, numpy as np
from mathutils import Vector, noise
SCANS = os.environ.get('SCANS', '/home/user/w/scan'); R = np.random.default_rng(1668)
def img(n, k, data=True):
    i = bpy.data.images.load(f'{SCANS}/{n}_{k}.jpg', check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
class M_:
    """A scanned material. box: metres one picture covers, laid from three sides; None uses the mesh's own uv."""
    def __init__(s, name, scan, box=None, bump=.01, rough=(0., 1.), disp=0.):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.nt = s.m.node_tree; s.b = next(n for n in s.nt.nodes if n.type == 'BSDF_PRINCIPLED'); s.out = next(n for n in s.nt.nodes if n.type == 'OUTPUT_MATERIAL')
        tc = s.add('ShaderNodeTexCoord'); s.pos = s.add('ShaderNodeNewGeometry').outputs['Position']; s.co = tc.outputs['UV']
        if box: s.co = s.add('ShaderNodeMapping', {0: tc.outputs['Object'], 'Scale': (1 / box,) * 3}).outputs[0]
        def tex(k, data=True): n = s.add('ShaderNodeTexImage', {0: s.co}); n.image = img(scan, k, data); n.projection, n.projection_blend = ('BOX', .15) if box else ('FLAT', 0); return n.outputs[0]
        s.col = tex('diff', False); h = s.h = tex('disp'); s.nt.links.new(s.ma('ADD', rough[0], s.ma('MULTIPLY', tex('rough'), rough[1])), s.b.inputs['Roughness'])
        n = s.add('ShaderNodeBump', {'Height': h, 'Distance': bump, 'Strength': 1.}); s.nt.links.new(n.outputs[0], s.b.inputs['Normal'])
        if disp: d = s.add('ShaderNodeDisplacement', {'Height': h, 'Midlevel': .5, 'Scale': disp}); s.nt.links.new(d.outputs[0], s.out.inputs['Displacement']); s.m.displacement_method = 'BOTH'
        s.colour(s.col)
    def add(s, t, i={}, **k):
        n = s.nt.nodes.new(t)
        for a, v in k.items(): setattr(n, a, v)
        for a, v in i.items(): s.put(n.inputs[a], v)
        return n
    def put(s, i, v):
        if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, i)
        else: i.default_value = v
    def ma(s, op, a, b=0.): return s.add('ShaderNodeMath', {0: a, 1: b}, operation=op).outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.add('ShaderNodeMix', data_type='RGBA', blend_type=mode); c = lambda v: (*v, 1) if isinstance(v, tuple) and len(v) == 3 else v; s.put(n.inputs[0], f); s.put(n.inputs[6], c(a)); s.put(n.inputs[7], c(b)); return n.outputs[2]
    def noise(s, scale, detail=6, stretch=(1, 1, 1)): return s.add('ShaderNodeTexNoise', {'Vector': s.add('ShaderNodeMapping', {0: s.pos, 'Scale': stretch}).outputs[0], 'Scale': scale, 'Detail': detail, 'Roughness': .65}).outputs[0]
    def ramp(s, v, a, b): return s.add('ShaderNodeMapRange', {0: v, 1: a, 2: b}, interpolation_type='SMOOTHSTEP').outputs[0]
    def dirt(s, d=.12): return s.ma('SUBTRACT', 1., s.add('ShaderNodeAmbientOcclusion', {'Distance': d}, samples=6).outputs['AO'])
    def rnd(s): a = s.add('ShaderNodeAttribute'); a.attribute_name = 'rnd'; return a.outputs['Fac']
    def hsv(s, c, h=.5, sat=1., v=1.): return s.add('ShaderNodeHueSaturation', {'Color': c, 'Hue': h, 'Saturation': sat, 'Value': v}).outputs[0]
    def colour(s, c): s.put(s.b.inputs['Base Color'], c); return s
class Bag:
    """Gathers loose pieces into one mesh, each with its own uv and chance number."""
    def __init__(s): s.v, s.f, s.uv, s.r, s.n = [], [], [], [], 0
    def add(s, v, f, uv):
        v = np.asarray(v, float); s.v.append(v); s.f += [[i + s.n for i in q] for q in f]; s.uv += [p for q in uv for p in q]; s.r.append(np.full(len(v), R.random())); s.n += len(v)
    def make(s, name, mat, smooth=False, bevel=0.):
        me = bpy.data.meshes.new(name); me.from_pydata(np.vstack(s.v).tolist(), [], s.f); u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', np.asarray(s.uv, np.float32).ravel()); me.attributes.new('rnd', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(s.r).astype(np.float32)); me.materials.append(mat.m if isinstance(mat, M_) else mat); me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method = bevel, 2, 'ANGLE'
        return o
BOARDS = [(0.8928, 0.9529), (0.8156, 0.8768), (0.7385, 0.7996), (0.6613, 0.7225), (0.5842, 0.6453), (0.508, 0.5682), (0.4318, 0.492), (0.3547, 0.4158), (0.2775, 0.3387), (0.2014, 0.2615), (0.1232, 0.1854), (0.0451, 0.1072)]   # where one plank ends and the next begins in the scanned timber
def boards(): return BOARDS
def beam(bag, a, b, w, d, side=(0, -1, 0), wob=.008, curve=0.):
    """A hewn timber from a to b: chamfered, never quite straight, the grain along it. side: which way its face looks."""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); L = (b - a).length; n = Vector(side); n = (n - t * n.dot(t)).normalized(); s = t.cross(n); k = max(2, int(L / .12)); c = .012 + .010 * R.random(); W, D = w / 2, d / 2; ring = [(-W + c, D), (W - c, D), (W, D - c), (W, -D + c), (W - c, -D), (-W + c, -D), (-W, -D + c), (-W, D - c)]; V, off = [], R.random() * 50
    for i in range(k + 1):
        x = i / k; p = a + t * (L * x) + n * (curve * math.sin(math.pi * x))
        for j, (q, e) in enumerate(ring): o = noise.noise(Vector((L * x * 1.3 + off, j // 2 * .8, 0))) * wob + noise.noise(Vector((L * x * 9 + off, j * 3.1, 5))) * wob * .35; V.append(p + s * (q + math.copysign(o, q)) + n * (e + math.copysign(o, e)))
    F, U, u0, B = [], [], R.random(), [boards()[R.integers(len(boards()))] for _ in range(4)]
    for i in range(k):
        for j in range(8):
            q = (j + 1) % 8; F.append([i * 8 + j, i * 8 + q, i * 8 + 8 + q, i * 8 + 8 + j]); v0, v1 = B[j // 2]; ch = j % 2; x0, x1 = u0 + L * i / k / 2., u0 + L * (i + 1) / k / 2.; lo, hi = (v0, v1) if not ch else (v1 - .004, v1); U.append([(x0, lo), (x0, hi), (x1, hi), (x1, lo)])
    for e, r in ((0, range(7, -1, -1)), (k, range(8))): F.append([e * 8 + j for j in r]); v0, v1 = B[0]; U.append([(u0 + (ring[j][0]) / 4, (v0 + v1) / 2 + ring[j][1] / 12) for j in r])
    bag.add(V, F, U)
def slab(bag, o, ux, uy, w, h, t, nx=1, ny=1, bulge=0., tile=1., uv0=None):
    """A slab with its face at o + ux*w + uy*h; bulge swells it. uv in metres over `tile`."""
    o, ux, uy = Vector(o), Vector(ux), Vector(uy); n = ux.cross(uy); V, F, U = [], [], []; u0, v0 = uv0 if uv0 is not None else R.random(2) * 9; g = lambda i, j: i * (ny + 1) + j; q = lambda i, j: (u0 + w * i / nx / tile, v0 + h * j / ny / tile)
    for i in range(nx + 1):
        for j in range(ny + 1): x, y = i / nx, j / ny; V.append(o + ux * (w * x) + uy * (h * y) + n * (bulge * (math.sin(math.pi * x) * math.sin(math.pi * y)) ** .5 + (bulge * .5 * noise.noise(Vector((x * w * 4 + u0, y * h * 4, v0))) if bulge else 0)))
    for i in range(nx):
        for j in range(ny): F.append([g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]); U.append([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)])
    if t:
        e = [g(0, 0), g(nx, 0), g(nx, ny), g(0, ny)]; m = len(V); V += [V[i] - n * t for i in e]
        for i in range(4): p = (i + 1) % 4; F.append([e[i], m + i, m + p, e[p]]); U.append([(u0, v0), (u0, v0 + .02), (u0 + .1, v0 + .02), (u0 + .1, v0)])
    bag.add(V, F, U)
def roof(bag, o, along, up, length, slope, tw=.165, gauge=.100, tl=.265):
    """Hand-made plain clay tiles, each a little crooked, a few slipped, laid to break joint over battens that sag."""
    along, up = Vector(along), Vector(up).normalized(); n = along.cross(up); th = .013
    for r in range(int(slope / gauge) + 1):
        for c in range(int(length / tw) + 2):
            x = (c - (r % 2) * .5) * tw; w = tw - .004 - .003 * R.random()
            if x < -.09 or x > length - tw * .45: continue
            sag = -.030 * math.sin(math.pi * x / length) - .012 * noise.noise(Vector((x * .8, r * .12, 3))); p = Vector(o) + along * (x + R.normal(0, .0015)) + up * (r * gauge - .02 + R.normal(0, .003) - (.03 if R.random() < .006 else 0)) + n * (.018 + sag + abs(R.normal(0, .0025))); a = R.normal(0, .010); ux = (along + up * a + n * R.normal(0, .010)).normalized(); uy = (up - along * a - n * (.10 + R.normal(0, .006))).normalized(); cam = .004 + .004 * R.random(); N = ux.cross(uy); V, F, U = [], [], []; u0, v0 = R.integers(16) / 16 + .012, R.integers(8) / 8.2 + .02
            for i in range(5):
                q = i / 4; z = cam * (1 - (2 * q - 1) ** 2)
                for y, h in ((0, 0), (tl, 0), (tl, -th), (0, -th)): V.append(p + ux * (w * q) + uy * y + N * (z + h))
            for i in range(4):
                for j in range(4): k = (j + 1) % 4; F.append([i * 4 + j, i * 4 + 4 + j, i * 4 + 4 + k, i * 4 + k]); q0, q1 = u0 + .045 * i / 4, u0 + .045 * (i + 1) / 4; U.append([(q0, v0), (q1, v0), (q1, v0 + .085), (q0, v0 + .085)] if j == 0 else [(q0, v0), (q1, v0), (q1, v0 + .008), (q0, v0 + .008)])
            F += [[0, 1, 2, 3], [19, 18, 17, 16]]; U += [[(u0, v0), (u0, v0 + .08), (u0 + .004, v0 + .08), (u0 + .004, v0)]] * 2; bag.add(V, F, U)
def lattice(lead, glass, o, ux, uy, w, h, a=.115, b=.155):
    """A leaded light: diamond panes, each at its own slight angle, so that the sky breaks up in them."""
    o, ux, uy = Vector(o), Vector(ux), Vector(uy); n = ux.cross(uy); T = lambda x, y, z=0.: o + ux * x + uy * y + n * z
    for i in range(-1, int(w / a) + 2):
        for j in range(-1, int(h / b) * 2 + 3):
            cx, cy = (i + (j % 2) * .5) * a, j * b / 2; P = [(cx, cy - b / 2), (cx + a / 2, cy), (cx, cy + b / 2), (cx - a / 2, cy)]
            for f, lim in ((lambda p: p[0], w), (lambda p: p[1], h)): P = _clip(_clip(P, f, 0, 1), f, lim, -1)
            if len(P) < 3: continue
            tx, ty = R.normal(0, .018, 2); glass.add([T(x, y, (x - cx) * tx + (y - cy) * ty) for x, y in P], [list(range(len(P)))], [[(x, y) for x, y in P]])
    def bar(p, q, r=.0045): d = (q - p).normalized(); s = d.cross(n) * r; m = n * r * .8; lead.add([p - s, p + m, p + s, p - m, q - s, q + m, q + s, q - m], [[i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i] for i in range(4)], [[(0, 0)] * 4] * 4)
    for sg in (1, -1):
        for k in range(-40, 60):
            c = (k + .5) * b; S = []; m = sg * b / a
            for x in (0, w): y = m * x + c; S += [(x, y)] if 0 <= y <= h else []
            for y in (0, h): x = (y - c) / m; S += [(x, y)] if 0 < x < w else []
            if len(S) >= 2 and abs(S[0][0] - S[1][0]) > .004: bar(T(*S[0]), T(*S[1]))
def _clip(P, f, lim, sg):
    o = []
    for p, q in zip(P, P[1:] + P[:1]):
        a, b = sg * (f(p) - lim), sg * (f(q) - lim)
        if a >= 0: o.append(p)
        if a * b < 0: k = a / (a - b); o.append((p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k))
    return o
def materials():
    m = {}; o = M_('oak', 'weathered_brown_planks', bump=.004, rough=(.12, .95)); c = o.mix(o.ma('MULTIPLY', o.rnd(), .5), o.hsv(o.col, sat=.62, v=.62), o.hsv(o.col, sat=.35, v=.85)); m['oak'] = o.colour(o.mix(o.ramp(o.dirt(.10), .25, .9), c, o.hsv(c, v=.25)))
    p = M_('limewash', 'worn_mossy_plasterwall', box=1.9, bump=.006, rough=(.35, .6)); g = p.hsv(p.col, sat=.35, v=1.); wash = p.mix(.62, p.mix(1., (.80, .74, .62), p.hsv(p.col, sat=.25, v=2.1), 'MULTIPLY'), (.74, .69, .59)); wash = p.mix(p.ma('MULTIPLY', p.ramp(p.noise(1.1, 8, (2.6, 2.6, .35)), .50, .74), .45), wash, (.34, .30, .22)); m['lime'] = p.colour(p.mix(p.ma('MULTIPLY', p.ramp(p.dirt(.09), .12, .75), .85), wash, (.16, .135, .10)))
    t = M_('tile', 'clay_roof_tiles_03', bump=.003, rough=(.25, .75)); c = t.mix(t.ramp(t.rnd(), 0., 1.), t.hsv(t.col, sat=.72, v=.55), t.hsv(t.col, .492, .85, 1.05)); c = t.mix(t.ma('MULTIPLY', t.ramp(t.noise(1.3), .5, .72), .7), c, t.hsv(c, sat=.35, v=.5)); c = t.mix(t.ma('MULTIPLY', t.ramp(t.noise(26., 4), .60, .68), .75), c, (.42, .42, .33)); m['tile'] = t.colour(t.mix(t.ma('MULTIPLY', t.ramp(t.noise(3.2, 9), .56, .66), .8), c, (.075, .085, .022)))
    b = M_('brick', 'red_bricks_04', box=2.4, bump=.010, rough=(.2, .8)); c = b.hsv(b.col, .505, .74, .95); m['brick'] = b.colour(b.mix(b.ma('MULTIPLY', b.ramp(b.noise(.9, 8, (2.2, 2.2, .3)), .50, .72), .5), c, b.hsv(c, sat=.4, v=.35)))
    s = M_('stone', 'worn_mossy_plasterwall', box=1.1, bump=.016, rough=(.3, .7)); m['stone'] = s.colour(s.mix(.35, s.hsv(s.col, sat=.8, v=.8), (.36, .31, .23)))
    k = M_('setts', 'cobblestone_floor_04', box=None, bump=.004, rough=(.02, .95), disp=.045); wet = k.ma('MULTIPLY', k.ramp(k.noise(.55, 4), .50, .62), k.ramp(k.h, .62, .30)); c = k.hsv(k.col, sat=.75, v=.82); k.colour(k.mix(wet, c, k.hsv(c, v=.42))); r = k.b.inputs['Roughness']; k.put(r, k.mix(wet, r.links[0].from_socket, (.05, .05, .05))); m['setts'] = k
    def plain(n, c, rough, **q):
        x = bpy.data.materials.new(n); x.use_nodes = True; b = next(i for i in x.node_tree.nodes if i.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough
        for a, v in q.items(): b.inputs[a.replace('_', ' ')].default_value = v
        m[n] = x; return x, b
    plain('lead', (.10, .105, .11), .42, Metallic=.8); plain('dark', (.006, .005, .004), .9); plain('sash', (.62, .60, .54), .32); x, b = plain('glass', (.93, .97, .94), .015, IOR=1.5, Transmission_Weight=1.); nt = x.node_tree; ns = nt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 5.; tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], ns.inputs[0]); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = .0035; nt.links.new(ns.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); return m
FL, EA, RI = 3.2, 5.75, 3.35                   # the Market House's own floor, eaves and rise, from map/src/build/marketHouse.js
def market_house(m, L=9.57, W=6.8):
    """The upper hall on its posts: long side towards -y, gable towards +x, the corner between them at (0, 0)."""
    oak, lime, lead, glass, tile, stone, dark = (Bag() for _ in range(7)); X = [-.2, -3.25, -6.4, -L + .2]; Y = [.2, W / 2, W - .2]
    for x in X:
        for y in Y:
            slab(stone, (x - .29, y - .29, .42), (1, 0, 0), (0, 1, 0), .58, .58, .5, 4, 4, .004); beam(oak, (x, y, .42), (x, y, FL - .5), .32, .32, wob=.014); beam(oak, (x - .33, y, FL - .60), (x + .33, y, FL - .60), .30, .2)
            for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if not (-L < x + sx < 0 and 0 < y + sy < W): continue
                q = lambda t: (x + sx * (.1 + .95 * (1 - math.cos(t * math.pi / 2))), y + sy * (.1 + .95 * (1 - math.cos(t * math.pi / 2))), FL - .5 - .95 * (1 - math.sin(t * math.pi / 2)))
                for i in range(6): beam(oak, q(i / 6), q((i + 1.12) / 6), .15, .17, (sy, sx, 0) if sx or sy else (0, -1, 0), .004)
    for y in Y: beam(oak, (-L - .1, y, FL - .36), (.15, y, FL - .36), .34, .32, wob=.012)
    for x in np.arange(-L + .3, -.05, .42): beam(oak, (x, -.16, FL - .13), (x, W + .1, FL - .13), .13, .17)
    for i in range(29): beam(oak, (-L, .1 + i * .235, FL - .02), (0, .1 + i * .235, FL - .02), .226, .04, (0, 0, 1), .002)
    def wall(at, ux, length, top, wins):
        """Close studding: sill, rail, plate, studs, limewashed panels between, leaded windows where wins has them."""
        ux = Vector(ux); at = Vector(at); n = ux.cross(Vector((0, 0, 1))); P = lambda x, z, d=0.: at + ux * x + Vector((0, 0, z)) + n * d; beam(oak, P(-.1, FL + .13, .02), P(length + .1, FL + .13, .02), .26, .26, n, .010); beam(oak, P(-.08, top - .10, .02), P(length + .08, top - .10, .02), .22, .24, n, .010); N = int(round(length / .52)); xs = [length * i / N for i in range(N + 1)]; mid = FL + .26 + (top - FL - .46) * .44
        for i, x in enumerate(xs): x = min(max(x, .09), length - .09); beam(oak, P(x, FL + .24), P(x + R.normal(0, .008), top - .2), .24 if i in (0, N) else .165 + .03 * R.random(), .17, n, .010)
        for i, (a, b) in enumerate(zip(xs, xs[1:])):
            w = b - a
            if i in wins:
                beam(oak, P(a + .05, mid - .02, .01), P(b - .05, mid - .02, .01), .13, .20, n, .005); slab(lime, P(a, FL + .2, .045), ux, (0, 0, 1), w, mid - FL - .24, 0, 8, 8, .010); lattice(lead, glass, P(a + .06, mid + .04, .025), ux, (0, 0, 1), w - .12, top - mid - .22); slab(dark, P(a, mid, -.5), ux, (0, 0, 1), w, top - mid, 0)
            else: beam(oak, P(a + .06, mid, -.005), P(b - .06, mid, -.005), .14, .16, n, .006); slab(lime, P(a, FL + .2, .045), ux, (0, 0, 1), w, mid - FL - .2, 0, 8, 10, .012); slab(lime, P(a, mid, .045), ux, (0, 0, 1), w, top - mid - .15, 0, 8, 10, .012)
    wall((-L, .08, 0), (1, 0, 0), L, EA, {3, 4, 5, 11, 12, 13}); wall((-.08, 0, 0), (0, 1, 0), W, EA, {5, 6, 7}); wall((-L + .08, W, 0), (0, -1, 0), W, EA, {5, 6, 7}); wall((0, W - .08, 0), (-1, 0, 0), L, EA, {4, 5, 10, 11}); c = W / 2; RD = EA + RI; g = lambda y: RD - abs(y - c) / c * RI # the gable
    for X in (lambda x: x, lambda x: -L - x): # both gables
        for sg in (-1, 1): beam(oak, (X(.30), c + sg * (c + .30), EA - .30), (X(.30), c, RD + .06), .07, .30, (1, 0, 0), .006); beam(oak, (X(-.02), c + sg * (c + .0), EA - .02), (X(-.02), c, RD - .05), .20, .2, (1, 0, 0), .008); beam(oak, (X(-.02), c + sg * 1.9, EA), (X(-.02), c + sg * .75, RD - 1.02), .17, .16, (1, 0, 0), curve=0)
        beam(oak, (X(-.02), c, EA), (X(-.02), c, RD - .1), .22, .18, (1, 0, 0)); beam(oak, (X(-.01), c - 1.72, EA + 1.62), (X(-.01), c + 1.72, EA + 1.62), .2, .18, (1, 0, 0))
        for y in np.arange(.5, W - .3, .48):
            if abs(y - c) > .2: beam(oak, (X(-.03), y, EA), (X(-.03), y, g(y) - .1), .13, .14, (1, 0, 0))
    n = 24; V = [(-.045, .0, EA - .1), (-.045, W, EA - .1), (-.045, c, RD - .06)]; lime.add(V, [[0, 1, 2]], [[(0, 0), (1, 0), (.5, 1)]]); lime.add([(-L - v[0], v[1], v[2]) for v in V], [[0, 2, 1]], [[(0, 0), (.5, 1), (1, 0)]]); s = math.hypot(RI, c); u = Vector((0, c, RI)).normalized()
    for sg in (1, -1): along, up = (1, 0, 0), (0, sg * u.y, u.z); o = Vector((-L - .35 if sg > 0 else .35, c - sg * c, EA)) - Vector(up) * .42; roof(tile, o, (sg, 0, 0), up, L + .7, s + .44)
    for i in range(int((L + .7) / .32)): # the ridge
        x = -L - .35 + i * .32; V, F, U = [], [], []; u0 = R.random()
        for k in range(9): a = math.pi * (k / 8 * .8 + .1); V += [(x + e, c + .13 * math.cos(a), RD + .02 + .11 * math.sin(a) + R.normal(0, .001) + (.012 if e > .3 else 0)) for e in (0, .325)]
        for k in range(8): F.append([k * 2, k * 2 + 1, k * 2 + 3, k * 2 + 2]); U.append([(u0, k / 90), (u0 + .05, k / 90), (u0 + .05, k / 90 + .01), (u0, k / 90 + .01)])
        tile.add(V, F, U)
    for x in np.arange(-L - .1, .2, .42): beam(oak, Vector((x, 0, EA)) - Vector((0, u.y, u.z)) * .40 - Vector((0, -u.z, u.y)) * .10, Vector((x, 0, EA)) + Vector((0, u.y, u.z)) * .3 - Vector((0, -u.z, u.y)) * .10, .10, .12)
    for a, b, n_ in (((-L, 0), (0, 0), (0, -1, 0)), ((0, 0), (0, W), (1, 0, 0)), ((0, W), (-L, W), (0, 1, 0)), ((-L, W), (-L, 0), (-1, 0, 0))): beam(oak, (*a, FL - .10), (*b, FL - .10), .24, .26, n_, .008) # joists' ends, under the sills
    oak.make('MH oak', m['oak']); lime.make('MH infill', m['lime'], True); lead.make('MH lead', m['lead']); glass.make('MH glass', m['glass']); tile.make('MH tiles', m['tile'], True); stone.make('MH stone', m['stone'], bevel=.02); dark.make('MH dark', m['dark'])
def brick_house(m, at, ux, width, height, cols, rows, door=1):
    """A Georgian front: brick with its reveals, rubbed lintels, stone sills, sashes with real glazing bars, a tiled roof above a cornice."""
    at, ux = Vector(at), Vector(ux); up = Vector((0, 0, 1)); n = ux.cross(up); br, st, sa, gl, dk, tl = (Bag() for _ in range(6)); P = lambda x, z, d=0.: at + ux * x + up * z + n * d; ww, sp = 1.0, width / cols; fh = height / rows; op = []
    for r in range(rows):
        for c in range(cols): x = sp * (c + .5) - ww / 2; op.append((x, r * fh + (.95 if r < 2 else .8), ww, 1.75 if r < rows - 1 or rows < 3 else 1.3))
    xs = sorted({0., width, *[q for o in op for q in (o[0], o[0] + o[2])]}); zs = sorted({0., height, *[q for o in op for q in (o[1], o[1] + o[3])]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            if not any(o[0] < (a + b) / 2 < o[0] + o[2] and o[1] < (c + d) / 2 < o[1] + o[3] for o in op): slab(br, P(a, c), ux, up, b - a, d - c, 0)
    for x, z, w, h in op:
        slab(br, P(x, z, 0), -n, up, .13, h, 0); slab(br, P(x + w, z, -.13), n, up, .13, h, 0); slab(br, P(x, z + h, -.13), ux, n, w, .13, 0); slab(st, P(x - .08, z - .09, .06), ux, up, w + .16, .09, .2); slab(st, P(x - .10, z + h, .006), ux, up, w + .20, .24, .02); slab(dk, P(x, z, -.7), ux, up, w, h, 0); g = .13
        bar = lambda x0, z0, w0, h0, d0: slab(sa, P(x0, z0, -d0), ux, up, w0, h0, .035)
        for k, (z0, h0, d0) in enumerate(((z, h / 2 + .02, .11), (z + h / 2 - .02, h / 2 + .02, .075))):
            bar(x, z0, .055, h0, d0); bar(x + w - .055, z0, .055, h0, d0); bar(x, z0, w, .06, d0); bar(x, z0 + h0 - .045, w, .045, d0)
            for i in (1, 2): bar(x + w * i / 3 - .009, z0, .018, h0, d0 + .004)
            bar(x, z0 + h0 / 2, w, .018, d0 + .004)
            for i in range(3):
                for j in range(2): slab(gl, P(x + w * i / 3 + .01, z0 + h0 * j / 2, -d0 - .02), (ux + n * R.normal(0, .010)).normalized(), (up + n * R.normal(0, .010)).normalized(), w / 3 - .02, h0 / 2, 0)
    for k, (z, h, d) in enumerate(((height - .30, .10, .06), (height - .20, .08, .13), (height - .12, .14, .22))): slab(st, P(-.02, z, d), ux, up, width + .04, h, d + .1)
    slab(br, P(width, 0, 0), -n, up, 7, height, 0); slab(br, P(0, 0, -7), n, up, 7, height, 0); u = (up * .82 - n * .57).normalized(); roof(tl, P(0, height, .18), ux, u, width, 4.2)
    br.make('brick front', m['brick']); st.make('dressings', m['stone'], bevel=.006); sa.make('sashes', m['sash'], bevel=.003); gl.make('panes', m['glass']); dk.make('rooms', m['dark']); tl.make('house tiles', m['tile'], True)
def ground(m, x0=-16, x1=16, y0=-10, y1=22, near=(1.5, -4), r=9):
    """Setts that stand up from their joints, fine near the camera."""
    def grid(a, b, c, d, st, z=0.):
        nx, ny = int((b - a) / st), int((d - c) / st); X, Y = np.meshgrid(np.linspace(a, b, nx + 1), np.linspace(c, d, ny + 1), indexing='ij'); Z = .035 * np.sin(X * .7 + 1) * np.cos(Y * .55) + z; me = bpy.data.meshes.new('ground'); i = np.arange((nx + 1) * (ny + 1)).reshape(nx + 1, ny + 1); F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); me.vertices.add(X.size); me.vertices.foreach_set('co', np.stack([X, Y, Z], -1).astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F)) * 4); u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', (np.stack([X, Y], -1).reshape(-1, 2)[F.ravel()] / 2.1).astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.update(); me.validate(); me.materials.append(m['setts'].m); o = bpy.data.objects.new('ground', me); bpy.context.scene.collection.objects.link(o)
    c, d = near; grid(c - r / 2, c + r / 2, d - r / 2, d + r / 2, .009); 
    for q in ((x0, c - r / 2, y0, y1), (c + r / 2, x1, y0, y1), (c - r / 2, c + r / 2, d + r / 2, y1)): grid(*q, .03)
def still(out, width=1600, samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; w = s.world = bpy.data.worlds.new('sky'); w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{SCANS}/sky.hdr'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = math.radians(float(os.environ.get('SUN', 200))); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], next(n for n in nt.nodes if n.type == 'BACKGROUND').inputs[0])
    m = materials(); market_house(m); [brick_house(m, (x, y, 0), (1, 0, 0), w, h, c, r) for x, y, w, h, c, r in ((-34, 16, 11, 7.6, 4, 2), (-22.9, 15.6, 8, 8.8, 3, 3), (-14.8, 15.9, 9, 7.2, 4, 2), (-5.7, 15.5, 9.6, 8.6, 4, 3), (4.0, 15.2, 8, 7.0, 3, 2), (12.1, 15.6, 11, 9, 4, 3))]; ground(m, -36, 24)
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; c.lens = 27; o.location = (4.9, -7.4, 1.62); o.rotation_euler = (Vector((-1.0, 1.4, 3.35)) - o.location).to_track_quat('-Z', 'Y').to_euler(); c.dof.use_dof, c.dof.focus_distance, c.dof.aperture_fstop = True, 8., 5.6
    s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.adaptive_threshold = .02; s.render.resolution_x, s.render.resolution_y = width, width * 9 // 16; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = float(os.environ.get('EXP', 0)); s.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__': still(os.path.abspath(sys.argv[1]), *map(int, sys.argv[2:4]))
