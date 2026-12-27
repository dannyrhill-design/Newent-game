"""Rebuilds the trailer's scene files from this package and the catacombs' films already on the PC.
    <Blender's python> unpack.py PACKAGE_FOLDER FILMS_FOLDER[;SECOND_FOLDER] OUT_FOLDER
Needs the `zstandard` package. manifest.json: per finished file its size, sha256 and ordered parts
[source, offset, length]; offsets are places in the UNCOMPRESSED source. `new.bin` is the package's own data
(new.bin.zst.part0, part1, ... joined, then unpacked). The finished .blend files are uncompressed."""
import glob, hashlib, json, os, shutil, sys
import zstandard
def unpacked(paths, to):
    if os.path.exists(to): return to
    class Joined:
        def __init__(s): s.f = [open(p, 'rb') for p in paths]
        def read(s, n=-1):
            while s.f:
                b = s.f[0].read(n)
                if b: return b
                s.f.pop(0).close()
            return b''
    with open(to + '.tmp', 'wb') as o:
        for b in iter(lambda r=zstandard.ZstdDecompressor().stream_reader(Joined(), read_across_frames=True): r.read(1 << 22), b''): o.write(b)
    os.replace(to + '.tmp', to); return to
def main(pack, films, out):
    M = json.load(open(os.path.join(pack, 'manifest.json'))); tmp = os.path.join(out, 'unpacking'); os.makedirs(tmp, exist_ok=True); F = {}; bad = 0
    for s in sorted({p[0] for m in M.values() for p in m['parts']}):
        f = next((g for g in (os.path.join(d, s) for d in films.split(';')) if os.path.exists(g)), os.path.join(films.split(';')[0], s)); q = sorted(glob.glob(os.path.join(pack, 'new.bin.zst.part*'))) if s == 'new.bin' else [f] if os.path.exists(f) else sorted(glob.glob(f + '.part*'))
        if not q: sys.exit(f'{s} not found in {films}')
        with open(q[0], 'rb') as h: packed = h.read(4) == b'\x28\xb5\x2f\xfd'
        if not packed: F[s] = open(q[0], 'rb'); continue   # not compressed: read as it is
        print('unpacking', s, flush=True); F[s] = open(unpacked(q, os.path.join(tmp, s + '.raw')), 'rb')
    for name, m in M.items():
        h = hashlib.sha256(); p = os.path.join(out, name)
        with open(p + '.tmp', 'wb') as o:
            for s, x, k in m['parts']: F[s].seek(x); b = F[s].read(k); h.update(b); o.write(b)
        ok = h.hexdigest() == m['sha256'] and os.path.getsize(p + '.tmp') == m['size']; bad += not ok; print(name, 'OK' if ok else 'WRONG', flush=True)
        if ok: os.replace(p + '.tmp', p)
    [f.close() for f in F.values()]
    if bad: sys.exit(f'{bad} files are wrong')
    shutil.rmtree(tmp); print('ALL OK')
if __name__ == '__main__': main(*sys.argv[1:4])
