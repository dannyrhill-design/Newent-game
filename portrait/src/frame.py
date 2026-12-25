"""The frame round the portrait: tarnished gilt, beaded, with an onion on top. Renders work/frame.png."""
import math, os, sys
import bpy, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from face import Mat, WORK, add
from mathutils import Vector
A, B = .80, 1.0  # half the width and height of the opening, on a picture 1.92 wide and 2.72 tall
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
m = Mat('gilt'); g = m.noise(7, 8); soot = m.node('AmbientOcclusion', {'Distance': .07}, samples=8).outputs['AO']
gold = m.ramp(g, (.36, (.10, .055, .02)), (.5, (.42, .25, .08)), (.66, (.72, .48, .19))); m.surface(m.mix(1., gold, m.ramp(soot, (.45, (.05, .035, .025)), (.9, (1, 1, 1))), 'MULTIPLY'), m.ramp(g, (.35, (.75,) * 3), (.65, (.33,) * 3)), m.noise(26, 8), .012); m.b.inputs['Metallic'].default_value = .85
def ring(name, prof, n=360, ripple=None):
    """prof: (distance out from the opening, height toward the viewer) round the ellipse."""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); c = np.stack([np.sin(a) * A, np.cos(a) * B], 1); o = np.stack([np.sin(a) * B, np.cos(a) * A], 1); o /= np.linalg.norm(o, axis=1, keepdims=True); p = np.array(prof)
    h = np.repeat(p[None, :, 1], n, 0) + (ripple(a)[:, None] * np.sin(np.linspace(0, np.pi, len(p)))[None] if ripple else 0); v = np.concatenate([c[:, None] + o[:, None] * p[None, :, :1], h[..., None]], 2)
    i = np.arange(n * len(p)).reshape(n, -1); j = np.roll(i, -1, 0); add(name, v.reshape(-1, 3), np.stack([i[:, :-1], i[:, 1:], j[:, 1:], j[:, :-1]], -1).reshape(-1, 4), m.m); return c, o, a
t = np.linspace(0, np.pi, 14); arc = lambda x, r, h, z=0.: [(x - math.cos(q) * r, z + math.sin(q) * h) for q in t]
c, o, a = ring('lip', arc(.012, .018, .03, .02)); ring('cove', arc(.09, .055, .10), 720, lambda a: .022 * np.sin(a * 60)); ring('edge', arc(.155, .016, .05, .02)); ring('back', [(0, 0), (.16, 0)])
import trimesh
ball = trimesh.creation.icosphere(2)
s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
for q in np.linspace(0, s_[-1], 84, endpoint=False): k = int(np.searchsorted(s_, q)); p = c[k] + o[k] * .036; add('bead', ball.vertices * .017 + [*p, .035], ball.faces, m.m)
def onion(x, y, r, turn=0.):
    q = np.linspace(0, 1, 30); w = np.interp(q, [0, .06, .2, .4, .6, .78, .9, 1], [.05, .4, .9, 1., .78, .32, .14, .10]) * r; h = q * 2.3 * r - r * .7; b = np.linspace(0, 2 * np.pi, 72, endpoint=False); R = w[:, None] * (1 + .05 * np.cos(b * 9)[None])
    v = np.stack([np.sin(b)[None] * R, np.repeat(h[:, None], 72, 1), np.cos(b)[None] * R * .8], -1).reshape(-1, 3)
    parts = [(v, np.array([(i * 72 + j, i * 72 + (j + 1) % 72, (i + 1) * 72 + (j + 1) % 72, (i + 1) * 72 + j) for i in range(29) for j in range(72)]))]
    for k, lean in enumerate((-.75, -.3, .25, .7)): # leaves curling away from the top
        u = np.linspace(0, 1, 14); cx = np.sin(lean * 1.5 * u) * u * r * 1.5; cy = r * 1.45 + u * r * (1.25 - abs(lean) * .7); wd = r * .15 * (1 - u) ** .6 + .002; b = np.linspace(0, 2 * np.pi, 10, endpoint=False)
        v = np.stack([cx[:, None] + np.cos(b)[None] * wd[:, None], np.repeat(cy[:, None], 10, 1), np.sin(b)[None] * wd[:, None] * .7 + .02 * k], -1).reshape(-1, 3); parts.append((v, np.array([(i * 10 + j, i * 10 + (j + 1) % 10, (i + 1) * 10 + (j + 1) % 10, (i + 1) * 10 + j) for i in range(13) for j in range(10)])))
    for v, f in parts: w = v.copy(); w[:, 0], w[:, 1] = v[:, 0] * math.cos(turn) + v[:, 1] * math.sin(turn), v[:, 1] * math.cos(turn) - v[:, 0] * math.sin(turn); add('onion', w + [x, y, .1], f, m.m)
onion(0, B + .10, .12)
for sg in (-1, 1): # scrolls either side of it, and at the foot
    for y0, d, k in ((B + .12, 1, 1.), (-B - .13, -1, 1.25)):
        q = np.linspace(0, 1, 60); th = q * 7.2; rr = .115 * k * (1 - q * .82); x = sg * (.13 + .06 * (k > 1) * 0 + .10 * k - np.cos(th) * rr); y = y0 - .012 * d + d * (np.sin(th) * rr * .62 - .02); b = np.linspace(0, 2 * np.pi, 12, endpoint=False); w = .026 * (1 - q * .55)
        T = np.gradient(np.stack([x, y], 1), axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([-T[:, 1], T[:, 0]], 1); v = np.stack([x[:, None] + N[:, :1] * np.cos(b) * w[:, None], y[:, None] + N[:, 1:] * np.cos(b) * w[:, None], .07 + np.sin(b)[None] * w[:, None]], -1).reshape(-1, 3)
        add('scroll', v, np.array([(i * 12 + j, i * 12 + (j + 1) % 12, (i + 1) * 12 + (j + 1) % 12, (i + 1) * 12 + j) for i in range(59) for j in range(12)]), m.m)
add('boss', ball.vertices * [.085, .07, .05] + [0, -B - .11, .07], ball.faces, m.m)
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .48, .6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
for loc, e, size, c_ in (((2.2, -3, 2.6), 260, 1.2, (1, .84, .62)), ((-2.8, -2, .6), 60, 1.5, (.5, .68, 1))):
    l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, size, c_; q = bpy.data.objects.new('l', l); s.collection.objects.link(q); q.location = loc; q.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.72; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = (0, -5, .07); o.rotation_euler = (math.pi / 2, 0, 0)
s.render.engine = 'CYCLES'; s.cycles.samples = int(os.environ.get('SAMPLES', 96)); s.cycles.use_denoising = True; s.render.film_transparent = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
s.render.resolution_x, s.render.resolution_y = 384, 544; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = os.path.abspath(os.path.join(WORK, 'frame.png')); bpy.ops.render.render(write_still=True)
