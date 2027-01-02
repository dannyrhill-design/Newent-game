"""St Mary's falls (Triumph, 194.4 s): rigid blocks, struck by the lump of magma. Blender 5.3.1 alone, nothing else needed.

    blender -b --factory-startup --python church_fall.py -- church.npz OUTFOLDER [seconds] [substeps] [burst] [how much later the near wall goes, seconds]

Writes OUTFOLDER/church-moves.npz: for every block its place and turn on every picture (30 a second), relative to where it stood, and when
it came loose. Picture 0 is the one in which the fire strikes. A file progress.txt says how far it is."""
import bpy, sys, os, json, time, numpy as np
from mathutils import Vector, Quaternion, kdtree
a = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = a[:2]; SEC = float(a[2]) if len(a) > 2 else 8.; SUB = int(a[3]) if len(a) > 3 else 12; os.makedirs(OUT, exist_ok=True)
BLAST = float(a[4]) if len(a) > 4 else 15.; LATE = float(a[5]) if len(a) > 5 else .5; FPS = 30; N = int(SEC * FPS); D = np.load(SRC); V, VO, F, FO, C, M, K, LINK = (D[k] for k in ('V', 'VO', 'F', 'FO', 'C', 'M', 'K', 'LINK')); SO = D['SO']; n = len(C)
HIT = np.array([85.5, 110., 13.6]); FLY = np.array([26., 33., -14.]); BASE = -.4; rng = np.random.default_rng(4)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = FPS; s.frame_start = 1; s.frame_end = N + 1
bpy.ops.rigidbody.world_add(); w = s.rigidbody_world; w.substeps_per_frame = SUB; w.solver_iterations = 20; w.point_cache.frame_start = 1; w.point_cache.frame_end = N + 2; col = bpy.data.collections.new('Blocks'); s.collection.children.link(col); w.collection = col; glue = bpy.data.collections.new('Glue'); s.collection.children.link(glue); w.constraints = glue
def body(o, kind, mass=1., shape='CONVEX_HULL', friction=.8, bounce=.05, margin=.004):
    col.objects.link(o); b = o.rigid_body; b.type = kind; b.mass = mass; b.collision_shape = shape; b.friction = friction; b.restitution = bounce; b.use_margin = True; b.collision_margin = margin; b.linear_damping = .03; b.angular_damping = .12; return b
bpy.ops.mesh.primitive_cube_add(size=1, location=(90, 115, BASE - 5)); g = bpy.context.object; g.scale = (260, 260, 10); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); s.collection.objects.unlink(g); body(g, 'PASSIVE', shape='BOX', friction=.95)
# When each block comes loose: the blow runs through the stone from where it strikes; what stood on it follows; the far halls when the spire comes down on them.
d = np.linalg.norm((C - HIT) * [1, 1, .8], axis=1); far = np.hypot(C[:, 0] - HIT[0], C[:, 1] - HIT[1]); t = d / 60.
t = np.where(K == 3, .10 + np.maximum(0, C[:, 2] - 19) / 45 * .25, t); t = np.where((K == 4) | (K == 5), np.minimum(t, .12), t); side = (C[:, :2] - [HIT[0], HIT[1]]) @ (FLY[:2] / np.linalg.norm(FLY[:2])); t = np.where((K == 4) & (side < 0) & (d > 4.2), t + LATE, t); t = np.where((K == 4) & (side < 0) & (C[:, 2] < 9), t + LATE * .6, t); t += rng.uniform(0, .05, n); low = C[:, 2] - BASE < .55
halls = (K < 3) | ((K == 5) & (far > 9)); t = np.where(halls, .12 + np.maximum(0, far - 5) / 15, t); free = np.round(t * FPS).astype(int) + 1
# The burst inside the tower: every block near it leaves with a speed of its own, outwards (a block that is moved by keys keeps its speed when let go).
IN = HIT + FLY / np.linalg.norm(FLY) * 2.5; out = C - IN; dist = np.linalg.norm(out, axis=1); speed = np.where((K >= 4) | ((K < 3) & (dist < 9)), BLAST * np.exp(-(dist / 7.) ** 2), 0) * rng.uniform(.35, 1.25, n); burst = out / dist[:, None] * speed[:, None] + [0, 0, 1] * (speed * .25)[:, None]
O = []
for i in range(n):
    me = bpy.data.meshes.new(f'b{i}'); v = V[VO[i]:VO[i + 1]] - C[i]; me.from_pydata((v * .996).tolist(), [], F[FO[i]:FO[i + 1]].tolist()); o = bpy.data.objects.new(f'b{i}', me); o.location = C[i]; b = body(o, 'ACTIVE', max(1., M[i])); b.kinematic = True; O.append(o)
    if not low[i]: b.keyframe_insert('kinematic', frame=int(free[i])); b.kinematic = False; b.keyframe_insert('kinematic', frame=int(free[i]) + 1)
    if not low[i] and speed[i] > .5:
        for fr, k in ((free[i] - 1, 0), (free[i] + 1, 2)): o.location = C[i] + burst[i] / FPS * k; o.keyframe_insert('location', frame=int(fr))
        for fc in o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
            if fc.data_path == 'location':
                for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        o.location = C[i]
