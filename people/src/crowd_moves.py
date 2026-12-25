"""What the crowd does. Every move is a loop, posed with the same solver as the pub people and stored as bone rotations.
A move is (seconds, frames a second, beats or None, pose(t)); with beats, the game can step it in time with music."""
import types
import numpy as np
from anim import *
from common import stand, breathing
import rig as rg
from rig import IX
TAU = 2 * np.pi
s_, c_ = lambda x: float(np.sin(TAU * x)), lambda x: float(np.cos(TAU * x))
def hd(at, dir, palm, grip='rest', elbow=None, **k): d = dict(at=at, dir=dir, palm=palm, grip=grip, **k); return d if elbow is None else {**d, 'elbow': elbow}
def rest(f):
    """The pose clothes are settled in: standing, arms a little out."""
    H = f.h; fl, fr = stand(H, .11 * H / 1.7); return dict(hips=(0, H * .53, 0), handL=down(1, H), handR=down(-1, H), footL=fl, footR=fr)
def down(sg, H, z=.04, x=.27, y=.84): k = H / 1.7; return hd((sg * x * k, y * k, z * k), (sg * .12, -1, .12), (-sg, -.05, .1), elbow=(sg * .5, -.4, -1))
def step(p, k, stride, stance=.62, lift=.11, x=.085):
    """One foot through a stride: on the ground it moves back evenly, so nobody slides."""
    p %= 1.
    if p < stance: u = p / stance; z = stride * (.5 - u); heel = ease((u - .62) / .38); toe = 1 - ease(u / .16); return z, .105 * k * heel * .85, 34 * heel - 16 * toe
    u = (p - stance) / (1 - stance); z = stride * (-.5 + float(ease(u))); return z, k * (lift * np.sin(np.pi * u) ** 1. * (1 - .3 * u) + .089 * (1 - ease(u / .5))), 34 * (1 - float(ease(u / .55))) - 16 * float(ease((u - .5) / .5))
