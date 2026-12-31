"""The wandering souls of the Newent Catacombs: sixteen people from a thousand years of the town, light enough to show many at once.
python3 souls.py list | build NAME | pack     works like crowd.py, whose tools it uses. `pack` puts everybody on ONE skeleton with ONE picture:
OUT/souls.glb, a mesh node for each soul (soul-1, soul-2 ...) and the clips drift, idle and talk."""
from crowd import *
import crowd
from club import collar, flare_skirt, headband, frill, normals, one, cuffs, jabot, beads
S16, HIGH = [], 1.72
vars(SET).update(name='souls', neck=.6, mouth=.975, soft=.8, near=4100, far=300, hair=700, farhair=60, tile=512, cols=4, whole=('w-',), cast=lambda: S16)
crowd.SMILE.clear(); crowd.SMILE.update(sad=.75, inner=.9, open=.32) # everybody is sorry, and has been for a long time
def soul(who, real=1.72):
    """who: said in the README; real: their own height, for the game to scale them to."""
    def deco(make):
        def fn():
            f = make()
            if not any(p.group == 'hair' for p in f.pieces): f.add(Prop().lathe([(0, -.002), (.002, 0), (0, .002)], flat('#222222'), 3, group='hair').pieces('none', 'head', at=f.at((0, 7.3, 0)))) # the tools expect some hair
            return f
        S16.append(fn); fn.__name__ = f'soul_{len(S16)}'; fn.who, fn.real, fn.tops, fn.bottoms, fn.kind = who, real, ['#ffffff'], ['#ffffff'], 'soul'; return fn
    return deco
def someone(male, age, skin, seed, hair='#2a211c', **k):
    k.setdefault('tone', .93); return person(f'soul-{len(S16)}-{seed}', HIGH, male, age, skin, k.pop('brow', '#2a211c'), k.pop('eye', 'ice'), hair=hair, seed=seed, layers=[(paint.near((.31, 7.18, 1.3), .30, .9), '#4a3038', .5), *k.pop('layers', [])], **k)
cl = lambda kind, c, seed=0, pat=None, **k: fab(kind, c, pat, 512, seed=seed, **k); up_ = lambda f, r=1.5: rg.rot([1, 0, 0], r)
def robe(f, tex, y1=.03, flare=.16, wide=.0, neck=.62, arm=4.25, folds=9, y0=.60, off=.022, lo=.9):
    """Long gown with sleeves. wide: how much the sleeves open towards the wrist."""
    shell(f, 'gown', torso(lo, 6.2, arm, neck), tex, off, 12, 3., .012, puff=lambda q: wide * np.clip((X(q) - 2.2) / 2, 0, 1) ** 1.5 + .012 * np.clip((X(q) - 1.9) / .5, 0, 1)); skirt(f, 'skirts', tex, y0, y1, flare, 48, 16, off + .004, folds, (6, 4), sim=False); conceal(f, -7.0, 1.4)
def hat(f, prof, tex, at=(0, 7.95, .12), up=.0, tilt=(0, 0), scale=1., n=22, squash=(1, 1, 1)):
    P = Prop().lathe(prof, tex, n, tile=(4, 1)); f.add(P.pieces('w-hat', 'head', rg.rot([1, 0, 0], tilt[0]) @ rg.rot([0, 0, 1], tilt[1]), np.array(f.at(at)) + [0, up, 0], scale * f.h / 1.7)); 
    for p in f.pieces[-len(P.items):]: c = p.v.mean(0); p.v = c + (p.v - c) * squash
def rope(f, y=1.35, c='#b39a68', off=.036, hang=.34):
    pts = parts.section(f, .585 * f.h, 30, off, .3); c_, d, r = pts; a = np.linspace(0, 2 * np.pi, 31); L = [np.array([np.sin(x) * np.interp(x, np.linspace(0, 2 * np.pi, len(r), endpoint=False), r, period=2 * np.pi), .592 * f.h, c_[2] + np.cos(x) * np.interp(x, np.linspace(0, 2 * np.pi, len(r), endpoint=False), r, period=2 * np.pi)]) for x in a]; t = cl('wool', c, 3); f.add(Prop().rod(L, .0085, t, 5, caps=False).pieces('w-rope', 'hips')); e = L[1]
    for k, x in ((1., .0), (.8, .022)): f.add(Prop().rod([e + [x, 0, .004], e + [x + .004, -hang * k * .5, .024], e + [x + .002, -hang * k, .040]], [.0075, .0075, .010], t, 5).pieces('w-cord', 'hips'))
def closed(f, R=True, L=False): g = (50, 53, 57, 60, 27); f.grips = (g if L else None, g if R else None)
def veil(f, tex, long=.62, front=.95, name='veil', off=.012, wide=1.):
    """Cloth over the head and down the back. front: how far round to the face its edge comes, in radians from straight ahead."""
    o = f.at((0, 7.3, .1)); s = f.h / 1.7; a = np.linspace(front, 2 * np.pi - front, 25); rows = []; W = []
    for t, up, rad, k in ((0, .148, .030, 0), (.1, .140, .070, 0), (.2, .110, .098, 0), (.32, .055, .112, 0), (.45, -.02, .116, .1), (.6, -.10, .118, .5), (.8, -.22, .165, 1), (1., -long, .21 + .1 * long, 1)):
        d = np.stack([np.sin(a) * rad * wide * .92, np.full(25, up), np.cos(a) * rad * 1.12 - .012 - .05 * max(0, t - .55)], 1); rows.append(o + d * s * [1 + off, 1, 1 + off]); w = np.zeros((25, len(IX))); w[:, IX['head']] = 1 - k; w[:, IX['spine01']] = k; W.append(w)
    v = np.vstack(rows); fs = [(j * 25 + i, j * 25 + i + 1, (j + 1) * 25 + i + 1, (j + 1) * 25 + i) for j in range(7) for i in range(24)]; uv = np.array([[i / 6, j / 3] for j in range(8) for i in range(25)]); f.add(Piece('w-' + name, v, fs, fs, uv, np.vstack(W), tex, 'body', 1.2, two=True))
