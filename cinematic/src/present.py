"""Shots 10 to 24, and 33 to 35: the town grows, thrives, and is taken; and one who walks it still.

    python present.py lapse|sun|fall|night|dome  OUT.blend
    python present.py lapse|sun|fall|night|dome  -  PICTURE W SPP  10@3.5 ..."""
import sys
from newent import *
import village, weather, globe, shots as old
from ancient import torch, facing
def cam(s, pts, lens=28, **k): return camera(s, s.name, [(T(t), e, a, *r) for t, e, a, *r in pts], lens, **k)
def yaw(x, z, tx, tz): return math.atan2(tx - x, tz - z)

# ---------------------------------------------------------------- a thousand years in twelve seconds
def lapse():
    build([(3, -2), (30, 10)], fill=False); r = R0(3)
    church = np.array([91., 118.])
    def born(x, y):
        """Church, market, then street by street outwards."""
        x, y = np.asarray(x, float), np.asarray(y, float); d = np.hypot(x - 10, y - 25); dc = np.hypot(x - church[0], y - church[1]); t = 2.6 + 5.6 * np.clip(d / 210, 0, 1) ** .85 + .9 * np.random.default_rng(1).normal(0, .5, len(x)); t = np.where(dc < 24, 1.3 + .02 * dc, t); return np.clip(np.where(np.hypot(x, y) < 9, 2.2, t), 1.2, 9.6)
    growing(born); s = town_scene('10 the town grows', 0., 0., 0., .00035, lights=False); s.view_settings.look = 'AgX - Punchy'; key(s, '["paved"]', [(T(1.5), 0.), (T(8.5), 1.)]); w, l = day_sky(s, (.45, -.62, .55), 5.0, .55, .45); c = own(s); n = s.frame_end
    gx, gz = np.meshgrid(np.arange(-150, 190, 1.), np.arange(-260, 110, 1.)); i = np.arange(gx.size).reshape(gx.shape); mud, nt = material('Under the kerbs'); q = nt.add('ShaderNodeBsdfDiffuse', {0: (.075, .070, .035, 1)}); output(nt, q.outputs[0]); surface('Under the kerbs', np.stack([gx.ravel(), -gz.ravel(), G(gx.ravel(), gz.ravel()) - .14], 1), np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), mud, coll=c)
    f = np.arange(1, n + 1); t = (f - 1) / 24
    # the sun goes round and round, and the clouds stream over
    az = -.9 + 2.05 * 6.2832 * ease_(t / 12.2); el = np.radians(38 + 9 * np.sin(az)); D = np.stack([np.cos(az) * np.cos(el), np.sin(az) * np.cos(el), np.sin(el)], 1); l.rotation_mode = 'QUATERNION'; Q = []; pv = None
    for d in D:
        q = Vector(d).to_track_quat('Z', 'Y')
        if pv is not None and q.dot(pv) < 0: q = -q
        pv = q; Q.append(tuple(q))
    bake(l, f, {'rotation_quaternion': np.array(Q)})
    for nd_ in w.node_tree.nodes:
        if nd_.type == 'VALUE':
            for cu in curves_of(w.node_tree): cu.keyframe_points[-1].co.y *= 26
    # what stood there first
    H = [hut(f'Old hut {i}', 100 + 20 * i, *q, straws=24000) for i, q in enumerate(((4.6, 7.4, 1.75, 4.3), (4.2, 6.2, 1.6, 4.0)))]
    for i, (x, z, a) in enumerate(((-6, 8, .4), (10, 12, 2.2), (22, 2, 3.), (16, -14, 4.4), (-4, -16, 5.5), (-18, -4, 1.2), (30, 18, 2.7), (4, 28, .2), (-14, 24, 1.), (36, -8, 4.), (44, 8, 3.4), (-30, 10, 1.5), (26, 34, 2.4), (52, -24, 4.9), (-24, -22, .8))):
        gy = G(x, z); e = group_of(f'Old house {i}', H[i % 2], c, (x, -z, gy), a, 1.); t0 = 1.6 + .16 * i + r.uniform(0, .5); key(e, 'location', [(T(t0), gy), (T(t0 + .7), gy - 5.2)], index=2)
    leafage(bpy_set(), c, (20, 0), 200, 120, 2)
    cam(s, [(0, (-20, 24, 58), (12, 4, -4)), (4.0, (4, 33, 74), (22, 3, -14)), (8.4, (46, 62, 104), (38, 0, -42)), (12.2, (74, 112, 150), (50, 0, -78))], 27)
_S = {}
def bpy_set(): return _S['S']
def ease_(x): x = np.clip(x, 0, 1); return x + .08 * np.sin(2 * np.pi * x) / (2 * np.pi)
_build = build
def build(*a, **k): _S['S'] = _build(*a, **k); return _S['S']

