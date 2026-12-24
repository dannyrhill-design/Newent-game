"""Fighting poses, frame by frame. A frame says where hands and feet are, in metres for somebody 1.75 m tall who faces +z;
x is to their left, and the camera sees their right side. Every move is a list of frames."""
import numpy as np
from rig import nz
def P(hy=.90, hz=0., lean=6, twist=0, side=0, head=(0, 0, 0), R=(-.22, 1.2, .3), L=(.18, 1.25, .38), fR=(-.22,), fL=(.22,), hip=(0, 0, 0), w=None, gR='fist', gL='fist', two=0., eR=None, eL=None, dR=None, dL=None, pR=None, pL=None, look=(0, 0), kR=None, kL=None, face=None):
    """fR, fL: foot (z, y, pitch, x). w: which way a weapon points. two: how far down the shaft the left hand holds it. d, p, e: which way fingers, palm and elbow go."""
    return dict(hy=hy, hz=hz, lean=lean, twist=twist, side=side, head=head, R=R, L=L, fR=fR, fL=fL, hip=hip, w=w, gR=gR, gL=gL, two=two, eR=eR, eL=eL, dR=dR, dL=dL, pR=pR, pL=pL, look=look, kR=kR, kL=kL, face=face or {})
def turn(p, **kw): return {**p, **kw}
def solve(p, H, wide=1.):
    """A frame as the skeleton wants it, for a person of height H."""
    k = H / 1.75; v = lambda q: np.asarray(q, float) * k * [wide, 1, 1]; o = dict(hips=(0, p['hy'] * k, p['hz'] * k), hipr=p['hip'], spine=(p['lean'], p['twist'], p['side']), head=p['head'], look=p['look'], face=p['face'])
    for S, sg in (('R', -1), ('L', 1)):
        at = np.asarray(p[S], float); f = p['f' + S]; f = tuple(f) + (0., 0., .11)[len(f) - 1:]; o['foot' + S] = dict(at=v((sg * f[3], f[1], f[0])), pitch=f[2], yaw=sg * 8)
        if p['k' + S]: o['foot' + S]['knee'] = p['k' + S]
        w = p['w']
        if S == 'L' and w is not None and p['two']: at = np.asarray(p['R'], float) + nz(w) * p['two']
        sh = np.array([sg * .2, p['hy'] + .5 * np.cos(np.radians(p['lean'] + p['hip'][0])), p['hz'] + .5 * np.sin(np.radians(p['lean'] + p['hip'][0]))]); d = nz(at - sh) if p['d' + S] is None else nz(p['d' + S]); h = dict(at=v(at), grip=p['g' + S], elbow=p['e' + S] or (sg * .6, -1, -.4))
        if w is not None and (S == 'R' or p['two']):
            u = nz(w); q = d - u * np.dot(d, u); h['up'] = u; h['dir'] = nz(q if np.linalg.norm(q) > .25 else np.cross(u, [0, 0, 1.]) * sg + [0, 0, .3])
        else:
            n = np.asarray(p['p' + S] if p['p' + S] is not None else (-sg * .8, -.6, 0), float); h['dir'] = d; h['palm'] = n if np.linalg.norm(np.cross(nz(n), d)) > .15 else (-sg, 0, .1)
        o['hand' + S] = h
    return o
def gait(n, stride=.34, lift=.13, hy=.9, lean=8, bob=.025, arms=None, **kw):
    """Walking or running: arms(a) gives what the hands do."""
    out = []
    for i in range(n):
        a = i / n * 2 * np.pi; f = lambda q: (stride * np.cos(q), max(0, -np.sin(q)) * lift + (.05 if np.cos(q) < -.7 else 0), 28 * max(0, -np.cos(q)) - 14 * max(0, np.cos(q)))
        out.append(P(hy=hy + bob * np.cos(2 * a), lean=lean, twist=-10 * np.cos(a), fR=f(a), fL=f(a + np.pi), **{**kw, **(arms(a) if arms else {})}))
    return out
