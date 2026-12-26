"""What every scene of the cinematic trailer shares. The first trailer's tools (trailer/src) do the towns, cameras and snow.

Time: scenes are animated at 24 steps a second, as the first trailer's were, and shown at 30: Blender's own time stretching
(render.frame_map_old / new) looks up the place between two steps, so all 30 pictures of a second are different."""
import math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('CINEMA_WORK', os.path.join(HERE, '..', 'work')); os.makedirs(WORK, exist_ok=True)
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'trailer', 'src')]
import bpy
from mathutils import Matrix, Quaternion, Vector
from shotlib import *
from times import FPS, SHOTS
SPAN = {n: (a, b) for n, a, b in SHOTS}
def _no_snow_means_none():
    """The first trailer's snow always whitens the distance; here a scene may have no snow at all."""
    g = group_snow(); nt = NT(g); o = next(n for n in nt.n if n.type == 'GROUP_OUTPUT'); l = o.inputs[0].links[0]; src = l.from_socket; nt.l.remove(l); nt.put(o.inputs[0], nt.m('MULTIPLY', src, nt.ss(scene_value(nt, 'snow').outputs['Fac'], .0, .22)))
_no_snow_means_none()
def T(t): return t * 24 + 1.   # a moment, in seconds into the shot, as a step


def stage(name, **k):
    """An empty scene as long as its shot."""
    a, b = SPAN[name]; s = scene(name, int(math.ceil((b - a) * 24)) + 1, **k); return clock(s, name)
def clock(s, name):
    a, b = SPAN[name]; r = s.render; r.fps = FPS; r.frame_map_old, r.frame_map_new = 24, FPS; s['begins'] = float(a); s['pictures'] = int(round((b - a) * FPS)); r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = 2560, 1440; return s


def surface(name, v, f, mat=None, points=(), smooth=True, coll=None):
    """A mesh from arrays (Blender's axes). `points`: {name: one value, or three, or four for every point}."""
    me = bpy.data.meshes.new(name); v = np.asarray(v, np.float32); f = np.asarray(f, np.int32); k = f.shape[1]; me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.full(len(f), smooth)); me.update(calc_edges=True)
    for n, a in dict(points).items():
        a = np.asarray(a, np.float32); kind, key = {1: ('FLOAT', 'value'), 3: ('FLOAT_VECTOR', 'vector')}[1 if a.ndim == 1 else a.shape[1]]; me.attributes.new(n, kind, 'POINT').data.foreach_set(key, a.ravel())
    if mat: me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    if coll: coll.objects.link(o)
    return o
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = NT(m.node_tree); nt.n.clear(); return m, nt
def output(nt, shader, volume=None, displace=None):
    o = nt.add('ShaderNodeOutputMaterial')
    if shader: nt.put(o.inputs['Surface'], shader)
    if volume: nt.put(o.inputs['Volume'], volume)
    if displace: nt.put(o.inputs['Displacement'], displace)
def grey(nt, x): return nt.add('ShaderNodeCombineColor', {0: x, 1: x, 2: x}).outputs[0]
def times_(nt, col, x): return nt.mix(1, col, grey(nt, x), 'MULTIPLY')
def scaled(nt, v, k): return nt.add('ShaderNodeVectorMath', {0: v, 1: k if hasattr(k, '__len__') else (k,) * 3}, operation='MULTIPLY').outputs[0]
def area(c, at, to, col, watts, size, name='Area'):
    l = bpy.data.lights.new(name, 'AREA'); l.energy, l.color, l.size = watts, col, size; o = bpy.data.objects.new(name, l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); c.objects.link(o); return o
def strands(name, P, radii, mat, coll):
    """Hair: P is (strands, points, 3), radii (points,) or (strands, points)."""
    n, k = P.shape[:2]; h = bpy.data.hair_curves.new(name); h.add_curves([k] * n); h.points.foreach_set('position', P.astype(np.float32).ravel()); r = np.broadcast_to(radii, (n, k)).astype(np.float32); h.points.foreach_set('radius', r.ravel()); h.materials.append(mat); o = bpy.data.objects.new(name, h); coll.objects.link(o); return o


def still(s, path, t=None, w=960, spp=24, crop=None):
    """One picture from the scene, `t` seconds into it, to look at here."""
    f = int(round((t if t is not None else s['pictures'] / FPS / 2) * FPS)) + 1; r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, w * 9 // 16, 100; c = s.cycles; c.device = 'CPU'; quality(s, spp); r.use_simplify = True; c.texture_limit_render = '1024'; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 93; r.use_motion_blur = False; r.use_border = bool(crop); r.use_crop_to_border = bool(crop)
    if crop: r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = crop
    import resource; print('memory', resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1000, 'MB', flush=True); s.frame_start = s.frame_end = f; r.filepath = path + '~'; bpy.ops.render.render(animation=True, scene=s.name); os.replace(f'{path}~{f:04d}.jpg', path); s.frame_start, s.frame_end = 1, s['pictures']
def quality(s, spp):
    c = s.cycles; c.samples = spp; c.use_adaptive_sampling = spp > 64; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 10; c.diffuse_bounces = 4; c.glossy_bounces = 5; c.transmission_bounces = 8; c.volume_bounces = 1; c.transparent_max_bounces = 32; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 0; c.volume_biased = True; c.volume_step_rate = 1.; c.volume_max_steps = 128
def save(path):
    """Leaves out the scene Blender starts with, and packs every picture in."""
    for s in list(bpy.data.scenes):
        if s.name not in SPAN: bpy.data.scenes.remove(s)
    for s in bpy.data.scenes: quality(s, 256); s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5; s.frame_start, s.frame_end = 1, s['pictures']
    bpy.context.window.scene = bpy.data.scenes[0]; bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path), compress=True); print(path, os.path.getsize(path) // 10 ** 6, 'MB', flush=True)
