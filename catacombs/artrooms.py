"""The pictures on the walls of the art rooms.

  python3 catacombs/artrooms.py <folder of Met pictures, <number>.jpg>

Black paintings made from Goya's own prints and portraits, faceted ones made from other old pictures (all from the
Metropolitan Museum's open access collection, public domain), and two long walls drawn here from nothing: a dream of a
desert, and an American main street in the autumn of about 1950, in nobody's hand in particular.
"""
import os, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../chapel/src'))
import brush
SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/met'; OUT = os.path.join(HERE, '../map/src/catacombs/files/pictures')
Image.MAX_IMAGE_PIXELS = None
def load(n, crop, size):
    a = Image.open(f'{SRC}/{n}.jpg'); a.draft('RGB', (2600, 2600)); a = a.convert('RGB'); w, h = a.size; return np.asarray(a.crop([int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)]).resize(size, Image.LANCZOS), np.float32) / 255
def save(name, a, q=72):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)) if isinstance(a, np.ndarray) else a; p = f'{OUT}/{name}.webp'; im.save(p, quality=q, method=5); print(name, im.size, os.path.getsize(p) >> 10, 'KB')
def over(a, seed, sizes=(20, 11, 6, 4), detail=1., swirl=.3, thick=1.):
    h, w = a.shape[:2]; vx, vy, _, _ = brush.whorls(h, w, seed, 5); vx = vx * swirl + 1 - swirl; vy = vy * swirl + .25 * (1 - swirl); out = brush.paint(a, (vx.astype(np.float32), vy.astype(np.float32), np.zeros((h, w), np.float32)), seed, sizes, detail=detail); out = out[0] if isinstance(out, tuple) else out; out = out / 255. if out.max() > 2 else out; return out * thick + (1 - thick) * cv2.GaussianBlur(a, (0, 0), .8)

GOYA = { # which print, what of it to use, how large, how red
    'goya-1': (333963, (.21, .19, .79, .75), (1024, 640), 0), 'goya-2': (333965, (.21, .25, .79, .78), (1024, 640), 0), 'goya-3': (333967, (.27, .26, .73, .80), (768, 640), 0),
    'goya-4': (333970, (.23, .20, .79, .74), (1024, 640), 0), 'goya-5': (338474, (.25, .16, .81, .75), (640, 896), 0), 'goya-6': (380459, (.28, .17, .77, .74), (640, 896), 0),
    'goya-7': (380460, (.27, .16, .82, .73), (640, 896), 0), 'goya-8': (338473, (.27, .15, .73, .55), (768, 768), 0), 'goya-red': (333968, (.22, .20, .80, .73), (1024, 640), 1)}
def goya(name):
    n, crop, size, red = GOYA[name]; a = load(n, crop, size); g = a @ np.array([.3, .59, .11], np.float32); lo, hi = np.percentile(g, (2, 97)); g = np.clip((g - lo) / (hi - lo), 0, 1); g = .72 * cv2.GaussianBlur(g, (0, 0), 1.6) + .28 * g; h, w = g.shape; seed = sum(map(ord, name))
    soft = cv2.GaussianBlur(g, (0, 0), 26); flat = np.clip((soft - .62) / .3, 0, 1); body = g * (1 - .8 * flat); cloud = brush.noise(h, w, 3, seed); fine = brush.noise(h, w, 9, seed + 1); y, x = np.mgrid[0:h, 0:w]; edge = np.clip(1.15 - 1.5 * np.hypot((x / w - .5) * .95, (y / h - .52) * 1.05) ** 1.7, 0, 1); body = body * edge * (.75 + .35 * cloud) + .10 * flat * cloud * edge
    keys = np.array([0, .16, .36, .6, .82, 1.]); cols = np.array([[.022, .017, .014], [.10, .062, .036], [.29, .175, .085], [.52, .37, .20], [.76, .62, .41], [.93, .85, .68]]); out = np.stack([np.interp(body, keys, cols[:, i]) for i in range(3)], 2)
    cool = np.clip(fine * 1.4 - .6, 0, 1)[..., None] * .35; out = out * (1 - cool) + cool * out.mean(2, keepdims=True) * np.array([.85, .95, 1.0])
    blood = np.clip((cloud * .6 + fine * .5 - .52) * 5, 0, 1) * np.clip(body * 2.4, 0, 1) if red else np.clip((fine - .86) * 8, 0, 1) * .5 * body
    if red: blood = np.clip(blood + np.clip(1 - np.abs(y / h - .30 - .1 * cloud) * 4, 0, 1) * .75 + np.clip((y / h - .72) * 3, 0, 1) * fine * .9, 0, .94)
    out = out * (1 - blood[..., None]) + blood[..., None] * (np.array([.62, .035, .02]) * (.22 + 1.1 * body[..., None])); out = over(out.astype(np.float32), seed, (18, 10, 6, 4), 1.5); crack = brush.noise(h, w, 60, seed + 3, 2); out *= (.92 + .12 * crack)[..., None]; save(name, out)

