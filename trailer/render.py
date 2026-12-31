"""Renders The Newent Horror trailer and joins it with its soundtrack.

    blender -b newent-trailer-town.blend -P render.py -- [choices]

The shots are in four files: newent-trailer-rooms (puzzles, flowers, title), -pubs, -dome (the end, over the town) and
-town (everything else outdoors). render.bat goes through all of them. The film is joined as soon as the last frame of any of them is there.

    --engine eevee     the fast lighting (default); `cycles` is the slow, exact one, on the graphics card
    --width 3840       3840 is 4K; 1920 or 1280 for a try-out
    --shots "dome,lake" only shots with these words in their names
    --step 1           every frame; 48 gives one picture for every two seconds, to look over
    --samples 24       more is cleaner and slower (Cycles: 64)
    --test             one frame from the middle of every shot
    --join             only make the film from the frames already there

Frames go to frames-<width>/<shot>/ beside the .blend file. Stop it whenever you like: run the same line again and it
goes on where it left off. When every frame is there it writes the film with FFmpeg (which has to be on the PATH).
"""
import bpy, os, subprocess, sys, time, argparse, shutil
FPS = 24
# every shot of the film in order: name, first frame, last frame
FILM = [('01 market house', 1, 264), ('02 church street', 1, 216), ('03 st marys', 1, 192), ('04 shambles', 1, 192),
        ('05 living forest', 1, 240), ('06 scarecrows a', 1, 84), ('06 scarecrows b', 1, 84), ('07 onion fayre', 1, 216),
        ('08 ghost train', 1, 168), ('09 lake a', 1, 144), ('09 lake b tentacle', 1, 192), ('10 the george', 1, 120),
        ('10 the black dog', 1, 120), ('10 the red lion', 1, 108), ('11 beast walks', 1, 132), ('11 beast speaks', 1, 144),
        ('12 lobby', 1, 72), ('12 fortune teller', 1, 168), ('12 river', 1, 108), ('12 antidote', 1, 84),
        ('12 picture', 1, 108), ('12 maze', 1, 120), ('13 rose', 1, 120), ('13 daffodil', 1, 72),
        ('13 sunflower', 1, 60), ('14 dome', 1, 216), ('14 dome from above', 217, 624), ('15 title', 1, 168)]
def choices():
    p = argparse.ArgumentParser(); p.add_argument('--engine', default='eevee', choices=['eevee', 'cycles']); p.add_argument('--width', type=int, default=3840); p.add_argument('--shots', default=''); p.add_argument('--step', type=int, default=1); p.add_argument('--samples', type=int, default=0); p.add_argument('--test', action='store_true'); p.add_argument('--join', action='store_true'); p.add_argument('--cpu', action='store_true'); p.add_argument('--out', default='')
    return p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
def card(scene, a):
    """Cycles on the graphics card, whatever the preferences on this computer say."""
    c = scene.cycles; c.samples = a.samples or 64; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transmission_bounces = 2; c.transparent_max_bounces = 24; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 2; c.sample_clamp_direct = 20
    c.denoiser = 'OPENIMAGEDENOISE'
    if a.cpu: c.device = 'CPU'; return
    p = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = kind
        except TypeError: continue
        p.get_devices(); found = [d for d in p.devices if d.type == kind]
        if found:
            for d in p.devices: d.use = d.type == kind
            c.device = 'GPU'
            if kind == 'OPTIX': c.denoiser = 'OPTIX'
            return
    c.device = 'CPU'; print('No graphics card found for Cycles: using the processor, which is very slow.')
def eevee(scene, a):
    e = scene.eevee; e.taa_render_samples = a.samples or 24; e.use_raytracing = True; e.ray_tracing_options.resolution_scale = '2'; e.shadow_pool_size = '1024'; e.shadow_resolution_scale = .5; e.motion_blur_steps = 1
def whole(path):
    """Is this picture finished? One that was cut short by a stop is made again."""
    try:
        with open(path, 'rb') as f: f.seek(-12, 2); return f.read()[4:8] == b'IEND'
    except OSError: return False
