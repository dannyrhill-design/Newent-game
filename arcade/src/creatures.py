"""Animals and monsters of the two fighting games, shaped anew for every frame. Facing +z, y up, metres."""
import numpy as np
from flesh import Flesh
sin, cos, pi = np.sin, np.cos, np.pi
def leg(f, x, top, z, foot, r, col, k=.05, bend=1, toe='#2a1c16', mirror=False):
    """A bent leg from top to foot = (y, z)."""
    a, c = np.array([x, top, z]), np.array([x, foot[0] + .03, foot[1]]); m = (a + c) / 2 + [0, 0, bend * .1 * (top + .2)]; f.rod([a, m, c, c + [0, -.01, .06]], [r, r * .62, r * .4, r * .36], col, k); f.ball(c + [0, -.012, .08], r * .4, toe, .01)
def pace(a, s=.2, lift=.12): return (max(0, -sin(a)) * lift, s * cos(a))
def hare(n=6):
    """A white hare that glows like the moon and carries a moonstone."""
    out = []
    for i in range(n):
        a = i / n * 2 * pi; w, g = '#f4f4ff', '#c8ccf0'; up = .1 * max(0, sin(a)); f = Flesh(); y = .3 + up; st = cos(a) * .12
        f.rod([(0, y, -.2 - st), (0, y + .05 + .05 * cos(a), 0), (0, y + .06, .18)], [.13, .11, .09], w).rod([(0, y + .12, .24), (0, y + .13, .34)], [.085, .05], w, .03); f.rod([(.04, y + .18, .22), (.06, y + .33, .1), (.06, y + .4, -.02)], [.022, .034, .01], g, .015, mirror=True, flat=(.7, 1, 1)); f.ball((.055, y + .15, .3), .02, '#ff5a7a', .002, mirror=True).ball((0, y + .06, -.35 - st), .06, w, .02)
        for x in (-.07, .07): leg(f, x, y - .02, -.18 - st, (max(0, .16 * sin(a)), -.12 - .3 * cos(a)), .075, w, toe=g); leg(f, x, y, .16, (max(0, .16 * sin(a + .6)), .2 + .28 * cos(a)), .045, w, bend=-1, toe=g)
        f.ball((0, y + .3, -.06), .085, '#4affe0', .003); out.append(('run%d' % i, f))
    return out
def hound():
    """A thin black dog of the marsh with burning eyes."""
    d, e = '#6a5a88', '#3e3454'
    def body(y, ph, st=.26, head=(0, 0), jaw=.0, tilt=0., legs=None):
        f = Flesh(); f.rod([(0, y - tilt * .4, -.4), (0, y + .06, -.05), (0, y + .02 + tilt * .4, .3)], [.13, .14, .19], d).rod([(0, y + .06 + tilt * .4, .4), (0, y + .2 + head[0] + tilt * .5, .62)], [.13, .11], d, .06).rod([(0, y + .22 + head[0] + tilt * .5, .66), (0, y + .17 + head[0] + tilt * .5, .94)], [.12, .055], d, .04).rod([(0, y + .12 + head[0] + tilt * .5, .68), (0, y + .09 - jaw + head[0] + tilt * .5, .88)], [.06, .03], e, .015)
        for z in (.78, .84, .9): f.rod([(.028, y + .14 + head[0] + tilt * .5, z), (.03, y + .09 + head[0] + tilt * .5, z)], [.012, .002], '#fff4d8', .002, mirror=True)
        f.rod([(.06, y + .31 + head[0] + tilt * .5, .62), (.1, y + .46 + head[0] + tilt * .5, .54)], [.045, .008], e, .02, mirror=True).ball((.062, y + .26 + head[0] + tilt * .5, .74), .026, '#ff5a1a', .002, mirror=True); f.rod([(0, y + .04 - tilt * .4, -.5), (0, y + .1, -.75), (0, y + .26, -.95)], [.05, .035, .01], e, .03)
        for i in range(6): z = -.3 + i * .14; f.rod([(0, y + .16 + tilt * z, z), (0, y + .27 + tilt * z, z - .09)], [.05, .008], '#1c1826', .02)
        L = legs or [pace(ph, st), pace(ph + pi, st), pace(ph + pi * .5, st), pace(ph + pi * 1.5, st)]
        for x, z, q in ((-.12, -.38, L[0]), (.12, -.38, L[1]), (-.13, .3, L[2]), (.13, .3, L[3])): leg(f, x, y - .02 + tilt * z, z, (q[0], z + q[1]), .1, d, toe=e, bend=-1 if z < 0 else .5)
        return f
    r = [('run%d' % i, body(.6 + .05 * sin(i / 6 * 2 * pi), i / 6 * 2 * pi, .34)) for i in range(6)]
    return r + [('bite0', body(.52, 0, .1, (-.06, 0), .02)), ('bite1', body(.8, 0, 0, (.02, 0), .14, .25, [(.4, -.3), (.36, -.24), (.5, .34), (.56, .4)])), ('hurt0', body(.6, 1, .15, (.2, 0), .1, .3)), ('fall0', body(.3, 0, 0, (-.14, 0), .06, -.1, [(.02, .4), (.02, -.3), (.02, .4), (.02, .5)]))]
