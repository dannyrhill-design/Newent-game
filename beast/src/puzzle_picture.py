"""The St Mary's puzzle picture: the Beast holding daffodils in front of a stained-glass window. Usage: puzzle_picture.py SIZE SAMPLES out.png
The window changes colour round the circle and with distance from his head, so no two pieces of the puzzle look alike."""
import sys, os, numpy as np, bpy
SIZE, SAMPLES, OUT = int(sys.argv[1]), int(sys.argv[2]), os.path.abspath(sys.argv[3])
import anim
from anim import rig, BASE, solve, BN, REST, ORDER, HEADS
from mathutils import Matrix, Vector
from sdf import noise, smooth
S = bpy.context.scene; r = np.random.default_rng(12)

# ---------- the game's body with the close-up's finer head ----------
def trim(o, drop):
    import bmesh; g = {x.index: x.name for x in o.vertex_groups}; b = bmesh.new(); b.from_mesh(o.data); L = b.verts.layers.deform.active; bmesh.ops.delete(b, geom=[v for v in b.verts if drop(v.co, max(v[L].items(), key=lambda q: q[1], default=(0, 0))[0], g)], context='VERTS'); b.to_mesh(o.data); b.free()
old = {n: bpy.data.objects['Beast_' + n] for n in ('Head', 'HeadFur', 'Eyes', 'ClawsTeethTongue', 'Fur')}; [bpy.data.objects.remove(old[n]) for n in ('Head', 'HeadFur', 'Eyes')]
trim(old['ClawsTeethTongue'], lambda c, i, g: not g[i].startswith(('claw', 'toe'))); trim(old['Fur'], lambda c, i, g: c.z > 1.22); [setattr(o, 'name', 'low_' + o.name) for o in (old['ClawsTeethTongue'], old['Fur'])]
with bpy.data.libraries.load(os.path.abspath('work/face_animated.blend')) as (a, b): b.objects = [n for n in a.objects if n in ('Beast_Head', 'Beast_HeadFur', 'Beast_Eyes', 'Beast_ClawsTeethTongue', 'Beast_Fur')]
SMILE = dict(smile_L=1.05, smile_R=1.0, brow_up_L=.55, brow_up_R=.35, squint=.45, snout_up=.25, wide=.3)
for o in b.objects:
    S.collection.objects.link(o); o.parent = rig; o.matrix_parent_inverse = Matrix.Identity(4); next(m for m in o.modifiers if m.type == 'ARMATURE').object = rig
    if o.data.shape_keys: o.data.shape_keys.animation_data_clear(); [setattr(k, 'slider_max', 2) or setattr(k, 'value', SMILE.get(k.name, 0)) for k in o.data.shape_keys.key_blocks[1:]]
hold = dict(p=(.17, -.40, 1.235), greet=1, fingers=(-.45, -.75, .30), palm=(-.95, .25, .05), curl=30, pole=(1, .5, -.6), shrug=3)
D, pel = solve(dict(BASE, pel=(0, .045, 1.03), s2=4, ch=4, neck=8, head=(-2, 5, 6), jaw=-11, ear=(-12, -14), look=(3, -4), wing=.22, flap=4, arm=[hold, dict(hold, p=(-.17, -.42, 1.20))]))
if rig.animation_data: rig.animation_data.action = None
for n in ORDER:
    p = BN[n][2]; R = D[n] if p is None else D[p].T @ D[n]; pb = rig.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = Matrix((REST[n].T @ R @ REST[n]).tolist()).to_quaternion()
    if n == 'pelvis': pb.location = (REST[n].T @ (pel - HEADS[n])).tolist()

