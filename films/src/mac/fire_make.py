"""Fire and smoke as volumes (Triumph and the epic failure). Blender 5.3.1 alone, no other file needed.

    blender -b --factory-startup --python fire_make.py -- KIND OUTFOLDER [cells along the longest side] [seconds] [seed]

KIND: burst (the magma strikes the church tower: fireball, then black smoke; 44 m), statue (fire breaks out of a statue; 7 m),
house (a burning roof in the wind, goes on and on; 16 m), ball (fire and smoke that a flying lump of magma drags along; 20 m).
Writes OUTFOLDER/data/fluid_data_NNNN.vdb, one for every picture (30 a second): density, flame, temperature, velocity; check.json, and preview.npz,
ten coarse pictures of it for looking at elsewhere."""
import bpy, sys, os, json, time, glob, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; KIND, OUT = a[0], os.path.abspath(a[1]); RES = int(a[2]) if len(a) > 2 else 64; SECS = float(a[3]) if len(a) > 3 else dict(burst=5, statue=3, house=8, ball=4)[KIND]; seed = int(a[4]) if len(a) > 4 else 1; rng = np.random.default_rng(seed); N = int(SECS * 30); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 30; s.frame_start = 1; s.frame_end = N
BOX = dict(burst=((0, 0, 20), (44, 44, 46)), statue=((0, 0, 3.2), (6, 6, 7)), house=((3.5, 0, 8.5), (18, 12, 18)), ball=((0, 0, 0), (20, 7, 7)))[KIND]
bpy.ops.mesh.primitive_cube_add(size=1, location=BOX[0]); dom = bpy.context.object; dom.name = 'Room'; dom.scale = BOX[1]; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); m = dom.modifiers.new('Fluid', 'FLUID'); m.fluid_type = 'DOMAIN'; d = m.domain_settings; d.domain_type = 'GAS'; d.cache_type = 'ALL'; d.cache_directory = OUT; d.cache_frame_start = 1; d.cache_frame_end = N; d.cache_data_format = 'OPENVDB'; d.openvdb_cache_compress_type = 'BLOSC'; d.openvdb_data_depth = '16'; d.resolution_max = RES
d.use_adaptive_domain = False; d.use_adaptive_timesteps = True; d.timesteps_max = 12; d.timesteps_min = 2; d.cfl_condition = 1.5
for k in ('front', 'back', 'left', 'right', 'top', 'bottom'): setattr(d, f'use_collision_border_{k}', KIND in ('burst', 'statue', 'house') and k == 'bottom')
d.use_dissolve_smoke = KIND == 'ball'; d.dissolve_speed = 70; d.use_noise = False
SET = dict(burst=(.0, 3.4, .07, .42, 1.6, 3.2, 1.5), statue=(.0, 1.7, .10, .45, 1.5, 3.2, .6), house=(.0, 4.2, .10, .75, 1.45, 3.0, .9), ball=(.0, .25, .5, .5, 1.4, 2.6, .6))[KIND]; d.alpha, d.beta, d.vorticity, d.burning_rate, d.flame_ignition, d.flame_max_temp, d.flame_smoke = SET; d.flame_vorticity = .8 if KIND == 'ball' else .15   # more than this tears the clouds into splinters (first tests, 2 January)
def source(name, mesh, fuel, temp, smoke, when, v=(0, 0, 0), out=0., kind='BOTH', size=None):
    o = bpy.data.objects.new(name, mesh); s.collection.objects.link(o); md = o.modifiers.new('Fluid', 'FLUID'); md.fluid_type = 'FLOW'; f = md.flow_settings; f.flow_type = kind; f.flow_behavior = 'INFLOW'; f.temperature = temp; f.density = smoke; f.fuel_amount = fuel; f.use_initial_velocity = True; f.velocity_coord = v; f.velocity_normal = out; f.surface_distance = .6; f.volume_density = 1. if KIND != 'house' else 0.
    f.use_inflow = when[0] <= 0; f.keyframe_insert('use_inflow', frame=1)
    for t, on in ((when[0], True), (when[1], False)):
        if 0 < t < SECS: f.use_inflow = on; f.keyframe_insert('use_inflow', frame=int(t * 30) + 1)
    return o, f
def ball(r, knobs=.25, sub=3):
    import bmesh; me = bpy.data.meshes.new('Lump'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); bm.to_mesh(me); bm.free(); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); k = rng.normal(size=(4, 3)) * 3; h = rng.uniform(0, 6, 4); P *= (r * (1 + knobs * np.sin(P @ k.T + h).sum(1) / 2))[:, None]; me.vertices.foreach_set('co', P.ravel()); me.update(); return me