def make(p):
    """All the moves for one person."""
    H, kind, seed = p['h'], p['kind'], sum(map(ord, p['name'])); k = H / 1.7; kid = kind == 'child'; old = 'old' in p.get('tags', ()); w = Wob(8., seed); sg_ = 1 if seed % 2 else -1; hip = H * .53; M, X = {}, {}
    # walking: speed = ground covered while a foot is down
    T = 1.02 * k ** .5; stride = .74 * k; stance = .62; X['walk'] = stride / (stance * T)
    def walk(t):
        u = t / T; f = {}
        for S, sg, ph in (('L', 1, 0.), ('R', -1, .5)): z, y, pt = step(u + ph, k, stride, stance); f['foot' + S] = dict(at=(sg * .075 * k, y, z), pitch=pt, yaw=sg * 6, knee=(sg * .1, .2, 1)); a = -c_(u + ph - .06); f['hand' + S] = hd((sg * (.25 - .03 * a) * k, (.86 + .05 * abs(a) + .05 * max(a, 0)) * k, (.05 + .2 * a) * k), (sg * .05, -1, .25 + .45 * a), (-sg, 0, .15), elbow=(sg * .45, -.3, -1))
        return dict(hips=(.018 * k * s_(u + .06), (hip - .028 * k) + .016 * k * -c_(2 * u + .02), 0), hipr=(3, 7 * c_(u), 2.5 * s_(u + .06)), spine=(2, -13 * c_(u), -3 * s_(u)), neck=(-2, 3 * c_(u), 0), head=(-3 + 1.2 * c_(2 * u), 4 * c_(u) + 7 * sg_ * s_(u), 0), **f)
    M['walk'] = (T, 14, 2, walk)
    # pouring in: a happy jog
    Tr = .70 * k ** .4; rs = .60 * k; rst = .36; X['run'] = rs / (rst * Tr)
    def run(t):
        u = t / Tr; f = {}
        for S, sg, ph in (('L', 1, 0.), ('R', -1, .5)):
            q = (u + ph) % 1
            if q < rst: v = q / rst; z, y, pt = rs * (.5 - v), .09 * k * float(ease((v - .5) / .5)), 32 * float(ease((v - .5) / .5)) - 8 * (1 - float(ease(v / .3)))
            else: v = (q - rst) / (1 - rst); z = rs * (-.5 + float(ease(v))) - .10 * k * np.sin(np.pi * v) * (1 - v); y = k * (.30 * np.sin(np.pi * v) * (1 - v) * 1.5 + .09 * (1 - float(ease(v / .3)))); pt = 32 + 42 * np.sin(np.pi * min(1, v * 1.4)) if v < .5 else 74 * 0 + (32 + 42 * np.sin(np.pi * .7)) * (1 - float(ease((v - .5) / .45))) - 8 * float(ease((v - .5) / .45))
            f['foot' + S] = dict(at=(sg * .06 * k, y, z), pitch=pt, yaw=sg * 4, knee=(sg * .08, .2, 1)); a = -c_(u + ph - .1); f['hand' + S] = hd((sg * (.24 - .08 * max(a, 0)) * k, (1.02 + .14 * a) * k, (.10 + .24 * a) * k), (-sg * .2, .1 + .5 * a, 1), (-sg, 0, 0), 'mug', elbow=(sg * .6, -.5, -1))
        return dict(hips=(0, hip - .045 * k + .035 * k * -c_(2 * u + .30), 0), hipr=(7, 8 * c_(u), 0), spine=(5, -18 * c_(u), 0), neck=(-4, 4 * c_(u), 0), head=(-6, 5 * c_(u), 3 * s_(u)), **f)
    M['run'] = (Tr, 18, 2, run)
    def hop(t, T2, sp, arms):
        """Step, hop, step, hop: how children skip, and how the ring goes round the maypole. T2: seconds for two step-hops."""
        u = t / T2; f = {}; j = lambda q: max(0, np.sin(TAU * (q * 2 - .30))) ** 1.
        lift = .075 * k * j(u)
        for S, sg, ph in (('L', 1, 0.), ('R', -1, .5)):
            q = (u + ph) % 1; L = sp * T2
            if q < .5: v = q / .5; z = L * .5 * (.55 - v); y = lift * (1 if v > .35 else .0) + .05 * k * float(ease((v - .75) / .25)); pt = 22 * float(ease((v - .35) / .3))
            else: v = (q - .5) / .5; z = L * .5 * (-.45 + float(ease(v))); up = np.sin(np.pi * min(1, v * 1.05)) ; y = k * .30 * up + .05 * k * (1 - v); pt = 40 * (1 - float(ease(v))) + 14 * up
            f['foot' + S] = dict(at=(sg * .06 * k, y, z + (.10 * k * np.sin(np.pi * max(0, (q - .5) / .5)) if q > .5 else 0)), pitch=pt, yaw=sg * 5, knee=(sg * .1, .5, 1))
        return dict(hips=(0, hip - .03 * k + lift, 0), hipr=(2, 6 * c_(u), 3 * s_(u)), **f, **arms(u))
    if kid:
        Ts = .84; X['skip'] = 1.75 * k
        M['skip'] = (Ts, 16, 2, lambda t: hop(t, Ts, X['skip'], lambda u: dict(spine=(3, -14 * c_(u), 0), neck=(-3, 0, 0), head=(-6, 6 * s_(u), 7 * s_(u)), **{'hand' + S: hd((sg * .34 * k, (.98 + .13 * a) * k, (.02 + .26 * a) * k), (sg * .3, -.6 + .3 * a, .4 + .7 * a), (-sg, 0, 0), elbow=(sg * .7, -.3, -1)) for S, sg, a in (('L', 1, -c_(u)), ('R', -1, c_(u)))})))
    # the maypole: the hand on the inside of the ring holds a ribbon. Half a metre a beat, whoever dances
    for nm, I, O, si in (('maypole-l', 'L', 'R', 1), ('maypole-r', 'R', 'L', -1)):
        def arms(u, I=I, O=O, si=si): b = 2 * u; return dict(spine=(-2, -8 * c_(u), si * 4), neck=(-3, 0, 0), head=(-9 + 2 * c_(b), si * 14 + 5 * s_(u), 5 * s_(u)), **{'hand' + I: hd((si * .28 * k, (1.60 + .03 * c_(b)) * k, .20 * k), (si * .35, 1, .25), (-si * .3, -.2, 1), 'fist', elbow=(si * 1, -.6, -.1)), 'hand' + O: hd((-si * (.40 + .05 * s_(b)) * k, (1.02 + .10 * s_(u)) * k, (.02 - .10 * c_(u)) * k), (-si * .8, -.5, .2), (0, -.4, 1), elbow=(-si, -.5, -.6))})
        M[nm] = (1., 14, 2, lambda t, a=arms: hop(t, 1., 1.0, a))
    X['maypole'] = 1.0
    fl, fr = stand(H, .115 * k, 0, 13); feet = dict(footL=fl, footR=fr); lean = lambda t, n, d: s_(n * t / d)
    def sway(t, D, n=1, a=.03): x = a * k * s_(n * t / D); return dict(hips=(x, hip - .012 * k - .006 * k * abs(s_(n * t / D)), 0), hipr=(0, 3 * s_(n * t / D), 1.6 * s_(n * t / D)))
    D = 8.
    def chat(t):
        g = pulse(t, .4, 3.4, .5); g2 = pulse(t, 5., 6.6, .4); lf = pulse(t, 3.6, 5., .4); br = breathing(w, t); q = np.array([.05 * w('gx', t, .5, 1.1), .06 * w('gy', t, .5, 1.2), .04 * w('gz', t, .4, 1.)]) * k; up = lambda sg, z=0: hd(np.array([sg * .17 * k, 1.10 * k, .30 * k]) + q * [sg, 1, 1], (-sg * .35, .25, 1), (-sg * .5, .75, .1), elbow=(sg * .7, -1, -.2)); R = track([(0, down(-1, H)), (.5, up(-1), .6), (3.6, down(-1, H), .8), (5.2, up(-1), .6), (6.7, down(-1, H), .9)], D, t, True); L = track([(0, down(1, H)), (1.4, up(1), .7), (3.2, down(1, H), .8), (5.6, hd((.16 * k, 1.0 * k, .16 * k), (-.8, .1, .5), (-.2, 0, -1), elbow=(1, -.5, -.6)), .7), (7.4, down(1, H), .8)], D, t, True)
        return dict(**sway(t, D), spine=(1 + .6 * br - 5 * lf, 4 * w('sy', t), 0), neck=(2, 0, 0), head=(-1 + 4 * w('hx', t, .3, .8) * (1 - lf) - 9 * lf, 9 * w('hy', t, .1, .35), 5 * w('hz', t, .15, .5)), handR=R, handL=L, shrugL=4 * g2, shrugR=4 * g2, **feet)
    M['chat'] = (D, 6, None, chat)
    def cheer(t):
        b = t / .5; a = abs(np.sin(np.pi * b)); j = max(0, np.sin(np.pi * b)) if int(b) in (1, 3) else 0; y = .13 * k * (j if not old else 0); cr = .05 * k * (1 - a); pum = lambda ph: .10 * np.sin(TAU * (b / 2 + ph)); h = lambda sg, ph: hd((sg * (.27 + .05 * np.sin(TAU * b / 4 + ph)) * k, (1.86 + pum(ph)) * k + y - cr, .06 * k), (sg * .18, 1, .1), (-sg * .15, 0, 1), 'fist' if sg == sg_ else 'spread', elbow=(sg, -.2, .2)); lft = lambda f: dict(f, at=(f['at'][0], y, f['at'][2]), pitch=30 * min(1, y / (.05 * k)))
        return dict(hips=(0, hip - .015 * k - cr + y, 0), hipr=(0, 5 * s_(b / 4), 0), spine=(-5, 6 * s_(b / 4), 2 * s_(b / 2)), neck=(-5, 0, 0), head=(-10, 9 * s_(b / 4), 5 * s_(b / 4 + .25)), handL=h(1, 0.), handR=h(-1, .5 if seed % 3 else 0.), shrugL=14, shrugR=14, footL=lft(fl), footR=lft(fr))
    M['cheer'] = (2., 12, 4, cheer)
    def clap(t):
        b = t / .5; o = (.5 + .5 * np.cos(TAU * b)) ** 1.; o = 1 - o; y = (1.22 + (.22 if seed % 3 == 0 else 0)) * k; h = lambda sg: hd((sg * (.012 + .115 * o) * k, y + .02 * k * o, .30 * k), (-sg * .12, .75, .75), (-sg, 0, 0), 'flat', elbow=(sg, -.65, -.1))
        return dict(hips=(.03 * k * s_(b / 4), hip - .02 * k - .012 * k * abs(np.sin(np.pi * b)), 0), hipr=(0, 4 * s_(b / 4), 2 * s_(b / 4)), spine=(1, 6 * s_(b / 4), 0), neck=(0, 0, 0), head=(-3 + 3 * np.cos(TAU * b), 11 * s_(b / 4 + .1), 5 * s_(b / 4)), handL=h(1), handR=h(-1), **feet)
    M['clap'] = (2., 14, 4, clap)
    def dance(t):
        b = t / .5; q = b / 4; x = lambda c: float(np.interp(c % 4, [0, .5, 1, 2, 2.5, 3, 4], [-1, 1, 1, 1, -1, -1, -1])) # side, together, side, together
        side = .16 * k; cx = side * (.5 - .5 * np.cos(TAU * q)) * 2 - side; bob = .035 * k * abs(np.sin(np.pi * b)); mv = lambda c0, c1, a, z: a + (z - a) * float(ease(((b % 4) - c0) / (c1 - c0))); lx = .11 * k; B = b % 4
        fL = mv(0, .8, -side, side) if B < 2 else mv(3, 3.8, side, -side); fR = mv(1, 1.8, -side, side) if B < 2.0 else mv(2, 2.8, side, -side); lf = lambda a: .09 * k * max(0, np.sin(np.pi * np.clip((B - a) / .8, 0, 1))); foot = lambda sg, c, y: dict(at=(sg * lx + c, y, .03 * k * s_(q * 2) * sg), yaw=sg * 12, pitch=18 * min(1, y / (.05 * k)))
        if seed % 2: up = .5 + .5 * np.sin(TAU * q); h = lambda sg: hd(((sg * .30 + .08 * s_(q * 2)) * k + cx, (1.40 + .30 * up + .06 * np.cos(TAU * b)) * k, .16 * k), (sg * .3 + .3 * s_(q * 2), 1, .2), (-sg * .2, 0, 1), 'spread', elbow=(sg, -.5, .1))
        else: h = lambda sg: hd((sg * (.26 + .04 * np.cos(TAU * b)) * k + cx, (1.12 + .08 * np.sin(TAU * b / 2 + sg)) * k, (.22 + .12 * np.sin(TAU * b / 2) * sg) * k), (-sg * .25, .55, .9), (-sg, .1, 0), 'mug', elbow=(sg, -.45, -.4))
        return dict(hips=(cx, hip - .05 * k + bob, 0), hipr=(2, 10 * s_(q * 2), 5 * s_(q)), spine=(2 + 3 * np.cos(TAU * b), -14 * s_(q * 2), -6 * s_(q)), neck=(0, 0, 0), head=(-4 + 5 * np.cos(TAU * b), 12 * s_(q), 7 * s_(q * 2)), handL=h(1), handR=h(-1), footL=foot(1, fL, lf(0) if B < 2 else lf(3)), footR=foot(-1, fR, lf(1) if B < 2 else lf(2)))
    M['dance'] = (2., 14, 4, dance)
    # sitting on a bench: seat 0.46 m, the floor at 0
    def sit(t):
        S = .46; lf = pulse(t, 2.2, 3.9, .4); y = max(0, S - .43 * k); sw = .5 * s_(t / 2) if y > .02 else 0; r = lambda sg: hd((sg * .12 * k, S + .19 * k, .28 * k), (-sg * .2, -.2, 1), (0, -1, -.1), elbow=(sg * .8, -.6, -.4)); g = hd((sg_ * .2 * k, S + .52 * k, .34 * k), (-sg_ * .3, .4, 1), (-sg_ * .5, .8, 0), elbow=(sg_ * .8, -1, -.2)); one = track([(0, r(sg_)), (.6, g, .7), (2.4, r(sg_), .8), (5.6, g, .7), (7.2, r(sg_), .8)], D, t, True); h = {1: r(1), -1: r(-1)}; h[sg_] = one
        return dict(hips=(0, S + .105 * k, 0), hipr=(-3, 0, 0), spine=(7 - 8 * lf + .6 * breathing(w, t), 6 * w('sa', t), 0), neck=(1, 0, 0), head=(-2 - 9 * lf + 3 * w('sb', t, .3, .8), 20 * w('sc', t, .1, .3), 5 * w('sd', t)), handL=h[1], handR=h[-1], footL=dict(at=(.12 * k, y, (.40 + .08 * sw) * k), yaw=8, pitch=12 * (y > .02)), footR=dict(at=(-.12 * k, y, (.38 - .08 * sw) * k), yaw=-8, pitch=12 * (y > .02)))
    M['sit'] = (D, 6, None, sit)
    # astride a galloper: 0 is the pole at the height of the saddle, and the rider sits just behind it
    def ride(t):
        u = t / 4; b = s_(2 * u); wv = pulse(t, 2.1, 3.9, .35); pole = lambda sg, y: hd((sg * .02, y * k + .08, -.01), (-sg * .8, .1, .6), (-sg * .5, 0, -.85), 'fist', elbow=(sg * .8, -.7, -.3)); free = hd(((-sg_ * .34 - .10 * s_(t * 1.25) * sg_ ) * k, 1.10 * k + .08, .06 * k - .24), (-sg_ * .2 - .25 * s_(t * 1.25), 1, .05), (0, 0, 1), 'spread', elbow=(-sg_, -.4, 0)); hold = pole(sg_, .50); oth = track([(0, pole(-sg_, .36)), (2.4, free, .5), (3.9, pole(-sg_, .36), .5)], 4., t, True)
        ft = lambda sg: dict(at=(sg * (.30 if not kid else .27), -.58 * k + .08, (.10 + .02 * b) * k - .24), yaw=sg * 10, pitch=8, knee=(sg * .9, .4, 1)); return dict(hips=(0, .085 * k + .09, -.27), hipr=(4 + 2 * b, 0, 0), spine=(3 - 3 * b, 0, 2 * s_(u)), neck=(0, 0, 0), head=(-3 - 4 * wv + 2 * b, -14 * sg_ * wv + 8 * s_(u), 5 * s_(u)), **{'hand' + ('L' if sg_ > 0 else 'R'): hold, 'hand' + ('R' if sg_ > 0 else 'L'): oth}, footL=ft(1), footR=ft(-1))
    M['ride'] = (4., 8, None, ride)
    def slide(t):
        u = t / 2; h = lambda sg: hd((sg * (.30 + .05 * s_(u)) * k, (1.02 + .05 * s_(2 * u + .2 * sg)) * k, (.02 + .06 * s_(u + .2)) * k), (sg * .3, 1, 0), (0, 0, 1), 'spread', elbow=(sg, -.3, .2)); return dict(hips=(0, .105 * k, 0), hipr=(-16, 0, 2 * s_(u)), spine=(2, 4 * s_(u), 3 * s_(u)), neck=(3, 0, 0), head=(2, 8 * s_(u), 5 * s_(u + .3)), handL=h(1), handR=h(-1), footL=dict(at=(.10 * k, .07 * k, .80 * k), yaw=8, pitch=-28, knee=(.1, 1, .2)), footR=dict(at=(-.10 * k, .07 * k, .80 * k), yaw=-8, pitch=-28, knee=(-.1, 1, .2)))
    M['slide'] = (2., 8, None, slide)
    def browse(t):
        p1 = pulse(t, .8, 3., .5); p2 = pulse(t, 4., 6.6, .5); point = hd((-sg_ * .10 * k, 1.05 * k, .48 * k), (sg_ * .15, -.25, 1), (0, -1, .1), 'point', elbow=(-sg_ * .7, -.9, -.2)); chin = hd((-sg_ * .03 * k, (1.42 - .02) * k, .17 * k), (sg_ * .5, .75, .1), (0, .1, -1), 'mug', elbow=(-sg_ * .5, -1, .1)); a = track([(0, down(-sg_, H)), (1.1, point, .7), (3.2, chin, .8), (4.2, point, .6), (6.8, down(-sg_, H), .9)], D, t, True); o = hd((sg_ * .19 * k, 1.0 * k, .05 * k), (-sg_ * .6, -.3, .7), (-sg_ * .5, 0, -.6), elbow=(sg_, -.2, -.7)); sw = sway(t, D, 1, .025)
        return dict(**{**sw, 'hipr': (6 + 3 * p1, sw['hipr'][1], 0)}, spine=(9 + 8 * p1 + 4 * p2, -5 * sg_ * p1, 0), neck=(6, 0, 0), head=(6 - 9 * pulse(t, 3.1, 4.1, .3), 13 * w('ba', t, .1, .3), 5 * w('bb', t)), **{'hand' + ('R' if sg_ > 0 else 'L'): a, 'hand' + ('L' if sg_ > 0 else 'R'): o}, **feet)
    M['browse'] = (D, 6, None, browse)
    def serve(t):
        tb = lambda sg, x=.2, z=.36: hd((sg * x * k, 1.0 * k, z * k), (-sg * .3, -.15, 1), (0, -1, 0), elbow=(sg * .9, -.6, -.2)); give = hd((-.06 * k, 1.12 * k, .52 * k), (.1, .1, 1), (.3, .9, 0), 'mug', elbow=(-.6, -1, -.1)); get = hd((-.30 * k, 1.02 * k, .22 * k), (-.8, -.2, .6), (0, -1, 0), 'mug', elbow=(-1, -.6, -.4)); R = track([(0, tb(-1)), (.8, get, .6), (2., give, .8), (3.6, tb(-1), .8), (5.4, give, .7), (6.8, tb(-1), .8)], D, t, True); L = track([(0, tb(1)), (4.4, hd((.30 * k, 1.5 * k, .25 * k), (.3, 1, .1), (-.2, 0, 1), 'spread', elbow=(1, -.7, 0)), .7), (6.2, tb(1), .9)], D, t, True); g = pulse(t, 1.6, 3.4, .5)
        return dict(**{**sway(t, D, 1, .035)}, spine=(5 + 6 * g, 10 * pulse(t, .5, 1.8, .4) * -1, 0), neck=(2, 0, 0), head=(-1 - 5 * pulse(t, 4.4, 6., .4) + 4 * pulse(t, .5, 1.6, .3), 12 * w('va', t, .1, .3), 5 * w('vb', t)), handR=R, handL=L, **feet)
    M['serve'] = (D, 6, None, serve)
    def throw(t):
        A = -1; low = hd((-.24 * k, .92 * k, -.10 * k), (-.1, -1, -.2), (1, 0, .2), 'mug', elbow=(-.4, -.2, -1)); aim = hd((-.12 * k, 1.12 * k, .34 * k), (.2, .1, 1), (.9, -.3, 0), 'mug', elbow=(-.7, -1, -.2)); go = hd((-.12 * k, 1.42 * k, .54 * k), (.1, .5, 1), (.6, -.7, 0), 'flat', elbow=(-.6, -1, 0)); win = lambda sg: hd((sg * .28 * k, 1.78 * k, .06 * k), (sg * .1, 1, 0), (-sg * .3, 0, 1), 'fist', elbow=(sg, -.3, .1)); R = track([(0, aim), (1.1, low, .5), (1.55, go, .32), (2.7, win(-1), .5), (4.4, aim, .8)], 5., t, True); L = track([(0, down(1, H)), (2.75, win(1), .5), (4.3, down(1, H), .8)], 5., t, True); r = pulse(t, .8, 1.5, .3); g = pulse(t, 1.3, 2.4, .3); cl = pulse(t, 2.5, 4., .3); y = .07 * k * abs(np.sin(np.pi * (t - 2.5) / .5)) * (2.5 < t < 3.5)
        return dict(hips=(0, hip - .03 * k - .02 * k * r + y, (.02 - .05 * r + .06 * g) * k), hipr=(2, 0, 0), spine=(4 + 3 * r + 7 * g - 8 * cl, -8 * r + 7 * g, 0), neck=(0, 0, 0), head=(-2 - 7 * cl, 0, 4 * cl * s_(t)), handR=R, handL=L, footL=dict(at=(.10 * k, y, .16 * k), yaw=6, pitch=25 * min(1, y / .03)), footR=dict(at=(-.12 * k, y, -.12 * k), yaw=-22, pitch=18 * g * (1 - cl) + 25 * min(1, y / .03)))
    M['throw'] = (5., 8, None, throw)
    def wave(t):
        a = s_(t * 1.5); hi = hd((-sg_ * (.33 + .07 * a) * k, 1.80 * k, .10 * k), (-sg_ * (.05 + .45 * a), 1, .05), (0, 0, 1), 'flat', elbow=(-sg_, -.6, .1)); return dict(**sway(t, 4., 1, .025), spine=(-1, 5 * s_(t / 4), -3 * sg_), neck=(-2, 0, 0), head=(-4 + 2 * s_(t / 2), 12 * s_(t / 4), -5 * sg_ + 3 * s_(t / 2)), **{'hand' + ('R' if sg_ > 0 else 'L'): hi, 'hand' + ('L' if sg_ > 0 else 'R'): down(sg_, H), 'shrug' + ('R' if sg_ > 0 else 'L'): 12}, **feet)
    M['wave'] = (4., 9, None, wave)
    def awe(t):
        g = pulse(t, 1.2, 4., .6); mouth = hd((sg_ * .06 * k, 1.46 * k, .16 * k), (-sg_ * .6, .7, .1), (0, .1, -1), elbow=(sg_ * .7, -1, .1)); point = hd((-sg_ * .22 * k, 1.68 * k, .42 * k), (-sg_ * .15, .75, .8), (0, -.8, .6), 'point', elbow=(-sg_, -.7, 0)); a = track([(0, down(-sg_, H)), (2., point, .8), (5., down(-sg_, H), 1.)], D, t, True); o = track([(0, mouth), (3.4, down(sg_, H), 1.), (7.2, mouth, .9)], D, t, True)
        return dict(**sway(t, D, 1, .03), spine=(-6 + .6 * breathing(w, t), 6 * w('aa', t, .1, .2), 0), neck=(-10, 0, 0), head=(-18 + 3 * w('ab', t), 18 * w('ac', t, .1, .2), 4 * w('ad', t)), **{'hand' + ('R' if sg_ > 0 else 'L'): a, 'hand' + ('L' if sg_ > 0 else 'R'): o}, **feet)
    M['awe'] = (D, 6, None, awe)
    return M, X