def bat():
    """A flapping night thing, all wing and mouth."""
    out = []
    for i in range(4):
        u = sin(i / 4 * 2 * pi); y = .5 + .06 * u; b, w = '#8a3a6a', '#5a2450'; f = Flesh().ball((0, y, 0), (.15, .17, .16), b).rod([(.07, y + .14, .02), (.13, y + .32, -.02)], [.05, .01], w, .02, mirror=True).ball((.065, y + .06, .12), .04, '#ffe45a', .002, mirror=True).ball((.068, y + .06, .152), .014, '#200010', .001, mirror=True).ball((0, y - .06, .13), (.09, .05, .06), '#2a0818', .01, cut=True).rod([(.035, y - .015, .14), (.035, y - .075, .15)], [.016, .002], '#fff4d8', .002, mirror=True)
        t = [(.12, y + .04, 0), (.34, y + .1 + .3 * u, -.06), (.62, y + .02 + .42 * u, -.16)]; f.rod(t, [.035, .028, .012], b, .02, mirror=True)
        for k, (bx, len_) in enumerate(((1, .34), (2, .3))):
            p = np.array(t[bx]); f.rod([p, p + [-.03, -.26 + .06 * u, -.24]], [.022, .008], w, .01, mirror=True)
        for q in np.linspace(.1, 1, 12): p = np.array(t[1]) * (1 - q) + np.array(t[2]) * q; o = np.array(t[0]) * (1 - q) + np.array(t[1]) * q; f.rod([p, p + [0, -.18 * (1.2 - q * .6), -.2]], .02, w, .03, mirror=True); f.rod([o, o + [0, -.2, -.2]], .022, w, .03, mirror=True)
        out.append(('fly%d' % i, f))
    return out
def magpie():
    out = []
    for i in range(4):
        u = sin(i / 4 * 2 * pi); y = .4 + .04 * u; k, w = '#20283c', '#f4f4f4'; f = Flesh().rod([(0, y, -.16), (0, y + .02, .06)], [.07, .1], w).rod([(0, y + .08, .1), (0, y + .13, .2)], [.075, .07], k, .02).rod([(0, y + .13, .25), (0, y + .1, .37)], [.03, .006], '#ffb43a', .004).ball((.045, y + .15, .235), .016, '#ff4a2a', .002, mirror=True).rod([(0, y, -.2), (0, y + .02, -.62)], [.05, .035], '#2a5a7a', .03, flat=(1.4, .4, 1))
        for q in np.linspace(0, 1, 8): f.rod([(.08 + .5 * q, y + .06 + .4 * q * u, .02 - .06 * q), (.08 + .52 * q, y + .04 + .4 * q * u, -.22 - .06 * sin(q * pi))], [.045, .026], w if q < .4 else k, .02, mirror=True)
        f.rod([(0, y - .1, .06), (0, y - .22, .06)], .02, '#ffb43a', .01).ball((0, y - .3, .06), .085, '#ff7a1a', .01).rod([(0, y - .22, .06), (0, y - .17, .06)], [.03, .036], '#e8d8a8', .004); out.append(('fly%d' % i, f))
    return out
