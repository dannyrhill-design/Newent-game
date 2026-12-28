"""The trees that wake (shot 20): trunks whose bark grows into a face, every one another person, some with old signs cut in the bark.

    blender -b --python tree_faces.py -- OUT [NAME ...]        SK_Tree_NAME.fbx: morph targets Wake, Frown, Open; eyes apart
    python tree_faces.py - PICTURE WIDTH SAMPLES [NAME ...]    pictures to look at

Needs only Blender and numpy. Metres; the trunk stands on z = 0 with the face towards -y at about 1.65 m.
Vertex colour `Col` (linear): bark with its cracks and moss. Second UV set: (roughness, depth of the crack 0 to 1).
"""
import sys, os, math, numpy as np, bpy
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
G = lambda x, s: np.exp(-(x / s) ** 2)
def lattice(x, y, seed):
    """Smooth noise from -1 to 1."""
    r = np.random.default_rng(seed).random((256, 256)) * 2 - 1; i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; u, v = (q * q * q * (q * (q * 6 - 15) + 10) for q in (u, v)); g = lambda a, b: r[(i + a) & 255, (j + b) & 255]
    return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v
def fbm(x, y, seed, n=5, k=.5): return sum(k ** i * lattice(x * 2.03 ** i + 17 * i, y * 2.03 ** i + 9 * i, seed + i) for i in range(n)) / sum(k ** i for i in range(n))
# ---- the woods. q: across the grain, Z: up the trunk. Each gives (0 in a crack to 1 on top, how far it stands out, fine grain, how far the outer layer has gone)
def cells(x, y, seed):
    """Distances to the nearest and second nearest of scattered points, and that point's own number."""
    r = np.random.default_rng(seed).random((3, 128, 128)); i, j = np.floor(x).astype(int), np.floor(y).astype(int); a = np.full(x.shape, 9.); b = a.copy(); n = np.zeros(x.shape)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1): u, v = (i + di) & 127, (j + dj) & 127; d = np.hypot(i + di + r[0][u, v] - x, j + dj + r[1][u, v] - y); m = d < a; b = np.where(m, a, np.minimum(b, d)); n = np.where(m, r[2][u, v], n); a = np.where(m, d, a)
    return a, b, n
def oak(q, Z, s):
    c = q * 19; v = fbm(c + 40, Z * 1.5 + 20, s + 7, 3, .55); cross = fbm(c * .8 + 9, Z * 6.5, s + 8, 3); crack = np.abs(v + .20 * cross); small = np.abs(fbm(q * 44 + 11, Z * 5.5 + 3, s + 41, 3, .5) + .35 * fbm(q * 30, Z * 22, s + 42, 2)); plates = S(0., .13, small); ridge = S(0., .16, crack) * (.62 + .38 * plates); fine = fbm(q * 70 + 3, Z * 12, s + 9, 4, .6); return ridge, (ridge - .75) * .034 + .0055 * fine + .0060 * (plates - .7), fine, 0 * q
def birch(q, Z, s):
    fine = fbm(q * 9, Z * 90, s + 9, 4, .6); dash = S(.30, .52, fbm(q * 9 + 5, Z * 62, s + 7, 3, .45) + .22 * fbm(q * 3, Z * 3, s + 6, 2)); low = S(1.1, .2, Z) + S(.02, .26, fbm(q * 3.6 + 2, Z * 2.1, s + 5, 3)); split = np.abs(fbm(q * 12 + 40, Z * 4 + 20, s + 8, 3)); split = S(.13, .02, split) * np.clip(low, 0, 1); lay = fbm(q * 3.4 + 7, Z * 3.2, s + 11, 4); gone = S(.30, .33, lay); curl = G((lay - .290) / .022, 1.); ridge = np.clip(1 - np.maximum(dash * .75, split), 0, 1); return ridge, -.026 * split - .0022 * dash - .0030 * gone + .0075 * curl * (1 - split) + .0010 * fine, fine, gone
