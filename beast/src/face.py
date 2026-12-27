"""The talking close-up: gives work/face_rigged.blend its face shapes, performs his lines in step with the sound times in voice/, adds an idle loop, and writes out/beast-face.glb.
Clips: one say_... for each file in voice/ (played once; the length is in the file), which start and end on the first frame of the idle, and face_idle (loop, 6 s)."""
import os; os.environ['BEAST_BLEND'] = 'work/face_rigged.blend'
import numpy as np, bpy, anim
from mathutils import Matrix
from sdf import euler, smooth
from shape import *
import parts
anim.FPS = FPS = 30; S = bpy.context.scene; S.render.fps = FPS; rig = anim.rig

# ---------- face shapes: smooth pushes in head space, the same for skin and hair ----------
M0 = np.array([to_world(e) - HEAD_AT for e in np.eye(3)]).T; local = lambda v: np.linalg.solve(M0, (v - HEAD_AT).T).T
R17, P17 = euler(17).astype(float), np.array([0, 0, -.052]); g = lambda x, w: np.exp(-(x / w) ** 2)
def fields(l, jaw, lip=True):
    """Displacements in head space. l: points; jaw: how much each follows the lower jaw."""
    ax, sx = np.abs(l[:, 0]), np.sign(l[:, 0]); x, y, z = l.T; j = (l - P17) @ R17 + P17; o = 0 * x; left = smooth(-.02, .02, x); V = lambda a, b, c: np.stack([a + o, b + o, c + o], 1)
    top = -.040 - .10 * np.clip(-y - .06, 0, 1); U = (1 - jaw) * g(np.maximum(z - top, 0), .026) * smooth(-.035, -.075, y) * smooth(-.300, -.285, y); L = jaw * g(np.minimum(j[:, 2] + .058, 0), .026) * smooth(-.035, -.075, y)
    front = smooth(-.10, -.19, y); side = smooth(.012, .032, ax); C = np.exp(-((ax - .050) ** 2 + (y + .070) ** 2 + (z + .066) ** 2) / .036 ** 2); ck = np.exp(-(((ax - .070) / .034) ** 2 + ((y + .075) / .045) ** 2 + ((z + .005) / .034) ** 2)); disc = smooth(-.235, -.275, y) * (1 - jaw); bridge = np.exp(-((y + .17) / .05) ** 2) * smooth(-.03, .02, z) * (1 - jaw)
    ez = z - EYE[2]; ex = ax - EYE[0]; ed = np.sqrt(ex ** 2 + (y - EYE[1]) ** 2 + ez ** 2); brow = np.exp(-((ex / .036) ** 2 + ((ez - .036) / .022) ** 2)) * smooth(-.02, -.07, y); inner = np.exp(-(((ax - .026) / .022) ** 2 + ((ez - .034) / .026) ** 2)) * smooth(-.02, -.07, y); low = np.exp(-((ex / .032) ** 2 + ((ez + .026) / .017) ** 2)) * smooth(-.04, -.08, y)
    sm = V(sx * .010, .018, .022) * C[:, None] + V(sx * .010, -.006, .013) * ck[:, None] + V(sx * .003, .004, .008) * (U * side * (1 - front))[:, None] + V(sx * .003, .004, .004) * (L * side * (1 - front))[:, None] + V(0, 0, .0045) * low[:, None]
    bu = V(0, .002, .0125) * brow[:, None] + V(0, 0, .006) * inner[:, None]
    return dict(
        smile_L=sm * left[:, None], smile_R=sm * (1 - left)[:, None], brow_up_L=bu * left[:, None], brow_up_R=bu * (1 - left)[:, None],
        brow_down=V(0, -.003, -.007) * brow[:, None] + V(-sx * .004, -.002, -.008) * inner[:, None],
        wide=V(sx * .010, .010, .001) * C[:, None] + V(sx * .004, 0, .004) * (U * side)[:, None] + V(sx * .005, 0, -.003) * (L * side)[:, None],
        round=np.stack([-x * .30, o - .012, o - .007], 1) * (U * smooth(-.30, -.25, y))[:, None] + np.stack([-x * .42, o - .020, o + .009], 1) * L[:, None] + V(-sx * .012, -.020, .002) * C[:, None],
        upper_raise=V(sx * .003, .003, .013) * (U * side)[:, None] + V(0, .002, .005) * bridge[:, None], lower_drop=V(sx * .004, -.004, -.013) * L[:, None],
        lower_up=V(0, .004, .015) * L[:, None], press=V(0, 0, -.011) * U[:, None] + V(0, -.003, .013) * L[:, None] + V(-sx * .002, -.004, 0) * C[:, None],
        squint=V(0, -.001, .0085) * low[:, None] + V(0, -.003, .004) * ck[:, None], flare=V(sx * .006, -.001, .003) * (disc * g(ax - .024, .014))[:, None], snout_up=V(0, .007, .012) * disc[:, None] + V(0, .003, .004) * bridge[:, None], puff=V(sx * .012, -.002, 0) * np.exp(-(((ax - .060) / .03) ** 2 + ((y + .095) / .04) ** 2 + ((z + .035) / .03) ** 2))[:, None])
