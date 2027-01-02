"""Newent's centre for the films, house by house, from the game's own plots (map/tools/dump_town.mjs): the same fronts, made to be looked at closely.

    blender -b --python townkit.py -- town.json OUTFOLDER [first last]      one .fbx a house, with a material slot for each stuff
    python townkit.py town.json - STILL.png x z yaw [width samples]          a look at it in Blender

Every tile, slate, brace, glazing bar and pane is a thing of its own; walls are plain sheets whose scans come from world position.
Vertex colour: paint or tint, and in alpha a chance number for each piece."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
import real
from real import Bag, beam, slab, _clip
from mathutils import Vector
UP, STOREY0, STOREY1 = Vector((0, 0, 1)), 2.9, 2.55
STUFF = ('brick', 'painted', 'render', 'oak', 'lime', 'stone', 'joinery', 'glass', 'dark', 'clay', 'slate', 'iron', 'sign', 'lead', 'curtain')
class CBag(Bag):
    """A Bag that remembers colours."""
    def __init__(s): super().__init__(); s.c = []; s.tint = (1., 1., 1.)
    def add(s, v, f, uv): super().add(v, f, uv); s.c.append(np.tile((*s.tint, s.r[-1][0]), (len(s.v[-1]), 1)))
    def raw(s, v, f, uv, rnd):
        """Many alike at once: arrays, with a chance number for each vertex."""
        s.v.append(v); s.f += (f + s.n).tolist(); s.uv += uv.reshape(-1, 2).tolist(); s.r.append(rnd); s.c.append(np.c_[np.tile(s.tint, (len(v), 1)), rnd]); s.n += len(v)
    def make(s, name, mat, **k): o = super().make(name, mat, **k); o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.vstack(s.c).astype(np.float32).ravel()); return o
def tiles(bag, o, along, up, length, slope, r, kind='clay', sag=.05, keep=None):
    """Clay tiles or slates over one slope, thousands at once. keep(x, y) says where the roof is, in metres along and up."""
    tw, gauge, tl, th = (.165, .100, .265, .013) if kind == 'clay' else (.255, .205, .42, .007); along, up = np.array(along, float), np.array(Vector(up).normalized()); n = np.cross(along, up); rows, cols = int(slope / gauge) + 1, int(length / tw) + 2; R_, C_ = np.meshgrid(np.arange(rows), np.arange(cols), indexing='ij'); x = ((C_ - (R_ % 2) * .5) * tw).ravel(); y = (R_ * gauge).ravel() - .02; k = (x > -tw * .55) & (x < length - tw * .4); k &= keep(x + tw / 2, y) if keep else True; x, y = x[k], y[k]; N = len(x)
    if not N: return
    w = tw - .004 - .004 * r.random(N); y = y + r.normal(0, .003, N) - np.where(r.random(N) < .005, .035, 0); lift = .016 + abs(r.normal(0, .003, N)) - sag * np.sin(np.pi * np.clip(x / length, 0, 1)) * np.sin(np.pi * np.clip(y / slope, 0, 1)) - .012 * np.sin(x * 1.7 + y * 2.3 + r.random() * 6); a, b, c = r.normal(0, .012, N), r.normal(0, .010, N), .105 + r.normal(0, .008, N); c = c if kind == 'clay' else c * .45; cam = .004 + .004 * r.random(N) if kind == 'clay' else np.zeros(N); O = np.array(o, float) + x[:, None] * along + y[:, None] * up + lift[:, None] * n; ux = along + up * a[:, None] + n * b[:, None]; uy = up - along * a[:, None] - n * c[:, None]; V = np.empty((N, 9, 3))
    for i, q in enumerate((0, .5, 1)):
        z = (cam * (1 - (2 * q - 1) ** 2))[:, None]; e = O + ux * (w * q)[:, None]; V[:, i] = e + n * z; V[:, 3 + i] = e + uy * tl + n * z; V[:, 6 + i] = e + n * (z - th)
    F = np.array([(0, 1, 4, 3), (1, 2, 5, 4), (6, 7, 1, 0), (7, 8, 2, 1)]); cell = np.stack([r.integers(16, size=N) / 16 + .012, r.integers(8, size=N) / 8.2 + .02], 1); U = np.array([((0, 0), (.5, 0), (.5, 1), (0, 1)), ((.5, 0), (1, 0), (1, 1), (.5, 1)), ((0, 0), (.5, 0), (.5, .1), (0, .1)), ((.5, 0), (1, 0), (1, .1), (.5, .1))]) * (.045, .085); bag.raw(V.reshape(-1, 3), (np.arange(N)[:, None, None] * 9 + F).reshape(-1, 4), cell[:, None, None] + U, np.repeat(r.random(N), 9))
class House:
    def __init__(s, p):
        s.p, s.r = p, np.random.default_rng(p['seed']); real.R = s.r; s.at = Vector((p['x'], -p['z'], p['y'])); s.ux = Vector((p['dx'], -p['dz'], 0)); s.n = s.ux.cross(UP); s.b = {k: CBag() for k in STUFF}; s.W, s.D = p['w'], p['depth']; s.build()
    def P(s, x, z, d=0.): return s.at + s.ux * x + UP * z + s.n * d
    def col(s, k, c): g = 2.2 if k in ('joinery', 'sign', 'curtain') else 1.5; s.b[k].tint = tuple(max(q, 0) ** g for q in c[:3]) if c and k != 'iron' else tuple(c[:3]) if c else (1., 1., 1.); return s.b[k]
    def box(s, k, x0, x1, z0, z1, d0, d1, c=None):
        """x along the front, z up, d outward from the wall."""
        b = s.col(k, c); w, h, t = x1 - x0, z1 - z0, d1 - d0; u, n = s.ux, s.n; slab(b, s.P(x0, z0, d1), u, UP, w, h, 0); slab(b, s.P(x0, z0, d0), n, UP, t, h, 0); slab(b, s.P(x1, z0, d1), -n, UP, t, h, 0); slab(b, s.P(x0, z1, d1), u, -n, w, t, 0); slab(b, s.P(x0, z0, d0), u, n, w, t, 0)
    def wall(s, k, x0, x1, z0, z1, d, holes, c, deep=.14):
        b = s.col(k, c); H = [o for o in holes if o[0] < x1 and o[1] > x0 and o[2] < z1 and o[3] > z0]; xs = sorted({x0, x1, *[min(max(q, x0), x1) for o in H for q in o[:2]]}); zs = sorted({z0, z1, *[min(max(q, z0), z1) for o in H for q in o[2:4]]})
        for a, e in zip(xs, xs[1:]):
            for f, g in zip(zs, zs[1:]):
                if e - a > 1e-4 and g - f > 1e-4 and not any(o[0] < (a + e) / 2 < o[1] and o[2] < (f + g) / 2 < o[3] for o in H): slab(b, s.P(a, f, d), s.ux, UP, e - a, g - f, 0)
        for o in H:
            w, h = o[1] - o[0], o[3] - o[2]; slab(b, s.P(o[0], o[2], d), -s.n, UP, deep, h, 0); slab(b, s.P(o[1], o[2], d - deep), s.n, UP, deep, h, 0); slab(b, s.P(o[0], o[3], d - deep), s.ux, s.n, w, deep, 0)
    def window(s, o, d, bars, trim, sill=True, deep=.11):
        x0, x1, z0, z1 = o[:4]; w, h = x1 - x0, z1 - z0; c = trim or (.86, .84, .76); nx, nz = bars; J = lambda a, b, e, f, k, t=.035: s.box('joinery', a, b, e, f, d - k - t, d - k, c)
        if sill: s.box('stone', x0 - .08, x1 + .08, z0 - .09, z0, d - deep, d + .06)
        J(x0, x0 + .05, z0, z1, deep - .035, .07); J(x1 - .05, x1, z0, z1, deep - .035, .07); J(x0, x1, z1 - .05, z1, deep - .035, .07); sash = nz % 2 == 0; mid = z0 + h * .5
        parts = ((z0, mid + .02, deep + .035), (mid - .02, z1 - .03, deep)) if sash else ((z0, z1 - .03, deep),); rows = nz // 2 if sash else nz
        for a, b, k in parts:
            J(x0 + .05, x0 + .095, a, b, k); J(x1 - .095, x1 - .05, a, b, k); J(x0 + .05, x1 - .05, a, a + (.065 if a == z0 else .04), k); J(x0 + .05, x1 - .05, b - .04, b, k); gx0, gx1 = x0 + .09, x1 - .09
            for i in range(1, nx): x = gx0 + (gx1 - gx0) * i / nx; J(x - .009, x + .009, a, b, k + .006, .024)
            for j in range(1, rows): z = a + (b - a) * j / rows; J(gx0, gx1, z - .009, z + .009, k + .006, .024)
            g = s.b['glass']; g.tint = (1, 1, 1)
            for i in range(nx):
                for j in range(rows): t = s.r.normal(0, .008, 2); slab(g, s.P(gx0 + (gx1 - gx0) * i / nx, a + (b - a) * j / rows, d - k - .02), (s.ux + s.n * t[0]).normalized(), (UP + s.n * t[1]).normalized(), (gx1 - gx0) / nx, (b - a) / rows, 0)
        slab(s.col('dark', None), s.P(x0 - .2, z0 - .2, d - .9), s.ux, UP, w + .4, h + .4, 0)
        if s.r.random() < .75: # a curtain drawn part of the way, in folds
            cl = s.r.choice([0, 1, 2]); cc = [(.72, .68, .58), (.55, .30, .26), (.42, .48, .42), (.80, .78, .72)][s.r.integers(4)]; b = s.col('curtain', cc)
            for sd in (0, 1):
                ww = w * s.r.uniform(.18, .34); m = 16; xs = np.linspace(0, ww, m + 1); ph = s.r.random() * 6; V = [s.P((x0 + x) if sd == 0 else (x1 - x), z, d - .30 - .025 * math.sin(x * 95 + ph)) for z in (z0 - .05, z1) for x in xs]; b.add(V, [[i, i + 1, m + 2 + i, m + 1 + i] for i in range(m)], [[(xs[i], 0), (xs[i + 1], 0), (xs[i + 1], h), (xs[i], h)] for i in range(m)])
    def door(s, o, d, c, light=True):
        x0, x1, z0, z1 = o[:4]; w = x1 - x0; c = c or [(.05, .09, .07), (.10, .02, .025), (.03, .04, .09), (.02, .02, .022), (.20, .13, .07)][s.r.integers(5)]; t = z1 - .34 if light and z1 - z0 > 2. else z1; f = (.86, .84, .76); s.box('joinery', x0, x0 + .06, z0, z1, d - .2, d - .09, f); s.box('joinery', x1 - .06, x1, z0, z1, d - .2, d - .09, f); s.box('joinery', x0, x1, z1 - .06, z1, d - .2, d - .09, f); a, b = x0 + .06, x1 - .06; s.box('joinery', a, b, z0, t, d - .19, d - .155, c); m = (a + b) / 2
        for x in (a + .10, m + .03): # six panels, sunk in raised mouldings
            ww = (b - a) / 2 - .13
            for q0, q1 in ((.08, .30), (.36, .72), (.78, .95)): u0, u1 = z0 + (t - z0) * q0, z0 + (t - z0) * q1; [s.box('joinery', *e, d - .155, d - .143, c) for e in ((x, x + ww, u0, u0 + .018), (x, x + ww, u1 - .018, u1), (x, x + .018, u0, u1), (x + ww - .018, x + ww, u0, u1))]; s.box('joinery', x + .05, x + ww - .05, u0 + .05, u1 - .05, d - .155, d - .147, c)
        s.box('iron', b - .09, b - .06, z0 + 1.0, z0 + 1.05, d - .155, d - .11, (.55, .42, .16)); s.box('iron', m - .02, m + .02, z0 + 1.32, z0 + 1.46, d - .155, d - .125, (.55, .42, .16)); s.box('iron', m - .12, m + .12, z0 + .94, z0 + .98, d - .155, d - .148, (.55, .42, .16))
        if t < z1: s.box('joinery', a, b, t, t + .05, d - .19, d - .13, f); slab(s.col('glass', None), s.P(a, t + .05, d - .16), s.ux, UP, b - a, z1 - t - .1, 0); slab(s.col('dark', None), s.P(a, t, d - .6), s.ux, UP, b - a, .4, 0)
        s.box('stone', x0 - .12, x1 + .12, z0 - .17, z0, d - .2, d + .30)
    def letters(s, text, x, z, d, h, wmax, c, bold=True):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = text; cu.size = h * 1.35; cu.align_x, cu.align_y = 'CENTER', 'CENTER'; cu.extrude = .004; cu.resolution_u = 3; f = os.environ.get('SIGNFONT')
        if f and os.path.exists(f): cu.font = bpy.data.fonts.load(f, check_existing=True)
        o = bpy.data.objects.new('t', cu); me = bpy.data.meshes.new_from_object(o); v = np.array([q.co for q in me.vertices]).reshape(-1, 3)
        if len(v): k = min(1., wmax / max(np.ptp(v[:, 0]), .01)); V = [s.P(x + q[0] * k, z + q[1] * k, d + q[2]) for q in v]; F = [list(q.vertices) for q in me.polygons]; s.col('sign', c).add(V, F, [[(v[i][0], v[i][1]) for i in q] for q in F])
        bpy.data.objects.remove(o); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
    def shop(s, top, p):
        W, r = s.W, s.r; c = p.get('front') or [(.05, .10, .08), (.30, .07, .09), (.10, .12, .25), (.75, .72, .62)][r.integers(4)]; l, e = .22, W - .22; left = r.random() < .5; dw = .98; dx = l + .28 if left else e - .28 - dw; wx0, wx1 = (dx + dw + .16, e - .26) if left else (l + .26, dx - .16); hd = top - .95; J = lambda *a: s.box('joinery', *a, c)
        for x in (l, e - .2): J(x, x + .2, 0, top - .72, 0, .15); J(x - .015, x + .215, 0, .26, 0, .175); J(x - .02, x + .22, top - .80, top - .72, 0, .19); J(x - .01, x + .21, top - .72, top - .22, 0, .24); J(x + .05, x + .15, .36, top - .92, .15, .162)
        J(l + .2, e - .2, top - .74, top - .24, 0, .12); J(l - .06, e + .06, top - .24, top - .19, 0, .30); J(l - .10, e + .10, top - .19, top - .13, 0, .36); s.box('lead', l - .11, e + .11, top - .13, top - .115, 0, .37); lum = sum(c[:3]) / 3; s.letters(p['shop'], W / 2, top - .49, .122, .24, W - 1.2, (.86, .80, .62) if lum < .5 else (.06, .06, .07)); J(l + .2, e - .2, hd, top - .74, -.02, .06)
        J(wx0, wx1, 0, .52, -.02, .05); n = max(1, round((wx1 - wx0) / 1.0))
        for i in range(max(2, int((wx1 - wx0) / .55))): m = max(2, int((wx1 - wx0) / .55)); a = wx0 + (wx1 - wx0) * i / m; J(a + .05, a + (wx1 - wx0) / m - .05, .12, .44, .05, .062)
        J(wx0 - .03, wx1 + .03, .52, .58, -.05, .11)
        for i in range(n + 1): x = wx0 + (wx1 - wx0) * i / n; J(x - .025, x + .025, .58, hd, -.06, .02)
        J(wx0, wx1, hd - .42, hd - .38, -.05, .01)
        for i in range(n): a, b = wx0 + (wx1 - wx0) * i / n, wx0 + (wx1 - wx0) * (i + 1) / n; [slab(s.col('glass', None), s.P(a, q0, -.03), (s.ux + s.n * r.normal(0, .003)).normalized(), UP, b - a, q1 - q0, 0) for q0, q1 in ((.58, hd - .4), (hd - .38, hd))]
        s.box('joinery', wx0, wx1, .50, .54, -.75, -.03, (.55, .45, .32)); slab(s.col('dark', None), s.P(l, 0, -2.4), s.ux, UP, e - l, top, 0); cc = (.62, .58, .50); s.box('render', l, l + .02, 0, top, -2.4, 0, cc); s.box('render', e - .02, e, 0, top, -2.4, 0, cc); s.box('render', l, e, top - .75, top - .70, -2.4, 0, cc); s.box('oak', l, e, -.02, .03, -2.4, -.0)
        for i in range(int((wx1 - wx0) / .28)): # things in the window
            x = wx0 + .16 + i * .28 + r.normal(0, .03); q = r.random(); h = .12 + .24 * r.random(); s.box(['joinery', 'oak', 'curtain'][r.integers(3)], x - .05 - .05 * q, x + .05 + .05 * q, .54, .54 + h, -.34 - .2 * q, -.22 - .1 * q, tuple(r.uniform(.12, .8, 3) * (1, .85, .7)))
        s.door((dx, dx + dw, .06, hd), .06, c if lum < .6 else None)
        for a, b in ((l + .2, min(wx0, dx) - .0), (max(wx1, dx + dw), e - .2), ((dx + dw, wx0) if left else (wx1, dx))): J(a, b, 0, hd, -.02, .05)
    def timber(s, x0, x1, z0, z1, d, holes, close):
        o = s.b['oak']; r = s.r; q = lambda x, z, k=0.: s.P(x, z, d + k); beam(o, q(x0, z0 + .10, .01), q(x1, z0 + .10, .01), .2, .16, s.n, .010); beam(o, q(x0, z1 - .08, .01), q(x1, z1 - .08, .01), .18, .16, s.n, .010); n = max(2, round((x1 - x0) / (.55 if close else 1.05))); free = lambda x: not any(h[0] - .10 < x < h[1] + .10 for h in holes)
        for h in holes:
            for x in (h[0] - .07, h[1] + .07): beam(o, q(x, z0 + .18), q(x, z1 - .16), .14, .14, s.n, .008)
            for z in (h[2] - .07, h[3] + .07): beam(o, q(h[0], z), q(h[1], z), .13, .14, s.n, .006)
        for i in range(n + 1):
            x = min(max(x0 + (x1 - x0) * i / n, x0 + .10), x1 - .10)
            if free(x): beam(o, q(x, z0 + .18), q(x + r.normal(0, .012), z1 - .16), .22 if i in (0, n) else .15 + .03 * r.random(), .15, s.n, .010)
        zm = (z0 + z1) / 2; ed = sorted([x0, *[h[k] for h in holes for k in (0, 1)], x1])
        for a, b in zip(ed[::2], ed[1::2]):
            if b - a > .4: beam(o, q(a + .1, zm), q(b - .1, zm), .13, .13, s.n, .007)
        if not close and x1 - x0 > 3:
            for a, sg in ((x0 + .15, 1), (x1 - .15, -1)):
                if free(a + sg * .45): beam(o, q(a, z1 - .9, .004), q(a + sg * .75, z0 + .2, .004), .14, .13, s.n, .008, .03)
    def lintel(s, o, d, p):
        c = p.get('lintel', 0)
        if c is None: return
        x0, x1, z = o[0], o[1], o[3]; k = 'joinery' if c else 'stone'; c = c or None; t = d + .012
        if p.get('keystones') or not c: # splayed blocks, the middle one tall
            n = 5; m = (x0 + x1) / 2
            for i in range(n): a, b = x0 - .10 + (x1 - x0 + .2) * i / n, x0 - .10 + (x1 - x0 + .2) * (i + 1) / n; h = .36 if i == 2 else .27; e = .14; f = lambda x, top: m + (x - m) * (1 + e * top); V = [s.P(f(a, 0) + .002, z, t), s.P(f(b, 0) - .002, z, t), s.P(f(b, 1) - .002, z + h, t), s.P(f(a, 1) + .002, z + h, t)]; w = [q - s.n * .06 for q in V]; b_ = s.col(k, c); b_.add(V + w, [[0, 1, 2, 3], [4, 5, 1, 0], [3, 2, 6, 7], [1, 5, 6, 2], [4, 0, 3, 7]], [[(a, 0), (b, 0), (b, h), (a, h)]] * 5)
        else: s.box(k, x0 - .14, x1 + .14, z, z + .25, d - .02, d + .02, c)
        if p.get('surrounds'): s.box(k, x0 - .16, x0, o[2] - .05, z, d, d + .05, c); s.box(k, x1, x1 + .16, o[2] - .05, z, d, d + .05, c); s.box(k, x0 - .26, x1 + .26, z + .27, z + .36, d, d + .18, c)
    def bay(s, x, w, z0, z1, d, trim, roof=True):
        """A bow window: five lights on a curve, with a panelled apron and a lead roof."""
        n = 5; a = np.linspace(-1, 1, n + 1) * math.radians(38); R = w / 2 / math.sin(math.radians(38)); pts = [(x + R * math.sin(t), d + R * (math.cos(t) - math.cos(a[0])) + .06) for t in a]; c = trim or (.86, .84, .76); b, g = s.col('joinery', c), s.col('glass', None)
        for (xa, da), (xb, db) in zip(pts, pts[1:]):
            A, B = s.P(xa, 0, da), s.P(xb, 0, db); u = (B - A).normalized(); L = (B - A).length; m = u.cross(UP); q = lambda k, h, dd=0.: A + u * k + UP * h + m * dd; bar = lambda k0, k1, h0, h1, dd=0.: (slab(b, q(k0, h0, dd), u, UP, k1 - k0, h1 - h0, .05))
            bar(0, L, z0 - .55, z0, 0.); bar(.05, L - .05, z0 - .48, z0 - .08, .012); bar(-.01, L + .01, z0 - .02, z0 + .05, .05); bar(-.01, L + .01, z1 - .06, z1 + .14, .04); bar(-.03, .03, z0, z1); bar(L - .03, L + .03, z0, z1)
            for i in (1, 2, 3): bar(.03, L - .03, z0 + (z1 - z0) * i / 4 - .01, z0 + (z1 - z0) * i / 4 + .01, -.01)
            bar(L / 2 - .009, L / 2 + .009, z0, z1, -.01)
            for i in range(4):
                for j in range(2): slab(g, q(L * j / 2, z0 + (z1 - z0) * i / 4, -.03), (u + m * s.r.normal(0, .01)).normalized(), UP, L / 2, (z1 - z0) / 4, 0)
        ld = s.col('lead', None); top = [s.P(x, z1 + .42, d)] + [s.P(q[0] * 1. + (q[0] - x) * .06, z1 + .14, q[1] + .06) for q in pts]; [ld.add([top[0], top[i + 1], top[i + 2]], [[0, 1, 2]], [[(0, 1), (0, 0), (1, 0)]]) for i in range(n)]; slab(s.col('dark', None), s.P(x - w / 2, z0 - .5, d - .8), s.ux, UP, w, z1 - z0 + .5, 0)
    def chimney(s, x, d, z, h, k, c):
        w, t = .78, .52; s.box(k, x - w / 2, x + w / 2, z - 1.2, z + h, d - t / 2, d + t / 2, c)
        for i, e in enumerate((.03, .06, .06)): s.box(k, x - w / 2 - e, x + w / 2 + e, z + h + i * .075, z + h + i * .075 + .075, d - t / 2 - e, d + t / 2 + e, c)
        s.box('lead', x - w / 2 - .05, x + w / 2 + .05, z + h + .225, z + h + .26, d - t / 2 - .05, d + t / 2 + .05); a = np.linspace(0, 2 * math.pi, 17)[:-1]
        for i in range(s.r.integers(2, 4)):
            cx = x - .24 + .24 * i; b = s.col('clay', (1.05, .8, .62)); H = .34 + .16 * s.r.random(); prof = ((.10, 0), (.115, .03), (.10, .06), (.088, H - .06), (.108, H - .04), (.105, H), (.075, H), (.07, H - .15)); V = [s.P(cx + q * math.cos(t), z + h + .24 + e, d + q * math.sin(t)) for q, e in prof for t in a]; b.add(V, [[j * 16 + i_, j * 16 + (i_ + 1) % 16, j * 16 + 16 + (i_ + 1) % 16, j * 16 + 16 + i_] for j in range(len(prof) - 1) for i_ in range(16)], [[(.3 + i_ * .002, .3), (.302 + i_ * .002, .3), (.302 + i_ * .002, .31), (.3 + i_ * .002, .31)] for j in range(len(prof) - 1) for i_ in range(16)])
    def pipe(s, pts, r_, k='iron', c=(.03, .032, .035), seg=10):
        b = s.col(k, c)
        for A, B in zip(pts, pts[1:]): A, B = Vector(A), Vector(B); t = (B - A).normalized(); u = t.orthogonal().normalized(); v = t.cross(u); V = [q + (u * math.cos(e) + v * math.sin(e)) * r_ for q in (A, B) for e in np.linspace(0, 2 * math.pi, seg + 1)[:-1]]; b.add(V, [[i, (i + 1) % seg, seg + (i + 1) % seg, seg + i] for i in range(seg)], [[(0, 0), (.1, 0), (.1, 1), (0, 1)]] * seg)
    def dormer(s, x, H, d, pitch, p, wk, c):
        w, h = 1.15, 1.05; dz = .0; s.wall(wk, x - w / 2 - .12, x + w / 2 + .12, H - .3, H + h + .1, d, [(x - w / 2, x + w / 2, H, H + h)], c, .08); s.window((x - w / 2, x + w / 2, H, H + h), d, (2, 3), p.get('trim'), deep=.05); back = (h + .8) / pitch; b = s.col(wk, c)
        for sg in (-1, 1): e = x + sg * (w / 2 + .12); V = [s.P(e, H - .3, d), s.P(e, H + h + .1, d), s.P(e, H + h + .1, d - (h + .4) / pitch)]; b.add(V, [[0, 1, 2] if sg < 0 else [2, 1, 0]], [[(0, 0), (0, h), (1, h)]])
        rz = H + h + .1; g = .62; top = s.P(x, rz + g, d); b.add([s.P(x - w / 2 - .12, rz, d), s.P(x + w / 2 + .12, rz, d), top], [[0, 1, 2]], [[(0, 0), (1, 0), (.5, .5)]]); half = w / 2 + .30; L = math.hypot(half, g * half / (w / 2 + .12)); kind = 'clay' if p['roof'] == 'clay' else 'slate'; rs = g / (w / 2 + .12)
        for sg in (-1, 1): e = s.P(x + sg * half, rz + g - rs * half, d + .22); upv = (s.P(x, rz + g, d + .22) - e).normalized(); al = -s.n if sg > 0 else s.n; o = e if sg > 0 else e - s.n * (back + .22); tiles(s.col(kind, None), o, al, upv, back + .22, L, s.r, kind, 0.); a = s.P(x + sg * half, rz + g - rs * half - .05, d + .2); beam(s.b['oak'] if p['wall'] == 'timber' else s.col('joinery', p.get('trim') or (.8, .78, .7)), a, s.P(x, rz + g - .02, d + .2), .15, .03, s.n, .002)
    def build(s):
        p, r, W, D = s.p, s.r, s.W, s.D; G = p.get; wk = {'brick': 'brick', 'whitebrick': 'painted', 'plaster': 'render', 'timber': 'lime', 'stone': 'stone'}[p['wall']]; c = G('paint') or {'painted': (1.02, 1., .95), 'render': (1., .95, .84), 'lime': (1., .98, .92)}.get(wk) or tuple(r.uniform(.88, 1.06, 3)); top0 = STOREY0; H = top0 + (p['storeys'] - 1) * STOREY1 + (-.15 if p['storeys'] == 3 else .15) + G('tall', 0); jet = G('jetty', 0); trim = G('trim'); low = 'render' if p['wall'] == 'timber' else wk; gh, bows = [], []
        if G('ground'):
            U = W / len(G('ground'))
            for i, q in enumerate(G('ground')):
                x = U * (i + .5); w = dict(w=min(1.1, U - .3), d=.95, a=min(2.7, U - .25), b=min(2.3, U - .2)).get(q)
                if q == 'b': bows.append((x, w, .95, 2.3))
                elif w: gh.append((x - w / 2, x + w / 2, dict(w=.85, d=.1, a=-.3)[q], dict(w=2.3, d=2.3, a=2.5)[q], q))
        elif not G('shop'): dx = W * .2 if r.random() < .5 else W * .72; gh.append((dx, dx + .95, .1, 2.3, 'd')); wx = W * .62 if dx < W / 2 else W * .3; gh.append((wx - .55, wx + .55, .9, 2.25, 'w'))
        hole = [(.22, W - .22, -.3, top0 - .2)] if G('shop') else []; s.wall(low, 0, W, -1.6, top0, 0, gh + hole, c); fk, fc, fy = ('render', G('base'), .55) if G('base') else ('stone', None, .35)
        for a, b in zip([0, *sorted(q for o in gh + hole if o[2] < fy for q in o[:2])][::2], [*sorted(q for o in gh + hole if o[2] < fy for q in o[:2]), W][::2]): (b - a > .05) and s.box(fk, a, b, -1.6, fy, 0, .045, fc)
        for o in gh:
            if o[4] == 'd': s.door(o, 0, G('door'))
            elif o[4] == 'w': s.window(o, 0, (2, 4) if p['wall'] != 'timber' else (3, 3), trim)
            else: s.box('dark', o[0], o[1], -.3, 2.5, -D + .1, -D + .12); s.box(low, o[0] - .02, o[0], -.3, 2.5, -D, -.1, c); s.box(low, o[1], o[1] + .02, -.3, 2.5, -D, -.1, c); s.box('oak', o[0], o[1], 2.5, 2.56, -D, 0)
            if o[4] == 'd' and G('doorcase'):
                t = trim or (.88, .86, .8); [s.box('joinery', x, x + .16, 0, o[3] + .05, 0, .11, t) or s.box('joinery', x - .02, x + .18, o[3] - .02, o[3] + .05, 0, .15, t) or s.box('joinery', x - .02, x + .18, 0, .2, 0, .14, t) for x in (o[0] - .18, o[1] + .02)]; s.box('joinery', o[0] - .22, o[1] + .22, o[3] + .05, o[3] + .30, 0, .13, t); s.box('joinery', o[0] - .32, o[1] + .32, o[3] + .30, o[3] + .38, 0, .32, t)
            elif G('ground') and p['wall'] != 'timber' and o[4] != 'a': s.lintel(o, 0, p)
            if o[4] == 'd' and G('steps'): [s.box('stone', o[0] - .3 - i * .15, o[1] + .3 + i * .15, -.6, .02 - i * .13, 0, .55 + i * .27) for i in range(3)]
        for x, w, a, b in bows: s.bay(x, w, a, b, 0, trim)
        if G('shop'): s.shop(top0, p)
        elif p['wall'] == 'timber': s.timber(0, W, .35, top0, 0, gh, False)
        if p['wall'] != 'timber' and not G('shop') and G('band') is not False: s.box('joinery' if G('band') else 'stone', 0, W, top0 - .08, top0 + .06, 0, .05, G('band') or None)
        up, n = [], G('windows') or (1 if W < 5.2 else max(2, round(W / 2.5)))
        for k in range(1, p['storeys']):
            z0 = top0 + (k - 1) * STOREY1 + .62; wh = 1.15 if k == 2 or p['wall'] == 'timber' else 1.5; ww = 1.25 if p['wall'] == 'timber' else .95
            for i in range(n):
                x = W * (i + .5) / n
                if G('bays') and k == 1: s.bay(x, min(p['bays'], W / n - .3), z0, z0 + wh, jet, trim); continue
                up.append((x - ww / 2, x + ww / 2, z0, z0 + wh, k))
        s.wall(wk, 0, W, top0, H, jet, up, c)
        if jet: [beam(s.b['oak'], s.P(x, top0 - .09, -.5), s.P(x, top0 - .09, jet + .06), .13, .17, (0, 0, 1), .004) for x in np.arange(.15, W, .42)]; [slab(s.col(wk, c), s.P(x, top0, jet if q else 0), -s.n if q else s.n, UP, jet, H - top0, 0) for x, q in ((0, 0), (W, 1))]; beam(s.b['oak'], s.P(0, top0 + .02, jet), s.P(W, top0 + .02, jet), .24, .2, s.n)
        for o in up:
            s.window(o, jet, tuple(G('bars') or ((3, 3) if p['wall'] == 'timber' else (3, 4))), trim)
            if p['wall'] in ('brick', 'whitebrick'): s.lintel(o, jet, p)
        if p['wall'] == 'timber': [s.timber(0, W, top0 + (k - 1) * STOREY1, H if k == p['storeys'] - 1 else top0 + k * STOREY1, jet, [o for o in up if o[4] == k], r.random() < .6) for k in range(1, p['storeys'])]
        if G('quoins') or (p['wall'] == 'plaster' and p['storeys'] == 3): [s.box('stone', x, x + (.42 if (i + (x > 1)) % 2 else .28), z, z + .325, jet - .01, jet + .035) if x < 1 else s.box('stone', W - (.42 if i % 2 else .28), W, z, z + .325, jet - .01, jet + .035) for i, z in enumerate(np.arange(.4, H - .3, .34)) for x in (0., W)]
        rise = min(4.2, D / 2 * (.62 if G('hipped') else 1.02)); half = (jet + D) / 2; zm = (jet - D) / 2; apex = H + rise; w_ = s.col(wk if p['wall'] != 'timber' else 'lime', c)
        for x in (0, W): f = s.n if x == 0 else -s.n; slab(w_, s.P(x, -1.6, -D if x == 0 else 0), f, UP, D, H + 1.6, 0); V = [s.P(x, H, -D), s.P(x, H, jet), s.P(x, apex - .06, zm)]; G('hipped') or w_.add(V, [[0, 1, 2] if x == 0 else [2, 1, 0]], [[(0, 0), (D, 0), (D / 2, rise)]])
        slab(w_, s.P(W, -1.6, -D), -s.ux, UP, W, H + 1.6, 0); kind = p['roof'] if p['roof'] in ('clay', 'slate') else 'clay'; ov = .28; e0, e1 = (-.16 if p['first'] else 0), (W + .16 if p['last'] else W); L = math.hypot(half, rise); ef = ov * rise / half
        for front in (True, False):
            sg = 1 if front else -1; ed = jet if front else -D; upv = (s.n * -sg * half + UP * rise).normalized(); o = s.P(e0 if front else e1, H - ef, ed + sg * ov); al = s.ux if front else -s.ux; SL = L * (1 + ov / half); keep = None
            if G('hipped'): Wd = e1 - e0; keep = lambda x, y, Wd=Wd, SL=SL: (x > y / SL * half) & (x < Wd - y / SL * half)
            elif G('cross') and front: gw = min(W - .25, rise / .56); keep = lambda x, y, gw=gw: np.abs(x + e0 - W / 2) > gw / 2 - (y * rise / SL - ef) / .55 / 2 * 1.0 - .1
            tiles(s.col(kind, None), o, al, upv, e1 - e0, SL, r, kind, G('sag', .07) * .6, keep); sl = s.col('dark', None); lo = .16 if G('old') else .03; a = s.P(e0, H - ef - lo, ed + sg * ov); b = s.P(e1, H - ef - lo, ed + sg * ov); (G('hipped')) or sl.add([a, b, s.P(e1, apex - .01 - lo, zm), s.P(e0, apex - .01 - lo, zm)], [[0, 1, 2, 3]], [[(0, 0)] * 4])
        if G('hipped'):
            for x, sg in ((e0, 1), (e1, -1)): upv = (s.ux * sg * half + UP * rise).normalized(); al = -s.n if sg < 0 else s.n; o = s.P(x, H - ef, -D - ov if sg > 0 else jet + ov); Wd = D + jet + 2 * ov; SL = L * (1 + ov / half); tiles(s.col(kind, None), o, al, upv, Wd, SL, r, kind, 0., lambda x, y, Wd=Wd, SL=SL: (x > y / SL * Wd / 2) & (x < Wd - y / SL * Wd / 2))
        a, b = (e0 + half, e1 - half) if G('hipped') else (e0, e1); rb = s.col('clay', None if kind == 'clay' else (.62, .62, .66)); x = a
        while x < b - .05: # ridge tiles
            V = [s.P(min(x + e, b), apex + .01 + .10 * math.sin(t) + (.012 if e else 0) + r.normal(0, .001), zm + .13 * math.cos(t)) for t in np.linspace(.3, math.pi - .3, 8) for e in (0, .325)]; u0 = r.random(); rb.add(V, [[k * 2, k * 2 + 2, k * 2 + 3, k * 2 + 1] for k in range(7)], [[(u0, k / 90), (u0, k / 90 + .01), (u0 + .05, k / 90 + .01), (u0 + .05, k / 90)] for k in range(7)]); x += .32
        if G('dormers'): [s.dormer(W * (i + .5) / p['dormers'], H + rise * .24 - .12, jet - half * .24, rise / half, p, wk if p['wall'] != 'timber' else 'lime', c) for i in range(p['dormers'])]
        if G('cornice'): cc = p['cornice']; s.box('joinery', 0, W, H - .30, H - .22, jet, jet + .10, cc); s.box('joinery', 0, W, H - .12, H - .02, jet, jet + .26, cc); [s.box('joinery', x, x + .11, H - .22, H - .12, jet, jet + .20, cc) for x in np.arange(.05, W - .1, .24)]
        if G('parapet'):
            m = p['parapet'] if p['parapet'] > 1 else 0; z = H + .75; s.box(wk, 0, W, H, z, jet - .24, jet, c); s.box('stone', -.03, W + .03, z, z + .09, jet - .28, jet + .05)
            for i in range(m): U = W / m; x = U * (i + .5); h = U * .62; b_ = s.col(wk, c); b_.add([s.P(x - U / 2, z, jet), s.P(x + U / 2, z, jet), s.P(x, z + h, jet)], [[0, 1, 2]], [[(0, 0), (U, 0), (U / 2, h)]]); b_.add([s.P(x - U / 2, z, jet - .24), s.P(x + U / 2, z, jet - .24), s.P(x, z + h, jet - .24)], [[2, 1, 0]], [[(0, 0), (U, 0), (U / 2, h)]]); [beam(s.col('stone', None), s.P(x + q * U / 2, z + .03, jet - .12), s.P(x, z + h + .04, jet - .12), .34, .09, (s.ux * q * h + UP * U / 2).normalized(), .002) for q in (-1, 1)]
        if G('cross') or G('gable'):
            gw = min(W - .25, rise / .56) if G('cross') else min(3.6, W * .5); m = W / 2; gz = H + gw * .55; pl = G('cross') == 'plain'; fk = wk if pl else 'lime'; b_ = s.col(fk, c); wn = [(m - .45, m + .45, H + .35, H + 1.35)] if pl and gz - H > 2 else []; b_.add([s.P(m - gw / 2, H - .05, jet + .02), s.P(m + gw / 2, H - .05, jet + .02), s.P(m, gz, jet + .02)], [[0, 1, 2]], [[(0, 0), (gw, 0), (gw / 2, gz - H)]]); bk = half + jet if G('cross') else half * .8; LL = math.hypot(gw / 2 + .25, gw * .55 * (gw / 2 + .25) / (gw / 2)); lo = gz - (gw / 2 + .25) * 1.1
            for sg in (-1, 1): e = s.P(m + sg * (gw / 2 + .25), lo, jet + .30); t = s.P(m, gz, jet + .30); al = -s.n if sg > 0 else s.n; o = e if sg > 0 else e - s.n * bk; tiles(s.col(kind, None), o, al, (t - e).normalized(), bk, LL, r, kind, .02); beam(s.b['oak'] if not (pl or G('barge')) else s.col('joinery', G('barge') or trim or (.85, .83, .76)), e + UP * -.06 - s.n * .02, t - UP * .06 - s.n * .02, .2, .05, s.n, .003); pl or beam(s.b['oak'], s.P(m + sg * gw * .24, H, jet + .03), s.P(m, gz - .5, jet + .03), .14, .1, s.n)
            if wn: s.window(wn[0], jet + .10, (2, 2), trim, deep=.05); [s.box('joinery', *q, jet + .02, jet + .11, trim or (.85, .83, .76)) for q in ((wn[0][0] - .07, wn[0][0], *wn[0][2:]), (wn[0][1], wn[0][1] + .07, *wn[0][2:]), (wn[0][0] - .07, wn[0][1] + .07, wn[0][3], wn[0][3] + .09))]
            elif not pl: beam(s.b['oak'], s.P(m, H, jet + .03), s.P(m, gz - .1, jet + .03), .17, .1, s.n); beam(s.b['oak'], s.P(m - gw / 2 + .1, H + .02, jet + .04), s.P(m + gw / 2 - .1, H + .02, jet + .04), .18, .12, s.n)
        elif not G('cornice') and not G('parapet') and not G('pediment') and not G('old'): # gutter and downpipe
            z = H - ef - .03; dd = jet + ov + .05; g = s.col('iron', (.03, .032, .035)); t = np.linspace(math.pi, 2 * math.pi, 9); V = [s.P(x, z + .055 * math.sin(q), dd + .055 * math.cos(q)) for x in (e0, e1) for q in t]; g.add(V, [[i, i + 1, 10 + i, 9 + i] for i in range(8)] + [[9 + i, 10 + i, i + 1, i] for i in range(8)], [[(0, 0)] * 4] * 16); x = W - .14; s.pipe([s.P(x, z - .05, dd), s.P(x, z - .32, jet + .07), s.P(x, .15, .07 if not jet else jet + .07)], .036); [s.pipe([s.P(x, q, jet + .07), s.P(x, q + .07, jet + .07)], .044) for q in np.arange(.6, z - .5, 1.8)]
        if G('pediment'): w = min(5, W * .34); m = W / 2; z = H - .1; t = trim or (.85, .82, .75); b_ = s.col('joinery', t); b_.add([s.P(m - w / 2, z, jet + .12), s.P(m + w / 2, z, jet + .12), s.P(m, z + w * .27, jet + .12)], [[0, 1, 2]], [[(0, 0), (1, 0), (.5, 1)]]); s.box('joinery', m - w / 2 - .15, m + w / 2 + .15, z - .08, z + .08, jet, jet + .28, t); [beam(b_, s.P(m + q * (w / 2 + .15), z + .04, jet + .14), s.P(m, z + w * .3, jet + .14), .14, .28, s.n, .001) for q in (-1, 1)]
        ck, cc = ('brick', None) if p['wall'] in ('brick', 'timber') else (wk, c)
        if G('hipped'): [s.chimney(W * q, zm, H + rise * .55, 1.5, ck, cc) for q in (.2, .8)]
        else:
            if r.random() < .8: s.chimney(.5, zm, apex, r.uniform(.9, 1.4), ck, cc)
            if p['storeys'] == 3 or r.random() < .4: s.chimney(W - .5, zm, apex, r.uniform(.9, 1.4), ck, cc)
        if G('label'): t = min(W - .8, .20 * len(p['label']) + .3); s.box('joinery', W / 2 - t / 2, W / 2 + t / 2, top0 + .12, top0 + .50, jet + .0, jet + .07, (.03, .035, .03)); s.letters(p['label'], W / 2, top0 + .31, jet + .072, .20, t - .2, (.80, .66, .30))
    def make(s, mats=None):
        name = f"H_{s.p['terrace']}_{s.p['seed'] // 7919}"; return [b.make(f'{name}_{k}', mats[k] if mats else slot(k)) for k, b in s.b.items() if b.v]
def slot(k): return bpy.data.materials.get('M_' + k) or bpy.data.materials.new('M_' + k)
def ground(T, mat, x0, x1, z0, z1, st=.25):
    """The lie of the land as one sheet, from the game's heights."""
    from scipy.ndimage import map_coordinates
    b = T['box']; H = np.array(T['height']).reshape(b['z1'] - b['z0'] + 1, -1); X, Z = np.meshgrid(np.arange(x0, x1 + st, st), np.arange(z0, z1 + st, st)); Y = map_coordinates(H, [Z - b['z0'], X - b['x0']], order=3, mode='nearest'); n, m = X.shape; V = np.stack([X, -Z, Y], -1).reshape(-1, 3); i = np.arange(n * m).reshape(n, m); F = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4); me = bpy.data.meshes.new('ground'); me.from_pydata(V.tolist(), [], F.tolist()); u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', (V[F.ravel(), :2] / 1.5).astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(mat); o = bpy.data.objects.new('ground', me); bpy.context.scene.collection.objects.link(o); return o
