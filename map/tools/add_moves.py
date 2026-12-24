"""Give a model in the game more movements, without making it all again.

Usage: python3 tools/add_moves.py ferry.glb public/models/beast/beast.json

`ferry.glb` holds movements for the same skeleton (made by beast/src/punt.py). They are matched to the model bone by bone, by name.
A movement that the model already has is replaced. Its shape and its pictures are left as they are.
"""
import base64, json, pathlib, struct, sys

WIDTH, SIZE = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}, {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5126: 4}
raw, home = pathlib.Path(sys.argv[1]).read_bytes(), pathlib.Path(sys.argv[2])
length = struct.unpack('<I', raw[12:16])[0]; more, data = json.loads(raw[20:20 + length]), raw[28 + length:]
doc = json.loads(home.read_text()); head, body = doc['buffers'][0]['uri'].split(',', 1); names = {n.get('name'): i for i, n in enumerate(doc['nodes'])}


def take(doc, data, i):
    """The numbers behind one accessor, closed up."""
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; one = WIDTH[a['type']] * SIZE[a['componentType']]; step = v.get('byteStride', one); at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return b''.join(data[at + k * step:][:one] for k in range(a['count']))


fresh = {a['name'] for a in more['animations']}; old = base64.b64decode(body)
doc['animations'] = [a for a in doc['animations'] if a['name'] not in fresh]
# leave out what only the replaced movements used
used = sorted({s[k] for a in doc['animations'] for s in a['samplers'] for k in ('input', 'output')} | {i for m in doc['meshes'] for p in m['primitives'] for i in [p.get('indices'), *p['attributes'].values(), *(x for t in p.get('targets', []) for x in t.values())] if i is not None} | {s['inverseBindMatrices'] for s in doc.get('skins', []) if 'inverseBindMatrices' in s})
views, packed, accessors, moved, homes = [], bytearray(), [], {}, {}


def view(v, chunk):
    packed.extend(b'\0' * (-len(packed) % 4)); views.append({**v, 'buffer': 0, 'byteOffset': len(packed), 'byteLength': len(chunk)}); packed.extend(chunk); return len(views) - 1


for i in used:
    a = dict(doc['accessors'][i]); v = doc['bufferViews'][a['bufferView']]; assert 'sparse' not in a, a
    if a['bufferView'] not in homes: homes[a['bufferView']] = view(v, old[v.get('byteOffset', 0):][:v['byteLength']])
    a['bufferView'] = homes[a['bufferView']]; moved[i] = len(accessors); accessors.append(a)
for a in doc['animations']:
    for s in a['samplers']: s.update({k: moved[s[k]] for k in ('input', 'output')})
for m in doc['meshes']:
    for p in m['primitives']:
        if 'indices' in p: p['indices'] = moved[p['indices']]
        for part in [p['attributes'], *p.get('targets', [])]: part.update({k: moved[i] for k, i in part.items()})
for s in doc.get('skins', []): s['inverseBindMatrices'] = moved[s['inverseBindMatrices']]
for a in more['animations']:
    known = {}
    def give(i):
        if i not in known: q = more['accessors'][i]; known[i] = len(accessors); accessors.append({k: q[k] for k in ('componentType', 'count', 'type', 'min', 'max', 'normalized') if k in q} | {'bufferView': view({}, take(more, data, i))})
        return known[i]
    channels = [c for c in a['channels'] if more['nodes'][c['target']['node']].get('name') in names]; assert len(channels) > len(a['channels']) * 0.9, a['name']
    samplers = []
    for c in channels: s = a['samplers'][c['sampler']]; samplers.append({**s, 'input': give(s['input']), 'output': give(s['output'])})
    doc['animations'].append({'name': a['name'], 'samplers': samplers, 'channels': [{'sampler': k, 'target': {'node': names[more['nodes'][c['target']['node']]['name']], 'path': c['target']['path']}} for k, c in enumerate(channels)]})
packed += b'\0' * (-len(packed) % 4); doc['bufferViews'], doc['accessors'] = views, accessors; doc['buffers'] = [{'byteLength': len(packed), 'uri': f'{head},{base64.b64encode(packed).decode()}'}]
home.write_text(json.dumps(doc, separators=(',', ':'))); print(home, home.stat().st_size // 1024, 'KB', [a['name'] for a in doc['animations']])
