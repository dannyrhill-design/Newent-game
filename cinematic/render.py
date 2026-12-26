"""Renders the cinematic trailer of The Newent Horror on this computer's graphics card and joins it with its soundtrack.

    blender -b cinematic-kneel.blend -P render.py -- [choices]

The shots are in several cinematic-*.blend files; render.bat goes through all of them. Every frame is path traced
(Cycles). The film is joined as soon as the last frame of any of the files is there.

    --width 2560       2560 is 2K, the film itself; 960 or 1280 for a try-out
    --samples 256      more is cleaner and slower
    --noise 0.02       how much grain may be left before the denoiser; more is faster
    --step 1           every frame; 3 gives a moving try-out at ten pictures a second
    --shots "10,36"    only shots with these words in their names
    --test             one frame from the middle of every shot, with the time it took
    --join             only make the film from the frames already there

Frames go to cinematic-<width>/<shot>/ beside the .blend files. Stop it whenever you like: run the same line again and
it goes on where it left off. A changed .blend file needs its shot's old frames moved away first.
"""
import bpy, os, subprocess, sys, time, argparse, shutil
FPS, LENGTH = 30, 132.
# every shot of the film: name, first second, last second (the same list as src/times.py)
FILM = [('01 the valley', 0, 6.6), ('02 the settlement', 6.6, 12.4), ('03 the dying crops', 12.4, 15.4), ('04 they knelt', 15.4, 18.2), ('05 torches', 18.2, 22.3), ('06 the great fire', 22.3, 25.6), ('07 five flowers', 25.6, 28.0), ('08 the effigy screams', 28.0, 32.0), ('09 the ground opens', 32.0, 38.6),
    ('10 the town grows', 38.6, 50.8), ('11 the bells', 50.8, 52.6), ('12 the market', 52.6, 54.2), ('13 called home', 54.2, 57.6), ('14 the prosperous town', 57.6, 60.6), ('15 the cloaked figures', 60.6, 63.6), ('16 dusk', 63.6, 66.6), ('17 snow and decay', 66.6, 71.4), ('18 the beast flies in', 71.4, 74.4), ('19 the beast lands', 74.4, 77.0), ('20 the trees wake', 77.0, 79.8), ('21 people vanish', 79.8, 86.0), ('22 no one left', 86.0, 90.4), ('23 he is back', 90.4, 93.0),
    ('24 the stranger', 93.0, 97.4), ('25 fortune teller', 97.4, 98.6), ('26 river', 98.6, 99.6), ('27 antidote', 99.6, 100.5), ('28 picture', 100.5, 101.4), ('29 maze', 101.4, 102.3), ('30 the rose wakes', 102.3, 103.3), ('31 gold coin', 103.3, 104.1), ('32 the statue', 104.1, 104.9), ('33 beneath your feet', 104.9, 108.2), ('34 up from the square', 108.2, 113.0), ('35 the glass closes', 113.0, 120.0), ('36 kneel', 120.6, 126.2), ('37 title', 126.6, 132.0)]
def choices():
    p = argparse.ArgumentParser(); p.add_argument('--width', type=int, default=2560); p.add_argument('--samples', type=int, default=256); p.add_argument('--noise', type=float, default=.02); p.add_argument('--step', type=int, default=1); p.add_argument('--shots', default=''); p.add_argument('--test', action='store_true'); p.add_argument('--join', action='store_true'); p.add_argument('--cpu', action='store_true'); p.add_argument('--out', default='')
    return p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
def card(s, a):
    c = s.cycles; c.samples = a.samples; c.use_adaptive_sampling = True; c.adaptive_threshold = a.noise; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    if hasattr(c, 'denoising_use_gpu'): c.denoising_use_gpu = True
    if a.cpu: c.device = 'CPU'; return
    p = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = kind
        except TypeError: continue
        p.get_devices(); found = [d for d in p.devices if d.type == kind]
        if found:
            for d in p.devices: d.use = d.type == kind
            c.device = 'GPU'; return
    sys.exit('No graphics card found for Cycles. Add --cpu to use the processor, which is very slow.')
def whole(path):
    """Is this picture finished? One that was cut short by a stop is made again."""
    try:
        with open(path, 'rb') as f: f.seek(-12, 2); return f.read()[4:8] == b'IEND'
    except OSError: return False
