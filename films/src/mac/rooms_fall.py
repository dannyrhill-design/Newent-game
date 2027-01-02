"""Eighty rooms in rings fall, ring by ring, into a bottomless pit (epic failure, 70 to 82 s). Blender 5.3.1 alone, no other file needed.

    blender -b --factory-startup --python rooms_fall.py -- OUTFOLDER [seconds: 13] [substeps: 8] [seed: 1] [share of the blocks: 1]

A room first tips towards the middle in one piece, for about a second, then comes apart. Writes OUTFOLDER/rooms.npz: H, HO hull points of each
block, C middles, ROOM which room (0 the hall in the middle), K kind (0 floor, 1 wall, 2 rock under it, 3 what stands in the room), place, turn, free,
and for each room RC its middle, RA which way it faces, RS its half sizes, TIP the picture in which it begins to go."""
import bpy, bmesh, sys, os, json, time, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; SEC = float(a[1]) if len(a) > 1 else 13.; SUB = int(a[2]) if len(a) > 2 else 8; rng = np.random.default_rng(int(a[3]) if len(a) > 3 else 1); SHARE = float(a[4]) if len(a) > 4 else 1.; os.makedirs(OUT, exist_ok=True); FPS = 30; N = int(SEC * FPS)
RINGS = [(0, 1, 9.), (21, 8, 8.), (40, 14, 8.5), (60, 21, 8.5), (81, 36, 8.5)]; BLOW = [.3, 1.9, 3.9, 5.9, 7.9]          # how far out, how many, half a room; the second the ring begins to go
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = FPS; s.frame_start = 1; s.frame_end = N + 1; s.gravity = (0, 0, -9.81)
bpy.ops.rigidbody.world_add(); w = s.rigidbody_world; w.substeps_per_frame = SUB; w.solver_iterations = 10; w.point_cache.frame_start = 1; w.point_cache.frame_end = N + 2; col = bpy.data.collections.new('Blocks'); s.collection.children.link(col); w.collection = col
H, C, K, RM, RC, RA, RS, TIP = [], [], [], [], [], [], [], []
def stone(M, at, c, half, kind, rough=.07):
    q = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float) * (1 - np.abs(rng.normal(0, rough, (8, 3))).clip(0, .35)); q = np.r_[q * [1, 1, .85], q * [.93, .93, 1]]; H.append(q * half @ M.T); C.append(np.asarray(c, float) @ M.T + at); K.append(kind); RM.append(len(RC) - 1)
for k, (R0, n, half) in enumerate(RINGS):
    for i in range(n):
        g = 6.2832 * i / n + k * .37; W, D, T = half * rng.uniform(.78, 1.05) if R0 else half, half * rng.uniform(.7, 1.) if R0 else half, 5.5; M = np.array([[np.cos(g), -np.sin(g), 0], [np.sin(g), np.cos(g), 0], [0, 0, 1]]); at = np.array([np.cos(g) * R0, np.sin(g) * R0, 0]); D = min(D, .93 * np.pi * (R0 - 3) / n) if R0 else D
        RC.append(at); RA.append(g); RS.append((W, D, T)); TIP.append(BLOW[k] + 1.5 * (.5 - .5 * np.cos(g - 2.4)) * (k > 0) + rng.uniform(0, .35))
        m = max(2, int(round(4 * SHARE ** .5)))
        for x in range(m):
            for y in range(m): stone(M, at, [(-1 + (2 * x + 1) / m) * W, (-1 + (2 * y + 1) / m) * D, -.35], [W / m, D / m, .35], 0); stone(M, at, [(-1 + (2 * x + 1) / m) * W * .96, (-1 + (2 * y + 1) / m) * D * .96, -1.5 - rng.uniform(.1, .6)], [W / m * .92, D / m * .92, rng.uniform(.7, 1.1)], 2, .18)
        for side in range(4):
            long = D if side < 2 else W
            for x in range(m + 1):
                for z in range(2): u = (-1 + (2 * x + 1) / (m + 1)) * long; c = [(1 if side == 0 else -1) * W, u] if side < 2 else [u, (1 if side == 2 else -1) * D]; hx = [.4, long / (m + 1) * .99] if side < 2 else [long / (m + 1) * .99, .4]; stone(M, at, [*c, T * (.25 + .5 * z)], [*hx, T / 4 * .99], 1)
        for _ in range(int(8 * SHARE)): h = rng.uniform(.3, 1.1, 3); stone(M, at, [rng.uniform(-.75, .75) * W, rng.uniform(-.75, .75) * D, h[2] + .02], h, 3, .15)
