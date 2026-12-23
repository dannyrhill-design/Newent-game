"""Quick look at the sculpt. clay.py out.jpg part[,part] cam_x,y,z target_x,y,z lens [w h]"""
import bpy, sys, numpy as np
from mathutils import Vector
out, parts, cam, tgt, lens = sys.argv[1:6]; W, H = (int(a) for a in sys.argv[6:8]) if len(sys.argv) > 7 else (600, 900)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
for p in parts.split(','):
    d = np.load(f'work/{p}_hi.npz'); me = bpy.data.meshes.new(p); me.vertices.add(len(d['v'])); me.vertices.foreach_set('co', d['v'].ravel()); f = d['f']; me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3)); me.update(); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[d['col'], np.ones(len(d['v']))].astype(np.float32).ravel()); r = me.attributes.new('rough', 'FLOAT', 'POINT'); r.data.foreach_set('value', d['rough'])
    m = bpy.data.materials.new(p); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; n = m.node_tree.nodes.new('ShaderNodeAttribute'); n.attribute_name = 'col'; q = m.node_tree.nodes.new('ShaderNodeAttribute'); q.attribute_name = 'rough'
    if 'clay' not in out: m.node_tree.links.new(n.outputs['Color'], b.inputs['Base Color']); m.node_tree.links.new(q.outputs['Fac'], b.inputs['Roughness'])
    me.materials.append(m); S.collection.objects.link(bpy.data.objects.new(p, me))
if 'head' in parts:
    from shape import *; from sdf import euler
    for s in (1, -1): bpy.ops.mesh.primitive_uv_sphere_add(radius=EYE_R * HEAD_SCALE, location=to_world(EYE * (s, 1, 1))); bpy.ops.object.shade_smooth()
def light(loc, e, size, col=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.3)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
light((-2, -2.5, 3), 130, 1.2, (1, .95, .88)); light((2.6, 1.2, 2.4), 170, 1, (.7, .82, 1)); light((2, -3, .6), 25, 2)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.12, .13, .15, 1)
c = bpy.data.cameras.new('c'); c.lens = float(lens); o = bpy.data.objects.new('c', c); o.location = Vector(map(float, cam.split(','))); o.rotation_euler = (Vector(tuple(map(float, tgt.split(',')))) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); S.camera = o
S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.resolution_x = W; S.render.resolution_y = H; S.render.image_settings.file_format = 'JPEG'; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .6; S.render.filepath = out; bpy.ops.render.render(write_still=True)
