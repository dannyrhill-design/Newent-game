"""The blood, as a real liquid (Blender's FLIP solver): blood.py <run|column> [finer] bakes one of the two pools of it into
work/blood/<name>-<cells>/, a mesh for every frame. It goes on where it stopped."""
import sys, os, time, json, types; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'trailer', 'src')]; import bpy, math, numpy as np
try: import where
except ImportError: where = types.SimpleNamespace(WORK=HERE)   # in the folder that goes to the computer that renders
if os.path.exists(os.path.join(HERE, 'mantafix.py')) and 'blender' not in os.path.basename(bpy.app.binary_path or '').lower(): import mantafix
R_RING, R_BOWL, DEEP, TALL = 4.2, 2.0, .55, 1.1     # the plinths' ring, the sunken disc, how deep it is, the plinths' height
VIAL = 1.38                                         # how high the blood stands when a vial breaks
FPS = 30; T = lambda f: 1 + round((f - 1) * FPS / 24)   # the times below are told in 24ths of a second, like the films' scenes
KINDS = dict(run=dict(size=(9.4, 9.4, 2.6), at=(0, 0, 2.6 / 2 - DEEP - .1), cells=160, start=1, frames=330), column=dict(size=(9.0, 9.0, 9.9), at=(0, 0, 9.9 / 2 - DEEP - .1), cells=110, start=1, frames=500))
def mesh(name, V, F): me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def lathe(name, prof, n=72, at=(0, 0)):
    """A solid turned from its outline (r, z), listed so that it closes on the axis."""
    V, F, ring = [], [], []
    for r, z in prof:
        if r == 0: ring.append([len(V)]); V.append((at[0], at[1], z))
        else: ring.append(list(range(len(V), len(V) + n))); V += [(at[0] + r * math.cos(i * 2 * math.pi / n), at[1] + r * math.sin(i * 2 * math.pi / n), z) for i in range(n)]
    for A, B in zip(ring, ring[1:]):
        for i in range(n):
            j = (i + 1) % n
            if len(A) == 1 and len(B) == 1: continue
            F.append((A[0], B[i], B[j]) if len(A) == 1 else (A[i], B[0], A[j]) if len(B) == 1 else (A[i], B[i], B[j], A[j]))
    o = mesh(name, V, F); import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
def flow(o, kind, **k):
    o.modifiers.new('Fluid', 'FLUID').fluid_type = kind; f = getattr(o.modifiers['Fluid'], 'flow_settings' if kind == 'FLOW' else 'effector_settings')
    for a, v in k.items(): setattr(f, a, v)
    return f
def keys(f, path, pts):
    for t, v in pts: setattr(f, path, v); f.id_data.keyframe_insert(f'modifiers["Fluid"].flow_settings.{path}', frame=T(t))
    A = f.id_data.animation_data.action; curves = lambda _: [c for l in A.layers for s in l.strips for g in s.channelbags for c in g.fcurves]   # on or off, nothing in between: a halfway value counts as off
    for c in curves(f.id_data):
        if c.data_path.endswith(path):
            for k in c.keyframe_points: k.interpolation = 'CONSTANT'