def yew(q, Z, s):
    f = fbm(q * 5.5 + 3, Z * .55, s + 7, 2); flute = S(.02, .24, np.abs(f)); fine = fbm(q * 40, Z * 5, s + 9, 5, .6); lay = fbm(q * 13 + 7, Z * 3.4, s + 11, 4, .55); gone = S(.07, .10, lay); edge = G((lay - .055) / .03, 1.); strip = S(.0, .11, np.abs(fbm(q * 42, Z * 3.4, s + 12, 4, .6))); ridge = flute * (.45 + .55 * strip); return ridge, .052 * (flute - .7) - .0055 * gone + .0060 * edge + .0065 * (strip - .7) + .0045 * fine, fine, gone
def pine(q, Z, s):
    a, b, n = cells(q * 12 + .55 * fbm(q * 14, Z * 5, s + 5, 3), Z * 5.4 + .55 * fbm(q * 10 + 4, Z * 6, s + 6, 3), s + 7); fine = fbm(q * 34, Z * 20, s + 9, 5, .62); gap = b - a; ridge = S(.03, .22, gap); lay = np.floor((n + .30 * fine + .8 * gap) * 5) / 5; gone = np.clip(lay, 0, 1); return ridge, (ridge - .8) * .042 + .013 * (gone - .5) * ridge + .0040 * fine, fine, gone
def beech(q, Z, s):
    fine = fbm(q * 50, Z * 46, s + 9, 4, .6); w = fbm(q * 5 + 3, Z * 26, s + 7, 4, .55); fold = S(.0, .085, np.abs(w)); wart = S(.34, .60, fbm(q * 26 + 9, Z * 24, s + 14, 3)); ridge = np.clip(.30 + .70 * fold - .35 * wart, 0, 1); lay = fbm(q * 3, Z * 2.6, s + 11, 5, .6); return ridge, .0062 * (fold - .8) + .0045 * wart + .016 * fbm(q * 6, Z * 4, s + 12, 2) + .0010 * fine, fine, S(.08, .26, lay)
