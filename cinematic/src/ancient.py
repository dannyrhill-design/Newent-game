"""Shots 1 to 9: the valley a thousand years ago, and the night he was cast down.

    python ancient.py day|night|pit  OUT.blend          the scenes, ready to render
    python ancient.py day|night|pit  -  PICTURE t,t W SPP [shot number]      stills to look at"""
import sys
from village import *
from fx import *
import weather
Z = lambda x, y: ground(np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(y, float)))[0]
ALL = ('aldred', 'wulfric', 'osric', 'edith', 'mildred', 'godgifu', 'wystan', 'aelfgifu'); GROWN = ALL[:6]
def own(s): c = coll(s.name + ' own'); s.collection.children.link(c); return c
def cam(s, pts, lens=28, **k): return camera(s, s.name, [(T(t), B(*e), B(*a), *r) for t, e, a, *r in pts], lens, **k)
def someone_(c, who, move, x, y, yaw=0., **k): return person(c, who, move, x, y, at(x, y), yaw, **k)
def facing(x, y, tx, ty): return math.atan2(tx - x, -(ty - y))
def torch(c, p, S='R', light=60., seed=0, frames=200, slide=.18):
    """A stick wound with burning rag."""
    b = Bag(); b.wood('bark', [(0, 0, -.42), (.01, 0, .40)], .017, seed=seed); t = np.linspace(0, 1, 160); b.add('char', *sweep(np.stack([np.cos(t * 60) * .030, np.sin(t * 60) * .030, .33 + t * .20], 1)[None], .015, sides=7)); e = bpy.data.objects.new('Torch', None); c.objects.link(e); hand(p, e, S, slide=slide)
    for o in b.make('Torch', c): o.parent = e
    f = fire('Torch flame', (0, 0, .36), .062, .62, 26., c, seed=seed, tongues=.8); f.parent = e; l = lamp(c, (0, 0, .62), (1, .42, .12), light, .07, 'Torch light'); l.parent = e; flicker(l.data, frames, light * 39.5, seed); return e

# ---------------------------------------------------------------- the ground that opens
PIT = 7.6
def plates(c, moving=None):
    """The middle of the green in broken pieces that fit together exactly. moving: seconds at which they start to fall."""
    r = R0(21); n = 34; q = []
    while len(q) < n:
        p = r.uniform(-PIT, PIT, 2)
        if np.hypot(*p) < PIT * .97 and all(np.hypot(*(p - o)) > 1.55 for o in q): q.append(p)
        elif r.random() < .002: break
    q = np.array(q); st = .055; g = np.arange(-PIT - .5, PIT + .5, st); X, Y = np.meshgrid(g, g); P = np.stack([X.ravel(), Y.ravel()], 1); wob = np.stack([fbm(P / .9, 4, 31), fbm(P / .9, 4, 32)], 1) * .30; own_ = np.argmin(((P + wob)[:, None] - q[None]) ** 2 @ np.ones(2), 1); ins = np.hypot(*(P + wob * .2).T) < PIT + .28; own_[~ins] = -1; z, mud, low = ground(P[:, 0], P[:, 1]); z = z - .012 * sm(PIT - .15, PIT, np.hypot(*P.T)); m = len(g); i = np.arange(m * m).reshape(m, m); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); w = own_[F[:, 0]]; out = []
    for k in range(len(q)):
        f = F[(w == k)]
        if len(f) < 20: continue
        e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]], f[:, [3, 0]]]); key_ = np.sort(e, 1); u, inv, ct = np.unique(key_, axis=0, return_inverse=True, return_counts=True); rim = e[ct[inv.ravel()] == 1]; used, fi = np.unique(f, return_inverse=True); fi = fi.reshape(f.shape); mp = {a: b for b, a in enumerate(used)}; cx = q[k]; V_ = np.c_[P[used] - cx, z[used]]; rows = 14; dep = 1.5; ed = np.array([[mp[a], mp[b]] for a, b in rim]); rv, ri = np.unique(ed, return_inverse=True); ri = ri.reshape(ed.shape); sides = [V_[rv]]
        for j in range(1, rows + 1): t = j / rows; base = V_[rv].copy(); nn = fbm(np.c_[(base[:, :2] + cx) * 2.2, np.full(len(base), t * 5)], 3, 5); base[:, :2] *= 1 - .45 * t ** 1.4 + .10 * nn[:, None] * t; base[:, 2] -= dep * t * (1 + .2 * nn); sides.append(base)
        SV = np.vstack(sides); a, nv = len(V_), len(rv); SF = np.concatenate([np.stack([ri[:, 0] + j * nv, ri[:, 0] + (j + 1) * nv, ri[:, 1] + (j + 1) * nv, ri[:, 1] + j * nv], 1) for j in range(rows)]); top = mesh4(f'Plate {k}', V_, fi, stuff('mud'), None, dict(mud=mud[used], low=low[used], field=used * 0.), c); sd = mesh4(f'Plate {k} earth', SV, SF, stuff('earth'), None, dict(deep=np.repeat(np.arange(rows + 1) / rows, nv)), c); top.location = (*cx, 0); sd.parent = top; out.append((top, cx))
        if moving is not None:
            d = np.hypot(*cx) / PIT; t0 = moving + .25 + 2.0 * d ** 1.2 + r.uniform(0, .35); ax = np.array([-cx[1], cx[0]]) / (np.hypot(*cx) + 1e-6); L, E = [], []; fr = np.arange(1, 260); spin = r.uniform(.5, 1.3); yawd = r.normal(0, .25); stay = d > .74 and k % 5  # most of the rim holds, leaning in
            for f_ in fr: t = (f_ - 1) / 24; s_ = max(0, t - moving); shake = .012 * math.sin(t * 61 + k) * min(1, s_ * 4) * (t < t0); hang = .10 * float(sm(0, 1, (t - t0 + .8) / .8)); v = 0. if stay else max(0, t - t0); fall = 4.6 * v * v; tip = min(1.5, .10 * float(sm(0, .8, t - t0 + .8)) + spin * v * 1.1); L.append((cx[0] * (1 - .20 * min(1, v)), cx[1] * (1 - .20 * min(1, v)), shake - hang - fall)); E.append((-ax[0] * tip, -ax[1] * tip, yawd * v))
            bake(top, fr, {'location': np.array(L), 'rotation_euler': np.array(E)})
    return out
