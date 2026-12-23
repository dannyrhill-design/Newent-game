"""Everything that isn't skin: eyes, lids, teeth, tongue, claws, wings, fur. Low-poly pieces plus their painted textures."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from sdf import noise, smooth, frame
from shape import *
from rigdef import *

class Mesh:
    """Collects triangles with uv, colour, and named bone weights."""
    def __init__(self): self.v, self.f, self.uv, self.c, self.w, self.n = [], [], [], [], [], 0
    def add(self, v, f, uv=None, c=None, w=None):
        v = np.asarray(v, float); self.v.append(v); self.f.append(np.asarray(f) + self.n); self.uv.append(np.zeros((len(v), 2)) if uv is None else uv); self.c.append(np.ones((len(v), 3)) if c is None else np.broadcast_to(c, (len(v), 3)))
        self.w += [w] * len(v) if isinstance(w, dict) else list(w); self.n += len(v)
    def out(self): return dict(v=np.concatenate(self.v), f=np.concatenate(self.f), uv=np.concatenate(self.uv), c=np.concatenate(self.c), w=self.w)

def tri(a): return np.concatenate([a[:, [0, 1, 2]], a[:, [0, 2, 3]]])
def grid_faces(nu, nv, wrap=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv if wrap else nv - 1), indexing='ij'); k = (j + 1) % nv; return tri(np.stack([i * nv + j, i * nv + k, (i + 1) * nv + k, (i + 1) * nv + j], -1).reshape(-1, 4))
def sweep(pts, radii, sides=8, flat=None, up=(0, 0, 1)):
    """Tube through pts (Catmull-free, already dense), closed ends. radii may be (n,2) for an oval."""
    pts = np.asarray(pts, float); r = np.asarray(radii, float); r = np.stack([r, r], 1) if r.ndim == 1 else r; t = np.gradient(pts, axis=0); a = np.linspace(0, 2 * np.pi, sides, endpoint=False); V = []
    for p, d, q in zip(pts, t, r): F = frame(d, up); V.append(p + np.cos(a)[:, None] * F[:, 0] * q[0] + np.sin(a)[:, None] * F[:, 1] * q[1])
    n = len(pts); f = grid_faces(n, sides, True); v = np.concatenate(V + [pts[:1], pts[-1:]]); k = np.arange(sides); m = (k + 1) % sides
    f = np.concatenate([f, np.stack([np.full(sides, n * sides), m, k], 1), np.stack([np.full(sides, n * sides + 1), (n - 1) * sides + k, (n - 1) * sides + m], 1)]); return v, orient(v, f)
def orient(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; return f if np.einsum('ij,ij->', a - v.mean(0), np.cross(b - a, c - a)) > 0 else f[:, ::-1]
def bez(p, n):
    """Smooth curve through the points."""
    from scipy.interpolate import PchipInterpolator as P; p = np.asarray(p, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return P(s / s[-1], p)(np.linspace(0, 1, n))
flip = lambda v, f, s: (v * (s, 1, 1), f if s > 0 else f[:, ::-1])
S2 = (('.L', 1), ('.R', -1))

def bits(tongue_in=False):
    """Claws, teeth, tongue: vertex-coloured."""
    M = Mesh(); rng = np.random.default_rng(7)
    def claw(p, r, bone, s, n=9):
        c = p[3] - (p[4] - p[3]) * .10; d0 = p[3] - p[2]; d0 = d0 / np.linalg.norm(d0); L = np.linalg.norm(p[4] - c); t = np.linspace(0, 1, n)[:, None]; mid = c + d0 * L * .62; q = (1 - t) ** 2 * c + 2 * t * (1 - t) * mid + t ** 2 * p[4]
        rr = r * (1 - t[:, 0] ** 1.5) + .0006; v, f = sweep(q, np.stack([rr * .72, rr], 1), 8); k = np.r_[np.repeat(t[:, 0], 8), 0, 1][:, None]; col = np.array([.030, .022, .018]) * (1 - k) + np.array([.17, .135, .09]) * k ** 1.5; col = col * (.75 + .5 * noise(v, 180, 5)[:, None]); v, f = flip(v, f, s); M.add(v, f, c=col, w={bone: 1.})
    for S, s in S2:
        for k, p in hand_digits().items(): claw(p, .0165, f'claw_{k}2' + S, s)
        for k, p in foot_digits().items(): claw(p, .0195, f'toe_{k}2' + S, s)
    from sdf import euler
    R = euler(17); P = np.array([0, .0, -.052]); jw = lambda p: R @ (np.array(p) - P) + P
    def tooth(b, d, L, r, bone, lean=(0, 0, 0), n=5, sides=6, pw=2.2, dirt=.5):
        t = np.linspace(0, 1, n)[:, None]; q = b + np.asarray(d) * L * t + np.asarray(lean) * L * t ** 2; rr = r * (1 - t[:, 0] ** pw * .82); v, f = sweep(q, np.stack([rr, rr * .8], 1), sides); k = np.r_[np.repeat(t[:, 0], sides), 0, 1][:, None]
        col = np.array([.20, .085, .045]) * (1 - k) + np.array([.38, .29, .15]) * k; col *= 1 - dirt * rng.random() * .7; M.add(to_world(v), f, c=col, w={bone: 1.})
    for s in (1, -1):
        # upper then lower rows: front pegs, tusk, grinders
        for i, y in enumerate(np.linspace(-.268, -.075, 12)):
            x = s * (.010 + .024 * smooth(-.27, -.19, y) + .004 * smooth(-.15, -.08, y)) ; j = rng.normal(0, .0015, 2); z = -.030 - .022 * smooth(-.27, -.08, y)
            L, r = (.0165, .0062) if i < 3 else (.034, .0075) if i == 3 else (.013, .0072); tooth((x + j[0], y + j[1], z), (s * .10, rng.normal(-.1, .12), -1), L * rng.uniform(.8, 1.2), r, 'head', (s * .35, -.1, .15) if i == 3 else (0, 0, 0), pw=1.4 if i == 3 else 2.6)
        for i, y in enumerate(np.linspace(-.232, -.075, 10)):
            x = s * (.008 + .021 * smooth(-.235, -.17, y)); b = jw((x, y, -.0665)); d = R @ np.array([s * .1, rng.normal(-.15, .1), 1])
            if i == 3: tooth(jw((s * .032, y, -.074)), R @ np.array([s * .55, -.15, 1.]), .055, .0092, 'jaw', (-s * .25, .30, .15), 8, 8, 1.5, .3)
            elif i != 6 or s > 0: tooth(b, d, rng.uniform(.012, .018), .0062, 'jaw')
    # tongue, lolling out over the left lip
    q = bez([(0, -.075, -.088), (.004, -.14, -.098), (.012, -.195, -.108), (.022, -.235, -.122), (.031, -.258, -.152), (.034, -.262, -.185)], 16); t = np.linspace(0, 1, 16)
    if tongue_in: q = tongue(jw)
    w = .0185 + .006 * np.sin(np.pi * t); w[-3:] *= (.92, .72, .35); h = .0085 - .003 * t; h[-1] *= .5
    v, f = sweep(q, np.stack([w, h], 1), 12); k = np.r_[np.repeat(t, 12), 0, 1]; v = v + (noise(v, 90, 6)[:, None] - .5) * .002; col = np.array([.135, .036, .036]) * (1 - k[:, None]) + np.array([.095, .042, .050]) * k[:, None]; col = col * (.7 + .6 * noise(v, 120, 8)[:, None])
    ws = []
    for x in k: a = smooth(.28, .5, x); b = smooth(.05, .25, x); ws.append({'jaw': (1 - b), 'tongue1': b * (1 - a), 'tongue2': b * a})
    M.add(to_world(v), f, c=col, w=ws); return M.out()

def tongue(jw=None, lift=0., out=0.):
    """Centre line of the tongue lying in the mouth, for talking. lift: tip to the roof; out: tip between the teeth."""
    from sdf import euler
    R = euler(17); P = np.array([0, .0, -.052]); t = np.linspace(0, 1, 16)[:, None]; y = -.070 - (.128 + .040 * out) * t; z = -.074 + .006 * np.sin(np.pi * t) + lift * .030 * t ** 2.2 + out * .010 * t
    return (np.concatenate([0 * t, y, z], 1) - P) @ R.T + P

def eyes(dark=False):
    """Human eyes with a slightly raised cornea; uv is a front-on projection. Lids share the texture's skin strip."""
    M = Mesh(); r = EYE_R * HEAD_SCALE; nu, nv = 17, 24
    th = np.linspace(0, np.pi * .62, nu)[:, None]; ph = np.linspace(0, 2 * np.pi, nv, endpoint=False)[None]; bulge = 1 + .055 * np.clip(1 - (th / .52) ** 2, 0, 1); d = np.stack([np.sin(th) * np.cos(ph), -np.cos(th) * np.ones_like(ph), np.sin(th) * np.sin(ph)], -1)
    v = (d * bulge[..., None] * r).reshape(-1, 3); uv = np.stack([.375 + .36 * (th / (np.pi * .62)) * np.cos(ph), .5 + .36 / .75 * (th / (np.pi * .62)) * np.sin(ph)], -1).reshape(-1, 2); f = orient(v, grid_faces(nu, nv, True))
    f = f[np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) > 1e-10]
    e = to_world(EYE)
    for S, s in S2: M.add(v + e * (s, 1, 1), f, uv, w={'eye' + S: 1.})
    # upper lid: a shell that swings down over the eye to blink
    a = np.linspace(0, np.pi, 15)[None]; b = np.radians(np.linspace(18, 100, 8))[:, None]; d = np.stack([np.cos(a) * np.ones_like(b), -np.sin(a) * np.cos(b), np.sin(a) * np.sin(b)], -1).reshape(-1, 3); fl = grid_faces(8, 15); uvl = np.stack([.80 + .16 * np.tile(np.linspace(0, 1, 15), 8), .1 + .8 * np.repeat(np.linspace(0, 1, 8), 15)], 1)
    for S, s in S2: v2, f2 = flip(d * r * 1.075, orient(d, fl), s); M.add(v2 + e * (s, 1, 1), f2, uvl, w={'lid' + S: 1.})
    # paint
    H, W = 768, 1024; y, x = np.mgrid[0:H, 0:W].astype(np.float32); px = (x + .5) / W; py = 1 - (y + .5) / H; dx = (px - .375) / .36; dy = (py - .5) / (.36 / .75); R = np.hypot(dx, dy) * .62 * 180; an = np.arctan2(dy, dx); P = np.stack([dx.ravel(), dy.ravel(), 0 * dx.ravel()], 1); N = lambda *a, **k: noise(P, *a, **k).reshape(H, W)
    col = np.array([.50, .43, .35]) * (.9 + .2 * N(6, 1, 3))[..., None]; mix = lambda c, m, k: c * (1 - m[..., None]) + m[..., None] * np.array(k)
    col = mix(col, .55 * smooth(24, 58, R), (.36, .10, .08)); A = np.stack([np.cos(an).ravel() * 5, np.sin(an).ravel() * 5, R.ravel() * .018], 1); vn = 1 - np.abs(2 * noise(A, 1.3, 3, 4) - 1); col = mix(col, (.85 * smooth(.93, 1, vn.reshape(H, W)) * smooth(24, 42, R)), (.30, .014, .012))
    I = 25.; pu = 6.8; fib = noise(np.stack([np.cos(an).ravel() * 14, np.sin(an).ravel() * 14, R.ravel() * .05], 1), 1.6, 4, 3).reshape(H, W); iris = np.array([.115, .165, .185]) * (.35 + 1.5 * fib)[..., None]; iris = mix(iris, smooth(14, 9, R) * .7, (.24, .15, .055)); iris = mix(iris, smooth(20.5, 25, R) * .85, (.015, .025, .035))
    col = np.where((R < I)[..., None], mix(iris, smooth(I - .9, I, R) * .4, (.4, .36, .33)), mix(col, .6 * smooth(I + 3, I, R), (.10, .12, .13))); col = mix(col, smooth(pu + .7, pu - .5, R), (.002, .002, .002))
    sk = np.stack([px.ravel(), py.ravel(), 0 * px.ravel()], 1); ns = noise(sk, (60, 60, 1), 9, 3).reshape(H, W); fold = .5 + .5 * np.sin(py * 95 + ns * 5); skin = np.array([.44, .25, .21]) * (.55 + .5 * ns + .25 * fold)[..., None]; skin = mix(skin, smooth(.2, .1, py), (.28, .05, .045)); skin = skin * ((.105, .125, .13) if dark else 1) + (smooth(.16, .05, py)[..., None] * (.07, .010, .008) if dark else 0); m = px > .77; col = np.where(m[..., None], skin, col); rough = np.where(m, .45, .06 + .10 * smooth(24, 30, R))
    return M.out(), col, rough

