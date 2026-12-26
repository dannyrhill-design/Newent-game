"""Stills with the slow light on the processor: look.py <film> <part of a name>:<second>[,second] ..."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kit, bpy, addon_utils, where, importlib; addon_utils.enable('cycles', default_set=True)
film = importlib.import_module(sys.argv[1]); W = int(os.environ.get('W', 960)); SPP = int(os.environ.get('SPP', 8)); L = [a.rsplit(':', 1) for a in sys.argv[2:]]; base = getattr(film, 'FILE', lambda n: 'newent.blend')
f = base(next(o[0] for o in film.ORDER if L[0][0] in o[0]))
if f: bpy.ops.wm.open_mainfile(filepath=f'{where.WORK}/{f}')
else: bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles', default_set=True)
import liquid; liquid.ready(f'{where.WORK}/blood'); bpy.context.scene.render.fps = 24; film.make([a[0] for a in L]); os.makedirs(f'{where.WORK}/stills', exist_ok=True)
for nm, ts in L:
    s = bpy.data.scenes[next(o[0] for o in film.ORDER if nm in o[0])]
    for t in ts.split(','): q = time.time(); kit.draft(s, f"{where.WORK}/stills/{s.name.replace(' ', '_')}_{t}.jpg", W, SPP, min(s.frame_end, kit.fr(float(t)))); print('OK', s.name, t, round(time.time() - q, 1), flush=True)
