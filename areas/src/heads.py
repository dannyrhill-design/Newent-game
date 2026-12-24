"""The five scarecrows' heads, carved fine and baked. Metres, with the turning point of the neck at nought."""
import sys, numpy as np
from sculpt import *
TAU = 2 * np.pi
C = np.array([0, -.012, .115])      # middle of the head


def weave(v, n, a, size=.0042):
    """Coarse sacking: threads over and under. Returns height 0..1."""
    u = v @ a[0] / size; w = v @ a[1] / size; o = (np.floor(u) + np.floor(w)) % 2; return np.where(o > 0, np.abs(np.sin(np.pi * u)), np.abs(np.sin(np.pi * w)))


def around(v): return np.stack([np.arctan2(v[:, 0], -(v[:, 1])) * .115, v[:, 2]], 1)


def gather(c, r=.062, z=0.):
    """A sack drawn in with cord at the neck, its loose end flaring over the collar."""
    q = np.random.default_rng(3)
    for i in range(22): a = TAU * i / 22 + q.normal(0, .05); d = V(np.sin(a), -np.cos(a), 0); l = q.uniform(.045, .08); c.tube([d * .040 + V(0, 0, .035 + z), d * (r * .62) + V(0, 0, z), d * (r + .034) + V(0, 0, z - l)], [.013, .009, .007], .007)
    for k in (-.006, .004): c.tube([(np.sin(t) * (r * .62 + .012), -np.cos(t) * (r * .62 + .012), z + k + .003 * np.sin(3 * t)) for t in np.linspace(0, TAU, 40)], [.0052] * 40, .002)


TAU = 2 * np.pi
def cross_stitch(c, a, b, r=.0026): c.tube([a, (np.asarray(a) + b) / 2 + V(0, -.004, 0), b], [r] * 3, .001)


def front(c, x, z):
    """How far forward the surface is at (x, z): y."""
    i = int(round((x - c.lo[0]) / c.h)); k = int(round((z - c.lo[2]) / c.h)); q = np.flatnonzero(c.f[i, :, k] < 0); return float(c.lo[1] + q[0] * c.h) if len(q) else 0.


def dirt(v, n, p, c, seed, damp=.5):
    g = noise(v, .06, seed, 4) * .5 + .5; c = c * (.72 + .5 * g)[:, None]; c = mix(c, (.07, .055, .04), np.clip(-p, 0, 1) * .65 + st(.55, .9, noise(v * [1, 1, .3], .04, seed + 1, 3) * .5 + .5) * .5); return mix(c, (.20, .23, .11), damp * st(.45, .8, noise(v, .08, seed + 2, 4) * .5 + .5 + .25 * n[:, 2]))


