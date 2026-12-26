"""The figures of the great doorway (gates.py): bodies from the CC0 MakeHuman data that people/ uses, made
heavier and rougher as if in clay, and put into poses. All of them are grown up and none is modelled in detail
where a statue would have a fig leaf. Needs people/get-data.sh to have been run once.

Axes here are those of people/: x to the figure's left, y up, z the way it faces.
"""
import os, sys, functools, numpy as np, trimesh
from scipy.sparse import coo_matrix, diags
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'people', 'src'))
import body, rig as rg, figure
from kit_noise import noise

T = np.concatenate([figure.BODYF[:, [0, 1, 2]], figure.BODYF[:, [0, 2, 3]]]); N = 13380
_e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); _A = coo_matrix((np.ones(len(_e) * 2), (np.r_[_e[:, 0], _e[:, 1]], np.r_[_e[:, 1], _e[:, 0]])), (N, N)).tocsr(); _A.data[:] = 1; _L = diags(1 / np.maximum(np.asarray(_A.sum(1)).ravel(), 1)) @ _A
def smooth(v, n):
    for _ in range(n): v = _L @ v
    return v
def normals(v, f=T):
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for i in range(3): np.add.at(n, f[:, i], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

KINDS = dict(heavy=dict(gender=1., muscle=1., weight=.42, prop=.8), lean=dict(gender=1., muscle=.72, weight=.18, prop=.6), old=dict(gender=1., age=.86, muscle=.55, weight=.12), woman=dict(gender=0., muscle=.72, weight=.34, cup=.25, firm=.8, prop=.8))
SCALP = np.clip((body.P0[:N, 1] - 6.95 - .45 * np.clip(body.P0[:N, 2], -1, 2)) / .4, 0, 1)
# every edge halved and the result evened out, so that no flat faces show
_u, _i = np.unique(np.sort(_e, 1), axis=0, return_inverse=True); _i = _i.ravel(); _m = N + _i.reshape(3, -1).T; T2 = np.concatenate([np.c_[T[:, 0], _m[:, 0], _m[:, 2]], np.c_[T[:, 1], _m[:, 1], _m[:, 0]], np.c_[T[:, 2], _m[:, 2], _m[:, 1]], _m]); N2 = N + len(_u)
_e2 = np.concatenate([T2[:, [0, 1]], T2[:, [1, 2]], T2[:, [2, 0]]]); _A2 = coo_matrix((np.ones(len(_e2) * 2), (np.r_[_e2[:, 0], _e2[:, 1]], np.r_[_e2[:, 1], _e2[:, 0]])), (N2, N2)).tocsr(); _A2.data[:] = 1; _L2 = diags(1 / np.asarray(_A2.sum(1)).ravel().clip(1)) @ _A2
def fine(v):
    w = np.concatenate([v, (v[_u[:, 0]] + v[_u[:, 1]]) / 2])
    for _ in range(3): w = w + (_L2 @ w - w) * .5
    return w

class Body:
    def __init__(s, kind):
        f = figure.Figure(kind, 1.75, morphs=(), **KINDS[kind]); s.rig = f.rig; s.v = f.v[:N]; s.W = f.W[:N]; s.kind = kind
    def pose(s, p, seed=0, strain=1.1):
        """The figure in a pose, its muscles standing out as the pose stretches them."""
        s.rig.tw = {}; R, H = s.rig.solve(p); q = rg.skin(s.v, s.W, s.rig, R, H)[0]; q = q + (q - smooth(q, 14)) * strain
        n = normals(q); w = noise(s.v * [1, .5, 1], .10, seed % 97, 3); q = q + n * (SCALP * (.004 + .011 * w) + noise(q, .05, seed % 31 + 3, 2) * .0025)[:, None]; return q
@functools.lru_cache(None)
def get(kind): return Body(kind)

hd = lambda at, dir, palm, grip='claw', elbow=None, **k: dict(at=at, dir=dir, palm=palm, grip=grip, **k, **({} if elbow is None else dict(elbow=elbow)))
def foot(at, pitch=20, yaw=0, knee=None): return dict(at=at, pitch=pitch, yaw=yaw, **({} if knee is None else dict(knee=knee)))
def _side(p):
    """The same pose seen in a mirror."""
    m = lambda a: (-a[0], a[1], a[2]); r = lambda a: (a[0], -a[1], -a[2]); o = {}
    for k, v in p.items():
        if k == 'hips': v = m(v)
        elif k in ('hipr', 'spine', 'neck', 'head'): v = r(v)
        elif k[:4] in ('hand', 'foot'): v = {a: m(b) if a in ('at', 'dir', 'palm', 'elbow', 'knee') else -b if a == 'yaw' else b for a, b in v.items()}
        if k[-1] in 'LR' and k[:-1] in ('hand', 'foot', 'shrug'): k = k[:-1] + ('R' if k[-1] == 'L' else 'L')
        o[k] = v
    return o

def writhe(q, what=None):
    """One of the damned, from a die: reaching, falling, crouching, crawling, hiding the face."""
    u = lambda a, b: float(q.uniform(a, b)); what = what or q.choice(['reach', 'reach', 'fall', 'fall', 'crouch', 'crawl', 'hide', 'arch', 'hang', 'kneel'])
    if what == 'reach': p = dict(hips=(0, u(.80, .92), 0), hipr=(u(-15, 10), u(-25, 25), u(-14, 14)), spine=(u(-30, 5), u(-30, 30), u(-22, 22)), neck=(u(-20, 0), u(-20, 20), 0), head=(u(-35, 5), u(-30, 30), u(-15, 15)), handL=hd((u(.05, .45), u(1.75, 2.1), u(-.05, .35)), (u(-.2, .3), 1, .1), (0, 0, 1), elbow=(1, .3, u(-.4, .6))), handR=hd((u(-.6, -.1), u(1.1, 2.0), u(-.05, .4)), (u(-.5, .1), 1, .2), (0, 0, 1), elbow=(-1, u(-.4, .4), u(-.4, .6))), footL=foot((u(.05, .25), u(0, .28), u(-.2, .2)), u(10, 45)), footR=foot((u(-.3, -.05), u(0, .15), u(-.35, .1)), u(10, 45)))
    elif what == 'fall': p = dict(hips=(0, .9, 0), hipr=(u(-20, 20), u(-30, 30), u(-15, 15)), spine=(u(-35, 20), u(-30, 30), u(-25, 25)), neck=(u(-25, 5), u(-20, 20), 0), head=(u(-30, 15), u(-30, 30), u(-20, 20)), handL=hd((u(.35, .8), u(1.3, 1.9), u(-.2, .3)), (.8, u(-.2, 1), .1), (0, 0, 1), 'spread', (.4, u(-1, .2), -.3)), handR=hd((u(-.8, -.3), u(1.2, 1.95), u(-.2, .3)), (-.8, u(-.2, 1), .1), (0, 0, 1), 'spread', (-.4, u(-1, .2), -.3)), footL=foot((u(.15, .5), u(.0, .45), u(-.3, .25)), u(25, 60)), footR=foot((u(-.45, -.1), u(0, .4), u(-.3, .25)), u(25, 60)))
    elif what == 'crouch': h = u(.32, .5); p = dict(hips=(0, h, -.05), hipr=(u(10, 35), u(-20, 20), u(-10, 10)), spine=(u(35, 65), u(-20, 20), u(-12, 12)), neck=(u(5, 25), 0, 0), head=(u(0, 30), u(-25, 25), u(-15, 15)), handL=hd((u(.02, .12), .08, u(.10, .16)), (-.1, 1, -.2), (-.3, 0, -1), 'claw', (.6, -1, .3), **{'in': 'head'}), handR=hd((u(-.3, -.1), u(.15, .5), u(.4, .6)), (.2, -.8, .5), (.2, -.5, -1), 'rest', (-1, .1, -.2)), footL=foot((u(.08, .2), 0, u(.1, .3)), u(0, 25), knee=(.4, .6, 1)), footR=foot((u(-.25, -.08), 0, u(-.1, .25)), u(0, 30), knee=(-.4, .6, 1)))
    elif what == 'crawl': p = dict(hips=(0, u(.46, .6), -.1), hipr=(u(60, 85), u(-15, 15), u(-10, 10)), spine=(u(-20, 10), u(-20, 20), u(-15, 15)), neck=(-20, 0, 0), head=(u(-40, -5), u(-35, 35), 0), handL=hd((u(.1, .3), u(.03, .3), u(.7, 1.05)), (0, -.1, 1), (0, -1, 0), 'claw', (1, .4, -.3)), handR=hd((u(-.3, -.1), u(.03, .2), u(.45, .9)), (0, -.1, 1), (0, -1, 0), 'claw', (-1, .4, -.3)), footL=foot((u(.05, .2), .05, u(-.75, -.5)), 60, knee=(.3, -.7, .7)), footR=foot((u(-.25, -.05), .05, u(-.95, -.35)), 60, knee=(-.3, -.7, .7)))
    elif what == 'hide': p = dict(hips=(0, u(.75, .9), 0), hipr=(u(0, 15), u(-25, 25), u(-10, 10)), spine=(u(15, 45), u(-25, 25), u(-15, 15)), neck=(u(5, 25), 0, 0), head=(u(5, 25), u(-15, 15), u(-15, 15)), handL=hd((.05, .07, .13), (-.25, 1, -.1), (0, .1, -1), 'rest', (.7, -1, .5), **{'in': 'head'}), handR=hd((-.05, .05, .14), (.25, 1, -.1), (0, .1, -1), 'rest', (-.7, -1, .5), **{'in': 'head'}), footL=foot((u(.05, .2), u(0, .2), u(-.1, .25)), u(5, 35)), footR=foot((u(-.2, -.05), 0, u(-.3, .1)), u(5, 35)))
    elif what == 'arch': p = dict(hips=(0, u(.6, .8), .1), hipr=(u(-40, -15), u(-30, 30), u(-10, 10)), spine=(u(-50, -25), u(-20, 20), u(-15, 15)), neck=(-20, 0, 0), head=(u(-45, -20), u(-20, 20), 0), handL=hd((u(.2, .6), u(1.2, 1.7), u(-.6, -.2)), (.3, .6, -.8), (0, 1, .4), 'claw', (1, .3, -.2)), handR=hd((u(-.5, -.1), u(1.3, 1.7), u(-.5, .2)), (-.3, .8, -.4), (0, .5, .7), 'claw', (-1, .3, -.2)), footL=foot((u(.1, .3), 0, u(-.1, .3)), u(0, 40)), footR=foot((u(-.3, -.1), 0, u(-.5, .1)), u(0, 50)))
    elif what == 'hang': p = dict(hips=(0, .92, 0), hipr=(u(-8, 8), u(-25, 25), u(-14, 14)), spine=(u(-15, 15), u(-25, 25), u(-28, -8)), neck=(u(0, 25), 0, 0), head=(u(5, 35), u(-20, 20), u(-20, 20)), handL=hd((u(.1, .3), u(1.95, 2.15), u(-.05, .15)), (0, 1, 0), (0, 0, 1), 'fist', (1, .3, 0)), handR=hd((u(-.4, -.2), u(.75, 1.0), u(-.1, .25)), (-.1, -1, .1), (1, 0, 0), 'rest', (-1, 0, -.5)), footL=foot((u(.04, .15), u(-.02, .15), u(-.15, .1)), u(35, 65)), footR=foot((u(-.15, -.04), u(-.02, .3), u(-.2, .1)), u(35, 65)))
    else: p = dict(hips=(0, u(.42, .52), 0), hipr=(u(-10, 20), u(-25, 25), u(-10, 10)), spine=(u(-25, 30), u(-30, 30), u(-20, 20)), neck=(u(-10, 15), 0, 0), head=(u(-30, 25), u(-30, 30), u(-15, 15)), handL=hd((u(.1, .5), u(.9, 1.6), u(.1, .45)), (.1, 1, .5), (0, .2, 1), 'claw', (1, -.5, 0)), handR=hd((u(-.35, 0), u(.6, 1.1), u(.15, .35)), (.4, .4, .3), (.2, 0, -1), 'rest', (-1, -.4, -.1)), footL=foot((u(.1, .25), 0, u(.1, .4)), u(0, 20), knee=(.3, .3, 1)), footR=foot((u(-.2, -.05), .04, u(-.6, -.35)), 65, knee=(-.2, -.5, .8)))
    if q.random() < .5: p = _side(p)
    b = get(str(q.choice(['heavy', 'lean', 'lean', 'old', 'woman', 'woman']))); v = b.pose(p, int(q.integers(1e6))); return v - (v.min(0) + v.max(0)) / 2

def thinker():
    """Sitting forward, right elbow on the left thigh, chin on the back of the hand."""
    p = dict(hips=(0, .50, -.10), hipr=(8, 0, 0), spine=(50, 14, 2), neck=(10, 0, 0), head=(16, -2, 0), handR=hd((.015, -.055, .115), (.55, .30, -.45), (.15, -1, -.35), (62, 66, 70, 74, 30), (.55, -1, .55), **{'in': 'head'}), handL=hd((.20, .47, .50), (-.45, -.55, .55), (-.25, -.8, -.5), 'rest', (1, -.1, -.1)), footL=foot((.13, .02, .32), 4, 8, (.28, .7, 1)), footR=foot((-.15, .0, .16), 24, -14, (-.35, .7, 1))); return get('heavy').pose(p, 5, 1.5)
def shade():
    """Head sunk on the shoulder, one arm held down to where the other two are pointing."""
    p = dict(hips=(.03, .88, 0), hipr=(4, -12, -7), spine=(24, -14, 10), neck=(32, 10, 20), head=(30, 12, 26), shrugL=16, shrugR=10, handL=hd((.10, .78, .52), (-.25, -1, .35), (-.8, -.1, -.5), (18, 52, 62, 66, 22), (1, .3, -.2)), handR=hd((-.33, .70, .06), (-.1, -1, .15), (1, 0, 0), 'claw', (-1, 0, -.6)), footL=foot((.15, 0, .16), 6, 18, (.35, .3, 1)), footR=foot((-.10, 0, -.06), 0, -12)); return get('heavy').pose(p, 11, 1.5)
def pair(q):
    """Two who hold each other as the wind takes them."""
    a = dict(hips=(0, .9, 0), hipr=(-18, 12, 6), spine=(-26, 10, 8), neck=(-8, 0, 0), head=(-18, 20, 6), handL=hd((.30, 1.25, .42), (-.5, .4, .7), (-.6, 0, -.6), 'rest', (1, -.3, .2)), handR=hd((-.25, 1.85, .10), (-.2, 1, 0), (0, 0, 1), 'rest', (-1, .3, .2)), footL=foot((.10, .20, .12), 40), footR=foot((-.10, .05, -.15), 45)); b = dict(hips=(0, .9, 0), hipr=(22, -8, 0), spine=(24, -12, -8), neck=(5, 0, 0), head=(0, -30, 0), handL=hd((.26, 1.25, .42), (-.6, .2, .6), (-.6, 0, -.7), 'rest', (1, -.1, .1)), handR=hd((-.28, 1.0, .40), (.6, 0, .6), (.6, 0, -.7), 'rest', (-1, -.1, .1)), footL=foot((.12, .1, -.05), 35), footR=foot((-.10, .15, -.22), 45))
    A, B = get('woman').pose(a, 3), get('lean').pose(b, 4); A = A * [-1, 1, -1] * [1, 1, 1] + [0, 0, .40]; return A, B
def head(kind, seed=0, **p):
    """Only a head, looking forward, its middle at the origin: (points, triangles)."""
    b = get(kind); v = fine(b.pose(dict(hips=(0, .9, 0), handL=hd((.3, .8, 0), (0, -1, 0), (-1, 0, 0)), handR=hd((-.3, .8, 0), (0, -1, 0), (1, 0, 0)), footL=foot((.1, 0, 0), 0), footR=foot((-.1, 0, 0), 0), **p), seed, 1.6)); k = fine(np.c_[b.W[:, rg.IX['head']], b.v[:, 1], b.v[:, 1]])[:, 0] > .75; f = T2[k[T2].all(1)]; i, g = np.unique(f, return_inverse=True); w = v[i]; return w - (w.min(0) + w.max(0)) / 2, g.reshape(-1, 3)
def skinny(v, tris):
    """A mesh of about so many triangles, with the normals of the full one."""
    import fast_simplification as fs
    w, f = fs.simplify((v := fine(v) if len(v) == N else v).astype(np.float32), T2.astype(np.int32), target_count=tris); n = normals(v, T2); from scipy.spatial import cKDTree; return w.astype(float), f, n[cKDTree(v).query(w)[1]]
