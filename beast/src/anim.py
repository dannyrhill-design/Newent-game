"""Poses and animations. Everything faces -Y and stays on the spot; the game moves the 'root' object. Adds clips to work/beast_rigged.blend."""
import bpy, os, numpy as np
from mathutils import Matrix
from rigdef import *
from sdf import euler as _e, smooth
FPS = 30; E = lambda x=0, y=0, z=0: _e(x, y, z).astype(float); BN = bones(); HEADS = {n: b[0] for n, b in BN.items()}; MIR = np.diag([-1., 1, 1])
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(os.environ.get('BEAST_BLEND', 'work/beast_rigged.blend'))); rig = bpy.data.objects['BeastRig']; bpy.context.scene.render.fps = FPS

def axis(a, deg): a = unit(a); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def fr(d, n): d = unit(d); n = unit(np.asarray(n, float) - d * (np.asarray(n) @ d)); return np.stack([d, n, np.cross(d, n)], 1)
def two_bone(P, T, a, b, c, pole):
    """Rotations taking rest limb a-b-c so its root is at P and its end reaches T, bending towards pole."""
    l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b); d = T - P; L = np.clip(np.linalg.norm(d), .15, (l1 + l2) * .995); d = unit(d); pole = unit(pole - d * (pole @ d)); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); m = P + d * x + pole * np.sqrt(max(l1 * l1 - x * x, 0)); T = P + d * L
    rd = unit(c - a); rp = (b - a) - rd * ((b - a) @ rd); rn, n = np.cross(rd, rp), np.cross(d, pole); return fr(m - P, n) @ fr(b - a, rn).T, fr(T - m, n) @ fr(c - b, rn).T
CURL = unit(np.cross(HF, HN)); HD, FD = hand_digits(), foot_digits(); PALM = .078
def flat_curl(k):
    """How far to bend a digit so its claw tip just meets the ground when the palm is planted."""
    p = HD[k]; w = J['wrist']; ax = CURL if k != 'rear' else -CURL; return min(range(-70, 71), key=lambda a: abs((p[0] - w + axis(ax, a) @ (p[4] - p[0])) @ HN - PALM))
FLAT = {k: flat_curl(k) for k in HD}
def wing_target(span, trail): x = unit(np.array(span)); u = -np.array(trail, float); u = unit(u - x * (u @ x)); return np.stack([x, u, np.cross(x, u)], 1)
FOLDS = [(wing_target((.12, .07, -.99), (-.93, a, 0)) @ FORE.T, wing_target((.04, .05, -.99), (-.93, a - .08, 0)) @ HIND.T) for a in (.24, .40)]     # one wing laps over the other, like a moth at rest
def slerp(A, B, t): return np.array(Matrix(A.tolist()).to_quaternion().slerp(Matrix(B.tolist()).to_quaternion(), t).to_matrix())

BASE = dict(pel=(0, .045, 1.03), pr=(0, 0, 0), s1=2, s2=5, ch=6, chyz=(0, 0), neck=12, neckyz=(0, 0), head=(8, 0, 0), jaw=-9, look=(0, 0), blink=0, ear=(0, 0), tongue=(0, 0), wing=0., flap=0., wbend=6,
            foot=[dict(p=(.20, .03, 0), a=0, yaw=8, curl=0), dict(p=(-.20, .06, 0), a=0, yaw=-8, curl=0)],
            arm=[dict(p=(.50, .02, .93), curl=18, pole=(.5, 1, .1))] * 2)