def band(f, tex, lo, hi, off=.012): shell(f, 'wimple', lambda q: (q[:, 1] > lo) & (q[:, 1] < hi) & ~((q[:, 2] > .55) & (X(q) < .74 + .10 * np.clip(7.2 - q[:, 1], -1, .8)) & (q[:, 1] > 6.12) & (q[:, 1] < 7.86)) & (X(q) < 1.4) & (q[:, 1] > np.where(q[:, 2] > 0, lo, lo + .4)), tex, off, 6, 4., .006)
def puttees(f, c): shell(f, 'puttees', lambda q: (q[:, 1] < -3.5) & (q[:, 1] > -7.1), cl('wool', [c, '#6e6243'], 5, 'stripe'), .014, 3, 6., .006)
def coat(f, tex, lo=-3.2, arm=4.25, off=.040, gap=.35, flare=.022, neck=.9): pick = torso(lo, 6.2, arm, neck); shell(f, 'coat', lambda q: pick(q) & ~((q[:, 2] > .1) & (X(q) < gap + .10 * np.clip(q[:, 1] - 2, 0, 9) * .5 + .12 * np.clip(-q[:, 1], 0, 4))) & (X(q) < np.where(q[:, 1] < -1, 2.4, 9)), tex, off, 8, 3., .012, puff=lambda q: flare * np.clip((1.5 - q[:, 1]) / 3, 0, 1.4) + .008 * np.clip((X(q) - 1.9) / .6, 0, 1))
def stick(f, S, pts, r, tex, n=7): f.held(S, Prop().rod(pts, r, tex, n), name='w-stick')

@soul('A monk of Newent Priory, a daughter house of Cormeilles in Normandy, about 1150')
def _():
    f = someone(1, .72, 'middleage_caucasian_male', 1, '#4a3a2c', weight=.55); t = cl('wool', '#54402c', 1, dirt=.2); robe(f, t, .02, .15, .028); rope(f); f.shoes('shoes01', '#3a2a1c'); hood(f, 'w-hood', t, 26, 11, 1.14); return f
@soul('A plague doctor, 1637', 1.8)
def _():
    f = someone(1, .6, 'middleage_caucasian_male', 2); t = cl('leather', '#1d1a1a', 2); robe(f, t, .04, .17, .006, off=.030); boots(f, '#141212', cuff=False); hood(f, 'w-cowl', t, 24, 10, 1.04); shell(f, 'gloves', arms(4.1, 4.7), cl('leather', '#2a211b', 3), .006, 1, 5., .004)
    hat(f, [(0, -.004), (.185, .000), (.187, .006), (.098, .010), (.094, .075), (.080, .088), (0, .092)], t, (0, 8.05, .15), .004); m = cl('leather', '#5d4a34', 4, dirt=.3); c = f.at((0, 6.92, 1.45)); s = f.h / 1.7
    f.add(Prop().rod([c + [0, .022, -.055], c + [0, .020, -.015], c + [0, .010, .030], c + [0, -.012, .095], c + [0, -.050, .165], c + [0, -.075, .190]], np.array([.074, .070, .048, .030, .014, .003]) * s, m, 10).pieces('w-beak', 'head')); gl = flat('#0c0c10', .1)
    for sg in (1, -1): e = f.at((.33, 7.30, 1.45)) * [sg, 1, 1] + [0, .004, .014]; f.add(Prop().lathe([(.026, -.006), (.027, .006), (.020, .010), (.0, .008)], gl, 12, at=e, R=rg.rot([0, 1, 0], sg * .25) @ up_(f)).pieces('w-lens', 'head'))
    stick(f, 'R', [[0, .32, 0], [0, -.62, 0]], [.009, .008], wood('#3a2616', 3)); closed(f); return f
@soul('A nun who hid here when the priories were closed', 1.62)
def _():
    f = someone(0, .74, 'middleage_caucasian_female', 3, weight=.5); t = cl('wool', '#17161b', 3); robe(f, t, .02, .14, .034); w = cl('linen', '#dcd6c8', 4, wear=.3); shell(f, 'bib', lambda q: (q[:, 1] > 4.0) & (q[:, 1] < 6.2) & (X(q) < 1.55) & (q[:, 2] > -.4), w, .032, 10, 3., .006); band(f, w, 5.7, 8.35, .010); veil(f, t, .55, .98); g = metal('#b39a55', .3, 2); c = f.at((0, 3.6, 1.0)) + [0, 0, .055]
    f.add(Prop().box((.010, .060, .006), g, at=c).box((.038, .010, .006), g, at=c + [0, .010, 0]).pieces('w-cross', 'spine02')); rope(f, c='#2a2624', hang=.4); f.shoes('shoes04', '#141214'); return f