CUBIST = {'cubist-1': (436541, (.0, .05, 1, .95), 0), 'cubist-2': (436547, (0, .05, 1, .95), 1), 'cubist-3': (436545, (0, .1, 1, 1), 2), 'cubist-4': (436546, (0, .05, 1, .95), 1), 'cubist-5': (436543, (0, .1, 1, 1), 0), 'cubist-6': (436548, (0, .1, 1, .95), 2)}
PAL = [np.array(p, np.float32) / 255 for p in ([[34, 28, 24], [92, 70, 48], [150, 118, 74], [196, 168, 118], [226, 208, 170], [104, 108, 104], [150, 152, 142]], [[24, 24, 34], [38, 74, 104], [190, 62, 40], [226, 164, 52], [236, 220, 184], [60, 112, 92], [120, 60, 72]], [[28, 22, 26], [120, 40, 36], [214, 110, 50], [58, 84, 118], [232, 214, 176], [132, 148, 110], [196, 140, 140]])]
def cubist(name):
    n, crop, pal = CUBIST[name]; w, h = 640, 832; r = np.random.default_rng(n); a = load(n, crop, (w, h)); a = cv2.GaussianBlur(a, (0, 0), 1.5); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); ident = np.zeros((h, w), np.int64); near = np.full((h, w), 1e9, np.float32); out = np.zeros_like(a)
    for i in range(13): # straight cuts and a few arcs across the whole canvas, closer together in the middle
        if i % 4 == 3: cx, cy, R = r.uniform(-.2, 1.2) * w, r.uniform(0, 1) * h, r.uniform(.25, .8) * w; d = np.hypot(X - cx, Y - cy) - R
        else: t = r.choice([.35, 1.2, 1.95, 2.8]) + r.normal(0, .16); d = (X - w * (.5 + r.normal(0, .2))) * np.cos(t) + (Y - h * (.45 + r.normal(0, .2))) * np.sin(t)
        lim = (X - w * r.uniform(.2, .8)) * r.choice([-1, 1]) + (Y - h * r.uniform(.2, .8)) * r.choice([-1, 1]) > -r.uniform(.1, .5) * w; ident = ident * 2 + ((d > 0) & lim); near = np.minimum(near, np.where(lim, np.abs(d), 1e9))
    ids, inv = np.unique(ident, return_inverse=True); inv = inv.reshape(h, w); P = PAL[pal]
    for k in range(len(ids)):
        m = inv == k
        if m.sum() < 30: continue
        ys, xs = np.nonzero(m); cx, cy = xs.mean(), ys.mean(); far = np.hypot(cx - w / 2, cy - h * .45) / w; ang, s = r.normal(0, .30), r.uniform(.72, 1.15); ox, oy = r.normal(0, 38, 2); dx, dy = xs - cx, ys - cy; sx = cx + ox + (dx * np.cos(ang) - dy * np.sin(ang)) * s; sy = cy + oy + (dx * np.sin(ang) + dy * np.cos(ang)) * s
        c = a[np.clip(sy, 0, h - 1).astype(int), np.clip(sx, 0, w - 1).astype(int)]; g = c @ np.array([.3, .59, .11]); g = np.clip((g - .06) * 1.5, 0, 1); order = P[np.argsort(P.sum(1))]; tone = np.stack([np.interp(g, np.linspace(0, .9, len(order)), order[:, j]) for j in range(3)], 1); one = P[r.integers(len(P))]; mix = r.choice([.12, .35, .7], p=[.55, .3, .15]); t = r.uniform(0, 6.28); ramp = (dx * np.cos(t) + dy * np.sin(t)); ramp = (ramp - ramp.min()) / (np.ptp(ramp) + 1); col = (tone * (1 - mix) + one * mix) * (.62 + .62 * ramp[:, None])
        kind = r.random()
        if kind < .1: col = np.where((np.floor((dx + dy) / 9) % 2 > 0)[:, None], col * .72, col)
        elif kind < .18: col = np.array([.80, .73, .58]) * (.8 + .25 * ramp[:, None]); row = np.floor(ys / 6) % 2 > 0; word = np.sin(np.floor(ys / 6) * 7.7 + np.floor(xs / 5) * 3.1) > -.3; col[row & word] *= .45
        elif kind < .28: col = np.array([.50, .32, .16]) * (.75 + .25 * np.sin(xs * .22 + 2.2 * np.sin(ys * .014))[:, None]) * (.7 + .5 * ramp[:, None])
        out[ys, xs] = col
    out *= (1 - .62 * np.exp(-(near / 2.2) ** 2))[..., None]; out = over(out.astype(np.float32), n % 97, (15, 8, 5, 3), 2.2, .1); save(name, out * .94 + .03)

