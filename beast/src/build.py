"""Assembles the game-ready Beast: low-poly skin, baked textures, parts, skeleton and weights. Writes work/beast_rigged.blend."""
import bpy, sys, os, time, numpy as np, xatlas
from mathutils import Matrix, Vector
import parts
from rigdef import *
from sdf import normals, smooth, noise
T0 = time.time(); log = lambda *a: print(f'[{time.time() - T0:.0f}s]', *a, flush=True)
W = os.path.abspath('work'); SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048; FACE = '--face' in sys.argv; WINGS = '--wings' in sys.argv; TEX = W + ('/tex_face' if FACE else '/tex'); os.makedirs(TEX, exist_ok=True); del sys.argv[2:]      # --face: the close-up version, a finer head on a cropped body, saved as work/face_rigged.blend
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = bpy.context
S.unit_settings.system = 'METRIC'
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)

def mesh(name, v, f, uv=None, col=None):
    me = bpy.data.meshes.new(name); f = np.asarray(f, np.int32); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uv, np.float32)[f.ravel()].ravel())
    if col is not None: me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o
def only(*obs):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; C.view_layer.objects.active = obs[-1]
def arrays(o):
    me = o.data; v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); me.calc_loop_triangles(); f = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', f); return v.reshape(-1, 3), f.reshape(-1, 3)
def image(name, arr, colour, ext='png'):
    from PIL import Image; a = np.clip(srgb(arr) if colour else arr, 0, 1); p = f'{TEX}/{name}.{ext}'; a = (a * 255 + .5).astype(np.uint8); Image.fromarray(a).save(p, **({'quality': 93} if ext == 'jpg' else {})); im = bpy.data.images.load(p); im.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'; return im
