"""The lake monster's arm: its size, sculpted skin, suckers and painted textures, all in numpy. Worked out in units of SIZE metres; it stands along +Z with the water surface at z = 0 and its suckers facing -Y (towards +Z in Three.js)."""
import numpy as np
from multiprocessing import get_context
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
from sdf import noise, smooth
SIZE = 13 / 8.5; LEN, UNDER = 8.5, 2.5                                                                       # whole arm, and how much of it stays below the water
radius = lambda s: .013 + .660 * np.clip(1 - np.asarray(s, float) / LEN, 0, 1) ** 1.35
_s = np.linspace(0, LEN, 4001); _q = np.r_[0, np.cumsum(np.diff(_s) / radius((_s[1:] + _s[:-1]) / 2))]; _w = np.r_[0, np.cumsum(np.diff(_s) / (radius((_s[1:] + _s[:-1]) / 2) + .07))]
q_of = lambda s: np.interp(s, _s, _q)                                                       # length measured in arm widths, so that skin detail shrinks towards the tip
v_of = lambda s: np.interp(s, _s, _w / _w[-1]); s_of_v = lambda v: np.interp(v, _w / _w[-1], _s)
W, H = 1024, 4096
ORAL = lambda a: np.cos(a)                                                                  # angle 0 is the sucker side (-Y)
def _job(k): f, a = k; return f(*a)
def _worley(P, C): d = cKDTree(C).query(P, k=2)[0].astype(np.float32); return d
def _bumps(P, C, R):
    """Warts: smooth cones, each with its own size."""
    d, i = cKDTree(C).query(P, k=1); x = np.clip(1 - d / R[i], 0, 1); return (x * x * (3 - 2 * x)).astype(np.float32)
def skin():
    """Height (in arm widths), colour and roughness over the unrolled arm; rows run from base to tip."""
    v, u = np.meshgrid((np.arange(H) + .5) / H, (np.arange(W) + .5) / W, indexing='ij'); a = (u * 2 * np.pi).astype(np.float32); s = s_of_v(v[:, 0]); q = q_of(s).astype(np.float32)[:, None] * np.ones_like(a); P = np.stack([np.sin(a), -np.cos(a), q], -1).reshape(-1, 3).astype(np.float32); r = np.random.default_rng(3)
    def scatter(n): t = r.uniform(0, 2 * np.pi, n); return np.stack([np.sin(t), -np.cos(t), r.uniform(0, _q[-1], n)], 1).astype(np.float32), t
    cells, _ = scatter(int(2 * np.pi * _q[-1] / .15 ** 2)); big, tb = scatter(int(_q[-1] * 9)); keep = np.cos(tb) < .1; big = big[keep]; Rb = r.uniform(.07, .20, len(big)) * (1 + .4 * (r.random(len(big)) < .1)); small, ts = scatter(int(_q[-1] * 110)); small = small[np.cos(ts) < .35]; Rs = r.uniform(.03, .065, len(small))
    ring = P * np.array([.9, .9, 6.5], np.float32); warp = lambda: P + .10 * (noise(P, 3, 21, 2)[:, None] - .5).astype(np.float32)
    jobs = [(_worley, (warp(), cells)), (_bumps, (P, big, Rb)), (_bumps, (P, small, Rs)), (noise, (ring, 1., 22, 3)), (noise, (P, 1.1, 23, 4)), (noise, (P, 5, 24, 3)), (noise, (P, 26, 25, 2)), (noise, (P * np.array([1, 1, .25], np.float32), 4, 26, 3))]
    with get_context('fork').Pool(4) as p: R = p.map(_job, jobs, 1)
    f2 = lambda x: np.asarray(x, np.float32).reshape(H, W); d = R[0]; edge = f2(d[:, 1] - d[:, 0]) / .15; cid = f2(d[:, 0]) / .15; wart, pap, wr, blot, mid, fine, streak = map(f2, R[1:])
    oral = smooth(.45, .85, np.cos(a)); top = 1 - oral; cell = smooth(.0, .38, edge); crease = smooth(.80, 1., 1 - np.abs(2 * wr - 1))
    h_big = .085 * wart * top + .030 * (blot - .5) + .05 * smooth(.62, .74, np.cos(a)) * smooth(.95, .80, np.cos(a)) * .5 - .012 * crease * (1 - .5 * oral); h = h_big + top * (.017 * cell + .022 * pap) + .010 * (mid - .5) + .0045 * (fine - .5) - .004 * crease * oral
    mix = lambda c, m, k: c * (1 - m[..., None]) + m[..., None] * np.array(k, np.float32)
    # dark, bruised red-brown above with paler reticulated cells; cold cream underneath
    c = np.ones((H, W, 3), np.float32) * np.array([.060, .017, .012], np.float32); c = mix(c, smooth(.35, .72, blot) * .8, (.125, .040, .022)); c = mix(c, cell * smooth(.25, .7, mid) * .55, (.21, .080, .046)); c = mix(c, smooth(.5, 0, cid) * smooth(.60, .75, blot) * .5, (.30, .165, .115)); c = mix(c, wart * .45, (.24, .115, .075)); c = mix(c, pap * .35, (.030, .011, .010))
    pale = np.array([.215, .140, .118], np.float32) * (.72 + .5 * mid)[..., None]; pale = mix(pale, smooth(.58, .8, fine) * .30, (.085, .032, .030)); pale = mix(pale, smooth(.5, .72, blot) * .45, (.115, .075, .070)); c = c * (1 - oral[..., None]) + oral[..., None] * pale; edge_ = np.exp(-((np.cos(a) - .52) / .16) ** 2); c = mix(c, edge_ * .35 * smooth(.35, .7, streak), (.110, .034, .028))
    slime = smooth(.55, .78, streak) * smooth(4.6, 1.8, s)[:, None]; c = mix(c, .55 * slime * (.4 + .6 * top), (.040, .046, .018)); c *= (.62 + .38 * cell * top + .38 * oral)[..., None] * (1 - .45 * crease * (1 - .65 * oral))[..., None]; c *= (.8 + .4 * fine)[..., None]
    rough = np.clip(.30 - .10 * cell + .10 * mid + .10 * slime + .10 * crease - .05 * oral, .12, .6); return h, h_big, c, rough, s
