"""The three arcade machines: arcade-<pub>.glb. Metres, back against z = 0, front to +z, standing on y = 0.
Meshes: body, side, front, deck, bezel, screen, marquee, and lamps that glow; far copies end in -far."""
import os, sys
import numpy as np
import trimesh
from PIL import Image, ImageDraw, ImageFilter
from trimesh.visual.material import PBRMaterial
from trimesh.visual.texture import TextureVisuals
import art
W2, WALL = .36, .022 # half the width, thickness of the sides
SIDE = [(.02, 0), (.76, 0), (.78, .06), (.78, .74), (.93, .84), (.93, .93), (.60, 1.06), (.47, 1.56), (.70, 1.60), (.72, 1.83), (.62, 1.86), (.02, 1.86)]
cos, sin, pi = np.cos, np.sin, np.pi
def rounded(pts, r=.03, n=5):
    """The outline with its corners taken off."""
    P = np.array(pts, float); out = []
    for i, p in enumerate(P):
        a, b = P[i - 1] - p, P[(i + 1) % len(P)] - p; k = min(r, np.linalg.norm(a) * .45, np.linalg.norm(b) * .45); A, B = p + a / np.linalg.norm(a) * k, p + b / np.linalg.norm(b) * k; t = np.linspace(0, 1, n)[:, None]; out += list((1 - t) ** 2 * A + 2 * t * (1 - t) * p + t * t * B)
    return np.array(out)
class Make:
    def __init__(s): s.g = {}
    def add(s, name, v, f, uv=None, smooth=False):
        v, f = np.asarray(v, float), np.asarray(f, int); uv = np.zeros((len(v), 2)) if uv is None else np.asarray(uv, float)
        if not smooth: i = f.ravel(); v, uv, f = v[i], uv[i], np.arange(len(i)).reshape(-1, 3)
        g = s.g.setdefault(name, [[], [], [], 0]); g[0].append(v); g[1].append(f + g[3]); g[2].append(uv); g[3] += len(v)
    def quad(s, name, a, b, c, d, uv=((0, 0), (1, 0), (1, 1), (0, 1))): s.add(name, [a, b, c, d], [(0, 1, 2), (0, 2, 3)], uv) # seen from the side where a, b, c, d run anticlockwise
    def box(s, name, at, size, tip=0., pal=None):
        x, y, z = np.array(size) / 2; v = np.array([[a * x, b * y, c * z] for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]); c, q = cos(tip), sin(tip); v = v @ np.array([[1, 0, 0], [0, c, q], [0, -q, c]]) + at; s.add(name, v, [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)])
    def lathe(s, name, prof, at, R=np.eye(3), n=20):
        a = np.linspace(0, 2 * pi, n, endpoint=False); v = np.array([[cos(q) * r, y, sin(q) * r] for r, y in prof for q in a]) @ np.asarray(R).T + at; f = []
        for j in range(len(prof) - 1):
            for i in range(n): k = (i + 1) % n; f += [(j * n + i, (j + 1) * n + i, (j + 1) * n + k), (j * n + i, (j + 1) * n + k, j * n + k)]
        s.add(name, v, f, smooth=True)
    def tube(s, name, pts, r, n=10, closed=False, ref=None):
        P = np.array(pts, float); m = len(P); V, F = [], []
        for i in range(m): d = P[(i + 1) % m if closed else min(i + 1, m - 1)] - P[i - 1 if closed else max(i - 1, 0)]; d /= np.linalg.norm(d); x = np.cross(d, ref) if ref is not None else np.cross(d, [1, .001, 0] if abs(d[0]) < .9 else [0, 1, 0]); x /= np.linalg.norm(x); y = np.cross(d, x); V += [P[i] + (cos(a) * x + sin(a) * y) * r for a in np.linspace(0, 2 * pi, n, endpoint=False)]
        for i in range(m if closed else m - 1):
            for k in range(n): a, b, c, e = i * n + k, i * n + (k + 1) % n, (i + 1) % m * n + k, (i + 1) % m * n + (k + 1) % n; F += [(a, b, e), (a, e, c)]
        s.add(name, V, F, smooth=True)
