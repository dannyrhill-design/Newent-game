"""Dresses one of Unreal's people and lets the clothes move with them.

    python dress.py BODY.fbx OUTFIT OUT.abc [first last] [--blend file.blend] [--still picture.png frame]
BODY.fbx: the whole body with its skeleton and a movement whose first picture is the reference pose. Out comes an Alembic with every garment,
one point more or less nowhere: Unreal reads it as a geometry cache. The clothes hang for HANG pictures before the movement begins.
Needs numpy, scipy, scikit-image and bpy (pip install bpy), or Blender with the first three put into its own Python."""
import math, os, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, sew
HANG = 24
OUTFITS = {
    'villager': dict(tunic=dict(hem='knee', belt=.30), hose=1, shoes=1, belt=1, cloak=dict(hem=.42)),
    'osric': dict(tunic=dict(hem='thigh', belt=.26, sleeve=.022), hose=1, shoes=1, belt=1, hood=dict(ease=.03)),
    'edith': dict(tunic=dict(hem=.07, belt=.20, flare=.24, sleeve=.034), shoes=1, belt=1, veil=dict(ease=.018, cape=.15)),
    'gown': dict(tunic=dict(hem=.06, belt=.20, flare=.22), shoes=1, belt=1), 'plain': dict(tunic=dict(hem='knee', belt=.28), hose=1, shoes=1, belt=1)}
