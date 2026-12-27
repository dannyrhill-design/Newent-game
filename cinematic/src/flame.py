"""Real, solved fire for Unreal: burning gas on a grid (Navier and Stokes, buoyancy, swelling, soot that cools), filmed from four sides.

    python flame.py torch|bonfire OUTFOLDER [cells-across pictures]
OUT/<kind>_<side>_####.png: straight light on black, 16 bit, value = sqrt(light / PEAK), to be added to the picture; it goes round for ever
(the last LAP pictures melt into the first). Four sides of one solve are four different torches. Needs numpy and scipy."""
import os, struct, sys, time, zlib
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy import fft, ndimage as nd
FPS, LAP, PEAK = 30, 20, 40.
KINDS = dict(torch=dict(size=(.44, 1.0), r=.055, base=.10, burn=4.2, lift=9., cool=2.4, swell=2.2, curl=.4, wind=.5, sub=4, warm=30), bonfire=dict(size=(5., 10.), r=1.15, base=.7, burn=.95, lift=15., cool=.9, swell=1.6, curl=.5, wind=.6, sub=4, warm=70))
P = ThreadPoolExecutor(os.cpu_count())
class Gas:
    def __init__(s, k, n):
        s.k = k; W, H = k['size']; s.h = W / n; s.n = (n, n, int(round(H / s.h / 8)) * 8); s.u = [np.zeros(s.n, np.float32) for _ in range(3)]; s.Y = np.zeros(s.n, np.float32); s.T = np.zeros(s.n, np.float32); s.g = np.random.default_rng(3); s.X = [q.astype(np.float32) for q in np.meshgrid(*[np.arange(m) for m in s.n], indexing='ij', sparse=True)]; s.t = 0.
        K = [fft.fftfreq(m).astype(np.float32) for m in s.n[:2]] + [fft.rfftfreq(s.n[2]).astype(np.float32)]; s.K = np.meshgrid(*K, indexing='ij', sparse=True); s.K2 = sum((2 * np.sin(np.pi * q)) ** 2 for q in s.K); s.K2[0, 0, 0] = 1; x, y = s.X[0] - (n - 1) / 2, s.X[1] - (n - 1) / 2; s.x, s.y, s.z = x * s.h, y * s.h, s.X[2] * s.h; b = np.clip(np.minimum(np.minimum(s.X[0], n - 1 - s.X[0]), np.minimum(s.X[1], n - 1 - s.X[1])) / (n * .08), 0, 1); s.edge = (b * np.clip((s.n[2] - 1 - s.X[2]) / (s.n[2] * .07), 0, 1)).astype(np.float32); s.ph = s.g.random((14, 5)).astype(np.float32)
    def back(s, f, p, o=1): return nd.map_coordinates(f, p, order=o, mode='nearest', prefilter=False)
    def carry(s, f, p, q, sharp=True):
        a = s.back(f, p)
        if not sharp: return a
        b = s.back(a, q); c = a + .5 * (f - b); lo, hi = nd.minimum_filter(f, 3), nd.maximum_filter(f, 3); i = [np.rint(e).astype(np.int32).clip(0, m - 1) for e, m in zip(p, s.n)]; i = tuple(i); return np.clip(c, lo[i], hi[i])
    def source(s):
        """The burning head: a rough ball of rag that breathes in patches."""
        k = s.k; r = k['r']; z0 = k['base']; w = 0
        for a, b, c, d, e in s.ph: w = w + np.sin(6.283 * (a + s.t * (1.5 + 5 * d)) + (s.x * (b - .5) + s.y * (c - .5) + (s.z - z0) * (e - .5)) * 9 / r)
        d = np.sqrt(s.x ** 2 + s.y ** 2 + ((s.z - z0) / 1.15) ** 2) / r; return np.clip((1.12 + .075 * w - d) * 6, 0, 1).astype(np.float32)
    def step(s, dt):
        k, h = s.k, s.h; S = s.source(); s.Y = np.maximum(s.Y, S); s.T = np.maximum(s.T, S * .75); hot = np.clip(1 - s.Y, 0, 1) * (s.Y > .02)
        s.T += dt * 9 * hot * (1 - s.T); u = s.u; w = [np.gradient(u[2], axis=1) - np.gradient(u[1], axis=2), np.gradient(u[0], axis=2) - np.gradient(u[2], axis=0), np.gradient(u[1], axis=0) - np.gradient(u[0], axis=1)]; m = np.sqrt(sum(q * q for q in w)); G = np.gradient(m); L = np.sqrt(sum(q * q for q in G)) + 1e-5; N = [q / L for q in G]; e = k['curl'] * dt / h * np.minimum(s.T * 3, 1); u[0] += e * h * (N[1] * w[2] - N[2] * w[1]) * 12; u[1] += e * h * (N[2] * w[0] - N[0] * w[2]) * 12; u[2] += e * h * (N[0] * w[1] - N[1] * w[0]) * 12
        gx, gy = [k['wind'] * (np.sin(s.t * a + b) + .6 * np.sin(s.t * c + d)) for a, b, c, d in ((2.1, 0, 5.3, 1), (1.7, 2, 4.4, 3))]; u[0] += dt * 3 * (gx - u[0]) * (1 - s.edge * .9); u[1] += dt * 3 * (gy - u[1]) * (1 - s.edge * .9); u[2] += dt * k['lift'] * s.T; u[2] *= s.edge ** .15
        F = list(P.map(lambda q: fft.rfftn(q, workers=1), u)); D = fft.rfftn((k['swell'] * s.T * hot).astype(np.float32) * h, workers=-1); q = [1j * np.sin(2 * np.pi * a) for a in s.K]; d = (sum(a * b for a, b in zip(q, F)) - D) / np.maximum(sum(abs(a) ** 2 for a in q), 1e-4); d[0, 0, 0] = 0; s.u = u = list(P.map(lambda a: fft.irfftn(F[a] + q[a] * d, s.n, workers=1).astype(np.float32), range(3)))
        c = dt / h; p = [x - c * v for x, v in zip(s.X, u)]; mid = list(P.map(lambda v: s.back(v, p), u)); p = [x - c * .5 * (v + m) for x, v, m in zip(s.X, u, mid)]; b = [x + c * .5 * (v + m) for x, v, m in zip(s.X, u, mid)]; r = list(P.map(lambda f: s.carry(f, p, b), [*u, s.Y, s.T])); s.u = [q * s.edge ** .05 for q in r[:3]]; s.Y = np.maximum(r[3] - dt * k['burn'] * (1.15 - .5 * r[3]), 0) * s.edge; s.T = np.maximum(r[4] - dt * k['cool'] * (.25 + r[4] ** 2 * 2.) * np.where(r[3] < .3, 1.8, .5), 0) * s.edge; s.t += dt
    def light(s, side):
        """What the eye gets: soot glowing by its heat, seen through itself."""
        Y, T = (np.swapaxes(q, 0, 1)[::-1] if side % 2 else q for q in (s.Y, s.T)); 
        if side > 1: Y, T = Y[::-1, ::-1], T[::-1, ::-1]
        soot = np.clip(Y / .22, 0, 1) ** 1.6 * np.clip((1.04 - Y) / .6, .12, 1); H = 1150 + 800 * np.clip(Y / .75, 0, 1) ** .55 * np.clip(T + .25, 0, 1.05); a = soot * s.h / s.k['r'] * .42; through = np.exp(-np.cumsum(a, 1) + a); g = through * (1 - np.exp(-a)); out = []
        for lam, bal in ((.61, 1.), (.55, 1.), (.465, 1.)): out.append((g * bal * (np.exp(-14388 / lam / H) / np.exp(-14388 / lam / 1900)) * {.61: 1., .55: .43, .465: .085}[lam]).sum(1))
        return np.stack(out, -1).transpose(1, 0, 2)[::-1] * PEAK * .62