def sack():
    c = Clay((-.19, -.20, -.10), (.19, .18, .31), .0020); c.ball(C + [0, .0, .015], (.108, .118, .138), k=.02); c.ball(C + [0, -.02, -.055], (.088, .092, .070), k=.05); c.ball((.02, .02, .245), (.05, .05, .035), k=.05); c.cone((0, 0, .06), (0, 0, -.02), .075, .045, .04); gather(c)
    c.muscle((0, -.118, .16), (.002, -.130, .098), .016, .016, .03); c.muscle((-.075, -.105, .158), (.07, -.108, .166), .014, .013, .04)
    for s, r in ((1, .023), (-1, .019)): p = V(s * .041, front(c, s * .041, .132), .130); c.ball(p + V(0, .006, 0), (r, .022, r * .8), k=.012, op='sub')
    x = np.linspace(-.062, .066, 15); z = .052 + .016 * (x / .06) ** 2 + .006 * np.sin(x * 60); y = np.array([front(c, a, b) for a, b in zip(x, z)]); c.tube(np.stack([x, y + .003, z], 1), [.0046] * 15, .004, 'sub')
    for i in range(1, 14): c_ = np.array([x[i], y[i] - .0025, z[i]]); l = .013 + .004 * (i % 3); cross_stitch(c, c_ + [-.004, 0, l], c_ + [.004, 0, -l])
    for a, b in zip(np.linspace(.24, .06, 12), range(12)): Y_ = front(c, .072, a); c_ = np.array([.072, Y_, a]); cross_stitch(c, c_ + [-.011, -.0015, .002], c_ + [.012, .002, -.002], .0020)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); u = around(v); sk = noise(v, .10, 2, 2) * .012; th = np.c_[u + sk[:, None], u[:, :1] * 0]; h = weave(th, n, np.array([[.94, .34, 0], [-.34, .94, 0]])); fold = noise(v * [1, 1, .30], .030, 7, 3); v = v + n * ((h - .5) * .0011 + fold * .0030 * st(.20, .02, np.abs(v[:, 2] - .24) * .5))[:, None]; n = normals(v, f); p = proud(v, f, n, 10, .003)
    col = np.array([.60, .50, .35]) * (.45 + .70 * h)[:, None]; twine = (np.abs(v[:, 2]) < .013) & (np.hypot(v[:, 0], v[:, 1]) > .045); black = _near(v, [(a + [0, 0, 0]) for a in np.stack([x, y - .003, z], 1)], .020) & (p > .25); col[black] = (.06, .05, .045); col[twine] = (.42, .33, .20); col = dirt(v, n, p, col, 4)
    for s, r in ((1, .023), (-1, .019)): d = np.hypot((v[:, 0] - s * .041) / r, (v[:, 2] - .130) / (r * .8)); col = mix(col, (.02, .016, .013), st(1.45, .85, d + .2 * noise(v, .01, 9, 2)) * (v[:, 1] < -.04)); run = np.exp(-((v[:, 0] - s * .041 - .004 * np.sin(v[:, 2] * 90)) / .010) ** 2) * st(.03, .11, v[:, 2]) * (v[:, 2] < .13) * (v[:, 1] < -.03); col = mix(col, (.05, .035, .028), run * .6)
    return v, f, dict(paint=np.clip(col, 0, 1)), np.full(len(v), .95), None, _low(c)


def _near(v, pts, r):
    from scipy.spatial import cKDTree; return cKDTree(np.asarray(pts)).query(v)[0] < r


def _low(c):
    from skimage.measure import marching_cubes; v, f, _, _ = marching_cubes(np.pad(c.f, 1, constant_values=.2)[::2, ::2, ::2], .002, spacing=(c.h * 2,) * 3); return biggest((v + c.lo - c.h).astype(np.float32), f.astype(np.int32))


