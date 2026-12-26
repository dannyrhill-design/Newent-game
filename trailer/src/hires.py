"""Sharper versions of the game's pictures, found by what is in them.

    python hires.py          makes work/hi/pic/ (the originals at twice the size where they exist, the rest enlarged)

The game carries most of its pictures at 1024 pixels to stay small. Poly Haven's originals (CC0) come from
github.com/zuujis-cc0 at 2048; anything drawn for the game is enlarged by sharpen.py, or drawn again here.
"""
import glob, hashlib, io, json, os, sys, numpy as np, where
from PIL import Image
HI = f'{where.WORK}/hi'; PIC = f'{HI}/pic'; Image.MAX_IMAGE_PIXELS = None
digest = lambda b: hashlib.md5(b).hexdigest()[:12]
def better(tag):
    for e in ('jpg', 'png'):
        if os.path.exists(f'{PIC}/{tag}.{e}'): return f'{PIC}/{tag}.{e}'
def save(im, tag):
    if im.mode == 'RGBA': im.save(f'{PIC}/{tag}.png')
    else: im.convert('RGB').save(f'{PIC}/{tag}.jpg', quality=93, subsampling=0)
# pictures drawn for the game, by what they show: (tag, longest side)
DRAWN = {'f1931218a30b': 1024, '7fe085994636': 2048, '00565ad3654b': 2048, '51cf2e4b4212': 1024, 'ab79953df539': 1024, '6690ac2cc051': 1024, '55db777d30cb': 1024, 'ca41ac17f870': 2048, '26de66e41e62': 4096, '8d9f8e282250': 3000, 'ebf62adc9f9c': 1024, '05bea4097bad': 1024, 'f41c63a0b0ba': 1024, '626762b27b5a': 1024, '405e45364409': 2048, 'c7b5a4ebb102': 2048, '69f30c0ae2ae': 2048, '591769eea569': 2048}
def zigzag(tag, src, size, dark, light, seed):
    """The black and pale floor, with an edge that stays sharp and a little wear in the stone."""
    a = np.asarray(Image.open(src).convert('L').resize((1024, 1024), Image.LANCZOS)).astype(np.float32); lo, hi = np.percentile(a, 5), np.percentile(a, 95); m = (np.asarray(Image.fromarray(np.clip((a - lo) / (hi - lo), 0, 1)).resize((size * 2, size * 2), Image.BICUBIC)) > .5).astype(np.float32); m = np.asarray(Image.fromarray(m).resize((size, size), Image.BOX))[..., None]
    v = np.zeros((size, size), np.float32); r = np.random.default_rng(seed)
    for k in (8, 16, 40, 120, 400, 1000): g = r.random((k, k), np.float32); g = np.pad(g, ((0, 1), (0, 1)), 'wrap'); v += np.asarray(Image.fromarray(g).resize((size, size), Image.BICUBIC)) * (k ** -.35)
    v = (v - v.mean()) / v.std(); c = np.array(dark, np.float32) * (1 - m) + np.array(light, np.float32) * m; save(Image.fromarray(np.clip(c * (1 + .055 * v[..., None]) + 1.2 * v[..., None], 0, 255).astype(np.uint8)), tag)
def window(tag, size=2048, seed=3):
    """Leaded glass: big flowing panes of many colours in the middle, a border of small ones."""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); n = 26; g = (np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1).reshape(-1, 2) + .5 + r.uniform(-.36, .36, (n * n, 2))) / n; P = np.concatenate([g + (a, b) for a in (-1, 0, 1) for b in (-1, 0, 1)]); y, x = (np.mgrid[0:size, 0:size] + .5) / size; d, i = cKDTree(P).query(np.stack([x, y], -1).reshape(-1, 2), k=2); e = ((d[:, 1] - d[:, 0]) * n).reshape(size, size); i = (i[:, 0] % (n * n)).reshape(size, size)
    pal = np.array([(168, 28, 30), (24, 62, 158), (28, 116, 66), (198, 142, 34), (104, 40, 132), (190, 200, 196), (36, 128, 160), (206, 92, 30)], np.float32); u = g[:, 0] * 2 * np.pi; w = np.sin(u * 2) + np.sin(g[:, 1] * 6.283 * 2 + np.cos(u)); k = np.where(r.random(n * n) < .72, np.digitize(w, (-1.1, -.4, .1, .7, 1.2)), r.integers(0, 8, n * n)); c = pal[k] * r.uniform(.6, 1.1, (n * n, 1)); s = np.asarray(Image.fromarray(np.pad(r.random((60, 60), np.float32), ((0, 1), (0, 1)), 'wrap')).resize((size, size), Image.BICUBIC)); q = c[i] * (.72 + .5 * s)[..., None]; lead = np.clip((e - .07) / .03, 0, 1)[..., None]; q = q * lead + np.array([16, 16, 18]) * (1 - lead); save(Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)), tag)
