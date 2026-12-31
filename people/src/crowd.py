"""The happy crowd: twenty ordinary townspeople, light enough to show a couple of hundred at once.
python3 crowd.py build NAME   makes one person and thins them to two sizes (kept in OUT/crowd/NAME.pkl)
python3 crowd.py pack         bakes the movements (crowd_moves.py) and ties everybody into OUT/crowd/crowd.glb"""
import json, os, pickle, sys, types
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from common import *
import figure, export
from rig import IX, NAMES
OUT = figure.OUT
SMILE = dict(smile=1.05, browup=.15, inner=.55); figure.MORPHS['inner'] = {figure.E_ + 'eyebrows-left-inner-up': 1.}; paint.WORN = .3
L1, L2 = '#e9e6df', '#e2dfd8' # cloth that gets its real colour in the game is painted nearly white
def person(name, h, male, age, skin, brow='#3a2a1c', eye='brown', brows=None, smile=1., muscle=.5, weight=.45, cup=.45, race=None, mods=None, head=1., seed=1, layers=(), hair='#2a1f18', **sk):
    f = Figure(name, h, head, gender=float(male), age=age, muscle=muscle, weight=weight, cup=cup, firm=.6, race=race, morphs=tuple(SMILE), mods=mods); f.v = f.v + sum(d * SMILE[k] * smile for k, d in f.morphs.items()); f.morphs = {}; f.dyes = True
    sk.setdefault('tone', .93 if 'african' not in skin else 1.12); lay = [SCALP(hair), *(layers if male else [lips('#b04a52', .4), *layers])]; f.skin(f'skin_{skin}.jpg', 2.7, eye, lashes=False, brow=brow, brows=brows or ('eyebrow001' if male else 'eyebrow012'), seed=seed, layers=lay, pores=.3, **sk); f.pieces[0].dens = 1.7; return f
SCALP = lambda c: (nd.gaussian_filter(scalp(paint.skin_map().reshape(-1, 3), 7.9).reshape(1024, 1024).astype(np.float32), 2), c, .95) # hair colour under the hair, so thin hair shows no bald skin
def shorts(f, lo=-3.3): conceal(f, lo + .4, .9); return shell(f, 'shorts', legs(lo, 1.25), cloth('twill', L2, None, 'b', 6), .026, 9, 4., .01, puff=lambda q: .022 * np.clip((.6 - q[:, 1]) / 2.5, 0, 1))
def trim(f):
    """Shoe tops go in under trouser legs."""
    p = next(p for p in f.pieces if p.name.startswith('shoes')); k = f.h / 1.7
    for sg in (1, -1): m = p.v[:, 0] * sg > 0; c = f.rig.J('lowerleg02.L' if sg > 0 else 'lowerleg02.R') * [1, 0, 1] + (f.rig.J('foot.L' if sg > 0 else 'foot.R') * [1, 0, 1] - f.rig.J('lowerleg02.L' if sg > 0 else 'lowerleg02.R') * [1, 0, 1]) * .8; t = np.clip((p.v[:, 1] - .075 * k) / (.03 * k), 0, 1)[:, None] * .38 * m[:, None]; p.v = p.v + (c * [1, 0, 1] - p.v * [1, 0, 1]) * t
def whiskers(f, c, low=.0): shell(f, 'beard', lambda q: chin(6.60, 7.05)(q) & (q[:, 1] < 6.95), fab('wool', c, None, 512, seed=9, wear=2.), .017, 6, 6., .012, puff=lambda q: low * np.clip((6.5 - q[:, 1]) / .5, 0, 1) * np.clip(q[:, 2], 0, 1))
def lips(c, a=.6): return (paint.near((0, 6.63, 1.55), .24, .45, sq=(.72, 1.7, 1)), c, a)
STUBBLE = lambda c, a=.6: (np.clip(paint.near((0, 6.35, 1.15), .75, .45, sq=(1, .9, 1)) + paint.near((.72, 6.75, .6), .25, .8) + paint.near((0, 6.83, 1.6), .3, .5, sq=(1, 3.2, 1)), 0, 1), c, a)
def wear(f, id, regions, **kw):
    """regions: (where, cloth, colour(s), pattern, plain, dye), dye being 't' for the top's colour, 'b' for the lower half's, or None. In a pattern the first colour is the one that gets dyed."""
    p = f.outfit(id, [r[:5] for r in regions], **kw); n = p.tex['col'].shape[0]; D = np.zeros((n, n, 3), np.float32); v, u = (np.mgrid[0:n, 0:n] + .5) / n
    for m, _, c, pat, _, dye in regions:
        M = np.broadcast_to(m(u, v) if m else True, (n, n)); k = paint.pattern(pat, ['#ffffff'] + ['#000000'] * (len(c) - 1))[:n, :n, 0] if pat else np.ones((n, n), np.float32); q = np.zeros((n, n, 3), np.float32)
        if dye: q[..., 'tb'.index(dye)] = k
        D[M] = q[M]
    p.tex['dye'] = (D * 255).astype(np.uint8); return p
