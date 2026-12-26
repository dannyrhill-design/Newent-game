"""What the twelve shops are fitted out with: surfaces, furniture and small goods, and the room itself.

Drawn like areas/src (z up, fronts facing -y, metres), and written with its tools. A room has its way out in
the wall y = 0 and goes back towards +y; x runs across. In the game that is z = 0 and -z.
"""
import os, sys, json, functools, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); os.environ.setdefault('WORK', os.path.join(ROOT, 'work')); os.environ.setdefault('OUT', os.path.join(ROOT, 'model')); os.environ.setdefault('FONTS', os.path.join(ROOT, 'work', 'fonts', 'node_modules', '@fontsource'))
sys.path.insert(0, os.path.join(ROOT, '..', 'areas', 'src'))
import lib, surfaces
from lib import *
from surfaces import N, st, S, X, Y, u8, nor, orm, grain, cells
from PIL import Image, ImageDraw
TAU = 2 * np.pi; rng = np.random.default_rng
IM, RYE, CAB, UNI, SAN = ('im-fell-english/files/im-fell-english-latin-400-normal', 'rye/files/rye-latin-400-normal', 'cabin/files/cabin-latin-700-normal', 'unifrakturcook/files/unifrakturcook-latin-700-normal', 'sancreek/files/sancreek-latin-400-normal')
smix = surfaces.mix


# ---------- surfaces ----------
def oak(dark=(.085, .05, .03), light=(.30, .185, .105), rough=.42):
    f, split, knot = grain(5); big = N(6, 2, 200, 3); c = smix(dark, light, f * .8 + big * .2); c = smix(c, np.asarray(light) * 1.35, st(.6, .85, big) * .35); c = smix(c, (.03, .02, .015), np.clip(split * .8 + knot * .8, 0, 1)); d = N(5, 5, 201, 5, .6); c = smix(c, (.20, .175, .14), st(.58, .85, d) * .35); return u8(c), nor(f * .35 - split * .9 - knot * .3, 4.), orm(np.clip(rough + .16 * f + .35 * st(.55, .85, d), 0, 1))
def boardsurf(): return oak((.10, .075, .055), (.36, .28, .20), .62)
def plaster(col=(.70, .64, .52), damp=.5, seed=210):
    big = N(3, 3, seed, 5, .62); run = N(26, 1, seed + 1, 3) * N(4, 2, seed + 2, 2); fine = N(90, 90, seed + 3, 3, .7); a, b = cells(6, seed + 4, (N(7, 7, seed + 5, 3) - .5) * .25, (N(7, 7, seed + 6, 3) - .5) * .25); crack = st(.028, .004, b - a) * st(.4, .6, N(4, 4, seed + 7, 2)); gone = st(.70, .715, big * .8 + fine * .2 + .06)
    c = np.asarray(col) * (.80 + .32 * big + .10 * (fine - .5))[..., None]; c = smix(c, np.asarray(col) * (.52, .47, .38), st(.30, .6, run) * damp); c = smix(c, (.17, .18, .11), st(.62, .8, N(5, 5, seed + 8, 5)) * damp * .8); c = smix(c, (.09, .075, .06), crack * .9); under = smix((.30, .24, .17), (.46, .39, .29), N(6, 60, seed + 9, 2)); c = smix(c, under, gone); return u8(c), nor(big * .8 + fine * .12 - crack * .6 - gone * .8, 3.), orm(.86)
def paper(a=(.14, .20, .17), b=(.24, .31, .24), seed=230):
    """Damask wallpaper: a mirrored leaf and flower, faded and lifting at the seams."""
    n = 4; u, v = (X * n) % 1, (Y * n * .75) % 1; row = (np.floor(Y * n * .75) % 2) * .5; u = (u + row) % 1; q = np.abs(u - .5) * 2; f = 0
    for k, (cx, cy, r, s) in enumerate(((0, .18, .17, 1.), (.32, .30, .20, 1.5), (.18, .50, .20, .7), (.42, .62, .15, 1.6), (0, .74, .23, .8), (.62, .10, .13, 1.2), (.72, .84, .15, .8))): d = np.hypot(q - cx, (v - cy) * 1.6 * s); f = np.maximum(f, st(r, r - .03, d) * (1 - .8 * st(r * .55, r * .48, d) * st(r * .22, r * .3, d)))
    stem = st(.05, .03, np.abs(q - .30 - .22 * np.sin(v * TAU))); f = np.maximum(f, stem * .9); wear = N(4, 3, seed, 5, .6); c = smix(a, b, f); c = c * (.78 + .4 * N(3, 5, seed + 1, 4))[..., None]; c = smix(c, (.33, .27, .17), st(.5, .8, N(18, 1, seed + 2, 3) * .5 + wear * .5) * .55); seam = st(.004, .001, np.abs((X * 2) % 1 - .5) / 2); off = st(.735, .75, wear); c = smix(c, (.45, .39, .30), off); c = smix(c, (.05, .045, .035), seam * .7); return u8(c), nor(f * .35 - off * .8 - seam, 2.5), orm(.80 - .18 * f)
def tiles(n=8):
    u, v = X * n, Y * n; r = np.floor(v) % 2 * .5; u = (u + r); i, j = np.floor(u) % n, np.floor(v); fu, fv = u % 1, v % 1; e = np.minimum(np.minimum(fu, 1 - fu), np.minimum(fv, 1 - fv)); g = st(.045, .02, e); k = rng(240).random((n, n))[j.astype(int), i.astype(int)]; a, b = cells(14, 241, (N(6, 6, 242) - .5) * .1); craze = st(.03, .005, b - a) * (k > .55); run = N(30, 1, 243, 3) * N(4, 3, 244, 3); c = np.asarray((.80, .80, .74)) * (.82 + .2 * k)[..., None]; c = smix(c, (.42, .34, .22), st(.26, .55, run) * .6); c = smix(c, (.36, .28, .2), craze * .6); c = smix(c, (.14, .10, .08), g); return u8(c), nor(st(0, .09, e) * .6 - craze * .1 + N(16, 16, 245, 2) * .12, 4.), orm(.16 + .6 * g + .3 * st(.3, .55, run))
def flags(n=5):
    a, b = cells(n, 250, (N(9, 9, 251, 2) - .5) * .06, (N(9, 9, 252, 2) - .5) * .06); g = st(.09, .03, b - a); t = N(6, 6, 253, 5, .65); f = N(120, 120, 254, 2, .7); i = N(n, n, 255); c = smix((.17, .155, .14), (.42, .39, .34), t * .7 + f * .3) * (.8 + .4 * i)[..., None]; c = smix(c, (.055, .05, .04), g); c = smix(c, (.16, .17, .09), g * st(.4, .7, N(5, 5, 256, 3)) * .7); return u8(c), nor(-g * 1.4 + t * .7 + f * .12, 5.), orm(.60 + .3 * g + .2 * t)