WOOD = dict(oak=oak, birch=birch, yew=yew, pine=pine, beech=beech)
#        top light, top dark, where the outer layer has gone, bottom of the cracks, how much moss, roughness
TINT = dict(oak=((.185, .158, .130), (.090, .070, .054), None, (.014, .010, .008), .55, .80), birch=((.52, .495, .45), (.34, .315, .28), (.30, .20, .135), (.020, .017, .015), .18, .52), yew=((.170, .080, .052), (.072, .034, .025), (.26, .118, .068), (.022, .010, .008), .22, .70), pine=((.300, .165, .100), (.150, .098, .074), None, (.030, .017, .012), .20, .82), beech=((.215, .208, .188), (.118, .114, .102), (.150, .172, .128), (.034, .032, .026), .55, .66))
# ---- who they are. Lengths in metres. ex, ez, es: eyes apart, height, size; slant; nose: length, width, how far it stands out, how crooked; mouth: height, width, curve, crooked, how far it opens
WHO = {
    'elder':  dict(wood='oak', seed=11, R=.56, ex=.150, ez=.17, es=.052, slant=-.25, brow=.075, knit=.35, nose=(.27, .062, .115, .02), mouth=(-.235, .17, -.035, .0, .13), cheek=.045, beard=1., gaunt=.4, bags=.8, signs=['crown', 'five']),
    'widow':  dict(wood='birch', seed=23, R=.47, ex=.125, ez=.20, es=.050, slant=.32, brow=.040, knit=-.45, nose=(.25, .036, .070, -.012), mouth=(-.215, .105, -.045, .010, .20), cheek=.062, beard=0., gaunt=1., bags=.5, signs=['wings', 'onion']),
    'jester': dict(wood='yew', seed=37, R=.52, ex=.165, ez=.15, es=.058, slant=-.10, brow=.055, knit=-.15, nose=(.20, .075, .150, .055), mouth=(-.225, .250, .085, .035, .10), cheek=.080, beard=.0, gaunt=.2, bags=.3, signs=[]),
    'brute':  dict(wood='pine', seed=41, R=.66, ex=.175, ez=.12, es=.040, slant=-.45, brow=.120, knit=.75, nose=(.17, .100, .095, -.03), mouth=(-.215, .215, -.060, -.02, .17), cheek=.060, beard=.35, gaunt=.1, bags=.6, signs=['key', 'globe']),
    'sleeper': dict(wood='beech', seed=59, R=.50, ex=.140, ez=.19, es=.056, slant=.18, brow=.050, knit=-.2, nose=(.31, .045, .085, .03), mouth=(-.265, .085, .012, -.015, .07), cheek=.035, beard=.7, gaunt=.7, bags=1., signs=['five', 'onion', 'crown']),
}
# ---- signs: strokes in a square from -1 to 1
def ring(x, y, r, a=0, b=360, n=28, ry=None): t = np.radians(np.linspace(a, b, n)); return [(x + r * np.cos(q), y + (ry or r) * np.sin(q)) for q in t]
SIGNS = {
    'crown': [ring(0, .15, .82, -40, 220), [(-.5, -.75), (-.62, .1), (-.3, -.25), (-.18, .5), (0, -.15), (.18, .5), (.3, -.25), (.62, .1), (.5, -.75), (-.5, -.75)]],
    'five': [ring(0, 0, .2)] + [ring(.55 * math.cos(math.radians(90 + 72 * i)), .55 * math.sin(math.radians(90 + 72 * i)), .33) for i in range(5)],
    'wings': [[(0, .8), (0, -.8)], [(0, .5), (.5, .85), (.95, .7), (.8, .15), (0, .05)], [(0, .5), (-.5, .85), (-.95, .7), (-.8, .15), (0, .05)], [(0, 0), (.6, -.1), (.55, -.65), (0, -.4)], [(0, 0), (-.6, -.1), (-.55, -.65), (0, -.4)], ring(.55, .5, .13), ring(-.55, .5, .13)],
    'onion': [ring(0, -.3, .62, 118, 422, ry=.5), [(-.29, .15), (-.1, .45), (-.22, .95)], [(.29, .15), (.1, .45), (.25, .95)], [(0, .4), (0, 1.)], ring(0, -.3, .3, 100, 440, ry=.48), [(-.15, -.82), (-.2, -1.)], [(.12, -.82), (.2, -1.)]],
    'globe': [ring(0, .2, .72, -48, 228), [(-.62, -.36), (.62, -.36), (.78, -.85), (-.78, -.85), (-.62, -.36)], [(-.3, -.36), (-.3, .1), (0, .5), (.3, .1), (.3, -.36)]],
    'key': [ring(0, .55, .38), [(0, .17), (0, -.95)], [(0, -.9), (.36, -.9)], [(0, -.6), (.28, -.6)]],
}
def strokes(x, z, sign):
    """How far each point is from the nearest stroke."""
    d = np.full(x.shape, 9., np.float32)
    for L in SIGNS[sign]:
        for (ax, ay), (bx, by) in zip(L, L[1:]): ux, uy = bx - ax, by - ay; t = np.clip(((x - ax) * ux + (z - ay) * uy) / (ux * ux + uy * uy + 1e-9), 0, 1); d = np.minimum(d, np.hypot(x - ax - t * ux, z - ay - t * uy))
    return d
def lines(dense=1.):
    """Where the points stand: fine in front, coarse behind."""
    n, m = int(660 * dense), int(860 * dense); a = np.linspace(-np.pi, np.pi, 4001); w = .16 + G(a, 1.05); c = np.r_[0, np.cumsum((w[1:] + w[:-1]) / 2)]; th = np.interp(np.linspace(0, c[-1], n + 1)[:-1], c, a); z = np.linspace(-.3, 6.5, 6001); w = .10 + S(.5, .9, z) * S(2.9, 2.3, z); c = np.r_[0, np.cumsum((w[1:] + w[:-1]) / 2)]; return th, np.interp(np.linspace(0, c[-1], m), c, z)