def turnip():
    c = Clay((-.19, -.20, -.12), (.19, .19, .34), .0020); o = C + [0, 0, .01]; c.ball(o, (.128, .122, .112), k=.02); c.ball(o + [0, 0, -.05], (.095, .092, .085), k=.05); c.tube([(0, 0, -.01), (.006, -.004, -.05), (-.002, .004, -.10)], [.045, .022, .007], .03)
    for i, (a, l) in enumerate(((.3, .10), (1.6, .06), (2.7, .085), (4.0, .11), (5.1, .05), (5.9, .075))): d = V(np.sin(a), -np.cos(a), 0); c.tube([V(0, 0, .215) + d * .012, V(0, 0, .25) + d * .024, V(0, 0, .215 + l) + d * (.03 + l * .3)], [.013, .009, .004], .008)
    c.muscle((-.085, -.10, .168), (-.008, -.122, .150), .017, .016, .02); c.muscle((.085, -.10, .168), (.008, -.122, .150), .017, .016, .02); c.ball(o + [0, .010, -.012], (.098, .093, .082), k=.004, op='sub')
    for s in (-1, 1):
        for t in np.linspace(0, 1, 7): c.cone((s * (.020 + .048 * t), -.20, .134 + .020 * t), (s * (.020 + .044 * t), -.045, .134 + .018 * t), .004 + .013 * np.sin(np.pi * min(t * .8 + .2, 1)), .004 + .010 * np.sin(np.pi * min(t * .8 + .2, 1)), .002, 'sub')
    c.cone((0, -.20, .100), (0, -.05, .100), .010, .008, .004, 'sub'); c.cone((.004, -.20, .112), (.004, -.05, .112), .005, .005, .004, 'sub')
    for x in np.linspace(-.075, .075, 27): z = .050 + .030 * (abs(x) / .075) ** 1.7; c.cone((x, -.20, z), (x * .9, -.045, z), .0135 - .06 * abs(x) ** 1.0 * .9 + .0, .011 - .06 * abs(x), .003, 'sub')
    for i, x in enumerate((-.052, -.034, -.013, .010, .030, .050)):  # crooked pegs for teeth
        z = .050 + .030 * (abs(x) / .075) ** 1.7; up = i % 2; y = -.098 + .35 * x * x * 10; c.tube([(x, y, z + (.022 if up else -.022)), (x + .002, y - .004, z + (-.004 if up else .005))], [.0075, .0045], .002)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); a = np.arctan2(v[:, 0], v[:, 1]); wr = noise(np.stack([np.sin(a) * .12, np.cos(a) * .12, v[:, 2] * 3.2], 1), .035, 5, 4); ring = noise(np.stack([a * .02, v[:, 2] * 1., v[:, 2] * 0], 1), .012, 6, 2); r = np.hypot(v[:, 0], v[:, 1]); out = st(.6, 1.1, (n * (v - o)).sum(1) / np.maximum(np.linalg.norm(v - o, axis=1), 1e-6) + .3); v = v + n * ((wr * .0040 - np.abs(ring) * .0014) * out)[:, None]; n = normals(v, f); p = proud(v, f, n, 12, .003)
    top = st(.10, .19, v[:, 2] + .025 * noise(v, .05, 8, 3)); col = mix((.60, .53, .36), (.29, .13, .20), top * .9); col = mix(col, (.30, .20, .11), st(.1, .6, noise(v, .03, 10, 3)) * .55); inner = np.linalg.norm((v - o - [0, .010, -.012]) / [.106, .101, .090], axis=1) < 1.0; col = mix(col, (.10, .06, .03), inner * .9); cut = ((np.linalg.norm((v - o) / [.126, .120, .110], axis=1) < .985) & (v[:, 1] < -.05) & ~inner); col = mix(col, (.42, .30, .15), cut * .7); stem = v[:, 2] > .232; col[stem] = (.36, .33, .17); col = dirt(v, n, p, col, 14, .35); col = mix(col, (.05, .045, .04), st(.5, .85, noise(v, .025, 15, 3) * .5 + .5) * .7); return v, f, dict(paint=np.clip(col, 0, 1)), np.clip(.70 + .2 * wr, 0, 1), None


def pumpkin():
    c = Clay((-.23, -.22, -.08), (.23, .22, .36), .0023); o = V(0, -.005, .118)
    for i in range(11): a = TAU * i / 11 + .28; d = V(np.sin(a), -np.cos(a), 0); c.ball(o + d * .072, (.088, .088, .122 - .010 * (i % 3)), k=.012)
    c.ball(o, (.10, .10, .10), k=.02); c.ball(o + [.03, 0, .125], (.05, .05, .030), k=.04, op='sub'); c.ball(o + [0, 0, .012], (.128, .124, .098), k=.004, op='sub'); c.tube([(.02, 0, .205), (.018, .004, .245), (.045, .010, .285), (.085, .004, .298)], [.030, .017, .015, .019], .022)
    for s in (-1, 1):
        for t in np.linspace(0, 1, 9): w = .018 * (1 - abs(2 * t - 1) ** 1.4) + .003; c.cone((s * (.024 + .060 * t), -.23, .128 + .038 * t - .02 * np.sin(np.pi * t)), (s * (.022 + .054 * t), -.07, .128 + .036 * t - .02 * np.sin(np.pi * t)), w, w * .9, .002, 'sub')
    c.cone((0, -.23, .098), (0, -.07, .098), .009, .009, .003, 'sub'); c.cone((.007, -.23, .110), (.005, -.07, .110), .006, .006, .003, 'sub')
    X_ = np.linspace(-.105, .105, 33)
    for i, x in enumerate(X_):
        z = .042 + .050 * (abs(x) / .105) ** 1.8; w = .021 * np.sqrt(max(1 - (x / .112) ** 2, .02)); tooth = (i // 4) % 2; lo_, hi_ = z - w * (.25 if tooth else 1), z + w * (1 if tooth else .35)
        for zz in np.linspace(lo_, hi_, 4): c.cone((x, -.24, zz), (x * .9, -.05, zz), .0050, .0050, .001, 'sub')
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); v[:, 2] -= .020 * st(.05, .16, v[:, 0]) * st(.02, .20, v[:, 2]); n = normals(v, f); g = noise(v, .05, 5, 4); v = v + n * (g * .0024 + noise(v, .012, 6, 2) * .0006)[:, None]; n = normals(v, f); p = proud(v, f, n, 14, .004)
    q = (v - o) @ np.eye(3); r = np.linalg.norm(q / [.155, .155, .118], axis=1); a = np.arctan2(q[:, 0], -q[:, 1]); inner = np.linalg.norm((q - [0, 0, .012]) / [.137, .133, .107], axis=1) < 1; col = mix((.62, .27, .06), (.52, .36, .13), noise(np.stack([a * .1, v[:, 2] * .3, a * 0], 1), .02, 7, 3) * .5 + .5); col = mix(col, (.30, .36, .16), st(.1, .7, noise(v, .09, 8, 3) + .3 * (v[:, 0] > .06)) * .6); rot = st(.52, .70, noise(v, .07, 9, 4) * .5 + .5 + .16 * st(.08, .0, v[:, 2])); col = mix(col, (.13, .085, .05), rot * .85); col = mix(col, (.62, .62, .55), st(.62, .74, noise(v, .035, 10, 3) * .5 + .5) * rot * .7); col = mix(col, (.11, .07, .03), inner * .92); stalk = v[:, 2] > .235; col = mix(col, (.33, .31, .18), stalk * 1.); return v, f, dict(paint=np.clip(dirt(v, n, p, col, 24, .3), 0, 1)), np.clip(.55 + .3 * rot + .3 * inner, 0, 1), None


