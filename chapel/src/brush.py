"""Paints over a picture with curved, loaded brush strokes that follow its forms, and swirl where it has none."""
import numpy as np, cv2
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s) if s > 0 else a
def noise(h, w, cells, seed, octaves=3, wrap=False):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1.
    for o in range(octaves):
        n = cells * 2 ** o; m = max(2, round(n * h / w)); g = r.random((m, n)).astype(np.float32); g = np.pad(g, 2, mode='wrap'); X, Y = np.meshgrid((np.arange(w) + .5) * n / w + 1.5, (np.arange(h) + .5) * m / h + 1.5)
        out += amp * cv2.remap(g, X.astype(np.float32), Y.astype(np.float32), cv2.INTER_CUBIC); amp *= .5
    lo, hi = np.percentile(out, (1, 99)); return np.clip((out - lo) / (hi - lo), 0, 1)
def whorls(h, w, seed, n, wrap=False, size=.16, at=None):
    """A sky of eddies. Returns the way the paint runs (unit x, y), how far round each eddy a point is, and the eddies."""
    r = np.random.default_rng(seed); S = size * w; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); c = [(r.random() * w, r.random() * h, S * r.uniform(.5, 1.25), r.choice([-1, 1])) for _ in range(n)] if at is None else at
    keep = []
    for q in c: # none on top of another
        if all(np.hypot(*[min(abs(d), L - abs(d)) if wrap else d for d, L in ((q[0] - k[0], w), (q[1] - k[1], h))]) > .85 * (q[2] + k[2]) for k in keep): keep.append(q)
    vx = np.full((h, w), .55, np.float32) if not wrap else .5 + 0 * X; vy = .5 * np.sin(X / w * 2 * np.pi * 2 + 1.5 * np.sin(Y / h * 2 * np.pi)); band = np.zeros((h, w), np.float32)
    for x, y, s, sg in keep:
        dx, dy = X - x, Y - y
        if wrap: dx, dy = (dx + w / 2) % w - w / 2, (dy + h / 2) % h - h / 2
        d = np.hypot(dx, dy) + 1e-3; k = np.exp(-(d / s) ** 2 * 1.1) * 3.2; vx += -dy / d * sg * k + dx / d * k * -.28; vy += dx / d * sg * k + dy / d * k * -.28; band += np.exp(-(d / s) ** 2) * (1 + 0 * d)
    L = np.hypot(vx, vy) + 1e-6; return vx / L, vy / L, band, keep
def forms(tone, s):
    """Which way the lines of a picture run, and how sure that is."""
    t = blur(tone, s * .4); gx, gy = cv2.Sobel(t, cv2.CV_32F, 1, 0), cv2.Sobel(t, cv2.CV_32F, 0, 1); a, b, c = blur(gx * gx, s), blur(gx * gy, s), blur(gy * gy, s); th = .5 * np.arctan2(2 * b, a - c) + np.pi / 2; e = np.sqrt((a - c) ** 2 + 4 * b * b); sure = e / (a + c + 1e-5) * np.clip(np.sqrt(a + c) / .02, 0, 1); return np.cos(th), np.sin(th), sure
def paint(img, flow, seed=0, sizes=(26, 14, 8, 5), long=5.5, wrap=False, jitter=.05, detail=1.):
    """img: RGB 0 to 1. flow: (vx, vy, sure) of the swirls. Coarse strokes everywhere, then finer ones where the picture still differs."""
    h, w = img.shape[:2]; r = np.random.default_rng(seed); P = max(sizes) * 6 if wrap else 0
    if P: pad = lambda a: cv2.copyMakeBorder(a, P, P, P, P, cv2.BORDER_WRAP); img = pad(img.astype(np.float32)); flow = tuple(pad(np.ascontiguousarray(f, np.float32)) for f in flow)
    H, W = img.shape[:2]; tone = img @ np.array([.3, .59, .11], np.float32); out = np.clip(blur(img, 8) * 235, 0, 255).astype(np.uint8).copy(); sx, sy = flow[0], flow[1]
    for li, bw in enumerate(sizes):
        ref = blur(img, bw * .45); fx, fy, sure = forms(tone, bw * 1.1 + 2); dot = np.sign(fx * sx + fy * sy + 1e-9); k = np.clip(sure * 1.5 - .25, 0, 1); vx, vy = sx * (1 - k) + fx * dot * k, sy * (1 - k) + fy * dot * k; L = np.hypot(vx, vy) + 1e-6; vx, vy = vx / L, vy / L
        step = bw * (1.05 if li == 0 else 1.0); gy, gx = np.mgrid[step / 2:H:step, step / 2:W:step * 1.8]; p = np.stack([gx.ravel(), gy.ravel()], 1) + r.uniform(-.7, .7, (gx.size, 2)) * step; p = np.clip(p, 0, [W - 1, H - 1])
        if li:
            err = blur(np.abs(ref - out.astype(np.float32) / 255).sum(2), bw * .7); e = err[p[:, 1].astype(int), p[:, 0].astype(int)]; p = p[(e > .16 / detail) | (r.random(len(p)) < (.35 if li == 1 else .12))]
        r.shuffle(p); n = 7; q = np.zeros((len(p), 2 * n + 1, 2), np.float32); ln = bw * long * r.uniform(.6, 1.2, len(p)); q[:, n] = p; ang = r.normal(0, .10, len(p)); ca, sa = np.cos(ang), np.sin(ang)
        for sg in (1, -1):
            c = p.copy()
            for i in range(1, n + 1):
                ix, iy = np.clip(c[:, 0], 0, W - 1).astype(int), np.clip(c[:, 1], 0, H - 1).astype(int); a, b = vx[iy, ix], vy[iy, ix]; c = c + sg * np.stack([a * ca - b * sa, a * sa + b * ca], 1) * (ln / (2 * n))[:, None]; q[:, n + sg * i] = c
        ix, iy = p[:, 0].astype(int), p[:, 1].astype(int); col = ref[iy, ix]; J = r.normal(0, jitter, (len(p), 1)) + r.normal(0, jitter * .7, (len(p), 3)); col = np.clip(col + J, 0, 1)
        t = np.gradient(q, axis=1); t /= np.linalg.norm(t, axis=2, keepdims=True) + 1e-6; nn = np.stack([-t[..., 1], t[..., 0]], -1); hairs = max(3, int(bw / 2.4)); off = np.linspace(-.42, .42, hairs) * bw; body = np.round(q * 16).astype(np.int32); sh = r.normal(0, .075, (len(p), hairs)); sh[:, 0] -= .10; sh[:, -1] += .09
        lines = [np.round((q + nn * o) * 16).astype(np.int32) for o in off]; th = max(1, int(round(bw / hairs * 1.15)))
        for i in range(len(p)):
            c = col[i]; cv2.polylines(out, [body[i]], False, tuple(float(x) for x in c * 238), max(1, int(bw * .8)), cv2.LINE_AA, 4)
            for j in range(hairs): cv2.polylines(out, [lines[j][i, (j * 5 + i) % 3:2 * n + 1 - (j * 3 + i) % 3]], False, tuple(float(x) for x in np.clip(c * (1 + sh[i, j] * 1.6) + sh[i, j] * .35, 0, 1) * 255), th, cv2.LINE_AA, 4)
    return out[P:H - P, P:W - P] if P else out