def side_mirror(a): return np.asarray(a, float) * (-1, 1, 1)
def solve(q):
    q = {**BASE, **q}; D = {'root': np.eye(3)}; X = {}
    D['pelvis'] = E(*q['pr']); y, z = q['chyz']; b = q['pr'][0]
    D['spine1'] = E(b + q['s1'], q['pr'][1] * .6 + y * .3, q['pr'][2] * .6 + z * .3); D['spine2'] = E(b + q['s1'] + q['s2'], q['pr'][1] * .2 + y * .7, q['pr'][2] * .2 + z * .7); D['chest'] = E(b + q['s1'] + q['s2'] + q['ch'], y, z)
    hd = q['head']; D['neck'] = E(q['neck'], hd[1] * .4, hd[2] * .5 + z * .3); D['head'] = E(*hd); D['jaw'] = D['head'] @ E(q['jaw']); D['tongue1'] = D['jaw'] @ E(q['tongue'][0], q['tongue'][1]); D['tongue2'] = D['tongue1'] @ E(q['tongue'][0] * 1.4, q['tongue'][1] * 1.4)
    X['pelvis'] = np.array(q['pel'], float)
    def at(n): p = BN[n][2]; return X['pelvis'] if n == 'pelvis' else at(p) + D[p] @ (HEADS[n] - HEADS[p])
    for i, S in enumerate(('.L', '.R')):
        m = np.eye(3) if i == 0 else MIR; loc = lambda R: m @ R @ m; put = lambda n, R: D.__setitem__(n + S, loc(R))      # work left-handed, mirror for the right
        ch, pe, hdD = loc(D['chest']), loc(D['pelvis']), loc(D['head']); a = {**BASE['arm'][0], **q['arm'][i]}; g = {**BASE['foot'][i], **q['foot'][i]}
        shrug = a.get('shrug', 0); clav = ch @ E(0, -shrug, a.get('reach', 0) * -1); put('clavicle', clav); sh = m @ at('clavicle' + S) + clav @ (J['shoulder'] - J['clav']); T = m @ np.array(a['p'], float) if i else np.array(a['p'], float)
        if a.get('plant'):
            pitch = a.get('lift', 0); yaw = a.get('yaw', -6); c = {k: FLAT[k] * (1 - min(abs(pitch) / 60, 1)) + a.get('grip', 0) for k in FLAT}; f = E(0, 0, yaw) @ E(pitch) @ np.array([0, -1., 0]); n = E(0, 0, yaw) @ E(pitch) @ np.array([0, 0, -1.]); H = fr(f, n) @ fr(HF, HN).T
            tips = [(H @ (p[0] - J['wrist'] + axis(CURL if k != 'rear' else -CURL, c[k]) @ (p[m] - p[0])))[2] - r for k, p in HD.items() for m, r in ((1, .021), (2, .018), (4, 0))]; T[2] = max(T[2] + PALM + .002, .002 - min(tips))      # claws never go through the ground
            U, F = two_bone(sh, T, J['shoulder'], J['elbow'], J['wrist'], unit(a.get('pole', (.35, 1, .1))))
        else:
            U, F = two_bone(sh, T, J['shoulder'], J['elbow'], J['wrist'], unit(a['pole'])); H = F @ axis(HF, a.get('roll', 0)) @ axis(CURL, a.get('bend', 8)); k = a.get('greet', 0)
            if k: H = slerp(H, fr(a['fingers'], a['palm']) @ fr(HF, HN).T, k)      # hand held up, palm to the person
            c = {k: a['curl'] * (1 if k != 'rear' else -.6) for k in FLAT}
        if a.get('plant') and not a.get('lift'): HMISS.append(np.linalg.norm(sh + U @ (J['elbow'] - J['shoulder']) + F @ (J['wrist'] - J['elbow']) - T))
        d = F @ HF; R = H @ F.T; tw = np.degrees(2 * np.arctan2(np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) @ d, 1 + np.trace(R))); F = axis(d, tw * .5) @ F; put('upperarm', U); put('forearm', F); put('hand', H)
        for k in FLAT: A = H @ axis(CURL if k != 'rear' else -CURL, c[k]); put(f'claw_{k}1', A); put(f'claw_{k}2', A @ axis(CURL if k != 'rear' else -CURL, a.get('curl2', c[k] * .4 if not a.get('plant') else 0)))
        hip = m @ at('thigh' + S); ball = (m @ np.array(g['p'], float)) + (0, 0, J['ball'][2]); yaw = g['yaw'] if i == 0 else -g['yaw']; Fo = E(0, 0, yaw) @ E(g['a']); toe = lambda k, m: (lambda c, p: E(0, 0, yaw) @ E(c) @ (p[1] - p[0] + E(c * .6) @ (m - p[1])))(g['curl'] * (1 if k != 'rear' else -1), FD[k]); ball[2] = max(ball[2], .001 - min((Fo @ (p[0] - J['ball']) + toe(k, p[m]))[2] - r for k, p in FD.items() for m, r in ((1, .024), (2, .0205), (4, 0)))); hock = ball + Fo @ (J['hock'] - J['ball']); Th, Sh = two_bone(hip, hock, J['hip'], J['knee'], J['hock'], unit(np.array([.22 + g.get('out', 0), -1, .0])))
        put('thigh', Th); put('shin', Sh); put('foot', Fo); real = hip + Th @ (J['knee'] - J['hip']) + Sh @ (J['hock'] - J['knee']); SHORT.append(np.linalg.norm(real - hock))
        for k in ('inner', 'outer', 'rear'): t = E(0, 0, yaw) @ E(g['curl'] * (1 if k != 'rear' else -1)); put(f'toe_{k}1', t); put(f'toe_{k}2', t @ E(g['curl'] * .6 * (1 if k != 'rear' else -1)))
        put('eye', hdD @ E(q['look'][0], 0, q['look'][1] * (1 if i == 0 else -1))); put('lid', hdD @ E(48 * q['blink'] + q['look'][0] * .5)); er = q['ear'][i]; put('ear', hdD @ axis((-.45, -.75, 0), er))
        w = q['wing']; fl = q['flap']; O = E(0, 0, -9) @ axis((0, 1, 0), -fl); bend = -q['wbend'] * (1 - w)
        W1 = ch @ slerp(FOLDS[i][0], O, w); put('wing1', W1); W2 = W1 @ axis(FORE[:, 1], bend + fl * .25 * w); put('wing2', W2); put('wing3', W2 @ axis(FORE[:, 1], bend + fl * .4 * w)); put('hindwing', ch @ slerp(FOLDS[i][1], E(0, 0, -9) @ axis((0, 1, 0), -fl * .8), w))
    if q.get('spin'): D = {n: E(0, 0, q['spin']) @ R for n, R in D.items()}      # turned about on the spot, all of him
    return D, X['pelvis']
