"""Madame Vesper, who sits across the table from you at the Circle Club and asks the questions (map/src/puzzles/fortune.js)."""
import json, pathlib
from common import *
from tavern import breathing
from roadhouse import lips, lids, ring
TIMES = json.loads((pathlib.Path(__file__).resolve().parents[2] / 'puzzles/voice/timing.json').read_text()) # when each clap and each laugh is heard, by puzzles/voice/replies.py
BALL = np.array([0, .91, .47]) # the middle of the crystal ball, from the floor under her hips
def teller():
    f = Figure('fortune-teller', 1.66, 1.02, gender=0, age=.8, muscle=.35, weight=.4, cup=.5, firm=.4, prop=.7, morphs=('blink', 'open', 'smile', 'browup', 'frown', 'pucker', 'wide', 'part', 'stretch', 'press', 'tuck', 'worry'), mods={'cheek/l-cheek-bones': 1., 'cheek/l-cheek-inner': -.6, 'nose/nose-hump': .5, 'nose/nose-scale-vert': .3, 'chin/chin-prominent': .4, 'eyes/l-eye-scale': .5, 'eyebrows/eyebrows-angle': .8, 'neck/neck-scale-vert': .4, 'mouth/mouth-scale-horiz': .3})
    f.skin('skin_old_caucasian_female.jpg', teeth='#f3ead6', eye='ice', brow='#4a4550', brows='eyebrow011', seed=211, wrinkle=1.25, tone=1., blotch=.05, layers=[lips('#5c1230', .9), lids('#2c1f4a', .85, .27), (paint.near((.5, 6.95, 1.25), .3, .8), '#a85a6a', .3)])
    f.outfit('female_elegantsuit01', [(None, 'velvet', '#1c1034', None, None)]); f.shoes('shoes04', '#15101c')
    gold = metal('#c9a04a', .25, 4, dents=.1); f.hair('long01', '#a09aa8', .8, soft=.8)
    shawl = fab('velvet', ['#38125c', '#a8762c', '#5c2a80'], 'floral', seed=4, wear=.2); shell(f, 'shawl', lambda q: ((q[:, 1] > 2.6 + .8 * np.clip(q[:, 2], 0, 1.2)) | (X(q) > 1.7) & (q[:, 1] > 0)) & (q[:, 1] < 6.0) & (X(q) < 3.05) & ~((q[:, 2] > .15) & (X(q) < .62 + .16 * (5.6 - q[:, 1]))), shawl, .024, 9, 3., .014, puff=lambda q: .012 + .008 * np.sin(q[:, 0] * 5 + q[:, 1] * 3) + .012 * np.clip((X(q) - 1.6), 0, 1))
    # a band round the brow with a crescent moon, and a star on a chain
    f.add(Prop().rod(ring(f, 7.78, .004), .0042, gold, 8).pieces('band', 'head')); b = f.at((0, 7.85, 1.3)) + [0, .026, .02]; q = np.linspace(2.2, 7.22, 27); k = np.linspace(-1, 1, 27)
    f.add(Prop().rod([b + [.021 * np.cos(a + 1.571), .021 * np.sin(a + 1.571), 0] for a in q - 1.571], .0052 * (1 - k ** 2) ** .6 + .0004, gold, 10).pieces('moon', 'head'))
    f.add(Prop().rod(ring(f, 5.72, .004, 40, wide=.08), .0022, gold, 6).pieces('chain', 'neck01')); br_ = metal('#d6b45c', .22, 6, dents=.2); f.onbone('spine01', Prop().lathe([(0, .011), (.007, .010), (.010, .005), (.018, .005), (.021, .0), (0, -.004)], br_, 28, R=rg.rot([1, 0, 0], 1.35)), f.at((0, 5.0, 1.0)) - f.rig.J('spine01') + [0, .01, .045], name='brooch')
    H = f.h; D = 14.; w = Wob(D, 41)
    def hands(up=0., wide=0., s=0., c=0.):
        """Either side of the ball. s, c: how far round their small circle they are."""
        def h(sg, s, c): return dict(at=BALL + [sg * (.155 + wide + .012 * c), .045 + up + .016 * s, -.035 + .018 * c], dir=(-sg * .5, .28 - .5 * up, .85), palm=(-sg * .85, -.45, .15), grip=(18 + 6 * s, 20 + 7 * c, 24 - 6 * s, 28 - 5 * c, 10), elbow=(sg * .95, -.6, -.2))
        return h(1, s, c), h(-1, c, -s)
    legs_ = dict(footL=dict(at=(.12, 0, .3), yaw=6), footR=dict(at=(-.12, 0, .26), yaw=-6)); base = dict(hips=sit(.46, H), hipr=(4, 0, 0))
    def body_(t, lean=0., **k): L, R = hands(**k); return {**base, **legs_, 'handL': L, 'handR': R}
    def pose(t):
        a = w.beat(t, 3.5); s, c = np.sin(a), np.cos(a); br = breathing(w, t, 4.7); see = track([(0, 0.), (3.5, 1., 1.8), (9.6, 0., 2.)], D, t)
        return {**body_(t, s=s, c=c), 'spine': (11 + br + 3 * (1 - see), 2 * w('a', t, .06, .15), 0), 'neck': (5 - 3 * see, 0, 0), 'head': (9 - 12 * see, 5 * w('b', t, .06, .15), 4 * w('c', t, .06, .15)), 'look': (7 * (1 - see), 3 * w('d', t)), 'face': dict(blink=blink(t, [2.1, 6.2, 10.8]), smile=.22 + .15 * see, browup=.25 * see, wide=.2 * see)}
    def ask(t):
        """Speaking to you, for as long as it takes: goes round without a join. The game moves her lips, and adds to her head, brows and lids."""
        a = 2 * np.pi * t / 7; s, c, s2, s3 = np.sin(a), np.cos(a), np.sin(2 * a + .6), np.sin(3 * a + 1.9)
        L, R = hands(up=.035 + .016 * s2, wide=.035 + .02 * s, s=s3, c=c); return {**base, **legs_, 'handL': L, 'handR': R, 'spine': (13 + 1.5 * s2, 2.5 * s, 1.5 * c), 'neck': (1, 1.5 * s, 0), 'head': (-5 + 1.2 * s3, 3 * s, 2.5 * s2), 'look': (0, -1), 'face': dict(smile=.32, wide=.32, browup=.16)}
    def right(t):
        """Claps her hands over the ball. The game moves her lips to the cheer."""
        C = TIMES['claps']; k = pulse(t, 0., C[-1] + .55, .42); n = min(C, key=lambda c: abs(c - t)); gap = .24; far = min(1., abs(t - n) / gap * 2); apart = .012 + .085 * np.sin(np.pi / 2 * far) ** 1.4; beat = np.exp(-((t - n) / .07) ** 2) * k
        L, R = hands(s=0, c=1 - k); at = lambda sg: dict(at=[sg * (apart - .012), 1.035 + sg * .012 - .010 * beat, .335], dir=(sg * .05, .80, .58), palm=(-sg, -.04 + sg * .10, .09), grip=(1, 1, 2, 3, 0), elbow=(sg * .95, -.75, -.1))
        L, R = [dict(mix=(q, at(sg), k)) for q, sg in ((L, 1), (R, -1))]
        return {**base, **legs_, 'handL': L, 'handR': R, 'spine': (11 - 5 * k + 1.6 * beat, 0, 2.5 * k * np.sin(t * 6.5)), 'neck': (5 - 4 * k, 0, 0), 'head': (4 - 9 * k + 3.5 * beat, 0, 5 * k * np.sin(t * 6.5 - .5)), 'shrugL': 4 * k, 'shrugR': 4 * k, 'face': dict(smile=.22 + .72 * k, browup=.65 * k, blink=max(blink(t, [.2, 2.5]), .28 * k))}
    def wrong(t):
        """Leans in, then throws her head back and cackles, her shoulders shaking with each laugh."""
        H_ = TIMES['laughs']; end = H_[-1][0] + H_[-1][1]; k = pulse(t, 0., end + .5, .4); back = float(ease((t - .12) / .5) * ease((end + .25 - t) / .75)); shake = sum(np.exp(-((t - a - .05) / .055) ** 2) for a, _ in H_); shake = min(1., shake) * k; far = track([(0, 0.), (H_[0][0], 1., .4), (end, .55, 1.4)], 9., t) * back
        L, R = hands(s=0, c=1 - k); claw = lambda sg: dict(at=[sg * (.265 + .012 * shake), 1.09 + .020 * shake, .40], dir=(-sg * .12, .88, .46), palm=(-sg * .55, -.10, .82), grip=(26 + 10 * shake, 28 + 10 * shake, 32 + 10 * shake, 36 + 10 * shake, 12), elbow=(sg * 1., -.7, -.2))
        L, R = [dict(mix=(q, claw(sg), k)) for q, sg in ((L, 1), (R, -1))]
        return {**base, **legs_, 'handL': L, 'handR': R, 'spine': (11 - 13 * far + 2.6 * shake, 2 * k * np.sin(t * 2.1), 0), 'neck': (5 - 11 * far, 0, 0), 'head': (4 - 19 * far - 3.5 * shake, 5 * k * np.sin(t * 2.3), 4 * k * np.sin(t * 1.7 + .6)), 'shrugL': 9 * shake + 3 * k, 'shrugR': 9 * shake + 3 * k, 'look': (9 * far, 0), 'face': dict(smile=.22 + .7 * k, frown=.5 * k, blink=max(blink(t, [.12]), .42 * back), wide=0)}
    f.clips = dict(ask=(7., ask), right=(3., right), wrong=(3.6, wrong)); return f, D, pose, dict(sizes=(1024, 512, 256))
CAST = [teller]
if __name__ == '__main__':
    import os, export, figure; os.makedirs(figure.OUT, exist_ok=True); f, D, pose, o = teller(); f.finish(pose(0.)); p = f'{figure.OUT}/{f.name}.glb'
    print(export.write(f, dict(loop=(D, pose), **f.clips), p, sizes=o['sizes'], hsizes=(1024, 512), extras=dict(spot=f.name, seconds=D), quick=dict(right=30, wrong=30)))
