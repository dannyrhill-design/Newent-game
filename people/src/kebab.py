"""The man behind the counter of Newent Kebab House: thirty-five or so, a neat fade and a short, kept beard, in a black T-shirt and an apron."""
from common import *
import gastro
from gastro import lips, lids, cheeks
HAIR = '#17120f'
def shadow(c='#1d1613', a=.9):
    m = np.clip(paint.near((0, 6.33, 1.25), .72, .35, sq=(1, 1.05, 1)) * 1.3 + paint.near((.86, 6.62, .55), .42, .7) + paint.near((0, 6.86, 1.62), .33, .45, sq=(1, 3., 1)), 0, 1) * (1 - paint.near((0, 6.63, 1.6), .2, .5, sq=(.8, 2., 1))); g = paint.noise(m.shape[0], 420, 17, 1); return (np.clip(m * (.8 + .4 * g), 0, 1), c, a)
def armhair(c='#5a3a28', a=.3): p = paint.skin_map(); n = p.shape[0]; g = np.clip((paint.noise(n, 380, 5, 1) - .5) * 6, 0, 1); q = np.abs(p[..., 0]); return ((g * np.clip((q - 2.5) / .4, 0, 1) * np.clip((4.0 - q) / .3, 0, 1)).astype(np.float32), c, a)
def attendant():
    f = Figure('kebab-attendant', 1.78, 1.02, gender=1, age=.6, muscle=.68, weight=.58, morphs=('blink', 'smile', 'open', 'browup', 'frown', 'pucker', 'grin'), mods={'nose/nose-hump': .35, 'nose/nose-scale-depth': .3, 'cheek/l-cheek-bones': .5, 'chin/chin-width': .35, 'head/head-oval': .3, 'eyes/l-eye-scale': .2, 'neck/neck-scale-horiz': .35})
    f.skin('skin_young_caucasian_male.jpg', eye='darkbrown', brow=HAIR, brows='eyebrow008', seed=901, tint='#c98f63', tone=.88, pores=.7, blotch=.12, layers=[shadow(), armhair(), lips('#a8695c', .35), lids('#6b4a3a', .3)])
    f.hair('short02', HAIR, 1.05);
    gastro.top_jeans(f, 'male_casualsuit04', '#1b1c20', '#262a33', kind='jersey')
    f.shoes('shoes06', '#1d1d20')
    apron(f, fab('canvas', '#4c1018', seed=5, wear=.25), 4.0, y1=.36); steel = metal('#d8d8da', .18, 3, dents=0)
    knife = Prop().box((.022, .115, .026), flat('#141416', .5), at=(0, -.01, 0)); knife.box((.003, .30, .034), steel, at=(0, .195, .002)); f.held('R', knife)
    D = 12.; w = Wob(D, 91); H = f.h
    def pose(t):
        br = breathing(w, t, 3.8); cut = pulse(t, .3, 4.2, .6); b = w.beat(t, .7); lean = pulse(t, 5., 11.2, .8); fl, fr = stand(H, .14, .02, 12); s = w('s', t, .1, .3)
        slice_ = dict(at=(-.34, 1.24 + .10 * np.sin(b), .30), dir=(-.35, .15, 1), palm=(.8, -.3, .2), grip='glass', elbow=(-1, -.5, -.1)); low = dict(at=(-.26, 1.02, .30), dir=(-.1, -.35, 1), palm=(.8, -.4, .1), grip='glass', elbow=(-1, -.6, -.2))
        R = track([(0, slice_), (4.3, low, .8), (11.2, slice_, .8)], D, t, True) if t > 4.2 else slice_; L = track([(0, dict(at=(.18, 1.12, .34), dir=(-.5, .2, 1), palm=(-.4, .8, -.2), grip='spread', elbow=(1, -.6, 0))), (4.8, rest_table(1, 1.10, .36, .24), .9), (11., dict(at=(.18, 1.12, .34), dir=(-.5, .2, 1), palm=(-.4, .8, -.2), grip='spread', elbow=(1, -.6, 0)), .8)], D, t, True)
        return dict(hips=(.015 * s, H * .53, 0), hipr=(0, 0, 1.2 * s), spine=(3 + br * .8 + 5 * lean, -10 * cut, -1 * s), neck=(2, 0, 0), head=(-1 + 3 * w('a', t) - 3 * lean, -16 * cut + 10 * w('b', t) * lean, 3 * w('c', t)), look=(0, -6 * cut + 6 * w('d', t)), handR=R, handL=L, footL=fl, footR=fr, face=dict(blink=blink(t, [1.4, 4.6, 7.2, 10.1]), smile=.35 + .35 * lean, browup=.3 * pulse(t, 5.4, 7.4)))
    return f, D, pose, {}
CAST = [attendant]
