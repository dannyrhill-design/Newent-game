"""The surfaces the four places share, worked out here so that they repeat without a seam.

Every function returns (colour, normal, metal and roughness) as 8 bit pictures. In all the woods,
cloths and straws the grain runs up the picture (v). Pale ones are meant to be tinted by vertex colour.
"""
import os, functools, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import map_coordinates, gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__)); MAP = os.path.join(HERE, '..', '..', 'map', 'public', 'tex')
FONTS = os.environ.get('FONTS', os.path.join(HERE, '..', 'work', 'fonts', 'node_modules', '@fontsource'))
S = 1024
Y, X = np.mgrid[0:S, 0:S].astype(np.float32) / S
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def N(sx, sy, seed, octaves=1, gain=.5, wx=0., wy=0.):
    """Smooth noise 0..1 with sx lumps across and sy up the picture; wx, wy bend it."""
    out = 0; amp = 1; tot = 0
    for o in range(octaves):
        g = np.random.default_rng(seed * 97 + o).random((max(1, sy * 2 ** o), max(1, sx * 2 ** o))).astype(np.float32); h, w = g.shape
        out = out + amp * map_coordinates(g, [((Y + wy) * h) % h, ((X + wx) * w) % w], order=3 if min(h, w) > 3 else 1, mode='grid-wrap'); tot += amp; amp *= gain
    return np.clip(out / tot, 0, 1)


def cells(n, seed, wx=0., wy=0.):
    """Distance to the nearest and second nearest of n x n scattered points, in cells."""
    r = np.random.default_rng(seed); p = r.random((n, n, 2)).astype(np.float32); u, v = (X + wx) * n, (Y + wy) * n; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a = np.full((S, S), 9., np.float32); b = a.copy()
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            q = p[(j + dj) % n, (i + di) % n]; d = np.hypot(i + di + q[..., 0] - u, j + dj + q[..., 1] - v); b = np.where(d < a, a, np.minimum(b, d)); a = np.minimum(a, d)
    return a, b