def wool(col): 
    def f(): c, n, o = surfaces.cloth(); return u8(c / 255. * np.asarray(col)), n, o
    return f
def leather(col=(.30, .15, .08), seed=260):
    a, b = cells(60, seed, (N(20, 20, seed + 1) - .5) * .03, (N(20, 20, seed + 2) - .5) * .03); g = st(.02, .22, b - a); w = N(5, 5, seed + 3, 5, .6); fold = np.exp(-(np.abs(N(6, 12, seed + 4, 3) - .5) / .02) ** 2); c = np.asarray(col) * (.55 + .5 * g + .5 * (w - .4))[..., None]; c = smix(c, np.asarray(col) * 2.1, st(.6, .85, w) * .45); c = smix(c, np.asarray(col) * .25, fold * .7); return u8(c), nor(g * .35 - fold * .7, 3.), orm(.42 + .28 * w)
def meat():
    m = N(5, 9, 270, 4, .6, (N(3, 3, 271) - .5) * .3); fib = N(80, 3, 272, 2, .7, (N(4, 3, 273) - .5) * .08); fat = st(.55, .66, N(7, 4, 274, 4, .6, (N(3, 5, 275) - .5) * .2)); rib = st(.5, .95, np.sin(Y * TAU * 9 + 2 * N(3, 3, 276)) * .5 + .5); c = smix((.20, .025, .02), (.47, .09, .065), fib * .7 + m * .3); c = smix(c, (.74, .60, .46), fat * .85); c = smix(c, (.62, .42, .33), rib * .35 * (1 - fat)); c = smix(c, (.09, .015, .015), st(.6, .8, N(9, 9, 277, 4)) * .5); return u8(c), nor(fib * .3 + fat * .5 + rib * .5, 3.5), orm(.30 + .25 * fat)
def wax(): m = N(9, 4, 280, 4); r = N(40, 2, 281, 2); c = smix((.70, .60, .42), (.90, .83, .66), m); c = smix(c, (.45, .36, .22), st(.62, .85, N(5, 5, 282, 4)) * .5); return u8(c), nor(r * .4 + m * .5, 2.), orm(.38 + .2 * m)
def brass(): m = N(8, 8, 290, 5, .6); f = N(140, 6, 291, 2); c = smix((.80, .60, .28), (.50, .35, .16), st(.40, .80, m)); c = smix(c, (.20, .24, .16), st(.74, .90, N(6, 6, 292, 5)) * .6); return u8(c), nor(m * .3 + f * .08, 2.), orm(.24 + .4 * st(.35, .8, m), 1 - .4 * st(.7, .9, m))
def rug(seed=300, cols=((.32, .05, .045), (.09, .10, .20), (.62, .50, .30), (.15, .10, .07))):
    im = Image.new('RGB', (S, S)); d = ImageDraw.Draw(im); q = lambda c: tuple(int(255 * k) for k in c); d.rectangle([0, 0, S, S], q(cols[1]))
    for i, (e, c) in enumerate(((40, 2), (54, 0), (120, 3), (132, 2), (146, 1), (214, 2), (226, 0))): d.rectangle([e, e, S - e, S - e], q(cols[c]))
    for k in range(16):
        t = 170 + k * 46; 
        if t < S - 160:
            for a, b in ((t, 180), (t, S - 180), (180, t), (S - 180, t)): d.polygon([(a, b - 22), (a + 22, b), (a, b + 22), (a - 22, b)], q(cols[2])); d.polygon([(a, b - 11), (a + 11, b), (a, b + 11), (a - 11, b)], q(cols[0]))
    for r, c in ((250, 1), (226, 2), (212, 0), (150, 2), (138, 1), (70, 2), (54, 0)): d.polygon([(S / 2 + np.cos(a) * r * (1 if i % 2 else .82), S / 2 + np.sin(a) * r * (1 if i % 2 else .82)) for i, a in enumerate(np.linspace(0, TAU, 33)[:-1])], q(cols[c]))
    c = np.asarray(im, np.float32) / 255; k = N(180, 180, seed, 2, .7); w = N(5, 5, seed + 1, 5, .6); c = c * (.65 + .6 * k)[..., None]; c = smix(c, (.33, .29, .22), st(.5, .8, w) * .65); return u8(c), nor(k, 3.), orm(.96)
SPINES = 24, 3
def spines():
    """Seventy-two book backs side by side, some with their titles still to be read."""
    W, R = SPINES; im = Image.new('RGB', (S * 2, S)); d = ImageDraw.Draw(im); r = rng(310); T = ['ON TOADSTOOLS', 'NEWENT', 'THE GLASS', 'SNOWFALL', 'BEASTS', 'ONIONS', 'BELLS', 'A HISTORY OF FOG', 'WHO WALKS', 'THE LAKE', 'MOULDS', 'SPORES', 'NIGHT', 'MAY HILL', 'THE TUNNEL', 'OWLS', 'VOL. II', 'VOL. IX', 'SERMONS', 'WAX', 'RINGS', 'ROOTS']; cw, rh = S * 2 / W, S / R
    for j in range(R):
        for i in range(W):
            c = np.array([(92, 30, 24), (38, 52, 40), (30, 38, 62), (98, 72, 40), (56, 36, 26), (110, 96, 70), (44, 40, 38), (74, 28, 48), (120, 84, 40), (34, 62, 62)][r.integers(10)]) * r.uniform(.7, 1.15); x0, x1, y0, y1 = i * cw, (i + 1) * cw, j * rh, (j + 1) * rh; d.rectangle([x0, y0, x1, y1], tuple(c.astype(int))); g = tuple((np.array((196, 158, 82)) * r.uniform(.6, 1)).astype(int))
            for e in sorted(r.uniform(.05, .95, r.integers(2, 6))): d.rectangle([x0 + 3, y0 + rh * e, x1 - 3, y0 + rh * e + r.integers(2, 6)], g if r.random() < .7 else tuple((c * .5).astype(int)))
            if r.random() < .75: t = T[r.integers(len(T))]; f = surfaces.font([IM, CAB][r.integers(2)], int(cw * .44)); w = int(f.getlength(t)) + 8; l = Image.new('L', (w, int(cw * .6)), 0); ImageDraw.Draw(l).text((4, cw * .3), t, 255, f, 'lm'); l = l.rotate(-90, expand=True); k = min(1, rh * .6 / l.size[1]); l = l.resize((max(1, int(l.size[0])), max(1, int(l.size[1] * k)))); im.paste(g, (int((x0 + x1) / 2 - l.size[0] / 2), int(y0 + rh * .2)), l)
    k = np.asarray(Image.fromarray(u8(N(60, 40, 311, 3, .7))).resize((S * 2, S))) / 255.; w = np.asarray(Image.fromarray(u8(N(9, 9, 312, 5, .6))).resize((S * 2, S))) / 255.; a = np.asarray(im, np.float32) / 255 * (.6 + .6 * k)[..., None]; a = smix(a, (.40, .35, .27), st(.55, .8, w) * .5); return u8(a), None, None