def badger():
    """Brock, a badger as big as a pony. Whoever sits on him steers."""
    g, k, w = '#a8a8b8', '#2c2834', '#ffffff'
    def body(ph, st=.24, y=.66, jaw=0., lunge=0., dip=0., legs=None):
        f = Flesh().rod([(0, y - .02, -.55), (0, y + .08, -.1), (0, y, .4)], [.3, .34, .28], g).rod([(0, y - .16, -.5), (0, y - .16, .4)], [.22, .2], k, .06); h = y + .02 - dip; z = .7 + lunge; f.rod([(0, y + .02, .5), (0, h + .06, z)], [.24, .19], g, .08).rod([(0, h + .04, z), (0, h - .06, z + .38)], [.19, .08], w, .04)
        f.rod([(.09, h + .16, z - .1), (.1, h + .08, z + .12), (.055, h - .02, z + .33)], [.07, .08, .05], k, .015, mirror=True).ball((0, h - .06, z + .46), .04, '#1a1418', .01).ball((.115, h + .1, z + .16), .022, '#ffd04a', .002, mirror=True).ball((.15, h + .2, z - .08), (.05, .06, .03), w, .015, mirror=True).rod([(0, h - .12, z + .05), (0, h - .15 - jaw, z + .32)], [.08, .04], k, .015)
        if jaw: [f.rod([(.04, h - .1, z + q), (.04, h - .17, z + q)], [.014, .002], '#fff4d8', .002, mirror=True) for q in (.24, .32)]
        f.rod([(0, y, -.82), (0, y - .02, -1.02)], [.1, .04], w, .05); f.rod([(.0, y + .4, -.12), (0, y + .42, .16)], .07, '#a8322a', .03, flat=(3.6, 1, 1)); f.rod([(-.34, y + .1, .02), (-.2, y + .36, .02), (0, y + .43, .02), (.2, y + .36, .02), (.34, y + .1, .02)], .035, '#d8a838', .01)
        L = legs or [pace(ph + q, st, .14) for q in (0, pi, pi * .5, pi * 1.5)]
        for x, zz, q in ((-.2, -.5, L[0]), (.2, -.5, L[1]), (-.2, .38, L[2]), (.2, .38, L[3])): leg(f, x, y - .1, zz, (q[0], zz + q[1]), .15, k, toe='#e8dcc0', bend=-.6 if zz < 0 else .4)
        return f
    return [('idle0', body(0, .0)), ('idle1', body(0, .0, .65, dip=.03))] + [('walk%d' % i, body(i, .28, .66 + .03 * sin(i * 2 / 6 * 2 * pi)) if 0 else body(i / 6 * 2 * pi, .28, .66 + .03 * sin(i / 3 * 2 * pi))) for i in range(6)] + [('bite0', body(0, 0, .62, 0, -.1, .04)), ('bite1', body(0, 0, .68, .14, .24, -.02)), ('hurt0', body(1, .1, .62, .1, -.05, -.16))]
def mire():
    """The Mother of the Marsh: a hill of mud and roots with too many eyes."""
    m, g, r = '#5a4a34', '#5a7a34', '#8a6a42'; rr = np.random.default_rng(3); eyes = [(-.75, 1.5, .7, .13), (-.35, 1.95, .75, .17), (.2, 1.75, .95, .12), (-.8, 1.0, .85, .1), (-.15, 1.35, 1.0, .15), (.4, 1.2, .95, .1)]
    def body(t, arms=0., mouth=.12, sag=0.):
        s = 1 - sag; b = .05 * sin(t); f = Flesh().rod([(0, .35, -.1), (0, 1.1 * s + b, 0), (0, 1.75 * s + b, .1)], [1.15, .95, .6], m, .1).rod([(-.7, .2, .5), (.7, .2, .5)], .45, m, .2).ball((0, 2.1 * s + b, .0), (.6, .35, .55), g, .12).rod([(-.5, 1.9 * s + b, .3), (-.7, 1.5 * s, .55), (-.7, 1.2 * s, .7)], [.18, .1, .03], g, .06)
        f.ball((-.25, .85 * s + b, .95), (.42, mouth, .35), '#2a0c14', .03, cut=True)
        for i in range(7): x = -.6 + i * .115; f.rod([(x, .85 * s + b + mouth * .9, 1.04), (x, .85 * s + b + mouth * .2, 1.06)], [.035, .004], '#f0e4c0', .003); f.rod([(x + .05, .85 * s + b - mouth * .9, 1.06), (x + .05, .85 * s + b - mouth * .2, 1.08)], [.035, .004], '#f0e4c0', .003)
        for i, (x, y, z, q) in enumerate(eyes): y = y * s + b; f.ball((x, y, z), q, '#e8e4a0' if not sag else '#7a7a4a', .02).ball((x - q * .42, y - .01, z + q * .62), q * .5, '#c83018' if not sag else '#3a2a1a', .002).ball((x - q * .62, y - .01, z + q * .95), q * .24, '#100404', .001)
        for sg in (-1, 1): a = arms; h = np.array([sg * (1.1 - .3 * a), .5 + 1.7 * a * (1 if arms <= 1 else 0) + b, .8 + .4 * a]); h = h if arms <= 1 else np.array([sg * .6, .25, 1.75]); f.rod([(sg * .7, 1.3 * s + b, .2), ((sg * .8 + h[0]) / 1.7, 1.25 * s + .5 * min(a, 1), .6), h], [.24, .17, .14], r, .08); [f.rod([h, h + [sg * .06 + (k - 1) * .13, -.12 + .1 * k, .24]], [.06, .015], r, .03) for k in range(3)]
        for i in range(16): a = i * 2.4; z = np.array([cos(a) * .8, (.5 + (i % 5) * .3) * s * (1 - sag), sin(a) * .7]); f.rod([z, z * [1.25, 1, 1.25] + [0, .14, 0], z * [1.35, 1, 1.35] + [0, -.1, 0]], [.05, .035, .01], r if i % 3 else g, .03)
        return f
    return [('idle%d' % i, body(i / 4 * 2 * pi)) for i in range(4)] + [('throw0', body(0, .9, .1)), ('throw1', body(1, 1., .22)), ('throw2', body(2, 2., .3)), ('hurt0', body(1, .3, .24, .08)), ('fall0', body(0, 0., .1, .35)), ('fall1', body(0, 0., .05, .6))]