def onslope(a, b, u, v, x): """A point on the plane from edge a to edge b, (z, y) pairs: v along it, u out of it."""; a, b = np.array(a), np.array(b); d = (b - a) / np.linalg.norm(b - a); n = np.array([d[1], -d[0]]); p = a + d * v + n * u; return np.array([x, p[1], p[0]])
def tilt(a, b): """Turns 'up' to stand on that plane."""; d = np.array(b) - np.array(a); t = np.arctan2(d[1], -d[0]); return np.array([[1, 0, 0], [0, cos(t), -sin(t)], [0, sin(t), cos(t)]])
LOOK = dict(roadhouse=dict(trim='#ff3ad8', vinyl='#141020', glow='#8a5aff', knobs=['#ff3a5a', '#3a8aff']), tavern=dict(trim='#ffb02a', vinyl='#24120c', glow='#ff8a2a', knobs=['#e83a2a', '#3ab85a']), gastro=dict(trim='#20d8c8', vinyl='#f0ece4', glow='#5ae8ff', knobs=['#ff4a7a', '#ffd23a']))
def machine(id):
    m = Make(); L = LOOK[id]; drive = id == 'gastro'; O = rounded(SIDE); S = lambda p: (p[0] / .95, p[1] / 1.88); tri = trimesh.creation.triangulate_polygon(__import__('shapely.geometry', fromlist=['Polygon']).Polygon(O), engine='earcut'); pv, pf = np.asarray(tri[0]), np.asarray(tri[1])
    e1, e2 = pv[pf[:, 1]] - pv[pf[:, 0]], pv[pf[:, 2]] - pv[pf[:, 0]]; ar = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; pf = np.where((ar > 0)[:, None], pf, pf[:, ::-1]) # anticlockwise in (z, y)
    for sg in (-1, 1): # outside faces carry the picture, the right way round on both sides
        for x, out in ((sg * W2, True), (sg * (W2 - WALL), False)): v = np.c_[np.full(len(pv), x), pv[:, 1], pv[:, 0]]; uv = np.array([S(p) for p in pv]); uv = uv if sg < 0 else uv * [-1, 1] + [1, 0]; f = pf if (sg < 0) == out else pf[:, ::-1]; m.add('side' if out else 'body', v, f, uv)
        x = sg * (W2 - WALL / 2); m.tube('trim', [(x, p[1], p[0]) for p in O], WALL * .62, 8, True)
    i = W2 - WALL; P = lambda x, p, dz=0., dy=0.: (x, p[1] + dy, p[0] + dz)
    def panel(name, a, b, inset=.012): a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); n = np.array([d[1], -d[0]]) * inset; a, b = a - n, b - n; m.quad(name, P(-i, a), P(i, a), P(i, b), P(-i, b))
    F = SIDE; panel('front', F[2], F[3]); panel('body', F[3], F[4]); panel('body', F[4], F[5], .004); panel('deck', F[5], F[6], .004); panel('bezel', F[6], F[7], .02); panel('body', (F[7][0], F[7][1]), (F[8][0], F[8][1] - .0), .004); panel('marquee', (F[8][0] + .0, F[8][1] + .012), (F[9][0], F[9][1] - .012), .006); panel('body', F[9], F[10]); panel('body', F[10], F[11]); panel('body', F[11], F[0]); panel('body', F[0], F[1])
    m.box('body', (0, .05, .42), (.68, .1, .66))
    # the tube: 4 by 3, bulging a little, behind a black surround
    a, b = F[6], F[7]; w, h, mid = .53, .3975, .262; n = 12; V, U = [], []
    for j in range(n + 1):
        for k in range(n + 1): u, v = k / n * 2 - 1, j / n * 2 - 1; V.append(onslope(a, b, -.018 + .012 * (1 - u * u) * (1 - v * v), mid + v * h / 2, u * w / 2)); U.append((k / n, j / n))
    m.add('screen', V, [q for j in range(n) for k in range(n) for c in [j * (n + 1) + k] for q in ((c, c + 1, c + n + 2), (c, c + n + 2, c + n + 1))], U, True)
    for x, v, sx, sv in ((0, mid - h / 2 - .012, w + .06, .024), (0, mid + h / 2 + .012, w + .06, .024), (-w / 2 - .015, mid, .03, h), (w / 2 + .015, mid, .03, h)): m.box('black', onslope(a, b, -.006, v, x), (sx, sv, .034), tip=np.arctan2(b[0] - a[0], b[1] - a[1]))
    # speaker slots over the glass, coin door, marquee clips
    for q in np.linspace(-.22, .22, 9): m.box('black', onslope(F[7], F[8], .002, .12, q), (.03, .012, .12), tip=-.17)
    m.box('metal', (0, .43, .776), (.27, .34, .016)); m.box('black', (0, .43, .784), (.25, .32, .008))
    for x in (-.062, .062): m.box('metal', (x, .49, .789), (.085, .13, .01)); m.box('glow', (x, .515, .795), (.05, .045, .006)); m.box('black', (x, .46, .796), (.012, .035, .004)); m.box('metal', (x, .34, .789), (.075, .07, .01)); m.box('black', (x, .345, .796), (.045, .03, .004))
    for q in (F[8][1] + .006, F[9][1] - .006): z = np.interp(q, [F[8][1], F[9][1]], [F[8][0], F[9][0]]); m.box('metal', (0, q, z + .002), (2 * i, .016, .012))
    D = lambda v, u, x: onslope(F[5], F[6], u, v, x); R = tilt(F[5], F[6]); ln = np.hypot(F[6][0] - F[5][0], F[6][1] - F[5][1])
    def button(x, v, name, r=.0155): m.lathe('black', [(r * 1.35, 0), (r * 1.35, .004), (r, .007)], D(v, 0, x), R); m.lathe(name, [(r, 0), (r, .012), (r * .8, .0155), (0, .0145)], D(v, 0, x), R)
    if not drive:
        for k, x0 in enumerate((-.235, .085)):
            m.lathe('metal', [(.034, 0), (.032, .003), (.008, .006), (.0065, .06), (.0065, .075)], D(.13, 0, x0), R); q = np.linspace(-pi / 2, pi / 2, 9); m.lathe(f'knob{k}', [(cos(t) * .0185, .088 + sin(t) * .0185) for t in q], D(.13, 0, x0), R)
            for j, (dx, dv) in enumerate(((.065, .115), (.107, .14), (.149, .145))): button(x0 + dx, dv, f'knob{(k + (j == 1)) % 2}' if j < 2 else 'white')
            button(x0 + .07, .25, 'white', .011)
    else:
        c = D(.13, .115, -.04); tp = .95; X = np.array([1., 0, 0]); Y = np.array([0, sin(tp), -cos(tp)]); Z = np.cross(X, Y); Q = np.linspace(0, 2 * pi, 36, endpoint=False); m.tube('black', [c + (X * cos(t) + Y * sin(t)) * .135 for t in Q], .0145, 10, True, Z)
        RR = np.stack([X, Z, -Y], 1); m.lathe('metal', [(.03, -.12), (.03, -.012), (.042, -.006), (.042, .006), (0, .009)], c, RR, 20)
        for t in (pi / 2 * 3, pi / 6, pi * 5 / 6): e = c + (X * cos(t) + Y * sin(t)) * .125; m.tube('metal', [c, e], .0085, 8)
        m.lathe('knob0', [(.024, 0), (.024, .011), (0, .013)], c, RR, 18); m.lathe('metal', [(.045, 0), (.04, .004), (.008, .008), (.0075, .1)], D(.13, 0, .235), R); m.lathe('knob1', [(cos(t) * .024, .115 + sin(t) * .024) for t in np.linspace(-pi / 2, pi / 2, 9)], D(.13, 0, .235), R)
        for x in (.19, .28): button(x, .27, 'white', .012)
        m.box('black', (0, .012, .86), (.5, .024, .2)); [m.box('metal', (x, .09, .85), (sx, .13, .012), tip=-.6) for x, sx in ((-.06, .1), (.11, .06))]
    return m, L