swing = lambda a: dict(R=(-.26, .95 + .04 * abs(np.cos(a)), .06 - .26 * np.cos(a)), L=(.26, .95 + .04 * abs(np.cos(a)), .06 + .26 * np.cos(a)))
def breathe(p, n=4, d=.014): return [turn(p, hy=p['hy'] - d * (1 - np.cos(i / n * 6.283)) / 2, lean=p['lean'] + 1.5 * np.sin(i / n * 6.283), R=tuple(np.add(p['R'], (0, -.018 * (1 - np.cos(i / n * 6.283)), 0))), L=tuple(np.add(p['L'], (0, -.018 * (1 - np.cos(i / n * 6.283)), 0)))) for i in range(n)]
FALL = [P(hy=.72, hz=-.2, hip=(-52, 0, 0), lean=14, head=(20, 0, 0), R=(-.4, .9, .35), L=(.4, 1., .3), fR=(.62, .5, -30), fL=(.5, .25, -20), gR='spread', gL='spread', dR=(-.4, .2, 1), dL=(.4, .3, 1)),
        P(hy=.13, hz=0, hip=(-88, 0, 0), lean=-2, head=(4, 0, 0), R=(-.52, .06, -.35), L=(.5, .06, -.45), fR=(.82, .02, -55), fL=(.76, .1, -50), kL=(0, 1, .2), gR='rest', gL='rest', dR=(-1, 0, -.5), dL=(1, 0, -.5), pR=(0, 1, 0), pL=(0, 1, 0)),
        P(hy=.42, hz=-.1, lean=38, head=(-10, 0, 0), R=(-.2, .16, .52), L=(.3, .62, .3), fR=(-.42, .06, 60), fL=(.22,), kR=(-.1, -.3, 1), dR=(0, -1, .3), pR=(0, 0, 1), gR='flat')]
def fists():
    """Bare hands."""
    g = P(hy=.87, lean=10, twist=-12, R=(-.18, 1.22, .22), L=(.12, 1.3, .42), fR=(-.24, .02, 12), fL=(.24,), pL=(-1, 0, -.3), pR=(1, 0, -.3)); c = P(hy=.5, lean=22, R=(-.16, .84, .3), L=(.12, .9, .42), fR=(-.24, .06, 38), fL=(.2,), pL=(-1, 0, -.3), pR=(1, 0, -.3))
    return dict(idle=breathe(g), walk=gait(8, arms=lambda a: dict(R=(-.24, 1.08, .16 - .16 * np.cos(a)), L=(.2, 1.14, .24 + .16 * np.cos(a)))),
        punch=[turn(g, twist=-34, R=(-.3, 1.2, .02), hz=-.03), turn(g, twist=36, lean=16, hz=.12, R=(-.02, 1.36, .82), pR=(0, -1, 0), L=(.2, 1.15, .14), fL=(.36,), fR=(-.24, .05, 30)), turn(g, twist=14, hz=.05, R=(-.1, 1.28, .5), pR=(0, -1, 0))],
        punch2=[turn(g, twist=20, L=(.24, 1.2, .1)), turn(g, twist=-34, lean=14, hz=.12, L=(.02, 1.36, .84), pL=(0, -1, 0), R=(-.2, 1.2, .2), fL=(.36,)), turn(g, twist=-20, hz=.05, L=(.06, 1.32, .6), pL=(0, -1, 0))],
        kick=[P(hy=.92, lean=-4, R=(-.28, 1.16, .0), L=(.2, 1.2, .3), fR=(.16, .42, 30), fL=(.04,), kR=(-.1, .6, 1)), P(hy=.94, hz=.03, lean=-26, twist=-18, R=(-.36, 1.02, -.12), L=(.24, 1.24, .2), fR=(.92, 1.12, -58, .06), fL=(.02,), kR=(-.3, 1, .6)), P(hy=.93, lean=-12, R=(-.3, 1.1, .0), L=(.2, 1.2, .25), fR=(.6, .5, -10), fL=(.02,), kR=(-.1, .8, 1))],
        jump=[P(hy=1.0, lean=14, R=(-.3, 1.5, .24), L=(.3, 1.4, .3), fR=(.06, .5, 30), fL=(.26, .62, 10), kR=(-.2, .6, 1), kL=(.2, .8, 1)), P(hy=.98, lean=8, R=(-.42, 1.3, .0), L=(.42, 1.3, .1), fR=(-.2, .2, 40), fL=(.12, .3, 20))],
        jkick=[P(hy=1.0, lean=-14, twist=-10, R=(-.34, 1.2, -.05), L=(.3, 1.36, .24), fR=(.92, .72, -30, .08), fL=(.08, .5, 40), kL=(.2, .8, 1))],
        crouch=[c], cpunch=[turn(c, twist=-24, R=(-.24, .84, .1)), turn(c, twist=32, lean=28, R=(-.02, .92, .84), pR=(0, -1, 0), L=(.2, .8, .2))],
        hurt=[P(hy=.84, hz=-.08, lean=-16, twist=16, head=(-22, 14, 0), R=(-.36, 1.12, .2), L=(.34, 1.2, .2), fR=(-.3,), fL=(.14,), gR='claw', gL='claw', face=dict(open=.8, frown=1)), P(hy=.8, hz=-.08, lean=34, head=(24, 0, 0), R=(-.08, .98, .22), L=(.08, .94, .2), fR=(-.26,), fL=(.14,), face=dict(open=.6, frown=1))], fall=FALL,
        change=[P(hy=.74, lean=44, head=(20, 0, 0), R=(-.1, .82, .26), L=(.1, .8, .28), fR=(-.16,), fL=(.14,), face=dict(open=.5, frown=1)), P(hy=.86, lean=-24, head=(-34, 0, 0), R=(-.52, 1.0, .1), L=(.52, 1.05, .1), fR=(-.2, 0, 0, .2), fL=(.18, 0, 0, .2), gR='claw', gL='claw', dR=(-.6, -.4, .5), dL=(.6, -.4, .5), pR=(0, 0, 1), pL=(0, 0, 1), face=dict(open=1.))])
