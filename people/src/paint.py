"""Pictures: fabrics, skin, strands of hair. Images are uint8 arrays, v up is handled by the caller (row 0 is v=1)."""
import os, functools
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import mh, body
TEX = os.path.join(mh.DATA, 'textures')
def load(n, size=None, mode='RGB'):
    im = Image.open(os.path.join(TEX, n)); im = im.convert(mode if im.mode != 'P' or mode != 'RGB' else 'RGBA').convert(mode); return np.asarray(im.resize((size, size), Image.LANCZOS) if size and im.size[0] != size else im)
def noise(n, cells, seed=0, octaves=4, stretch=(1, 1)):
    r = np.random.default_rng(seed); out = np.zeros((n, n), np.float32); a, t = 1., 0
    for o in range(octaves):
        cy, cx = max(2, int(cells * 2 ** o * stretch[0])), max(2, int(cells * 2 ** o * stretch[1])); 
        if max(cx, cy) > n: break
        out += a * np.asarray(Image.fromarray(np.pad(r.random((cy, cx), np.float32), ((0, 1), (0, 1)), 'wrap')).resize((n, n), Image.BICUBIC)); t += a; a *= .55
    return out / t
def bump(h, k=2.):
    """Height picture to normal map (green up)."""
    gx, gy = np.roll(h, -1, 1) - np.roll(h, 1, 1), np.roll(h, -1, 0) - np.roll(h, 1, 0); x, y = -gx * k, gy * k; l = 1 / np.sqrt(x * x + y * y + 1); return (np.stack([x * l, y * l, l], -1) * 127.5 + 127.5).astype(np.uint8)
