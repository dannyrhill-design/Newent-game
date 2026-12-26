"""Builds the shots into four Blender files: final.py <folder> [rooms pubs town dome]"""
import sys, time, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, addon_utils, where; addon_utils.enable('cycles', default_set=True); t = time.time()
GROUPS = dict(rooms=['12 ', '13 ', '15 '], pubs=['10 '], town=['01', '02', '03', '04', '05', '06', '07', '08', '09', '11'], dome=['14'], fixes=['09 lake b', '12 maze'])
folder = sys.argv[1]; which = sys.argv[2:] or [g for g in GROUPS if g != 'fixes']
if len(which) > 1:
    import subprocess; sys.exit(max(subprocess.run([sys.executable, __file__, folder, w]).returncode for w in which))
which = which[0]; out = f'{folder}/newent-trailer-{which}.blend'
if which in ('town', 'dome', 'fixes'): bpy.ops.wm.open_mainfile(filepath=where.TOWN)
else: bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles', default_set=True)
bpy.context.scene.render.fps = 24
from shots import *
old = list(bpy.data.scenes); make(GROUPS[which])
for s in old: bpy.data.scenes.remove(s)
for s in bpy.data.scenes: s.render.engine = 'BLENDER_EEVEE'; s.eevee.shadow_resolution_scale = .5; s.eevee.taa_render_samples = 24; s.eevee.use_raytracing = True; s.eevee.shadow_pool_size = '1024'; s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5; s.frame_set(s.frame_start)
bpy.data.orphans_purge(do_recursive=True); bpy.ops.file.pack_all(); print('built', time.time() - t); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True, check_existing=False); print('saved', time.time() - t, os.path.getsize(out) / 1e6, 'MB')