# ---------------------------------------------------------------- the good years
def bell_tower():
    """St Mary's bell, swinging full circle in its oak frame, the light coming through the louvres."""
    s = stage('11 the bells', fog=.03, fog_colour=(.10, .085, .065), snow=0.); c = own(s); s['rot'] = 0.; b = Bag(); heavens(s, (.8, -.5, .5), (1, .85, .6), (.9, .9, .9), (.4, .55, .8), ((.7, .7, .7), (1, 1, 1)), .3, 1, .25)
    m, nt = material('bronze'); MADE['bronze'] = m; p = nt.add('ShaderNodeTexCoord').outputs['Object']; n = nt.noise(p, 4, 6, .65); f = nt.noise(p, 45, 4, .7); q = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': nt.mix(nt.ss(n, .42, .66), (.34, .20, .075), (.085, .16, .12)), 'Metallic': nt.ss(n, .75, .45, .25, 1.), 'Roughness': nt.m('ADD', .28, nt.m('MULTIPLY', f, .4))}); bump(nt, q, nt.m('ADD', nt.m('MULTIPLY', f, .0015), nt.m('MULTIPLY', n, .003)), .8); finish(nt, q.outputs[0])
    prof = np.array([(.0, 1.02), (.16, 1.02), (.30, .985), (.355, .90), (.375, .78), (.40, .60), (.445, .42), (.505, .27), (.545, .19), (.55, .175), (.548, .165), (.585, .10), (.625, .03), (.64, 0), (.625, -.005), (.59, .03), (.53, .14), (.46, .28), (.40, .46), (.355, .65), (.33, .82), (.20, .93), (0, .94)]); k = np.linspace(0, len(prof) - 1, 160); pr = np.stack([np.interp(k, np.arange(len(prof)), prof[:, i]) for i in (0, 1)], 1); pr[:, 0] += .006 * (np.abs(pr[:, 1] - .80) < .012) + .005 * (np.abs(pr[:, 1] - .72) < .008) + .006 * (np.abs(pr[:, 1] - .22) < .01); a = np.arange(256) / 256 * 6.28318; V_ = np.stack([pr[:, :1] * np.cos(a), pr[:, :1] * np.sin(a), np.repeat(pr[:, 1:], 256, 1)], -1).reshape(-1, 3); i = np.arange(160 * 256).reshape(160, 256); F = np.stack([i[:-1], i[1:], np.roll(i[1:], -1, 1), np.roll(i[:-1], -1, 1)], -1).reshape(-1, 4)
    for bx, ph in ((0, 0.), (1.75, 1.1)):
        e = bpy.data.objects.new('Bell', None); c.objects.link(e); e.location = (bx, 0, 1.75); o = mesh4('Bell', V_ * 1.05 + [0, 0, -1.16], F, MADE['bronze'], None, (), c); o.parent = e; b2 = Bag(); b2.plank('timber', (-.62, 0, .02), (.62, 0, .02), .24, .28, 4); t = np.linspace(0, 6.28318, 121); b2.add('timber', *sweep(np.stack([np.full(121, .72), np.cos(t) * .95, np.sin(t) * .95], 1)[None], .03, .05, 12, .5, up=(1, 0, 0))); [b2.wood('timber', [(.72, 0, 0), (.72, math.cos(x) * .95, math.sin(x) * .95)], .03, k=5, bend=0) for x in np.arange(6) * 1.0472]; [b2.wood('iron', [(sx * .3, -.10, .16), (sx * .3, -.12, -.10)], .016, k=4, bend=0) for sx in (-1, 1)]; [q.__setattr__('parent', e) for q in b2.make('Headstock', c)]
        cl_ = Bag(); cl_.wood('iron', [(0, 0, 0), (0, 0, -.86)], .022, k=6, bend=0); v, f_ = rock(3, .075, 1.); cl_.add('iron', v + [0, 0, -.88], f_); ce = bpy.data.objects.new('Clapper', None); c.objects.link(ce); ce.parent = e; ce.location = (0, 0, -.22); [q.__setattr__('parent', ce) for q in cl_.make('Clapper', c)]; fr = np.arange(1, s.frame_end + 1); tt = (fr - 1) / 24; sw = 1.15 * np.sin(tt * 2 * np.pi / 1.55 + ph); bake(e, fr, {'rotation_euler': np.stack([sw, 0 * sw, 0 * sw], 1)}); bake(ce, fr, {'rotation_euler': np.stack([.36 * np.sin(tt * 2 * np.pi / 1.55 + ph - .5), 0 * sw, 0 * sw], 1)})
    for x in (-.95, .88, 2.68):
        b.plank('timber', (x, -1.3, 1.62), (x, 1.3, 1.62), .20, .24, 1); [b.plank('timber', (x, sy * 1.25, 0), (x, sy * .75, 1.55), .20, .20, 2) for sy in (-1, 1)]; b.plank('timber', (x, 0, 0), (x, 0, 1.52), .20, .20, 3)
    for y in np.arange(-3, 3.2, .24): b.plank('timber', (-3.4, y, -.03), (4.8, y, -.03), .23, .06, int(y * 50))
    [b.plank('timber', (x, -3.2, 3.28), (x, 3.2, 3.28), .16, .22, int(x * 9)) for x in np.arange(-3.2, 4.9, .62)]; [b.plank('timber', (-3.6, y, 3.42), (5, y, 3.42), .235, .04, int(y * 31)) for y in np.arange(-3.1, 3.3, .24)]
    for i_ in range(9): z = .25 + i_ * .36; b.plank('timber', (-1.4, 2.9, z), (3.2, 2.9, z), .28, .035, i_, up=(0, .7, .7))
    w = [(-3.4, 3.05, 0, 2.0, 5), (3.2, 3.05, 0, 1.6, 5)]; [b.add('stone', *wallblock((x0, 2.95, z0), (dx, .5, h))) for x0, _, z0, dx, h in w]; b.add('stone', *wallblock((-3.9, -3, 0), (.5, 6.4, 5))); b.add('stone', *wallblock((4.8, -3, 0), (.5, 6.4, 5))); b.make('Bell chamber', c); sunlight(s, (.35, .86, .36), (1, .74, .42), 34., .004); area(c, (-2.6, -2.6, 3.0), (0, 0, 1.), (.55, .70, 1), 90, 1.5); area(c, (2.4, -2.4, 2.2), (.4, 0, 1.), (1, .62, .30), 150, .8); mist = box('Dusty air', (-3.3, -3, 0), (4.7, 2.85, 4.6), _dust(.11), c); s.view_settings.exposure = .7
    cam(s, [(0, B(-.35, -2.75, .55), B(.25, .1, 1.15)), (1.8, B(.05, -2.45, .62), B(.40, .1, 1.18))], 22, hand=.3); return s