def bake(p):
    """Every frame of every move as whole numbers: hips (metres x 8192), then a turn for each bone (three of the four numbers of a quaternion, the fourth being positive)."""
    from crowd import RB; M, X = (__import__(p['made'] + '_moves') if p.get('made') else __import__('crowd_moves')).make(p); rig, ii = p['rig'], [IX[b] for b in RB]; rows, clips = [], {}
    for name, (dur, fps, beats, fn) in M.items():
        n = max(6, int(round(dur * fps))); rig.tw = {}; clips[name] = [len(rows), n, round(dur, 4), beats or 0]; fr = []
        for lap in range(2): # the second time round, forearms start as they ended
            fr = []
            for i in range(n):
                R, H = rig.solve(fn(i * dur / n)); q = np.array([rg.quat(R[b]) for b in ii]); q *= np.where(q[:, 3:] < 0, -1, 1); fr.append(np.r_[np.round(H[0] * 8192), np.round(q[:, :3] * 32767).ravel()])
        rows += fr
    # the middle of each closed hand, seen from its wrist, for holding ribbons
    palm = {S: [round(float(x), 4) for x in rig.palm(S, np.eye(3), np.zeros(3))] for S in 'LR'}
    return np.array(rows), clips, dict(speed={k: round(float(v), 4) for k, v in X.items()}, palm=palm)
