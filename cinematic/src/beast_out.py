"""The Beast whole, for shots 18 and 19 in Unreal.  python beast_out.py cinematic-town-night.blend OUT

SK_Beast_*.fbx (each part on his one skeleton), A_Beast_fly / A_Beast_land (.fbx, one picture a picture),
T_*.png, and beast.json: where he is (his empty, 4 x 4 rows, every picture)."""
import bpy, json, sys, os, re
def main():
    src, to = sys.argv[1:3]; os.makedirs(to, exist_ok=True); bpy.ops.wm.open_mainfile(filepath=src, load_ui=False); J = {}
    for num, act in (('18', 'fly'), ('19', 'land')):
        s = next(q for q in bpy.data.scenes if q.name.startswith(num)); bpy.context.window.scene = s; own = next(c for c in s.collection.children_recursive if c.name.startswith(num) and c.name.endswith('own')); rig = next(o for o in own.objects if o.type == 'ARMATURE'); top = rig
        while top.parent: top = top.parent
        J[act] = dict(start=s.frame_start, fps=s.render.fps, rows=[]); print(act, [(o.name, o.type, len(o.data.vertices) if o.type == 'MESH' else 0, [m.type for m in o.modifiers]) for o in own.objects], rig.scale[:], top.name)
        for f in range(s.frame_start, s.frame_end + 1): s.frame_set(f); J[act]['rows'].append([round(v, 5) for r in top.matrix_world for v in r])
        # stand him at the origin, so that only his own movement is in the file
        if top != rig: top.animation_data_clear(); top.matrix_world.identity(); top.scale = (1, 1, 1); top.location = (0, 0, 0); top.rotation_euler = (0, 0, 0)
        pick = lambda *a: ([o.select_set(False) for o in list(bpy.context.selected_objects)], [o.select_set(True) for o in a]); common = dict(use_selection=True, object_types={'ARMATURE', 'MESH'}, add_leaf_bones=False, mesh_smooth_type='FACE')
        if act == 'fly':
            rig.data.pose_position = 'REST'
            for o in [q for q in own.objects if q.type == 'MESH' and any(m.type == 'ARMATURE' for m in q.modifiers)]:
                [o.modifiers.remove(m) for m in list(o.modifiers) if m.type != 'ARMATURE']; pick(rig, o); n = re.sub(r'\.\d+$', '', o.name).replace('Beast_', ''); bpy.ops.export_scene.fbx(filepath=f'{to}/SK_Beast_{n}.fbx', bake_anim=False, path_mode='STRIP', **common)
                for m in o.data.materials:
                    for q in (m.node_tree.nodes if m else ()):
                        if q.type == 'TEX_IMAGE' and q.image: p = f'{to}/T_{re.sub(r"[^A-Za-z0-9]+", "_", q.image.name)}.png'; os.path.exists(p) or q.image.save(filepath=p); print('PIC', n, m.name, q.image.name, q.image.size[:])
            rig.data.pose_position = 'POSE'
        pick(rig); bpy.ops.export_scene.fbx(filepath=f'{to}/A_Beast_{act}.fbx', bake_anim=True, bake_anim_use_nla_strips=False, bake_anim_use_all_actions=False, bake_anim_simplify_factor=0., **{**common, 'object_types': {'ARMATURE'}})
    json.dump(J, open(f'{to}/beast.json', 'w'), separators=(',', ':'))
main()
