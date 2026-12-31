"""Newent as the winning film needs it, from the trailer's town: build_newent.py. Saves work/newent.blend"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kit, bpy, addon_utils, where; addon_utils.enable('cycles', default_set=True); t = time.time()
bpy.ops.wm.open_mainfile(filepath=where.TOWN); bpy.context.scene.render.fps = 24
import newent as N; from nlib import coll
top = bpy.data.collections['Town']; c = coll('Broken', top)
for step in (N.corrupt, N.tidy, lambda: N.break_town(c), lambda: N.crater(c), lambda: N.roots(coll('Roots', top))): step(); print('...', round(time.time() - t, 1), flush=True)
bpy.data.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=f'{where.WORK}/newent.blend', compress=False); print('saved', time.time() - t)
