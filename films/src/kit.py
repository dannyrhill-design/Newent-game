"""What both films share: scenes on the film's own clock, cameras, and things that break.

Every scene's frame number is the film's frame number (frame 1 is 0:00), so whatever breaks, burns or falls is told WHEN in
seconds of the film, and scenes that show the same event from two sides always agree.
"""
import os, sys, math
TRAILER = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'trailer', 'src')); sys.path.insert(0, TRAILER)
import bpy, numpy as np
from mathutils import Matrix, Quaternion, Vector
from shotlib import *
FPS = 24
fr = lambda sec: int(round(sec * FPS)) + 1
ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))

def film_scene(name, a, b, **k):
    """A scene that lasts from `a` to `b` seconds of the film."""
    s = scene(name, fr(b) - 1, **k); s.frame_start = fr(a); s.frame_end = fr(b) - 1; s['begins'] = s.frame_start
    key(s, '["time"]', [(s.frame_start, s.frame_start / FPS), (s.frame_end, s.frame_end / FPS)], linear=True); return s

def shoot(s, name, pts, lens=28, fstop=None, focus=None, hand=0., shake=(), clip=2500, near=.05):
    """pts: [(second, eye, target[, lens])] in Blender's own coordinates. shake: [(second, how much, how long)]."""
    cd = bpy.data.cameras.new(name); cam = bpy.data.objects.new(name, cd); s.collection.objects.link(cam); s.camera = cam; cd.clip_end = clip; cd.clip_start = near; cd.sensor_width = 36; cd.lens = lens
    f = np.arange(s.frame_start, s.frame_end + 1); t = (f - 1) / FPS
    D = hermite([p[0] for p in pts], np.array([[*p[1], *p[2], p[3] if len(p) > 3 else lens] for p in pts], float), t)
    w = lambda a, k=1.: np.sin(t * 1.1 * k + a) * .5 + np.sin(t * 2.3 * k + a * 2.1) * .3 + np.sin(t * .53 * k + a * 3.3) * .6
    far = np.linalg.norm(D[:, 3:6] - D[:, :3], axis=1)[:, None]
    if hand: D[:, :3] += np.c_[w(1), w(2), w(3)] * hand * .05; D[:, 3:6] += np.c_[w(4), w(5), w(6)] * hand * .004 * far
    for at, k, long in shake:
        e = np.where(t >= at, np.exp(-(t - at) / long * 2.2), 0) * np.clip((t - at) / .06, 0, 1); q = lambda a: np.sin(t * 47 + a) * .5 + np.sin(t * 29 + a * 2) * .6 + np.sin(t * 71 + a * 3) * .3
        D[:, 3:6] += (np.c_[q(1), q(2), q(3)] * e[:, None]) * k * .02 * far
    cam.rotation_mode = 'QUATERNION'; prev = None; Q = []
    for d in D:
        q = (Vector(d[3:6]) - Vector(d[:3])).to_track_quat('-Z', 'Y')
        if prev is not None and q.dot(prev) < 0: q = -q
        prev = q; Q.append(tuple(q))
    bake(cam, f, {'location': D[:, :3], 'rotation_quaternion': np.array(Q)})
    if np.ptp(D[:, 6]) > .01: bake(cd, f, {'lens': D[:, 6:7]})
    if fstop:
        cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; fd = far[:, 0] if focus is None else np.interp(t, [x for x, _ in focus], [v for _, v in focus]); bake(cd.dof, f, {'focus_distance': fd[:, None]}, owner=cd, prefix='dof.')
    return cam

def flicker(o, s, base, pts, amount=.18, seed=0):
    """A light's strength through the film: [(second, share of `base`)], with an uneven flicker."""
    f = np.arange(s.frame_start, s.frame_end + 1); t = (f - 1) / FPS; v = np.interp(t, [p[0] for p in pts], [p[1] for p in pts]); n = np.sin(t * 13.1 + seed) * .5 + np.sin(t * 23.7 + seed * 2) * .3 + np.sin(t * 7.3 + seed * 5) * .5
    bake(o.data, f, {'energy': (base * 39.5 * v * (1 + amount * n))[:, None]})

# ---------------------------------------------------------------- breaking
G9 = 9.81
def cut(P, F, longest):
    """Halves the longest edges until none is longer than `longest`. Returns points, faces, the parent face of each, and
    for each point the two points it came from (for whatever else hangs on the points)."""
    P = [P]; n = len(P[0]); A, B = [np.arange(n)], [np.arange(n)]; src = np.arange(len(F)); allP = P[0]
    for _ in range(14):
        e = np.stack([np.linalg.norm(allP[F[:, i]] - allP[F[:, (i + 1) % 3]], axis=1) for i in range(3)], 1); L = e.argmax(1); bad = e.max(1) > longest
        if not bad.any(): break
        # only halve an edge once, for both faces that share it
        i = np.where(bad)[0]; a, b = F[i, L[i]], F[i, (L[i] + 1) % 3]; c = F[i, (L[i] + 2) % 3]; lo, hi = np.minimum(a, b), np.maximum(a, b); u, inv = np.unique(lo * len(allP) + hi, return_inverse=True); m = len(allP) + inv.ravel()
        ua, ub = u // len(allP), u % len(allP); allP = np.concatenate([allP, (allP[ua] + allP[ub]) / 2]); A.append(ua); B.append(ub)
        F = np.concatenate([F[~bad], np.stack([a, m, c], 1), np.stack([m, b, c], 1)]); src = np.concatenate([src[~bad], src[i], src[i]])
    return allP, F, src, np.concatenate(A), np.concatenate(B)

