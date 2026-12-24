"""Pack models (the lakeside finds, the people in the pubs, the four haunted places): each .glb becomes one .json (geometry inside) and its pictures.

Usage: python3 tools/pack_finds.py [--whole] folder-of-glb public/models/finds [name ...]

With --whole the pictures go inside the .json as well, so that each model is a single file.
`name.glb` and `name-far.glb` make `name.json` and `name-far.json`. With no names, does every one in the folder.
"""
import base64, json, pathlib, struct, sys

whole = '--whole' in sys.argv; sys.argv = [a for a in sys.argv if a != '--whole']
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); (out if whole else out / 'textures').mkdir(parents=True, exist_ok=True)
for file in sorted(src.glob('*.glb')):
    name = file.stem
    if sys.argv[3:] and name.removesuffix('-far') not in sys.argv[3:]: continue
    raw = file.read_bytes(); size = struct.unpack('<I', raw[12:16])[0]; doc, data = json.loads(raw[20:20 + size]), raw[28 + size:]
    views, pictures, kept, packed, moved = doc['bufferViews'], set(), [], bytearray(), {}
    for old in (out / 'textures').glob(f'{name}_[0-9]*.webp'): old.unlink()
    for i, im in enumerate(doc.get('images', [])):
        v = views[im['bufferView']]; pictures.add(im.pop('bufferView')); assert im.get('mimeType') == 'image/webp', (file, im)
        if whole: im['webp'] = base64.b64encode(data[v.get('byteOffset', 0):][:v['byteLength']]).decode(); continue
        im['uri'] = f'textures/{name}_{i}.webp'
        (out / im['uri']).write_bytes(data[v.get('byteOffset', 0):][:v['byteLength']])
    for i, v in enumerate(views):
        if i in pictures: continue
        packed += b'\0' * (-len(packed) % 4); moved[i] = len(kept); kept.append({**v, 'byteOffset': len(packed)}); start = v.get('byteOffset', 0); packed += data[start:start + v['byteLength']]
    packed += b'\0' * (-len(packed) % 4)
    for a in doc['accessors']:
        for part in (a, *(a['sparse'][k] for k in ('indices', 'values') if 'sparse' in a)):
            if 'bufferView' in part: part['bufferView'] = moved[part['bufferView']]
    if whole:
        for t in doc.get('textures', []): t['source'] = t.pop('extensions', {}).get('EXT_texture_webp', {}).get('source', t.get('source'))
        for k in ('extensionsUsed', 'extensionsRequired'): doc[k] = [e for e in doc.get(k, []) if e != 'EXT_texture_webp']
        doc = {k: v for k, v in doc.items() if v != []}
    doc['bufferViews'] = kept; doc['buffers'] = [{'byteLength': len(packed), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(packed).decode()}]
    (out / f'{name}.json').write_text(json.dumps(doc, separators=(',', ':'))); print(name, (out / f'{name}.json').stat().st_size // 1024, 'KB')
