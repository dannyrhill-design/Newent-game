"""The Forsaken in stone: python statue.py pointing|giving   -> work/<name>.glb and work/<name>-full.npz

The full sculpture is put in its pose, melted into one closed piece, thinned to 40,000 triangles (and 6,000 for far away), and
its carving, shade and colour are baked into pictures. Then squeeze.mjs packs it for the web."""
import sys, os, time, bpy, numpy as np, fast_simplification as fs, xatlas
import moves, export
from moves import *
import look
SIZE = dict(pointing=3.2, giving=7.); GAP = .0036
def melt(name):
    """One closed piece, 2.3 m tall, in sculpting axes."""
    p = getattr(moves, name)(); A = Actor(p); R, H = A(p); V, FF, k = [], [], 0
    for n in PARTS:
        q = part(n); v, f = fs.simplify(q['v'], q['f'], target_count=int(len(q['f']) * dict(head=.7, crown=.8, irons=.8).get(n, .42))); v = deform(v, weights(n, v), R, H); V.append(v); FF.append(f + k); k += len(v)
    v, f = np.vstack(V), np.vstack(FF); bpy.ops.wm.read_factory_settings(use_empty=True); o = look.mesh(v, f); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = GAP; m.use_smooth_shade = True; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); w = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', w); w = w.reshape(-1, 3); w = np.stack([w[:, 0], w[:, 2], -w[:, 1]], 1); e.calc_loop_triangles(); t = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3); w = even(w, t, 2, .4).astype(np.float32); w, t = biggest(w, t)
    w[:, 1] -= w[:, 1].min(); return w, t, R, H
def stone(v, f):
    """Old marble: veins, dust on what faces up, dark runs down from the eyes and hands. Grey enough to be coloured by the game."""
    n = normals(v, f); a = noise(v, 5, 101, 4); warp = v + .10 * np.stack([noise(v, 3, 102 + k, 3) for k in range(3)], 1); vein = smooth(.86, 1., ridge(noise(warp, 4.2, 105, 2))) * .7 + smooth(.93, 1., ridge(noise(warp, 9, 106, 2))) * .4; soft = even(v, f, 40, 1.); cav = ((v - soft) * n).sum(1); cav = np.clip(cav / .0035, -1, 1); up = smooth(.35, .95, n[:, 1]); run = noise(v * (1, .06, 1), 42, 107, 2); wet = smooth(.55, .8, run) * smooth(.5, 0, n[:, 1])
    c = np.array([.40, .385, .36]) * (.80 + .40 * a)[:, None]; c = c * (1 - .5 * np.clip(vein, 0, 1))[:, None]; c = c * (1 + np.where(cav > 0, .30 * cav, .62 * cav))[:, None]; c = c * (1 - .38 * wet)[:, None]; dust = (.45 * up * noise(v, 14, 108, 3))[:, None]; c = c * (1 - dust) + dust * np.array([.46, .43, .38]); return np.clip(c, .012, 1), np.clip(.50 + .25 * (a - .5) + .25 * up + .25 * np.clip(-cav, 0, 1), .25, 1)
def bake(hi, lo, uv, fi, col, rough, size=2048):
    """Copies carving, colour, roughness and shade from the full piece to pictures for the thin one."""
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.world = bpy.data.worlds.new('w'); a = look.mesh(*hi, col, rough, 'hi'); vm, ff = lo; b = look.mesh(vm, ff, name='lo'); b.data.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[fi.ravel()].astype(np.float32).ravel()); m = b.data.materials[0]; t = m.node_tree; tn = t.nodes.new('ShaderNodeTexImage'); t.nodes.active = tn; h = a.data.materials[0].node_tree; bs = h.nodes['Principled BSDF']; out = h.nodes['Material Output']; at = [x for x in h.nodes if x.type == 'ATTRIBUTE'][0]; em = h.nodes.new('ShaderNodeEmission')
    a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active = b; k = s.render.bake; k.use_selected_to_active = True; k.cage_extrusion = .012; k.max_ray_distance = .03; k.margin = 6; got = {}
    for kind, src, n in (('NORMAL', None, 2), ('EMIT', 'Color', 2), ('EMIT', 'Alpha', 1), ('AO', None, 10)):
        im = bpy.data.images.new('b', size, size, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; tn.image = im; s.cycles.samples = n
        if src: h.links.new(at.outputs[src], em.inputs['Color']); h.links.new(em.outputs[0], out.inputs['Surface'])
        else: h.links.new(bs.outputs[0], out.inputs['Surface'])
        bpy.ops.object.bake(type=kind); px = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(px); got[src or kind] = px.reshape(size, size, 4)[::-1, :, :3]
    bad = got['NORMAL'][..., 2] < .55; i = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); return {q: x[tuple(i)] for q, x in got.items()}