def pictures(name): a, b = next((a, b) for n, a, b in FILM if n == name); return int(round((b - a) * FPS))
def frames(name, a): n = pictures(name); return [n // 2 + 1] if a.test else list(range(1, n + 1, a.step))
def path(folder, name, f): return os.path.join(folder, name.replace(' ', '-'), f'{f:04d}.png')
def render(a, folder):
    names = {n for n, *_ in FILM}; todo = [s for s in sorted(bpy.data.scenes, key=lambda s: s.name) if s.name in names and (not a.shots or any(w.strip() in s.name for w in a.shots.split(',')))]; left = {s.name: [f for f in frames(s.name, a) if not whole(path(folder, s.name, f))] for s in todo}; total = sum(map(len, left.values())); made = [0]; t0 = time.time(); print(f'{total} frames to make from this file', flush=True)
    for s in todo:
        L = left[s.name]
        if not L: continue
        r = s.render; r.engine = 'CYCLES'; card(s, a); r.resolution_x, r.resolution_y, r.resolution_percentage = a.width, a.width * 9 // 16, 100; r.use_simplify = False; r.use_border = False; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.use_persistent_data = True; r.use_overwrite = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '8'; r.image_settings.compression = 15; r.dither_intensity = 1; os.makedirs(os.path.join(folder, s.name.replace(' ', '-')), exist_ok=True); r.filepath = path(folder, s.name, 1)[:-8]; t1 = [time.time()]; first, last = s.frame_start, s.frame_end
        def tell(sc, *_):
            made[0] += 1; t = time.time(); print(f'{sc.name}, frame {sc.frame_current}: {t - t1[0]:.1f} s. {made[0]} of {total} done, about {(t - t0) / made[0] * (total - made[0]) / 3600:.1f} hours left in this file', flush=True); t1[0] = t
        bpy.app.handlers.render_write[:] = [tell]; step = 1 if a.test else a.step; i = 0
        while i < len(L):   # in unbroken runs, so that what stands still stays on the card
            j = i
            while j + 1 < len(L) and L[j + 1] == L[j] + step: j += 1
            s.frame_start, s.frame_end, s.frame_step = L[i], L[j], step; bpy.ops.render.render(animation=True, scene=s.name); i = j + 1
        s.frame_start, s.frame_end, s.frame_step = first, last, 1; bad = [f for f in L if not whole(path(folder, s.name, f))]
        if bad: sys.exit(f'{len(bad)} frames of {s.name} could not be written, the first is {bad[0]}')
def black(folder, w):
    """One black picture of the film's size, for the two pauses."""
    p = os.path.join(folder, 'black.png'); im = bpy.data.images.new('black', w, w * 9 // 16); im.filepath_raw = p; im.file_format = 'PNG'; im.save(); return p
def join(a, folder, sound):
    ff = shutil.which('ffmpeg')
    if not ff: return print('FFmpeg was not found, so the frames are there but the film is not joined.')
    missing = [path(folder, n, f) for n, *_ in FILM for f in frames(n, a) if not whole(path(folder, n, f))]
    if missing: return print(f'{len(missing)} frames are still missing, the first is {missing[0]}. The film is not joined yet.')
    dark = black(folder, a.width); L = []; t = 0.   # (picture, seconds)
    for n, b, e in FILM:
        if b > t + .01: L.append((dark, b - t))
        F = frames(n, a); L += [(path(folder, n, f), min(a.step, pictures(n) - f + 1) / FPS) for f in F]; t = e
    lst = os.path.join(folder, 'frames.txt')
    with open(lst, 'w', encoding='utf-8') as f: f.write('ffconcat version 1.0\n' + ''.join(f"file '{os.path.relpath(p, folder).replace(os.sep, '/')}'\nduration {d:.8f}\n" for p, d in L) + f"file '{os.path.relpath(L[-1][0], folder).replace(os.sep, '/')}'\n")
    fades = "fade=t=in:st=0:d=1,fade=t=out:st=125.2:d=0.95:enable='between(t,125.2,126.5)',fade=t=out:st=131:d=1:enable='gte(t,131)'"
    out = os.path.join(os.path.dirname(folder), f'the-newent-horror-cinematic-{a.width}{"-tryout" if a.step > 1 else ""}.mp4'); cmd = [ff, '-y', '-v', 'error', '-stats', '-f', 'concat', '-safe', '0', '-i', lst, '-i', sound, '-map', '0:v', '-map', '1:a', '-vf', f'fps={FPS},{fades},scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15' if a.width >= 2560 else '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-t', str(LENGTH), out]
    print('Joining the film...'); print('The film is ready: ' + out if subprocess.run(cmd).returncode == 0 else 'FFmpeg could not join the film.')
def main():
    a = choices(); home = os.path.dirname(os.path.abspath(__file__)); folder = a.out or os.path.join(home, f'cinematic-{a.width}' + ('-test' if a.test else '')); os.makedirs(folder, exist_ok=True)
    if not a.join: render(a, folder)
    if not a.test and not a.shots: join(a, folder, os.path.join(home, 'cinematic-sound.wav'))
if __name__ == '__main__': main()
