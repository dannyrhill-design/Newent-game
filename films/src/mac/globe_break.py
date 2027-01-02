"""The snow globe breaks (the full ending, 70 s): curved pieces of glass, struck from the front. In the game's own measures: ball 5.2, middle 2 over the town, table at -2.3.

    python globe_break.py pieces OUT.npz [how many, about 1500]                        needs numpy and scipy
    blender -b --factory-startup --python globe_break.py -- fall OUT.npz OUTFOLDER [seconds] [substeps] [seed]

Slow motion, eight times: as if the globe were 28 cm across. Picture 0 is the blow. Writes globe-moves.npz: pos, rot (quaternion w x y z) for every picture and piece,
crack (which of the three runs of cracks reaches the piece first: 0, 1, 2, for 65.4, 67.4 and 69.0 s), and check.json."""
import sys, os, json, time, numpy as np
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; R, MID, TABLE, THICK = 5.2, np.array([0, 0, 2.]), -2.3, .085; BLOW = np.array([.35, -.8, .55]); BLOW /= np.linalg.norm(BLOW)
if a[0] == 'pieces':
    from scipy.spatial import SphericalVoronoi, Delaunay
    want = int(a[2]) if len(a) > 2 else 1500; r = np.random.default_rng(7); S = []; th = .018; grow = 1.
    k = 4.1e-2 * (1500 / want) ** .5                                                              # rings round the blow: small near it, long ones running away from it
    while th < np.pi - .04:
        size = k * (1 + 3.2 * (th / np.pi) ** .8) * 1.35; n = max(5, int(2 * np.pi * np.sin(th) / (size * .62))); ph = (np.arange(n) + r.uniform(-.38, .38, n) + r.random()) / n * 2 * np.pi; t = th + r.uniform(-.42, .42, n) * size * 1.5; S.append(np.stack([np.sin(t) * np.cos(ph), np.sin(t) * np.sin(ph), np.cos(t)], 1)); th += size * 1.5
    S = np.concatenate(S); S = S[r.random(len(S)) > .22]; big = S[r.random(len(S)) < .30]; w = r.normal(size=big.shape) * k * .5; S = np.concatenate([S, big + w]); u = np.cross(BLOW, [0, 0, 1.]); u /= np.linalg.norm(u); S = S @ np.stack([u, np.cross(BLOW, u), BLOW]); S /= np.linalg.norm(S, axis=1)[:, None]; sv = SphericalVoronoi(S); sv.sort_vertices_of_regions(); V, VO, F, FO, C, T = [], [0], [], [0], [], []
    for c, reg in zip(S, sv.regions):
        P = sv.vertices[reg]; low = P[:, 2] * R + MID[2] < .02
        if low.all(): continue
        e1 = np.cross(c, [0, 0, 1.] if abs(c[2]) < .9 else [1., 0, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(c, e1); flat = lambda q: np.stack([q @ e1, q @ e2], 1) / (q @ c)[:, None]; B = []
        for p, q in zip(P, np.roll(P, -1, 0)):                                                    # edges: not quite straight, as glass breaks
            m = max(1, int(np.ceil(np.linalg.norm(p - q) / .07))); B += [p + (q - p) * j / m for j in range(m)]
        B = np.array(B); B /= np.linalg.norm(B, axis=1)[:, None]; L = np.sin(B * 41) + .6 * np.sin(B[:, [1, 2, 0]] * 97); D = .0022 * (L - (L * B).sum(1)[:, None] * B); B = B + D; B /= np.linalg.norm(B, axis=1)[:, None]
        if low.any(): z = (.02 - MID[2]) / R; lo = B[:, 2] < z; h = np.linalg.norm(B[lo, :2], axis=1)[:, None]; B[lo] = np.concatenate([B[lo, :2] / h * np.sqrt(1 - z * z), np.full((lo.sum(), 1), z)], 1)
        b = flat(B); inside = []; g = np.arange(-1.2, 1.2, .065); G = np.array([(x, y) for x in g for y in g]); G = G[(G[:, 0] > b[:, 0].min()) & (G[:, 0] < b[:, 0].max()) & (G[:, 1] > b[:, 1].min()) & (G[:, 1] < b[:, 1].max())]; x1, y1 = b.T; x2, y2 = np.roll(b, -1, 0).T
        for q in G:
            w = ((y1 > q[1]) != (y2 > q[1])) & (q[0] < (x2 - x1) * (q[1] - y1) / (y2 - y1 + 1e-12) + x1)
            if w.sum() % 2 and np.min(np.hypot(*(b - q).T)) > .03: inside.append(q)
        A = np.concatenate([b, np.array(inside).reshape(-1, 2)]); tri = Delaunay(A).simplices; mid = A[tri].mean(1); keep = []
        for q, t in zip(mid, tri): w = ((y1 > q[1]) != (y2 > q[1])) & (q[0] < (x2 - x1) * (q[1] - y1) / (y2 - y1 + 1e-12) + x1); keep.append(w.sum() % 2 == 1)
        tri = tri[keep]
        if len(tri) < 1: continue
        W = c + A[:, :1] * e1 + A[:, 1:] * e2; W /= np.linalg.norm(W, axis=1)[:, None]; nb, na = len(b), len(A)
        cr = lambda t: np.cross(W[t[1]] - W[t[0]], W[t[2]] - W[t[0]]) @ c; tri = np.array([t if cr(t) > 0 else t[::-1] for t in tri]); rim = np.array([(i, (i + 1) % nb) for i in range(nb)]); s = 1 if np.cross(W[rim[0, 0]], W[rim[0, 1]]) @ c > 0 else -1
        side = np.array([(j, i, i + na) for i, j in rim] + [(j, i + na, j + na) for i, j in rim])[:, ::s]; f = np.concatenate([tri, tri[:, ::-1] + na, side]); X = np.concatenate([W * R, W * (R - THICK)]) + MID
        V.append(X); VO.append(VO[-1] + len(X)); F.append(f); FO.append(FO[-1] + len(f)); C.append(X.mean(0)); T.append(np.arccos(np.clip(c @ BLOW, -1, 1)))
    V = np.concatenate(V); F = np.concatenate(F); area = [np.linalg.norm(np.cross(V[VO[i]:][F[FO[i]:FO[i + 1]][:, 1]] - V[VO[i]:][F[FO[i]:FO[i + 1]][:, 0]], V[VO[i]:][F[FO[i]:FO[i + 1]][:, 2]] - V[VO[i]:][F[FO[i]:FO[i + 1]][:, 0]]), axis=1).sum() / 4 for i in range(len(C))]
    np.savez_compressed(a[1], V=V.astype('f4'), VO=np.array(VO), F=F.astype('i4'), FO=np.array(FO), C=np.array(C, 'f4'), T=np.array(T, 'f4'), A=np.array(area, 'f4')); print(len(C), 'pieces', len(V), 'points', len(F), 'triangles; areas', np.round(np.percentile(area, [1, 25, 50, 75, 99]), 3), 'sum', round(sum(area), 1)); sys.exit()
import bpy
SRC, OUT = a[1:3]; SEC = float(a[3]) if len(a) > 3 else 8.; SUB = int(a[4]) if len(a) > 4 else 16; rng = np.random.default_rng(int(a[5]) if len(a) > 5 else 1); os.makedirs(OUT, exist_ok=True); N = int(SEC * 30); D = np.load(SRC); V, VO, F, FO, C, T, A = (D[k] for k in ('V', 'VO', 'F', 'FO', 'C', 'T', 'A')); n = len(C)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 30; s.frame_end = N + 1; s.gravity = (0, 0, -5.7); bpy.ops.rigidbody.world_add(); w = s.rigidbody_world; w.substeps_per_frame = SUB; w.solver_iterations = 20; w.point_cache.frame_end = N + 2; col = bpy.data.collections.new('Glass'); s.collection.children.link(col); w.collection = col
def body(o, kind, mass=1., shape='CONVEX_HULL', friction=.35, bounce=.28): col.objects.link(o); b = o.rigid_body; b.type = kind; b.mass = mass; b.collision_shape = shape; b.friction = friction; b.restitution = bounce; b.use_margin = True; b.collision_margin = .006; b.linear_damping = .02; b.angular_damping = .05; return b
def still(name, make, shape): make(); o = bpy.context.object; o.name = name; s.collection.objects.unlink(o); body(o, 'PASSIVE', shape=shape, bounce=.2)
def table(): bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, TABLE - 1)); bpy.context.object.scale = (90, 90, 2); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
still('Table', table, 'BOX'); still('Stand', lambda: bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=5.3, radius2=4.95, depth=2.3, location=(0, 0, TABLE + 1.14)), 'CONVEX_HULL'); still('Town', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=4.5, depth=.3, location=(0, 0, .15)), 'CONVEX_HULL')
q = C - MID; q /= np.linalg.norm(q, axis=1)[:, None]; flat = q * [1, 1, 0]; flat /= np.linalg.norm(flat, axis=1)[:, None] + 1e-6; near = np.exp(-(T / .9) ** 2); start = np.round(T / np.pi * .30 * 30 + rng.uniform(0, 2, n)).astype(int) + 2   # the break runs round the ball in a third of a second
# The dream breaks outwards: everything leaves the town, the top highest and widest, so that it comes down beside it.
sp = 1.3 + rng.gamma(1.6, 1.25, n) * (1 + 1.1 * near) * np.clip(.13 / np.sqrt(A + .02), .6, 1.5); up = np.clip(q[:, 2], 0, 1); vel = q * sp[:, None] + flat * (1.2 + 2.6 * up * rng.uniform(.8, 1.2, n))[:, None] + [0, 0, 1] * (.5 + 2.2 * up * rng.uniform(.6, 1.2, n))[:, None]; O = []
for i in range(n):
    me = bpy.data.meshes.new(f'g{i}'); me.from_pydata(((V[VO[i]:VO[i + 1]] - C[i]) * .997).tolist(), [], F[FO[i]:FO[i + 1]].tolist()); o = bpy.data.objects.new(f'g{i}', me); o.rotation_mode = 'QUATERNION'; o.location = C[i]; b = body(o, 'ACTIVE', max(.02, float(A[i]) * 4)); O.append(o); fr = int(start[i]); b.kinematic = True; b.keyframe_insert('kinematic', frame=fr); b.kinematic = False; b.keyframe_insert('kinematic', frame=fr + 1); ax = rng.normal(size=3); ax /= np.linalg.norm(ax); wsp = rng.uniform(.8, 5.) * min(1.6, .3 / np.sqrt(A[i] + .01))
    from mathutils import Quaternion, Vector
    for f, k in ((fr - 1, 0), (fr + 1, 2)): o.location = C[i] + vel[i] / 30 * k; o.rotation_quaternion = Quaternion(Vector(ax), wsp / 30 * k); o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f)
    for fc in o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR' if 'kinematic' not in fc.data_path else 'CONSTANT'
    o.location = C[i]