C = np.array(C); K = np.array(K); RM = np.array(RM); RC = np.array(RC); RA = np.array(RA); TIP = np.array(TIP); n = len(C); HOLD = rng.uniform(.75, 1.25, len(RC)); spin = np.where(RA * 0 + np.linalg.norm(RC, axis=1) > 1, rng.uniform(.5, .95, len(RC)), .12); side = rng.normal(0, .22, len(RC))
def moved(i, t):
    """Where block i is while its room still tips as one: about the room's far edge, towards the middle, and sinking."""
    r = RM[i]; u = max(0., t - TIP[r]); th = spin[r] * u * u * .5; g = RA[r]; ax = np.array([np.sin(g), -np.cos(g), 0]) + np.array([np.cos(g), np.sin(g), 0]) * side[r]; ax /= np.linalg.norm(ax); ax = ax if np.linalg.norm(RC[r]) > 1 else np.array([.8, .6, 0]); ed = RC[r] + np.array([np.cos(g), np.sin(g), 0]) * RS[r][0] * .6; p = C[i] - ed; c, sn = np.cos(th), np.sin(th); return ed + p * c + np.cross(ax, p) * sn + ax * (ax @ p) * (1 - c) + [0, 0, -.5 * 4.5 * u * u], ax * th
free = np.round((TIP + HOLD)[RM] * FPS + rng.uniform(0, 7, n)).astype(int) + 1; free = np.where(K == 2, free - 6, free); begin = np.floor(TIP[RM] * FPS).astype(int) + 1
from mathutils import Quaternion, Vector
wall = bpy.data.meshes.new('Wall'); wall.from_pydata([(x * 3, y * 10, z * 20) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
for z in range(0, -400, -40):                                                                     # the pit's wall, a ring of slabs
    for j in range(36): g = 6.2832 * j / 36; o = bpy.data.objects.new('Wall', wall); o.location = (np.cos(g) * 101, np.sin(g) * 101, z - 24); o.rotation_euler = (0, 0, g); col.objects.link(o); o.rigid_body.type = 'PASSIVE'; o.rigid_body.collision_shape = 'BOX'
O = []
for i in range(n):
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); vs = [bm.verts.new(p * .985) for p in H[i]]; bmesh.ops.convex_hull(bm, input=vs); vol = abs(bm.calc_volume()); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); o.location = C[i]; col.objects.link(o); b = o.rigid_body; b.type = 'ACTIVE'; b.mass = max(20., vol * 2200); b.collision_shape = 'CONVEX_HULL'; b.friction = .6; b.restitution = .05; b.use_margin = True; b.collision_margin = .01; b.linear_damping = .01; b.angular_damping = .05; b.kinematic = True; O.append(o); o.rotation_mode = 'QUATERNION'; f = int(free[i])
    if f > N + 1 and begin[i] > N + 1: continue
    b.keyframe_insert('kinematic', frame=f); b.kinematic = False; b.keyframe_insert('kinematic', frame=f + 1)
    for fr in sorted({*range(int(begin[i]), f + 1, 3), f, f + 1}): p, q = moved(i, (fr - 1) / FPS); o.location = p; o.rotation_quaternion = Quaternion(Vector(q).normalized(), float(np.linalg.norm(q))) if np.linalg.norm(q) > 1e-9 else Quaternion(); o.keyframe_insert('location', frame=fr); o.keyframe_insert('rotation_quaternion', frame=fr)
    for fc in o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        if 'kinematic' not in fc.data_path:
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
L = np.zeros((N + 1, n, 3), 'f4'); Q = np.zeros((N + 1, n, 4), 'f4'); L[:] = C; Q[..., 0] = 1; t0 = time.time(); print('ready', len(RC), 'rooms', n, 'blocks', flush=True)
for f in range(N + 1):
    s.frame_set(f + 1); bpy.context.evaluated_depsgraph_get()
    for i in np.where(begin <= f + 2)[0]: m = O[i].matrix_world; L[f, i] = m.translation; Q[f, i] = m.to_quaternion()
    if f % 5 == 0: open(OUT + '/progress.txt', 'w').write(f'picture {f} of {N}, {time.time() - t0:.0f} s\n')
fl = (Q[1:] * Q[:-1]).sum(2) < 0; Q[1:] *= np.where(np.cumsum(fl, 0) % 2, -1, 1)[..., None]; sp = np.linalg.norm(np.diff(L, axis=0), axis=2) * FPS; d = free < N - 45
np.savez_compressed(OUT + '/rooms.tmp.npz', H=np.concatenate(H).astype('f4'), HO=np.r_[0, np.cumsum([len(h) for h in H])], C=C.astype('f4'), K=K, ROOM=RM, RC=RC, RA=RA, RS=np.array(RS), TIP=TIP * FPS, place=(L - C[None]).astype('f4'), turn=Q.astype('f2'), free=free); os.replace(OUT + '/rooms.tmp.npz', OUT + '/rooms.npz')
R = dict(rooms=len(RC), blocks=n, pictures=N + 1, seconds=round(time.time() - t0), fell=round(float((L[-1, :, 2] < C[:, 2] - 8)[d].mean()), 3) if d.any() else None, fastest=round(float(np.percentile(sp.max(0), 99)), 1), lost=int((~np.isfinite(L[-1]).all(1)).sum()), outside=int((np.linalg.norm(L[-1, :, :2], axis=1) > 106).sum())); json.dump(R, open(OUT + '/check.json', 'w'), indent=1); print(R, flush=True)
