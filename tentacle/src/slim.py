"""slim.py file.glb: rewrites it smaller without needing a decoder. Skin weights go to bytes, and hair keeps its face shapes but not their separate normals."""
import json, struct, sys, numpy as np
p = sys.argv[1]; b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]; A, B = j['accessors'], j['bufferViews']; raw = lambda i: bin_[B[i].get('byteOffset', 0):][:B[i]['byteLength']]; new = {}
for m in j['meshes']:
    for q in m['primitives']:
        a = A[q['attributes']['WEIGHTS_0']]
        if a['componentType'] == 5126 and a['bufferView'] not in new:
            w = np.frombuffer(raw(a['bufferView']), '<f4').reshape(-1, 4); u = np.round(w * 255).astype(int); u[np.arange(len(u)), u.argmax(1)] += 255 - u.sum(1); new[a['bufferView']] = u.astype(np.uint8).tobytes(); a.update(componentType=5121, normalized=True)
        if 'Fur' in m['name']: [t.pop('NORMAL', None) for t in q.get('targets', [])]
used = set()
def walk(prim): used.update([prim['indices'], *prim['attributes'].values()]); [used.update(t.values()) for t in prim.get('targets', [])]
[walk(q) for m in j['meshes'] for q in m['primitives']]; [used.update((s['input'], s['output'])) for a in j['animations'] for s in a['samplers']]; used.update(s['inverseBindMatrices'] for s in j['skins'])
ai = {o: k for k, o in enumerate(sorted(used))}; j['accessors'] = [A[o] for o in sorted(used)]; f = lambda d: {k: ai[v] for k, v in d.items()}
for m in j['meshes']:
    for q in m['primitives']:
        q['indices'] = ai[q['indices']]; q['attributes'] = f(q['attributes'])
        if 'targets' in q: q['targets'] = [f(t) for t in q['targets']]
for a in j['animations']:
    for s in a['samplers']: s.update(input=ai[s['input']], output=ai[s['output']])
for s in j['skins']: s['inverseBindMatrices'] = ai[s['inverseBindMatrices']]
out, views, vi = bytearray(), [], {}
def view(o):
    if o not in vi: d = new.get(o) or raw(o); vi[o] = len(views); views.append({**B[o], 'byteOffset': len(out), 'byteLength': len(d)}); out.extend(d + b'\0' * (-len(d) % 4))
    return vi[o]
for a in j['accessors']:
    if 'bufferView' in a: a['bufferView'] = view(a['bufferView'])
    if 'sparse' in a: a['sparse']['indices']['bufferView'] = view(a['sparse']['indices']['bufferView']); a['sparse']['values']['bufferView'] = view(a['sparse']['values']['bufferView'])
for i in j['images']: i['bufferView'] = view(i['bufferView'])
j['bufferViews'] = views; j['buffers'] = [dict(byteLength=len(out))]; t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
open(p, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(out)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + out); print('slimmed', round(len(b) / 1e6, 2), 'to', round((28 + len(t) + len(out)) / 1e6, 2), 'MB')
