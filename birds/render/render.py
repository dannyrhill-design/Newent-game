"""Renders the birds of prey ending's film on this computer's graphics card and joins it. The pictures are made by EEVEE,
which is quick and follows light rays for reflections and soft light only (Danny, 27 December 2026).

    blender -b birds-train.blend -P render.py               shots 1 to 8
    blender -b ..\\cinematic-trailer\\cinematic-town-sun.blend -P render.py     shots 9 to 12: sky.py puts them into the trailer's sunny town
    blender -b -P render.py -- --join                       the finished film, once the pictures are there

render.bat does all of it, and ends by itself. Stop it whenever you like: the same line goes on where it left off.

    --width 2560 --samples 128     the film itself (2K); --step 3 gives a quick moving try-out
    --only "03,09"                 only these shots
    --test                         one picture from the middle of each, with the time it took

Pictures go to frames-<width>/, the film to film-<width>/ in 1440, 1080 and 720 lines. A changed .blend file needs its old pictures
moved away first."""
import bpy, os, sys, time, argparse, shutil, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
FPS, NAME = 30, 'birds-ending'
SHOTS = [('01 the station', 180), ('02 its side', 270), ('03 the face', 270), ('04 the mouth', 105), ('05 it walks', 150), ('06 round the town', 150), ('07 under the fair', 180), ('08 the eagle', 180), ('09 the sky', 420), ('10 the birds', 240), ('11 the people', 180), ('12 home', 390)]
def choices():
    p = argparse.ArgumentParser(); p.add_argument('--width', type=int, default=2560); p.add_argument('--samples', type=int, default=128); p.add_argument('--step', type=int, default=1); p.add_argument('--only', default=''); p.add_argument('--test', action='store_true'); p.add_argument('--join', action='store_true')
    a = p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []); a.only = [w.strip()[:2] for w in a.only.split(',') if w.strip()]; a.pool = '1024'; a.frames = os.path.join(HERE, f'frames-{a.width}' + ('-test' if a.test else '')); return a
def quick(s, a):
    s.render.engine = 'BLENDER_EEVEE'; e = s.eevee; e.taa_render_samples = a.samples; e.use_raytracing = True; o = e.ray_tracing_options; o.resolution_scale = '1'; o.trace_max_roughness = .5; e.use_shadows = True; e.shadow_pool_size = a.pool; e.shadow_ray_count = 2; e.shadow_step_count = 8; e.motion_blur_steps = 2; e.use_volumetric_shadows = True; e.volumetric_tile_size = '4'; e.volumetric_samples = 96; s.render.hair_type = 'STRIP'
def whole(path):
    """Is this picture finished? One that was cut short by a stop is made again."""
    try:
        with open(path, 'rb') as f: f.seek(-12, 2); return f.read()[4:8] == b'IEND'
    except OSError: return False
def path(folder, name, f): return os.path.join(folder, name, f'{f:04d}.png')
def wanted(a, n): return not a.only or n[:2] in a.only
def render(a):
    todo = {n: [f for f in ([c // 2 + 1] if a.test else range(1, c + 1, a.step)) if not whole(path(a.frames, n, f))] for n, c in SHOTS if wanted(a, n)}
    if any(q.name.startswith('14') for q in bpy.data.scenes):
        if not any(todo.get(n) for n, _ in SHOTS[8:]): print('The sky is finished.'); return
        import sky; sky.make()
    left = {s.name: todo[s.name] for s in bpy.data.scenes if todo.get(s.name)}; total = sum(map(len, left.values())); made = [0]; t0 = time.time(); print(f'{total} pictures to make from this file', flush=True)
    for name, L in left.items():
        s = bpy.data.scenes[name]; quick(s, a); r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = a.width, a.width * 9 // 16, 100; r.use_simplify = False; r.use_border = False; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.use_persistent_data = True; r.use_overwrite = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '8'; r.image_settings.compression = 15; r.dither_intensity = 1; os.makedirs(os.path.join(a.frames, name), exist_ok=True); r.filepath = path(a.frames, name, 1)[:-8]; t1 = [time.time()]
        def tell(sc, *_):
            made[0] += 1; t = time.time(); print(f'{sc.name}, picture {sc.frame_current}: {t - t1[0]:.1f} s. {made[0]} of {total} done, about {(t - t0) / made[0] * (total - made[0]) / 3600:.1f} hours left in this file', flush=True); t1[0] = t
        bpy.app.handlers.render_write[:] = [tell]; step = 1 if a.test else a.step; i = 0
        while i < len(L):   # in unbroken runs, so that what stands still stays on the card
            j = i
            while j + 1 < len(L) and L[j + 1] == L[j] + step: j += 1
            s.frame_start, s.frame_end, s.frame_step = L[i], L[j], step; bpy.ops.render.render(animation=True, scene=name); i = j + 1
        bad = [f for f in L if not whole(path(a.frames, name, f))]
        if bad: sys.exit(f'{len(bad)} pictures of {name} could not be written, the first is {bad[0]}')
def join(a):
    ff = shutil.which('ffmpeg'); out = os.path.join(HERE, f'film-{a.width}'); os.makedirs(out, exist_ok=True); P = [path(a.frames, n, (f - 1) // a.step * a.step + 1) for n, c in SHOTS for f in range(1, c + 1)]; gone = [p for p in P if not whole(p)]
    if not ff: sys.exit('FFmpeg was not found, so the pictures are there but no film is joined.')
    if gone: sys.exit(f'{len(set(gone))} pictures are still missing, the first is {gone[0]}')
    lst = os.path.join(out, 'pictures.txt'); sound = os.path.join(HERE, NAME + '-sound.wav'); long = len(P) / FPS
    with open(lst, 'w', encoding='utf-8') as f: f.write('ffconcat version 1.0\n' + ''.join(f"file '{os.path.abspath(p).replace(os.sep, '/')}'\nduration {1 / FPS:.8f}\n" for p in P))
    for h, q in ((720, '21'), (1080, '19'), (1440, '17')):   # the largest last: it is what the night schedule looks for
        d = os.path.join(out, f'{NAME}-{h}.mp4'); tmp = d[:-4] + '.part.mp4'; cmd = [ff, '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', sound, '-map', '0:v', '-map', '1:a', '-af', 'apad', '-c:a', 'aac', '-b:a', '256k', '-vf', f'fade=t=in:st=0:d=0.9,fade=t=out:st={long - 1.4:.3f}:d=1.4,fps={FPS},scale=-2:{h}:flags=lanczos:out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', q, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', f'{long:.5f}', tmp]
        if subprocess.run(cmd).returncode: sys.exit('FFmpeg could not join the film.')
        os.replace(tmp, d); print('Ready: ' + d, flush=True)
    os.remove(lst)
def main(): a = choices(); join(a) if a.join else render(a)
if __name__ == '__main__': main()
