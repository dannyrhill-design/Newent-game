"""Draws the old document of "How to play": the parchment (three pictures: top edge, a middle that repeats, bottom edge) and the
engravings, which are pictures of the game itself cut into lines as an engraver would. Also packs its two old typefaces.

Needs numpy, scipy, pillow, opencv-python-headless, fonttools, brotli. Sources: the project's picture folder and the npm packages
@fontsource/im-fell-english and @fontsource/unifrakturcook (both SIL OFL 1.1).
Usage: draw_howto.py <picture folder> <folder with the two .woff2 files>   writes public/howto"""
import base64, io, json, os, sys
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, gaussian_filter1d as blur1, distance_transform_edt as far
from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = f'{HERE}/public/howto'
INK = (44, 24, 12)
rng = np.random.default_rng(4)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---- the parchment
W, H, CAP = 1000, 1500, 170   # width, length of the piece that repeats, height of the top and bottom pieces


def noise(h, w, size, seed):
    """Soft blotches about `size` across that join up with themselves top and bottom (and side to side), from -1 to 1."""
    x = np.random.default_rng(seed).normal(size=(h, w)); f = np.fft.fftfreq(h)[:, None] ** 2 + np.fft.fftfreq(w)[None] ** 2
    y = np.fft.ifft2(np.fft.fft2(x) * np.exp(-f * (size * 2.2) ** 2)).real; return np.clip(y / y.std() / 2.4, -1, 1)


def skin():
    big, mid, small, tiny = (noise(H, W, s, i) for i, s in enumerate((230, 70, 18, 3))); tone = .09 * big + .06 * mid + .03 * small + .018 * tiny
    fibre = noise(H, W, 1.2, 9); fibre = blur1(fibre, 9, axis=1, mode='wrap'); tone += .022 * fibre / fibre.std() / 2.4
    vein = np.abs(noise(H, W, 46, 21)); tone -= .035 * (1 - smooth(0, .035, vein)) * smooth(-.2, .6, noise(H, W, 120, 22))   # faint creases
    rgb = np.array([222, 196, 148]) * (1 + tone[..., None] * np.array([.95, 1.15, 1.55]))
    stain = smooth(.35, .95, noise(H, W, 130, 31))[..., None]; rgb = rgb * (1 - stain * np.array([.09, .16, .27]))
    ring = noise(H, W, 130, 31); edge = np.exp(-((ring - .42) / .022) ** 2)[..., None]; rgb *= 1 - edge * np.array([.05, .08, .12])   # where old damp dried
    spots = smooth(.93, 1, noise(H, W, 5, 41))[..., None]; return rgb * (1 - spots * np.array([.2, .3, .4]))


def wander(n, amounts, seed):
    y = np.zeros(n)
    for i, (size, much) in enumerate(amounts): z = np.random.default_rng(seed + i).normal(size=n); f = np.fft.fftfreq(n); z = np.fft.ifft(np.fft.fft(z) * np.exp(-(f * size * 2.2) ** 2)).real; y += z / z.std() * much
    return y


def finish(rgb, gone):
    """`gone`: how many pixels inside the torn edge each point is; below nought there is no parchment."""
    g = gone[..., None]; d = np.exp(-np.clip(g, 0, None) / 46); rgb = rgb * (1 - d * np.array([.42, .56, .68])); burnt = np.exp(-np.clip(g, 0, None) / 6); rgb = rgb * (1 - .72 * burnt)
    alpha = np.clip(gone + .5, 0, 1); return np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)


def parchment():
    rgb = skin(); rough = ((90, 5), (22, 3), (5, 1.4)); left = 20 + wander(H, rough, 50); right = 20 + wander(H, rough, 60); x = np.arange(W)[None]
    def sides(rows): return np.minimum(x - left[rows][:, None], W - 1 - x - right[rows][:, None])
    mid = np.arange(H); top = np.arange(-CAP, 0) % H; bottom = np.arange(CAP)
    def torn(gap): return far(gap > 0) - far(gap <= 0)
    edge = 26 + wander(W, ((120, 7), (30, 4), (6, 1.6)), 70); y = np.arange(CAP)[:, None]
    put('top', finish(rgb[top], np.minimum(sides(top), y - edge)), 82); put('middle', finish(rgb, sides(mid)), 80); put('bottom', finish(rgb[bottom], np.minimum(sides(bottom), CAP - 1 - y - np.roll(edge[:, ::-1] if edge.ndim > 1 else edge[::-1], 90))), 82)