@soul('A collier from the Newent pits, 1810')
def _():
    f = someone(1, .6, 'middleage_caucasian_male', 4, '#241c16', muscle=.7, tone=.62, layers=[STUBBLE('#1a1512', .8), (paint.near((.5, 7.0, 1.2), .6, .9), '#1c1917', .55)]); shirt(f, cl('linen', '#8b826f', 4, dirt=.3), arm=3.0); trousers(f, cl('cord', '#4a3f33', 5, dirt=.28)); waistcoat(f, cl('wool', '#3a332c', 6, dirt=.25), buttons=None, v=3.2); boots(f, '#1f1813', -4.6, cuff=False); f.hair('short03', '#241c16', 1.1); cap(f, cl('leather', '#2c221a', 7)); belt(f, cl('leather', '#2a1d14', 8))
    b = metal('#b08a45', .35, 3); f.held('R', Prop().rod([[-.022, .0, 0], [-.024, -.05, 0], [0, -.012, 0], [.024, -.05, 0], [.022, 0, 0]], .003, b, 4).lathe([(0, -.215), (.040, -.213), (.042, -.170), (.030, -.165)], b, 12).lathe([(.028, -.168), (.028, -.085)], flat('#ffd98a', .2), 12).lathe([(.034, -.088), (.036, -.078), (.012, -.050), (0, -.048)], b, 12), name='w-lamp'); closed(f); return f
@soul('A Huguenot glassmaker from the furnaces under May Hill, about 1600')
def _():
    f = someone(1, .84, 'old_caucasian_male', 5, '#a59c90', brow='#8d857a', weight=.55); shirt(f, cl('linen', '#b9ab8c', 5, dirt=.2)); trousers(f, cl('wool', '#4a4238', 6), -4.4, puff=.05); shell(f, 'stockings', legs(-7., -4.2), cl('knit', '#8f8570', 7), .008, 3, 6., .004); apron(f, cl('leather', '#5b3d26', 8, dirt=.22), y1=.27); f.shoes('shoes01', '#33251a'); whiskers(f, '#a59c90', .05); f.hair('short02', '#a59c90', 1.1); hat(f, [(.092, -.03), (.094, .02), (.080, .058), (.04, .074), (0, .076)], cl('wool', '#6a2a22', 9), (0, 7.95, .05))
    stick(f, 'R', [[0, .14, 0], [0, -.70, 0]], .0085, metal('#6b625a', .45, 4)); f.held('R', Prop().lathe([(0, -.80), (.030, -.79), (.046, -.755), (.030, -.715), (.010, -.70)], flat('#9fd0c4', .1), 12), name='w-glass'); closed(f); return f
@soul('A daffodil picker, 1905, when the trains took the flowers to the hospitals of London', 1.58)
def _():
    f = someone(0, .5, 'young_caucasian_female', 6, '#7a5230', brow='#5a3c24'); shell(f, 'blouse', torso(.9, 6.2, 4.1, .6), cl('linen', ['#b8b7a8', '#8d9aa0'], 6, 'stripe'), .018, 8, 3., .01, puff=lambda q: .022 * np.clip((X(q) - 1.9) / .5, 0, 1) * np.clip((3.9 - X(q)) / .8, 0, 1)); skirt(f, 'skirts', cl('wool', '#4a5160', 7), .60, .10, .15, 44, 14, .024, 8, (5, 3), sim=False); conceal(f, -6.4, 1.4); apron(f, cl('linen', '#cfc7b2', 8, dirt=.3), y1=.18, flare=.10, off=.062); f.shoes('shoes04', '#2c211a'); f.hair('long01', '#7a5230', 1.15)
    sc = cl('linen', ['#a63d34', '#e8dcc0'], 9, 'dots'); veil(f, sc, .22, 1.02, 'scarf'); gr, ye = flat('#5c7a3a', .8), flat('#f2c832', .7); P = Prop(); r = np.random.default_rng(6)
    for i in range(9): a, q = r.uniform(0, 6.28), .012 + .035 * r.random(); e = np.array([np.cos(a) * q * 1.5, .16 + .05 * r.random(), np.sin(a) * q * 1.5]); P.rod([[np.cos(a) * .006, -.10, np.sin(a) * .006], e], .0028, gr, 3).lathe([(0, .0), (.026, .004), (.010, .008), (.012, .024), (0, .016)], ye, 6, at=e, R=rg.rot([np.sin(a), 0, -np.cos(a)], -.7))
    f.held('L', P, name='w-flowers'); closed(f, False, True); return f
@soul('An onion seller of the first Onion Fayre, 1298')
def _():
    f = someone(1, .7, 'middleage_caucasian_male', 7, '#6a4a30', weight=.85, layers=[STUBBLE('#5a4230', .6)]); t = cl('wool', '#6b5a35', 7, dirt=.22); shell(f, 'tunic', torso(-1.6, 6.2, 4.1, .7), t, .030, 12, 3., .014, puff=lambda q: .018 * np.clip((1.2 - q[:, 1]) / 2.4, 0, 1)); trousers(f, cl('wool', '#4d3f2e', 8, dirt=.25), -6.7, puff=.012); belt(f, cl('leather', '#3a281a', 9), off=.046); f.shoes('shoes01', '#3a2a1c'); hood(f, 'w-hood', cl('wool', '#7a3d28', 10), 24, 10, 1.1)
    on = dict(col=paint.fabric('satin', '#c98b45', 256)[0], rough=.4); pts = [f.at((sg * x, y, 1.0)) + [0, 0, .07 + (.03 if y < 4 else 0)] for sg in (1, -1) for x, y in ((.95, 5.0), (.85, 4.3), (.75, 3.6), (.6, 2.9), (.35, 2.3))]; pts = pts[:5] + pts[5:][::-1]
    for i, q in enumerate(pts): f.add(Prop().lathe([(0, -.030), (.022, -.024), (.033, -.004), (.024, .018), (.006, .030), (0, .048)], on, 8, at=q).pieces('w-onion', 'spine02'))
    f.add(Prop().rod([f.at((sg * x, y, z)) + [0, up, dz] for sg, x, y, z, up, dz in ((1, .8, 5.0, 1., 0, .055), (1, .78, 5.6, .2, .045, 0), (1, .5, 5.3, -.8, .02, -.04), (-1, .5, 5.3, -.8, .02, -.04), (-1, .78, 5.6, .2, .045, 0), (-1, .8, 5.0, 1., 0, .055))], .010, cl('wool', '#a89058', 3), 5).pieces('w-plait', 'spine01')); return f
