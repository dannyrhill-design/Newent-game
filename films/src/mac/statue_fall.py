"""A statue of the Forsaken cracks and bursts (epic failure, 9 to 31 s). Blender 5.3.1 alone.

    blender -b --factory-startup --python statue_fall.py -- statue.npz OUTFOLDER height [seconds] [burst m/s] [seed]

height: 3.6 for the six that point, 7 for the pool's (the figure in the file is scaled to it; he stands on z = 0, on a plinth of .45 m).
Cracks run out from the burst for .7 s, in which the pieces shift by millimetres; then he bursts there, and the rest follows within half a
second and falls. Writes statue-moves.npz: place and turn of every piece on every picture, 30 a second, and `free`, when each lets go."""
import bpy, sys, os, json, time, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; D = np.load(a[0]); OUT = a[1]; BIG = float(a[2]); SEC = float(a[3]) if len(a) > 3 else 4.; BLAST = float(a[4]) if len(a) > 4 else 7.; rng = np.random.default_rng(int(a[5]) if len(a) > 5 else 1); os.makedirs(OUT, exist_ok=True)
FPS = 30; N = int(SEC * FPS); SUB = 20; CRACK = 21; TALL = 2.26; k = BIG / TALL; C, W, H, HO = D['C'] * k, D['W'] * k ** 3, D['H'] * k, D['HO']; B = D['BURST'] * k; n = len(C)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = FPS; s.frame_start = 1; s.frame_end = N + 1
bpy.ops.rigidbody.world_add(); w = s.rigidbody_world; w.substeps_per_frame = SUB; w.solver_iterations = 25; w.point_cache.frame_start = 1; w.point_cache.frame_end = N + 2; col = bpy.data.collections.new('Pieces'); s.collection.children.link(col); w.collection = col
def body(o, kind, mass=1., shape='CONVEX_HULL'):
    col.objects.link(o); b = o.rigid_body; b.type = kind; b.mass = mass; b.collision_shape = shape; b.friction = .75; b.restitution = .12; b.use_margin = True; b.collision_margin = .002; b.linear_damping = .02; b.angular_damping = .08; return b
def block(c, size):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); s.collection.objects.unlink(o); body(o, 'PASSIVE', shape='BOX')
PL = .45 if BIG < 5 else .1; block((0, 0, -PL - 2), (60, 60, 4)); r = 1.05 * BIG / 3.6; block((0, 0, -PL / 2), (2 * r, 2 * r, PL))
out = C - B; d = np.linalg.norm(out, axis=1); far = d / BIG; t = CRACK + np.round(far * 20 + rng.uniform(0, 3, n)).astype(int); t = np.where(C[:, 2] < .16 * BIG, t + rng.integers(4, 14, n), t); u = out / (d[:, None] + 1e-9); front = np.array([0, -1, 0.])
v = (u + front * .35 + [0, 0, .3]) * (BLAST * np.exp(-(far / .22) ** 2) * rng.uniform(.45, 1.3, n) * np.clip((.02 / np.maximum(W, 1e-5)) ** .18, .6, 1.5))[:, None] + rng.normal(0, .12, (n, 3)); ax = rng.normal(size=(n, 3))
O = []
for i in range(n):
    me = bpy.data.meshes.new(f'p{i}'); me.from_pydata(((H[HO[i]:HO[i + 1]] - C[i]) * .985).tolist(), [], []); import bmesh; bm = bmesh.new(); bm.from_mesh(me); h = bmesh.ops.convex_hull(bm, input=bm.verts); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(f'p{i}', me); o.location = C[i]; b = body(o, 'ACTIVE', max(.05, W[i] * 2600)); f = int(t[i]); b.kinematic = True; b.keyframe_insert('kinematic', frame=f); b.kinematic = False; b.keyframe_insert('kinematic', frame=f + 1)
    crack = 3 + far[i] * 24; shift = u[i] * .012 * BIG / 3.6 * rng.uniform(.3, 1.4); tilt = ax[i] / np.linalg.norm(ax[i]) * rng.uniform(.003, .018)          # first the cracks open
    for fr, p, q in ((1, 0, 0), (crack, 0, 0), (crack + 2, .5, .5), (f - 1, 1, 1)): o.location = C[i] + shift * p; o.rotation_euler = tilt * q; o.keyframe_insert('location', frame=fr); o.keyframe_insert('rotation_euler', frame=fr)
    o.location = C[i] + shift + v[i] / FPS * 2; o.keyframe_insert('location', frame=f + 1); o.rotation_euler = tilt + ax[i] * np.linalg.norm(v[i]) * .5 / FPS; o.keyframe_insert('rotation_euler', frame=f + 1)
    for fc in o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        if 'kinematic' not in fc.data_path:
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    O.append(o)
L = np.zeros((N + 1, n, 3), 'f4'); Q = np.zeros((N + 1, n, 4), 'f4'); t0 = time.time()
for f in range(N + 1):
    s.frame_set(f + 1); bpy.context.evaluated_depsgraph_get()
    for i, o in enumerate(O): m = o.matrix_world; L[f, i] = m.translation; Q[f, i] = m.to_quaternion()
    if f % 5 == 0: open(OUT + '/progress.txt', 'w').write(f'picture {f} of {N}, {time.time() - t0:.0f} s\n')
fl = (Q[1:] * Q[:-1]).sum(2) < 0; Q[1:] *= np.where(np.cumsum(fl, 0) % 2, -1, 1)[..., None]; sp = np.linalg.norm(np.diff(L, axis=0), axis=2) * FPS
np.savez_compressed(OUT + '/statue-moves.tmp.npz', place=L - C[None].astype('f4'), turn=Q, free=t, scale=k); os.replace(OUT + '/statue-moves.tmp.npz', OUT + '/statue-moves.npz')
R = dict(pieces=n, pictures=N + 1, seconds=round(time.time() - t0), fell=round(float((np.linalg.norm(L[-1] - C, axis=1) > .15 * k).mean()), 3), fastest=round(float(np.percentile(sp.max(0), 99)), 1), height_left=round(float(L[-1, :, 2].max()), 2), lost=int((~np.isfinite(L[-1]).all(1)).sum()), below_ground=int((L[-1, :, 2] < -PL - .2).sum()), still_moving=round(float((sp[-1] > .3).mean()), 3))
json.dump(R, open(OUT + '/check.json', 'w'), indent=1); print(R, flush=True)