def _dust(d):
    m, nt = material(f'Dust {d}'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; output(nt, None, nt.add('ShaderNodeVolumePrincipled', {'Color': (.95, .90, .82, 1), 'Density': nt.m('MULTIPLY', nt.m('ADD', .4, nt.noise(p, .9, 4)), d), 'Anisotropy': .55}).outputs[0]); return m
def wallblock(lo, size, seed=0):
    """Dressed stone in courses, as one rough slab."""
    lo, size = np.array(lo, float), np.array(size, float); V_, F = [], []; b = Bag()
    for j in range(int(size[2] / .3)):
        L = size[0] if size[0] > size[1] else size[1]; ax = 0 if size[0] > size[1] else 1; x = -.3 * (j % 2); r = R0(j + seed)
        while x < L:
            w = r.uniform(.4, .75); d = np.zeros(3); d[ax] = 1; a = lo + d * max(0, x) + [0, 0, .15 + j * .3]; e = lo + d * min(L, x + w - .02) + [0, 0, .15 + j * .3]; o = np.zeros(3); o[1 - ax] = size[1 - ax] / 2 + r.normal(0, .012); V1, F1, _ = sweep(np.linspace(a + o, e + o, 6)[None], size[1 - ax] / 2, .143, 20, .22); V1 += .008 * fbm(V1 * 6 + 3, 3, 5)[:, None]; F.append(F1 + sum(map(len, V_))); V_.append(V1); x += w
    return np.vstack(V_), np.vstack(F)
def stall(c, x, z, a, seed=0, cloth='#8a3b2c'):
    """A market stall: trestle, goods, striped awning."""
    b = Bag(); [b.plank('timber', (-1.2, -.35 + i * .175, .86), (1.2, -.35 + i * .175, .86), .17, .035, i + seed) for i in range(5)]; [b.wood('timber', [(sx * 1.0, sy * .40, 0), (sx * .95, sy * .25, .85)], .035, k=5) for sx in (-1, 1) for sy in (-1, 1)]; [b.wood('bark', [(sx * 1.25, sy * .62, 0), (sx * 1.25, sy * .62, 2.15 + .22 * (sy > 0))], .032, k=8) for sx in (-1, 1) for sy in (-1, 1)]
    basket(b, .20, .16, (-.8, 0, .88)); basket(b, .20, .16, (-.3, .05, .88)); basket(b, .22, .18, (.8, 0, .88)); sack(b, (.25, .05, .88), seed, .6); r = R0(seed)
    for bx, by, tone, n in ((-.8, 0, 'red', 26), (-.3, .05, 'gold', 26), (.8, 0, 'green', 22)):
        for i in range(n): q, p = r.uniform(0, 6.28), .15 * r.random() ** .5; v, f = rock(i + seed * 40, .040, .92); b.add(tone, v + [bx + q * 0 + p * math.cos(q), by + p * math.sin(q), 1.03 + .05 * (.15 - p) / .15 + .02 * r.random()], f)
    u, v = np.meshgrid(np.linspace(-1.4, 1.4, 60), np.linspace(-.85, .75, 30)); zz = 2.17 + .14 * (v + .62) - .06 * np.cos(u * np.pi / 1.25 / 1) * np.cos(v * 2) - .10 * np.maximum(0, -(v + .62)) * 8 * (.5 + .1 * np.sin(u * 12)); i = np.arange(u.size).reshape(u.shape); b.add('awning', np.stack([u, v, zz], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), np.stack([u.ravel(), v.ravel()], 1)); e = bpy.data.objects.new('Stall', None); c.objects.link(e); e.location = V(x, G(x, z), z); e.rotation_euler = (0, 0, a); [o.__setattr__('parent', e) for o in b.make('Stall', c)]; return e
def paints():
    for n, col, ro in (('red', (.33, .035, .025), .35), ('gold', (.42, .20, .035), .45), ('green', (.12, .20, .04), .5)): m, nt = material(n); MADE[n] = m; p = nt.add('ShaderNodeNewGeometry').outputs['Position']; dress(nt, times_(nt, (*col, 1), nt.m('ADD', .5, nt.noise(p, 30, 3))), ro, snow=False)
    m, nt = material('awning'); MADE['awning'] = m; uv = nt.add('ShaderNodeSeparateXYZ', {0: nt.add('ShaderNodeUVMap').outputs[0]}); st = nt.m('GREATER_THAN', nt.m('FRACT', nt.m('MULTIPLY', uv.outputs[0], 2.6)), .5); c = nt.mix(st, (.42, .34, .22), (.30, .055, .035)); p = nt.add('ShaderNodeTexCoord').outputs['Object']; dress(nt, times_(nt, c, nt.m('ADD', .6, nt.m('MULTIPLY', nt.noise(p, 3, 5), .7))), .9, nt.m('MULTIPLY', nt.noise(p, 260, 2), .001), snow=False, through=.35)
def throng(c, n, centre, spread, seed=0, clear=(), who=TF, moves=('chat', 'stand', 'walk', 'walk', 'walk', 'browse', 'wave'), along=None, ok=None):
    """People about their day. along: the way of the street, for those who walk. Returns [(person, x, z)]."""
    r = R0(seed); P, out = [], []
    for _ in range(6000):
        x, z = centre[0] + r.normal(0, spread[0]), centre[1] + r.normal(0, spread[1])
        if any(math.hypot(x - a, z - b) < 1.05 for a, b in P) or any(math.hypot(x - a, z - b) < q for a, b, q in clear) or blocked(x, z) or (ok and not ok(x, z)): continue
        P.append((x, z)); i = len(P); w = who[(i * 7 + seed) % len(who)]; m = moves[i % len(moves)]; have = model(f'{WORK}/people/{w}.glb').acts; m = m if m in have else 'walk'; a = r.uniform(0, 6.283); p = folk(c, w, m, x, z, a, offset=r.uniform(0, 7))
        if m in ('walk', 'skip'):
            d = np.array(along) * (1 if r.random() < .5 else -1) if along is not None else np.array([math.sin(a), math.cos(a)]); d = d / np.linalg.norm(d) + r.normal(0, .06, 2); e = 7.5
            while e > 1 and any(blocked(x + d[0] * q, z + d[1] * q) for q in np.arange(.5, e, .5)): e -= .5
            stroll(p, [(x, z), (x + d[0] * e, z + d[1] * e)], 1., 220)
        out.append((p, x, z))
        if len(P) == n: break
    return out
_b = {}
def blocked(x, z, h=1.0, r=.42):
    """Is there a wall here?"""
    if not _b:
        from mathutils.bvhtree import BVHTree
        V_, F, k = [], [], 0
        for o in bpy.data.collections['Town buildings'].objects:
            if o.name.startswith('Buildings') and not o.modifiers: me = o.data; v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); f = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', f); V_.append(v.reshape(-1, 3)); F.append(f.reshape(-1, 3) + k); k += len(v) // 3
        V_, F = np.vstack(V_), np.vstack(F); near = np.hypot(V_[F[:, 0], 0] - 45, V_[F[:, 0], 1] - 45) < 130; _b['T'] = BVHTree.FromPolygons(V_.tolist(), F[near].tolist())
    p = V(x, G(x, z) + h, z); return _b['T'].find_nearest(p, r)[0] is not None or _b['T'].ray_cast(p, Vector((0, 0, 1)), 40)[0] is not None and _b['T'].ray_cast(p, Vector((0, 0, 1)), 40)[3] < 2.0
def sun():
    build(); S = bpy_set(); paints(); sd = (-.50, -.42, .72); r = R0(4)
    # 11: the bells
    bell_tower()
    # 12: the market of old
    s = town_scene('12 the market', 0., 0., .22, .002, lights=False); leave_out(s, 'Town street things'); day_sky(s, (.62, -.55, .52), 6.5, .75, .42, (.66, .62, .56)); s.view_settings.look = 'AgX - Punchy'; c = own(s); leafage(S, c, (10, 0), 60)
    for i, (x, z, a) in enumerate(((9.6, 5.2, -.6), (12.8, 1.0, -.9), (7.0, 8.6, -.4), (15.5, 8.4, 2.4))): stall(c, x, z, a, i)
    old_ = ('aldred', 'wulfric', 'osric', 'edith', 'mildred', 'godgifu', 'wystan', 'aelfgifu'); throng(c, 26, (11.5, 5), (4.5, 4), 3, [(17.6, 7.6, 1.7)] + [(x, z, 1.35) for x, z in ((9.6, 5.2), (12.8, 1.), (7., 8.6), (15.5, 8.4))], old_, ('chat', 'watch', 'carry', 'chat', 'walk')); g0 = goods(); [group_of(f'Goods {i}', g0, c, V(x, G(x, z), z), i) for i, (x, z) in enumerate(((11.4, 6.6), (14.6, 2.9), (8.3, 10)))]
    cam(s, [(0, g_(18.4, 8.6, 1.5), (3, 3.2, -1)), (1.6, g_(17.3, 7.7, 1.9), (2, 3.4, -1.4))], 26, hand=.4)
    # 13: a name called at dusk
    s = town_scene('13 called home', 0., 0., .5, .012, (.24, .14, .12), lights=False); leave_out(s, 'Town street things'); heavens(s, (.9, .45, .06), (1, .42, .16), (.55, .22, .13), (.05, .06, .13), ((.05, .045, .07), (.42, .19, .14)), .55, 1., 1., (.16, .15, .24)); s.view_settings.exposure = 1.15; c = own(s); L_ = lambda x, z: np.array([51 + .8827 * x + .4699 * z, -45 - .4699 * x + .8827 * z]); d = np.array([-.8827, .4699]); P0 = L_(-1.2, -22.75); P1 = L_(-.2, -21.7)
    w_ = folk(c, 'wystan', 'walk', *P0, face=False, close=True, speed=1.7); stroll(w_, [tuple(P0), tuple(P0 + d * 9)], 1.7); a_ = folk(c, 'aelfgifu', 'walk', *P1, close=True, speed=1.6, offset=.3); stroll(a_, [tuple(P1), tuple(P1 + d * 9)], 1.6); M = L_(-11.4, -22.0); mo = folk(c, 'edith', 'cry', *M, yaw(*M, *P0), face=True, close=True); L = lantern_(c); hand(mo, L, 'R'); [lamp(c, V(*g_(*L_(x, z), 2.6)), (1, .50, .18), k, .10, 'Lit window') for x, z, k in ((-.8, -21.4, 9), (-6.2, -23.1, 14), (-10.6, -21.3, 30), (-13.5, -23.0, 18), (-18.5, -22.4, 30))]; area(c, V(*g_(*L_(-24, -22.2), 7)), V(*g_(*L_(-8, -22.2), 1)), (1, .50, .30), 340, 3, 'Last of the sun')
    cam(s, [(0, g_(*L_(2.0, -22.3), .85), g_(*L_(-7, -22.2), 1.45)), (3.4, g_(*L_(-2.6, -22.3), 1.05), g_(*L_(-11, -22.1), 1.55))], 28, fstop=2.8, focus=[(1, 3.6), (T(3.4), 6.)], hand=.35)
    # 14: 2027
    s = town_scene('14 the prosperous town', 0., 0., 1., .0010, lights=False); day_sky(s, sd, 6.5, .55, .36); s.view_settings.look = 'AgX - Punchy'; c = own(s); leafage(S, c, (40, -30), 95); throng(c, 34, (12, 3), (7, 5), 11, [(19.5, 10, 1.6)]); bunting(c)
    cam(s, [(0, g_(22.4, 11.6, 2.2), (2, 3.3, 1)), (3.0, g_(18.0, 9.4, 3.4), (1, 3.2, -1))], 26, hand=.3)
    # 15: they walk among us
    s = town_scene('15 the cloaked figures', 0., 0., 1., .0030, lights=False); day_sky(s, sd, 5.5, .55, .48); s.view_settings.look = 'AgX - Punchy'; c = own(s); leafage(S, c, (40, -30), 95); A = np.array([13.5, 5.2]); D = np.array([.80, .42]); D /= np.linalg.norm(D); sid = np.array([-D[1], D[0]])
    for i, (a, b_) in enumerate(((0, 0), (-1.5, 1.15), (-1.7, -1.2), (-3.4, .2))): q = A + D * a + sid * b_; p = folk(c, 'cloaked', 'glide', *q, close=True, offset=i * .4); stroll(p, [tuple(q), tuple(q + D * 7)], .55)
    lane_ = [(A[0] + D[0] * k, A[1] + D[1] * k, 1.35) for k in np.arange(-4, 7, .8)]; throng(c, 30, (12, 4), (6, 5), 5, lane_ + [(20.5, 9.2, 1.5)], moves=('chat', 'walk', 'stand', 'walk', 'browse', 'chat'))
    cam(s, [(0, g_(20.9, 9.6, 1.25), g_(12, 4.4, 1.6)), (3.0, g_(20.2, 9.1, 1.35), g_(14, 5.4, 1.65))], 42, fstop=2.4, focus=[(1, 8.6), (T(3), 5.2)], hand=.35)
