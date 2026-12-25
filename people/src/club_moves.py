"""What the club's crowd does: dances in time with the music, and an evening at the bar. Built like crowd_moves.py, whose helpers and simpler moves it shares."""
from crowd_moves import *
import crowd_moves
def make(p):
    base, X = crowd_moves.make(p); H, seed = p['h'], sum(map(ord, p['name'])); k = H / 1.7; hip = H * .53; w = Wob(8., seed + 5); sg_ = 1 if seed % 2 else -1; rt, lt = ('R', 'L') if sg_ > 0 else ('L', 'R'); D = 8.
    M = {n: base[n] for n in ('walk', 'chat', 'cheer', 'clap', 'dance', 'sit')}; X = {n: X[n] for n in ('walk',)}
    glass = p.get('glass') # some of them never put their drink down (it is in the right hand)
    fl, fr = stand(H, .125 * k, 0, 14); feet = dict(footL=fl, footR=fr); hold = hd((-.20 * k, 1.13 * k, .30 * k), (.35, .1, 1), (.9, -.05, -.2), 'mug', elbow=(-.6, -1, -.4))
    side = lambda s, z=0: dict(at=((s * .125) * k, 0, z * k), yaw=s * 14)
    def heel(s, up, x=0., z=0.): return dict(at=((s * .125 + x) * k, .05 * k * up, z * k), yaw=s * 14, pitch=24 * up, knee=(s * .25, .2, 1))
    # groove: weight from foot to foot, shoulders answering, elbows in
    def groove(t):
        b = t / .5; q = s_(b / 4 * 1); e = float(np.tanh(2.2 * s_(b / 4)) / np.tanh(2.2)); dip = .5 - .5 * np.cos(TAU * b); up = max(0, e), max(0, -e); a = .10 * np.sin(TAU * b / 2)
        h = lambda s: hd((s * (.23 + .03 * dip) * k + .10 * e * k, (1.10 + a * s + .03 * dip) * k, (.24 + .10 * np.cos(TAU * b / 2) * s) * k), (-s * .35, .45, .9), (-s, .15, 0), 'mug', elbow=(s, -.7, -.4))
        return dict(hips=(.10 * e * k, hip - (.035 + .035 * dip) * k, .01 * k), hipr=(2, 9 * s_(b / 4 + .1), 6 * e), spine=(3 + 4 * dip, -15 * s_(b / 4 + .1), -9 * e), neck=(0, 0, 3 * e), head=(-3 + 7 * dip, 10 * s_(b / 8), 5 * e), shrugL=8 * up[0] + 5 * dip, shrugR=8 * up[1] + 5 * dip, handL=h(1), handR=h(-1), footL=heel(1, up[1]), footR=heel(-1, up[0]))
    M['groove'] = (4., 10, 8, groove)
    # hands: arms overhead, swaying with the chorus
    def hands(t):
        b = t / .5; e = s_(b / 4); dip = .5 - .5 * np.cos(TAU * b); h = lambda s: hd(((s * .21 + .20 * e) * k, (1.90 - .06 * abs(e) + .015 * dip) * k, .05 * k), (.55 * e, 1, .1), (-s * .25, 0, 1), 'spread' if s == sg_ else 'flat', elbow=(s, -.4, .1))
        return dict(hips=(-.075 * e * k, hip - (.03 + .02 * dip) * k, 0), hipr=(-1, 6 * e, -6 * e), spine=(-4, 4 * e, 9 * e), neck=(-4, 0, 0), head=(-9 + 4 * dip, 8 * s_(b / 8), 8 * e), shrugL=16, shrugR=16, handL=h(1), handR=h(-1), footL=heel(1, max(0, e) * .8), footR=heel(-1, max(0, -e) * .8))
    M['hands'] = (4., 10, 8, hands)
    # bounce: knees and one fist on the beat, changing sides every four
    def bounce(t):
        b = t / .5; d = abs(np.sin(np.pi * b)); s0 = 1 if (b % 8) < 4 else -1; k0 = float(ease(min(1, (b % 4) / .6))); mix = s0 * (2 * k0 - 1); pump = lambda s: (.5 + .5 * mix * s); U = lambda s: pump(s); h = lambda s: hd((s * (.27 - .03 * U(s)) * k, (1.02 + (.72 + .10 * d) * U(s) + .05 * d * (1 - U(s))) * k, (.20 - .02 * U(s)) * k), (s * .1 - s * .3 * (1 - U(s)), .35 + U(s), 1 - .7 * U(s)), (-s, 0, .2), 'fist', elbow=(s, -.45, -.3 + .3 * U(s)))
        return dict(hips=(0, hip - (.075 - .06 * d) * k, 0), hipr=(3, -8 * mix, 0), spine=(4 - 5 * d, 14 * mix, 0), neck=(0, 0, 0), head=(-6 + 9 * (1 - d), 6 * mix, 4 * mix), shrugL=10 * U(1), shrugR=10 * U(-1), handL=h(1), handR=h(-1), footL=heel(1, .7 * d), footR=heel(-1, .7 * d))
    M['bounce'] = (4., 10, 8, bounce)
    # slink: slow hips, one hand up the side and over the head
    def slink(t):
        u = t / 4.; e, g = s_(u * 2), c_(u * 2); r = .5 - .5 * c_(u); top = hd(((-sg_ * (.12 + .10 * r)) * k, (1.05 + .82 * r) * k, (.24 - .12 * r) * k), (-sg_ * (.1 - .5 * r), .5 + r, .8 - .7 * r), (0, .1 - .3 * r, -1 + 1.4 * r), elbow=(-sg_, -.5 + .3 * r, .1)); low = hd((sg_ * .20 * k + .05 * e * k, .94 * k, .10 * k), (-sg_ * .5, -.7, .5), (-sg_ * .8, 0, -.5), elbow=(sg_, -.1, -.6))
        return dict(hips=(.085 * e * k, hip - .045 * k - .012 * k * abs(g), .035 * g * k), hipr=(3 * g, 10 * e, 8 * e), spine=(-2 * g, -9 * e, -11 * e), neck=(-2, 0, 2 * e), head=(-6 - 5 * r, 12 * sg_ * r, 9 * e), **{'hand' + rt: top, 'hand' + lt: low}, footL=heel(1, max(0, e)), footR=heel(-1, max(0, -e)))
    M['slink'] = (4., 10, 8, slink)
    # at the bar: the bar is on their left, its edge 0.3 m away and 1.1 m high; nobody leans in the wrong place if they face along it
    def lean(t):
        g = pulse(t, 1., 3.4, .5); sp = pulse(t, 4.6, 6.4, .5); arm = hd((.36 * k ** .5, 1.135, .20 * k), (-.1, -.03, 1), (0, -1, 0), elbow=(1, .15, -.8)); free = down(-1, H); talk_ = hd((-.18 * k, 1.12 * k, .30 * k), (.35, .3, 1), (.5, .75, .1), elbow=(-.7, -1, -.2)); sip = hd((0, -.05 * k, .11 * k), (.9, .15, .3), (.1, .1, -1), 'mug', (-1, -.6, .1), **{'in': 'mouth'})
        R = track([(0, hold), (4.7, sip, .7), (6.5, hold, .7)], D, t, True) if glass else track([(0, free), (1.1, talk_, .6), (3.5, free, .8)], D, t, True)
        return dict(hips=(.06 * k + .008 * w('lx', t), hip - .022 * k, 0), hipr=(0, 8, -3), spine=(3 + .6 * breathing(w, t), -8 + 5 * w('ls', t), 5), neck=(1, 0, 0), head=(-1 - (6 * sp if glass else 0) - 5 * pulse(t, 3.4, 4.4, .3) + 3 * w('la', t), -16 + 14 * w('lb', t, .1, .3), -4), handL=arm, handR=R, footL=dict(at=(.13 * k, 0, .02 * k), yaw=14), footR=dict(at=(-.02 * k, .03 * k, .20 * k), yaw=-24, pitch=22))
    M['lean'] = (D, 5, None, lean)
    # standing with a drink, moving a little to the music
    def drink(t):
        sp = pulse(t, 2.6, 4.4, .5); nod = .5 - .5 * np.cos(TAU * t / .5); e = s_(t / 4); sip = hd((0, -.05 * k, .11 * k), (.9, .15, .3), (.1, .1, -1), 'mug', (-1, -.6, .1), **{'in': 'mouth'}); R = track([(0, hold), (2.8, sip, .7), (4.6, hold, .7)], D, t, True)
        return dict(hips=(.03 * e * k, hip - .015 * k, 0), hipr=(0, 3 * e, 2.5 * e), spine=(1, -4 * e, -3 * e), neck=(1, 0, 0), head=(-1 + 3 * nod * (1 - sp) - 6 * sp, 15 * w('da', t, .1, .3), 3 * e), handR=R, handL=hd((.19 * k, .97 * k, .09 * k), (-.45, -.5, .6), (-.7, 0, -.6), elbow=(1, -.1, -.7)) if seed % 2 else down(1, H), footL=heel(1, .5 * nod * (seed % 3 == 0)), footR=fr)
    M['drink'] = (D, 5, 16, drink)
    # on a bar stool: seat 0.78 m, feet on a rail at 0.28 m; the bar, 1.1 m high, is in front of them
    def perch(t):
        S = .78; g = pulse(t, .8, 3., .5); lf = pulse(t, 3.4, 5., .4); rest_ = lambda s: hd((s * .16, 1.135, .42), (-s * .5, -.05, 1), (0, -1, 0), elbow=(s * .9, -.4, -.3)); up = hd((sg_ * .2 * k, S + .55 * k, .34 * k), (-sg_ * .3, .4, 1), (-sg_ * .5, .8, 0), elbow=(sg_ * .8, -1, -.2)); sip = hd((0, -.05 * k, .11 * k), (.9, .15, .3), (.1, .1, -1), 'mug', (-1, -.6, .1), **{'in': 'mouth'}); one = track([(0, rest_(sg_)), (1., up, .6), (3.2, rest_(sg_), .8)], D, t, True); bar = hd((-.16, 1.16, .42), (.35, 0, 1), (.9, 0, -.2), 'mug', elbow=(-.9, -.4, -.3)); h = {1: rest_(1), -1: rest_(-1)}; h[sg_] = one
        if glass: h = {1: h[1], -1: track([(0, bar), (5.4, sip, .8), (7.1, bar, .7)], D, t, True)}
        return dict(hips=(0, S + .105 * k, 0), hipr=(1, 0, 0), spine=(9 - 9 * lf + .6 * breathing(w, t), 6 * w('pa', t), 0), neck=(1, 0, 0), head=(-3 - 9 * lf - 5 * pulse(t, 5.6, 7., .4) * bool(glass), 24 * w('pb', t, .1, .3), 5 * w('pc', t)), handL=h[1], handR=h[-1], footL=dict(at=(.12, .28, .30 * k), yaw=10), footR=dict(at=(-.12, .28, .27 * k), yaw=-12))
    M['perch'] = (D, 5, None, perch)
    if p['name'] == 'bartender': # behind the bar: shaking, pouring, handing over
        M['serve'] = base['serve']
        def shake(t):
            go = pulse(t, .2, 5., .4); s = go * np.sin(TAU * t * 2.); c = np.array([.05, 1.26, .32]) * k + np.array([.02, .05, .06]) * s * k; ax = rg.nz(np.array([.45, .8, .3])); put = pulse(t, 5.4, 7.6, .5); c = c + np.array([-.05, -.02, .16]) * put * k
            return dict(hips=(0, hip - .012 * k, 0), hipr=(0, 0, 0), spine=(4 + 2 * s + 7 * put, 6 * go, 0), neck=(2, 0, 0), head=(-2 + 5 * put, -12 * go + 10 * w('sa', t), 4 * go), handR=dict(at=c - ax * .055, dir=(.75, -.5, .4), up=ax, grip='glass', elbow=(-1, -.6, .1)), handL=dict(at=c + ax * .09, dir=(-.6, .55, -.1), palm=-ax + np.array([0, 0, -.25]), grip='glass', elbow=(1, -.5, -.1)), **feet)
        M['shake'] = (D, 10, None, shake)
    if p['name'] == 'dj': # at the decks: desk 1.0 m high in front; one hand on the headphone, one on the record
        def decks(t):
            nod = .5 - .5 * np.cos(TAU * t / .5); sc = pulse(t, 1., 4.4, .4) * np.sin(TAU * t * 1.); ph = pulse(t, 4.6, 7.4, .5); rec = hd((-.24 * k + .02 * sc, 1.04, .42 * k + .05 * sc), (.1, -.15, 1), (0, -1, 0), 'flat', elbow=(-1, -.5, -.3)); mix = hd((.10 * k, 1.05, .42 * k), (0, -.35, 1), (0, -1, 0), 'pinch', elbow=(1, -.6, -.3)); arm = hd((.26 * k, 1.84 * k, .12 * k), (.1, 1, .1), (-.2, 0, 1), 'spread', elbow=(1, -.4, .1)); L = track([(0, mix), (4.8, arm, .7), (7.2, mix, .7)], D, t, True)
            return dict(hips=(.02 * s_(t / 4) * k, hip - (.02 + .02 * nod) * k, 0), hipr=(4, 0, 2 * s_(t / 2)), spine=(9 - 7 * ph, 6 * s_(t / 4), 0), neck=(4 - 4 * ph, 0, 0), head=(4 + 9 * nod - 9 * ph, 10 * w('ja', t, .1, .3), 0), handR=rec, handL=L, footL=heel(1, .6 * nod), footR=fr)
        M['decks'] = (D, 10, 16, decks)
    # on the balcony: both forearms on a rail 1.05 m high in front of them, now and then a wave down to the floor
    def rail(t):
        g = pulse(t, 2.2, 4.6, .5); nod = .5 - .5 * np.cos(TAU * t / .5); r = lambda s: hd((s * .10, 1.095, .40), (-s * .75, -.05, .6), (0, -1, 0), elbow=(s, -.15, -.3)); up = hd((-.30 * k + .07 * k * s_(t * 1.5), 1.62 * k, .34 * k), (-.1 + .4 * s_(t * 1.5), 1, .2), (0, -.1, 1), 'flat', elbow=(-1, -.6, .1)); cup = hd((-.12, 1.17, .42), (.5, 0, 1), (.9, 0, -.4), 'mug', elbow=(-1, -.3, -.2))
        R = track([(0, cup if glass else r(-1)), (2.4, up, .7), (4.8, cup if glass else r(-1), .8)], D, t, True) if not glass else cup
        return dict(hips=(.02 * s_(t / 4) * k, hip - .03 * k, -.10 * k), hipr=(12, 0, 2 * s_(t / 4)), spine=(20 - 6 * g, 4 * s_(t / 8), 0), neck=(-3, 0, 0), head=(-9 + 4 * nod, 18 * w('ra', t, .1, .25), 3 * s_(t / 4)), handL=r(1), handR=R, footL=dict(at=(.11 * k, 0, -.10 * k), yaw=10), footR=dict(at=(-.13 * k, .02 * k, -.30 * k), yaw=-12, pitch=18))
    M['rail'] = (D, 5, 16, rail)
    if glass: # the glass stays upright, whatever the rest of them does
        def keep(name, y=1.13, z=.30, x=-.20, swing=.03):
            dur, fps, beats, fn = M[name]
            def held(t): d = fn(t); hx, hy, hz = d['hips']; d['handR'] = hd((x * k + hx + swing * k * s_(t / 2), y * k + (hy - hip) * .8, z * k + hz), (.35, .1, 1), (.9, -.05, -.2), 'mug', elbow=(-.6, -1, -.4)); d.pop('shrugR', 0); return d
            M[name] = (dur, fps, beats, held)
        for n in ('walk', 'groove', 'slink', 'dance', 'chat'): keep(n)
        for n in ('hands', 'bounce', 'cheer', 'clap'): keep(n, 1.36, .30, -.24)
        def sit(t, fn=M['sit'][3]): sp = pulse(t, 4.8, 6.6, .5); d = fn(t); low = hd((-.20 * k, .46 + .36 * k, .32 * k), (.35, .1, 1), (.9, -.05, -.2), 'mug', elbow=(-.7, -1, -.3)); sip = hd((0, -.05 * k, .11 * k), (.9, .15, .3), (.1, .1, -1), 'mug', (-1, -.6, .1), **{'in': 'mouth'}); d['handR'] = track([(0, low), (5., sip, .7), (6.8, low, .7)], D, t, True); return d
        M['sit'] = (D, 6, None, sit)
    name = p['name']
    if name == 'singer': # a microphone in her right hand
        def sing(t):
            b = t / .5; e = s_(b / 8); dip = .5 - .5 * np.cos(TAU * b); mic = hd((-.015 * k, -.055 * k, .085 * k), (.55, .75, .2), (.4, -.1, -1), 'fist', elbow=(-.5, -1, .15), **{'in': 'mouth'}); out = [hd((.42 * k, 1.20 * k, .30 * k), (.4, .3, 1), (-.2, .9, -.1), 'rest', elbow=(1, -.7, -.2)), hd((.30 * k, 1.86 * k, .10 * k), (.15, 1, .1), (-.2, 0, 1), 'spread', elbow=(1, -.4, .1)), hd((.24 * k, 1.12 * k, .24 * k), (-.35, .45, .9), (-1, .15, 0), 'mug', elbow=(1, -.7, -.4)), hd((.20 * k, 1.36 * k, .50 * k), (.1, .15, 1), (0, -.9, .1), 'point', elbow=(1, -.5, 0))]
            L = track([(0, out[0]), (2., out[2], .6), (4., out[1], .6), (6., out[3], .5), (7.4, out[0], .6)], D, t, True)
            return dict(hips=(.09 * e * k, hip - (.03 + .025 * dip) * k, 0), hipr=(2, 8 * e, 6 * e), spine=(2 - 6 * pulse(t, 4., 5.8, .4), -8 * e, -8 * e), neck=(0, 0, 0), head=(-4 + 4 * dip - 8 * pulse(t, 4., 5.8, .4), 14 * s_(t / 8), 5 * e), handR=mic, handL=L, footL=heel(1, max(0, e)), footR=heel(-1, max(0, -e)))
        return {'sing': (D, 10, 16, sing)}, {}
    if name in ('guitarist', 'keytar'):
        R_, o_ = np.array(p['slung'][0]), np.array(p['slung'][1]); on = lambda q: R_ @ np.array(q, float) + o_; ch = lambda q, d, n, g, el: {'in': 'chest', 'at': on(q), 'dir': R_ @ np.array(d, float), 'palm': R_ @ np.array(n, float), 'grip': g, 'elbow': el}
        def play(t, solo=False):
            b = t / .5; e = s_(b / 8); dip = .5 - .5 * np.cos(TAU * b); st = np.sin(TAU * b * (1 if name == 'guitarist' else .5))
            if name == 'guitarist': y = track([(i * 1., v, .25) for i, v in enumerate((.44, .36, .48, .40, .44, .30, .36, .52) if not solo else (.22, .30, .20, .26, .18, .24, .32, .20))], D, t); L = ch((-.004, y, -.012), (1, .15, .1), (0, .1, 1), (46, 52, 56, 58, 12), (.6, -1, .1)); R = {'in': 'chest', 'at': on((.012 * st, -.03, .06)), 'dir': (.85, -.42 + .10 * st, .05), 'palm': (.1, .1, -1), 'grip': 'pinch', 'elbow': (-1, -.5, .1)}
            else: y = track([(i * 1., v, .3) for i, v in enumerate((-.02, .10, -.10, .06, .14, 0., -.14, .04))], D, t); L = ch((.05, .44, .0), (1, .1, .1), (0, .1, 1), 'mug', (.7, -1, .1)); R = ch((.03, y, .050 + .006 * st), (-1, .15, -.10), (0, 0, -1), 'claw', (-1, -.4, .2))
            return dict(hips=(.05 * e * k, hip - (.035 + .025 * dip) * k, 0), hipr=(-4 if solo else 1, 5 * e, 3 * e), spine=(-9 if solo else 3, -5 * e, -3 * e), neck=(-2 if solo else 4, 0, 0), head=(-12 + 4 * dip if solo else 2 + 8 * dip, 14 * s_(t / 8 + .2), 5 * e), handL=L, handR=R, footL=heel(1, .6 * dip), footR=dict(at=(-.16 * k, 0, .10 * k), yaw=-22))
        return {'play': (D, 10, 16, play), 'solo': (D, 10, 16, lambda t: play(t, True))}, {}
    if name == 'bartender': return {n: M[n] for n in ('serve', 'shake', 'chat', 'drink')}, {}
    if name == 'dj': return {n: M[n] for n in ('decks', 'hands', 'groove')}, {}
    return M, X
rest = crowd_moves.rest