@soul('A lady of the 1770s who came to take the waters at the spa', 1.66)
def _():
    f = someone(0, .6, 'middleage_caucasian_female', 8, '#d8d2c8', brow='#8a8078', mods={'cheek/l-cheek-bones': .6}, layers=[(np.ones((1024, 1024), np.float32), '#e8e0da', .3), lips('#a03a46', .8)]); t = cl('satin', ['#7d93a0', '#d9c8a4', '#a86a72'], 8, 'floral'); shell(f, 'bodice', lambda q: torso(1.2, 5.6, 3.1, .5)(q) & ~((q[:, 2] > .2) & (q[:, 1] > 4.75) & (X(q) < 1.2)), t, .014, 8, 3., .008); skirt(f, 'skirts', t, .60, .02, .36, 56, 16, .022, 11, (7, 4), sim=False); p = f.pieces[-1]; k = np.clip((.60 * f.h - p.v[:, 1]) / .2, 0, 1)[:, None]; p.v = p.v * (1 + k * [.38, 0, -.06]); conceal(f, -7.0, 1.4)
    li = cl('linen', '#e6dfd0', 9); cuffs(f, li, .08); f.shoes('shoes04', '#c9b8a0'); f.hair('rehmanpolanski_hair_bun_brown', '#d8d2c8', 1.2); w = dict(col=paint.dye(paint.strands(thin=.9, seed=4, wave=.8), '#ddd8ce', 1.2)[..., :3], rough=.9); hat(f, [(.092, -.03), (.108, .03), (.112, .10), (.098, .19), (.060, .245), (0, .256)], w, (0, 7.9, -.06), tilt=(-.14, 0)); s = f.h / 1.7
    for sg in (1, -1):
        for j, y in enumerate((7.35, 6.95, 6.5)): f.add(Prop().rod([[-.026, 0, 0], [.026, 0, 0]], .019, w, 8).pieces('w-curl', 'head', rg.rot([0, 1, 0], sg * .9), f.at((sg * .92, y, -.05)) + [sg * .014, 0, 0], s))
    headband(f, cl('satin', '#8a2f3c', 3), 5.45, .010, .008); return f
@soul('A private of the Gloucestershire Regiment, 1917')
def _():
    f = someone(1, .5, 'young_caucasian_male', 9, '#4a3626', brow='#4a3626', weight=.4); kh = cl('wool', '#6b6040', 9, dirt=.2); shell(f, 'tunic', torso(-.9, 6.2, 4.2, .62), kh, .026, 9, 3., .012, puff=lambda q: .010 * np.clip((1. - q[:, 1]) / 1.6, 0, 1)); trousers(f, kh, -4.4, puff=.03); puttees(f, '#7d7048'); f.shoes('shoes03', '#2f2219'); w = cl('knit', '#8d8154', 10); belt(f, w, y=1.3, off=.040, buckle='#a08a4a'); f.hair('short04', '#4a3626', 1.1)
    for sg in (1, -1): shell(f, 'webbing', lambda q, sg=sg: (np.abs(q[:, 0] - sg * .78) < .17) & (q[:, 1] > 1.2) & (q[:, 1] < 5.7), w, .034, 2, 5., .004); [f.add(Prop().box((.050, .055, .026), w).pieces('w-pouch', 'spine03', np.eye(3), f.at((sg * x, 1.75, .85)) + [0, 0, .058], f.h / 1.7)) for x in (.45, .95)]
    hat(f, [(.152, -.004), (.150, .002), (.100, .024), (.088, .050), (.050, .072), (0, .080)], dict(col=flat('#5a5638', .8, n=64)['col'], rough=.8), (0, 7.98, .12), .004); return f