def bunting(c):
    b = Bag()
    for i, (a, e) in enumerate((((-5, 5.6, 9), (16, 5.2, 14)), ((4, 5.0, -9), (24, 5.8, 1)), ((-2, 5.8, 3), (22, 5.4, 6)))):
        t = np.linspace(0, 1, 60); P = np.stack([V(*[a[k] + (e[k] - a[k]) * q for k in range(3)]) - Vector((0, 0, 1.3 * 4 * q * (1 - q))) for q in t]); P = np.array(P); b.add('withy', *sweep(P[None], .004, sides=5))
        for j in range(1, 59): p = P[j]; d = P[j + 1] - P[j - 1]; d /= np.linalg.norm(d); v = np.array([p - d * .12, p + d * .12, p + [0.02 * math.sin(j), .02, -.30]]); b.add(('red', 'gold', 'green')[j % 3], v, np.array([[0, 1, 2, 2]]))
    b.make('Bunting', c)
def lantern_(c, light=26.):
    """An iron lantern on a ring, with a candle in it."""
    e = bpy.data.objects.new('Lantern', None); c.objects.link(e); b = Bag(); top = -.12; t = np.linspace(0, 6.283, 30); b.add('iron', *sweep(np.stack([np.zeros(30), np.cos(t) * .045, np.sin(t) * .045 - .04], 1)[None], .004, sides=6)); [b.wood('iron', [(math.cos(a) * .062, math.sin(a) * .062, -.36), (math.cos(a) * .062, math.sin(a) * .062, -.16)], .005, k=3, bend=0) for a in np.arange(6) * 1.0472]
    for z0, r0, z1, r1 in ((-.36, .075, -.375, .075), (-.16, .078, -.10, .02)): a = np.arange(24) / 24 * 6.283; v = np.vstack([np.stack([np.cos(a) * q, np.sin(a) * q, np.full(24, z)], 1) for z, q in ((z0, .001), (z0, r0), (z1, r1), (z1, .001))]); i = np.arange(96).reshape(4, 24); b.add('iron', v, np.stack([i[:-1], np.roll(i[:-1], -1, 1), np.roll(i[1:], -1, 1), i[1:]], -1).reshape(-1, 4))
    b.wood('sack', [(0, 0, -.36), (0, 0, -.29)], .016, k=4, bend=0); inner = bpy.data.objects.new('Lantern swings', None); c.objects.link(inner); inner.parent = e; [o.__setattr__('parent', inner) for o in b.make('Lantern', c)]; f = fire('Candle', (0, 0, -.295), .010, .062, 40., c, tongues=.2); f.parent = inner; l = lamp(c, (0, 0, -.25), (1, .50, .17), light, .018, 'Lantern light'); l.parent = inner; flicker(l.data, 260, light * 39.5, 5, .10); return e

