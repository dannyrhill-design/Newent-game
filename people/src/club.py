"""The crowd inside Chamber 22, a club night for people who love Minneapolis funk, about 1985 to 1992. All of them are made up: nobody here is a likeness of a real person.
python3 club.py list | build NAME | pack     works like crowd.py, whose tools it uses; the movements are in club_moves.py"""
from crowd import *
import crowd, club_moves
from parts import one, normals
C, DRESSES, LOWS = [], ['#7a2fb0', '#c2185b', '#1f49b8', '#111114', '#d8a21c', '#0d8f8a', '#b3162b'], ['#17161c', '#3a1f5c', '#ece8e0', '#5a1230', '#1d2f5e']
JEWEL = ['#6a24a8', '#8e1f7a', '#b01a4a', '#24389c', '#0f7f86', '#c79a1e', '#e9e4da', '#1a1820']
vars(SET).update(name='club', neck=.9, lids=np.True_, near=4200, far=900, hair=1800, farhair=380, tile=640, cols=6, whole=('w-',), cast=lambda: C)
def add(tops=('#ffffff',), bottoms=('#ffffff',), kind='woman', drink=False):
    def deco(fn): C.append(fn); fn.tops, fn.bottoms, fn.kind, fn.glass = list(tops), list(bottoms), kind, drink; return fn
    return deco