def coords(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3).astype(float)
def weight(o, n):
    k = o.vertex_groups[n].index if n in o.vertex_groups else -1; return np.array([next((q.weight for q in v.groups if q.group == k), 0.) for v in o.data.vertices])
def shapes(o, disp):
    v = coords(o); o.shape_key_add(name='Basis', from_mix=False)
    for n, d in disp.items():
        d = np.where(np.linalg.norm(d, axis=1, keepdims=True) < .00025, 0, d); k = o.shape_key_add(name=n, from_mix=False); k.data.foreach_set('co', (v + d).astype(np.float32).ravel())
ob = {n: bpy.data.objects['Beast_' + n] for n in ('Head', 'HeadFur', 'ClawsTeethTongue')}
for n in ('Head', 'HeadFur'):
    o = ob[n]; l = local(coords(o)); D = fields(l, weight(o, 'jaw'))
    for d in D.values():                                                                    # skin slides over the eyeballs, never through them
        for s in (1, -1): p = l + d - EYE * (s, 1, 1); r = np.linalg.norm(p, axis=1); near = np.linalg.norm(l - EYE * (s, 1, 1), axis=1) >= EYE_R + .0002; d += p * (np.maximum((EYE_R + .0006) / np.maximum(r, 1e-6) - 1, 0) * near)[:, None]
    shapes(o, {k: d @ M0.T for k, d in D.items()})
o = ob['ClawsTeethTongue']; v = coords(o); isT = weight(o, 'tongue1') + weight(o, 'tongue2') > 0; l = local(v); base = parts.tongue(); T = np.zeros(len(v)); T[:] = np.clip((-.070 - ((l - P17) @ R17 + P17)[:, 1]) / .128, 0, 1)
at = lambda q: np.stack([np.interp(T, np.linspace(0, 1, 16), q[:, k]) for k in range(3)], 1); col = np.empty(len(v) * 4, np.float32); o.data.color_attributes['Color'].data.foreach_get('color', col); col = col.reshape(-1, 4); isT |= (col[:, 0] > col[:, 1] * 1.9) & (np.abs(l[:, 0]) < .03) & (T < .4) & (weight(o, 'jaw') > .5)
shapes(o, {k: ((at(parts.tongue(**a)) - at(base)) * isT[:, None]) @ M0.T for k, a in (('tongue_up', dict(lift=1.)), ('tongue_out', dict(out=1.)))}); print('tongue points', isT.sum(), flush=True)

# ---------- performance ----------
from acting import FACE, SAY, rest                                                          # which also gives anim.solve the face to keep
objs = list(ob.values())
def perform(name, dur, fn, loop):
    FACE.clear(); n = round(dur * FPS); anim.clip(name, dur, fn, n, loop)
    for o in objs:
        K = o.data.shape_keys; K.animation_data_create(); act = bpy.data.actions.new(name + '_' + o.name); act.use_fake_user = True; K.animation_data.action = act
        for kb in K.key_blocks[1:]:
            y = np.clip([m.get(kb.name, 0.) for m in FACE], 0, 1.35); kb.slider_max = 2; kb.value = 0; kb.keyframe_insert('value', frame=0); fc = next(f for f in act.layers[0].strips[0].channelbags[0].fcurves if f'"{kb.name}"' in f.data_path); fc.keyframe_points.clear(); fc.keyframe_points.add(n + 1); fc.keyframe_points.foreach_set('co', np.stack([np.arange(n + 1), y], 1).ravel().astype(np.float32)); fc.update()
            for q in fc.keyframe_points: q.interpolation = 'LINEAR'
        slot = act.slots[0]; K.animation_data.action = None; tr = K.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act); st.action_slot = slot; tr.mute = True
for name, dur, fn in SAY: perform(name, dur, fn, False)
perform('face_idle', 6., rest, True)
c = rest(0); gap = lambda p, q: max(abs(x - y) for k in ('head', 'chyz', 'ears', 'blink') for x, y in zip(p[k], q[k])); mg = lambda p, q: max(abs(p['morph'].get(k, 0) - q['morph'].get(k, 0)) for k in {*p['morph'], *q['morph']}); [print('join', n, k, gap(f(k), c), mg(f(k), c), flush=True) for n, _, f in SAY for k in (0, 1)]
rig.animation_data.action = None; bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('work/face_animated.blend'), compress=True)
for x in [rig] + [o.data.shape_keys for o in objs]:
    for t in x.animation_data.nla_tracks: t.mute = False
for p in rig.pose.bones: p.matrix_basis = Matrix.Identity(4)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('out/beast-face.glb'), export_format='GLB', export_image_format='WEBP', export_image_quality=82, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_skins=True, export_influence_nb=4, export_def_bones=False, export_vertex_color='MATERIAL', export_rest_position_armature=True, export_morph=True, export_morph_normal=True, export_try_sparse_sk=True)
print('MB', os.path.getsize('out/beast-face.glb') / 1e6)