# ---------------------------------------------------------------- he comes back
VIEW = [(20.6, 10.6, 1.7), (3.2, 3.6, -2.)]
def fall():
    build(); S = bpy_set(); paints()
    # 16: the lights go down
    s = town_scene('16 dusk', 0., 0., 1., .005, (.30, .17, .14), lights=False); w = heavens(s, (.7, -.7, .05), (1, .40, .15), (.60, .24, .13), (.05, .06, .13), ((.05, .045, .07), (.45, .19, .13)), .58, 1., 1., (.17, .16, .25)); l = sunlight(s, (.7, -.7, .13), (1, .42, .17), 2.4, .02); key(l.data, 'energy', [(1, 2.4), (T(2.2), .0)]); key(s.view_settings, 'exposure', [(1, .8), (T(3.), .55)]); key(s, '["fog_colour"]', [(1, .30), (T(3.), .055)], index=0); key(s, '["fog_colour"]', [(1, .17), (T(3.), .050)], index=1); key(s, '["fog_colour"]', [(1, .14), (T(3.), .070)], index=2)
    c = own(s); leafage(S, c, (40, -30), 95); street_lights(s, c, (15, 0), 45, [(1, 1.), (T(.9), 1.), (T(1.15), .15), (T(1.4), 1.), (T(1.9), .7), (T(2.3), .0)], 1.4); r = R0(2); pl = [(11.5, 3.8), (14.4, 7.4), (8.6, 6.8), (15.5, 2.6), (6.2, 2.4), (11, 10.2)]
    for i, (x, z) in enumerate(pl): folk(c, 'cloaked', 'watch', x, z, yaw(x, z, 21, 11) + r.normal(0, .1), offset=i, close=i < 2)
    throng(c, 12, (12, 4), (6, 5), 8, [(x, z, 1.2) for x, z in pl] + [(20.6, 10.6, 3.2), (17.5, 7.5, 1.6)], moves=('walk', 'stand', 'walk'))
    cam(s, [(0, g_(*VIEW[0][:2], 1.7), VIEW[1]), (3.0, g_(20., 10.2, 1.65), VIEW[1])], 28, hand=.3)
    # 17: every winter at once
    s = town_scene('17 snow and decay', 0., 0., 1., .006, (.055, .050, .070), lights=False); heavens(s, (-.35, .75, .38), (.40, .46, .60), (.055, .062, .085), (.010, .013, .026), ((.014, .016, .026), (.085, .095, .125)), .62, .7, 1., (.10, .12, .18)); sunlight(s, (-.55, -.65, .45), (.62, .72, 1), 1.7, .03); key(s.view_settings, 'exposure', [(1, 1.3), (T(3.6), .95)]); c = own(s); key(s, '["rot"]', [(1, 0.), (T(.4), 0.), (T(4.3), 1.)]); key(s, '["snow"]', [(1, 0.), (T(.7), .10), (T(4.6), .56)]); key(s, '["fog"]', [(1, .006), (T(4.6), .013)]); leafage(S, c, (40, -30), 95, pts=[(1, 1.), (T(.8), 1.), (T(3.0), .02), (T(3.2), 1e-4)]); street_lights(s, c, (15, 0), 45, [(1, 0.), (T(3.), 0.), (T(3.4), .8), (T(3.6), .1), (T(4.4), .55)], 1.); weather.snowfall(s, 14000, (26, 26, 13), (1.6, .7, -2.0), .010)
    cam(s, [(0, g_(20.0, 10.2, 1.65), VIEW[1]), (4.8, g_(15.4, 8.0, 1.5), (1.4, 4.0, -2.4))], 28, hand=.3)
    # 21: gone
    s = town_scene('21 people vanish', .9, .5, 1., .006, (.040, .046, .066), lights=False); night_sky(s, (.5, .6, .45), 1.6, 1.0, (.040, .046, .066)); c = own(s); cx, cz = 109, -328.1; q = lambda a, r_, h: g_(cx + r_ * math.sin(a), cz + r_ * math.cos(a), h); street_lights(s, c, (cx, cz), 45, k=1.6); r = R0(9); k = 0; weather.snowfall(s, 9000, (26, 26, 12), (.8, .4, -1.5), .009)
    for i in range(26):
        a = 2.55 + r.uniform(-.75, .75); d = r.uniform(5.6, 12.2); x, z = cx + d * math.sin(a), cz + d * math.cos(a); m = ('stand', 'chat', 'awe', 'wave')[i % 4]; w_ = TF[(i * 7) % len(TF)]; m = m if m in model(f'{WORK}/people/{w_}.glb').acts else 'stand'
        if any(math.hypot(x - u, z - v) < 1.0 for u, v in _vp): continue
        _vp.append((x, z)); p = folk(c, w_, m, x, z, r.uniform(0, 6.28) if i % 3 else a + math.pi, offset=r.uniform(0, 6)); t0 = .7 + 3.9 * (12.4 - d) / 7 * .55 + r.uniform(0, 1.3); vanish(p, c, T(t0), x, z, i)
    cam(s, [(0, q(2.95, 14.6, 1.5), g_(cx, cz, 2.6)), (6.2, q(2.35, 12.0, 1.7), g_(cx, cz, 2.6))], 25, hand=.4)
    # 22: nobody
    s = town_scene('22 no one left', 1., .56, 1., .012, lights=False); night_sky(s, (-.35, .75, .38), 1.6, 1.25); c = own(s); street_lights(s, c, (55, -50), 55, k=1.); weather.snowfall(s, 12000, (26, 26, 13), (.9, .4, -1.5), .009); cam(s, [(0, (40.5, G(40.5, -30.5) + .55, -30.5), (90, 5, -68)), (4.4, (47, G(47, -36) + .75, -36), (90, 5.6, -70))], 26, hand=.25)
    # 23: he is back
    s = town_scene('23 he is back', 1., .56, 1., .010, (.10, .035, .022), lights=False); heavens(s, (.60, .80, .10), (.80, .16, .05), (.13, .040, .022), (.012, .008, .012), ((.012, .009, .012), (.16, .045, .025)), .72, .9, .8, (.06, .055, .085)); sunlight(s, (.60, .80, .22), (1, .30, .12), 1.6, .03); s.view_settings.exposure = 1.; s['fog_low'] = 6.; c = own(s); him(s, c, (80, -156), 46., (101, -95), 'look'); weather.snowfall(s, 9000, (26, 26, 13), (.9, .4, -1.5), .009); street_lights(s, c, (98, -100), 60, k=.8)
    cam(s, [(0, g_(102.5, -92.5, 1.3), (89.5, 19, -124)), (2.6, g_(101.3, -95., 1.35), (88.5, 22, -124))], 19, hand=.6)
_vp = []
def him(s, c, at_, size, to, move):
    """Taller than the church, and only a shape in the red mist but for his eyes."""
    from ancient import effigy
    e, arm = effigy(c, move, size, base=tuple(V(at_[0], G(*at_) - size * .15, at_[1]))); e.rotation_euler = (0, 0, yaw(*at_, *to)); dk, nt = material('Him'); b_ = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': (.012, .010, .010, 1), 'Roughness': .6}); finish(nt, b_.outputs[0]); [o.data.materials.__setitem__(i, dk) for o in arm.children_recursive if o.type == 'MESH' for i in range(len(o.data.materials))]; eyes_(c, arm); return e, arm
def eyes_(c, arm, power=60.):
    """Two coals where his eyes are, riding on his head."""
    head = next(o for o in arm.children_recursive if o.type == 'MESH' and 'head' in o.name.lower()); v = np.empty(len(head.data.vertices) * 3, np.float32); head.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); top, lo = v[:, 2].max(), v[:, 2].min(); b = next(q for q in arm.data.bones if q.name.lower().startswith('head')); m, nt = material('Coals'); output(nt, nt.add('ShaderNodeEmission', {0: (1, .26, .03, 1), 1: power}).outputs[0]); z = b.head_local.z + .085; fr = v[np.abs(v[:, 2] - z) < .02][:, 1].min()
    import bmesh
    for sg in (-1, 1):
        me = bpy.data.meshes.new('Eye'); q = bmesh.new(); bmesh.ops.create_icosphere(q, subdivisions=3, radius=.0105); q.to_mesh(me); q.free(); me.materials.append(m); o = bpy.data.objects.new('Eye', me); c.objects.link(o); o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = b.name; o.matrix_parent_inverse = (b.matrix_local @ Matrix.Translation((0, b.length, 0))).inverted(); o.location = (sg * .034, fr + .035, z)
def vanish(p, c, f0, x, z, seed):
    """A person comes apart into ash, from the head down."""
    A = p['body armature']; h = 1.75
    for o in list(p.values()):
        if not hasattr(o, 'type') or o.type != 'MESH': continue
        o['gone'] = 0.; key(o, '["gone"]', [(f0, 0.), (f0 + 30, 1.)], linear=True); o.data = o.data.copy()
        for i, m in enumerate(o.data.materials): o.data.materials[i] = ashen(m)
    ash = sparks('Ash', V(x, G(x, z) + .5, z), c, 420, .30, 2.6, .5, .011, 1.0, (1.8, .7, .3), seed, kind='Ash')
    for f, v in ((1, True), (int(f0) + 2, False), (int(f0) + 60, True)): ash.hide_render = v; ash.keyframe_insert('hide_render', frame=f)
