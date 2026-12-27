"""Renders the two ending films of The Newent Catacombs and joins each with its sound.

    blender -b triumph-town.blend -P render.py -- [choices]

render.bat does everything: it makes the blood once (two liquid simulations), goes through all the .blend files and joins the
films. Stop it whenever you like: run it again and it goes on where it stopped.

    --width 2560       2560 is the real thing; 960 for a try-out
    --step 1           every frame; 2 gives half as many, for a try-out that still moves
    --samples 24       more is cleaner and slower
    --shots "roar,pit" only shots with these words in their names
    --hours 22-10      only make frames between these hours of the day; outside them it stops by itself
    --frames 3097,3361 only these frames of the film
    --test             one frame from the middle of every shot
    --join             only make the films from the frames already there

Frames go to frames-<width>/<film>/<shot>/ beside this file. FFmpeg has to be on the PATH for the films to be joined.
"""
import bpy, os, subprocess, sys, time, argparse, shutil, json
FPS = 24; HOME = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HOME); import liquid
FILMS = json.load(open(os.path.join(HOME, 'shots.json')))   # each film's shots in order: name, first frame, last frame
def choices():
    p = argparse.ArgumentParser()
    for n, d in (('--width', 2560), ('--step', 1), ('--samples', 24)): p.add_argument(n, type=int, default=d)
    p.add_argument('--shots', default=''); p.add_argument('--hours', default=''); p.add_argument('--frames', default=''); p.add_argument('--test', action='store_true'); p.add_argument('--join', action='store_true'); p.add_argument('--cycles', action='store_true'); return p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
def allowed(a):
    if not a.hours: return True
    x, y = map(int, a.hours.split('-')); h = time.localtime().tm_hour; return x <= h < y if x < y else h >= x or h < y
def whole(path):
    """Is this picture finished? One that was cut short by a stop is made again."""
    try:
        with open(path, 'rb') as f: f.seek(-12, 2); return f.read()[4:8] == b'IEND'
    except OSError: return False
def name(folder, film, shot, f): return os.path.join(folder, film, shot.replace(' ', '-'), f'{f:05d}.png')
def ready(s, a):
    r = s.render; r.engine = 'CYCLES' if a.cycles else 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.resolution_percentage = a.width, a.width * 9 // 16, 100; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '8'; r.image_settings.compression = 15; r.dither_intensity = 1; r.use_overwrite = True
    e = s.eevee; e.taa_render_samples = a.samples; e.use_raytracing = True; e.ray_tracing_options.resolution_scale = '2'; e.shadow_pool_size = '1024'; e.shadow_resolution_scale = .5; e.motion_blur_steps = 1
    blood = [o for o in s.objects if 'liquid' in o]; r.use_motion_blur = not blood; r.motion_blur_shutter = .5   # the blood is a new mesh in every frame, so there is nothing to blur between
    if a.cycles: s.cycles.samples = a.samples; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.transparent_max_bounces = 48; s.cycles.max_bounces = 4
    for o in blood:
        kind = o['liquid'].split('-')[0]; n = liquid.finest(kind)
        if not n: sys.exit(f'The liquid "{kind}" is not there yet: run render.bat, or blender -b -P blood.py -- {kind}')
        o['liquid'] = f'{kind}-{n}'
def render(a, folder):
    todo = sorted((s for s in bpy.data.scenes if 'film' in s and (not a.shots or any(w.strip() in s.name for w in a.shots.split(',')))), key=lambda s: s.frame_start); t0 = time.time(); made = 0
    left = lambda s: [f for f in ([(s.frame_start + s.frame_end) // 2] if a.test else [f for f in range(s.frame_start, s.frame_end + 1) if (str(f) in a.frames.split(',') if a.frames else (f - 1) % a.step == 0)]) if not whole(name(folder, s['film'], s.name, f))]
    total = sum(len(left(s)) for s in todo); print(f'{total} frames to make from this file', flush=True)
    for s in todo:
        L = left(s)
        if not L: continue
        ready(s, a); first, last = s.frame_start, s.frame_end; blur = s.render.use_motion_blur   # not in a shot's first and last frames, where it would reach over the cut
        os.makedirs(os.path.dirname(name(folder, s['film'], s.name, 1)), exist_ok=True)
        for f in L:
            if not allowed(a): return print(f'Outside {a.hours}: stopped before frame {f} of {s.name}. Run it again to go on.', flush=True)
            t = time.time(); p = name(folder, s['film'], s.name, f); s.frame_start = s.frame_end = f; s.render.use_motion_blur = blur and first < f < last; s.render.filepath = p[:-9] + '#####'; bpy.ops.render.render(animation=True, scene=s.name); made += 1
            if not whole(p): sys.exit(f'Frame {f} of {s.name} could not be written')
            print(f'{s.name}, frame {f}: {time.time() - t:.1f} s. {made} of {total} done, about {(time.time() - t0) / made * (total - made) / 3600:.1f} hours left in this file', flush=True)
        s.frame_start, s.frame_end = first, last
def join(a, folder):
    ff = shutil.which('ffmpeg')
    if not ff: return print('FFmpeg was not found, so the frames are there but the films are not joined.')
    for film, shots in FILMS.items():
        L = [name(folder, film, n, f) for n, a_, b_ in shots for f in range(a_, b_ + 1) if (f - 1) % a.step == 0]; missing = [p for p in L if not whole(p)]
        if missing: print(f'{film}: {len(missing)} frames are still missing, the first is {missing[0]}'); continue
        t = os.path.join(folder, f'{film}.txt'); open(t, 'w', encoding='utf-8').write('ffconcat version 1.0\n' + ''.join(f"file '{os.path.relpath(p, folder).replace(os.sep, '/')}'\nduration {a.step / FPS:.8f}\n" for p in L)); long = str(shots[-1][2] / FPS)
        for h, crf, most, sound in ((1440, 17, 12500, 256), (1080, 19, 7000, 192), (720, 22, 2600, 128)):
            if h > a.width * 9 // 16 and h != 720: continue
            out = os.path.join(folder, f'{film}-{h}.mp4'); print('Joining', out, flush=True)
            subprocess.run([ff, '-y', '-v', 'error', '-stats', '-f', 'concat', '-safe', '0', '-i', t, '-i', os.path.join(HOME, f'{film}-sound.wav'), '-map', '0:v', '-map', '1:a', '-r', str(FPS), '-vf', f'scale=-2:{h}:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', str(crf), '-maxrate', f'{most}k', '-bufsize', f'{most * 2}k', '-g', '48', '-keyint_min', '48', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', f'{sound}k', '-movflags', '+faststart', '-t', long, out])
if __name__ == '__main__':
    a = choices(); folder = os.path.join(HOME, f'frames-{a.width}'); os.makedirs(folder, exist_ok=True); liquid.ready(os.path.join(HOME, 'blood'))
    if a.join: join(a, folder)
    else: render(a, folder)