def pages(): f = N(3, 300, 315, 2, .7); return u8(smix((.44, .36, .24), (.80, .72, .55), f) * (.8 + .3 * N(4, 4, 316, 3))[..., None]), None, None
def web():
    """Cobweb on clear ground: hung from the top left corner."""
    k = 2; im = Image.new('RGBA', (512 * k, 512 * k), (150, 150, 145, 0)); d = ImageDraw.Draw(im); r = rng(320); A = np.linspace(0, np.pi / 2, 10); R = r.uniform(.78, 1., 10); R[[0, 9]] = 1.; pt = lambda i, t: (np.cos(A[i]) * R[i] * t * 510 * k, np.sin(A[i]) * R[i] * t * 510 * k)
    for i in range(10): d.line([(0, 0), pt(i, 1)], (190, 190, 182, 210), 4)
    for t in np.linspace(.14, .97, 17):
        for i in range(9):
            if r.random() < .10: continue
            a, b = np.array(pt(i, t)), np.array(pt(i + 1, t)); m = (a + b) / 2 * .93; d.line([tuple((1 - s) ** 2 * a + 2 * s * (1 - s) * m + s * s * b) for s in np.linspace(0, 1, 7)], (175, 175, 168, 180), 3)
    return np.asarray(im.resize((512, 512), Image.LANCZOS)), None, None


HALF = 512
def add(name, fn, size=1., **kw): surface(name, fn, size, **kw)
add('oak', oak, .9); add('boards', boardsurf, 1.); add('limed', lambda: oak((.24, .20, .15), (.56, .48, .37), .6), .9); add('ebony', lambda: oak((.018, .016, .016), (.075, .066, .062), .26), .9)
add('plaster', plaster, 2.4); add('plaster-green', lambda: plaster((.36, .43, .36), .7, 212), 2.4); add('plaster-dark', lambda: plaster((.33, .29, .26), .6, 214), 2.4)
add('paper-green', paper, 1.6); add('paper-violet', lambda: paper((.115, .09, .14), (.21, .165, .235), 233), 1.6); add('paper-red', lambda: paper((.24, .06, .05), (.36, .14, .10), 236), 1.6); add('paper-blue', lambda: paper((.09, .13, .20), (.19, .25, .33), 238), 1.6)
add('tiles', tiles, 1.2); add('flags', flags, 2.4); add('rug', rug, 1.); add('rug-blue', lambda: rug(303, ((.07, .13, .22), (.05, .05, .08), (.55, .52, .40), (.10, .09, .08))), 1.)
add('black', wool((.040, .038, .044)), .45, doubleSided=True); add('linen', wool((.92, .86, .74)), .3, doubleSided=True); add('velvet', wool((.34, .07, .07)), .4, doubleSided=True)
add('leather', leather, .5, doubleSided=True); add('leather-black', lambda: leather((.055, .05, .048), 263), .5, doubleSided=True); add('leather-tan', lambda: leather((.50, .30, .15), 266), .5, doubleSided=True)
add('meat', meat, .8); add('wax', wax, .6); add('brass', brass, .6); add('spines', spines, 1.); add('pages', pages, .3); add('web', web, 1., doubleSided=True, alphaMode='MASK', alphaCutoff=.28)
flat = lambda col, rough, metal=0., **kw: dict(pbr=dict(baseColorFactor=[*[float(c) for c in (lin(col) if isinstance(col, str) else col)], kw.pop('alpha', 1.)], roughnessFactor=rough, metallicFactor=metal), **kw)
surface('flat', None, 1., **flat((1, 1, 1), .62)); surface('gloss', None, 1., **flat((1, 1, 1), .13)); surface('steel', None, 1., **flat((.55, .56, .57), .30, .9)); surface('silver', None, 1., **flat((.72, .72, .70), .16, 1.))
surface('jar', None, 1., **flat((.62, .72, .68), .06, alpha=.15, alphaMode='BLEND')); surface('dome', None, 1., **flat((.70, .76, .78), .04, alpha=.13, alphaMode='BLEND')); surface('liquid', None, 1., **flat((1, 1, 1), .08, alpha=.72, alphaMode='BLEND'))
surface('veil', None, 1., **flat((.012, .011, .014), .9, alpha=.62, alphaMode='BLEND', doubleSided=True)); surface('glow', None, 1., pbr=dict(baseColorFactor=[1, 1, 1, 1], roughnessFactor=1., metallicFactor=0.), emissiveFactor=[1., 1., 1.])  # the game draws this as light


