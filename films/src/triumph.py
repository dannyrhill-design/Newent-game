"""The Triumph of the Forsaken, shot by shot. Seconds of the film; every scene keeps the film's own clock."""
from kit import *
import newent as N, fire
SHOTS = {}; ORDER = []
def shot(name, a, b):
    ORDER.append((name, a, b))
    def w(fn): SHOTS[name] = fn; return fn
    return w
MOUTH = (4., -17.)   # where he stands
own = lambda s: (lambda c: (s.collection.children.link(c), c)[1])(bpy.data.collections.new(s.name + ' things'))
RED_MOON = Vector((-.62, .52, .34)).normalized()
def above(name, a, b, moon=1.3, **k):
    s = film_scene(name, a, b, **{**dict(fog=.0036, fog_colour=(.020, .0062, .0070), snow=.38, exposure=1.35, sky=1.), **k}); s.world = N.sky(); s['moon'] = list(RED_MOON); s.collection.children.link(bpy.data.collections['Town']); moonlight(s, moon, RED_MOON, (1, .66, .56), .03)
    glow = lamp(s.collection, (*N.MID, -13), (1, .05, .035), 1, 5., 'Light from the pit'); flicker(glow, s, 750, [(0, 0), (N.FALLS + .4, 0), (N.FALLS + 3, 1), (400, 1)]); return s
import statues
for i, (n_, a_, b_) in enumerate(statues.GOLD): ORDER.append((n_, a_, b_)); SHOTS[n_] = (lambda i: lambda s, a, b: statues.gold(s, a, b, i))(i)
def chamber(name, a, b, breaks=None, liquid=None, light=1., **k):
    import room; s = film_scene(name, a, b, **{**dict(fog=0, snow=0, sky=0., exposure=.15, look='AgX - Medium High Contrast'), **k})
    import rooms; s['room'] = 1.; s.collection.children.link(rooms.hub()); c = own(s); return s, c, room
def lit(s, c, room, k=1.):
    import rooms; rooms.light(s, c, 'hub', .8 * k, .55 * k); l = lamp(c, (0, 0, 3.), (.42, .50, 1), 5 * k, 2.5, 'Cold air'); l.data.use_shadow = False
BREAK, RISE = 47., 60.
@shot('02 the seven vials', 35, 43)
def seven(s, a, b):
    s, c, room = chamber(s, a, b); shoot(s, 'Seven', [(a, (7.6, -5.2, 5.6), (0, 0, 1.2)), (b, (3.6, -7.4, 2.5), (0, .4, 1.3))], 24, hand=.2); lit(s, c, room); room.vials(c, s); return s
@shot('03 the vials break', 43, 49.5)
def breaking(s, a, b):
    s, c, room = chamber(s, a, b); x, y = room.AT[3]; e = Vector((x, y, 0)); u = Vector((x, y, 0)).normalized(); w = Vector((-u.y, u.x, 0)); P = lambda out, side, up: tuple(e + u * out + w * side + Vector((0, 0, up))); shoot(s, 'Breaking', [(a, P(1.7, .75, 1.75), P(0, -.1, 1.34)), (BREAK, P(1.15, .55, 1.62), P(0, 0, 1.34)), (b, P(1.5, .8, 1.9), P(-1.2, 0, 1.2))], 38, fstop=4, focus=[(a, 1.8), (BREAK, 1.3), (b, 1.9)], hand=.15, shake=[(BREAK, .7, .5)]); lit(s, c, room); room.vials(c, s, BREAK); room.pool(c, 'run', BREAK - 14 / 24); return s
@shot('04 the blood runs together', 49.5, 57)
def runs(s, a, b):
    s, c, room = chamber(s, a, b); shoot(s, 'Runs', [(a, (5.4, -3.6, 4.6), (0, 0, .5)), (b, (3.0, -3.9, 3.0), (0, 0, .1))], 26, hand=.2); lit(s, c, room); room.vials(c, s, BREAK); room.pool(c, 'run', BREAK - 14 / 24); return s
