"""python blend.py tavern: puts a pub's finished figures side by side in one .blend, ready to open in Blender."""
import sys, os, glob, bpy
OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", 'out'); pub = sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = 30; end = 1
for i, p in enumerate(q for q in sorted(glob.glob(f'{OUT}/{pub}-*.glb')) if '-far' not in q):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); new = [o for o in bpy.data.objects if o not in old]; name = os.path.basename(p)[:-4]; c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    for o in new:
        for k in o.users_collection: k.objects.unlink(o)
        c.objects.link(o)
        if o.parent is None: o.location.x += i * 1.4
        if o.animation_data and o.animation_data.action: end = max(end, int(o.animation_data.action.frame_range[1]))
bpy.context.scene.frame_end = end; bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{pub}.blend', compress=True); print(pub, len(bpy.data.objects), 'objects', os.path.getsize(f'{OUT}/{pub}.blend') // 1000000, 'MB')