def scenes(): return sorted((s for s in bpy.data.scenes if 'begins' in s), key=lambda s: s['begins'])
def render(a, folder):
    todo = [s for s in scenes() if not a.shots or any(w.strip() in s.name for w in a.shots.split(','))]; t0 = time.time(); made = 0
    left = lambda s: [f for f in ([(s.frame_start + s.frame_end) // 2] if a.test else range(s.frame_start, s.frame_end + 1, a.step)) if not whole(name(folder, s, f))]
    total = sum(len(left(s)) for s in todo); print(f'{total} frames to make from this file')
    for s in todo:
        r = s.render; r.engine = 'CYCLES' if a.engine == 'cycles' else 'BLENDER_EEVEE'; (card if a.engine == 'cycles' else eevee)(s, a); r.resolution_x, r.resolution_y, r.resolution_percentage = a.width, a.width * 9 // 16, 100; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.use_overwrite = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '8'; r.image_settings.compression = 15; r.dither_intensity = 1; r.use_persistent_data = False
        first, last = s.frame_start, s.frame_end; os.makedirs(os.path.dirname(name(folder, s, 1)), exist_ok=True)
        for f in left(s):
            t = time.time(); s.frame_start = s.frame_end = f; r.filepath = name(folder, s, f)[:-8]; bpy.ops.render.render(animation=True, scene=s.name); made += 1
            if not whole(name(folder, s, f)): sys.exit(f'Frame {f} of {s.name} could not be written')
            print(f'{s.name}, frame {f}: {time.time() - t:.1f} s. {made} of {total} done, about {(time.time() - t0) / made * (total - made) / 3600:.1f} hours left', flush=True)
        s.frame_start, s.frame_end = first, last
def name(folder, s, f): return os.path.join(folder, s.name.replace(' ', '-'), f'{f:04d}.png')
def join(a, folder, sound):
    ff = shutil.which('ffmpeg')
    if not ff: return print('FFmpeg was not found, so the frames are there but the film is not joined.')
    L = [os.path.join(folder, n.replace(' ', '-'), f'{f:04d}.png') for n, first, last in FILM for f in range(first, last + 1, a.step)]; missing = [p for p in L if not whole(p)]
    if missing: return print(f'{len(missing)} frames are still missing, the first is {missing[0]}. The film is not joined yet.')
    t = os.path.join(folder, 'frames.txt')
    with open(t, 'w', encoding='utf-8') as f: f.write('ffconcat version 1.0\n' + ''.join(f"file '{os.path.relpath(p, folder).replace(os.sep, '/')}'\nduration {a.step / FPS:.8f}\n" for p in L))
    out = os.path.join(os.path.dirname(folder), f'the-newent-horror-trailer-{a.width}.mp4'); base = [ff, '-y', '-v', 'error', '-stats', '-f', 'concat', '-safe', '0', '-i', t, '-i', sound, '-map', '0:v', '-map', '1:a', '-vf', 'scale=out_color_matrix=bt709:out_range=tv',  # the colours of HD and 4K film, and a label that says so
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-r', str(FPS), '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-t', '180']
    print('Joining the film...'); ok = subprocess.run(base + ['-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', out]).returncode == 0
    if a.width >= 3840 and ok: subprocess.run(base + ['-c:v', 'libx265', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p10le', '-tag:v', 'hvc1', out.replace('.mp4', '-hevc.mp4')])
    print('The film is ready: ' + out if ok else 'FFmpeg could not join the film.')
def main():
    a = choices(); home = os.path.dirname(os.path.abspath(__file__)); folder = a.out or os.path.join(home, f'frames-{a.width}'); os.makedirs(folder, exist_ok=True)
    if not a.join: render(a, folder)
    if not a.test and not a.shots: join(a, folder, os.path.join(home, 'newent-trailer-sound.wav'))
if __name__ == '__main__': main()
