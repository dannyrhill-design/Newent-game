"""Cloth in the wind for the fair of the Hero ending, and for the town's streets. Blender 5.3.1 alone, no other file needed.

    blender -b --factory-startup --python fair_cloth.py -- KIND OUTFOLDER [seed] [seconds] [rough]

KIND: flag (1.5 x 0.9 m), castle-flag (2.6 x 1.3 m), streamer (3.2 m, tapering), bunting-8, bunting-12 (string between two points that far apart),
banner (4.6 x 0.7 m sign on ropes), awning (stall, 2.6 m), gazebo (3.5 m square), marquee (6 x 10 m, walls on the long sides).
Breezy summer day with gusts; every seed is another wind. Writes OUTFOLDER/KIND-SEED.abc (centimetres, Z up, 30 a second, goes round without a jump, with UV), .json, and -preview.npz.
Wind blows along +X. Poles, ropes and frames are not in the file; `fixed` in the json has the points, in metres, where they hold the cloth."""
import bpy, sys, os, json, time, math, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; KIND, OUT = a[0], os.path.abspath(a[1]); seed = int(a[2]) if len(a) > 2 else 1; SECS = float(a[3]) if len(a) > 3 else 12.; ROUGH = 2. if 'rough' in a else 1.; rng = np.random.default_rng(seed * 101 + sum(map(ord, KIND))); os.makedirs(OUT, exist_ok=True)
LEAD, N, MELT = 60, int(SECS * 30), 45; s = (bpy.ops.wm.read_factory_settings(use_empty=True), bpy.context.scene)[1]; s.render.fps = 30; s.frame_start = 1; s.frame_end = LEAD + N + MELT
V, F, UV, PIN, off = [], [], [], [], 0
def sheet(at, nu, nv, pinned, keep=lambda u, v: True, uv=None):
    """A grid: at(u, v) with u, v from 0 to 1 gives its place, pinned(u, v) what is held (0 to 1)."""
    global off
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); P = np.array([at(x, y) for x, y in zip(u.ravel(), v.ravel())], float); V.append(P); PIN.append(np.array([float(pinned(x, y)) for x, y in zip(u.ravel(), v.ravel())])); UV.append(np.stack([u.ravel(), v.ravel()], 1) if uv is None else np.array([uv(x, y) for x, y in zip(u.ravel(), v.ravel())])); i = np.arange(nu * nv).reshape(nu, nv) + off
    for j in range(nu - 1):
        for k in range(nv - 1):
            if keep((j + .5) / (nu - 1), (k + .5) / (nv - 1)): F.append((i[j, k], i[j + 1, k], i[j + 1, k + 1], i[j, k + 1]))
    off += nu * nv
n = lambda metres, cell: max(3, int(round(metres / (cell * ROUGH))) + 1); near = lambda x, step, tol: abs(x / step - round(x / step)) * step < tol
SWING = None; WIND, MASS, TENS, BEND, AIR = 3.2, .12, 18., .03, 1.
if KIND in ('flag', 'castle-flag'):
    w, h = (1.5, .9) if KIND == 'flag' else (2.6, 1.3); q = .038; nv = n(h, q); sheet(lambda u, v: (u * w * .985, .012 * math.sin(u * 9 + v * 2), v * h), n(w, q), nv, lambda u, v: u == 0)
elif KIND == 'streamer': sheet(lambda u, v: (u * 3.15, .02 * math.sin(u * 14), (v - .5) * (.42 * (1 - u) + .09)), n(3.2, .035), 11, lambda u, v: u == 0); WIND = 2.
elif KIND.startswith('bunting'):
    L = float(KIND.split('-')[1]); sag = L * .055; k = int(L / .34); line = lambda y: -4 * sag * (y / L) * (1 - y / L)
    for j in range(k):                                                                        # one three-cornered flag after another, sewn to the cord along the top
        y0 = (j + .5) * L / k - .12; lean = rng.uniform(-.02, .02); sheet(lambda u, v: (.004 * math.sin(7 * v + j), y0 + .24 * (.5 + (u - .5) * max(1 - v, .03)) + lean * v, line(y0 + .24 * u) * (1 - v) + line(y0 + .12) * v - .31 * v), max(7, int(11 / ROUGH)), max(8, int(13 / ROUGH)), lambda u, v: v == 0, uv=lambda u, v: ((j + .5 + (u - .5) * (1 - v)) / k, 1 - v))
    SWING = lambda P: (sag * 4 * (P[:, 1] / L) * (1 - P[:, 1] / L), np.sin(2 * np.pi * P[:, 1] / L) * sag * .5); WIND, MASS, BEND = 1.3, .05, .01