def cloth(kind, c=L1, pat=None, dye='t', seed=0, n=1024):
    t = fab(kind, c, pat, n, seed=seed); D = np.zeros((n, n, 3), np.uint8)
    if dye: D[..., 'tb'.index(dye)] = 255 if not pat else (paint.pattern(pat, ['#ffffff'] + ['#000000'] * (len(c) - 1))[:n, :n, 0] * 255).astype(np.uint8)
    t['dye'] = D; return t
def tee(f, id, pat=None, cols=(L1,), jeans=None, jk='twill', plain=True, kind='knit'):
    """T-shirt and jeans; jeans None keeps them denim blue, a light colour lets them be dyed."""
    cut = .42 if 'female' in id or id[-1] in '246' else .43; low = lambda u, v: (v > cut) & (u < .78)
    return wear(f, id, [(None, kind, list(cols), pat, plain, 't'), (low, jk, jeans or '#4a5f7c', None, None, 'b' if jeans else None)])
def dress(f, id, pat=None, cols=(L1,), kind='linen', **kw): return wear(f, id, [(None, kind, list(cols), pat, True, 't')], **kw)
def flare_skirt(f, y1, flare, pat=None, cols=(L2,), dye='b', y0=.6, kind='linen', off=.028): return skirt(f, 'skirt', cloth(kind, list(cols), pat, dye), y0, y1, flare, 48, 14, off, 8, (4, 2), sim=False)
def straw(f, band='#7a3b34', wide=1.):
    t = dict(zip(('col', 'nrm', 'rough'), paint.fabric('wool', '#d9bd80', 512, seed=4))); hat = f.part(figure.CAT['fedora01']['file'], t, 'body', .8, False, two=True, off=.006, bone='head'); hat.v[:, 1] += .02 * f.h / 1.7; c = hat.v.mean(0); hat.v = c + (hat.v - c) * 1.07 * np.array([wide, 1, wide])
def flowers(f, seed=0):
    """A ring of flowers on the hair, for dancing round the maypole."""
    r = np.random.default_rng(seed); pts = np.array(ring(f, 7.78, .006, 22)); P = Prop().rod(pts.tolist(), .006, flat('#4d7434', .8), 5)
    for i, q in enumerate(pts[:-1]): c = ['#fff6ea', '#f3a5b8', '#f6cf4a', '#e8697a', '#b59be0'][i % 5]; s = .017 + .005 * r.random(); P.lathe([(0, -.004), (s, .004), (s * .8, .011), (0, .007)], flat(c, .8), 6, at=q, R=rg.rot([1, 0, 0], .5) if q[2] > 0 else np.eye(3))
    f.add(P.pieces('flowers', 'head'))
def shades(f):
    dk = flat('#0b0b0e', .1); P = Prop(); e = f.at((.31, 7.28, 1.42)); s = f.h / 1.7; [P.lathe([(0, .003), (.025 * s, .003), (.026 * s, 0), (0, -.002)], dk, 10, at=e * [sg, 1, 1] + [0, 0, .012], R=rg.rot([1, 0, 0], 1.5)) for sg in (1, -1)]
    P.rod([e * [1, 1, 1] + [0, .004, .014], e * [-1, 1, 1] + [0, .004, .014]], .0022, dk, 4); [P.rod([e * [sg, 1, 1] + [sg * .024 * s, .004, .010], f.at((sg * .84, 7.3, .35)) + [sg * .004, 0, 0]], .0022, dk, 4) for sg in (1, -1)]; f.add(P.pieces('shades', 'head'))
def cap(f, tex, peak=True):
    line = lambda q: np.interp(q[:, 2], [-1.2, -.3, .2, .8, 1.6], [7.25, 7.4, 7.55, 7.72, 7.82]); shell(f, 'cap', lambda q: (q[:, 1] > line(q)) & (q[:, 1] > 7), tex, .026, 10, 5., .006, tidy=30)
    if peak: a = np.linspace(-1.05, 1.05, 11); c = f.at((0, 7.83, 1.32)); s = f.h / 1.7; o = np.array([[np.sin(x) * .083, 0] for x in a] + [[np.sin(x) * .078, np.cos(x) * .068 + .012] for x in a[::-1]]) * s; f.add(Prop().plate(o, .004, tex, bulge=.0).pieces('peak', 'head', rg.rot([1, 0, 0], 1.75), c + np.array([0, .006, -.045 * s])))