def join_n(a, b):
    A, B = a[..., :3].astype(np.float32) / 127.5 - 1, b[..., :3].astype(np.float32) / 127.5 - 1; n = np.stack([A[..., 0] + B[..., 0], A[..., 1] + B[..., 1], A[..., 2] * B[..., 2]], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6; return (n * 127.5 + 127.5).astype(np.uint8)
def lum(c): return (c[..., :3].astype(np.float32) @ np.array([.3, .59, .11], np.float32)) / 255
def col(c):
    """'#aabbcc' to 0..1 sRGB."""
    return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255 if isinstance(c, str) else np.asarray(c, np.float32)
@functools.lru_cache(None)
def weave(kind, n=2048):
    """Tileable-ish cloth as a height field 0..1, and how much its shade varies."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); T = 2 * np.pi
    if kind == 'linen': h = .5 + .2 * np.sin(x * T / 8) * np.sign(np.sin(y * T / 16)) + .2 * np.sin(y * T / 8) + .5 * (noise(n, 256, 1, 1, (4, .12)) - .5) + .5 * (noise(n, 256, 2, 1, (.12, 4)) - .5)
    elif kind == 'wool': h = noise(n, 200, 3, 3) * .8 + .2 * noise(n, 30, 4, 2) + .12 * np.sin((x + y) * T / 14)
    elif kind == 'twill': h = .5 + .22 * np.sin((x + y) * T / 9) + .4 * (noise(n, 256, 5, 1) - .5)
    elif kind == 'leather':
        p = np.random.default_rng(6).random((9000, 2)) * n; from scipy.spatial import cKDTree; m = n // 2; d, _ = cKDTree(p).query(np.stack([x[:m * 2:2, ::2], y[::2, ::2]], -1).reshape(-1, 2), k=2); e = np.clip((d[:, 1] - d[:, 0]) / 6, 0, 1).reshape(m, m).astype(np.float32); h = np.asarray(Image.fromarray(e).resize((n, n), Image.BICUBIC)) * .5 + noise(n, 12, 7, 5) * .5
    elif kind == 'velvet': h = noise(n, 300, 8, 2) * .5 + noise(n, 14, 9, 4) * .5
    elif kind == 'knit': h = .5 + .3 * np.cos(x * T / 20) + .22 * np.sin(y * T / 14 + 1.4 * np.cos(x * T / 20))
    elif kind == 'cord': h = .5 + .42 * np.cos(x * T / 13) + .15 * (noise(n, 200, 11, 1) - .5)
    elif kind == 'satin': h = .5 + .1 * (noise(n, 60, 12, 3, (.2, 3)) - .5)
    else: h = .5 + .3 * (noise(n, 256, 13, 2) - .5)
    return h.astype(np.float32)
def pattern(kind, c, n=2048):
    c = [col(q) for q in c]; y, x = np.mgrid[0:n, 0:n].astype(np.float32); out = np.empty((n, n, 3), np.float32); out[:] = c[0]
    def mixin(m, k): out[:] = out * (1 - m[..., None]) + c[k] * m[..., None]
    if kind == 'plaid':
        s = n / 14
        for k, (w, o) in enumerate([(.42, 0), (.1, .5), (.05, .72)][:len(c) - 1], 1):
            for q in (x, y): mixin(((q / s + o) % 1 < w).astype(np.float32) * .55, k)
    if kind == 'stripe': mixin(((x / (n / 60)) % 1 < .35).astype(np.float32), 1)
    if kind == 'pin': mixin(((x / (n / 70)) % 1 < .07).astype(np.float32) * .6, 1)
    if kind == 'dots': s = n / 46; mixin((((x / s + .5 * (np.floor(y / s) % 2)) % 1 - .5) ** 2 + ((y / s) % 1 - .5) ** 2 < .05).astype(np.float32), 1)
    if kind == 'sprig': # smaller flowers, closer together, for cloth seen from further off
        r = np.random.default_rng(6)
        for i in range(1000): px, py, R, k = r.integers(20, n - 20), r.integers(20, n - 20), r.uniform(9, 17), 1 + i % (len(c) - 1); Y, X = y[py - 18:py + 18, px - 18:px + 18] - py, x[py - 18:py + 18, px - 18:px + 18] - px; m = np.hypot(X, Y) < R * (.66 + .34 * np.abs(np.cos(np.arctan2(Y, X) * 2.5 + i))); out[py - 18:py + 18, px - 18:px + 18][m] = c[k]
    if kind == 'spots': s = n / 26; mixin((((x / s + .5 * (np.floor(y / s) % 2)) % 1 - .5) ** 2 + ((y / s) % 1 - .5) ** 2 < .085).astype(np.float32), 1) # big polka dots
    if kind == 'sequins': # each little disc catches the light its own way
        s = n / 150; r = np.random.default_rng(9); g = r.random((152, 152)) ** 3; iy, ix = np.floor(y / s).astype(int), np.floor(x / s + .5 * (np.floor(y / s) % 2)).astype(int); d = ((x / s + .5 * (iy % 2)) % 1 - .5) ** 2 + ((y / s) % 1 - .5) ** 2; out[:] = out * ((.35 + 1.1 * g[iy, ix]) * np.clip(1.25 - d * 2.4, .3, 1))[..., None]; mixin((g[iy, ix] > .8).astype(np.float32) * .6, 1)
    if kind == 'paisley': # curled drops, outlined and ringed with dots
        r = np.random.default_rng(12)
        for i in range(300): px, py, R, t0, k = r.integers(60, n - 60), r.integers(60, n - 60), r.uniform(22, 40), r.uniform(0, 6.28), 1 + i % (len(c) - 1); Y, X = y[py - 58:py + 58, px - 58:px + 58] - py, x[py - 58:py + 58, px - 58:px + 58] - px; u, v = X * np.cos(t0) + Y * np.sin(t0), -X * np.sin(t0) + Y * np.cos(t0); u2 = u + v * np.abs(v) / R * .5; q = np.hypot(u2 / (1 - np.clip(v / R, -1, .95) * .75), v) / (R * .8); o = out[py - 58:py + 58, px - 58:px + 58]; o[(q < 1)] = c[k]; o[(q < .78)] = c[0]; o[(q < .55)] = c[1 + (i + 1) % (len(c) - 1)]; o[(q > 1.1) & (q < 1.25) & (np.cos(np.arctan2(v, u2) * 14) > .2)] = c[k]
    if kind == 'floral':
        r = np.random.default_rng(5)
        for i in range(520):
            px, py, R, k = r.integers(0, n), r.integers(0, n), r.uniform(14, 34), 1 + i % (len(c) - 1); a, b = max(0, py - 50), max(0, px - 50); Y, X = y[a:py + 50, b:px + 50] - py, x[a:py + 50, b:px + 50] - px; t = np.arctan2(Y, X) + r.uniform(0, 6); m = np.hypot(X, Y) < R * (.62 + .38 * np.abs(np.cos(t * 2.5))); out[a:py + 50, b:px + 50][m] = c[k] * r.uniform(.8, 1.1)
    return out
WORN = 1. # how uneven all cloth is; the crowd's summer clothes are newer
def fabric(kind, c, n=1024, pat=None, wear=.35, seed=0, dirt=0., tile=1):
    """Colour, normal, roughness for a piece of cloth that fills the square."""
    wear = wear * WORN
    h = weave(kind)[:n, :n]; base = pattern(pat, c if isinstance(c, (list, tuple)) else [c])[:n, :n] if pat else np.broadcast_to(col(c if isinstance(c, str) else c[0]), (n, n, 3)); w = noise(n, 5, seed + 20, 5)
    k = (1 + (h - .5) * .7) * (1 + (w - .5) * wear * 1.6); out = base * k[..., None]
    if dirt: m = np.clip((noise(n, 4, seed + 30, 6) - .45) * 4, 0, 1) * dirt; out = out * (1 - m[..., None]) + np.array([.16, .12, .08]) * m[..., None]
    rough = {'leather': .55, 'satin': .38, 'velvet': .8}.get(kind, .88); return (np.clip(out, 0, 1) * 255).astype(np.uint8), bump(h, 1.6 if kind != 'satin' else .5), np.clip(rough + (.5 - h) * .25, .2, 1)
def recolor(img, nrm, regions, avg=None, keep=.9, seed=0):
    """Give an existing garment new cloth. regions: list of (mask function(u, v from the top), kind, colour(s), pattern, plain) painted in order; the garment's own folds and seams stay unless plain."""
    n = 2048 if img.shape[0] >= 2048 else 1024; img = np.asarray(Image.fromarray(img).resize((n, n), Image.LANCZOS)); L = lum(img); out = img.astype(np.float32) / 255; N = np.asarray(Image.fromarray(nrm).resize((n, n), Image.LANCZOS)) if nrm is not None else np.broadcast_to(np.array([128, 128, 255], np.uint8), (n, n, 3)); v, u = (np.mgrid[0:n, 0:n] + .5) / n; R = np.full((n, n), .85, np.float32); D = N.copy()
    for m, kind, c, pat, plain in regions:
        M = m(u, v) if m else np.ones((n, n), bool); M = np.broadcast_to(M, (n, n)); a = np.median(L[M]); 
        lo = nd.gaussian_filter(L, n / 40); shade = np.clip(L / np.maximum(lo, .04), .55, 1.35) if plain != 'raw' else np.clip(L / max(a, .03), .3, 1.6)
        if plain is True: shade = np.ones_like(L)
        fc, fn, fr = fabric(kind, c, n, pat, seed=seed); f = fc.astype(np.float32) / 255 * (1 + (shade - 1) * keep)[..., None]; w = nd.gaussian_filter(M.astype(np.float32), 1)[..., None]; out = out * (1 - w) + f * w; j = join_n(N, fn); D = np.where(M[..., None], j, D); R = np.where(M, fr, R)
    return (np.clip(out, 0, 1) * 255).astype(np.uint8), D, R
# --- skin: where on the body each pixel of the skin picture is
@functools.lru_cache(None)
def skin_map(n=1024):
    pos = np.full((n, n, 3), np.nan, np.float32); P = body.P0
    keep = body.FACES.max(1) < 13380
    for f, t in zip(body.FACES[keep], body.FUV[keep]):
        for tri in ((0, 1, 2), (0, 2, 3)):
            a = body.UV[t[list(tri)]] * [n, -n] + [0, n]; q = P[f[list(tri)]]; lo, hi = np.floor(a.min(0)).astype(int) - 1, np.ceil(a.max(0)).astype(int) + 1; lo = np.maximum(lo, 0); hi = np.minimum(hi, n); 
            if (hi <= lo).any(): continue
            Y, X = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]] + .5; d = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
            if abs(d) < 1e-9: continue
            w0 = ((a[1, 1] - a[2, 1]) * (X - a[2, 0]) + (a[2, 0] - a[1, 0]) * (Y - a[2, 1])) / d; w1 = ((a[2, 1] - a[0, 1]) * (X - a[2, 0]) + (a[0, 0] - a[2, 0]) * (Y - a[2, 1])) / d; w2 = 1 - w0 - w1; m = (w0 > -.02) & (w1 > -.02) & (w2 > -.02); pos[lo[1]:hi[1], lo[0]:hi[0]][m] = (w0[..., None] * q[0] + w1[..., None] * q[1] + w2[..., None] * q[2])[m]
    bad = np.isnan(pos[..., 0]); i = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); return pos[i[0], i[1]]
