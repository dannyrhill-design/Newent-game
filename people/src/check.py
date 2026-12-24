"""Reads the finished files back: do the loops join, does anything jerk, is anything missing or not a number?"""
import sys, json, struct, glob, os, numpy as np
bad = 0
for p in sorted(glob.glob((os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", 'out')) + '/*.glb')):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: 'f4', 5122: 'i2', 5120: 'i1', 5123: 'u2', 5121: 'u1'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(B, t, a['count'] * k, o).reshape(-1, k).astype(float)
    A = j['animations'][0]; seam = step = 0.; who = ''; dur = 0
    for c in A['channels']:
        s = A['samplers'][c['sampler']]; q = acc(s['output']); assert np.isfinite(q).all(); T = acc(s['input'])[:, 0]; dur = max(dur, T[-1])
        if c['target']['path'] != 'rotation' or len(q) < 2: continue
        q = q / np.linalg.norm(q, axis=1, keepdims=True); an = lambda a, b: np.degrees(2 * np.arccos(np.clip(np.abs((a * b).sum(-1)), 0, 1))); seam = max(seam, an(q[0], q[-1])); r = (an(q[1:], q[:-1]) / np.diff(T)).max()
        if r > step: step, who = r, j['nodes'][c['target']['node']]['name']
    v = np.concatenate([acc(m['primitives'][0]['attributes']['POSITION']) for m in j['meshes']]); ok = seam < 4 and np.isfinite(v).all() and [a['name'] for a in j['animations']] == ['loop']; bad += not ok
    if '-far' not in p or not ok: print(f"{os.path.basename(p):26s} {dur:5.1f} s  seam {seam:4.1f} deg  fastest {step:5.0f} deg/s ({who})", '' if ok else 'BAD')
print('problems:', bad)
