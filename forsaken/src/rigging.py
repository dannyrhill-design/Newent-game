"""His skeleton: the one of people/ with a jaw, ten chains of bones round the robe, seven down the mantle and a swinging
length of iron at each wrist. Cloth and iron are not posed by hand: Cloth lets them hang, swing and slide off his legs."""
from shape import *
import functools
F = person(); J = F.rig.J; NB = len(rg.NAMES)
ROBE_A = np.arange(10) * 2 * np.pi / 10; ROBE_Y = (1.10, .77, .43, .05); CLOAK_U = np.linspace(-.92, .92, 7); CLOAK_S = (.05, .33, .60, .82, 1.)
def _cloak_point(u, s):
    """Middle of the mantle's cloth (as in sculpt.py, without its folds)."""
    a = u * np.interp(.16 + .84 * s, [0, .16, .3, 1], [2.62, 2.35, 2.05, 1.95]); x, z = np.sin(a), -np.cos(a); rx, rz = .300 + .20 * s ** 1.2, .150 + .22 * s ** 1.3; y = 1.640 - .020 * abs(x) - s * 1.63; return np.array([x * rx, max(y, .02), .010 + z * rz - .20 * float(smooth(.45, 1, s)) ** 1.3 * float(smooth(.3, -1, z))])
def _robe_point(a, y): t = (1.15 - y) / 1.15; rx, rz = np.interp(t, [0, .10, .3, 1], [.168, .190, .225, .345]), np.interp(t, [0, .10, .3, 1], [.140, .160, .20, .335]); return np.array([np.sin(a) * rx, y, -.03 + np.cos(a) * rz - .06 * float(smooth(.3, 1, t)) * float(smooth(.2, -1, np.cos(a)))])
ROBE = np.array([[_robe_point(a, y) for y in ROBE_Y] for a in ROBE_A]); CLOAK = np.array([[_cloak_point(u, s) for s in CLOAK_S] for u in CLOAK_U])
EXTRA = [('jaw', 'head', (0, 1.822, .050), (0, 1.72, .15))]
for i in range(10): EXTRA += [(f'robe{i}-{j + 1}', f'robe{i}-{j}' if j else 'hips', ROBE[i, j], ROBE[i, j + 1]) for j in range(3)]
for i in range(7): EXTRA += [(f'cloak{i}-{j + 1}', f'cloak{i}-{j}' if j else 'spine01', CLOAK[i, j], CLOAK[i, j + 1]) for j in range(4)]
def cuff(S): sg = 1 if S == 'L' else -1; w, e = J(f'wrist.{S}'), J(f'lowerarm01.{S}'); return w - rg.nz(w - e) * .045
for S in 'LR': EXTRA.append((f'iron.{S}', f'lowerarm02.{S}', cuff(S) - [0, .040, 0], cuff(S) - [0, .30, 0]))
NAMES = rg.NAMES + [e[0] for e in EXTRA]; IDX = {n: i for i, n in enumerate(NAMES)}; PARENT = rg.PAR + [IDX[e[1]] for e in EXTRA]; HEAD = np.vstack([F.rig.head, [e[2] for e in EXTRA]])
def tail(n):
    for e in EXTRA:
        if e[0] == n: return np.array(e[3], float)
    kids = [i for i, p in enumerate(PARENT[:NB]) if p == IDX[n]]; h = HEAD[IDX[n]]
    if n == 'hips': return h + [0, .08, 0]
    if n == 'head': return h + [0, .2, 0]
    if n.startswith('eye'): return h + [0, 0, .03]
    if n.startswith(('finger', 'foot')): return F.rig.tail(n)
    if n == 'spine01': return J('neck01')
    if n.startswith('wrist'): return J('finger3-1' + n[-2:])
    return HEAD[kids[0]]

# ---------- which points follow which bones ----------
_base = None
def skinw(v, k=5):
    """Weights of the nearest places on the body underneath."""
    global _base
    if _base is None: q, f = divide(F.v[:N], T); q, f = divide(q, f); n0 = np.eye(N); W = F.W[:N]; from scipy.sparse import coo_matrix; _base = (cKDTree(F.v[:N]), W)
    d, i = _base[0].query(v, k=k, workers=4); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); W = (_base[1][i] * w[..., None]).sum(1); return np.hstack([W, np.zeros((len(v), len(NAMES) - NB))])
