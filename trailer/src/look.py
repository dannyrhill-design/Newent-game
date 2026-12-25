"""Stills of some shots: look.py <part of a name>:<seconds in>[,seconds] ..."""
import sys, time, os; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); import bpy, addon_utils, where; addon_utils.enable('cycles',default_set=True)
A=sys.argv[1:]; W=int(os.environ.get('W',560)); SPP=8; L=[a.split(':') for a in A]; from shots import *; import shots
need=any(any(k in inspect.getsource(shots.SHOTS[o[0]][0]) for k in ('town(', 'dome(')) for a in L for o in ORDER if a[0] in o[0]) if (inspect:=__import__('inspect')) else 0
if need: bpy.ops.wm.open_mainfile(filepath=where.TOWN)
else: bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles',default_set=True)
bpy.context.scene.render.fps=24; make([a[0] for a in L])
for nm,ts in L:
    for s in [bpy.data.scenes[o[0]] for o in ORDER if nm in o[0]]:
        s.render.use_persistent_data=False
        for t in ts.split(','):
            q=time.time(); f=min(s.frame_end,int(float(t)*24)+1); draft(s,f"{where.WORK}/stills/{s.name.replace(' ','_')}_{t}.jpg",W,SPP,f); print('OK',s.name,t,round(time.time()-q,1),flush=True)
