"""The skeleton, reduced to what these people need, and a solver that turns 'hand here, look there' into bone rotations.
World axes: x to the person's left, y up, z the way they face. Rest rotations are identity."""
import numpy as np
import body
def nz(v): v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)
def rot(axis, a):
    x, y, z = nz(axis); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def eul(p=0, y=0, r=0):
    """Degrees. p tips forward (nod), y turns to the person's left, r leans the head to their right."""
    p, y, r = np.radians([p, y, r]); return rot([0, 1, 0], y) @ rot([1, 0, 0], p) @ rot([0, 0, 1], r)
def frame(a, n): a = nz(a); n = nz(n - a * np.dot(a, n)); return np.stack([a, n, np.cross(a, n)], 1)
def slerp(A, B, t):
    R = A.T @ B; c = np.clip((np.trace(R) - 1) / 2, -1, 1); a = np.arccos(c)
    if a < 1e-5: return A
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if np.linalg.norm(ax) < 1e-6: ax = np.array([1., 0, 0])
    return A @ rot(ax, a * t)
def quat(R):
    t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1e-12, 1 + R[i, i] - R[j, j] - R[k, k])) * 2; q = [0, 0, 0, 0]; q[i] = s / 4; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    return nz(q)
SP = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01']; FING = [f'finger{i}-{j}' for i in range(1, 6) for j in range(1, 4)]
KEEP = [('hips', None, 'root')] + [(b, SP[i - 1] if i else 'hips', b) for i, b in enumerate(SP)] + [('neck01', 'spine01', 'neck01'), ('neck02', 'neck01', 'neck02'), ('head', 'neck02', 'head')]
for S in 'LR':
    KEEP += [(f'eye.{S}', 'head', f'eye.{S}'), (f'clavicle.{S}', 'spine01', f'clavicle.{S}'), (f'upperarm01.{S}', f'clavicle.{S}', f'upperarm01.{S}'), (f'upperarm02.{S}', f'upperarm01.{S}', f'upperarm02.{S}'), (f'lowerarm01.{S}', f'upperarm02.{S}', f'lowerarm01.{S}'), (f'lowerarm02.{S}', f'lowerarm01.{S}', f'lowerarm02.{S}'), (f'wrist.{S}', f'lowerarm02.{S}', f'wrist.{S}')]
    KEEP += [(f'{f}.{S}', f'wrist.{S}' if f[-1] == '1' else f'{f[:-1]}{int(f[-1]) - 1}.{S}', f'{f}.{S}') for f in FING]
    KEEP += [(f'upperleg01.{S}', 'hips', f'upperleg01.{S}'), (f'upperleg02.{S}', f'upperleg01.{S}', f'upperleg02.{S}'), (f'lowerleg01.{S}', f'upperleg02.{S}', f'lowerleg01.{S}'), (f'lowerleg02.{S}', f'lowerleg01.{S}', f'lowerleg02.{S}'), (f'foot.{S}', f'lowerleg02.{S}', f'foot.{S}')]
NAMES = [k[0] for k in KEEP]; IX = {n: i for i, n in enumerate(NAMES)}; PAR = [IX[k[1]] if k[1] else -1 for k in KEEP]
def _bone_map():
    mh2 = {k[2]: k[0] for k in KEEP}; out = []
    for b in body.BNAMES:
        q = b
        while q not in mh2: q = 'spine02' if q.startswith('breast') else 'root' if q.startswith('pelvis') else body.BONES[q]['parent']
        out.append(IX[mh2[q]])
    return np.array(out)
BMAP = _bone_map()
def base_weights():
    W = np.zeros((len(body.P0), len(NAMES))); r = np.repeat(np.arange(len(body.P0)), np.diff(body.WOFF)); np.add.at(W, (r, BMAP[body.WBONE]), body.WVAL); return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
