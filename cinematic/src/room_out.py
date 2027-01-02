"""Small scenes of the trailer for Unreal, whole.

    python room_out.py cinematic-rooms.blend OUT [scene numbers]

For every scene a folder with M_*.glb (each different mesh once, in its own space, with its plain colours and
pictures) and scene.json: things = [{name, mesh, rows}] with one 4 x 4 row for what stands still and one a
picture for what moves (Blender's axes, metres), shape keys by picture, lights, camera.
"""
import bpy, json, sys, os, re
def flat(m): return [round(v, 5) for r in m for v in r]
def still_(rows): a = rows[0]; return all(max(abs(x - y) for x, y in zip(a, b)) < 2e-5 for b in rows[1:])
def one(s, to):
    os.makedirs(to, exist_ok=True); bpy.context.window.scene = s; dg = bpy.context.evaluated_depsgraph_get(); T, L, C, K, H = {}, {}, [], {}, {}; mesh = {}
    for f in range(s.frame_start, s.frame_end + 1):
        s.frame_set(f); dg.update()
        for o in s.objects:
            if o.hide_render: H.setdefault(o.name, []).append(f)
            if o.type in ('MESH', 'CURVE', 'CURVES', 'FONT'):
                T.setdefault(o.name, []).append(flat(o.matrix_world)); mesh[o.name] = o.data.name
                if o.type == 'MESH' and o.data.shape_keys:
                    for k in list(o.data.shape_keys.key_blocks)[1:]: K.setdefault(o.name, {}).setdefault(k.name, []).append(round(k.value, 4))
            elif o.type == 'LIGHT':
                d = o.data; q = L.setdefault(o.name, dict(kind=d.type, colour=[round(v, 4) for v in d.color], size=getattr(d, 'size', getattr(d, 'shadow_soft_size', 0)), cone=getattr(d, 'spot_size', None), rows=[], energy=[])); q['rows'].append(flat(o.matrix_world)); q['energy'].append(round(d.energy, 4))
        c = s.camera; d = c.data.dof; C.append(flat(c.matrix_world) + [round(c.data.lens, 3), round((d.focus_object.matrix_world.translation - c.matrix_world.translation).length if d.focus_object else d.focus_distance, 4), round(d.aperture_fstop, 3) if d.use_dof else None])
    for q in L.values():
        if still_(q['rows']): q['rows'] = q['rows'][:1]
        if max(q['energy']) - min(q['energy']) < 1e-4: q['energy'] = q['energy'][:1]
    s.frame_set(s.frame_start); files = {}; tmp = bpy.data.collections.new('out'); s.collection.children.link(tmp)
    for n, dn in mesh.items():
        if dn in files: continue
        o = s.objects[n]; name = 'M_' + re.sub(r'[^A-Za-z0-9]+', '_', dn).strip('_')[:48]
        while name in files.values(): name += 'x'
        e = o.evaluated_get(dg); me = o.data if K.get(n) or (o.type == 'MESH' and not o.modifiers) else bpy.data.meshes.new_from_object(e, depsgraph=dg)
        if me is None or not len(me.polygons): files[dn] = None; continue
        x = bpy.data.objects.new('x', me); tmp.objects.link(x); [q.select_set(False) for q in list(bpy.context.selected_objects)]; x.select_set(True); bpy.context.view_layer.objects.active = x
        bpy.ops.export_scene.gltf(filepath=f'{to}/{name}.glb', use_selection=True, export_animations=False, export_morph=bool(K.get(n)), export_materials='EXPORT', export_image_format='AUTO', export_apply=False); bpy.data.objects.remove(x); files[dn] = name
    J = dict(scene=s.name, fps=s.render.fps, start=s.frame_start, end=s.frame_end, exposure=s.view_settings.exposure, things=[dict(name=n, mesh=files[mesh[n]], materials=[m.name for m in s.objects[n].data.materials if m], rows=r[:1] if still_(r) else r, hidden=H.get(n)) for n, r in T.items() if files[mesh[n]]], shapes=K, lights=L, camera=C)
    json.dump(J, open(f'{to}/scene.json', 'w'), separators=(',', ':')); print('ROOM', s.name, len(J['things']), 'things', sum(len(t['rows']) > 1 for t in J['things']), 'moving', len(set(files.values())), 'files', list(K))
def main():
    src, to, *want = sys.argv[1:]; bpy.ops.wm.open_mainfile(filepath=src, load_ui=False)
    for s in list(bpy.data.scenes):
        if s.camera and (not want or s.name[:2] in want): one(s, os.path.join(to, s.name.replace(' ', '-')))
main()
