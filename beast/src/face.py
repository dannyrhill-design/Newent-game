"""The talking close-up: gives work/face_rigged.blend its face shapes, performs his lines in step with the sound times in voice/, adds an idle loop, and writes out/beast-face.glb.
Clips: one say_... for each file in voice/ (played once; the length is in the file), which start and end on the first frame of the idle, and face_idle (loop, 6 s)."""
import os; os.environ['BEAST_BLEND'] = 'work/face_rigged.blend'
import glob, json, numpy as np, bpy, anim
from anim import BASE, E, axis, up, ease, sin, unit
from mathutils import Matrix
from scipy.interpolate import PchipInterpolator
from sdf import euler, smooth
from shape import *
import parts
anim.FPS = FPS = 30; S = bpy.context.scene; S.render.fps = FPS; rig = anim.rig
CAM = np.array([0, -1.62, 1.90])                                                            # where the eyes look: the player's camera, in metres, facing +Y

# ---------- face shapes: smooth pushes in head space, the same for skin and hair ----------
M0 = np.array([to_world(e) - HEAD_AT for e in np.eye(3)]).T; local = lambda v: np.linalg.solve(M0, (v - HEAD_AT).T).T
R17, P17 = euler(17).astype(float), np.array([0, 0, -.052]); g = lambda x, w: np.exp(-(x / w) ** 2)
def fields(l, jaw, lip=True):
    """Displacements in head space. l: points; jaw: how much each follows the lower jaw."""
    ax, sx = np.abs(l[:, 0]), np.sign(l[:, 0]); x, y, z = l.T; j = (l - P17) @ R17 + P17; o = 0 * x; left = smooth(-.02, .02, x); V = lambda a, b, c: np.stack([a + o, b + o, c + o], 1)
    top = -.040 - .10 * np.clip(-y - .06, 0, 1); U = (1 - jaw) * g(np.maximum(z - top, 0), .026) * smooth(-.035, -.075, y) * smooth(-.300, -.285, y); L = jaw * g(np.minimum(j[:, 2] + .058, 0), .026) * smooth(-.035, -.075, y)
    front = smooth(-.10, -.19, y); side = smooth(.012, .032, ax); C = np.exp(-((ax - .050) ** 2 + (y + .070) ** 2 + (z + .066) ** 2) / .036 ** 2); ck = np.exp(-(((ax - .070) / .034) ** 2 + ((y + .075) / .045) ** 2 + ((z + .005) / .034) ** 2)); disc = smooth(-.235, -.275, y) * (1 - jaw); bridge = np.exp(-((y + .17) / .05) ** 2) * smooth(-.03, .02, z) * (1 - jaw)
    ez = z - EYE[2]; ex = ax - EYE[0]; ed = np.sqrt(ex ** 2 + (y - EYE[1]) ** 2 + ez ** 2); brow = np.exp(-((ex / .036) ** 2 + ((ez - .036) / .022) ** 2)) * smooth(-.02, -.07, y); inner = np.exp(-(((ax - .026) / .022) ** 2 + ((ez - .034) / .026) ** 2)) * smooth(-.02, -.07, y); low = np.exp(-((ex / .032) ** 2 + ((ez + .026) / .017) ** 2)) * smooth(-.04, -.08, y)
    sm = V(sx * .010, .018, .022) * C[:, None] + V(sx * .010, -.006, .013) * ck[:, None] + V(sx * .003, .004, .008) * (U * side * (1 - front))[:, None] + V(sx * .003, .004, .004) * (L * side * (1 - front))[:, None] + V(0, 0, .0045) * low[:, None]
    bu = V(0, .002, .0125) * brow[:, None] + V(0, 0, .006) * inner[:, None]
    return dict(
        smile_L=sm * left[:, None], smile_R=sm * (1 - left)[:, None], brow_up_L=bu * left[:, None], brow_up_R=bu * (1 - left)[:, None],
        brow_down=V(0, -.003, -.007) * brow[:, None] + V(-sx * .004, -.002, -.008) * inner[:, None],
        wide=V(sx * .010, .010, .001) * C[:, None] + V(sx * .004, 0, .004) * (U * side)[:, None] + V(sx * .005, 0, -.003) * (L * side)[:, None],
        round=np.stack([-x * .30, o - .012, o - .007], 1) * (U * smooth(-.30, -.25, y))[:, None] + np.stack([-x * .42, o - .020, o + .009], 1) * L[:, None] + V(-sx * .012, -.020, .002) * C[:, None],
        upper_raise=V(sx * .003, .003, .013) * (U * side)[:, None] + V(0, .002, .005) * bridge[:, None], lower_drop=V(sx * .004, -.004, -.013) * L[:, None],
        lower_up=V(0, .004, .015) * L[:, None], press=V(0, 0, -.011) * U[:, None] + V(0, -.003, .013) * L[:, None] + V(-sx * .002, -.004, 0) * C[:, None],
        squint=V(0, -.001, .0085) * low[:, None] + V(0, -.003, .004) * ck[:, None], flare=V(sx * .006, -.001, .003) * (disc * g(ax - .024, .014))[:, None], snout_up=V(0, .007, .012) * disc[:, None] + V(0, .003, .004) * bridge[:, None], puff=V(sx * .012, -.002, 0) * np.exp(-(((ax - .060) / .03) ** 2 + ((y + .095) / .04) ** 2 + ((z + .035) / .03) ** 2))[:, None])