W, K = [], []
def add(pal, bottoms=('#ffffff',), kind=None):
    def deco(fn): W.append(fn); fn.tops, fn.bottoms, fn.kind = pal, bottoms, kind; return fn
    return deco
BRIGHT = ['#d8453e', '#e8a02e', '#f0c93a', '#4f9d5b', '#2f87a8', '#3d5fa8', '#8a57a0', '#d9698c', '#f1ece0', '#6cb7b0']; SOFT = ['#9fb8d0', '#e6cdb0', '#c7d3a8', '#e3a9a0', '#f0ead8', '#b7a5cc', '#7f98a8', '#e8d487']; CHINO = ['#c9b48c', '#5b6470', '#3c4a63', '#8d7f66', '#e3dac4', '#5d6b4c']; SKIRT = ['#3d5fa8', '#c94f4a', '#4f8d68', '#e0b13c', '#7a5a92', '#2f4a63', '#d98aa0']
@add(BRIGHT, kind='woman')
def woman_1():
    f = person('woman-1', 1.66, 0, .5, 'young_caucasian_female', '#8a4a24', 'green', hair='#a8542a', seed=1); dress(f, 'toigo_dress_with_tiered_skirt', 'sprig', (L1, '#ffffff', '#f7d9c0', '#fff1b8')); f.hair('long01', '#a8542a', 1.15); f.shoes('shoes04', '#c9a27a'); flowers(f, 1); return f
@add(BRIGHT, kind='woman')
def woman_2():
    f = person('woman-2', 1.70, 0, .52, 'young_african_female', '#17110e', hair='#1d1512', seed=2, race={'african': 1}); tee(f, 'female_casualsuit01'); f.hair('afro01', '#1d1512', 1.3); f.shoes('shoes06', '#f0eee8'); trim(f); return f
@add(SOFT, SKIRT, 'woman')
def woman_3():
    f = person('woman-3', 1.60, 0, .64, 'middleage_asian_female', '#1a1412', hair='#1b1513', seed=3, race={'asian': 1}); tee(f, 'female_casualsuit02'); flare_skirt(f, .30, .13, 'dots', (L2, '#ffffff')); f.hair('bob01', '#1b1513', 1.3); f.shoes('shoes04', '#2f3a55'); return f
@add(SOFT, SKIRT, 'woman')
def woman_4():
    f = person('woman-4', 1.57, 0, .86, 'old_caucasian_female', '#a9a39a', 'lightblue', hair='#dcd9d2', seed=4, weight=.6, cup=.6); tee(f, 'female_casualsuit02', kind='linen'); flare_skirt(f, .22, .10, 'sprig', (L2, '#ffffff', '#f6e7c8', '#ffffff')); shell(f, 'cardigan', lambda q: torso(-.2, 6.2, 4.1, .9)(q) & ~((q[:, 2] > .2) & (X(q) < .42)), fab('knit', '#efe6d6', n=512, seed=3), .027, 7, 3., .008); f.hair('short02', '#dcd9d2', 1.1); f.shoes('shoes04', '#8c6f5a'); return f
@add(BRIGHT, kind='woman')
def woman_5():
    f = person('woman-5', 1.68, 0, .66, 'middleage_african_female', '#1a1210', hair='#2a1c16', seed=5, race={'african': 1}, weight=.62, cup=.6); dress(f, 'aethelraed_flapper_dress', 'sprig', (L1, '#ffe9a8', '#ffffff', '#f7c9a0')); f.hair('culturalibre_hair_05', '#2a1c16', 1.2); f.shoes('shoes04', '#d8b45a'); return f
@add(BRIGHT, ['#7f98b8', '#e3dac4', '#5b6470', '#f0ede4'], 'woman')
def woman_6():
    f = person('woman-6', 1.63, 0, .47, 'young_asian_female', '#241a18', hair='#231a18', seed=6, race={'asian': 1}); tee(f, 'female_casualsuit02', 'stripe', (L1, '#ffffff')); shorts(f, -2.4); f.hair('ponytail01', '#231a18', 1.3); f.shoes('shoes06', '#e9e6de'); return f
@add(SOFT, CHINO, 'woman')
def woman_7():
    f = person('woman-7', 1.72, 0, .7, 'middleage_caucasian_female', '#6b4a30', 'blue', hair='#c79a5c', seed=7, weight=.72, cup=.6); tee(f, 'female_casualsuit01', None, (L1,), L2, kind='linen'); shell(f, 'tunic', lambda q: torso(-1.1, 6.2, 2.6, .8)(q), cloth('linen', [L1, '#ffffff'], 'dots', 't', 7), .034, 10, 3., .01); f.hair('bob02', '#c79a5c', 1.15); f.shoes('shoes06', '#b8a48c'); trim(f); return f