def lerp(a, b, t): return np.array(a) * (1 - t) + np.array(b) * t
def rgb(c, k=1.): return tuple(int(max(0, min(255, v * k))) for v in c)
def dream():
    """Eight metres of wall for every four high, and it meets itself at the ends."""
    W, H = 2048, 768; r = np.random.default_rng(5); y = np.linspace(0, 1, H)[:, None, None]; hor = .50; sky = np.where(y < hor * .55, lerp([14, 38, 74], [70, 122, 140], np.clip(y / (hor * .55), 0, 1)), lerp([70, 122, 140], [240, 186, 104], np.clip((y - hor * .55) / (hor * .45), 0, 1))); land = lerp([198, 138, 70], [92, 50, 32], np.clip((y - hor) / (1 - hor), 0, 1) ** .7); a = np.broadcast_to(np.where(y < hor, sky, land), (H, W, 3)).astype(np.float32).copy()
    n = brush.noise(H, W, 5, 2, 4, True); streak = cv2.resize(brush.noise(64, 256, 6, 4, 4, True), (W, H)); m = np.clip((streak - .55) * 3, 0, 1) * np.clip(1 - np.abs(y[:, :, 0] - .3) * 4.5, 0, 1); a = a * (1 - m[..., None] * .6) + m[..., None] * .6 * np.array([248, 214, 170]); im = Image.fromarray(a.astype(np.uint8)); hy = int(H * hor)
    for base, k, c in ((0, 60, (96, 92, 118)), (3, 34, (124, 84, 74))): # far hills
        xs = np.arange(0, W + 8, 8); t = xs / W * 2 * np.pi; f = np.abs(np.sin(t * 2 + base) * .5 + np.sin(t * 5 + base * 2) * .3 + np.sin(t * 9 + 1) * .16); ImageDraw.Draw(im).polygon([(0, hy)] + [(int(x), int(hy - k * q)) for x, q in zip(xs, f)] + [(W, hy)], fill=c)
    def shadow(pts, c=(62, 30, 34)): lay = Image.new('L', im.size, 0); ImageDraw.Draw(lay).polygon(pts, fill=150); lay = lay.filter(ImageFilter.GaussianBlur(3)); im.paste(c, (0, 0), lay)
    def ball(cx, cy, rx, ry, c, tilt=0): Y, X = np.mgrid[int(cy - ry * 1.4):int(cy + ry * 1.4), int(cx - rx * 1.4):int(cx + rx * 1.4)]; u, v = (X - cx) / rx, (Y - cy) / ry; q = u * u + v * v; z = np.sqrt(np.clip(1 - q, 0, 1)); l = np.clip(.18 + .95 * (-u * .62 - v * .45 + z * .5), .12, 1.12); b = np.zeros((*q.shape, 4), np.uint8); b[..., :3] = np.clip(np.array(c) * l[..., None], 0, 255); b[..., 3] = np.clip((1 - q) * 60, 0, 1) * 255; p = Image.fromarray(b, 'RGBA'); im.paste(p, (int(cx - rx * 1.4), int(cy - ry * 1.4)), p)
    d = lambda: ImageDraw.Draw(im)
    def grad(box, c0, c1): x0, y0, x1, y1 = map(int, box); g = np.linspace(0, 1, x1 - x0)[None, :, None]; im.paste(Image.fromarray(np.broadcast_to(lerp(c0, c1, g), (y1 - y0, x1 - x0, 3)).astype(np.uint8)), (x0, y0))
    # doors standing alone, one open on the night
    for x, s, open_ in ((180, 1.25, 1), (980, .55, 0), (1190, .36, 0), (1330, .24, 0)):
        b = hy + 230 * s if open_ else hy + 170 * s; w, h = 96 * s, 210 * s; shadow([(x, b), (x + w, b), (x + w + 330 * s, b + 74 * s), (x + 235 * s, b + 74 * s)]); grad((x - 10 * s, b - h - 10 * s, x + w + 10 * s, b), (232, 214, 180), (150, 118, 96)); grad((x, b - h, x + w, b), (16, 22, 54) if open_ else (70, 128, 124), (30, 44, 96) if open_ else (32, 66, 74))
        if open_:
            for _ in range(26): q, z = x + r.uniform(4, w - 4), b - r.uniform(8, h - 6); d().ellipse((q - 1.6, z - 1.6, q + 1.6, z + 1.6), fill=(250, 240, 200))
            d().polygon([(x + w, b - h), (x + w + 62, b - h + 26), (x + w + 62, b + 26), (x + w, b)], fill=(54, 104, 104)); d().ellipse((x + 52, b - h + 28, x + 86, b - h + 62), fill=(252, 242, 206)); d().ellipse((x + 42, b - h + 22, x + 76, b - h + 56), fill=(18, 25, 60))
    # a stair up to nothing, an egg on a plinth, spheres, a table with a leg too long, a chair as tall as a house
    x, b = 520, hy + 190; shadow([(x, b), (x + 230, b), (x + 640, b + 110), (x + 420, b + 120)])
    for i in range(12): grad((x + i * 19, b - (i + 1) * 23, x + 230, b - i * 23), (244, 226, 190), (170, 120, 96)); d().line((x + i * 19, b - (i + 1) * 23, x + 230, b - (i + 1) * 23), fill=(255, 244, 214), width=3)
    b = hy + 250; shadow([(860, b), (950, b), (1230, b + 90), (1110, b + 100)]); grad((855, b - 130, 950, b), (222, 200, 166), (110, 78, 70)); ball(902, b - 196, 52, 72, (252, 240, 214)); shadow([(905, b - 252), (912, b - 236), (903, b - 214), (916, b - 196), (910, b - 196), (897, b - 214), (906, b - 236)], (40, 20, 20))
    b = hy + 150; shadow([(1520, b), (1660, b), (2040, b + 120), (1880, b + 130)])
    for q in (1500, 1640): d().line((q, b - 330, q - 6, b), fill=(66, 36, 30), width=11); d().line((q + 40, b - 335, q + 42, b - 18), fill=(98, 56, 40), width=8)
    d().polygon([(1488, b - 338), (1660, b - 338), (1692, b - 356), (1528, b - 356)], fill=(168, 104, 62)); d().rectangle((1488, b - 338, 1660, b - 322), fill=(118, 66, 44)); d().line((1530, b - 356, 1536, b - 556), fill=(98, 56, 40), width=10); d().line((1688, b - 356, 1682, b - 556), fill=(98, 56, 40), width=10)
    for z in (548, 500, 452): d().line((1532, b - z, 1686, b - z), fill=(140, 84, 52), width=14)
    for cx, cy, q, c in ((420, hy + 60, 20, (200, 70, 44)), (1430, hy + 215, 44, (52, 110, 130)), (1800, hy + 44, 14, (230, 170, 60)), (1960, hy + 200, 30, (226, 206, 176))): shadow([(cx, cy + q * .7), (cx + q * .4, cy + q), (cx + q * 7, cy + q * 2.1), (cx + q * 6, cy + q * 1.3)]); ball(cx, cy, q, q, c)
    # overhead: an eye among the clouds, a boat, fish, a teacup that rains
    e = (1180, 128); ball(*e, 118, 56, (246, 236, 220)); ball(e[0], e[1], 50, 50, (70, 146, 150)); d().ellipse((e[0] - 21, e[1] - 21, e[0] + 21, e[1] + 21), fill=(8, 8, 14)); d().ellipse((e[0] - 18, e[1] - 24, e[0] - 4, e[1] - 10), fill=(255, 255, 250)); d().arc((e[0] - 130, e[1] - 70, e[0] + 130, e[1] + 90), 190, 350, fill=(90, 46, 40), width=9)
    for i in range(9): t = np.pi * (1.12 + i * .095); d().line((e[0] + np.cos(t) * 128, e[1] + 6 + np.sin(t) * 74, e[0] + np.cos(t) * 158, e[1] + np.sin(t) * 104), fill=(70, 34, 32), width=4)
    d().polygon([(300, 150), (470, 150), (430, 196), (336, 196)], fill=(120, 58, 40)); d().line((384, 150, 384, 24), fill=(60, 32, 28), width=6); d().polygon([(392, 28), (392, 138), (462, 138)], fill=(246, 232, 204)); d().polygon([(376, 44), (376, 138), (322, 138)], fill=(214, 190, 160))
    for i, (x, q) in enumerate(((700, 120), (770, 168), (640, 190), (1900, 110), (1850, 150))): c = [(226, 122, 60), (92, 150, 150), (224, 190, 110)][i % 3]; d().polygon([(x + 30, q), (x + 60, q - 18), (x + 60, q + 18)], fill=rgb(c, .75)); ball(x, q, 38, 17, c); d().ellipse((x - 24, q - 6, x - 17, q + 1), fill=(12, 12, 16))
    x, q = 1560, 96; d().polygon([(x - 46, q - 26), (x + 46, q - 26), (x + 28, q + 26), (x - 28, q + 26)], fill=(240, 236, 226)); d().arc((x + 30, q - 20, x + 70, q + 16), -90, 110, fill=(210, 204, 196), width=8); d().ellipse((x - 46, q - 34, x + 46, q - 18), fill=(104, 56, 30))
    for _ in range(60): u, v = x + r.uniform(-60, 60), q + r.uniform(40, 170); d().line((u, v, u - 3, v + 11), fill=(196, 216, 220), width=2)
    save('dream', over(np.asarray(im, np.float32) / 255, 3, (16, 9, 5, 3), 2.6, .12, .4), 74)