def shape(k, th, zz, wake=0., frown=0., open_=0.):
    """Distance from the axis, and what the surface is like there."""
    s = k['seed']; T, Z = np.meshgrid(th, zz); R = k['R']; x = T * R; z = Z - 1.65; near = S(2.0, 1.2, np.abs(T)); L = lambda q, w: q * wake * w
    ex, ez, es = k['ex'], k['ez'], k['es']; nl, nw, no, nc = k['nose']; mz, mw, mc, mx, mo = k['mouth']; mz = mz - .02 * frown; o = mo * open_ + .010; mw = mw * (1 - .18 * open_)
    # the grain runs round eyes, nose and mouth as round knots
    psi = x.copy(); K = [(ex, ez, es * 1.55), (-ex, ez, es * 1.5), (mx, mz - o * .4, mw * .72), (nc * .6, ez - nl * .85, nw * .9)]
    for a, b, q in K: d2 = (x - a) ** 2 + ((z - b) * .9) ** 2; psi = psi - (.25 + .75 * wake) * q * q * (x - a) / np.maximum(d2, q * q * .8) * S(.9, .3, np.sqrt(d2))
    sw = .05 * fbm(x * 2.2 + 5, Z * .9, s + 3, 3); q = psi + sw + .02 * fbm(x * 7, Z * 2.5, s + 5, 3); ridge, relief, fine, layer = WOOD[k['wood']](q, Z, s)
    skin = np.zeros_like(x); half = lambda a, b, w: G((x - a), w) * 1.
    # the big forms
    tw = .045 * np.sin(T * 3 + s) + .03 * np.sin(T * 5 + Z * .8 + s * 2); flare = .34 * np.exp(-np.maximum(Z, 0) / .33) * (1 + .75 * np.sin(T * 5 + s) + .3 * np.sin(T * 9 + 2 * s)); r = R + tw * (1 - near * .7) + flare - .022 * Z + .05 * fbm(T * 2, Z * .8, s + 11, 3) * (1 - near * .5)
    calm = wake * near * G(np.hypot(x / .36, z / .46), 1.); r = r + relief * (1 - .38 * calm)
    face = np.zeros_like(x); hole = np.zeros_like(x); lid = np.zeros_like(x)
    face += .055 * G(np.hypot(x / .34, (z + .02) / .46), 1.) ; face -= .035 * k['gaunt'] * (G(np.hypot((x - ex * 1.35) / .065, (z - mz - .07) / .12), 1.) + G(np.hypot((x + ex * 1.35) / .065, (z - mz - .07) / .12), 1.))
    for sd in (1, -1):
        X = x - sd * ex; tilt = k['slant'] * X * sd; e2 = np.hypot(X / (es * 1.9), (z - ez) / (es * 1.35)); face -= .072 * G(e2, 1.05)
        bz = ez + es * 1.65 + tilt * 1.2 + .30 * X * sd * -k['knit'] * -1 - .025 * frown * (1 - X * sd / .1); face += k['brow'] * G((z - bz) / (.030 + .012 * fbm(x * 12, z * 3, s + 13, 2)), 1.) * G((X - sd * .01) / .098, 1.2)
        ch = np.hypot((x - sd * ex * 1.25) / .075, (z - (ez - .135) - .25 * np.abs(X)) / .050); face += k['cheek'] * G(ch, 1.1)
        al = es * .62 * np.sqrt(np.clip(1 - (X / (es * 1.30)) ** 2, 0, 1)); y = z - ez - tilt * .55; up, dn = al * .80, al * .62; inside = np.minimum(up - y, y + dn); eye = S(-.004, .004, inside) * (al > 0); hole = np.maximum(hole, eye); face -= eye * es * .95
        rim = G((inside + .010) / .0085, 1.) * (np.abs(X) < es * 1.5) * G(X / (es * 1.45), 1.) ; face += .020 * rim; lid = np.maximum(lid, rim); face += k['bags'] * .012 * (G((y + dn + .034 - .35 * X ** 2 / es) / .008, 1.) + .7 * G((y + dn + .058 - .35 * X ** 2 / es) / .009, 1.)) * G(X / (es * 1.4), 1.)
        for i in range(4): a = math.radians(-32 + 20 * i); t = (X * sd - es * 1.35); face -= .010 * S(0, .02, t) * S(.12, .05, t) * G((y - t * math.tan(a)) / .0055, 1.)
        nl_ = z - (ez - nl * .72); fold = x - sd * (nw * 1.25 + (nl_ < 0) * -nl_ * .55 + mw * .12); face -= .024 * G(fold / .013, 1.) * S(.05, -.03, nl_) * S(-.24, -.12, nl_)
    # nose: a snag of wood
    t = np.clip((ez + .01 - z) / nl, -1, 2); cx = nc * np.sin(np.clip(t, 0, 1) * 2.6); wd = nw * (.42 + .60 * S(.2, .95, t)); prof = no * (.25 + .75 * S(.0, .85, t)) * S(-.18, .05, t) * S(1.10, .97, t); face += prof * G((x - cx) / wd, 1.) ** .8
    for sd in (1, -1): w = np.hypot((x - cx - sd * nw * .82) / (nw * .52), (z - (ez - nl * .92)) / .030); face += no * .36 * G(w, 1.); h = np.hypot((x - cx - sd * nw * .50) / (nw * .26), (z - (ez - nl * 1.015)) / .012); face -= .040 * G(h, 1.) ** 2; hole = np.maximum(hole, .8 * G(h, .8))
    # mouth: a split with lips, deeper as it opens
    X = x - mx; e = np.clip(1 - (X / mw) ** 2, 0, 1) ** .55; mid = mz + mc * (X / mw) ** 2 * (np.abs(X) < mw * 1.4) + .010 * fbm(x * 18, 0 * z + 3, s + 15, 3); jag = .010 * open_ * fbm(x * 34, z * 0 + np.sign(z - mid), s + 17, 3); up, dn = e * (.28 * o + .003) + jag * e, e * (.90 * o + .004) - jag * e; ins = np.minimum(mid + up - z, z - mid + dn); gap = S(-.004, .006, ins) * (e > 0); hole = np.maximum(hole, gap); face -= gap * (.055 + .16 * open_ * e)
    lp = lambda d, w, a: a * G(d / w, 1.) * G(X / (mw * 1.12), 1.); face += lp(z - mid - up - .019, .017, .030) + lp(z - mid + dn + .023, .021, .036); face -= .020 * G((z - mid + dn + .062) / .016, 1.) * G(X / (mw * .8), 1.); face += .045 * G(np.hypot(X / .095, (z - mid + dn + .115) / .055), 1.)
    for i in range(3): bz = ez + es * 1.65 + .085 + .040 * i + .012 * np.sin(x * 14 + i * 2 + s) + k['knit'] * -.10 * np.abs(x); face -= .011 * G((z - bz) / .006, 1.) * G(x / (.19 - .02 * i), 1.)
    if k['beard']: b = S(mz - .05, mz - .17, z - dn * 0) * S(mz - .62, mz - .30, z) * G(x / .20, 1.); bv = fbm(x * 26 + 1.5 * np.sin(z * 9 + s), z * 2.2, s + 19, 3); face += k['beard'] * b * (.030 + .055 * np.clip(bv + .25, 0, 1))
    r = r + face * wake * near; hole = hole * wake * near; lid = lid * wake
    # signs, cut long ago and half grown over
    cut = np.zeros_like(x); spots = [(.62, -.40, .125), (-.60, -.46, .110), (.08, .56, .090)]
    for (a, b, size), name in zip(spots, k['signs']):
        X, Y = (T - a) * R / size, (z - b - .08) / size; m = (np.abs(X) < 1.4) & (np.abs(Y) < 1.4); d = np.full(x.shape, 9., np.float32); wx = X + .10 * fbm(X * 1.5, Y * 1.5, s + 21, 2); wy = Y + .10 * fbm(X * 1.5 + 7, Y * 1.5, s + 22, 2); d[m] = strokes(wx[m], wy[m], name) * size; worn = S(-.55, .05, fbm(X * 1.1 + 3, Y * 1.1, s + 23, 3)); cut = np.maximum(cut, G(d / .0062, 1.) * worn); r = r - .0175 * G(d / .0062, 1.) * worn + .0070 * G((d - .0145) / .0062, 1.) * worn
    return T, Z, r, dict(ridge=ridge, fine=fine, layer=layer, Q=q, hole=hole, lid=lid, cut=cut)