ASH = {}
def ashen(m):
    if m.name in ASH: return ASH[m.name]
    q = m.copy(); ASH[m.name] = q; nt = NT(q.node_tree); out = next(n for n in nt.n if n.type == 'OUTPUT_MATERIAL'); src = out.inputs[0].links[0].from_socket; gone = nt.attr('gone', 'OBJECT').outputs['Fac']; p = nt.add('ShaderNodeNewGeometry').outputs['Position']; z = nt.add('ShaderNodeSeparateXYZ', {0: nt.add('ShaderNodeTexCoord').outputs['Generated']}).outputs[2]; n = nt.m('ADD', nt.m('MULTIPLY', nt.noise(p, 11, 6, .7), .55), nt.m('MULTIPLY', nt.m('SUBTRACT', 1., z), .55)); d = nt.m('SUBTRACT', n, nt.m('MULTIPLY', gone, 1.12)); here = nt.ss(d, -.01, .01); edge = nt.m('MULTIPLY', nt.ss(d, .10, .0), nt.ss(gone, 0., .05)); em = nt.add('ShaderNodeEmission', {0: (1, .30, .06, 1), 1: nt.m('MULTIPLY', edge, 3.5)}); ad = nt.add('ShaderNodeAddShader', {0: src, 1: em.outputs[0]}); nt.put(out.inputs[0], nt.add('ShaderNodeMixShader', {0: here, 1: nt.add('ShaderNodeBsdfTransparent').outputs[0], 2: ad.outputs[0]}).outputs[0]); return q

# ---------------------------------------------------------------- the Beast, the trees, the stranger
def wings(A, frames, beat, glide=1., start=1, legs=1., strength=1.):
    """Flight, bone by bone: beating wings, legs trailing, arms drawn in. strength: share of it for every frame."""
    from mathutils import Euler
    f = np.arange(start, start + frames); t = (f - start) / 24; ph = 2 * np.pi * np.cumsum(np.broadcast_to(beat, frames)) / 24; K = np.broadcast_to(strength, frames); up = np.sin(ph); W1 = {'wing1': (.15 + .62 * up, .10 * np.cos(ph)), 'wing2': (.05 + .36 * np.sin(ph - .55), .0), 'wing3': (.0 + .40 * np.sin(ph - 1.15), .0), 'hindwing': (.05 + .45 * np.sin(ph - .3), 0.)}
    for b in A.pose.bones:
        n, _, sd = b.name.partition('.'); sg = 1 if sd == 'L' else -1; R = b.bone.matrix_local.to_3x3(); Ri = R.inverted(); b.rotation_mode = 'QUATERNION'; rot = None
        if n in W1: rot = [(Vector((0, 1, 0)), -sg * a, Vector((0, 0, 1)), sg * c_) for a, c_ in zip(W1[n][0], np.broadcast_to(W1[n][1], frames))]
        elif n == 'upperarm': rot = [(Vector((1, 0, 0)), -.75 + .06 * u, Vector((0, 1, 0)), sg * .55) for u in up]
        elif n == 'forearm': rot = [(Vector((1, 0, 0)), -1.0, Vector((0, 0, 1)), 0.) for u in up]
        elif n == 'thigh': rot = [(Vector((1, 0, 0)), (.62 + .05 * u) * legs, Vector((0, 1, 0)), 0.) for u in up]
        elif n == 'shin': rot = [(Vector((1, 0, 0)), .55 * legs, Vector((0, 1, 0)), 0.) for u in up]
        elif n == 'foot': rot = [(Vector((1, 0, 0)), .5 * legs, Vector((0, 1, 0)), 0.) for u in up]
        elif n in ('neck', 'head'): rot = [(Vector((1, 0, 0)), -.42, Vector((0, 1, 0)), 0.) for u in up]
        elif n == 'jaw': rot = [(Vector((1, 0, 0)), .25, Vector((0, 1, 0)), 0.) for u in up]
        if rot is None: continue
        Q, pv = [], None
        for (a1, v1, a2, v2), k_ in zip(rot, K):
            M = Matrix.Rotation(v2 * k_, 3, a2) @ Matrix.Rotation(v1 * k_, 3, a1); q = (Ri @ M @ R).to_quaternion()
            if pv is not None and q.dot(pv) < 0: q = -q
            pv = q; Q.append(tuple(q))
        bake(b, f, {'rotation_quaternion': np.array(Q)}, A, f'pose.bones["{b.name}"].')