def nor(h, k):
    """Normal map (green up) for a height field, k = steepness."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-dx, dy, np.ones_like(h)], -1); return ((n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5) * 255 + .5).astype(np.uint8)


def mix(a, b, t): return np.asarray(a, np.float32) * (1 - t[..., None]) + np.asarray(b, np.float32) * t[..., None]
def u8(c): return (np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)
def orm(rough, metal=0.): r = np.broadcast_to(rough, (S, S)); return u8(np.stack([np.ones((S, S)), r, np.broadcast_to(metal, (S, S))], -1))


def grain(seed=1):
    """Height of old bare wood: fibres, splits and a few knots."""
    wx = np.zeros((S, S), np.float32); knot = wx.copy(); r = np.random.default_rng(seed)
    for _ in range(5):
        cx, cy = r.random(2); dx = (X - cx + .5) % 1 - .5; dy = (Y - cy + .5) % 1 - .5; d = np.hypot(dx, dy * .45); wx += dx * .9 * np.exp(-(d / .035) ** 2); knot = np.maximum(knot, np.exp(-(d / .012) ** 2))
    wx = -wx + (N(3, 2, seed + 5, 2) - .5) * .05; f = N(70, 2, seed, 3, .7, wx); fine = N(260, 5, seed + 1, 2, .7, wx); c = N(26, 2, seed + 2, 1, .5, wx); split = np.exp(-(np.abs(c - .5) / .035) ** 2) * st(.45, .7, N(8, 3, seed + 3, 2))
    return f * .55 + fine * .45, split, knot


def timber():
    f, split, knot = grain(1); big = N(5, 3, 9, 3); c = mix((.20, .175, .15), (.50, .47, .42), f); c = mix(c, (.34, .27, .19), st(.45, .8, big) * .6); c = mix(c, (.20, .23, .13), st(.55, .8, N(7, 5, 12, 4)) * .45); c = mix(c, (.05, .04, .035), np.clip(split + knot * .8, 0, 1)); return u8(c), nor(f * .5 - split * 1.2 - knot * .4, 5.), orm(.82 + .12 * f)


def paint(seed=20, keep=.60, col=(.92, .90, .86)):
    """Old paint, cracked and flaked off along the grain."""
    f, split, knot = grain(3); a, b = cells(22, seed, (N(6, 6, seed + 1, 2) - .5) * .05); crack = 1 - st(.02, .09, b - a); m = N(7, 3, seed + 2, 4, .6) * .7 + f * .3; on = st(keep - .02, keep + .02, 1 - m + .04 * (N(90, 40, seed + 4) - .5)); on = on * (1 - crack * st(.35, .6, m) * .9) * (1 - np.clip(split * 1.4, 0, 1))
    wood = mix((.17, .14, .11), (.42, .37, .30), f); dirt = N(24, 2, seed + 6, 3); k = np.array(col); c = mix(k, k * .62 + .01, st(.45, .8, dirt) * .7); c = c * (.86 + .2 * f)[..., None]; c = mix(c, k * .3 + .02, crack * .6); c = mix(wood, c, on)
    edge = np.clip(gaussian_filter(on, 3, mode='wrap') - on, 0, 1); c = c * (1 - edge * .7)[..., None]; return u8(c), nor(on * .9 + f * .22 - split * .7 - crack * .15, 4.), orm(.50 + .36 * (1 - on) + .15 * st(.4, .8, dirt))


def iron(col=(.9, .9, .88), rust=.45, seed=40, metal=.25):
    """Painted iron plate with rust breaking through and running down."""
    m = N(6, 6, seed, 5, .62) * .75 + N(40, 3, seed + 1, 2) * .25; r = st(1 - rust - .03, 1 - rust + .05, m * 1.12); pit = N(120, 120, seed + 2, 3, .7); deep = N(20, 20, seed + 3, 4)
    streak = N(60, 1, seed + 4, 2) * N(5, 3, seed + 5, 2); c = mix(col, np.asarray(col) * .45, st(.25, .6, N(9, 5, seed + 6, 4) * .8)); c = mix(c, np.array((.36, .19, .09)), st(.28, .5, streak) * .55); ru = mix((.12, .055, .03), (.50, .23, .09), pit * .6 + deep * .4); ru = mix(ru, (.60, .36, .17), st(.62, .85, deep)); c = mix(c, ru, r)
    edge = np.clip(gaussian_filter(r, 4, mode='wrap') - r, 0, 1); c = c * (1 - edge * .5)[..., None]; return u8(c), nor(-r * .35 + pit * r * .5 + N(8, 8, seed + 7, 2) * .5, 3.), orm(.38 + .5 * r + .15 * pit * (1 - r), metal * (1 - r) + .12 * r)


def canvas():
    """Old tent cloth: weave, mould spots and long water stains. Pale, for tinting."""
    w = (np.sin(X * np.pi * 2 * 170) * .5 + .5) * (np.sin(Y * np.pi * 2 * 170) * .5 + .5); a, _ = cells(46, 60, (N(30, 30, 66) - .5) * .03, (N(30, 30, 67) - .5) * .03); spots = st(.34, .06, a) * st(.3, .7, N(46, 46, 68)) * st(.45, .7, N(6, 6, 61, 3)); stain = N(18, 2, 62, 4); tide = np.exp(-(np.abs(N(4, 4, 63, 3) - .55) / .018) ** 2)
    c = mix((.86, .82, .73), (.50, .45, .34), st(.42, .75, stain)); c = mix(c, (.38, .33, .22), tide * .55); c = mix(c, (.10, .11, .08), spots * .85); c = mix(c, (.27, .30, .17), st(.6, .85, N(5, 5, 64, 4)) * .6); return u8(c * (.88 + .16 * w)[..., None]), nor(w * .25 + N(9, 6, 65, 3) * 3.5, 3.), orm(.88)


def hessian(col=(.50, .39, .25), n=64):
    """Coarse sacking."""
    jx = (N(8, 40, 70, 2) - .5) * .012; jy = (N(40, 8, 71, 2) - .5) * .012; u, v = (X + jx) * n, (Y + jy) * n; iu, iv = np.floor(u), np.floor(v); over = ((iu + iv) % 2); a = np.sin(np.pi * (u % 1)) ** .6; b = np.sin(np.pi * (v % 1)) ** .6; h = np.where(over > 0, a * (.6 + .4 * np.sin(np.pi * (v % 1))), b * (.6 + .4 * np.sin(np.pi * (u % 1)))); t = N(n, 12, 72) * .5 + N(12, n, 73) * .5
    c = np.asarray(col, np.float32) * (.35 + .75 * h * (.65 + .7 * t))[..., None]; c = mix(c, (.10, .085, .05), st(.5, .8, N(5, 5, 74, 4)) * .6); return u8(c), nor(h, 5.), orm(.95)


def cloth():
    """Thick worn wool in a herringbone. Pale, for tinting."""
    n = 48; u = X * n; zig = np.abs((X * 12) % 1 - .5) * 2; h = np.sin((Y * n * 2 + zig * 3) * np.pi * 2) * .5 + .5; fuzz = N(200, 200, 80, 2, .7); wear = N(6, 6, 81, 4); c = mix((.42, .41, .40), (.86, .84, .80), h * .6 + fuzz * .4); c = mix(c, (.95, .9, .82), st(.55, .8, wear) * .35); c = mix(c, (.16, .13, .09), st(.55, .85, N(5, 5, 82, 4)) * .7); return u8(c), nor(h * .3 + fuzz * .5, 3.), orm(.93)


def straw():
    """Packed straw, lying along v."""
    c = np.zeros((S, S, 3), np.float32) + (.09, .07, .04); h = np.zeros((S, S), np.float32); im = Image.new('RGB', (S, S), (22, 17, 10)); hi = Image.new('L', (S, S), 0); d, e = ImageDraw.Draw(im), ImageDraw.Draw(hi); r = np.random.default_rng(90)
    for i in range(5200):
        x, y = r.uniform(0, S, 2); L = r.uniform(60, 260); a = r.normal(0, .16); dx, dy = np.sin(a) * L, np.cos(a) * L; q = i / 5200; k = (.35 + .65 * q) * r.uniform(.7, 1.1); col = tuple(int(255 * z * k) for z in ((.66, .52, .27) if r.random() < .75 else (.47, .39, .25))); w = int(r.integers(2, 6))
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                if -300 < x + ox < S + 300 and -300 < y + oy < S + 300: d.line([x + ox, y + oy, x + ox + dx, y + oy + dy], col, w); e.line([x + ox, y + oy, x + ox + dx, y + oy + dy], int(60 + 190 * q), w)
    c = np.asarray(im, np.float32) / 255; c = mix(c, (.12, .11, .06), st(.55, .8, N(4, 4, 91, 4)) * .5); return u8(c), nor(gaussian_filter(np.asarray(hi, np.float32) / 255, .8, mode='wrap'), 2.2), orm(.9)


def wisps():
    """Loose straws on clear ground, for cards: roots at the bottom."""
    k = 2; im = Image.new('RGBA', (512 * k, 512 * k), (120, 95, 52, 0)); d = ImageDraw.Draw(im); r = np.random.default_rng(95)
    for i in range(95):
        x = r.normal(256, 70); a = (x - 256) / 260 + r.normal(0, .18); L = r.uniform(180, 480); bend = r.normal(0, .5); p = [(x, 512)]
        for t in range(8): a += bend / 8; p.append((p[-1][0] + np.sin(a) * L / 8, p[-1][1] - np.cos(a) * L / 8))
        q = r.uniform(.55, 1.1); c = tuple(int(min(255, 255 * z * q)) for z in (.68, .54, .29)) + (255,); w = r.uniform(3, 6)
        d.line([(u * k, v * k) for u, v in p], c, int(w * k), joint='curve')
    return np.asarray(im.resize((512, 512), Image.LANCZOS)), None, None


def netting(n=11):
    """Rusty wire netting on clear ground, six sided holes, many broken."""
    k = 2; im = Image.new('RGBA', (S * k, S * k), (70, 45, 30, 0)); d = ImageDraw.Draw(im); r = np.random.default_rng(97); w = S * k / n; m = n; hh = S * k / m
    for j in range(m):
        for i in range(-1, n + 1):
            for half in (0, 1):
                ox = (i + half * .5) * w; oy = (j + half * .5) * hh; seed = np.random.default_rng((i % n) * 1000 + j * 10 + half); c = tuple(int(z * q) for q in [seed.uniform(.6, 1.2)] for z in (112, 78, 55)) + (255,); t = int(7 * k)
                a, b, e, f = (ox, oy + hh * .33), (ox + w * .5, oy + hh * .17), (ox, oy + hh * .67), (ox - w * .5, oy + hh * .17)
                for p, q, o in ((a, e, .0), (a, b, .0), (a, f, .0)):
                    for sy in (-S * k, 0, S * k): d.line([p[0], p[1] + sy, q[0], q[1] + sy], c, t if (p, q) != (a, e) else t + 5)
    return np.asarray(im.resize((S, S), Image.LANCZOS)), None, None


def gold():
    f, split, knot = grain(3); m = N(9, 9, 100, 5, .6); r = st(.52, .60, m); c = mix((.80, .58, .24), (.55, .36, .13), st(.3, .7, N(20, 20, 101, 3))); c = mix(c, (.22, .11, .06), r); return u8(c), nor(-r * .4 + f * .15 - split * .4, 3.), orm(.36 + .45 * r, .85 * (1 - r))


def mirror():
    a, b = cells(5, 110, (N(3, 3, 111) - .5) * .1); crack = st(.03, .006, b - a); fox = st(.5, .75, N(8, 8, 112, 5, .6)); c = mix((.62, .64, .62), (.10, .085, .07), fox); c = mix(c, (.02, .02, .02), crack); return u8(c), nor(-crack + N(3, 3, 113) * .6, 1.5), orm(.10 + .6 * fox, 1 - fox)


def onion():
    """Papery skin; v runs from root to neck."""
    f = N(90, 2, 120, 3, .7, (N(4, 2, 121) - .5) * .06); a = N(12, 3, 122, 3); c = mix((.40, .17, .055), (.78, .46, .19), f); c = mix(c, (.86, .66, .40), st(.55, .75, a) * .7); c = mix(c, (.10, .09, .05), st(.58, .72, N(6, 6, 123, 5, .6)) * .8); edge = np.exp(-(np.abs(N(5, 3, 124, 3) - .5) / .012) ** 2); c = mix(c, (.18, .07, .03), edge * .8); return u8(c), nor(f * .4 + st(.48, .52, N(5, 3, 124, 3)) * .9, 3.), orm(.42 + .3 * a)


def photo(name, tint=1.):
    """One of the map's own Poly Haven surfaces."""
    p = lambda k: np.asarray(Image.open(f'{MAP}/{name}_{k}.webp').convert('RGB')); d = p('diff'); a = p('arm').copy(); a[..., 0] = 255; return u8(d / 255. * np.asarray(tint)), p('nor_gl'), a


