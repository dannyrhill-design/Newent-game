"""The Beast at his best for Unreal: the sculpture he was made from, every hair a hair, on the skeleton of beast_out.py.

    python beast_fine.py cinematic-town-night.blend OUT [PICTURE WIDTH SAMPLES]

SK_Fine_Body, _Head, _Eyes, _Cornea, _Lids, _Mouth, _Claws (.fbx: vertex colour = his colour, second UV set = (roughness, fur)),
G_Body, G_Head (.abc: hair as strands, at rest), T_Iris.png, T_Pores_normal.png (tiles). First, in beast/: `all.sh 2048`.
"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'cutscenes', 'src'))
import ast, numpy as np, bpy
import beast as film
from beast import *
from scipy.spatial import cKDTree
KEEP = {'Body': .24, 'Head': .5}; HAIRS = dict(body=230000, head=120000)
def source(blend):
    """The skeleton exactly as the first set of files has it, and the game's own body to take its weights from."""
    bpy.ops.wm.open_mainfile(filepath=blend, load_ui=False); s = next(q for q in bpy.data.scenes if q.name.startswith('19')); own = next(c for c in s.collection.children_recursive if c.name.startswith('19') and c.name.endswith('own')); rig = next(o for o in own.objects if o.type == 'ARMATURE'); parts = [o for o in own.objects if o.type == 'MESH' and o.parent == rig]; new = bpy.data.scenes.new('Fine'); bpy.context.window.scene = new; c = new.collection
    rig.parent = None; rig.matrix_world.identity(); rig.animation_data_clear(); rig.data.pose_position = 'REST'; rig.name = 'BeastRig'; [c.objects.link(o) for o in (rig, *parts)]; return new, c, rig, {o.name.split('.')[0]: o for o in parts}
def plain(o, k=1.):
    """Thinned, with colour and masks in the places Unreal reads."""
    bpy.context.view_layer.objects.active = o; arm = o.modifiers.get('Armature')
    for m in [m for m in o.modifiers if m != arm]:
        if m.type == 'SUBSURF': m.levels = m.render_levels
    if k < 1: m = o.modifiers.new('thin', 'DECIMATE'); m.ratio = k
    for m in [m.name for m in o.modifiers if m != arm]: bpy.ops.object.modifier_apply(modifier=m)
    m = o.data; li = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', li); n = len(m.vertices)
    def get(q, d):
        a = m.attributes.get(q)
        if a is None: return np.full((n, 3) if d == 3 else n, .5, np.float32)
        k_ = {'FLOAT': (1, 'value'), 'FLOAT_VECTOR': (3, 'vector'), 'FLOAT_COLOR': (4, 'color'), 'BYTE_COLOR': (4, 'color')}[a.data_type]; v = np.zeros(len(a.data) * k_[0], np.float32); a.data.foreach_get(k_[1], v); v = v.reshape(-1, k_[0])
        if a.domain == 'CORNER': w = np.zeros((n, k_[0]), np.float32); w[li] = v; v = w
        return v[:, :3] if d == 3 else v[:, 0]
    col = get('col' if 'col' in m.attributes else 'Color', 3); rough, hairy = get('rough', 1), get('fur', 1); [m.attributes.remove(m.attributes[q]) for q in ('rest', 'col', 'rough', 'fur', 'Color') if q in m.attributes]
    a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32)[li].ravel())
    if not m.uv_layers: m.uv_layers.new(name='UVMap')
    l = m.uv_layers.new(name='masks'); l.data.foreach_set('uv', np.c_[rough, hairy].astype(np.float32)[li].ravel()); print('MESH', o.name, n, flush=True)