def blade(two=0., long=False):
    """One weapon in the right hand, or held in both with two = how far apart the hands are."""
    up = (.1, .8, .55); g = P(hy=.87, lean=10, twist=-16 if two else -8, R=(-.2, .98, .24), L=(.22, 1.1, .32), fR=(-.24, .02, 12), fL=(.24,), w=up, two=two, gR='stick', gL='stick' if two else 'fist'); t = lambda **k: turn(g, **k); c = dict(gR='stick', gL='stick' if two else 'fist', two=two)
    walk = gait(8, w=up, arms=(lambda a: dict(R=(-.22, .98 + .02 * np.cos(2 * a), .22))) if two else (lambda a: dict(R=(-.24, .98, .2 - .1 * np.cos(a)), L=(.24, 1.0, .12 + .2 * np.cos(a)))), **c); run = gait(6, stride=.5, lift=.32, hy=.88, lean=24, bob=.05, w=(.05, .35, -.9) if not two else (.1, .7, .6), arms=(lambda a: dict(R=(-.24, .95, .1))) if two else (lambda a: dict(R=(-.28, .95, -.05 - .2 * np.cos(a)), L=(.24, 1.05, .2 + .25 * np.cos(a)))), **c)
    s1 = [t(twist=-52, lean=2, hz=-.04, R=(-.34, 1.42, -.1), w=(-.1, .55, -.85), L=(.2, 1.2, .3)), t(twist=20, lean=20, hz=.1, R=(-.08, 1.16, .66), w=(.1, .15, 1), L=(.3, 1.05, .0), fL=(.4,), fR=(-.24, .05, 30)), t(twist=44, lean=26, hz=.12, R=(.1, .8, .5), w=(.35, -.65, .7), L=(.34, 1.05, -.1), fL=(.4,), fR=(-.24, .05, 30))]
    s2 = [t(twist=44, lean=20, R=(.12, .86, .34), w=(.5, -.5, -.4), L=(.3, 1.1, -.05)), t(twist=-6, lean=8, hz=.1, R=(-.12, 1.14, .68), w=(-.05, .1, 1), L=(.3, 1.1, .0), fL=(.4,)), t(twist=-46, lean=-6, hz=.08, R=(-.4, 1.52, .22), w=(-.3, .9, .1), L=(.26, 1.15, .1), fL=(.36,))]
    heavy = [t(twist=-10, lean=-14, hy=.9, R=(-.12, 1.72, -.08), w=(0, .35, -.95), L=(.1, 1.66, -.04) if not two else (.18, 1.25, .38)), t(twist=0, lean=6, hy=.98, hz=.08, R=(-.1, 1.78, .24), w=(0, 1, .1), L=(.1, 1.7, .22), fR=(-.1, .12, 30), fL=(.3, .14, 0)), t(lean=44, hy=.7, hz=.16, R=(-.06, .72, .74), w=(0, -.25, 1), L=(.1, .74, .6), fL=(.48,), fR=(-.3, .08, 45)), t(lean=48, hy=.66, hz=.16, R=(-.06, .56, .7), w=(0, -.42, 1), L=(.1, .6, .56), fL=(.48,), fR=(-.3, .08, 45))]
    jab = [t(twist=-30, lean=4, R=(-.3, 1.08, -.12), w=(.08, .06, 1)), t(twist=28, lean=22, hz=.14, R=(-.06, 1.2, .74), w=(.02, .03, 1), L=(.3, 1.1, .02), fL=(.44,), fR=(-.26, .05, 34)), t(twist=8, lean=14, hz=.08, R=(-.14, 1.14, .4), w=(.04, .05, 1), fL=(.36,))]
    hold = lambda p: turn(p, w=p.get('w') or up, two=0., gR='stick')
    return dict(idle=breathe(g), walk=walk, run=run, slash=jab if long else s1, slash2=s1 if long else s2, heavy=heavy,
        kick=[turn(q, w=(-.1, .7, -.6), gR='stick', two=0.) for q in fists()['kick']], jump=[turn(q, w=(-.1, .8, .5), gR='stick', two=0.) for q in fists()['jump']], jslash=[P(hy=1., lean=26, twist=14, R=(-.06, .98, .6), w=(0, -.55, 1), L=(.3, 1.3, .1), fR=(-.24, .46, 50), fL=(.26, .62, 10), kL=(.2, .8, 1), gR='stick')],
        hurt=[turn(q, w=(-.4, .6, .5), gR='stick') for q in fists()['hurt']], fall=[turn(FALL[0], w=(-.5, .7, .3), gR='stick', dR=None), turn(FALL[1], w=(-.3, .05, 1), gR='stick', dR=None, pR=None), turn(FALL[2], R=(-.24, .3, .5), w=(0, 1, .2), gR='stick', dR=None, pR=None)],
        cast=[t(lean=-12, twist=-6, head=(-18, 0, 0), R=(-.26, 1.0, .1), w=(-.1, .6, -.6), two=0., L=(.24, 1.72, .3), gL='spread', dL=(.1, 1, .15), pL=(0, 0, 1)), t(lean=-4, hy=.92, head=(-24, 0, 0), R=(-.3, 1.85, .16), w=(0, 1, .06), two=0., L=(.34, 1.84, .16), gL='spread', dL=(.2, 1, .1), pL=(0, 0, 1))],
        ride=[P(hy=1.0, lean=6, R=(-.24, 1.14, .24), w=(.0, .75, .6), L=(.1, 1.04, .42), fR=(.18, .42, 0, .3), fL=(.18, .42, 0, .3), kR=(-1, .2, 1), kL=(1, .2, 1), gR='stick'), P(hy=1.0, lean=20, twist=20, R=(-.1, 1.1, .62), w=(0, -.1, 1), L=(.12, 1.04, .4), fR=(.18, .42, 0, .3), fL=(.18, .42, 0, .3), kR=(-1, .2, 1), kL=(1, .2, 1), gR='stick')])