def coords(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3).astype(float)
def weight(o, n):
    k = o.vertex_groups[n].index if n in o.vertex_groups else -1; return np.array([next((q.weight for q in v.groups if q.group == k), 0.) for v in o.data.vertices])
def shapes(o, disp):
    v = coords(o); o.shape_key_add(name='Basis', from_mix=False)
    for n, d in disp.items():
        d = np.where(np.linalg.norm(d, axis=1, keepdims=True) < .00025, 0, d); k = o.shape_key_add(name=n, from_mix=False); k.data.foreach_set('co', (v + d).astype(np.float32).ravel())
ob = {n: bpy.data.objects['Beast_' + n] for n in ('Head', 'HeadFur', 'ClawsTeethTongue')}
for n in ('Head', 'HeadFur'):
    o = ob[n]; l = local(coords(o)); D = fields(l, weight(o, 'jaw'))
    for d in D.values():                                                                    # skin slides over the eyeballs, never through them
        for s in (1, -1): p = l + d - EYE * (s, 1, 1); r = np.linalg.norm(p, axis=1); near = np.linalg.norm(l - EYE * (s, 1, 1), axis=1) >= EYE_R + .0002; d += p * (np.maximum((EYE_R + .0006) / np.maximum(r, 1e-6) - 1, 0) * near)[:, None]
    shapes(o, {k: d @ M0.T for k, d in D.items()})
o = ob['ClawsTeethTongue']; v = coords(o); isT = weight(o, 'tongue1') + weight(o, 'tongue2') > 0; l = local(v); base = parts.tongue(); T = np.zeros(len(v)); T[:] = np.clip((-.070 - ((l - P17) @ R17 + P17)[:, 1]) / .128, 0, 1)
at = lambda q: np.stack([np.interp(T, np.linspace(0, 1, 16), q[:, k]) for k in range(3)], 1); col = np.empty(len(v) * 4, np.float32); o.data.color_attributes['Color'].data.foreach_get('color', col); col = col.reshape(-1, 4); isT |= (col[:, 0] > col[:, 1] * 1.9) & (np.abs(l[:, 0]) < .03) & (T < .4) & (weight(o, 'jaw') > .5)
shapes(o, {k: ((at(parts.tongue(**a)) - at(base)) * isT[:, None]) @ M0.T for k, a in (('tongue_up', dict(lift=1.)), ('tongue_out', dict(out=1.)))}); print('tongue points', isT.sum(), flush=True)