def put(name, rgba, q):
    Image.fromarray(rgba).save(f'{OUT}/{name}.webp', quality=q, alpha_quality=q, method=6); print(name, rgba.shape, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')


# ---- the engravings
def engrave(name, img, light=1.0, gamma=1.0, mask=None, fade=.12, clip=3.0, width=560, pitch=5.2):
    """Light to dark becomes the thickness of the lines, which bend with the shape; dark parts get a second set across the first."""
    h = round(img.shape[0] * width / img.shape[1]); k = 2; big = cv2.resize(img, (width * k, h * k), interpolation=cv2.INTER_CUBIC); g = cv2.cvtColor(big, cv2.COLOR_BGR2GRAY)
    g = cv2.createCLAHE(clip, (6, 6)).apply(g).astype(np.float32) / 255; g = np.clip(g + .9 * (g - blur(g, 3 * k)), 0, 1); g = np.clip(g ** gamma * light, 0, 1); dark = 1 - g
    if mask is not None: dark = dark * blur(cv2.resize(mask.astype(np.float32), (width * k, h * k)), 1.5 * k)
    yy, xx = np.mgrid[0:h * k, 0:width * k].astype(np.float32); form = blur(g, 7 * k) * 5.5; p = pitch * k
    def lines(angle, bend): u = xx * np.sin(angle) + yy * np.cos(angle); return np.abs(((u / p + form * bend) % 1) - .5) * 2   # 0 in the middle of a line, 1 between two
    edge = np.minimum(np.minimum(xx, width * k - xx) / (width * k), np.minimum(yy, h * k - yy) / (h * k)); soft = smooth(0, fade, edge + .035 * np.interp(blur(rng.normal(size=g.shape), 14 * k) * 90, [-1, 1], [-1, 1])) if fade else 1
    dark = dark * soft; one = dark * 1.12 - .1 - lines(.42, 1); two = (dark - .56) * 2.1 - lines(-.75, -.8); three = (dark - .82) * 3.4 - lines(1.5, .5)
    ink = np.clip(np.maximum(np.maximum(one, two), three) * p / 2.2, 0, 1); a = cv2.resize(ink.astype(np.float32), (width, h), interpolation=cv2.INTER_AREA)
    a = a * np.clip(.86 + .5 * blur(rng.normal(size=a.shape), 2), .55, 1); put(name, np.dstack([np.full((h, width, 3), INK, np.float32), a * 235]).astype(np.uint8), 60)


def coin(n=640):
    """A gold coin with an onion on it, as a lit relief."""
    yy, xx = (np.mgrid[0:n, 0:n] - n / 2) / (n / 2); r = np.hypot(xx, yy); z = np.zeros((n, n)); rim = np.exp(-((r - .86) / .045) ** 2) * .055; a = np.arctan2(yy, xx); beads = np.exp(-((r - .76) / .016) ** 2) * np.clip(np.cos(a * 60), 0, 1) * .03
    y = yy + .02; body = np.where((y > -.32) & (y < .52), np.sqrt(np.clip(1 - ((y - .12) / .42) ** 2, 0, 1)), 0) * .5; neck = .06 + .12 * np.exp(-((y + .28) / .1) ** 2) + .1 * smooth(-.3, -.62, y); half = np.maximum(body, np.where((y > -.62) & (y < .1), neck, 0)); dome = np.sqrt(np.clip(1 - (xx / np.maximum(half, 1e-3)) ** 2, 0, 1)) * (half > 0)
    z = rim + beads + .13 * dome * np.clip(half * 2.2, .3, 1) + .012 * np.cos(np.arcsin(np.clip(xx / np.maximum(half, 1e-3), -1, 1)) * 11) * (half > 0); roots = np.exp(-((np.abs(xx) - .05 * (1 + np.clip(y - .5, 0, 1) * 4)) / .012) ** 2) * ((y > .5) & (y < .62)) * .03; z = blur(z + roots, 2)
    gy, gx = np.gradient(z * n / 2); light = (.62 - gx * .62 - gy * .75) / np.sqrt(1 + gx ** 2 + gy ** 2); return cv2.cvtColor((np.clip(light, 0, 1) * 255).astype(np.uint8), cv2.COLOR_GRAY2BGR), r < .93


def engravings(P):
    read = lambda f: cv2.imread(f); b = read(f'{P}/beast/pictures/beast-v2-face.jpg')[180:1130, 130:1150]; flat = cv2.GaussianBlur(b, (0, 0), 2.5).astype(int); m = np.zeros((b.shape[0] + 2, b.shape[1] + 2), np.uint8)
    behind = ((flat[..., 0] - flat[..., 2] > 9) & (flat.max(2) < 52) & (blur(np.abs(cv2.Laplacian(cv2.cvtColor(b, cv2.COLOR_BGR2GRAY), cv2.CV_32F)), 4) < 1.6)).astype(np.uint8); n, parts = cv2.connectedComponents(behind); at = [parts[4, 4], parts[4, -5], parts[300, 4], parts[300, -5]]
    body = cv2.erode((~np.isin(parts, [i for i in at if i])).astype(np.uint8), np.ones((7, 7))); engrave('beast', b, gamma=1.5, light=1.45, mask=body, fade=.08, clip=1.6, width=620)
    v = read(f'{P}/puzzle-rooms/lobbies-and-maze.jpg'); v = v[660:1076, 280:680]; engrave('vase', v, gamma=.75, light=1.05, fade=.14)
    c = read(f'{HERE}/public/finds/statue-3.webp'); engrave('cat', c[120:520, 90:400], gamma=.55, light=1.1, fade=.16)
    co, disc = coin(); engrave('coin', co, gamma=.8, light=1.15, mask=disc, fade=0, clip=1.5, width=440)
    f = read(f'{HERE}/public/portrait/faces.webp'); n = f.shape[1] / 11; s = f[:, round(n * 10):]; engrave('skull', s, gamma=.8, light=1.1, fade=.12, clip=2, width=460)
    gl = read(f'{P}/market-house/pictures/snow-globe-opening.png')[:, 560:]; yy, xx = np.mgrid[0:gl.shape[0], 0:gl.shape[1]]; r = np.hypot(xx - 510, yy - 446); stand = (yy > 560) & (np.abs(xx - 512) < 442 - 5e-3 * np.clip(700 - yy, 0, 200) ** 2)
    lit = np.clip(gl * 1.5 + 78, 0, 255) * (1 - .8 * np.exp(-((r - 412) / 5) ** 2) * (yy < 640))[..., None]; lit += (110 * np.clip(1 - r / 330, 0, 1) * (yy < 560))[..., None]; engrave('globe', np.clip(lit, 0, 255).astype(np.uint8), gamma=.95, light=1.1, mask=(r < 417) | stand, fade=.03, clip=1.5)


def types(folder):
    text = ''.join(l['text'] for l in json.load(open(f'{HERE}/src/howto.json'))); out = {}
    for name, file in dict(body='im-fell-english-latin-400-normal.woff2', slant='im-fell-english-latin-400-italic.woff2', black='unifrakturcook-latin-700-normal.woff2').items():
        o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga']; f = TTFont(f'{folder}/{file}'); s = subset.Subsetter(o); s.populate(text=text + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:;!?’‘“”-– 0123456789'); s.subset(f); f.flavor = 'woff2'; b = io.BytesIO(); f.save(b); out[name] = base64.b64encode(b.getvalue()).decode()
    json.dump(out, open(f'{OUT}/type.json', 'w')); print('type', os.path.getsize(f'{OUT}/type.json') // 1024, 'KB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); parchment(); engravings(sys.argv[1]); types(sys.argv[2])
