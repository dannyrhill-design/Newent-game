"""The three fruit machines: the pictures on their reels, their glass, and the machines themselves (fruit-<pub>.glb).
`python3 fruit.py` does everything; `python3 fruit.py art` only the pictures."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
import art
S = 384 # each picture is drawn this big, then made 48 dots across
HERE = art.HERE; ART = f'{HERE}/../../map/src/arcade/art'
NAMES = dict(roadhouse=[('Midnight', 1), ('Reels', .8)], tavern=[('Harvest', 1), ('Gold', .9)], gastro=[('Lemon', 1), ('Twist', .9)])
FONTS = dict(roadhouse='metal-mania', tavern='uncial-antiqua', gastro='yellowtail')
INKS = dict(roadhouse=([(0, '#ffffff'), (.45, '#ffd0f4'), (.55, '#e03ac8'), (1, '#8a5aff')], '#1a1046', '#5a1a8a'), tavern=([(0, '#fffbd0'), (.5, '#ffd24a'), (.56, '#c8741a'), (1, '#ffb84a')], '#3a1408', '#7a2a10'), gastro=([(0, '#ffffff'), (.45, '#fff29a'), (.55, '#ffc81a'), (1, '#ff8a3a')], '#0a5a5a', '#0a7a72'))
logo = lambda id, two=False: art.logo(NAMES[id] if two else [(' '.join(t for t, _ in NAMES[id]), 1)], FONTS[id], 240, *INKS[id])

class Pic:
    """A picture made of rounded, shiny lumps."""
    def __init__(s): s.c = np.zeros((S, S, 3)); s.a = np.zeros((S, S)); s.y, s.x = np.mgrid[0:S, 0:S].astype(float)
    def mask(s, f): m = Image.new('L', (S, S)); f(ImageDraw.Draw(m)); return np.asarray(m) > 127
    def disc(s, x, y, rx, ry=None, turn=0.): c, q = np.cos(turn), np.sin(turn); u, v = s.x - x, s.y - y; return ((u * c + v * q) / rx) ** 2 + ((v * c - u * q) / (ry or rx)) ** 2 < 1
    def poly(s, *p): return s.mask(lambda d: d.polygon([tuple(q) for q in p], 255))
    def line(s, p, w): return s.mask(lambda d: (d.line([tuple(q) for q in p], 255, w, joint='curve'), [d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), 255) for x, y in (p[0], p[-1])]))
    def put(s, m, colour, round=40., shine=.75, marks=None):
        """m: where; round: how far in from the edge it curves; marks: another colour array to paint it with."""
        if not m.any(): return
        d = np.minimum(nd.distance_transform_edt(m), round) / round; h = np.sqrt(1 - (1 - d) ** 2) * round; h = nd.gaussian_filter(h, 5); gy, gx = np.gradient(h); n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array([-.5, -.62, .6]); L /= np.linalg.norm(L); lit = np.clip(n @ L, 0, 1); hl = np.clip(n @ (np.array([-.33, -.42, .85]) / 1.004), 0, 1) ** 34
        base = art.rgb(colour) if marks is None else marks; c = base * (.42 + .78 * lit[..., None]) + 255 * shine * hl[..., None]; s.c = np.where(m[..., None], c, s.c); s.a = np.maximum(s.a, m)
    def done(s, n=48, rim='#160a14'):
        """Small, with few colours and a dark edge."""
        o = nd.binary_dilation(s.a > 0, np.hypot(*np.mgrid[-9:10, -9:10]) <= 9); c = np.where((s.a > 0)[..., None], s.c, art.rgb(rim)).clip(0, 255)
        k = S // n; al = o.reshape(n, k, n, k).mean((1, 3)); w = o.reshape(n, k, n, k)[..., None]; c = (c.reshape(n, k, n, k, 3) * w).sum((1, 3)) / np.maximum(w.sum((1, 3)), 1); q = Image.fromarray(c.astype(np.uint8)).quantize(40, dither=0).convert('RGB'); q.putalpha(Image.fromarray(((al > .5) * 255).astype(np.uint8))); return q
    def big(s): return Image.fromarray(np.dstack([np.where((s.a > 0)[..., None], s.c, art.rgb('#160a14')).clip(0, 255), nd.binary_dilation(s.a > 0, np.ones((11, 11))) * 255.]).astype(np.uint8))

curve = lambda f, n=40: [f(t) for t in np.linspace(0, 1, n)]
bez = lambda a, b, c: curve(lambda t: ((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]))
def cherry(p, c='#d8142c'):
    p.put(p.line(bez((122, 240), (150, 110), (250, 60)), 15), '#4a8a2a', 8, .3); p.put(p.line(bez((262, 262), (270, 140), (250, 60)), 15), '#4a8a2a', 8, .3); leaf = p.poly(*bez((246, 62), (300, 10), (356, 74)), *bez((356, 74), (290, 120), (246, 62))); p.put(leaf, '#58b83a', 30, .3); p.put(p.disc(122, 268, 76), c, 76); p.put(p.disc(262, 284, 76), c, 76)
def moon(p): p.put(p.disc(192, 192, 150) & ~p.disc(262, 160, 128), '#ffe68a', 46, .7); [p.put(p.disc(x, y, r), '#d8b050', 12, 0) for x, y, r in ((92, 214, 15), (134, 286, 19), (112, 142, 11))]; star(p, 268, 178, 52)
def star(p, x, y, r, c='#fff6d8'): p.put(p.poly(*[(x + np.sin(a) * (r if i % 2 == 0 else r * .42), y - np.cos(a) * (r if i % 2 == 0 else r * .42)) for i, a in enumerate(np.arange(10) * np.pi / 5)]), c, 16, .4)
def mug(p): p.put(p.disc(286, 214, 66) & ~p.disc(286, 214, 36), '#e8e4f0', 14, .4); p.put(p.poly((76, 130), (286, 130), (268, 330), (94, 330)), '#f0ecf6', 60, .5); p.put(p.disc(181, 132, 106, 30), '#c8c0d4', 14, .2); p.put(p.disc(181, 134, 90, 21), '#2a120a', 10, .3); p.put(p.poly((86, 222), (278, 222), (274, 262), (90, 262)), '#c02a4a', 60, .3); [p.put(p.line(curve(lambda t, x=x: (x + np.sin(t * 6.3) * 13, 100 - t * 72)), 13), '#cfc6e8', 6, .2) for x in (140, 214)]
def record(p): p.put(p.disc(192, 192, 158), '#241c34', 30, .5); r = np.hypot(p.x - 192, p.y - 192); an = np.arctan2(p.y - 192, p.x - 192); g = (r > 70) & (r < 146); sh = np.abs(np.cos(an - .7)) ** 14 * 120 + (np.sin(r * .55) * 18); p.c = np.where(g[..., None], (p.c + sh[..., None]).clip(10, 255), p.c); p.put(p.disc(192, 192, 62), '#e0389a', 20, .5); p.put(p.disc(192, 192, 13), '#160a14', 5, 0)
def seven(p, c='#e8203a'): f = [(70, 60), (322, 60), (322, 122), (214, 336), (126, 336), (232, 136), (134, 136), (128, 168), (70, 168)]; m = p.poly(*f); p.put(nd.binary_dilation(m, np.ones((21, 21))), '#ffd84a', 14, .5); p.put(m, c, 26, .6)
def bolt(p): p.put(p.poly((220, 26), (90, 218), (174, 218), (132, 358), (300, 150), (206, 150), (276, 26)), '#6ad8ff', 28, .8)
def onion(p): [p.put(p.line(bez((190, 120), (x, 70), (x2, 22)), 20), '#6ab83a', 10, .3) for x, x2 in ((170, 130), (200, 206), (226, 276))]; b = p.disc(192, 222, 142, 112) | p.poly(*bez((130, 134), (180, 120), (178, 92)), *bez((212, 92), (208, 120), (256, 134)), (192, 220)); u = (p.x - 192) / np.sqrt(np.clip(1 - ((p.y - 222) / 116) ** 2, .02, 1)); w = (np.sin(u * .085) * .5 + .5)[..., None]; p.put(b, '#c8743a', 100, .8, art.rgb('#c0622a') * w + art.rgb('#f0b060') * (1 - w)); [p.put(p.line([(192 + x * .4, 330), (192 + x, 360)], 7), '#e8d8b0', 4, 0) for x in (-34, -12, 12, 34)]
def tankard(p): p.put(p.disc(290, 220, 66, 80) & ~p.disc(286, 220, 36, 48), '#8a8a98', 16, .6); w = (np.sin((p.x - 80) * .12) > -.86)[..., None]; p.put(p.poly((84, 122), (274, 122), (288, 346), (70, 346)), '#a8642a', 90, .4, np.where(w, art.rgb('#b87032'), art.rgb('#5a2c10'))); [p.put(p.poly((a, y), (b, y), (b + 3, y + 30), (a - 3, y + 30)), '#9a9aa8', 60, .6) for a, b, y in ((78, 280, 168), (72, 286, 288))]; [p.put(p.disc(x, y, r), '#fff8e4', r, .5) for x, y, r in ((104, 112, 34), (150, 88, 42), (206, 94, 40), (252, 114, 32), (178, 118, 36))]
def turnip(p): [p.put(p.disc(192 + x, 74, 20, 62, a), '#58a838', 18, .3) for x, a in ((-52, -.55), (0, 0), (52, .55))]; b = p.disc(192, 208, 136, 104) | p.poly((130, 280), (254, 280), (196, 366)); k = np.clip((p.y - 170) / 70, 0, 1)[..., None]; p.put(b, '#a03a8a', 90, .7, art.rgb('#a8388e') * (1 - k) + art.rgb('#f8f0e0') * k)
def barrel(p): m = p.poly(*[(192 - 104 - 34 * np.sin(t * np.pi), 40 + 304 * t) for t in np.linspace(0, 1, 30)], *[(192 + 104 + 34 * np.sin(t * np.pi), 344 - 304 * t) for t in np.linspace(0, 1, 30)]); u = (p.x - 192) / (1 + .33 * np.sin(np.clip((p.y - 40) / 304, 0, 1) * np.pi)); w = (np.abs((u + 400) % 42 - 21) < 18.5)[..., None]; p.put(m, '#a8642a', 110, .4, np.where(w, art.rgb('#c07a38'), art.rgb('#54290f'))); [p.put(m & (np.abs(p.y - y) < 15), '#7a7a88', 60, .7) for y in (84, 148, 238, 302)]; p.put(p.disc(192, 192, 20), '#3a1c0a', 8, .1)
def axe(p): p.put(p.line([(120, 344), (250, 60)], 24), '#9a5a26', 12, .4); p.put(p.poly((222, 74), (284, 104), *bez((330, 40), (384, 140), (318, 216)), (244, 184), (186, 160)), '#c4ccd8', 30, .9); p.put(p.poly((222, 74), (190, 150), *bez((150, 156), (92, 104), (138, 40))), '#a8b0c0', 26, .9)
def horseshoe(p): r = np.hypot((p.x - 192) / 1., (p.y - 176) / 1.08); p.put(((r < 146) & (r > 82) & (p.y < 250)) | p.poly((60, 240), (124, 236), (150, 338), (92, 346)) | p.poly((324, 240), (260, 236), (234, 338), (292, 346)), '#d8a83a', 28, .9); [p.put(p.disc(192 + 114 * np.cos(a), 176 + 122 * np.sin(a), 11), '#5a3408', 5, 0) for a in (np.pi, np.pi * 1.25, np.pi * 1.5, np.pi * 1.75, 0)]
def lemon(p): p.put(p.disc(192, 200, 146, 108, -.35) | p.disc(326, 146, 34, 26, -.35) | p.disc(58, 254, 26, 20, -.35), '#ffd81a', 100, .8); p.put(p.poly(*bez((300, 110), (320, 40), (376, 50)), *bez((376, 50), (370, 110), (300, 110))), '#48a838', 24, .3)
def lime(p): p.put(p.disc(192, 192, 156), '#3a9a2a', 16, .4); p.put(p.disc(192, 192, 136), '#f0ffd0', 8, .1); r, a = np.hypot(p.x - 192, p.y - 192), np.arctan2(p.y - 192, p.x - 192); q = np.pi / 4; [p.put((r < 122) & (r > 20) & (np.abs((a - i * q + np.pi) % (2 * np.pi) - np.pi) * r < np.tan(q / 2) * r - 7), '#9adc3a', 22, .5) for i in range(8)]
def strawberry(p):
    m = p.poly(*bez((60, 120), (60, 260), (192, 360)), *bez((192, 360), (324, 260), (324, 120)), *bez((324, 120), (192, 60), (60, 120))); p.put(m, '#e8203a', 90, .7)
    for j in range(5):
        for i in range(-3, 4): x, y = 192 + (i + j % 2 * .5) * 50, 138 + j * 44; e = p.disc(x, y, 7, 11); (m & e).sum() == e.sum() and p.put(e, '#ffe07a', 6, 0)
    [p.put(p.disc(192 + np.sin(a) * 62, 96 - np.cos(a) * 10, 22, 66, a), '#48a838', 18, .3) for a in (-1.35, -.7, 0, .7, 1.35)]
def cocktail(p): p.put(p.line([(192, 210), (192, 330)], 16), '#cfe8f4', 8, .6); p.put(p.disc(192, 338, 84, 20), '#cfe8f4', 14, .7); p.put(p.poly((44, 66), (340, 66), (192, 236)), '#d8f0fa', 30, .5); p.put(p.poly((82, 96), (302, 96), (192, 222)), '#ff6a9a', 40, .6); p.put(p.line([(120, 150), (292, 24)], 9), '#f0d8a0', 5, .2); p.put(p.disc(206, 88, 34, 30), '#78b030', 28, .7); p.put(p.disc(222, 82, 10), '#d82a2a', 8, .3)
def coin(turn=0., n=48):
    """A gold coin, turned on its edge by `turn`."""
    p = Pic(); w = max(.09, abs(np.cos(turn))); e = 20 * abs(np.sin(turn)); R = 164
    if e > 2: p.put(p.disc(192 + e, 192, R * w, R), '#a8641a', 12, .3)
    x = 192 - e * .4; p.put(p.disc(x, 192, R * w, R), '#ffc42a', 16, .8)
    if w > .2: p.put(p.disc(x, 192, 134 * w, 134), '#f0a81a', 10, .3); u = lambda dx: x + dx * w; p.put(p.disc(x, 214, 84 * w, 66) | p.poly((u(-34), 160), (u(-8), 108), (u(8), 108), (u(34), 160)), '#ffdc6a', 18, .8); [p.put(p.line([(u(0), 124), (u(d), 84)], max(4, int(13 * w))), '#ffdc6a', 5, .5) for d in (-30, 0, 30)]; [p.put(p.line(bez((u(d * .4), 156), (u(d * 1.7), 214), (u(d * .4), 276)), max(3, int(6 * w))), '#c8801a', 3, 0) for d in (-38, 0, 38)]
    return p
SYMBOLS = dict(roadhouse=[cherry, moon, mug, record, bolt, seven], tavern=[onion, tankard, turnip, barrel, axe, horseshoe], gastro=[lemon, cherry, lime, strawberry, cocktail, seven])
def symbol(f): p = Pic(); f(p); return p
def sheet():
    """All the pictures, 48 dots each: a row for each pub, then the coin turning."""
    im = Image.new('RGBA', (384, 192)); [im.paste(symbol(f).done(), (i * 48, j * 48)) for j, id in enumerate(SYMBOLS) for i, f in enumerate(SYMBOLS[id])]; [im.paste(coin(i * np.pi / 8).done(), (i * 48, 144)) for i in range(8)]; im.save(f'{ART}/fruit.webp', lossless=True, method=6)
WIN = (84, 84, 216, 120) # where the reels show, in dots; three of 64 with 12 between
def glass(id):
    """The printed glass in front of the reels."""
    k = 3; w, h = 384 * k, 288 * k; im = art.scene(id, w, h, .8); im = Image.blend(im, Image.new('RGB', im.size, dict(roadhouse='#1a0838', tavern='#3a1008', gastro='#0a4a5a')[id]), .42)
    lg = logo(id); lw = w * .74; lg = lg.resize((int(lw), int(lg.height * lw / lg.width)), Image.LANCZOS); lg = lg.resize((int(lg.width * min(1, 74 * k / lg.height)), int(min(lg.height, 74 * k))), Image.LANCZOS); im.paste(lg, ((w - lg.width) // 2, int(39 * k - lg.height / 2)), lg)
    d = ImageDraw.Draw(im); x, y, ww, hh = (v * k for v in WIN); trim = dict(roadhouse='#ff3ad8', tavern='#ffb02a', gastro='#20d8c8')[id]
    for o, c in ((9, '#0a0612'), (7, trim), (4, '#fff6d8'), (3, trim), (1, '#0a0612')): d.rounded_rectangle((x - o * k, y - o * k, x + ww + o * k, y + hh + o * k), 7 * k, fill=c)
    for x0 in (4, 308): d.rounded_rectangle((x0 * k, 84 * k, (x0 + 72) * k, 204 * k), 5 * k, fill='#0c0616', outline=trim, width=k * 2)
    d.rounded_rectangle((6 * k, 238 * k, 378 * k, 284 * k), 5 * k, fill='#0c0616', outline=trim, width=k * 2)
    im.resize((384, 288), Image.BOX).quantize(128, dither=0).convert('RGB').save(f'{ART}/fruit-{id}.webp', lossless=True, method=6)

# ------------------------------------------------------------------ the machine
import machines
from machines import Make, WALL, rounded, onslope, tilt, cos, sin, pi
W2 = .335; SIDE = [(.02, 0), (.50, 0), (.51, .05), (.51, .66), (.63, .75), (.63, .81), (.47, .885), (.385, 1.345), (.47, 1.385), (.47, 1.66), (.36, 1.74), (.02, 1.74)]
def build(id):
    import trimesh
    from shapely.geometry import Polygon
    m = Make(); L = machines.LOOK[id]; O = rounded(SIDE, .025); tri = trimesh.creation.triangulate_polygon(Polygon(O), engine='earcut'); pv, pf = np.asarray(tri[0]), np.asarray(tri[1]); e1, e2 = pv[pf[:, 1]] - pv[pf[:, 0]], pv[pf[:, 2]] - pv[pf[:, 0]]; pf = np.where((e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0] > 0)[:, None], pf, pf[:, ::-1]); i = W2 - WALL
    for sg in (-1, 1):
        for x, out in ((sg * W2, True), (sg * i, False)): uv = np.array([(p[0] / .65, p[1] / 1.76) for p in pv]); uv = uv if sg < 0 else uv * [-1, 1] + [1, 0]; m.add('side' if out else 'body', np.c_[np.full(len(pv), x), pv[:, 1], pv[:, 0]], pf if (sg < 0) == out else pf[:, ::-1], uv)
        m.tube('trim', [(sg * (W2 - WALL / 2), p[1], p[0]) for p in O], WALL * .6, 8, True)
    def panel(name, a, b, inset=.01): a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); n = np.array([d[1], -d[0]]) * inset; a, b = a - n, b - n; m.quad(name, (-i, a[1], a[0]), (i, a[1], a[0]), (i, b[1], b[0]), (-i, b[1], b[0]))
    F = SIDE; panel('body', F[1], F[2]); panel('front', (F[2][0], .27), F[3]); panel('body', F[2], (F[2][0], .27)); panel('body', F[3], F[4]); panel('body', F[4], F[5], .004); panel('deck', F[5], F[6], .004); panel('bezel', F[6], F[7], .016); panel('body', F[7], F[8], .004); panel('marquee', (F[8][0], F[8][1] + .01), (F[9][0], F[9][1] - .01), .005); [panel('body', F[k], F[(k + 1) % 12]) for k in (9, 10, 11, 0)]
    a, b = F[6], F[7]; ln = np.hypot(b[0] - a[0], b[1] - a[1]); h = .43; w = h * 4 / 3; tip = np.arctan2(b[0] - a[0], b[1] - a[1]); mid = ln / 2; q = [onslope(a, b, -.008, mid + v * h / 2, u * w / 2) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; m.quad('screen', *q)
    for x, v, sx, sv in ((0, mid - h / 2 - .007, w + .03, .014), (0, mid + h / 2 + .007, w + .03, .014), (-w / 2 - .008, mid, .016, h), (w / 2 + .008, mid, .016, h)): m.box('metal', onslope(a, b, -.002, v, x), (sx, sv, .02), tip=tip)
    for y in (F[8][1] + .004, F[9][1] - .004): m.box('metal', (0, y, F[8][0] + .002), (2 * i, .014, .012))
    # the deck: three to hold, a big one to spin, and the slot
    D = lambda v, u, x: onslope(F[5], F[6], u, v, x); R = tilt(F[5], F[6]); v0 = np.hypot(F[6][0] - F[5][0], F[6][1] - F[5][1]) / 2; tp = np.arctan2(F[6][0] - F[5][0], F[6][1] - F[5][1])
    for x in (-.24, -.145, -.05): m.box('metal', D(v0, .002, x), (.08, .062, .01), tip=tp); m.box('knob1', D(v0, .012, x), (.068, .05, .016), tip=tp)
    m.lathe('metal', [(.043, 0), (.043, .008), (.036, .012)], D(v0, 0, .085), R, 26); m.lathe('knob0', [(.035, 0), (.035, .02), (.03, .027), (0, .029)], D(v0, 0, .085), R, 26)
    m.box('metal', D(v0, .004, .235), (.1, .085, .014), tip=tp); m.box('black', D(v0, .012, .235), (.008, .05, .004), tip=tp); m.box('glow', D(v0 + .031, .012, .235), (.06, .008, .004), tip=tp)
    # the tray the winnings drop into, and the door over the works
    m.box('metal', (0, .165, .515), (.4, .19, .012)); m.box('black', (0, .185, .521), (.34, .11, .008)); m.box('metal', (0, .115, .565), (.4, .014, .1)); m.box('metal', (0, .14, .612), (.4, .06, .012)); [m.box('metal', (x, .14, .565), (.012, .06, .1)) for x in (-.194, .194)]
    m.box('metal', (.29, .47, .507), (.016, .05, .01)); m.box('black', (0, .03, .28), (.6, .06, .4)); return m, L
def paint(id, L):
    big = [symbol(f).big() for f in SYMBOLS[id]]; gold = coin().big(); q = np.random.default_rng(5)
    def rain(w, h, n, size, dark=.35, seed=0):
        im = art.scene(id, w, h, .7); im = Image.blend(im, Image.new('RGB', im.size, L['vinyl'] if id != 'gastro' else '#0a5a6a'), dark); g = Image.new('RGBA', im.size); r = np.random.default_rng(seed + 3); spots = []
        for i in range(900):
            x, y = r.uniform(0, w), r.uniform(0, h); s = size * r.uniform(.75, 1.15)
            if any(np.hypot(x - a, y - b) < (s + c) * .5 for a, b, c in spots): continue
            spots.append((x, y, s)); p = (gold if r.random() < .3 else big[r.integers(0, 6)]).rotate(r.uniform(-28, 28), Image.BICUBIC).resize((int(s), int(s)), Image.LANCZOS); g.paste(p, (int(x - s / 2), int(y - s / 2)), p)
            if len(spots) >= n: break
        im.paste(g, (0, 0), g); return im
    def name(im, width, x, y, two=False): lg = logo(id, two); lg = lg.resize((int(width), int(lg.height * width / lg.width)), Image.LANCZOS); sh = Image.new('L', im.size); sh.paste(lg.getchannel('A'), (int(x - lg.width / 2), int(y - lg.height / 2))); im.paste(Image.new('RGB', im.size, '#08040c'), (0, 0), sh.filter(ImageFilter.GaussianBlur(14)).point(lambda v: min(255, int(v * 1.2)))); im.paste(lg, (int(x - lg.width / 2), int(y - lg.height / 2)), lg)
    side = rain(480, 1300, 40, 150, .4, 1); name(side, 300, 205, 760, True); mq = rain(1080, 470, 60, 120, .5, 2); name(mq, 960 if id != 'gastro' else 860, 540, 235)
    fr = rain(720, 440, 30, 90, .55, 3); d = ImageDraw.Draw(fr); p = gold.resize((230, 230), Image.LANCZOS); fr.paste(p, (245, 40), p); f = art.font('press-start-2p', 30); [d.text((360, y), t, c, f, anchor='mm', stroke_width=5, stroke_fill='#100818') for y, t, c in ((318, 'THREE ALIKE', '#ffffff'), (366, 'WINS A GOLD COIN', '#ffd84a'))]
    dk = Image.new('RGB', (1024, 290), L['vinyl'] if id != 'gastro' else '#0e6a74'); d = ImageDraw.Draw(dk); f = art.font('press-start-2p', 17); px = lambda x: int((x / (W2 - WALL) + 1) / 2 * 1024); ink = '#ffffff'
    for x, t in ((-.24, 'HOLD'), (-.145, 'HOLD'), (-.05, 'HOLD'), (.085, 'SPIN'), (.235, 'TOKEN')): d.text((px(x), 262), t, ink, f, anchor='mm')
    d.rectangle((6, 6, 1017, 283), outline=L['trim'], width=4); bz = Image.new('RGB', (128, 128), '#0a090e'); scr = Image.open(f'{ART}/fruit-{id}.webp').convert('RGB'); return dict(side=side, marquee=mq, front=fr, deck=dk, bezel=bz, screen=scr, body=Image.new('RGB', (64, 64), L['vinyl']))
if __name__ == '__main__':
    sheet(); [glass(i) for i in SYMBOLS]
    if 'art' not in sys.argv: out = f'{HERE}/../model'; os.makedirs(out, exist_ok=True); [machines.save(i, out, 'fruit', build, paint) for i in SYMBOLS]
