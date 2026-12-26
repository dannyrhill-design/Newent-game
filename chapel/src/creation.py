"""The two hands that nearly meet: the Creation of Adam, posed with the CC0 MakeHuman bodies in people/ and drawn in Blender.
Only a study for pictures.py to paint over: writes work/creation.png (with the empty parts left clear)."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'people', 'src'))
from common import *
import figure, look, bpy
import rig as rg
from rig import IX
WORK = os.path.join(HERE, '..', 'work'); os.makedirs(WORK, exist_ok=True)
def adam():
    f = figure.Figure('adam', 1.8, 1.0, gender=1, age=.5, muscle=.88, weight=.5, prop=.9, mods={'torso/torso-vshape': .5})
    f.skin('skin_young_caucasian_male.jpg', eye='brown', brow='#4a2c18', seed=3); f.hair('short02', '#5a3318')
    shell(f, 'cloth', lambda q: (q[:, 1] > -2.6) & (q[:, 1] < 1.0) & (X(q) < 1.75), fab('linen', '#3f9a86', seed=4), .035, 4, 3., .03)
    return f, dict(hips=(0, .24, 0), hipr=(-8, 18, 50), spine=(18, 4, -26), neck=(6, 38, -16), head=(2, 26, -14), look=(0, 14),
        handR=dict(at=(-.86, .17, .12), dir=(-1, -.12, .35), palm=(0, -1, .1), grip='rest', elbow=(-.4, -1, -.3), grab=False),
        handL=dict(at=(.84, 1.02, .16), dir=(1, -.10, .06), palm=(.10, -1, .15), grip=(6, 26, 32, 36, 8), elbow=(-.1, -1, .2), grab=False),
        footR=dict(at=(1.02, .0, .30), yaw=55, pitch=-38, knee=(.1, 1, .7)), footL=dict(at=(.42, .02, -.06), yaw=72, pitch=8, knee=(.35, 1, .1)), shrugL=16, shrugR=12)
def god():
    f = figure.Figure('god', 1.86, 1.02, gender=1, age=.8, muscle=.85, weight=.6, prop=.8)
    f.skin('skin_old_caucasian_male.jpg', eye='ice', brow='#c8c4bc', brows='eyebrow009', seed=5)
    g = '#d9d6d0'; beard(f, g, 900, .17, 5, .024, thin=1.6, wave=.8, tashlen=.07); locks(f, 'back', lambda q: scalp(q, 7.9), paint.dye(paint.strands(thin=1.5, seed=7, wave=.8), g, 1.15), 700, .13, .026, lambda p: (p[0] * .3 + .5, .25, -1), .12, 0, 6, 9, morph=False)
    shell(f, 'tunic', lambda q: (q[:, 1] > -5.2) & (q[:, 1] < 5.35) & (X(q) < 2.35), fab('linen', '#c98fa8', seed=2), .05, 5, 3., .045)
    return f, dict(hips=(2.62, 1.18, -.05), hipr=(-4, -14, 66), spine=(6, -10, 4), neck=(-14, -34, -10), head=(-14, -26, -22), look=(0, -12),
        handR=dict(at=(1.215, 1.12, .16), dir=(-1, -.03, .04), palm=(-.05, -1, .25), grip=(1, 44, 56, 62, 22), elbow=(.1, -1, .1), grab=False),
        handL=dict(at=(2.72, 1.92, -.34), dir=(1, .10, -.2), palm=(0, -1, .1), grip='rest', elbow=(-.2, 1, -.3), grab=False),
        footR=dict(at=(3.62, .72, .14), yaw=80, pitch=60, knee=(-.3, -.5, 1)), footL=dict(at=(3.74, .98, -.12), yaw=80, pitch=60, knee=(-.3, -.6, 1)), shrugR=14, shrugL=10)
look.reset(); s = bpy.context.scene; s.render.film_transparent = True; s.cycles.samples = 32
for l in [o for o in s.objects if o.type == 'LIGHT']: bpy.data.objects.remove(l)
k = bpy.data.lights.new('k', 'SUN'); k.energy = 3.4; k.angle = .12; k.color = (1, .95, .86); o = bpy.data.objects.new('k', k); s.collection.objects.link(o); o.rotation_euler = (.75, -.5, 0)
AWAY = np.array([-.625, -.215, -.02]) # God is posed on his own, then flown in until the fingers all but touch
TONE = dict(skin=(.80, .56, .40), cloth=(.10, .42, .34), tunic=(.78, .40, .50), hair=(.24, .12, .05), white=(.80, .78, .74))
for name, make in (('adam', adam), ('god', god)):
    f, P = make(); f.rig.tw = {}; R, H = f.rig.solve(P); H = H + (AWAY if name == 'god' else 0); f.pieces = f.bodypiece() + f.pieces
    for p in f.pieces:
        q = rg.skin(p.v, p.W, f.rig, R, H)[0]; hair = p.group == 'hair' or p.name in ('beard', 'tash') or p.group == 'face'; key = 'cloth' if p.name == 'cloth' else 'tunic' if p.name == 'tunic' else ('white' if name == 'god' else 'hair') if hair else 'skin'
        if p.name in ('cloth', 'tunic'): x = q; q = q + np.stack([0 * x[:, 0], .006 * np.sin(x[:, 0] * 46 + 5 * np.sin(x[:, 1] * 7)), .012 * np.sin(x[:, 0] * 12 + x[:, 1] * 52 + 3 * np.sin(x[:, 1] * 9))], 1)
        u, inv = np.unique(np.round(q, 5), axis=0, return_inverse=True); F = inv.ravel()[p.f]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        img = p.tex['col'] if hair and p.tex['col'].shape[-1] == 4 else None
        if img is not None:
            from PIL import Image; path = f'{WORK}/{name}-{p.name}.png'; Image.fromarray(img).save(path); look.mesh(f'{name}-{p.name}', q, p.f, p.t, p.uv, look.mat(p.name, path, alpha=True))
        else: look.mesh(f'{name}-{p.name}', u, F, m=look.mat(p.name, color=(*TONE[key], 1)))
# the great cloak he flies in, a hollow shell of folds behind him
a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 160), np.linspace(.02, 1, 60)); r = 1 + .05 * np.sin(a * 7) + .03 * np.sin(a * 13 + 1); fold = .05 * np.sin(a * 16 + 7 * b) * b + .03 * np.sin(a * 9 - 5 * b)
x = 2.72 + AWAY[0] + 1.12 * b * r * np.cos(a) - .10 * np.sin(a * 2) * b; y = 1.30 + AWAY[1] + .80 * b * r * np.sin(a) + .06 * np.cos(a * 3) * b; z = -.62 + .52 * b ** 3 + fold
v = np.stack([x, y, z], -1).reshape(-1, 3); F = [(j * 160 + i, j * 160 + i + 1, (j + 1) * 160 + i + 1, (j + 1) * 160 + i) for j in range(59) for i in range(159)]; look.mesh('mantle', v, F, m=look.mat('mantle', color=(.62, .07, .09, 1)))
# and the green bank that Adam lies on
u, w = np.meshgrid(np.linspace(-3.2, 1.45, 90), np.linspace(-.9, .75, 40)); h = .06 * np.sin(u * 3.1) + .0 + .5 * np.clip(-u - .35, 0, 1.3) ** 1.2 * np.clip(.35 - w, 0, 1) - 1.6 * np.clip(u - 1.0, 0, 1) ** 1.5 - .5 * np.clip(w - .3, 0, 1)
v = np.stack([u, h, w], -1).reshape(-1, 3); F = [(j * 90 + i, j * 90 + i + 1, (j + 1) * 90 + i + 1, (j + 1) * 90 + i) for j in range(39) for i in range(89)]; look.mesh('bank', v, F, m=look.mat('bank', color=(.16, .34, .12, 1)))
size = (int(os.environ.get('W', 1000)), int(os.environ.get('W', 1000)) * 200 // 640); s.render.image_settings.file_format = 'PNG'
from mathutils import Vector
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 6.77; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = (.98, -8, 1.40); o.rotation_euler = (Vector((.98, 0, .86)) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()
s.render.resolution_x, s.render.resolution_y = size; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'; s.render.filepath = f'{WORK}/creation.png'; bpy.ops.render.render(write_still=True)
