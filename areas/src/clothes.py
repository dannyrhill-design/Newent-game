"""Clothes for the scarecrows. Each garment is cut as front and back pieces round a straw body, let out a little
so that it creases, and dropped on that body by Blender's cloth simulation. `python clothes.py [name ...]` runs them.
"""
import sys, os, inspect, hashlib, functools, numpy as np
import lib, surfaces
from lib import *
from surfaces import X, Y, S, N, st, mix as blend, u8, nor, orm
from sculpt import Clay, normals, biggest, neighbours
from kit_noise import noise

# ---------- the frame every scarecrow shares, standing, arms a little below level ----------
ARM = np.array([np.cos(rad(22)), 0, -np.sin(rad(22))])
J = dict(hips=(0, 0, .95), spine=(0, 0, 1.08), chest=(0, 0, 1.26), neck=(0, 0, 1.50), head=(0, 0, 1.575))
for s, k in ((1, 'l'), (-1, 'r')):
    a = np.array([s * .175, 0, 1.425]); d = ARM * [s, 1, 1]; J.update({f'arm-{k}': a, f'fore-{k}': a + d * .29, f'hand-{k}': a + d * .57, f'thigh-{k}': (s * .085, 0, .90), f'shin-{k}': (s * .10, 0, .50), f'foot-{k}': (s * .105, .01, .09)})
J = {k: np.asarray(v, float) for k, v in J.items()}
UP = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', **{f'{a}-{k}': (f'{b}-{k}' if b != a else 'x') for k in 'lr' for a, b in (('fore', 'arm'), ('hand', 'fore'), ('shin', 'thigh'), ('foot', 'shin'))}, **{f'arm-{k}': 'chest' for k in 'lr'}, **{f'thigh-{k}': 'hips' for k in 'lr'}}
BONES = [b for b in ('hips', 'spine', 'chest', 'neck', 'head', 'arm-l', 'fore-l', 'hand-l', 'arm-r', 'fore-r', 'hand-r', 'thigh-l', 'shin-l', 'foot-l', 'thigh-r', 'shin-r', 'foot-r')]


def straw_body(c, fat=0., legs=True, lumps=True):
    """The stuffing."""
    c.ball((0, 0, 1.30), (.168 + fat, .110 + fat, .20), k=.06); c.ball((0, -.01, 1.08), (.140 + fat * 1.5, .105 + fat * 1.8, .17), k=.08); c.ball((0, .005, .93), (.148 + fat, .108 + fat, .11), k=.06); c.cone((0, 0, 1.42), (0, 0, 1.54), .070, .050, .06); c.cone((-.14, 0, 1.42), (.14, 0, 1.42), .066, .066, .05)
    for s, k in ((1, 'l'), (-1, 'r')):
        c.tube([J[f'arm-{k}'], J[f'fore-{k}'], J[f'hand-{k}'] - ARM * [s, 1, 1] * .02], [.062, .050, .034], .03)
        if legs: c.tube([J[f'thigh-{k}'], J[f'shin-{k}'], J[f'foot-{k}'] + [0, 0, .04]], [.080, .060, .045], .03)