def material(name, base=None, orm=None, nrm=None, rough=.6, alpha=False, vcol=False, double=False, normal=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; L = t.links.new; b.inputs['Roughness'].default_value = rough; m.use_backface_culling = not double
    def tex(im): n = t.nodes.new('ShaderNodeTexImage'); n.image = im; return n
    if base: n = tex(base); L(n.outputs['Color'], b.inputs['Base Color'])
    if alpha: r = t.nodes.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = .5 if name != 'BeastFur' else .4; L(n.outputs['Alpha'], r.inputs[0]); L(r.outputs[0], b.inputs['Alpha'])
    if vcol: n = t.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Color'; L(n.outputs['Color'], b.inputs['Base Color'])
    if orm: n = tex(orm); s = t.nodes.new('ShaderNodeSeparateColor'); L(n.outputs['Color'], s.inputs[0]); L(s.outputs['Green'], b.inputs['Roughness'])
    if nrm: n = tex(nrm); q = t.nodes.new('ShaderNodeNormalMap'); q.inputs['Strength'].default_value = normal; L(n.outputs['Color'], q.inputs['Color']); L(q.outputs['Normal'], b.inputs['Normal'])
    return m

# ---------- skin: decimate, unwrap, bake ----------
S.render.engine = 'CYCLES'; S.cycles.samples = 1; S.render.bake.margin = 8; S.render.bake.use_selected_to_active = True; S.render.bake.use_clear = True
def skin(part, tris, size):
    d = np.load(f'{W}/{part}_hi.npz'); hi = mesh(part + '_hi', d['v'], d['f']); at = hi.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[d['col'], d['rough']].astype(np.float32).ravel()); fa = hi.data.attributes.new('fur', 'FLOAT', 'POINT'); fa.data.foreach_set('value', d['fur'])
    lo = hi.copy(); lo.data = hi.data.copy(); S.collection.objects.link(lo); only(lo); mod = lo.modifiers.new('d', 'DECIMATE'); mod.ratio = tris / len(d['f']); bpy.ops.object.modifier_apply(modifier='d'); v, f = arrays(lo); bpy.data.objects.remove(lo); log(part, 'low', len(f))
    vm, fi, uv = xatlas.parametrize(v, f.astype(np.uint32)); po = xatlas.PackOptions(); at_ = xatlas.Atlas(); at_.add_mesh(v, f.astype(np.uint32)); po.resolution = size; po.padding = 6; at_.generate(pack_options=po); vm, fi, uv = at_[0]
    lo = mesh('Beast_' + part.capitalize(), v, vm[fi]); lo.data.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[fi.ravel()].astype(np.float32).ravel()); log(part, 'unwrapped')
    # hi-res material: painted colour, painted roughness, extra pore/hair bump
    m = bpy.data.materials.new('hi'); m.use_nodes = True; t = m.node_tree; L = t.links.new; N = t.nodes.new; out = t.nodes['Material Output']; b = t.nodes['Principled BSDF']; a = N('ShaderNodeAttribute'); a.attribute_name = 'col'; em = N('ShaderNodeEmission'); furn = N('ShaderNodeAttribute'); furn.attribute_name = 'fur'
    g = N('ShaderNodeNewGeometry'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (420, 420, 38) if part == 'body' else (700, 700, 700); L(g.outputs['Position'], mp.inputs['Vector']); no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1; no.inputs['Detail'].default_value = 3; L(mp.outputs[0], no.inputs['Vector']); bu = N('ShaderNodeBump'); bu.inputs['Distance'].default_value = .0022 if part == 'body' else .0006; bu.inputs['Strength'].default_value = 1; L(no.outputs[0], bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal']); hi.data.materials.append(m)
    tm = bpy.data.materials.new('target'); tm.use_nodes = True; tn = tm.node_tree.nodes.new('ShaderNodeTexImage'); tm.node_tree.nodes.active = tn; lo.data.materials.append(tm); only(hi, lo)
    S.render.bake.cage_extrusion = .004; S.render.bake.max_ray_distance = .03
    def bake(kind, src=None, samples=1):
        im = bpy.data.images.new(kind, size, size, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; tn.image = im; S.cycles.samples = samples
        if src is not None: L(src, em.inputs['Color']); L(em.outputs[0], out.inputs['Surface'])
        else: L(b.outputs[0], out.inputs['Surface'])
        bpy.ops.object.bake(type=kind); px = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im); log(part, kind); return px.reshape(size, size, 4)[::-1, :, :3]
    from scipy.ndimage import distance_transform_edt as edt
    def heal(x, bad): i = edt(bad, return_distances=False, return_indices=True); return x[tuple(i)]          # rays that missed the sculpt take their neighbour's value
    col = bake('EMIT', a.outputs['Color'], 4); rough = bake('EMIT', a.outputs['Alpha'])[..., 0]; nrm = bake('NORMAL', None, 4); S.world = S.world or bpy.data.worlds.new('w'); ao = bake('AO', None, 24)[..., 0]
    miss = (col.sum(-1) < 1e-5) | (rough < .01) | (nrm[..., 2] < .62); col, rough, nrm, ao = (heal(x, miss) for x in (col, rough, nrm, ao)); ao = np.clip(ao, 0, 1) ** .8; col = col * (.45 + .55 * ao[..., None]); orm = np.stack([ao, np.clip(rough, .04, 1), 0 * ao], -1)
    lo.data.materials.clear(); lo.data.materials.append(material('Beast' + part.capitalize(), image(part + '_colour', col, True), image(part + '_orm', orm, False), image(part + '_normal', nrm, False))); bpy.data.objects.remove(hi); return lo
body, head = skin('body', 17000, SIZE // 2 if FACE else SIZE), skin('head', 30000 if FACE else 9000, SIZE)

# ---------- skeleton ----------
arm = bpy.data.armatures.new('BeastRig'); rig = bpy.data.objects.new('BeastRig', arm); S.collection.objects.link(rig); only(rig); bpy.ops.object.mode_set(mode='EDIT'); BN = bones()
for n, (h, t, p) in BN.items():
    e = arm.edit_bones.new(n); e.head, e.tail = h, t; d = Vector(t) - Vector(h); e.align_roll(Vector((0, -1, 0)) if abs(d.normalized().y) < .8 else Vector((0, 0, 1)))
    if p: e.parent = arm.edit_bones[p]
    e.use_deform = n != 'root'
bpy.ops.object.mode_set(mode='OBJECT')

def weigh(o, W_):
    G = {}
    for i, w in enumerate(W_):
        for n, x in w.items(): G.setdefault(n, []).append((i, x))
    for n, l in G.items():
        g = o.vertex_groups.new(name=n)
        for i, x in l: g.add([i], float(x), 'REPLACE')
def attach(o): o.parent = rig; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = rig

# body weights: distance to each bone, limited to plausible neighbours, then smoothed over the surface
v, f = arrays(body); tips = ('jaw', 'tongue', 'eye', 'lid', 'ear', 'wing', 'hindwing', 'root'); use = [n for n in BN if not n.startswith(tips)]
D = np.full((len(v), len(use)), 9., np.float32); rad = dict(pelvis=.165, spine1=.165, spine2=.195, chest=.20, neck=.13, head=.12, clavicle=.09, upperarm=.095, forearm=.062, hand=.04, claw=.021, thigh=.105, shin=.06, foot=.034, toe=.026)
for k, n in enumerate(use):
    h, t, _ = BN[n]; t = t if n != 'hand' + n[-2:] else h + (t - h) * 1.0; d = t - h; u = np.clip((v - h) @ d / (d @ d), 0, 1); q = np.linalg.norm(v - h - u[:, None] * d, axis=1); r = next(x for a, x in rad.items() if n.startswith(a)); D[:, k] = np.maximum(q - r, 0) + .10 * q
    s = 1 if n.endswith('.L') else -1 if n.endswith('.R') else 0
    if s: D[(v[:, 0] * s) < (-.02 if 'thigh' in n or 'clav' in n else .0), k] = 9
w = np.exp(-(D - D.min(1, keepdims=True)) / .009) * (D < 5)
from scipy.sparse import coo_matrix, diags
e = np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]; A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(v),) * 2).tocsr(); A.data[:] = 1; A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
small = smooth(.80, .70, np.abs(v[:, 0])) * smooth(.12, .3, v[:, 2])                      # smooth less round the digits
for i in range(14): w = w + (.6 * small + .12 * (1 - small))[:, None] * (A @ w - w)
top = np.argsort(-w, 1)[:, :4]; keep = np.zeros_like(w, bool); np.put_along_axis(keep, top, True, 1); w = w * keep; w[w < .015] = 0; w /= w.sum(1, keepdims=True)
BW = [{use[k]: r[k] for k in np.nonzero(r)[0]} for r in w]; weigh(body, BW); attach(body)