def chainw(W, m, v, pos, names, across, wrap):
    """Shares points m between chains `across` (a number per point) and down each chain by height."""
    n = len(pos); lo = np.floor(across).astype(int); fr = across - lo; fr = fr * fr * (3 - 2 * fr); idx = np.where(m)[0]
    for q, w in ((lo, 1 - fr), (lo + 1, fr)):
        q = q % n if wrap else np.clip(q, 0, n - 1); ys = pos[q][:, :, 1]; bones = pos.shape[1] - 1; t = np.zeros(len(idx)) # t counts bones down from the top
        for j in range(bones): t += np.clip((ys[:, j] - v[idx, 1]) / np.maximum(ys[:, j] - ys[:, j + 1], 1e-3), 0, 1)
        c = np.clip(t - .5, 0, bones - 1); a = np.floor(c).astype(int); b = np.minimum(a + 1, bones - 1); e = c - a; e = e * e * (3 - 2 * e)
        for bn, x in ((a, 1 - e), (b, e)): np.add.at(W, (idx, np.array([[IDX[names.format(i, j + 1)] for j in range(bones)] for i in range(n)])[q, bn]), w * x)
def weights(part, v):
    v = np.asarray(v, float)
    if part == 'body': return skinw(v)
    if part == 'head':
        W = skinw(v); up = smooth(1.70, 1.76, v[:, 1]); h = IDX['head']; W = W * (1 - up)[:, None]; W[:, h] += up; W[:, [IDX['eye.L'], IDX['eye.R']]] = 0; W /= W.sum(1, keepdims=True)
        line = 1.7795 + .20 * np.clip(.115 - v[:, 2], 0, .10); j = smooth(.006, -.006, v[:, 1] - line) * smooth(.035, .075, v[:, 2]) * smooth(1.665, 1.715, v[:, 1] - .30 * np.clip(.13 - v[:, 2], 0, .1) + .0); inner = (v[:, 2] < .150) & (np.abs(v[:, 0]) < .030) & (np.abs(v[:, 1] - 1.778) < .02); j = np.where(inner, (v[:, 1] < 1.777) * 1., j); W = W * (1 - j)[:, None]; W[:, IDX['jaw']] += j; return W
    if part == 'lower teeth': W = np.zeros((len(v), len(NAMES))); W[:, IDX['jaw']] = 1; return W
    if part in ('crown', 'upper teeth'): W = np.zeros((len(v), len(NAMES))); W[:, IDX['head']] = 1; return W
    if part == 'irons':
        W = np.zeros((len(v), len(NAMES)))
        for S, sg in (('L', 1), ('R', -1)): m = v[:, 0] * sg > 0; c = cuff(S); hang = v[:, 1] < c[1] - .048; hang &= np.linalg.norm((v - c) * [1, 0, 1], axis=1) < .06; W[m & hang, IDX[f'iron.{S}']] = 1; W[m & ~hang, IDX[f'lowerarm02.{S}']] = 1
        return W
    if part == 'robe':
        W = np.zeros((len(v), len(NAMES))); a = np.arctan2(v[:, 0], v[:, 2] + .03) % (2 * np.pi); m = np.ones(len(v), bool); chainw(W, m, v, ROBE, 'robe{}-{}', a / (2 * np.pi) * 10, True); up = smooth(1.02, 1.12, v[:, 1])[:, None]; W *= 1 - up; W[:, IDX['hips']] += up[:, 0]; return W
    if part in ('mantle', 'hands'):
        top = skinw(np.c_[v[:, 0], np.minimum(v[:, 1], 1.66), v[:, 2]], 24)
        for S in 'LR': # the arm may lift the cloth on the shoulder, but not carry it off
            for b in ('upperarm01', 'upperarm02', 'lowerarm01'): x = top[:, IDX[f'{b}.{S}']] * .62; top[:, IDX[f'{b}.{S}']] -= x; top[:, IDX[f'clavicle.{S}']] += x
        for b in ('neck01', 'neck02', 'head'): top[:, IDX['spine01']] += top[:, IDX[b]]; top[:, IDX[b]] = 0
        if part == 'hands': return top
        s = np.clip((1.62 - v[:, 1]) / 1.6, 0, 1); a = np.arctan2(v[:, 0], -(v[:, 2] - .01)); u = np.clip(a / np.interp(.16 + .84 * s, [0, .16, .3, 1], [2.62, 2.35, 2.05, 1.95]), -.92, .92); W = np.zeros((len(v), len(NAMES))); chainw(W, np.ones(len(v), bool), v, CLOAK, 'cloak{}-{}', (u + .92) / 1.84 * 6, False); up = smooth(1.40, 1.60, v[:, 1])[:, None]; return W * (1 - up) + top * up
    raise KeyError(part)

