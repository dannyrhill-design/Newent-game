"""The Beast at work on the ferry: three movements added to the ones in anim.py, without making him again.

BEAST_BLEND=beast-of-newent.blend python punt.py out/ferry.glb        writes a file with only his bones and these movements
python map/tools/add_moves.py out/ferry.glb map/public/models/beast   adds them to the game's copy

punt         one push of the pole, 4.4 s, loops. ferry_stand: waiting with it upright, 6 s, loops. ferry_ask: holds out a hand for a coin and shakes his head, 3.6 s.
The pole itself is moved by the game (map/src/fx/ferry.js), which has the same PUSH table: it goes through his right hand at the lean given here.
"""
import sys
from anim import *

SPAN, X = .50, -.40        # between his hands on the pole, and how far to his right it stands
# when, where the upper hand is (forward, up), and how far the top of the pole leans forward, in degrees
PUSH = [(0., .56, 1.80, -7), (.14, .50, 1.66, 2), (.42, .13, 1.27, 27), (.52, .20, 1.36, 24), (.72, .47, 1.86, 6), (.88, .58, 1.88, -7), (1., .56, 1.80, -7)]
def track(t, rows):
    """Smooth and going round: Catmull-Rom through the table."""
    r = np.array(rows, float); n = len(r) - 1; i = min(int(np.searchsorted(r[:, 0], t, 'right')) - 1, n - 1); a, b = r[i], r[i + 1]; p = r[i - 1] - (1, 0, 0, 0) if i == 0 and False else (r[i - 1] if i else r[n - 1] - np.array([1, 0, 0, 0])); q = r[i + 2] if i + 2 <= n else r[1] + np.array([1, 0, 0, 0])
    h = b[0] - a[0]; u = (t - a[0]) / h; m0, m1 = (b - p) / (b[0] - p[0]) * h, (q - a) / (q[0] - a[0]) * h; return ((2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * b + (u ** 3 - u * u) * m1)[1:]

def hold(fwd, up_, lean):
    """Both arms on a pole that passes X to his right, `fwd` in front of him."""
    d = np.array([0, -np.sin(np.radians(lean)), np.cos(np.radians(lean))]); top = np.array([X, -fwd, up_]); low = top - d * SPAN; right = dict(greet=1., fingers=(-.25, -1, .12), palm=(-1, .25, 0), curl=46, pole=(.9, .55, -.5)); left = dict(greet=1., fingers=(-.60, -.80, .10), palm=(-.80, .60, .0), curl=46, pole=(.55, .1, -1.))
    return [dict(p=tuple(low + (.075, .085, 0)), **left), dict(p=tuple(top + (-.045, .095, 0)), shrug=6, **right)]
def punt(t):
    f, u, a = track(t, PUSH); k = ease(.05, .42, t) * (1 - ease(.46, .78, t)); r = up(t, .74, .16)
    return dict(**flutter(t, .07, .30, 3), pel=(-.02 - .03 * k, .05 + .05 * k, 1.01 - .07 * k + .01 * r), pr=(3 + 9 * k, 0, -8 + 4 * k), s1=2 + 3 * k, s2=5 + 4 * k, ch=5 + 3 * k - 3 * r, chyz=(2 * k, -22 + 10 * k), neck=12 + 2 * k, head=(6 + 6 * k, 2 * k, -4 + 3 * sin(t)), jaw=-9 + 5 * k, ear=(8 * k, 6 * k), blink=up(t, .60, .03), foot=[dict(p=(.23, -.16, 0), a=0, yaw=6, curl=0), dict(p=(-.21, .20, 0), a=6 * k, yaw=-14, curl=0)], arm=hold(f, u, a))
def ferry_stand(t):
    b = sin(t * 2); return dict(**flutter(3 * t, .08, .34, 3), pel=(-.01 + .010 * sin(t), .045, 1.022 + .004 * b), pr=(1, 1.0 * sin(t), -5), s2=5 + .7 * b, ch=6 + 1.0 * b, chyz=(0, -13), neck=13, head=(8 + 2 * sin(t, .1), 4 * sin(t, .2), 6 * sin(t, .05)), jaw=-9 + 2.5 * b, blink=up(t, .33, .025) + up(t, .80, .025), ear=(6 * sin(t * 2), -4 * b), tongue=(3 * b, 3 * sin(t)), foot=[dict(p=(.21, -.10, 0), a=0, yaw=8, curl=0), dict(p=(-.21, .10, 0), a=0, yaw=-10, curl=0)], arm=hold(.40, 1.62 + .003 * b, 2))
def ferry_ask(t):
    k = ease(.04, .28, t) * (1 - ease(.76, .98, t)); P = ferry_stand(0); a = P['arm'][0]; out = dict(p=(.24, -.66, 1.20 + .02 * np.sin(t * 20) * k), fingers=(.05, -1, .10), palm=(0, .10, 1), curl=10, pole=(.8, .3, -.9)); mixv = lambda x, y: tuple(np.array(x, float) * (1 - k) + np.array(y, float) * k)
    P['arm'] = [dict(greet=1., p=mixv(a['p'], out['p']), fingers=mixv(a['fingers'], out['fingers']), palm=mixv(a['palm'], out['palm']), curl=a['curl'] * (1 - k) + 10 * k, pole=mixv(a['pole'], out['pole'])), P['arm'][1]]; P['chyz'] = (0, -13 + 9 * k); h = P['head']; s = ease(.30, .40, t) * (1 - ease(.66, .76, t)); P['head'] = (h[0] + 3 * k, h[1], h[2] + 17 * s * np.sin(TAU * 3 * (t - .30))); P['ear'] = (-14 * s, -14 * s); P['jaw'] = -9 + 7 * k; return P

MOVES = [('punt', 4.4, punt, 66, True), ('ferry_stand', 6, ferry_stand, 60, True), ('ferry_ask', 3.6, ferry_ask, 72, False)]
if __name__ == '__main__':
    for tr in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(tr)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    for m in MOVES: clip(*m)
    if '--keep' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath='/tmp/punt.blend')
    for o in list(bpy.data.objects):
        if o is not rig: bpy.data.objects.remove(o)
    rig.animation_data.action = None
    for t in rig.animation_data.nla_tracks: t.mute = False
    for p in rig.pose.bones: p.matrix_basis = p.matrix_basis.Identity(4)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(sys.argv[1]), export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_skins=True, export_def_bones=False, export_rest_position_armature=True)
