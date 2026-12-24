"""python make.py tavern [name ...]: builds figures into OUT."""
import sys, os, time, importlib, json
import figure, export
os.makedirs(figure.OUT, exist_ok=True)
def build(fn, light=True):
    t0 = time.time(); f, D, pose, o = fn(); f.finish(pose(o.get('at', 0.)), seat=o.get('seat'), relax=o.get('relax', ())); ex = dict(spot=f.name, seconds=D); clips = dict(loop=(D, pose)); p = f'{figure.OUT}/{f.name}'
    n, b = export.write(f, clips, p + '.glb', extras=ex, sizes=o.get('sizes', (2048, 1024, 512))); s = f'{f.name}: {n} triangles, {b / 1e6:.2f} MB'
    if light: n, b = export.far(f, clips, p + '-far.glb', extras=ex); s += f'; far {n}, {b / 1e6:.2f} MB'
    print({p.name: len(p.f) for p in f.pieces if len(p.f) > 1500} if '-v' in sys.argv else '', s, f'{time.time() - t0:.0f}s', {k: int(m['scale']) for k, m in f.maps.items()}, flush=True); return f
if __name__ == '__main__':
    m = importlib.import_module(sys.argv[1])
    for fn in m.CAST:
        if len(sys.argv) < 3 or fn.__name__ in sys.argv[2:]: build(fn)