def pick(*a): [q.select_set(False) for q in list(bpy.context.selected_objects)]; [q.select_set(True) for q in a]
def iris(path, n=1024):
    """The eye from in front, as the film's own material has it: x, z of the ball from -1 to 1."""
    y, x = np.mgrid[0:n, 0:n] / (n - 1) * 2 - 1; y = -y; r = np.hypot(x, y); a = np.arctan2(y, x); q = lambda P, fr, sd: noise(P.reshape(-1, 3).astype(np.float32), fr, sd, 5).reshape(n, n)
    fib = q(np.stack([np.cos(a), np.sin(a), r * .16], -1), (17., 17., 17.), 1); fib = np.clip((fib - fib.mean()) / (fib.std() * 4) + .5, 0, 1); patch = q(np.stack([x, y, 0 * x], -1), (6., 6., 6.), 2); patch = np.clip((patch - patch.mean()) / (patch.std() * 4) + .5, 0, 1); mix = lambda t, u, v: np.asarray(u) * (1 - t[..., None]) + np.asarray(v) * t[..., None]
    white = mix(patch, (.62, .56, .47), (.80, .76, .69)); vein = q(np.stack([x + .05 * fib, y, 0 * x], -1), (9., 9., 9.), 3); vein = np.exp(-((vein - vein.mean()) / (vein.std() * .05)) ** 2) * smooth(.5, .95, r); white = mix(.7 * vein, white, (.42, .045, .03)); white = mix(.7 * smooth(.6, 1., r), white, (.42, .13, .09)); c = mix(smooth(.30, .72, fib), (.018, .055, .085), (.22, .46, .62)); c = mix(.9 * smooth(.31, .20, r + .1 * (patch - .5)), c, mix(fib, (.09, .045, .012), (.58, .34, .11))); c = mix(smooth(.355, .425, r), c, (.012, .020, .027)); c = mix(smooth(.405, .445, r + .02 * (fib - .5)), c, white); c = mix(smooth(.150, .136, r), c, (.0015,) * 3)
    from PIL import Image; Image.fromarray((np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055).clip(0, 1) * 255).astype(np.uint8)).save(path)