# Mortar: blocks that touch hold together until they are wrenched apart; rafters and spire hold longest.
bpy.context.view_layer.update(); k = 0
for p, q, area in LINK:
    p, q = int(p), int(q)
    if low[p] and low[q]: continue
    near = min(d[p], d[q]); 
    if near < 3.2 and SO[p] == SO[q]: continue
    e = bpy.data.objects.new(f'g{k}', None); k += 1; e.location = (C[p] + C[q]) / 2; glue.objects.link(e); c = e.rigid_body_constraint; c.type = 'FIXED'; c.object1, c.object2 = O[p], O[q]; c.use_breaking = True; c.disable_collisions = bool(SO[p] != SO[q])   # walls that were built into each other must not push each other away
    c.breaking_threshold = float(area * {3: 60000, 2: 5000}.get(int(min(K[p], K[q])), 3200) * rng.uniform(.35, 1.6) * np.clip(near / 10, .35, 1.6) * 10 / SUB)
# The lump: 1.6 m, nine tonnes a cubic metre of slag would fly through, so it is as heavy as rock and is spent inside the tower.
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.5); ball = bpy.context.object; ball.name = 'Magma'; s.collection.objects.unlink(ball); bb = body(ball, 'ACTIVE', 42000., 'SPHERE', .9)
start = HIT - FLY / np.linalg.norm(FLY) * 1.5; bb.kinematic = True
for f in (-3, 1, 2): ball.location = start + FLY * (f - 1) / FPS; ball.keyframe_insert('location', frame=f)
for fc in ball.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
    for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
bb.kinematic = True; bb.keyframe_insert('kinematic', frame=2); bb.kinematic = False; bb.keyframe_insert('kinematic', frame=3)
L = np.zeros((N + 1, n, 3), 'f4'); Q = np.zeros((N + 1, n, 4), 'f4'); t0 = time.time(); S = np.zeros((N + 1, 3), 'f4'); print('ready', n, 'blocks', k, 'bonds', flush=True)
for f in range(N + 1):
    s.frame_set(f + 1); dg = bpy.context.evaluated_depsgraph_get()
    for i, o in enumerate(O): m = o.matrix_world; L[f, i] = m.translation; Q[f, i] = m.to_quaternion()
    S[f] = ball.matrix_world.translation
    if f % 5 == 0: open(OUT + '/progress.txt', 'w').write(f'picture {f} of {N}, {time.time() - t0:.0f} s\n')
fl = (Q[1:] * Q[:-1]).sum(2) < 0; Q[1:] *= np.where(np.cumsum(fl, 0) % 2, -1, 1)[..., None]
v = np.linalg.norm(np.diff(L, axis=0), axis=2) * FPS; moved = np.linalg.norm(L[-1] - C, axis=1)
np.savez_compressed(OUT + '/church-moves.tmp.npz', place=L - C[None].astype('f4'), turn=Q, free=free, ball=S); os.replace(OUT + '/church-moves.tmp.npz', OUT + '/church-moves.npz')
R = dict(blocks=n, pictures=N + 1, seconds=round(time.time() - t0), fell=round(float((moved > 1).mean()), 3), fastest=round(float(np.nanpercentile(v.max(0), 99)), 1), height_left=round(float((L[-1, :, 2]).max()), 1), lost=int((~np.isfinite(L[-1]).all(1)).sum()), below_ground=int((L[-1, :, 2] < BASE - .5).sum()), still_moving=round(float((v[-1] > .5).mean()), 3))
json.dump(R, open(OUT + '/check.json', 'w'), indent=1); print(R, flush=True)