@shot('05 the blood rises', 57, 68)
def rises(s, a, b):
    s, c, room = chamber(s, a, b); shoot(s, 'Rises', [(a, (5.9, -5.0, 1.0), (0, 0, .7)), (RISE, (6.1, -5.3, .85), (0, 0, .9)), (RISE + 1.8, (6.6, -5.7, .75), (0, 0, 4.6)), (b, (7.2, -6.2, .8), (0, 0, 4.9))], 20, hand=.3, shake=[(RISE, 1.2, 2.5), (61.6, 1.8, 6)]); lit(s, c, room, .9); q = lamp(c, (2.4, -2.6, 1.2), (1, .16, .10), 1, .8, 'Red light on the column'); flicker(q, s, 45, [(0, 0), (RISE, .1), (RISE + 1, 1), (99, 1)]); still = room.pool(c, 'run', BREAK - 14 / 24); still.keyframe_insert('hide_render', frame=1); still.hide_render = True; still.keyframe_insert('hide_render', frame=fr(RISE - 15 / 24)); room.pool(c, 'column', RISE - 16 / 24); return s
@shot('05 the blood rains', 68, 80)
def rains(s, a, b):
    s, c, room = chamber(s, a, b); shoot(s, 'Rains', [(a, (-9.0, -2.4, 6.3), (0, 0, 3.6)), (b, (-8.0, 4.6, 5.3), (0, 0, 4.4))], 19, hand=.3, shake=[(a, .5, 12)]); lit(s, c, room, .9); q = lamp(c, (-3.0, 1.6, 2.0), (1, .16, .10), 45, .8, 'Red light on the column'); room.pool(c, 'column', RISE - 16 / 24); return s
@shot('06 newent below the red sky', 80, 90)
def over(s, a, b):
    s = above(s, a, b, exposure=1.75); shoot(s, 'Over', [(a, (112, -98, 46), (4, 6, 12)), (b, (66, -56, 27), (0, 2, 6))], 30, hand=.3); return s
@shot('07 the market house falls', 90, 98)
def falls(s, a, b):
    s = above(s, a, b, exposure=1.65); shoot(s, 'Falls', [(a, (39, -33, 21), (0, 2, 3.5)), (b, (45, -37, 27), (0, 2, 0))], 30, hand=.5, shake=[(91.4, .5, .8), (92.1, 2.2, 4)]); return s
@shot('08 the crater', 98, 108)
def pit(s, a, b):
    s = above(s, a, b, fog=.006); shoot(s, 'Pit', [(a, (21, -17, 17), (-1, 3, -10)), (b, (15, -13, 12), (-2, 4, -12))], 22, hand=.6); return s
import giant as H
S = H.STAND
def smoke_from_pit(s, c):
    r = np.random.default_rng(3); n = 60; a = r.uniform(0, 6.283, n); d = r.uniform(2, 14, n); P = np.c_[N.MID[0] + d * np.cos(a), N.MID[1] + d * np.sin(a), np.full(n, -9.)]; fire.puffs('Smoke of the pit', c, s.camera, 'puff', P, N.FALLS + 1, 1e6, r.uniform(6, 10, n), np.c_[r.uniform(-2, 5, n), r.uniform(-2, 3, n), r.uniform(14, 30, n)], (r.uniform(3, 5, n), r.uniform(8, 13, n)), heat=.18, seed=4); m = 260; a = r.uniform(0, 6.283, m); d = r.uniform(0, 13, m); fire.puffs('Sparks of the pit', c, s.camera, 'spark', np.c_[N.MID[0] + d * np.cos(a), N.MID[1] + d * np.sin(a), np.full(m, -12.)], N.FALLS + .5, 1e6, r.uniform(3, 6, m), np.c_[np.zeros((m, 2)), r.uniform(18, 38, m)], (.13, .05), swirl=3., seed=6)
def key_on_him(s, c, k=1.):
    """The moon alone leaves him a black shape: a cold edge from behind and a dim warm light from the front."""
    spot(c, (-34, 26, 44), (*S, 20), (.55, .66, 1), 7000 * k, .5, .7, 3., 'Edge of him'); spot(c, (34, -58, 10), (*S, 19), (1, .16, .12), 2600 * k, .45, .8, 4., 'Fire on him')
