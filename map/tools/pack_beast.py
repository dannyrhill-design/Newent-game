"""Split the Beast's .glb into one .json (with its geometry and movements) and separate pictures.

Usage: python3 tools/pack_beast.py beast-of-newent.glb public/models/beast
       python3 tools/pack_beast.py beast-face.glb public/models/beast-face voice.mp3

A third file, his voice, goes beside them as voice.json: some hosts won't serve sound files.
"""
import base64, json, pathlib, struct, sys

raw, out = pathlib.Path(sys.argv[1]).read_bytes(), pathlib.Path(sys.argv[2])
size = struct.unpack('<I', raw[12:16])[0]
doc, data = json.loads(raw[20:20 + size]), raw[28 + size:]
(out / 'textures').mkdir(parents=True, exist_ok=True)
views, pictures = doc['bufferViews'], set()
for im in doc.get('images', []):
    v = views[im['bufferView']]; pictures.add(im.pop('bufferView'))
    name = f"textures/{im['name']}.webp"
    (out / name).write_bytes(data[v.get('byteOffset', 0):][:v['byteLength']])
    im['uri'] = name
# keep only the rest of the data, and point everything at its new place
kept, packed, moved = [], bytearray(), {}
for i, v in enumerate(views):
    if i in pictures: continue
    chunk = data[v.get('byteOffset', 0):][:v['byteLength']]
    packed += b'\0' * (-len(packed) % 4)
    moved[i] = len(kept); kept.append({**v, 'byteOffset': len(packed)}); packed += chunk
packed += b'\0' * (-len(packed) % 4)
for a in doc['accessors']:
    if 'bufferView' in a: a['bufferView'] = moved[a['bufferView']]
doc['bufferViews'] = kept
doc['buffers'] = [{'byteLength': len(packed), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(packed).decode()}]
(out / 'beast.json').write_text(json.dumps(doc, separators=(',', ':')))
print(out / 'beast.json', (out / 'beast.json').stat().st_size, [a['name'] for a in doc['animations']])
if len(sys.argv) > 3:
    (out / 'voice.json').write_text(json.dumps({'type': 'audio/mpeg', 'data': base64.b64encode(pathlib.Path(sys.argv[3]).read_bytes()).decode()}))
