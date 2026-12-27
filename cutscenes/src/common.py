"""What the game's films share. The trailers' tools (cinematic/src/kit.py, trailer/src) do cameras, materials and time."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); WORK_ = os.environ.get('CUTSCENE_WORK', os.path.join(HERE, '..', 'work'))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'cinematic', 'src'))
import kit
from kit import *

def film(name, seconds, **k):
    """An empty scene of this length, at 30 pictures a second."""
    kit.SPAN[name] = (0., seconds); return stage(name, **k)
def empty():
    bpy.ops.wm.read_factory_settings(use_empty=True); import addon_utils; addon_utils.enable('cycles', default_set=True); kit._no_snow_means_none()
def lathe(name, prof, mat, coll, at=(0, 0, 0), sides=192, finer=8, round_=True):
    """Something turned. prof: [(radius, height)]; rounded between its points."""
    p = np.array(prof, float)
    if round_ and len(p) > 2:
        from scipy.interpolate import PchipInterpolator
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) + 1e-6)]; u = np.unique(np.concatenate([np.linspace(a, b, finer + 1) for a, b in zip(d, d[1:])])); p = np.stack([PchipInterpolator(d, p[:, k])(u) for k in (0, 1)], 1)
    a = np.linspace(0, 2 * np.pi, sides, endpoint=False); n = len(p); v = np.stack([p[:, :1] * np.cos(a), p[:, :1] * np.sin(a), np.repeat(p[:, 1:], sides, 1)], -1).reshape(-1, 3) + np.asarray(at); i = np.arange(n * sides).reshape(n, sides); f = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)
    return surface(name, v, f, mat, coll=coll)
def principled(nt, **k): return nt.add('ShaderNodeBsdfPrincipled', {a.replace('_', ' '): b for a, b in k.items()})
def cli(build, names):
    """python FILE.py OUT.blend   or   python FILE.py - PICTURE WIDTH SAMPLES name@seconds ..."""
    out = sys.argv[1]; looks = [q.split('@') for q in sys.argv[5:]] if out == '-' else []; want = [n for n in names if n in {a for a, _ in looks}] if looks else [n for n in names if not sys.argv[2:] or n in sys.argv[2:]]; empty(); [build(n) for n in want]
    if out == '-':
        for a, t in looks: s = bpy.data.scenes[a]; still(s, f'{sys.argv[2]}{a}-{t}.jpg', float(t) * (s.render.fps / kit.FPS if s.get('straight') else 1), int(sys.argv[3]), int(sys.argv[4])); print('STILL', a, t, flush=True)
    else: save(out)