# ---------- small helpers ----------
def mat(name, rough=.5, sub=0., glow=0., img=None, alpha=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Subsurface Weight'].default_value = sub; b.inputs['Subsurface Radius'].default_value = (.01, .006, .002)
    n = t.nodes.new('ShaderNodeTexImage' if img else 'ShaderNodeVertexColor')
    if img: n.image = img
    else: n.layer_name = 'Color'
    t.links.new(n.outputs['Color'], b.inputs['Base Color'])
    if glow: t.links.new(n.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow
    return m
def add(name, V, F, C, m, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V).tolist(), [], np.asarray(F).tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[C, np.ones(len(C))].astype(np.float32).ravel()); me.materials.append(m)
    if uv is not None: me.uv_layers.new().data.foreach_set('uv', np.asarray(uv, np.float32)[np.asarray(F).ravel()].ravel())
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o
def grid(nu, nv, wrap=False): i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - (0 if wrap else 1)), indexing='ij'); k = (j + 1) % nv; return np.stack([i * nv + j, i * nv + k, (i + 1) * nv + k, (i + 1) * nv + j], -1).reshape(-1, 4)
class Pile:
    def __init__(s): s.V, s.F, s.C, s.n = [], [], [], 0
    def put(s, V, F, C): s.V.append(V); s.F.append(F + s.n); s.C.append(C); s.n += len(V)
    def out(s, deep=1.): return np.concatenate(s.V), np.concatenate(s.F), np.clip(np.concatenate(s.C), 0, 1) ** deep
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def frame(z, roll=0.): z = unit(z); x = unit(np.cross((0, 0, 1) if abs(z[2]) < .95 else (0, 1, 0), z)); y = np.cross(z, x); return np.stack([x * np.cos(roll) + y * np.sin(roll), y * np.cos(roll) - x * np.sin(roll), z], 1)
def tube(P, rad, n=8): T = np.gradient(P, axis=0); a = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.concatenate([p + (np.cos(a)[:, None] * frame(t)[:, 0] + np.sin(a)[:, None] * frame(t)[:, 1]) * q for p, t, q in zip(P, T, rad)]), grid(len(P), n, True)
curve = lambda a, b, c, n=18: (lambda t: (1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(b) + t ** 2 * np.array(c))(np.linspace(0, 1, n)[:, None])

# ---------- daffodils ----------
KINDS = [((.95, .62, .02), (1., .36, .005)), ((.93, .88, .70), (1., .26, .005)), ((1., .72, .05), (1., .60, .01)), ((.95, .90, .76), (.98, .62, .03)), ((.98, .55, .01), (.90, .12, .004))]
petals, greens = Pile(), Pile(); TIE = np.array([0, -.52, 1.235])
def daffodil(at, face, size, kind):
    cp, cc = map(np.array, KINDS[kind]); R = frame(face, r.uniform(0, 6)); nu, nv = 14, 11; t = np.linspace(0, 1, nu)[:, None]; u = np.linspace(-1, 1, nv)[None]
    for i in range(6):
        inner = i % 2; w = .37 * np.sin(np.pi * np.clip(t * .93 + .07, 0, 1) ** .80) ** .72 * (1 - .10 * inner); L = size * r.uniform(.94, 1.06); a = i * np.pi / 3 + r.normal(0, .05); bend = r.uniform(-.05, .16); x = t * np.ones_like(u); y = w * u; z = .10 * t - bend * t ** 2 + .10 * w * u ** 2 + .020 * np.sin(t * 9 + u * 4 + i) * t + .012 * inner - .05 * smooth(.85, 1, t); q = np.stack([x, y, z], -1).reshape(-1, 3) * L
        c, s = np.cos(a), np.sin(a); q = q @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]); vein = 1 - .16 * np.abs(np.sin(u * 13)) * (1 - .4 * t); col = cp * (vein * (.72 + .30 * t))[..., None] * np.array([1, 1, 1]) + (.10 * (1 - t) ** 2 * np.ones_like(u))[..., None] * np.array([-.3, .3, 0]); petals.put(q @ R.T + at, grid(nu, nv), col.reshape(-1, 3) * r.uniform(.9, 1.05))
    n = 48; tt = np.linspace(0, 1, 13)[:, None]; an = np.linspace(0, 2 * np.pi, n, endpoint=False)[None]; ruf = smooth(.6, 1, tt); rad = (.17 + .10 * tt + .15 * ruf ** 1.6) * (1 + .09 * ruf * np.sin(an * 12 + r.uniform(0, 6)) + .05 * ruf * np.sin(an * 5)); hh = .60 * tt + .035 * ruf * np.cos(an * 12) - .05 * ruf ** 3
    petals.put(np.stack([rad * np.cos(an), rad * np.sin(an), hh], -1).reshape(-1, 3) * size @ R.T + at, grid(13, n, True), (cc * ((.50 + .6 * tt) * (1 - .15 * np.abs(np.sin(an * 12))))[..., None]).reshape(-1, 3))
    for k in range(6): a = k * np.pi / 3; P = np.stack([np.linspace(.02, .06, 6) * np.cos(a), np.linspace(.02, .06, 6) * np.sin(a), np.linspace(0, .42, 6)], 1) * size @ R.T + at; V, F = tube(P, np.array([.012, .012, .012, .014, .034, .024]) * size, 6); petals.put(V, F, np.tile([.95, .62, .10], (len(V), 1)))
    back = at - unit(face) * size * .10; V, F = tube(curve(at, back - unit(face) * size * .25, TIE + r.normal(0, .012, 3), 22), np.r_[.11, .10, .075, np.full(19, .05)] * size, 9); greens.put(V, F, np.tile([.10, .24, .035], (len(V), 1)) * r.uniform(.8, 1.2))