def beast(c): f0 = bpy.context.scene.render.fps; bpy.context.scene.render.fps = 24; m = model('beast-of-newent.glb'); a = put(c, m.parts['BeastRig'], (0, 0, 0), 0, name='The Beast'); bpy.context.scene.render.fps = f0; return m, a, a['BeastRig']
WATER = -4.09
def night():
    build(); S = bpy_set(); import water
    # 18: something comes over the woods
    s = town_scene('18 the beast flies in', 1., .56, 1., .0055, (.022, .034, .050), lights=False); md = Vector((.92, .22, .30)).normalized(); night_sky(s, md, 2.6, .75, (.026, .038, .056)); c = own(s); n = s.frame_end; f = np.arange(1, n + 1); t = (f - 1) / 24; m, a, A = beast(c); P = hermite([0, 1.1, 2.2, 3.0], [(196, 27, -216), (154, 16, -224), (118, 7.5, -231), (101, 3.6, -235)], t); L = np.array([V(*p) for p in P]); d = np.gradient(L, axis=0); h = np.unwrap(np.arctan2(d[:, 0], -d[:, 1])); pit = np.arctan2(-d[:, 2], np.hypot(d[:, 0], d[:, 1])); bake(a['at'], f, {'location': L, 'rotation_euler': np.stack([np.full(n, 1.12) + pit * .5, .10 * np.sin(t * 2.2), h], 1)}); a['at'].scale = (2.1,) * 3; wings(A, n, 1.75); weather.snowfall(s, 9000, (26, 26, 13), (-1.2, .4, -1.4), .009)
    cam(s, [(0, (90, WATER + 1.3, -241), (170, 17, -220)), (1.6, (90.6, WATER + 1.3, -240.6), (134, 11, -228)), (3.0, (91.2, WATER + 1.4, -240.), (101, 3.2, -235))], 32, hand=.8); water.lake(s, c)
    # 19: and sets down by the lake
    s = town_scene('19 the beast lands', 1., .56, 1., .010, (.022, .034, .048), lights=False); night_sky(s, Vector((.5, .75, .42)), 2.4, 1.35, (.026, .038, .054)); c = own(s); n = s.frame_end; f = np.arange(1, n + 1); t = (f - 1) / 24; m, a, A = beast(c); x0, z0 = 47., -178.; dn = np.array([-.35, .937]); gy = G(x0, z0); td = .95; e_ = np.clip((td - t) / td, 0, 1); L = np.array([V(x0 - dn[0] * 9 * k ** 1.2, gy + 7.5 * k ** 1.35, z0 - dn[1] * 9 * k ** 1.2) for k in e_]); bake(a['at'], f, {'location': L, 'rotation_euler': np.stack([.55 * e_ + .22 * np.exp(-((t - td - .1) / .12) ** 2), 0 * t, np.full(n, yaw(0, 0, *dn))], 1)}); a['at'].scale = (1.25,) * 3
    play(A, m.acts['rise_to_stand'], int(T(td)), repeat=1); play(A, m.acts['spotted_scream'], int(T(td + 1.0)), repeat=1); k_ = int(T(td)) - 1; wings(A, k_, np.linspace(2.6, 4., k_), legs=.4); A.animation_data.action_extrapolation = 'NOTHING'; A.animation_data.action_blend_type = 'REPLACE'
    for q, (n_, sz) in enumerate(((900, .022), (2600, .009))):
        up = sparks('Snow thrown up', V(x0, gy + .05, z0), c, n_, 1.3, 1.7, .8, sz, 3.4, (0, 0, 0), 3 + q, kind='Flake')
        for f_, v in ((1, True), (int(T(td)), False), (int(T(td + 1.2)), True)): up.hide_render = v; up.keyframe_insert('hide_render', frame=f_)
    old.spot(c, V(*g_(x0 + 6, z0 - 4, 4.8)), V(*g_(x0, z0, 1.6)), (.55, .75, 1), 420, .6, .8, .3, 'Moon rim'); old.spot(c, V(x0 - 4.5, gy + 1.6, z0 + 7.5), V(x0, gy + 1.4, z0), (1, .66, .36), 60, .5, .8, .3, 'Warm'); weather.snowfall(s, 9000, (22, 22, 11), (.8, .4, -1.4), .009); ex, ez = x0 + dn[0] * 11.5, z0 + dn[1] * 11.5; cam(s, [(0, g_(ex + .9, ez, .8), (x0 - dn[0] * 2, gy + 4.2, z0 - dn[1] * 2)), (1.0, g_(ex + .8, ez, .85), (x0, gy + 1.7, z0)), (2.6, g_(ex + .4, ez - .6, 1.15), (x0, gy + 2.1, z0))], 46, hand=1.1)
    # 20: faces come up through the bark
    s = town_scene('20 the trees wake', 1., .36, 1., .020, (.018, .034, .036), lights=False); night_sky(s, (.3, .7, .5), 1.3, 1.35, (.020, .036, .038)); c = own(s); i = 1; Pp = old.lit_tree(s, c, i, .55); ob = bpy.data.objects[f'Tree {i}'].copy(); ob.data = ob.data.copy(); c.objects.link(ob); hide_in(s, f'Tree {i}'); smooth_bark(ob, V(*Pp(.25, 0, .1)), 1.15); K = ob.data.shape_keys.key_blocks; key(K['Bare'], 'value', [(1, 1.), (T(.35), 1.), (T(1.7), 0.)]); mouth(ob, 'Frown', [(1, 0.), (T(.9), 0.), (T(1.9), .75), (T(2.8), .55)]); mouth(ob, 'Open', [(1, 0.), (T(1.4), 0.), (T(2.2), .75), (T(2.8), .95)]); weather.snowfall(s, 5000, (18, 18, 9), (.5, .3, -1.2), .009); cam(s, [(0, Pp(4.6, .9, .1), Pp(0, 0, .15)), (2.8, Pp(2.35, -.1, 0), Pp(0, 0, .02))], 30, hand=.5)
    # 24: one who will not kneel
    s = town_scene('24 the stranger', 1., .56, 1., .013, lights=False); night_sky(s, (-.35, .75, .38), 1.7, 1.25); c = own(s); street_lights(s, c, (60, -50), 55, k=.9); d = np.array([.80, -.60]); q = np.array([44., -33.6]); p = folk(c, 'stranger', 'lantern', *q, close=True); stroll(p, [tuple(q), tuple(q + d * 12)], .85); L = lantern_(c, 36.); hand(p, L, 'R'); upright(L); weather.snowfall(s, 12000, (24, 24, 12), (.9, .4, -1.5), .009); prints(c, q, d)
    cam(s, [(0, g_(*(q - d * 2.2 + [.3, .2]), .55), g_(*(q + d * 8), 2.2)), (4.4, g_(*(q - d * 1.0 + [-.4, -.5]), 2.05), g_(*(q + d * 13), 2.6))], 28, fstop=4., focus=[(1, 2.6), (T(4.4), 5.2)], hand=.4)
    # 32: something in the trees by the lake
    s = town_scene('32 the statue', 1., .56, 1., .016, (.024, .034, .048), lights=False); night_sky(s, (.5, .7, .45), 2.2, 1.3, (.026, .036, .052)); c = own(s); x, z = 60., -170.; mm = model('statue-veiled.glb'); st = put(c, mm.roots[0], g_(x, z), 0.4); L = lantern_(c, 9.); L.location = V(*g_(x + 1.0, z + 1.6, 1.75)); key(L, 'location', [(1, L.location.x), (T(.7), L.location.x - 1.3)], index=0); weather.snowfall(s, 5000, (16, 16, 8), (.6, .3, -1.3), .008); cam(s, [(0, g_(x + .8, z + 3.7, 1.35), g_(x, z, 1.6)), (.7, g_(x + .4, z + 3.0, 1.45), g_(x, z, 1.75))], 40, hand=.5)
    # 33: under your feet
    s = town_scene('33 beneath your feet', 1., .30, 1., .012, lights=False); night_sky(s, (-.35, .75, .38), 1.1, 1.0); c = own(s); q = np.array([13.2, 5.4]); p = folk(c, 'stranger', 'watch', *q, 2.2, close=True); L = lantern_(c, 5.); hand(p, L, 'R'); upright(L); seams(s, c, q); weather.snowfall(s, 5000, (16, 16, 8), (.4, .2, -1.1), .008)
    cam(s, [(0, g_(*(q + [2.1, 1.7]), .95), g_(*q, .55)), (3.3, g_(*(q + [1.35, 1.25]), .30), g_(*q, .10))], 34, fstop=2.8, focus=[(1, 2.7), (T(3.3), 1.75)], hand=.35)
def hide_in(s, name): # out of this scene's sight, without touching the others
    o = bpy.data.objects[name]; top = bpy.data.collections['Town talking trees']; leave_out(s, 'Town talking trees'); c = bpy.data.collections.new(s.name + ' other trees'); s.collection.children.link(c); [c.objects.link(q) for q in top.objects if q.name != name]
def smooth_bark(ob, at_, r):
    """A shape in which the face has not come up yet."""
    from scipy.sparse import coo_matrix, diags
    me = ob.data; K = me.shape_keys.key_blocks; n = len(me.vertices); p = np.empty(n * 3, np.float32); K[0].points.foreach_get('co', p); p = p.reshape(-1, 3).astype(float); _, first, inv = np.unique(np.round(p, 4), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = inv[e.reshape(-1, 2)]; m = len(first); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (m, m)).tocsr(); A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; q = p[first]; w = np.clip((r - np.linalg.norm(q - np.array(at_), axis=1)) / (.35 * r), 0, 1)[:, None]; x = q.copy()
    for _ in range(260): x = x + (A @ x - x) * w * .6
    b = ob.shape_key_add(name='Bare', from_mix=False); b.points.foreach_set('co', x[inv].astype(np.float32).ravel()); return b
def upright(L):
    """A hanging thing hangs, however the hand is turned."""
    q = next(o for o in bpy.data.objects if o.parent == L and o.name.startswith('Lantern swings')); k = q.constraints.new('LIMIT_ROTATION'); k.owner_space = 'WORLD'; [setattr(k, f'use_limit_{a}', True) for a in 'xyz']; k.min_x = k.max_x = 0; k.min_y = k.max_y = 0; k.min_z = k.max_z = 0
