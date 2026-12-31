"""What he does. Every pose is a dictionary for people/src/rig.py's solver, at his sculpted size of 2 m; z is the way he faces.
The films' movements are 24 frames a second and stay in place, except climb, which starts below the ground in front of an edge."""
from rigging import *
from anim import ease, lerp, pulse, Wob
HIP = float(F.rig.head[0][1])
hd = lambda at, dir, palm, grip='claw', elbow=None, **k: dict(at=at, dir=dir, palm=palm, grip=grip, grab=False, **k, **({} if elbow is None else dict(elbow=elbow)))
ft = lambda x, z=0., yaw=0., pitch=0., y=0., **k: dict(at=(x, y, z), yaw=yaw, pitch=pitch, **k)
POINT = (3, 62, 72, 78, 40); OPEN = (10, 8, 10, 14, -6); CLAW = (30, 28, 30, 36, 12); CUP = (22, 20, 22, 26, 6)

def pointing():
    """The statue of the vial rooms: one arm stretched out in front and slightly down, the other hand at the hole in his chest."""
    return dict(hips=(.01, HIP - .035, 0), hipr=(2, 14, 1), spine=(4, -18, 2), neck=(10, 4, 0), head=(9, 2, 0), shrugR=6, handR=hd((-.13, 1.375, .62), (.06, -.17, 1), (.25, -1, -.1), POINT, (-1, -.55, -.1)), handL=hd((.13, 1.36, .235), (-.93, .25, .15), (-.12, .05, -1), CUP, (1, -.75, -.1)), footL=ft(.14, -.10, 26), footR=ft(-.12, .16, -4), jaw=0)
def giving():
    """The statue of the pool: both arms stretched out to the sides and forward, palms up, head bowed to what falls from them."""
    a = lambda s: hd((s * .60, 1.335, .33), (s * .86, -.05, .50), (0, 1, .02), CUP, (s * .5, -1, -.35)); return dict(hips=(0, HIP - .015, 0), hipr=(0, 0, 0), spine=(-3, 0, 0), neck=(14, 0, 0), head=(16, 0, 0), handL=a(1), handR=a(-1), footL=ft(.15, 0, 16), footR=ft(-.15, .05, -14), jaw=2)

STAND = dict(hips=(0, HIP - .02, 0), hipr=(0, 0, 0), spine=(4, 0, 0), neck=(4, 0, 0), head=(2, 0, 0), shrugL=0, shrugR=0, jaw=0, handL=hd((.42, .93, .12), (.12, -1, .18), (-.8, -.1, -.5), CLAW, (.8, -.5, -.7)), handR=hd((-.42, .93, .12), (-.12, -1, .18), (.8, -.1, -.5), CLAW, (-.8, -.5, -.7)), footL=ft(.16, -.04, 16), footR=ft(-.16, .06, -14))
def mixhand(a, b, k): return a if k <= 0 else b if k >= 1 else dict(mix=(a, b, k))
def seq(t, *keys):
    """keys: (time, pose changes). From each to the next, eased."""
    done = {**STAND}; full = []
    for tm, p in keys: done = {**done, **p}; full.append((tm, done))
    if t <= full[0][0]: return dict(full[0][1])
    for (t0, a), (t1, b) in zip(full, full[1:]):
        if t < t1: k = float(ease((t - t0) / (t1 - t0))); return {q: mixhand(a[q], b[q], k) if q.startswith('hand') else lerp(a[q], b[q], k) for q in a}
    return dict(full[-1][1])
def alive(p, t, amount=1., rate=.24):
    """Breath and small shifts of weight on top of a pose. Goes round in 1 / rate seconds."""
    b = np.sin(2 * np.pi * rate * t); p = dict(p); p['spine'] = np.asarray(p['spine'], float) + [-1.6 * b * amount, 0, 0]; p['shrugL'] = p['shrugL'] + 2.2 * b * amount; p['shrugR'] = p['shrugR'] + 2.2 * b * amount; p['head'] = np.asarray(p['head'], float) + [1.1 * b * amount, 0, 0]; return p