def shell(cut, h):
    """A garment's first shape, before it falls: an outer skin round the body, opened at neck, cuffs and hem."""
    c = Clay((-.86, -.42, -.03), (.86, .42, 1.66), h); e = cut.get('ease', .02); kind = cut['kind']
    if kind != 'legs':
        z1 = cut['hem']; fl = cut.get('flare', .06); w = cut.get('waist', 0.)
        for k in np.linspace(0, 1, 26):   # stacked rounds make a flattened, flaring body
            z = 1.40 + (z1 - .03 - 1.40) * k; t = np.clip((1.0 - z) / 1.0, 0, 1); r = .172 + e - w * np.exp(-((z - 1.06) / .10) ** 2) + fl * t * 2; c.ball((0, .0, z), (r, (.118 + e) * r / (.172 + e) * (1 + t * .35), .055), k=.03)
        c.cone((-.12, 0, 1.44), (.12, 0, 1.44), .064 + e, .064 + e, .05); c.cone((0, 0, 1.44), (0, 0, 1.56), .085, .066, .04); L_ = cut.get('sleeve', .55); wd = cut.get('cuff', .062)
        for s, k in ((1, 'l'), (-1, 'r')): d = ARM * [s, 1, 1]; a = J[f'arm-{k}']; c.cone(a - d * .02, a + d * (L_ + .04), .078 + e, wd + e * .4, .045)
    else:
        c.ball((0, 0, .98), (.158 + e, .122 + e, .10), k=.04); c.cone((0, 0, .95), (0, 0, 1.12), .145, .145, .05); wd = cut.get('cuff', .075)
        for s, k in ((1, 'l'), (-1, 'r')): a = J[f'thigh-{k}']; c.tube([a, J[f'shin-{k}'], [s * .108, .01, cut['hem'] - .03]], [.098 + e, .078 + e, wd], .02)
    v, f = biggest(*c.mesh()); a = neighbours(v, f)
    for _ in range(6): v = v * .5 + .5 * a(v)
    return v.astype(float), f.astype(int)


def fields(cut, v):
    """Where the cloth ends: positive inside the garment."""
    x, y, z = v.T; ax = np.abs(x); al = (ax - .175) * ARM[0] + (z - 1.425) * ARM[2]; off = np.hypot((ax - .175) * -ARM[2] + (z - 1.425) * ARM[0], y); arm = (al > .06) & (off < .15) & (z > .95)
    n = noise(v, .05, cut['seed'], 3); big = noise(v, .16, cut['seed'] + 1, 3); rag = cut.get('rag', .02)
    if cut['kind'] == 'legs': return [z - cut['hem'] - rag * (.5 + n + big), cut.get('top', 1.07) - z], arm & False, al
    hem = np.where(arm, 1., z - cut['hem'] - rag * (.6 + n + 1.6 * big)); neck = 1.51 + cut.get('neck', 0) - z + 3 * np.maximum(ax - .095, 0) - (y < 0) * cut.get('dip', .03) * np.exp(-(x / .07) ** 2); cuff = np.where(arm, cut.get('sleeve', .55) + rag * .5 * n - al, 1.); out = [hem, neck, cuff]
    if cut.get('open') is not None: zo, gap = cut['open']; out.append(np.where((y < 0) & ~arm, np.maximum(ax - gap * np.clip((zo - z) / .4, 0, 1) - cut.get('vee', 0) * np.clip((z - 1.20) / .28, 0, 1) - .004, -1.), 1.))
    if cut.get('tails'): out.append(np.where(~arm, np.maximum(y - .03 - .10 * np.clip((1.0 - z) / .5, 0, 1), z - 1.02), 1.))
    return out, arm, al