def bark(T, Z, r, q, k):
    """Colour, roughness and crack depth of every point: grey-brown, dark in the cracks, thin olive moss on the weather side."""
    s = k['seed']; hi, lo, bare, floor, mossy, ro = TINT[k['wood']]; hi, lo, floor = map(np.array, (hi, lo, floor)); deep = 1 - q['ridge']; tone = fbm(T * 9, Z * 3, s + 31, 4); g = np.clip(.5 + .5 * q['fine'], 0, 1)[..., None]; lay = q['layer'][..., None]; base = lo * (1 - g) + hi * g
    if bare: base = base * (1 - lay) + np.array(bare) * (.75 + .5 * g) * lay
    elif k['wood'] == 'pine': base = base * (.55 + .75 * lay) * (1 + (lay - .5) * np.array([.35, 0, -.25]))
    base = base * (1 + .35 * tone)[..., None]
    if k['wood'] in ('oak', 'pine'): grey = S(.0, .5, fbm(T * 4 + 8, Z * 1.3, s + 33, 4))[..., None] * .5; base = base * (1 - grey) + np.array([.165, .160, .150]) * grey * (.7 + .6 * g)
    d = np.clip(deep, 0, 1)[..., None] ** .8; base = base * (1 - .93 * d) + floor * .93 * d; moss = S(.12, .45, fbm(T * 7, Z * 4, s + 35, 5) + .28 * np.sin(T + 1.2) - .10 + .18 * S(.9, 0, Z)) * S(.10, .8, deep + .35) * mossy; base = base * (1 - moss[..., None]) + np.array([.050, .058, .026]) * moss[..., None]; base *= (1 - .60 * q['cut'])[..., None]; h = np.clip(q['hole'], 0, 1)[..., None]; base = base * (1 - h) + np.array([.020, .013, .009]) * h; return np.clip(base, .002, 1), np.clip(ro + .12 * deep - .16 * q['lid'] - .2 * q['hole'], .3, 1), np.clip(np.maximum(deep, q['cut']), 0, 1)
