"""Carries the man over to another body: APOSE=1 CLOTH=... python restored_export.py OUTDIR [hair|cloth]. Metres, z up, facing -y.
hair: body guide (FBX) and body hair (Alembic curves, root first). cloth: trousers and lacing (FBX) with baked suede pictures."""
import os, sys, time
os.environ.setdefault('APOSE', '1'); OUT, WHAT = sys.argv[1], sys.argv[2]; sys.argv = sys.argv[:1]
import bpy, numpy as np, restored as r
os.makedirs(OUT, exist_ok=True); t0 = time.time()
def pick(L): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]
def fbx(L, name): pick(L); bpy.ops.export_scene.fbx(filepath=f'{OUT}/{name}.fbx', use_selection=True, object_types={'MESH'}, use_mesh_modifiers=True, mesh_smooth_type='FACE', add_leaf_bones=False, bake_anim=False); print(name, os.path.getsize(f'{OUT}/{name}.fbx') // 1000, 'kB', flush=True)
if WHAT == 'hair':
    f = r.build(('hair',)); b = f.body; b.modifiers['sub'].levels = b.modifiers['sub'].render_levels = 1; b.name = 'Body guide'; fbx([b], 'body-guide')
    for a, n in (('Chest hair', 'hair-chest-stomach'), ('Arm hair', 'hair-forearms'), ('Arm down', 'hair-forearms-fine'), ('Armpit hair', 'hair-armpits'), ('Down', 'hair-fine-down')):
        o = bpy.data.objects[a]; pick([o]); bpy.ops.wm.alembic_export(filepath=f'{OUT}/{n}.abc', selected=True, start=1, end=1, export_hair=True, export_particles=False, global_scale=1.); print(n, len(o.data.curves), 'hairs', os.path.getsize(f'{OUT}/{n}.abc') // 1000, 'kB', flush=True)
else:
    r.build(('trousers',)); c = bpy.data.objects['Trousers']; cloth = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[0] in ('Trousers', 'Waistband', 'Fly edge')]; lace = [o for o in bpy.data.objects if o.name.split('.')[0] in ('Lace', 'Bow', 'Lace end', 'Stitch', 'Seam', 'Torus')]
    for o in [*cloth, *lace]:
        [o.modifiers.remove(m) for m in list(o.modifiers) if m.type == 'SOLIDIFY'] if o.type == 'MESH' else None
        if o.type == 'CURVE': o.data.resolution_u = 3; o.data.bevel_resolution = 1
    def join(L, name): pick(L); bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o
    c = join(cloth, 'Trousers suede'); l = join(lace, 'Lace and seams')
    for o in (c, l): pick([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    fbx([c, l], 'trousers'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = False
    for kind, n, spp in (('DIFFUSE', 'colour', 4), ('NORMAL', 'normal', 2)):
        i = bpy.data.images.new(n, 4096, 4096, float_buffer=False); i.colorspace_settings.name = 'sRGB' if n == 'colour' else 'Non-Color'
        for m in {q.material for q in c.material_slots}: q = m.node_tree.nodes.new('ShaderNodeTexImage'); q.image = i; m.node_tree.nodes.active = q
        s.cycles.samples = spp; pick([c]); bpy.ops.object.bake(type=kind, margin=12); i.filepath_raw = f'{OUT}/suede-{n}.png'; i.file_format = 'PNG'; i.save(); print(n, round(time.time() - t0), 's', flush=True)