def drop(name, cut, h=.0165, frames=46):
    """Runs the simulation once and keeps the answer: (rest points, fallen points, triangles)."""
    code = hashlib.md5((repr(sorted(cut.items())) + inspect.getsource(shell) + inspect.getsource(straw_body) + inspect.getsource(fields) + inspect.getsource(drop)).encode()).hexdigest()[:8]; os.makedirs(f'{WORK}/cloth', exist_ok=True); path = f'{WORK}/cloth/{name}-{code}.npz'
    if os.path.exists(path): z = np.load(path); return z['v'].astype(float), z['p'].astype(float), z['f']
    import bpy, kit; v, f = shell(cut, h); F, _, _ = fields(cut, v); keep = np.min(F, 0) > -.022; keep = keep[f].all(1); f = f[keep]; v, f = _tidy(v, f); sc = kit.fresh(); ob = kit.mesh('cloth', v, f[:, ::1])
    c = Clay((-.86, -.42, -.03), (.86, .42, 1.66), .014); straw_body(c, cut.get('fat', 0.)); q = np.random.default_rng(1); bv, bf = biggest(*c.mesh()); body = kit.mesh('body', bv, bf); body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = .006; body.collision.cloth_friction = 30; body.collision.damping = .5
    pin = ob.vertex_groups.new(name='pin'); z = v[:, 2]
    if cut['kind'] == 'legs': pin.add([int(i) for i in np.flatnonzero(z > cut.get('top', 1.07) - .03)], 1., 'REPLACE')
    else: pin.add([int(i) for i in np.flatnonzero((z > 1.455) & (np.abs(v[:, 0]) < .10))], .6, 'REPLACE')
    if cut.get('belt'): pin.add([int(i) for i in np.flatnonzero((np.abs(z - cut['belt']) < .012) & (np.abs(v[:, 0]) < .3))], .8, 'REPLACE')
    m = ob.modifiers.new('cloth', 'CLOTH'); t = m.settings; k = cut.get('stiff', 1.); t.vertex_group_mass = 'pin'; t.quality = 7; t.mass = .25; t.tension_stiffness = 25; t.compression_stiffness = 14 * k; t.shear_stiffness = 6 * k; t.bending_stiffness = .35 * k; t.air_damping = 1.5; t.shrink_min = -cut.get('loose', .10); t.shrink_max = -cut.get('loose', .10); w = m.collision_settings; w.collision_quality = 3; w.distance_min = .006; w.use_self_collision = False; m.point_cache.frame_end = frames
    for fr in range(1, frames + 1): sc.frame_set(fr)
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); p = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', p); p = p.reshape(-1, 3); np.savez(path, v=v.astype(np.float32), p=p, f=f); print(name, len(f), 'triangles of cloth fallen', np.isfinite(p).all(), np.abs(p).max(0), flush=True); return v, p.astype(float), f


def _tidy(v, f):
    v, f = biggest(v, f); return v.astype(float), f.astype(int)


def pattern_uv(v, f, part):
    """Lays each piece of cloth flat with Blender's unwrap, in metres, with the grain running down the body or along the arm."""
    import bpy, kit; kit.fresh(); ob = kit.mesh('p', v, f); bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.01); bpy.ops.object.mode_set(mode='OBJECT'); u = np.empty(len(f) * 6, np.float32); ob.data.uv_layers.active.data.foreach_get('uv', u); u = u.reshape(-1, 2); uv = np.zeros((len(v), 2)); uv[f.ravel()] = u
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; e = np.r_[f[:, [0, 1]], f[:, [1, 2]]]; _, isl = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v),) * 2))
    for i in np.unique(isl):
        k = isl == i; t = f[isl[f[:, 0]] == i]
        if len(t) < 2: continue
        a3 = np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum(); d1, d2 = uv[t[:, 1]] - uv[t[:, 0]], uv[t[:, 2]] - uv[t[:, 0]]; cr = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; uv[k] *= np.sqrt(a3 / max(np.abs(cr).sum(), 1e-12))
        if cr.sum() < 0: uv[k, 0] *= -1
        g = v[k][:, 2] if part[k][0] == 0 else -np.abs(v[k][:, 0]); w = np.linalg.lstsq(np.c_[uv[k], np.ones(k.sum())], g, rcond=None)[0][:2]; w /= max(np.linalg.norm(w), 1e-9); uv[k] = np.stack([uv[k] @ [w[1], -w[0]], uv[k] @ w], 1); uv[k] -= uv[k].min(0) - i * .137
    return uv


