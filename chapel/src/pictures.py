"""The paintings inside St Mary's: the Sistine Chapel as van Gogh might have dreamt it. python pictures.py [vault|walls|sky|floor|daub ...] writes to map/public/tex/chapel."""
import os, sys
import numpy as np, cv2
from brush import blur, noise, whorls, paint
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.join(HERE, '..', 'work'); OUT = os.path.join(HERE, '..', '..', 'map', 'public', 'tex', 'chapel'); os.makedirs(OUT, exist_ok=True)
hexa = lambda s: np.array([[int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)] for c in s.split()], np.float32)
# from shadow to light, each a run of colours van Gogh kept on his palette, pushed further than he did
RUNS = [hexa(s) for s in ('0b1050 1f2fae 7a2bb8 ef3f7f ff9a2e ffe66b fffbe0', '07204f 0b5fae 12b3b0 7fe06a ffe23c ffd9a0 fffbe6', '1a0a4a 5a1fa8 d4279a ff6a3c ffb52b fff08a ffffff', '06264a 0a4f9e 1f8fe0 57d6e0 b8f0b0 fff27a fffdf0', '2a0b3a 8c1550 e2452c ff8f1f ffd02a fff39a fffef0')]
def met(i, box=None, w=None):
    a = cv2.cvtColor(cv2.imread(f'{WORK}/met/{i}.jpg'), cv2.COLOR_BGR2RGB); H, W = a.shape[:2]
    if box: x0, y0, x1, y1 = box; a = a[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
    if w: a = cv2.resize(a, (w, round(a.shape[0] * w / a.shape[1])), interpolation=cv2.INTER_AREA)
    return a.astype(np.float32) / 255
def fit(a, w, h, y=.5):
    """Fills w by h, cutting off what hangs over."""
    k = max(w / a.shape[1], h / a.shape[0]); a = cv2.resize(a, (max(w, round(a.shape[1] * k)), max(h, round(a.shape[0] * k))), interpolation=cv2.INTER_AREA); x0, y0 = (a.shape[1] - w) // 2, int((a.shape[0] - h) * y); return a[y0:y0 + h, x0:x0 + w].copy()
def run(t, which):
    """tone 0 to 1 -> colour; `which` (0 to 5, any shape) drifts from one run of colours to the next."""
    R = np.stack([np.stack([np.interp(np.linspace(0, 1, 256), np.linspace(0, 1, len(r)), r[:, c]) for c in range(3)], 1) for r in RUNS]).astype(np.float32); i = np.clip(t * 255, 0, 255).astype(int); k = which % len(RUNS); a = k.astype(int) % len(RUNS); f = k - np.floor(k); f = (f * f * (3 - 2 * f))[..., None]; return R[a, i] * (1 - f) + R[(a + 1) % len(RUNS), i] * f
def engraved(a, seed, grain=2.2, first=0., night=False):
    """Colours an engraving: its light and shade become runs of colour that change across it, with drawn outlines in dark blue."""
    g = a @ np.array([.3, .59, .11], np.float32); t = blur(g, grain); lo, hi = np.percentile(t, (3, 97)); t = np.clip((t - lo) / (hi - lo), 0, 1); t = .05 + .84 * (.55 * t + .45 * t * t * (3 - 2 * t)); h, w = t.shape; c = run(t, first + 3.2 * noise(h, w, 3, seed, 2) + .6 * t); e = np.clip((blur(g, grain * 2.6) - blur(g, grain * .9)) * 7 - .12, 0, 1)[..., None]; c = c * (1 - .8 * e) + np.array([.03, .03, .22], np.float32) * .8 * e
    if night: q = blur(g, 3); busy = blur((np.abs(g - q) + np.abs(q - blur(g, 14))) , 7); k = np.clip((.045 - busy) / .02, 0, 1) * np.clip((blur(g, 5) - np.percentile(g, 60)) / .06, 0, 1); k = blur(k, 5)[..., None]; c = c * (1 - k) + starry(h, w, seed, 9, stars=4)[0] * k # bare paper turns into sky
    return c
def hotter(a, turn=0., sat=1.5):
    """A real van Gogh with its colours turned up."""
    q = cv2.cvtColor(np.clip(a, 0, 1).astype(np.float32), cv2.COLOR_RGB2HSV); q[..., 0] = (q[..., 0] + turn) % 360; q[..., 1] = np.clip(q[..., 1] * sat + .08, 0, 1); q[..., 2] = np.clip(q[..., 2] * 1.12 + .02, 0, 1); return cv2.cvtColor(q, cv2.COLOR_HSV2RGB)
def drift(turns, w=2048): return np.interp(np.linspace(0, len(turns) - 1, w), range(len(turns)), turns).astype(np.float32)[None]
def starry(h, w, seed, n, wrap=False, size=.16, stars=9, hue=0., at=None):
    vx, vy, band, eddies = whorls(h, w, seed, n, wrap, size, at); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); r = np.random.default_rng(seed + 1)
    t = noise(h, w, 5, seed + 2, 4); ripple = np.zeros((h, w), np.float32); W = lambda d, L: (d + L / 2) % L - L / 2 if wrap else d
    for x, y, s, sg in eddies: dx, dy = W(X - x, w), W(Y - y, h); d = np.hypot(dx, dy); ripple += np.exp(-(d / s) ** 2 * 1.2) * (.5 + .5 * np.cos(d / s * 11 - sg * np.arctan2(dy, dx) * 2))
    v = np.clip(.10 + .30 * t + .62 * ripple, 0, 1); c = run(v * .9, hue + 5.05 + 1.25 * noise(h, w, 3, seed + 3, 1) ** 1.6 + .5 * ripple); pts = [(r.random() * w, r.random() * h, r.uniform(.022, .05) * w) for _ in range(stars)]
    for i, (x, y, s) in enumerate(pts):
        d = np.hypot(W(X - x, w), W(Y - y, h)) / s; k = (np.exp(-d * d * 1.2) + .45 * np.exp(-((d - 1.35) / .28) ** 2) + .25 * np.exp(-((d - 2.1) / .3) ** 2))[..., None]; gold = np.array([[1, .86, .25], [1, .62, .2], [.95, 1, .6], [1, .5, .62]][i % 4], np.float32); c = c * (1 - np.clip(k, 0, 1)) + gold * np.clip(k, 0, 1); c = np.where(d[..., None] < .32, 1., c); a = np.clip(1.6 - d * .55, 0, 1); dx, dy = W(X - x, w), W(Y - y, h); q = np.hypot(dx, dy) + 1e-3; vx = vx * (1 - a) - dy / q * a; vy = vy * (1 - a) + dx / q * a
    return c.astype(np.float32), (vx, vy, band)
