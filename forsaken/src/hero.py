"""The picture that shows him: python hero.py out.jpg [samples] [views: full face back]"""
import sys, numpy as np, bpy
from mathutils import Vector
import look
def light(at, to, e, c, size, spot=None):
    l = bpy.data.lights.new('l', 'SPOT' if spot else 'AREA'); l.energy, l.color = e, c
    if spot: l.spot_size, l.spot_blend, l.shadow_soft_size = spot, .8, size
    else: l.size = size
    o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
def stage(samples):
    look.scene(0); s = bpy.context.scene; s.cycles.samples = samples; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; w = s.world.node_tree.nodes['Background']; w.inputs[0].default_value = (.012, .015, .022, 1); w.inputs[1].default_value = 1.
    light((2.2, -2.8, 3.3), (0, 0, 1.4), 200, (1, .80, .60), .6); light((-2.6, -.6, 2.4), (0, 0, 1.4), 55, (.45, .62, 1), 1.2); light((1.2, 2.4, 3.2), (0, 0, 1.6), 260, (.62, .74, 1), .8); light((-1.6, 2.2, 2.), (0, 0, 1.4), 150, (1, .45, .22), .8)
    bpy.ops.mesh.primitive_plane_add(size=30); g = bpy.context.object; m = bpy.data.materials.new('floor'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.03, .03, .032, 1); b.inputs['Roughness'].default_value = .32; g.data.materials.append(m)
VIEW = dict(full=(22, 5.2, 1.16, 2, (900, 1350)), face=(-14, 1.05, 1.90, 2, (900, 1350)), back=(205, 5.2, 1.16, 6, (900, 1350)))
if __name__ == '__main__':
    out, n = sys.argv[1], int(sys.argv[2]); stage(n)
    for p in ('body', 'head', 'robe', 'mantle', 'hands', 'bone'): z = np.load(f'../work/{p}.npz'); look.mesh(z['v'], z['f'], z['col'], z['rough'], p, z['glow'])
    from PIL import Image; ims = []
    for k in sys.argv[3:] or ['full', 'face']: look.shot('/tmp/hero.jpg', *VIEW[k][:4], VIEW[k][4]); ims.append(Image.open('/tmp/hero.jpg').copy())
    im = Image.new('RGB', (sum(i.width for i in ims), ims[0].height)); x = 0
    for i in ims: im.paste(i, (x, 0)); x += i.width
    im.save(out, quality=92)