def build(kind, cells):
    K = KINDS[kind]; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = FPS; s.frame_start = 1; s.frame_end = K['frames']; s.gravity = (0, 0, -9.81 if kind == 'run' else -3.2)  # the column is not of this world, and falls slowly
    x, y, z = (v / 2 for v in K['size']); d = mesh('Pool', [(a * x, b * y, c * z) for c in (-1, 1) for b in (-1, 1) for a in (-1, 1)], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]); d.location = K['at']; d.modifiers.new('Fluid', 'FLUID').fluid_type = 'DOMAIN'; D = d.modifiers['Fluid'].domain_settings
    D.domain_type = 'LIQUID'; D.resolution_max = cells; D.use_adaptive_timesteps = True; D.cfl_condition = 4; D.timesteps_max = 6; D.cache_directory = f'{where.WORK}/blood/{kind}-{cells}'; D.cache_type = 'ALL'; D.cache_resumable = False; D.cache_frame_start = 1; D.cache_frame_end = K['frames']; D.use_mesh = True; D.mesh_scale = 2; D.mesh_generator = 'IMPROVED'; D.mesh_particle_radius = 1.7; D.mesh_concave_upper = 3.5; D.mesh_concave_lower = .4; D.mesh_smoothen_pos = 1; D.mesh_smoothen_neg = 1; D.use_flip_particles = False; D.particle_radius = 1.2; D.use_collision_border_top = False
    for side in ('front', 'back', 'left', 'right'): setattr(D, f'use_collision_border_{side}', False)
    # the floor with its bowl
    fl = lathe('Floor', [(0, -DEEP - 1.4), (9, -DEEP - 1.4), (9, 0), (R_BOWL + .12, 0), (R_BOWL, -.05), (R_BOWL * .93, -DEEP * .72), (R_BOWL * .8, -DEEP), (0, -DEEP)]); flow(fl, 'EFFECTOR', effector_type='COLLISION')
    if kind == 'run':
        for i in range(7):
            a = i * 2 * math.pi / 7 + math.pi / 2; c, q = math.cos(a), math.sin(a); p = lathe(f'Plinth {i}', [(0, -.4), (.34, -.4), (.34, TALL), (0, TALL)], 40, (R_RING * c, R_RING * q)); flow(p, 'EFFECTOR', effector_type='COLLISION')
            e = lathe(f'Vial {i}', [(0, VIAL - .10), (.075, VIAL - .10), (.075, VIAL + .06), (0, VIAL + .06)], 24, (R_RING * c - c * .02, R_RING * q - q * .02)); f = flow(e, 'FLOW', flow_type='LIQUID', flow_behavior='INFLOW', use_initial_velocity=True); up = 2.6; v = 3.55; f.velocity_coord = (-c * v, -q * v, up); t0 = 14 + i % 3; keys(f, 'use_inflow', [(1, False), (t0, True), (92 - i * 3, False)])
    else:
        w = lathe('Already there', [(0, -DEEP + .02), (R_BOWL * .8, -DEEP + .02), (R_BOWL * .95, -.10), (0, -.10)]); flow(w, 'FLOW', flow_type='LIQUID', flow_behavior='GEOMETRY')
        e = lathe('Spring', [(0, -DEEP + .1), (1.0, -DEEP + .1), (1.0, -DEEP + .42), (0, -DEEP + .42)]); f = flow(e, 'FLOW', flow_type='LIQUID', flow_behavior='INFLOW', use_initial_velocity=True); keys(f, 'use_inflow', [(1, False), (12, True), (400, False)])
        for t, v in ((1, 4.), (12, 4.), (20, 23.), (330, 23.), (400, 14.)): f.velocity_coord = (0, 0, v); e.keyframe_insert('modifiers["Fluid"].flow_settings.velocity_coord', frame=T(t))
        n = 48; dome = [(0, 11.2)] + [(6.4 * k / n, 9.0 - (6.4 * k / n) ** 2 * .040) for k in range(n, 0, -1)] + [(0, 9.0)]; dome = [(0, 11.2), (6.4, 11.2)] + dome[1:]; o = lathe('Dome', dome); flow(o, 'EFFECTOR', effector_type='COLLISION')
    bpy.context.view_layer.objects.active = d; d.select_set(True); return s, d, D
if __name__ == '__main__':
    q = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; kind = q[0]; cells = int(q[1]) if len(q) > 1 else KINDS[kind]['cells']; n = int(q[2]) if len(q) > 2 else round(KINDS[kind]['frames'] * FPS / 24); KINDS[kind]['frames'] = n; s, d, D = build(kind, cells); t = time.time(); os.makedirs(D.cache_directory, exist_ok=True); open(f'{D.cache_directory}/fps.txt', 'w').write(str(FPS)); print(bpy.ops.fluid.bake_all(), 'baked', round(time.time() - t), 's')
    for f in range(1, n + 1, max(1, n // 10)): s.frame_set(f); m = d.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; z = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', z); z = z.reshape(-1, 3); print(f, len(z), (np.round(z.min(0), 2), np.round(z.max(0), 2)) if len(z) else '')
    sys.stdout.flush(); os._exit(0)
