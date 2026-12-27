"""The opening's last shot, 15 seconds: from where the cinematic trailer's shot 35 ends (the snow globe closed on its table)
back down through the glass and the falling snow, over the roofs to the market square, until snow fills the picture. The game
clears that snow away at the player's own starting place.

It is made out of cinematic-town-dome.blend, which the PC has already, so nothing large has to be copied: open that file, then make()."""
import bpy, math
import numpy as np
from mathutils import Vector
NAME, SECONDS, FPS = 'dream', 15., 30
MX, MZ, LIFT = 58., -142., 92.          # the middle of the globe in the game's x and z, and how high it is: trailer/src/globe.py
V = lambda x, up, z: Vector((x, -z, up))
T = lambda t: t * 24 + 1.               # the scenes are written at 24 steps a second and shown at 30
# seconds, where the camera is, what it looks at (the game's x, height, z), lens
PATH = [(0, (58, 292, 850), (58, 100, -142), 27), (2.6, (57, 268, 560), (56, 84, -138), 27), (5.2, (50, 196, 262), (46, 42, -104), 27), (7.8, (40, 118, 122), (34, 20, -60), 27),
        (10.2, (30, 56, 66), (22, 10, -26), 27), (12.6, (21, 24, 36), (14, 7, -16), 27), (15, (16.5, 13, 21), (11, -4., -14), 27)]

def curves(o):
    a = o.animation_data; return [c for l in a.action.layers for st in l.strips for b in st.channelbags for c in b.fcurves] if a and a.action else []
def key(o, path, pts, index=-1, linear=False):
    for t, v in pts:
        if path[0] == '[': o[path[2:-2]] = v
        else: setattr(o, path, v)
        o.keyframe_insert(path, frame=T(t), index=index)
    if linear:
        for c in curves(o):
            if c.data_path == path:
                for k in c.keyframe_points: k.interpolation = 'LINEAR'
def spline(ts, P, x):
    """Smooth through every point, without speeding up and slowing down at each."""
    from numpy.linalg import solve
    n = len(ts); h = np.diff(ts); A = np.zeros((n, n)); B = np.zeros((n, P.shape[1])); d = np.diff(P, axis=0) / h[:, None]
    A[0, 0], A[0, 1] = 2, 1; B[0] = 3 * d[0]; A[-1, -1], A[-1, -2] = 2, 1; B[-1] = 3 * d[-1]
    for i in range(1, n - 1): A[i, i - 1], A[i, i], A[i, i + 1] = h[i], 2 * (h[i - 1] + h[i]), h[i - 1]; B[i] = 3 * (h[i] * d[i - 1] + h[i - 1] * d[i])
    m = solve(A, B); i = np.clip(np.searchsorted(ts, x, 'right') - 1, 0, n - 2); w = ((x - ts[i]) / h[i])[:, None]; H = h[i][:, None]
    return (2 * w ** 3 - 3 * w ** 2 + 1) * P[i] + (w ** 3 - 2 * w ** 2 + w) * H * m[i] + (3 * w ** 2 - 2 * w ** 3) * P[i + 1] + (w ** 3 - w ** 2) * H * m[i + 1]
def sockets(o):
    m = o.modifiers['Snowfall']; return m.properties.inputs, {i.name: i.identifier for i in m.node_group.interface.items_tree if i.in_out == 'INPUT'}
def flakes(s, like, name, camera, seed, **k):
    """Another fall of snow of the same kind."""
    o = like.copy(); o.data = like.data.copy(); o.name = name; o.animation_data_clear(); s.collection.objects.link(o); p, ids = sockets(o); r = np.random.default_rng(seed); n = len(o.data.vertices)
    o.data.vertices.foreach_set('co', r.random(n * 3).astype(np.float32)); o.data.attributes['own'].data.foreach_set('vector', r.random(n * 3).astype(np.float32))
    for a, v in dict(Camera=camera, Eye=camera, **k).items(): getattr(p, ids[a]).value = v
    return o
def size(o, pts):
    p, ids = sockets(o); q = getattr(p, ids['Size'])
    for t, v in pts: q.value = v; q.keyframe_insert('value', frame=T(t))