pos = np.zeros((N + 1, n, 3), 'f4'); rot = np.zeros((N + 1, n, 4), 'f4'); t0 = time.time(); dg = bpy.context.evaluated_depsgraph_get()
for f in range(N + 1):
    s.frame_set(f + 1)
    for i, o in enumerate(O): m = o.matrix_world; pos[f, i] = m.translation; rot[f, i] = m.to_quaternion()
    if f % 30 == 0: print('picture', f, 'of', N, round(time.time() - t0), 's', flush=True)
for f in range(1, N + 1): rot[f][(rot[f] * rot[f - 1]).sum(1) < 0] *= -1
crack = np.where(T < .75, 0, np.where(T < 1.7, 1, 2)); L = pos[-1]; spd = np.linalg.norm(np.diff(pos, axis=0), axis=2) * 30; res = dict(pieces=n, pictures=N + 1, seconds=round(time.time() - t0), fastest=round(float(spd.max()), 1), on_town=int(((np.hypot(L[:, 0], L[:, 1]) < 4.5) & (L[:, 2] > 0)).sum()), below_table=int((L[:, 2] < TABLE - .05).sum()), still_moving=int((spd[-1] > .3).sum()), widest=round(float(np.hypot(L[:, 0], L[:, 1]).max()), 1), finite=bool(np.isfinite(pos).all()))
np.savez_compressed(OUT + '/globe-moves.npz', pos=pos, rot=rot, crack=crack.astype('i1'), start=start); json.dump(res, open(OUT + '/check.json', 'w')); print(res, flush=True)