@add(BRIGHT, SKIRT, 'woman')
def woman_8():
    f = person('woman-8', 1.75, 0, .5, 'young_caucasian_female2', '#5a3a20', 'blue', hair='#d8b468', seed=8); tee(f, 'female_casualsuit02', kind='linen'); flare_skirt(f, .36, .2); f.hair('braid01', '#d8b468', 1.1, soft=.4); f.shoes('shoes04', '#a85a44'); flowers(f, 8); return f
@add(BRIGHT, CHINO, 'man')
def man_1():
    f = person('man-1', 1.80, 1, .5, 'young_caucasian_male', '#5a3a20', 'blue', hair='#8a5a30', seed=11, layers=[STUBBLE('#6a4428', .3)]); tee(f, 'male_casualsuit04', None, (L1,), L2); f.hair('short03', '#8a5a30', 1.2); f.shoes('shoes06', '#efece4'); return f
@add(SOFT, kind='man')
def man_2():
    f = person('man-2', 1.78, 1, .66, 'middleage_caucasian_male', '#4a3626', 'brownlight', hair='#5b4230', seed=12, weight=.66); wear(f, 'male_casualsuit03', [(None, 'linen', [L1, '#ffffff', '#ffffff'], 'plaid', True, 't'), (lambda u, v: (v < .6) & (u > .1) & (u < .83), 'twill', '#5a6b84', None, None, None), (lambda u, v: (u > .83) & (v > .18), 'linen', [L1, '#ffffff', '#ffffff'], 'plaid', True, 't')]); whiskers(f, '#5b4230', .008); f.hair('short01', '#5b4230', 1.2); f.shoes('shoes01', '#6b4a30'); return f
@add(BRIGHT, kind='man')
def man_3():
    f = person('man-3', 1.84, 1, .5, 'young_african_male', '#14100e', hair='#17120f', seed=13, race={'african': 1}, muscle=.65); tee(f, 'male_casualsuit06', 'stripe', (L1, '#ffffff'), '#39465c'); f.hair('short04', '#17120f', 1.2); f.shoes('shoes06', '#f3f1ea'); return f
@add(SOFT, CHINO, 'man')
def man_4():
    f = person('man-4', 1.72, 1, .88, 'old_caucasian_male', '#c2beb6', 'blue', brows='eyebrow009', hair='#dedbd4', seed=14, weight=.55); wear(f, 'male_casualsuit03', [(None, 'linen', L1, None, True, 't'), (lambda u, v: (v < .6) & (u > .1) & (u < .83), 'twill', L2, None, None, 'b'), (lambda u, v: (u > .83) & (v > .18), 'linen', L1, None, True, 't')]); waistcoat(f, fab('wool', '#6e6454', n=512, seed=4), off=.042, wide=.5, buttons=None); f.hair('short02', '#dedbd4', 1.1); cap(f, fab('wool', '#7d7362', n=512, seed=5)); f.shoes('shoes01', '#5b3e28'); return f
@add(['#e8e4da', '#d8a07c', '#a9bfd0', '#c9cfa4'], kind='man')
def man_5():
    f = person('man-5', 1.86, 1, .6, 'middleage_caucasian_male', '#a8743c', 'green', hair='#b98448', seed=15, muscle=.7, weight=.6, layers=[STUBBLE('#a8743c', .45)]); q = f.outfit('male_worksuit01'); f.hair('short04', '#b98448', 1.2); f.shoes('shoes03', '#5a4028'); straw(f, wide=1.12); return f
@add(BRIGHT, CHINO, 'man')
def man_6():
    f = person('man-6', 1.73, 1, .52, 'young_asian_male', '#16110f', hair='#1c1614', seed=16, race={'asian': 1}); tee(f, 'male_casualsuit04', None, (L1,), L2, kind='linen'); f.hair('short03', '#1c1614', 1.3); f.shoes('shoes06', '#c8c4ba'); return f
@add(BRIGHT, ['#e3dac4', '#f0ede4', '#b9a888'], 'man')
def man_7():
    f = person('man-7', 1.76, 1, .7, 'middleage_african_male', '#1a1412', hair='#2a2320', seed=17, race={'african': 1}, weight=.62, layers=[STUBBLE('#1a1412', .5)]); wear(f, 'male_casualsuit03', [(None, 'linen', [L1, '#ffffff', '#f7e2b8', '#ffffff'], 'sprig', True, 't'), (lambda u, v: (v < .6) & (u > .1) & (u < .83), 'linen', L2, None, None, 'b'), (lambda u, v: (u > .83) & (v > .18), 'linen', [L1, '#ffffff', '#f7e2b8', '#ffffff'], 'sprig', True, 't')]); f.hair('short04', '#2a2320', 1.2); f.shoes('shoes01', '#8a6440'); straw(f); return f