def make():
    s = next(q for q in bpy.data.scenes if q.name.startswith('35')); up = next(q for q in bpy.data.scenes if q.name.startswith('34')); s.name = NAME; own = next(c for c in s.collection.children if c.name.endswith(' own')); streets = [o for o in next(c for c in up.collection.children if c.name.endswith(' own')).objects if o.name.startswith('Street lamp')]
    old = next(o for o in s.collection.objects if o.name.endswith(' snow')); close = next(o for o in up.collection.objects if o.name.endswith(' snow')); glass = next(o for o in own.objects if o.name.startswith('Glass'))
    lit = {o: max([k.co.y for c in curves(o.data) for k in c.keyframe_points], default=o.data.energy) for o in own.objects if o.type == 'LIGHT'}
    for o in [s, glass, old] + [o.data for o in lit]: o.animation_data_clear()
    s.frame_start, s.frame_end = 1, int(SECONDS * FPS); s['begins'] = 0.; s['pictures'] = int(SECONDS * FPS); n = int(math.ceil(SECONDS * 24)) + 2; r = s.render; r.fps, r.frame_map_old, r.frame_map_new = FPS, 24, FPS
    key(s, '["time"]', [(0, 200.), (SECONDS, 200. + SECONDS)], linear=True)
    # the camera
    cd = bpy.data.cameras.new('Dream camera'); cam = bpy.data.objects.new('Dream camera', cd); s.collection.objects.link(cam); s.camera = cam; cd.clip_start, cd.clip_end, cd.sensor_width = .05, 5000, 36; cd.dof.use_dof = True; cd.dof.focus_distance = 40.; cd.dof.aperture_fstop = 1.2; cam.rotation_mode = 'QUATERNION'; f = np.arange(0, n) / 24
    D = spline(np.array([p[0] for p in PATH], float), np.array([[*V(*e), *V(*a), l] for _, e, a, l in PATH]), np.minimum(f, SECONDS)); prev = None
    for i, d in enumerate(D):
        q = (Vector(d[3:6]) - Vector(d[:3])).to_track_quat('-Z', 'Y'); q = -q if prev is not None and q.dot(prev) < 0 else q; prev = q; cam.location = d[:3]; cam.rotation_quaternion = q; cd.lens = d[6]; cam.keyframe_insert('location', frame=i + 1); cam.keyframe_insert('rotation_quaternion', frame=i + 1)
    # the glass is there and whole; the room beyond it is gone once we are inside
    glass['up'] = 378.; glass['edge'] = 0.; key(s, '["rim"]', [(0, 1.), (3.6, 1.), (5.4, 0.)]); key(s, '["room"]', [(0, 1.), (4.6, 1.), (6.6, 0.)]); key(s, '["sky"]', [(0, .55), (4., .55), (7., 1.)]); key(s, '["fog"]', [(0, 0.), (3.4, .0004), (6.5, .0028), (10., .0060), (12.4, .011), (13.8, .045), (15., .9)]); key(s, '["fog_colour"]', [(0, (.018, .028, .046)), (12., (.018, .028, .046)), (15., (.27, .335, .43))])
    for o, e in lit.items():
        if o.name.startswith('Room'): key(o.data, 'energy', [(0, e), (4.4, e), (6.4, 0.)])
        elif o.name.startswith('Glow'): key(o.data, 'energy', [(0, 16000.), (4., 9000.), (8.6, 500.), (10.5, 0.)])
    for o in streets: q = o.copy(); q.data = o.data.copy(); q.data.animation_data_clear(); own.objects.link(q); e = o.data.energy; key(q.data, 'energy', [(0, 0.), (6., 0.), (10.2, e)])
    # snow: the globe's own; then what falls round the camera; at last so thick and near that nothing else is left
    size(old, [(0, .75), (3., .75), (6., .28), (9., 0.)])
    a = flakes(s, close, 'Snow over the roofs', cam, 11, Follow=.80, Near=1.4); size(a, [(0, 0.), (5.8, 0.), (8., .016), (15., .012)])
    b = flakes(s, close, 'Snow that covers all', cam, 12, Follow=.9, Near=.25, Box=(5, 5, 4)); size(b, [(0, 0.), (11., 0.), (13., .009), (15., .024)])
    return s