def tex(im): return im.convert('RGB')
def lin(c): return [float((v / 255) ** 2.2) for v in art.rgb(c)] + [1.]
def paint(id, L):
    """The pictures on it."""
    side = art.poster(id, 640, 1264); sil = side; art.with_logo(sil, id, 372, 320, 1264 * (.86 if id != 'gastro' else .2)); mq = art.poster(id, 1080, 336, True); art.with_logo(mq, id, 520 if id != 'gastro' else 400, 540 if id != 'gastro' else 520, 168)
    vin = Image.new('RGB', (64, 64), L['vinyl']); fr = art.scene(id, 640, 640, .5); fr = Image.blend(fr, Image.new('RGB', fr.size, L['vinyl']), .35); art.with_logo(fr, id, 400 if id == 'roadhouse' else 270 if id == 'tavern' else 250, 320, 82)
    dk = art.scene(id, 1024, 512, .9).filter(ImageFilter.GaussianBlur(3)); d = ImageDraw.Draw(dk); f = art.font('press-start-2p', 17); ink = '#ffffff'
    px = lambda x, v: (int((x / (W2 - WALL) + 1) / 2 * 1024), int(512 - v / .355 * 512))
    if id != 'gastro':
        for k, x0 in enumerate((-.235, .085)):
            c = L['knobs'][k]; x, y = px(x0, .13); d.ellipse((x - 74, y - 74, x + 74, y + 74), outline=c, width=7)
            for (dx, dv), t in zip(((.065, .115), (.107, .14), (.149, .145)), ('HIT', 'KICK' if id == 'roadhouse' else 'LEAP', 'LEAP' if id == 'roadhouse' else 'MAGIC')): x, y = px(x0 + dx, dv); d.ellipse((x - 33, y - 33, x + 33, y + 33), outline='#ffffff', width=3); d.text((x, y + 50 - (100 if t in ('KICK',) else 0)), t, ink, f, anchor='mm', stroke_width=3, stroke_fill='#100818')
            x, y = px(x0 + .07, .25); d.text((x, y - 36), f'START {k + 1}', ink, f, anchor='mm', stroke_width=3, stroke_fill='#100818')
    else: x, y = px(.235, .13); [d.text((x + 62, y + o), t, ink, art.font('press-start-2p', 24), anchor='mm', stroke_width=4, stroke_fill='#1a4a9a') for o, t in ((-60, 'HI'), (60, 'LO'))]; x, y = px(.235, .27); d.text((x, y - 40), 'START', ink, f, anchor='mm', stroke_width=3, stroke_fill='#1a4a9a')
    bz = Image.new('RGB', (512, 512), '#0a090e'); d = ImageDraw.Draw(bz); [d.rectangle((o, o, 511 - o, 511 - o), outline=L['trim'], width=2) for o in (10, 16)]; f = art.font('press-start-2p', 11); d.text((256, 490), 'ARROWS MOVE    Z  X  C  PLAY    ESC LEAVES', '#e8e4f0', f, anchor='mm')
    scr = Image.open(f"{art.HERE}/../../map/src/arcade/art/title-{dict(roadhouse='moonskin', tavern='blades', gastro='coastline')[id]}.webp").convert('RGB')
    return dict(side=side, marquee=mq, front=fr, deck=dk, bezel=bz, screen=scr, body=vin)