# ---------- performance ----------
SHUT = float(os.environ.get('SHUT', -17))
# mouth position for each sound; open is the jaw in degrees from shut
VIS = {'s': dict(open=3.5, wide=.5, upper_raise=.45, lower_drop=.45, tongue_up=.35), 'z': dict(open=3.5, wide=.4, upper_raise=.4, lower_drop=.4, tongue_up=.35), 'ɒ': dict(open=19, round=.45), 'l': dict(open=9, tongue_up=1., wide=.15), 'v': dict(open=3, lower_up=1., upper_raise=.55), 'ð': dict(open=6, tongue_out=1., tongue_up=.4, upper_raise=.3), 'ə': dict(open=9, lower_drop=.2),
       'p': dict(open=0, press=1., puff=.8), 'ʌ': dict(open=19, wide=.35, lower_drop=.3), 'e': dict(open=14, wide=.7, upper_raise=.3, lower_drop=.4), 'ɪ': dict(open=8, wide=1., upper_raise=.3), 'n': dict(open=6, tongue_up=1., wide=.3), 'j': dict(open=5, wide=.4, round=.35), 'u': dict(open=8, round=1.3), 'ɑ': dict(open=18, wide=.2), 'ʊ': dict(open=6, round=1.15), 'g': dict(open=5, wide=.2), 'a': dict(open=19, wide=.35, lower_drop=.2), 'ɐ': dict(open=10), 'i': dict(open=5, wide=1., upper_raise=.25), 'ɜ': dict(open=10, round=.4), 'ʃ': dict(open=3.5, round=.75, upper_raise=.45, lower_drop=.45), 'ɹ': dict(open=6, round=.6), 'w': dict(open=4, round=1.25), 'h': dict(open=9), 'ɔ': dict(open=24, round=.55), 't': dict(open=4, tongue_up=1., wide=.4, upper_raise=.25, lower_drop=.3)}
CH = ('open', 'wide', 'round', 'upper_raise', 'lower_drop', 'lower_up', 'press', 'puff', 'tongue_up', 'tongue_out'); REST = dict(open=5.); LEADS = .035      # lips move a touch before the sound
beat = lambda t, c, a=.10, b=.22: float(ease(c - a, c, t) * (1 - ease(c, c + b, t)))           # a stress: quick rise, slower fall
def common(ph):
    """Breathing and sway shared by both clips; ph counts whole breaths."""
    b = sin(ph); return dict(pel=(0, .045, 1.025 + .003 * b), s2=5 + .8 * b, ch=6 + 1.2 * b, ears=[2 * b, -2 * b], chyz=[0, 0], neck=8 + .5 * b, head=[-3 + .6 * b, 2, 9], look=[0, 0], blink=[0, 0], morph=dict(smile_L=.55, smile_R=.42, brow_up_L=.12, brow_up_R=.06, squint=.38, flare=.12 * max(b, 0)), open=5 + .5 * b)
