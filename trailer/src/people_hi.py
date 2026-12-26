"""The pub people and the fortune teller again, with pictures four times the area or more: same figures, same places in the picture.

    python people_hi.py <out folder>        needs people/work (people/get-data.sh)
"""
import importlib, os, re, sys, types
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '..', '..', 'people', 'src'); sys.path[:0] = [SRC, HERE]
def patched(name, *swaps):
    """The people's own module with lines changed, so that nothing in people/ has to."""
    t = open(f'{SRC}/{name}.py').read()
    for a, b in swaps: assert t.count(a) == 1, (name, a, t.count(a)); t = t.replace(a, b)
    m = types.ModuleType(name); m.__file__ = f'{SRC}/{name}.py'; sys.modules[name] = m; exec(compile(t, m.__file__, 'exec'), m.__dict__); return m
K = int(os.environ.get('K', 2))
# the picture is laid out at the old size and then painted K times as large
figure = patched('figure', ("            packit(lo); C = np.zeros(", f"            packit(lo); n, pad = n * {K}, pad * {K}\n            for i in isl: i['at'] = tuple(q * {K} for q in i['at'])\n            C = np.zeros("))
export = patched('export', ("def shrink(img, n): return ", "def shrink(img, n): return img if n else "), (".save(f, 'WEBP', quality=q, method=5, alpha_quality=80)", ".save(f, 'WEBP', quality=93 if name != 'normal' else 90, method=4, alpha_quality=95)"))
from PIL import Image; import numpy as np
half = lambda a, k: np.asarray(Image.fromarray(a).resize((a.shape[1] // k, a.shape[0] // k), Image.LANCZOS))
def lighten(f):
    """Roughness is soft anyway, and nothing needs the teller's folds at 8K."""
    f.maps['solid']['orm'] = half(f.maps['solid']['orm'], K)
    if K > 2: f.maps['solid']['nrm'] = half(f.maps['solid']['nrm'], K // 2)
def close(m):
    """Cloth seen from an arm's length: painted four times as large."""
    import common, paint, sharpen; net = sharpen.network(os.path.join(HERE, '..', 'work', 'hi', 'x4v3.pth')); plain = common.fab
    def fab(kind, *a, **k): d = plain(kind, *a, **k); d['col'] = sharpen.larger(net, d['col'], False); h = paint.weave(kind); d['nrm'] = paint.bump(np.tile(h, (2, 2)), 1.6); d['rough'] = np.asarray(Image.fromarray((d['rough'] * 255).astype(np.uint8)).resize((4096, 4096), Image.BICUBIC)) / 255.; return d
    m.fab = fab
def stars(f, name='shawl', seed=5):
    """Paints her shawl by where each spot lies in space, so that no star is pulled out of shape by the way the cloth was laid out."""
    from scipy.spatial import cKDTree; from scipy import ndimage as nd
    C = f.maps['solid']['col']; n = C.shape[0]; H = {}; r = np.random.default_rng(seed)
    for p in [p for p in f.pieces if p.name == name]:
        lo = np.floor(p.auv.reshape(-1, 2).min(0) * n).astype(int) - 8; hi = np.ceil(p.auv.reshape(-1, 2).max(0) * n).astype(int) + 8; w, h = hi - lo; pos = np.full((h, w, 3), np.nan, np.float32); nor = np.zeros((h, w, 3), np.float32); thin = np.zeros((h, w), bool); e1, e2 = p.auv[:, 1] - p.auv[:, 0], p.auv[:, 2] - p.auv[:, 0]; ratio = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / (np.linalg.norm(np.cross(p.v[p.f[:, 1]] - p.v[p.f[:, 0]], p.v[p.f[:, 2]] - p.v[p.f[:, 0]]), axis=1) + 1e-12); squeezed = ratio < .22 * np.median(ratio)  # a star there would be smeared
        for t, uv, sq in zip(p.f, p.auv, squeezed):
            a = uv * n - lo; q0 = np.floor(a.min(0)).astype(int); q1 = np.ceil(a.max(0)).astype(int) + 1; Y, X = np.mgrid[q0[1]:q1[1], q0[0]:q1[0]]; d = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
            if abs(d) < 1e-9: continue
            x, y = X + .5, Y + .5; w0 = ((a[1, 1] - a[2, 1]) * (x - a[2, 0]) + (a[2, 0] - a[1, 0]) * (y - a[2, 1])) / d; w1 = ((a[2, 1] - a[0, 1]) * (x - a[2, 0]) + (a[0, 0] - a[2, 0]) * (y - a[2, 1])) / d; w2 = 1 - w0 - w1; m = (w0 > -.03) & (w1 > -.03) & (w2 > -.03); W = np.stack([w0, w1, w2], -1)[m]; pos[Y[m], X[m]] = W @ p.v[t]; nor[Y[m], X[m]] = W @ p.n[t]; thin[Y[m], X[m]] |= sq
        ok = ~np.isnan(pos[..., 0]); P, N = pos[ok], nor[ok]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; S = []  # stars no nearer to each other than 5.5 cm
        for q in P[r.integers(0, len(P), 6000)]:
            if not S or min(np.linalg.norm(np.array(S) - q, axis=1)) > .055: S.append(q)
        S = np.array(S); d, i = cKDTree(S).query(P); v = P - S[i]; v -= (v * N).sum(1, keepdims=True) * N; e = np.cross(N, [0, 0, 1.]); e /= np.linalg.norm(e, axis=1, keepdims=True) + 1e-9; g = np.cross(N, e); turn = r.uniform(0, 1.5, len(S))[i]; size = r.choice([.0062, .009, .0145], len(S), p=[.4, .35, .25])[i]; th = np.arctan2((v * g).sum(1), (v * e).sum(1)) + turn; l = np.linalg.norm(v, axis=1); points = np.where(size > .012, 8, 5); edge = size * (.36 + .64 * np.abs(np.cos(th * points / 2)) ** 3.2); gold = np.clip((edge - l) / .0007, 0, 1) * ~nd.binary_dilation(thin, iterations=6)[ok]
        noise = np.asarray(Image.fromarray(r.random((h // 3 + 1, w // 3 + 1), np.float32)).resize((w, h), Image.BICUBIC))[ok]; cloud = np.asarray(Image.fromarray(r.random((h // 260 + 2, w // 260 + 2), np.float32)).resize((w, h), Image.BICUBIC))[ok]; k = (.72 + .28 * noise + .35 * (cloud - .5))[:, None]; c = np.array([62, 22, 100]) * k * (1 - gold[:, None]) + np.array([196, 144, 58]) * (.7 + .5 * noise[:, None]) * gold[:, None]
        out = np.zeros((h, w, 3), np.uint8); out[ok] = np.clip(c, 0, 255); j = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); near = nd.binary_dilation(ok, iterations=10); full = out[j[0], j[1]]; C[lo[1]:hi[1], lo[0]:hi[0]][near] = full[near]
def build(module, who, out):
    if module == 'fortune': close(importlib.import_module(module))
    fn = next(f for f in importlib.import_module(module).CAST if f.__name__ == who); f, D, pose, o = fn()
    f.finish(pose(o.get('at', 0.)), seat=o.get('seat'), relax=o.get('relax', ()))
    if module == 'fortune': stars(f)
    lighten(f); p = f'{out}/{f.name}.glb'; print(f.name, export.write(f, dict(loop=(D, pose)), p, extras=dict(spot=f.name, seconds=D)), flush=True)
if __name__ == '__main__':
    if len(sys.argv) == 4: build(sys.argv[2], sys.argv[3], sys.argv[1])
    else:
        from concurrent.futures import ThreadPoolExecutor; import subprocess; os.makedirs(sys.argv[1], exist_ok=True)
        jobs = [(m, w, 4 if m == 'fortune' else 2) for m in ('fortune', 'tavern', 'roadhouse', 'gastro') for w in re.findall(r'\w+', re.search(r'^CAST = \[(.*?)\]', open(f'{SRC}/{m}.py').read(), re.M | re.S)[1])]
        with ThreadPoolExecutor(3) as ex: list(ex.map(lambda j: subprocess.run([sys.executable, __file__, sys.argv[1], j[0], j[1]], env={**os.environ, 'K': str(j[2])}, stderr=subprocess.STDOUT), jobs))
