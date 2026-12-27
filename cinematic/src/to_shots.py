"""Reads every camera, light and moving thing out of the trailer's old scenes, for the new shots in Unreal.

    blender -b --python to_shots.py -- OUT.json SCENE.blend [more.blend]
OUT: {file: {scene: {fps, frames, camera: [[16 numbers of the matrix, lens mm, focus m, f-stop] a picture], sensor, lights: [...], things: [...]}}}; metres, z up."""
import json, os, sys
import bpy
def flat(m): return [round(float(x), 5) for r in m for x in r]
def read(path):
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath(path), load_ui=False); out = {}
    for s in bpy.data.scenes:
        if not s.camera: continue
        bpy.context.window.scene = s
        for o in s.objects: # only places are wanted: nothing heavy need be worked out
            if o.type in ('MESH', 'CURVES', 'CURVE'):
                for m in o.modifiers: m.show_viewport = False
        k = s.render.frame_map_new / s.render.frame_map_old; a, b = s.frame_start, s.frame_end; c = s.camera; P = []; L = [o for o in s.objects if o.type == 'LIGHT' and not o.hide_render]; T = [o for o in s.objects if o.type in ('ARMATURE', 'EMPTY', 'MESH') and not o.hide_render and (o.animation_data or (o.parent is None and o.type != 'MESH') or o.instance_type == 'COLLECTION')]; tr = {o.name: [] for o in L + T}; pw = {o.name: [] for o in L}
        for f in range(a, b + 1):
            s.frame_set(f); d = c.data; q = d.dof; fd = (q.focus_object.matrix_world.translation - c.matrix_world.translation).length if q.focus_object else q.focus_distance; P.append(flat(c.matrix_world) + [round(d.lens, 3), round(fd, 3), round(q.aperture_fstop, 2) if q.use_dof else 0])
            if (f - a) % 4 == 0: [tr[o.name].append(flat(o.matrix_world)) for o in L + T]; [pw[o.name].append(round(o.data.energy, 3)) for o in L]
        still = lambda r: r[:1] if all(x == r[0] for x in r) else r
        out[s.name] = dict(fps=s.render.fps, old_to_new=k, frames=[a, b], sensor=c.data.sensor_width, camera=P, exposure=s.view_settings.exposure, lights=[dict(name=o.name, kind=o.data.type, colour=[round(x, 4) for x in o.data.color], power=still(pw[o.name]), size=getattr(o.data, 'shadow_soft_size', getattr(o.data, 'size', 0)), every4=still(tr[o.name])) for o in L], things=[dict(name=o.name, kind=o.type, shape=(o.data.name if o.data else o.instance_collection.name if o.instance_collection else ''), every4=still(tr[o.name])) for o in T][:400]); print(os.path.basename(path), s.name, b - a + 1, len(L), 'lights', len(T), 'things', flush=True)
    return out
if __name__ == '__main__': A = sys.argv[sys.argv.index('--') + 1:]; J = {os.path.basename(p): read(p) for p in A[1:]}; json.dump(J, open(A[0], 'w'), separators=(',', ':')); print('done', os.path.getsize(A[0]) // 1000, 'KB')