elif KIND == 'banner': sheet(lambda u, v: (.03 * math.sin(math.pi * u), (u - .5) * 4.55, v * .7), n(4.6, .035), n(.7, .035), lambda u, v: (v > .97 and near(u * 4.55, 4.55 / 6, .02)) or (v < .03 and (u < .01 or u > .99 or near(u * 4.55, 4.55 / 2, .02)))); WIND, MASS, BEND = 1.6, .3, .1
elif KIND == 'awning':
    sheet(lambda u, v: (v * 1.35, (u - .5) * 2.6, 2.75 - .55 * v), n(2.6, .035), n(1.35, .035), lambda u, v: v < .01 or v > .985 or ((u < .01 or u > .99) and near(v, .5, .03)))
    sheet(lambda u, v: (1.35 + .01 * math.sin(u * 20), (u - .5) * 2.6, 2.2 - v * (.17 + .09 * abs(math.sin(u * math.pi * 8)))), n(2.6, .03), max(5, int(9 / ROUGH)), lambda u, v: v == 0); WIND, MASS, BEND = 1.5, .2, .06
elif KIND == 'gazebo':
    r, e, t = 1.75, 2.3, 3.75; C = [(r, -r), (r, r), (-r, r), (-r, -r)]
    for j in range(4):
        A, B = np.array(C[j]), np.array(C[(j + 1) % 4]); g = lambda u, v: np.append((A + (B - A) * u) * (1 - .96 * v), e + (t - e) * v ** 1.12 - .05 * math.sin(math.pi * u) * (1 - v) * v * 4); sheet(g, n(3.5, .07), n(2.3, .07), lambda u, v: u < .01 or u > .99 or v < .01 or v > .97, uv=lambda u, v: ((j + .5 + (u - .5) * (1 - .96 * v)) / 4, .2 + .8 * v))
        sheet(lambda u, v: np.append(A + (B - A) * u + (B - A)[::-1] * np.array([1, -1]) / 3.5 * .012, e - v * (.20 + .10 * abs(math.sin(u * math.pi * 9)))), n(3.5, .045), max(4, int(7 / ROUGH)), lambda u, v: v == 0, uv=lambda u, v: ((j + u) / 4, .2 * (1 - v)))
    WIND, MASS, BEND = 1.5, .22, .06
elif KIND == 'marquee':
    w, l, e, t = 3., 10., 2.2, 4.1
    for d in (-1, 1):
        sheet(lambda u, v: (d * w * (1 - v), (u - .5) * l, e + (t - e) * v - .07 * math.sin(math.pi * v) * abs(math.sin(u * math.pi * 4))), n(l, .1), n(3.55, .1), lambda u, v: v < .01 or v > .985 or near(u * l, l / 4, .05), uv=lambda u, v: (u, .5 + .5 * v))
        sheet(lambda u, v: (d * (w + .01), (u - .5) * l, e - .02 - v * (.22 + .1 * abs(math.sin(u * math.pi * 24)))), n(l, .07), max(4, int(6 / ROUGH)), lambda u, v: v == 0, uv=lambda u, v: (u, .5 - .1 * v))
        sheet(lambda u, v: (d * (w - .03) + .03 * math.sin(u * 61 + d), (u - .5) * l, (e - .05) * (1 - v) + .02), n(l, .09), n(e, .11), lambda u, v: v < .01 or (v > .985 and near(u * l, l / 10, .05)) or near(u * l, l / 4, .05) and near(v, .5, .03), uv=lambda u, v: (u, .4 - .4 * v))
    WIND, MASS, BEND = 1.6, .3, .08