def lettering(name, words, cols=8, rows=4, size=(1024, 512), ground=None):
    """A sheet of labels, one to a square: {key: (x0, y0, x1, y1)}. `words`: (key, [lines], ground, ink, font)."""
    W, H = size; cw, ch = W / cols, H / rows; at = {}; rr = []
    for i, (k, lines, g, ink, f) in enumerate(words):
        x, y = (i % cols) * cw, (i // cols) * ch; n = len(lines); at[k] = (x / W + .004, 1 - (y + ch) / H + .006, (x + cw) / W - .004, 1 - y / H - .006); rr.append(((x, y, x + cw - 1, y + ch - 1), g, [(t, f, int(ch * (.62 if n == 1 else .70 / n)), ink, None, (j + .5) / n * .84 + .08, 0) for j, t in enumerate(lines)]))
    def make():
        c, n, o = surfaces.lettered(rr, size); im = Image.new('RGB', size, (90, 80, 62)); d = ImageDraw.Draw(im)
        for (x0, y0, x1, y1), g, ws in rr:
            d.rectangle([x0, y0, x1, y1], g); d.rectangle([x0 + 4, y0 + 4, x1 - 4, y1 - 4], None, ws[0][3], 2)
            for t, f, h, col, _, cy, _ in ws: q = surfaces.font(f, h); L_ = q.getlength(t); q = surfaces.font(f, max(8, int(h * min(1, (x1 - x0) * .86 / L_)))); d.text(((x0 + x1) / 2, y0 + (y1 - y0) * cy), t, col, q, 'mm')
        a = np.asarray(im, np.float32) / 255; w = np.asarray(Image.fromarray(u8(N(12, 6, 330, 5, .6))).resize(size)) / 255.; a = a * (.78 + .3 * w)[..., None]; a = smix(a, (.36, .28, .17), st(.55, .85, w) * .5); return u8(a), None, None
    make.key = repr(rr); surface(name, functools.partial(_run, make.key, make), 1.); return at
def _run(key, make): return make()


# ---------- pieces ----------
class G:
    """A handful of pieces in their materials, which can be turned and set down as one."""
    def __init__(s, *kv): s.l = []; [s.add(*q) for q in kv]
    def add(s, mat, *ms, col=None): s.l += [(mat, m if col is None else m.tint(col)) for m in ms if m is not None and len(m.f)]; return s
    def at(s, p=(0, 0, 0), R=None, k=None): g = G(); g.l = [(a, m.at(p, R, k)) for a, m in s.l]; return g
    def __add__(s, o): g = G(); g.l = s.l + o.l; return g
    def __iadd__(s, o): s.l += o.l; return s
    def into(s, node): [node.add(a, m) for a, m in s.l]; return node
def many(gs): g = G(); [g.__iadd__(q) for q in gs]; return g
def boxat(x, y, z, w, d, h, bev=.006): """Standing on z, centred in x and y."""; return box(w, d, h, bev).at((x, y, z + h / 2))
def flatsheet(w, h, n=.3, uv=None): nx, nz = max(1, round(w / n)), max(1, round(h / n)); x, z = np.linspace(-w / 2, w / 2, nx + 1), np.linspace(0, h, nz + 1); P = np.stack(np.meshgrid(x, z), -1); P = np.stack([P[..., 0], P[..., 0] * 0, P[..., 1]], -1); return grid(P)
def label(sheet, uv, w, h): return G((sheet, card(w, h, uv)))


def candle(h=.14, r=.018, lit=True, drip=True, seed=0, n=12):
    q = rng(seed); a = np.linspace(0, TAU, n + 1)[:-1]; run = q.uniform(0, 1, n) ** 3; P = []
    for z, k in ((0, 1.5 if drip else 1.), (.004, 1.55 if drip else 1.), (.014, 1.12), (h * .5, 1.02), (h - .008, 1.), (h, .93), (h - .006, .55), (h - .008, .12)): P.append(np.stack([np.cos(a) * r * (k + .22 * run * (z > 0) * drip * (z < h - .001)), np.sin(a) * r * (k + .22 * run * (z > 0) * drip * (z < h - .001)), np.full(n, z)], 1))
    g = G(('wax', grid(np.array(P), True)), ('dark', rod((0, 0, h - .008), (.002, 0, h + .008), .0016, 5)))
    if lit: g.add('glow', lathe([(0, h + .002), (.0052, h + .010), (.0062, h + .017), (.0035, h + .032), (0, h + .046)], 8, True), col=(1, .52, .16))
    return g
def saucer(): return G(('brass', lathe([(0, .004), (.045, .004), (.062, .016), (.066, .016), (.050, 0), (0, 0)], 18), tube([(.055, 0, .012), (.080, 0, .022), (.086, 0, .012), (.062, 0, .004)], .003, 5)))
def stick(h=.18, k=1.): return G(('brass', lathe([(0, 0), (.055, 0), (.058, .008), (.035, .018), (.012, .032), (.016, h * .35), (.009, h * .5), (.015, h * .72), (.010, h * .84), (.026, h * .95), (.028, h), (0, h)], 16).at(k=(k, k, 1))))
def lantern(): # hangs from z = 0
    g = G(('iron', lathe([(.085, -.42), (.09, -.42), (.09, -.405), (0, -.40)], 4).at(R=rot(z=45)), lathe([(.10, -.20), (.03, -.11), (.012, -.10), (.012, -.07), (0, -.07)], 4, False).at(R=rot(z=45)), tube([(np.cos(a) * .022, 0, -.05 + np.sin(a) * .022) for a in np.linspace(0, TAU, 9)[:-1]], .003, 5, closed=True), rod((0, 0, -.03), (0, 0, 0), .004, 5)))
    for x in (-1, 1):
        for y in (-1, 1): g.add('iron', rod((x * .062, y * .062, -.41), (x * .068, y * .068, -.20), .005, 5))
    for i in range(4): g.add('jar', card(.125, .20).at((0, -.064, -.405)).at(R=rot(z=90 * i)))
    return g + candle(.09, .016).at((0, 0, -.40))


def book(h, t, d, seed, atlas=True):
    """Standing, spine to the front."""
    q = rng(seed); W, R = SPINES; i, j = q.integers(W), q.integers(R); x = np.array([-1, -.45, .45, 1]) * t / 2; y = np.array([.004, 0, 0, .004]) - d / 2; P = np.stack([np.stack([x, y, x * 0 + z], 1) for z in (0, h)]); U = np.stack(np.meshgrid((i + .06 + .88 * np.array([0, .27, .73, 1])) / W, [1 - (j + .97) / R, 1 - (j + .03) / R]), -1); g = G(('spines', grid(P, uv=U)))
    c = lin(['#5c2018', '#263428', '#1e263e', '#62482a', '#382418', '#6e6046'][q.integers(6)]) * 1.6
    for s in (-1, 1): m = M([[s * t / 2, .004 - d / 2, 0], [s * t / 2, d / 2, 0], [s * t / 2, d / 2, h], [s * t / 2, .004 - d / 2, h]], np.tile([s, 0, 0], (4, 1)), [[0, 0], [d, 0], [d, h], [0, h]], [[0, 1, 2], [0, 2, 3]] if s > 0 else [[0, 2, 1], [0, 3, 2]]); g.add('flat', m, col=c)
    z = h - .004; m = M([[-t / 2, .004 - d / 2, z], [t / 2, .004 - d / 2, z], [t / 2, d / 2, z], [-t / 2, d / 2, z]], np.tile([0, 0, 1], (4, 1)), [[0, 0], [t, 0], [t, .02], [0, .02]], [[0, 1, 2], [0, 2, 3]]); g.add('pages', m); return g
def books(w, h, seed, d=.2, full=.93):
    """A shelf of books `w` long, leaning here and there."""
    q = rng(seed); x = -w / 2; g = G()
    while x < w / 2 - .03:
        if q.random() > full: x += q.uniform(.05, .2); continue
        n = q.integers(3, 9); H = h * q.uniform(.62, .93); T = q.uniform(.022, .05); lean = q.uniform(6, 16) if q.random() < .12 else 0
        for _ in range(n):
            t = T * q.uniform(.85, 1.15); hh = H * q.uniform(.94, 1.03)
            if x + t + hh * np.sin(np.radians(lean)) > w / 2: x = w; break
            g += book(min(hh, h * .95), t, d * q.uniform(.8, 1.), q.integers(1e9)).at((x + t / 2, q.uniform(-.012, .012), 0), rot(0, lean, 0) if lean else None); x += t + .001
    return g
def stack(n, seed, twist=14):
    """Books lying in a pile."""
    q = rng(seed); z = 0; g = G()
    for i in range(n): t, h, d = q.uniform(.02, .055), q.uniform(.19, .30), q.uniform(.14, .21); g += book(h, t, d, q.integers(1e9)).at((0, 0, 0), rot(0, 90, 0)).at((-h / 2, 0, t / 2)).at((q.normal(0, .012), q.normal(0, .012), z), rot(0, 0, q.normal(0, twist))); z += t
    return g, z
def openbook(w=.34, d=.25):
    f = lambda s: lambda u, v: np.stack([s * u * w / 2, (v - .5) * d, .022 + .022 * np.sin(np.clip(u * 3.3, 0, np.pi)) * (1 - .5 * u)], -1); return G(('pages', *[agree(sheet(f(s), 8, 1)) if s > 0 else agree(M(*(lambda m: (m.v, -m.n, m.uv, m.f))(sheet(f(s), 8, 1)))) for s in (-1, 1)]), ('leather', boxat(0, 0, 0, w * 1.04, d * 1.06, .012, .003)))


def bottle(r, h, col, seed=0, neck=.36): return G(('liquid', lathe([(0, 0), (r, 0), (r * 1.02, h * .06), (r, h * .55), (r * .86, h * .66), (r * neck, h * .76), (r * neck, h * .93), (r * neck * 1.35, h * .94), (r * neck * 1.35, h), (0, h)], 12), ), ).at(k=(1, 1, 1)) if col is None else G(('liquid', lathe([(0, 0), (r, 0), (r * 1.02, h * .06), (r, h * .55), (r * .86, h * .66), (r * neck, h * .76), (r * neck, h * .93), (r * neck * 1.35, h * .94), (r * neck * 1.35, h), (0, h)], 12).tint(col)), ('limed', lathe([(r * neck * .9, h * .98), (r * neck * 1.0, h * 1.06), (0, h * 1.06)], 8)))
def jar(r, h, fill=None, lid='brass', level=.7):
    """Glass jar with something in it. fill: (material, colour) or a G to stand inside."""
    g = G(('jar', lathe([(0, .004), (r * .9, .004), (r, .015), (r, h * .84), (r * .86, h * .92), (r * .86, h)], 14 if r < .1 else 24)))
    if lid: g.add(lid, lathe([(r * .93, h * .96), (r * .95, h * 1.02), (r * .5, h * 1.07), (r * .16, h * 1.08), (r * .2, h * 1.14), (0, h * 1.17)], 10 if r < .1 else 24))
    if isinstance(fill, G): g += fill
    elif fill: g.add(fill[0], lathe([(0, .008), (r * .9, .008), (r * .93, .02), (r * .93, h * level), (0, h * level)], 10 if r < .1 else 20).tint(fill[1]))
    return g


def legs(w, d, h, t=.06, turned=True, inset=.05):
    g = []; f = [(t * .5, 0), (t * .34, .03), (t * .5, .06), (t * .30, .10), (t * .52, h * .45), (t * .34, h * .62), (t * .5, h * .66), (t * .5, h * .70)]
    for x in (-1, 1):
        for y in (-1, 1): p = (x * (w / 2 - inset - t / 2), y * (d / 2 - inset - t / 2), 0); g += [lathe(f, 12).at(p), boxat(p[0], p[1], h * .70, t, t, h * .30)] if turned else [boxat(p[0], p[1], 0, t, t, h)]
    return g
def table(w, d, h=.76, mat='oak', seed=0, turned=True, n=None):
    n = n or max(2, round(d / .2)); q = rng(seed); g = G((mat, *[box(w, d / n - .003, .036, .006).slide(seed * 9 + i).tint([k] * 3).at((q.normal(0, .003), -d / 2 + (i + .5) * d / n, h - .018 + q.normal(0, .001))) for i, k in enumerate(q.uniform(.8, 1.1, n))])); g.add(mat, *legs(w, d, h - .036, .075, turned)); a = h - .10
    g.add(mat, *[boxat(0, s * (d / 2 - .085), a - .05, w - .2, .022, .11).slide(seed + 3) for s in (-1, 1)], *[boxat(s * (w / 2 - .085), 0, a - .05, .022, d - .2, .11).slide(seed + 5) for s in (-1, 1)]); return g
def counter(w, d=.62, h=.98, mat='oak', top='oak', panels=None, seed=0):
    """Shop counter: panelled front facing -y, moulded edge, plinth."""
    n = panels or max(2, round(w / .62)); s = w / n; g = G((mat, boxat(0, 0, 0, w - .03, d - .03, .09, .008), boxat(0, .01, .09, w - .05, d - .06, h - .14, .004)), (top, box(w + .08, d + .09, .045, .016, 0).at((0, 0, h - .022)).slide(seed)))
    for i in range(n):
        x = -w / 2 + s * (i + .5); y = -d / 2 + .022; g.add(mat, box(s - .20, .018, h - .42, .012).at((x, y, h * .48)).slide(seed + i), *[boxat(x + e * (s / 2 - .045), y - .006, .10, .085, .028, h - .17).slide(i + e * 7 + 40) for e in (-1, 1)], boxat(x, y - .006, .10, s, .028, .10).slide(i), boxat(x, y - .006, h - .17, s, .028, .10).slide(i + 90))
    g.add(mat, *[boxat(e * (w / 2 - .02), 0, .09, .03, d - .05, h - .14, .006) for e in (-1, 1)]); return g
def shelves(w, h, d=.3, ys=(.1, .5, .9, 1.3, 1.7), mat='oak', back=True, crown=True, seed=0, bays=1):
    """Open shelves with their back to +y, standing on the floor. Shelf tops are at ys."""
    t = .028; g = G((mat, *[boxat(x, 0, 0, .032, d, h).slide(seed + i) for i, x in enumerate(np.linspace(-w / 2 + .016, w / 2 - .016, bays + 1))], *[boxat(0, 0, y - t, w - .03, d - .01, t).slide(seed + 20 + i) for i, y in enumerate(ys)]))
    if back: n = max(1, round(w / .22)); q = rng(seed); g.add(mat, *[boxat(-w / 2 + (i + .5) * w / n, d / 2 - .008, 0, w / n - .003, .014, h, 0).slide(seed + 50 + i).tint([k] * 3) for i, k in enumerate(q.uniform(.6, .85, n))])
    if crown: g.add(mat, boxat(0, -.015, h, w + .06, d + .06, .045, .014), boxat(0, -.03, h + .045, w + .12, d + .10, .035, .012)); 
    return g
def drawers(w, h, nx, nz, d=.36, mat='oak', knob='brass', seed=0, ajar=.06, tags=None):
    q = rng(seed); sx, sz = w / nx, h / nz; g = G((mat, boxat(0, .01, 0, w, d - .02, h, .004)))
    for i in range(nx):
        for j in range(nz):
            o = q.uniform(.04, .16) if q.random() < ajar else 0; x, z = -w / 2 + sx * (i + .5), sz * (j + .5); g.add(mat, box(sx - .016, .024 + o, sz - .016, .007).slide(seed + i * 9 + j).tint([q.uniform(.8, 1.15)] * 3).at((x, -d / 2 - .002 - o / 2, z))); f = -d / 2 - .014 - o; g.add(knob, lathe([(.004, 0), (.004, .012), (.011, .018), (.009, .026), (0, .028)], 10).at((x, f, z - sz * .14), rot(90, 0, 0)))
            if tags: s, ks = tags; g += label(s, ks[q.integers(len(ks))], sx * .62, sz * .30).at((x, f - .001, z + sz * .04))
    return g
def chair(mat='oak', seat=.45, seed=0):
    """Ladder-backed, rush-seated."""
    g = G(); 
    for x in (-1, 1): g.add(mat, lathe([(.014, 0), (.019, .06), (.017, .22), (.019, seat + .02), (0, seat + .03)], 9).at((x * .20, -.19, 0)), tube([(x * .18, .17, 0), (x * .18, .18, seat), (x * .185, .22, .78), (x * .185, .27, 1.02)], [.015, .018, .017, .011], 8))
    for z in (.52, .68, .84, .97): y = .18 + .10 * max(0, (z - .5) / .5) ** 1.1; g.add(mat, sheet(lambda u, v: np.stack([(u - .5) * .36, y + .024 * np.sin(u * np.pi) - .006, z - .035 + v * .062 + .012 * np.sin(u * np.pi) * v], -1), 8, 2).both())
    for z, e in ((.12, 0), (.26, 0)): g.add(mat, rod((-.20, -.19, z), (.20, -.19, z), .010, 7), *[rod((x * .20, -.19, z + .04), (x * .18, .17, z + .04), .010, 7) for x in (-1, 1)])
    g.add('straw', box(.41, .38, .035, .014).at((0, -.005, seat))); return g
def stool(h=.46, r=.17, mat='oak', n=3): return G((mat, lathe([(0, h - .035), (r * .94, h - .035), (r, h - .022), (r, h - .008), (r * .95, h), (0, h - .004)], 24), *[rod((np.cos(a) * r * 1.05, np.sin(a) * r * 1.05, 0), (np.cos(a) * r * .58, np.sin(a) * r * .58, h - .03), .015, 8) for a in np.arange(n) * TAU / n + .4]))
def ladder(h, w=.42, mat='oak'):
    g = G((mat, *[box(.03, .062, h, .008).at((x * w / 2, 0, h / 2)).slide(x + 3) for x in (-1, 1)], *[box(w, .05, .022, .006).at((0, 0, z)).slide(i) for i, z in enumerate(np.arange(.26, h - .1, .27))])); return g
def crate(w=.5, d=.36, h=.3, seed=0):
    q = rng(seed); g = G(('limed', boxat(0, 0, 0, w, d, .016)))
    for i in range(3):
        z = .014 + i * (h - .01) / 3; k = h / 3 - .014; g.add('limed', *[boxat(0, s * d / 2, z, w, .013, k, .003).slide(seed + i + s).tint([q.uniform(.7, 1)] * 3) for s in (-1, 1)], *[boxat(s * w / 2, 0, z, .013, d, k, .003).slide(seed + i + s + 5).tint([q.uniform(.7, 1)] * 3) for s in (-1, 1)])
    g.add('limed', *[boxat(x * (w / 2 - .02), y * (d / 2 - .02), 0, .028, .028, h - .01) for x in (-1, 1) for y in (-1, 1)]); return g
def frame(w, h, t=.05, mat='brass'):
    """Moulded picture frame round a space w x h standing on z = 0, front at y = 0."""
    prof = [(0, .012), (.10, -.010), (.35, -.026), (.6, -.018), (.8, -.030), (1, -.012), (1, .02)]; c = [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)]; o = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; out = []
    for i in range(4): j = (i + 1) % 4; P = np.array([[(c[k][0] + o[k][0] * a * t, y, c[k][1] + o[k][1] * a * t) for k in (i, j)] for a, y in prof]); out.append(agree(grid(P[:, ::-1], flip=False))); m = out[-1]; out[-1] = fix(m, (0, -1, 0))
    return G((mat, *out))