@soul('A bride who never reached St Mary\'s, 1888', 1.6)
def _():
    f = someone(0, .46, 'young_caucasian_female2', 10, '#5a3a24', brow='#4a3020', layers=[(np.ones((1024, 1024), np.float32), '#dfe0e2', .25)]); t = cl('satin', '#ded6c4', 10, wear=.1); shell(f, 'bodice', torso(1.1, 6.2, 4.15, .5), t, .013, 7, 3., .008, puff=lambda q: .026 * np.exp(-((X(q) - 2.15) / .45) ** 2)); skirt(f, 'skirts', t, .60, .01, .26, 52, 16, .020, 13, (7, 4), sim=False); p = f.pieces[-1]; k = np.clip((.6 * f.h - p.v[:, 1]) / 1., 0, 1) * (p.v[:, 2] < 0); p.v[:, 2] *= 1 + .55 * k; conceal(f, -7.0, 1.4); f.hair('elvs_reverse_french_braid_bun', '#5a3a24', 1.1); f.shoes('shoes04', '#e0d8c8')
    veil(f, cl('linen', '#e8e4da', 11, wear=.8), .95, .85, wide=1.06); fl = flat('#efe6d8', .8); r = np.array(ring(f, 7.85, .016, 15)); P = Prop(); [P.lathe([(0, -.004), (.017, .006), (0, .012)], fl, 6, at=q) for q in r]; f.add(P.pieces('w-wreath', 'head')); P = Prop(); g = np.random.default_rng(1); [P.lathe([(0, -.006), (.020, .004), (.010, .014), (0, .010)], flat(c, .8), 6, at=[g.normal(0, .022), .055 + g.normal(0, .010), g.normal(0, .022)]) for c in ['#cfc3ae', '#a89a86', '#8d3b40', '#d9cdb8'] * 3]; f.held('R', P, name='w-posy'); closed(f); return f
@soul('A highwayman of the Ledbury road, 1740', 1.78)
def _():
    f = someone(1, .55, 'middleage_caucasian_male', 11, '#231b17', layers=[STUBBLE('#231b17', .5)]); shirt(f, cl('linen', '#cfc6b2', 11)); trousers(f, cl('wool', '#3a332c', 12), -4.0, puff=.02); waistcoat(f, cl('velvet', '#5a1c22', 13), lo=-.3, buttons='#a8884a', v=3.8); coat(f, cl('wool', '#27303c', 14, dirt=.3)); boots(f, '#1d1512', -3.4); f.hair('ponytail01', '#231b17', 1.1); li = cl('linen', '#cfc6b2', 15); jabot(f, li, 5.4, 4.2, 3, .30, .040)
    t = cl('wool', '#1a1718', 16); a = np.linspace(0, 2 * np.pi, 25); r = .135 + .030 * np.cos(3 * a); up = .035 + .045 * (.5 - .5 * np.cos(3 * a)); V = np.vstack([np.stack([np.sin(a) * k, y, np.cos(a) * k], 1) for k, y in ((np.full(25, .001), np.full(25, .088)), (np.full(25, .066), np.full(25, .080)), (np.full(25, .090), np.full(25, .0)), (r, up * .45), (r * .97, up + .012))]); fs = [(j * 25 + i, j * 25 + i + 1, (j + 1) * 25 + i + 1, (j + 1) * 25 + i) for j in range(4) for i in range(24)]; uv = np.array([[i / 6, j / 3] for j in range(5) for i in range(25)]); s = f.h / 1.7; f.add(Piece('w-tricorn', V * s + f.at((0, 7.95, .14)), fs, fs, uv, one('head', len(V)), t, 'body', 1.2, two=True))
    shell(f, 'mask', lambda q: (q[:, 1] > 6.95) & (q[:, 1] < 7.62) & (q[:, 2] > .25) & (np.hypot((X(q) - .33) / .24, (q[:, 1] - 7.27) / .15) > 1), cl('satin', '#0f0e10', 17), .006, 2, 5., .003); return f
@soul('The gravedigger of St Mary\'s, about 1830')
def _():
    f = someone(1, .92, 'old_caucasian_male', 12, '#b8b2a8', brow='#9a938a', weight=.35, mods={'cheek/l-cheek-inner': -.8, 'nose/nose-hump': .7, 'chin/chin-prominent': .6}); shirt(f, cl('linen', '#8d846e', 12, dirt=.3)); trousers(f, cl('cord', '#4a4334', 13, dirt=.3)); coat(f, cl('wool', '#2f2b25', 14, dirt=.3), lo=-2.6); boots(f, '#241a14', -4.8, cuff=False); f.hair('long01', '#b8b2a8', 1.0); shell(f, 'scarf', lambda q: (q[:, 1] > 5.2) & (q[:, 1] < 6.05) & (X(q) < 1.0), cl('knit', '#5a3a30', 15), .028, 6, 5., .016)
    hat(f, [(.150, -.016), (.152, -.010), (.100, .004), (.094, .05), (.085, .098), (.05, .112), (0, .110)], cl('wool', '#2a2622', 16, dirt=.25), (0, 7.95, .12), .002, (.05, .06)); wd = wood('#6b5236', 5); f.held('R', Prop().rod([[0, .30, 0], [0, -.68, 0]], .0125, wd, 7).rod([[-.05, .30, 0], [.05, .30, 0]], .012, wd, 6).plate([[-.075, -.66], [.075, -.66], [.080, -.84], [.0, -.93], [-.080, -.84]], .008, metal('#5b544c', .6, 8)), name='w-spade'); closed(f); return f
