"""How the arm moves: bend, sideways bend and twist along its length, as functions of time in seconds. Run it to list when things happen."""
import numpy as np
from arm import SIZE, LEN, UNDER, radius
from rig import JOINT, N
from sdf import smooth
FPS = 30; DS = np.diff(JOINT); SJ = JOINT[:-1]; R = radius(SJ); U = np.clip((SJ - UNDER) / (LEN - UNDER), -1, 1); LIVE = smooth(-.06, .10, U); TAU = 2 * np.pi
ease = lambda a, b, t: float(smooth(a, b, t)); LOOP, DEEP = 10., -6.75
curl = lambda k, start=.58: k * smooth(start, min(start + .30, .98), U) / (R + .075)
def pose(kx, ky, tw, z=0.):
    """Limits the bend to what flesh that thick can do, and turns it into a small rotation per bone."""
    lim = .62 / (R + .03); m = np.hypot(kx, ky); f = lim * np.tanh(m / lim) / np.maximum(m, 1e-9); return np.stack([kx * f * LIVE, ky * f * LIVE, tw * LIVE], 1) * DS[:, None], (0., 0., z)
def swayk(t):
    p = t / LOOP; w = lambda n, lag, ph=0.: np.sin(TAU * (n * p - lag * U + ph)); g = .35 + .9 * np.clip(U, 0, 1)
    kx = .10 * np.sin(np.pi * np.clip(U, 0, 1) * 1.6 + .2) - .10 + .33 * g * w(1, .75) + .30 * np.clip(U, 0, 1) ** 1.5 * w(2, 1.2, .3) + curl(.36 + .17 * np.sin(TAU * (p + .15)) + .06 * np.sin(TAU * (3 * p + .4))); ky = .27 * g * w(1, .6, .28) + .26 * np.clip(U, 0, 1) * w(2, 1.0, .1); tw = .13 * np.sin(TAU * (p + .55)) + .10 * np.clip(U, 0, 1) * w(2, .5, .7); return np.stack([kx, ky, tw])
mix = lambda a, b, e: a * (1 - e) + b * e; go = lambda k, z=0.: pose(*k, z)
def sway(t): return go(swayk(t))
def rise(t):
    """The curled tip breaks the surface first, climbs, then opens out."""
    e = ease(.6, 5.2, t); z = DEEP * (1 - (.30 * ease(.0, 2.4, t) + .70 * ease(1.5, 5.6, t))); wob = np.sin(TAU * (t * .45 - U * .9)); k = np.stack([curl(.62, .50) - .06 + .20 * U * wob, .22 * U * np.sin(TAU * (t * .38 - U * .7) + 1), .12 * np.sin(t * 1.1) + 0 * U]); return go(mix(k, swayk(t - 6), e * e), z)
def sink(t):
    e = ease(0, 2.8, t); z = DEEP * ease(.8, 6, t) ** 1.15; wob = np.sin(TAU * (t * .5 - U * 1.1)); k = np.stack([curl(.16 + .30 * ease(3.2, 5.2, t), .66) + .03 + .26 * U * wob, .20 * U * np.sin(TAU * (t * .42 - U * .8) + 2), .16 * np.sin(t * .9 + 1) + 0 * U]); return go(mix(swayk(t), k, e), z)
def peek(t):
    """Just the tip, feeling about."""
    up = ease(.2, 2.4, t) * (1 - ease(5.2, 7.6, t)); z = DEEP + 2.35 * up; tip = np.clip((U - .55) / .45, 0, 1); return go(np.stack([curl(.34 + .24 * np.sin(t * 1.5 - .8), .68) + .30 * tip * np.sin(t * 1.9 - tip * 3), .75 * tip * np.sin(t * 1.35 - tip * 2.4), .35 * tip * np.sin(t * .8)]), z)
