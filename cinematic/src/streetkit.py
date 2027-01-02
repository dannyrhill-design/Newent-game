"""Pavements of worn flags with granite kerbs, and what stands on them, along Newent's three streets (centrelines from map/src/world/streets.js).

    blender -b --python streetkit.py -- town.json OUTFOLDER      SM_Streets.fbx, SM_Furniture.fbx and lamps.json (each lamp's light, metres)"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, real, townkit
from real import slab
from townkit import CBag, House, slot, UP
from mathutils import Vector
ST = dict(church=[[1, -10], [8, -12], [48, -37], [54, -40], [87, -62], [94, -66], [112, -78], [127, -86], [140, -94], [161, -103], [182, -111], [186, -113], [199, -118], [204, -119], [216, -120]], broad=[[1, -10], [-6, -13], [-14, -18], [-30, -21], [-45, -25], [-59, -31], [-65, -36], [-68, -39], [-81, -55], [-92, -71], [-106, -99], [-116, -135], [-116, -137]])
ROAD = 2.95
class Land:
    def __init__(s, T): b = s.b = T['box']; s.H = np.array(T['height']).reshape(b['z1'] - b['z0'] + 1, -1)
    def __call__(s, x, z): u, v = min(max(x - s.b['x0'], 0), s.H.shape[1] - 1.01), min(max(z - s.b['z0'], 0), s.H.shape[0] - 1.01); i, j = int(u), int(v); a, b = u - i, v - j; return float((s.H[j, i] * (1 - a) + s.H[j, i + 1] * a) * (1 - b) + (s.H[j + 1, i] * (1 - a) + s.H[j + 1, i + 1] * a) * b)
def line(p, step=.05):
    """The street's middle, evenly stepped and eased round its bends: points and directions."""
    p = np.array(p, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; s = np.arange(0, L[-1], step); q = np.stack([np.interp(s, L, p[:, i]) for i in (0, 1)], 1); k = int(5 / step); w = np.ones(k) / k; q = np.stack([np.convolve(np.pad(q[:, i], (k // 2, k - 1 - k // 2), 'reflect', reflect_type='odd'), w, 'valid') for i in (0, 1)], 1); d = np.gradient(q, axis=0); return q, d / np.linalg.norm(d, axis=1, keepdims=True), step
def fronted(P, x, z, reach=4.6):
    """Whether a house front stands within reach: no pavement runs across the open square."""
    return any(-1.5 < (x - p['x']) * p['dx'] + (z - p['z']) * p['dz'] < p['w'] + 1.5 and -reach < (x - p['x']) * p['dz'] - (z - p['z']) * p['dx'] < .1 for p in P)
def inside(P, x, z, m=.05):
    """Whether a point is under one of the houses."""
    for p in P:
        u, v = (x - p['x']) * p['dx'] + (z - p['z']) * p['dz'], -(-(x - p['x']) * p['dz'] + (z - p['z']) * p['dx'])
        if -m < u < p['w'] + m and -m < v < p['depth']: return True
    return False
def build(T, out):
    land = Land(T); r = real.R = np.random.default_rng(1674); L = {k: line(v) for k, v in ST.items()}; st = CBag(); lamps = []; K = T['market']; mk = lambda x, z: abs((x - K['x']) * K['dx'] + (z - K['z']) * K['dz']) < K['length'] / 2 + 3.6 and abs(-(x - K['x']) * K['dz'] + (z - K['z']) * K['dx']) < K['width'] / 2 + .8
    P = T['plots']; W3 = lambda x, z, h=0.: Vector((x, -z, land(x, z) + h)); fur = {k: CBag() for k in ('iron', 'glass', 'oak', 'stone', 'joinery', 'lead')}; free = lambda x, z, me: not mk(x, z) and fronted(P, x, z) and not inside(P, x, z) and all(np.min(np.hypot(q[0][::10, 0] - x, q[0][::10, 1] - z)) > ROAD - .05 for k, q in L.items() if k != me)
    for name, (q, d, step) in L.items():
        for sd in (1, -1):
            nrm = np.stack([-d[:, 1], d[:, 0]], 1) * sd; at = lambda i, o: q[min(i, len(q) - 1)] + nrm[min(i, len(q) - 1)] * o
            for row, (o0, o1) in enumerate([(ROAD, ROAD + .15), *[(ROAD + .155 + k * .62, ROAD + .155 + k * .62 + .61) for k in range(5)]]):
                i = int(r.integers(12))
                while i < len(q) - 20:
                    ln = .91 if not row else r.uniform(.55, 1.05); j = i + int(ln / step); m = (i + j) // 2; c = at(m, (o0 + o1) / 2)
                    if j < len(q) and free(*c, name):
                        a, b, e, f = at(i, o0), at(j, o0), at(j, o1), at(i, o1); lift = .11 if not row else .112 + r.normal(0, .003); dz = r.normal(0, .0022, 4); V = [W3(*p, lift + (o - ROAD) * .012 + z) for p, z, o in zip((a, b, e, f), dz, (o0, o0, o1, o1))]; g = .004; u = (V[1] - V[0]).normalized(); v = (V[3] - V[0]).normalized(); V = [V[0] + u * g + v * g, V[1] - u * g + v * g, V[2] - u * g - v * g, V[3] + u * g - v * g]; V = V if sd < 0 else V[::-1]; B = [p - UP * .25 for p in V]; ch = [p + (sum(V, Vector()) / 4 - p).normalized() * .009 + UP * .004 for p in V]; k = r.uniform(.72, 1.08); st.tint = (k, k * r.uniform(.95, 1.0), k * r.uniform(.86, .97)) if row else (k * .9, k * .9, k * .92); x0, y0 = r.random(2) * 9; uv = [(x0 + p.x, y0 + p.y) for p in V]; st.add(ch + V + B, [[0, 1, 2, 3]] + [[4 + t, 4 + (t + 1) % 4, (t + 1) % 4, t] for t in range(4)] + [[8 + t, 8 + (t + 1) % 4, 4 + (t + 1) % 4, 4 + t] for t in range(4)], [uv] + [[uv[t], uv[(t + 1) % 4], uv[(t + 1) % 4], uv[t]] for t in range(4)] + [[(0, 0), (.9, 0), (.9, .2), (0, .2)]] * 4)
                    i = j
            every = int(19 / step)
            for i in range(every // 2 if sd > 0 else every, len(q) - 30, every):
                c = at(i, ROAD + .42)
                if free(*c, name): lamps.append(lamp(fur, W3(*c, .11), r))
                c = at(i + every // 2, ROAD + .55)
                if i + every // 2 < len(q) and free(*c, name): t = d[i + every // 2]; (planter if r.random() < .5 else bench)(fur, W3(*c, .115), Vector((t[0], -t[1], 0)), r)
                for k in range(3): c = at(i + int(4 / step) + int(k * 1.6 / step), ROAD + .28); i + int(8 / step) < len(q) and i // every % 3 == 0 and free(*c, name) and turned(fur['iron'], W3(*c, .11), ((.085, 0), (.09, .06), (.065, .10), (.055, .55), (.075, .60), (.055, .66), (.07, .80), (.05, .88), (0, .90)), (.02, .022, .024))
    os.makedirs(out, exist_ok=True)
    for nm, bags in (('SM_Streets', {'flags': st}), ('SM_Furniture', fur)):
        bpy.ops.wm.read_factory_settings(use_empty=True); O = [b.make(k, slot(k)) for k, b in bags.items() if b.v]; [o.select_set(True) for o in O]; bpy.context.view_layer.objects.active = O[0]; len(O) > 1 and bpy.ops.object.join(); O[0].name = nm; bpy.ops.export_scene.fbx(filepath=f'{out}/{nm}.fbx', use_selection=True, mesh_smooth_type='FACE', use_triangles=True, colors_type='LINEAR', bake_anim=False); print(nm, len(O[0].data.vertices), flush=True)
    json.dump([[round(c, 3) for c in p] for p in lamps], open(f'{out}/lamps.json', 'w')); print(len(lamps), 'lamps')
def turned(b, at, prof, c, seg=20):
    a = np.linspace(0, 2 * math.pi, seg + 1)[:-1]; b.tint = c; b.add([at + Vector((r * math.cos(t), r * math.sin(t), z)) for r, z in prof for t in a], [[j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i] for j in range(len(prof) - 1) for i in range(seg)], [[(i / seg, j), ((i + 1) / seg, j), ((i + 1) / seg, j + 1), (i / seg, j + 1)] for j in range(len(prof) - 1) for i in range(seg)])
def lamp(F, at, r):
    """A cast-iron gas lamp, fluted at the foot, with a four-sided lantern."""
    c = (.018, .030, .024); turned(F['iron'], at, ((.17, 0), (.17, .10), (.14, .14), (.13, .55), (.15, .60), (.10, .68), (.07, .75), (.055, 1.2), (.05, 2.45), (.075, 2.50), (.05, 2.56), (.045, 3.0), (.07, 3.05), (.03, 3.12), (.03, 3.2)), c); I = F['iron']; I.tint = c; bar = lambda a, b, w=.022: real.beam(I, at + Vector(a), at + Vector(b), w, w, (0, -1, 0) if abs(a[1] - b[1]) < .3 or a[2] != b[2] else (1, 0, 0), .0005); bar((-.42, 0, 2.86), (.42, 0, 2.86)); lo, hi, z0, z1 = .13, .21, 3.2, 3.68; Q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for (a, b), (e, f) in zip(Q, Q[1:] + Q[:1]): bar((a * lo, b * lo, z0), (a * hi, b * hi, z1)); bar((a * lo, b * lo, z0), (e * lo, f * lo, z0)); bar((a * hi, b * hi, z1), (e * hi, f * hi, z1), .03); G = F['glass']; G.tint = (1, 1, 1); G.add([at + Vector(v) for v in ((a * lo, b * lo, z0), (e * lo, f * lo, z0), (e * hi, f * hi, z1), (a * hi, b * hi, z1))], [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]]); I.add([at + Vector(v) for v in ((a * .24, b * .24, z1), (e * .24, f * .24, z1), (e * .07, f * .07, z1 + .2), (a * .07, b * .07, z1 + .2))], [[0, 1, 2, 3]], [[(0, 0)] * 4])
    turned(I, at, ((.075, 3.86), (.09, 3.92), (.05, 3.98), (.02, 4.02), (.03, 4.07), (0, 4.12)), c, 12); return at + UP * 3.42
def planter(F, at, t, r):
    n = t.cross(UP); o = at - t * .6 - n * .22; c = F['stone']; c.tint = (.95, .92, .86)
    for k, (w, d, h, z) in enumerate(((1.2, .44, .06, 0), (1.12, .36, .34, .06), (1.24, .48, .07, .40))): a = at - t * w / 2 + n * d / 2 + UP * z; slab(c, a, t, UP, w, h, 0); slab(c, a - n * d + t * w, -t, UP, w, h, 0); slab(c, a - n * d, n, UP, d, h, 0); slab(c, a + t * w, -n, UP, d, h, 0); slab(c, a + UP * h, t, -n, w, d, 0)
def bench(F, at, t, r):
    n = t.cross(UP) ; I, O = F['iron'], F['oak']; I.tint = (.02, .022, .024); O.tint = (1, 1, 1); W = lambda x, y, z: at + t * x + n * y + UP * z
    for x in (-.72, 0, .72):
        for a, b in (((.22, 0), (.20, .42)), ((-.22, 0), (-.20, .42)), ((-.20, .42), (-.32, .90)), ((-.22, .40), (.24, .42)), ((.20, .42), (.22, .64)), ((.22, .64), (-.26, .66))): real.beam(I, W(x, *a), W(x, *b), .035, .035, t, .001)
    for y, z in ((.20, .445), (.11, .44), (.02, .435), (-.07, .435), (-.16, .44)): real.beam(O, W(-.85, y, z), W(.85, y, z), .075, .03, UP, .002)
    for k in (.2, .5, .8): real.beam(O, W(-.85, -.20 - .12 * k, .42 + .48 * k), W(.85, -.20 - .12 * k, .42 + .48 * k), .085, .028, n, .002)
if __name__ == '__main__': A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; build(json.load(open(A[0])), A[1])