def shaft(c, glow=1.):
    """The dark place below: broken rock going down, and a light nobody lit."""
    n, k = 420, 160; a = np.arange(n) / n * 6.2832; t = np.linspace(0, 1, k); A, Tt = np.meshgrid(a, t); D = Tt ** 1.5 * 60; q = np.stack([np.cos(A).ravel() * 3, np.sin(A).ravel() * 3, D.ravel() * .55], 1); R_ = PIT + .16 + (fbm(q, 5, 3) * 1.1 + .5 * np.abs(fbm(q * 2.1, 4, 8))).reshape(A.shape) * sm(0, .08, Tt) + 1.6 * sm(0, .5, Tt); X, Y = np.cos(A) * R_, np.sin(A) * R_; z0 = Z(X[0], Y[0]); V_ = np.stack([X, Y, z0[None] - D - .0], -1).reshape(-1, 3); i = np.arange(n * k).reshape(k, n); f = np.stack([i[:-1], i[1:], np.roll(i[1:], -1, 1), np.roll(i[:-1], -1, 1)], -1).reshape(-1, 4)[:, ::-1]; mesh4('Shaft', V_, f, stuff('earth'), None, dict(deep=(D / 6).ravel().clip(0, 1)), c)
    m, nt = material('Below'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; v = nt.add('ShaderNodeTexVoronoi', {0: scaled(nt, nt.add('ShaderNodeVectorMath', {0: p, 1: nt.add('ShaderNodeTexNoise', {0: p}).outputs[1]}).outputs[0], .5)}, feature='DISTANCE_TO_EDGE').outputs[0]; e = nt.add('ShaderNodeEmission', {0: (1, .10, .015, 1), 1: nt.m('MULTIPLY', nt.ss(v, .09, 0., .02, 1.), 0. * glow)}); output(nt, e.outputs[0]); surface('Below', [(-16, -16, -57), (16, -16, -57), (16, 16, -57), (-16, 16, -57)], [(0, 1, 2, 3)], m, coll=c)
def _earth():
    m, nt = material('earth'); MADE['earth'] = m; w = nt.add('ShaderNodeNewGeometry').outputs['Position']; p = nt.add('ShaderNodeTexCoord').outputs['Object']; d = nt.attr('deep').outputs['Fac']; n = nt.noise(p, 2.4, 6, .65); f = nt.noise(p, 26, 4, .7); lay = nt.noise(scaled(nt, p, (.5, .5, 5)), 1., 4); c = ramp(nt, n, (.3, (.045, .024, .015)), (.7, (.16, .075, .042))); c = nt.mix(nt.ss(lay, .5, .62), c, (.10, .070, .048)); c = nt.mix(nt.ss(d, .10, .02), c, (.030, .022, .015)); st = nt.add('ShaderNodeTexVoronoi', {0: scaled(nt, p, 5)}).outputs[0]; c = nt.mix(nt.ss(st, .20, .12), c, (.20, .17, .14)); dress(nt, times_(nt, c, nt.m('ADD', .6, f)), .9, nt.m('ADD', nt.m('MULTIPLY', n, .10), nt.m('MULTIPLY', f, .02)), snow=False); return m
_earth()

# ---------------------------------------------------------------- the effigy
def effigy(c, move='roar', size=2.9, start=1, burnt=1., base=(0, 0, 1.2)):
    """His likeness, whole, in charred wood that glows where it splits."""
    n0 = set(bpy.data.objects); src = '/mnt/project-files/catacombs/forsaken/forsaken.blend'; src = os.environ.get('FORSAKEN', src)
    with bpy.data.libraries.load(src) as (a, b): b.objects = a.objects; b.actions = [move]
    new = [o for o in bpy.data.objects if o not in n0]; arm = next(o for o in new if o.type == 'ARMATURE'); act = b.actions[0]
    m, nt = material('Burning wood'); p = nt.add('ShaderNodeTexCoord').outputs['Object']; t = flow(nt); v = nt.add('ShaderNodeTexVoronoi', {0: scaled(nt, nt.add('ShaderNodeVectorMath', {0: p, 1: scaled(nt, nt.add('ShaderNodeTexNoise', {0: scaled(nt, p, 7.)}).outputs[1], .10)}).outputs[0], (15, 15, 6))}, feature='DISTANCE_TO_EDGE').outputs[0]; grain_ = nt.noise(scaled(nt, p, (90, 90, 6)), 1., 5, .6); heat = nt.noise(nt.add('ShaderNodeVectorMath', {0: scaled(nt, p, 3.), 1: nt.add('ShaderNodeCombineXYZ', {2: nt.m('MULTIPLY', t, -.7)}).outputs[0]}).outputs[0], 1., 4, .6); crack = nt.ss(v, .040, .0); hot = nt.m('MULTIPLY', crack, nt.ss(heat, .44, .66)); face = nt.m('MULTIPLY', nt.ss(heat, .60, .74), nt.ss(grain_, .4, .7)); em = nt.m('MULTIPLY', nt.m('ADD', hot, nt.m('MULTIPLY', face, .05)), 6. * burnt); c0 = nt.mix(nt.ss(grain_, .35, .7), (.008, .007, .006), (.050, .038, .030)); bs = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': c0, 'Roughness': .7, 'Emission Color': (1, .16, .018, 1), 'Emission Strength': em}); bump(nt, bs, nt.m('ADD', nt.m('MULTIPLY', grain_, .006), nt.m('MULTIPLY', nt.ss(v, 0., .10), .010)), .9); output(nt, bs.outputs[0])
    for o in new:
        c.objects.link(o)
        if o.type == 'MESH': [o.data.materials.__setitem__(i, m) for i in range(len(o.data.materials))]
    if arm.animation_data:
        arm.animation_data.action = None; [arm.animation_data.nla_tracks.remove(q) for q in list(arm.animation_data.nla_tracks)]
    e = bpy.data.objects.new('Effigy', None); c.objects.link(e); arm.parent = e; e.location = base; e.scale = (size,) * 3
    if move: cast.play(arm, act, start, 0, 3)
    for n_, at_ in (('head', None),): pass
    return e, arm
def eyes(c, arm, power=30.):
    """Two coals, riding on the head."""
    b = next(q for q in arm.data.bones if q.name.lower().startswith('head')); return b
def pyre(c, z0):
    bag = Bag(); r = R0(4)
    for lay in range(7):
        for k in range(20): a = r.uniform(0, 6.283); R1 = 2.5 - lay * .22; b_ = a + math.pi + r.normal(0, .5); bag.wood('char' if r.random() < .55 else 'bark', [(R1 * np.cos(a), R1 * np.sin(a), z0 + .05 + lay * .15 + r.uniform(0, .1)), (R1 * np.cos(b_) * .5, R1 * np.sin(b_) * .5, z0 + .30 + lay * .19)], r.uniform(.05, .10), k=8, seed=lay * 40 + k)
    for k in range(26): a = k / 26 * 6.283 + r.normal(0, .05); bag.wood('bark', [(2.75 * np.cos(a), 2.75 * np.sin(a), z0 - .05), (.75 * np.cos(a), .75 * np.sin(a), z0 + 2.0 + r.uniform(-.3, .4))], r.uniform(.045, .085), k=10, seed=300 + k)
    bag.wood('char', [(0, .45, z0 - .3), (0, .50, z0 + 7.0)], .16, k=20, bend=.004); bag.wood('char', [(-2.0, .45, z0 + 4.6), (2.0, .45, z0 + 4.65)], .10, k=14); o = bag.make('Pyre', c); e = bpy.data.objects.new('The pyre', None); c.objects.link(e)
    for q in o: q.parent = e
    return e
def bonfire(s, c, move='roar', start=1, light=2600., high=7.4, power=5.0):
    """Pyre, effigy, flames, smoke, sparks and the light they give. Everything hangs on one empty, so that the ground can swallow it."""
    z0 = at(0, 0); e = bpy.data.objects.new('Bonfire', None); c.objects.link(e); py = pyre(c, z0); py.parent = e; ef, arm = effigy(c, move, start=start, base=(0, -.1, z0 + .9)); ef.parent = e; n = s.frame_end
    F = [fire('Great fire', (0, 0, z0 + .1), 1.75, high, power, c, seed=1, tongues=1.25)] + [fire(f'Fire {i}', (1.55 * math.cos(a), 1.55 * math.sin(a), z0), .62, h, 5.5, c, seed=2 + i, tongues=1.) for i, (a, h) in enumerate(((.4, 3.2), (1.7, 2.6), (2.9, 3.6), (4.1, 2.4), (5.3, 3.1)))]
    for q in F: q.parent = e
    sm_ = smoke('Great smoke', (0, 0, z0 + 5.5), 1.6, 22, .5, c, speed=2.6, lean=(.30, .12), seed=9, colour=(.35, .30, .27)); sp = [sparks('Embers', (0, 0, z0 + 1.0), c, 900, 1.5, 15, .33, .014, 3.5, (4., 1.4, 0), 1), sparks('Fine embers', (0, 0, z0 + .5), c, 1500, 2.2, 8, .55, .007, 2.5, (2., .6, 0), 2)]
    for q in [sm_, *sp]: q.parent = e
    for i, (h, k, r_) in enumerate(((2.0, .55, .9), (4.6, .45, .8))): l = lamp(c, (0, 0, z0 + h), (1, .36, .085), light * k, r_, 'Firelight'); l.parent = e; flicker(l.data, n, light * k * 39.5, i, .16)
    # the lamps stand inside him: they light the village, and two of his own light him from below
    no = bpy.data.collections.new(s.name + ' his body'); [no.objects.link(o) for o in arm.children_recursive if o.type == 'MESH']
    for l in [o for o in c.objects if o.type == 'LIGHT' and o.name.startswith(('Firelight', 'From below'))]:
        l.light_linking.receiver_collection = no
        for q in no.collection_objects: q.light_linking.link_state = 'EXCLUDE'
    his = bpy.data.collections.new(s.name + ' lit from below'); [his.objects.link(o) for o in arm.children_recursive if o.type == 'MESH']
    for i, (x, y, h, k) in enumerate(((-1.6, -3.0, 1.6, 46), (2.6, -1.6, 2.6, 26), (0., 2.8, 5.4, 60))): l = lamp(c, (x, y, z0 + h), (1, .34, .08), k, .5, 'On him'); l.parent = e; l.light_linking.receiver_collection = his; flicker(l.data, n, k * 39.5, 7 + i, .22)
    return e, arm
def night_(s, snow=.62, fall=True):
    s['snow'] = snow; s['fog'] = .011; s['fog_colour'] = [.030, .036, .050]; s['fog_low'] = at(0, 0) + 1.; m = Vector((-.45, .75, .42)); heavens(s, m, (.35, .42, .55), (.030, .036, .050), (.004, .006, .013), ((.006, .008, .014), (.045, .055, .078)), .50, .5, .55, (.055, .075, .13), .3); sunlight(s, m, (.55, .70, 1), .55); s.view_settings.exposure = .85
    if fall: weather.snowfall(s, 9000, (30, 30, 14), (.9, .5, -1.4), .009)
RING = []
def ring(seed=0, n=46, r0=8.6, r1=13.5, gap=()):
    """Places round the fire, nobody inside anybody."""
    r = R0(seed); o = []
    for _ in range(9000):
        a, d = r.uniform(0, 6.283), r0 + (r1 - r0) * r.random() ** 1.2; x, y = d * math.cos(a), d * math.sin(a)
        if any(math.hypot(x - u, y - v) < 1.0 for u, v in o) or not free(np.array([[x, y]]), .3)[0] or math.hypot(x + 7.5, y - 4.5) < 1.7 or any(abs((a - g + math.pi) % (2 * math.pi) - math.pi) < w for g, w in gap): continue
        o.append((x, y))
        if len(o) == n: break
    return o

# ---------------------------------------------------------------- the shots
def day():
    v = build(); sun = Vector((.80, .50, .16)); warm = (1., .62, .34)
    def sky(s, fog=.0016, low=(.50, .40, .34), ex=.55, k=3.2, cover=.55): s['snow'] = 0.; s['fog'] = fog; s['fog_colour'] = list(low); s['fog_low'] = at(0, 0) - 1.; heavens(s, sun, (1., .58, .30), low, (.10, .15, .25), ((.14, .14, .17), (.72, .54, .42)), cover, 1., 1., (.24, .29, .40)); sunlight(s, sun, warm, k, .012); s.view_settings.exposure = ex; s.collection.children.link(v)
    # 1: down out of the morning over the woods
    s = stage('01 the valley'); sky(s, .00065, ex=.95, k=4.6); s.view_settings.look = 'AgX - Punchy'; c = own(s)
    for i, k in enumerate((0, 1, 3, 5, 7, 11)): x, y, a, _ = HUTS[k]; smoke(f'Hearth smoke {i}', (x, y, at(x, y) + 4.2), .42, 19, 2.2, c, speed=.8, lean=(-.35, -.12), seed=20 + i, colour=(.75, .72, .70))
    r = R0(5)
    for i in range(14): x, y = r.uniform(-14, 14), r.uniform(-45, 18); p = someone_(c, ALL[i % 8], 'trudge', x, y, 0, offset=i * .3); a = r.uniform(0, 6.28); walk(p, [(x, y), (x + 9 * math.cos(a), y + 9 * math.sin(a))], frames=180, z=Z)
    cam(s, [(0, (-46, -250, 74), (0, 60, 34)), (3.3, (-26, -178, 46), (0, 10, 12)), (6.6, (-9, -104, 19), (0, -8, 3))], 30)
    # 2: among them
    s = stage('02 the settlement'); sky(s, .0030, (.40, .33, .29), .55); c = own(s)
    def props(p, kind):
        b = Bag(); e = bpy.data.objects.new(kind, None); c.objects.link(e)
        if kind == 'mattock': b.wood('timber', [(0, 0, -.55), (0, 0, .62)], .017, seed=3); b.plank('iron', (0, -.06, .58), (0, .24, .52), .075, .018, 1, up=(0, 0, 1)); hand(p, e, 'L')
        if kind == 'basket': basket(b, .21, .24); e.parent = p['at']; e.location = (0, -.40, .88)
        if kind == 'staff': b.wood('bark', [(0, 0, -1.02), (.02, 0, .55)], .016, k=20, seed=8, bend=.02); hand(p, e, 'R')
        if kind == 'sticks': [b.wood('bark', [(-.5 + .02 * i, .03 * (i % 4), .03 * (i // 4)), (.5 + .015 * i, .03 * (i % 4) + .02, .03 * (i // 4))], .012, k=6, seed=i) for i in range(16)]; e.parent = p['at']; e.location = (0, -.38, 1.0)
        for o in b.make(kind, c): o.parent = e
    P = someone_(c, 'edith', 'carry', -2.6, -6.5, face=True, close=True); walk(P, [(-2.6, -6.5), (-1.2, -18), (1.4, -28)], .62, frames=180, z=Z); props(P, 'basket')
    P = someone_(c, 'wulfric', 'trudge', 2.9, -11.5, face=True, close=True); walk(P, [(2.9, -11.5), (2.2, 0), (0, 12)], .8, frames=180, z=Z)
    P = someone_(c, 'osric', 'carry', 1.7, 3.5, face=True); walk(P, [(1.7, 3.5), (2.6, -8), (2.2, -20)], .9, frames=180, z=Z); props(P, 'sticks')
    P = someone_(c, 'wystan', 'walk', -1.2, -1., face=True); walk(P, [(-1.2, -1), (-1.7, -12), (-1, -24)], 1., frames=180, z=Z)
    for who, mv, x, y, a, of in (('godgifu', 'watch', -9.4, -14.2, .9, 0), ('mildred', 'chat', -4.9, 3.2, 1.9, 1.), ('edith', 'chat', -4.0, 2.7, 4.6, 4.2), ('aldred', 'dig', 8.6, -9.4, -1.0, .3), ('aldred', 'chat', 9.5, 6.4, -.6, 2.), ('aelfgifu', 'watch', -8.6, -13.3, 1.0, 3.), ('osric', 'dig', 12, -3.6, -2.2, 1.1), ('wulfric', 'chat', 9.2, 7.4, 2.4, 6.), ('godgifu', 'tend', -7.2, -5.6, .7, 2.), ('mildred', 'carry', 0, 0, 0, 0)):
        if mv == 'carry': P = someone_(c, who, mv, -10, 8); walk(P, [(-10, 9), (-2, 9), (10, 2)], .85, frames=180, z=Z); props(P, 'basket'); continue
        P = someone_(c, who, mv, x, y, a, offset=of)
        if mv == 'dig': props(P, 'mattock')
    for i, k in enumerate((0, 1, 4, 5)): x, y, a, _ = HUTS[k]; smoke(f'Village smoke {i}', (x, y, at(x, y) + 4.2), .36, 15, 2.2, c, speed=.8, lean=(-.35, -.12), seed=30 + i, colour=(.75, .72, .70))
    cam(s, [(0, (3.4, -21.5, 1.75 + at(3.4, -21.5)), (-1.8, -4, 1.7)), (2.9, (1.2, -18.8, 1.62 + at(1.2, -18.8)), (-1.4, 0, 1.9)), (5.8, (-.2, -15.6, 1.72 + at(-.2, -15.6)), (.3, 6, 2.5))], 30, fstop=4., focus=[(1, 11), (T(5.8), 8)], hand=.35)
    # 3: nothing will grow
    s = stage('03 the dying crops'); sky(s, .006, (.36, .31, .28), .55, 2.6, .7); c = own(s); x, y = 40.2, -8; someone_(c, 'aldred', 'tend', x, y, -1.35, face=True, close=True, offset=1.); someone_(c, 'edith', 'watch', 44.5, -4.6, -1.0, offset=2.); someone_(c, 'aelfgifu', 'watch', 45.2, -5.2, -1.0, offset=4.); g = at(x, y); someone_(c, 'osric', 'dig', 58, -13, -.8)
    lamp(c, (34.5, -13.5, g + 5.), (1, .84, .68), 130., 2.5, 'Open sky on the crops')
    cam(s, [(0, (36.9, -9.4, g + .30), (40.4, -8.0, g + .52)), (3.0, (37.6, -10.0, g + .52), (40.3, -7.95, g + .66))], 35, fstop=2.2, hand=.25)
    # 4: he rules
    s = stage('04 they knelt'); s['snow'] = 0.; s['fog'] = .016; s['fog_colour'] = [.19, .095, .062]; s['fog_low'] = at(0, 0) + 9.; heavens(s, (0, 1, .10), (.80, .24, .08), (.17, .080, .050), (.028, .024, .036), ((.020, .016, .020), (.20, .070, .038)), .74, .75, 1., (.105, .085, .11)); sunlight(s, (.12, 1, .20), (1, .42, .18), 1.6, .03); s.view_settings.exposure = .8; s.collection.children.link(v); c = own(s); r = R0(14); spots = []
    for _ in range(4000):
        a, b_ = r.uniform(-11, 11), r.uniform(-16, 13)
        if all(math.hypot(a - u, b_ - w_) > 1.45 for u, w_ in spots) and free(np.array([[a, b_]]), .4)[0] and math.hypot(a + 7.5, b_ - 4.5) > 1.9 and not (abs(a - .2) < .75 and b_ < -11) and math.hypot(a - 6.5, b_ + 13.5) > 2.3: spots.append((a, b_))
        if len(spots) == 46: break
    for i, (a, b_) in enumerate(spots): someone_(c, ALL[i % 8], 'kneel', a, b_, facing(a, b_, 0, 60) + r.normal(0, .08), offset=.9 - .55 * r.random() - .25, repeat=1)
    e, arm = effigy(c, 'look', 7.6, base=(0, 34, at(0, 34) - .4)); dk, nt = material('Him'); b_ = nt.add('ShaderNodeBsdfPrincipled', {'Base Color': (.012, .010, .010, 1), 'Roughness': .6}); finish(nt, b_.outputs[0]); [o.data.materials.__setitem__(i, dk) for o in arm.children_recursive if o.type == 'MESH' for i in range(len(o.data.materials))]
    cam(s, [(0, (.4, -20.5, at(.4, -20.5) + 1.15), (.2, 20, 5.6)), (2.8, (.2, -19.3, at(.2, -19.3) + .95), (.1, 20, 7.2))], 30, hand=.15)
FIVE = ('rose', 'tulip', 'sunflower', 'daffodil', 'carnation')
def night(pit=False):
    v = build(green=False); pc = coll('Village plates', v); plates(pc, 1.1 if pit else None); shaft(coll('Village shaft', v))
    def common(s): s.collection.children.link(v); return own(s)
    if not pit:
        # 5: a few of them stand
        s = stage('05 torches'); night_(s); s.view_settings.exposure = .35; c = common(s); g = at(0, -14); row = [('aldred', 0., -14.6, .10), ('mildred', -1.05, -13.6, .3), ('osric', 1.1, -13.7, -.15), ('wulfric', -2.05, -12.5, .25), ('edith', 2.1, -12.6, -.25)]
        for i, (w_, a, b_, yw) in enumerate(row):
            p = someone_(c, w_, 'bear', a, b_ + 3.2, 0, offset=i * .37, face=True, close=True); walk(p, [(a, b_ + 3.2), (a * .86, b_ - 6)], .62, frames=150, z=Z); torch(c, p, 'R', 34., i, 120)
        r = R0(3); [someone_(c, ALL[i % 8], 'bowed', a, b_, r.uniform(0, 6.28), offset=i) for i, (a, b_) in enumerate(((-4.2, -14.5), (-3.4, -17), (3.7, -15.2), (4.6, -12.8), (-5.2, -11.5), (3.2, -9.0), (-3.3, -8.6), (5.6, -9.6), (-6.0, -8.2)))]
        cam(s, [(0, (-1.3, -19.6, g + .62), (.1, -12, g + 1.35)), (4.1, (.5, -18.7, g + .95), (0, -13, g + 1.55))], 35, fstop=2.8, focus=[(1, 7.6), (T(4.1), 4.6)], hand=.3)
        # 6: the whole green
        s = stage('06 the great fire'); night_(s); c = common(s); bonfire(s, c, 'look', 1, 2600.); r = R0(6)
        for i, (a, b_) in enumerate(ring(1, 54)): p = someone_(c, ALL[i % 8], ('hold', 'watch', 'cry')[i % 3], a, b_, facing(a, b_, 0, 0) + r.normal(0, .15), offset=r.uniform(0, 7)); (torch(c, p, 'R', 22., i, 90) if i % 3 != 1 and i % 2 == 0 else None)
        cam(s, [(0, (-15, -27, 11.5), (0, 0, 3.6)), (3.3, (-9.5, -22.5, 6.2), (0, 0, 4.0))], 28)
        # 7: five flowers
        s = stage('07 five flowers'); night_(s); s.view_settings.exposure = .2; c = common(s); bonfire(s, c, 'idle', 1, 2600.); who = ('mildred', 'aldred', 'edith', 'osric', 'godgifu')
        for i, (w_, f_) in enumerate(zip(who, FIVE)):
            a = -1.95 + i * .118; d = 9.2; x, y = d * math.cos(a), d * math.sin(a); H_ = grips()[w_]['height'] / 1.7; p = someone_(c, w_, 'offer', x, y, facing(x, y, 0, 0) + math.pi * 0 + .5, offset=i * 1.3, face=True, close=True); e = p['at']; fl = cast.posy(f_, c, (0, 0, 0), size=.62 if f_ == 'sunflower' else .85); cast.alive(fl, [(1, 1.)]); fl.parent = e; fl.location = (0, -.335 * H_, 1.165 * H_ - .035); fl.rotation_euler = (.10, 0, i); l = lamp(c, (0, -.36 * H_, 1.42 * H_), (1, .75, .45), .06, .05, 'Bloom'); l.parent = e
        P0, P1 = [(10.75 * math.cos(a) , 10.75 * math.sin(a)) for a in (-1.98, -1.52)]; g = at(3, -9); q0, q1 = [(6.85 * math.cos(a), 6.85 * math.sin(a)) for a in (-1.92, -1.55)]; t0, t1 = [(9.1 * math.cos(a), 9.1 * math.sin(a)) for a in (-1.89, -1.56)]
        cam(s, [(0, (*q0, g + 1.46), (*t0, g + 1.33)), (2.4, (*q1, g + 1.44), (*t1, g + 1.33))], 40, fstop=2.2, hand=.12)
        # 8: his face in the fire
        s = stage('08 the effigy screams'); night_(s); c = common(s); bonfire(s, c, 'roar', -14, 2600., 8.6, 2.6); s.view_settings.exposure = .15; z0 = at(0, 0); r = R0(8)
        for i, (a, b_) in enumerate(ring(4, 30, 8.6, 12.5)): p = someone_(c, GROWN[i % 6], ('cower', 'hold', 'cry')[i % 3], a, b_, facing(a, b_, 0, 0), offset=r.uniform(0, 7)); (torch(c, p, 'R', 22., i, 100) if i % 3 and i % 2 else None)
        cam(s, [(0, (-3.0, -13.6, z0 + 1.35), (0, 0, z0 + 4.4), 32), (2.0, (-1.0, -10.8, z0 + 4.0), (0, 0, z0 + 5.4), 36), (4.0, (.3, -8.4, z0 + 7.0), (0, 0, z0 + 6.2), 44)], 32, hand=.4)
    else:
        # 9: and the ground took him
        s = stage('09 the ground opens'); night_(s); s.view_settings.exposure = -.5; c = common(s); e, arm = bonfire(s, c, 'throw', 1, 2000., 6.4, 4.0); r = R0(9); n = s.frame_end; fr = np.arange(1, n + 1); t = (fr - 1) / 24; v_ = np.clip(t - 1.9, 0, 9); z = -.35 * sm(0, .8, t - 1.1) - 1.15 * v_ ** 1.9; ti = .05 * sm(0, .8, t - 1.1) + .16 * sm(0, 3, v_); sh = .02 * np.sin(t * 57) * (t > 1.1); bake(e, fr, {'location': np.stack([sh, -.1 * v_, z], 1), 'rotation_euler': np.stack([ti, .06 * np.sin(t * 2.1) * (v_ > 0), 0 * t], 1)})
        for i, (a, b_) in enumerate(ring(4, 40, 9.2, 13.5)): p = someone_(c, ALL[i % 8], ('cower', 'cry', 'hold', 'cower')[i % 4], a, b_, facing(a, b_, 0, 0), offset=r.uniform(0, 7)); (torch(c, p, 'R', 22., i, 170) if i % 4 in (1, 2) else None)
        z0 = at(0, 0)
        for i in range(3): l = lamp(c, (0, 0, z0 - 10 - 6 * i), (1, .13, .03), 1500., 2.5, 'From below'); l.light_linking.receiver_collection = bpy.data.collections[s.name + ' his body']; key(l.data, 'energy', [(T(1.1), 0.), (T(2.6), 200. * 39.5), (T(5.4), 340. * 39.5), (T(6.6), 150. * 39.5)])
        smoke('Dust', (0, 0, z0 - 3), 4.4, 15, .025, c, speed=3.2, lean=(.15, .05), seed=50, colour=(.45, .36, .30)); sparks('From the pit', (0, 0, z0 - 4), c, 1600, 6., 17, .30, .013, 4., (3., 1., 0), 7)
        cam(s, [(0, (-8.5, -15.6, z0 + 2.6), (0, 0, z0 + 3.4), 26), (2.2, (-7.4, -13.4, z0 + 4.2), (0, 0, z0 + 2.2), 26), (4.6, (-4.6, -10.6, z0 + 7.6), (0, .5, z0 - 2.5), 26), (6.6, (-2.4, -7.4, z0 + 10.2), (0, .3, z0 - 9), 28)], 26, hand=.8)
def main():
    which, out = sys.argv[1], sys.argv[2]; day() if which == 'day' else night(which == 'pit')
    if out == '-':
        pic, w, spp = sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); want = [q.split('@') for q in sys.argv[6:]]
        for n, t in want: s = next(s for s in bpy.data.scenes if s.name.startswith(n)); still(s, f'{pic}{n}-{t}.jpg', float(t), w, spp); print('STILL', n, t, flush=True)
    else: save(out)
if __name__ == '__main__': main()
