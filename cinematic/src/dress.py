"""Dresses one of Unreal's people and lets the clothes move with them.

    python dress.py cut BODY.fbx OUTFIT WARDROBE.blend                   cuts the clothes to the body in its reference pose (pip install bpy scipy scikit-image)
    blender -b --python dress.py -- walk WARDROBE.blend MOVE.fbx OUT.abc [first last]     any movement of the same body; plain Blender will do
Out comes an Alembic with every garment (centimetres), its pictures numbered as in MOVE.fbx: Unreal reads it as a geometry cache.
Before the movement the clothes hang for HANG pictures on the reference pose, then the body eases into its first picture for EASE."""
import math, os, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, sew
HANG, EASE = 18, 26
SOFT = dict(ease=.018, feel=dict(bend=.02, squash=1.)) # washed cloth: it falls in long folds and does not crumple like paper
OUTFITS = {
    'villager': dict(tunic=dict(SOFT, hem='knee', belt=.30), hose=1, shoes=1, belt=1, cloak=dict(hem=.42)),
    'osric': dict(tunic=dict(SOFT, hem='thigh', belt=.26, sleeve=.022), hose=1, shoes=1, belt=1, cloak=dict(hem=.86, spread=1.5, open_=.7)),
    'edith': dict(tunic=dict(SOFT, hem=.07, belt=.20, flare=.24, sleeve=.034), shoes=1, belt=1, veil=dict(ease=.018, cape=.15)),
    'gown': dict(tunic=dict(SOFT, hem=.06, belt=.20, flare=.22), shoes=1, belt=1), 'plain': dict(tunic=dict(SOFT, hem='knee', belt=.28), hose=1, shoes=1, belt=1)}
def coords(me): v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); return v.reshape(-1, 3).astype(float)
class Near:
    """The k nearest points, with scipy or without."""
    def __init__(s, V): s.V = V; s.t = sew.cKDTree(V) if sew.cKDTree else None
    def query(s, v, k):
        if s.t: return s.t.query(v, k=k)
        d = np.linalg.norm(v[:, None] - s.V[None], axis=2); i = np.argpartition(d, k, 1)[:, :k]; return np.take_along_axis(d, i, 1), i