def spread(v, A, B, n):
    """Values given at the first n points, worked out for the points `cut` added."""
    o = np.empty((len(A),) + v.shape[1:], np.float64); o[:n] = v; i = n
    while i < len(A):
        j = min(len(A), i + 200000)
        while max(A[i:j].max(), B[i:j].max()) >= i: j = i + (j - i) // 2
        o[i:j] = (o[A[i:j]] + o[B[i:j]]) / 2; i = j
    return o

def pieces(P, F, cell, rng):
    """Which piece each face belongs to: what hangs together within one uneven cell."""
    c = P[F].mean(1); w = np.stack([np.sin(c @ v + a) for v, a in ((np.array([1.7, .9, .6]), 0), (np.array([-.8, 1.9, .5]), 2), (np.array([.5, -.7, 2.1]), 4))], 1); k = np.floor((c + w * cell * .35) / cell).astype(np.int64); k -= k.min(0); lab = (k[:, 0] * 100003 + k[:, 1]) * 100003 + k[:, 2]; return np.unique(lab, return_inverse=True)[1].ravel()

def group_break():
    """Moves every piece on its own way from the second it breaks: a throw, a fall, a tumble, and rest where it lands."""
    g = bpy.data.node_groups.get('Films break')
    if g: return g
    g = bpy.data.node_groups.new('Films break', 'GeometryNodeTree'); g.is_modifier = True; I = g.interface; I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N, L = g.nodes, g.links; i, o = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    def at(n, kind='FLOAT_VECTOR'):
        x = N.new('GeometryNodeInputNamedAttribute'); x.data_type = kind; x.inputs['Name'].default_value = n; return next(k for k in x.outputs if k.enabled and k.name == 'Attribute')
    def put(s, v):
        if isinstance(v, bpy.types.NodeSocket): L.new(v, s)
        else: s.default_value = v
    def mt(op, *a):
        n = N.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate(a): put(n.inputs[k], v)
        return n.outputs[0]
    def vm(op, *a):
        n = N.new('ShaderNodeVectorMath'); n.operation = op
        for k, v in enumerate(a): put(n.inputs['Scale' if op == 'SCALE' and k else k], v)
        return n.outputs[0]
    now = N.new('GeometryNodeInputSceneTime').outputs['Seconds']; when = N.new('ShaderNodeSeparateXYZ'); L.new(at('b_when'), when.inputs[0]); t0, land, spin = when.outputs  # breaks at; falls for; turns by, a second
    t = mt('MINIMUM', mt('MAXIMUM', mt('SUBTRACT', now, t0), 0.), land); c = at('b_mid'); p = N.new('GeometryNodeInputPosition').outputs[0]
    fall = N.new('ShaderNodeCombineXYZ'); L.new(mt('MULTIPLY', mt('MULTIPLY', t, t), -G9 / 2), fall.inputs[2]); go = vm('ADD', vm('SCALE', at('b_throw'), t), fall.outputs[0])
    r = N.new('ShaderNodeVectorRotate'); r.rotation_type = 'AXIS_ANGLE'; L.new(p, r.inputs['Vector']); L.new(c, r.inputs['Center']); L.new(at('b_axis'), r.inputs['Axis']); L.new(mt('MULTIPLY', spin, t), r.inputs['Angle'])
    sp = N.new('GeometryNodeSetPosition'); L.new(i.outputs[0], sp.inputs['Geometry']); L.new(vm('ADD', r.outputs[0], go), sp.inputs['Position']); L.new(mt('GREATER_THAN', t, 0.), sp.inputs['Selection'])
    d = N.new('GeometryNodeDeleteGeometry'); L.new(sp.outputs[0], d.inputs[0]); L.new(mt('GREATER_THAN', now, at('b_gone', 'FLOAT')), d.inputs['Selection']); L.new(d.outputs[0], o.inputs[0]); return g