def thin(v, f, target, keep):
    """Fewer triangles, sparing those where keep (0 to 1 for every point) is high."""
    bpy.ops.wm.read_factory_settings(use_empty=True); o = look.mesh(v, f); g = o.vertex_groups.new(name='keep'); q = np.round(keep * 10).astype(int)
    for k in range(1, 11): g.add(np.where(q == k)[0].tolist(), k / 10, 'REPLACE')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target / len(f); m.use_collapse_triangulate = True; m.vertex_group = 'keep'; m.vertex_group_factor = KEEP; m.invert_vertex_group = True; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); c = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', c); c = c.reshape(-1, 3); e.calc_loop_triangles(); t = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', t); return np.stack([c[:, 0], c[:, 2], -c[:, 1]], 1), t.reshape(-1, 3)
KEEP = 1.
def lighter(v, f, uv, fi, target):
    """Fewer triangles with the same pictures."""
    bpy.ops.wm.read_factory_settings(use_empty=True); o = look.mesh(v, f); o.data.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[fi.ravel()].astype(np.float32).ravel()); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target / len(f); m.use_collapse_triangulate = True; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); c = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', c); c = c.reshape(-1, 3); c = np.stack([c[:, 0], c[:, 2], -c[:, 1]], 1); li = np.empty(len(e.loops), np.int32); e.loops.foreach_get('vertex_index', li); lu = np.empty(len(li) * 2, np.float32); e.uv_layers[0].data.foreach_get('uv', lu); lu = lu.reshape(-1, 2); key = np.c_[li, np.round(lu * 65535)].astype(np.int64); _, a, b = np.unique(key, axis=0, return_index=True, return_inverse=True); return c, li[a], lu[a], b.reshape(-1, 3)
def write(path, lods, maps, empties, extras):
    """lods: {node name: (points, normals, uv, triangles)}"""
    g = export.Glb(); j = g.j; j['asset']['generator'] = 'Newent forsaken/src/statue.py'; pic = lambda x, n, q, nm: dict(index=g.tex(export.shrink((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8), n), q, nm)); srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
    ao = np.clip(maps['AO'][..., :1], 0, 1) ** .9; col = maps['Color'] * (.42 + .58 * ao); orm = np.concatenate([ao, maps['Alpha'][..., :1], 0 * ao], 2); j['materials'].append(dict(name='stone', pbrMetallicRoughness=dict(baseColorTexture=pic(srgb(col), 1024, 80, 'colour'), metallicRoughnessTexture=(o := pic(orm, 512, 80, 'shade')), metallicFactor=1), occlusionTexture=o, normalTexture=pic(maps['NORMAL'], 2048, 78, 'normal')))
    for n, (v, nn, uv, f) in lods.items():
        a = dict(POSITION=g.acc(v.astype(np.float32), 'VEC3', target=34962, mm=True), NORMAL=g.acc(np.clip(np.round(nn * 127), -127, 127).astype(np.int8), 'VEC3', True, 34962, stride=4), TEXCOORD_0=g.acc(np.clip(np.round(uv * 65535), 0, 65535).astype(np.uint16), 'VEC2', True, 34962)); j['meshes'].append(dict(name=n, primitives=[dict(attributes=a, indices=g.acc(f.astype(np.uint16 if len(v) < 65536 else np.uint32).reshape(-1, 1), 'SCALAR', target=34963), material=0)])); j['nodes'].append(dict(name=n, mesh=len(j['meshes']) - 1, extras=extras))
    for n, at in empties.items(): j['nodes'].append(dict(name=n, translation=[round(float(x), 4) for x in at]))
    j['scenes'][0]['nodes'] = list(range(len(j['nodes']))); g.save(path)
