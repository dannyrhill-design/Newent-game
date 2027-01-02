"""blender -b food-fight-entrance.blend -P render.py -- [--width 2560] [--out pictures] [--test] [--from N] [--to N] [--frames 10,20] [--samples N]
Numbered pictures, 30 a second. Pictures that are there already are skipped, so it can be stopped and started again. Needs food-fight-entrance.npz beside the .blend."""
import bpy, sys, os, json, math, time, numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(bpy.data.filepath)); argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(n, d): return argv[argv.index(n) + 1] if n in argv else d
WIDTH, TEST = int(arg('--width', 2560)), '--test' in argv; OUT = os.path.abspath(arg('--out', os.path.join(HERE, 'test' if TEST else 'pictures'))); os.makedirs(OUT, exist_ok=True)
D = np.load(os.path.join(HERE, 'food-fight-entrance.npz')); info = json.loads(str(D['info'])); TH, CAM, AT, LAST, STEP = info['things'], info['camera'], info['AT'], info['FRAMES'], info['STEP']; K = {k: D[k] for k in D.files if k != 'info'}
TESTS = [40, 120, 225, 385, 480, 590, 655, 720, 860, 910, 1060, 1180, 1225, 1255, 1275, 1295, 1345, 1400, 1440, 1475, 1510, 1580]
# a picture at t seconds is (t + 3) on the game's own clock
CLOCK = 3.; clamp = lambda v, a=0., b=1.: min(b, max(a, v))
def ease(a, b, x): t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t)
up = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); C3 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); C3i = C3.inverted(); OB = {i: bpy.data.objects[f't{i}'] for i in range(len(TH))}
def place(o, m): M = C3 @ Matrix(((m[0], m[3], m[6], m[9]), (m[1], m[4], m[7], m[10]), (m[2], m[5], m[8], m[11]), (0, 0, 0, 1))) @ C3i; o.matrix_world = M
bent = {i: np.cumsum(K[f'bent_{i}'].astype(np.int32), 0) for i in range(len(TH)) if f'bent_{i}' in K}
IDENT = {}
def steps(s, t):
    """The two steps a moment is between, and how far. The hall is drawn on twos, as animation is; the shop is filmed."""
    first, n = int(K[f'{s}_first']), len(K[f'{s}_club']); j = t * 30 / STEP - first
    if s == 'hall': a = int(clamp(math.floor(j + 1e-6), 0, n - 1)); return a, a, 0.
    a = int(clamp(math.floor(j + 1e-6), 0, n - 1)); b = min(n - 1, a + 1); return a, b, clamp(j - a)