@add(SOFT, CHINO, 'man')
def man_8():
    f = person('man-8', 1.79, 1, .8, 'old_caucasian_male', '#8f8a82', 'grey', brows='eyebrow009', hair='#c4beb4', seed=18, weight=.75); tee(f, 'male_casualsuit04', None, (L1,), L2, kind='linen'); whiskers(f, '#cfcac0', .03); f.hair('short01', '#c4beb4', 1.1); f.shoes('shoes03', '#6a5038'); return f
KID = dict(muscle=.45, weight=.42, cup=0., age=.19)
@add(BRIGHT, SKIRT, 'child')
def child_1():
    f = person('child-1', 1.28, 0, skin='young_caucasian_female', brow='#a8803c', eye='blue', hair='#d8b060', seed=21, **KID); tee(f, 'female_casualsuit02'); flare_skirt(f, .33, .22, 'dots', (L2, '#ffffff'), y0=.6); f.hair('ponytail01', '#d8b060', 1.1); f.shoes('shoes04', '#c8504a'); flowers(f, 21); return f
@add(BRIGHT, ['#7f98b8', '#c9b48c', '#5b6470', '#4a6a58'], 'child')
def child_2():
    f = person('child-2', 1.36, 1, skin='young_caucasian_female2', brow='#6a4426', eye='brownlight', hair='#8a5228', seed=22, **KID); tee(f, 'female_casualsuit02', 'stripe', (L1, '#ffffff')); shorts(f); f.hair('short03', '#8a5228', 1.2); f.shoes('shoes06', '#d8453e'); return f
@add(BRIGHT, kind='child')
def child_3():
    f = person('child-3', 1.22, 0, skin='young_african_female', brow='#17110e', hair='#1d1512', seed=23, race={'african': 1}, **KID); tee(f, 'female_casualsuit01'); f.hair('braid01', '#1d1512', 1.3); f.shoes('shoes06', '#e8a8bc'); trim(f); return f
@add(BRIGHT, ['#7f98b8', '#c9b48c', '#8a5a4a'], 'child')
def child_4():
    f = person('child-4', 1.32, 1, skin='young_asian_female', brow='#16110f', hair='#1c1614', seed=24, race={'asian': 1}, **KID); tee(f, 'female_casualsuit02', None, (L1,)); shorts(f); f.hair('short01', '#1c1614', 1.3); f.shoes('shoes06', '#3d5fa8'); return f
