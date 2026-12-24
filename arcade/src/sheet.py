"""Turns drawn frames into arcade sprites: small, few colours, a dark outline, packed on one sheet."""
import json, glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
BIG = 4 # frames are drawn this many times too large
def small(path, big=BIG, punch=1.12, bright=1.14):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255; h, w = [q // big for q in a.shape[:2]]; a = a[:h * big, :w * big]; q = a[..., 3:]; b = lambda x: x.reshape(h, big, w, big, -1).mean((1, 3)); al = b(q)[..., 0]; c = b(a[..., :3] * q) / np.maximum(al[..., None], 1e-4)
    c = c * bright; g = c.mean(-1, keepdims=True); c = np.clip(g + (c - g) * 1.25, 0, 1); c = np.clip((c - .42) * punch + .44, 0, 1); return c, al > .42
def outline(c, m, dark=(.05, .03, .07)):
    """A dark line all round, one dot wide."""
    e = nd.binary_dilation(m) & ~m; out = np.zeros(c.shape[:2] + (4,), np.float32); out[m, :3] = c[m]; out[m, 3] = 1; i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); near = c[i[0], i[1]]; out[e, :3] = near[e] * .18 + np.array(dark) * .7; out[e, 3] = 1; return out
def few(frames, n=48):
    """The same few colours for every frame."""
    px = np.concatenate([f[f[..., 3] > 0][:, :3] for f in frames]); px = px[np.random.default_rng(0).choice(len(px), min(len(px), 160000), replace=False)]; s = int(np.ceil(len(px) ** .5)); im = np.zeros((s * s, 3), np.uint8); im[:len(px)] = (px * 255).astype(np.uint8); im[len(px):] = im[0]; pal = Image.fromarray(im.reshape(s, s, 3)).quantize(n, Image.Quantize.MEDIANCUT, kmeans=3); out = []
    for f in frames: q = np.asarray(Image.fromarray((f[..., :3] * 255).astype(np.uint8)).quantize(palette=pal, dither=0).convert('RGB')); out.append(np.dstack([q, (f[..., 3] * 255).astype(np.uint8)]))
    return out
def pack(sprites, path, width=1024):
    """sprites: [(name, picture, (x, y) of the foot point)]. Writes path.webp and returns where everything is: name -> [x, y, w, h, foot x, foot y]."""
    items = []
    for name, im, (ox, oy) in sprites:
        ys, xs = np.where(im[..., 3] > 0)
        if not len(ys): raise ValueError('empty ' + name)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; items.append((name, im[y0:y1, x0:x1], ox - x0, oy - y0))
    x = y = row = 0; at = {}; place = []
    for name, im, ox, oy in sorted(items, key=lambda q: -q[1].shape[0]):
        h, w = im.shape[:2]
        if x + w + 1 > width: x, y, row = 0, y + row + 1, 0
        place.append((im, x, y)); at[name] = [int(q) for q in (x, y, w, h, round(ox), round(oy))]; x += w + 1; row = max(row, h)
    S = np.zeros((y + row, width, 4), np.uint8)
    for im, x, y in place: S[y:y + im.shape[0], x:x + im.shape[1]] = im
    Image.fromarray(S).save(path + '.webp', lossless=True, quality=100, method=6, exact=False); return at

HERE = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(HERE, '..', 'work')
def frames(job, keep=None, colours=48, bright=1.14):
    """The finished frames of one job: [(name, picture, foot point)]."""
    j = json.load(open(f'{W}/jobs/{job}.json')); ix = [i for i, n in enumerate(j['names']) if keep is None or n.rstrip('0123456789') in keep]; fs = few([outline(*small(f'{W}/frames/{job}/{i:03}.png', bright=bright)) for i in ix], colours); px = j['px'] / BIG; return [(j['names'][i], f, (j['w'] * px / 2, (j['h'] - j['foot']) * px)) for i, f in zip(ix, fs)]
def book(name, people, width=2048):
    """One sheet for a game, and where to find everything on it. people: {short name: (job, moves to keep or None, brightness)}."""
    from multiprocessing import Pool
    with Pool(4) as p: got = p.starmap(frames, [(j, k, 48, b) for j, k, b in people.values()])
    at = pack([(f'{who}/{n}', im, o) for who, fr in zip(people, got) for n, im, o in fr], f'{OUT}/{name}', width); out = {}
    for who, fr in zip(people, got):
        for n, _, _ in fr: base = n.rstrip('0123456789'); base, i = (n[:-1], n[-1]) if n[-1].isdigit() else (n, 0); out.setdefault(who, {}).setdefault(base, []).append(at[f'{who}/{n}'])
    open(f'{OUT}/{name}.js', 'w').write('// made by arcade/src/sheet.py: [x, y, width, height, foot x, foot y] of every frame\nexport default ' + json.dumps(out, separators=(',', ':')) + ';\n'); print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB', Image.open(f'{OUT}/{name}.webp').size)
OUT = os.path.join(HERE, '..', '..', 'map', 'src', 'arcade', 'art')
if __name__ == '__main__':
    foe = {'idle', 'walk', 'punch', 'hurt', 'fall'}; axe = {'idle', 'walk', 'slash', 'heavy', 'hurt', 'fall'}; kn = axe | {'run'}; me = {'idle', 'walk', 'run', 'slash', 'heavy', 'kick', 'jump', 'jslash', 'hurt', 'fall', 'cast', 'ride'}; wh = sys.argv[1:] or ['moonskin', 'blades', 'coastline']
    if 'moonskin' in wh: book('moonskin', dict(hero0=('ms-hero0', None, 1.14), hero1=('ms-hero1', None, 1.14), hero2=('ms-hero2', None, 1.14), boar=('ms-boar', None, 1.2), owl=('ms-owl', None, 1.2), stag=('ms-stag', None, 1.2), mire=('ms-mire', foe, 1.25), monk=('ms-monk', foe, 1.35), brute=('ms-brute', foe, 1.2), thief=('ms-thief', foe | {'special'}, 1.3), hare=('hare', None, 1.4), hound=('hound', None, 1.6), bat=('bat', None, 1.6), marsh=('mire', None, 1.5), moth=('moth', None, 1.35)))
    if 'blades' in wh: book('blades', dict(smith=('bm-smith', me, 1.2), reeve=('bm-reeve', me, 1.2), hob=('bm-hob', me, 1.2), raider=('bm-raider', axe, 1.15), reaver=('bm-reaver', axe, 1.15), bones=('bm-bones', axe, 1.2), knight=('bm-knight', axe, 1.3), ogre=('bm-ogre', axe, 1.1), king=('bm-king', kn, 1.25), villager=('bm-villager', None, 1.2), magpie=('magpie', None, 1.5), badger=('badger', None, 1.5)))
    if 'coastline' in wh: import drive; book('coastline', {**{k: ('dr-' + k, None, 1.0) for k in drive.CARS}, **{k: ('dr-' + k, None, 1.1) for k in drive.ROADSIDE}})
