"""Fold each model's .gltf and .bin into one .json file.

Some hosts refuse to serve .gltf or .bin. JSON and JPEG are served everywhere.
Usage: python3 tools/pack_models.py public/models
"""
import base64, json, pathlib, sys

for src in sorted(pathlib.Path(sys.argv[1]).glob('*/*.gltf')):
    doc = json.loads(src.read_text())
    for buf in doc['buffers']:
        raw = src.parent / buf['uri']
        buf['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(raw.read_bytes()).decode()
        raw.unlink()
    src.with_suffix('.json').write_text(json.dumps(doc, separators=(',', ':')))
    src.unlink()
    print(src.with_suffix('.json'))
