"""build.py [near|far]: sculpts, paints and rigs the arm, animates it and writes out/lake-tentacle(-far).glb and work/<kind>.blend."""
import bpy, os, sys, time, numpy as np
from PIL import Image
from mathutils import Matrix, Quaternion, Vector
import arm, rig, moves
from arm import W, H
KIND = sys.argv[1] if len(sys.argv) > 1 else 'near'; FAR = KIND == 'far'; T0 = time.time(); log = lambda *a: print(f'[{time.time() - T0:.0f}s]', *a, flush=True); TEX = os.path.abspath('work/tex'); os.makedirs(TEX, exist_ok=True); os.makedirs('out', exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.fps = moves.FPS; srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
if os.path.exists('work/skin.npz') and '--paint' not in sys.argv: hb = np.load('work/skin.npz')['hb']
else:
    h, hb, c, ro, s = arm.skin(); log('skin'); R = arm.radius(s)[:, None]; ds = np.gradient(s)[:, None]
    n = arm.normals_of(h - arm.gaussian_filter(hb, 6, mode=('nearest', 'wrap')), 2 * np.pi / W, 1.) ; g = np.gradient(h - arm.gaussian_filter(hb, 6, mode=('nearest', 'wrap')), axis=0) * R / ds; n = np.stack([n[..., 0] / n[..., 2], -g, np.ones_like(g)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = np.clip(1 - 14 * np.clip(arm.gaussian_filter(h, 7, mode=('nearest', 'wrap')) - h, 0, .05), .35, 1)
    hc, cc, rc = arm.cup_paint(); nc = arm.normals_of(hc, 2 * np.pi * .7 / hc.shape[1], 1.9 / hc.shape[0]); log('paint')
    put = lambda name, a, colour: Image.fromarray((np.clip(srgb(a) if colour else a, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(f'{TEX}/{name}.png', compress_level=1)
    put('arm_colour', c * (.55 + .45 * ao[..., None]), True); put('arm_normal', n * .5 + .5, False); put('arm_orm', np.stack([ao, ro, 0 * ro], -1), False); put('cup_colour', cc[::-1], True); put('cup_normal', (nc * (1, -1, 1))[::-1] * .5 + .5, False); put('cup_orm', np.stack([np.ones_like(rc), rc, 0 * rc], -1)[::-1], False); np.savez('work/skin.npz', hb=hb); log('saved textures')
def material(name, part):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = True; t = m.node_tree; b = t.nodes['Principled BSDF']; L = t.links.new
    def tex(k):
        p = f'{TEX}/{part}_{k}.png'
        big = Image.open(p)
        if not FAR and big.height > 2048: q = p.replace('.png', '_near.png'); big.resize((big.width, 2048), Image.LANCZOS).save(q); p = q
        if FAR: q = p.replace('.png', '_far.png'); im = Image.open(p); im.resize((im.width // 4, im.height // 4), Image.LANCZOS).save(q); p = q
        i = bpy.data.images.load(p); i.colorspace_settings.name = 'sRGB' if k == 'colour' else 'Non-Color'; n = t.nodes.new('ShaderNodeTexImage'); n.image = i; return n.outputs['Color']
    L(tex('colour'), b.inputs['Base Color']); q = t.nodes.new('ShaderNodeSeparateColor'); L(tex('orm'), q.inputs[0]); L(q.outputs['Green'], b.inputs['Roughness']); n = t.nodes.new('ShaderNodeNormalMap'); L(tex('normal'), n.inputs['Color']); L(n.outputs['Normal'], b.inputs['Normal']); return m
ar = bpy.data.armatures.new('ArmRig'); ob = bpy.data.objects.new('ArmRig', ar); S.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT'); prev = None; z = lambda s: (s - arm.UNDER) * arm.SIZE
for i, nme in enumerate(rig.NAMES): e = ar.edit_bones.new(nme); e.head, e.tail = (0, 0, z(rig.JOINT[i])), (0, 0, z(rig.JOINT[i + 1])); e.align_roll(Vector((0, -1, 0))); e.parent = prev; prev = e
bpy.ops.object.mode_set(mode='OBJECT')
def add(name, V, F, uv, s, mat):
    V = (V - (0, 0, arm.UNDER)) * arm.SIZE; me = bpy.data.meshes.new(name); F = F.astype(np.int32); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 3)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[F.ravel()].astype(np.float32).ravel()); me.materials.append(mat)
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; fn = np.cross(b - a, c - a); N = np.zeros_like(V); [np.add.at(N, F[:, k], fn) for k in range(3)]; _, inv = np.unique(np.round(V, 5), axis=0, return_inverse=True); inv = inv.ravel(); M = np.zeros((inv.max() + 1, 3)); np.add.at(M, inv, N); N = M[inv]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); me.normals_split_custom_set_from_vertices(N.tolist())      # one smooth normal across the texture seam
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); I, B = rig.weights(s); acc = {}
    for k in range(4):
        for vi, (bi, w) in enumerate(zip(I[:, k], B[:, k])): acc[(vi, bi)] = acc.get((vi, bi), 0) + w
    G = [o.vertex_groups.new(name=n) for n in rig.NAMES]; [G[bi].add([vi], float(w), 'REPLACE') for (vi, bi), w in acc.items() if w > 1e-4]; o.parent = ob; o.modifiers.new('Armature', 'ARMATURE').object = ob; log(name, len(F), 'triangles'); return o
V, F, uv, s = arm.tube(*((64, 12) if FAR else (230, 44)), arm.gaussian_filter(hb, 6, mode=('nearest', 'wrap'))); a, b, c = V[F[:400, 0]], V[F[:400, 1]], V[F[:400, 2]]; F = F if (np.cross(b - a, c - a) * (a * (1, 1, 0))).sum() > 0 else F[:, ::-1]
add('Tentacle', V, F, uv, s, material('TentacleSkin', 'arm')); add('Suckers', *(arm.suckers(lambda r: 7, .05, True) if FAR else arm.suckers()), material('TentacleSuckers', 'cup'))
M = {b.name: b.matrix_local.to_3x3() for b in ar.bones}; ob.animation_data_create()
for name, dur, fn, loop in moves.CLIPS:
    act = bpy.data.actions.new(name); ob.animation_data.action = act; n = round(dur * moves.FPS); last = {}
    for pb in ob.pose.bones: pb.rotation_mode = 'QUATERNION'
    for f in range(n + 1):
        rot, off = fn(0. if loop and f == n else f / moves.FPS)
        for i, nme in enumerate(rig.NAMES):
            m = M[nme]; ax = Vector(rot[i]); q = (m.transposed() @ Quaternion(ax, ax.length).to_matrix() @ m).to_quaternion(); q = -q if nme in last and q.dot(last[nme]) < 0 else q; last[nme] = q; pb = ob.pose.bones[nme]; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f, group=nme)
            if i == 0: pb.location = m.transposed() @ Vector(off) * arm.SIZE; pb.keyframe_insert('location', frame=f, group=nme)
    for fc in act.layers[0].strips[0].channelbags[0].fcurves:
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'
    tr = ob.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act); tr.mute = True
log('animated'); ob.animation_data.action = None; bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'work/{KIND}.blend'), compress=True)
for t in ob.animation_data.nla_tracks: t.mute = False
for p in ob.pose.bones: p.matrix_basis = Matrix.Identity(4)
out = os.path.abspath('out/lake-tentacle' + ('-far' if FAR else '') + '.glb'); bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='WEBP', export_image_quality=86, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_skins=True, export_influence_nb=4, export_def_bones=False, export_rest_position_armature=True); log('MB', os.path.getsize(out) / 1e6)