SHORT, HMISS = [], []; REST = {b.name: np.array(b.matrix_local.to_3x3()) for b in rig.data.bones}; ORDER = [b.name for b in rig.data.bones]

def clip(name, dur, fn, keys, loop=True):
    act = bpy.data.actions.new(name); act.use_fake_user = True; rig.animation_data_create(); rig.animation_data.action = act; last = {}
    for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
    SHORT.clear(); HMISS.clear()
    for i in range(keys + 1):
        t = i / keys; D, pel = solve(fn(0 if loop and i == keys else t)); fnum = t * dur * FPS
        for n in ORDER:
            p = BN[n][2]; R = D[n] if p is None else D[p].T @ D[n]; qn = Matrix((REST[n].T @ R @ REST[n]).tolist()).to_quaternion()
            if n in last and qn.dot(last[n]) < 0: qn.negate()
            last[n] = qn; pb = rig.pose.bones[n]; pb.rotation_quaternion = qn; pb.keyframe_insert('rotation_quaternion', frame=fnum, group=n)
            if n == 'pelvis': pb.location = (REST[n].T @ (pel - HEADS[n])).tolist(); pb.keyframe_insert('location', frame=fnum, group=n)
    for fc in act.layers[0].strips[0].channelbags[0].fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    act['loop'] = loop; tr = rig.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act); tr.mute = True; print(f'{name}: {dur}s, worst foot miss {max(SHORT) * 1000:.0f} mm, planted hand miss {max(HMISS or [0]) * 1000:.0f} mm', flush=True)

TAU = 2 * np.pi; sin = lambda t, p=0.: float(np.sin(TAU * (t + p))); ease = lambda a, b, t: float(smooth(a, b, t)); up = lambda t, c, w: float(np.exp(-((t - c) / w) ** 2))
def lerp(a, b, t):
    if isinstance(a, dict): return {k: lerp(a.get(k, b.get(k)), b.get(k, a.get(k)), t) for k in {*a, *b}}
    if isinstance(a, (list, tuple)): return [lerp(x, y, t) for x, y in zip(a, b)]
    if isinstance(a, bool): return b if t > .5 else a
    return a + (b - a) * t

def flutter(ph, wide=.13, mid=.44, beat=5):
    """Gentle opening and closing of the wings; ph counts beats. Every upright movement starts and ends at a whole beat."""
    return dict(wing=mid + wide * sin(ph), flap=beat * sin(ph, -.12) + beat * sin(0, .12))