def fix(m, d):
    """Turns a sheet over if most of it looks away from d."""
    return m if (m.n @ np.asarray(d, float)).sum() > 0 else M(m.v, -m.n, m.uv, m.f[:, ::-1], m.c)
def corbel(p, s, mat='oak'): return G((mat, board([(0, 0), (.18, .22), (.18, .28), (0, .28)], .06).at(R=rot(z=90 * s)).at(p)))
def cobweb(s=.8): """In the corner where the wall x = 0 meets the ceiling, hanging in the plane y = 0, to the right."""; return G(('web', card(s, s, (0, 0, 1, 1)).at((s / 2, 0, -s))))
def sack(h=.55, r=.2, seed=0):
    q = rng(seed); a = np.linspace(0, TAU, 25)[:-1]; P = []
    for t in np.linspace(0, 1, 15): z = h * t; k = r * (1.02 - .15 * t) * (np.sin(np.clip(t * 3.2 + .35, 0, np.pi / 2 + max(0, t - .72) * 4.6))); wob = 1 + .06 * np.sin(a * 3 + seed + t * 2) + .05 * np.sin(a * 7 + t * 5) * t; P.append(np.stack([np.cos(a) * k * wob, np.sin(a) * k * wob * .9, np.full(24, z)], 1))
    return G(('hessian', grid(np.array(P), True)))


