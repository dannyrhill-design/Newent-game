"""The great fire's wood and the ground that opens, for Unreal, out of the old scene.

    python pit.py cinematic-ancient-pit.blend OUT

Writes SM_Pyre, SM_Shaft and SM_Plate_00.. as .glb (metres, own origin) and plates.json: every plate's place in
every one of the old pictures, 24 a second, as rows of 4 x 4 matrices in Blender's axes; also the bonfire's.
"""
import bpy, json, sys, os
def main():
    src, to = sys.argv[1:3]; os.makedirs(to, exist_ok=True); bpy.ops.wm.open_mainfile(filepath=src, load_ui=False); s = next(q for q in bpy.data.scenes if q.name.startswith('09')); bpy.context.window.scene = s
    get = lambda n: [o for o in s.objects if o.type == 'MESH' and o.name.startswith(n)]
    P, S, W = sorted(get('Plate'), key=lambda o: int(o.name.split()[1].split('.')[0])), get('Shaft'), get('Pyre'); E = next(o for o in s.objects if o.name.startswith('Bonfire')); T = {o.name: [] for o in P}; T['Bonfire'] = []
    for f in range(s.frame_start, s.frame_end + 1):
        s.frame_set(f); [T[o.name].append([round(v, 5) for r in o.matrix_world for v in r]) for o in P + [E]]
    json.dump({'fps': s.render.fps, 'start': s.frame_start, 'files': {f'SM_Plate_{i:02d}.glb': o.name for i, o in enumerate(P)}, 'rows': T}, open(f'{to}/plates.json', 'w'), separators=(',', ':'))
    for o in list(bpy.data.objects): o.select_set(False) if o.name in bpy.context.view_layer.objects else None
    def out(name, obs):
        c = bpy.data.collections.new(name); s.collection.children.link(c)
        for i, o in enumerate(obs): q = bpy.data.objects.new(f'{name}{i}', o.data); c.objects.link(q); q.select_set(True)
        bpy.context.view_layer.update(); bpy.ops.export_scene.gltf(filepath=f'{to}/{name}.glb', use_selection=True, export_animations=False, export_materials='PLACEHOLDER', export_attributes=False, export_yup=True); print(name, sum(len(o.data.vertices) for o in obs), [m.name for o in obs[:1] for m in o.data.materials])
        for q in list(c.objects): bpy.data.objects.remove(q)
    out('SM_Pyre', W); out('SM_Shaft', S); [out(f'SM_Plate_{i:02d}', [o]) for i, o in enumerate(P)]
main()
