"""The Beast's jig for the film: the game's nine seconds (beast/src/jig.py), danced with a man's weight.
    cd beast; python ../cutscenes/src/jig_film.py OUT
A_Beast_jig.fbx, 30 a second, pictures 0 to 270, on the skeleton of every other Beast file.
What is added to the game's steps: no beat falls quite like the last, the hips swing over the leg that carries him and turn against the
chest, the knees take the landing, and head, arms and wings come a moment late."""
import os, sys
sys.path.insert(0, 'src'); TO = os.path.abspath(sys.argv[1])
from jig import *
from jig import jig as plain
R = np.random.default_rng(1027); K = np.arange(-2, 24); LATE, BIG, TURN = R.normal(0, .035, len(K)), R.uniform(.8, 1.2, len(K)), R.normal(0, 1.6, len(K))
wob = lambda a, t: float(np.interp(t, K, a)); MAX = LONG / STEP
def blend(a, b, k): return tuple(np.asarray(a, float) * (1 - k) + np.asarray(b, float) * k)
def danced(u):
    t = u * MAX; on = ease(0, .8, t) * (1 - ease(STEPS + .4, STEPS + 1.8, t)); now = t + wob(LATE, t) * on; at = lambda s: plain(float(np.clip((now - s) / MAX, 0, 1)))
    q, late = at(0), at(.09); n = int(min(now, STEPS - 1)); p = now - n; side = 1 if n % 2 == 0 else -1; big = wob(BIG, t); tap = n if 4 <= n < 8 else None
    carry = (-side if tap is None else (-1 if n % 4 < 2 else 1)) if n < 12 else 0; sway = float(np.sin(np.pi * np.clip(p, 0, 1))) if n < 12 else 0.                                       # the leg he stands on
    land = up(p, .74, .11) + (.55 * up(p, .02, .10) if n else 0.) if now < STEPS else .6 * up(now, STEPS + .05, .2); push = up(p, .06, .09) if n < 14 else 0.
    x, y, z = q['pel']; q['pel'] = (x * .4 + .060 * carry * sway * on * big, y + .012 * np.sin(TAU * t / 4) * on, z - (.052 * land + .030 * push) * on * big)
    a, b, c = q['pr']; q['pr'] = (a + (5 * land + 2 * push) * on, b + 5.5 * carry * sway * on * big, c - 8 * carry * sway * on * big + wob(TURN, t) * on)                                          # the free hip drops and comes forward
    b, c = q['chyz']; q['chyz'] = (late['chyz'][0] - 4.5 * carry * sway * on, late['chyz'][1] + 7 * carry * sway * on * big + wob(TURN[::-1], t) * on); q['ch'] += 5 * land * on; q['s2'] += 2.5 * land * on
    hx, hy, hz = late['head']; q['head'] = (hx - 2.5 * land * on, hy * .8 + 3 * carry * sway * on, hz - 5 * carry * sway * on); q['wing'], q['ear'], q['tongue'] = late['wing'], late['ear'], late['tongue']; q['flap'] = late['flap'] + 7 * land * on
    for i, s in enumerate((1, -1)):
        m, l = dict(q['arm'][i]), late['arm'][i]; high = l['greet']; m.update({k: blend(m[k], l[k], .75) for k in ('p', 'pole')}); px, py, pz = m['p']
        flick = .05 * float(np.sin(TAU * (now / 2 + .12 * i) - .7)); m['p'] = (px + s * (.03 * land + flick * high) * on + .5 * (q['pel'][0]) * on, py - (.03 * s * carry * sway * (1 - high)) * on, pz - (.05 * land * high + .035 * land * (1 - high) - .03 * big * high + .02 * s * high) * on)
        m['bend'] = l['bend'] + 14 * high * float(np.sin(TAU * now / 2 + i)) * on; m['curl'] = l['curl'] + 10 * high * up(p, .5, .2) * on; q['arm'][i] = m
    return q
clip('jig', LONG, danced, round(LONG * 30), False); act = bpy.data.actions['jig']
for fc in act.layers[0].strips[0].channelbags[0].fcurves:          # arms, head and wings have weight too: nothing changes its mind within one picture
    if any(q in fc.data_path for q in ('arm', 'hand', 'clav', 'claw', 'head', 'neck', 'wing', 'ear')) and 'quaternion' in fc.data_path:
        v = np.array([k.co[1] for k in fc.keyframe_points]); w = np.exp(-.5 * (np.arange(-4, 5) / 1.5) ** 2); v = np.convolve(np.pad(v, 4, 'edge'), w / w.sum(), 'valid')
        for k, y in zip(fc.keyframe_points, v): k.co[1] = y
rig.animation_data.nla_tracks.remove(rig.animation_data.nla_tracks[0]); rig.animation_data.action = act
s = bpy.context.scene; s.frame_start, s.frame_end = 0, round(LONG * 30); bpy.ops.wm.save_as_mainfile(filepath=f'{TO}/jig.blend', compress=True)
[o.select_set(o == rig) for o in bpy.data.objects]; bpy.ops.export_scene.fbx(filepath=f'{TO}/A_Beast_jig.fbx', use_selection=True, object_types={'ARMATURE'}, add_leaf_bones=False, mesh_smooth_type='FACE', bake_anim=True, bake_anim_use_nla_strips=False, bake_anim_use_all_actions=False, bake_anim_simplify_factor=0.)