TW0 = 0. # the first frame turns the forearm the short way; later frames follow on from the one before
class Rig:
    def __init__(s, v):
        """v: shaped body in metres, y up, origin on the floor."""
        s.head = np.array([body.joint(v, f'{k[2]}____head') for k in KEEP]); s.v = v; s.h = {}
        s.eye_rest = s.head[IX['eye.L']]
        for S in 'LR':
            u, e, w = s.J(f'upperarm01.{S}'), s.J(f'lowerarm01.{S}'), s.J(f'wrist.{S}'); f = nz(s.J(f'finger3-1.{S}') - w); ac = nz(s.J(f'finger2-1.{S}') - s.J(f'finger5-1.{S}')); n = nz(np.cross(f, ac)); 
            if np.dot(n, s.tail(f'finger3-3.{S}') - s.J(f'finger3-1.{S}') - f * .05) < 0: n = -n
            hinge = np.cross(e - u, w - e); s.h[S] = dict(u=nz(e - u), l=nz(w - e), Lu=np.linalg.norm(e - u), Ll=np.linalg.norm(w - e), n=hinge, hf=f, hn=n, Lh=np.linalg.norm(s.tail(f'finger3-3.{S}') - w), ac=ac, side=np.sign(np.dot(n, np.cross(f, ac))))
            u, e, w = s.J(f'upperleg01.{S}'), s.J(f'lowerleg01.{S}'), s.J(f'foot.{S}'); s.h['leg' + S] = dict(u=nz(e - u), l=nz(w - e), Lu=np.linalg.norm(e - u), Ll=np.linalg.norm(w - e), n=np.array([1., 0, 0]), ankle=w[1])
    def J(s, n): return s.head[IX[n]]
    def tail(s, n): return body.joint(s.v, f'{n}____tail')
    def palm(s, S, R, W):
        """Middle of a closed hand, for things held in it."""
        h = s.h[S]; return W + R @ (h['hf'] * h['Lh'] * .5 + h['hn'] * h['Lh'] * .17)
    def hold(s, S):
        """At rest: middle of the closed hand, and axes for a held thing (columns): y toward the thumb, z out of the palm."""
        h = s.h[S]; z = h['hn']; y = nz(h['ac'] - z * np.dot(h['ac'], z)); y = nz(y - h['hf'] * np.dot(y, h['hf'])); return s.palm(S, np.eye(3), s.J(f'wrist.{S}')), np.stack([np.cross(y, z), y, z], 1)
    def ik(s, h, A, T, pole):
        d = T - A; L = np.linalg.norm(d); L2 = np.clip(L, abs(h['Lu'] - h['Ll']) * 1.02, (h['Lu'] + h['Ll']) * .998); d = d / (L + 1e-9); x = (h['Lu'] ** 2 - h['Ll'] ** 2 + L2 ** 2) / (2 * L2); y = np.sqrt(max(h['Lu'] ** 2 - x * x, 0)); p = nz(pole - d * np.dot(pole, d)); E = A + d * x + p * y; W = A + d * L2; u, l = nz(E - A), nz(W - E); n = np.cross(u, l)
        if np.linalg.norm(n) < 1e-3: n = np.cross(p, d)
        return frame(u, n) @ frame(h['u'], h['n']).T, frame(l, n) @ frame(h['l'], h['n']).T, W
    tw = {}
    def solve(s, p):
        """p: hips (pos), hipr, spine (p,y,r), neck, head, look (p,y), handL/R dict(at, dir, palm, in, elbow, grip), footL/R dict(at, yaw, pitch, knee), shrugL/R -> world rotations, world heads."""
        N = len(NAMES); R = [np.eye(3)] * N; H = np.zeros((N, 3))
        def put(n, Rw): i = IX[n]; R[i] = Rw; H[i] = H[PAR[i]] + R[PAR[i]] @ (s.head[i] - s.head[PAR[i]]) if PAR[i] >= 0 else H[i]
        H[0] = p['hips']; R[0] = eul(*p.get('hipr', (0, 0, 0)))
        sp = np.array(p.get('spine', (0, 0, 0)), float); acc = R[0]
        for n, w in zip(SP, (.1, .22, .26, .24, .18)): acc = acc @ eul(*(sp * w)); put(n, acc)
        nk, hd = np.array(p.get('neck', (0, 0, 0)), float), np.array(p.get('head', (0, 0, 0)), float); acc = acc @ eul(*(nk * .5)); put('neck01', acc); acc = acc @ eul(*(nk * .5 + hd * .3)); put('neck02', acc); acc = acc @ eul(*(hd * .7)); put('head', acc)
        lk = p.get('look', (0, 0)); frames = {'world': (np.eye(3), np.zeros(3)), 'head': (acc, H[IX['head']]), 'chest': (R[IX['spine02']], H[IX['spine02']]), 'hips': (R[0], H[0])}
        frames['mouth'] = (acc, H[IX['head']] + acc @ (s.mouth - s.J('head')))
        for S, sg in (('L', 1), ('R', -1)):
            put(f'eye.{S}', acc @ eul(lk[0], lk[1]))
            put(f'clavicle.{S}', R[IX['spine01']] @ rot([0, 0, 1], np.radians(p.get('shrug' + S, 0)) * sg)); h = p['hand' + S]; ar = s.h[S]; put(f'upperarm01.{S}', np.eye(3)); A = H[IX[f'upperarm01.{S}']]; T, Rh, pole, grip = s.aim(S, sg, h, frames)
            up, lo, W = s.ik(ar, A, T, pole); d = up @ ar['u']; mini = s.swing(R[IX[f'clavicle.{S}']] @ ar['u'], d) @ R[IX[f'clavicle.{S}']]
            put(f'upperarm01.{S}', slerp(mini, up, .5)); H[IX[f'upperarm01.{S}']] = A; put(f'upperarm02.{S}', up); put(f'lowerarm01.{S}', lo); 
            l = lo @ ar['l']; rel = Rh @ lo.T; tw = s.twist(rel, l); s.tw[S] = tw = tw + 2 * np.pi * np.round((s.tw.get(S, TW0) - tw) / (2 * np.pi)); put(f'lowerarm02.{S}', rot(l, tw * .6) @ lo); put(f'wrist.{S}', Rh); s.fingers(S, grip, Rh, put)
            f = p['foot' + S]; lg = s.h['leg' + S]; put(f'upperleg01.{S}', np.eye(3)); A = H[IX[f'upperleg01.{S}']]; up, lo, W = s.ik(lg, A, np.asarray(f['at'], float) + [0, lg['ankle'], 0], np.asarray(f.get('knee', (sg * .15, .2, 1)), float)); mini = s.swing(R[0] @ lg['u'], up @ lg['u']) @ R[0]
            put(f'upperleg01.{S}', slerp(mini, up, .6)); put(f'upperleg02.{S}', up); put(f'lowerleg01.{S}', lo); put(f'lowerleg02.{S}', lo); put(f'foot.{S}', eul(f.get('pitch', 0), f.get('yaw', sg * 8), 0))
        return np.array(R), H
    def aim(s, S, sg, h, frames):
        """Where the wrist goes and how the hand is turned. {'mix': (a, b, k)} is part way from one to the other."""
        if 'mix' in h:
            a, b, k = h['mix']; A, B = s.aim(S, sg, a, frames), s.aim(S, sg, b, frames); return A[0] + (B[0] - A[0]) * k + np.array(h.get('arc', (0, 0, 0))) * np.sin(np.pi * k), slerp(A[1], B[1], k), A[2] + (B[2] - A[2]) * k, A[3] + (B[3] - A[3]) * k
        ar = s.h[S]; fR, fO = frames[h.get('in', 'world')]; d = np.asarray(h['dir'], float); n = np.asarray(h['palm'], float) if 'palm' in h else np.cross(d, np.asarray(h['up'], float)) * ar['side']
        Rh = frame(fR @ d, fR @ n) @ frame(ar['hf'], ar['hn']).T; T = fO + fR @ np.asarray(h['at'], float)
        if h.get('grab', True): T = T - s.palm(S, Rh, np.zeros(3))
        g = h.get('grip', 'rest'); g = np.array(s.GRIPS[g], float) if isinstance(g, str) else np.asarray(g, float); return T, Rh, np.asarray(h.get('elbow', (sg * .5, -1, -.35)), float), g
    @staticmethod
    def swing(a, b):
        c = np.cross(a, b); k = np.linalg.norm(c); return np.eye(3) if k < 1e-6 else rot(c, np.arctan2(k, np.dot(a, b)))
    @staticmethod
    def twist(R, ax): q = quat(R); d = np.dot(q[:3], ax); a = 2 * np.arctan2(d, q[3]); return (a + np.pi) % (2 * np.pi) - np.pi
    GRIPS = dict(rest=(15, 22, 26, 30, 10), flat=(4, 4, 5, 6, 0), fist=(75, 80, 85, 85, 35), mug=(52, 55, 58, 60, 28), glass=(40, 43, 47, 52, 22), stem=(32, 38, 52, 60, 26), pinch=(42, 45, 55, 62, 30), point=(4, 70, 80, 85, 35), phone=(24, 28, 34, 38, 8), spread=(8, 6, 8, 12, -8), claw=(30, 30, 32, 34, 14), stick=(62, 66, 72, 74, 34))
    def fingers(s, S, g, Rh, put):
        if isinstance(g, str): c = np.array(s.GRIPS[g], float)
        elif isinstance(g, dict): c = sum(np.array(s.GRIPS[k], float) * w for k, w in g.items())
        else: c = np.asarray(g, float)
        h = s.h[S]
        for i in range(2, 6):
            acc = Rh; a = np.radians(c[i - 2])
            for j, k in ((1, .95), (2, 1.15), (3, .7)): n = f'finger{i}-{j}.{S}'; d = nz((s.tail(n)) - s.J(n)); acc = acc @ rot(np.cross(d, h['hn']), a * k); put(n, acc)
        acc = Rh; a = np.radians(c[4])
        for j, k in ((1, .5), (2, .9), (3, 1.)): n = f'finger1-{j}.{S}'; d = nz(s.tail(n) - s.J(n)); to = nz(h['hn'] * .8 + nz(s.J(f'finger4-1.{S}') - s.J(f'finger2-1.{S}')) * .7); acc = acc @ rot(np.cross(d, to), a * k); put(n, acc)
def skin(v, W, rig, R, H):
    """Linear blend skinning. Returns positions and each vertex's 3x3."""
    M = np.einsum('vb,bij->vij', W, R); t = W @ (H - np.einsum('bij,bj->bi', R, rig.head)); return np.einsum('vij,vj->vi', M, v) + t, M, t
def unskin(q, M, t): return np.linalg.solve(M, (q - t)[..., None])[..., 0]