if KIND == 'burst':
    for i in range(14):                                                              # pockets of fire that go off one after another, outwards
        u = rng.normal(size=3); u[2] = abs(u[2]) * .7; u /= np.linalg.norm(u); t = .05 + .03 * i * rng.uniform(.5, 1.2) if i else 0; o, f = source(f'Pocket {i}', ball(rng.uniform(1.5, 2.9)), rng.uniform(2.2, 3.4), 3, 1.6, (t, t + rng.uniform(.10, .2)), tuple(u * rng.uniform(9, 22)), rng.uniform(4, 9)); o.location = np.array([0, 0, 14.]) + u * rng.uniform(0, 2.2)
    for i in range(7): g = rng.uniform(0, 6.28); r = rng.uniform(2, 9); o, f = source(f'Rubble fire {i}', ball(rng.uniform(.8, 1.5)), 1., 2, 1.4, (rng.uniform(.5, 1.8), 99), (0, 0, 2)); o.location = (r * np.cos(g), r * np.sin(g), .8)
elif KIND == 'statue':
    for i in range(16): z = .6 + 2.9 * rng.random(); g = rng.uniform(0, 6.28); t = .7 + abs(z - 2.1) * .16 + rng.uniform(0, .05); u = np.array([np.cos(g), np.sin(g), rng.uniform(-.1, .7)]); o, f = source(f'Crack {i}', ball(rng.uniform(.13, .32)), rng.uniform(1.2, 2.2), 3, .8, (t, t + rng.uniform(.12, .5)), tuple(u * rng.uniform(3, 8)), 1.5); o.location = (.18 * np.cos(g), .18 * np.sin(g), z)
elif KIND == 'house':
    for i in range(22): o, f = source(f'Roof {i}', ball(rng.uniform(.3, .75), .4), rng.uniform(.7, 1.5), 2, .9, (-1, 999), (.2, 0, rng.uniform(2, 4.5))); o.location = (rng.uniform(-3.2, 3.2), rng.uniform(-2.4, 2.4), rng.uniform(.5, 1.6)); [(setattr(f, 'fuel_amount', rng.uniform(.3, 1.7)), f.keyframe_insert('fuel_amount', frame=q)) for q in range(1, N + 1, int(rng.integers(9, 22)))]
    bpy.ops.object.effector_add(type='WIND', location=(-9, 0, 5), rotation=(0, 1.5708, 0)); w = bpy.context.object.field; w.strength = .08; w.noise = .6; w.flow = 0
else:
    o, f = source('Lump', ball(.95, .2), 1.8, 2.5, 1., (-1, 999), (-17, 0, 0), .8); o.location = (7.6, 0, 0); bpy.ops.object.effector_add(type='WIND', location=(9.9, 0, 0), rotation=(0, -1.5708, 0)); w = bpy.context.object.field; w.strength = 14; w.noise = 1; w.flow = 0
if KIND in ('burst', 'statue'): bpy.ops.object.effector_add(type='TURBULENCE', location=(0, 0, BOX[1][2] / 3)); w = bpy.context.object.field; w.strength = 1.6 if KIND == 'burst' else .5; w.size = BOX[1][0] / 9; w.flow = 0; w.seed = seed
open(OUT + '/progress.txt', 'w').write('begun\n'); t0 = time.time(); bpy.context.view_layer.objects.active = dom; dom.select_set(True); print('ready', KIND, RES, N, 'pictures', flush=True)
with bpy.context.temp_override(scene=s, active_object=dom, object=dom, selected_objects=[dom]): r = bpy.ops.fluid.bake_all()
v = sorted(glob.glob(OUT + '/data/*.vdb')); R = dict(kind=KIND, cells=RES, pictures=len(v), wanted=N, seconds=round(time.time() - t0), megabytes=round(sum(map(os.path.getsize, v)) / 1e6, 1), largest=round(max(map(os.path.getsize, v), default=0) / 1e6, 2)); json.dump(R, open(OUT + '/check.json', 'w'), indent=1); print(r, R, flush=True)

try:                                                                                  # ten coarse pictures, so that it can be looked at without the big files
    try: import openvdb as vdb
    except ImportError: import pyopenvdb as vdb
    keep = {}
    for j, i in enumerate(np.linspace(0, len(v) - 1, 10).astype(int)):
        for g in vdb.readAllGridMetadata(v[i]):
            if g.name in ('density', 'flame', 'heat', 'temperature'):
                q = vdb.read(v[i], g.name); lo, hi = q.evalActiveVoxelBoundingBox(); lo = np.minimum(lo, 0); A = np.zeros(tuple(int(max(x, 0)) + 1 for x in hi), 'f4'); q.copyToArray(A, ijk=(0, 0, 0)); k = max(1, int(np.ceil(max(A.shape) / 96))); n = [int(np.ceil(x / k)) * k for x in A.shape]; B = np.zeros(n, 'f4'); B[:A.shape[0], :A.shape[1], :A.shape[2]] = A; keep[f'{g.name}-{j}'] = B.reshape(n[0] // k, k, n[1] // k, k, n[2] // k, k).mean((1, 3, 5)).astype('f2'); keep[f'step-{j}'] = k
    np.savez_compressed(OUT + '/preview.npz', pictures=np.linspace(0, len(v) - 1, 10).astype(int), **keep); print('preview written')
except Exception as e: print('no preview:', repr(e), flush=True)
