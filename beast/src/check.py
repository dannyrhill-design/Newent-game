"""Reads the finished .glb back: size, triangles, clips, claw layout."""
import json, struct, sys
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); A = j['accessors']
print('MB', round(len(b) / 1e6, 2), 'ext', j.get('extensionsUsed'))
for m in j['meshes']: print(m['name'], sum(A[p['indices']]['count'] // 3 for p in m['primitives']), list(m['primitives'][0]['attributes']), A[m['primitives'][0]['attributes']['POSITION']]['min'], A[m['primitives'][0]['attributes']['POSITION']]['max'])
for m in j['materials']: print(m['name'], m.get('alphaMode'), m.get('alphaCutoff'), m.get('doubleSided'), list(m['pbrMetallicRoughness']), 'n' if 'normalTexture' in m else '')
for a in j['animations']: print(a['name'], round(max(A[s['input']]['max'][0] for s in a['samplers']), 3), len(a['channels']))
print('bones', len(j['skins'][0]['joints']), [(i['name'], round(j['bufferViews'][i['bufferView']]['byteLength'] / 1e3)) for i in j['images']])