@soul('A knight who came home from the crusades and found the door shut', 1.8)
def _():
    f = someone(1, .62, 'middleage_caucasian_male', 13, '#5a4430', muscle=.8, layers=[STUBBLE('#5a4430', .7)]); m = paint.mail('#8d8a84'); shell(f, 'hauberk', torso(-1.8, 6.2, 4.3, .5), m, .018, 6, 6., .008); shell(f, 'chausses', legs(-7.3, 1.), m, .012, 4, 6., .006); band(f, m, 5.3, 8.4, .016); w = cl('linen', '#c4b9a0', 13, dirt=.25); shell(f, 'tabard', lambda q: (q[:, 1] > .9) & (q[:, 1] < 5.65) & (X(q) < 1.42), w, .034, 10, 3., .008); skirt(f, 'tabard-skirt', w, .60, .24, .07, 40, 10, .040, 5, (4, 2), sim=False); f.shoes('shoes01', '#4a4640'); belt(f, cl('leather', '#3a2618', 14), y=1.3, off=.050)
    rd = flat('#7d1f22', .8); c = f.at((0, 3.9, 1.0)) + [0, 0, .078]; f.add(Prop().box((.034, .20, .010), rd, at=c).box((.15, .034, .010), rd, at=c + [0, .030, 0]).pieces('w-cross', 'spine02')); st = metal('#9a968e', .3, 6); hat(f, [(.098, -.028), (.100, -.020), (.098, .03), (.075, .085), (.03, .122), (0, .130)], st, (0, 7.93, .06)); f.add(Prop().box((.014, .085, .008), st).pieces('w-nasal', 'head', np.eye(3), f.at((0, 7.55, 1.55)) + [0, 0, .008], f.h / 1.7))
    g = metal('#a08848', .35, 7); f.held('R', Prop().rod([[0, .085, 0], [0, -.03, 0]], .012, cl('leather', '#3a2618', 3), 6).box((.17, .016, .018), g, at=(0, -.045, 0)).lathe([(0, .080), (.020, .095), (0, .115)], g, 8).plate([[-.021, -.05], [.021, -.05], [.017, -.72], [0, -.80], [-.017, -.72]], .007, st), name='w-sword'); closed(f); return f
@soul('A fool from the Newent mummers', 1.68)
def _():
    f = someone(1, .5, 'young_caucasian_male', 14, '#7a4a28', brow='#6a4226', weight=.4, layers=[(np.ones((1024, 1024), np.float32), '#e6e0d8', .35), lips('#8d2a30', .7), (paint.near((.31, 7.55, 1.3), .12, .5), '#7d1f22', .8)]); A, B, C_ = cl('wool', '#7d1f2a', 14), cl('wool', '#b08a35', 15), cl('wool', '#28453c', 16)
    shell(f, 'left', lambda q: torso(-1.0, 6.2, 4.2, .6)(q) & (q[:, 0] > -.03), A, .020, 6, 3., .01); shell(f, 'right', lambda q: torso(-1.0, 6.2, 4.2, .6)(q) & (q[:, 0] < .03), B, .020, 6, 3., .01); shell(f, 'legl', lambda q: legs(-7.3, .6)(q) & (q[:, 0] > 0), C_, .012, 4, 4., .006); shell(f, 'legr', lambda q: legs(-7.3, .6)(q) & (q[:, 0] < 0), A, .012, 4, 4., .006); f.shoes('shoes01', '#5a3a22'); bell = metal('#c9a548', .25, 8); s = f.h / 1.7
    c = np.array(ring(f, 5.5, .02, 16, wide=.10)); o = c - c.mean(0); o[:, 1] = 0; o /= np.linalg.norm(o, axis=1, keepdims=True); c = np.vstack([c, c[:1]]); o = np.vstack([o, o[:1]]); n = len(c); z = np.where(np.arange(n) % 2 == 0, .115, .045)[:, None]; v = np.vstack([c, c + o * z * .6 + [0, .010, 0], c + o * z * 1.25 - [0, 1, 0] * z * .55]); fs = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(2) for i in range(n - 1)]; f.add(Piece('w-points', v, fs, fs, np.array([[i, j / 2] for j in range(3) for i in range(n)]), one('spine01', len(v)), B, 'body', 1.2, two=True)); [f.add(Prop().lathe([(0, -.010), (.010, 0), (0, .010)], bell, 6, at=v[2 * n + i]).pieces('w-bell', 'spine01')) for i in range(0, n - 1, 2)]
    band(f, A, 5.6, 8.4, .012); o = f.at((0, 8.05, .05))
    for sg, t in ((1, B), (-1, C_)): P = np.array([o + [sg * .02, .0, 0], o + [sg * .075, .065, 0], o + [sg * .150, .075, .005], o + [sg * .205, .020, .010], o + [sg * .215, -.050, .012]]); f.add(Prop().rod(P, np.array([.070, .058, .040, .022, .007]) * s, t, 9).lathe([(0, -.014), (.013, 0), (0, .014)], bell, 7, at=P[-1] - [0, .012, 0]).pieces('w-horn', 'head'))
    return f
@soul('A dancer from the summer of 1926', 1.64)
def _():
    f = someone(0, .48, 'young_african_female', 15, '#17110f', brow='#17110f', tone=1.1, race={'african': 1}, weight=.35, layers=[lips('#7d1226', .9), (paint.near((.31, 7.32, 1.3), .24, .7, sq=(.8, 1.3, 1)), '#3a2a45', .7)]); f.outfit('aethelraed_flapper_dress', [(None, 'satin', ['#3d6a66', '#c9a85a'], 'dots', None)]); f.hair('toigo_blunt_bob_with_bangs', '#17110f', 1.3); headband(f, cl('satin', '#c9a85a', 3), 7.75, .010, .012); beads(f, '#e6e0d2', 5.4, .006, 22); f.shoes('shoes04', '#c9a85a'); fe = dict(col=paint.dye(paint.strands(thin=1., seed=3), '#d8d0c0', 1.1)[..., :3], rough=.9); o = f.at((-.85, 7.85, .55)); f.add(Prop().plate([[-.012, 0], [.012, 0], [.028, .10], [.012, .19], [-.006, .20], [-.024, .10]], .003, fe).pieces('w-feather', 'head', rg.rot([0, 1, 0], -.9) @ rg.rot([1, 0, 0], -.25), o + [-.012, 0, 0], f.h / 1.7)); return f
