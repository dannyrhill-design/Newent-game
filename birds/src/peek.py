"""Single pictures in the quick light of the real thing (render/render.py), to look at here."""
import os, sys, bpy
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'render'))
import render
class A: samples = 32; width = 640; pool = '512'
def quick(s, w, spp): A.samples, A.width = spp, w; render.quick(s, A)
def one(s, path, t):
    f = int(round(t * 30)) + 1; r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = A.width, A.width * 9 // 16, 100; r.use_motion_blur = False; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 93; s.frame_start = s.frame_end = f; r.filepath = path + '~'; bpy.ops.render.render(animation=True, scene=s.name); os.replace(f'{path}~{f:04d}.jpg', path); s.frame_start, s.frame_end = 1, s['pictures']