def pores(path, n=1024):
    """Pores and creases that tile, as a normal map (green up, DirectX: flip in Unreal is off)."""
    r = np.random.default_rng(3); g = np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1).reshape(-1, 2) / n; p = r.random((2600, 2)); t = cKDTree(p, boxsize=1); d, _ = t.query(g, k=2); cr = (d[:, 1] - d[:, 0]).reshape(n, n) * n; pit = smooth(5., 0., d[:, 0].reshape(n, n) * n); w = np.fft.fftfreq(n)[:, None] ** 2 + np.fft.fftfreq(n)[None] ** 2; f = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) / (w ** .55 + 1e-3)).real; f /= f.std(); h = -1.6 * smooth(3.5, 0, cr) - 2.2 * pit + .5 * f; dx = np.roll(h, -1, 1) - np.roll(h, 1, 1); dy = np.roll(h, -1, 0) - np.roll(h, 1, 0); N = np.stack([-dx, -dy, np.full_like(h, 2.4)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    from PIL import Image; Image.fromarray(((N * .5 + .5) * 255).astype(np.uint8)).save(path)
def main():
    src, to = sys.argv[1:3]; os.makedirs(to, exist_ok=True); s, c, rig, low = source(src); skin, fur = hide(), pelt(); have = {b.name for b in rig.data.bones}
    tree = ast.parse(open(f'{BEAST}/src/sculpt.py').read()); from shape import J; ns = dict(np=np, noise=noise, smooth=smooth, J=J); exec(compile(ast.Module([q for q in tree.body if isinstance(q, ast.FunctionDef) and q.name in ('flow', 'headflow')], []), 'sculpt', 'exec'), ns); hair = {}
    def weigh(o, v, f, lo, soft=12):
        n = len(lo.data.vertices); q = np.empty(n * 3, np.float32); lo.data.vertices.foreach_get('co', q); W = np.zeros((n, len(lo.vertex_groups)), np.float32); [W.__setitem__((i, e.group), e.weight) for i, p in enumerate(lo.data.vertices) for e in p.groups]; d, j = cKDTree(q.reshape(-1, 3)).query(v, k=6); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); W = np.einsum('ijk,ij->ik', W[j], w.astype(np.float32)); A = around(f, len(v)).astype(np.float32); print('FAR', o.name, float(d[:, 0].max()), flush=True)
        for _ in range(soft): W = .5 * W + .5 * (A @ W)
        W /= np.maximum(W.sum(1, keepdims=True), 1e-9); groups(o, {g.name: W[:, g.index] for g in lo.vertex_groups if W[:, g.index].max() > .004}); attach(o, rig)
    # head
    d = np.load(f'{BEAST}/work/head_hi.npz'); v, f = d['v'].astype(float), d['f']; l = local(v); head = surface('Fine Head', v, f, skin, dict(rest=v, col=d['col'], rough=d['rough'], fur=d['fur']), coll=c); weigh(head, v, f, low['Beast_Head'])
    nn = normals(v.astype(np.float32), f); g = ns['headflow'](l.astype(np.float32), nn) @ M0.T; bk = smooth(-.08, .06, l[:, 1]); inner = smooth(.10, .14, np.abs(l[:, 0])) * (l[:, 2] > 0) * (nn[:, 1] < .2); muzzle = smooth(-.10, -.18, l[:, 1]); _, P, lock = coat(v, f, g, np.clip(d['fur'] * (1 - .8 * inner), 0, 1), .017 + .042 * bk - .006 * muzzle, .20 + .16 * bk, HAIRS['head'], 12, .0072, 9); hair['G_Head'] = strands('G_Head', P, np.linspace(.000150, .000045, 9), fur, c)
    # body
    d = np.load(f'{BEAST}/work/body_hi.npz'); v, f = d['v'].astype(float), d['f']; body = surface('Fine Body', v, f, skin, dict(rest=v, col=d['col'], rough=d['rough'], fur=d['fur']), coll=c); weigh(body, v, f, low['Beast_Body'], 24)
    nn = normals(v.astype(np.float32), f); g = ns['flow'](v.astype(np.float32), nn); ax = np.abs(v[:, 0]); z = v[:, 2]; mane = smooth(1.60, 1.70, z + .35 * (v[:, 1] - .02)) * (ax < .33); big = np.maximum(mane, .35 * smooth(1.5, 1.6, z) * (ax < .4)); limb = np.maximum(smooth(.55, .75, ax), smooth(.45, .25, z)); _, P, lock = coat(v, f, g, np.clip(d['fur'], 0, 1), (.052 + .056 * big) * (1 - .35 * limb), .26 + .20 * big, HAIRS['body'], 11, .0165, 11); hair['G_Body'] = strands('G_Body', P, np.linspace(.000230, .000060, 11), fur, c)
    # eyes: ball, clear bulge, lids
    R = EYE_R * HEAD_SCALE; e = to_world(EYE); th = np.linspace(0, np.pi, 60)[:, None]; ph = np.linspace(0, 2 * np.pi, 96, endpoint=False)[None]; D = np.stack([np.sin(th) * np.cos(ph), -np.cos(th) * np.ones_like(ph), np.sin(th) * np.sin(ph)], -1); i = np.arange(60 * 96).reshape(60, 96); F = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)[:, ::-1]; dish = 1 - .055 * np.clip(1 - (th / .43) ** 2, 0, 1); bulge = 1.002 + .060 * np.clip(1 - (th / .50) ** 2, 0, 1) ** 1.2; ball, clear = eyeball(), cornea(); sets = {'Eyes': [], 'Cornea': [], 'Lids': []}
    a = np.linspace(0, np.pi, 100)[None]; b_ = np.radians(np.linspace(18, 100, 40))[:, None]; Ld = np.stack([np.cos(a) * np.ones_like(b_), -np.sin(a) * np.cos(b_), np.sin(a) * np.sin(b_)], -1); i = np.arange(4000).reshape(40, 100); LF = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    for S, sg in (('.L', 1), ('.R', -1)):
        E = e * (sg, 1, 1); bone = lambda q: q + S if q + S in have else 'head'
        for nm, k, mt in (('Eyes', dish, ball), ('Cornea', bulge, clear)):
            o = surface(nm + S, (D * k[..., None] * R).reshape(-1, 3) + E, F, mt, dict(own=D.reshape(-1, 3)), coll=c); uv = o.data.uv_layers.new(name='UVMap'); li = np.zeros(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', li); Q = D.reshape(-1, 3); front = Q[:, 1] < 0; m_ = np.where(front[:, None], Q[:, [0, 2]], Q[:, [0, 2]] / np.maximum(np.hypot(Q[:, 0], Q[:, 2]), 1e-6)[:, None]) * .5 + .5; uv.data.foreach_set('uv', m_[li].astype(np.float32).ravel()); groups(o, {bone('eye'): np.ones(len(Q))}); attach(o, rig); o.visible_shadow = nm == 'Eyes'; sets[nm].append(o)
        lp = (Ld * R * 1.078).reshape(-1, 3); fold = noise(lp.astype(np.float32), (90, 420, 420), 9, 3); t = np.repeat(np.linspace(0, 1, 40), 100); lp *= (1 + .012 * (fold - .5) + .008 * np.sin(t * 34))[:, None]; lc = np.array([.046, .031, .027]) * (.5 + fold)[:, None]; k = smooth(0, .12, t)[:, None]; lid = surface('Lid' + S, lp + E, LF, skin, dict(rest=lp + E, col=lc * k + (1 - k) * (.12, .028, .022), rough=.42 - .16 * (1 - smooth(0, .1, t)), fur=0 * t), coll=c); m = lid.modifiers.new('Thick', 'SOLIDIFY'); m.thickness = .0014; m.offset = 0; groups(lid, {bone('lid'): np.ones(len(lp))}); attach(lid, rig); lid.modifiers.move(1, 0); sets['Lids'].append(lid)
    # the claws stay the game's; teeth and tongue are those of his close-up, where the tongue lies in the mouth
    import bmesh
    claws = low['Beast_ClawsTeethTongue']; inner_ = {g_.index for g_ in claws.vertex_groups if g_.name in ('jaw', 'head', 'tongue1', 'tongue2')}; claws.shape_key_clear() if claws.data.shape_keys else None; out = {i for i, p in enumerate(claws.data.vertices) if any(q.group in inner_ and q.weight > .3 for q in p.groups)}; bm = bmesh.new(); bm.from_mesh(claws.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in out], context='VERTS'); bm.to_mesh(claws.data); bm.free(); print('CLAWS', len(claws.data.vertices), 'mouth', len(out), flush=True)
    with bpy.data.libraries.load(os.path.join(BEAST, 'work', 'face_animated.blend')) as (a_, b): b.objects = ['Beast_ClawsTeethTongue']
    mouth = b.objects[0]; c.objects.link(mouth); mouth.parent = rig; [setattr(m, 'object', rig) for m in mouth.modifiers if m.type == 'ARMATURE']; print('MOUTH', [g_.name for g_ in mouth.vertex_groups if g_.name not in have], flush=True); m = mouth.modifiers.new('Rounder', 'SUBSURF'); m.levels = 0; m.render_levels = 2; mouth.data.shade_smooth()
    m, nt = material('Claw'); output(nt, principled(nt, Base_Color=(.035, .026, .018, 1), Roughness=.32).outputs[0]); claws.data.materials.clear(); claws.data.materials.append(m); mouth.data.materials.clear(); mouth.data.materials.append(inside())
    q = np.empty(len(mouth.data.vertices) * 3, np.float32); mouth.data.vertices.foreach_get('co', q); mouth.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', q); mouth.shape_key_clear() if mouth.data.shape_keys else None
    if len(sys.argv) > 3:   # a picture of him to look at here
        w, spp = int(sys.argv[4]), int(sys.argv[5]); s.render.engine = 'CYCLES'; [setattr(o, 'hide_render', True) for n, o in low.items() if n not in ('Beast_ClawsTeethTongue', 'Beast_Wings')]; wd = bpy.data.worlds.new('w'); wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.012, .017, .03, 1); s.world = wd; s.view_settings.look = 'AgX - Punchy'
        to_ = (0, 0, 1.2); area(c, (-2, -3.2, 3.4), to_, (1, .85, .68), 260, .8, 'k'); area(c, (2.4, 2.6, 3.2), to_, (.55, .72, 1), 260, .8, 'r'); area(c, (-2.6, 2., 2.4), to_, (.55, .72, 1), 120, .8, 'r2')
        for nm, loc, aim, lens in (('whole', (.6, -5.2, 1.35), (0, 0, 1.08), 62), ('face', (.25, -2.1, 1.95), (0, -.1, 1.86), 75)):
            cd = bpy.data.cameras.new(nm); cd.lens = lens; o = bpy.data.objects.new(nm, cd); c.objects.link(o); o.location = loc; o.rotation_euler = (kit.Vector(aim) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = o; r = s.render; r.resolution_x, r.resolution_y = w, w; r.image_settings.file_format = 'JPEG'; quality(s, spp); r.filepath = f'{sys.argv[3]}{nm}.jpg'; bpy.ops.render.render(write_still=True, scene=s.name); print('STILL', nm, flush=True)
        return
    iris(f'{to}/T_Iris.png'); pores(f'{to}/T_Pores_normal.png'); common = dict(use_selection=True, object_types={'ARMATURE', 'MESH'}, add_leaf_bones=False, mesh_smooth_type='FACE', path_mode='STRIP', bake_anim=False, colors_type='LINEAR')
    for n, group, k in (('Body', [body], KEEP['Body']), ('Head', [head], KEEP['Head']), ('Eyes', sets['Eyes'], 1), ('Cornea', sets['Cornea'], 1), ('Lids', sets['Lids'], 1), ('Mouth', [mouth], 1), ('Claws', [claws], 1)): [plain(o, k) for o in group]; pick(rig, *group); bpy.ops.export_scene.fbx(filepath=f'{to}/SK_Fine_{n}.fbx', **common)
    for n, o in hair.items(): pick(o); bpy.ops.wm.alembic_export(filepath=f'{to}/{n}.abc', selected=True, start=1, end=1, export_hair=True, global_scale=1.); print('HAIR', n, len(o.data.curves), flush=True)
if __name__ == '__main__': main()