def points(T, r, Z, k): lean = .05 * np.sin(k['seed']); return np.stack([r * np.sin(T) + lean * np.maximum(Z - 2.4, 0), -r * np.cos(T) + .4 * lean * np.maximum(Z - 2.4, 0), Z], -1).reshape(-1, 3).astype(np.float32)
def eyes(name, k):
    """Two wet balls of dark amber, grained like wood; at rest they lie under the bark."""
    out = []; n, m = 48, 64; th = np.linspace(0, np.pi, n)[:, None]; ph = np.linspace(0, 2 * np.pi, m, endpoint=False)[None]; D = np.stack([np.sin(th) * np.cos(ph), -np.cos(th) * np.ones_like(ph), np.sin(th) * np.sin(ph)], -1).reshape(-1, 3); i = np.arange(n * m).reshape(n, m); F = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)[:, ::-1]; R = k['es'] * 1.18; rr = np.hypot(D[:, 0], D[:, 2]); a = np.arctan2(D[:, 2], D[:, 0]); f = np.clip(.5 + fbm(a * 9 + 50, rr * 3, k['seed'], 4), 0, 1)[:, None]
    iris = np.array([.16, .066, .012]) * (1 - f) + np.array([.52, .27, .06]) * f; white = np.array([.20, .155, .105]) * (.55 + .7 * f); q = S(.52, .60, rr)[:, None]; c = iris * (1 - q) + white * q; c *= (1 - .75 * G((rr - .56) / .05, 1.))[:, None]; c *= S(.17, .22, rr)[:, None]; c = np.where((D[:, 1] > 0)[:, None], .02, c)
    T, Z, r, _ = shape(k, np.linspace(-1, 1, 401), np.linspace(1.2, 2.3, 441), 1.); x = T * k['R']
    for sd in (1, -1): ii = np.argmin((x - sd * k['ex']) ** 2 + (Z - 1.65 - k['ez']) ** 2); t, rad = T.ravel()[ii], r.ravel()[ii]; rad = rad + R * .10 - R * .55; at = np.array([rad * math.sin(t), -rad * math.cos(t), 1.65 + k['ez']]); out.append(mesh(f'{name} eye {"LR"[sd < 0]}', (D * R + at).astype(np.float32), F, c, np.full(len(D), .06), np.zeros(len(D))))
    return out