def idle(t): return alive(STAND, t, 1., 1 / 6)
def look(t):
    """Rises from a stoop to his full height and looks over what lies in front of him."""
    low = dict(hips=(0, HIP - .22, -.05), hipr=(24, 0, 0), spine=(34, 0, 0), neck=(14, 0, 0), head=(12, 0, 0), handL=hd((.34, .60, .30), (.1, -1, .15), (-.6, -.1, -.7), CLAW, (.9, -.3, -.6)), handR=hd((-.34, .60, .30), (-.1, -1, .15), (.6, -.1, -.7), CLAW, (-.9, -.3, -.6)))
    return alive(seq(t, (0, low), (2.6, dict(hips=STAND['hips'], hipr=(-2, 0, 0), spine=(-5, 0, 0), neck=(-3, 0, 0), head=(-6, 0, 0), handL=STAND['handL'], handR=STAND['handR'], shrugL=5, shrugR=5)), (3.7, dict(head=(2, 34, 0), neck=(2, 14, 0), spine=(-3, 9, 0))), (4.9, dict(head=(2, -34, 0), neck=(2, -14, 0), spine=(-3, -9, 0))), (6., dict(STAND))), t, 1. * float(ease((t - 2.) / 1.)) * float(ease((6. - t) / .6)))
def roar(t):
    """Raises his right arm aloft, throws his head back and roars."""
    up = hd((-.22, 2.16, .16), (-.05, 1, .10), (.2, -.1, 1), OPEN, (-1, .1, -.1)); fist = {**up, 'grip': (72, 76, 80, 82, 34)}; k = pulse(t, 1.7, 4.6, .45); sh = np.sin(t * 41) * .6 * k + np.sin(t * 27 + 1) * .5 * k
    p = seq(t, (0, {}), (.9, dict(hips=(0, HIP - .10, -.02), hipr=(6, 0, 0), spine=(20, 0, 0), head=(14, 0, 0), handR=hd((-.34, 1.12, .34), (.1, .5, .8), (.6, 0, -.6), CLAW, (-1, -.3, -.5)))), (1.8, dict(hips=(0, HIP - .005, .03), hipr=(-7, 0, 0), spine=(-17, 5, -4), neck=(-14, 0, 0), head=(-20, 4, 0), handR=up, handL=hd((.56, 1.02, -.04), (.5, -.8, .25), (.2, -.2, 1), OPEN, (.6, -.4, -1)), shrugR=16, jaw=34)), (3.3, dict(handR=fist, jaw=40)), (4.5, dict(jaw=34, spine=(-14, 3, -3))), (5.99, dict(STAND)))
    p['head'] = np.asarray(p['head']) + [sh, .7 * sh, 0]; p['jaw'] = max(0, float(p['jaw']) + 1.6 * sh); p['spine'] = np.asarray(p['spine']) + [.3 * sh, 0, 0]; return p
def burn(t):
    """Lifts his hands and watches the fire start in them, then opens his arms as it runs over him."""
    look_ = lambda s: hd((s * .19, 1.36, .40), (-s * .10, .80, .50), (-s * .25, .35, -.9), CUP, (s, -.9, .1)); wide = lambda s: hd((s * .72, 1.52, .10), (s, .16, .22), (0, .75, .65), OPEN, (s * .3, -1, -.4))
    turn = 9 * np.sin(np.clip((t - 1.4) / 1.6, 0, 1) * 2 * np.pi)
    p = seq(t, (0, {}), (1.4, dict(handL=look_(1), handR=look_(-1), spine=(9, 0, 0), neck=(12, 0, 0), head=(16, 0, 0))), (3.1, dict(jaw=5)), (4.7, dict(handL=wide(1), handR=wide(-1), hipr=(-5, 0, 0), spine=(-12, 0, 0), neck=(-10, 0, 0), head=(-14, 0, 0), jaw=20, shrugL=8, shrugR=8, hips=(0, HIP - .005, .02))), (5.99, dict(jaw=12, spine=(-10, 0, 0))))
    p['head'] = np.asarray(p['head'], float) + [0, turn, 0]; return p
