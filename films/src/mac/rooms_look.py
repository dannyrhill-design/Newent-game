"""python rooms_look.py rooms.npz sheet.jpg pictures"""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import ConvexHull
D = np.load(sys.argv[1]); H, HO, C, K, PL, Q = (D[k] for k in ('H', 'HO', 'C', 'K', 'place', 'turn')); W, h = 960, 540; fs = [int(x) for x in sys.argv[3].split(',')]; S = Image.new('RGB', (W * 2, h * ((len(fs) + 1) // 2))); e = np.array([-20, -124, 92.]); at = np.array([3, 2, -26.]); w = (at - e) / np.linalg.norm(at - e); r = np.cross(w, [0, 0, 1]); r /= np.linalg.norm(r); up = np.cross(r, w); F = []; ow = []
for i in range(len(C)):
    p = H[HO[i]:HO[i + 1]]; u = ConvexHull(p, qhull_options='QJ'); s = u.simplices.copy(); g = np.cross(p[s[:, 1]] - p[s[:, 0]], p[s[:, 2]] - p[s[:, 0]]); m = (g * u.equations[:, :3]).sum(1) < 0; s[m] = s[m][:, ::-1]; F.append(s + HO[i]); ow.append(np.full(len(s), i))
F = np.concatenate(F); ow = np.concatenate(ow); pw = np.repeat(np.arange(len(C)), np.diff(HO)); hue = np.array([[1, .62, .35], [1, .55, .3], [.45, .7, 1], [1, .7, .45], [.55, 1, .6]])
for j, f in enumerate(fs):
    q = Q[f][pw].astype(float); u = q[:, 1:]; v = H + 2 * np.cross(u, np.cross(u, H) + q[:, :1] * H) + C[pw] + PL[f][pw]; z = (v - e) @ w; x = np.c_[W / 2 + (v - e) @ r / np.maximum(z, 1) * W * 25 / 36, h / 2 - (v - e) @ up / np.maximum(z, 1) * W * 25 / 36]; T = v[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9; ok = (((e - T[:, 0]) * n).sum(1) > 0) & (z[F].min(1) > 1); l = .25 + .75 * np.clip(n @ np.array([-.4, -.5, .76]), 0, 1); d = T[..., 2].mean(1); l *= np.exp(np.minimum(d, 0) / 110); red = 1 - np.exp(np.minimum(d, 0) / 60); co = hue[D['ROOM'][ow] % 5] * 170 * np.array([1, .9, .5, 1.3])[K[ow]][:, None]; im = Image.new('RGB', (W, h), (14, 8, 10)); dr = ImageDraw.Draw(im)
    for i in np.where(ok)[0][np.argsort(-z[F].mean(1)[ok])]: dr.polygon([tuple(x[k]) for k in F[i]], fill=tuple(np.clip(co[i] * l[i] + np.array([120, 20, 10]) * red[i], 0, 255).astype(int)))
    dr.text((8, 6), f'{f / 30:.2f} s', fill='white'); S.paste(im, (j % 2 * W, j // 2 * h))
S.save(sys.argv[2], quality=85)