class Flat:
    """A mesh object as arrays: points in the world, triangles, and for each corner its uv and colour."""
    def __init__(s, ob):
        me = ob.data; me.calc_loop_triangles(); n = len(me.vertices); P = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', P); M = np.array(ob.matrix_world); s.P = P.reshape(-1, 3).astype(np.float64) @ M[:3, :3].T + M[:3, 3]
        t = len(me.loop_triangles); s.F = np.empty(t * 3, np.int32); me.loop_triangles.foreach_get('vertices', s.F); s.F = s.F.reshape(-1, 3).astype(np.int64); L = np.empty(t * 3, np.int32); me.loop_triangles.foreach_get('loops', L); s.L = L.reshape(-1, 3); s.M = np.empty(t, np.int32); me.loop_triangles.foreach_get('material_index', s.M)
        s.uv = None; s.mats = list(me.materials); s.col = None
        if me.uv_layers: u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.uv.foreach_get('vector', u); s.uv = u.reshape(-1, 2)[s.L]
        a = me.color_attributes.get('Col')
        if a and a.domain == 'POINT': c = np.empty(n * 4, np.float32); a.data.foreach_get('color', c); s.col = c.reshape(-1, 4)[s.F]
    def pick(s, keep):
        o = object.__new__(Flat); o.P, o.F, o.M, o.mats = s.P, s.F[keep], s.M[keep], s.mats; o.uv = None if s.uv is None else s.uv[keep]; o.col = None if s.col is None else s.col[keep]; return o
    def mesh(s, name):
        """Every triangle that shares a point keeps sharing it."""
        u, inv = np.unique(s.F, return_inverse=True); return build(name, s.P[u], inv.reshape(-1, 3), s.uv, s.col, s.M, s.mats)

def build(name, P, F, uv=None, col=None, M=None, mats=(), points=None, smooth=False):
    me = bpy.data.meshes.new(name); n = len(F); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32))
    if M is not None: me.polygons.foreach_set('material_index', M.astype(np.int32))
    if uv is not None: l = me.uv_layers.new(name='UVMap'); l.uv.foreach_set('vector', uv.astype(np.float32).ravel())
    if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', col.astype(np.float32).ravel())
    for k, v in (points or {}).items():
        v = np.asarray(v, np.float32); vec = v.ndim == 2; a = me.attributes.new(k, 'FLOAT_VECTOR' if vec else 'FLOAT', 'POINT'); a.data.foreach_set('vector' if vec else 'value', v.ravel())
    for m in mats: me.materials.append(m)
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', [smooth] * n); return me

def shatter(name, fl, c, plan, cell=1.4, longest=1.1, thick=0., seed=1, floor=None, gone=1e9):
    """An object made of `fl` that breaks. plan(middles, rng) -> (when, throw): the second each piece breaks (1e9: never) and
    the speed it is thrown at. floor(x, y): how high the ground is under it."""
    if not len(fl.F): return None
    rng = np.random.default_rng(seed); u, inv = np.unique(fl.F, return_inverse=True); P0 = fl.P[u]; F0 = inv.reshape(-1, 3); P, F, src, A, B = cut(P0, F0, longest); lab = pieces(P, F, cell, rng); k = lab.max() + 1
    # corners: where in its parent triangle each new corner lies gives its uv and colour
    T = P0[F0][src]; e0, e1 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]; d00, d01, d11 = (e0 * e0).sum(1), (e0 * e1).sum(1), (e1 * e1).sum(1); den = np.maximum(d00 * d11 - d01 * d01, 1e-18); W = np.empty((len(F), 3, 3))
    for j in range(3): e2 = P[F[:, j]] - T[:, 0]; d20, d21 = (e2 * e0).sum(1), (e2 * e1).sum(1); v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den; W[:, j] = np.clip(np.stack([1 - v - w, v, w], 1), 0, 1)
    at = lambda q: None if q is None else np.einsum('fjk,fkc->fjc', W, q[src])
    # a point for every piece it belongs to
    key_ = lab[:, None] * np.int64(len(P)) + F; q, F2 = np.unique(key_, return_inverse=True); own = q // len(P); P2 = P[q % len(P)]; cnt = np.bincount(own, minlength=k); mid = np.stack([np.bincount(own, P2[:, i], k) for i in range(3)], 1) / cnt[:, None]; low = np.full(k, 1e9); np.minimum.at(low, own, P2[:, 2]); size = np.sqrt(np.maximum.reduceat((np.linalg.norm(P2 - mid[own], axis=1))[np.argsort(own, kind='stable')], np.r_[0, np.cumsum(cnt)[:-1]]))
    when, throw = plan(mid, rng); fl_z = floor(mid[:, 0], mid[:, 1]) if floor else np.full(k, 0.); h = np.maximum(mid[:, 2] - fl_z - rng.uniform(.05, .6, k), 0); vz = throw[:, 2]; land = (vz + np.sqrt(vz * vz + 2 * G9 * h)) / G9; axis = rng.normal(size=(k, 3)); axis /= np.linalg.norm(axis, axis=1, keepdims=True); spin = rng.uniform(.4, 3.2, k) / np.maximum(size, .5)
    me = build(name, P2, F2.reshape(-1, 3), at(fl.uv), at(fl.col), fl.M[src], fl.mats, {'b_when': np.stack([when, land, spin], 1)[own], 'b_mid': mid[own], 'b_throw': throw[own], 'b_axis': axis[own], 'b_gone': np.full(len(P2), gone)})
    ob = bpy.data.objects.new(name, me); c.objects.link(ob)
    if thick: m = ob.modifiers.new('Thick', 'SOLIDIFY'); m.thickness = thick; m.offset = -1; m.use_rim = True
    m = ob.modifiers.new('Break', 'NODES'); m.node_group = group_break(); return ob