def prints(c, q, d):
    b = Bag(); sid = np.array([-d[1], d[0]])
    for i in range(10): x, z = q - d * (.35 + i * .36) + sid * (.09 if i % 2 else -.09); v, f = rock(i, .13, .12); a = math.atan2(-d[1], d[0]); R = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); b.add('dark', (v * [1, .45, .35]) @ R.T + np.array(V(x, G(x, z) + .001, z)), f)
    b.make('Footprints', c)
def seams(s, c, q):
    """Cracks between the stones with his light in them, brightening as he calls."""
    m, nt = material('Seams'); w = nt.add('ShaderNodeNewGeometry').outputs['Position']; o = nt.add('ShaderNodeTexCoord').outputs['Object']; r = nt.add('ShaderNodeVectorMath', {0: o}, operation='LENGTH').outputs[1]; wv = nt.add('ShaderNodeVectorMath', {0: scaled(nt, w, (2.3, 2.3, 0)), 1: scaled(nt, nt.add('ShaderNodeTexNoise', {0: scaled(nt, w, 3.)}).outputs[1], .5)}).outputs[0]; v = nt.add('ShaderNodeTexVoronoi', {0: wv}, feature='DISTANCE_TO_EDGE').outputs[0]; v2 = nt.add('ShaderNodeTexVoronoi', {0: scaled(nt, wv, 2.7)}, feature='DISTANCE_TO_EDGE').outputs[0]; call = SV(nt, 'call'); reach = nt.m('MULTIPLY', call, 2.6); a = nt.ss(r, reach, nt.m('MULTIPLY', reach, .3)); line = nt.m('MAXIMUM', nt.ss(v, .022, .004), nt.m('MULTIPLY', nt.ss(v2, .016, .002), nt.ss(r, .9, .2))); k = nt.m('MULTIPLY', line, a); em = nt.add('ShaderNodeEmission', {0: nt.mix(nt.ss(v, .014, 0.), (1, .07, .01), (1, .42, .10)), 1: 7.}); output(nt, nt.add('ShaderNodeMixShader', {0: k, 1: nt.add('ShaderNodeBsdfTransparent').outputs[0], 2: em.outputs[0]}).outputs[0]); s['call'] = 0.; key(s, '["call"]', [(1, .15), (T(1.0), .4), (T(3.3), 1.)]); g = np.linspace(-3.2, 3.2, 90); X, Y = np.meshgrid(g, g); z = G(X.ravel() + q[0], -(Y.ravel() - q[1]) * 1.) ; gx = X.ravel(); gz = q[1] - Y.ravel(); z = G(gx + q[0], gz) + .012; i = np.arange(8100).reshape(90, 90); o_ = mesh4('Seams', np.stack([gx, Y.ravel(), z - G(*q)], 1), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), m, None, (), c); o_.location = V(q[0], G(*q), q[1]); l = lamp(c, V(*g_(*q, .06)), (1, .16, .03), 1., .5, 'Under the stones'); key(l.data, 'energy', [(1, 0.), (T(1.), 3.), (T(3.3), 26.)])

# ---------------------------------------------------------------- the glass
def dome():
    build([(3, -2), (15, 8)])
    for name, w0, w1, pts in (('34 up from the square', 0, 4.8, [(0, (15, 1.8, 12), (0, 5, -4)), (2.2, (26, 22, 32), (16, 6, -42)), (4.8, (46, 96, 86), (52, 4, -92))]), ('35 the glass closes', 0, 7., [(0, (46, 96, 86), (52, 4, -92)), (2.4, (59, 215, 235), (58, 14, -130)), (4.8, (58, 325, 560), (58, 60, -142)), (7.0, (58, 292, 850), (58, 100, -142))])):
        s = town_scene(name, 1., .56, 1., .006, (.018, .028, .046), lights=False); s.world = old.night(); s.view_settings.exposure = 1.5; F = T; m1 = moonlight(s, 1.5); c = own(s); far = name.startswith('35'); gl, lit = globe.build(c); s['haze'] = 1.; cam(s, pts, 27)
        if far: key(gl, '["up"]', [(1, -40.), (F(.4), -40.), (F(5.0), 378.)], linear=True); key(gl, '["edge"]', [(1, 1.), (F(4.9), 1.), (F(5.8), 0.)]); key(s, '["rim"]', [(1, 0.), (F(1.6), 0.), (F(3.8), 1.)]); key(s, '["fog"]', [(1, .0040), (F(2.4), .0011), (F(4.4), 0.)]); key(s, '["room"]', [(1, 0.), (F(1.9), 0.), (F(4.4), 1.)]); key(s, '["sky"]', [(1, 1.), (F(2.), 1.), (F(5.), .55)]); leave_out(s, 'Town litter')
        else: gl['up'] = -40.; gl.hide_render = True; key(s, '["fog"]', [(1, .006), (F(4.8), .0040)])
        for l, e in lit: key(l, 'energy', [(1, 0.), (F(2.2), 0.), (F(4.8), e)]) if far else setattr(l, 'energy', 0.)
        for x, y, z, tp, px, pz, glow, iron in old.places_()['lamps']:
            if glow == 'dead' or not tp: continue
            d = math.hypot(px - 58, pz + 142)
            if not far and math.hypot(px - 15, pz + 10) < 130: lamp(c, V(px, tp - .25, pz), (1, .48, .19), 26 if iron else 42, .09, 'Street lamp', 30)
            if far and d < 250: q = lamp(c, V(px, tp + .8, pz), (1, .46, .16), 1, .5, 'Glow from above', 45); key(q.data, 'energy', [(1, 3000.), (F(3), 9000.), (F(7), 16000.)])
        if not far: fl = weather.snowfall(s, follow=.85); weather.resize(fl, [(1, .009), (F(1.6), .009), (F(3.2), 0.)])
        else: e = bpy.data.objects.new('Middle of the globe', None); e.location = V(globe.MX, globe.LIFT, globe.MZ); c.objects.link(e); b = weather.snowfall(s, 9000, (560, 560, 560), (9, 5, -14), .75, 7, e, globe.BALL - 6); weather.resize(b, [(1, 0.), (F(2.4), 0.), (F(4.6), .75)])
def only(fn, shots):
    """The same function with just the shots asked for, each of which starts at a comment such as '# 12:'."""
    import inspect, re
    head, *parts = re.split(r'(?m)^(?=    # \d\d: )', inspect.getsource(fn)); g = globals(); exec(head + ''.join(p for p in parts if p[6:8] in shots), g); return g[fn.__name__]
def main():
    which, out = sys.argv[1], sys.argv[2]; bpy.ops.wm.read_factory_settings(use_empty=True); import addon_utils; addon_utils.enable('cycles', default_set=True); import kit; kit._no_snow_means_none(); village.MADE.clear(); fn = dict(lapse=lapse, sun=sun, fall=fall, night=night, dome=dome)[which]; shots = {q[:2] for q in sys.argv[6:]} if out == '-' else set(os.environ.get('SHOTS', '').split()); (only(fn, shots) if shots and which in ('sun', 'fall', 'night') else fn)(); print('BUILT', flush=True)
    if out == '-':
        pic, w, spp = sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
        for q in sys.argv[6:]: n, t = q.split('@'); s = next(s for s in bpy.data.scenes if s.name.startswith(n)); still(s, f'{pic}{n}-{t}.jpg', float(t), w, spp); print('STILL', n, t, flush=True)
    else: save(out)
if __name__ == '__main__': main()