def idle_stand(t):
    b = sin(t * 2); return dict(**flutter(3 * t), pel=(.012 * sin(t), .045, 1.025 + .004 * b), pr=(1, 1.2 * sin(t), 0), s2=5 + .7 * b, ch=6 + 1.0 * b, neck=13, head=(9 + 2 * sin(t, .1), 7 * up(t, .62, .1) - 3, 10 * sin(t, .05)), jaw=-9 + 2.5 * b, look=(3 * sin(t, .3), 12 * sin(t, .15)), blink=up(t, .33, .025) + up(t, .80, .025), ear=(6 * sin(t * 2), 14 * up(t, .5, .03) - 4 * b), tongue=(3 * b, 3 * sin(t)), wbend=6 + 1.2 * b,
                arm=[dict(p=(.49, .0 + .01 * sin(t), .915 + .004 * b), curl=16 + 7 * sin(t, .2), shrug=1.5 * b), dict(p=(-.50, .02, .91 + .004 * b), curl=20 + 10 * up(t, .7, .08), shrug=1.5 * b)])
def leg(ph, L, beta, lift, x, y0, heel=32, yaw=6, out=0):
    ph %= 1
    if ph < beta: u = ph / beta; y = y0 - L / 2 + L * u; return dict(p=(x, y, .0 + .075 * ease(.72, 1, u) * heel / 32 * 0), a=heel * ease(.62, 1, u), yaw=yaw, curl=0, out=out)
    u = (ph - beta) / (1 - beta); return dict(p=(x, y0 + L / 2 - L * ease(0, 1, u), lift * np.sin(np.pi * u) ** 1.2), a=heel * (1 - ease(.0, .75, u)) + 14 * np.sin(np.pi * u), yaw=yaw, curl=30 * np.sin(np.pi * u), out=out)
def paw(ph, L, beta, lift, x, y0, yaw=-6):
    ph %= 1; s = 1 if x > 0 else -1; yaw = yaw
    if ph < beta: u = ph / beta; return dict(plant=True, p=(x, y0 - L / 2 + L * u, 0), lift=0., yaw=yaw, grip=0., pole=(.35, 1, .15))
    u = (ph - beta) / (1 - beta); k = np.sin(np.pi * u); return dict(plant=True, p=(x * (1 + .04 * k), y0 + L / 2 - L * ease(0, 1, u), lift * k ** 1.1), lift=float(62 * np.sin(np.pi * u ** .75)), yaw=yaw, grip=float(22 * k), pole=(.35, 1, .15))
def walk(t):   # 1.15 m/s
    s = sin(t); return dict(**flutter(t, .11), pel=(.022 * sin(t, -.05), .03, .985 + .014 * sin(t * 2, .12)), pr=(5, 2.6 * sin(t, .0), 7 * sin(t, .25)), s1=3, s2=6, ch=8, chyz=(-1.5 * s, -8 * sin(t, .25)), neck=22, head=(9 + 1.6 * sin(t * 2), 2.5 * s, 2 * sin(t, .3)), jaw=-8 + 2 * sin(t * 2), ear=(6 * sin(t * 2, .2), 6 * sin(t * 2, .3)), tongue=(4 * sin(t * 2, .3), 5 * sin(t, .2)), wbend=6 + 2 * sin(t * 2, .3),
        foot=[leg(t, .86, .62, .12, .165, .03), leg(t + .5, .86, .62, .12, -.165, .03, yaw=-6)], arm=[dict(p=(.48, -.08 + .20 * sin(t, .25), .88 + .025 * abs(sin(t, .25))), curl=20, bend=10 + 8 * s), dict(p=(-.48, -.08 - .20 * sin(t, .25), .88 + .025 * abs(sin(t, .25))), curl=20, bend=10 - 8 * s)])
Q = dict(pel=(0, .34, .77), pr=(80, 0, 0), s1=5, s2=3, ch=-2, neck=56, head=(9, 0, 0), wbend=10); HY, FY = -.36, .27
def idle_fours(t):
    b = sin(t * 2); sn = up(t, .55, .16); return {**Q, **flutter(2 * t, .05, .10, 2), 'pel': (.012 * sin(t), .34, .765 + .005 * b), 's2': 3 + 1. * b, 'neck': 56 + 16 * sn, 'head': (9 + 14 * sn + 2.5 * sn * np.sin(t * 90), 9 * sin(t, .1), 22 * sin(t, -.05)), 'jaw': -10 + 2 * b + 7 * up(t, .85, .06), 'look': (-6 * sn, 10 * sin(t, .1)), 'blink': up(t, .22, .025) + up(t, .74, .025), 'ear': (10 * up(t, .3, .04) + 4 * b, 14 * up(t, .7, .04) - 4 * b), 'tongue': (4 * b, 4 * sin(t)), 'wbend': 10 + 1.5 * b,
        'foot': [dict(p=(.23, FY, 0), a=6, yaw=12, curl=0, out=.35), dict(p=(-.23, FY + .10, 0), a=8, yaw=-12, curl=0, out=.35)], 'arm': [dict(plant=True, p=(.30, HY - .03, 0)), dict(plant=True, p=(-.30, HY + .10, 0))]}