# head: rigid skull, swinging jaw, floppy ears
v2, f2 = arrays(head); l = ((v2 - HEAD_AT) / HEAD_SCALE) @ np.linalg.inv(to_world(np.eye(3)) - HEAD_AT).T if False else np.linalg.solve(np.array([to_world(e_) - HEAD_AT for e_ in np.eye(3)]).T, (v2 - HEAD_AT).T).T
hinge = np.array([0, .005, -.045]); line = -.047 - .27 * np.clip(-l[:, 1] - .04, 0, 1); frontal = smooth(.035, -.06, l[:, 1]); jw = smooth(line + .012, line - .016, l[:, 2]) * frontal
deep = l[:, 1] < -.09; mid = -.052 - .33 * np.clip(-l[:, 1] - .05, 0, 1); jw = np.where(deep, (l[:, 2] < mid) * 1., jw)
E2 = np.r_[f2[:, [0, 1]], f2[:, [1, 2]], f2[:, [2, 0]]]; A2 = coo_matrix((np.ones(len(E2) * 2), (np.r_[E2[:, 0], E2[:, 1]], np.r_[E2[:, 1], E2[:, 0]])), (len(v2),) * 2).tocsr(); A2.data[:] = 1; A2 = diags(1 / np.asarray(A2.sum(1)).ravel()) @ A2; back = l[:, 1] > -.115
for _ in range(10): jw = np.where(back, .5 * jw + .5 * (A2 @ jw), jw)
HW = []
for i in range(len(v2)):
    s = '.L' if l[i, 0] > 0 else '.R'; er = smooth(.085, .15, abs(l[i, 0])) * smooth(-.02, .02, l[i, 2]); d = {'jaw': jw[i], 'ear' + s: er * (1 - jw[i]), 'head': (1 - jw[i]) * (1 - er)}; HW.append({k: x for k, x in d.items() if x > .01})
weigh(head, HW); attach(head); log('skinned')

# ---------- parts ----------
def part_obj(name, d, mat, vc=False):
    o = mesh(name, d['v'], d['f'], d['uv'], d['c'] if vc else None); o.data.materials.append(mat); weigh(o, d['w']); attach(o); return o
def crop(d, keep):
    """Keep only the triangles whose corners all pass."""
    f = d['f'][keep[d['f']].all(1)]; u = np.unique(f); m = np.zeros(len(keep), int); m[u] = np.arange(len(u)); return {k: [x[i] for i in u] if k == 'w' else x[u] for k, x in d.items() if k != 'f'} | dict(f=m[f])