else: raise SystemExit('unknown kind')
P = np.concatenate(V); pin = np.concatenate(PIN); uv = np.concatenate(UV); F = np.array(F); me = bpy.data.meshes.new(KIND); me.from_pydata(P.tolist(), [], F.tolist()); me.update(); l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', uv[np.array([x.vertex_index for x in me.loops])].ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new(KIND, me); s.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); g = o.vertex_groups.new(name='held'); [g.add([int(i)], float(pin[i]), 'REPLACE') for i in np.where(pin > 0)[0]]
T = np.arange(LEAD + N + MELT) / 30.; wave = lambda lo, hi, k: sum(rng.uniform(.5, 1) * np.sin(2 * np.pi * (rng.uniform(lo, hi) * T + rng.random())) for _ in range(k)) / (k * .55)   # slow, never repeating
gust = np.clip(.78 + .38 * wave(.06, .32, 4) + .14 * wave(.5, 1.3, 4), .18, 1.6) * np.clip(T / 1.2, 0, 1); turn = .28 * wave(.04, .22, 4)
def keys(holder, path, x, index=-1):                                                       # one key a picture, written in one go
    holder.keyframe_insert(path, frame=1, index=index); act = holder.id_data.animation_data.action; c = next(f for L in act.layers for st in L.strips for b in st.channelbags for f in b.fcurves if f.data_path.endswith(path) and (index < 0 or f.array_index == index)) if hasattr(act, 'layers') else act.fcurves[-1]; c.keyframe_points.clear(); c.keyframe_points.add(len(x)); c.keyframe_points.foreach_set('co', np.stack([np.arange(1, len(x) + 1), x], 1).ravel()); c.update()
if SWING:                                                                                  # the cord sways with the gusts, its flags hang from it
    sw, second = SWING(P); o.shape_key_add(name='rest'); th = np.zeros(len(T)); q = vel = 0.
    for i in range(len(T)): vel += (38. * (.42 * gust[i] ** 2 - q) - 2.2 * vel) / 30; q += vel / 30; th[i] = q
    two = .35 * wave(.5, 1.1, 3) * gust
    for name, D, x in (('side', np.stack([sw, 0 * sw, 0 * sw], 1), np.sin(th)), ('up', np.stack([0 * sw, 0 * sw, sw], 1), 1 - np.cos(th)), ('wave', np.stack([second, 0 * sw, 0 * sw], 1), two)):
        k = o.shape_key_add(name=name); k.data.foreach_set('co', (P + D).ravel()); k.slider_min, k.slider_max = -2, 2; keys(k, 'value', x)