def co(o, P): o.data.vertices.foreach_set('co', np.ascontiguousarray(up(P), np.float32).ravel()); o.data.update()
seen_still = set()
def pose(f):
    t = f / 30; cam = CAM[f]; s = cam['set']; sc = bpy.data.scenes[s]; T = t + CLOCK; a, b, k = steps(s, t); ids = K[f'{s}_ids']; A = K[f'{s}_mat']; M = A[a] * (1 - k) + A[b] * k; st = K[f'{s}_state'][a]
    if s not in seen_still:
        seen_still.add(s)
        for i, m in zip(ids, K[f'{s}_still']): place(OB[i], m)
    if s == 'hall' and k == 0 and seen_still.__contains__(('hall', a)): pass
    else:
        for n, m in zip(K[f'{s}_moving'], M): place(OB[ids[n]], m)
        for i, (v, look) in zip(ids, st):
            o = OB[i]; h = not bool(v)
            if s == 'hall' and v and False: pass
            if o.hide_render != h: o.hide_render = h
            if s == 'hall' and o['look'] != look: o['look'] = float(look); o.update_tag()
        seen_still.discard(next((q for q in seen_still if isinstance(q, tuple)), None)); seen_still.add((s, a))
    L = lambda key: K[f'{s}_{key}'][a] * (1 - k) + K[f'{s}_{key}'][b] * k; wall, club = L('wall'), L('club'); sc['uTime'] = T; [sc.__setitem__(n, float(v)) for n, v in zip(('uTip', 'uLive', 'uReach', 'uGape', 'uOn', 'uBend'), wall)]
    if s == 'shop':
        if t < AT['pierce']: sc['uLive'] = 0.; sc['uTip'] = 9.; sc['uReach'] = -1.
        flick = .8 + .2 * math.sin(T * 9.3) * math.sin(T * 5.7 + 1) + .1 * math.sin(T * 17.1)
        for i, p in enumerate(L('lamps')): l = bpy.data.objects[f'lamp{i}']; l.data.energy = float(p) * 4 * math.pi * LIGHT * (flick if l.data.color[2] < .1 else 1); l.hide_render = bool(p < .002)
        fc = bpy.data.objects['face']; fc.hide_render = cam['shot'] not in ('contender', 'hungry', 'you'); fc.location = (.95, 2.1, 2.1) if cam['shot'] == 'you' else (-.5, 4.1, 1.95); fc.rotation_quaternion = (Vector((.3, 3.3, 1.55) if cam['shot'] == 'you' else (.35, 5.2, 1.6)) - fc.location).to_track_quat('-Z', 'Y')
        skin(a, b, k); flesh(T); crowds(t, a, b, k)
        for i, X in bent.items():
            js = K[f'bent_{i}_at']; j = a + k
            if j < js[0] - 1e-6: continue
            q = int(np.searchsorted(js, a, 'right') - 1); q = max(0, q); r = min(len(js) - 1, q + 1) if k else q; P = (X[q] * (1 - k) + X[r] * k) / 4000; P = P.reshape(-1, 3)
            if TH[i]['kind'].startswith('flesh'): P = P + beat(P, normals(OB[i], P), T, .35)
            co(OB[i], P)
        join(float(sc['uTip']))
    else:
        sc['uClub'], sc['uBeat'], sc['uSpin'] = (float(v) for v in club[:3]); sc['uBall'] = [float(club[3]), float(-club[5]), float(club[4])]; bpy.data.objects['sun'].data.energy = math.pi * .84 * (1 - float(club[0])); q = K['hall_spots'][a].reshape(3, 4, 3)
        for i in range(4):
            o = bpy.data.objects[f'spot{i}']; frm, aim, hue = Vector(up(q[0][i])), Vector(up(q[1][i])), q[2][i]; d = aim - frm; top = float(max(hue)); o.location = frm; o.rotation_quaternion = d.to_track_quat('-Z', 'Y'); o.data.color = [float(x) / top for x in hue]; o.data.energy = 4 * math.pi ** 2 * d.length ** 2 * min(1.35, top * 1.15 if top > .35 else .85) * float(club[0]) * (.78 + .4 * float(club[1])); o.hide_render = bool(club[0] < .02)
        for i, v in zip(K['hall_dyn_ids'], K['hall_dyn'][a]):
            o = OB[i]
            if TH[i]['kind'] == 'light': o['dyn'] = [0. if np.isnan(x) else float(x) for x in v]; o.update_tag()
            elif not np.isnan(v[0]): o['glow'] = float(v[0]); o.update_tag()
    look_at(sc, cam, t); return s
LIGHT = 4.
SKIN = [i for i, q in enumerate(TH) if q['kind'] == 'skin']
def join(tip):
    """Where nothing is cut the two halves of the wall are one: they share their light."""
    M = []
    for i in SKIN: me = OB[i].data; n = np.empty(len(me.vertices) * 3, np.float32); me.vertex_normals.foreach_get('vector', n); M.append(n.reshape(-1, 3))
    W = {73 * 38: 38, 105 * 54: 54}[len(M[0])]; rows = len(M[0]) // W; y = np.arange(rows) / (rows - 1) * 3.; whole = ~((y > tip) & (y < 2.25)); A, B = (n.reshape(rows, W, 3) for n in M); s = A[:, 6] + B[:, 6]; s /= np.maximum(1e-9, np.linalg.norm(s, axis=1, keepdims=True))
    for n, i in zip((A, B), SKIN): n[:, :4] = n[:, 4:5]; n[whole, :6] = s[whole, None]; a = OB[i].data.attributes['nrm']; a.data.foreach_set('vector', n.ravel()); OB[i].data.update()