# ---------- cloth and iron ----------
class Cloth:
    """Chains of points that hang from him, fall, and are pushed aside by legs, back and ground."""
    def __init__(s):
        s.rest = [ROBE, CLOAK]; s.top = skinw(CLOAK[:, 0], 12); x = None; s.x = None; s.links = [np.linalg.norm(np.diff(q, axis=1), axis=2) for q in s.rest]; s.side = [np.linalg.norm(ROBE - np.roll(ROBE, -1, 0), axis=2), np.linalg.norm(CLOAK[1:] - CLOAK[:-1], axis=2)]
        for S in 'LR':
            for b in ('upperarm01', 'upperarm02'): q = s.top[:, IDX[f'{b}.{S}']] * .62; s.top[:, IDX[f'{b}.{S}']] -= q; s.top[:, IDX[f'clavicle.{S}']] += q
        s.iron = {}
    def bodies(s, R, H):
        """Capsules for legs and trunk: ends, radii."""
        out = []
        for S in 'LR': h, k, a = H[IDX[f'upperleg01.{S}']], H[IDX[f'lowerleg01.{S}']], H[IDX[f'foot.{S}']]; toe = a + R[IDX[f'foot.{S}']] @ np.array([0, -.04, .14]); out += [(h, k, .115, .085), (k, a, .085, .062), (a, toe, .06, .05)]
        sp, hp = H[IDX['spine01']], H[IDX['hips']]; return out, [(hp, sp, .155, .165)]
    @staticmethod
    def push(x, caps, extra):
        for a, b, ra, rb in caps:
            d = b - a; t = np.clip((x - a) @ d / (d @ d), 0, 1); c = a + t[..., None] * d; o = x - c; l = np.linalg.norm(o, axis=-1); r = ra + (rb - ra) * t + extra; m = l < r; x = np.where(m[..., None], c + o / np.maximum(l, 1e-6)[..., None] * r[..., None], x)
        return x
    def step(s, R, H, dt, ground=None, sub=6, wind=(0, 0, 0), still=.965):
        """R, H: the body's bones (world turns, world places). Gives those of the extra bones except the jaw."""
        ground = ground or (lambda x, z, y: 0. * x); hipR, hip = R[0], H[0]; b = IDX['spine01']; chR, ch = R[b], H[b]; pos = lambda q: hip + (q - F.rig.head[0]) @ hipR.T; chest = lambda q: ch + (q - F.rig.head[b]) @ chR.T
        M = np.einsum('vb,bij->vij', s.top[:, :NB], R); t = s.top[:, :NB] @ (H - np.einsum('bij,bj->bi', R, F.rig.head)); tops = [pos(ROBE[:, 0]), np.einsum('vij,vj->vi', M, CLOAK[:, 0]) + t]; shape = [pos(ROBE), chest(CLOAK)]
        if s.x is None: s.x = [q.copy() for q in shape]; s.o = [q.copy() for q in shape]; s.t0 = [q.copy() for q in tops]
        legs, trunk = s.bodies(R, H); h = dt / sub
        for k in range(sub):
            f = (k + 1) / sub
            for i in (0, 1):
                x, o = s.x[i], s.o[i]; v = (x - o) * still; s.o[i] = x.copy(); x = x + v + (np.array([0, -9.8, 0]) + np.asarray(wind)) * h * h; x[:, 0] = s.t0[i] + (tops[i] - s.t0[i]) * f; stiff = (np.array([0, .10, .035, .012]) if i == 0 else np.array([0, .022, .008, .004, .002]))[None, :, None]; rel = shape[i] - shape[i][:, :1] + x[:, :1]; x = x + (rel - x) * stiff
                for _ in range(4):
                    for j in range(x.shape[1] - 1):
                        d = x[:, j + 1] - x[:, j]; l = np.linalg.norm(d, axis=1, keepdims=True); c = d * (1 - s.links[i][:, j:j + 1] / np.maximum(l, 1e-6))
                        if j == 0: x[:, 1] -= c
                        else: x[:, j] += c * .5; x[:, j + 1] -= c * .5
                    if i == 0: y = np.roll(x, -1, 0)
                    else: y = x[1:]; 
                    a = x if i == 0 else x[:-1]; d = y - a; l = np.linalg.norm(d, axis=2, keepdims=True); L = s.side[i][..., None]; c = d * (1 - np.clip(l, L * .55, L * 1.30) / np.maximum(l, 1e-6)) * .5; c[:, 0] = 0
                    if i == 0: x = x + c - np.roll(c, 1, 0)
                    else: x[:-1] += c; x[1:] -= c
                    x[:, 1:] = s.push(s.push(x[:, 1:], legs, .035 if i == 0 else .07), trunk, .02 if i == 0 else .05)
                    for q in (.25, .5, .75): # the cloth between two points must not cut through a knee either
                        m = x[:, :-1] * (1 - q) + x[:, 1:] * q; c = s.push(m, legs, .042 if i == 0 else .07) - m; x[:, 1:] += c * q; x[:, 1:-1] += c[:, 1:] * (1 - q)
                    edge = getattr(ground, 'edge', None); x[..., 2] = np.where((x[..., 1] < -.12) & (x[..., 2] > edge - .03), edge - .03, x[..., 2]) if edge else x[..., 2]; g = ground(x[..., 0], x[..., 2], x[..., 1]) + .02; m = x[..., 1] < g; x[..., 1] = np.where(m, g, x[..., 1])
                m = x[..., 1] < ground(x[..., 0], x[..., 2], x[..., 1]) + .025; s.o[i] = np.where(m[..., None], x - (x - s.o[i]) * .35, s.o[i]); s.x[i] = x
        s.t0 = tops; Rs, Hs = [], []
        for i, (hr, n) in enumerate(((hipR, 3), (chR, 4))):
            for c in range(len(s.x[i])):
                p = hr
                for j in range(n): d0 = rg.nz(s.rest[i][c, j + 1] - s.rest[i][c, j]); p = F.rig.swing(p @ d0, rg.nz(s.x[i][c, j + 1] - s.x[i][c, j])) @ p; Rs.append(p); Hs.append(s.x[i][c, j].copy())
        for S in 'LR': # a pendulum
            e = IDX[f'iron.{S}']; q = IDX[f'lowerarm02.{S}']; c0 = cuff(S); c = H[q] + R[q] @ (c0 - F.rig.head[q]); a = R[q] @ rg.nz(J(f'wrist.{S}') - J(f'lowerarm01.{S}')); down = rg.nz(np.array([0, -1., 0]) - a * -a[1]); p = c + down * .040; b0 = s.iron.get(S)
            if b0 is None: b0 = (p + [0, -.26, 0], p + [0, -.26, 0])
            x, o = b0
            for _ in range(sub): v = (x - o) * .985; o = x; x = x + v + np.array([0, -9.8 * h * h, 0]); x = p + rg.nz(x - p) * .26; g = float(ground(x[0], x[2], x[1])) + .02; x = np.array([x[0], max(x[1], g), x[2]])
            s.iron[S] = (x, o); Rs.append(F.rig.swing(R[q] @ np.array([0, -1., 0]), rg.nz(x - p)) @ R[q]); Hs.append(p)
        return np.array(Rs), np.array(Hs)