# what differs between one crowd and another (club.py changes these): triangles near and far, picture tiles, folder, movements, and names of small pieces that are never thinned
SET = types.SimpleNamespace(name='crowd', near=3700, far=820, hair=1300, farhair=300, tile=512, cols=4, neck=0, lids=False, mouth=1., soft=1., whole=(), cast=lambda: W)
NAME = lambda fn: fn.__name__.replace('_', '-')
# --- the reduced skeleton: no eyes, fingers in a natural curl, fewer joints in the back
RB = ['hips', 'spine04', 'spine02', 'spine01', 'neck01', 'head'] + [f'{b}.{S}' for S in 'LR' for b in ('clavicle', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist', 'upperleg01', 'upperleg02', 'lowerleg01', 'foot')]
RI = {b: i for i, b in enumerate(RB)}
def nearest(b):
    if b in RI: return b
    if b.startswith('finger'): return 'wrist' + b[-2:]
    if b.startswith('eye'): return 'head'
    return {'spine05': 'spine04', 'spine03': 'spine02', 'neck02': 'head'}.get(b) or b.replace('lowerleg02', 'lowerleg01')
def parent(b):
    q = rg.PAR[IX[b]]
    while q >= 0 and nearest(NAMES[q]) == b: q = rg.PAR[q]
    return -1 if q < 0 else RI[nearest(NAMES[q])]
RP = [parent(b) for b in RB]; TO = np.zeros((len(NAMES), len(RB))); TO[np.arange(len(NAMES)), [RI[nearest(b)] for b in NAMES]] = 1
def curled(fig, d, grip=(34, 38, 42, 48, 20)):
    """Bends the fingers once and for all, then hands their weights to the wrist."""
    rig = fig.rig; R = [np.eye(3)] * len(NAMES); H = rig.head.copy()
    def put(n, Rw): i = IX[n]; R[i] = Rw; H[i] = H[rg.PAR[i]] + R[rg.PAR[i]] @ (rig.head[i] - rig.head[rg.PAR[i]])
    for S, g in zip('LR', getattr(fig, 'grips', (grip, grip))): rig.fingers(S, g or grip, np.eye(3), put)
    d['v'], M, _ = rg.skin(d['v'], d['W'], rig, np.array(R), H); n = np.einsum('vij,vj->vi', M, d['n']); d['n'] = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9); d['W'] = d['W'] @ TO; return d
def thin(d, target, keep):
    """Blender takes triangles away; keep(v) from 0 to 1 says where to leave more of them."""
    import bpy, look; from scipy.spatial import cKDTree
    v, n, uv, W, f = (d[k] for k in ('v', 'n', 'uv', 'W', 'f')); bpy.ops.wm.read_factory_settings(use_empty=True); u, first, inv = np.unique(np.round(v, 6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); ff = inv[f]; ok = (ff[:, 0] != ff[:, 1]) & (ff[:, 1] != ff[:, 2]) & (ff[:, 0] != ff[:, 2]); ff, fo = ff[ok], f[ok]
    if target < len(ff):
        o = look.mesh('m', v[first], ff, fo, uv, yup=False); g = o.vertex_groups.new(name='k'); k = keep(v[first]); [g.add([i], float(1 - w), 'REPLACE') for i, w in enumerate(k)]; m = o.modifiers.new('d', 'DECIMATE'); m.vertex_group = 'k'; m.vertex_group_factor = 1.; m.use_collapse_triangulate = True; m.ratio = target / len(ff)
        me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); nv, nl = len(me.vertices), len(me.loops); co = np.zeros(nv * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); li = np.zeros(nl, np.int32); me.loops.foreach_get('vertex_index', li); lu = np.zeros(nl * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', lu); lu = lu.reshape(-1, 2)
    else: co, li, lu = v, f.ravel(), uv[f.ravel()]
    # normals and weights come from the nearest corners of the full model that face the same way
    i = cKDTree(v).query(co, k=4)[1]; key = np.c_[li, np.round(lu * 65535)].astype(np.int64); _, fi, iv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = li[fi]; N = n[i].mean(1); N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9); return dict(v=co[vi], n=N[vi], uv=lu[fi], W=W[i].mean(1)[vi], f=iv.reshape(-1, 3))
def uncover(d, H):
    """Leaves out what nobody can see: cloth and skin right under another layer, and the inside of the mouth."""
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    v, f = d['v'], d['f']; g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); s = np.linalg.norm(g, axis=1); f = f[s > 1e-10]; g = g[s > 1e-10] / s[s > 1e-10, None]; t = BVHTree.FromPolygons(v.tolist(), f.tolist()); c = v[f].mean(1); a = np.where(np.abs(g[:, 1:2]) < .8, [[0, 1, 0]], [[1, 0, 0]]); a = np.cross(g, a); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(g, a); keep = np.ones(len(f), bool); top = H * .87
    for i in range(len(f)):
        face = c[i, 1] > top and abs(c[i, 0]) < .04 and c[i, 2] > 0; far = .06 if face else .034; hid = True
        for q in (g[i], g[i] + a[i] * .9, g[i] - a[i] * .9, g[i] + b[i] * .9, g[i] - b[i] * .9):
            q = q / np.linalg.norm(q); hit = t.ray_cast(Vector(c[i] + g[i] * 4e-4), Vector(q), far)
            if hit[0] is None or (not face and np.dot(g[hit[2]], q) < .1): hid = False; break
        keep[i] = not hid
    for _ in range(2): e = np.zeros(len(v), bool); _, u = np.unique(np.round(v, 5), axis=0, return_inverse=True); u = u.ravel(); e = np.zeros(u.max() + 1, bool); e[u[f[keep]].ravel()] = True; keep |= e[u[f]].any(1) & (c[:, 1] < top) # a little is left under every edge
    return {**d, 'f': f[keep]}
def join(ds): off = np.cumsum([0] + [len(d['v']) for d in ds]); return {**{k: np.vstack([d[k] for d in ds]) for k in ('v', 'n', 'uv', 'W')}, 'f': np.vstack([d['f'] + o for d, o in zip(ds, off)])}
def dilate(img, on):
    j = nd.distance_transform_edt(~on, return_distances=False, return_indices=True); return img[j[0], j[1]]
def eyecaps(d, n, rings):
    """Just the front of both eyes, as a few rings round the pupil, made of corners the full eyes already have."""
    out = []
    for sg in (1, -1):
        i = np.where((d['v'][:, 0] * sg > 0) & (d['n'][:, 2] > .05))[0]; v = d['v'][i]; c = (v.min(0) + v.max(0)) / 2; R = np.ptp(v[:, 0]) / 2; a = np.arange(n) * 2 * np.pi / n
        at = np.vstack([[c[:2]]] + [c[:2] + R * .93 * np.sin(k / rings * 1.45) * np.stack([np.cos(a), np.sin(a)], 1) for k in range(1, rings + 1)]); j = i[((v[None, :, :2] - at[:, None]) ** 2).sum(2).argmin(1)]
        f = [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)] + [t for r in range(rings - 1) for k in range(n) for p, q in [(1 + r * n + k, 1 + r * n + (k + 1) % n)] for t in ((p, p + n, q + n), (p, q + n, q))]; out.append({**{k: d[k][j] for k in ('v', 'n', 'uv', 'W')}, 'f': np.array(f)})
    return join(out)