def street():
    """Main Street, all the way round and back to where it began."""
    W, H = 3072, 640; r = np.random.default_rng(8); base = int(H * .80); y = np.linspace(0, 1, H)[:, None, None]; a = np.broadcast_to(lerp([104, 156, 196], [250, 226, 184], np.clip(y / .72, 0, 1) ** 1.2), (H, W, 3)).astype(np.float32).copy(); c = np.clip((brush.noise(H, W, 7, 3, 4, True) - .56) * 3, 0, 1)[..., None] * .8 * (1 - y); im = Image.fromarray((a * (1 - c) + c * np.array([255, 248, 236])).astype(np.uint8)); d = ImageDraw.Draw(im); xs = np.arange(0, W + 16, 16)
    for k, col, s in ((150, (136, 142, 150), 1), (95, (150, 112, 74), 4)): d.polygon([(0, base)] + [(int(x), int(base - 120 - k * (.5 + .3 * np.sin(x / W * 6.283 * 2 + s) + .2 * np.sin(x / W * 6.283 * 5 + s)))) for x in xs] + [(W, base)], fill=col)
    d.rectangle((0, base, W, H), fill=(120, 108, 98)); d.rectangle((0, base, W, base + 26), fill=(196, 184, 164)); d.line((0, base + 27, W, base + 27), fill=(90, 80, 72), width=5)
    for x in range(0, W, 128): d.line((x, base, x - 10, base + 26), fill=(150, 138, 122), width=2); d.rectangle((x, base + 78, x + 70, base + 84), fill=(236, 214, 150))
    def tree(x, s, b=base):
        d.polygon([(x - 7 * s, b), (x + 7 * s, b), (x + 3 * s, b - 120 * s), (x - 3 * s, b - 120 * s)], fill=(78, 54, 40)); pal = [(214, 112, 34), (236, 160, 44), (186, 62, 30), (226, 190, 70)]; pal = pal[r.integers(3):] + pal[:1]
        for _ in range(int(210 * s)): t, q = r.uniform(0, 6.28), np.sqrt(r.random()); px, py = x + np.cos(t) * q * 74 * s, b - 170 * s + np.sin(t) * q * 82 * s; z = r.uniform(7, 15) * s; k = .72 + .5 * (.5 - (py - b + 170 * s) / (170 * s)) + r.normal(0, .08); d.ellipse((px - z, py - z * .8, px + z, py + z * .8), fill=rgb(pal[r.integers(len(pal))], k))
    def panes(x0, y0, x1, y1, n, m, frame, lit=None):
        d.rectangle((x0 - 5, y0 - 5, x1 + 5, y1 + 5), fill=frame); g = lit or (92, 116, 128); d.rectangle((x0, y0, x1, y1), fill=g); d.polygon([(x0, y1), (x0, y0 + (y1 - y0) * .4), (x0 + (x1 - x0) * .55, y0), (x0 + (x1 - x0) * .8, y0)], fill=rgb(g, 1.22))
        for i in range(1, n): q = x0 + (x1 - x0) * i / n; d.line((q, y0, q, y1), fill=frame, width=4)
        for i in range(1, m): q = y0 + (y1 - y0) * i / m; d.line((x0, q, x1, q), fill=frame, width=4)
    from PIL import ImageFont
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', 25)
    except OSError: font = ImageFont.load_default(25)
    def shop(x, w, h, wall, name, awn, kind):
        d.rectangle((x, base - h, x + w, base), fill=wall)
        for q in range(int(base - h), base - 150, 7): d.line((x, q, x + w, q), fill=rgb(wall, .9), width=1)
        d.rectangle((x - 6, base - h - 14, x + w + 6, base - h + 8), fill=rgb(wall, .62)); d.rectangle((x - 3, base - h + 10, x + w + 3, base - h + 15), fill=rgb(wall, 1.2)); n = max(2, int(w / 84))
        for i in range(n): q = x + w * (i + .5) / n; panes(q - 19, base - h + 42, q + 19, base - h + 108, 2, 2, (240, 234, 220), (252, 210, 130) if r.random() < .35 else None); d.rectangle((q - 27, base - h + 112, q + 27, base - h + 119), fill=rgb(wall, 1.25)); [d.rectangle((q + s * 34 - 8, base - h + 40, q + s * 34 + 8, base - h + 112), fill=awn) for s in (-1, 1)]
        d.rectangle((x + 8, base - 176, x + w - 8, base - 142), fill=rgb(awn, .7)); L = d.textlength(name, font=font); d.text((x + w / 2 - L / 2, base - 175), name, fill=(250, 232, 180), font=font); dx = x + w * .5
        for q0, q1 in ((x + 16, dx - 30), (dx + 30, x + w - 16)):
            panes(q0, base - 108, q1, base - 26, 1, 1, (232, 222, 200), (250, 206, 128)); m = int((q1 - q0) / 15)
            for i in range(m):
                z = q0 + 8 + i * (q1 - q0 - 10) / m; k = r.uniform(12, 34); col = [(190, 52, 40), (60, 112, 90), (240, 236, 220), (70, 90, 140), (220, 150, 50)][r.integers(5)]
                if kind == 'toys' or r.random() < .4: d.ellipse((z - 5, base - 26 - k, z + 7, base - 26 - k + 12), fill=col)
                d.rectangle((z - 5, base - 26 - k + 8, z + 6, base - 27), fill=col)
        panes(dx - 19, base - 112, dx + 19, base - 2, 1, 2, (120, 52, 36), (160, 124, 84)); d.polygon([(x + 6, base - 142), (x + w - 6, base - 142), (x + w + 8, base - 106), (x - 8, base - 106)], fill=awn); k = int(w / 22)
        for i in range(0, k, 2): u0, u1 = i / k, (i + 1) / k; d.polygon([(x + 6 + (w - 12) * u0, base - 142), (x + 6 + (w - 12) * u1, base - 142), (x - 8 + (w + 16) * u1, base - 106), (x - 8 + (w + 16) * u0, base - 106)], fill=(246, 238, 220))
        for i in range(k): u = i / k; d.pieslice((x - 8 + (w + 16) * u, base - 116, x - 8 + (w + 16) * (u + 1 / k), base - 96), 0, 180, fill=awn if i % 2 else (246, 238, 220))
        if kind == 'barber': q = x + w - 6; d.rectangle((q - 7, base - 96, q + 7, base - 30), fill=(250, 246, 240)); [d.polygon([(q - 7, base - 90 + i * 15), (q + 7, base - 98 + i * 15), (q + 7, base - 91 + i * 15), (q - 7, base - 83 + i * 15)], fill=(196, 40, 36) if i % 2 else (48, 74, 150)) for i in range(4)]; d.ellipse((q - 9, base - 110, q + 9, base - 94), fill=(240, 226, 170))
    def house(x, w, wall):
        b = base - 6; d.rectangle((x, b - 150, x + w, b), fill=wall); [d.line((x, q, x + w, q), fill=rgb(wall, .9), width=1) for q in range(b - 150, b, 8)]; d.polygon([(x - 18, b - 150), (x + w / 2, b - 246), (x + w + 18, b - 150)], fill=(104, 62, 52)); d.polygon([(x + 10, b - 154), (x + w / 2, b - 226), (x + w - 10, b - 154)], fill=rgb(wall, .94)); panes(x + w / 2 - 14, b - 200, x + w / 2 + 14, b - 166, 2, 2, (250, 248, 240)); d.rectangle((x + w * .74, b - 262, x + w * .84, b - 190), fill=(150, 78, 60))
        for q in (.2, .8): panes(x + w * q - 19, b - 126, x + w * q + 19, b - 72, 2, 2, (252, 250, 244), (252, 214, 140))
        d.rectangle((x - 10, b - 66, x + w + 10, b - 56), fill=(236, 230, 216)); [d.rectangle((x + w * q - 5, b - 58, x + w * q + 5, b), fill=(252, 250, 244)) for q in (0, .33, .67, 1)]; d.rectangle((x + w / 2 - 17, b - 54, x + w / 2 + 17, b), fill=(168, 48, 40)); d.rectangle((x + w / 2 - 30, b, x + w / 2 + 30, b + 6), fill=(180, 170, 156)); [d.ellipse((x + w * q - 9, b - 13, x + w * q + 9, b + 2), fill=(232, 124, 34)) for q in (.1, .2, .86)]
        for q in range(int(x - 46), int(x + w + 46), 12): d.polygon([(q, base + 4), (q, base - 26), (q + 4, base - 32), (q + 8, base - 26), (q + 8, base + 4)], fill=(250, 248, 240))
        d.line((x - 46, base - 18, x + w + 46, base - 18), fill=(238, 234, 224), width=4)
    tree(60, 1.2); shop(150, 236, 270, (166, 84, 62), 'DRUGS & SODA', (52, 110, 88), 'drug'); shop(394, 190, 230, (206, 178, 128), 'BARBER', (176, 50, 44), 'barber'); shop(592, 250, 290, (142, 70, 56), 'FIVE & DIME', (196, 60, 46), 'toys'); tree(890, 1.3); house(980, 210, (240, 232, 210)); tree(1260, 1.5)
    x = 1400; d.rectangle((x, base - 180, x + 210, base), fill=(250, 246, 236)); d.polygon([(x - 14, base - 180), (x + 105, base - 262), (x + 224, base - 180)], fill=(96, 92, 100)); d.rectangle((x + 70, base - 330, x + 140, base - 200), fill=(244, 240, 230)); d.polygon([(x + 60, base - 330), (x + 105, base - 520), (x + 150, base - 330)], fill=(92, 90, 100)); d.ellipse((x + 84, base - 306, x + 126, base - 264), fill=(255, 252, 240), outline=(60, 50, 50), width=4); d.line((x + 105, base - 285, x + 105, base - 300), fill=(40, 34, 34), width=3); d.line((x + 105, base - 285, x + 116, base - 280), fill=(40, 34, 34), width=3); [panes(x + q - 12, base - 134, x + q + 12, base - 40, 2, 4, (220, 212, 196), (246, 200, 116)) for q in (34, 176)]; d.rectangle((x + 78, base - 96, x + 132, base), fill=(150, 44, 38))
    tree(1690, 1.4); house(1770, 200, (196, 214, 214)); shop(2050, 250, 250, (184, 104, 74), 'HARDWARE', (50, 82, 128), 'hard'); shop(2310, 200, 300, (220, 200, 160), 'CAFE', (188, 58, 46), 'cafe'); shop(2520, 262, 260, (128, 76, 66), 'BIJOU', (214, 150, 44), 'film'); tree(2850, 1.45); tree(2990, 1.0)
    for x, col in ((330, (60, 116, 120)), (1120, (178, 52, 44)), (2200, (236, 214, 160)), (2700, (54, 70, 104))): # motor cars at the kerb
        b = base + 66; d.ellipse((x - 14, b - 6, x + 250, b + 12), fill=(74, 66, 60)); d.rounded_rectangle((x, b - 50, x + 236, b - 8), 19, fill=col); d.polygon([(x + 48, b - 48), (x + 74, b - 86), (x + 156, b - 86), (x + 190, b - 48)], fill=rgb(col, .92)); d.polygon([(x + 62, b - 50), (x + 80, b - 78), (x + 112, b - 78), (x + 112, b - 50)], fill=(176, 202, 208)); d.polygon([(x + 120, b - 50), (x + 120, b - 78), (x + 150, b - 78), (x + 174, b - 50)], fill=(150, 180, 190)); d.line((x + 6, b - 30, x + 230, b - 30), fill=(250, 246, 236), width=4); d.rectangle((x - 6, b - 18, x + 242, b - 11), fill=(214, 214, 208)); d.ellipse((x + 220, b - 42, x + 238, b - 24), fill=(255, 240, 190))
        for q in (52, 186): d.ellipse((x + q - 23, b - 25, x + q + 23, b + 21), fill=(34, 32, 34)); d.ellipse((x + q - 15, b - 17, x + q + 15, b + 13), fill=(240, 236, 226)); d.ellipse((x + q - 8, b - 10, x + q + 8, b + 6), fill=(170, 170, 168))
    def person(x, coat, legs, hat=None, s=1., skirt=False, hold=None):
        b = base + 14; f = lambda *p: d.polygon([(x + u * s, b - v * s) for u, v in p], fill=coat); d.rectangle((x - 9 * s, b - 34 * s, x - 2 * s, b), fill=legs); d.rectangle((x + 2 * s, b - 34 * s, x + 9 * s, b), fill=legs); f((-19 if skirt else -12, 24), (19 if skirt else 12, 24), (9, 52), (13, 72), (-13, 72), (-9, 52)); d.line((x + 11 * s, b - 68 * s, x + 21 * s, b - 44 * s), fill=rgb(coat, .82), width=int(7 * s)); d.line((x - 11 * s, b - 68 * s, x - 18 * s, b - 42 * s), fill=rgb(coat, .9), width=int(7 * s)); d.ellipse((x - 9 * s, b - 95 * s, x + 9 * s, b - 73 * s), fill=(230, 176, 140)); d.pieslice((x - 10 * s, b - 98 * s, x + 10 * s, b - 76 * s), 180, 360, fill=hat or (96, 58, 34)); hat and d.rectangle((x - 14 * s, b - 88 * s, x + 14 * s, b - 85 * s), fill=hat)
        if hold == 'balloon': d.line((x + 21 * s, b - 44 * s, x + 32, b - 150), fill=(60, 50, 50), width=2); d.ellipse((x + 18, b - 186, x + 48, b - 148), fill=(206, 44, 40))
        if hold == 'dog': d.ellipse((x + 34, b - 22, x + 62, b - 8), fill=(236, 224, 200)); d.ellipse((x + 56, b - 32, x + 70, b - 18), fill=(130, 84, 52)); [d.line((x + q, b - 10, x + q, b), fill=(230, 218, 194), width=4) for q in (38, 44, 54, 60)]; d.line((x + 21 * s, b - 44 * s, x + 58, b - 24), fill=(80, 50, 40), width=2)
        if hold == 'broom': d.line((x + 20 * s, b - 80, x + 34, b - 6), fill=(180, 130, 70), width=4); d.polygon([(x + 28, b - 14), (x + 40, b - 14), (x + 46, b), (x + 26, b)], fill=(224, 184, 90))
    for q in ((470, (246, 244, 238), (60, 60, 70), None, 1, False, 'broom'), (240, (180, 48, 46), (230, 176, 140), None, .72, True, 'balloon'), (700, (60, 88, 130), (52, 50, 60), (90, 76, 60), 1.05), (742, (196, 150, 60), (230, 176, 140), (150, 44, 40), 1, True), (1220, (70, 110, 84), (120, 92, 62), None, .75, False, 'dog'), (1500, (52, 52, 66), (44, 44, 54), (40, 40, 48), 1.05), (1880, (222, 120, 130), (230, 176, 140), None, .95, True), (2130, (150, 104, 62), (60, 66, 86), (120, 86, 50), 1), (2420, (240, 238, 230), (40, 40, 48), None, 1), (2600, (40, 74, 126), (40, 46, 70), (40, 74, 126), 1.05), (2650, (206, 60, 50), (76, 92, 124), None, .7)): person(*q)
    for _ in range(420): x, q = r.uniform(0, W), r.uniform(base, H); d.ellipse((x, q, x + 9, q + 4), fill=[(214, 120, 40), (230, 170, 60), (170, 70, 36)][r.integers(3)])
    save('mainstreet', over(np.asarray(im, np.float32) / 255, 9, (12, 7, 4, 3), 3.2, .06, .28), 72)
if __name__ == '__main__':
    want = sys.argv[2:]
    os.makedirs(OUT, exist_ok=True); cv2.setNumThreads(1)
    with ProcessPoolExecutor(4) as p: [f.result() for f in [p.submit(f, *a) for name, f, *a in [('dream', dream), ('mainstreet', street)] + [(n, goya, n) for n in GOYA] + [(n, cubist, n) for n in CUBIST] if not want or name in want]]
