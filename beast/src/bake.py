"""Adds movements to the Beast the game already has, without Blender and without making him again: the same acting, written straight into his file.

Usage, in beast/:  python src/bake.py lines ../map/public/models/beast-face/beast.json [name of a line ...]
                   python src/bake.py jig ../map/public/models/beast/beast.json
`lines` takes out every say_... whose voice/<line>.json is gone, and puts in the ones it has not got (or the ones named, again).
Needs numpy, scipy and scikit-image only: a small stand-in below takes the place of the parts of Blender that anim.py asks for."""
import base64, json, os, sys, types
from unittest.mock import MagicMock
import numpy as np
from scipy.spatial.transform import Rotation as R

class Quat:
    def __init__(s, r): s.r = r
    def slerp(s, o, t): return Quat(s.r * R.from_rotvec((s.r.inv() * o.r).as_rotvec() * t))
    def to_matrix(s): return s.r.as_matrix()
class Matrix:
    def __init__(s, m): s.m = np.array(m, float)
    def to_quaternion(s): return Quat(R.from_matrix(s.m))
bpy = MagicMock(); rig = MagicMock(); rig.data.bones = []; bpy.data.objects.__getitem__.return_value = rig
sys.modules['bpy'] = bpy; sys.modules['mathutils'] = types.SimpleNamespace(Matrix=Matrix); os.environ.setdefault('BEAST_BLEND', '-')
import anim
what, path, only = sys.argv[1], sys.argv[2], sys.argv[3:]; FPS = 30
doc = json.load(open(path)); data = base64.b64decode(doc['buffers'][0]['uri'].split(',')[1]); parts = [data[v.get('byteOffset', 0):][:v['byteLength']] for v in doc['bufferViews']]
C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); nodes = doc['nodes']; at = {n.get('name'): i for i, n in enumerate(nodes)}; parent = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}; rot = lambda i: R.from_quat(nodes[i].get('rotation', [0, 0, 0, 1])).as_matrix()
def world(i): return (world(parent[i]) if i in parent else np.eye(3)) @ rot(i)
REST = {n: world(at[n]) for n in anim.BN}; ROOT = world(parent[at['root']]) if at['root'] in parent else np.eye(3)
made = {}
def add(a, kind, normal=False, **more):
    """A row of numbers in the file; the same row only once, as his face and its fur always move alike."""
    key = (a.dtype.char, kind, normal, a.tobytes())
    if key not in made: made[key] = put(a, kind, normal, **more)
    return made[key]
def put(a, kind, normal, **more): parts.append(a.tobytes()); doc['bufferViews'].append({'buffer': 0, 'byteLength': a.nbytes}); doc['accessors'].append({'bufferView': len(parts) - 1, 'componentType': {'f': 5126, 'h': 5122, 'H': 5123}[a.dtype.char], 'count': len(a) if kind != 'SCALAR' else a.size, 'type': kind, **({'normalized': True} if normal else {}), **more}); return len(doc['accessors']) - 1
def bake(name, dur, fn, frames, face=None):
    """One movement: turns as 16-bit numbers, and only for what moves; every line begins and ends on the same frame, so the rest is left where that puts it."""
    poses = []; shapes = []
    for i in range(frames + 1):
        D, pel = anim.solve(fn(i / frames)); W = {n: C @ D[n] @ C.T @ REST[n] for n in anim.BN}; poses.append(({n: R.from_matrix((W[p].T if (p := anim.BN[n][2]) else ROOT.T) @ W[n]).as_quat() for n in anim.BN}, REST['root'].T @ C @ (pel - anim.HEADS['root'])))
        if face is not None: shapes.append(dict(face[-1]))
    clip = {'name': name, 'channels': [], 'samplers': []}; time = lambda k: add(np.arange(k, dtype=np.float32) * np.float32(dur / (k - 1)), 'SCALAR', min=[0.], max=[float(dur)]); full = time(frames + 1); ends = time(2)
    def track(node, path_, a, kind, still, normal=True, group=1):
        a = np.asarray(a, float); a = np.concatenate([a[:1], a[-1:]]) if still else a; b = np.round(np.clip(a, -1, 1) * 32767).astype(np.int16) if normal else a.astype(np.float32); flat = b.reshape(-1, 1) if kind == 'SCALAR' else b
        clip['samplers'].append({'input': ends if still else full, 'output': add(np.ascontiguousarray(flat), kind, normal), 'interpolation': 'LINEAR'}); clip['channels'].append({'sampler': len(clip['samplers']) - 1, 'target': {'node': node, 'path': path_}})
    for n in anim.BN:
        q = np.array([p[0][n] for p in poses]); s = np.ones(len(q)); s[1:] = np.cumprod(np.where((q[1:] * q[:-1]).sum(1) < 0, -1, 1)); q *= s[:, None]; track(at[n], 'rotation', q, 'VEC4', np.abs(q - q[0]).max() < 2e-4)
    x = np.array([p[1] for p in poses]); track(at['pelvis'], 'translation', x, 'VEC3', np.abs(x - x[0]).max() < 1e-4, False)
    if face is not None:
        for i, n in enumerate(nodes):
            names = doc['meshes'][n['mesh']].get('extras', {}).get('targetNames') if 'mesh' in n else None
            if names: track(i, 'weights', np.array([[min(max(m.get(k, 0.), 0), 1.35) for k in names] for m in shapes]), 'SCALAR', False, False)      # above 1 at times, so not as short numbers
    doc['animations'].append(clip); print(name, round(dur, 2), flush=True)
