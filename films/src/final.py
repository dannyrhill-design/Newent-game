"""Builds the films' shots into Blender files that need nothing else: final.py <folder> [group ...]"""
import sys, time, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, addon_utils, importlib, kit, where; t = time.time()
GROUPS = {'triumph-rooms': ('triumph', ['01']), 'triumph-blood': ('triumph', ['02', '03', '04', '05']), 'triumph-town': ('triumph', ['06', '07', '08', '09', '10', '11', '12', '13', '14']), 'triumph-end': ('triumph', ['15', '16']), 'failure-rooms': ('failure', ['01']), 'failure-fall': ('failure', ['02', '03'])}
folder = sys.argv[1]; which = sys.argv[2:] or list(GROUPS); os.makedirs(folder, exist_ok=True)
if len(which) > 1: import subprocess; sys.exit(max(subprocess.run([sys.executable, __file__, folder, w]).returncode for w in which))
which = which[0]; name, begin = GROUPS[which]; film = importlib.import_module(name); out = f'{folder}/{which}.blend'; mine = [o[0] for o in film.ORDER if o[0][:2] in begin]
if any(film.FILE(n) for n in mine): bpy.ops.wm.open_mainfile(filepath=f'{where.WORK}/newent.blend')
else: bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('cycles', default_set=True); bpy.context.scene.render.fps = 24; old = list(bpy.data.scenes); film.make(mine)
for s in old: bpy.data.scenes.remove(s)
for s in bpy.data.scenes: s.render.fps = 24; s.render.engine = 'BLENDER_EEVEE'; s['film'] = name; s.frame_set(s.frame_start)
for o in bpy.data.objects:
    if 'liquid' in o: o.data.clear_geometry(); o['liquid_now'] = -1
if which == 'triumph-end':                                      # the whole town is a hand wide in there
    for i in bpy.data.images:
        if max(i.size) > 512: k = 512 / max(i.size); i.scale(max(1, int(i.size[0] * k)), max(1, int(i.size[1] * k))); i.pack()
bpy.data.orphans_purge(do_recursive=True); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True, check_existing=False); print('saved', which, round(time.time() - t), 's', round(os.path.getsize(out) / 1e6), 'MB', len(bpy.data.scenes), 'shots', flush=True); os._exit(0)