spots = [(0, -.70, 1.50, .078), (-.155, -.68, 1.475, .074), (.16, -.68, 1.49, .076), (-.075, -.72, 1.385, .074), (.09, -.72, 1.375, .076), (-.25, -.62, 1.40, .070), (.255, -.62, 1.395, .070), (-.19, -.68, 1.335, .066), (.20, -.68, 1.315, .068), (-.31, -.56, 1.50, .064), (.315, -.56, 1.51, .066), (.005, -.70, 1.30, .064), (-.10, -.60, 1.565, .062), (.115, -.60, 1.575, .062), (-.225, -.56, 1.555, .060), (.225, -.56, 1.585, .058)]
for i, (x, y, z, s) in enumerate(spots): daffodil(np.array([x, y, z]), np.array([x * 1.5 + r.normal(0, .08), -.75, (z - 1.40) * 1.6 + .12 + r.normal(0, .08)]), s, (0, 1, 2, 4, 3, 1, 0, 2, 4, 3, 1, 0, 2, 3, 4, 0)[i])
for i in range(24):                                                                          # leaves
    a = r.uniform(-1.35, 1.35); L = r.uniform(.30, .46); tip = TIE + np.array([np.sin(a) * L, r.uniform(-.12, .10), np.cos(a) * L * .95]); P = curve(TIE + r.normal(0, .015, 3), (TIE + tip) / 2 + np.array([0, -.05, .07]), tip, 20); t = np.linspace(0, 1, 20); w = .0125 * np.sin(np.pi * np.clip(t * .8 + .2, 0, 1)) ** .6 + .001; side = np.array([np.cos(a), .5 * r.normal(), -np.sin(a)]); u = np.linspace(-1, 1, 5); V = (P[:, None] + side * (w[:, None] * u)[..., None] + np.array([0, .006, 0]) * (u ** 2)[None, :, None]).reshape(-1, 3); greens.put(V, grid(20, 5), (np.array([.045, .16, .035]) * r.uniform(.7, 1.6) * (1 + .5 * t[:, None] * np.ones(5))[..., None]).reshape(-1, 3))
