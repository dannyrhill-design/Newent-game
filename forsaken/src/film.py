"""The Forsaken for the films: python film.py OUT.blend DETAIL   (DETAIL 1 is everything that was sculpted, .1 a light one for staging)

Armature `Forsaken` with all movements as actions, 24 frames a second, normal human size (2 m to the crown of the skull, 2.3 m
with the halo), Z up, facing -Y. Colour, roughness and glow are on the points (`col`, `glow`), with fine pores and weave added in the
materials. `burn` runs from 0 at the finger ends to 1 at the hem: the order in which fire spreads over him."""
import sys, os, time, bpy, numpy as np, fast_simplification as fs
from mathutils import Matrix
from moves import *
Z = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]]) # from the sculpting axes to Blender's
def reach(v):
    """How late the fire gets there."""
    out = np.full(len(v), 9.); 
    for S, sg in (('L', 1), ('R', -1)):
        pts = [F.rig.tail(f'finger3-3.{S}'), J(f'wrist.{S}'), J(f'lowerarm01.{S}'), J(f'upperarm01.{S}'), J('spine01')]; at = 0
        for a, b in zip(pts, pts[1:]): d = b - a; l = np.linalg.norm(d); t = np.clip((v - a) @ d / l ** 2, 0, 1); q = np.linalg.norm(v - a - t[:, None] * d, axis=1); out = np.minimum(out, at + t * l + np.maximum(q - .05, 0) * 1.3); at += l
    return out
def bones():
    a = bpy.data.armatures.new('Forsaken'); o = bpy.data.objects.new('Forsaken', a); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    for i, n in enumerate(NAMES):
        e = a.edit_bones.new(n); e.head = Z @ HEAD[i]; t = Z @ tail(n); e.tail = t if np.linalg.norm(t - Z @ HEAD[i]) > 1e-3 else Z @ (HEAD[i] + [0, .03, 0])
        if PARENT[i] >= 0: e.parent = a.edit_bones[NAMES[PARENT[i]]]
    bpy.ops.object.mode_set(mode='OBJECT'); a.display_type = 'STICK'
    for title, test in (('Body', lambda n: not n.startswith(('robe', 'cloak', 'iron', 'finger'))), ('Fingers', lambda n: n.startswith('finger')), ('Cloth and irons', lambda n: n.startswith(('robe', 'cloak', 'iron')))):
        c = a.collections.new(title); [c.assign(b) for b in a.bones if test(b.name)]
    return o
def action(o, name):
    from bpy_extras.anim_utils import action_ensure_channelbag_for_slot
    R, H = bake(name); n = len(R); a = bpy.data.actions.new(name); a.use_fake_user = True; slot = a.slots.new('OBJECT', o.name); bag = action_ensure_channelbag_for_slot(a, slot); rest = np.array([np.array(o.data.bones[b].matrix_local) for b in NAMES]); P = np.zeros((n, len(NAMES), 4, 4)); P[..., 3, 3] = 1; P[..., :3, :3] = np.einsum('ij,fbjk,lk->fbil', Z, R, Z) @ rest[None, :, :3, :3]; P[..., :3, 3] = H @ Z.T
    fr = np.arange(1, n + 1, dtype=np.float32)
    def curves(path, data, group):
        for k in range(data.shape[1]): c = bag.fcurves.new(path, index=k, group_name=group); c.keyframe_points.add(n); c.keyframe_points.foreach_set('co', np.stack([fr, data[:, k].astype(np.float32)], 1).ravel()); c.keyframe_points.foreach_set('interpolation', np.full(n, 1, np.int32)) if False else None; c.update()
    for i, b in enumerate(NAMES):
        p = PARENT[i]; L = rest[i] if p < 0 else np.linalg.inv(rest[p]) @ rest[i]; W = P[:, i] if p < 0 else np.linalg.inv(P[:, p]) @ P[:, i]; M = np.linalg.inv(L) @ W; q = np.array([rg.quat(m[:3, :3]) for m in M])[:, [3, 0, 1, 2]]
        for f in range(1, n):
            if q[f] @ q[f - 1] < 0: q[f] *= -1
        curves(f'pose.bones["{b}"].rotation_quaternion', q, b)
        if np.abs(M[:, :3, 3]).max() > 2e-4: curves(f'pose.bones["{b}"].location', M[:, :3, 3], b)
    a.frame_range = (1, n); a.use_cyclic = MOVES[name][1]; return a, slot