def png(p, a): h, w = a.shape[:2]; b = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d)); open(p, 'wb').write(b'\x89PNG\r\n\x1a\n' + b(b'IHDR', struct.pack('>IIBBBBB', w, h, 16, 2, 0, 0, 0)) + b(b'IDAT', zlib.compress(b''.join(b'\0' + r.tobytes() for r in a), 6)) + b(b'IEND', b''))
def solve(kind, out, n, count):
    k = KINDS[kind]; G = Gas(k, n); os.makedirs(out, exist_ok=True); R = {i: [] for i in range(4)}; t0 = time.time()
    for f in range(k['warm'] + count + LAP):
        for _ in range(k['sub']): G.step(1 / FPS / k['sub'])
        if f >= k['warm']: [R[i].append(G.light(i).astype(np.float32)) for i in range(4)]
        if f % 10 == 0: print('picture', f, round(time.time() - t0), 's, speed', round(float(max(abs(q).max() for q in G.u)), 2), 'light', round(float(G.light(0).max()), 1), flush=True)
    for i, r in R.items():
        for f in range(count):
            a = r[f]
            if f < LAP: w = (f + .5) / LAP; a = a * w + r[count + f] * (1 - w)
            png(f'{out}/{kind}_{i}_{f + 1:04d}.png', (np.sqrt(np.clip(a / PEAK, 0, 1)) * 65535).astype('>u2'))
if __name__ == '__main__': A = sys.argv[1:]; solve(A[0], A[1], int(A[2]) if len(A) > 2 else 112, int(A[3]) if len(A) > 3 else 96); print('done')