def giant(name, a, b, pts, lens=28, fires=True, keyed=1., **k):
    s = above(name, a, b, **{key_: v for key_, v in k.items() if key_ in ('fog', 'exposure', 'moon', 'sky')}); c = own(s); shoot(s, name.title(), pts, lens, hand=k.get('hand', .5), shake=k.get('shake', ())); H.into(s, c, fires); smoke_from_pit(s, c)
    if keyed: key_on_him(s, c, keyed)
    return s, c
@shot('09 a hand over the edge', 108, 118)
def hand(s, a, b):
    on = lambda deg, out, up: (lambda q: (N.MID[0] + (float(N.rim(np.array(q))) + out) * math.cos(q), N.MID[1] + (float(N.rim(np.array(q))) + out) * math.sin(q), up))(math.radians(deg))  # along the edge of the pit
    return giant(s, a, b, [(a, on(-12, -2.5, 5), (0, H.edge + 2, -14)), (115, on(-24, -1.5, 5.5), (0, H.edge, -7)), (b, on(-30, .5, 6.5), (0, H.edge - 4, .5))], 20, False, shake=[(110, .6, .8), (112, .6, .8), (116, 2., 1.6)])[0]
@shot('10 he climbs out', 118, 129)
def climbs(s, a, b):
    q = bpy.data.objects['telegraph-pole.003']; q.hide_render = False; q.keyframe_insert('hide_render', frame=1); q.hide_render = True; q.keyframe_insert('hide_render', frame=fr(H.CLIMB))   # it would cross his face
    return giant(s, a, b, [(a, (22, -56, 5), (0, -12, 10)), (b, (17, -62, 5), (0, S[1], 16))], 26, False, shake=[(122, .8, 1.5), (126, .8, 1.5)])[0]
@shot('11 thirty metres', 129, 140)
def stands(s, a, b): return giant(s, a, b, [(a, (-14, -56, 9), (0, S[1], 24)), (133, (4, -66, 10), (0, S[1], 20)), (b, (58, -108, 40), (0, S[1], 17))], 26, False)[0]
@shot('12 the roar', 140, 152)
def roar(s, a, b): return giant(s, a, b, [(a, (9, -52, 21), (0, S[1], 26)), (142, (7, -47, 22), (0, S[1], 27.5)), (b, (13, -58, 17), (0, S[1], 27))], 27, False, shake=[(141, 1., 1.), (142, 2., 5.)])[0]
@shot('13 fire in his hands', 152, 161)
def hands(s, a, b): return giant(s, a, b, [(a, (6, -46, 23), (0, S[1] - 5, 20.5)), (b, (10, -50, 21), (0, S[1] - 3, 21))], 28, keyed=.6)[0]
@shot('13 his body burns', 161, 170)
def body(s, a, b): return giant(s, a, b, [(a, (18, -62, 14), (0, S[1], 18)), (b, (34, -84, 16), (0, S[1], 16))], 27, keyed=.45)[0]
CHURCH = next(h for h in N.HITS if h[1:3] == (91, 118)); thrown = lambda: min(H.releases(), key=lambda z: abs(z[0] - 189.))   # the one the camera follows
landing = lambda zg: np.array([85.5, 110., 14. + float(zg(91, 118)[0])])   # the face of the tower that looks at him
def burning_town(name, a, b, pts, lens=26, **k):
    s, c = giant(name, a, b, pts, lens, keyed=0, **k); near = [h for h in N.HITS if h[0] < b + 1]; zg = N._ground_grid(); fire.burning(c, s.camera, near, zg); fire.flashes(c, s, near, zg); R = H.releases(); T = []
    for t, x, y, r in near:
        q = [z for z in R if t - 3.2 <= z[0] <= t - .8] or [z for z in R if z[0] <= t - .8][-1:]
        if not q or t < a - .5: continue
        t0, side = q[-1]; t0 = max(t0, t - 3.2)
        if (x, y) == CHURCH[1:3]: t0, side = thrown()
        T.append((t, tuple(landing(zg)) if (x, y) == CHURCH[1:3] else (x, y, float(zg(x, y)[0]) + 1), t0, tuple(H.hand(t0, side)), 1.5 * float(H.grown(t0))))
    fire.fireballs(c, s.camera, s, T); return s