@soul('The woman they pulled out of the lake', 1.63)
def _():
    f = someone(0, .55, 'young_caucasian_female', 16, '#2c2a22', brow='#2c2a22', weight=.35, layers=[(np.ones((1024, 1024), np.float32), '#a9b5b0', .45), lips('#5a5f70', .8)]); t = cl('linen', '#a7ab98', 16, dirt=.28); robe(f, t, .05, .10, .020, folds=12); p = f.pieces[-1]; f.hair('long01', '#2c2a22', 1.0); locks(f, 'wet', lambda q: scalp(q, 7.9) & (X(q) > .3), paint.dye(paint.strands(thin=1.3, seed=5, wave=.5), '#2a2a22', 1.), 130, .24, .020, (0, -1, .02), .02, .1, 5, 5, morph=False, grav=.9)
    g = flat('#4a5a34', .7); r = np.random.default_rng(16)
    for i in range(7): x, y = r.uniform(-1, 1), r.uniform(3.5, 5.2); a = f.at((x, y, 1.)) + [0, 0, .035]; f.add(Prop().rod([a, a + [r.normal(0, .02), -.09, .012], a + [r.normal(0, .03), -.20, .006]], [.005, .006, .001], g, 3).pieces('w-weed', 'spine01'))
    return f

# --- how they move: nobody touches the ground
def moves(H):
    from anim import Wob, pulse; k = H / 1.7; hip, TAU = H * .53, 2 * np.pi
    def hd(sg, at, dir, palm, grip='rest', el=(.22, -.3, -1)): return dict(at=np.array(at) * [sg * k, k, k], dir=np.array(dir, float) * [sg, 1, 1], palm=np.array(palm, float) * [sg, 1, 1], grip=grip, elbow=np.array(el) * [sg, 1, 1])
    s = lambda x: float(np.sin(TAU * x))
    def drift(t):
        """Moving along: leaning into it, feet trailing behind, arms adrift."""
        u = t / 6; a, b = s(u), s(u + .25); f = {}
        for S, sg, ph in (('L', 1, 0), ('R', -1, .37)): f['foot' + S] = dict(at=(sg * .055 * k, .115 * k + .02 * s(u + ph) * k, (-.235 - .035 * s(2 * u + ph)) * k), pitch=38 + 5 * s(u + ph), yaw=sg * 4, knee=(sg * .08, .1, 1))
        for S, sg, ph in (('L', 1, .1), ('R', -1, .55)): q = s(u + ph); f['hand' + S] = hd(sg, (.265 + .015 * q, .875 + .02 * s(u + ph + .2), .075 + .035 * q), (.10, -1, .10 + .14 * q), (-1, -.05, .1))
        return dict(hips=(.012 * a * k, hip + .022 * b * k, 0), hipr=(11, 3 * a, 1.5 * b), spine=(5 + 1.5 * b, -4 * a, 2 * a), neck=(2, 0, 0), head=(-9 + 2 * s(u + .4), 7 * s(u + .15), 5 * b), **f)
    def hang(u, ph0=0.):
        f = {}
        for S, sg, ph in (('L', 1, 0), ('R', -1, .45)): f['foot' + S] = dict(at=(sg * (.062 + .006 * s(u + ph)) * k, .045 * k + .012 * s(u + ph) * k, (-.045 - .015 * s(u + ph)) * k), pitch=30 + 4 * s(u + ph), yaw=sg * 7, knee=(sg * .1, .2, 1))
        return f
    def idle(t):
        """Hanging in the air, looking at nothing."""
        u = t / 8; a, b = s(u), s(u + .25); f = hang(u)
        for S, sg, ph in (('L', 1, 0), ('R', -1, .3)): q = s(u + ph); f['hand' + S] = hd(sg, (.245 + .012 * q, .86 + .01 * b, .07 + .015 * q), (.10, -1, .20 + .05 * q), (-1, -.05, .1))
        return dict(hips=(0, hip + .014 * b * k, 0), hipr=(1, 2 * a, 1.5 * a), spine=(4 + 1.6 * s(2 * u), 3 * a, -2 * a), neck=(7, 0, 0), head=(9 + 3 * s(u + .1), 12 * s(u + .6), 6 * s(u + .35)), **f)
    def talk(t):
        """Leaning in to tell you something, hands asking to be believed. Goes round without a join."""
        u = t / 6; a, b, c, d = s(u), s(u + .25), s(2 * u + .1), s(3 * u + .4); f = hang(u); wt = {'L': .5 + .5 * s(u + .1), 'R': .5 + .5 * s(u + .62)}
        for S, sg in (('L', 1), ('R', -1)): w = wt[S]; e = w * w * (3 - 2 * w); lo = hd(sg, (.235, .90, .13), (.05, -.9, .45), (-1, -.05, .2)); hi = hd(sg, (.185 + .02 * c, 1.13 + .025 * d, .325), (.12, .42, .9), (-.45, .85, -.15), (12, 16, 20, 24, 10), (.8, -.7, -.4)); f['hand' + S] = dict(mix=(lo, hi, e))
        return dict(hips=(0, hip + .012 * b * k, 0), hipr=(4, 2 * a, a), spine=(7 + 2 * c, 5 * a, 2 * b), neck=(3, 0, 0), head=(-6 + 3.5 * d + 2 * c, 5 * b, 5 * a), **f)
    return dict(drift=(6., drift), idle=(8., idle), talk=(6., talk))
