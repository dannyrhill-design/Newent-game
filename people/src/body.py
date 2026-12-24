"""A person from numbers: MakeHuman's base mesh, shaped by its targets, and the parts that are fitted to it."""
import os
import numpy as np
from mh import pack
_bm, _b = pack('base.pack'); _z = np.load(os.environ.get('MHTARGETS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", 'work', 'targets.npz'))
P0 = _b['positions'].reshape(-1, 3).astype(float); FACES = _b['faceVerts'].reshape(-1, 4).astype(int); FUV = _b['faceUVs'].reshape(-1, 4).astype(int); UV = _b['uvs'].reshape(-1, 2).astype(float)
JOINTS, BONES, TARGETS = _bm['joints'], {b['name']: b for b in _bm['bones']}, {n[8:-6] for n in _z.files if n.endswith('.index')}
WOFF, WBONE, WVAL = _b['wOff'].astype(int), _b['wBone'], _b['wVal']; BNAMES = [b['name'] for b in _bm['bones']]
_cache = {}
def target(name):
    if name not in _cache:
        _cache[name] = (_z[f'targets/{name}.index'].astype(int), _z[f'targets/{name}.vector'].reshape(-1, 3) * 1e-3)
    return _cache[name]
def add(v, name, w):
    if abs(w) > 1e-6: i, d = target(name); v[i] += d * w
def tri(x, lo, mid, hi): return {lo: max(0, 1 - 2 * x), mid: 1 - abs(2 * x - 1), hi: max(0, 2 * x - 1)}
def shape(gender=1., age=.5, muscle=.5, weight=.5, height=.5, prop=.5, race=None, cup=.5, firm=.5, mods=None):
    """All values 0 to 1. gender 1 is male; age .5 is 25 years, 1 is 90. mods: {'nose/nose-hump': +-value, or exact target name}; 'l-' targets also apply to the right."""
    v = P0.copy(); race = race or {'caucasian': 1}
    G = {'male': gender, 'female': 1 - gender}; A = {'young': 1 - max(0, 2 * age - 1), 'old': max(0, 2 * age - 1)}
    if age < .5: k = (0.5 - age) / 0.3125; A = {'young': 1 - k, 'child': k}
    M, W = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'), tri(weight, 'minweight', 'averageweight', 'maxweight')
    H, R = tri(height, 'minheight', '', 'maxheight'), tri(prop, 'uncommonproportions', '', 'idealproportions'); C, F = tri(cup, 'mincup', 'averagecup', 'maxcup'), tri(firm, 'minfirmness', 'averagefirmness', 'maxfirmness')
    for g, gw in G.items():
        for a, aw in A.items():
            for r, rw in race.items(): add(v, f'macrodetails/{r}-{g}-{a}', gw * aw * rw)
            for m, mw in M.items():
                for w, ww in W.items():
                    k = gw * aw * mw * ww
                    if k <= 0: continue
                    add(v, f'macrodetails/universal-{g}-{a}-{m}-{w}', k)
                    for d, tab in (('height', H), ('proportions', R)):
                        for h, hw in tab.items():
                            if h and hw and f'macrodetails/{d}/{g}-{a}-{m}-{w}-{h}' in TARGETS: add(v, f'macrodetails/{d}/{g}-{a}-{m}-{w}-{h}', k * hw)
                    if g == 'female':
                        for c, cw in C.items():
                            for f, fw in F.items():
                                n = f'breast/female-{a}-{m}-{w}-{c}-{f}'
                                if n in TARGETS: add(v, n, k * cw * fw)
    for n, x in (mods or {}).items(): mod(v, n, x)
    return v
PAIRS = [('decr', 'incr'), ('down', 'up'), ('in', 'out'), ('backward', 'forward'), ('concave', 'convex'), ('compress', 'uncompress')]
def mod(v, n, x):
    names = [n, n.replace('/l-', '/r-').replace('-left-', '-right-')] if ('/l-' in n or '-left-' in n) else [n]
    for q in names:
        if q in TARGETS: add(v, q, x); continue
        for lo, hi in PAIRS:
            if f'{q}-{hi}' in TARGETS and f'{q}-{lo}' in TARGETS: add(v, f'{q}-{hi if x > 0 else lo}', abs(x)); break
        else: raise KeyError(q)
def joint(v, name): return v[JOINTS[name]].mean(0)
class Part:
    """Something fitted to the body: clothes, hair, eyes."""
    def __init__(s, path):
        m, a = pack(path); s.id, s.meta = m['id'], m; s.refs = a['refs'].reshape(-1, 3).astype(int); s.w = a['weights'].reshape(-1, 3).astype(float); s.off = a['offsets'].reshape(-1, 3).astype(float); s.scale = m['scale']
        s.uv = a['uvs'].reshape(-1, 2).astype(float); s.dele = a['deleteVerts'].astype(int); s.faces, s.fuv, k = [], [], 0
        for n in a["faceSizes"].tolist(): s.faces.append(a['faceVerts'][k:k + n].astype(int)); s.fuv.append(a['faceUVs'][k:k + n].astype(int)); k += n
        s.n = m['vertexCount']
    def fit(s, v):
        sc = np.array([abs(v[q[0]][i] - v[q[1]][i]) / q[2] if q else 1. for i, q in enumerate(s.scale or [None] * 3)])
        return (v[s.refs] * s.w[..., None]).sum(1) + s.off * sc
    def weights(s, W): return (W[s.refs] * np.abs(s.w)[..., None]).sum(1)