def garment(name, cut):
    """The fallen garment as a mesh in metres, torn where its edges and holes are. Keeps the rest places for fixing things to it."""
    v, p, f = drop(name, cut); tag = hashlib.md5(p.tobytes() + inspect.getsource(pattern_uv).encode()).hexdigest()[:8]; path = f'{WORK}/cloth/{name}-uv-{tag}.npz'; _, arm, _ = fields(cut, v); n = normals(p.astype(np.float32), f.astype(np.int32))
    c = v[f].mean(1); ac = arm[f].sum(1) > 1; reg = (c[:, 1] > 0) * 1 + ac * 2 * (1 + (c[:, 0] > 0)) if cut['kind'] != 'legs' else (c[:, 1] > 0) * 1 + (c[:, 0] > 0) * 6
    if cut.get('open') is not None or cut.get('tails'): reg = reg + ((c[:, 0] > 0) & (c[:, 1] <= 0) & ~ac) * 8
    key = f * 32 + reg[:, None]; u, inv = np.unique(key.ravel(), return_inverse=True); src = u // 32; r = u % 32; f2 = inv.reshape(-1, 3)
    if not os.path.exists(path): np.savez(path, uv=pattern_uv(v[src], f2, np.isin(r & 6, (2, 4)) * 1 if cut['kind'] != 'legs' else r * 0))
    uv = np.load(path)['uv']; m = M(p[src], n[src], uv, f2, v[src])   # the rest place rides along as the colour until the cutting is done
    for fl in range(len(fields(cut, m.c)[0])): m = clip(m, fields(cut, m.c)[0][fl])
    if cut.get('holes'):
        g = np.full(len(m.v), 1.)
        for hx, hy, hz, hr in cut['holes']: g = np.minimum(g, np.linalg.norm((m.c - [hx, hy, hz]) * [1, .6, 1], axis=1) - hr * (1 + .55 * noise(m.c, .05, cut['seed'] + 5, 3)))
        m = clip(m, g)
    rest = m.c.copy(); g = noise(rest, .3, cut['seed'] + 8, 4); mud = st(.55, .0, rest[:, 2] - .12 * g); moss = st(.05, .5, g) * st(.35, .9, m.n[:, 2]); base = lin(cut.get('dye', '#ffffff')); fade = 1 + .45 * st(-.2, .9, m.n[:, 2]) + .12 * g; col = base * fade[:, None]
    col = col * (1 - .62 * mud[:, None]) + lin('#4a3826') * .62 * mud[:, None] * 1.; col = col * (1 - .5 * moss[:, None]) + lin('#59643a') * .5 * moss[:, None]; m.c = np.clip(col, 0, 1); m.rest = rest; return m


def thinner(m, tris):
    """The same garment with fewer triangles, for far off."""
    import fast_simplification as fs
    if len(m.f) <= tris: return m
    k = np.round(m.v * 1e5).astype(np.int64); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); f = inv[m.f]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); a, b = fs.simplify(m.v[first].astype(np.float32), f[ok].astype(np.int32), target_count=int(tris), agg=7)
    from scipy.spatial import cKDTree; i = cKDTree(m.v).query(a)[1]; q = M(a, m.n[i], m.uv[i], b, m.c[i]); return q


def near(m, at): return int(np.argmin(np.linalg.norm(m.rest - np.asarray(at), axis=1) + 9 * (np.sign(m.v[:, 1]) != np.sign(at[1]))))