def bark():
    a = Image.open(f'{HI}/t/bark_brown_02_diff_2k.jpg').convert('RGB'); o = np.asarray(Image.open(glob.glob(f'{where.OUT}/town/img43.png')[0]).convert('RGB')).astype(np.float32); f = np.asarray(a).astype(np.float32); f = np.clip(f * (o.mean() / f.mean()) * 1.02, 0, 255); save(Image.fromarray(f.astype(np.uint8)), '25d382244759'); save(Image.open(f'{HI}/t/bark_brown_02_nor_gl_2k.jpg'), '02dc7b7eb5ed')
# pictures inside the models, wherever the camera comes close: {file: {picture: longest side}}
MODELS = {'beast-face.glb': dict(head=4096, body=4096, eyes=2048, fur=2048), 'beast-of-newent.glb': dict(body=4096, eyes=2048), 'lake-tentacle.glb': dict(arm=4096, cup=2048),
          'scarecrows.glb': {k: 2048 for k in ('straw', 'cloth2', 'check', 'sacking', 'stripe', 'plain', 'floral', 'head-sack-paint', 'head-pumpkin-paint', 'head-turnip-paint', 'crow-body-paint', 'crow-head-paint')},
          'fayre.glb': {k: 2048 for k in ('horse-a-cream', 'horse-b-chestnut', 'horse-a-black', 'cockerel-paint', 'hare-paint', 'pig-paint', 'coach-paint')} | dict(signs=4096), 'halt.glb': {'paint-cream': 2048, 'timber': 2048, 'rust': 2048, 'iron': 2048}, 'train.glb': {k: 2048 for k in ('loco-black', 'loco-green', 'loco-red', 'coach-brown', 'coach-cream')}}
def inside(path):
    """(name, bytes) of every picture in a .glb."""
    import struct; b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
    for i in j['images']: v = j['bufferViews'][i['bufferView']]; o = 28 + n + v.get('byteOffset', 0); yield i.get('name', ''), b[o:o + v['byteLength']]
def relief(n, c, size, k=1.1):
    """A normal map at the size of its sharpened colour, with the colour's new fine detail pressed into it."""
    from scipy import ndimage as nd
    N = np.asarray(n.convert('RGB').resize(size, Image.BICUBIC)).astype(np.float32) / 127.5 - 1; L = np.asarray(c.convert('L').resize(size, Image.LANCZOS)).astype(np.float32) / 255; h = L - nd.gaussian_filter(L, 5); h /= max(.02, h.std() * 4); N[..., 0] -= (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k * .5; N[..., 1] += (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k * .5; N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6; return Image.fromarray(np.clip(N * 127.5 + 127.5, 0, 255).astype(np.uint8))
def models(net):
    for f, want in MODELS.items():
        P = {n: b for n, b in inside(f'{where.GLB}/{f}')}
        for w, side in want.items():
            for end in ('', '_near'):
                c, n = P.get(f'{w}_colour{end}'), P.get(f'{w}_normal{end}')
                if not c: continue
                if not better(digest(c)): save(sharpen.picture(net, Image.open(io.BytesIO(c)), side), digest(c)); print(f, w, side, flush=True)
                if n and not better(digest(n)): im = Image.open(better(digest(c))); q = Image.open(io.BytesIO(n)); k = min(1, 2048 / max(im.size)) if f != 'beast-face.glb' else 1; save(relief(q, im, tuple(int(v * k) for v in im.size)), digest(n))
def teller():
    """The fortune teller's new pictures under the names of the ones she wears in the game."""
    for n, b in inside(f'{HI}/people/fortune-teller.glb'):
        t = dict(colour='52c55a3cb0e8', normal='5548681c750f', hair='d2b92d9f3307')[n] if n != 'rough' else None
        if t: save(Image.open(io.BytesIO(b)), t)
if __name__ == '__main__':
    import sharpen; os.makedirs(PIC, exist_ok=True); net = sharpen.network(f'{HI}/x4v3.pth'); here = {}
    for p in glob.glob(f'{where.OUT}/*/img*.png'): here.setdefault(digest(open(p, 'rb').read()), p)
    for tag, p in json.load(open(f'{HI}/swap.json')).items():
        if '_arm_' not in p and not better(tag): save(Image.open(f'{HI}/{p}'), tag)
    if not better('25d382244759'): bark()
    if not better('0a5365d69122'): window('0a5365d69122')
    if not better('01befd7a030b'): zigzag('01befd7a030b', here['01befd7a030b'], 4096, (17, 15, 14), (158, 148, 126), 1); zigzag('946e4c3271f0', here['946e4c3271f0'], 2048, (30, 20, 14), (212, 196, 160), 2)
    for tag, side in DRAWN.items():
        if not better(tag): save(sharpen.picture(net, Image.open(here[tag]), side), tag); print(tag, side, flush=True)
    models(net); teller()
