"""python tunnel_look.py tunnel.npz sheet.jpg pictures"""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import ConvexHull
D = np.load(sys.argv[1]); H, HO, C, K, PL, Q, E = (D[k] for k in ('H', 'HO', 'C', 'K', 'place', 'turn', 'eye')); W, h = 640, 268; fs = [int(x) for x in sys.argv[3].split(',')]; S = Image.new('RGB', (W * 3, h * ((len(fs) + 2) // 3))); HU = {}
for j, f in enumerate(fs):
    e = E[f] + [.2, 0, 0]; im = Image.new('RGB', (W, h), (60, 12, 8)); dr = ImageDraw.Draw(im); T = []; B = []
    for i in np.where((C[:, 1] + PL[f, :, 1] > e[1] - 45) & (C[:, 1] + PL[f, :, 1] < e[1] + .5))[0]:
        p = H[HO[i]:HO[i + 1]]
        if i not in HU: u = ConvexHull(p, qhull_options='QJ'); s = u.simplices.copy(); g = np.cross(p[s[:, 1]] - p[s[:, 0]], p[s[:, 2]] - p[s[:, 0]]); m = (g * u.equations[:, :3]).sum(1) < 0; s[m] = s[m][:, ::-1]; HU[i] = s
        q = Q[f, i].astype(float); u = q[1:]; v = p + 2 * np.cross(u, np.cross(u, p) + q[0] * p) + C[i] + PL[f, i]; T.append(v[HU[i]]); B.append(np.full(len(HU[i]), K[i]))
    T = np.concatenate(T); B = np.concatenate(B); z = e[1] - T[..., 1]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9; ok = (z.min(1) > .25) & (((e - T[:, 0]) * n).sum(1) > 0); x = W / 2 - (T[..., 0] - e[0]) / np.maximum(z, .1) * W * .5; y = h / 2 - (T[..., 2] - e[2] - .05 * z) / np.maximum(z, .1) * W * .5; l = .2 + .8 * np.clip(n @ np.array([.3, .8, .5]), 0, 1); zz = z.mean(1); l = l * np.exp(-zz / 22) ; red = 1 - np.exp(-zz / 14); co = np.array([[185, 175, 165], [170, 160, 150], [150, 145, 140], [120, 105, 95]])[B]
    for i in np.where(ok)[0][np.argsort(-zz[ok])]: dr.polygon([(x[i, k], y[i, k]) for k in range(3)], fill=tuple(np.clip(co[i] * l[i] + np.array([150, 35, 20]) * red[i] * (.3 + .7 * abs(n[i, 1])), 0, 255).astype(int)))
    dr.text((6, 4), f'{f / 30:.2f} s', fill='white'); S.paste(im, (j % 3 * W, j // 3 * h))
S.save(sys.argv[2], quality=88)