for i in range(16): e = TIE + np.array([r.normal(0, .05), r.normal(0, .02), -.20 - r.uniform(0, .05)]); V, F = tube(curve(TIE + r.normal(0, .012, 3), TIE + (0, 0, -.08), e, 10), np.full(10, .0055), 8); greens.put(V, F, np.tile([.13, .28, .05], (len(V), 1)) * r.uniform(.8, 1.2))
add('petals', *petals.out(1.7), mat('petal', .5, .15)); add('greens', *greens.out(), mat('green', .42, .1))
rib = Pile(); a = np.linspace(0, 2 * np.pi, 40, endpoint=False)                              # a purple ribbon with a bow
for k in range(4): z = TIE[2] - .02 + .013 * k; V = np.concatenate([np.stack([TIE[0] + q * np.cos(a), TIE[1] + q * np.sin(a) * .8, np.full(40, z + d) + .004 * np.sin(a + k)], 1) for d, q in ((-.007, .040), (0, .043), (.007, .040))]); rib.put(V, grid(3, 40, True), np.tile([.23, .02, .42], (120, 1)))
for s in (1, -1):
    for P in (curve(TIE + (0, -.045, 0), TIE + (s * .16, -.09, .11), TIE + (s * .11, -.06, -.005), 20), curve(TIE + (s * .11, -.06, -.005), TIE + (s * .06, -.07, -.04), TIE + (0, -.05, 0), 20), curve(TIE + (0, -.05, 0), TIE + (s * .05, -.09, -.08), TIE + (s * .085, -.05, -.23), 20)): V = (P[:, None] + np.array([0, .3, 1.]) * (np.linspace(-1, 1, 5) * .016)[None, :, None]).reshape(-1, 3); rib.put(V, grid(20, 5), np.tile([.30, .025, .52], (100, 1)))
add('ribbon', *rib.out(), mat('ribbon', .28))

# ---------- the window ----------
def window(T=1600, half=1.55):
    from scipy.spatial import cKDTree
    import colorsys
    y, x = np.mgrid[0:T, 0:T].astype(np.float32); X = ((x + .5) / T * 2 - 1) * half; Y = (1 - (y + .5) / T * 2) * half; rad = np.hypot(X, Y); an = np.arctan2(Y, X); rings = np.array([0, .36, .52, .70, .92, 1.18, 1.5, 3.]); count = [8, 12, 20, 16, 28, 20, 36]; ri = np.digitize(rad, rings) - 1; lead = np.full((T, T), 9., np.float32); cell = np.zeros((T, T), int)
    for k, n in enumerate(count):
        m = ri == k; off = (k % 2) * .5; q = (an[m] / (2 * np.pi) + .5) * n + off; f = q - np.floor(q); wave = .035 * np.sin((rad[m] - rings[k]) * 40); f2 = np.abs(((f + wave * n / 12) + .5) % 1 - .5); lead[m] = np.minimum(f2 * 2 * np.pi * rad[m] / n, np.minimum(np.abs(rad[m] - rings[k]), np.abs(rings[k + 1] - rad[m]))); cell[m] = k * 100 + (np.floor(q).astype(int) % n)
    P = np.stack([X.ravel(), Y.ravel()], 1); C = r.uniform(-half, half, (420, 2)); d, i = cKDTree(C).query(P, k=2); shard = i[:, 0].reshape(T, T); lead = np.minimum(lead, ((d[:, 1] - d[:, 0]) * .75).reshape(T, T) + .002); key = cell * 1000 + shard; _, inv = np.unique(key, return_inverse=True); inv = inv.reshape(T, T); n = inv.max() + 1; cnt = np.bincount(inv.ravel()); ca = np.arctan2(np.bincount(inv.ravel(), Y.ravel()) / cnt, np.bincount(inv.ravel(), X.ravel()) / cnt); cr = np.hypot(np.bincount(inv.ravel(), Y.ravel()) / cnt, np.bincount(inv.ravel(), X.ravel()) / cnt); ring = np.digitize(cr, rings) - 1
    hue = (ca / (2 * np.pi) + .06 + np.array([0, .33, .06, .5, .12, .42, .0, 0])[ring] * .45 + r.normal(0, .035, n)) % 1; sat = np.clip(r.normal(.84, .12, n), .35, 1); val = np.clip(np.array([1., .75, .95, .60, .9, .55, .8, .8])[ring] * r.uniform(.6, 1.15, n), .42, 1); pale = r.random(n) < .10; sat[pale] *= .35; val[pale] = 1
    rgb = np.array([colorsys.hsv_to_rgb(*q) for q in zip(hue, sat, val)], np.float32) ** 1.8; img = rgb[inv]; Q = np.stack([X.ravel(), Y.ravel(), 0 * X.ravel()], 1); img *= (.55 + .9 * noise(Q, 9, 5, 3).reshape(T, T) * (.6 + .8 * noise(Q, 60, 6, 2).reshape(T, T)))[..., None]; e = smooth(.006, .011, lead); img = img * e[..., None] + (1 - e)[..., None] * .006; a = np.ones((T, T, 4), np.float32); a[..., :3] = img[::-1]; im = bpy.data.images.new('window', T, T, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; im.pixels.foreach_set(a.ravel()); return im, half
im, h = window(); cx, cz = 0, 1.86; add('window', [(cx - h, 1.15, cz - h), (cx + h, 1.15, cz - h), (cx + h, 1.15, cz + h), (cx - h, 1.15, cz + h)], [(0, 1, 2, 3)], np.ones((4, 3)), mat('window', 1, 0, .95, im), [(0, 0), (1, 0), (1, 1), (0, 1)])
# the game's drifting orbs, each a different colour
ORBS = [(-.56, -.50, 1.22, (1, .25, .05)), (.57, -.50, 1.24, (.05, .9, 1)), (-.60, -.45, 1.60, (.2, 1, .25)), (.59, -.45, 1.66, (1, .15, .6)), (-.44, -.62, 1.13, (.9, .8, .1)), (.42, -.62, 1.12, (.3, .4, 1)), (-.50, -.55, 1.42, (.35, .45, 1)), (.50, -.55, 1.44, (1, .7, .1)), (-.33, -.7, 1.20, (.9, .15, .9)), (.345, -.7, 1.19, (.15, 1, .5)), (-.36, -.62, 1.73, (1, .6, .15)), (.40, -.62, 1.80, (.3, 1, .9))]
for x, y, z, c in ORBS:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.015, location=(x, y, z)); o = bpy.context.object; m = bpy.data.materials.new('orb'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*(np.array(c) ** 1.5), 1); b.inputs['Emission Strength'].default_value = 1.7; o.data.materials.append(m); l = bpy.data.lights.new('o', 'POINT'); l.energy = 5; l.color = c; l.shadow_soft_size = .03; q = bpy.data.objects.new('o', l); q.location = (x, y - .03, z); S.collection.objects.link(q)

