"""The lift assistant of the Newent Catacombs (map/src/catacombs/files/characters/lift-assistant.glb): python lift.py
A lift girl of the 1930s who has been down there ever since. Her clip `talk` is made to the recording lift.mp3: start both together and her lips fit."""
import json, pathlib, subprocess
from common import *
from roadhouse import lips, lids, ring
from parts import normals, one, smooth
MAP = pathlib.Path(__file__).resolve().parents[2] / 'map'; SOUND = next(d for d in (MAP / 'src/catacombs/files/sound', MAP / 'public/catacombs/sound') if (d / 'lift.mp3').exists())
SAID = json.loads((SOUND / 'voices.json').read_text())['lift']; WORDS = SAID['words']; END = SAID['length']
AT = lambda w, n=0: [t for t, x in WORDS if x.strip('.,!').lower() == w][n]
# what the lips do: a wide open, e spread, i half spread, o round and open, u round and tight, m shut, f teeth on the lip, s teeth, l tongue (half open)
SHAPES = dict(a=(.62, .15, 0), e=(.34, .55, 0), i=(.26, .45, 0), o=(.48, 0, .55), u=(.20, 0, .9), m=(0, 0, 0), f=(.08, .1, 0), s=(.10, .35, 0), l=(.28, .1, 0))
SPELT = dict(by='mai', going='logis', to='su', newent='suels', below='mlou', you='su', enter='esla', the='le', service='salfis', of='of', forsaken='foselkl', all='ool', hail='eil', his='is', name='leim', will='uil', be='mi', able='eiml', above='amaf', your='so', goal='loul', complete='komlis', corruption='kolamsl', town='saul', him='im', right='uais', place='mleis', throne='floul', **{'return': 'lisals', 'not': 'los', 'and': 'als', 'on': 'ol'})
def loudness():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SOUND / 'lift.mp3'), '-ac', '1', '-ar', '12000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(raw, np.float32); n = 240; x = x[:len(x) // n * n].reshape(-1, n); e = np.sqrt((x ** 2).mean(1)); e = np.convolve(e, [.25, .5, .25], 'same'); return np.arange(len(e)) * .02 + .01, np.clip(e / np.percentile(e, 92), 0, 1.1) ** .6
def mouth():
    """Shapes of the lips, 100 a second: {name: weights}."""
    t = np.arange(0, END + 1, .01); lt, le = loudness(); loud = np.interp(t, lt, le, right=0); K = {k: np.zeros(len(t)) for k in ('open', 'stretch', 'pucker', 'press', 'tuck', 'part')}
    for i, (a, w) in enumerate(WORDS):
        s = SPELT[w.strip('.,!').lower()]; nxt = WORDS[i + 1][0] if i + 1 < len(WORDS) else END; b = min(nxt, a + .13 * len(s) + .06) if w[-1] in '.,!' else nxt; c = np.linspace(a, b, len(s) + 1)
        for j, q in enumerate(s):
            m = (t >= c[j]) & (t < c[j + 1]); q = 'l' if q == 'k' else 's' if q == 'g' else q; o, e, u = SHAPES[q]; K['open'][m], K['stretch'][m], K['pucker'][m] = o, e, u; K['press'][m] = q == 'm'; K['tuck'][m] = .8 * (q == 'f'); K['part'][m] = .45 * (q in 'sfie')
    from scipy.ndimage import gaussian_filter1d as g
    for k in K: K[k] = g(K[k], 3.4) * (loud if k in ('open', 'part') else np.clip(g(loud, 9) * 1.4, 0, 1))
    K['press'] = np.clip(K['press'] * 1.5, 0, 1); return t, K