def save(id, out, kind='arcade', build=machine, paint=paint):
    m, L = build(id); pics = paint(id, L); sc = trimesh.Scene(); [sc.graph.update(frame_to=q, frame_from=sc.graph.base_frame, matrix=np.eye(4)) for q in (kind, f'{kind}-far')]; flat = dict(trim=(L['trim'], .35, 0), black=('#101014', .5, 0), metal=('#a8a8b0', .3, .9), glow=(L['glow'], .5, 0), knob0=(L['knobs'][0], .25, 0), knob1=(L['knobs'][1], .25, 0), white=('#f4f0e8', .3, 0)); tris = 0
    for far in (False, True):
        for n, (v, f, uv, _) in m.g.items():
            if far and n in ('knob0', 'knob1', 'white', 'glow'): continue
            v, f, uv = np.vstack(v), np.vstack(f), np.vstack(uv)
            if n in pics:
                im = pics[n]; im = im.resize((im.width // 4, im.height // 4), Image.LANCZOS) if far else im; k = dict(baseColorTexture=tex(im), metallicFactor=0., roughnessFactor=dict(screen=.15, side=.42, deck=.35, body=.7).get(n, .45))
                if n in ('marquee', 'screen'): k.update(emissiveTexture=tex(im), emissiveFactor=[1., 1., 1.])
            else: c, r, me = flat[n]; k = dict(baseColorFactor=lin(c), roughnessFactor=r, metallicFactor=me); k.update(emissiveFactor=lin(c)[:3]) if n in ('glow', 'trim') else 0
            mt = PBRMaterial(name=n, **k); q = trimesh.Trimesh(v, f, process=False, visual=TextureVisuals(uv=uv, material=mt)); _ = q.vertex_normals; nm = n + ('-far' if far else ''); sc.add_geometry(q, node_name=nm, geom_name=nm, parent_node_name=(f'{kind}-far' if far else kind)); tris += 0 if far else len(f)
    b = trimesh.exchange.gltf.export_glb(sc, include_normals=True, extension_webp=True); p = f'{out}/{kind}-{id}.glb'; open(p, 'wb').write(b); print(id, tris, 'triangles', round(len(b) / 1e6, 2), 'MB')
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else f'{art.HERE}/../model'; os.makedirs(out, exist_ok=True); [save(i, out) for i in LOOK]