@shot('14 he grows', 170, 180)
def grows(s, a, b): return burning_town(s, a, b, [(a, (56, -88, 20), (2, -10, 15)), (b, (70, -112, 24), (2, -10, 24))], 26)
@shot('14 the first fires', 180, 190.5)
def first(s, a, b): return burning_town(s, a, b, [(a, (84, -74, 32), (8, -2, 20)), (b, (98, -58, 36), (20, 8, 18))], 24, shake=[(181.6, .5, 1), (183.2, .8, 1.2), (187.3, .8, 1.2)])
@shot('14 the chase', 190.5, CHURCH[0])
def chase(s, a, b):
    '''Behind and above a lump of magma, all the way to St Mary's; it lands on the last picture.'''
    t, x, y, r = CHURCH; t0, side = thrown(); p0 = H.hand(t0, side); p1 = landing(N._ground_grid()); P = fire.arc(p0, p1, t0, t); pts = []
    for q in np.linspace(a, b, 9):
        u = (q - a) / (b - a); at = P(q)[0]; d = P(q + .05)[0] - P(q - .05)[0]; d[2] = 0; d /= np.linalg.norm(d); eye = at - d * (19 - 5 * u) + [0, 0, 12.5 - 4. * u]; pts.append((q, tuple(eye), tuple(at * .55 + p1 * .45 + [0, 0, 2.]) if u < .5 else tuple(at * (1.05 - u) / 1. + p1 * (u - .05))))
    return burning_town(s, a, b, pts, 24, hand=.8, shake=[(192.8, .3, .8)])
@shot('14 the spire', CHURCH[0], 198)
def spire(s, a, b): return burning_town(s, a, b, [(a, (128, 164, 14), (80, 106, 20)), (b, (142, 182, 20), (70, 94, 24))], 24, shake=[(a, 2.2, 2.2)])
@shot('14 he laughs', 198, 207)
def laughs(s, a, b): return burning_town(s, a, b, [(a, (22, -86, 8), (0, S[1], 33)), (b, (15, -74, 7), (0, S[1], 38))], 24, shake=[(198.9, .5, 1), (201.2, .4, 1), (203.6, .4, 1)])
@shot('14 newent burns', 207, 224)
def burns(s, a, b): return burning_town(s, a, b, [(a, (104, -118, 44), (14, 18, 22)), (b, (130, -146, 58), (32, 44, 22))], 26)
ANNOUNCE = 'The Forsaken has returned.\nThe destruction of Newent is complete,\nas was prophesied.'
@shot('15 the announcement', 224, 237)
def announce(s, a, b): return card(s, a, b, ANNOUNCE, a + 1.5, b - 1.6)
def card(s, a, b, text, t0, t1, size=.62):
    '''Words on black that burn in and go out again.'''
    s = film_scene(s, a, b, fog=0, snow=0, sky=0., exposure=.4); s['room'] = 1.; c = own(s); cu = bpy.data.curves.new('Words', 'FONT'); cu.body = text; cu.font = bpy.data.fonts.load(f'{where.FONTS}/IMFell.ttf', check_existing=True); cu.align_x = cu.align_y = 'CENTER'; cu.size = size; cu.space_line = 1.25; cu.space_character = 1.06; m = bpy.data.materials.new('Words'); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); P = nt.add('ShaderNodeNewGeometry').outputs['Position']; no = nt.noise(P, 2.6, 6, .62); f = nt.attr('show', 'OBJECT').outputs['Fac']; d = nt.m('SUBTRACT', nt.m('MULTIPLY', f, 1.5), no); w = nt.ss(d, 0, .10); hot = nt.m('MULTIPLY', nt.ss(d, 0, .05), nt.ss(d, .30, .08))
    nt.put(nt.add('ShaderNodeOutputMaterial').inputs[0], nt.add('ShaderNodeMixShader', {0: w, 1: nt.add('ShaderNodeBsdfTransparent').outputs[0], 2: nt.add('ShaderNodeEmission', {'Color': nt.mix(hot, (.80, .74, .62), (1, .22, .03)), 'Strength': nt.m('ADD', .85, nt.m('MULTIPLY', hot, 5))}).outputs[0]}).outputs[0]); cu.materials.append(m); o = bpy.data.objects.new('Words', cu); o.rotation_euler = (math.pi / 2, 0, 0); o['show'] = 0.; c.objects.link(o); key(o, '["show"]', [(fr(t0), 0.), (fr(t0 + 2.2), 1.), (fr(t1 - 1.6), 1.), (fr(t1), 0.)]); shoot(s, 'Words', [(a, (0, -10, 0), (0, 0, 0)), (b, (0, -9.4, 0), (0, 0, 0))], 30); return s