def up(m, n): return np.asarray(Image.fromarray(m.astype(np.float32)).resize((n, n), Image.BILINEAR))
def near(c, r, soft=.5, sym=True, sq=(1, 1, 1)):
    """Soft spot on the body round a point of the base mesh, 0..1, at 1024."""
    p = skin_map(); q = p.copy(); 
    if sym: q[..., 0] = np.abs(q[..., 0])
    d = np.sqrt((((q - np.asarray(c, np.float32)) * np.asarray(sq, np.float32)) ** 2).sum(-1)); return np.clip((r - d) / (r * soft), 0, 1)
def skin(src, tint=None, layers=(), pores=1., seed=0, blotch=.1, tone=1., wrinkle=1.):
    """layers: (mask 1024, colour, strength). tint: recolours the whole skin, keeping its light and dark."""
    n = 2048; im = load(src, n).astype(np.float32) / 255; L = im @ np.array([.3, .59, .11], np.float32); det = L - nd.gaussian_filter(L, 14)
    if tint is not None:
        t = col(tint); m = np.median(L[900:1500, 1500:2000]); k = np.clip(L / m, .15, 1.45)[..., None]; hue = im / np.maximum(L[..., None], .02); hue = 1 + (hue / np.median(hue[900:1500, 1500:2000], axis=(0, 1)) - 1) * .35; im = np.clip(t * k * hue, 0, 1)
    im = im * tone; b = noise(n, 9, seed + 40, 6) - .5; im = im * (1 + b[..., None] * blotch * np.array([.6, 1.3, 1.2], np.float32))
    for m, c, a in layers: w = (up(m, n) * a)[..., None]; im = im * (1 - w) + col(c) * w * (.6 + .4 * np.clip(L / .6, 0, 1.5))[..., None]
    h = det * 5 * wrinkle + (noise(n, 300, seed + 41, 2) - .5) * .5 * pores + (noise(n, 90, seed + 42, 2, (1, 1)) - .5) * .35 * pores
    r = np.clip(.56 + (noise(n, 40, seed + 43, 3) - .5) * .25 - det * .6, .3, .9); z = up(near((0, 7.35, 1.5), .75, .8, sq=(1.1, .7, 1)), n); r = r - z * .1 # the nose and forehead shine a little
    return (np.clip(im, 0, 1) * 255).astype(np.uint8), bump(h, 1.5), r
