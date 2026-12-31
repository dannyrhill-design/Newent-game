"""Clothes of 2027 for the people in shots 14, 15, 16 and 21: jeans, jumpers, coats, quilted jackets, dresses, trainers, scarves.

dress.py cuts and moves them like the old ones: in Person.dress, `if fit.get('modern'): return modern.dress(s, fit)`, and OUTFITS.update(modern.OUTFITS).
Garment names (materials M_<name>): jeans, top, coat, dress, trainer, sole, scarf, tights. LOOK says colour, weave and roughness for each person."""
import math, bpy, numpy as np, sew
from sew import field, level, smin, seg
def jeans(V, F, J, ease=.007, leg=.088, top=.06, h=.0085, hem=.055):
    """Straight trousers: close at the seat, then a tube of their own from the knee down."""
    hp, kn, an = (np.array(J[k], float) for k in ('hip', 'knee', 'ankle')); w = hp[2] + top; s = hp[0] + .20
    X, d, n, lo = field(V, F, ((-s, -.30, hem - .02), (s, .30, w + .03)), h); m = np.abs(X) * [1, 0, 0] + X * [0, 1, 1]; low = an + (an - kn) * .2; a, t = seg(m, hp + (kn - hp) * .55, kn); b, u = seg(m, kn, low)
    f = d - ease; tube = np.minimum(a - (leg + .004 * (1 - t)), b - (leg - .010 * u)); tube = np.where(X[:, 2] < hp[2] - .16, tube, .1); f = smin(f, tube, .02); f = np.where(np.abs(X[:, 0]) < .008, np.maximum(f, (hp[2] - .085 - X[:, 2]) * 1.), f) # the legs never grow together
    v, t = level(f, n, lo, h, lambda v: (v[:, 2] < hem) | (v[:, 2] > w), 8, .7); a = np.arctan2(np.abs(v[:, 0]) - kn[0], v[:, 1] - kn[1]); return v, t, np.stack([a * .085, v[:, 2]], 1)
def quilt(v, t, step=.075, deep=.011, below=9.):
    """Down in rows: pushed out between the seams."""
    n = np.zeros_like(v); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); [np.add.at(n, t[:, c], fn) for c in range(3)]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; return v + n * (deep * np.abs(np.sin(np.pi * v[:, 2] / step)) ** .5)[:, None]
def open_front(v, t, J, gap=.012, turn=.0):
    """Cut down the middle of the front."""
    m = v[t].mean(1); return drop_loose(v, t[~((np.abs(m[:, 0] - turn * (J['neck'][2] - m[:, 2])) < gap) & (m[:, 1] < J['neck'][1] - .02))])
def drop_loose(v, t):
    """No ears (triangles hanging by one edge), one piece, a smooth cut."""
    for _ in range(6):
        e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); _, i, c = np.unique(e, axis=0, return_inverse=True, return_counts=True); free = (c[i.ravel()].reshape(3, -1) == 1).sum(0) >= 2
        if not free.any(): break
        t = t[~free]
    return sew.tidy(v, t, 6)
def collar(J, r=.082, high=.062, lean=.020, open_=.55, n=72, m=7, y=.0):
    """A turned-up strip round the neck, open in front."""
    k = np.array(J['neck'], float); a = np.linspace(open_ / 2, 2 * math.pi - open_ / 2, n); q = np.linspace(0, 1, m); z = k[2] - .034 - .030 * np.cos(a); R = r + .012 * np.sin(a * .5) ** 2
    v = np.array([[(R[i] + lean * s) * math.sin(a[i]), k[1] + y - (R[i] * 1.08 + lean * s) * math.cos(a[i]), z[i] + high * s * (.65 + .35 * math.sin(a[i] / 2))] for s in q for i in range(n)]); g = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([g[:-1, :-1].ravel(), g[:-1, 1:].ravel(), g[1:, 1:].ravel()], 1), np.stack([g[:-1, :-1].ravel(), g[1:, 1:].ravel(), g[1:, :-1].ravel()], 1)]); return v, t, np.stack([np.tile(a * r, m), np.repeat(q * high, n)], 1)
