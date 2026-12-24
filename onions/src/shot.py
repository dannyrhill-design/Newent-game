"""A look at finished models: python shot.py out.png name [name ...]"""
import os, sys, bpy, math
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'model'); out, names = sys.argv[1], sys.argv[2:]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True
for i, n in enumerate(names):
    bpy.ops.import_scene.gltf(filepath=f'{D}/{n}.glb')
    for o in bpy.context.selected_objects: o.location.x += (i - (len(names) - 1) / 2) * .52
for m in bpy.data.materials:
    b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if b: b.inputs['Emission Strength'].default_value = 1.2
bpy.ops.mesh.primitive_plane_add(size=8); g = bpy.data.materials.new('g'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.10, .11, .12, 1); bpy.context.object.data.materials.append(g)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .42, .6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
l = bpy.data.lights.new('k', 'AREA'); l.energy = 45; l.size = 1.2; o = bpy.data.objects.new('k', l); o.location = (-1.6, -1.8, 2.2); o.rotation_euler = (math.radians(48), 0, math.radians(-40)); sc.collection.objects.link(o)
c = bpy.data.cameras.new('c'); c.lens = 50; o = bpy.data.objects.new('c', c); d = .75 * len(names) + .7; o.location = (0, -d, .55 + d * .18); o.rotation_euler = (math.radians(90) - math.atan2(o.location.z - .18, d), 0, 0); sc.collection.objects.link(o); sc.camera = o
sc.render.resolution_x, sc.render.resolution_y = 1500, 800 if len(names) > 1 else 1100; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