def slap(t):
    """Rears back, then comes down flat on the water and drags itself up again."""
    back = ease(.1, 1.35, t) * (1 - ease(1.25, 2.2, t)); hit = ease(1.25, 2.70, t) * (1 - ease(3.0, 5.3, t)); b = max(ease(0, .9, t) * (1 - ease(3.8, 6, t)), 0); front = smooth(-.05, .06, U) * smooth(.45, .20, U); whip = np.sin(np.clip((t - 1.4) / 1.3, 0, 1) * np.pi) * smooth(.35, 1, U)
    k = np.stack([-.20 * back * smooth(0, .2, U) * smooth(1, .55, U) + curl(.22 * back, .66) + HIT * hit * front - .40 * whip - LAY * hit * smooth(.18, .34, U) * smooth(.62, .46, U), .05 * np.sin(t * 2) * U, .10 * np.sin(t) * U]); return go(mix(swayk(t if t < 3 else t - 6), k, b))
HIT, LAY = 2.41, .85
at = lambda fn, was, now: lambda t: fn(t * was / now)                                      # played faster or slower than worked out
CLIPS = [('peek', 7., at(peek, 7.8, 7.), False), ('rise', 4., at(rise, 6, 4.), False), ('sway', 8., at(sway, LOOP, 8.), True), ('slap', 5.2, at(slap, 6, 5.2), False), ('sink', 3.6, at(sink, 6, 3.6), False)]
def line(rot, off):
    """Joint positions, for checking: x, y, height."""
    from scipy.spatial.transform import Rotation as Q
    p = np.array([0, 0, -UNDER]) + off; A = Q.identity(); P = [p]
    for r, d in zip(rot, DS): A = A * Q.from_rotvec(r); p = p + A.apply([0, 0, d]); P.append(p)
    return np.array(P)
def fit():
    """Finds the bend that lays the outer half along the water."""
    from scipy.optimize import minimize
    global HIT, LAY
    def miss(x): global HIT, LAY; HIT, LAY = x; p = line(*slap(2.85)); o = U > .35; return ((p[1:][o, 2] - .55 * R[o]) ** 2).mean()
    b = min((minimize(miss, (h, l), method='Nelder-Mead') for h in (.9, 1.3, 1.8) for l in (.2, .8)), key=lambda q: q.fun); print('best HIT, LAY', b.x.round(3), 'miss', b.fun ** .5); HIT, LAY = b.x
if __name__ == '__main__':
    import sys
    if 'fit' in sys.argv: fit()
    RR = np.r_[R, .012]
    for n, d, fn, loop in CLIPS:
        T = np.arange(0, d + 1e-6, 1 / FPS); L = np.array([line(*fn(t)) for t in T]) * SIZE; top = (L[..., 2] + RR * SIZE).max(1); base = L[:, 0, 2].max(); ang = np.array([np.degrees(np.linalg.norm(fn(t)[0], axis=1)).max() for t in T[::5]]).max(); out = L[:, 12:, :]; low = (out[..., 2] - RR[12:] * SIZE).min(1)
        print(f'{n}: top {top.min():.2f} to {top.max():.2f}, starts {top[0]:.2f}, ends {top[-1]:.2f}; surface crossed at', [round(float(T[i]), 2) for i in np.nonzero(np.diff(np.sign(top)))[0]], f'; reach front {-L[..., 1].min():.2f} back {L[..., 1].max():.2f} side {np.abs(L[..., 0]).max():.2f}; base top {base:.2f}; worst bend per bone {ang:.0f}; fastest point {(np.linalg.norm(np.diff(L, axis=0), axis=2).max() * FPS):.1f} m/s')
        if n == 'slap': print('   lowest free part', [(round(float(t), 1), round(float(x), 2)) for t, x in zip(T[::6], low[::6])])
    j = lambda a, b: np.abs(a[0] - b[0]).max(); print('joins', j(rise(6), sway(0)), j(slap(0), sway(0)), j(slap(6), sway(0)), j(sink(0), sway(0)))