def material(name, scale, depth, glow=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; L = t.links.new; new = t.nodes.new; b = t.nodes['Principled BSDF']; c = new('ShaderNodeAttribute'); c.attribute_name = 'col'; r = new('ShaderNodeAttribute'); r.attribute_name = 'rest'; g = new('ShaderNodeAttribute'); g.attribute_name = 'glow'; L(g.outputs['Fac'], b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value = (1, .16, .02, 1)
    mp = new('ShaderNodeVectorMath'); mp.operation = 'MULTIPLY'; mp.inputs[1].default_value = scale; L(r.outputs['Vector'], mp.inputs[0]); n = new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = 5; n.inputs['Roughness'].default_value = .62; L(mp.outputs[0], n.inputs['Vector']); bu = new('ShaderNodeBump'); bu.inputs['Distance'].default_value = depth; bu.inputs['Strength'].default_value = .8; L(n.outputs['Fac'], bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal'])
    mx = new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; ra = new('ShaderNodeMapRange'); L(n.outputs['Fac'], ra.inputs[0]); ra.inputs[1].default_value, ra.inputs[2].default_value, ra.inputs[3].default_value, ra.inputs[4].default_value = .3, .7, .55, 1.4; L(c.outputs['Color'], mx.inputs[6]); L(ra.outputs[0], mx.inputs[7]); L(mx.outputs[2], b.inputs['Base Color']); L(c.outputs['Alpha'], b.inputs['Roughness']); return m
def skinned(name, v, f, q, W, arm, mat):
    v = v.astype(np.float32); me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', (v @ Z.T).astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); me.update(calc_edges=True)
    me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[q['col'], q['rough']].astype(np.float32).ravel()); me.attributes.new('glow', 'FLOAT', 'POINT').data.foreach_set('value', q['glow'].astype(np.float32)); me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', v.ravel()); bu = reach(v); me.attributes.new('burn', 'FLOAT', 'POINT').data.foreach_set('value', np.clip(bu / 2.35, 0, 1).astype(np.float32)); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); i, w = four(W); gs = [o.vertex_groups.new(name=n) for n in NAMES]; w = np.round(w * 64) / 64 # few different weights, so that they can be given in groups
    for b in np.unique(i[w > 0]):
        m = (i == b) & (w > 0); idx = np.where(m.any(1))[0]; x = (w * m).sum(1)[idx]
        for val in np.unique(x): gs[b].add(idx[x == val].tolist(), float(val), 'REPLACE')
    for n in [n for g, n in zip(gs, NAMES) if not (i[w > 0] == IDX[n]).any()]: o.vertex_groups.remove(o.vertex_groups[n])
    o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm; return o
def thinned(q, share):
    if share >= .999: return q['v'], q['f'], q
    v, f = fs.simplify(q['v'], q['f'], target_count=int(len(q['f']) * share)); i = cKDTree(q['v']).query(v, workers=4)[1]; return v, f, {k: q[k][i] for k in ('col', 'rough', 'glow')}
SHARE = dict(body=.5, head=1., crown=.6, **{'upper teeth': .5, 'lower teeth': .5}, robe=.5, mantle=.5, hands=.5, irons=.4)
if __name__ == '__main__':
    out, detail = os.path.abspath(sys.argv[1]), float(sys.argv[2]); t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 24; arm = bones(); mats = dict(skin=material('Forsaken skin', (900, 500, 900), .0007), cloth=material('Forsaken cloth', (900, 160, 900), .0009), bone=material('Forsaken bone', (500, 180, 500), .0006), iron=material('Forsaken iron', (400, 400, 400), .0005)); mats['iron'].node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .7
    for p in PARTS:
        q = part(p); v, f, q = thinned(q, SHARE[p] * detail); o = skinned('Forsaken ' + p, v, f, q, weights(p, v), arm, mats[dict(body='skin', head='skin', hands='skin', robe='cloth', mantle='cloth', irons='iron').get(p, 'bone')]); print(p, len(f), f'{time.time() - t0:.0f}s', flush=True)
    for b in arm.pose.bones: b.rotation_mode = 'QUATERNION'
    arm.animation_data_create(); acts = {n: action(arm, n) for n in MOVES}; arm.animation_data.action, arm.animation_data.action_slot = acts['idle']; s.frame_start, s.frame_end = 1, 144; print('movements', f'{time.time() - t0:.0f}s', {n: int(a.frame_range[1]) for n, (a, _) in acts.items()})
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True); print(os.path.getsize(out) // 1000000, 'MB')