# ---------- light, camera, render ----------
def light(at, to, e, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
light((-1.5, -.9, 2.2), (-.75, .25, 1.5), 20, .4, (1, .30, .62)); light((-1.5, -.9, .6), (-.7, .25, 1.2), 12, .4, (1, .62, .12)); light((1.5, -.9, 2.2), (.75, .25, 1.5), 20, .4, (.10, .75, 1)); light((1.5, -.9, .6), (.7, .25, 1.2), 12, .4, (.35, 1, .35))      # each wing gets its own colours, top and bottom
light((0, -3, .9), (0, 0, 1.35), 26, 1.2, (1, .85, .95)); light((-1.3, -2.8, 2.9), (0, -.2, 1.7), 105, .9, (1, .90, .76)); light((1.9, -1.7, 1.5), (0, 0, 1.6), 38, .7, (.45, .65, 1)); light((-1.9, -1.2, 1.2), (0, 0, 1.4), 26, .6, (1, .42, .25)); light((1.6, .8, 2.7), (0, 0, 1.8), 70, .6, (.55, .75, 1)); light((-1.6, .8, 2.6), (0, 0, 1.8), 60, .6, (1, .60, .80))
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.09, .10, .14, 1)
_b = bpy.data.materials['window'].node_tree.nodes['Principled BSDF']; _t = bpy.data.materials['window'].node_tree; _t.links.remove(_b.inputs['Base Color'].links[0]); _b.inputs['Base Color'].default_value = (0, 0, 0, 1); _b.inputs['Specular IOR Level'].default_value = 0      # light through glass, no reflections
cam = bpy.data.cameras.new('c'); cam.lens = 72; cam.sensor_width = 36; c = bpy.data.objects.new('c', cam); c.location = (0, -3.05, 1.66); c.rotation_euler = (Vector((0, 0, 1.66)) - c.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(c); S.camera = c
S.render.engine = 'CYCLES'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True; S.cycles.max_bounces = 4; S.cycles.transparent_max_bounces = 24; S.render.resolution_x = S.render.resolution_y = SIZE; S.render.resolution_percentage = 100; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = .1; S.render.filepath = OUT; S.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
