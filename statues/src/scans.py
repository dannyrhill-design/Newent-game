"""Michelangelo's David and the Venus de Milo, from full scans, at the size of the real statues.

    SCANS=... TEXTURES=... python scans.py david|venus
Scans: see ../README.md for where they come from.
"""
import sys, numpy as np, trimesh, kit

SPEC = dict(
    david=dict(file='david.stl', height=5.17, base=(1.98, 1.80, 1.15), tris=110000, reach=.20, foot=.02, moss=.55, lichen=.6, credit='David (Michelangelo), scan by Scan the World, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:David_(Michelangelo).stl. Thinned, set on a plinth and weathered for Newent in 3D. This model: CC BY-SA 4.0.'),
    venus=dict(file='venus.stl', height=2.04, base=(.86, .84, .95), tris=80000, reach=.09, foot=.02, moss=.6, lichen=.7, credit='Venus de Milo, scan by Scan the World, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Scan_the_World_-_Venus_de_Milo.stl. Thinned, set on a plinth and weathered for Newent in 3D. This model: CC BY-SA 4.0.'))

name = sys.argv[1]; test = '--test' in sys.argv; s = SPEC[name]; w, d, h = s['base']
m = trimesh.load(f"{kit.SCANS}/{s['file']}"); m.merge_vertices(); v = np.array(m.vertices); f = np.array(m.faces)
v *= s['height'] / np.ptp(v[:, 2]); v[:, 2] -= v[:, 2].min(); foot = v[v[:, 2] < s['height'] * .04]; v[:, :2] -= (foot[:, :2].min(0) + foot[:, :2].max(0)) / 2; print('foot', np.ptp(foot, 0).round(2), 'reach', v.min(0).round(2), v.max(0).round(2))
v[:, 2] += h - s['foot']
pv, pf = kit.plinth(w, d, h, .005 if name == 'venus' else .009, seed=3)
v, f = kit.join((v, f), (pv, pf)); H = h + s['height']; kit.fresh()
mat = kit.stone('marble', H, s['reach'], s['moss'], 1., s['lichen'], streaks=15. if name == 'david' else 26.)
lv = [('', s['tris'], 1024)] if test else [('', s['tris'], 2048), ('-far', s['tris'] // 10, 512)]
if '--far' in sys.argv: lv = lv[1:]
kit.finish(name, v, f, mat, lv, .012 * s['height'] / 2, s['credit'], dict(solid=dict(shape='box', size=[w, h, d]), height=round(H, 2)))