def prowl(t):  # 0.85 m/s, low and slow
    s = sin(t); return {**Q, 'pel': (.02 * s, .34, .74 + .010 * sin(t * 2, .1)), 'pr': (84, 3 * sin(t, .1), 6 * sin(t, .25)), 'chyz': (-3 * sin(t, -.15), 6 * sin(t, .0)), 'neck': 70, 'head': (13 + 1.5 * sin(t * 2), 2 * s, 3 * sin(t, .2)), 'jaw': -10, 'look': (-7, 0), 'ear': (5 * sin(t * 2), 5 * sin(t * 2, .2)), 'tongue': (4 * sin(t * 2, .3), 5 * s), 'wbend': 10 + 2 * sin(t * 2, .2),
        'foot': [leg(t, .56, .66, .10, .20, FY + .05, 26, 10, .4), leg(t + .5, .56, .66, .10, -.20, FY + .05, 26, -10, .4)], 'arm': [paw(t + .77, .56, .66, .11, .25, HY), paw(t + .27, .56, .66, .11, -.25, HY)]}
def charge(t):  # 5 m/s bounding gallop
    c = sin(t, .08); air = max(0, sin(t, -.42)); return {**Q, 'pel': (0, .36, .735 + .05 * sin(t, -.38)), 'pr': (80 + 13 * c, 0, 0), 's1': 5 - 9 * c, 's2': 3 - 9 * c, 'ch': -2 - 8 * c, 'neck': 58 - 6 * c, 'head': (6 + 4 * c, 0, 0), 'jaw': 10 + 5 * c, 'look': (-3, 0), 'blink': 0, 'ear': (-16 + 8 * c, -16 + 8 * sin(t, .15)), 'tongue': (-12 * c, 6 * c), 'wing': .10 + .05 * c, 'wbend': 12 + 6 * c,
        'foot': [leg(t, .72, .30, .20, .19, FY - .02, 40, 6, .25), leg(t + .90, .72, .30, .20, -.19, FY - .02, 40, -6, .25)], 'arm': [paw(t + .52, .528, .22, .20, .23, HY), paw(t + .42, .528, .22, .20, -.23, HY)]}
STAND0, FOUR0 = {**BASE, **idle_stand(0)}, {**BASE, **idle_fours(0)}
def drop(t):
    """Standing to all fours: crouch, reach, plant."""
    k = ease(.05, .85, t); P = lerp({x: STAND0[x] for x in STAND0 if x not in ('arm', 'foot')}, {x: FOUR0[x] for x in FOUR0 if x not in ('arm', 'foot')}, k); P['pel'][2] -= .07 * np.sin(np.pi * k); P['jaw'] += 12 * up(t, .5, .2); P['wing'] += .16 * np.sin(np.pi * k); feet = []; arms = []
    for i in (0, 1):
        a, b = STAND0['foot'][i], FOUR0['foot'][i]; u = ease(.12 + .25 * i, .42 + .25 * i, t); g = lerp({**a, 'out': 0}, b, u); g['p'][2] = .09 * np.sin(np.pi * u); feet.append(g)
        A, B = {**BASE['arm'][0], **STAND0['arm'][i]}, FOUR0['arm'][i]; u = ease(.15 + .06 * i, .78 + .06 * i, t); p = lerp(A['p'], B['p'], u); p[1] -= .16 * np.sin(np.pi * u); arms.append((A, B, u, p))
    P['foot'] = feet; P['arm'] = arms; return P
def solve_drop(t):
    """Arms change from hanging to planted, so blend the two solutions' hand frames."""
    P = drop(t); out = []
    for A, B, u, p in P['arm']:
        hang = 1 - ease(.25, .9, u); out.append(dict(plant=True, p=(p[0], p[1], p[2] - PALM * hang), lift=float(82 * hang), yaw=-6, grip=float(14 * hang), pole=(.45, 1, .12)))
    # ease out of the standing pose's relaxed hands at the very start
    P['arm'] = out; return P