@functools.lru_cache(None)
def mail(c='#8b867e', n=512, k=8):
    """Rows of interlinked rings."""
    v, u = np.mgrid[0:n, 0:n] * k / n; h = np.zeros((n, n), np.float32)
    for row in range(2):
        x, y = (u + .5 * row) % 1 - .5, (v + .5 * row) % 1 - .5; r = np.hypot(x, y * (1.15 if row else .95)); h = np.maximum(h, np.clip(1 - np.abs(r - .4) / .13, 0, 1) ** .5 * (.75 + .25 * (y > 0) + .1 * row))
    return dict(col=(np.clip(col(c) * (.34 + .8 * h)[..., None], 0, 1) * 255).astype(np.uint8), nrm=bump(h, 3.), rough=.75 - .35 * h, metal=.75)
def strands(n=512, variants=4, wave=0., thin=1., seed=0):
    """A sheet of hair locks, root at the top. Light grey, to be tinted."""
    r = np.random.default_rng(seed); A = np.zeros((n, n), np.float32); C = np.full((n, n), .6, np.float32); w = n // variants; ys = np.arange(n)
    for k in range(variants):
        for i in range(int(46 * thin)):
            x0 = k * w + w * r.beta(2.2, 2.2); L = int(n * (1 - r.random() ** 2.2 * .75)); amp, f, p = r.uniform(.5, 1.5) * wave * w * .16, r.uniform(1.6, 2.4), r.uniform(0, .8) + k; t = ys[:L] / n; t0 = r.uniform(0, .16); tip = np.minimum(1 - t * n / L, (t - t0) * 6).clip(0); conv = k * w + w / 2; x = x0 + (conv - x0) * t * .55 * r.random() + amp * np.sin(p + t * f * 6.28) * t ** .4; wd = r.uniform(1.4, 3.4) * np.minimum(1, tip * 3) * n / 512; g = r.uniform(.42, 1.)
            for o in range(-4, 5):
                xi = np.clip((x + o).astype(int), k * w + 1, (k + 1) * w - 2); a = np.clip(wd - np.abs(xi - x), 0, 1); q = a > .3; A[ys[:L][q], xi[q]] = np.maximum(A[ys[:L][q], xi[q]], a[q]); C[ys[:L][q], xi[q]] = g * (1 - .25 * np.abs(o) / 3) * (.72 + .28 * t[q])
    i = nd.distance_transform_edt(A < .05, return_distances=False, return_indices=True); C = C[i[0], i[1]]
    return np.dstack([np.repeat((np.clip(C, 0, 1) * 255).astype(np.uint8)[..., None], 3, 2), (A * 255).astype(np.uint8)])
def dye(img, c, gain=1.25, tip=None, soft=1.):
    """Tint a grey or coloured hair picture; tip: a second colour toward the bottom."""
    L = lum(img); m = img[..., 3] > 60; L = L / max(.05, np.percentile(L[m], 60)); L = np.clip(L ** soft, .12, 1.9)[..., None]; k = col(c); k = np.broadcast_to(k, img.shape[:2] + (3,))
    if tip is not None: t = np.linspace(0, 1, img.shape[0])[:, None, None]; t = np.clip((t - .35) / .4, 0, 1); k = k * (1 - t) + col(tip) * t
    return np.dstack([(np.clip(k * L * gain * .8 + .04 * (L - 1).clip(0), 0, 1) * 255).astype(np.uint8), img[..., 3]])
