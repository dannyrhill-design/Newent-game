"""Renders the game's films on this computer's graphics card and joins them. The pictures are made by EEVEE,
which is quick and traces rays for reflections and soft light only (Danny, 27 December 2026); --cycles traces every ray, and takes many times longer.

    blender -b FILE.blend -P render.py -- [choices]      the pictures of one file
    blender -b -P render.py -- --join                    the finished films, once the pictures are there

render.bat does all of it, and ends by itself. Stop it whenever you like: the same line goes on where it left off.

    --width 2560 --samples 128                   the films themselves (2K); --step 3 gives a quick moving try-out
    --cycles --samples 256 --noise 0.02          full ray tracing, into frames-<width>-cycles/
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
    p = argparse.ArgumentParser(); p.add_argument('--width', type=int, default=2560); p.add_argument('--samples', type=int, default=0); p.add_argument('--noise', type=float, default=.02); p.add_argument('--step', type=int, default=1); p.add_argument('--only', default=''); p.add_argument('--trailer', default=os.path.join(HERE, '..', 'cinematic-trailer')); p.add_argument('--trailer-frames', default='cinematic-2560'); p.add_argument('--test', action='store_true'); p.add_argument('--join', action='store_true'); p.add_argument('--cpu', action='store_true'); p.add_argument('--cycles', action='store_true')
    a = p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []); a.samples = a.samples or (256 if a.cycles else 128); a.only = [w.strip() for w in a.only.split(',') if w.strip()]; a.frames = os.path.join(HERE, f'frames-{a.width}' + ('-cycles' if a.cycles else '') + ('-test' if a.test else '')); return a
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
def quick(s, a):
    e = s.eevee; e.taa_render_samples = a.samples; e.use_raytracing = True; o = e.ray_tracing_options; o.resolution_scale = '1'; o.trace_max_roughness = .5; e.use_shadows = True; e.shadow_pool_size = '1024'; e.shadow_ray_count = 2; e.shadow_step_count = 8; e.motion_blur_steps = 2; e.use_volumetric_shadows = True; e.volumetric_tile_size = '4'; e.volumetric_samples = 96
    s.render.hair_type = 'STRIP'
    for o in s.objects: one_colour(o)
    for m in {q.material for o in s.objects for q in o.material_slots if q.material}: hair(m)
    cloth = next((m.material for o in s.objects for m in o.material_slots if m.material and m.material.name.startswith('Curtain')), None)
    if s.get('room') and cloth:   # in a closed room the light goes from wall to wall, which EEVEE does not follow: it comes from all round instead, in the curtain's colour
        w = bpy.data.worlds.new('From wall to wall'); w.use_nodes = True; b = w.node_tree.nodes['Background']; c = next(n for n in cloth.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Sheen Tint'].default_value; b.inputs[0].default_value = (*[(v + sum(c[:3]) / 3) / 2 for v in c[:3]], 1); b.inputs[1].default_value = .15; s.world = w
HAIR = dict(more=8., rough=.38, shine=1.6, through=.3)   # matched by brightness to the ray traced fur, on thinned fur only
def hair(m):
    """EEVEE knows no hair that light goes into, and would leave the fur black: a shiny strand that lets some light through stands in for it."""
    T = m.node_tree; h = next((n for n in T.nodes if n.type == 'BSDF_HAIR_PRINCIPLED'), None) if T else None
    if not h or not h.outputs[0].links: return
    b, t, x, c = (T.nodes.new('ShaderNode' + k) for k in ('BsdfPrincipled', 'BsdfTranslucent', 'MixShader', 'VectorMath')); c.operation = 'SCALE'; c.inputs['Scale'].default_value = HAIR['more']; q = h.inputs['Color']
    if q.links: T.links.new(q.links[0].from_socket, c.inputs[0])
    else: c.inputs[0].default_value = q.default_value[:3]
    for n, k in ((b, 'Base Color'), (t, 'Color')): T.links.new(c.outputs[0], n.inputs[k])
    b.inputs['Roughness'].default_value = HAIR['rough']; b.inputs['Specular IOR Level'].default_value = HAIR['shine']; x.inputs[0].default_value = HAIR['through']; T.links.new(b.outputs[0], x.inputs[1]); T.links.new(t.outputs[0], x.inputs[2])
    for to in [k.to_socket for k in h.outputs[0].links]: T.links.new(x.outputs[0], to)
def one_colour(o):
    """The petals carry their colours at fifteen moments, more than EEVEE can take in at once: mixes the colour of the moment beforehand."""
    m = next((q.material for q in o.material_slots if q.material and q.material.name.startswith('Living petals')), None)
    if not m or 'now' in o: return
    steps = sum(n.startswith('c') and n[1:].isdigit() for n in o.data.attributes.keys()); g = bpy.data.node_groups.new('Colour now', 'GeometryNodeTree'); g.is_modifier = True; N, L = g.nodes, g.links
    for way in ('INPUT', 'OUTPUT'): g.interface.new_socket('Geometry', in_out=way, socket_type='NodeSocketGeometry')
    def named(n): a = N.new('GeometryNodeInputNamedAttribute'); a.data_type = 'FLOAT_COLOR'; a.inputs['Name'].default_value = n; return next(x for x in a.outputs if x.enabled and x.name == 'Attribute')
    at = N.new('ShaderNodeValue'); d = at.outputs[0].driver_add('default_value').driver; v = d.variables.new(); v.name = 'life'; v.targets[0].id = o; v.targets[0].data_path = '["life"]'; d.expression = f'life * {steps - 1}'; col = named('c0')
    for i in range(1, steps):
        k = N.new('ShaderNodeMath'); k.operation = 'SUBTRACT'; k.use_clamp = True; L.new(at.outputs[0], k.inputs[0]); k.inputs[1].default_value = i - 1
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(k.outputs[0], x.inputs['Factor']); a, b = [q for q in x.inputs if q.enabled and q.name in 'AB']; L.new(col, a); L.new(named(f'c{i}'), b); col = next(q for q in x.outputs if q.enabled)
    w = N.new('GeometryNodeStoreNamedAttribute'); w.data_type = 'FLOAT_COLOR'; w.domain = 'POINT'; w.inputs['Name'].default_value = 'now'; L.new(N.new('NodeGroupInput').outputs[0], w.inputs['Geometry']); L.new(col, next(q for q in w.inputs if q.enabled and q.name == 'Value')); L.new(w.outputs[0], N.new('NodeGroupOutput').inputs[0])
    o.modifiers.new('Colour now', 'NODES').node_group = g; o['now'] = 1; T = m.node_tree
    if 'now' in m: return
    m['now'] = 1; last = next(n for n in T.nodes if n.type == 'ATTRIBUTE' and n.attribute_name == f'c{steps - 1}').outputs['Color'].links[0].to_node; one = T.nodes.new('ShaderNodeAttribute'); one.attribute_name = 'now'
    for k in [k for q in last.outputs for k in q.links]: T.links.new(one.outputs['Color'], k.to_socket)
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
        r = s.render; r.engine = 'CYCLES' if a.cycles else 'BLENDER_EEVEE'; card(s, a) if a.cycles else quick(s, a); r.resolution_x, r.resolution_y, r.resolution_percentage = a.width, a.width * 9 // 16, 100; r.use_simplify = False; r.use_border = False; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.use_persistent_data = True; r.use_overwrite = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '8'; r.image_settings.compression = 15; r.dither_intensity = 1; os.makedirs(os.path.join(a.frames, s.name), exist_ok=True); r.filepath = path(a.frames, s.name, 1)[:-8]; t1 = [time.time()]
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