VIS.update({b: VIS[a] for a, b in (('g', 'ɡ'), ('e', 'ɛ'), ('ə', 'ɚ'), ('a', 'æ'), ('ɔ', 'o'), ('p', 'b'), ('p', 'm'), ('v', 'f'), ('t', 'd'), ('g', 'k'), ('g', 'ŋ'), ('ʃ', 'ʧ'), ('ʃ', 'ʤ'), ('ʃ', 'ʒ'), ('ð', 'θ'), ('ə', 'ᵊ'), ('l', 'ɫ'))})
def speech(line, accents, turn=lambda t: 0, go=None, blink=(.26, 2.02, 4.62)):
    """The acting for one line. accents: (kind, sound, which one of them, seconds after it starts); go: number of the sound that gets the big finish."""
    SND = json.load(open(f'voice/{line}.json')); LEN = SND['length']; snd = SND['sounds']; BREATHS = round(LEN / 2.5); GO = snd[go][1] if go else 0; AGAIN = [snd[i + 1][1] for i, q in enumerate(snd[:-1]) if not q[0]]; BLINK = blink; TURN = turn
    keys = [(0., REST), (.30, REST), (.58, dict(open=11, round=.15))]                             # a breath in, then the words
    for i, (s, a) in enumerate(snd[:-1]):
        b = snd[i + 1][1]
        if not s: keys += [(a + .07, dict(open=5, wide=.3))] + ([(b - .30, dict(open=6, wide=.35))] if b - a > .45 else []) + [(b - .07, dict(open=9, wide=.2))]; continue
        mid = a + (b - a) * (.45 if s in 'ɒʌeu' else .5) - LEADS
        if s in 'pbm': keys += [(a - .015, VIS[s]), (b - .02, VIS[s])]
        else: keys.append((mid, VIS[s]))
    e = snd[-1][1]; keys += [(e + .12, dict(open=8, wide=.4)), (e + .45, dict(open=11, wide=.5, upper_raise=.25, lower_drop=.2)), (e + 1.0, dict(open=9, wide=.4, upper_raise=.15)), (LEN - .05, REST), (LEN, REST)]; keys = [q for i, q in enumerate(keys) if i == 0 or q[0] > max(k[0] for k in keys[:i]) + .006]
    MOUTH = {c: PchipInterpolator([k[0] for k in keys], [k[1].get(c, 0.) for k in keys]) for c in CH}
    ACCENT = [a if len(a) == 2 else (a[0], [t for q, t in snd if q == a[1]][a[2]] + a[3]) for a in accents]; END = e
    def talk(u):
        t = u * LEN; P = common(u * BREATHS); m = P['morph']; q = {c: max(0., float(f(t))) for c, f in MOUTH.items()}; P['open'] += q.pop('open') - 5; m.update(q)
        on = ease(.15, .6, t) * (1 - ease(LEN - .75, LEN - .05, t)); st = {k: sum(beat(t, c) for q, c in ACCENT if q == k) for k in ('solve', 'puz', 'save', 'new', 'go')}; grin = ease(END, END + .35, t) * (1 - ease(LEN - .7, LEN - .05, t)); breath = up(t, .52, .16) + sum(.6 * up(t, c - .12, .08) for c in AGAIN); wink = up(t, END + .62, .11)
        talkk = ease(.5, .75, t) * (1 - ease(END, END + .3, t)); sml = .62 * (1 - .55 * q['round']) * (1 - .7 * q['press']); m['smile_L'] += (sml - .55) * talkk + .45 * grin; m['smile_R'] += (sml - .50) * talkk + .50 * grin
        m['brow_up_L'] += .25 * on * talkk + .55 * st['solve'] + .30 * st['puz'] + .75 * st['save'] + .4 * st['new'] + .35 * breath + .30 * grin; m['brow_up_R'] += .15 * on * talkk + .45 * st['solve'] + .5 * st['puz'] + .65 * st['save'] + .4 * st['new'] + .3 * breath + .12 * grin - .3 * wink
        m['squint'] += .45 * grin + .25 * st['puz'] + .2 * st['new'] + .45 * wink; m['flare'] += .9 * breath + .3 * st['save']; m['snout_up'] = .25 * q['upper_raise'] + .35 * grin + .35 * st['save'] + .3 * st['solve']; m['brow_down'] = .25 * up(t, 1.75, .15)
        h = P['head']; h[0] += -4 * breath + 5.0 * st['solve'] - 2.5 * st['puz'] + 5.5 * st['save'] + 3.0 * st['new'] - 3.5 * grin - 1.5 * talkk + 2.0 * wink; h[1] += on * (4.5 * np.sin((t - .5) * 2.3)) + 6 * grin; h[2] += on * (-7 * ease(.6, 1.4, t) + 12 * ease(1.95, 2.45, t) + TURN(t) - 6 * ease(END, END + .5, t)) + 1.3 * np.sin(t * 5.1) * talkk
        P['chyz'] = [1.5 * on * np.sin((t - .5) * 2.0), 2.5 * on * np.sin((t - .9) * 1.9)]; P['s2'] -= 1.2 * breath - 1.0 * st['save']; P['neck'] += 2.5 * st['solve'] + 3 * st['save'] - 2 * breath; er = -9 * breath - 8 * st['solve'] - 11 * st['save'] - 8 * grin; P['ears'] = [P['ears'][0] + er - 5 * st['puz'], P['ears'][1] + er * .8 - 7 * up(t, END + .3, .07)]
        bl = sum(up(t, c, .055) for c in BLINK); go = float(ease(GO - .30, GO - .06, t) * (1 - ease(GO, GO + .10, t))) if GO else 0; big = float(ease(GO - .02, GO + .10, t) * (1 - ease(GO + .45, GO + .95, t))) if GO else 0      # winds up, then throws the last word at you
        h[0] += -8 * go + 5 * big; P['neck'] += -3 * go + 6 * big; P['s2'] += -1.5 * go + 3 * big; m['brow_up_L'] += .3 * go + .8 * big; m['brow_up_R'] += .3 * go + .8 * big; m['squint'] -= .25 * big; m['flare'] += .8 * go + .5 * big; m['snout_up'] += .4 * big; P['ears'] = [x + 6 * go - 16 * big for x in P['ears']]; P['blink'] = [bl, min(1, bl + wink)]; P['look'] = [.8 * np.sin(t * 7.3) * on * .5, 1.1 * np.sign(np.sin(t * 4.1)) * .35 * on]; return P
    return LEN, talk
