"""You, as you lie when your life has run out, and how you are taken: for map/src/fx/taken.js. The same face, hair and scarf as the life portrait (portrait/)."""
from common import *
GRAB, GONE = 5.2, 8.4   # seconds: the hand has hold of you; you are under
def you():
    f = Figure('you', 1.75, 1., gender=.6, age=.53, muscle=.5, weight=.3, morphs=('blink',)); f.skin('skin_young_caucasian_male.jpg', eye='bluegreen', brow='#3a2a1c', brows='eyebrow001', seed=5, pores=.5, tone=.92); f.hair('short02', '#33251a', 1.)
    trousers(f, fab('twill', '#2b2f38', seed=2, dirt=.4)); boots(f, '#1f1712', -4.6); shell(f, 'coat', torso(-1.4, 6.0, 4.3, .8), fab('wool', '#3a3f3c', seed=3, dirt=.35), .026, 8, 4., .012, puff=lambda q: .01 * np.clip((X(q) - 1.9) / .6, 0, 1)); shell(f, 'scarf', lambda q: (q[:, 1] > 5.05) & (np.hypot(q[:, 0], q[:, 2] - .15) < 1.4) & (q[:, 1] < 6.1), fab('knit', '#5e1218', seed=3), .036, 6, 5., .018)
    D = 9.; H = f.h
    def at(t, *k):   # a value that goes from one moment to the next
        ts = [a for a, _ in k]; return np.array([np.interp(t, ts, [np.atleast_1d(v)[i] for _, v in k]) for i in range(len(np.atleast_1d(k[0][1])))])
    def pose(t):
        t = min(t, D - .02); s = GRAB; jerk = pulse(t, s - .1, s + .25, .12)
        hy, hz = at(t, (0, (.115, 0)), (s, (.115, 0)), (s + .35, (.13, -.12)), (s + .8, (.13, -.16)), (s + 1.4, (.04, -.75)), (s + 2., (-.35, -1.2)), (s + 2.6, (-1.1, -1.38)), (GONE, (-2.6, -1.42))); tip = float(at(t, (0, 88), (s, 88), (s + .8, 84), (s + 1.4, 66), (s + 2., 34), (s + 2.6, 8), (GONE, 0))[0]); a = np.radians(tip)
        hips = np.array([0, hy + .03 * jerk, hz]); back = -np.array([0, np.cos(a), np.sin(a)]); spread = float(at(t, (0, 1), (s, 1), (s + .5, .35), (D, .3))[0])
        foot = lambda sg: dict(at=hips + back * (.83 if sg > 0 else .78) + [sg * (.09 + .09 * spread) + (.05 if sg < 0 else 0) * spread, max(0, .02 - (hips + back * .8)[1]) * (t < s + .8) * 1. + (.035 if t < s + .8 else -.06), 0], yaw=sg * 20 * spread, pitch=tip + 62, knee=(sg * .25, -np.sin(a), np.cos(a)))
        up = float(at(t, (0, 0), (s + 1.5, 0), (s + 2.3, 1), (D, 1))[0]); drag = hz + .62
        def arm(sg):
            lie = np.array([.44, .045, .60]) if sg > 0 else np.array([-.33, .045, .16]); z = min(lie[2], drag + (0 if sg > 0 else -.05)) if t > s else lie[2]; k = np.clip((t - s) / 1.2, 0, 1); p = np.array([lie[0] + (sg * .27 - lie[0]) * k, lie[1], lie[2] + (z + .28 * k - lie[2]) * k]); hi = hips + [sg * .2, 1.25, .12]; p = p + (hi - p) * up
            return dict(at=p, dir=(-sg * .25 * (1 - up), up, 1 - up * .8), palm=(0, -1 + .4 * up, .9 * up), grip=np.array((15, 22, 26, 30, 10)) + k * np.array((19, 12, 10, 8, 6)), elbow=(sg, .35, -.5), grab=False)
        lift = pulse(t, s, s + 1.2, .4); return dict(hips=hips, hipr=(tip, 3 * spread, 0), spine=(-8 * lift + 2 + 10 * up, 0, 5 * spread), neck=(-6 - 10 * lift, 14 * spread, 0), head=(-4 - 14 * lift, 24 * spread, 6 * spread), handL=arm(1), handR=arm(-1), footL=foot(1), footR=foot(-1), face=dict(blink=1.))
    return f, D, pose, {}
CAST = [you]
