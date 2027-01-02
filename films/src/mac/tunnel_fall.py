"""The vaulted tunnel falls in behind the fleeing souls (epic failure, 31 to 47 s). Blender 5.3.1 alone, no other file needed.

    blender -b --factory-startup --python tunnel_fall.py -- OUTFOLDER [seconds of film: 16] [substeps: 12] [seed: 1]

The camera flies along +y at 10 m/s and looks back; the fall runs after it, in leaps with the music's beat (one every 2 s). Writes
OUTFOLDER/tunnel.npz: the blocks (H points of each hull, HO where each begins, C middles, K kind: 0 vault, 1 wall, 2 floor, 3 rock above) and
their place and turn on every picture, 30 a second, with `free`, the picture in which each lets go, and `eye`, the camera's way."""
import bpy, bmesh, sys, os, json, time, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; SEC = float(a[1]) if len(a) > 1 else 16.; SUB = int(a[2]) if len(a) > 2 else 12; seed = int(a[3]) if len(a) > 3 else 1; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(seed); FPS = 30; N = int(SEC * FPS); V = 10.
LONG = V * SEC + 24; Y0 = -14.
way = lambda t: V * t + 1.3 * np.sin(np.pi * (t - .55)) - 1.          # where the fall has come to after t seconds
T = np.linspace(-3, SEC + 5, 4000); when = lambda y: np.interp(y, np.maximum.accumulate(way(T)), T)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = FPS; s.frame_start = 1; s.frame_end = N + 1
bpy.ops.rigidbody.world_add(); w = s.rigidbody_world; w.substeps_per_frame = SUB; w.solver_iterations = 12; w.point_cache.frame_start = 1; w.point_cache.frame_end = N + 2; col = bpy.data.collections.new('Blocks'); s.collection.children.link(col); w.collection = col
H, C, K = [], [], []
def stone(c, axes, half, kind, rough=.06):
    """A hewn block: a box whose corners are knocked about, with one corner broken off now and then."""
    q = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); q *= 1 - np.abs(rng.normal(0, rough, (8, 3))).clip(0, .3); q = np.r_[q * [1, 1, .86], q * [.94, .94, 1]]
    H.append(q * half @ np.asarray(axes, float)); C.append(np.asarray(c, float)); K.append(kind)
R, WALL, TH = 2.6, 1.7, .26                                              # half the width, where the vault springs, half the blocks' thickness
ring = np.r_[[(-R, .43, 0), (-R, 1.28, 0)], [(-R * np.cos(x), WALL + R * np.sin(x), x) for x in np.pi * (np.arange(11) + .5) / 11], [(R, 1.28, np.pi), (R, .43, np.pi)]]; D = .5
for j in range(int((LONG - Y0) / (2 * D))):
    y = Y0 + (j + .5) * 2 * D
    for i, (x, z, g) in enumerate(ring):
        out = np.array([-np.cos(g), 0, np.sin(g)]); up = np.array([np.sin(g), 0, np.cos(g)]); arch = 1.7 < z; wide = (np.pi * R / 11 / 2 if arch else .42) * .985; c = np.array([x, y + (D if i % 2 else 0) * .98, z]) + out * (TH + rng.normal(0, .025)); stone(c, [up, [0, 1, 0], out], [wide, D * .985, TH], 0 if arch else 1)
    for i in range(5): stone([(i - 2) * 1.04, y + (D if i % 2 else 0), -.2 + rng.normal(0, .015)], np.eye(3), [.51, D * .985, .2], 2, .03)
    for _ in range(5):                                                   # the rock the tunnel is cut in
        g = rng.uniform(.35, np.pi - .35); r = R + 2 * TH + rng.uniform(.75, 2.2); q = np.linalg.qr(rng.normal(size=(3, 3)))[0]; stone([-r * np.cos(g), y + rng.uniform(-D, D), WALL + r * np.sin(g)], q, rng.uniform(.35, 1, 3) * rng.choice([.55, .75, 1.05]), 3, .16)
