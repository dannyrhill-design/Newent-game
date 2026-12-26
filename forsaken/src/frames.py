"""Pictures out of a film file: python frames.py file.blend out.jpg action:frame:yaw:dist:height ...   (add :z to look at a point further forward)"""
import sys, bpy, look, math
from mathutils import Vector
from PIL import Image
bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 14; s.cycles.use_denoising = True; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.12, .14, .18, 1)
for at, e, c in (((2.6, -3.2, 3.6), 260, (1, .86, .70)), ((-3.4, -1.2, 1.6), 60, (.6, .74, 1)), ((-1.5, 3., 3.2), 300, (.75, .84, 1))): l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, .8, c; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector((0, 0, 1.2)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
arm = bpy.data.objects['Forsaken']; ims = []
for q in sys.argv[3:]:
    a, f, yaw, d, y, *z = q.split(':'); act = bpy.data.actions[a]; arm.animation_data.action = act; arm.animation_data.action_slot = act.slots[0]; s.frame_set(int(f)); look.shot('/tmp/_f.jpg', float(yaw), float(d), float(y), 5, (420, 560), 55, z=float(z[0]) if z else 0.); ims.append(Image.open('/tmp/_f.jpg').copy())
im = Image.new('RGB', (420 * len(ims), 560)); [im.paste(i, (k * 420, 0)) for k, i in enumerate(ims)]; im.save(sys.argv[2], quality=90)