# ---------- the room ----------
class Room:
    """Four walls, a floor, a ceiling and what stands in them. Everything solid is noted for the game."""
    def __init__(s, id, w, d, h, door, seed=1): s.id, s.w, s.d, s.h, s.door = id, w, d, h, door; s.node = Node(id); s.solids = []; s.lamps = []; s.key = None; s.fill = [.05, .045, .04]; s.haze = .25; s.q = rng(seed); s.act = None; s.more = []
    def add(s, g, p=(0, 0, 0), turn=0., solid=None, tall=None):
        """Sets a G down. `solid`: (w, d) of ground it takes, or None. `tall` is its height."""
        R = rot(0, 0, turn) if turn else None; g.at(p, R).into(s.node)
        if solid: a = np.radians(turn); c, t = abs(np.cos(a)), abs(np.sin(a)); s.block(p[0], p[1], solid[0] * c + solid[1] * t, solid[1] * c + solid[0] * t, p[2] + (tall or 1.))
        return s
    def block(s, x, y, w, d, h): s.solids.append([round(float(v), 3) for v in (x - w / 2, x + w / 2, -y - d / 2, -y + d / 2, h)])
    def kid(s, name, g, p, R=None, **x): return g.into(s.node.kid(Node(name, p, R, **x)))
    def lamp(s, p, col, power, reach, **k): s.lamps.append(dict(x=round(p[0], 3), y=round(p[2], 3), z=round(-p[1], 3), colour=[round(float(v), 3) for v in col], power=power, reach=reach, **k)); return s
    def candle(s, p, h=.14, power=1.1, reach=4.5, seed=0, r=.018, halo=.10): s.add(candle(h, r, seed=seed), p); return s.lamp((p[0], p[1], p[2] + h + .06), (1, .55, .22), power, reach, fire=True, halo=halo)
    def walls(s, mat, dado=None, tint=1., dado_h=.95):
        w, d, h = s.w, s.d, s.h; H = s.door['tall'] + .02; a, b = s.door['x'] - s.door['w'] / 2, s.door['x'] + s.door['w'] / 2; t = np.ones(3) * tint
        for W, p, r in ((w, (0, d, 0), 0), (d, (-w / 2, d / 2, 0), 90), (d, (w / 2, d / 2, 0), -90)): s.node.add(mat, flatsheet(W, h).slide(r + 3).tint(t).at(R=rot(0, 0, r)).at(p))
        for x0, x1, z0, z1 in ((-w / 2, a, 0, h), (b, w / 2, 0, h), (a, b, H, h)): m = flatsheet(x1 - x0, z1 - z0).at((0, 0, z0)); m.uv[:, 1] += z0; s.node.add(mat, m.tint(t).at(R=rot(0, 0, 180)).at(((x0 + x1) / 2, 0, 0)))
        if dado:
            def run(L_, r, p, cut=None):
                n = max(1, round(L_ / .16)); g = G()
                for i in range(n):
                    x = -L_ / 2 + (i + .5) * L_ / n
                    if cut and cut[0] - .1 < x < cut[1] + .1: continue
                    g.add(dado, boxat(x, -.012, .1, L_ / n - .005, .02, dado_h - .1, .004).slide(i + r).tint([s.q.uniform(.75, 1.1)] * 3))
                for x0, x1 in ([(-L_ / 2, cut[0] - .1), (cut[1] + .1, L_ / 2)] if cut else [(-L_ / 2, L_ / 2)]): g.add(dado, boxat((x0 + x1) / 2, -.022, 0, x1 - x0, .035, .13, .01), boxat((x0 + x1) / 2, -.026, dado_h, x1 - x0, .05, .045, .012))
                g.at(p, rot(0, 0, r)).into(s.node)
            run(w, 0, (0, d, 0)); run(d, 90, (-w / 2, d / 2, 0)); run(d, -90, (w / 2, d / 2, 0)); run(w, 180, (0, 0, 0), (-b, -a))
        return s
    def floor(s, mat='boards', plank=.17, tint=1.):
        w, d = s.w, s.d
        if plank:
            n = round(w / plank)
            for i in range(n):
                y = 0
                while y < d: l = min(d - y, s.q.uniform(1.6, 3.6)); s.node.add(mat, _top(w / n - .005, l - .004).slide(s.q.integers(1e6)).tint([s.q.uniform(.68, 1.08) * tint] * 3).at((-w / 2 + (i + .5) * w / n, y + l / 2, s.q.uniform(-.004, .0)))); y += l
            s.node.add('dark', flatsheet(w, d, 9).at(R=rot(-90, 0, 0)).at((0, 0, -.012)))
        else: m = flatsheet(w, d, .3).at(R=rot(-90, 0, 0)); s.node.add(mat, fix(m, (0, 0, 1)).tint([tint] * 3))
        return s
    def ceiling(s, mat='plaster', tint=.7, beams=1.25, beam=(.17, .2), along='x', wood='oak'):
        w, d, h = s.w, s.d, s.h; m = flatsheet(w, d, .3).at(R=rot(90, 0, 0)).at((0, d, h)); s.node.add(mat, fix(m, (0, 0, -1)).tint([tint] * 3))
        if beams:
            L_ = d if along == 'x' else w; n = round(L_ / beams)
            for i in range(n): c = (i + .5) * L_ / n; k = [s.q.uniform(.7, 1.)] * 3; s.node.add(wood, beam_((-w / 2, c, h - beam[1] / 2), (w / 2, c, h - beam[1] / 2), *beam, i, k) if along == 'x' else beam_((c - w / 2, 0, h - beam[1] / 2), (c - w / 2, d, h - beam[1] / 2), *beam, i, k))
            m = .13; s.node.add(wood, *[beam_((x, 0, h - beam[1] - m), (x, d, h - beam[1] - m), .2, .26, 77 + int(x), [.85] * 3) for x in ((0,) if along == 'x' and w > 8 else ())])
        return s
    def webs(s, n=5):
        w, d, h = s.w, s.d, s.h; spots = [((-w / 2, d - .25, h), 0), ((w / 2, d - .4, h), 180), ((-w / 2 + .3, d, h), -90), ((-w / 2, .3, h), 20), ((w / 2, .45, h), 160), ((w / 2 - .35, d, h), -90), ((-w / 2, d * .5, h), 5)]
        for (p, a), k in zip(spots[:n], (.9, .7, .8, .6, .75, .55, .5)): s.node.add('web', cobweb(k * 1.2).l[0][1].at(R=rot(0, 0, a)).at(p))
        return s
    def shopwindow(s, x, w=1.3, z=.92, h=1.0, tint='oak'):
        """The shop window from inside: small panes with the night behind them. Needs clear wall."""
        g = G(('oak', *[boxat(q * w / 2, -.03, z - .04, .07, .08, h + .08) for q in (-1, 1)], boxat(0, -.03, z + h, w + .07, .08, .07), boxat(0, -.10, z - .05, w + .16, .26, .045, .012), *[boxat(-w / 2 + w * i / 4, -.03, z, .022, .03, h, .004) for i in (1, 2, 3)], *[boxat(0, -.03, z + h * j / 3, w, .03, .022, .004) for j in (1, 2)])); g.add('glow', flatsheet(w, h, 9).at((0, -.012, z)), col=(.0022, .0038, .0066)); s.add(g, (x, 0, 0), 180); return s
