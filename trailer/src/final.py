"""Builds every shot into one Blender file: final.py <file to write>"""
import sys, time, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, addon_utils, where; addon_utils.enable('cycles', default_set=True); t = time.time()
bpy.ops.wm.open_mainfile(filepath=where.TOWN); bpy.context.scene.render.fps = 24
from shots import *
old = list(bpy.data.scenes); make()
for s in old: bpy.data.scenes.remove(s)
for s in bpy.data.scenes: s.render.engine = 'BLENDER_EEVEE'; s.eevee.shadow_resolution_scale = .5; s.eevee.taa_render_samples = 24; s.eevee.use_raytracing = True; s.eevee.shadow_pool_size = '1024'; s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5; s.frame_set(1)
bpy.data.orphans_purge(do_recursive=True); bpy.ops.file.pack_all(); print('built', time.time() - t); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1], compress=True, check_existing=False); print('saved', time.time() - t, os.path.getsize(sys.argv[1]) / 1e6, 'MB')