class Person:
    def __init__(s, path):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = 30; bpy.ops.import_scene.fbx(filepath=path); s.arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); s.body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); s.arm.data.pose_position = 'REST'; bpy.context.view_layer.update(); g = lambda n: np.array(s.arm.matrix_world @ s.arm.data.bones[n].head_local); W = np.array(s.body.matrix_world); v = coords(s.body.data); s.V = v @ W[:3, :3].T + W[:3, 3]; s.body.data.calc_loop_triangles(); s.F = np.array([t.vertices for t in s.body.data.loop_triangles]); s.J = dict(neck=g('neck_01'), head=g('head'), shoulder=g('upperarm_l'), elbow=g('lowerarm_l'), wrist=g('hand_l'), hip=g('thigh_l'), knee=g('calf_l'), ankle=g('foot_l'))
        if s.J['shoulder'][0] < 0: s.J = {k: q * [-1, 1, 1] for k, q in s.J.items()}
        s.J['waist'] = np.array([0, 0, s.J['hip'][2] + .13]); a = s.arm.animation_data.action if s.arm.animation_data else None; s.span = tuple(int(round(q)) for q in a.frame_range) if a else (1, 1); s.cloths = []; s.all = []; s.tmp = tempfile.mkdtemp(); s.skin()
    def skin(s):
        """A lighter body for the cloth to lie on, bound to the same bones."""
        s.names = [g.name for g in s.body.vertex_groups]; n = len(s.V); s.wt = np.zeros((n, len(s.names)), np.float32)
        for i, q in enumerate(s.body.data.vertices):
            for e in q.groups: s.wt[i, e.group] = e.weight
        s.wt /= np.maximum(s.wt.sum(1, keepdims=True), 1e-6); s.tree = Near(s.V); s.hull = sew.mesh('hull', s.V, s.F); m = s.hull.modifiers.new('d', 'DECIMATE'); m.ratio = min(1., 26000 / len(s.F)); me = bpy.data.meshes.new_from_object(s.hull.evaluated_get(bpy.context.evaluated_depsgraph_get())); s.hull.modifiers.clear(); s.hull.data = me; s.bind(s.hull); s.body.hide_render = s.hull.hide_render = True; s.body.hide_viewport = True
    def bind(s, o, spread=6):
        """Bone weights from the nearest skin, so that a piece follows the body until the cloth takes over."""
        v = coords(o.data); d, i = s.tree.query(v, k=spread); w = 1 / (d + .004); w /= w.sum(1, keepdims=True); W = (s.wt[i] * w[..., None]).sum(1)
        for j in np.nonzero(W.max(0) > .01)[0]:
            g = o.vertex_groups.new(name=s.names[j])
            for k in np.nonzero(W[:, j] > .01)[0]: g.add([int(k)], float(W[k, j]), 'REPLACE')
        m = o.modifiers.new('arm', 'ARMATURE'); m.object = s.arm; return o
    def soft(s, o, pin, under, belt=None, **k):
        """Turns a bound piece to cloth, held only where pin(v) is not 0."""
        v = coords(o.data); w = np.clip(pin(v), 0, 1); s.bind(o); m = sew.drape(o, [s.hull, *under], belt, **k); g = o.vertex_groups.new(name='pin'); [g.add([int(i)], float(w[i]), 'REPLACE') for i in np.nonzero(w > .01)[0]]; m.settings.vertex_group_mass = 'pin'; m.settings.pin_stiffness = 3.; s.cloths.append(o); return o
    def finish(s, o, thick=.0026, smooth=1):
        a = o.modifiers.new('thick', 'SOLIDIFY'); a.thickness = thick; a.offset = 1.; a.show_viewport = False
        if smooth: b = o.modifiers.new('fine', 'SUBSURF'); b.levels = b.render_levels = smooth; b.show_viewport = False
        s.all.append(o); return o
    def dress(s, fit):
        J, V, F = s.J, s.V, s.F; H = dict(knee=J['knee'][2] - .02, thigh=J['knee'][2] + .10); under = []; sh = abs(J['shoulder'][0]); nk = J['neck']
        if 'hose' in fit: v, t = sew.skin_cut(V, F, lambda q: (q[:, 2] < J['hip'][2] + .09) & (q[:, 2] > J['ankle'][2] + .01) & (np.abs(q[:, 0]) < J['hip'][0] + .19), .005); s.finish(s.bind(sew.mesh('hose', v, t, np.stack([np.arctan2(np.abs(v[:, 0]) - J['knee'][0], v[:, 1] - J['knee'][1]) * .07, v[:, 2]], 1))))
        if 'shoes' in fit:
            for sg in (1, -1): v, t = sew.shoe(V, F, J['ankle'] * [sg, 1, 1]); s.finish(s.bind(sew.mesh('shoe', v, t, v[:, [1, 2]]), 12), .002, 0)
        q = dict(fit['tunic']); b = q.pop('belt', None); feel = q.pop('feel', {}); hem = q.pop('hem'); hem = H.get(hem, hem); v, t = sew.cut(V, F, J, hem=hem, **q); tu = sew.mesh('tunic', v, t, sew.uvs(v, J)); s.soft(tu, lambda p: .9 * (np.hypot(p[:, 0], p[:, 1] - nk[1]) < .125) * (p[:, 2] > nk[2] - .07), [], (J['waist'][2], .03) if b else None, tight=b or 0, **feel); under = [tu]; s.waist = J['waist'][2]
        for k in ('hood', 'veil'):
            if k in fit: v, t = sew.hood(V, F, J, **fit[k]); top = V[:, 2].max(); h = sew.mesh(k, v, t, np.stack([np.arctan2(v[:, 0], -v[:, 1]) * .15, v[:, 2]], 1)); s.soft(h, lambda p: np.clip((p[:, 2] - top + .05) / .04, 0, 1), under, mass=.3, bend=.4 if k == 'hood' else .03, squash=1.5); under.append(h)
        if 'cloak' in fit: v, t, uv = sew.cloak(J, **fit['cloak']); c = sew.mesh('cloak', v, t, uv); s.soft(c, lambda p, n=uv: 1. * (n[:, 1] < .02), under, mass=.6, bend=1.2, gap=.013); under.append(c)
        for o in s.cloths[:-1]: o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .004
        s.belted = 'belt' in fit
    def pack(s, out):
        """Everything the movement needs, in one .blend."""
        sc = bpy.context.scene; sc['wardrobe'] = repr(dict(body=s.body.name, arm=s.arm.name, hull=s.hull.name, cloths=[o.name for o in s.cloths], all=[o.name for o in s.all], waist=float(s.waist), belted=s.belted, names=s.names)); s.arm.animation_data_clear(); s.arm.data.pose_position = 'POSE'; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out), compress=True)
    @classmethod
    def unpack(c, path, move):
        import ast; bpy.ops.wm.open_mainfile(filepath=os.path.abspath(path)); q = ast.literal_eval(bpy.context.scene['wardrobe']); s = c.__new__(c); O = bpy.data.objects; s.body, s.arm, s.hull = (O[q[k]] for k in ('body', 'arm', 'hull')); s.cloths, s.all = ([O[n] for n in q[k]] for k in ('cloths', 'all')); s.waist, s.belted, s.names = q['waist'], q['belted'], q['names']; s.tmp = tempfile.mkdtemp(); W = np.array(s.body.matrix_world); s.V = coords(s.body.data) @ W[:3, :3].T + W[:3, 3]; s.wt = np.zeros((len(s.V), len(s.names)), np.float32)
        for i, v in enumerate(s.body.data.vertices):
            for e in v.groups: s.wt[i, e.group] = e.weight
        s.wt /= np.maximum(s.wt.sum(1, keepdims=True), 1e-6); s.tree = Near(s.V); old = set(O); bpy.ops.import_scene.fbx(filepath=os.path.abspath(move)); new = [o for o in O if o not in old]; A = next(o for o in new if o.type == 'ARMATURE' and o.animation_data and o.animation_data.action); act = A.animation_data.action; slot = A.animation_data.action_slot; M = A.matrix_world.copy(); s.arm.parent = None; s.arm.matrix_world = M; bags = [c for l in act.layers for st in l.strips for c in st.channelbags]; [c.fcurves.remove(f) for c in bags for f in list(c.fcurves) if not f.data_path.startswith('pose')]; f0, f1 = act.frame_range; s.span = (int(round(f0)), int(round(f1))); [O.remove(o) for o in new]; d = s.arm.animation_data_create(); t = d.nla_tracks.new(); a = t.strips.new('ease', int(f0) - EASE, act); b = t.strips.new('move', int(round(f1)) + 10, act)
        for p in (a, b): p.action_slot = slot
        a.action_frame_start, a.action_frame_end = f0, f0 + 1e-3 + .01; a.scale = EASE / (a.action_frame_end - a.action_frame_start); a.frame_start, a.frame_end = s.span[0] - EASE, s.span[0]; a.use_auto_blend = False; a.blend_in = EASE - 2; a.extrapolation = 'NOTHING'; b.frame_start, b.frame_end = s.span[0], s.span[1]; b.extrapolation = 'HOLD_FORWARD'; print('movement', s.span, a.frame_start, a.frame_end, b.frame_start, b.frame_end); return s
    def run(s, a=None, b=None):
        """Hang, then move. The movement keeps its own picture numbers."""
        a, b = a or s.span[0], b or s.span[1]; s.arm.data.pose_position = 'POSE'; sc = bpy.context.scene
        for o in s.cloths: c = next(m for m in o.modifiers if m.type == 'CLOTH').point_cache; c.frame_start, c.frame_end = a - HANG - EASE, b
        t0 = time.time(); keep = {o.name: [] for o in s.cloths}; sc.frame_start, sc.frame_end = a - HANG - EASE, b
        for f in range(a - HANG - EASE, b + 1):
            sc.frame_set(f)
            if f >= a:
                d = bpy.context.evaluated_depsgraph_get(); [keep[o.name].append(coords(o.evaluated_get(d).data)) for o in s.cloths]
            if f == a - EASE and s.belted: # the girdle, laid round the cloth once it has settled and before the body moves
                o = bpy.data.objects['tunic']; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); q = bpy.data.objects.new('q', me); v, t, u = sew.belt(q, s.waist); T0 = coords(me); bpy.data.objects.remove(q); girdle = sew.mesh('belt', v, t, u), np.array(v, float), T0
            if f % 10 == 0: print('picture', f, round(time.time() - t0), 's', flush=True)
        if s.belted: be, v, T0 = girdle; s.still(be, s.follow(v, T0, np.array(keep['tunic'])), a); s.finish(be, .004, 0)
        for o in s.cloths: s.still(o, np.array(keep[o.name], np.float32), a); s.finish(o)
        s.a, s.b = a, b
    def follow(s, v, T0, P, k=16, out=.003):
        """The girdle rides on the very cloth it was laid on."""
        d, i = Near(T0).query(v, k); w = 1 / (d + .004); w /= w.sum(1, keepdims=True); U = np.unique(i); A = T0[U]; ca = A.mean(0); b0 = (T0[i] * w[..., None]).sum(1); r = b0 - ca; r[:, 2] = 0; off = v - b0 + r / np.linalg.norm(r, axis=1, keepdims=True) * out; Q = []
        for T in P: B = T[U]; u, _, vt = np.linalg.svd((A - ca).T @ (B - B.mean(0))); D = np.diag([1, 1, np.sign(np.linalg.det(u @ vt))]); R = u @ D @ vt; Q.append((T[i] * w[..., None]).sum(1) + off @ R)
        return np.array(Q, np.float32)
    def still(s, o, P, a):
        """The solved cloth as a plain list of positions, so nothing is solved twice."""
        import struct; Q = P.copy(); Q[1:-1] = .25 * P[:-2] + .5 * P[1:-1] + .25 * P[2:]; o.modifiers.clear(); f = os.path.join(s.tmp, o.name + '.pc2'); open(f, 'wb').write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, Q.shape[1], 0., 1., len(Q)) + Q.tobytes()); m = o.modifiers.new('moves', 'MESH_CACHE'); m.cache_format = 'PC2'; m.filepath = f; m.frame_start = a; m.interpolation = 'LINEAR'
    def save(s, out):
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in s.all]; bpy.context.scene.frame_start = s.a; bpy.ops.wm.alembic_export(filepath=os.path.abspath(out), start=s.a, end=s.b, selected=True, uvs=True, packuv=False, normals=True, face_sets=True, global_scale=100., evaluation_mode='RENDER')
def main(A):
    if A[0] == 'cut': p = Person(A[1]); p.dress(OUTFITS[A[2]]); p.pack(A[3])
    else:
        p = Person.unpack(A[1], A[2]); p.run(*map(int, A[4:6]))
        for o in p.all: n = 'M_' + o.name.split('.')[0]; m = bpy.data.materials.get(n) or bpy.data.materials.new(n); o.data.materials.clear(); o.data.materials.append(m)
        p.save(A[3])
    print('done', [(o.name, len(o.data.vertices)) for o in p.all], flush=True)
if __name__ == '__main__': main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