def font(name, size): return ImageFont.truetype(f'{FONTS}/{name}.woff', size)


def lettered(rows, size=(2048, 1024)):
    """Signs on one sheet. rows: list of (box, ground colour, [(text, font, height, colour, outline, y, arch)]). Boxes in pixels."""
    from fontTools.ttLib import TTFont
    W, H = size; im = Image.new('RGB', size, (60, 50, 40)); d = ImageDraw.Draw(im)
    for (x0, y0, x1, y1), ground, words in rows:
        d.rectangle([x0, y0, x1, y1], ground)
        for text, name, h, col, line, cy, arch in words:
            f = font(name, h); L = f.getlength(text); x = (x0 + x1) / 2 - L / 2; sc = min(1, (x1 - x0) * .94 / L)
            if sc < 1: f = font(name, int(h * sc)); L = f.getlength(text); x = (x0 + x1) / 2 - L / 2
            for ch in text:
                w = f.getlength(ch); u = (x + w / 2 - (x0 + x1) / 2) / ((x1 - x0) / 2); d.text((x + w / 2, y0 + (y1 - y0) * cy + arch * u * u), ch, col, f, 'mm', stroke_width=max(0, int(h * .05)) if line else 0, stroke_fill=line); x += w
    a = np.asarray(im, np.float32) / 255; g = [np.asarray(Image.fromarray(u8(q)).resize((S, S)).resize(size) if False else Image.fromarray(np.tile(u8(q), (int(np.ceil(H / S)), int(np.ceil(W / S))))[:H, :W]), np.float32) / 255 for q in (N(9, 5, 130, 4, .6), N(24, 1, 131, 3), grain(7)[0])]
    on = st(.735, .675, g[0] * .75 + g[2] * .25); a = a * (.92 + .2 * g[2])[..., None]; a = mix(a, (.25, .22, .16), st(.5, .8, g[1]) * .4); wood = mix((.15, .12, .10), (.38, .33, .27), g[2]); a = mix(wood, a, on)
    def n2(h, k): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-dx, dy, np.ones_like(h)], -1); return u8(n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5)
    return u8(a), n2(on * .7 + g[2] * .3, 3.), u8(np.stack([np.ones((H, W)), .55 + .3 * (1 - on), np.zeros((H, W))], -1))


if __name__ == '__main__':
    import sys; W = Image.new('RGB', (2000, 1200)); fs = [timber, paint, iron, functools.partial(iron, (.45, .24, .13), .8, 44), canvas, hessian, cloth, straw, gold, mirror, onion, wisps, netting]
    for i, f in enumerate(fs):
        c, n, o = f(); c = Image.fromarray(c); bg = Image.new('RGB', c.size, (20, 60, 90)); bg.paste(c, mask=c.split()[3] if c.mode == 'RGBA' else None); W.paste(bg.resize((400, 400)), (i % 5 * 400, i // 5 * 400)); W.paste(Image.fromarray(n).resize((130, 130)), (i % 5 * 400, i // 5 * 400)) if n is not None else 0
    W.save(sys.argv[1])
