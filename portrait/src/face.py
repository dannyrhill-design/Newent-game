"""The portrait that shows how much life is left: one head, from well (100) down to a bare skull (0).

The head is a MakeHuman body (CC0, shared with people/). Inside it sits a real skull from
BodyParts3D (CC BY 4.0), fitted to it. As life falls the skin sinks onto the bone, pales, and
is eaten away; under it is dried flesh, which goes in its turn, and then there is only bone.

    python src/face.py 100 90 80 ...     renders work/face-100.png and so on
"""
import json, gzip, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('WORK', os.path.join(HERE, '..', 'work'))
sys.path[:0] = [os.path.join(HERE, '..', '..', 'people', 'src'), os.path.join(HERE, '..', '..', 'statues', 'src')]
import bpy, trimesh
from mathutils import Vector
from scipy.spatial import cKDTree
import body
from figure import Figure, BODYF, BODYT
from kit import noise, normals

SKULL = os.environ.get('SKULL', os.path.join(WORK, 'skull', 'package', 'model'))
SIZE = (int(os.environ.get('W', 288)), int(os.environ.get('H', 360))); SAMPLES = int(os.environ.get('SAMPLES', 96))
BONES = ('Frontal bone', 'Ethmoid', 'Vomer', 'Mandible', 'Occipital bone', 'Sphenoid bone', 'lacrimal bone', 'maxilla', 'nasal bone', 'parietal bone', 'temporal bone', 'zygomatic bone', 'inferior nasal concha', 'palatine bone', 'cervical vertebra', 'Atlas', 'Axis')
step = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
ball = lambda p, c, r: np.exp(-(((p - np.array(c)) / np.array(r)) ** 2).sum(1))


# ---------- the skull ----------
def skull(eye, chin, crown):
    """Bones and teeth, as (points, triangles) each, moved to fit a head with these landmarks. Metres, y up, facing +z."""
    a = json.load(open(os.path.join(SKULL, 'atlas.json'))); open_ = {}; out = {'bone': [], 'tooth': []}
    for p in a['parts']:
        kind = 'tooth' if p['name'].endswith('tooth') else 'bone' if p['name'].endswith(BONES) else None
        if not kind: continue
        c = p['chunk']; open_[c] = open_.get(c) or gzip.open(os.path.join(SKULL, a['chunks'][c]['gzip'])).read()
        v = np.frombuffer(open_[c], '<f4', p['vertexCount'] * 3, p['positions']).reshape(-1, 3).astype(float)
        f = np.frombuffer(open_[c], '<u4', p['indexCount'], p['indices']).reshape(-1, 3).astype(int)
        y = np.interp(v[:, 1], [1.4997, 1.5958, 1.7144], [chin, eye[1], crown]); y = np.where(v[:, 1] < 1.4997, chin + v[:, 1] - 1.4997, y)
        out[kind].append((np.stack([v[:, 0] * eye[0] / .0299, y, v[:, 2] - .0655 + eye[2]], 1), f))
    return out


def joined(ps):
    n = np.cumsum([0] + [len(v) for v, _ in ps]); return np.concatenate([v for v, _ in ps]), np.concatenate([f + k for (_, f), k in zip(ps, n)])


# ---------- Blender helpers ----------
def Z(v): return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)


