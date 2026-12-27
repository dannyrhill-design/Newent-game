"""Pieces of the old town cut out for Unreal: the Shambles round shot 13's camera, and the globe of shot 35.

    python alley_out.py cinematic-town-sun.blend OUT 13 26      # everything built within 26 m of the camera's path
    python alley_out.py cinematic-town-dome.blend OUT 35        # the scene's own things: globe, stand, table

One SM_*.glb for every material, in the town's own axes (metres), and materials.json as places_out.py writes it.
"""
import bpy, numpy as np, json, sys, os, re
sys.argv, ARGS = [sys.argv[0], 'x', 'x'], sys.argv[1:]
import importlib.util; spec = importlib.util.find_spec('places_out'); code = open(spec.origin).read().rsplit('\nmain()', 1)[0]; po = {}; exec(compile(code, spec.origin, 'exec'), po)
def main():
    src, to, num, *far = ARGS; os.makedirs(to, exist_ok=True); bpy.ops.wm.open_mainfile(filepath=src, load_ui=False); s = next(q for q in bpy.data.scenes if q.name.startswith(num)); bpy.context.window.scene = s; s.frame_set(s.frame_start); dg = bpy.context.evaluated_depsgraph_get(); Q = f'{to}/materials.json'; M = json.load(open(Q)) if os.path.exists(Q) else {}
    cams = []
    for f in range(s.frame_start, s.frame_end + 1, 6): s.frame_set(f); cams.append(list(s.camera.matrix_world.translation)[:2])
    cams = np.array(cams); cols = ('Town buildings', 'Town street things', 'Town ground') if far else (); obs = [o for n in cols for c in s.collection.children_recursive if c.name == n for o in c.objects] or [o for c in s.collection.children_recursive if c.name.startswith(num) and c.name.endswith('own') for o in c.objects]
    out = bpy.data.collections.new('out'); s.collection.children.link(out); done = 0
    for o in obs:
        if o.type not in ('MESH', 'CURVE', 'FONT') or o.hide_render: continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); me.transform(o.matrix_world); n = len(me.polygons)
        if far and n:
            c = np.zeros(n * 3, np.float32); me.polygons.foreach_get('center', c); c = c.reshape(-1, 3)[:, :2]; d = np.min([np.hypot(*(c - q).T) for q in cams], 0); drop = np.nonzero(d > float(far[0]))[0]
            if len(drop) == n: continue
            import bmesh; b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[i] for i in drop], context='FACES'); b.to_mesh(me); b.free()
        if not len(me.polygons): continue
        [po['stuff'](m, to, M) for m in me.materials]; [q.select_set(False) for q in bpy.context.view_layer.objects]; name = 'SM_' + num + '_' + re.sub(r'[^A-Za-z0-9]+', '_', re.sub(r'\.\d+$', '', o.name))
        while os.path.exists(f'{to}/{name}.glb'): name += 'x'
        x = bpy.data.objects.new(name, me); out.objects.link(x); x.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{to}/{name}.glb', use_selection=True, use_active_scene=True, export_animations=False, export_materials='PLACEHOLDER'); bpy.data.objects.remove(x); done += 1; print('CUT', name, len(me.polygons))
    json.dump(M, open(Q, 'w'), indent=0); print('ALLEY', done, cams[0], cams[-1])
main()