def rail(c, x0, y0, x1, y1, k):
    """Painted stonework round a scene, in gold with blue shadow."""
    for d, col in ((k, (.10, .06, .38)), (k * .8, (1, .70, .14)), (k * .45, (1, .93, .52)), (k * .2, (.93, .30, .42))): cv2.rectangle(c, (int(x0 - d), int(y0 - d)), (int(x1 + d), int(y1 + d)), tuple(map(float, col)), max(2, int(k * .22)), cv2.LINE_AA)
def drapery(h, w, seed):
    x = np.linspace(0, 1, w, dtype=np.float32)[None]; y = np.linspace(0, 1, h, dtype=np.float32)[:, None]; swag = 14; p = (x * swag) % 1; f = .5 + .5 * np.sin((y * 1.2 + 3.2 * (p - .5) ** 2) * 21 + np.sin(x * 40)); t = np.clip(.18 + .68 * f * (.55 + .45 * np.sin(np.pi * p)), 0, 1); return run(t + 0 * y, 2 + .5 * np.sin(x * 9) + 0 * y + 1.6 * (x * 2 % 1))
def save(name, a, q): p = f'{OUT}/{name}.webp'; cv2.imwrite(p, cv2.cvtColor(a, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, q]); print(name, a.shape, os.path.getsize(p) // 1000, 'kB', flush=True)
MEET = (.459, .487) # where in creation.png
BAYS = [(338971, 0.), (367703, 1.4), (367697, 2.7), (367699, 3.6), (367701, .8), (367837, 4.3)]
def vault():
    """As seen looking up and facing north: west is left and the north wall is at the bottom."""
    W, H = 2048, 2432; c, flow = starry(H, W, 5, 26, size=.12, stars=14); fx, fy, fb = [f.copy() for f in flow]; bw, bh = 664, 856; gap = (W - 3 * bw) // 4
    for i, (n, first) in enumerate(BAYS):
        a = engraved(fit(met(n, (.03, .02, .97, .90)), bw, bh, 0), n, 1.6, first, True); x = gap + (i % 3) * (bw + gap)
        if i < 3: y = H - bh - 6
        else: a = a[::-1, ::-1]; y = 6
        c[y:y + bh, x:x + bw] = a; rail(c, x, y, x + bw, y + bh, 11)
    y0, y1 = bh + 26, H - bh - 26; h = y1 - y0; s, g = starry(h, W, 21, 14, size=.10, stars=0, at=[(960, 215, 150, 1), (300, 170, 190, -1), (1790, 150, 170, 1), (640, 120, 110, 1), (110, 480, 130, 1), (1930, 520, 150, -1), (1120, 560, 150, -1)])
    p = cv2.imread(f'{WORK}/creation.png', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; p = cv2.cvtColor(p, cv2.COLOR_BGRA2RGBA); k = h * 1.07 / p.shape[0]; p = cv2.resize(p, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); pH = p.shape[0]; p = p[int(h * .02):][:h]; x = 0; p = p[:, (p.shape[1] - W) // 2:][:, :W]; al = p[..., 3:]; rgb = np.clip(p[..., :3], 0, 1); L = rgb @ np.array([.3, .59, .11], np.float32); hue = hotter(rgb, 0, 1.25); warm = run(np.clip(L * 1.12 - .06, 0, 1), np.full(L.shape, 4.1, np.float32)); skin = (np.abs(rgb[..., 0] - rgb[..., 2]) > .1) & (rgb[..., 1] > .28) & (rgb[..., 0] > rgb[..., 1]); m = blur(skin.astype(np.float32), 1.5)[..., None]; hue = hue * (1 - .45 * m) + warm * .45 * m; e = blur(al[..., 0], 2.2); edge = np.clip(1 - np.abs(e - .5) * 2.6, 0, 1)[..., None]; e2 = np.clip(np.abs(blur(L, 3) - blur(L, 1)) * 14 - .15, 0, 1)[..., None] * al
    v = s[:, x:x + p.shape[1]]; v[:] = v * (1 - al) + hue * al; v[:] = v * (1 - .85 * np.maximum(edge, e2)) + np.array([.04, .04, .30], np.float32) * .85 * np.maximum(edge, e2)
    Y, X = np.mgrid[0:h, 0:W].astype(np.float32); u, v0 = MEET[0] * p.shape[1] + x, MEET[1] * pH - h * .02 # the light where the fingers meet
    d = np.hypot(X - u, Y - v0); glow = (.75 * np.exp(-(d / 46) ** 2) + .30 * (.5 + .5 * np.cos(d / 11)) * np.exp(-(d / 130) ** 2))[..., None]; full = np.zeros((h, W, 1), np.float32); full[:, x:x + p.shape[1]] = al; glow = glow * (1 - .85 * full); s = s * (1 - glow) + np.array([1, .95, .55], np.float32) * glow
    c[y0:y1] = s; fx[y0:y1], fy[y0:y1], fb[y0:y1] = g; rail(c, 4, y0, W - 5, y1, 13); save('vault', paint(c, (fx, fy, fb), 1, (24, 13, 7, 4, 2.6), detail=1.25), 80)
def walls():
    """One sheet, from the top: the west wall, the north, the south, the east. All as seen from inside; see SHEET in map/src/build/chapel.js."""
    W = 2048; hw, hs = 972, 676; H = 2 * hw + 2 * hs; c, flow = starry(H, W, 9, 40, size=.09, stars=16, hue=.6); side = 548
    y = 0; c[y:y + hw, side + 14:W - side - 14] = engraved(fit(met(364386, (.03, .02, .97, .98)), W - 2 * side - 28, hw), 3, 2., 0.); rail(c, side + 14, y - 40, W - side - 14, y + hw + 40, 12)
    for n, x, first in ((364384, 0, 1.2), (364385, W - side, 3.1)): a = met(n, (0, .02, 1, .84)); c[y + 40:y + 440, x:x + side] = engraved(fit(a, side, 400), n, 1.8, first, True); rail(c, x - 30, y + 40, x + side + (30 if x else 0), y + 440, 9)
    a = fit(met(364073, (.06, .05, .94, .95)), side, hw - 470, .4); c[y + 470:y + hw, :side] = engraved(a, 8, 1.8, 2.2, True); c[y + 470:y + hw, W - side:] = engraved(a[:, ::-1], 9, 1.8, .4, True)
    y = hw; a = fit(met(436535, (.02, .03, .98, .97)), W // 2, 540); c[y:y + 540] = hotter(np.hstack([a, a[:, ::-1]]), drift([-14, 0, 38, 60]), 1.75); c[y + 540:y + hs] = drapery(hs - 540, W, 1)
    y += hs; b = fit(met(437980, (.02, .02, .98, .98)), W // 4, 540, .12); c[y:y + 540] = hotter(np.hstack([b, b[:, ::-1], b, b[:, ::-1]]), drift([0, -30, 10, 58, 20]), 1.8); c[y + 540:y + hs] = drapery(hs - 540, W, 2)
    y += hs; a = engraved(fit(met(364070, (.04, .05, .96, .86)), 1180, 520, .4), 12, 1.8, 3.4, True); c[y + 30:y + 550, 434:1614] = a; rail(c, 434, y + 30, 1614, y + 550, 11)
    f, i = fit(met(436524, (.03, .04, .97, .96)), 400, 420), fit(met(436528, (.03, .03, .97, .97)), 400, 420)
    for x, q, t in ((14, f, 0), (1634, i, 0)): c[y + 60:y + 480, x:x + 400] = hotter(q, t, 1.7); rail(c, x, y + 60, x + 400, y + 480, 9)
    save('walls', paint(c, flow, 2, (22, 12, 7, 4, 2.6), detail=1.2), 78)
def sky(): c, f = starry(1024, 1024, 33, 14, True, .17, 8, .2); save('sky', paint(c, f, 3, (20, 11, 6), wrap=True), 80)
def floor():
    """Marble rounds like the chapel's own floor, the strips winding from one to the next."""
    n = 1024; Y, X = np.mgrid[0:n, 0:n].astype(np.float32); c = np.zeros((n, n, 3), np.float32); W = lambda d: (d + n / 2) % n - n / 2; t = np.full((n, n), .5, np.float32); hue = np.full((n, n), 1., np.float32); vx, vy = np.ones((n, n), np.float32), np.zeros((n, n), np.float32); best = np.full((n, n), 9., np.float32)
    for i, (x, y, s) in enumerate([(256, 256, 236), (768, 768, 236), (768, 256, 170), (256, 768, 170), (512, 512, 96), (0, 0, 96), (0, 512, 96), (512, 0, 96)]):
        dx, dy = W(X - x), W(Y - y); d = np.hypot(dx, dy) / s; m = d < best; m &= d < 1.08; a = np.arctan2(dy, dx); ring = np.floor(d * 6); chk = ((a / np.pi * (4 + ring * 3) + d * 5) % 1 > .5) ^ (ring % 2 == 0); t[m] = np.where(chk, .82, .24)[m] * np.where((d * 6 % 1) < .16, .55, 1)[m]; hue[m] = (i * .9 + ring * .5)[m] if np.ndim(ring) else hue[m]; q = np.hypot(dx, dy) + 1e-3; vx[m], vy[m] = (-dy / q)[m], (dx / q)[m]; best[m] = d[m]
    out = best > 1.08; u = np.sin((X + Y) / n * 2 * np.pi * 8) * np.sin((X - Y) / n * 2 * np.pi * 8); t[out] = np.where(u > 0, .7, .3)[out]; hue[out] = 4.2; save('floor', paint(run(t, hue), (vx, vy, t), 4, (16, 9, 5), wrap=True), 78)
def daub():
    """Plain strokes in grey, for everything that keeps a colour of its own."""
    _, f = starry(512, 512, 44, 7, True, .2, 0); t = .60 + .34 * noise(512, 512, 5, 6, 3); save('daub', paint(np.repeat(t[..., None], 3, 2).astype(np.float32), f, 5, (16, 9), wrap=True, jitter=.09), 76)
if __name__ == '__main__':
    for n in sys.argv[1:] or ['vault', 'walls', 'sky', 'floor', 'daub']: globals()[n]()
