"""Quick Blender renders to look at while working."""
import bpy, numpy as np, math
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.cycles.device = 'CPU'; s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
    for loc, e, c in (((2, -3, 3), 220, (1, .93, .85)), ((-3, -1.5, 2), 90, (.8, .88, 1)), ((0, 3, 3), 200, (1, 1, 1))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, 1.2, c; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = loc
        from mathutils import Vector; o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def mat(name, img=None, alpha=False, rough=.6, color=(1, 1, 1, 1), nrm=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Base Color'].default_value = color
    if img:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(img, check_existing=True); t.links.new(n.outputs[0], b.inputs['Base Color'])
        if alpha: t.links.new(n.outputs[1], b.inputs['Alpha'])
    if nrm: n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(nrm, check_existing=True); n.image.colorspace_settings.name = 'Non-Color'; q = t.nodes.new('ShaderNodeNormalMap'); t.links.new(n.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs['Normal'])
    return m
def mesh(name, v, faces, fuv=None, uv=None, m=None, smooth=True, yup=True):
    v = np.asarray(v, float); v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) if yup else v
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], [list(map(int, f)) for f in faces]); 
    if uv is not None: l = me.uv_layers.new(); l.data.foreach_set('uv', np.asarray(uv)[np.concatenate([np.asarray(f) for f in fuv])].astype(np.float32).ravel())
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if m: me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def shot(path, at, dist, yaw=20, pitch=5, size=(600, 800), lens=60):
    from mathutils import Vector
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; a, p = math.radians(yaw), math.radians(pitch); at = Vector((at[0], -at[2], at[1]))
    o.location = at + Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p))) * dist; o.rotation_euler = (at - o.location).to_track_quat('-Z', 'Y').to_euler()
    s.render.resolution_x, s.render.resolution_y = size; s.render.image_settings.file_format = 'JPEG'; s.render.filepath = path; bpy.ops.render.render(write_still=True)