def throw(t, D=4.):
    """Hurls fire to one side and then the other. The hands let go at 0.95 s (his right) and 2.95 s (his left)."""
    t = t % D; side = t < D / 2; u = (t % (D / 2)); s = -1 if side else 1; o = -s
    back = hd((s * .52, 1.72, -.24), (s * .2, .9, -.45), (0, .4, 1), CLAW, (s, .1, -.5)); out = hd((s * .10, 1.40, .74), (-s * .25, -.05, 1), (0, -1, .15), OPEN, (s, .2, -.2)); down = hd((o * .10, .98, .42), (o * .5, -.75, .5), (0, -.3, -1), CLAW, (s, .1, -.2)); rest = hd((s * .50, 1.18, .16), (s * .15, -.2, 1), (0, -1, 0), CLAW, (s, -.4, -.7))
    K = [(0., dict(a=rest, tw=0., lean=0.)), (.62, dict(a=back, tw=1., lean=-.35)), (.98, dict(a=out, tw=-.8, lean=1.)), (1.30, dict(a=down, tw=-1., lean=.9)), (2., dict(a=rest, tw=0., lean=0.))]
    for (t0, A), (t1, B) in zip(K, K[1:]):
        if t0 <= u <= t1: k = (u - t0) / (t1 - t0); k = float(ease(k)) if t0 != .62 else k * k * (3 - 2 * k); arm = mixhand(A['a'], B['a'], k); tw, lean = (A[q] + (B[q] - A[q]) * k for q in ('tw', 'lean')); break
    other = hd((o * .50, 1.18, .16), (o * .15, -.2, 1), (0, -1, 0), CLAW, (o, -.4, -.7)); y = -s * -34 * tw # turns towards the arm that draws back
    p = {**STAND, 'hips': (.03 * lean * o, HIP - .06 - .05 * abs(lean), .07 * lean), 'hipr': (5 * lean, .35 * y, 0), 'spine': (3 + 10 * lean, .65 * y, -3 * s * tw), 'neck': (0, -.35 * y, 0), 'head': (-3, -.35 * y + 6 * s * -1 * 0, 0), 'jaw': 7 + 14 * max(0, lean), 'footL': ft(.24, -.10, 20), 'footR': ft(-.24, .10, -18)}
    p['handR' if s < 0 else 'handL'] = arm; p['handL' if s < 0 else 'handR'] = other; return p
def laugh(t, D=4.):
    """Head back, shoulders shaking: twelve laughs in four seconds, stronger and weaker."""
    f = 2 * np.pi * 3 * t; a = .72 + .28 * np.sin(2 * np.pi * t / D); q = max(0., np.sin(f)) ** 1.3 * a; r = np.sin(2 * np.pi * t / D); wide = lambda s: hd((s * .60, 1.16 + .018 * q, .20), (s * .55, .05, .8), (0, 1, .1), CLAW, (s * .7, -.9, -.6))
    return {**STAND, 'hips': (0, HIP - .03 + .008 * q, .01), 'hipr': (-6, 0, 0), 'spine': (-13 + 5 * q, 5 * r, 0), 'neck': (-14 + 2 * q, 0, 0), 'head': (-19 + 4 * q, 7 * r, 4 * np.sin(4 * np.pi * t / D)), 'jaw': 17 + 14 * q, 'shrugL': 6 + 9 * q, 'shrugR': 6 + 9 * q, 'handL': wide(1), 'handR': wide(-1)}