def mesh(name, v, f, col, rough, deep, uv=None):
    me = bpy.data.meshes.new(name); f = np.asarray(f, np.int32); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); me.update(calc_edges=True); li = f.ravel()
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[col, np.ones(len(v))].astype(np.float32)[li].ravel()); l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', (np.zeros((len(li), 2)) if uv is None else uv).astype(np.float32).ravel()); l = me.uv_layers.new(name='masks'); l.data.foreach_set('uv', np.c_[rough, deep].astype(np.float32)[li].ravel()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def tree(name, dense=1.):
    k = WHO[name]; th, zz = lines(dense); n, m = len(th), len(zz); i = np.arange(n * m).reshape(m, n); j = np.roll(i, -1, 1); F = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); T, Z, r0, q0 = shape(k, th, zz); P0 = points(T, r0, Z, k); _, _, r, q = shape(k, th, zz, 1.); P1 = points(T, r, Z, k); col, ro, dp = bark(T, Z, r, q, k)
    U = np.stack([T.ravel() * k['R'] / 1., Z.ravel()], -1); uv = U[F.ravel()].reshape(-1, 4, 2); uv[..., 0] += (uv[..., 0].max(1, keepdims=True) - uv[..., 0] > k['R'] * 3) * 2 * np.pi * k['R']; o = mesh('Tree ' + name, P0, F, col.reshape(-1, 3), ro.ravel(), dp.ravel(), uv.reshape(-1, 2)); o.shape_key_add(name='Basis')
    for key, a in (('Wake', (1., 0., 0.)), ('Frown', (1., 1., 0.)), ('Open', (1., 0., 1.))): p = P1 if key == 'Wake' else points(T, shape(k, th, zz, *a)[2], Z, k); b = o.shape_key_add(name=key); b.data.foreach_set('co', (p if key == 'Wake' else P0 + p - P1).ravel())
    return [o] + eyes('Tree ' + name, k)
def export(to, name, parts):
    s = bpy.context.scene; arm = bpy.data.objects.new('Tree', bpy.data.armatures.new('Tree')); s.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); b = arm.data.edit_bones.new('root'); b.head, b.tail = (0, 0, 0), (0, 0, .3)
    for o in parts[1:]: e = arm.data.edit_bones.new('eye_' + o.name[-1]); q = np.array(o.bound_box).mean(0); e.head, e.tail = q, q + [0, -.05, 0]; e.parent = b
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in parts: g = o.vertex_groups.new(name='root' if o == parts[0] else 'eye_' + o.name[-1]); g.add(range(len(o.data.vertices)), 1., 'REPLACE'); o.parent = arm; o.modifiers.new('a', 'ARMATURE').object = arm
    [o.select_set(o in (*parts, arm)) for o in s.objects]; bpy.ops.export_scene.fbx(filepath=f'{to}/SK_Tree_{name}.fbx', use_selection=True, object_types={'ARMATURE', 'MESH'}, add_leaf_bones=False, mesh_smooth_type='FACE', colors_type='LINEAR', bake_anim=False, use_mesh_modifiers=False); print('TREE', name, len(parts[0].data.vertices), flush=True)