def look(T, out, x, z, yaw, width=1280, samples=32):
    """Stand at x, z (the game's) and look along yaw, degrees clockwise from north."""
    s = bpy.context.scene; m = real.materials(); M = real.M_; tint = lambda q, k=1.: (lambda a: q.colour(q.mix(k, q.col, q.mix(1., q.b.inputs['Base Color'].links[0].from_socket, a, 'MULTIPLY'))))(at(q))
    def at(q): a = q.add('ShaderNodeAttribute'); a.attribute_name = 'Col'; return a.outputs['Color']
    p = M('painted', 'red_bricks_04', box=2.4, bump=.007, rough=(.35, .4)); g = p.mix(p.ma('MULTIPLY', p.ramp(p.noise(1.2, 8, (2.2, 2.2, .3)), .5, .75), .4), (.80, .78, .72), (.45, .42, .34)); m['painted'] = p.colour(p.mix(1., g, at(p), 'MULTIPLY')); q = M('render', 'worn_mossy_plasterwall', box=2.6, bump=.003, rough=(.4, .5)); g = q.mix(.75, q.hsv(q.col, sat=.3, v=1.9), (.72, .70, .64)); g = q.mix(q.ma('MULTIPLY', q.ramp(q.noise(1.1, 8, (2.4, 2.4, .3)), .5, .75), .4), g, (.36, .33, .26)); m['render'] = q.colour(q.mix(1., g, at(q), 'MULTIPLY')); j = M('joinery', 'weathered_brown_planks', box=1.7, bump=.0012, rough=(.25, .25)); m['joinery'] = j.colour(j.mix(j.ma('MULTIPLY', j.ramp(j.dirt(.05), .2, .9), .7), at(j), (.10, .09, .07)))
    f = M('fabric', 'rough_linen', box=.35, bump=.001, rough=(.8, .2)); m['curtain'] = f.colour(at(f)); i = M('iron', 'worn_mossy_plasterwall', box=.7, bump=.0006, rough=(.25, .4)); m['iron'] = i.colour(at(i)); t = M('sign', 'worn_mossy_plasterwall', box=1., bump=.0002, rough=(.2, .3)); m['sign'] = t.colour(at(t)); sl = M('slate', 'worn_mossy_plasterwall', box=.9, bump=.002, rough=(.25, .4)); c = sl.mix(sl.rnd(), (.055, .062, .075), (.13, .135, .15)); m['slate'] = sl.colour(sl.mix(sl.ma('MULTIPLY', sl.ramp(sl.noise(5, 8), .55, .70), .6), c, (.22, .23, .16))); m['clay'] = m['tile']
    near = [p for p in T['plots'] if math.hypot(p['x'] + p['dx'] * p['w'] / 2 - x, p['z'] + p['dz'] * p['w'] / 2 - z) < float(os.environ.get('NEAR', 55))]; [House(p).make(m) for p in near]; print(len(near), 'houses', flush=True); real.market_house(m); K = T['market']; R = bpy.data.objects; ax = Vector((K['dx'], -K['dz'], 0))
    from mathutils import Matrix
    N = -ax.cross(UP); mx = Matrix((ax, N, UP)).transposed().to_4x4(); c0 = Vector((K['x'], -K['z'], K['y'])); mx.translation = c0 + ax * K['length'] / 2 - N * K['width'] / 2
    for o in R:
        if o.name.startswith('MH'): o.matrix_world = mx
    sk = os.environ.get('STREETS')
    if sk: import_streets(sk, m)
    g = ground(T, m['setts'].m, x - 28, x + 28, z - 28, z + 28, .05); w = s.world = bpy.data.worlds.new('sky'); w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{real.SCANS}/sky.hdr'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = math.radians(float(os.environ.get('SUN', 5))); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], next(n for n in nt.nodes if n.type == 'BACKGROUND').inputs[0])
    b = T['box']; hz = T['height'][int(round(z - b['z0'])) * (b['x1'] - b['x0'] + 1) + int(round(x - b['x0']))]; cd = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cd); s.collection.objects.link(o); s.camera = o; cd.lens = float(os.environ.get('LENS', 28)); o.location = (x, -z, hz + float(os.environ.get('EYE', 1.65))); a = math.radians(yaw); o.rotation_euler = Vector((math.sin(a), math.cos(a), float(os.environ.get('UPWARD', .06)))).to_track_quat('-Z', 'Y').to_euler()
    s.render.engine = 'CYCLES'; s.cycles.samples, s.cycles.use_denoising = samples, True; s.render.resolution_x, s.render.resolution_y = width, width * 9 // 16; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = float(os.environ.get('EXP', .4)); s.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