def coords(me): v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); return v.reshape(-1, 3).astype(float)
class Person:
    def __init__(s, path):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = 30; bpy.ops.import_scene.fbx(filepath=path); s.arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); s.body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); s.arm.data.pose_position = 'REST'; bpy.context.view_layer.update(); g = lambda n: np.array(s.arm.matrix_world @ s.arm.data.bones[n].head_local); W = np.array(s.body.matrix_world); v = coords(s.body.data); s.V = v @ W[:3, :3].T + W[:3, 3]; s.body.data.calc_loop_triangles(); s.F = np.array([t.vertices for t in s.body.data.loop_triangles]); s.J = dict(neck=g('neck_01'), head=g('head'), shoulder=g('upperarm_l'), elbow=g('lowerarm_l'), wrist=g('hand_l'), hip=g('thigh_l'), knee=g('calf_l'), ankle=g('foot_l'))
        if s.J['shoulder'][0] < 0: s.J = {k: q * [-1, 1, 1] for k, q in s.J.items()}
        s.J['waist'] = np.array([0, 0, s.J['hip'][2] + .13]); a = s.arm.animation_data.action if s.arm.animation_data else None; s.span = tuple(int(round(q)) for q in a.frame_range) if a else (1, 1); s.cloths = []; s.all = []; s.tmp = tempfile.mkdtemp(); s.skin()
    def skin(s):
        """A lighter body for the cloth to lie on, bound to the same bones."""
        from scipy.spatial import cKDTree
        s.names = [g.name for g in s.body.vertex_groups]; n = len(s.V); s.wt = np.zeros((n, len(s.names)), np.float32)
        for i, q in enumerate(s.body.data.vertices):
            for e in q.groups: s.wt[i, e.group] = e.weight
        s.wt /= np.maximum(s.wt.sum(1, keepdims=True), 1e-6); s.tree = cKDTree(s.V); s.hull = sew.mesh('hull', s.V, s.F); m = s.hull.modifiers.new('d', 'DECIMATE'); m.ratio = min(1., 26000 / len(s.F)); me = bpy.data.meshes.new_from_object(s.hull.evaluated_get(bpy.context.evaluated_depsgraph_get())); s.hull.modifiers.clear(); s.hull.data = me; s.bind(s.hull); s.body.hide_render = s.hull.hide_render = True; s.body.hide_viewport = True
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
        q = dict(fit['tunic']); b = q.pop('belt', None); hem = q.pop('hem'); hem = H.get(hem, hem); v, t = sew.cut(V, F, J, hem=hem, **q); tu = sew.mesh('tunic', v, t, sew.uvs(v, J)); s.soft(tu, lambda p: .9 * (np.hypot(p[:, 0], p[:, 1] - nk[1]) < .125) * (p[:, 2] > nk[2] - .07), [], (J['waist'][2], .03) if b else None, tight=b or 0); under = [tu]; s.waist = J['waist'][2]
        for k in ('hood', 'veil'):
            if k in fit: v, t = sew.hood(V, F, J, **fit[k]); top = V[:, 2].max(); h = sew.mesh(k, v, t, np.stack([np.arctan2(v[:, 0], -v[:, 1]) * .15, v[:, 2]], 1)); s.soft(h, lambda p: np.clip((p[:, 2] - top + .05) / .04, 0, 1), under, mass=.3, bend=.9 if k == 'hood' else .25); under.append(h)
        if 'cloak' in fit: v, t, uv = sew.cloak(J, **fit['cloak']); c = sew.mesh('cloak', v, t, uv); s.soft(c, lambda p, n=uv: 1. * (n[:, 1] < .02), under, mass=.6, bend=1.2, gap=.006); under.append(c)
        for o in s.cloths[:-1]: o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .004
        s.belted = 'belt' in fit
    def run(s, a=None, b=None):
        """Hang, then move. The movement keeps its own picture numbers."""
        a, b = a or s.span[0], b or s.span[1]; s.arm.data.pose_position = 'POSE'; sc = bpy.context.scene
        for o in s.cloths: c = next(m for m in o.modifiers if m.type == 'CLOTH').point_cache; c.frame_start, c.frame_end = a - HANG, b
        t0 = time.time(); keep = {o.name: [] for o in s.cloths}; sc.frame_start, sc.frame_end = a - HANG, b
        for f in range(a - HANG, b + 1):
            sc.frame_set(f)
            if f >= a:
                d = bpy.context.evaluated_depsgraph_get(); [keep[o.name].append(coords(o.evaluated_get(d).data)) for o in s.cloths]
            if f == a and s.belted: # the girdle, laid round the cloth once it has settled
                o = bpy.data.objects['tunic']; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); q = bpy.data.objects.new('q', me); v, t, u = sew.belt(q, s.waist); bpy.data.objects.remove(q); be = sew.mesh('belt', v, t, u); s.bind(be, 24); s.finish(be, .004, 0)
            if f % 10 == 0: print('picture', f, round(time.time() - t0), 's', flush=True)
        for o in s.cloths: s.still(o, np.array(keep[o.name], np.float32), a); s.finish(o)
        s.a, s.b = a, b
    def still(s, o, P, a):
        """The solved cloth as a plain list of positions, so nothing is solved twice."""
        import struct; Q = P.copy(); Q[1:-1] = .25 * P[:-2] + .5 * P[1:-1] + .25 * P[2:]; o.modifiers.clear(); f = os.path.join(s.tmp, o.name + '.pc2'); open(f, 'wb').write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, Q.shape[1], 0., 1., len(Q)) + Q.tobytes()); m = o.modifiers.new('moves', 'MESH_CACHE'); m.cache_format = 'PC2'; m.filepath = f; m.frame_start = a; m.interpolation = 'LINEAR'
    def save(s, out):
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in s.all]; bpy.context.scene.frame_start = s.a; bpy.ops.wm.alembic_export(filepath=os.path.abspath(out), start=s.a, end=s.b, selected=True, uvs=True, packuv=False, normals=True, face_sets=True, global_scale=100., evaluation_mode='RENDER')
def main(A):
    opt = {}; B = [*A]
    for k, n in (('--blend', 1), ('--still', 2)):
        if k in B: i = B.index(k); opt[k] = B[i + 1:i + 1 + n]; del B[i:i + 1 + n]
    p = Person(B[0]); p.dress(OUTFITS[B[1]]); p.run(*map(int, B[3:5]))
    for o in p.all: m = bpy.data.materials.get('M_' + o.name.split('.')[0]) or bpy.data.materials.new('M_' + o.name.split('.')[0]); o.data.materials.clear(); o.data.materials.append(m)
    if '--blend' in opt: p.body.hide_render = p.body.hide_viewport = False; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opt['--blend'][0]))
    if B[2] != '-': p.save(B[2])
    print('done', [(o.name, len(o.data.vertices)) for o in p.all], flush=True)
if __name__ == '__main__': main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
