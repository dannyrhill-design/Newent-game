"""The Beast's dance (beast/src/jig.py) as an FBX for the film.
    cd beast; BEAST_BLEND=beast_rigged.blend python ../cutscenes/src/dance_film.py OUT"""
import os,sys; sys.path.insert(0,'src'); TO=os.path.abspath(sys.argv[1])
from jig import *
clip('jig',LONG,jig,round(LONG*30),False); act=bpy.data.actions['jig']; rig.animation_data.nla_tracks and rig.animation_data.nla_tracks.remove(rig.animation_data.nla_tracks[0]); rig.animation_data.action=act
s=bpy.context.scene; s.render.fps=30; s.frame_start,s.frame_end=0,520; bpy.ops.wm.save_as_mainfile(filepath=f'{TO}/dance.blend',compress=True)
bpy.ops.wm.open_mainfile(filepath=f'{TO}/dance.blend'); rig=bpy.data.objects['BeastRig']; s=bpy.context.scene
for o in s.objects: o.hide_viewport = o.type != 'ARMATURE'
[o.select_set(o==rig) for o in s.objects]; bpy.context.view_layer.objects.active=rig; bpy.ops.export_scene.fbx(filepath=f'{TO}/A_Beast_dance.fbx',use_selection=True,object_types={'ARMATURE'},add_leaf_bones=False,mesh_smooth_type='FACE',bake_anim=True,bake_anim_use_nla_strips=False,bake_anim_use_all_actions=False,bake_anim_simplify_factor=0.)