def rest(u):
    t = u * 6; P = common(u * 2); m = P['morph']; b = up(t, 1.4, .06) + up(t, 4.1, .06) + up(t, 4.42, .055); P['blink'] = [b, b]; d = lambda c, w: up(t, c, w) * float(smooth(0, .3, t) * smooth(6, 5.7, t))
    m['brow_up_L'] += .45 * d(2.6, .4); m['brow_up_R'] += .2 * d(2.7, .4); m['flare'] += .8 * d(3.4, .12) + .7 * d(3.75, .12); m['snout_up'] = .55 * d(3.4, .13) + .5 * d(3.75, .13); m['smile_L'] += .25 * d(2.8, .7); m['smile_R'] += .15 * d(5.0, .4); P['open'] += 2 * d(2.8, .8); h = P['head']; h[0] += 1.4 * (sin(u, .1) - sin(0, .1)) - 2 * d(3.5, .3); h[1] += 3 * sin(u) - 4 * d(2.8, .6); h[2] += 4 * sin(u); P['ears'][0] += -10 * d(1.9, .07); P['ears'][1] += -11 * d(4.8, .07) - 6 * d(5.0, .06); P['look'] = [.5 * d(2, .3), 1.2 * d(5., .3)]; return P
old = anim.solve; FACE = []
def solve(P):
    D, X = old(dict(pel=P['pel'], s2=P['s2'], ch=P['ch'], chyz=P['chyz'], neck=P['neck'], head=tuple(P['head']), jaw=SHUT + P['open'], ear=tuple(P['ears']), arm=[dict(p=(.49, 0, .915), curl=16), dict(p=(-.50, .02, .91), curl=20)])); hd = D['head']
    p = X + D['pelvis'] @ (anim.HEADS['spine1'] - anim.HEADS['pelvis'])
    for a, b in (('spine1', 'spine2'), ('spine2', 'chest'), ('chest', 'neck'), ('neck', 'head')): p = p + D[a] @ (anim.HEADS[b] - anim.HEADS[a])
    for i, q in enumerate(('.L', '.R')):
        d = hd.T @ (CAM - (p + hd @ (anim.HEADS['eye' + q] - anim.HEADS['head']))); yaw = np.degrees(np.arctan2(d[0], -d[1])) + P['look'][1]; pit = np.degrees(np.arctan2(-d[2], np.hypot(d[0], d[1]))) + P['look'][0]; D['eye' + q] = hd @ E(0, 0, yaw) @ E(pit); D['lid' + q] = hd @ E(50 * min(P['blink'][i], 1) + pit * .5 + 7 + 6 * P['morph'].get('squint', 0) - 8 * P['morph']['brow_up' + q.replace('.', '_')])
    FACE.append(P['morph']); return D, X