def normals(o, P):
    me = o.data; n = np.empty(len(me.vertices) * 3, np.float32); me.vertex_normals.foreach_get('vector', n); n = n.reshape(-1, 3); return np.stack([n[:, 0], n[:, 2], -n[:, 1]], -1)
def beat(P, N, T, live):
    b = max(0, math.sin(T * 4.1)) ** 6 + .6 * max(0, math.sin(T * 4.1 - .9)) ** 6; x, y, z = P.T; return N * (live * (.022 * np.sin(T * 1.3 + y * 2.4 + x * 1.7 - z * 2.6) + .012 * b * (.6 + .4 * np.sin(x * 9 + y * 7))))[:, None]
def flesh(T):
    for i, th in enumerate(TH):
        if th['kind'] == 'flesh:1' and not th['inst'] and not OB[i].hide_render: P = K[f'base_{i}']; co(OB[i], P + beat(P, K[f'nor_{i}'], T, 1.))
def skin(a, b, k):
    for i, th in enumerate(TH):
        if th['kind'] != 'skinned' or OB[i].hide_render: continue
        w = th['who']; B = (K[f'bones_{w}'][a] * (1 - k) + K[f'bones_{w}'][b] * k).reshape(-1, 4, 3).transpose(0, 2, 1); P = K[f'base_{i}'].copy(); W = K[f'weight_{i}']; J = K[f'joint_{i}']; mo = K[f'morphs_{w}'][a] * (1 - k) + K[f'morphs_{w}'][b] * k if K[f'morphs_{w}'].size else []
        for j, v in enumerate(mo):
            if abs(v) > 1e-3 and f'morph_{i}_{j}' in K: P[K[f'morph_{i}_{j}_at']] += K[f'morph_{i}_{j}'] * v
        H = np.c_[P, np.ones(len(P))] @ K[f'bind_{i}'].T; out = np.zeros((len(P), 3)); W = W / np.maximum(1e-6, W.sum(1, keepdims=True))
        for c in range(4): out += W[:, c:c + 1] * np.einsum('nij,nj->ni', B[J[:, c]], H)
        o = OB[i]; o.matrix_world = Matrix(); co(o, out)
def crowds(t, a, b, k):
    for i, th in enumerate(TH):
        if f'inst_{i}' not in K or OB[i].hide_render: continue
        js = K[f'inst_{i}_at']; q = max(0, int(np.searchsorted(js, a, 'right') - 1)); r = min(len(js) - 1, q + 1) if k else q; X = K[f'inst_{i}']; M = X[q] * (1 - k) + X[r] * k; P = K[f'base_{i}'].copy()
        if th['kind'] == 'eyes': z = np.clip((P[:, 2] - .86) / .14, 0, 1); P[:, 2] += .09 * z * z * (3 - 2 * z)
        co(OB[i], (np.einsum('nij,vj->nvi', M[:, :, :3], P) + M[:, None, :, 3]).reshape(-1, 3))
