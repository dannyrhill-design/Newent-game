"""Reads the CC0 MakeHuman data packs (npm: ara3d-data) into numpy."""
import gzip, json, os, struct
import numpy as np
DATA = os.environ.get('MHDATA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", 'work', 'assets')
def pack(path):
    b = open(os.path.join(DATA, path), 'rb').read()
    if b[:2] == b'\x1f\x8b': b = gzip.decompress(b)
    n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); base = 8 + n
    base += -base % 4 if h.get('aligned', True) else 0
    out = {}
    for a in h['arrays']:
        t = np.dtype(a['type'].replace('Array', '').lower().replace('uint8clamped', 'uint8'))
        out[a['name']] = np.frombuffer(b, t, a['length'], base + a['offset'])
    return h['meta'], out
CAT = json.load(open(os.path.join(DATA, 'catalog.json')))