def trainer(V, F, ankle, h=.0042):
    """Upper and sole of a running shoe."""
    a = np.array(ankle, float); X, d, n, lo = field(V, F, ((a[0] - .11, a[1] - .25, -.045), (a[0] + .11, a[1] + .13, .125)), h); z = X[:, 2]; up = np.maximum(d - .0085 - .004 * np.clip((.05 - z) / .05, 0, 1), .004 - z); v, t = level(up, n, lo, h, lambda v: v[:, 2] > .092 + .22 * np.clip(v[:, 1] - a[1], -.02, .06), 6, 1.8); q = (z < .03) & (z > -.02); flat = np.full(n, 9.); g = d.reshape(n); k = int(round((.016 - lo[2]) / h)); flat[:] = g[:, :, max(k - 2, 0):k + 4].min(2)[:, :, None]; flat = flat.ravel(); wave = .003 * np.sin(X[:, 1] * 60); so = np.maximum(flat - .0125, np.maximum(z - .024 - .10 * np.clip(X[:, 1] - a[1], 0, .1) - wave, -.020 - z)); v2, t2 = level(so, n, lo, h, None, 5, 1.0); return (v, t), (v2, t2)
def scarf(J, r=.092, thick=.030, ends=(.34, .26), n=90, m=14):
    """Wool wound once round the neck, both ends hanging in front."""
    k = np.array(J['neck'], float); a = np.linspace(-.35, 2 * math.pi + .35, n); u = (a - a[0]) / (a[-1] - a[0]); ring = np.stack([(r + .010 * np.sin(3 * a)) * np.sin(a), k[1] - (r + .018 + .008 * np.cos(2 * a)) * np.cos(a), k[2] - .012 - .030 * np.cos(a) + .030 * (u - .5)], 1); L = lambda p, e, s: np.stack([p[0] + s * .012 * np.arange(1, 25) / 24, p[1] - .030 * np.sin(np.arange(1, 25) / 24 * 1.7), p[2] - e * np.arange(1, 25) / 24], 1); C = np.concatenate([L(ring[0], ends[0], -1)[::-1], ring, L(ring[-1], ends[1], 1)]); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); ax = np.array([0, k[1], 0]); out = C - ax; out[:, 2] = 0; out -= T * (out * T).sum(1, keepdims=True); out /= np.linalg.norm(out, axis=1, keepdims=True); sd = np.cross(T, out); q = np.linspace(0, 2 * math.pi, m, endpoint=False); s = np.arange(len(C)); hang = np.clip(np.minimum(s, len(C) - 1 - s) / 24, 0, 1); wide = thick * (1.55 - .35 * hang); flat = thick * (.22 + .5 * hang)
    v = (C[:, None] + sd[:, None] * (np.cos(q) * wide[:, None])[..., None] + out[:, None] * (np.sin(q) * flat[:, None] * (1 + .22 * np.sin(5 * q + s[:, None] * .11)))[..., None]).reshape(-1, 3); g = np.arange(len(C) * m).reshape(len(C), m); r1 = np.roll(g, -1, 1); t = np.concatenate([np.stack([g[:-1].ravel(), r1[:-1].ravel(), r1[1:].ravel()], 1), np.stack([g[:-1].ravel(), r1[1:].ravel(), g[1:].ravel()], 1)]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; return v, t, np.stack([np.tile(q * thick, len(C)), np.repeat(l, m)], 1)
def straight(J): w = np.array(J['waist'], float); w[2] = J['hip'][2] + .62 * (J['shoulder'][2] - J['hip'][2]); return dict(J, waist=w) # falls from the chest, no waist seam
KNIT = dict(bend=.6, squash=2.5, mass=.45); DENIM = dict(bend=1.4, squash=6., mass=.55); WOOL = dict(bend=2.2, squash=7., mass=.75); PUFF = dict(bend=6., squash=12., mass=.5); THIN = dict(bend=.03, squash=1., mass=.25)
def meets(s, o, under):
    """A garment feels the body and what is worn beneath it, never what lies over it: otherwise all wait for each other."""
    c = bpy.data.collections.new('under ' + o.name); [c.objects.link(q) for q in (s.hull, *under)]; next(m for m in o.modifiers if m.type == 'CLOTH').collision_settings.collection = c; under.append(o)
def dress(s, fit):
    """s: a Person of dress.py (soft, bind, finish, V, F, J)."""
    J, V, F = s.J, s.V, s.F; hp, kn, nk, wa = J['hip'][2], J['knee'][2], J['neck'], J['waist'][2]; under = []; s.belted = False; s.waist = wa; ring = lambda r, z: lambda p: .95 * (np.hypot(p[:, 0], p[:, 1] - nk[1]) < r) * (p[:, 2] > nk[2] - z)
    for sg in (1, -1):
        for nm, (v, t) in zip(('trainer', 'sole'), trainer(V, F, J['ankle'] * [sg, 1, 1])): s.finish(s.bind(sew.mesh(nm, v, t, v[:, [1, 2]]), 12), .0015, 0)
    if 'tights' in fit: v, t = sew.skin_cut(V, F, lambda q: (q[:, 2] < hp + .05) & (q[:, 2] > J['ankle'][2] - .01) & (np.abs(q[:, 0]) < J['hip'][0] + .19), .0025); s.finish(s.bind(sew.mesh('tights', v, t, np.stack([np.arctan2(np.abs(v[:, 0]) - J['knee'][0], v[:, 1] - J['knee'][1]) * .07, v[:, 2]], 1))), .001)
    if 'jeans' in fit: v, t, uv = jeans(V, F, J, **fit['jeans']); o = sew.mesh('jeans', v, t, uv); s.soft(o, lambda p: np.clip((p[:, 2] - hp + .03) / .05, 0, 1), [], gap=.004, **DENIM); meets(s, o, under)
    for nm in ('top', 'dress'):
        if nm in fit:
            q = dict(fit[nm]); feel = q.pop('feel', KNIT); hem = q.pop('hem', hp - .06); hem = hem if hem > .2 or nm == 'top' else kn + hem; b = q.pop('belt', 0); v, t = sew.cut(V, F, J if b else straight(J), hem=hem, near=.10, **q); o = sew.mesh(nm, v, t, sew.uvs(v, J)); s.soft(o, ring(.15, .09), under, (wa, .05) if b else None, tight=b, gap=.005, **feel); meets(s, o, under)
    if 'coat' in fit:
        q = dict(fit['coat']); feel = q.pop('feel', WOOL); down = q.pop('quilt', 0); hem = q.pop('hem', hp - .10); op = q.pop('open', .014); v, t = sew.cut(V, F, straight(J), hem=hem, near=.125, **q); uv = sew.uvs(v, J)
        if down: v = quilt(v, t, down)
        if op: v, t = open_front(v, t, J, op); uv = sew.uvs(v, J)
        o = sew.mesh('coat', v, t, uv); s.soft(o, ring(.19, .12), under, gap=.008, **feel); meets(s, o, under); v, t, uv = collar(J, r=.098, open_=.9 if op else .3, high=.075 if down else .06); s.finish(s.bind(sew.mesh('coat', v, t, uv)), .007 if down else .004)
    if 'scarf' in fit: v, t, uv = scarf(J, **fit['scarf']); s.finish(s.bind(sew.mesh('scarf', v, t, uv), 10), .002)
JUMPER = dict(ease=.024, sleeve=.017, flare=.0, collar=.088, neck=.030, arm=1.0, waist_ease=.004, feel=KNIT)
OUTFITS = {k: dict(v, modern=1) for k, v in {
    'fair1': dict(jeans=dict(leg=.076), top=dict(JUMPER), coat=dict(ease=.036, sleeve=.027, flare=.05, hem=.62, arm=1.0, collar=.112, neck=.02), scarf={}),
    'fair2': dict(jeans=dict(leg=.092), top=dict(JUMPER), coat=dict(ease=.042, sleeve=.034, flare=.0, arm=1.0, collar=.105, neck=.01, quilt=.075, open=.018, feel=PUFF)),
    'fair3': dict(tights=1, dress=dict(ease=.016, sleeve=.014, flare=.16, hem=.06, arm=.98, collar=.092, belt=.18, feel=THIN), coat=dict(ease=.040, sleeve=.028, flare=.04, arm=1.0, collar=.108, neck=.02, hem=.80)),
    'fair4': dict(jeans=dict(leg=.080), top=dict(JUMPER, ease=.034, sleeve=.026), scarf=dict(thick=.034)),
    'fair5': dict(jeans=dict(leg=.090), top=dict(JUMPER, ease=.028, sleeve=.022, collar=.080)),
    'fair6': dict(jeans=dict(leg=.074), top=dict(JUMPER), coat=dict(ease=.036, sleeve=.030, flare=.0, arm=1.0, collar=.105, neck=.01, quilt=.06, open=0, feel=PUFF)),
    'fair7': dict(jeans=dict(leg=.094), top=dict(JUMPER), coat=dict(ease=.038, sleeve=.028, flare=.04, hem=.60, arm=1.0, collar=.112, neck=.02)),
    'fair8': dict(tights=1, dress=dict(ease=.018, sleeve=.016, flare=.12, hem=.10, arm=.98, collar=.090, belt=.15, feel=KNIT), scarf=dict(ends=(.42, .30))),
    'bar4': dict(jeans=dict(leg=.078), top=dict(JUMPER), coat=dict(ease=.040, sleeve=.028, flare=.02, arm=1.0, collar=.108, neck=.02)),
    'bar7': dict(jeans=dict(leg=.092), top=dict(JUMPER, ease=.032, sleeve=.024), coat=dict(ease=.044, sleeve=.034, flare=.0, arm=1.0, collar=.108, neck=.01, quilt=.09, open=0, feel=PUFF)),
    'bar8': dict(jeans=dict(leg=.090), top=dict(JUMPER), coat=dict(ease=.044, sleeve=.030, flare=.04, hem=.70, arm=1.0, collar=.110, neck=.02), scarf={})}.items()}
_B, _K, _G = (.045, .075, .14), (.018, .018, .022), (.09, .095, .10) # blue, black, grey denim
LOOK = dict(fair1=dict(jeans=_B, top=(.62, .58, .50), coat=(.42, .25, .11), scarf=(.22, .035, .04)), fair2=dict(jeans=_K, top=(.20, .21, .23), coat=(.025, .05, .10)), fair3=dict(tights=_K, dress=(.05, .13, .11), coat=(.045, .07, .13)), fair4=dict(jeans=(.12, .18, .27), top=(.50, .33, .06), scarf=(.35, .34, .32)), fair5=dict(jeans=_B, top=(.045, .10, .055)), fair6=dict(jeans=_K, top=(.5, .5, .5), coat=(.24, .03, .035)), fair7=dict(jeans=_G, top=(.10, .10, .11), coat=(.055, .055, .06)), fair8=dict(tights=(.05, .02, .03), dress=(.17, .045, .075), scarf=(.40, .36, .28)), bar4=dict(jeans=_B, top=(.55, .53, .5), coat=(.12, .13, .07)), bar7=dict(jeans=_B, top=(.12, .12, .13), coat=(.05, .085, .045)), bar8=dict(jeans=_K, top=(.30, .31, .33), coat=(.16, .15, .14), scarf=(.04, .08, .16)))
TRAINER = dict(fair1=(.55, .54, .52), fair2=(.05, .05, .055), fair3=(.06, .03, .02), fair4=(.5, .5, .5), fair5=(.10, .16, .28), fair6=(.03, .03, .03), fair7=(.09, .05, .03), fair8=(.06, .03, .02), bar4=(.55, .52, .5), bar7=(.18, .18, .19), bar8=(.08, .045, .025)); SOLE = (.62, .61, .58) # dark soles (.03) where the shoe is brown