def look_at(sc, c, t):
    o = sc.camera; at, to = Vector(up(np.array(c['at']))), Vector(up(np.array(c['to']))); d = to - at; o.location = at; q = d.to_track_quat('-Z', 'Y'); from mathutils import Quaternion; o.rotation_quaternion = q @ Quaternion((0, 0, 1), c['roll']); cd = o.data; cd.lens_unit = 'FOV'; cd.sensor_height = 24; cd.lens = 12 / math.tan(math.radians(c['fov']) / 2)
    dof = {'contender': 1.15, 'hungry': 1.1, 'blade': .78, 'eyes': .8, 'decks': 1.5}.get(c['shot']); cd.dof.use_dof = bool(dof); cd.dof.aperture_fstop = 2.2 if sc.name == 'shop' else 3.; cd.dof.focus_distance = dof or 5.
    if sc.name == 'shop' and dof is None and c['shot'] in ('counter', 'look', 'you'): cd.dof.use_dof = True; cd.dof.focus_distance = {'counter': 3.2, 'look': (Vector((.35, 5.2, 1.5)) - at).length, 'you': 1.9}[c['shot']]; cd.dof.aperture_fstop = 5.6 if c['shot'] == 'counter' else 2.8
    if sc.name == 'hall' and c['shot'] in ('four', 'face', 'drop', 'dj'): cd.dof.use_dof = True; cd.dof.focus_distance = d.length * .97; cd.dof.aperture_fstop = {'four': .55, 'face': .5}.get(c['shot'], .9)
    p = bpy.data.objects[f'pane-{sc.name}']; h = 2 * .05 * math.tan(math.radians(c['fov']) / 2) * 1.02; p.scale = (h * 16 / 9, h, 1); [sc.__setitem__(k, float(c[k])) for k in ('rush', 'flash', 'fade', 'snow')]; sc['tick'] = float(math.floor(t * 12)); sc['rushwarm'] = [.95, .1, .08] if sc.name == 'shop' else [1., .98, 1.]
    if sc.name == 'shop': sc['rush'] = 0.; sc['flash'] = .5 * float(c['flash'])     # the shop is filmed: no speed lines there
    sc.compositing_node_group.nodes['negative'].inputs[0].default_value = float(c['neg']) if sc.name == 'hall' else 0.; cards(sc, c, t)
# the names: [card, from, to, where on the picture (left edge, height), size]
NAMES = [(w, AT['four'] + n * AT['each'] + .06, AT['four'] + (n + 1) * AT['each'], .05, .17, 1.) for n, w in enumerate(('horse', 'lips', 'event', 'blob'))] + [('lord', AT['lord'] + .1, AT['dj'], .05, .17, 1.), ('dj', AT['decks'] - 1.35, AT['decks'], .05, .17, 1.35), ]
def cards(sc, c, t):
    if sc.name != 'hall': return
    h = 2 * math.tan(math.radians(c['fov']) / 2); w = h * 16 / 9
    for n, a, b, x, y, size in NAMES:
        o = bpy.data.objects[f'card-{n}']; on = a <= t < b
        for q in o.children: q.hide_render = not on
        if on: k = clamp((t - a) / .17); k = 1 - (1 - k) ** 3; s = h * size * .62; d = sc.camera.data.dof.focus_distance * .95 if sc.camera.data.dof.use_dof else .3; drift = .012 * (t - a); o.scale = (s * d, s * d, s * d); o.location = (((x - .5) * w - (1 - k) * w * .9 + drift * w) * d, ((y - .5) * h) * d, -d); o.rotation_euler = (0, 0, .07)
def main():
    frames = [int(q) for q in arg('--frames', '').split(',') if q] or (TESTS if TEST else range(int(arg('--from', 0)), int(arg('--to', LAST - 1)) + 1)); t0 = time.time(); n = 0
    for s in bpy.data.scenes:
        s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = WIDTH, WIDTH * 9 // 16, 100
        for nd in s.compositing_node_group.nodes:
            if nd.name == 'soft': k = 38 * WIDTH / 2560; nd.inputs['Size'].default_value = [k] * len(nd.inputs['Size'].default_value)
        if arg('--samples', None): s.eevee.taa_render_samples = int(arg('--samples', 16))
        if '--quick' in argv: s.eevee.use_raytracing = False
    for f in frames:
        path = os.path.join(OUT, f'{f:04d}.png')
        if os.path.exists(path) and os.path.getsize(path) > 1000 and not TEST: continue
        t1 = time.time(); s = pose(f); sc = bpy.data.scenes[s]; t2 = time.time(); part = os.path.join(OUT, f'part-{f:04d}.png'); sc.render.filepath = part; bpy.context.window_manager and None; bpy.ops.render.render(write_still=True, scene=s); os.replace(part, path); n += 1; print(f'picture {f} of {LAST - 1} {CAM[f]["shot"]} set {t2 - t1:.1f}s drawn {time.time() - t2:.1f}s all {time.time() - t0:.0f}s', flush=True)
    print('FINISHED', n, 'pictures in', OUT, flush=True)
main()