def _same(f, k, i):
    """The points on the same piece of cloth as point i."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; _, l = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (k, k))); return l == l[i]


def patch(m, at, w, h, turn=0., rag=.006, seed=0, lift=.0035):
    """A piece of cloth sewn on over the garment, lying in all its folds, with its stitches."""
    i = near(m, at); o = m.uv[i]; c, s = np.cos(rad(turn)), np.sin(rad(turn)); d = m.uv - o; d = np.stack([d[:, 0] * c + d[:, 1] * s, d[:, 1] * c - d[:, 0] * s], 1); close = np.linalg.norm(m.v - m.v[i], axis=1) < max(w, h) * 1.5; close &= m.n @ m.n[i] > -.2; close &= _same(m.f, len(m.v), i); f = m.f[close[m.f].all(1)]; q = M(m.v + m.n * lift, m.n, d + seed * .31, f, np.ones((len(m.v), 3)) * .9); fl = np.minimum(w / 2 - np.abs(d[:, 0]), h / 2 - np.abs(d[:, 1])) + rag * noise(np.c_[d, d[:, 0] * 0], .03, seed, 2); q = clip(q, fl)
    if L.far or not len(q.f): return q, None
    st_ = []; t = q.uv - seed * .31
    from scipy.spatial import cKDTree; tr = cKDTree(t); r = np.random.default_rng(seed); P = [(x, sg * (h / 2 - .006)) for sg in (-1, 1) for x in np.arange(-w / 2 + .01, w / 2 - .005, .017)] + [(sg * (w / 2 - .006), y) for sg in (-1, 1) for y in np.arange(-h / 2 + .01, h / 2 - .005, .017)]
    for x, y in P:
        out = np.array([0, np.sign(y)]) if abs(abs(y) - h / 2 + .006) < 1e-6 else np.array([np.sign(x), 0]); g = r.normal(0, .003, 2); a, b = tr.query(np.array([x, y]) - out * .006 + g)[1], tr.query(np.array([x, y]) + out * .001 + g * .5)[1]
        if a != b and np.linalg.norm(q.v[a] - q.v[b]) < .03: A, B = q.v[a] + q.n[a] * .0015, q.v[b] + q.n[b] * .0005; B = B + (B - A) * .5; st_.append(tube([A, (A + B) / 2 + q.n[a] * .002, B], .0011, 3, False))
    return q, cat(st_) if st_ else None


def button(m, at, r=.012): i = near(m, at); return lathe([(r, 0), (r, .003), (r * .8, .0045), (r * .65, .003), (0, .003)], 12).at(m.v[i] + m.n[i] * .001, along(m.n[i]))


# ---------- printed and woven stuffs ----------
def fabric(kind):
    fx = (N(90, 6, 300, 2) - .5) * .006; fy = (N(6, 90, 301, 2) - .5) * .006; u, v = X + fx, Y + fy; w = 150; a = np.sin(np.pi * ((u * w) % 1)); b = np.sin(np.pi * ((v * w) % 1)); over = (np.floor(u * w) + np.floor(v * w)) % 2; h = np.where(over > 0, a, b); fuzz = N(300, 300, 302, 2)
    if kind == 'floral':
        c = np.zeros((S, S, 3), np.float32) + (.70, .66, .55); r = np.random.default_rng(31)
        for i in range(46):
            cx, cy = r.random(2); R_ = r.uniform(.030, .052); dx = (u - cx + .5) % 1 - .5; dy = (v - cy + .5) % 1 - .5; d = np.hypot(dx, dy); t = np.arctan2(dy, dx); lf = np.exp(-((((dx * np.cos(i) + dy * np.sin(i)) - R_ * 1.3) / (R_ * .6)) ** 2 + ((dy * np.cos(i) - dx * np.sin(i)) / (R_ * .22)) ** 2)); c = blend(c, (.25, .33, .22), st(.45, .55, lf) * .8); pet = R_ * (.72 + .28 * np.cos(5 * t + i)); c = blend(c, [(.55, .16, .17), (.24, .28, .44), (.60, .36, .16)][i % 3], st(pet, pet * .9, d) * .85); c = blend(c, (.82, .74, .50), st(R_ * .28, R_ * .22, d))
    elif kind == 'check':
        g = lambda t, n, wd: ((t * n) % 1 < wd) * 1.; c = np.zeros((S, S, 3), np.float32) + (.46, .15, .12); m = (g(u, 6, .5) + g(v, 6, .5)) / 2; c = blend(c, (.07, .065, .07), m * .92); c = blend(c, (.70, .62, .44), np.maximum(g(u + .04, 6, .05), g(v + .04, 6, .05)) * .6)
    elif kind == 'stripe': c = np.zeros((S, S, 3), np.float32) + (.20, .055, .07); s_ = (u * 5) % 1; c = blend(c, (.62, .50, .24), ((s_ > .40) & (s_ < .60)) * 1.); c = blend(c, (.05, .06, .11), ((s_ > .34) & (s_ < .40) | (s_ >= .60) & (s_ < .66)) * 1.)
    else: c = np.zeros((S, S, 3), np.float32) + (.80, .77, .70)       # plain cotton
    c = c * (.62 + .30 * h + .20 * fuzz)[..., None]; g = c.mean(-1, keepdims=True); c = c * .72 + g * .28; c = blend(c, (.72, .68, .58), st(.55, .85, N(5, 5, 303, 4)) * .35); c = blend(c, (.13, .105, .07), st(.52, .85, N(4, 4, 304, 4)) * .75); c = blend(c, (.16, .18, .10), st(.62, .85, N(7, 7, 305, 4)) * .5); return u8(c), nor(h * .5 + fuzz * .6 + N(14, 10, 306, 3) * 1.2, 1.6), orm(.94)
for k in ('floral', 'check', 'stripe', 'plain'): surface(k, functools.partial(fabric, k), .55, doubleSided=True)
surface('sacking', surfaces.hessian, .35, doubleSided=True); surface('stalk', None, 1., pbr=dict(baseColorFactor=[1, 1, 1, 1], roughnessFactor=.85, metallicFactor=0.), doubleSided=True); surface('rubber', None, 1., pbr=dict(baseColorFactor=[1, 1, 1, 1], roughnessFactor=.42, metallicFactor=0.))

CUTS = {
    'coat': dict(kind='coat', hem=.36, flare=.085, ease=.030, cuff=.070, sleeve=.55, vee=.05, open=(1.24, .10), seed=3, rag=.035, stiff=2.2, loose=.09, dye='#75644f', holes=[(.13, -.1, .60, .030), (-.62, 0, 1.22, .022), (-.15, .1, .8, .04)]),
    'tails': dict(kind='coat', hem=.42, flare=.03, ease=.018, cuff=.056, sleeve=.53, vee=.085, open=(1.16, .14), tails=True, seed=11, rag=.03, stiff=1.8, loose=.08, dye='#4b5955', holes=[(.55, 0, 1.28, .024), (-.10, .1, 1.2, .03)]),
    'smock': dict(kind='coat', hem=.62, flare=.09, ease=.045, cuff=.075, sleeve=.52, fat=.03, seed=21, rag=.05, stiff=.9, loose=.13, belt=1.03, dye='#efe9dc', holes=[(-.10, -.1, .82, .035), (.14, -.1, 1.30, .020), (.05, .1, 1.1, .03)]),
    'dress': dict(kind='coat', hem=.33, flare=.14, ease=.018, waist=.022, cuff=.060, sleeve=.50, seed=31, rag=.05, stiff=.5, loose=.13, belt=1.08, dye='#d8d0c4', holes=[(.16, -.2, .60, .045), (-.18, -.2, .48, .055), (-.05, .2, .7, .06)]),
    'blazer': dict(kind='coat', hem=.90, flare=.02, ease=.020, cuff=.056, sleeve=.50, vee=.085, open=(1.12, .05), seed=41, rag=.02, stiff=1.6, loose=.08, dye='#e0dcd2', holes=[(-.38, 0, 1.36, .022)]),
    'shirt': dict(kind='coat', hem=.90, flare=.0, ease=.004, cuff=.05, sleeve=.56, seed=51, rag=.02, stiff=.6, loose=.10, dye='#c9c4b6'),
    'trousers': dict(kind='legs', hem=.25, ease=.012, cuff=.082, seed=61, rag=.04, stiff=1.2, loose=.11, dye='#7a6b55', holes=[(.10, -.1, .50, .03)]),
    'strides': dict(kind='legs', hem=.21, ease=.004, cuff=.066, seed=71, rag=.05, stiff=1.2, loose=.11, dye='#5f5c57', holes=[(-.10, -.1, .52, .035), (.1, -.1, .75, .02)]),
    'shorts': dict(kind='legs', hem=.60, ease=.020, cuff=.105, seed=81, rag=.02, stiff=1.6, loose=.08, dye='#6c6a6c')}
if __name__ == '__main__':
    for k in sys.argv[1:] or CUTS: drop(k, CUTS[k]); m = garment(k, CUTS[k]); print(k, len(m.f), m.v.min(0).round(2), m.v.max(0).round(2), flush=True)