def field(kind, **kw): bpy.ops.object.effector_add(type=kind, location=(-3, 0, 1)); e = bpy.context.object; [setattr(e.field, k, v) for k, v in kw.items()]; return e
K = WIND * 420.; w = field('WIND', flow=0., noise=.6, seed=seed); w.rotation_euler = (0, math.pi / 2, 0); w.rotation_mode = 'XYZ'; keys(w.field, 'strength', K * gust ** 2); keys(w, 'rotation_euler', turn, 2)
tb = field('TURBULENCE', size=.55, noise=.5, seed=seed + 50, flow=0.); tb.field.use_global_coords = False; keys(tb.field, 'strength', K * .35 * gust ** 2); keys(tb, 'location', -3 + np.cumsum(gust) * 4.5 / 30, 0)   # eddies carried along by the wind
bpy.context.view_layer.objects.active = o; m = o.modifiers.new('Cloth', 'CLOTH'); c = m.settings; c.quality = 6 if ROUGH > 1 else 12; c.mass = MASS / 12 * ROUGH ** 2   # Blender weighs every point, so a finer net needs lighter points
c.air_damping = AIR; c.tension_stiffness = c.compression_stiffness = TENS; c.shear_stiffness = TENS * .4; c.bending_stiffness = BEND; c.tension_damping = c.compression_damping = 4; c.shear_damping = 3; c.bending_damping = .4; c.vertex_group_mass = 'held'; c.pin_stiffness = 1
cs = m.collision_settings; cs.use_self_collision = KIND in ('flag', 'castle-flag')   # the others hang taut or apart; cs.self_distance_min = .006; cs.self_friction = 2; cs.collision_quality = 3; m.point_cache.frame_start = 1; m.point_cache.frame_end = LEAD + N + MELT
t0 = time.time(); dg = bpy.context.evaluated_depsgraph_get(); X = np.empty((N + MELT, len(P), 3), 'f4')
for f in range(1, LEAD + N + MELT + 1):
    s.frame_set(f); ev = o.evaluated_get(dg).data; b = np.empty(len(P) * 3, 'f4'); ev.vertices.foreach_get('co', b)
    if f > LEAD: X[f - LEAD - 1] = b.reshape(-1, 3)
    if f % 60 == 0: print(KIND, seed, 'picture', f, 'of', LEAD + N + MELT, round(time.time() - t0), 's', flush=True)
k = np.linspace(0, 1, MELT + 1)[:-1]; k = (k * k * (3 - 2 * k))[:, None, None]; X[:MELT] = X[N:] * (1 - k) + X[:MELT] * k; X = X[:N]                     # the end runs into the beginning, so that it can go round
E = me.edges; ed = np.empty(len(E) * 2, int); E.foreach_get('vertices', ed); ed = ed.reshape(-1, 2); L0 = np.linalg.norm(P[ed[:, 0]] - P[ed[:, 1]], axis=1); ok = L0 > 1e-5; st = np.array([np.percentile(np.linalg.norm(x[ed[ok, 0]] - x[ed[ok, 1]], axis=1) / L0[ok], 99) for x in X[::10]]); speed = np.linalg.norm(np.diff(X, axis=0), axis=2) * 30
R = dict(kind=KIND, seed=seed, pictures=N, points=len(P), squares=len(F), seconds=round(time.time() - t0), stretch_99=round(float(st.max()), 3), fastest=round(float(speed.max()), 1), middle_speed=round(float(np.median(speed)), 2), finite=bool(np.isfinite(X).all()), fixed=P[pin > 0][::max(1, int((pin > 0).sum() / 60))].round(3).tolist())
np.savez_compressed(f'{OUT}/{KIND}-{seed}-preview.npz', P=X[::30].astype('f2'), F=F, uv=uv.astype('f2'), run=X[300:330:3].astype('f2') if N >= 330 else X[:30:3].astype('f2')); m.show_viewport = m.show_render = False
def baked(scene, *_): i = min(max(scene.frame_current - 1, 0), N - 1); q.data.vertices.foreach_set('co', X[i].ravel()); q.data.update()
q = bpy.data.objects.new(f'{KIND}-{seed}', me.copy()); q.data.shape_keys and q.shape_key_clear(); [bpy.data.objects.remove(x) for x in list(s.objects)]; s.collection.objects.link(q); bpy.app.handlers.frame_change_pre.append(baked); q.select_set(True); bpy.context.view_layer.objects.active = q; s.frame_end = N; s.frame_set(1)
md = q.modifiers.new('moving', 'WAVE'); md.height = 0                                         # makes the exporter write every picture
bpy.ops.wm.alembic_export(filepath=f'{OUT}/{KIND}-{seed}.abc', start=1, end=N, selected=True, uvs=True, normals=False, packuv=False, apply_subdiv=False, global_scale=100)
R['megabytes'] = round(os.path.getsize(f'{OUT}/{KIND}-{seed}.abc') / 1e6, 1); json.dump(R, open(f'{OUT}/{KIND}-{seed}.json', 'w')); print({k: v for k, v in R.items() if k != 'fixed'}, flush=True)
