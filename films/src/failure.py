"""The film for when the hour runs out, shot by shot. Its own clock, from 0."""
from kit import *
import statues, room, fire, triumph
SHOTS, ORDER = {}, []; t = 0.
for i, d in enumerate((3.2, 2.8, 2.5, 2.2, 2.0, 1.8, 1.5)):
    n = f'01 dust {i + 1} {statues.ROOMS[i][0]}'; ORDER.append((n, t, t + d)); SHOTS[n] = (lambda i: lambda s, a, b: statues.crumble(s, a, b, i, a + (.9 if i < 2 else .45)))(i); t += d
t = round(t, 3)
def fall(m, r):
    """The dome goes first, from its crown outwards, then the walls and pillars all round."""
    d = np.hypot(m[:, 0], m[:, 1]); up = m[:, 2] > 4.3; a = np.arctan2(m[:, 1], m[:, 0]); w = np.where(up, 21.5 + d * .50 + 1.6 * np.sin(a * 2 + 1) + r.exponential(.9, len(m)), 25.5 + (np.sin(a * 1.5) + 1) * 2.4 - m[:, 2] * .22 + r.exponential(.5, len(m))); w = np.where((m[:, 2] < .3) | ((np.hypot(m[:, 0], m[:, 1]) < 5.2) & (m[:, 2] < 1.4)), 1e9, w); return w, np.c_[-m[:, :2] * .10 * r.uniform(0, 1.5, (len(m), 1)) + r.normal(0, .5, (len(m), 2)), r.uniform(-1, .3, len(m))]
def quake(name, a, b, pts, lens, **k):
    s = film_scene(name, a, b, fog=0, snow=0, sky=0., exposure=.9 if a > 26 else 1.75, look='AgX - Medium High Contrast'); c = bpy.data.collections.get('Falling chamber')
    s['room'] = 1.
    if not c:
        import rooms; c = bpy.data.collections.new('Falling chamber'); w = rooms.hub(); s.collection.children.link(w); bpy.context.window.scene = s; bpy.context.view_layer.update()
        for o in [o for o in w.objects if o.type == 'MESH']:
            n = rooms.base(o.name); small = n in ('candles', 'femur', 'skull', 'iron')
            if n in ('petalfall', 'Basin', 'velvet', 'wax', 'stone', 'inlay'): c.objects.link(o)
            else:
                x = shatter(o.name + ' falls', Flat(o), c, fall, 9. if small else .95, .8 if not small else 9., .30 if n in ('ashlar', 'goldmosaic') else 0, sum(map(ord, o.name)) % 97, lambda x, y: np.where(np.hypot(x, y) < 2, -.5, 0.))
                if n in ('ashlar', 'goldmosaic'): x.data.materials.append(room.surface('Chamber stone', (.42, .38, .34), .8, tex=room.STONE, size=2.6)); m = x.modifiers['Thick']; m.material_offset = m.material_offset_rim = 1
        s.collection.children.unlink(w)
    s.collection.children.link(c); c = triumph.own(s); shoot(s, name, pts, lens, hand=1., shake=[(q, v, 2.4) for q, v in ((16, 1.6), (18, 1.3), (20, 1.8), (21.6, 2.4), (23.5, 2.2), (25.5, 2.8), (27.5, 2.6), (29.5, 3.), (31.5, 3.2)) if q < b])
    import rooms; rooms.light(s, c, 'hub', .8, .5, out=24.5, steady=[(0, 1), (16, 1), (16.3, .4), (17, 1), (18.1, .3), (19, .8), (21.5, .5), (24, .5), (28, .3), (99, .25)]); l = spot(c, (0, 0, 14), (0, 0, 0), (.62, .70, 1), 1, .55, .7, .5, 'Light from above'); q = lamp(c, (0, 0, 5.), (.60, .62, .80), 26, 3., 'Air of the room'); q.data.use_shadow = False; flicker(l, s, 650, [(0, 0), (22.3, 0), (24.5, 1), (99, 1)], .05); r = np.random.default_rng(5); n = 1000; q = r.uniform(0, 6.283, n); d = 10.4 * np.sqrt(r.uniform(0, 1, n)); w = r.uniform(16, 33, n); fire.puffs('Falling dust', c, s.camera, 'dust', np.c_[d * np.cos(q), d * np.sin(q), np.minimum(r.uniform(2, 9, n), 8.6 - d * .33)], w, w + .4, r.uniform(2.5, 5, n), np.c_[r.normal(0, 1, (n, 2)), r.uniform(-4, -1, n)], (1.6, r.uniform(4., 7.5, n)), heat=.62, phase=0., seed=5); return s
def shot(n, a, b):
    ORDER.append((n, a, b)); return lambda f: SHOTS.setdefault(n, f)
@shot('02 the ground shakes', t, 21.5)
def q1(s, a, b): return quake(s, a, b, [(a, (7.8, -5.0, 1.7), (-1, 1, 3.6)), (b, (7.0, -5.8, 1.6), (0, 0, 5.4))], 20)
@shot('02 the dome falls in', 21.5, 27)
def q2(s, a, b): return quake(s, a, b, [(a, (3.4, -7.6, 1.0), (0, 0, 7)), (b, (4.6, -8.2, 1.2), (0, 0, 3.5))], 18)
@shot('02 all of it falls', 27, 34)
def q3(s, a, b):
    s = quake(s, a, b, [(a, (-8.4, -3.2, 5.6), (1, 1, 2.2)), (b, (-7.0, -7.4, 8.5), (0, 0, 1))], 20); key(s.view_settings, 'exposure', [(fr(32.4), .9), (fr(33.6), -1.2), (fr(b) - 1, -9.)]); return s
@shot('03 the words', 34, 48)
def words(s, a, b): return triumph.card(s, a, b, 'You have failed.\nThe Forsaken is dead.', 36.4, 45., .8)
def FILE(n): return None
def make(names=None):
    for n, a, b in ORDER:
        if names is None or any(k in n for k in names): SHOTS[n](n, a, b)