def add(name, v, f, m, uv=None, t=None, attrs=None, sub=0):
    me = bpy.data.meshes.new(name); me.from_pydata(Z(np.asarray(v, float)).tolist(), [], np.asarray(f).tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uv is not None: me.uv_layers.new().data.foreach_set('uv', uv[np.asarray(t).ravel()].astype(np.float32).ravel())
    for k, x in (attrs or {}).items(): q = me.attributes.new(k, 'FLOAT', 'POINT'); q.data.foreach_set('value', np.asarray(x, np.float32))
    me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o


class Mat:
    """A few words for building a shader."""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.out = s.t.nodes['Material Output']
    def node(s, kind, inputs=(), **kw):
        n = s.t.nodes.new('ShaderNode' + kind)
        for k, v in kw.items(): setattr(n, k, v)
        for k, v in dict(inputs).items(): s.set(n.inputs[k], v)
        return n
    def set(s, i, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
        else: i.default_value = tuple(v) + (1,) if isinstance(v, tuple) and len(v) == 3 and len(i.default_value) == 4 else v
    def math(s, op, a, b=0., clamp=False): return s.node('Math', {0: a, 1: b}, operation=op, use_clamp=clamp).outputs[0]
    def attr(s, n): return s.node('Attribute', attribute_name=n).outputs['Fac']
    def pos(s, stretch=(1, 1, 1)): return s.node('Mapping', {0: s.node('TexCoord').outputs['Object'], 3: stretch}).outputs[0]
    def noise(s, scale, detail=6, stretch=(1, 1, 1), rough=.6): return s.node('TexNoise', {'Vector': s.pos(stretch), 'Scale': scale, 'Detail': detail, 'Roughness': rough}).outputs['Fac' if 'Fac' in s.node('TexNoise').outputs else 0]
    def ramp(s, x, *stops):
        n = s.node('ValToRGB', {0: x}); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (at, c) in zip(e, stops): q.position = at; q.color = tuple(c) + (1,) if len(c) == 3 else c
        return n.outputs[0]
    def mix(s, f, a, b, how='MIX'): n = s.node('Mix', data_type='RGBA', blend_type=how); s.set(n.inputs[0], f); s.set(n.inputs[6], a if isinstance(a, bpy.types.NodeSocket) else tuple(a) + (1,)); s.set(n.inputs[7], b if isinstance(b, bpy.types.NodeSocket) else tuple(b) + (1,)); return n.outputs[2]
    def picture(s, a, data=False):
        a = np.asarray(a); h, w = a.shape[:2]; i = bpy.data.images.new(s.m.name, w, h, alpha=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
        p = np.ones((h, w, 4), np.float32); p[..., :a.shape[2]] = a[::-1] / 255.; i.pixels.foreach_set(p.ravel()); i.pack(); return s.node('TexImage', image=i)
    def surface(s, colour, rough, bump=None, by=.001, normal=None, sss=0., reach=.004):
        s.set(s.b.inputs['Base Color'], colour); s.set(s.b.inputs['Roughness'], rough); s.b.inputs['Subsurface Weight'].default_value = sss; s.b.inputs['Subsurface Scale'].default_value = reach; s.b.inputs['Subsurface Radius'].default_value = (1, .35, .2)
        if bump is not None:
            n = s.node('Bump', {'Height': bump, 'Distance': by, 'Strength': 1.}); s.set(n.inputs['Normal'], normal) if normal is not None else None; s.set(s.b.inputs['Normal'], n.outputs[0])
        elif normal is not None: s.set(s.b.inputs['Normal'], normal)
    def holes(s, there):
        """Only drawn where `there` is above nought."""
        s.set(s.b.inputs['Alpha'], s.math('GREATER_THAN', there, 0.))


def curve(at, *pts): x, y = zip(*sorted(pts)); return float(np.interp(at, x, y))


# ---------- one stage ----------
def stage(life):
    """Builds the head as it is with this much life left (0 to 100)."""
    gone = 1 - life / 100; bpy.ops.wm.read_factory_settings(use_empty=True)
    thin = curve(gone, (0, .45), (.3, .12), (.5, 0), (1, 0)); old = .53 + .22 * step(np.array(gone), 0, .45)
    f = Figure('you', 1.75, 1., gender=.6, age=float(old), muscle=.5, weight=thin, morphs=(), mods={'expression/units/caucasian/mouth-corner-puller': .35 * (1 - gone * 4) if gone < .25 else 0., 'expression/units/caucasian/eye-left-slit': .1})
    f.skin('skin_young_caucasian_male.jpg', eye='bluegreen', brow='#3a2a1c', brows='eyebrow001', pores=.5); eyes, teeth, lashes, brows = f.pieces[:4]
    P = body.P0[:13380]; v = f.v[:13380].copy(); up = P[:, 1]; hd = up[BODYF].min(1) > 4.6
    R, L = [eyes.v[(eyes.v[:, 0] > 0) == k].mean(0) for k in (False, True)]; eye = np.array([(L[0] - R[0]) / 2, (L[1] + R[1]) / 2, eyes.v[:, 2].max()])
    front = (np.abs(P[:, 0]) < .3) & (P[:, 2] > .9) & (up > 5.7) & (up < 6.4); chin = v[front, 1].min() + .006; crown = v[:, 1].max() - .006
    s = skull(eye, chin, crown); bv, bf = joined(s['bone']); tv, tf = joined(s['tooth']); n = normals(v, f.tri); n *= np.sign((n * (v - [0, eye[1], .04]))[(up > 6.5)].sum())
    # a real skull and a made-up head don't agree everywhere: while there is a face, the bone keeps behind it
    outer = np.where((up > 5.6) & (ball(P, (0, 6.62, 1.0), (.45, .3, .4)) < .4) & (ball(np.abs(P), (.31, 7.3, 1.05), (.25, .2, .25)) < .5))[0]; tree = cKDTree(v[outer]); hide = 1 - step(np.array(gone), .35, .75)
    def tuck(p, want):
        _, i = tree.query(p, k=6); i = outer[i]; q, m = v[i].mean(1), n[i].mean(1); m /= np.linalg.norm(m, axis=1, keepdims=True); over = np.clip(want - ((q - p) * m).sum(1), 0, .03) * (p[:, 2] > -.06); return p - m * (over * hide)[:, None]
    bv = tuck(bv, .0045); tv = tv - [0, 0, .013 * (1 - step(np.array(gone), .3, .8))]

    # the skin goes down onto the bone
    near = cKDTree(np.concatenate([bv, tv])); d, i = near.query(v, k=8); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); bone = (np.concatenate([bv, tv])[i] * w[..., None]).sum(1)
    head = step(up, 5.55, 6.1)
    cheek = ball(np.abs(P) * [1, 1, 1], (.62, 6.75, .95), (.3, .42, .5)); temple = ball(np.abs(P), (.78, 7.55, .7), (.3, .35, .4)); socket = ball(np.abs(P), (.33, 7.3, 1.25), (.3, .26, .35))
    sink = np.clip(curve(gone, (0, 0), (.2, .06), (.5, .42), (.8, .8), (1, .9)) + (cheek + temple * .8 + socket * .5) * curve(gone, (0, 0), (.15, .12), (.4, .4), (1, .4)), 0, .93) * head
    gap = d[:, 0]; to = bone + n * .0012; deep = np.clip(1 - (gap - .012) / .03, .25, 1); v1 = v + (to - v) * (sink * deep)[:, None]

    # where it goes first
    q = P * .1; wear = .5 + .5 * noise(q, .11, 5, 3); early = ball(P, (0, 7.02, 1.75), (.2, .24, .3)) * .55 + ball(P, (.6, 6.75, 1.05), (.28, .3, .5)) * .5 + ball(P, (-.35, 7.95, 1.1), (.3, .22, .5)) * .42 + ball(P, (-.62, 6.45, .9), (.22, .22, .5)) * .3 + ball(P, (0, 6.65, 1.6), (.35, .13, .4)) * .35
    ear = (np.abs(P[:, 0]) > .82) & (up > 6.6) & (up < 7.6); early = np.where(ear, .45, early); keep = np.clip(.42 + .45 * wear - early + .1 * step(up, 7.6, 8.3) + .4 * (1 - step(up, 5.7, 6.1)), 0, 1.4)
    skin_cut = curve(gone, (0, -1), (.25, .02), (.4, .2), (.6, .46), (.8, .72), (.9, .92), (1, 2)); flesh_cut = curve(gone, (0, -1), (.4, .02), (.6, .24), (.8, .52), (.9, .74), (1, 2))
    F, T = BODYF[hd], BODYT[hd]; mouthin = ball(P, (0, 6.62, 1.05), (.45, .3, .33)) > .45; F, T = F[~mouthin[F].all(1)], T[~mouthin[F].all(1)]

    pale = curve(gone, (0, 0), (.1, .22), (.3, .55), (.6, .88), (1, 1)); m = Mat('skin'); c = m.picture(f.skintex['col']).outputs[0]; nm = m.node('NormalMap', {1: m.picture(f.skintex['nrm'], True).outputs[0], 0: 1.}).outputs[0]
    grey = m.node('HueSaturation', {'Color': c, 'Saturation': 1 - .55 * pale, 'Value': 1 - .22 * pale}).outputs[0]
    blot = m.ramp(m.noise(38, 5), (.38, (.34, .33, .2)), (.52, (.62, .56, .42)), (.66, (.30, .17, .15))); sick = m.mix(pale * .75, grey, m.mix(1., grey, blot, 'MULTIPLY')); edge = m.math('SUBTRACT', m.math('ADD', m.attr('keep'), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(70, 8, rough=.65), .5), .42)), skin_cut)
    rim = m.ramp(edge, (0, (1, 1, 1)), (.05, (.75, .75, .75)), (.16, (0, 0, 0))); hollow = m.math('MULTIPLY', m.attr('hollow'), curve(gone, (0, 0), (.1, .4), (.3, .68), (.5, .8), (1, .8)))
    col = m.mix(hollow, sick, (.10, .055, .06)); col = m.mix(rim, col, m.mix(curve(gone, (.2, 0), (.7, 1)), (.13, .012, .01), (.05, .022, .012)))
    fine = m.math('ADD', m.noise(240, 6), m.math('MULTIPLY', m.noise(60, 6, (1, 1, .35)), 2 * gone)); m.surface(col, curve(gone, (0, .46), (1, .75)), fine, .0002 + .0011 * gone, nm, .16 * (1 - gone), .004); m.holes(edge) if gone > .15 else None
    attrs = dict(keep=keep, hollow=np.clip(socket * 1.1 + cheek * .5 + temple * .35, 0, 1)); add('skin', v1, F, m.m, body.UV, T, attrs, 2)

    if gone > .15: # dried flesh between skin and bone
        v2 = v1 + (to - v1) * (.35 + .4 * gone) * head[:, None] - n * .0012; m = Mat('flesh'); fibre = m.noise(150, 6, (1, 1, .16)); lump = m.noise(45, 6)
        wet = m.mix(lump, m.ramp(fibre, (.35, (.09, .006, .005)), (.55, (.27, .03, .02)), (.7, (.42, .16, .09))), (.12, .01, .008)); dry = m.ramp(fibre, (.35, (.035, .014, .008)), (.55, (.13, .055, .028)), (.72, (.30, .17, .085)))
        edge = m.math('SUBTRACT', m.math('ADD', m.attr('keep'), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(95, 9, (1, 1, .4), .7), .5), .6)), flesh_cut); m.surface(m.mix(curve(gone, (.3, 0), (.85, 1)), wet, dry), curve(gone, (.2, .3), (.8, .7)), m.math('ADD', fibre, lump), .0022, sss=.05); m.holes(edge); add('flesh', v2, F, m.m, None, None, attrs, 2)

    m = Mat('bone'); g = m.noise(42, 8); stain = m.ramp(g, (.3, (.20, .12, .06)), (.47, (.50, .39, .25)), (.62, (.72, .63, .47))); soot = m.node('AmbientOcclusion', {'Distance': .018}, samples=8, only_local=True).outputs['AO']; crack = m.node('TexVoronoi', {'Vector': m.node('Mix', {0: .05, 4: m.pos(), 5: m.node('TexNoise', {'Vector': m.pos(), 'Scale': 30, 'Detail': 5}).outputs['Color']}, data_type='VECTOR').outputs[1], 'Scale': 26}, feature='DISTANCE_TO_EDGE').outputs[0]
    line = m.math('MULTIPLY', m.ramp(crack, (0, (1, 1, 1)), (.02, (0, 0, 0))), m.ramp(m.noise(20, 3), (.5, (0, 0, 0)), (.62, (1, 1, 1)))); red = m.mix(curve(gone, (.6, .75), (.85, .25), (1, 0)), stain, m.mix(1., stain, (.55, .17, .10), 'MULTIPLY'))
    m.surface(m.mix(line, m.mix(1., red, m.ramp(soot, (.25, (.13, .07, .04)), (.8, (1, 1, 1))), 'MULTIPLY'), (.05, .03, .02)), .55, m.math('ADD', m.noise(120, 8), m.math('MULTIPLY', line, -1.5)), .0011, sss=.05, reach=.002); add('bone', bv - [0, 0, .008 * (1 - step(np.array(gone), .2, .45))] * (ball(bv, (0, eye[1] - .055, eye[2]), (.05, .035, .06)) ** .5)[:, None], bf, m.m, sub=1) if gone > .15 else None
    m = Mat('tooth'); m.surface(m.mix(curve(gone, (0, 0), (1, .8)), (.74, .68, .54), m.ramp(m.noise(110, 6), (.35, (.27, .15, .06)), (.65, (.62, .50, .31)))), .28, m.noise(200, 4), .0002); add('tooth', tv, tf, m.m, sub=1) if gone > .15 else None
    m = Mat('dark'); m.surface((.004, .003, .003), 1.); r = np.array([.045, .042, .06]); u = trimesh.creation.icosphere(3); add('dark', u.vertices * r + [0, eye[1] + .025, eye[2] - .092], u.faces, m.m)

    if life > 28: # eyes: bright, bloodshot, clouded, sunk, and then not there
        m = Mat('eye'); dull = curve(gone, (0, 0), (.3, .25), (.7, .85)); c = m.picture(eyes.tex['col']).outputs[0]; vein = m.ramp(m.noise(420, 6, rough=.8), (.5, (1, 1, 1)), (.62, (.75, .16, .12))); c = m.mix(curve(gone, (0, .05), (.3, .75), (.7, .6)), c, m.mix(1., c, vein, 'MULTIPLY')); m.surface(m.mix(dull, c, (.42, .41, .36)), .05 + .3 * dull)
        e = eyes.v.copy() - [0, 0, curve(gone, (0, 0), (.3, .0015), (.7, .009))]; mid = np.where(e[:, :1] > 0, L, R); shrink = curve(gone, (0, 1), (.4, .97), (.72, .84)); e = mid + (e - mid) * shrink; add('eyes', e, eyes.f, m.m, eyes.uv, eyes.t)
        if life < 40: o = bpy.data.objects['eyes']; o.location.x = 0; me = o.data; keepf = [p.index for p in me.polygons if me.vertices[p.vertices[0]].co.x < 0]; import bmesh; b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[k] for k in range(len(b.faces)) if k not in set(keepf)], context='FACES'); b.to_mesh(me)

    # hair: fitted to the head, let down with the skin, falling out in tufts
    left = curve(gone, (0, 1), (.2, .95), (.5, .45), (.8, .12), (.95, 0)); drop = cKDTree(v); shift = v1 - v
    def hairy(name, p, left, dye=None):
        if left <= 0: return
        a = p.tex['col']; m = Mat(name); t = m.picture(a); k = m.math('SUBTRACT', .28 + .42 * left, m.noise(34, 4, (1, 1, .5))); strand = m.node('TexNoise', {'Vector': m.node('Mapping', {0: m.node('TexCoord').outputs['UV'], 3: (90, 5, 1)}).outputs[0], 'Scale': 1., 'Detail': 3}).outputs[0]; k = m.math('ADD', k, m.math('MULTIPLY', m.math('SUBTRACT', strand, .5), .9)) if left < .99 else k; c = m.node('HueSaturation', {'Color': t.outputs[0], 'Saturation': 1 - .75 * pale, 'Value': 1 + .5 * pale}).outputs[0]; m.surface(c, .6)
        al = t.outputs[1]; m.set(m.b.inputs['Alpha'], al if left >= .99 else m.math('MULTIPLY', al, m.math('GREATER_THAN', k, 0.))); _, j = drop.query(p.v, k=6); add(name, p.v + shift[j].mean(1) * .9, p.f, m.m, p.uv, p.t)
    f.pieces = []; f.hair(os.environ.get('HAIR', 'short02'), '#33251a', 1.2); hairy('hair', f.pieces[0], left); hairy('brows', brows, curve(gone, (0, 1), (.3, .9), (.6, 0))); hairy('lashes', lashes, curve(gone, (0, 1), (.3, .8), (.5, 0)))
    return dict(eye=eye, chin=chin, crown=crown, v=v)


