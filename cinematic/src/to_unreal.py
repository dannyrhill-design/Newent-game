"""Takes a scene made of shared shapes and thousands of copies to Unreal: every shape once as .glb, and where each copy stands.

    python to_unreal.py village OUTFOLDER
copies.json: {shape: file, material, places: N}, places/<shape>.f32: N rows of 12 numbers (a 3 x 4 matrix, metres, z up)."""
import json, os, sys, re
import bpy, numpy as np
from mathutils import Matrix, Quaternion
def ribbon(o):
    """Straws as thin two-sided bands."""
    c = o.data; n = len(c.curves); P = np.empty(len(c.points) * 3, np.float32); c.position_data.foreach_get('vector', P); P = P.reshape(-1, 3); r = np.empty(len(P), np.float32); a = c.attributes.get('radius'); a.data.foreach_get('value', r) if a else r.fill(.003); L = c.curves[0].points_length; P, r = P.reshape(n, L, 3), r.reshape(n, L); k = [0, *range(2, L - 1, 2), L - 1] if L > 4 else range(L); P, r = P[:, k], r[:, k]; L = len(k); t = np.gradient(P, axis=1); g = np.random.default_rng(5); s = np.cross(t, g.normal(size=(n, 1, 3))); s /= np.linalg.norm(s, axis=2, keepdims=True) + 1e-9; v = np.stack([P - s * r[..., None] * 1.3, P + s * r[..., None] * 1.3], 2).reshape(-1, 3); i = np.arange(n * L * 2).reshape(n, L, 2); f = np.stack([i[:, :-1, 0], i[:, :-1, 1], i[:, 1:, 1], i[:, 1:, 0]], -1).reshape(-1, 4); tone = np.repeat(g.random(n), L * 2); uv = np.stack([np.tile([0, 1], n * L), np.tile(np.repeat(np.linspace(0, 1, L), 2), n)], 1); return v, f, uv, tone, (o.data.materials[0].name if o.data.materials else 'straw')
def solid(o):
    me = o.data; v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); me.calc_loop_triangles(); f = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', f); a = me.attributes.get('tone'); t = np.ones(len(me.vertices), np.float32)
    if a: a.data.foreach_get('value', t)
    return t
def places(o):
    """Where a cloud of copies stands: (n, 4, 4)."""
    me = o.data; n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); q = np.empty(n * 4, np.float32); me.attributes['turn'].data.foreach_get('value', q); s = np.empty(n * 3, np.float32); me.attributes['size'].data.foreach_get('vector', s); q = q.reshape(-1, 4); w, x, y, z = q.T; R = np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(-1, 3, 3) * s.reshape(-1, 3)[:, None]; M = np.concatenate([R, co.reshape(-1, 3, 1)], 2); return M
def source(o):
    for m in o.modifiers:
        if m.type == 'NODES' and m.name == 'Copies': return getattr(m.properties.inputs, next(i for i in m.node_group.interface.items_tree if i.name == 'Shape').identifier).value
def stand(o): return (stand(o.parent) @ o.matrix_parent_inverse if o.parent else Matrix()) @ o.matrix_basis # matrix_world is stale outside the scene
def run(top, out):
    os.makedirs(out + '/places', exist_ok=True); A = {}; bpy.context.view_layer.update()
    def put(ob, M): A.setdefault(ob.data.name, [ob, []])[1].append(M)
    def walk(ob, M0=Matrix()):
        W = M0 @ stand(ob); src = source(ob)
        if src: P = places(ob); W3 = np.array(W); R = np.einsum('ij,njk->nik', W3[:3, :3], P); R[:, :, 3] += W3[:3, 3]; S = np.array(src.matrix_basis)[:3, :3]; put(src, R)
        elif ob.instance_type == 'COLLECTION' and ob.instance_collection: [walk(q, W) for q in ob.instance_collection.all_objects]
        elif ob.type in ('MESH', 'CURVES') and (ob.type == 'CURVES' or len(ob.data.polygons)): put(ob, np.array(W)[None, :3, :4])
    for ob in top.all_objects: walk(ob)
    J = {}
    for name, (ob, Ms) in A.items():
        M = np.concatenate(Ms).astype(np.float32); key = 'V_' + re.sub(r'\W+', '_', name); sc = bpy.data.scenes.new('x')
        if ob.type == 'CURVES':
            v, f, uv, t, mat = ribbon(ob); me = bpy.data.meshes.new(key); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f), dtype=np.int32) * 4); me.uv_layers.new(name='uv').data.foreach_set('uv', uv[f.ravel()].astype(np.float32).ravel()); me.update()
        else: t = solid(ob); me = ob.data.copy(); mat = me.materials[0].name if me.materials else '?'
        c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.stack([np.ones_like(t)] * 3 + [t], 1).astype(np.float32).ravel()); me.color_attributes.active_color = c; me.materials.clear(); mat = re.sub(r'\W+', '_', mat); me.materials.append(bpy.data.materials.get('M_' + mat) or bpy.data.materials.new('M_' + mat)); o = bpy.data.objects.new(key, me); bpy.context.scene.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.export_scene.gltf(filepath=f'{out}/{key}.glb', use_selection=True, export_format='GLB', export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_materials='EXPORT', export_attributes=False); M.tofile(f'{out}/places/{key}.f32'); J[key] = dict(material='M_' + mat, places=len(M), points=len(me.vertices)); bpy.data.objects.remove(o); bpy.data.scenes.remove(sc)
    json.dump(J, open(f'{out}/copies.json', 'w'), indent=1); return J
if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kit, village; top = village.build(); J = run(top, sys.argv[2]); print(len(J), 'shapes', sum(j['places'] for j in J.values()), 'copies', sum(j['points'] for j in J.values()), 'points')