EYES = __import__('body').Part(__import__('mh').CAT['eyeMesh']).id
def build(name):
    import crowd_moves; fn = next(q for q in SET.cast() if NAME(q) == name); f = fn(); f.finish(crowd_moves.rest(f), 1024); H = f.h; nk = lambda q: SET.neck * (((q[:, 1] > H * .79) & (q[:, 1] < H * .85) & (np.abs(q[:, 0]) < .13)) | np.any([np.abs(q[:, 1] - m) < .02 for m in getattr(f, 'marks', [-9])], 0)); y = lambda q: np.maximum(np.maximum(nk(q), np.clip((q[:, 1] - H * .84) / (H * .03), 0, 1) * np.where((np.abs(q[:, 0]) < .065 * H / 1.7) & (q[:, 2] > .02), .985, .9)), .6 * hands(q)); mo = f.at((0, 6.72, 1.6)); ey = f.at((.31, 7.28, 1.35)); lid = lambda q: SET.lids & (np.hypot((np.abs(q[:, 0]) - ey[0]) / 1.35, q[:, 1] - ey[1]) < .0135 * H / 1.7) & (q[:, 2] > ey[2] - .02); fine = lambda q: np.where((np.abs(q[:, 0]) < .034 * H / 1.7) & (np.abs(q[:, 1] - mo[1]) < .032 * H / 1.7) & (q[:, 2] > mo[2] - .035) | lid(q), SET.mouth, y(q) * SET.soft); wr = f.rig.J('wrist.L'); hands = lambda q: (np.abs(q[:, 0]) > wr[0] - .01) & (q[:, 1] < wr[1] + .02)
    f.pieces = [p for p in f.pieces if not p.name.startswith('teeth')]; eyes = next(p for p in f.pieces if p.name == EYES); eyes.group = 'eyes'; whole = [p for p in f.pieces if p.name.startswith(SET.whole)] if SET.whole else []
    for p in whole: p.group = 'whole'
    solid = uncover(curled(f, join([d for d in (export.gather(f, k, False) for k in ('head', 'body')) if d])), H); extra = [curled(f, export.gather(f, 'whole', False))] if whole else []; ball = export.gather(f, 'eyes', False); ball['W'] = ball['W'] @ TO; ball['n'] /= np.linalg.norm(ball['n'], axis=1, keepdims=True) + 1e-9; none = lambda v: np.zeros(len(v)); hr = export.gather(f, 'hair', False); br = [p for p in f.pieces if p.group == 'face']; face = export.gather(f, 'face', False)
    for d in (hr, face): d['W'] = d['W'] @ TO
    full = [len(d['f']) for d in (solid, hr, face)] + [int(lid(solid['v'][solid['f']].mean(1)).sum())]; body_ = join([thin(solid, SET.near, fine), eyecaps(ball, 12, 4), *extra]); small = join([thin(solid, SET.far, lambda v: .8 * y(v)), eyecaps(ball, 6, 2), *[thin(e, min(160, len(e['f'])), lambda v: np.zeros(len(v))) for e in extra]]); near = join([body_, thin(hr, SET.hair, lambda v: np.zeros(len(v))), thin(face, 260, lambda v: np.zeros(len(v)))]); far = join([small, thin(hr, SET.farhair, lambda v: np.zeros(len(v)))]); ns = [len(body_['v']), len(small['v'])]
    M, Hh = f.maps['solid'], f.maps['hair']; used = np.zeros((1024, 1024), bool)
    for p in f.pieces:
        if p.group in ('head', 'body', 'eyes', 'whole') and hasattr(p, 'auv'):
            for q in p.auv: a, b = (q.min(0) * 1024 - 2).astype(int).clip(0), (q.max(0) * 1024 + 3).astype(int); used[a[1]:b[1], a[0]:b[0]] = True
    hair = Hh['col'].copy(); hair[..., :3] = dilate(hair[..., :3], hair[..., 3] > 60)
    os.makedirs(f'{OUT}/{SET.name}', exist_ok=True); pickle.dump(dict(name=name, kind=fn.kind, h=H, rig=f.rig, lods=[(near, ns[0]), (far, ns[1])], col=dilate(M['col'], used), dye=dilate(M['orm'], used)[..., [0, 2]], hair=hair, tops=fn.tops, bottoms=fn.bottoms, glass=getattr(fn, 'glass', False), slung=getattr(f, 'slung', None)), open(f'{OUT}/{SET.name}/{name}.pkl', 'wb')); print(name, 'full', full, 'near', len(near['f']), len(near['v']), 'far', len(far['f']), len(far['v']))