def normals_of(h, du, dv):
    """du, dv: surface length of one pixel, in the same units as h."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * du); gy = np.gradient(h, axis=0) / dv; n = np.stack([-gx, -gy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def tube(rings, sides, h_big, tip=True):
    """The arm itself. Returns vertices, faces, uv, and the distance along the arm of each vertex."""
    v = np.linspace(0, 1, rings); s = s_of_v(v); a = np.linspace(0, 2 * np.pi, sides + 1); A, S = np.meshgrid(a, s); hb = map_coordinates(np.pad(h_big, ((0, 0), (W // 8, W // 8)), 'wrap'), [np.clip(np.repeat(v, sides + 1) * H - .5, 0, H - 1), (np.tile(a, rings) / (2 * np.pi)) * W - .5 + W // 8], order=1).reshape(rings, -1)
    r = radius(S) * (1 + hb); flat = 1 - .16 * smooth(.55, 1, np.cos(A)); x = r * np.sin(A) * 1.04; y = -r * np.cos(A) * flat; V = np.stack([x, y, S], -1).reshape(-1, 3); uv = np.stack([np.tile(a / (2 * np.pi), rings), np.repeat(v, sides + 1)], 1); i, j = np.meshgrid(np.arange(rings - 1), np.arange(sides), indexing='ij'); k = (i * (sides + 1) + j).ravel(); m = sides + 1
    F = np.concatenate([np.stack([k, k + 1, k + m + 1], 1), np.stack([k, k + m + 1, k + m], 1)]); end = len(V); V = np.r_[V, [[0, 0, LEN + .012]]]; uv = np.r_[uv, [[.5, 1]]]; b = (rings - 1) * m + np.arange(sides); F = np.r_[F, np.stack([b, b + 1, np.full(sides, end)], 1)]; return V, F, uv, np.r_[S.ravel(), LEN]
# a sucker in section, from its foot out over the rim and down into the cup: distance from the middle, height, texture position
PROFILE = np.array([(.92, -.34, 0), (.78, -.04, .10), (.70, .16, .20), (.78, .33, .30), (.95, .46, .38), (1.0, .54, .44), (.95, .60, .49), (.83, .575, .55), (.64, .45, .66), (.50, .36, .75), (.43, .31, .80), (.40, .22, .86), (.30, .15, .93), (0, .12, 1.)])
def suckers(sides=lambda r: 20 if r > .08 else 14 if r > .035 else 9, least=.009, thin=False):
    """Two staggered rows of cups. Each one follows the arm rigidly at its own spot."""
    g = np.random.default_rng(9); Vs, Fs, Us, Ss, n = [], [], [], [], 0; prof = PROFILE if not thin else PROFILE[[0, 2, 4, 6, 8, 10, 13]]
    for side in (1, -1):
        s = 1.9; k = 0                                                              # none on the part that never leaves the water
        while s < LEN - .10:
            R = float(radius(s)); rs0 = .385 * R * (.86 + .14 * np.sin(np.pi * np.clip((s - 1) / 6, 0, 1))); step = 1.98 * rs0; grow = .86 + .14 * np.sin(np.pi * np.clip((s - 1) / 6, 0, 1)); rs = .385 * R * grow * g.uniform(.88, 1.03)
            if side < 0 and k == 0: s += step * .5; k = 1; continue
            if rs < least: break
            if g.random() > .012:
                ang = side * (.43 + g.normal(0, .02)); rr = R; base = np.array([rr * np.sin(ang) * 1.04, -rr * np.cos(ang) * .845, s]); out = np.array([np.sin(ang * 1.05), -np.cos(ang * 1.05), g.normal(0, .06) - .03]); out /= np.linalg.norm(out); ax = np.cross(out, (0, 0, 1)); ax /= np.linalg.norm(ax); ay = np.cross(out, ax); N = sides(rs); t = np.linspace(0, 2 * np.pi, N + 1); wob = 1 + .045 * np.sin(2 * t + g.uniform(0, 6)) + .025 * np.sin(3 * t + g.uniform(0, 6)); oval = g.uniform(.94, 1.06)
                pr = prof[:, 0][:, None] * wob; V = base + rs * ((pr * np.cos(t) * oval)[..., None] * ax + (pr * np.sin(t) / oval)[..., None] * ay + (prof[:, 1][:, None] * (1 + .10 * np.sin(t + g.uniform(0, 6))) * g.uniform(.9, 1.1))[..., None] * out); m = N + 1; i, j = np.meshgrid(np.arange(len(prof) - 1), np.arange(N), indexing='ij'); q = (i * m + j).ravel(); F = np.concatenate([np.stack([q, q + 1, q + m + 1], 1), np.stack([q, q + m + 1, q + m], 1)])
                a, b, c = (V.reshape(-1, 3)[F[len(F) // 2 + N * 3][x]] for x in range(3)); V = V.reshape(-1, 3); fn = np.cross(V[F[:N, 1]] - V[F[:N, 0]], V[F[:N, 2]] - V[F[:N, 0]]); F = F if np.einsum('ij,ij->', fn, V[F[:N, 0]] - base - out * 0) > 0 else F[:, ::-1]
                Vs.append(V); Fs.append(F + n); Us.append(np.stack([np.tile(t / (2 * np.pi), len(prof)) + g.integers(8) / 8, 1 - np.repeat(prof[:, 2], m)], 1)); Ss.append(np.full(len(V), s)); n += len(V)
            s += step
    return np.concatenate(Vs), np.concatenate(Fs), np.concatenate(Us), np.concatenate(Ss)
def cup_paint(T=1024):
    """The suckers' own texture: rim, grooved bowl, dark mouth."""
    y, x = np.mgrid[0:T // 2, 0:T].astype(np.float32); p = (y + .5) / (T // 2); a = (x + .5) / T * 2 * np.pi; P = np.stack([np.cos(a), np.sin(a), p * 2.2], -1).reshape(-1, 3); N = lambda f, k, o=2: noise(P, f, k, o).reshape(T // 2, T).astype(np.float32); n1, n2 = N(3, 1, 3), N(14, 2, 3); bowl = smooth(.50, .58, p) * smooth(.82, .76, p); rim = np.exp(-((p - .46) / .075) ** 2); pit = smooth(.78, .88, p)
    gro = np.abs(np.sin(a * 17 + 1.6 * (n1 - .5))) ** .6; ringy = np.sin(p * 230 + 5 * n1); hgt = bowl * (.050 * gro + .008 * ringy) + .02 * (n2 - .5) + .018 * rim * np.abs(np.sin(a * 30 + 3 * n1)); mix = lambda c, m, k: c * (1 - m[..., None]) + m[..., None] * np.array(k, np.float32)
    c = np.ones((T // 2, T, 3), np.float32) * np.array([.200, .128, .108], np.float32); c = mix(c, .6 * smooth(.45, .7, n1), (.130, .060, .055)); c = mix(c, rim * .7, (.330, .240, .195)); c = mix(c, bowl * .75, (.170, .085, .080)); c = mix(c, bowl * (1 - gro) * .6, (.065, .024, .026)); c = mix(c, pit * .93, (.030, .008, .009)); c = mix(c, smooth(.62, .8, n2) * .35 * (1 - pit), (.12, .045, .035)); c *= (.75 + .5 * n2)[..., None] * (.55 + .45 * smooth(0, .22, p))[..., None]; return hgt, c, np.clip(.26 + .16 * n2 - .08 * bowl, .12, .5)
