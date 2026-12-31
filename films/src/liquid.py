"""Puts the right frame of a baked liquid into its object before every picture. Used while building, looking and rendering."""
import bpy, gzip, os, numpy as np
FOLDER = ''; RATES = {}
def rate(name):
    """Pictures a second this liquid was baked at. The scenes count 24 to the second."""
    if name not in RATES:
        p = f'{FOLDER}/{name}/fps.txt'; RATES[name] = int(open(p).read()) if os.path.exists(p) else 24
    return RATES[name]
def read(path):
    b = gzip.open(path, 'rb').read(); n = int(np.frombuffer(b, '<i4', 1)[0]); P = np.frombuffer(b, '<f4', n * 3, 4).reshape(-1, 3); o = 4 + n * 12; m = int(np.frombuffer(b, '<i4', 1, o)[0]); N = np.frombuffer(b, '<f4', m * 3, o + 4).reshape(-1, 3); o += 4 + m * 12; t = int(np.frombuffer(b, '<i4', 1, o)[0]); return P, N, np.frombuffer(b, '<i4', t * 3, o + 4).reshape(-1, 3)
def fill(o, at):
    """at: how many of the scene's frames have gone by since the liquid began; may lie between two."""
    k = rate(o['liquid']) / 24; last = round(o['liquid_last'] * k); frame = int(at * k + .001) + 1 if at >= 0 else 0
    if o.get('liquid_now') == frame: return
    o['liquid_now'] = frame; me = o.data; me.clear_geometry(); p = f"{FOLDER}/{o['liquid']}/mesh/fluid_mesh_{min(frame, last):04d}.bobj.gz"
    if frame < 1 or not os.path.exists(p): return
    P, N, F = read(p)
    if not len(F): return
    me.vertices.add(len(P)); me.vertices.foreach_set('co', (P * o['liquid_size']).ravel().astype(np.float32)); n = len(F); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(n, bool)); me.update(calc_edges=True)
@bpy.app.handlers.persistent
def step(scene, *_):
    for o in scene.objects:
        if 'liquid' in o: fill(o, scene.frame_current + scene.frame_subframe - o['liquid_from'])
def ready(folder):
    global FOLDER
    FOLDER = folder; bpy.app.handlers.frame_change_pre[:] = [h for h in bpy.app.handlers.frame_change_pre if h.__name__ != 'step']; bpy.app.handlers.frame_change_pre.append(step)
def finest(kind):
    """The finest of the bakes of this liquid that are finished."""
    L = [int(d.split('-')[1]) for d in os.listdir(FOLDER) if d.startswith(kind + '-') and os.path.isdir(f'{FOLDER}/{d}/mesh')] if os.path.isdir(FOLDER) else []; return max(L, default=0)