def scarf(chin):
    """The scarf the reflection in the glass wears, wound twice; it hides where the head stops."""
    m = Mat('wool'); knit = m.node('TexWave', {'Vector': m.pos((1, 1, 1)), 'Scale': 70, 'Distortion': 2.5, 'Detail': 3}).outputs[1]; m.surface(m.mix(m.noise(60, 6), (.17, .018, .016), (.055, .008, .01)), .95, m.math('ADD', knit, m.noise(260, 5)), .0025)
    for k, (y, rx, rz, w, h, tilt) in enumerate(((-.078, .098, .098, .034, .040, .10), (-.044, .078, .084, .027, .030, -.13))):
        a = np.linspace(0, 2 * np.pi, 160, endpoint=False); b = np.linspace(0, 2 * np.pi, 40, endpoint=False); A, B = np.meshgrid(a, b, indexing='ij'); fold = 1 + .13 * np.sin(B * 5 + np.sin(A * 3) * 1.5 + k) + .06 * np.sin(A * 9 + B * 2)
        r = np.cos(B) * w * fold; p = np.stack([np.sin(A) * (rx + r), chin + y + np.sin(B) * h * fold + tilt * np.sin(A + k) * .12 + .012 * np.cos(A * 2 + k), .055 + np.cos(A) * (rz + r)], -1).reshape(-1, 3)
        i = np.arange(160 * 40).reshape(160, 40); j, l = np.roll(i, -1, 0), np.roll(i, -1, 1); add(f'scarf{k}', p, np.stack([i, j, np.roll(j, -1, 1), l], -1).reshape(-1, 4), m.m, sub=1)


