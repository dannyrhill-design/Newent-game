"""Prints the size and triangle table for README.md: python table.py ../model"""
import glob, json, os, struct, sys

for p in sorted(glob.glob(sys.argv[1] + '/*.glb')):
    if p.endswith('-far.glb'): continue
    row = []
    for q in (p, p[:-4] + '-far.glb'):
        b = open(q, 'rb').read(); d = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]]); a = d['accessors']; ps = [x for m in d['meshes'] for x in m['primitives']]
        lo, hi = ([f(a[x['attributes']['POSITION']][k][i] for x in ps) for i in range(3)] for f, k in ((min, 'min'), (max, 'max'))); row.append((sum(a[x['indices']]['count'] for x in ps) // 3, len(b) / 1e6)); size = size if q != p else [hi[i] - lo[i] for i in range(3)]
    print(f"| `{os.path.basename(p)}` | {size[0]:.2f} × {size[1]:.2f} × {size[2]:.2f} | {row[0][0]:,} | {row[1][0]:,} | {row[0][1]:.1f} + {row[1][1]:.1f} |")