LOW = 1.22                                                                                 # the close-up stops at the ribs
bits_ = parts.bits(tongue_in=FACE); bits_ = crop(bits_, np.array([not any(k.startswith(('claw', 'toe')) for k in w) for w in bits_['w']])) if FACE else bits_
bits = part_obj('Beast_ClawsTeethTongue', bits_, material('BeastBits', vcol=True, rough=.46), True)
d, c, r = parts.eyes(FACE); eyes = part_obj('Beast_Eyes', d, material('BeastEyes', image('eyes_colour', c, True), image('eyes_orm', np.stack([np.ones_like(r), r, 0 * r], -1), False), double=False))
if FACE: pass
elif os.path.exists(W + '/wings.npz') and not WINGS: z = np.load(W + '/wings.npz'); c, a, n = z['c'], z['a'], z['n']; d = parts.wings_mesh()
else: d, c, a, n = parts.wings(); np.savez(W + '/wings.npz', c=c.astype(np.float32), a=a, n=n.astype(np.float32))
if not FACE: wings = part_obj('Beast_Wings', d, material('BeastWings', image('wings_colour', np.dstack([c, a * 1.]) if False else np.dstack([c, np.where(a, 1., 0.)]), True), None, image('wings_normal', n * .5 + .5, False), rough=.85, alpha=True, double=True))
c, a, nm, ro = parts.fur_texture(); fmat = material('BeastFur', image('fur_colour', np.dstack([c, a]), True), image('fur_orm', np.dstack([np.ones_like(ro), ro, 0 * ro]), False), image('fur_normal', nm * .5 + .5, False), rough=.44, alpha=True, double=True); fmat.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .5
from sculpt import flow, headflow
from scipy.spatial import cKDTree
def hair_of(part, v): d = np.load(f'{W}/{part}_hi.npz'); return d['fur'][cKDTree(d['v']).query(v)[1]]
v, f = arrays(body); nn = normals(v, f); g = flow(v, nn); ax = np.abs(v[:, 0]); z = v[:, 2]; hb = hair_of('body', v)
mane = smooth(1.60, 1.70, z + .35 * (v[:, 1] - .02)) * (ax < .33); back = smooth(.10, .17, v[:, 1]) * smooth(1.0, 1.3, z) * (ax < .30); fringe = smooth(.55, .70, ax) * smooth(.0, .5, nn[:, 1] - .3 * nn[:, 2]) ; calf = smooth(.62, .5, z) * smooth(.0, .5, nn[:, 1]); big = np.maximum.reduce([mane, .55 * back, .55 * fringe, .5 * calf, .35 * smooth(1.5, 1.6, z) * (ax < .4)])
d1 = parts.fur(v, f, nn, g, BW, hb * (v[:, 2] > 1.2), .070 + .058 * big, .0155 + .004 * big, .27 + .20 * big, 11, np.full(len(v), .5)) if FACE else parts.fur(v, f, nn, g, BW, hb, .074 + .062 * big, .0235 + .006 * big, .27 + .20 * big, 11)
v, f = arrays(head); nn = normals(v, f); lv = np.linalg.solve(np.array([to_world(e_) - HEAD_AT for e_ in np.eye(3)]).T, (v - HEAD_AT).T).T.astype(np.float32); g = headflow(lv, nn); hh = hair_of('head', v); er = smooth(.10, .14, np.abs(lv[:, 0])) * (lv[:, 2] > 0); hh = hh * (1 - er * (nn[:, 1] < .2)); bk = smooth(-.08, .06, lv[:, 1])
d2 = parts.fur(v, f, nn, g, HW, hh, .024 + .044 * bk, .0062 + .0068 * bk, .20 + .12 * bk, 12, .38 + .22 * bk) if FACE else parts.fur(v, f, nn, g, HW, hh, .034 + .040 * bk, .0155 + .007 * bk, .20 + .12 * bk, 12)
if FACE: d1 = crop(d1, d1['v'][:, 2] > LOW)
for nme, d in (('Beast_Fur', d1), ('Beast_HeadFur', d2)): o = part_obj(nme, d, fmat); o.data.normals_split_custom_set_from_vertices([tuple(x) for x in d['n']]); log(nme, len(d['f']))
log('parts', {o.name: len(arrays(o)[1]) for o in S.collection.objects if o.type == 'MESH'})
zs = np.concatenate([arrays(o)[0][:, 2] for o in (body, head, bits, eyes)]); log('height', zs.min(), zs.max(), 'feet', (zs.max() - zs.min()) / .3048)
if FACE:
    import bmesh; b = bmesh.new(); b.from_mesh(body.data); bmesh.ops.delete(b, geom=[x for x in b.verts if x.co.z < LOW], context='VERTS'); b.to_mesh(body.data); b.free(); [bpy.data.actions.remove(a) for a in list(bpy.data.actions)]
bpy.ops.wm.save_as_mainfile(filepath=W + ('/face_rigged.blend' if FACE else '/beast_rigged.blend')); log('saved')