FORE_LEAD = np.array([(0, .02), (.35, .085), (.75, .10), (1.12, .05), (1.40, -.06)]); FORE_TRAIL = np.array([(.0, -.09), (.22, -.40), (.52, -.62), (.92, -.66), (1.24, -.44), (1.40, -.06)])
HIND_LEAD = np.array([(0, .03), (.3, .09), (.6, .03), (.78, -.12)]); HIND_TRAIL = np.array([(0, -.07), (.08, -.42), (.30, -.66), (.58, -.58), (.76, -.32), (.78, -.12)])
BOX = dict(fore=(-.02, -.70, 1.44, .13), hind=(-.02, -.70, .82, .13))
def _outline(kind, t0, n): return bez(dict(fore=(FORE_LEAD, FORE_TRAIL), hind=(HIND_LEAD, HIND_TRAIL))[kind][t0], n)
def _uv(kind, p):
    x0, y0, x1, y1 = BOX[kind]; k = 1.46; u = (p[:, 0] - x0) / k; w = (p[:, 1] - y0) / .83; return np.stack([u, .5 + w * .49], 1) if kind == 'fore' else np.stack([u, .005 + w * .49], 1)
def wings_mesh():
    M = Mesh()
    for kind, root, F, nu, nv in (('fore', WING_ROOT, FORE, 21, 9), ('hind', HIND_ROOT, HIND, 13, 9)):
        a, b = _outline(kind, 0, nu), _outline(kind, 1, nu); t = np.linspace(0, 1, nv)[None, :, None]; p = (a[:, None] * (1 - t) + b[:, None] * t).reshape(-1, 2)
        span = p[:, 0] / a[:, 0].max(); z = .045 * np.sin(np.clip(-p[:, 1] / .6, 0, 1) * np.pi) - .10 * span ** 2 + .016 * np.sin(p[:, 0] * 11 + p[:, 1] * 6) * smooth(0, .25, -p[:, 1]) + (.012 if kind == 'hind' else 0)
        v = root + p[:, :1] * F[:, 0] + p[:, 1:] * F[:, 1] + z[:, None] * F[:, 2]; f = grid_faces(nu, nv); W = []
        for x in p[:, 0]:
            if kind == 'hind': W.append({'hindwing': 1.})
            else: q = smooth(.38, .62, x); r = smooth(.83, 1.07, x); W.append({'wing1': 1 - q, 'wing2': q * (1 - r), 'wing3': q * r})
        for S, s in S2: v2, f2 = flip(v, f, s); M.add(v2, f2, _uv(kind, p), w=[{k + S: x for k, x in w.items() if x > .001} for w in W])
        # stout leading-edge rib, textured from the opaque dark strip
        q = bez(np.c_[a, 0 * a[:, 0]], 14); sp = q[:, 0] / a[:, 0].max(); q[:, 2] = -.10 * sp ** 2 + (.012 if kind == 'hind' else 0); pts = root + q @ F.T; pts[0] = root + np.array([-.05, -.05, -.01]); r0 = np.linspace(.019 if kind == 'fore' else .013, .0035, 14); v, f = sweep(pts, r0, 6); W2 = []
        for x in np.r_[np.repeat(q[:, 0], 6), q[0, 0], q[-1, 0]]:
            if kind == 'hind': W2.append({'hindwing': 1.})
            else: g = smooth(.38, .62, x); r = smooth(.83, 1.07, x); W2.append({'wing1': 1 - g, 'wing2': g * (1 - r), 'wing3': g * r})
        uv = np.stack([.70 + .25 * np.r_[np.repeat(sp, 6), 0, 1], np.r_[np.tile(np.arange(6) / 6 * .1 + .1, 14), .1, .1]], 1)
        for S, s in S2: v2, f2 = flip(v, f, s); M.add(v2, f2, uv, w=[{k + S: x for k, x in w.items() if x > .001} for w in W2])
    return M.out()