def import_streets(d, m):
    m['flags'] = m['stone']
    for n in ('SM_Streets', 'SM_Furniture'):
        bpy.ops.import_scene.fbx(filepath=f'{d}/{n}.fbx'); o = bpy.context.selected_objects[0]
        for q in o.material_slots: k = q.material.name[2:].split('.')[0]; q.material = m[k].m if isinstance(m[k], real.M_) else m[k]
def export(T, out, a=0, b=9999):
    os.makedirs(out, exist_ok=True)
    for p in T['plots'][a:b]:
        bpy.ops.wm.read_factory_settings(use_empty=True); O = House(p).make(); bpy.context.view_layer.objects.active = O[0]; [o.select_set(True) for o in O]; bpy.ops.object.join(); o = O[0]; o.name = f"SM_{p['terrace']}_{p['seed'] // 7919}".replace('-', '_'); bpy.ops.export_scene.fbx(filepath=f'{out}/{o.name}.fbx', use_selection=True, mesh_smooth_type='FACE', use_triangles=True, colors_type='LINEAR', add_leaf_bones=False, bake_anim=False); print(o.name, len(o.data.vertices), flush=True)
def market(T, out):
    """The Market House in its place, for Unreal."""
    from mathutils import Matrix
    os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); real.market_house({k: slot(dict(tile='clay').get(k, k)) for k in ('oak', 'lime', 'lead', 'glass', 'tile', 'stone', 'dark')}); K = T['market']; ax = Vector((K['dx'], -K['dz'], 0)); N = -ax.cross(UP); mx = Matrix((ax, N, UP)).transposed().to_4x4(); mx.translation = Vector((K['x'], -K['z'], K['y'])) + ax * K['length'] / 2 - N * K['width'] / 2; O = [o for o in bpy.data.objects if o.name.startswith('MH')]
    for o in O:
        me = o.data; r = np.ones(len(me.vertices), np.float32); a = me.attributes.get('rnd'); a and a.domain == 'POINT' and a.data.foreach_get('value', r); c = np.ones((len(r), 4), np.float32); c[:, 3] = r; me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.ravel()); o.matrix_world = mx; bpy.context.view_layer.objects.active = o; [bpy.ops.object.modifier_apply(modifier=q.name) for q in list(o.modifiers)]
    [o.select_set(True) for o in O]; bpy.ops.object.join(); o = bpy.context.object; o.name = 'SM_Market_House'; bpy.ops.object.transform_apply(); bpy.ops.export_scene.fbx(filepath=f'{out}/SM_Market_House.fbx', use_selection=True, mesh_smooth_type='FACE', use_triangles=True, colors_type='LINEAR', bake_anim=False); print(o.name, len(o.data.vertices), tuple(o.dimensions), flush=True)
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; T = json.load(open(A[0]))
    if A[1] == 'market': market(T, A[2])
    elif A[1] == '-': bpy.ops.wm.read_factory_settings(use_empty=True); look(T, A[2], *map(float, A[3:6]), *map(int, A[6:8]))
    else: export(T, A[1], *map(int, A[2:4]))