def doll():
    c = Clay((-.19, -.19, -.13), (.19, .20, .33), .0019); c.ball(C + [0, 0, .015], (.094, .108, .122), k=.02); c.ball(C + [0, -.022, -.045], (.080, .082, .070), k=.05); c.ball((0, -.092, .018), (.026, .022, .020), k=.03); c.cone((0, .0, .05), (0, .0, -.05), .050, .046, .03)
    for s in (-1, 1): c.ball((s * .050, -.084, .062), (.032, .026, .030), k=.03); c.ball((s * .037, -.112, .118), (.026, .017, .018), k=.018, op='sub')
    c.muscle((0, -.112, .125), (0, -.126, .080), .009, .012, .018); c.ball((0, -.128, .079), (.012, .011, .009), k=.012); c.muscle((-.017, -.112, .050), (.017, -.112, .050), .0055, .010, .006, (0, 1, 0)); c.muscle((-.013, -.110, .041), (.013, -.110, .041), .0055, .010, .006)
    c.ball((-.037, -.095, .118), .0165, k=.003); hole = V(.037, -.095, .118); c.ball(hole, (.019, .040, .016), k=.003, op='sub')
    for a, b in (((.05, -.13, .135), (.085, -.06, .20)), ((.055, -.13, .105), (.075, -.07, .03)), ((.03, -.14, .14), (.012, -.12, .215))):  # cracks from the empty eye
        t = np.linspace(0, 1, 9); P = np.array(a) + (np.array(b) - a) * t[:, None]; P[:, 0] += .005 * np.sin(t * 17); P[:, 1] = [front(c, x, z) for x, z in P[:, [0, 2]]]; c.tube(P, .0030 * (1.1 - t), .001, 'sub')
    # headscarf: over the hair, tied under the chin
    S_ = Clay((-.19, -.19, -.13), (.19, .20, .33), .0019); S_.ball(C + [0, .022, .024], (.117, .122, .136), k=.02); S_.ball((0, .050, .02), (.090, .070, .085), k=.06); S_.muscle((0, .07, .02), (0, .115, -.10), .085, .020, .05); S_.ball(C + [0, -.085, -.005], (.083, .110, .116), k=.012, op='sub'); S_.ball(C + [0, 0, .015], (.098, .112, .126), k=.004, op='sub')
    for s in (-1, 1): S_.tube([(s * .088, -.030, .075), (s * .074, -.055, .020), (s * .040, -.080, -.014), (0, -.090, -.026)], [.020, .017, .014, .013], .014); S_.muscle((s * .005, -.098, -.028), (s * .048, -.108, -.088), .020, .006, .008)
    S_.ball((0, -.100, -.026), (.017, .015, .014), k=.006); sf = S_.f.copy(); face = c.f.copy(); c.f = np.minimum(c.f, S_.f)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); i = np.clip(np.round((v - c.lo) / c.h).astype(int), 0, np.array(c.f.shape) - 1); scarf = sf[tuple(i.T)] < face[tuple(i.T)]
    w = weave(np.c_[around(v), v[:, :1] * 0], n, np.array([[.8, .6, 0], [-.6, .8, 0]]), .0030); a = np.arctan2(v[:, 0], v[:, 2] + .03); fold = noise(np.stack([a * .13, v[:, 1] * .22, v[:, 2] * .22], 1), .030, 3, 3); v = v + n * np.where(scarf, fold * .0045 + w * .0004, 0)[:, None]; n = normals(v, f); p = proud(v, f, n, 10, .003); x, y, z = v.T
    por = np.tile([.80, .76, .68], (len(v), 1)); cr = np.exp(-(noise(v, .028, 5, 2) / .030) ** 2) * st(-.2, .4, noise(v, .09, 6, 2)); por = mix(por, (.20, .15, .11), cr * .75)
    for s in (-1, 1): por = mix(por, (.66, .28, .24), .55 * np.exp(-(((x - s * .052) / .022) ** 2 + ((z - .066) / .018) ** 2))); por = mix(por, (.15, .10, .07), .85 * np.exp(-(((z - .150 + (x - s * .036) ** 2 * 7) / .0028) ** 2)) * (np.abs(x - s * .037) < .022) * (y < -.06))
    lip = (((x / .021) ** 2 + ((z - .0455) / .0125) ** 2) < 1) & (y < -.09); por = mix(por, (.48, .07, .07), lip * .85); eye = np.linalg.norm(v - [-.037, -.095, .118], axis=1) < .0172; por[eye] = (.74, .72, .66); d = np.hypot(x + .037, z - .117); por = mix(por, (.20, .33, .42), eye * (d < .0085) * (y < -.095)); por = mix(por, (.01, .01, .01), eye * (d < .0040) * (y < -.095)); gone = np.linalg.norm((v - hole) / [.0195, .042, .0165], axis=1) < 1.05; por = mix(por, (.02, .015, .012), gone * .97); chip = st(.63, .66, noise(v, .035, 9, 3) * .5 + .5); por = mix(por, (.52, .42, .32), chip * .8 * ~eye)
    dot = np.exp(-(((np.sin(around(v)[:, 0] * 190) ** 2 + np.sin(v[:, 2] * 190) ** 2) / .28) ** 2)); sc = mix((.16, .20, .27), (.60, .56, .46), dot * .8) * (.6 + .5 * w)[:, None]; col = np.where(scarf[:, None], sc, por); return v, f, dict(paint=np.clip(dirt(v, n, p, col, 34, .35), 0, 1)), np.where(scarf, .95, .24 + .4 * chip + .25 * st(.4, .8, noise(v, .06, 35, 3) * .5 + .5)), None, _low(c)