def photograph(path, at, life):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = SAMPLES; s.cycles.use_denoising = True; s.cycles.transparent_max_bounces = 40; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.film_transparent = True
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .42, .55, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .22
    mid = Vector((0, -at['eye'][2] + .07, at['eye'][1] - .012)); warm = 1 - (1 - life / 100) * .75
    for loc, e, size, c in (((.55, -.75, .5), 11, .35, (1, .8 + .1 * (1 - warm), .55 + .4 * (1 - warm))), ((-.7, -.45, .12), 3.2, .5, (.45, .62, 1)), ((-.35, .6, .5), 9, .3, (.6, .75, 1))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, size, c; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = mid + Vector(loc); o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    c = bpy.data.cameras.new('c'); c.lens = 85; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; t = math.radians(float(os.environ.get('YAW', 16))); o.location = mid + Vector((math.sin(t), -math.cos(t), .03)) * 1.12; o.rotation_euler = (mid - o.location).to_track_quat('-Z', 'Y').to_euler()
    s.render.resolution_x, s.render.resolution_y = SIZE; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    os.makedirs(WORK, exist_ok=True)
    for life in map(int, sys.argv[1:]): at = stage(life); scarf(at['chin']); photograph(os.path.join(WORK, f'face-{life:03d}.png'), at, life); print(life, {k: np.round(x, 3) for k, x in at.items() if k != 'v'}, flush=True)