def pack():
    P = [pickle.load(open(f'{OUT}/souls/{NAME(q)}.pkl', 'rb')) for q in S16]; n = len(P); g = export.Glb(); J = g.j; J['asset']['generator'] = 'Newent people/src/souls.py'; T, c = 512, 4; r = -(-n // c); TW, TH = c * T, r * T + -(-n // (2 * c)) * T // 2; C = np.zeros((TH, TW, 4), np.uint8); C[..., 3] = 255
    bones = [IX[b] for b in RB]; heads = np.array([p['rig'].head[bones] for p in P]); ref = min(range(n), key=lambda i: np.abs(heads[i] - np.median(heads, 0)).sum()); rig = P[ref]['rig']; REF = rig.head[bones]; print('skeleton of', P[ref]['name'], 'furthest joint', np.abs(heads - REF).max((1, 2)).round(3))
    J['nodes'] += [dict(name=b.replace('.', '_'), translation=[round(float(x), 5) for x in REF[i] - (REF[RP[i]] if RP[i] >= 0 else 0)]) for i, b in enumerate(RB)]
    for i, p in enumerate(RP):
        if p >= 0: J['nodes'][p].setdefault('children', []).append(i)
    ib = np.zeros((len(RB), 4, 4), np.float32); ib[:] = np.eye(4); ib[:, 3, :3] = -REF; J['skins'].append(dict(joints=list(range(len(RB))), skeleton=0, inverseBindMatrices=g.acc(ib.reshape(-1, 16), 'MAT4'))); kids = [0]
    for i, p in enumerate(P):
        x, y, hx, hy = i % c * T, i // c * T, i % (2 * c) * T // 2, r * T + i // (2 * c) * T // 2; C[y:y + T, x:x + T, :3] = export.shrink(p['col'], T); C[hy:hy + T // 2, hx:hx + T // 2] = export.shrink(p['hair'], T // 2); d, ns = p['lods'][0]; uv = d['uv'].copy(); uv[:ns] = (uv[:ns] * T + [x, y]) / [TW, TH]; uv[ns:] = (uv[ns:] * T / 2 + [hx, hy]) / [TW, TH]
        v = d['v'] + d['W'] @ (REF - heads[i]); ji, jw = export.weights4(d['W']) # everybody's joints are moved to the shared ones, and take their flesh and clothes along
        J['meshes'].append(dict(name=p['name'], primitives=[dict(attributes=dict(POSITION=g.acc(v.astype(np.float32), 'VEC3', target=34962, mm=True), NORMAL=g.acc(np.clip(np.round(d['n'] * 127), -127, 127).astype(np.int8), 'VEC3', True, 34962, stride=4), TEXCOORD_0=g.acc(np.clip(np.round(uv * 65535), 0, 65535).astype(np.uint16), 'VEC2', True, 34962), JOINTS_0=g.acc(ji, 'VEC4', target=34962), WEIGHTS_0=g.acc(jw, 'VEC4', True, 34962)), indices=g.acc(d['f'].astype(np.uint16).reshape(-1, 1), 'SCALAR', target=34963), material=0)]))
        J['nodes'].append(dict(name=p['name'], mesh=i, skin=0, extras=dict(who=S16[i].who, scale=round(S16[i].real / HIGH, 3)))); kids.append(len(J['nodes']) - 1); print(p['name'], len(d['f']), 'triangles;', S16[i].who)
    J['materials'].append(dict(name='souls', alphaMode='MASK', alphaCutoff=.4, doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.9, baseColorTexture=dict(index=g.tex(C, 78, 'souls')))))
    for name, (dur, fn) in moves(HIGH).items():
        fps = 12; m = int(dur * fps); t = np.arange(m + 1) / fps; Q = np.zeros((m + 1, len(RB), 4)); X0 = np.zeros((m + 1, 3)); rig.tw = {}
        for lap in range(2):
            for k in range(m + 1): R, H = rig.solve(fn(t[k] % dur)); X0[k] = H[0]; Q[k] = [rg.quat(R[b] if RP[i] < 0 else R[bones[RP[i]]].T @ R[b]) for i, b in enumerate(bones)]
        for k in range(1, m + 1): Q[k][(Q[k] * Q[k - 1]).sum(1) < 0] *= -1
        ta = g.acc(t.astype(np.float32).reshape(-1, 1), 'SCALAR', mm=True); a = dict(name=name, samplers=[], channels=[])
        def ch(node, path, data, norm): a['samplers'].append(dict(input=ta, output=g.acc(data, 'VEC3' if path == 'translation' else 'VEC4', norm), interpolation='LINEAR')); a['channels'].append(dict(sampler=len(a['samplers']) - 1, target=dict(node=node, path=path)))
        ch(0, 'translation', X0.astype(np.float32), False); [ch(i, 'rotation', np.round(Q[:, i] * 32767).astype(np.int16), True) for i in range(len(RB))]; J['animations'].append(a)
    J['nodes'].append(dict(name='souls', children=kids)); J['scenes'][0]['nodes'] = [len(J['nodes']) - 1]; g.save(f'{OUT}/souls.glb'); print('souls.glb', os.path.getsize(f'{OUT}/souls.glb') // 1024, 'KB')
if __name__ == '__main__': build(sys.argv[2]) if sys.argv[1] == 'build' else pack() if sys.argv[1] == 'pack' else print('\n'.join(NAME(q) for q in S16))
