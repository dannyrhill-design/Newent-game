"""The Forsaken for Unreal: one skinned model, his movements, and his colours.

    python him.py forsaken.blend OUT

Unreal keeps one set of vertex colours, so his skin is `col` (linear), and the second UV set ("glow, burn")
holds how much he glows and how charred he is. His head keeps every point; the rest is thinned.
"""
import bpy, numpy as np, sys, os
KEEP = {'Forsaken body': .22, 'Forsaken mantle': .45, 'Forsaken robe': .45, 'Forsaken hands': .5, 'Forsaken crown': .6}
def get(m, n, k):
    a = m.attributes[n]; v = np.zeros(len(a.data) * k, np.float32)
    a.data.foreach_get({1: 'value', 3: 'vector', 4: 'color'}[k], v); return v.reshape(-1, k), a.domain
def thin(o, k):
    d = o.modifiers.new('thin', 'DECIMATE'); d.ratio = k; bpy.context.view_layer.objects.active = o
    with bpy.context.temp_override(object=o, active_object=o): bpy.ops.object.modifier_move_to_index(modifier='thin', index=0); bpy.ops.object.modifier_apply(modifier='thin')
def dress(o):
    m = o.data; n = len(m.loops); li = np.zeros(n, np.int32); m.loops.foreach_get('vertex_index', li)
    def corner(name):
        a = m.attributes.get(name)
        if a is None: return np.zeros((n, 1), np.float32)
        k = {'FLOAT': 1, 'FLOAT_VECTOR': 3, 'FLOAT_COLOR': 4, 'BYTE_COLOR': 4}[a.data_type]; v, d = get(m, name, k); return v[li] if d == 'POINT' else v
    c, g, b = corner('col'), corner('glow'), corner('burn')
    if c.shape[1] < 4: c = np.c_[np.repeat(c, 3, 1) if c.shape[1] == 1 else c, np.ones(n)]
    print(o.name, len(m.vertices), 'col', c.mean(0).round(3), 'glow', g[:, 0].max().round(3), 'burn', b[:, 0].max().round(3))
    for q in [a.name for a in m.color_attributes]: m.color_attributes.remove(m.color_attributes[q])
    a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', c.astype(np.float32).ravel())
    for name in ('UVMap', 'glow burn'):
        if name not in m.uv_layers: m.uv_layers.new(name=name)
    m.uv_layers['glow burn'].data.foreach_set('uv', np.c_[g[:, 0], b[:, 0]].astype(np.float32).ravel())
def out(path, objs, **k):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]
    bpy.ops.export_scene.fbx(filepath=path, use_selection=True, object_types={'ARMATURE', 'MESH'}, add_leaf_bones=False, mesh_smooth_type='FACE', colors_type='LINEAR', bake_anim_use_nla_strips=False, bake_anim_use_all_actions=False, bake_anim_simplify_factor=0., use_armature_deform_only=False, **k)
def main():
    src, to = sys.argv[1:3]; os.makedirs(to, exist_ok=True); bpy.ops.wm.open_mainfile(filepath=src); bpy.context.scene.render.fps = 24
    arm = bpy.data.objects['Forsaken']; body = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == arm]; ad = arm.animation_data_create()
    for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
    ad.action = None; arm.data.pose_position = 'REST'
    for o in body:
        if o.name in KEEP: thin(o, KEEP[o.name])
        dress(o)
    for q in (o.name.replace('Forsaken ', '') for o in body): out(f'{to}/SK_Forsaken_{q.replace(" ", "_")}.fbx', [arm, bpy.data.objects['Forsaken ' + q]], bake_anim=False)
    arm.data.pose_position = 'POSE'; s = bpy.context.scene
    for a in list(bpy.data.actions):
        ad.action = a
        if a.slots: ad.action_slot = a.slots[0]
        s.frame_start, s.frame_end = map(int, a.frame_range); out(f'{to}/A_Forsaken_{a.name}.fbx', [arm], bake_anim=True)
main()
