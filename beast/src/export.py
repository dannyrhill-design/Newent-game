"""Writes the game file: out/beast-of-newent.glb"""
import bpy, os
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('work/beast_animated.blend')); rig = bpy.data.objects['BeastRig']; rig.animation_data.action = None
for t in list(rig.animation_data.nla_tracks): t.mute = False
for p in rig.pose.bones: p.matrix_basis = p.matrix_basis.Identity(4)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('out/beast-of-newent.glb'), export_format='GLB', export_image_format='WEBP', export_image_quality=88, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_extras=False, export_yup=True, export_skins=True, export_influence_nb=4, export_def_bones=False, export_tangents=False, export_vertex_color='MATERIAL', export_rest_position_armature=True)
