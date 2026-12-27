"""The trailer's things that stand about in the town, for Unreal: fayre, mews, scarecrows, halt, statues, stall, lantern, talking tree, bells.

    python places_out.py cinematic-town-*.blend OUT

Every group (an empty with its parts) becomes one P_*.glb in the empty's own space, each kind once; places.json
says where each stands (rows of 4 x 4, Blender's axes) in the picture the scene starts with. shots.json has the
same names with their movements. The material slots keep their names; materials.json says which pictures (tex/) and
plain values belong to each.
"""
import bpy, json, sys, os, re
def kids(o): return [q for c in o.children for q in [c, *kids(c)]]
base = lambda n: re.sub(r'\.\d+$', '', n)
WANT = ('fayre ', 'turn', 'statue-veiled', 'Lantern', 'Tree 1', 'Stall', 'Bell', 'Clapper', 'Headstock', 'Frame', 'Louvre', 'Belfry', 'stranger lantern', 'halt telegraph', 'butts scarecrow')
def stuff(m, to, M):
    """What a material is made of, its pictures saved once."""
    if m is None or m.name in M or not m.node_tree: return
    d = M[m.name] = {}; b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); os.makedirs(f'{to}/tex', exist_ok=True)
    def pics(sock, seen):
        for l in sock.links:
            n = l.from_node
            if n in seen: continue
            seen.add(n)
            if n.type == 'TEX_IMAGE' and n.image: yield n.image
            else:
                for i in n.inputs: yield from pics(i, seen)
    for name in ('Base Color', 'Normal', 'Roughness', 'Metallic', 'Alpha', 'Emission Color', 'Emission Strength') if b else ():
        i = b.inputs[name]; v = i.default_value; e = d.setdefault(name, dict(value=[round(q, 4) for q in v] if hasattr(v, '__len__') else round(v, 4), linked=i.is_linked, pictures=[]))
        for im in pics(i, set()):
            f = re.sub(r'[^A-Za-z0-9]+', '_', im.name)[:60] + ('.png' if im.depth == 32 or name == 'Alpha' else '.jpg'); e['pictures'].append(f)
            if not os.path.exists(f'{to}/tex/{f}') and im.size[0]: im.file_format = 'PNG' if f.endswith('png') else 'JPEG'; im.save(filepath=f'{to}/tex/{f}')
def main():
    src, to = sys.argv[1:3]; os.makedirs(to, exist_ok=True); bpy.ops.wm.open_mainfile(filepath=src, load_ui=False); P = f'{to}/places.json'; J = json.load(open(P)) if os.path.exists(P) else {}; Q = f'{to}/materials.json'; M = json.load(open(Q)) if os.path.exists(Q) else {}
    skip = ('tf-', 'stranger watch', 'Forsaken', 'Effigy', 'The Beast', 'cloaked', 'Middle'); people = ('osric', 'wulfric', 'aldred', 'aelfgifu', 'wystan', 'godgifu', 'mildred', 'edith')
    for s in bpy.data.scenes:
        if not s.camera: continue
        bpy.context.window.scene = s; s.frame_set(s.frame_start); dg = bpy.context.evaluated_depsgraph_get()
        roots = [o for o in s.objects if o.type == 'EMPTY' and o.children and not o.name.startswith(skip + people)] + [o for o in s.objects if o.type == 'MESH' and not o.parent and base(o.name) in ('Tree 1', 'Tree 6', 'Tree 9', 'turn', 'Headstock timber', 'Headstock iron') or o.name.startswith(('Frame', 'Louvre', 'Belfry'))]
        for r in roots:
            b = base(r.name)
            if not b.startswith(WANT): continue
            n = 'P_' + re.sub(r'[^A-Za-z0-9]+', '_', b); q = J.setdefault(b, dict(file=n + '.glb', rows=[])); row = [round(v, 4) for l in r.matrix_world for v in l]
            if row not in q['rows']: q['rows'].append(row)
            if os.path.exists(f'{to}/{n}.glb'): continue
            c = bpy.data.collections.new('out'); s.collection.children.link(c); inv = r.matrix_world.inverted(); [o.select_set(False) for o in bpy.context.view_layer.objects]; k = 0
            for o in [r, *kids(r)]:
                if o.type not in ('MESH', 'CURVE'): continue
                keys = o.type == 'MESH' and o.data.shape_keys; me = o.data if keys else bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
                if not len(me.polygons): continue
                [stuff(m, to, M) for m in me.materials]
                x = bpy.data.objects.new(f'{n}_{k}', me); c.objects.link(x); x.matrix_world = inv @ o.matrix_world; x.select_set(True); k += 1
            if k: bpy.context.view_layer.update(); bpy.ops.export_scene.gltf(filepath=f'{to}/{n}.glb', use_selection=True, use_active_scene=True, export_animations=False, export_morph=True, export_materials='PLACEHOLDER')
            for x in list(c.objects): bpy.data.objects.remove(x)
            bpy.data.collections.remove(c)
            if not k: J.pop(b, None)
    json.dump(J, open(P, 'w'), separators=(',', ':')); json.dump(M, open(Q, 'w'), indent=0); print('DONE', len(M), 'materials', len(J), {k: len(v['rows']) for k, v in J.items()})
main()
