"""shot.py out.jpg action frame cam target lens w h samples mood(studio|night)"""
import bpy, sys, os
from mathutils import Vector
out, act, fr, cam, tgt, lens, w, h, sm, mood = sys.argv[1:11]
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('work/beast_animated.blend')); S = bpy.context.scene; rig = bpy.data.objects['BeastRig']; ad = rig.animation_data
if act == 'rest': ad.action = None; [setattr(p, 'matrix_basis', p.matrix_basis.Identity(4)) for p in rig.pose.bones]
else: a = bpy.data.actions[act]; ad.action = a; ad.action_slot = a.slots[0]
S.frame_set(int(float(fr)), subframe=float(fr) % 1)
T = Vector(map(float, tgt.split(',')))
def light(loc, e, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.2)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background'].inputs
if mood == 'studio': light((-2.4, -3, 3.2), 260, 1.4, (1, .95, .88)); light((2.8, 1.6, 2.8), 300, 1, (.7, .82, 1)); light((2.2, -3, .8), 60, 2, (1, 1, 1)); bg[0].default_value = (.11, .12, .135, 1); g = (.10, .10, .105, 1)
else: light((2.6, 2.8, 3.8), 300, .8, (.55, .70, 1)); light((-2.6, 1.4, 2.6), 130, .8, (.55, .70, 1)); light((-1.5, -3.4, 2.6), 120, .9, (.78, .86, 1)); bg[0].default_value = (.006, .008, .012, 1); g = (.03, .032, .036, 1)
bpy.ops.mesh.primitive_plane_add(size=40); m = bpy.data.materials.new('g'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = g; b.inputs['Roughness'].default_value = .9 if mood == 'studio' else .35; bpy.context.object.data.materials.append(m)
c = bpy.data.cameras.new('c'); c.lens = float(lens); o = bpy.data.objects.new('c', c); o.location = Vector(map(float, cam.split(','))); o.rotation_euler = (T - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); S.camera = o
S.render.engine = 'CYCLES'; S.cycles.samples = int(sm); S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.cycles.transparent_max_bounces = 16; S.render.resolution_x, S.render.resolution_y = int(w), int(h); S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 92; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .5 if mood == 'studio' else .9; S.render.filepath = out; bpy.ops.render.render(write_still=True)