@shot('16 the globe', 237, 290)
def closing(s, a, b):
    import globe; s = above(s, a, b, moon=.7, fog=0., exposure=1.35); s['rim'] = 1.; s['haze'] = 1.; s['room'] = 1.; s['sky'] = .8; c = own(s); gl, lit = globe.build(c); gl['up'] = 378.; gl['edge'] = 0.; soot(gl); key(gl, '["soot"]', [(fr(a + 4), 0.), (fr(b - 10), .8), (fr(b - 4.6), 1.)])
    for l, e in lit: key(l, 'energy', [(fr(a), e * .32), (fr(b - 14), e * .32), (fr(b - 4.4), 0.)])
    shoot(s, 'Globe', [(a, (64, -190, 190), (56, 80, 12)), (a + 9, (62, -330, 290), (57, 110, 30)), (a + 24, (58, -640, 330), (58, 142, 70)), (b, (58, -900, 300), (58, 142, 95))], 27); H.into(s, c, True); zg = N._ground_grid(); fire.burning(c, s.camera, N.HITS, zg, k=.6); r = np.random.default_rng(8); far = [(200., x, y, 24) for x, y in zip(r.uniform(-150, 260, 40), r.uniform(-60, 340, 40)) if math.hypot(x - 58, y - 142) < 225]; fire.burning(c, s.camera, far, zg, 5, .7); fire.flashes(c, s, N.HITS[::3], zg, 2.4)
    for k in ('Town litter', 'Town lights'): leave_out(s, k)
    key(s.view_settings, 'exposure', [(fr(b - 9), 1.35), (fr(b - 4), -9.)]); return s
def soot(g):
    '''Smoke gathers on the inside of the glass until nothing is seen through it.'''
    g['soot'] = 0.; nt = NT(g.data.materials[0].node_tree); out = next(n for n in nt.n if n.type == 'OUTPUT_MATERIAL'); src = out.inputs['Surface'].links[0].from_socket; P = nt.add('ShaderNodeNewGeometry').outputs['Position']; k = nt.attr('soot', 'OBJECT').outputs['Fac']; q = nt.add('ShaderNodeVectorMath', {0: P, 1: nt.add('ShaderNodeCombineXYZ', {2: nt.m('MULTIPLY', nt.attr('time', 'VIEW_LAYER').outputs['Fac'], -2.2)}).outputs[0]}).outputs[0]; n = nt.noise(q, .013, 7, .62); a = nt.ss(nt.m('SUBTRACT', nt.m('MULTIPLY', k, 1.35), n), -.05, .28); a = nt.m('MULTIPLY', a, nt.add('ShaderNodeLightPath').outputs['Is Camera Ray']); nt.put(out.inputs['Surface'], nt.add('ShaderNodeMixShader', {0: nt.m('MULTIPLY', a, .985), 1: src, 2: nt.add('ShaderNodeEmission', {'Color': (.0035, .0022, .0022, 1)}).outputs[0]}).outputs[0])
def FILE(name): return 'newent.blend' if name[:2] in ('06', '07', '08', '09', '10', '11', '12', '13', '14', '16') else None
def make(names=None):
    ORDER.sort(key=lambda o: o[1])
    for n, a, b in ORDER:
        if names is None or any(k in n for k in names): SHOTS[n](n, a, b)
