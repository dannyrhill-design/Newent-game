"""Renders the game's films on this computer's graphics card and joins them. Every picture is path traced (Cycles).

    blender -b FILE.blend -P render.py -- [choices]      the pictures of one file
    blender -b -P render.py -- --join                    the finished films, once the pictures are there

render.bat does all of it, and ends by itself. Stop it whenever you like: the same line goes on where it left off.

    --width 2560 --samples 256 --noise 0.02      the films themselves (2K); --step 3 gives a quick moving try-out
    --only "rose,beast"                          only these
    --trailer FOLDER                             where the cinematic trailer's folder is; beside this one if not given
    --test                                       one picture from the middle of each, with the time it took

Pictures go to frames-<width>/, films to films-<width>/: each as 1440, 1080 and 720 lines. A changed .blend file needs its
old pictures moved away first."""
import bpy, os, sys, time, argparse, shutil, subprocess, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import films
FPS = 30
def choices():
    p = argparse.ArgumentParser(); p.add_argument('--width', type=int, default=2560); p.add_argument('--samples', type=int, default=256); p.add_argument('--noise', type=float, default=.02); p.add_argument('--step', type=int, default=1); p.add_argument('--only', default=''); p.add_argument('--trailer', default=os.path.join(HERE, '..', 'cinematic-trailer')); p.add_argument('--trailer-frames', default='cinematic-2560'); p.add_argument('--test', action='store_true'); p.add_argument('--join', action='store_true'); p.add_argument('--cpu', action='store_true')
    a = p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []); a.only = [w.strip() for w in a.only.split(',') if w.strip()]; a.frames = os.path.join(HERE, f'frames-{a.width}' + ('-test' if a.test else '')); return a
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
def path(folder, name, f): return os.path.join(folder, name, f'{f:04d}.png')
def wanted(a, n): return not a.only or n in a.only
def render(a):
    if any(q.name.startswith('35') for q in bpy.data.scenes): import dream; S = [dream.make()]
    else: S = [q for q in bpy.data.scenes if 'pictures' in q]
    S = [s for s in S if wanted(a, s.name)]; left = {}
    for s in S: n = int(s['pictures']); left[s.name] = [f for f in ([n // 2 + 1] if a.test else range(1, n + 1, a.step)) if not whole(path(a.frames, s.name, f))]
    total = sum(map(len, left.values())); made = [0]; t0 = time.time(); print(f'{total} pictures to make from this file', flush=True)
    for s in S:
        L = left[s.name]
        if not L: continue
        r = s.render; r.engine = 'CYCLES'; card(s, a); r.resolution_x, r.resolution_y, r.resolution_percentage = a.width, a.width * 9 // 16, 100; r.use_simplify = False; r.use_border = False; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.use_persistent_data = True; r.use_overwrite = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '8'; r.image_settings.compression = 15; r.dither_intensity = 1; os.makedirs(os.path.join(a.frames, s.name), exist_ok=True); r.filepath = path(a.frames, s.name, 1)[:-8]; t1 = [time.time()]
        def tell(sc, *_):
            made[0] += 1; t = time.time(); print(f'{sc.name}, picture {sc.frame_current}: {t - t1[0]:.1f} s. {made[0]} of {total} done, about {(t - t0) / made[0] * (total - made[0]) / 3600:.1f} hours left in this file', flush=True); t1[0] = t
        bpy.app.handlers.render_write[:] = [tell]; step = 1 if a.test else a.step; i = 0
        while i < len(L):   # in unbroken runs, so that what stands still stays on the card
            j = i
            while j + 1 < len(L) and L[j + 1] == L[j] + step: j += 1
            s.frame_start, s.frame_end, s.frame_step = L[i], L[j], step; bpy.ops.render.render(animation=True, scene=s.name); i = j + 1
        bad = [f for f in L if not whole(path(a.frames, s.name, f))]
        if bad: sys.exit(f'{len(bad)} pictures of {s.name} could not be written, the first is {bad[0]}')
def parts(a):
    """{film: (pictures, sound or None, more filters)}"""
    F = {}
    for k in films.FLOWERS: F[k] = ([path(a.frames, k, f + 1) for f in range(films.FLOWER_PICTURES)], None, '')
    for voice, at, n in json.load(open(os.path.join(HERE, 'lines.json'))): F['beast-' + voice] = ([path(a.frames, 'beast', at + i) for i in range(n)], os.path.join(HERE, 'sound', voice + '.mp3'), '')
    t = os.path.join(a.trailer, a.trailer_frames); F['opening'] = ([path(a.frames if n == 'dream' else t, n, f) for n, f in films.opening()], os.path.join(HERE, 'sound', 'opening.wav'), f'fade=t=in:st=0:d=0.8,fade=t=out:st={films.LENGTH - .5}:d=0.5:color=0x{films.WHITE}'); return F
def join(a):
    ff = shutil.which('ffmpeg'); out = os.path.join(HERE, f'films-{a.width}'); os.makedirs(out, exist_ok=True); lacking = 0
    if not ff: sys.exit('FFmpeg was not found, so the pictures are there but no film is joined.')
    for name, (P, sound, more) in parts(a).items():
        if a.only and name not in a.only and name.split('-')[0] not in a.only: continue
        if a.step > 1:   # a try-out: each picture stands for the ones after it
            P = [p if os.path.exists(p) else os.path.join(os.path.dirname(p), f'{(int(os.path.basename(p)[:4]) - 1) // a.step * a.step + 1:04d}.png') for p in P]
        gone = [p for p in P if not whole(p)]
        if gone: lacking += 1; print(f'{name}: {len(set(gone))} pictures are still missing, the first is {gone[0]}'); continue
        done = [os.path.join(out, f'{name}-{h}.mp4') for h in (1440, 1080, 720)]; newest = max(map(os.path.getmtime, set(P)))
        if all(os.path.exists(d) and os.path.getmtime(d) > newest for d in done): continue
        lst = os.path.join(out, name + '.txt')
        with open(lst, 'w', encoding='utf-8') as f: f.write('ffconcat version 1.0\n' + ''.join(f"file '{os.path.abspath(p).replace(os.sep, '/')}'\nduration {1 / FPS:.8f}\n" for p in P))
        for h, d in zip((1440, 1080, 720), done):
            tmp = d[:-4] + '.part.mp4'; cmd = [ff, '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst] + (['-i', sound] if sound else []) + ['-map', '0:v'] + (['-map', '1:a', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k'] if sound else []) + ['-vf', (more + ',' if more else '') + f'fps={FPS},scale=-2:{h}:flags=lanczos:out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', {1440: '17', 1080: '19', 720: '21'}[h], '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', f'{len(P) / FPS:.5f}', tmp]
            if subprocess.run(cmd).returncode: sys.exit(f'FFmpeg could not join {name}.')
            os.replace(tmp, d)
        os.remove(lst); print('Ready: ' + name, flush=True)
    done = os.path.join(out, 'all-ready.txt')   # what the night schedule looks for: written anew by every run that finds nothing lacking
    if os.path.exists(done): os.remove(done)
    if not lacking and not a.only: open(done, 'w').write('All films are ready.\n')
    print('All films are ready.' if not lacking else f'{lacking} films are not ready yet.')
def main():
    a = choices(); join(a) if a.join else render(a)
if __name__ == '__main__': main()