rg_out = lambda v: (v * [1, 0, 1]) / (np.linalg.norm(v[:, [0, 2]], axis=1, keepdims=True) + 1e-6)
def assistant():
    f = Figure('lift-assistant', 1.68, 1.03, gender=0, age=.5, muscle=.42, weight=.36, cup=.22, firm=.7, prop=.9, morphs=('blink', 'open', 'smile', 'browup', 'frown', 'pucker', 'wide', 'part', 'stretch', 'press', 'tuck', 'worry'), mods={'cheek/l-cheek-bones': .9, 'cheek/l-cheek-inner': -.5, 'eyes/l-eye-scale': .75, 'chin/chin-prominent': .15, 'neck/neck-scale-vert': .5, 'mouth/mouth-scale-horiz': .35})
    f.skin('skin_young_caucasian_female.jpg', eye='ice', brow='#1a1210', brows='eyebrow004', teeth='#efe9dc', seed=301, pores=.35, tone=1.12, blotch=.03, layers=[(np.ones((1024, 1024), np.float32), '#e9dfd8', .20), lids('#5b2a35', .75, .27), lips('#7d0a18', .95), (paint.near((.5, 6.95, 1.25), .27, .8), '#c2566a', .38)])
    red = '#4a0b14'; gold = metal('#c89a3c', .22, 4, dents=.1); braid = fab('cord', ['#d0a040'], None, 256, seed=2)
    # a close tunic buttoned to the throat, a straight skirt, black stockings
    wo = fab('wool', red, None, 1024, seed=4, wear=.25); shell(f, 'stockings', legs(-6.9, 1.2), fab('knit', '#17110f', None, 512, seed=7), .004, 3, 6., .004); skirt(f, 'skirt', fab('wool', '#1f0d11', None, 512, seed=8, wear=.3), 0.495, .30, .035, 72, 20, .012, 4, (5, 3), sim=False)
    tun = shell(f, 'tunic', lambda q: torso(-.55, 6.2, 4.12, .60)(q) | (q[:, 1] > 4.9) & (q[:, 1] < 5.92) & (X(q) < 1.06), wo, .024, 34, 3.2, .012, puff=lambda q: .030 * np.clip((1.5 - q[:, 1]) / 1.6, 0, 1) + .010 * np.exp(-((X(q) - 1.95) / .35) ** 2) * (q[:, 1] > 4))
    _, one_, back = np.unique(np.round(tun.v, 5), axis=0, return_index=True, return_inverse=True); back = back.ravel(); u = tun.v[one_]; k = back[tun.f]; soft = smooth(u, k, 90, .6); keep = np.clip((np.abs(u[:, :1]) - .125 * f.h / 1.7) / .05, 0, 1); soft[:, 1] = u[:, 1]; low = np.clip((f.at((0, 1.6, 1))[1] - u[:, 1:2]) / .06, 0, 1); far = lambda v: np.linalg.norm(v[:, [0, 2]], axis=1, keepdims=True); full = soft + rg_out(soft) * np.maximum(0, far(u) - far(soft)); soft = soft + (full - soft) * low; tun.v = (u + (soft - u) * (1 - keep) * 1. + rg_out(u) * .008 * (1 - keep))[back]; f.shoes('shoes04', '#120c0e') # the cloth spans the hollows
    f.hair('toigo_curled_under_bob', '#2b1410', 1.25, soft=.8); s = f.h / 1.7
    # gloves, and two rows of brass buttons
    shell(f, 'gloves', arms(3.98, 4.75), fab('linen', '#e9e2d2', None, 512, seed=6, wear=.6), .0045, 2, 6., .004); v0, b0 = f.v[:13380], body.P0[:13380]; n0 = normals(f.v, f.tri)
    def on(y, x, off):
        p = f.at((x, y, 1.)); v = tun.v; n = normals(tun.v, tun.f); i = np.where((v[:, 2] > p[2] - .10) & (n[:, 2] > .3))[0]; i = i[np.argsort(((v[i, :2] - p[:2]) ** 2).sum(1))[:5]]; d = rg.nz(n[i].mean(0)); return np.array([p[0], p[1], v[i, 2].mean()]) + d * off * s, d, tun.W[i].mean(0)
    for y in (4.6, 3.9, 3.2, 2.5, 1.8):
        for sg in (1, -1):
            p, d, W = on(y, sg * (.42 + .075 * max(0, y - 1.85)), .004); f.add(Prop().lathe([(.0115, -.004), (.0105, .003), (.006, .0068), (0, .0075)], gold, 16).pieces('button', 'spine01', rg.frame(d, rg.nz(np.cross(d, [0, 1, .1]))) @ np.array([[0, 1, 0], [1, 0, 0], [0, 0, -1.]]), p, s, W=lambda q, W=W: np.repeat(W[None], len(q), 0)))
    # stand-up collar with braid along its edge
    c = np.array(ring(f, 5.70, .011, 40, wide=.09, group='none')); o = rg_out(c - c.mean(0)); f.add(Prop().rod(c, .0032, gold, 8, caps=False).pieces('collar-braid', 'neck01')); m = len(c); rows = [c + o * [.068 * s, 0, .036 * s] - [0, .054 * s, 0], c + o * [.020 * s, 0, .010 * s] - [0, .032 * s, 0], c + [0, .001, 0]]; col_ = np.vstack(rows); fs = [(j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i) for j in range(2) for i in range(m - 1)]; uv = np.array([[i / m * 4, j / 2] for j in range(3) for i in range(m)]); f.add(Piece('collar', col_, fs, fs, uv, one('neck01', len(col_)), wo, 'body', 1.2, two=True))
    # shoulder boards
    for sg, S in ((1, 'L'), (-1, 'R')):
        a, b = f.at((sg * 1.02, 5.32, -.02)), f.at((sg * 1.72, 5.02, -.02)); d = b - a; x = rg.nz(d); y = rg.nz(np.cross([0, 0, 1.], x) * 1.); y = y if y[1] > 0 else -y; R = np.stack([x, np.cross(y, x), y], 1); L = np.linalg.norm(d); o = [[-L / 2, -.022], [L / 2, -.030], [L / 2 + .012, 0], [L / 2, .030], [-L / 2, .022]]; f.add(Prop().plate(o, .007, braid).pieces('board', f'clavicle.{S}', R, (a + b) / 2 + y * .052 * s)); f.add(Prop().lathe([(.009, 0), (.007, .004), (0, .006)], gold, 12).pieces('board-stud', f'clavicle.{S}', np.stack([x, y, np.cross(x, y)], 1), a + d * .12 + y * .057 * s))
    for S in 'LR': # rings of braid on the sleeves
        a, b = f.rig.J(f'lowerarm02.{S}'), f.rig.J(f'wrist.{S}'); d = rg.nz(b - a); x = rg.nz(np.cross(d, [0, 0, 1.])); y = np.cross(d, x); th = np.linspace(0, 2 * np.pi, 25)
        for k in (.55, .68): p = a + (b - a) * k; q = v0[np.abs((v0 - p) @ d) < .01] - p; q = q[np.linalg.norm(q, axis=1) < .08]; r = np.percentile(np.linalg.norm(q - np.outer(q @ d, d), axis=1), 92) + .017 * s; f.add(Prop().rod(p + (np.outer(np.cos(th), x) + np.outer(np.sin(th), y)) * r, .0030, gold, 6, caps=False).pieces('sleeve-braid', f'lowerarm02.{S}'))
    # pillbox hat, worn over one eye, with a broken ring of thorns for a badge: his halo
    wl = fab('wool', red, None, 512, seed=5); T = rg.rot([0, 0, 1], -.20) @ rg.rot([1, 0, 0], .06); o = f.at((0, 8.12, .34)) + [.016 * s, .034 * s, 0]; H_ = Prop().lathe([(.0, -.008), (.076, -.010), (.079, -.004), (.078, .036), (.074, .045), (.060, .049), (0, .050)], wl, 44, tile=(4, 1))
    for y, r in ((.0, .0800), (.010, .0800), (.037, .0785)): a = np.linspace(0, 2 * np.pi, 45); H_.rod(np.stack([np.sin(a) * r, np.full(45, y), np.cos(a) * r], 1), .0026, gold, 6, caps=False)
    a = np.linspace(.7, 5.6, 26) + 1.1; H_.rod(np.stack([np.cos(a) * .0135, .0235 + np.sin(a) * .0135, np.sqrt(np.maximum(0, .0815 ** 2 - (np.cos(a) * .0135) ** 2))], 1), .0021, gold, 6)
    for k in range(9): q = .7 + 1.1 + 4.9 * (k + .5) / 9; H_.rod([[np.cos(q) * r, .0235 + np.sin(q) * r, .0812] for r in (.0135, .0195)], [.0016, .0003], gold, 5)
    f.add(H_.pieces('hat', 'head', T, o, s * 1.12))
    H = f.h; k_ = H / 1.7; D = 12.; w = Wob(D, 31); lt, lips_ = mouth(); hip = H * .53
    feet = dict(footL=dict(at=(.062 * k_, 0, .02), yaw=9), footR=dict(at=(-.062 * k_, 0, -.01), yaw=-9))
    P = lambda sg, at, dir, palm, grip='rest', el=None: dict(at=np.array(at) * [sg * k_, k_, k_], dir=np.array(dir, float) * [sg, 1, 1], palm=np.array(palm, float) * [sg, 1, 1], grip=grip, elbow=np.array(el or (.75, -.55, -.7)) * [sg, 1, 1])
    # hands laid one over the other in front of her
    foldL = P(1, (.030, 1.010, .272), (-.86, -.42, .28), (-.22, -.12, -1), (16, 20, 24, 26, 12)); foldR = P(-1, (.020, .995, .245), (-.86, -.42, .24), (-.22, -.12, -1), (14, 17, 20, 24, 10))
    mix = lambda a, b, k, arc=(0, 0, 0): a if k <= 0 else b if k >= 1 else dict(mix=(a, b, k), arc=arc)
    def base(br, sway=0., **o): return {**dict(hips=(.006 * sway, hip, 0), hipr=(0, 0, .8 * sway), spine=(-1 + br, 0, -.8 * sway), neck=(1, 0, 0), head=(-2, 0, 0), handL=foldL, handR=foldR, face=dict(smile=.62, wide=.18, browup=.12)), **feet, **o}
    def idle(t):
        """Waiting, too still; once in a while her head tips over further than it should, and the smile grows."""
        a = w.beat(t, 6.); tip = pulse(t, 5.2, 9.2, 1.1); return base(.5 * breathing(w, t, 4.), np.sin(a), head=(-2 + 2.5 * tip, 3 * w('a', t, .06, .15) + 3 * tip, 17 * tip), neck=(1, 0, 6 * tip), look=(-2.5 * tip, -3 * tip), face=dict(smile=.62 + .38 * tip, wide=.18 + .4 * tip, browup=.12 + .3 * tip, blink=blink(t, [1.7, 4.6, 10.6])))
    heart = P(1, (.045, 1.235, .215), (-.78, .55, .12), (-.12, -.05, -1), (8, 10, 12, 14, 8), (.9, -.5, -.3)); above = P(-1, (.235, 1.46, .30), (-.05, 1, .10), (-.30, -.05, 1), 'point', (.75, -.8, -.1)); openL = P(1, (.33, 1.07, .33), (.42, .22, .88), (-.18, .95, -.12), (10, 12, 15, 18, 8)); openR = P(-1, (.33, 1.07, .33), (.42, .22, .88), (-.18, .95, -.12), (10, 12, 15, 18, 8)); praiseL = P(1, (.36, 1.56, .22), (.32, .90, .25), (-.35, .30, .9), (6, 8, 10, 12, 6), (.9, -.7, -.1)); praiseR = P(-1, (.36, 1.56, .22), (.32, .90, .25), (-.35, .30, .9), (6, 8, 10, 12, 6), (.9, -.7, -.1)); lead = P(1, (.52, 1.10, .20), (.92, .10, .34), (.10, .93, .30), (7, 9, 11, 14, 8), (.6, -.9, -.4))
    span = lambda t, a, b, r=.5: pulse(t, a, b, r); LONG = END + 1.4
    def talk_(t):
        """Danny's words, with the recording. Heart and a bowed head at his name, a finger for the town above, open hands for the goal, arms raised to the throne."""
        bow_ = span(t, AT('all') - .25, AT('name') + .95, .55); hrt = span(t, AT('forsaken') - .35, AT('name') + 1.05, .6); no = span(t, AT('not') - .35, AT('above') + .75, .5); op = span(t, AT('goal') - .5, AT('town') + .75, .55); pr = span(t, AT('return', 1) - .3, END + .85, .75)
        m = {k: float(np.interp(t, lt, q, right=0)) for k, q in lips_.items()}; sp = min(1, 2 * m['open'] + m['pucker']); n = np.sin(2 * np.pi * t / LONG * 5); still = span(t, 0, LONG, .5); sm = .62 * (1 - .45 * sp) + .25 * pr + .15 * no
        L = mix(mix(mix(foldL, heart, hrt, (0, 0, .05)), openL, op, (.03, 0, .04)), praiseL, pr, (.05, 0, .10)); R = mix(mix(mix(foldR, above, no, (-.04, 0, .08)), openR, op, (-.03, 0, .04)), praiseR, pr, (-.05, 0, .10)); beat = 1.6 * m['open'] * still
        return base(.4 * np.sin(2 * np.pi * t / LONG * 3), n * still, handL=L, handR=R, spine=(-1 + 13 * bow_ - 6 * pr, 2 * n * still, -.8 * n * still), neck=(1 + 8 * bow_ - 4 * pr, 0, 0), head=(-2 + 13 * bow_ + beat - 13 * pr, 6 * no * np.sin((t - AT('not')) * 5.2) + 2 * n * still, 7 * op * (1 - pr) + 2.5 * no), look=(-6 * pr, 0), face={**m, 'open': m['open'] * .95, 'smile': sm, 'wide': .18 + .45 * pr + .2 * no, 'browup': .12 + .4 * pr + .25 * no, 'blink': max(blink(t, [.9, 7.4, 10.9]), float(ease(bow_ * 1.15))) * 1.})
    def bow(t):
        """An arm towards the lift, on her left, and a bow to go with it."""
        k = span(t, .1, 3.9, .8); b = span(t, .75, 3.0, .7); return base(0, 0, handL=mix(foldL, lead, k, (.02, 0, .10)), handR=mix(foldR, P(-1, (.03, 1.035, .250), (-.90, -.10, .2), (-.15, -.1, -1), (14, 17, 20, 24, 10)), k), spine=(-1 + 19 * b, 9 * k, -2 * k), neck=(1 + 5 * b, 0, 0), head=(-2 + 3 * b, 12 * k * (1 - b), 5 * k), look=(-9 * b, 0), hips=(0, hip, -.035 * b), hipr=(9 * b, 0, 0), face=dict(smile=.62 + .34 * k, wide=.18 + .2 * k, browup=.12 + .2 * k, blink=blink(t, [.95, 3.3])))
    f.clips = dict(idle=(D, idle), talk=(LONG, talk_), bow=(4., bow)); return f
if __name__ == '__main__':
    import os, sys, export, figure; os.makedirs(figure.OUT, exist_ok=True); f = assistant(); f.finish(f.clips['idle'][1](0.)); p = f'{figure.OUT}/{f.name}.glb'
    print(export.write(f, f.clips, p, sizes=(2048, 1024, 512), hsizes=(1024, 512), quick=dict(idle=10, talk=24, bow=15), extras=dict(words='talk goes with lift.mp3, from its first moment'))); print({q.name: len(q.f) for q in f.pieces if len(q.f) > 1200})