def _top(w, l): return M([[-w / 2, -l / 2, 0], [w / 2, -l / 2, 0], [w / 2, l / 2, 0], [-w / 2, l / 2, 0]], np.tile([0, 0, 1.], (4, 1)), [[0, 0], [w, 0], [w, l], [0, l]], [[0, 1, 2], [0, 2, 3]])
def beam_(a, b, w, h, seed, k): return beam(a, b, w, h, bev=.014, sub=6, sag=.012, seed=seed + 3, warp=.006).tint(k)


def shade(root, rays=28, reach=1.1, strength=.80, skip=('glow', 'web', 'jar', 'dome', 'liquid', 'veil')):
    """Corners and undersides are darkened by how much lies close by."""
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    ms = [(T, k, m) for n, T in root.walk() for k, l in n.parts.items() for m in l]; V_ = [m.v @ T[:3, :3].T + T[:3, 3] for T, _, m in ms]; so = [i for i, q in enumerate(ms) if q[1] not in skip]; k = np.cumsum([0] + [len(V_[i]) for i in so]); t = RayMeshIntersector(trimesh.Trimesh(np.concatenate([V_[i] for i in so]), np.concatenate([ms[i][2].f + a for i, a in zip(so, k)]), process=False))
    u = (np.arange(rays) + .5) / rays; ph = np.arange(rays) * 2.399963; D = np.stack([np.sqrt(u) * np.cos(ph), np.sqrt(u) * np.sin(ph), np.sqrt(1 - u)], 1); P = np.concatenate([V_[i] for i in so]); NN = np.concatenate([ms[i][2].n @ ms[i][0][:3, :3].T for i in so]); a = np.where(np.abs(NN[:, :1]) < .8, [[1., 0, 0]], [[0, 1., 0]]); a = np.cross(NN, a); a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); b = np.cross(NN, a)
    mid = np.zeros_like(P); cnt = np.zeros(len(P)); o = 0
    for i in so:
        w, f = V_[i], ms[i][2].f; c = w[f].mean(1)
        for j in range(3): np.add.at(mid, f[:, j] + o, c); np.add.at(cnt, f[:, j] + o, 1)
        o += len(w)
    mid = np.where(cnt[:, None] > 0, mid / np.maximum(cnt, 1)[:, None], P); e = mid - P; l = np.linalg.norm(e, axis=1, keepdims=True); O = P + e * np.minimum(1, .02 / np.maximum(l, 1e-9)) + NN * .004; occ = np.zeros(len(P))
    for d in D:
        w = a * d[0] + b * d[1] + NN * d[2]; h = t.intersects_first(O, w); hit = np.flatnonzero(h >= 0); far = O[hit] + w[hit] * reach; near = t.intersects_first(far, -w[hit]) >= 0; occ[hit[near]] += 1
    occ = 1 - strength * (occ / rays) ** 1.1; o = 0
    for i in so: m = ms[i][2]; q = occ[o:o + len(m.v)]; m.c = m.c * q[:, None]; o += len(m.v)
    return root


