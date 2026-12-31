"""Quick clay pictures while working: python look.py work/a.npz [...] out.jpg yaw dist y [pitch] [w h]"""
import sys, math, numpy as np, bpy
from mathutils import Vector
def scene(sun=1.):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 20; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.30, .36, .46, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .25
    for at, e, c, z in (((2.6, -3.2, 3.6), 330, (1, .86, .70), .7), ((-3.4, -1.2, 1.6), 60, (.6, .74, 1), 1.5), ((-1.5, 3., 3.2), 330, (.75, .84, 1), .8)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e * sun, z, c; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector((0, 0, 1.2)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    return s
def mesh(v, f, col=None, rough=None, name='m', glow=None):
    v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).astype(np.float32); me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); me.update(calc_edges=True)
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.42, .40, .37, 1); b.inputs['Roughness'].default_value = .6
    if col is not None:
        a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, rough if rough is not None else np.full(len(v), .7)].astype(np.float32).ravel()); n = t.nodes.new('ShaderNodeAttribute'); n.attribute_name = 'col'; t.links.new(n.outputs['Color'], b.inputs['Base Color']); t.links.new(n.outputs['Alpha'], b.inputs['Roughness'])
    if glow is not None:
        a = me.attributes.new('glow', 'FLOAT', 'POINT'); a.data.foreach_set('value', glow.astype(np.float32)); n = t.nodes.new('ShaderNodeAttribute'); n.attribute_name = 'glow'; b.inputs['Emission Color'].default_value = (1, .16, .02, 1); t.links.new(n.outputs['Fac'], b.inputs['Emission Strength'])
    me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def shot(path, yaw=25, dist=5., y=1., pitch=4., size=(700, 1000), lens=60, x=0., z=0.):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; a, p = math.radians(yaw), math.radians(pitch); at = Vector((x, -z, y)); o.location = at + Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p))) * dist; o.rotation_euler = (at - o.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = size; s.render.image_settings.file_format = 'JPEG'; s.render.filepath = path; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    a = sys.argv[1:]; fs = [x for x in a if x.endswith('.npz')]; r = a[len(fs):]; scene(); z = [np.load(x) for x in fs]
    for q in z: mesh(q['v'], q['f'], q['col'] if 'col' in q and '--clay' not in r else None, q['rough'] if 'rough' in q else None, glow=q['glow'] if 'glow' in q else None)
    r = [x for x in r if not x.startswith('--')]; shot(r[0], float(r[1]), float(r[2]), float(r[3]), float(r[4]) if len(r) > 4 else 4., tuple(map(int, r[5:7])) if len(r) > 6 else (700, 1000))
