"""The Forsaken's right hand and forearm on their own, for the scene when your life runs out: out/forsaken-hand.glb.
Usage: python hand_out.py <forsaken.blend> (made by forsaken/src/film.py)"""
import bpy, bmesh, sys, os
bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); arm.animation_data_clear(); arm.data.pose_position = 'REST'
KEEP = lambda n: n.endswith('.R') and n.split('.')[0].split('-')[0].rstrip('0123456789') in ('lowerarm', 'wrist', 'finger', 'iron')
parts = [o for o in bpy.data.objects if o.type == 'MESH' and o.name in ('Forsaken body', 'Forsaken hands')]
for o in list(bpy.data.objects):
    if o not in parts and o is not arm: bpy.data.objects.remove(o)
for o in parts:
    names = {g.index: g.name for g in o.vertex_groups}; bm = bmesh.new(); bm.from_mesh(o.data); lay = bm.verts.layers.deform.verify()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if sum(w for i, w in v[lay].items() if KEEP(names[i])) < .55], context='VERTS'); bm.to_mesh(o.data); bm.free()
    for g in list(o.vertex_groups):
        if not KEEP(g.name): o.vertex_groups.remove(g)
    n = len(o.data.polygons); print(o.name, len(o.data.vertices), n, [round(x, 3) for x in o.dimensions], [list(m.name for m in o.data.materials)], [(a.name, a.data_type, a.domain) for a in o.data.color_attributes])
    if n > 24000: d = o.modifiers.new('fewer', 'DECIMATE'); d.ratio = 24000 / n; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_move_to_index(modifier='fewer', index=0); bpy.ops.object.modifier_apply(modifier='fewer')
    o.data.materials.clear(); m = bpy.data.materials.new('hand'); o.data.materials.append(m); o.data.color_attributes.active_color_index = 0
bpy.context.view_layer.objects.active = arm; bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for b in list(arm.data.edit_bones):
    if not KEEP(b.name): arm.data.edit_bones.remove(b)
bpy.ops.object.mode_set(mode='OBJECT'); print([(b.name, [round(x, 3) for x in b.head_local]) for b in arm.data.bones]); arm.data.pose_position = 'POSE'
bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.dirname(__file__), '../out/forsaken-hand.glb'), export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_morph=False)