EDGE = .42 # how far in front of him the edge of the pit is; the ground there is at height 0 and he starts below it
def climb(t):
    """Up out of a pit, hand over hand, one knee, then to his feet, ending stooped (which is where look begins). 0 is the level of the ground."""
    grip = lambda x, z, y=.03, **k: hd((x, y, z), (np.sign(x) * -.08, .10, 1), (0, -1, .1), (34, 32, 34, 38, 16), (np.sign(x) * .8, .9, -.5), **k); wall = lambda x, y, p=50: ft(x, .22, 0, p, y, knee=(np.sign(x) * .5, .2, 1))
    low = lookpose0()
    return seq(t, (0, dict(hips=(0, -1.95, .05), hipr=(-6, 0, 0), spine=(4, 0, 0), neck=(-14, 0, 0), head=(-20, 0, 0), handL=grip(.30, .45, -.55), handR=grip(-.30, .45, -.60), footL=wall(.16, -3.0), footR=wall(-.16, -2.95))),
        (1.3, dict(handR=grip(-.32, .74), hips=(-.03, -1.72, .04), hipr=(-4, -8, 0), spine=(2, -10, -6), shrugR=22)), (2.5, dict(handL=grip(.32, .78), hips=(.02, -1.55, .02), hipr=(-2, 6, 0), spine=(4, 6, 4), shrugL=22, footR=wall(-.16, -2.55))),
        (4.3, dict(hips=(0, -.92, .08), hipr=(14, 0, 0), spine=(14, 0, 0), neck=(-12, 0, 0), head=(-26, 0, 0), jaw=16, shrugL=16, shrugR=16, footL=wall(.18, -1.95), footR=wall(-.18, -1.75))), (5.6, dict(hips=(0, -.30, .22), hipr=(38, 0, 0), spine=(20, 0, 0), neck=(-16, 0, 0), head=(-28, 0, 0), jaw=8, handL=grip(.34, 1.02), handR=grip(-.34, .98), footL=wall(.18, -1.15), footR=wall(-.20, -1.30))),
        (6.9, dict(hips=(.03, .34, .50), hipr=(56, 0, 4), spine=(16, 0, 0), neck=(-14, 0, 0), head=(-22, 8, 0), footL=ft(.24, .80, 8, 0, .0, knee=(.6, .7, 1)), footR=ft(-.18, .10, 0, 70, -.62, knee=(-.3, -.2, 1)))), (8.3, dict(hips=(0, .62, .80), hipr=(44, 0, 0), spine=(26, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), handL=grip(.34, 1.22, .10), handR=grip(-.34, 1.20, .10), footL=ft(.18, .92, 12), footR=ft(-.18, .84, -12, 20, .10, knee=(-.4, .4, 1)), jaw=4)),
        (9.99, {**low, 'hips': (0, HIP - .22, .95), 'handL': shift(low['handL']), 'handR': shift(low['handR']), 'footL': ft(.16, .96, 16), 'footR': ft(-.16, 1.06, -14), 'jaw': 0, 'shrugL': 0, 'shrugR': 0}))
def shift(h): return {**h, 'at': np.asarray(h['at'], float) + [0, 0, 1.]}
def lookpose0(): p = look(0.); return {k: p[k] for k in ('hipr', 'spine', 'neck', 'head', 'handL', 'handR')}
def pit(x, z, y): return np.where((np.asarray(z) > EDGE - .02) & (np.asarray(y) > -.12), 0., -6.)
pit.edge = EDGE
#            seconds, loops, pose, ground
MOVES = dict(idle=(6., True, idle, None), climb=(10., False, climb, pit), look=(6., False, look, None), roar=(6., False, roar, None), burn=(6., False, burn, None), throw=(4., True, throw, None), laugh=(4., True, laugh, None))
def bake(name, fps=24):
    """Every bone's turn and place for every frame."""
    D, loop, pose, ground = MOVES[name]; n = int(round(D * fps)); a = Actor(pose(0.), ground); fr = [a(pose((i % n) / fps if loop else min(i / fps, D)), 1 / fps) for i in range(3 * n if loop else n + 1)]
    if loop: # the cloth has settled into the rhythm by the third time round; what is left of the difference is blended out
        two = fr[2 * n:]; before = fr[2 * n - 12:2 * n]; fr = list(two)
        for i in range(12): k = float(ease((i + 1) / 13)); A, B = two[n - 12 + i], before[i]; fr[n - 12 + i] = (np.array([rg.slerp(x, y, k) for x, y in zip(A[0], B[0])]), A[1] * (1 - k) + B[1] * k)
        fr.append(fr[0])
    return np.array([f[0] for f in fr]), np.array([f[1] for f in fr])