anim.solve = solve; objs = list(ob.values())
def perform(name, dur, fn, loop):
    FACE.clear(); n = round(dur * FPS); anim.clip(name, dur, fn, n, loop)
    for o in objs:
        K = o.data.shape_keys; K.animation_data_create(); act = bpy.data.actions.new(name + '_' + o.name); act.use_fake_user = True; K.animation_data.action = act
        for kb in K.key_blocks[1:]:
            y = np.clip([m.get(kb.name, 0.) for m in FACE], 0, 1.35); kb.slider_max = 2; kb.value = 0; kb.keyframe_insert('value', frame=0); fc = next(f for f in act.layers[0].strips[0].channelbags[0].fcurves if f'"{kb.name}"' in f.data_path); fc.keyframe_points.clear(); fc.keyframe_points.add(n + 1); fc.keyframe_points.foreach_set('co', np.stack([np.arange(n + 1), y], 1).ravel().astype(np.float32)); fc.update()
            for q in fc.keyframe_points: q.interpolation = 'LINEAR'
        slot = act.slots[0]; K.animation_data.action = None; tr = K.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act); st.action_slot = slot; tr.mute = True
COMMON = [('solve', 'ɒ', 0, .06), ('puz', 'ʌ', 0, .05), ('save', 'e', 0, .06), ('new', 'u', 0, .04)]
SAY = [('say_open', *speech('puzzles-are-open', COMMON + [('puz', 'ʌ', 1, .05), ('save', 'ʊ', 0, -.03)], lambda t: -11 * ease(3.45, 3.95, t) + 5 * ease(5.0, 5.5, t), -3, (.26, 2.02, 3.45, 5.12, 7.4)))]
for path in sorted(glob.glob('voice/*-[12].json')) + ['voice/done.json']:                   # the hints: nods on stressed words, a blink and a new angle for each sentence
    line = os.path.basename(path)[:-5]; q = json.load(open(path)); beats = []
    for t in q['stress']:
        if not beats or t - beats[-1][1] > .46: beats.append((('solve', 'puz', 'save', 'new')[len(beats) % 4], t))
    begins = [w[0] for w in q['words']][1:]; way = 1 if len(line) % 2 else -1; SAY.append(('say_' + line.replace('-', '_'), *speech(line, beats, lambda t, begins=begins, way=way: sum(way * (-1) ** i * 7 * ease(b - .35, b + .25, t) for i, b in enumerate(begins)), None, (.26, *[b - .16 for b in begins], q['length'] - .4))))
for name, dur, fn in SAY: perform(name, dur, fn, False)
perform('face_idle', 6., rest, True)
c = rest(0); gap = lambda p, q: max(abs(x - y) for k in ('head', 'chyz', 'ears', 'blink') for x, y in zip(p[k], q[k])); mg = lambda p, q: max(abs(p['morph'].get(k, 0) - q['morph'].get(k, 0)) for k in {*p['morph'], *q['morph']}); [print('join', n, k, gap(f(k), c), mg(f(k), c), flush=True) for n, _, f in SAY for k in (0, 1)]
rig.animation_data.action = None; bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('work/face_animated.blend'), compress=True)
for x in [rig] + [o.data.shape_keys for o in objs]:
    for t in x.animation_data.nla_tracks: t.mute = False
for p in rig.pose.bones: p.matrix_basis = Matrix.Identity(4)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('out/beast-face.glb'), export_format='GLB', export_image_format='WEBP', export_image_quality=82, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_skins=True, export_influence_nb=4, export_def_bones=False, export_vertex_color='MATERIAL', export_rest_position_armature=True, export_morph=True, export_morph_normal=True, export_try_sparse_sk=True)
print('MB', os.path.getsize('out/beast-face.glb') / 1e6)