def moth():
    """The Pale Queen: a moth as wide as a barn door."""
    w, c, o = '#d8ecc8', '#f4ead0', '#c85a8a'; out = []
    def body(u, legs=0., sag=0.):
        y = 1.4; f = Flesh().rod([(0, y + .3, .1), (0, y - .1, -.05), (0, y - .6, -.25)], [.26, .24, .1], c, .05).ball((0, y + .55, .2), (.2, .19, .2), c, .05).ball((.13, y + .58, .33), .085, '#3a1030', .004, mirror=True).ball((.15, y + .62, .4), .022, '#ffffff', .001, mirror=True).rod([(.05, y + .72, .22), (.2, y + .95, .34), (.42, y + 1.05, .42)], [.022, .034, .008], '#d8a04a', .01, mirror=True).rod([(0, y + .45, .38), (0, y + .28, .5), (0, y + .22, .4)], [.03, .02, .01], '#5a2a3a', .01)
        for a, L, R, col in ((.55, 1.5, .24, w), (.32, 1.55, .26, w), (.1, 1.4, .24, w), (-.25, 1.1, .22, '#b8dcb0'), (-.5, 1.25, .16, '#b8dcb0')):
            t = a + u * .75; f.rod([(.15, y + .2, .0), (.15 + cos(t) * L * .5, y + .2 + sin(t) * L * .5, -.06 - .25 * abs(u) * .5), (.15 + cos(t) * L, y + .2 + sin(t) * L, -.12 - .3 * u)], [.09, R, R * .7], col, .1, mirror=True, flat=(1, 1, .28))
        for a, d, r, col in ((.3 + u * .75, 1.05, .17, o), (.3 + u * .75, 1.05, .1, '#2a1030'), (-.38 + u * .75, .85, .13, o), (-.38 + u * .75, .85, .07, '#2a1030')): f.ball((.15 + cos(a) * d, y + .2 + sin(a) * d, .03 - .2 * u * d * .4 + (.02 if col != o else 0)), (r, r, .07), col, .004, mirror=True)
        for i in range(3): f.rod([(.14, y + .1 - i * .13, .15), (.32, y - .02 - i * .13, .35 + legs * .3), (.26, y - .3 - i * .12 + legs * .3, .42 + legs * .5)], [.04, .028, .01], '#8a6a5a', .01, mirror=True)
        return f
    return [('fly%d' % i, body(sin(i / 6 * 2 * pi))) for i in range(6)] + [('dust0', body(1., .4)), ('dust1', body(-.8, 1.)), ('hurt0', body(.9, -.3))]
ALL = dict(hare=(hare, dict(w=1.4, h=1.1, step=.012, foot=.2)), hound=(hound, dict(w=2.6, h=1.7, step=.018, foot=.3)), bat=(bat, dict(w=1.8, h=1.5, step=.015, foot=.2, yaw=-52)), magpie=(magpie, dict(w=1.8, h=1.3, step=.014, foot=.2, yaw=-30)), badger=(badger, dict(w=3., h=2., step=.024, foot=.4)), mire=(mire, dict(w=5., h=3.6, step=.045, foot=.6, yaw=-48, rough=.012, grain=.2)), moth=(moth, dict(w=4.8, h=4., step=.035, foot=.7, yaw=-50, grain=.06)))