def signs(to, n=768):
    """The same signs as pictures for other trunks: red = how deep the cut is, green = the healed rim, alpha = where to lay it."""
    y, x = np.mgrid[0:n, 0:n] / (n - 1) * 2.6 - 1.3
    for i, name in enumerate(SIGNS):
        X = x + .10 * fbm(x * 1.5, y * 1.5, 60 + i, 2); Y = y + .10 * fbm(x * 1.5 + 7, y * 1.5, 70 + i, 2); d = strokes(X, Y, name); worn = S(-.55, .05, fbm(x * 1.1 + 3, y * 1.1, 80 + i, 3)); c, h = G(d / .054, 1.) * worn, G((d - .126) / .054, 1.) * worn; im = bpy.data.images.new(name, n, n, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.stack([c, h, 0 * c, np.maximum(c, h)], -1).astype(np.float32).ravel()); im.filepath_raw = f'{to}/T_Sign_{name}.png'; im.file_format = 'PNG'; im.save()
def look(path, w, spp, names):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = spp; c.use_denoising = True; c.device = 'CPU'; s.view_settings.look = 'AgX - Punchy'; wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.010, .014, .022, 1)
    m = bpy.data.materials.new('b'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; a = N.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; L.new(a.outputs[0], b.inputs['Base Color']); u = N.new('ShaderNodeUVMap'); u.uv_map = 'masks'; x = N.new('ShaderNodeSeparateXYZ'); L.new(u.outputs[0], x.inputs[0]); L.new(x.outputs[0], b.inputs['Roughness']); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 190; t.inputs['Detail'].default_value = 6; g = N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'], t.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .004; L.new(t.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    for i, n in enumerate(names):
        P = tree(n); X = i * 2.1
        for o in P: o.data.materials.append(m); o.location.x = X
        K = P[0].data.shape_keys.key_blocks; K['Wake'].value = 1; K['Open'].value = [.35, .9, .8, .5, .1][list(WHO).index(n)]; K['Frown'].value = [.3, 0, 0, .8, 0][list(WHO).index(n)]
        for at, col, e, sz in (((-2.6, -2.4, 3.6), (.62, .76, 1), 1150, .35), ((2.2, -3.4, 1.5), (1, .80, .60), 200, .6), ((1.8, 1.6, 3.2), (.55, .7, 1), 600, .5)):
            d = bpy.data.lights.new('l', 'AREA'); d.energy, d.color, d.size = e, col, sz; o = bpy.data.objects.new('l', d); s.collection.objects.link(o); from mathutils import Vector; o.location = Vector(at) + Vector((X, 0, 0)); o.rotation_euler = (Vector((X, 0, 1.6)) - o.location).to_track_quat('-Z', 'Y').to_euler()
        cd = bpy.data.cameras.new('c'); cd.lens = 42; cam = bpy.data.objects.new('c', cd); s.collection.objects.link(cam); cam.location = (X + .35, -3.0, 1.55); cam.rotation_euler = (Vector((X, 0, 1.62)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = cam; r = s.render; r.resolution_x, r.resolution_y = w, int(w * 1.25); r.image_settings.file_format = 'JPEG'; r.filepath = f'{path}{n}.jpg'; [setattr(q, 'hide_render', q.name.startswith('Tree') and not q.name.startswith('Tree ' + n)) for q in s.objects]; bpy.ops.render.render(write_still=True); print('STILL', n, flush=True); [bpy.data.objects.remove(q) for q in list(s.objects)]
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; bpy.ops.wm.read_factory_settings(use_empty=True)
    if A[0] == '-': look(A[1], int(A[2]), int(A[3]), A[4:] or list(WHO))
    else:
        os.makedirs(A[0], exist_ok=True); signs(A[0])
        for n in A[1:] or list(WHO): export(A[0], n, tree(n)); [bpy.data.objects.remove(q) for q in list(bpy.data.objects)]