def tile(i, n):
    """Where person i's two pictures sit in the shared one: x, y, size."""
    s, c = SET.tile, SET.cols; return (i % c * s, i // c * s, s), (i % (2 * c) * s // 2, (n + c - 1) // c * s + i // (2 * c) * s // 2, s // 2)
def pack():
    from crowd_moves import bake; P = [pickle.load(open(f'{OUT}/{SET.name}/{NAME(q)}.pkl', 'rb')) for q in SET.cast() if os.path.exists(f'{OUT}/{SET.name}/{NAME(q)}.pkl')]; n = len(P); g = export.Glb(); J = g.j; TW, TH = SET.cols * SET.tile, (n + SET.cols - 1) // SET.cols * SET.tile + (n + 2 * SET.cols - 1) // (2 * SET.cols) * SET.tile // 2; C = np.zeros((TH, TW, 4), np.uint8); C[..., 3] = 255; D = np.zeros((TH // 2, TW // 2, 3), np.uint8); D[..., 1] = 0; kids = []
    for i, p in enumerate(P):
        (x, y, s), (hx, hy, hs) = tile(i, n); C[y:y + s, x:x + s, :3] = export.shrink(p['col'], s); D[y // 2:(y + s) // 2, x // 2:(x + s) // 2, :2] = np.stack([export.shrink(p['dye'][..., k], s // 2) for k in (0, 1)], 2); h = export.shrink(p['hair'], hs).copy(); C[hy:hy + hs, hx:hx + hs] = h
    mat = dict(name='crowd', alphaMode='MASK', alphaCutoff=.4, doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.86, baseColorTexture=dict(index=g.tex(C, 80, 'crowd'))), occlusionTexture=dict(index=g.tex(D, 74, 'dye'))); J['materials'].append(mat); people = []
    from multiprocessing import Pool
    for p in P: p['made'] = SET.name
    with Pool(4) as pool: baked = pool.map(bake, P)
    for i, p in enumerate(P):
        (x, y, s), (hx, hy, hs) = tile(i, n); mesh = []
        for (d, ns), lod in zip(p['lods'], ('near', 'far')):
            uv = d['uv'].copy(); uv[:ns] = (uv[:ns] * s + [x, y]) / [TW, TH]; uv[ns:] = (uv[ns:] * hs + [hx, hy]) / [TW, TH]; ji, jw = export.weights4(d['W']); q = np.round(d['v'] * 8192).astype(np.int16); nn = np.clip(np.round(d['n'] * 127), -127, 127).astype(np.int8)
            J['meshes'].append(dict(name=f"{p['name']}-{lod}", primitives=[dict(attributes=dict(POSITION=g.acc(q, 'VEC3', target=34962, mm=True, stride=8), NORMAL=g.acc(nn, 'VEC3', True, 34962, stride=4), TEXCOORD_0=g.acc(np.clip(np.round(uv * 65535), 0, 65535).astype(np.uint16), 'VEC2', True, 34962), JOINTS_0=g.acc(ji, 'VEC4', target=34962), WEIGHTS_0=g.acc(jw, 'VEC4', True, 34962)), indices=g.acc(d['f'].astype(np.uint16).reshape(-1, 1), 'SCALAR', target=34963), material=0)]))
            J['nodes'].append(dict(name=f"{p['name']}-{lod}", mesh=len(J['meshes']) - 1)); kids.append(len(J['nodes']) - 1)
        data, clips, extra = baked[i]; people.append(dict(name=p['name'], kind=p['kind'], height=p['h'], tops=p['tops'], bottoms=p['bottoms'], rest=[round(float(q), 4) for q in p['rig'].head[[IX[b] for b in RB]].ravel()], moves=g.acc(data.astype(np.int16).reshape(-1, 1), 'SCALAR'), clips=clips, **extra)); print(p['name'], data.shape)
    J['nodes'].append(dict(name='crowd', children=kids, extras=dict(bones=RB, parents=RP, people=people))); J['scenes'][0]['nodes'] = [len(J['nodes']) - 1]; g.save(f'{OUT}/{SET.name}/{SET.name}.glb'); print(SET.name + '.glb', os.path.getsize(f'{OUT}/{SET.name}/{SET.name}.glb') // 1024, 'KB; pictures', [J['bufferViews'][q['bufferView']]['byteLength'] // 1024 for q in J['images']])
def main(): build(sys.argv[2]) if sys.argv[1] == 'build' else pack() if sys.argv[1] == 'pack' else print('\n'.join(NAME(q) for q in SET.cast()))
if __name__ == '__main__': main()