class Actor:
    """Turns a pose (as in people/src/rig.py, plus `jaw` in degrees) into every bone's place, with the cloth following."""
    def __init__(s, p0=None, ground=None): F.rig.tw = {}; s.cloth = Cloth(); s.ground = ground; [s(p0, 1 / 24) for _ in range(90)] if p0 else None
    def __call__(s, p, dt=1 / 24, wind=(0, 0, 0)):
        R, H = F.rig.solve(p); h = IDX['head']; jr = R[h] @ rg.rot([1, 0, 0], np.radians(p.get('jaw', 0))); jh = H[h] + R[h] @ (HEAD[IDX['jaw']] - HEAD[h]); a, b = s.cloth.step(R, H, dt, s.ground, wind=wind); return np.concatenate([R, jr[None], a]), np.concatenate([H, jh[None], b])
def deform(v, W, R, H, chunk=200000):
    out = []; t = H - np.einsum('bij,bj->bi', R, HEAD)
    for i in range(0, len(v), chunk): w = W[i:i + chunk]; M = np.einsum('vb,bij->vij', w, R); out.append(np.einsum('vij,vj->vi', M, v[i:i + chunk]) + w @ t)
    return np.concatenate(out)
PARTS = ('body', 'head', 'crown', 'upper teeth', 'lower teeth', 'robe', 'mantle', 'hands', 'irons')
@functools.lru_cache(None)
def part(name):
    k = ('crown', 'upper teeth', 'lower teeth', 'irons')
    if name in k: # one file holds these four
        q = part('bone'); keep = np.load(WORK + '/bone-kinds.npz')['kind'] == k.index(name); f = q['f'][keep[q['f']].all(1)]; idx = np.cumsum(keep) - 1; return {**{a: q[a][keep] for a in ('v', 'col', 'rough', 'glow')}, 'f': idx[f]}
    z = np.load(f'{WORK}/{name}.npz'); return {k: z[k] for k in z.files}
def four(W):
    """No more than four bones a point."""
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w[w < .01] = 0; w /= w.sum(1, keepdims=True); return i, w