def save():
    """Leave out whatever nothing uses any more."""
    used = sorted({s[k] for a in doc['animations'] for s in a['samplers'] for k in ('input', 'output')} | {v for m in doc['meshes'] for p in m['primitives'] for t in [p['attributes'], *p.get('targets', []), {'i': p.get('indices')}] for v in t.values() if v is not None} | {s['inverseBindMatrices'] for s in doc.get('skins', [])}); new = {o: i for i, o in enumerate(used)}
    for a in doc['animations']:
        for s in a['samplers']: s.update({k: new[s[k]] for k in ('input', 'output')})
    for m in doc['meshes']:
        for p in m['primitives']:
            for t in [p['attributes'], *p.get('targets', [])]: t.update({k: new[v] for k, v in t.items()})
            if 'indices' in p: p['indices'] = new[p['indices']]
    for s in doc.get('skins', []): s['inverseBindMatrices'] = new[s['inverseBindMatrices']]
    doc['accessors'] = [doc['accessors'][o] for o in used]; holds = [h for a in doc['accessors'] for h in (a, *(a['sparse'][k] for k in ('indices', 'values') if 'sparse' in a)) if 'bufferView' in h]; views = sorted({h['bufferView'] for h in holds}); moved = {o: i for i, o in enumerate(views)}; out = bytearray(); keep = []
    for h in holds: h['bufferView'] = moved[h['bufferView']]
    for o in views: out += b'\0' * (-len(out) % 4); keep.append({**doc['bufferViews'][o], 'byteOffset': len(out)}); out += parts[o]
    out += b'\0' * (-len(out) % 4); doc['bufferViews'] = keep; doc['buffers'] = [{'byteLength': len(out), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(bytes(out)).decode()}]; json.dump(doc, open(path, 'w'), separators=(',', ':')); print(len(json.dumps(doc)) / 1e6, 'MB')
if __name__ == '__main__':
    have = {a['name'] for a in doc['animations']}
    if what == 'jig': from jig import MOVES as todo; face = None; gone = {m[0] for m in todo}
    else:
        from acting import FACE as face, SAY; anim.FPS = FPS; names = {n for n, *_ in SAY}; only = {'say_' + o.replace('-', '_') for o in only}; todo = [(n, d, f, round(d * FPS), False) for n, d, f in SAY if n in only or n not in have]; gone = {n for n in have if n.startswith('say_') and n not in names} | {m[0] for m in todo}
    doc['animations'] = [a for a in doc['animations'] if a['name'] not in gone]
    for name, dur, fn, frames, _ in todo: bake(name, dur, fn, frames, face)
    save()
