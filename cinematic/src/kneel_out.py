"""Shot 36, his face, for Unreal.

    python kneel_out.py cinematic-kneel.blend OUT

SK_Face, SK_Teeth, SK_Tongue, SK_Sweat (.fbx, one bone, the movements as morph targets), SM_* (.glb, still things),
G_*.abc (hair as strands), kneel.json (every morph, moving thing and light in every picture).
Vertex colour = his colour; second UV set = (wet, dead) on the skin, (gum, 0) on the teeth.
"""
import bpy, numpy as np, json, sys, os
THIN = {'Forsaken face': .42, 'Mantle': .45, 'Hands': .6}
def vec(m, name):
    a = m.attributes.get(name)
    if a is None: return None
    k, f = {'FLOAT': (1, 'value'), 'FLOAT_VECTOR': (3, 'vector'), 'FLOAT_COLOR': (4, 'color'), 'BYTE_COLOR': (4, 'color')}[a.data_type]; v = np.zeros(len(a.data) * k, np.float32); a.data.foreach_get(f, v); v = v.reshape(-1, k)
    if a.domain == 'CORNER': li = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', li); o = np.zeros((len(m.vertices), k), np.float32); o[li] = v; v = o
    return v
def clean(o, k=1.):
    """A copy with plain names, thinned if asked, its movements carried through the thinning as offsets."""
    m = o.data.copy(); keys = {}
    if o.data.shape_keys:
        B = np.zeros(len(m.vertices) * 3, np.float32); o.data.shape_keys.key_blocks[0].data.foreach_get('co', B)
        for q in list(o.data.shape_keys.key_blocks)[1:]: v = np.zeros_like(B); q.data.foreach_get('co', v); keys[q.name] = (v - B).reshape(-1, 3)
    n = bpy.data.objects.new(o.name + ' out', m); bpy.context.scene.collection.objects.link(n); n.matrix_world = o.matrix_world.copy(); bpy.context.view_layer.objects.active = n
    if o.data.shape_keys: n.shape_key_clear(); m.vertices.foreach_set('co', B)
    for q, v in keys.items(): a = m.attributes.new('K' + q, 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', v.ravel())
    if k < 1: d = n.modifiers.new('thin', 'DECIMATE'); d.ratio = k; bpy.ops.object.modifier_apply(modifier='thin')
    m = n.data; li = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', li); c = vec(m, 'col'); one = lambda q: (vec(m, q) if q in m.attributes else np.zeros((len(m.vertices), 1), np.float32))[:, 0]
    uv = np.c_[one('wet') + one('gum'), one('dead')]; off = {q: vec(m, 'K' + q) for q in keys}
    if c is not None: c = np.c_[c[:, :3], np.ones(len(c))].astype(np.float32)
    for q in [a.name for a in m.attributes if a.name in ('rest', 'col', 'wet', 'dead', 'gum') or (a.name[0] == 'K' and a.name[1:] in keys)]: m.attributes.remove(m.attributes[q])
    if c is not None: a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', c[li].ravel())
    if not m.uv_layers: m.uv_layers.new(name='UVMap')
    l = m.uv_layers.new(name='masks'); l.data.foreach_set('uv', uv[li].astype(np.float32).ravel())
    if keys:
        P = np.zeros(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', P); n.shape_key_add(name='Basis')
        for q, v in off.items(): b = n.shape_key_add(name=q); b.data.foreach_set('co', P + v.ravel())
        print(n.name, {q: float(np.abs(v).max().round(4)) for q, v in off.items()})
    print(n.name, len(o.data.vertices), '->', len(m.vertices)); return n
def pick(*a): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in a]
def main():
    src, to = sys.argv[1:3]; os.makedirs(to, exist_ok=True); bpy.ops.wm.open_mainfile(filepath=src, load_ui=False); s = bpy.data.scenes['36 kneel']; bpy.context.window.scene = s; O = s.objects; J = dict(fps=s.render.fps, start=s.frame_start, end=s.frame_end, morph={}, place={}, lights={})
    morph = {'Forsaken face': 'SK_Face', 'Forsaken teeth': 'SK_Teeth', 'Tongue': 'SK_Tongue', 'Sweat': 'SK_Sweat'}; go = [o for o in O if o.name.startswith(('Drop', 'Jaw', 'Eye')) or o.type in ('CAMERA', 'LIGHT')]
    for f in range(s.frame_start, s.frame_end + 1):
        s.frame_set(f)
        for q in morph: [J['morph'].setdefault(q, {}).setdefault(k.name, []).append(round(k.value, 4)) for k in list(O[q].data.shape_keys.key_blocks)[1:]]
        for o in go: J['place'].setdefault(o.name, []).append([round(v, 5) for r in o.matrix_world for v in r])
        for o in go:
            if o.type == 'LIGHT': J['lights'].setdefault(o.name, dict(kind=o.data.type, colour=list(o.data.color), size=getattr(o.data, 'size', getattr(o.data, 'shadow_soft_size', 0)), energy=[]))['energy'].append(round(o.data.energy, 3))
            if o.type == 'CAMERA': J.setdefault('camera', []).append([o.data.lens, o.data.dof.focus_distance if not o.data.dof.focus_object else (o.data.dof.focus_object.matrix_world.translation - o.matrix_world.translation).length, o.data.dof.aperture_fstop])
    json.dump(J, open(f'{to}/kneel.json', 'w'), separators=(',', ':')); s.frame_set(s.frame_start)
    arm = bpy.data.objects.new('Kneel', bpy.data.armatures.new('Kneel')); s.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); b = arm.data.edit_bones.new('root'); b.head = (0, 0, 0); b.tail = (0, 0, .2); bpy.ops.object.mode_set(mode='OBJECT')
    for q, name in morph.items():
        n = clean(O[q], THIN.get(q, 1.)); g = n.vertex_groups.new(name='root'); g.add(range(len(n.data.vertices)), 1., 'REPLACE'); w = n.matrix_world.copy(); n.parent = arm; n.matrix_world = w; n.modifiers.new('a', 'ARMATURE').object = arm; pick(n, arm)
        bpy.ops.export_scene.fbx(filepath=f'{to}/{name}.fbx', use_selection=True, object_types={'ARMATURE', 'MESH'}, add_leaf_bones=False, mesh_smooth_type='FACE', colors_type='LINEAR', bake_anim=False, use_mesh_modifiers=False)
    for q, name in {'Crown': 'SM_Crown', 'Mantle': 'SM_Mantle', 'Hands': 'SM_Hands', 'Eye': 'SM_Eye', 'Drop': 'SM_Drop'}.items():
        n = clean(O[q], THIN.get(q, 1.))
        if q in ('Eye', 'Drop'): n.matrix_world.identity()
        pick(n); bpy.context.view_layer.update(); bpy.ops.export_scene.gltf(filepath=f'{to}/{name}.glb', use_selection=True, export_animations=False, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    for q in ('Lank hair', 'Brows and lashes', 'Beard'): pick(O[q]); bpy.ops.wm.alembic_export(filepath=f'{to}/G_{q.split()[0]}.abc', selected=True, start=s.frame_start, end=s.frame_start, export_hair=True, global_scale=1.)
main()