AF = {'african': 1}
# --- clothes and trinkets of the time
_shirt = shirt
def shirt(f, tex, lo=1.45, arm=4.3, off=.014, puff=.016): return _shirt(f, tex, lo, arm, off, puff, neck=.5)
def bone_of(f, p): i = int(np.argmin(((f.v[:13380] - np.asarray(p)) ** 2).sum(1))); return f.W[i]
def frill(f, name, top, out, long, tex, waves=5, deep=.014, down=(0, -1, 0)):
    """A gathered strip of cloth hanging from the points in top; out: which way each point faces."""
    top, out = np.array(top, float), np.array(out, float); n = len(top); u = np.linspace(0, 1, n); s = f.h / 1.7; long = np.broadcast_to(long, (n,)); rows = []
    for t in (0, .35, .7, 1.): rows.append(top + np.asarray(down, float) * (long * t)[:, None] * s + out * ((.004 + deep * t * (1.1 + np.sin(u * waves * 6.283))) * s)[:, None])
    v = np.concatenate(rows); W = np.array([bone_of(f, p) for p in top]); W = np.concatenate([W] * 4); fs = [((j) * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(3) for i in range(n - 1)]; uv = np.array([[x * 2, 1 - t] for t in (0, .33, .66, 1) for x in u]); return f.add(Piece(name, v, fs, fs, uv, W, tex, 'body', 1.2, two=True))
def surface(f, y, xs, off=.03):
    """Points across the chest at base height y."""
    v = f.v[:13380]; P = body.P0[:13380]; out = []
    for x in xs: i = np.where((P[:, 2] > 0) & (np.abs(P[:, 1] - y) < .45) & (np.abs(P[:, 0]) < 2.2))[0]; j = i[np.argsort((P[i, 0] - x) ** 2 + (P[i, 1] - y) ** 2)[:6]]; out.append(v[j].mean(0) + [0, 0, off * f.h / 1.7])
    return np.array(out)
def jabot(f, tex, y0=5.3, y1=2.9, n=6, wide=.42, off=.03):
    for i, y in enumerate(np.linspace(y0, y1, n)): p = surface(f, y, np.linspace(-1, 1, 13) * wide * (1 + .25 * np.sin(np.pi * i / (n - 1))), off); frill(f, 'w-ruffle', p, np.tile([0, 0, 1.], (13, 1)), .062, tex, 2.5, .013)
def cuffs(f, tex, long=.055, r=1.32, deep=.016):
    for S in 'LR':
        a, b = f.rig.J(f'lowerarm02.{S}'), f.rig.J(f'wrist.{S}'); d = rg.nz(b - a); x = rg.nz(np.cross(d, [0, 0, 1.])); y = np.cross(d, x); c = a + (b - a) * .84; v = f.v[:13380]; m = np.abs((v - c) @ d) < .012; q = v[m] - c; q = q[np.linalg.norm(q, axis=1) < .08]; R = np.linalg.norm(q - np.outer(q @ d, d), axis=1).max() * r; th = np.linspace(0, 2 * np.pi, 19); o = np.outer(np.cos(th), x) + np.outer(np.sin(th), y); p = frill(f, 'w-cuff', c + o * R, o, long, tex, 7, deep, d); w = np.zeros(p.W.shape); w[:, IX[f'lowerarm02.{S}']] = 1; p.W = w
def pads(f, name, wide=.022, up=.016):
    """Shoulder pads, as big as anybody dared."""
    for p in f.pieces:
        if name in p.name:
            for sg in (1, -1): c = f.at((sg * 1.72, 5.05, 0)); g = np.exp(-((p.v - c) ** 2).sum(1) / .085 ** 2)[:, None]; p.v = p.v + g * [sg * wide, up, 0]
def jacket(f, tex, lo=.4, arm=4.2, off=.041, gap=.55, v=1.2, puff=.008, name='jacket', neck=.92, cut=None):
    """Open down the front. gap: how far apart the edges hang."""
    pick = torso(lo, 6.2, arm, neck); p = shell(f, name, lambda q: pick(q) & ~((q[:, 2] > .1) & (X(q) < gap + .12 * (q[:, 1] - 3))) & (q[:, 1] > (lo if cut is None else np.where(q[:, 2] > 0, lo, cut))), tex, off, 6, 3., .012, puff=lambda q: puff * np.clip((X(q) - 1.9) / .6, 0, 1) + .012 * np.clip((1.9 - q[:, 1]) / 1.2, 0, 1) * (X(q) < 2.2)); pads(f, name); return p
def even(p, k):
    """Lays a pattern on evenly, sleeves and shoulders too: every triangle looks along whichever side it faces."""
    v, f = p.v, p.f; c = v[f].mean(1); n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; arm = np.abs(c[:, 0]) > .19; ax = np.where(np.abs(n[:, 2]) > .5, 0, np.where(arm, 1, np.where(np.abs(n[:, 1]) > .72, 2, 3)))
    P = np.stack([v[:, :2], np.stack([v[:, 2], (v[:, 1] - np.abs(v[:, 0])) * .707], 1), v[:, [0, 2]], v[:, [2, 1]]], 0) * k; key = f + ax[:, None] * len(v); u, inv = np.unique(key, return_inverse=True); p.uv = P[u // len(v), u % len(v)] + 5.; p.t = inv.reshape(-1, 3); return p
def collar(f, tex, frilly=False, y=5.72, long=.062):
    pts = np.array(ring(f, y, .006, 24, wide=.075, group='none')); c = pts.mean(0); out = pts - c; out[:, 1] = 0; out /= np.linalg.norm(out, axis=1, keepdims=True); even(frill(f, 'w-collar', pts, out, long, tex, 9 if frilly else 0, .036 if frilly else .044), .95)
def studs(f, pts, c='#d9d8d4', r=.0065):
    m = flat(c, .2); P = Prop(); n = normals(f.v, f.tri)
    for q in pts: v = f.v[:13380]; b = body.P0[:13380]; i = int(np.argmin(((b - np.asarray(q)) ** 2).sum(1))); d = n[i]; P = Prop().lathe([(0, r * .8), (r * .75, r * .5), (r, 0)], m, 5); f.add(P.pieces('w-stud', 'spine01', rg.frame(d, rg.nz(np.cross(d, [.1, .3, 1]))) @ np.array([[0, 1, 0], [1, 0, 0], [0, 0, -1.]]), v[i] + d * .044 * f.h / 1.7, W=lambda x, i=i: np.repeat(f.W[i:i + 1], len(x), 0)))
def highwaist(f, c='#17161c', dye=None, lo=-7.55, hi=2.15, puff=.005, pat=None, kind='wool', gold='#d8b04a', off=.017):
    t = cloth(kind, c, pat, dye, 5); conceal(f, lo + .35, hi - .5); f.marks = [f.at((0, hi, 1))[1]]; shell(f, 'breeches', legs(lo, hi), t, .012, 8, 4., .012, puff=lambda q: .016 * np.clip((q[:, 1] - .9) / .6, 0, 1) + puff * np.clip(1.15 - np.abs(q[:, 1] + 2.4) / 3.2, 0, 1)); m = flat(gold, .3); P = Prop()
    for sg in (1, -1):
        for y in (1.85, 1.45, 1.05): q = surface(f, y, [sg * .42], off + .016)[0]; W = bone_of(f, q); f.add(Prop().lathe([(0, .004), (.008, .003), (.010, 0)], m, 7, R=rg.rot([1, 0, 0], 1.5)).pieces('w-button', 'hips', np.eye(3), q, f.h / 1.7, W=lambda x, W=W: np.repeat(W[None], len(x), 0)))
def hoops(f, c='#e2b84a', r=.024, side=(1, -1)):
    g = flat(c, .2); q = np.linspace(0, 2 * np.pi, 13)
    for sg in side: a = f.at((sg * .80, 6.86, .16)); a[0] += sg * .006; f.add(Prop().rod([[0, -r + np.cos(t) * r, np.sin(t) * r] for t in q], .0024, g, 4, caps=False).pieces('w-hoop', 'head', rg.rot([0, 1, 0], sg * .35), a, f.h / 1.7))
def drops(f, c='#e2b84a'):
    for sg in (1, -1): a = f.at((sg * .80, 6.86, .16)); a[0] += sg * .006; f.add(Prop().plate([[0, 0], [.013, -.026], [0, -.058], [-.013, -.026]], .004, flat(c, .2)).pieces('w-drop', 'head', rg.rot([0, 1, 0], sg * .6), a, f.h / 1.7))
def beads(f, c='#f0ece2', y=5.55, r=.005, n=26): f.add(Prop().rod(ring(f, y, .004, n, wide=.08), r, flat(c, .2), 5, caps=False).pieces('w-beads', 'neck01'))
def headband(f, tex, y=7.80, wide=.011, off=.005):
    """Tied on before the hair, which then falls over the sides."""
    pts = np.array(ring(f, y, off, 26, group='none')); up = np.array([0, wide, 0]); v = np.vstack([pts - up, pts + up]); n = len(pts); fs = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; uv = np.array([[i / n * 6, j] for j in (0, 1) for i in range(n)]); f.add(Piece('w-band', v, fs, fs, uv, one('head', len(v)), tex, 'body', 1.5, two=True))
def beret(f, c):
    """Raspberry, of course; found second hand."""
    t = fab('wool', c, None, 512, seed=5); s = f.h / 1.7; o = np.array(f.at((0, 7.86, .0))); a = np.linspace(0, 6.2832, 25); prof = [(0, .058), (.045, .056), (.090, .043), (.121, .022), (.126, .006), (.112, -.010), (.092, -.020), (.090, -.034)]; P = Prop().lathe(prof, t, 24, tile=(4, 2)).lathe([(0, .072), (.004, .071), (.005, .055)], t, 6); f.add(P.pieces('beret', 'head', rg.rot([0, 0, 1], -.24) @ rg.rot([1, 0, 0], .06), o + np.array([-.012, .020, .046]) * s, s * float(f.grow.max())))
def gloves(f, c='#0e0d10', lo=3.05): shell(f, 'gloves', arms(lo, 4.62), fab('knit', c, None, 512, seed=6), .004, 2, 6., .004)
def legging(f, tex, lo=-6.6, off=.007): shell(f, 'leggings', legs(lo, 1.3), tex, off, 3, 5., .004)
def warmers(f, c): shell(f, 'warmers', lambda q: (q[:, 1] > -6.9) & (q[:, 1] < -4.7), fab('knit', [c, '#f4f0e8'], 'stripe', 512, seed=8), .02, 4, 6., .012, puff=lambda q: .010 * (1 + np.sin(q[:, 1] * 9)))
def bighair(f, id, c, k=(1.2, 1.15, 1.2), gain=1.2, up=.0, **kw):
    f.hair(id, c, gain, **kw); p = f.pieces[-1]; o = f.at((0, 7.2, .2)); p.v = o + (p.v - o) * np.array(k) + [0, up, 0]; return p
def curly(c, seed=0, n=512, size=44):
    """Tight curls, seen as one mass."""
    a, b = paint.noise(n, size, seed, 3), paint.noise(n, 5, seed + 1, 3); k = np.clip(1 - np.abs(a - .5) * 5.5, 0, 1); lt = float(paint.col(c).mean()); L = (.42 + .35 * lt + (.95 - .75 * lt) * k) * (.75 + .5 * b); return dict(col=(np.clip(paint.col(c) * L[..., None], 0, 1) * 255).astype(np.uint8), rough=.8)
def mane(f, c, wide=1.25, long=6.0, seed=1, tufts=190, front=.95, hang=.5, up=1.):
    """A great soft head of curls: one lumpy mass, and tufts all over it to break the outline. long: how far down it comes, as a height on the base mesh; front: how far round to the face it reaches (0 is straight ahead)."""
    r = np.random.default_rng(seed); o = f.at((0, 7.35, .02)); top = f.at((0, 8.22, 0))[1] + .022 * f.h / 1.7 * up; low = f.at((0, long, 0))[1]; hl = f.at((0, 7.92, 1.05)); chinz = f.at((.85, 7.2, .35)); rx, rz = abs(f.at((.88, 7.4, 0))[0]) + .012, hl[2] - o[2] + .012; nu, nv = 30, 13; V = []; edge = []
    for i in range(nv):
        t = i / (nv - 1); y = top + (low - top) * t ** 1.25; q = np.clip((top - y) / (top - o[1]), 0, 1); R = np.sqrt(1 - (1 - q) ** 2) if q < 1 else 1.; over = np.clip((o[1] - y) / max(o[1] - low, 1e-6), 0, 1); w = 1 + (wide - 1) * (np.sin(np.pi * min(1, .15 + .85 * t) * .62) ** 2) - .22 * over ** 3; op = np.interp(y, [f.at((0, 7.55, 0))[1], hl[1]], [front, .0]); a = np.linspace(-1, 1, nu); a = np.sign(a) * (op + (np.pi - op) * np.abs(a)); zc = o[2] - .02 * over
        V.append(np.stack([np.sin(a) * rx * R * w, np.full(nu, y), zc + np.cos(a) * np.where(np.cos(a) > 0, rz * (1 + (w - 1) * .35), rx * w * 1.02) * R], 1))
    V = np.array(V); sk = f.v[:13380]; sk = sk[sk[:, 1] > low]; ang = np.arctan2(sk[:, 0], sk[:, 2] - o[2]); rad = np.hypot(sk[:, 0], sk[:, 2] - o[2])
    for i in range(1, nv): # never inside the skull
        for j in range(nu):
            p = V[i, j] - [0, 0, o[2]]; g = np.arctan2(p[0], p[2]); m = (np.abs(sk[:, 1] - p[1]) < .013) & (np.cos(ang - g) > .97)
            if m.any() and p[1] > f.at((0, 6.3, 0))[1]: k = max(1., (rad[m].max() + .016) / max(np.hypot(p[0], p[2]), 1e-6)); V[i, j, [0, 2]] = [p[0] * k, o[2] + p[2] * k]
    for i in range(nv): # the edges beside the face turn in to the head, so the hair looks thick and not like a hood
        for j in (nu // 2 - 1, nu // 2):
            if V[i, j, 1] < f.at((0, 7.75, 0))[1]: V[i, j] = [np.sign(V[i, j, 0]) * rx * .55, V[i, j, 1], o[2] - .02]
    lump = nd.gaussian_filter(r.normal(0, 1, (nv, nu)), (.8, 1.0), mode=('nearest', 'wrap')); lump = lump / lump.std() * .009 * np.clip(np.arange(nv) / 3, 0, 1)[:, None]; C = np.array([0, 0, o[2]]); d = V - C; d[..., 1] = 0; d /= np.linalg.norm(d, axis=2, keepdims=True) + 1e-6; V = V + d * lump[..., None]; V[:, :, 1] += lump * .5; V[-1, :, 1] += r.normal(0, .008, nu); V[:, -1] = V[:, 0]
    skin_ = f.tree.query(V.reshape(-1, 3)); n = nu; fs = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(nv - 1) for i in range(n - 1) if i != n // 2 - 1 or V[j + 1, i, 1] > f.at((0, 7.7, 0))[1]]; base = V.reshape(-1, 3); k = (nv - 1) * n; cen = len(base); base = np.vstack([base, base[k:].mean(0) + [0, .03, 0]]); fs += [(k + i + 1, k + i, cen) for i in range(n - 1)]; uv = np.vstack([np.stack([base[:-1, 0] * 0 + np.tile(np.linspace(0, 3, n), nv) / 3, np.repeat(np.linspace(0, .5, nv), n)], 1), [[.5, .52]]])
    jaw = f.at((0, 6.4, 0))[1]; W = one('head', len(base)); m = np.clip((jaw - base[:, 1]) / .10, 0, 1) * hang; W[:, IX['head']] = 1 - m; W[:, IX['spine01']] = m; f.add(Piece('mane', base, fs, fs, uv, W, curly(c, seed), 'hair', 1.6, two=True))
    sh = paint.dye(paint.strands(thin=1.6, seed=seed + 3, wave=1.4), c, 1.25); v, uvs, ff, WW = [], [], [], []; N = d.reshape(-1, 3); pick = r.integers(0, nv * n, tufts)
    for q in pick:
        nn = rg.nz(N[q] + [0, .35 * (1 - (q // n) / nv * 2), 0]); g = rg.nz(np.cross(nn, r.normal(0, 1, 3))); g = rg.nz(g + np.array([0, -.9, 0])); g = rg.nz(g - nn * g.dot(nn) * .8); sd = rg.nz(np.cross(g, nn)); L = r.uniform(.045, .075); wd = r.uniform(.018, .028); p0 = base[q] - nn * .006; var = r.integers(0, 4); b = len(v)
        for t in (0, .5, 1.): p = p0 + g * L * t + nn * (.018 * np.sin(np.pi * min(t, .75))); v += [p - sd * wd / 2, p + sd * wd / 2]; uvs += [[(var + .04) / 4, 1 - t], [(var + .96) / 4, 1 - t]]; WW += [W[q], W[q]]
        ff += [(b, b + 1, b + 3, b + 2), (b + 2, b + 3, b + 5, b + 4)]
    f.add(Piece('tufts', np.array(v), ff, ff, np.array(uvs), np.array(WW), dict(col=sh, rough=.7), 'hair', 1., two=True))
def braids(f, c, n=170, long=.25): curls(f, c, n, long, 4, .017, scalp, 2.4, lambda p: (np.sign(p[0]) * (1.9 if p[2] > .1 else .5), -.55, -.5 if p[2] > .1 else -.3), .05, 1.1, coil=(.0015, 5), segs=6)
def fade(f, c, high=.055, lo=7.55):
    """A high-top, flat as a table."""
    p = shell(f, 'hightop', lambda q: scalp(q, 7.72) & (q[:, 1] > lo), fab('wool', c, None, 512, seed=9, wear=2.), .012, 3, 9., .008, tidy=20); y0, y1 = p.v[:, 1].min(), p.v[:, 1].max(); t = np.clip((p.v[:, 1] - y0) / (y1 - y0), 0, 1); o = f.at((0, 7.6, -.02)); p.v[:, 1] = y0 + (1 - (1 - t) ** 2.6) * (y1 - y0 + high * f.h / 1.7); g = 1 + .07 * (1 - (1 - t) ** 3) + .03 * t; p.v[:, [0, 2]] = o[[0, 2]] + (p.v[:, [0, 2]] - o[[0, 2]]) * g[:, None]; return p
def cocktail(f, c='#d8452e', slim=True, straw_='#f2c53a'):
    """In the right hand, always. It is painted, not see-through."""
    k = flat('#dfe9ec', .1); d = flat(c, .15); P = Prop()
    if slim: P.lathe([(0, -.062), (.026, -.062), (.027, -.048)], k, 9).lathe([(.027, -.048), (.032, .036)], d, 9).lathe([(.032, .036), (.0335, .062), (.030, .061), (.029, .040), (0, .040)], k, 9).rod([[.012, .030, 0], [.030, .100, .012]], .0026, flat(straw_, .4), 4)
    else: P.lathe([(0, -.066), (.030, -.065), (.004, -.058), (.0035, .012), (.012, .022)], k, 9).lathe([(.012, .022), (.044, .058), (0, .056)], d, 9).lathe([(.044, .058), (.050, .068), (.047, .067)], k, 9)
    f.grips = (None, (50, 53, 57, 60, 27)); f.held('R', P, name='w-drink', at=(0, .012, 0))
def shut(f, c='#f0ece4'): collar(f, fab('linen', c, n=512, seed=2), True); jabot(f, fab('linen', c, n=512, seed=2)); cuffs(f, fab('linen', c, n=512, seed=2))
def her(n, h, age, skin, seed, hair, **k): return person(f'fan-{n}', h, 0, age, skin, k.pop('brow', '#17110e'), hair=hair, seed=seed, smile=1.35, layers=k.pop('layers', [lips('#a3123c', .85), lids('#5a2a8c', .6, .24), cheeks('#c4486a', .28)]), **k)
def him(n, h, age, skin, seed, hair, **k): return person(f'fan-{n}', h, 1, age, skin, k.pop('brow', '#17110e'), hair=hair, seed=seed, smile=1.35, **k)
def cheeks(c, a=.3): return (paint.near((.5, 6.95, 1.25), .4, .9), c, a)
def lids(c, a=.5, r=.22): return (paint.near((.31, 7.32, 1.3), r, .7, sq=(.8, 1.3, 1)), c, a)
LEATHER = lambda c='#141316': dict(zip(('col', 'nrm', 'rough'), paint.fabric('leather', c, 1024, seed=3)))
def shades(f, c='#0b0b0e', r=.030):
    dk, s = flat(c, .1), f.h / 1.7; e = f.at((.33, 7.24, 1.42)); P = Prop(); [P.lathe([(0, .004), (r * s, .002), (r * 1.08 * s, 0), (0, -.002)], dk, 12, at=e * [sg, 1, 1] + [sg * .003, 0, .016], R=rg.rot([0, 1, 0], sg * .16) @ rg.rot([1, 0, 0], 1.5)) for sg in (1, -1)]
    P.rod([e + [-.02, .008, .020], e * [-1, 1, 1] + [.02, .008, .020]], .0025, dk, 4); [P.rod([e * [sg, 1, 1] + [sg * r * s, .008, .012], f.at((sg * .90, 7.3, .30)) + [sg * .006, 0, 0]], .0025, dk, 4) for sg in (1, -1)]; f.add(P.pieces('w-shades', 'head'))
# --- the fans
@add(kind='woman')
def fan_1(): # purple paisley, ruffles, a cloud of curls
    f = her(1, 1.70, .52, 'young_african_female', 31, '#1c120f', race=AF, weight=.42); w = fab('linen', '#f2eee6', n=512, seed=2); shirt(f, w, 1.45, 4.3, .010, .002); highwaist(f, '#17161c'); jacket(f, fab('satin', ['#5a1c94', '#a35fd6', '#d9b04c', '#7a2fb8'], 'paisley', seed=4), .9, 4.1); shut(f); mane(f, '#3a2318', 1.45, 5.7, 3); hoops(f); f.shoes('shoes04', '#17161c'); trim(f); return f
@add(['#8a2be0', '#d41f6c', '#d9a520', '#1f5fd0', '#c4c8d2'], kind='woman')
def fan_2(): # sequins and big hair
    f = her(2, 1.67, .56, 'young_african_female', 32, '#21130f', race=AF, weight=.5, cup=.55); p = dress(f, 'aethelraed_flapper_dress', 'sequins', ('#f4f0f4', '#ffffff'), 'satin'); p.tex['dye'][..., 0] = 235; mane(f, '#24150f', 1.65, 6.1, 9, 230, up=1.7); drops(f, '#e8e4ee'); f.shoes('shoes04', '#c9b06a'); return f
@add(['#f4f1ea', '#f3cf3a', '#e85f9a', '#74c7d8'], ['#17161c', '#22346e', '#e9e4da', '#5b1d6e'], 'woman')
def fan_3(): # the beret
    f = her(3, 1.64, .47, 'young_caucasian_female', 33, '#3a2016', brow='#3a2016', eye='green', layers=[lips('#b3123a', .9), lids('#3a3f7a', .5), cheeks('#c4486a', .3)]); T = cloth('linen', [L1, '#15141a'], 'spots', 't', 3); even(shirt(f, T, 1.45, 4.25), .95); collar(f, T); highwaist(f, L2, 'b'); belt(f, LEATHER(), 1.9, .2, .05); f.hair('toigo_curled_under_bob', '#3a2016', 1.2); beret(f, '#b3174f'); hoops(f, '#e85f9a'); f.shoes('shoes04', '#15141a'); trim(f); return f
@add(['#ff4f9a', '#35c8d8', '#f5d23a', '#a24fe0', '#ff7a2e'], ['#ff4f9a', '#a24fe0', '#35c8d8', '#26242c'], 'woman')
def fan_4(): # ra-ra skirt, leg warmers, a ribbon
    f = her(4, 1.61, .46, 'young_caucasian_female2', 34, '#c9964a', brow='#7a5428', eye='blue', layers=[lips('#e0457e', .8), lids('#2f8fc4', .75, .26), cheeks('#e0607e', .4)]); tee(f, 'female_casualsuit02', None, (L1,)); legging(f, fab('knit', '#17161c', n=512)); flare_skirt(f, .47, .11, 'dots', (L2, '#ffffff'), y0=.60, off=.026); flare_skirt(f, .40, .15, 'dots', (L2, '#ffffff'), y0=.54, off=.022); warmers(f, '#ff5a9e'); headband(f, fab('knit', '#ff5a9e', n=256), off=.012); mane(f, '#d8a452', 1.4, 4.9, 4); gloves(f); drops(f, '#35c8d8'); f.shoes('shoes04', '#ece8e0'); return f
@add(['#e8c62e', '#e23f7a', '#2f9f9a', '#d8352e', '#f0ece2', '#7a3fc0'], kind='woman')
def fan_5(): # shoulders out to here
    f = her(5, 1.74, .55, 'young_african_female', 35, '#14100f', race=AF, weight=.38, mods={'cheek/l-cheek-bones': .8}); wear(f, 'toigo_female_double-breasted_suit', [(None, 'wool', L1, None, None, 't'), (DB['shirt'], 'satin', '#141318', None, None, None), (DB['tie'], 'satin', '#141318', None, True, None)]); pads(f, 'female_double', .034, .022); f.hair('toigo_inverted_bob', '#14100f', 1.35); hoops(f, '#e9e4da', .028); beads(f); f.shoes('shoes04', '#141318'); trim(f); return f
@add(['#17151b', '#7d1fae', '#c21c50', '#e9e4ec', '#1f49b8'], kind='woman')
def fan_6(): # polka dots and lace gloves
    f = her(6, 1.66, .5, 'middleage_african_female', 36, '#2b1912', race={'african': .7, 'caucasian': .3}, weight=.62, cup=.6, tone=1.2); dress(f, 'toigo_strapless_ruffle_top_dress', 'spots', (L1, '#f4efe6'), 'satin'); f.marks = [1.24]; gloves(f, '#f0ece4'); headband(f, fab('satin', '#c21c50', n=256)); mane(f, '#3a2318', 1.5, 6.5, 6, up=1.6, hang=0); hoops(f); beads(f, '#e2b84a'); f.shoes('shoes04', '#17151b'); return f
@add(['#141217', '#4a1470', '#6e1024'], ['#141217', '#4a1470', '#6e1024', '#ece8e0'], 'woman', True)
def fan_7(): # lace, leather and a drink
    f = her(7, 1.69, .53, 'young_asian_female', 37, '#14100f', race={'asian': 1}, layers=[lips('#7d0f2a', .95), lids('#1c1620', .85, .26)]); wear(f, 'toigo_bodice_dress_with_lace_ruffle_skirt', [(None, 'satin', L1, None, True, 't')]); legging(f, fab('knit', '#141217', n=512)); jacket(f, LEATHER(), 1.7, 4.15, .034, .7); studs(f, [(sg * x, y, z) for sg in (1, -1) for x, y, z in ((1.05, 5.25, .75), (1.0, 4.8, 1.0), (.95, 4.35, 1.2), (1.5, 5.3, .3), (1.85, 5.2, .2), (.92, 3.9, 1.3))]); bighair(f, 'toigo_blunt_bob_with_bangs', '#14100f', (1.14, 1.04, 1.12), 1.3); drops(f, '#dcdce4'); f.marks = [1.26]; beads(f, '#141217', 5.7, .007); f.shoes('shoes01', '#141217'); cocktail(f, '#c81e5a', False); return f
@add(['#e85f2e', '#2f9fd0', '#e8c62e', '#d93a86', '#5cb85a'], ['#5f7fae', '#22346e', '#17161c', '#ece8e0'], 'woman', True)
def fan_8(): # bolero, high jeans and a permanent wave
    f = her(8, 1.72, .62, 'middleage_caucasian_female', 38, '#7a3a1c', brow='#4a2716', eye='bluegreen', layers=[lips('#c2264a', .85), lids('#6a4a9c', .55), cheeks('#c4486a', .3)]); shirt(f, cloth('knit', [L1, '#17161c'], 'stripe', 't', 4), 1.45, 4.3, .012, .002); highwaist(f, L2, 'b', kind='twill', puff=.012); jacket(f, fab('velvet', '#1b1422', seed=5), 2.5, 4.1, .036, .8); mane(f, '#8a4420', 1.5, 5.2, 5); hoops(f); f.shoes('shoes04', '#17161c'); trim(f); cocktail(f, '#e8962e'); return f
@add(kind='man')
def fan_9(): # dressed for the occasion: the long purple coat
    f = him(9, 1.84, .58, 'young_caucasian_male2', 39, '#a8743c', brow='#7a5428', eye='blue', weight=.68, muscle=.5, layers=[STUBBLE('#8a6236', .5)]); w = fab('linen', '#f4f0e8', n=512, seed=2); shirt(f, w, 1.45, 4.3, .010, .002); highwaist(f, '#1a181e'); jacket(f, fab('satin', ['#4a1a80', '#3a126a'], 'paisley', seed=6), -1.3, 4.1, .043, .6); shut(f, '#f4f0e8'); studs(f, [(sg * x, y, z) for sg in (1, -1) for x, y, z in ((1.5, 5.35, .3), (1.8, 5.25, .1), (2.05, 5.0, .2))], '#e2c060'); f.hair('short04', '#a8743c', 1.2); f.shoes('shoes01', '#1a181e'); trim(f); return f
@add(['#f4f1ea', '#e8c62e', '#e85f9a', '#5fc0d8', '#c9a0ee'], ['#17161c', '#ece8e0', '#4a1a80', '#22346e'], 'man')
def fan_10(): # polka dots and a high-top
    f = him(10, 1.78, .47, 'young_african_male', 40, '#100c0b', race=AF, muscle=.6, weight=.4); T = cloth('satin', [L1, '#141318'], 'spots', 't', 4); even(shirt(f, T, 1.45, 4.3), .95); collar(f, T); highwaist(f, L2, 'b', puff=.013); f.hair('short01', '#15100e', 1.2); fade(f, '#15100e'); hoops(f, r=.012, side=(1,)); beads(f, '#e2b84a', 5.45, .006); f.shoes('shoes04', '#17161c'); trim(f); return f
@add(['#f0ece4', '#c21c50', '#7a2fb0', '#f3cf3a'], kind='man')
def fan_11(): # studs, stone-washed jeans
    f = him(11, 1.80, .5, 'young_caucasian_male', 41, '#5a3520', brow='#4a2c1a', eye='grey', muscle=.62, weight=.42); tee(f, 'male_casualsuit04', None, (L1,), None); f.pieces[-1].tex['col'] = np.where((f.pieces[-1].tex['dye'][..., :1] > 0), f.pieces[-1].tex['col'], np.clip(f.pieces[-1].tex['col'] * 1.45, 0, 255)).astype(np.uint8); jacket(f, LEATHER(), .9, 4.2, .044, .75); studs(f, [(sg * x, y, z) for sg in (1, -1) for x, y, z in ((1.0, 5.25, .75), (.98, 4.8, 1.0), (.95, 4.3, 1.2), (.95, 3.8, 1.3), (1.45, 5.35, .3), (1.8, 5.2, .2), (2.1, 4.9, .1))]); headband(f, fab('knit', '#c21c50', n=256)); mane(f, '#6e4226', 1.12, 4.9, 11, 150, front=1.25); f.shoes('shoes01', '#17161c'); return f
@add(['#8a5fd0', '#c9a94a', '#a81c3c', '#2f8f98', '#e6e1d8', '#2a2a34'], kind='man')
def fan_12(): # a sharp double-breasted suit
    f = him(12, 1.86, .6, 'middleage_african_male', 42, '#14100f', race=AF, muscle=.62, weight=.45, layers=[STUBBLE('#120e0c', .6)]); wear(f, 'toigo_male_double-breasted_suit', [(None, 'satin', [L1, '#ffffff'], 'pin', None, 't'), (DB['shirt'], 'satin', '#141318', None, None, None), (DB['tie'], 'satin', '#141318', None, True, None)]); pads(f, 'male_double', .03, .018); f.hair('short01', '#14100f', 1.2); shades(f); f.shoes('shoes04', '#141318'); trim(f); return f
@add(['#7a2fb0', '#b3174f', '#1f49b8', '#0f7f86', '#c79a1e'], ['#17161c', '#ece8e0', '#4a1a80'], 'man', True)
def fan_13(): # paisley silk and long hair
    f = him(13, 1.75, .55, 'middleage_caucasian_male', 43, '#241611', brow='#1f1410', eye='brown', race={'african': .3, 'caucasian': .4, 'asian': .3}, weight=.44, tone=.82, layers=[STUBBLE('#1a120f', .4)]); T = cloth('satin', [L1, '#17161c', '#f0d890', '#ffffff'], 'paisley', 't', 5); even(shirt(f, T, 1.45, 4.3), 1.25); collar(f, T); highwaist(f, L2, 'b'); headband(f, fab('satin', '#e2b84a', n=256)); mane(f, '#2e1c15', 1.22, 5.0, 7, front=1.05); f.shoes('shoes01', '#17161c'); trim(f); cocktail(f, '#5fa8d8', True, '#e85f9a'); return f
@add(['#e23f7a', '#2f9fd0', '#e8c62e', '#5cb85a', '#ff7a2e'], ['#17161c', '#4a1a80', '#22346e', '#c79a1e'], 'man')
def fan_14(): # baggy trousers, loud shirt, round glasses
    f = him(14, 1.71, .48, 'young_asian_male', 44, '#14100f', race={'asian': 1}, weight=.4); T = cloth('linen', [L1, '#17161c', '#f3cf3a', '#ffffff', '#35c8d8'], 'floral', 't', 6); even(shirt(f, T, .5, 3.1, .020, .02), 1.2); collar(f, T); trousers(f, cloth('twill', L2, None, 'b', 5), -7.55, 2., .016, .022); waistcoat(f, fab('wool', '#17161c', n=512, seed=4), 1.0, .046, 3.2, buttons=None); bighair(f, 'short03', '#14100f', (1.05, 1.16, 1.06), 1.3); shades(f); beads(f, '#e2b84a', 5.45, .006); f.shoes('shoes06', '#ece8e0'); trim(f); return f
@add(['#c79a1e', '#b3174f', '#5b2a9c', '#1f6f58'], ['#17161c', '#3a2a4a', '#4a3a2a'], 'man', True)
def fan_15(): # he was at the first tour
    f = him(15, 1.77, .74, 'old_african_male', 45, '#6a645e', brow='#4a4642', race=AF, weight=.62, tone=1.05); T = fab('satin', '#17161c', n=512, seed=4); shirt(f, T, 1.45, 4.3); collar(f, T); highwaist(f, L2, 'b'); waistcoat(f, cloth('satin', [L1, '#17161c', '#ffffff'], 'paisley', 't', 6), 1.3, .042, 3.4); whiskers(f, '#7a746c', .02); bighair(f, 'afro01', '#6a645e', (1.0, .98, 1.0), 1.1); shades(f); f.shoes('shoes03', '#17161c'); trim(f); cocktail(f, '#a85a1c'); return f
@add(['#17161c', '#5b1d8c', '#b01a4a', '#ece8e0', '#c79a1e'], ['#ece8e0', '#17161c', '#5b1d8c'], 'man')
def fan_16(): # cropped jacket, hat
    f = him(16, 1.73, .53, 'young_african_male', 46, '#17110e', race={'african': .8, 'caucasian': .2}, weight=.38, muscle=.45, tone=1.3); shirt(f, fab('linen', '#f2eee6', n=512, seed=2), 1.45, 4.3, .010, .002); highwaist(f, L2, 'b'); jacket(f, cloth('velvet', [L1, '#e2c060'], 'pin', 't', 5), 2.1, 4.1, .036, .6); shut(f); studs(f, [(sg * 1.0, y, z) for sg in (1, -1) for y, z in ((5.1, .85), (4.6, 1.1), (4.1, 1.25), (3.6, 1.3), (3.1, 1.3))], '#e2c060', .009); f.hair('short02', '#17110e', 1.2); hat = f.part(figure.CAT['fedora_cocked']['file'], fab('wool', '#17161c', n=512, seed=4), 'body', .8, False, two=True, off=.006, bone='head'); hat.v[:, 1] += .015; hat.name = 'w-hat'; print('hat', len(hat.f)); f.shoes('shoes04', '#ece8e0'); trim(f); return f
# --- the people who work here
@add(kind='staff')
def bartender():
    f = person('bartender', 1.79, 1, .52, 'young_african_male', '#17110e', hair='#17110e', race=AF, seed=51, muscle=.62, weight=.42); T = fab('linen', '#f2eee6', n=512, seed=2); shirt(f, T, 1.45, 4.3); collar(f, T, y=5.8, long=.05); highwaist(f, '#17161c'); waistcoat(f, fab('satin', ['#6a3a9c', '#d9b04c', '#a878d8', '#4a1a80'], 'paisley', seed=5), 1.3, .046, 3.6, arm=1.35); t = fab('satin', '#17161c', n=256); c = f.at((0, 5.42, 1.0)) + [0, .004, .045]; f.add(Prop().plate([[0, .006], [.045, .021], [.045, -.021], [0, -.006], [-.045, -.021], [-.045, .021]], .012, t).pieces('w-bow', 'neck01', np.eye(3), c)); f.hair('short01', '#17110e', 1.2); fade(f, '#17110e', .02); f.shoes('shoes04', '#17161c'); trim(f)
    return f
@add(kind='staff')
def dj():
    f = person('dj', 1.73, 0, .5, 'young_african_female', '#17110e', hair='#1c120f', race=AF, seed=52, weight=.42, layers=[lips('#a3123c', .85), lids('#c79a1e', .7, .25)]); tee(f, 'female_casualsuit01', None, ('#17161c',)); f.pieces[-1].tex.pop('dye'); jacket(f, fab('satin', '#6a24a8', seed=4), .6, 4.15, .038, .7, puff=.012); braids(f, '#1c120f'); hoops(f); k = flat('#1a1a20', .3); g = flat('#e2b84a', .3); o = f.at((0, 7.25, .12)); top = np.array(ring(f, 7.3, 0, 8)); r = np.abs(top[:, 0]).max() + .008; hi = max(p.v[:, 1].max() for p in f.pieces if p.group == 'hair') + .008 - o[1]; q = np.linspace(0, np.pi, 11); f.add(Prop().rod([[np.cos(t) * r, np.sin(t) * hi, 0] for t in q], .008, k, 6).pieces('w-phones', 'head', np.eye(3), o)); [f.add(Prop().lathe([(0, .024), (.030, .022), (.040, .010), (.041, -.004)], k, 12).lathe([(0, .026), (.018, .0255)], g, 10).pieces('w-phones', 'head', rg.rot([0, 0, 1], -sg * 1.571), o + np.array([sg * (r - .006), -.01, 0]))) for sg in (1, -1)]; f.shoes('shoes06', '#ece8e0'); trim(f); return f
@add(kind='band')
def singer():
    f = person('singer', 1.71, 0, .52, 'middleage_african_female', '#17110e', hair='#5a1f12', race=AF, seed=53, weight=.46, cup=.5, mods={'cheek/l-cheek-bones': .6}, layers=[lips('#b3123a', .95), lids('#c79a1e', .75, .27), cheeks('#c4486a', .35)]); fab_ = fab('satin', ['#c79a1e', '#fff0b0'], 'sequins'); f.outfit('toigo_halter_dress_with_fluted_skirt', [(None, 'satin', '#d8a828', 'sequins' and None, True)]); f.pieces[-1].tex['col'] = np.clip(np.tile(fab_['col'], (2, 2, 1))[:f.pieces[-1].tex['col'].shape[0], :f.pieces[-1].tex['col'].shape[1]], 0, 255); conceal(f, -9, .5); mane(f, '#6e2a18', 1.75, 5.9, 8, 230, up=1.8); hoops(f, r=.03); gloves(f, '#17151b', 2.4); f.shoes('shoes04', '#c79a1e'); f.grips = (None, (62, 64, 66, 68, 30)); f.held('R', Prop().lathe([(0, -.095), (.009, -.095), (.012, .045)], flat('#17161c', .3), 8).lathe([(.012, .045), (.023, .055), (.026, .072), (.019, .090), (0, .096)], flat('#b8b8c0', .3), 9), name='w-mic', at=(0, .02, 0)); return f
def slung(f, prop, tilt, org, name, ends):
    """An instrument on a strap: rides on the chest."""
    R = rg.rot([0, 1, 0], .10) @ rg.rot([0, 0, 1], tilt); s2 = f.rig.J('spine02'); o = np.array(org); f.add(prop.pieces(name, 'spine02', R, s2 + o)); A, B = [s2 + o + R @ np.array(q) for q in ends]; k = LEATHER(); f.add(Prop().rod([B, f.at((.9, 4.2, 1.1)) + [0, 0, .045], f.at((.95, 5.0, .85)) + [0, .02, .05], f.at((.98, 5.4, .1)) + [0, .055, 0], f.at((.6, 4.6, -.8)) + [0, 0, -.05], f.at((-.6, 3., -1.1)) + [0, 0, -.05], f.at((-1.5, 2.1, -.2)) + [-.05, 0, 0], A], .011, flat('#e2b84a', .4), 5).pieces('w-strap', 'spine02')); f.slung = [R.tolist(), o.tolist()]
@add(kind='band')
def guitarist(): # an ordinary solid guitar of no known make
    f = person('guitarist', 1.76, 0, .5, 'young_caucasian_female', '#6a4a2a', 'blue', hair='#e0c890', seed=54, weight=.36, layers=[lips('#a3123c', .85), lids('#2a2630', .8, .26)]); T = fab('satin', ['#17161c', '#f0ece4'], 'spots', seed=4); even(shirt(f, T, 1.45, 4.25), .95); collar(f, T); highwaist(f, '#b3174f', kind='satin', puff=.008); headband(f, fab('satin', '#17161c', n=256)); mane(f, '#e6cf98', 1.42, 4.8, 12); drops(f); f.shoes('shoes01', '#17161c'); trim(f)
    b = flat('#d9b04c', .2); w = flat('#5a2c16', .4); k = flat('#17161c', .3); s = flat('#d8d8dc', .2); P = Prop().plate([[-.03, .16], [-.10, .245], [-.125, .20], [-.105, .06], [-.125, -.04], [-.14, -.15], [-.06, -.205], [.05, -.20], [.14, -.14], [.12, -.03], [.10, .05], [.135, .13], [.12, .185], [.03, .15]], .038, b, bulge=.003).box((.046, .46, .02), w, (0, .38, .018)).plate([[-.022, 0], [-.04, .06], [-.03, .15], [.05, .17], [.022, 0]], .014, w, (0, .60, .012)).box((.07, .02, .01), k, (0, .09, .03)).box((.07, .02, .01), k, (0, .0, .03)).box((.08, .016, .014), s, (0, -.08, .03)).box((.030, .52, .002), s, (0, .20, .031)); slung(f, P, -1.22, (-.06, -.17, .20), 'w-guitar', ((0, -.2, -.01), (-.10, .24, -.01))); return f
@add(kind='band')
def keytar(): # keys on a strap, the way it was done
    f = person('keytar', 1.82, 1, .52, 'young_african_male', '#17110e', hair='#17110e', race=AF, seed=55, weight=.38, muscle=.5); wear(f, 'toigo_suit_with_dinner_jacket', [(None, 'wool', '#16161a', None, None, None), (DJ['jacket'], 'satin', '#e9e4da', None, None, None), (DJ['shirt'], 'satin', '#7a2fb0', None, None, None), (DJ['black'], 'satin', '#17161c', None, None, None)]); f.pieces[-1].tex.pop('dye'); pads(f, 'dinner', .03, .018); bighair(f, 'afro01', '#17110e', (.92, 1.02, .92)); shades(f); f.shoes('shoes04', '#ece8e0'); trim(f)
    b = flat('#e4e0ea', .25); k = flat('#17161c', .3); P = Prop().box((.15, .60, .035), b, (0, 0, 0)).box((.095, .50, .006), flat('#f8f6f0', .3), (-.018, 0, .020)).box((.045, .30, .03), b, (.045, .44, 0)).box((.02, .20, .008), k, (.045, .45, .018)); [P.box((.052, .012, .008), k, (.004, y, .024)) for y in np.linspace(-.23, .23, 16) if round((y + .23) / .0307) % 7 not in (2, 6)]; P.box((.02, .16, .006), flat('#c21c50', .3), (.06, -.1, .02)); slung(f, P, -1.30, (-.02, -.15, .20), 'w-keytar', ((0, -.3, -.01), (.045, .56, -.01))); return f
if __name__ == '__main__': main()