def spotted(t):
    """It has seen you: rears up, wings snap open, screams, folds again."""
    o = ease(.10, .26, t) * (1 - ease(.80, .98, t)); r = ease(.16, .30, t) * (1 - ease(.72, .90, t)); sh = r * np.sin(t * 150) * .8; w = 1 * o
    return dict(pel=(0, .045 + .02 * o, 1.025 - .035 * up(t, .1, .06) + .012 * o), pr=(1 - 5 * o, 0, 0), s2=5 - 7 * o, ch=6 - 6 * o + 4 * r, neck=13 + 9 * r, head=(9 - 5 * o + sh, 5 * r, sh * 1.5), jaw=-9 + 32 * r, look=(0, 0), blink=up(t, .07, .025), ear=(-22 * o, -22 * o + sh * 3), tongue=(-14 * r + sh * 3, 8 * r), wing=w + STAND0['wing'] * (1 - w), flap=12 * o + 15 * np.sin(t * 26) * r + STAND0['flap'] * (1 - o), wbend=6,
        arm=[dict(p=(s * (.50 + .24 * o), .0 - .16 * o, .915 + .20 * o), curl=16 - 22 * o + sh * 2, shrug=9 * o, bend=8 - 26 * o, pole=(.5, 1, -.2 * o + .1)) for s in (1, -1)])

def greet(P, k, rock):
    """Raise the right arm (k: 0 hanging, 1 up) and rock the open hand from side to side. Changes the pose in place."""
    a = {**BASE['arm'][0], **P['arm'][1]}; arc = np.sin(np.pi * k); up_ = np.array([-(.69 + .115 * rock), -.17, 1.93 - .025 * abs(rock)]); p = np.array(a['p'], float) * (1 - k) + up_ * k + arc * np.array([-.07, -.16, 0])
    a.update(p=tuple(p), pole=tuple(np.array(a['pole'], float) * (1 - k) + np.array([.75, .25, -1.]) * k), greet=k, fingers=(.10 + .42 * rock, -.10, 1.), palm=(-.12, -1., -.10), curl=a['curl'] * (1 - k) + 2 * k, shrug=a.get('shrug', 0) + 10 * k)
    P['arm'] = [P['arm'][0], a]; h = P['head']; P['head'] = (h[0] * (1 - k) + 6 * k, h[1] * (1 - k) - 9 * k, h[2] * (1 - k) - 3 * k + 1.5 * k * rock); P['look'] = tuple(x * (1 - k) for x in P.get('look', (0, 0)))
    P['ear'] = (P['ear'][0] - 14 * k + 3 * k * rock, P['ear'][1] - 14 * k - 3 * k * rock); P['jaw'] += 5 * k; return P
def wave_stand(t):
    """Friendly wave. Starts and ends in the standing pose."""
    k = ease(.02, .24, t) * (1 - ease(.78, .99, t)); P = greet({**idle_stand(t), **flutter(2 * t)}, k, k * np.sin(TAU * 4 * (t - .20))); y, z = P.get('chyz', (0, 0)); P['chyz'] = (y + 3 * k, z - 4 * k); P['pel'] = (P['pel'][0] + .018 * k, *P['pel'][1:]); return P
def walk_wave(t):
    """Three walking cycles with one wave, in step with walk_upright: the first and last frames match its first."""
    k = ease(.03, .24, t) * (1 - ease(.76, .97, t)); return greet(walk(t * 3 % 1), k, k * np.sin(TAU * 5 * (t - .20)))

CLIPS = [('idle_stand', 6, idle_stand, 90, True), ('walk_upright', 1.3, walk, 39, True), ('idle_fours', 6, idle_fours, 90, True), ('prowl_fours', 1.0, prowl, 30, True), ('charge_fours', .5, charge, 15, True), ('drop_to_fours', 1.4, solve_drop, 42, False), ('rise_to_stand', 1.7, lambda t: solve_drop(1 - t), 51, False), ('spotted_scream', 3.2, spotted, 96, False), ('wave_stand', 3.6, wave_stand, 108, False), ('walk_wave', 3.9, walk_wave, 117, True)]
if __name__ == '__main__':
    for c in CLIPS: clip(*c)
    rig.animation_data.action = bpy.data.actions['idle_stand']; bpy.context.scene.frame_set(0); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('work/beast_animated.blend'), compress=True)