C = np.array(C); K = np.array(K); n = len(C); t = when(C[:, 1]); t += np.select([K == 0, K == 1, K == 2], [rng.uniform(0, .35, n) - .1 * (C[:, 2] > 3.6), rng.uniform(.25, .7, n), rng.uniform(.55, 1.3, n)], rng.uniform(.12, .5, n)); loose = (rng.random(n) < .07) & (K < 2) & (np.abs(C[:, 0]) > 1.15); t = np.where(loose, t - rng.uniform(.3, 1.1, n), t); free = np.round(t * FPS).astype(int) + 1; use = free < N + 2
early = free < 4; inward = np.c_[-C[:, 0], np.zeros(n), np.zeros(n)] / np.maximum(1, np.abs(C[:, :1])); v = inward * np.select([K == 1, K == 0], [rng.uniform(1.2, 4., n), rng.uniform(.2, 2, n)], .5)[:, None] + np.c_[np.zeros(n), np.abs(rng.normal(0, 1.6, n)) * (K != 2) + 6 * (rng.random(n) < .05) * (K < 2), np.where(K == 2, 2.5 * (rng.random(n) < .3), -rng.uniform(.5, 3., n))]
def body(o, kind, mass=1., shape='CONVEX_HULL'):
    col.objects.link(o); b = o.rigid_body; b.type = kind; b.mass = mass; b.collision_shape = shape; b.friction = .7; b.restitution = .08; b.use_margin = True; b.collision_margin = .004; b.linear_damping = .03; b.angular_damping = .1; b.use_deactivation = True; b.deactivate_linear_velocity = .25; b.deactivate_angular_velocity = .4; return b
def slab(c, size): bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); s.collection.objects.unlink(o); body(o, 'PASSIVE', shape='BOX')
mid = (Y0 + LONG) / 2; slab((0, mid, -8), (30, LONG + 60, 4))                                # the bottom, 6 m under the floor
for x in (-1, 1): slab((x * (R + 2 * TH + 1.6), mid, -3.2), (2, LONG + 60, 6)); slab((x * (R + 6.2), mid, 4), (4, LONG + 60, 14))
O = []; spin = rng.normal(0, 1.6, (n, 3))
for i in range(n):
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); vs = [bm.verts.new(p * .99) for p in H[i]]; q = bmesh.ops.convex_hull(bm, input=vs); vol = bm.calc_volume(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); o.location = C[i]; b = body(o, 'ACTIVE', max(5., abs(vol) * 2300)); f = int(max(3, free[i])); b.kinematic = True; O.append(o)
    if not use[i]: continue
    b.keyframe_insert('kinematic', frame=f); b.kinematic = False; b.keyframe_insert('kinematic', frame=f + 1)
    for fr, k in ((f - 1, 0), (f + 1, 2)): o.location = C[i] + v[i] / FPS * k; o.rotation_euler = spin[i] / FPS * k; o.keyframe_insert('location', frame=fr); o.keyframe_insert('rotation_euler', frame=fr)
    for fc in o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        if 'kinematic' not in fc.data_path:
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
L = np.zeros((N + 1, n, 3), 'f4'); Q = np.zeros((N + 1, n, 4), 'f4'); L[:] = C; Q[..., 0] = 1; t0 = time.time(); print('ready', n, 'blocks', flush=True)
for f in range(N + 1):
    s.frame_set(f + 1); bpy.context.evaluated_depsgraph_get()
    for i in np.where(free <= f + 2)[0]: m = O[i].matrix_world; L[f, i] = m.translation; Q[f, i] = m.to_quaternion()
    if f % 5 == 0: open(OUT + '/progress.txt', 'w').write(f'picture {f} of {N}, {time.time() - t0:.0f} s\n')
fl = (Q[1:] * Q[:-1]).sum(2) < 0; Q[1:] *= np.where(np.cumsum(fl, 0) % 2, -1, 1)[..., None]; sp = np.linalg.norm(np.diff(L, axis=0), axis=2) * FPS; tt = np.arange(N + 1) / FPS; eye = np.c_[np.zeros(N + 1), V * tt + 8.5 - 4.2 * tt / SEC, np.full(N + 1, 1.55)]
np.savez_compressed(OUT + '/tunnel.tmp.npz', H=np.concatenate(H).astype('f4'), HO=np.r_[0, np.cumsum([len(h) for h in H])], C=C.astype('f4'), K=K, place=(L - C[None]).astype('f4'), turn=Q.astype('f2'), free=free, eye=eye); os.replace(OUT + '/tunnel.tmp.npz', OUT + '/tunnel.npz')
d = use & (free < N - 60); R = dict(blocks=n, pictures=N + 1, seconds=round(time.time() - t0), fell=round(float((np.linalg.norm(L[-1] - C, axis=1)[d] > .5).mean()), 3) if d.any() else None, fastest=round(float(np.percentile(sp.max(0), 99)), 1), lost=int((~np.isfinite(L[-1]).all(1)).sum()), below_bottom=int((L[-1, :, 2] < -7).sum()), struck_the_camera=int((np.linalg.norm(L - eye[:, None], axis=2) < .7).any(0).sum()))
json.dump(R, open(OUT + '/check.json', 'w'), indent=1); print(R, flush=True)
