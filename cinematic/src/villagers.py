"""The people of a thousand years ago, the hooded ones who walk Newent now, and the player.

    python villagers.py NAME ...  |  all        needs people/work (people/get-data.sh); writes $CINEMA_WORK/people/NAME.glb and grips.json

Bodies, cloth and hair come from people/src, with pictures of four times the area. Faces keep their own movements (blink, open, worry, smile), and
every one of them has the movements below, made for their own arms and legs."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'trailer', 'src')]
import people_hi                                   # the people's tools, painting larger pictures
from souls import *
import crowd, figure, export
from crowd_moves import down, step, make as crowd_moves
from anim import ease, pulse, track, Wob, blink
WORK = os.environ.get('CINEMA_WORK', os.path.join(HERE, '..', 'work')); OUT = f'{WORK}/people'
FACE = ('blink', 'open', 'sad', 'worry', 'smile', 'wide', 'frown'); TAU = 2 * np.pi
WHO = {}
def one_(fn): WHO[fn.__name__] = fn; return fn
def human(name, h, male, age, skin, seed, hair, brow, eye='brown', dirt=.45, weight=.38, muscle=.5, layers=(), mods=None, tone=.9, **k):
    """Lean, weathered, and none too clean."""
    f = Figure(name, h, 1., gender=float(male), age=age, muscle=muscle, weight=weight, cup=.4, firm=.5, morphs=FACE, mods={'cheek/l-cheek-inner': -.35 if age > .3 else 0, **(mods or {})})
    r = np.random.default_rng(seed); grime = nd.gaussian_filter(r.random((1024, 1024)).astype(np.float32), 14); grime = np.clip((grime - grime.mean()) / grime.std() * .5 + .3, 0, 1)
    f.skin(f'skin_{skin}.jpg', 2.7, eye, teeth='#b9a878', lashes=True, brow=brow, brows='eyebrow001' if male else 'eyebrow012', seed=seed, tone=tone, pores=.55, layers=[crowd.SCALP(hair), (grime, '#3a2a1c', dirt), (paint.near((.31, 7.18, 1.3), .30, .9), '#4a3038', .25), *layers], **k); f.pieces[0].dens = 1.9; return f
W_ = lambda c, s=0, kind='wool', dirt=.3, pat=None: fab(kind, c, pat, 1024, seed=s, dirt=dirt, wear=.55)
def tunic(f, tex, y1=.31, arm=4.15, off=.030):
    """Belted wool to just above the knee, sleeves narrow at the wrist."""
    shell(f, 'tunic', torso(.7, 6.2, arm, .7), tex, off, 12, 3., .014, puff=lambda q: .003 * np.sin(q[:, 0] * 9 + q[:, 1] * 2) - .010 * np.clip((X(q) - 2.6) / 1.4, 0, 1)); skirt(f, 'tunic-skirt', tex, .61, y1, .060, 72, 20, off + .004, 9, (6, 3), sim=False)
def leggings(f, c, seed, bands='#8a7a5c'):
    trousers(f, W_(c, seed), -6.9, puff=.010); shell(f, 'bands', lambda q: (q[:, 1] < -3.9) & (q[:, 1] > -7.1), cl('linen', [bands, '#5e5038'], seed, 'stripe', dirt=.35), .016, 4, 7., .008); f.shoes('shoes01', '#3b2a1a')
def girdle(f, c='#3a281a', seed=9, off=.050): belt(f, W_(c, seed, 'leather'), y=1.25, w=.22, off=off, buckle='#7d6a3a')
def gown(f, tex, y1=.05, flare=.12, arm=4.2, folds=10): shell(f, 'gown', torso(.9, 6.2, arm, .62), tex, .020, 12, 3., .012, puff=lambda q: .020 * np.clip((X(q) - 2.4) / 1.6, 0, 1)); skirt(f, 'skirts', tex, .60, y1, flare, 64, 24, .024, folds, (6, 4), sim=False); conceal(f, -6.8, 1.4); f.shoes('shoes01', '#3b2a1a')

@one_
def aldred():
    f = human('aldred', 1.74, 1, .66, 'middleage_caucasian_male', 31, '#4a3523', '#3a281a', muscle=.7, layers=[STUBBLE('#4a3523', .8)]); tunic(f, W_('#6e5b38', 31)); leggings(f, '#4a4234', 32); girdle(f); f.hair('short02', '#4a3523', 1.1); whiskers(f, '#4a3523', .02); beard(f, '#4a3523', 700, .050, 31, .010); return f
@one_
def wulfric():
    f = human('wulfric', 1.80, 1, .84, 'old_caucasian_male', 33, '#a39a8c', '#8a8072', 'blue', weight=.32, mods={'nose/nose-hump': .5}); tunic(f, W_('#4e4a40', 33), .24); leggings(f, '#3c382f', 34); girdle(f); cloak(f, 'cloak', W_('#3d3526', 35, dirt=.4), y1=.16, gap=1.5); f.pieces[-1].cloth = None; f.hair('long01', '#a39a8c', 1.05); whiskers(f, '#a39a8c', .02); beard(f, '#b0a798', 800, .15, 33, .015); return f
@one_
def osric():
    f = human('osric', 1.77, 1, .56, 'young_caucasian_male', 36, '#7d4e2a', '#5e3a20', 'green', muscle=.65); tunic(f, W_('#5a3f2c', 36)); leggings(f, '#55503f', 37); girdle(f); hood(f, 'w-hood', W_('#40522f', 38), 40, 18, 1.08); f.hair('short03', '#7d4e2a', 1.1); whiskers(f, '#7d4e2a', .01); beard(f, '#7d4e2a', 600, .035, 36, .010); return f
@one_
def edith():
    f = human('edith', 1.62, 0, .66, 'middleage_caucasian_female', 41, '#5a3d28', '#4a3020', 'blue'); gown(f, W_('#5c3b30', 41)); apron(f, W_('#b8ab8c', 42, 'linen', .5), y1=.20, flare=.08, off=.060); veil(f, W_('#c9bfa4', 43, 'linen', .35), .34, .96, 'veil'); f.hair('ponytail01', '#5a3d28', 1.0); return f
@one_
def mildred():
    f = human('mildred', 1.66, 0, .5, 'young_caucasian_female', 44, '#8c4f28', '#6a3c20', 'green'); gown(f, W_('#4b5a4c', 44)); girdle(f, off=.040); f.hair('braid01', '#8c4f28', 1.1); shell(f, 'mantle', lambda q: torso(3.4, 6.2, 2.7, .72)(q), W_('#6b5a40', 45), .040, 10, 3., .014, puff=lambda q: .012 * np.clip((4.6 - q[:, 1]), 0, 1)); return f
@one_
def godgifu():
    f = human('godgifu', 1.55, 0, .88, 'old_caucasian_female', 46, '#b9b2a6', '#99907f', 'grey', weight=.45); gown(f, W_('#3f3a36', 46)); veil(f, W_('#8f836a', 47, 'linen', .5), .50, .95, 'veil'); f.hair('short02', '#b9b2a6', 1.0); return f
@one_
def wystan():
    f = human('wystan', 1.30, 1, .19, 'young_caucasian_male', 48, '#a87a42', '#80582c', 'blue', weight=.36, mods=None); tunic(f, W_('#77663f', 48), .30); leggings(f, '#4a4234', 49); girdle(f); f.hair('short04', '#a87a42', 1.15); return f
@one_
def aelfgifu():
    f = human('aelfgifu', 1.22, 0, .19, 'young_caucasian_female', 50, '#b98d4c', '#8a6432', 'blue', weight=.36); gown(f, W_('#7a5a3a', 50), .08, .13); f.hair('braid01', '#b98d4c', 1.15); return f
@one_
def cloaked():
    """No face: a cowl with nothing in it."""
    f = human('cloaked', 1.92, 1, .6, 'middleage_caucasian_male', 60, '#111111', '#111111', weight=.2, dirt=.8, tone=.35); t = W_('#17130f', 60, dirt=.45); robe(f, t, .005, .16, .055, off=.034, folds=13); cloak(f, 'cloak', W_('#100d0b', 61, dirt=.4), y1=.015, gap=1.0, flare=.10); f.pieces[-1].cloth = None; hood(f, 'w-hood', W_('#100d0b', 61, dirt=.4), 56, 26, 1.30); rope(f, c='#57462c')
    dark = flat('#000000', 1.); c = f.at((0, 7.1, .55)); f.add(Prop().lathe([(0, -.125), (.060, -.10), (.092, -.03), (.094, .04), (.070, .10), (0, .125)], dark, 20, at=c, R=np.diag([1., 1., 1.12])).pieces('void', 'head')); conceal(f, 5.9, 9.0); f.hide[:13380] |= np.abs(body.P0[:13380, 0]) > 4.0; f.pieces = [p for p in f.pieces if p.name == 'void' or p.group not in ('head', 'face')]; return f
@one_
def stranger():
    """The player: a long coat, a hood, a face that is never seen."""
    f = human('stranger', 1.78, 1, .55, 'middleage_caucasian_male', 62, '#241c16', '#241c16', tone=.6); trousers(f, W_('#25272b', 62, 'twill')); boots(f, '#1c1613', -4.4); shell(f, 'coat', torso(-1.2, 6.2, 4.25, .6), W_('#23292c', 63, dirt=.2), .034, 10, 3., .014); skirt(f, 'coat-skirt', W_('#23292c', 63, dirt=.2), .60, .20, .09, 64, 24, .036, 7, (6, 4), open_=.35, sim=False); girdle(f, '#2f2119', 64, .052); hood(f, 'w-hood', W_('#1b2022', 65), 48, 22, 1.14); shell(f, 'scarf', lambda q: (q[:, 1] > 5.2) & (q[:, 1] < 6.4) & (X(q) < 1.0), cl('knit', '#5b2622', 66), .030, 8, 5., .016); return f

def moves(f):
    """{name: (seconds, pose)}. All of them loop but `fall`."""
    H = f.h; k = H / 1.7; hip = H * .53; seed = sum(map(ord, f.name)); w = Wob(8., seed); M, _ = crowd_moves(dict(h=H, kind='child' if H < 1.4 else 'man', name=f.name, tags=()))
    hd = lambda sg, at, dir, palm, grip='rest', el=(.5, -.5, -.6): dict(at=np.array(at, float) * [sg * k, k, k], dir=np.array(dir, float) * [sg, 1, 1], palm=np.array(palm, float) * [sg, 1, 1], grip=grip, elbow=np.array(el, float) * [sg, 1, 1])
    fl, fr = stand(H, .115 * k, 0, 12); feet = dict(footL=fl, footR=fr); bl = lambda t, D, n=3: blink(t, [D * (i + .37) / n + .2 * np.sin(seed + i) for i in range(n)]); D = 8.
    sorry = lambda t, D=8., **x: dict(blink=bl(t, D), sad=.55, worry=.8, frown=.2, **x); hang = lambda sg: hd(sg, (.27, .84, .04), (.12, -1, .12), (-1, -.05, .1))
    walk_ = M['walk'][3]; T = M['walk'][0]
    def walk(t): p = walk_(t); p['face'] = sorry(t, T, ) | dict(blink=0.); return p
    def trudge(t): p = walk_(t); p['spine'] = (12 + p['spine'][0], p['spine'][1] * .6, p['spine'][2]); p['head'] = (12, p['head'][1] * .4, 0); p['face'] = sorry(t) | dict(blink=0.); return p
    torch = lambda sg, y=1.34, z=.34, wob=0.: hd(sg, (.27 + wob, y, z), (-.1, .30, 1), (-1, .1, .1), 'fist', (.7, -1, -.1)) # upright shaft in the closed hand
    def bear(t): p = walk_(t); a = np.sin(TAU * 2 * t / T); p['handR'] = torch(-1, 1.36 + .012 * a, .32); p['spine'] = (3, p['spine'][1] * .5, 0); p['head'] = (-3, 0, 0); p['face'] = dict(frown=.8, sad=.2); return p
    def watch(t): q = dict(hips=(.02 * k * np.sin(TAU * t / D), hip - .012 * k, 0), hipr=(0, 3 * np.sin(TAU * t / D), 1.4 * np.sin(TAU * t / D)), spine=(1 + .6 * breathing(w, t), 5 * w('a', t, .1, .3), 0), neck=(-2, 0, 0), head=(-5 + 3 * w('b', t), 8 * w('c', t, .1, .3), 3 * w('d', t))); return dict(**q, handL=hang(1), handR=hang(-1), **feet, face=sorry(t))
    def hold(t): p = watch(t); p['handR'] = torch(-1, 1.40 + .02 * w('e', t), .30, .02 * w('g', t)); p['face'] = dict(blink=bl(t, D), frown=.8, sad=.25); return p
    def dig(t):
        """Breaks the ground with a mattock: up, over, down, drag. The shaft lies along both hands."""
        u = (t / 2.) % 1; up = float(ease(np.clip(u / .42, 0, 1)) * (1 - ease(np.clip((u - .46) / .16, 0, 1)))); dn = float(ease(np.clip((u - .46) / .16, 0, 1)) * (1 - ease(np.clip((u - .70) / .3, 0, 1)))); y, z = 1.02 + .42 * up - .28 * dn, .46 - .02 * up + .08 * dn; b = 14 + 22 * dn - 12 * up
        d = np.array([0, .75 * up - .45 * dn - .15, 1.]); d /= np.linalg.norm(d); s = np.array([.0, 0, 0]); far, near = np.array([0, y, z]) + d * .20, np.array([0, y, z]) - d * .17
        g = lambda sg, at: hd(sg, (sg * at[0], at[1], at[2]), (-.95, .1, .25), tuple(np.cross((1, 0, 0), d) * -1), 'fist', (.9, -.5, -.2))
        return dict(hips=(0, hip - (.05 + .06 * dn) * k, -.05 * dn * k), hipr=(8 + 8 * dn, 0, 0), spine=(b, 0, 0), neck=(4, 0, 0), head=(6 - 6 * up, 0, 0), handL=g(1, far), handR=g(-1, near), footL=dict(at=(.14 * k, 0, .20 * k), yaw=10), footR=dict(at=(-.14 * k, 0, -.16 * k), yaw=-16), face=dict(frown=.7, sad=.4))
    def carry(t):
        p = walk_(t); a = .01 * np.sin(TAU * 2 * t / T)
        for sg, S in ((1, 'L'), (-1, 'R')): p['hand' + S] = hd(sg, (.17, 1.00 + a, .30), (-.55, -.05, .8), (-.3, .9, -.2), 'mug', (.8, -.8, -.3))
        p['spine'] = (-3, p['spine'][1] * .3, 0); p['face'] = dict(sad=.5, worry=.7); return p
    def pick_(t):
        """Down on one knee by the dead corn, a hand turning the earth."""
        a = w('p', t, .2, .5); r = hd(-1, (.10 + .05 * a, .12, .52 + .05 * w('q', t, .2, .5)), (-.1, -.7, .7), (0, -.7, -.7), 'mug', (.6, .1, -.2)); return dict(hips=(0, .36 * k, -.05 * k), hipr=(22, 0, 0), spine=(32 + 2 * w('s', t), 0, 0), neck=(2, 0, 0), head=(6 + 5 * w('h', t, .1, .3), 6 * w('i', t, .1, .3), 0), handL=hd(1, (.15, .54, .30), (-.3, -.2, 1), (0, -1, 0), el=(.25, -.9, -.3)), handR=r, footL=dict(at=(.12 * k, 0, .34 * k), yaw=8), footR=dict(at=(-.12 * k, .08 * k, -.42 * k), pitch=62, yaw=-6, knee=(-.12, -.7, .7)), face=sorry(t))
    KN = lambda sg, z=-.44: dict(at=(sg * .11 * k, .075 * k, z * k), pitch=72, yaw=sg * 4, knee=(sg * .14, -.75, .65))
    def bowed(t, b=1.):
        """Kneeling, bent to the ground."""
        q = w('n', t, .1, .3) * 2; h = lambda sg: hd(sg, (.17, .05 + .42 * (1 - b), .56 - .30 * (1 - b)), (-.1, -.12 - .5 * (1 - b), 1), (0, -1, 0), 'flat', (.9 - .55 * (1 - b), .1 - .7 * (1 - b), -.4 - .3 * (1 - b))); return dict(hips=(0, (.34 + .05 * (1 - b)) * k, (-.16 * b) * k), hipr=(42 * b, 0, 0), spine=(50 * b + q, 0, 0), neck=(6 * b, 0, 0), head=(14 * b, 0, 0), handL=h(1), handR=h(-1), footL=KN(1, -.50), footR=KN(-1, -.50), face=sorry(t))
    def kneel(t):
        """Stands, sinks to both knees, and bows. Four seconds, then still."""
        a, b = float(ease(np.clip((t - .3) / 1.5, 0, 1))), float(ease(np.clip((t - 1.7) / 1.8, 0, 1))); s, m = watch(0.), bowed(0., 0.); z = bowed(0., 1.); m['footL'] = {**m['footL']}; g = lambda p, q, x: _mix(p, q, x)
        return g(g(s, m, a), z, b)
    def cower(t): q = .02 * w('z', t, .8, 2.); p = watch(t); p.update(hips=(0, hip - .13 * k, -.06 * k), hipr=(-4, 10, 0), spine=(14, 14, 0), head=(-8, -8, 6), handL=hd(1, (.16 + q, 1.42, .30), (-.3, 1, .2), (-.2, 0, 1), 'spread', (.8, -.5, .1)), handR=hd(-1, (.12 + q, 1.32, .34), (-.3, 1, .2), (-.2, 0, 1), 'spread', (.8, -.5, .1)), footL=dict(at=(.13 * k, 0, .10 * k), yaw=10), footR=dict(at=(-.13 * k, 0, -.20 * k), yaw=-20), face=dict(wide=.9, open=.55 + .2 * w('o', t, .5, 1.5), worry=1., sad=.5)); return p
    def cry(t): p = hold(t); a = w('y', t, .4, 1.); p.update(spine=(-6 + a, 0, 0), head=(-10 + 2 * a, 0, 0), handR=torch(-1, 1.78 + .05 * a, .22), face=dict(open=.75 + .2 * a, frown=1., sad=.3)); return p
    def offer(t): p = watch(t); q = .012 * w('f', t, .2, .5); p.update(spine=(4, 0, 0), head=(17 + 3 * w('u', t, .1, .2), 0, 0), face=dict(blink=bl(t, D), worry=.7, smile=.15)); [p.update({'hand' + S: hd(sg, (.055, 1.17 + q, .34), (-.45, .15, 1), (-.25, 1, -.1), 'mug', (.7, -1, -.1))}) for sg, S in ((1, 'L'), (-1, 'R'))]; return p
    def glide(t):
        """How the hooded ones walk: slow, level, hands lost in their sleeves."""
        p = walk_(t * T / 1.9); p['hips'] = (0, hip - .03 * k, 0); p['hipr'] = (2, 0, 0); p['spine'] = (5, 0, 0); p['neck'] = (4, 0, 0); p['head'] = (10, 0, 0); p['handL'] = hd(1, (.05, 1.05, .27), (-1, -.05, .15), (0, -.2, -1), el=(1, -.7, .1)); p['handR'] = hd(-1, (.05, 1.02, .30), (-1, -.05, .15), (0, -.2, -1), el=(1, -.7, .1)); p['face'] = {}; return p
    def lantern(t): p = walk_(t); a = np.sin(TAU * t / T); p['handR'] = hd(-1, (.30, 1.18 + .01 * a, .34), (.0, .05, 1), (0, -1, .05), 'fist', (.8, -1, -.2)); p['head'] = (3, 14 * np.sin(TAU * t / T / 1) * .2, 0); p['face'] = {}; return p
    X_ = dict(walk=(T, walk), trudge=(T, trudge), bear=(T, bear), watch=(D, watch), hold=(D, hold), dig=(2., dig), carry=(T, carry), tend=(D, pick_), bowed=(D, bowed), kneel=(4., kneel), cower=(D, cower), cry=(D, cry), offer=(D, offer), chat=(D, lambda t: {**M['chat'][3](t), 'face': dict(blink=bl(t, D), open=.35 * abs(np.sin(t * 7)) * pulse(t, .4, 3.4), worry=.6)}))
    if f.name == 'cloaked': X_ = dict(glide=(1.9, glide), watch=X_['watch'])
    if f.name == 'stranger': X_ = dict(lantern=(T, lantern), walk=X_['walk'], watch=X_['watch'])
    return X_
def _mix(a, b, k):
    o = {}
    for q in {**a, **b}:
        if q.startswith('hand'): o[q] = dict(mix=(a[q], b[q], k))
        elif isinstance(a.get(q), dict) or isinstance(b.get(q), dict): x, y = a.get(q, {}), b.get(q, {}); o[q] = {j: np.asarray(x.get(j, y.get(j, 0)), float) * (1 - k) + np.asarray(y.get(j, x.get(j, 0)), float) * k for j in {**x, **y} if j != 'knee'}; o[q].update({'knee': np.asarray(x.get('knee', (0, .2, 1)), float) * (1 - k) + np.asarray(y.get('knee', (0, .2, 1)), float) * k} if q.startswith('foot') else {})
        else: o[q] = np.asarray(a[q], float) * (1 - k) + np.asarray(b[q], float) * k
    return {q: ({j: float(v) for j, v in x.items()} if q == 'face' else x) for q, x in o.items()}
def one_cloth(f):
    """A skirt is not a pair of trousers: towards the middle it follows both legs alike."""
    L = [i for n, i in IX.items() if n.endswith('.L') and 'leg' in n]; R = [IX[n[:-1] + 'R'] for n in IX if n.endswith('.L') and 'leg' in n]
    for p in f.pieces:
        if not any(k in p.name for k in ('skirt', 'apron', 'gown', 'cloak')): continue
        low = np.clip((f.h * .56 - p.v[:, 1]) / (f.h * .10), 0, 1); k = (.5 * low * (1 - .62 * np.clip(np.abs(p.v[:, 0]) / (.17 * f.h / 1.7), 0, 1) ** 2))[:, None]; a, b = p.W[:, L].copy(), p.W[:, R].copy(); p.W[:, L] = a * (1 - k) + b * k; p.W[:, R] = b * (1 - k) + a * k
def build(name):
    f = WHO[name](); one_cloth(f)
    if not any(p.group == 'hair' for p in f.pieces): f.hair('short04', '#111111')
    M = moves(f); f.finish(__import__('crowd_moves').rest(f), size=2048); people_hi.lighten(f); os.makedirs(OUT, exist_ok=True); print(name, export.write(f, M, f'{OUT}/{name}.glb', step=24), flush=True)
    g = f'{OUT}/grips.json'; J = json.load(open(g)) if os.path.exists(g) else {}; J[name] = dict(height=f.h, speed=crowd_moves(dict(h=f.h, kind='man', name=name, tags=()))[1]['walk'], **{S: dict(at=f.rig.hold(S)[0].tolist(), axes=np.asarray(f.rig.hold(S)[1]).tolist()) for S in 'LR'}); json.dump(J, open(g, 'w'), indent=1)
if __name__ == '__main__':
    for n in (WHO if sys.argv[1:] == ['all'] else sys.argv[1:]): build(n)