BRIGHT = dict(games=1.9, coffins=1., clocks=1.6, mourning=1.3, birds=1.5, books=1.5, boots=1.5, apothecary=1.4, gifts=1.4, eyes=1.2)  # how much more light each shop needs than its lamps say, as seen in the game
def finish(room, act=None):
    """Writes model/<id>.glb and returns what the game needs to know about the room."""
    x = room.door['x']; room.lamp((x * .8, 1.5, min(2.7, room.h - .5)), np.array(room.key['colour']) * [1, .92, .8], 3.2, 6)  # so that nobody comes in blind
    k = BRIGHT.get(room.id, 1); room.fill = [round(v * 1.5 * k, 4) for v in room.fill]
    for l in room.lamps: l['power'] = round(l['power'] * k, 2)
    g = Glb('Made in Blender for Newent in 3D.'); shade(room.node); L.far = False; i = g.node(room.node); g.save(f'{lib.OUT}/{room.id}.glb'); print(f'{room.id}: {g.tris(i)} triangles, {len(room.solids)} solids, {len(room.lamps)} lamps', flush=True)
    return dict(solids=room.solids, lamps=room.lamps, key=room.key, fill=room.fill, haze=room.haze, **(dict(act=room.act) if room.act else {}), **(dict(more=room.more) if room.more else {}))


# ---------- things made elsewhere ----------
_GLB = {}
def borrow(path, name, own='x'):
    """An object from one of the project's other model files, as pieces: {part name: G}, the parts placed as they were."""
    if path not in _GLB: r = open(path, 'rb').read(); n = int.from_bytes(r[12:16], 'little'); _GLB[path] = json.loads(r[20:20 + n]), r[28 + n:]
    d, b = _GLB[path]; back = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1).astype(float); out = {}
    def acc(i):
        a = d['accessors'][i]; v = d['bufferViews'][a['bufferView']]; t = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1', 5120: 'i1'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st_ = v.get('byteStride', k * int(t[1])); q = np.frombuffer(b, np.uint8, (a['count'] - 1) * st_ + k * int(t[1]), o); idx = np.arange(a['count'])[:, None] * st_ + np.arange(k * int(t[1])); q = q[idx].copy().view(t).reshape(a['count'], k)
        return q / {'u1': 255., 'i1': 127.}.get(t, 1.) if a.get('normalized') else q
    def mat(i):
        m = d['materials'][i]; n = f'{own}-{m["name"]}'
        if n not in KIND:
            p = m['pbrMetallicRoughness']; im = lambda t: (lambda v: bytes(b[v.get('byteOffset', 0):][:v['byteLength']]))(d['bufferViews'][d['images'][d['textures'][t['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']]) if t else b''
            pics = [im(p.get('baseColorTexture')), im(m.get('normalTexture')), im(p.get('metallicRoughnessTexture'))]; KIND[n] = ((lambda: None) if pics[0] else None, dict(pbr={k: v for k, v in p.items() if 'Texture' not in k}, **{k: v for k, v in m.items() if k in ('doubleSided', 'alphaMode', 'alphaCutoff', 'emissiveFactor')})); SCALE[n] = 1.
            if pics[0]: lib.SCULPT[n] = pics
        return n
    def go(i, T, key):
        n = d['nodes'][i]; A = np.eye(4); A[:3, 3] = n.get('translation', [0, 0, 0])
        if 'rotation' in n: from scipy.spatial.transform import Rotation as Q; A[:3, :3] = Q.from_quat(n['rotation']).as_matrix()
        T = T @ A; key = n['name'] if n['name'] in ('head',) else key; g = out.setdefault(key, G())
        if 'mesh' in n:
            for p in d['meshes'][n['mesh']]['primitives']:
                a = p['attributes']; v = acc(a['POSITION']); v = v @ T[:3, :3].T + T[:3, 3]; nn = acc(a['NORMAL'])[:, :3] @ T[:3, :3].T; uv = acc(a['TEXCOORD_0']).astype(float); uv = np.stack([uv[:, 0], 1 - uv[:, 1]], 1); c = acc(a['COLOR_0'])[:, :3] if 'COLOR_0' in a else None; t = None
                g.add(mat(p['material']), M(back(v), back(nn), uv, acc(p['indices']).reshape(-1, 3).astype(int), c, t))
        for k in n.get('children', []): go(k, T, key)
    i = next(i for i, n in enumerate(d['nodes']) if n['name'] == name); d['nodes'][i] = {**d['nodes'][i], 'translation': [0, 0, 0]}; go(i, np.eye(4), name); return {k: g for k, g in out.items() if g.l}


def rooms():
    """The shops' sizes and doors, from the game's own list."""
    import subprocess; return {s['id']: s for s in json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import {{ SHOPS, DOOR }} from '{os.path.abspath(ROOT)}/../map/src/world/shops.js'; console.log(JSON.stringify(SHOPS.map((s) => ({{ ...s, tall: DOOR.tall }}))))"]))}
_R = None
def room(id, seed):
    global _R; _R = _R or rooms(); s = _R[id]; r = Room(id, s['w'], s['d'], s['h'], dict(x=s['door']['x'], w=s['door']['w'], tall=s['tall']), seed); return r


def spot(r, at, to, angle, col, power, reach, **k): r.key = dict(at=[at[0], at[2], -at[1]], to=[to[0], to[2], -to[1]], angle=angle, colour=list(col), power=power, reach=reach, **k)
def does(r, at, size, does, says, **k):
    """What the space bar does here. A second one in the same room goes into `more`, with a `name`."""
    a = dict(at=[round(at[0], 3), round(at[2], 3), round(-at[1], 3)], size=size, does=does, says=says, **k); r.more.append(a) if r.act else setattr(r, 'act', a)
