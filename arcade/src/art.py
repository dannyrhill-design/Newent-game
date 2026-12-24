"""Painted pictures: logos, title screens, and the art on the sides and signs of the machines. Uses the same people as the games."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); W = f'{HERE}/../work'
def font(n, size):
    p = f'{W}/fonts/{n}.ttf'
    if not os.path.exists(p): from fontTools.ttLib import TTFont; f = TTFont(f'{W}/fonts/node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2'); f.flavor = None; f.save(p)
    return ImageFont.truetype(p, size)
rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
def ramp(w, h, stops):
    """Top to bottom through colours. stops: [(place 0..1, '#colour')]"""
    y = np.linspace(0, 1, h); c = np.stack([np.interp(y, [s[0] for s in stops], [rgb(s[1])[k] for s in stops]) for k in range(3)], 1); return np.repeat(c[:, None], w, 1)
def logo(lines, fnt, size, fill, edge, deep, out='#08040c', tilt=0., gap=.86, spread=0):
    """Letters with a shine, a rim and a thick side. lines: [(text, scale)]"""
    F = [font(fnt, int(size * k)) for _, k in lines]; m = size // 2; bb = [f.getbbox(t) for f, (t, _) in zip(F, lines)]; w = max(b[2] - b[0] for b in bb) + 2 * m; h = sum(int(size * k * gap) for _, k in lines) + 2 * m; M = Image.new('L', (w, h)); d = ImageDraw.Draw(M); y = m * .6
    for f, (t, k), b in zip(F, lines, bb): d.text(((w - b[2] - b[0]) / 2, y), t, 255, f); y += size * k * gap
    if tilt: M = M.transform(M.size, Image.Transform.AFFINE, (1, tilt, -tilt * h / 2, -tilt * .55, 1, tilt * .55 * w / 2), Image.Resampling.BICUBIC)
    a = np.asarray(M) / 255.; r = max(2, size // 26); disk = lambda q: np.hypot(*np.mgrid[-q:q + 1, -q:q + 1]) <= q; e = nd.binary_dilation(a > .5, disk(r)); thick = e.copy(); n = size // 10
    for i in range(1, n + 1): thick |= np.roll(np.roll(e, i, 0), i // 2, 1)
    o = nd.binary_dilation(thick, disk(max(2, r // 2 + 1))); ys = np.where(a.max(1) > .5)[0]; C = np.zeros((h, w, 3)); G = ramp(w, h, [(0, fill[0][1])] + [((ys[0] + (ys[-1] - ys[0]) * p) / h, c) for p, c in fill] + [(1, fill[-1][1])]); C[:] = rgb(out); C[thick] = rgb(deep); C[e] = rgb(edge); C = C * (1 - a[..., None]) + G * a[..., None]
    hi = np.clip(a - np.roll(np.roll(a, r // 2 + 1, 0), r // 2 + 1, 1), 0, 1)[..., None] * .7; C = C * (1 - hi) + 255 * hi; al = nd.gaussian_filter(o.astype(float), .8); im = Image.fromarray(np.dstack([C, al * 255]).clip(0, 255).astype(np.uint8)); return im.crop(im.getbbox())
LOGO = dict(roadhouse=lambda s: logo([('Moonskin', 1)], 'metal-mania', s, [(0, '#ffffff'), (.45, '#bcd8ff'), (.55, '#5a4ae0'), (1, '#d86aff')], '#1a1046', '#5a1a8a'), tavern=lambda s: logo([('Blades', 1), ('of May Hill', .52)], 'uncial-antiqua', s, [(0, '#fffbd0'), (.4, '#ffc83a'), (.52, '#a8401a'), (1, '#ffb03a')], '#3a0c08', '#8a1c14'), gastro=lambda s: logo([('Coastline', .8), ('Fever', 1)], 'yellowtail', s, [(0, '#fff29a'), (.45, '#ff9a3a'), (.6, '#ff4a7a'), (1, '#b83ae0')], '#ffffff', '#1a4a9a', tilt=.12, gap=.84))
SHOTS = {'ms-boar': ('punch21', -40), 'ms-stag': ('idle0', -45), 'ms-owl': ('idle1', -40), 'ms-hero2': ('change1', -45), 'ms-thief': ('special1', -60), 'ms-mire': ('punch0', -50), 'bm-smith': ('slash0', -45), 'bm-reeve': ('slash0', -30), 'bm-hob': ('slash1', -40), 'bm-king': ('slash0', -55), 'bm-bones': ('slash0', -45), 'bm-knight': ('slash22', -45)}
def shoot():
    """Large, dramatically lit pictures of the characters."""
    J = []
    for n, (f, yaw) in SHOTS.items():
        j = json.load(open(f'{W}/jobs/{n}.json')); k = 1.35 if j['w'] > 4 else 1; bone = n[:2] == 'bm'; J.append({**j, 'px': 460 / k, 'w': 3.0 * k, 'h': 3.0 * k, 'foot': .35 * k, 'out': f'{W}/art/{n}', 'pitch': 2, 'light': dict(sun=[-3, 3, 3], sunColour=0xffd8a0 if bone else 0xd8e0ff, sunPower=4, rim=[1.5, 2, -4], rimColour=0xff6a2a if bone else 0xb04aff, rimPower=7, fill=.7), 'frames': [dict(t=j['names'].index(f) / 15 + 1e-4, yaw=yaw)]})
    j = json.load(open(f'{W}/jobs/dr-roadster.json')); J.append({**j, 'px': 300, 'w': 5, 'h': 3.2, 'foot': .8, 'out': f'{W}/art/roadster', 'rough': .3, 'frames': [dict(file='/arcade/work/models/roadster-1.glb', yaw=-58, pitch=9), dict(file='/arcade/work/models/roadster-1.glb', yaw=112, pitch=12)]})
    for k in ('palm', 'market', 'turnip'): q = json.load(open(f'{W}/jobs/dr-{k}.json')); J.append({**q, 'px': 110, 'out': f'{W}/art/{k}'})
    json.dump(J, open('/tmp/art.json', 'w')); subprocess.run(['node', f'{HERE}/shoot.mjs', '/tmp/art.json'], check=True)
def cut(n, h=None, i=0, punch=1.15, flip=False):
    im = Image.open(f'{W}/art/{n}/{i:03}.png'); a = np.asarray(im).astype(float); g = a[..., :3].mean(-1, keepdims=True); a[..., :3] = np.clip((g + (a[..., :3] - g) * 1.35 - 105) * punch + 128, 0, 255); im = Image.fromarray(a.astype(np.uint8)); im = im.crop(im.getbbox()); im = im.resize((int(im.width * h / im.height), int(h)), Image.LANCZOS) if h else im; return im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if flip else im
def put(bg, im, cx, foot, glow=None, r=14):
    """Stands a picture with its feet on a line, with light round it."""
    x, y = int(cx - im.width / 2), int(foot - im.height)
    if glow: q = Image.new('L', bg.size); q.paste(im.getchannel('A'), (x, y)); bg.paste(Image.new('RGB', bg.size, glow), (0, 0), q.filter(ImageFilter.GaussianBlur(r)).point(lambda v: min(255, int(v * 1.3))))
    e = im.getchannel('A').filter(ImageFilter.MaxFilter(2 * max(1, im.height // 220) + 1)); bg.paste(Image.new('RGB', im.size, '#0a0610'), (x, y), e); bg.paste(im, (x, y), im); return bg
def scene(id, w, h, horizon=.7):
    """The backdrop each game is painted on."""
    q = np.random.default_rng(3); yy, xx = np.mgrid[0:h, 0:w].astype(float)
    if id == 'roadhouse':
        c = ramp(w, h, [(0, '#0a0620'), (.35, '#2a1468'), (horizon, '#a83a9a'), (horizon + .01, '#1a0c30'), (1, '#0a0414')]); mx, my, R = w * .5, h * .34, min(w, h) * .3; d = np.hypot(xx - mx, yy - my); n = nd.gaussian_filter(q.normal(0, 1, (h, w)), R * .09); n /= n.std(); m = np.clip(R - d, 0, 1)[..., None]; c = c + (np.exp(-np.clip(d - R, 0, None) / (R * .45)) * 110)[..., None] * [.9, .8, 1.2]; c = c * (1 - m) + (rgb('#fff8dc') * (.88 + .1 * np.clip(n, -1.6, 1))[..., None]) * m
        for i in range(140): c[q.integers(0, int(h * horizon * .8)), q.integers(0, w)] += 170
        im = Image.fromarray(c.clip(0, 255).astype(np.uint8)); dr = ImageDraw.Draw(im); base = h * horizon
        def tree(x, y, L, a, t):
            if t < 1 or L < 3: return
            x2, y2 = x + np.cos(a) * L, y - np.sin(a) * L; dr.line((x, y, x2, y2), '#0c0618', int(t)); [tree(x2, y2, L * q.uniform(.62, .8), a + s * q.uniform(.25, .6), t * .66) for s in (-1, 1)]
        for x in np.linspace(-.02, 1.02, 7): (abs(x - .5) > .2) and tree(x * w, base + 4, h * q.uniform(.1, .16), 1.57 + q.uniform(-.2, .2), h * .018)
        for i in range(9): x, k = q.uniform(0, 1) * w, h * q.uniform(.03, .055); dr.rounded_rectangle((x, base - k, x + k * .7, base + k), k * .3, '#160a2a')
        return im
    if id == 'tavern':
        c = ramp(w, h, [(0, '#2a1440'), (.3, '#a8304a'), (horizon * .8, '#ff9a3a'), (horizon, '#ffe08a'), (horizon + .01, '#3a1c1c'), (1, '#140808')]); a = np.arctan2(yy - h * horizon, xx - w * .5); c[: int(h * horizon)] *= (1 + .13 * np.sign(np.sin(a * 22)))[: int(h * horizon), :, None]
        for k, (col, am, y0) in enumerate((('#8a2a4a', .1, .06), ('#5a1c3a', .07, .02))): t = np.linspace(0, 1, w); H = (horizon - y0 - am * (np.exp(-((t - (.5, .2)[k]) / .24) ** 2) * 1.6 + .25 * np.sin(t * 17 + k * 2))) * h; c = np.where(((yy > H) & (yy < h * horizon))[..., None], rgb(col), c)
        im = Image.fromarray(c.clip(0, 255).astype(np.uint8)); dr = ImageDraw.Draw(im); x0 = w * .5; y0 = h * (horizon - .22); [dr.line((x0 + dx * h * .012, y0 + h * .02, x0 + dx * h * .012, y0 - h * (.05 - abs(dx) * .008)), '#5a1c3a', max(2, h // 130)) for dx in range(-3, 4)]; return im # the clump of pines on top of May Hill
    c = ramp(w, h, [(0, '#1a6ae0'), (.35, '#5ac8f8'), (horizon * .92, '#ffe8c0'), (horizon, '#ffd0a0'), (horizon + .005, '#18a0c8'), (horizon + .12, '#4ae0d0'), (horizon + .16, '#ffe8b0'), (1, '#ffc878')]); d = np.hypot(xx - w * .5, yy - h * horizon * .8); R = min(w, h) * .27; k = np.clip(R - d, 0, 1) * (yy < h * horizon) * ~((yy > h * horizon * .8) & (((yy - h * horizon * .8) / (h * .032)) % 1 < .3)); c = c * (1 - k[..., None]) + ramp(w, h, [(0, '#fff29a'), (horizon * .6, '#ffe05a'), (horizon, '#ff5a8a'), (1, '#ff5a8a')]) * k[..., None]; return Image.fromarray(c.clip(0, 255).astype(np.uint8))
def poster(id, w, h, sign=False, wide=.86):
    u = min(w, h); im = scene(id, w, h, .72 if not sign else .8)
    if id == 'roadhouse':
        g = '#7a3aff'
        if sign: put(im, cut('ms-stag', h * 1.35), w * .1, h * 1.45, g); put(im, cut('ms-boar', h * 1.5, flip=True), w * .9, h * 1.65, g)
        else: put(im, cut('ms-owl', h * .3), w * .72, h * .4, g); put(im, cut('ms-stag', h * .5), w * .34, h * .76, g); put(im, cut('ms-boar', h * .42, flip=True), w * .72, h * .82, g); put(im, cut('ms-hero2', h * .36), w * .45, h * .96, '#ff6ad8')
    elif id == 'tavern':
        g = '#ffb03a'
        if sign: put(im, cut('bm-smith', h * 1.3), w * .1, h * 1.4, g); put(im, cut('bm-king', h * 1.5, flip=True), w * .9, h * 1.6, g)
        else: put(im, cut('bm-king', h * .56, flip=True), w * .56, h * .7, '#5affe0'); put(im, cut('bm-reeve', h * .4), w * .3, h * .82, g); put(im, cut('bm-smith', h * .42), w * .68, h * .9, g); put(im, cut('bm-hob', h * .27), w * .34, h * .96, g)
    else:
        P = cut('palm', h * (.62 if not sign else 1.2)); put(im, P, w * .12, h * (.86 if not sign else 1.2)); put(im, P.transpose(Image.Transpose.FLIP_LEFT_RIGHT), w * .9, h * (.8 if not sign else 1.2))
        d = ImageDraw.Draw(im); H = .74 if not sign else .82; d.polygon([(w * .5, h * H), (w * .53, h * H), (w * 1.05, h), (w * -.05, h)], '#5a5a72'); [d.polygon([(w * (.515 - a * .012), h * (H + (1 - H) * a)), (w * (.515 + a * .012), h * (H + (1 - H) * a)), (w * (.515 + b * .012), h * (H + (1 - H) * b)), (w * (.515 - b * .012), h * (H + (1 - H) * b))], '#fff6e0') for a, b in ((.1, .16), (.25, .36), (.5, .68), (.85, 1))]
        car = cut('roadster', None); k = (w * (wide if not sign else .3)) / car.width; put(im, car.resize((int(car.width * k), int(car.height * k)), Image.LANCZOS), w * (.52 if not sign else .84), h * .95)
    return im
def with_logo(im, id, width, cx, cy): L = LOGO[id](260); L = L.resize((int(width), int(L.height * width / L.width)), Image.LANCZOS); im.paste(L, (int(cx - L.width / 2), int(cy - L.height / 2)), L); return im
def titles(out):
    """The games' first screens, drawn small with few colours."""
    for id, n in (('roadhouse', 'moonskin'), ('tavern', 'blades'), ('gastro', 'coastline')):
        w, h = 384 * 3, 288 * 3; im = scene(id, w, h, .74)
        if id == 'roadhouse': [put(im, cut(a, h * k, flip=f), w * x, h * y, '#7a3aff', 20) for a, k, x, y, f in (('ms-owl', .42, .84, .62, True), ('ms-stag', .72, .16, .98, False), ('ms-boar', .58, .82, 1.0, True), ('ms-hero2', .5, .5, 1.02, False))]
        elif id == 'tavern': [put(im, cut(a, h * k, flip=f), w * x, h * y, c, 20) for a, k, x, y, f, c in (('bm-king', .7, .82, .98, True, '#5affe0'), ('bm-reeve', .56, .16, .98, False, '#ffb03a'), ('bm-smith', .56, .42, 1.0, False, '#ffb03a'), ('bm-hob', .38, .6, 1.02, False, '#ffb03a'))]
        else: im = poster('gastro', w, h, wide=.6)
        with_logo(im, id, w * dict(roadhouse=.62, tavern=.56, gastro=.5)[id], w * .5, h * (.2 if id != 'gastro' else .25)); s = im.resize((384, 288), Image.BOX); s.quantize(128, dither=0).convert('RGB').save(f'{out}/title-{n}.webp', lossless=True, method=6)
if __name__ == '__main__':
    if 'shoot' in sys.argv: shoot()
    out = f'{HERE}/../../map/src/arcade/art'; os.makedirs(out, exist_ok=True); titles(out)