def patchwork():
    c = Clay((-.19, -.20, -.10), (.19, .18, .32), .0020); c.ball(C + [0, .005, .022], (.112, .112, .130), k=.02); c.ball(C + [0, -.012, -.05], (.094, .090, .066), k=.05); c.cone((0, 0, .06), (0, 0, -.02), .07, .045, .04); gather(c, .058)
    for s in (-1, 1): c.ball((s * .118, .008, .125), (.017, .032, .040), euler(0, s * 12, 0), k=.010)
    c.ball((0, -.124, .098), (.022, .018, .018), k=.010); E = [(-.043, .138, .021), (.044, .146, .0165)]
    for x, z, r in E:
        y = front(c, x, z); t = np.linspace(0, TAU, 30); c.cone((x, y - .003, z), (x, y - .008, z), r - .003, r - .003, .002); c.tube([(x + np.cos(a) * r, y - .009, z + np.sin(a) * r) for a in t], [.0032] * 30, .002)
        for a in (.8, 2.37, 3.94, 5.5): c.cone((x + np.cos(a) * .006, y - .02, z + np.sin(a) * .006), (x + np.cos(a) * .006, y, z + np.sin(a) * .006), .0024, .0024, .001, 'sub')
        for a in (.8, 2.37): c.tube([(x + np.cos(a) * .006, y - .009, z + np.sin(a) * .006), (x, y - .0125, z), (x - np.cos(a) * .006, y - .009, z - np.sin(a) * .006)], [.0018] * 3, .001)
    x = np.linspace(-.075, .075, 25); z = .062 + .022 * (x / .075) ** 2; y = np.array([front(c, a, b) for a, b in zip(x, z)]); c.tube(np.stack([x, y - .001, z], 1), [.0042] * 25, .003)   # a zip, half open
    for i in range(24): c.cone((x[i], y[i] - .004, z[i] + .0065), (x[i], y[i] - .004, z[i] - .0065), .0014, .0014, .0004)
    seams = lambda v: np.stack([v[:, 0] + .012 * np.sin(v[:, 2] * 25), v[:, 1] * .7 + v[:, 2] * .72 - .085 + .01 * np.sin(v[:, 0] * 30)], 1)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); s2 = seams(v); face = _near(v, [(a, b_, d) for a, b_, d in zip(x, y, z)], .012); but = np.min([np.where(v[:, 1] < -.05, np.hypot(v[:, 0] - a, v[:, 2] - b) / r, 9) for a, b, r in E], 0) < 1.18; d = np.min(np.abs(s2), 1); on = st(.012, .008, d) * ~face * ~but * (v[:, 2] > .02); along_ = np.where(np.abs(s2[:, 0]) < np.abs(s2[:, 1]), v[:, 2] * 1.2, v[:, 0]); st_ = (np.sin(along_ * 620) > .25) * st(.011, .009, d) * on; w = weave(np.c_[around(v), v[:, :1] * 0], n, np.array([[1., 0, 0], [0, 1., 0]]), .0030); v = v + n * (-.0032 * np.exp(-(d / .0022) ** 2) * on + .0016 * st_ + (w - .5) * .0005 * ~but + noise(v, .035, 12, 3) * .0022 * ~but * ~face)[:, None]; n = normals(v, f); p = proud(v, f, n, 10, .003)
    pal = np.array([(.52, .44, .34), (.40, .18, .16), (.23, .30, .33), (.50, .42, .22)]); k = (s2[:, 0] > 0) * 1 + (s2[:, 1] > 0) * 2; col = pal[k] * (.55 + .55 * w)[:, None]; stripe = (k == 1) & (np.sin(v[:, 2] * 420) > .3); col = mix(col, (.62, .55, .42), stripe * .7); spots = (k == 2) & (np.sin(around(v)[:, 0] * 260) * np.sin(v[:, 2] * 260) > .55); col = mix(col, (.60, .57, .48), spots * .8); col = mix(col, (.68, .62, .50), st_ * .9); e0 = np.where(v[:, 1] < -.05, np.hypot(v[:, 0] - E[0][0], v[:, 2] - E[0][1]) / E[0][2], 9) < 1.17; e1 = np.where(v[:, 1] < -.05, np.hypot(v[:, 0] - E[1][0], v[:, 2] - E[1][1]) / E[1][2], 9) < 1.17; col[e0] = (.035, .03, .03); col[e1] = (.42, .10, .08); zp = _near(v, np.stack([x, y - .003, z], 1), .0078); col[zp] = (.50, .42, .24); tw = (np.abs(v[:, 2]) < .013) & (np.hypot(v[:, 0], v[:, 1]) > .042); col[tw] = (.42, .33, .20); ro = np.where(but, .28, .95); met = np.where(zp, .8, 0.)
    return v, f, dict(paint=np.clip(dirt(v, n, p, col, 44), 0, 1)), np.where(zp, .5, ro), met, _low(c)


HEADS = dict(sack=sack, turnip=turnip, pumpkin=pumpkin, doll=doll, patch=patchwork)
def load(k): return carve(f'head-{k}', HEADS[k], 6000, 1024, .008, 620)['paint']
if __name__ == '__main__':
    for k in sys.argv[1:] or HEADS: load(k)