def swell(c, k=2.4, r0=.13, soft=.07):
    """A way to blow up what is near c, and the way back."""
    r = np.linspace(0, 6, 60001); step = 1 + (k - 1) / (1 + np.exp((r - r0) / (soft / 4))); R_ = np.concatenate([[0], np.cumsum((step[1:] + step[:-1]) / 2 * np.diff(r))])
    def go(a, b):
        def f(p): d = np.asarray(p, float) - c; n = np.linalg.norm(d, axis=1); return c + d * (np.interp(n, a, b) / np.maximum(n, 1e-9))[:, None]
        return f
    return go(r, R_), go(R_, r)
if __name__ == '__main__':
    name = sys.argv[1]; t0 = time.time(); log = lambda *a: print(name, *a, f'{time.time() - t0:.0f}s', flush=True); v, f, R, H = melt(name); log('melted', len(f)); base = v[:, 1].max(); feet = np.array([(H[IDX['foot.L']] + H[IDX['foot.R']])[k] / 2 for k in (0, 2)]) if name == 'giving' else np.zeros(2); col, rough = stone(v, f); np.savez(f'{WORK}/{name}-full.npz', v=v, f=f, col=col.astype(np.float32), rough=rough.astype(np.float32)); log('stone')
    face = H[IDX['head']] + R[IDX['head']] @ [0, .07, .06]; big, small = swell(face) # the head counts for more than its size, in triangles and in the picture
    mv, mf = fs.simplify(big(v).astype(np.float32), f, target_count=260000); wv, lf = thin(mv, mf, 40000, 1 - smooth(.30, .42, np.linalg.norm(mv - face, axis=1))); vm, fi, uv = xatlas.parametrize(wv.astype(np.float32), lf.astype(np.uint32), normals(wv, lf)); lv = small(wv).astype(np.float32); print('triangles in the head', int((np.linalg.norm(lv[lf].mean(1) - face, axis=1) < .17).sum())); log('unwrapped', len(vm)); m = bake((v, f), (lv, lf), uv, fi, col, rough); log('baked'); S = SIZE[name] / base; nn = normals(lv, lf); cv, ci, cu, cf = lighter(lv, lf, uv, fi, 6000); cn = normals(cv, ci[cf]); turn = np.radians(-17.4 if name == 'pointing' else 0); TURN = np.array([[np.cos(turn), 0, np.sin(turn)], [0, 1, 0], [-np.sin(turn), 0, np.cos(turn)]]) # his arm lies along +z
    place = lambda x: (np.asarray(x) - [feet[0], 0, feet[1]]) @ TURN.T * S; nn = nn @ TURN.T; cn = cn @ TURN.T
    uvg = lambda u: np.stack([u[:, 0], 1 - u[:, 1]], 1); lods = {'statue': (place(lv[vm]), nn[vm], uvg(uv), fi), 'statue-far': (place(cv[ci]), cn[ci], uvg(cu), cf)}
    if name == 'giving': hands = {f'hand-{S_.lower()}': place(F.rig.palm(S_, R[IDX[f'wrist.{S_}']], H[IDX[f'wrist.{S_}']])) for S_ in 'LR'}; ex = {}
    else: i = IDX['finger2-3.R']; tip = H[i] + R[i] @ (F.rig.tail('finger2-3.R') - HEAD[i]); w = H[IDX['finger2-1.R']]; hands = {'finger': place(tip)}; d = tip - w; d = TURN @ d / np.linalg.norm(d); print('points along', d.round(3), 'yaw', np.degrees(np.arctan2(d[0], d[2])).round(1), 'pitch', np.degrees(np.arcsin(d[1])).round(1)); ex = {}
    write(f'{WORK}/{name}.glb', lods, m, hands, ex); log('written', os.path.getsize(f'{WORK}/{name}.glb') // 1024, 'KB', {k: x.round(2).tolist() for k, x in hands.items()}, len(lods['statue-far'][3]))
