"""A rough look at church-moves.npz with Workbench-like shading, numpy only: python church_look.py church.npz OUTFOLDER sheet.jpg"""
import sys, numpy as np
from PIL import Image, ImageDraw
D = np.load(sys.argv[1]); R = np.load(sys.argv[2] + '/church-moves.npz'); V, VO, F, FO, C, K = (D[k] for k in ('V', 'VO', 'F', 'FO', 'C', 'K')); P, Q = R['place'], R['turn']; ow = np.repeat(np.arange(len(C)), np.diff(VO)); fw = np.repeat(np.arange(len(C)), np.diff(FO)); T = F + VO[fw][:, None]; col = np.array([[200, 185, 160], [95, 100, 112], [120, 80, 50], [215, 205, 180], [205, 190, 160], [180, 165, 140]])[K[fw]]
pics = []
for f in [int(x) for x in (sys.argv[4].split(',') if len(sys.argv) > 4 else '0,4,10,20,35,50,70,90,119'.split(','))]:
    f = min(f, len(P) - 1); q = Q[f][ow]; v = V - C[ow]; u = q[:, 1:]; v = v + 2 * np.cross(u, np.cross(u, v) + q[:, :1] * v) + C[ow] + P[f][ow]
    im = Image.new('RGB', (640, 400), (34, 30, 40)); dr = ImageDraw.Draw(im); g = np.clip(f / 119, 0, 1); e = np.array([128, 164, 14.]) * (1 - g) + np.array([142, 182, 20.]) * g; at = np.array([80, 106, 20.]) * (1 - g) + np.array([70, 94, 24.]) * g
    w = (at - e) / np.linalg.norm(at - e); r = np.cross(w, [0, 0, 1]); r /= np.linalg.norm(r); up = np.cross(r, w); z = (v - e) @ w; x = np.c_[320 + (v - e) @ r / np.maximum(z, .1) * 640 * 24 / 36, 200 - (v - e) @ up / np.maximum(z, .1) * 640 * 24 / 36]
    t = v[T]; nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9; li = .35 + .65 * np.clip(nn @ np.array([.3, .7, .64]), 0, 1); zz = z[T].mean(1); ok = (z[T].min(1) > 1) & (((e - t[:, 0]) * nn).sum(1) > 0); 
    for i in np.where(ok)[0][np.argsort(-zz[ok])]: dr.polygon([tuple(p) for p in x[T[i]]], fill=tuple((col[i] * li[i]).astype(int)))
    dr.text((8, 6), f'{f / 30:.2f} s', fill='white'); pics.append(im)
n = len(pics); S = Image.new('RGB', (640 * 3, 400 * ((n + 2) // 3)))
for i, p in enumerate(pics): S.paste(p, (i % 3 * 640, i // 3 * 400))
S.save(sys.argv[3], quality=88)
