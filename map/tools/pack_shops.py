"""Pack the shops of the Shambles: each .glb from shops/model becomes one .json (geometry inside), and
the pictures of their surfaces, which many of them share, are kept once each in textures/.

Usage: python3 tools/pack_shops.py ../shops/model public/models/shops && node tools/squeeze_shops.mjs public/models/shops
"""
import base64, hashlib, io, json, pathlib, struct, sys
from PIL import Image

def smaller(pic, name):
    """Colours at 512, bumps at 384 and shine at 256: enough for things seen from a metre away. The great doorway is one picture eight metres high."""
    side, quality = (2048, 58) if name == 'gates_normal' else (1024, 72) if name.startswith('gates') else (384, 62) if name.endswith('_normal') else (256, 60) if name.endswith('_orm') else (1024, 66) if name.startswith(('gameboards', 'faces')) else (512, 68)
    im = Image.open(io.BytesIO(pic)); k = side / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im; out = io.BytesIO(); im.save(out, 'WEBP', quality=quality, method=6); return min(out.getvalue(), pic, key=len)

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); (out / 'textures').mkdir(parents=True, exist_ok=True); used, made = set(), {}
for file in sorted(src.glob('*.glb')):
    raw = file.read_bytes(); size = struct.unpack('<I', raw[12:16])[0]; doc, data = json.loads(raw[20:20 + size]), raw[28 + size:]
    views, pictures, kept, packed, moved = doc['bufferViews'], set(), [], bytearray(), {}
    for im in doc.get('images', []):
        v = views[im['bufferView']]; pictures.add(im.pop('bufferView')); pic = data[v.get('byteOffset', 0):][:v['byteLength']]; pic = made.setdefault(pic, None) or made.__setitem__(pic, smaller(pic, im['name'])) or made[pic]
        name = f"{im['name']}-{hashlib.md5(pic).hexdigest()[:6]}.webp"; used.add(name); im['uri'] = f'textures/{name}'; (out / im['uri']).write_bytes(pic)
    for i, v in enumerate(views):
        if i in pictures: continue
        packed += b'\0' * (-len(packed) % 4); moved[i] = len(kept); kept.append({**v, 'byteOffset': len(packed)}); start = v.get('byteOffset', 0); packed += data[start:start + v['byteLength']]
    packed += b'\0' * (-len(packed) % 4)
    for a in doc['accessors']: a['bufferView'] = moved[a['bufferView']]
    doc['bufferViews'] = kept; doc['buffers'] = [{'byteLength': len(packed), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(packed).decode()}]
    (out / f'{file.stem}.json').write_text(json.dumps(doc, separators=(',', ':'))); print(file.stem, (out / f'{file.stem}.json').stat().st_size // 1024, 'KB')
for old in (out / 'textures').glob('*.webp'):
    if old.name not in used: old.unlink()
print(len(used), 'pictures,', sum(p.stat().st_size for p in out.rglob('*') if p.is_file()) // 1024 // 1024, 'MB in all')