def wings():
    # paint: 1.46 m across the full 2048 texture width; two wings stacked
    T = 2048; y, x = np.mgrid[0:T, 0:T].astype(np.float32); u = (x + .5) / T; w = 1 - (y + .5) / T; top = w >= .5; lx = u * 1.46 - .02; ly = np.where(top, (w - .5) / .49, (w - .005) / .49) * .83 - .70; P = np.stack([lx.ravel(), ly.ravel(), (top * 3.).ravel()], 1).astype(np.float32); N = lambda *a: noise(P, *a).reshape(T, T)
    img = Image.new('L', (T, T)); D = ImageDraw.Draw(img); mask = Image.new('L', (T, T)); DM = ImageDraw.Draw(mask); px = lambda kind, p: [(q[0] * T, (1 - q[1]) * T) for q in _uv(kind, np.asarray(p, float))]
    marg = np.full((T, T), 9., np.float32)
    for kind in ('fore', 'hind'):
        a, b = _outline(kind, 0, 60), _outline(kind, 1, 60); DM.polygon(px(kind, np.r_[a, b[::-1]]), fill=255); o = np.array([.02, -.02])
        ends = [_outline(kind, 1, 100)[i] for i in ((12, 24, 36, 47, 57, 67, 77, 88) if kind == 'fore' else (14, 30, 45, 60, 76, 90))]
        for i, e in enumerate(ends):
            k = i / (len(ends) - 1); fork = o + (e - o) * .38 + np.array([0, .10 * k + .03]); c = bez([o, o + (fork - o) * .5 + (0, .015), fork, fork + (e - fork) * .5 + (0, .02 * (k - .3)), e], 40); q = px(kind, c)
            for j in range(39): D.line([q[j], q[j + 1]], fill=255, width=int(round(9 - 6 * j / 39)))
            if i: m = .5 + .06 * (i % 3); g0, g1 = o + (e - o) * m, o + (ends[i - 1] - o) * (m - .05); D.line(px(kind, [g0, (g0 + g1) / 2 + (.01, .015), g1]), fill=200, width=3)
    vein = np.asarray(img.filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255; wide = np.asarray(img.filter(ImageFilter.GaussianBlur(14)), np.float32) / 255
    inside = np.asarray(mask) > 127
    from scipy.ndimage import distance_transform_edt as edt
    dist = edt(np.asarray(mask.resize((512, 512))) > 127) * (1.46 / 512); dist = np.asarray(Image.fromarray(dist.astype(np.float32)).resize((T, T), Image.BILINEAR))
    n1 = N(7, 41, 4); n2 = N(28, 42, 3); fine = N(170, 43, 2); eat = .085 * smooth(.42, .80, n1) * 1.4 + .035 * smooth(.45, .7, n2); near = np.clip(vein * 2 + wide * 1.1, 0, 1)
    lead = np.where(top, np.interp(lx, *_outline('fore', 0, 60).T), np.interp(lx, *_outline('hind', 0, 60).T)) - ly + .05 * (n2 - .5); keepl = smooth(.05, .16, lead); eat = eat * keepl
    alpha = inside & ~((dist < eat * (1 - .6 * near))) & ~((N(11, 44, 3) > .795 + .15 * near + .3 * (1 - keepl)) & (np.hypot(lx, ly) > .22)); alpha |= (~top) & (u > .66) & (w < .25)
    base = np.array([.060, .053, .047]) * (.55 + .9 * n1)[..., None]; mix = lambda c, m, k: c * (1 - m[..., None]) + m[..., None] * np.array(k); rr = np.hypot(lx, ly) + .05 * (n1 - .5) + .015 * (n2 - .5)
    for r0, wd, k, a in ((.42, .035, (.020, .017, .016), .8), (.50, .022, (.155, .130, .105), .5), (.98, .05, (.020, .017, .016), .8), (1.07, .03, (.15, .125, .10), .5)):
        q = r0 if kind else r0; d = np.abs(np.where(top, rr, rr * 1.75) - q); base = mix(base, a * smooth(wd, wd * .3, d), k)
    for cx, cy, sc, tp in ((.80, -.26, .085, 1), (.40, -.30, .080, 0)):                    # eye-spots
        ex, ey = lx - cx, ly - cy; e = np.hypot(ex, ey * 1.35) / sc + .10 * (n2 - .5); on = top == bool(tp); base = mix(base, on * smooth(1.25, 1.05, e) * .9, (.012, .010, .010)); base = mix(base, on * smooth(.98, .88, e) * .85, (.30, .235, .15)); base = mix(base, on * smooth(.66, .58, e) * .9, (.10, .028, .018)); base = mix(base, on * smooth(.34, .28, e), (.006, .005, .005))
    base = base * (.62 + .76 * fine)[..., None]; base = mix(base, .55 * smooth(.02, .0, dist), (.02, .017, .015)); base = mix(base, .85 * vein, (.028, .021, .018)); base = mix(base, .6 * smooth(.62, .75, N(4, 46, 4)) * .6, (.022, .020, .020))
    height = vein * 1.0 + .25 * n2 + .12 * fine + .35 * wide; gy, gx = np.gradient(height.astype(np.float32)); nrm = np.stack([-gx * 5, gy * 5, np.ones_like(gx)], -1); nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    return wings_mesh(), base, alpha, nrm

def fur_texture():
    """Four matted locks: wet strands that gather into a few points."""
    T = 1024; q4 = T // 4; img = Image.new('L', (T, T)); D = ImageDraw.Draw(img); sh = Image.new('L', (T, T), 90); D2 = ImageDraw.Draw(sh); r = np.random.default_rng(5)
    for c in range(4):
        x0c = c * q4; pts = [(x0c + q4 * u + r.normal(0, 6), L) for u, L in zip(((.30, .68), (.22, .5, .76), (.42, .72), (.26, .55, .8))[c], r.uniform(.72, .97, 3))]
        for i in range(210):
            u = r.uniform(.06, .94); xs = x0c + q4 * u; px, L = min(pts, key=lambda p: abs(p[0] - xs) + r.normal(0, 14)); stray = r.random() < .10; L = L * r.uniform(.72, 1.0); xe = px + r.normal(0, 3 if not stray else 26); st = abs(r.normal(0, .035)) + .09 * abs(2 * u - 1) ** 3; bend = r.normal(0, 7); tone = int(np.clip(r.normal(105, 60), 15, 255)); t = np.linspace(0, 1, 18); k = t ** .75
            X = xs + (xe - xs) * k + bend * np.sin(np.pi * t) + 5 * np.sin(t * 5 + c) * t; X = np.clip(X, x0c + 5, x0c + q4 - 5); Y = T - 1 - (st + t * (L - st)) * T; q = list(zip(X, Y))
            for j in range(17): wd = 9 if j < 7 else 7 if j < 12 else 4 if j < 15 else 2; D.line([q[j], q[j + 1]], fill=255, width=wd); D2.line([q[j], q[j + 1]], fill=tone, width=max(2, wd - 2))
    a = np.asarray(img.filter(ImageFilter.GaussianBlur(.8)), np.float32) / 255; s = np.asarray(sh.filter(ImageFilter.GaussianBlur(.7)), np.float32) / 255; tip = np.linspace(1, 0, T)[:, None]
    col = np.array([.034, .028, .0245]) * (.25 + 1.55 * s)[..., None] * (.45 + .85 * tip)[..., None]; gy, gx = np.gradient(np.asarray(sh.filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255); nr = np.stack([-gx * 20, 0 * gx, np.ones_like(gx)], -1); nr /= np.linalg.norm(nr, axis=-1, keepdims=True); ro = np.clip(.66 - .75 * np.clip(s - .22, 0, 1) + .08 * (1 - tip), .24, .8); return col, a, nr, ro

def fur(v, f, n, g, weights, hairy, length, spacing, lift, seed, narrow=None):
    """Lay matted locks over a surface, evenly spaced. g: hair direction per vertex; length, spacing in metres per vertex."""
    M = Mesh(); r = np.random.default_rng(seed); NR = []
    A = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) / 2; den = A * (hairy[f].mean(1) > .45) / spacing[f].mean(1) ** 2; N = int(den.sum() * 5); t = r.choice(len(f), N, p=den / den.sum()); b = r.dirichlet((1, 1, 1), N); P = (v[f[t]] * b[..., None]).sum(1); I = f[t, b.argmax(1)]
    from scipy.spatial import cKDTree
    tree = cKDTree(P); dead = np.zeros(N, bool); pick = []
    for i in range(N):                                                             # drop points that crowd one already placed
        if dead[i]: continue
        pick.append(i); dead[tree.query_ball_point(P[i], spacing[I[i]] * .82)] = True
    for i in pick:
        k = I[i]; nn = n[k]; L = length[k] * r.uniform(.75, 1.3); w = max(.030, L * .52) * r.uniform(.85, 1.25) * (1 if narrow is None else narrow[k]); d = g[k] + r.normal(0, .16, 3); d -= nn * (d @ nn); d /= np.linalg.norm(d) + 1e-6; side = np.cross(d, nn); a = r.normal(0, .30); side = side * np.cos(a) + nn * np.sin(a); c = r.integers(4)
        ts = np.array([0, .4, .75, 1.]) if L > .075 else np.array([0, .5, 1.]); m = len(ts); up = lift[k] * (1.5 * ts - 1.0 * ts ** 2); base = P[i] - nn * .002; q = base + ts[:, None] * L * d + up[:, None] * L * nn + (ts ** 2)[:, None] * np.array([0, 0, -.22 * L * lift[k]]); V_ = np.stack([q - side * w / 2, q + side * w / 2], 1).reshape(-1, 3)
        F = np.concatenate([[(2 * j, 2 * j + 1, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 2)] for j in range(m - 1)]); F = F if np.cross(V_[1] - V_[0], V_[3] - V_[0]) @ (nn + .35 * d) > 0 else F[:, ::-1]; M.add(V_, F, np.stack([np.tile([c / 4 + .006, (c + 1) / 4 - .006], m), np.repeat(ts * .985 + .006, 2)], 1), w=weights[k]); NR.append(np.repeat((nn + .30 * d)[None], 2 * m, 0))
    o = M.out(); q = np.concatenate(NR); o['n'] = q / np.linalg.norm(q, axis=1, keepdims=True); return o
