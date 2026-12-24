"""Shorthand shared by the three pubs."""
import numpy as np
import paint, parts, body, rig as rg
from figure import Figure
from parts import Prop, flat, wood, metal, Piece
def _put(fn): return lambda fig, *a, **k: fig.add(fn(fig, *a, **k))
shell, skirt, cloak, hood, locks, braid = [_put(getattr(parts, n)) for n in ('shell', 'skirt', 'cloak', 'hood', 'locks', 'braid')]
from anim import *
def fab(kind, c, pat=None, n=1024, seed=0, wear=.35, dirt=0., metal=0.): a, b, r = paint.fabric(kind, c, n, pat, wear, seed, dirt); return dict(col=a, nrm=b, rough=r, metal=metal)
X = lambda q: np.abs(q[:, 0])
def torso(lo=-.5, hi=6.2, arm=1.75, neck=.74):
    """Faces of the trunk between two heights of the base mesh; arm: how far out over the shoulder."""
    return lambda q: (q[:, 1] > lo) & (q[:, 1] < hi) & (X(q) < np.where(q[:, 1] < 2.2, max(arm, 2.1), arm)) & ~((q[:, 1] > 5.5) & (q[:, 2] > .55) & (X(q) < .9)) & ~((q[:, 1] > 5.0) & (np.hypot(q[:, 0], q[:, 2] - .15) < neck + .35 * np.clip((5.5 - q[:, 1]) * 2 * (q[:, 2] > .3), 0, .5)))
legs = lambda lo=-7.6, hi=1.1: (lambda q: (q[:, 1] < hi) & (q[:, 1] > lo) & (X(q) < np.where(q[:, 1] < -2, 4, 2.2)))
feet = lambda hi=-5.2: (lambda q: q[:, 1] < hi)
arms = lambda a, b: (lambda q: (X(q) > a) & (X(q) < b) & (q[:, 1] > 0))
def scalp(q, front=7.95, back=6.55):
    """Where hair grows: hairline across the forehead, in front of the ear, round to the nape."""
    a = np.arctan2(X(q), q[:, 2] - .25); line = np.interp(a, [0, .45, .8, 1.15, 1.45, 1.75, 2.3, 3.15], [front, front - .02, front - .12, front - .5, 7.12, 7.35, 6.85, back]); return (q[:, 1] > line) & (q[:, 1] > 6.3)
chin = lambda up=6.62, side=6.95: (lambda q: (q[:, 1] > 5.85) & (q[:, 1] < up + (side - up) * np.clip((1.25 - q[:, 2]) / .5, 0, 1)) & (q[:, 2] > .42) & ~((X(q) < .3) & (q[:, 1] > 6.5) & (q[:, 1] < 6.78)) & (X(q) > -1))
tash = lambda q: (q[:, 1] > 6.76) & (q[:, 1] < 6.87) & (q[:, 2] > 1.3) & (X(q) < .36)
def tankard(c='#8d877c', h=.13, r=.043, lidded=False, wooden=False, ale=True):
    """Handle toward the palm; held round the body of the pot."""
    t = wood('#7a5230', 4) if wooden else metal(c, .4, 2, dents=.5); m = metal('#5a5148', .5, 5); p = Prop(); p.lathe([(0, -h / 2), (r * 1.08, -h / 2), (r * 1.12, -h / 2 + .006), (r * 1.02, -h / 2 + .02), (r, 0), (r * .96, h / 2 - .008), (r * 1.02, h / 2), (r * .9, h / 2), (r * .88, h / 2 - .02)], t, 30)
    if wooden: [p.lathe([(r * 1.06, y), (r * 1.09, y + .004), (r * 1.06, y + .012)], m, 30) for y in (-h * .36, h * .26)]
    a = np.linspace(-1.3, 1.3, 11); p.rod([[r * .92 + np.cos(q) * .032, np.sin(q) * h * .34, 0] for q in a], .0065, t, 8)
    if ale: p.lathe([(0, h / 2 - .012), (r * .9, h / 2 - .014)], flat('#e8dcb8', .9), 24)
    return p
def hand(at, dir, up, grip='mug', elbow=None, frame='world', grab=True):
    d = dict(at=at, dir=dir, up=up, grip=grip, grab=grab)
    if elbow is not None: d['elbow'] = elbow
    if frame != 'world': d['in'] = frame
    return d
def rest_table(sg, y=.75, z=.42, x=.2, turn=.45, grip='rest', lift=.0): return dict(at=(sg * x, y + .035 + lift, z), dir=(-sg * turn, -.08, 1), palm=(0, -1, 0), grip=grip, elbow=(sg * .9, -.55, -.2))
def rest_lap(sg, y=.62, z=.3, x=.13, grip='rest'): return dict(at=(sg * x, y, z), dir=(-sg * .25, -.25, 1), palm=(0, -1, -.1), grip=grip, elbow=(sg * .8, -.6, -.4))
def sit(seat, h, lean=0., z=0.): return (0, seat + .105 * h / 1.7, z)

def boots(f, color='#33241a', top=-3.6, off=.022, dirt=.5, cuff=True):
    f.shoes('shoes03', color); t = fab('leather', color, seed=4, dirt=dirt); shell(f, 'boot', lambda q: (q[:, 1] < top) & (q[:, 1] > -7.35), t, off, 10, 4., .012)
    conceal(f, -7.2, top - .3)
    if cuff: shell(f, 'cuff', lambda q: (q[:, 1] < top + .1) & (q[:, 1] > top - .95), t, off + .009, 6, 4., .016)
def conceal(f, lo, hi, x=2.2): f.hide |= (body.P0[:, 1] > lo) & (body.P0[:, 1] < hi) & (np.abs(body.P0[:, 0]) < np.where(body.P0[:, 1] < -2, 4, x))
def trousers(f, tex, lo=-6.8, hi=1.35, off=.02, puff=.026, front=1.): conceal(f, lo + .35, hi - .3); return shell(f, 'breeches', legs(lo, hi), tex, off, 9, 4., .012, puff=lambda q: puff * (1 - (1 - front) * np.clip(q[:, 2] / .5 + .5, 0, 1)) * np.clip(1.15 - np.abs(q[:, 1] + 1.8) / 3.2, 0, 1) * (1 + .3 * np.sin(q[:, 1] * 4.2 + q[:, 0] * 2.5 + q[:, 2] * 3)))
def shirt(f, tex, lo=.6, arm=4.35, off=.014, puff=.016, neck=.74, tile=3.):
    """Loose, with full sleeves gathered at the wrist."""
    return shell(f, 'shirt', torso(lo, 6.2, arm, neck), tex, off, 7, tile, .01, puff=lambda q: puff * np.clip((X(q) - 1.9) / .8, 0, 1) * np.clip((arm - X(q)) / .5, 0, 1) * (1 + .4 * np.sin(q[:, 1] * 5 + q[:, 2] * 4)) + .004 * np.sin(q[:, 1] * 3.3 + q[:, 0] * 4))
def waistcoat(f, tex, lo=.3, off=.028, v=2.6, arm=1.5, buttons='#8a6a2c', wide=.42):
    """Open in a V at the front down to height v."""
    pick = torso(lo, 6.2, arm, .84); shell(f, 'waistcoat', lambda q: pick(q) & ~((q[:, 2] > .2) & (X(q) < wide * (q[:, 1] - v) / 1.6 + .02) & (q[:, 1] > v)), tex, off, 5, 3., .012)
    if buttons:
        m = metal(buttons, .3, 3); p = Prop().lathe([(0, .004), (.007, .003), (.009, 0)], m, 12, R=rg.rot([1, 0, 0], 1.5))
        for y in np.linspace(lo + .5, v - .15, 5):
            i = np.where((X(body.P0[:13380]) < .3) & (body.P0[:13380, 2] > .3))[0]; j = i[np.argmin(np.abs(body.P0[i, 1] - y) + X(body.P0[i]) * .5)]; pt = f.v[j] * [0, 1, 1] + [0, 0, (off + .008)]; f.add(p.pieces('button', 'spine03', np.eye(3), pt, f.h / 1.7, W=lambda q, j=j: np.repeat(f.W[j:j + 1], len(q), 0)))
def belt(f, tex, y=1.05, w=.32, off=.034, buckle='#8d7a4a'):
    shell(f, 'belt', lambda q: (q[:, 1] > y - w) & (q[:, 1] < y + w) & (X(q) < 2), tex, off, 3, 5., .01); i = np.where((X(body.P0[:13380]) < .12) & (body.P0[:13380, 2] > .3))[0]; j = i[np.argmin(np.abs(body.P0[i, 1] - y))]; pt = f.v[j] * [0, 1, 1] + [0, 0, off + .008]; m = metal(buckle, .35, 6, dents=.6); a = .026; s = f.h / 1.7
    f.add(Prop().rod([[-a, -a * .8, 0], [a, -a * .8, 0], [a, a * .8, 0], [-a, a * .8, 0], [-a, -a * .8, 0]], .0045, m, 8).rod([[-a, 0, .002], [a, 0, .004]], .003, m, 6).pieces('buckle', 'hips', np.eye(3), pt, s, W=lambda q: np.repeat(f.W[j:j + 1], len(q), 0)))
def beard(f, color, n=420, length=.12, seed=1, width=.016, curl=0., full=True, tashlen=.05, thin=1.5, up=6.62, side=7.0, wave=.3, lift=.1, long_=None):
    sh = paint.dye(paint.strands(thin=thin, seed=seed, wave=wave), color, 1.15); L = long_ or (lambda p: length * np.clip(1.15 - (p[1] - 5.95) * .75, .3, 1.1))
    if full: locks(f, 'beard', chin(up, side), sh, n, L, width, lambda p: (p[0] * .15, -1, .28), lift, curl, 5, seed, group='face', grav=.8, density=lambda c: 1 + 1.5 * (c[:, 2] > .9))
    if tashlen: locks(f, 'tash', tash, sh, 90, tashlen, width * .8, lambda p: (np.sign(p[0]) * 1.1, -.75, .2), .25, curl, 4, seed + 1, group='face', grav=.3)
def curls(f, color, n=420, length=.075, seed=2, width=.017, pick=scalp, thin=1.7, flow=None, lift=.15, grav=.9, tip=None, coil=(.011, 1.6), segs=9, group='hair'):
    """Corkscrews that hang."""
    sh = paint.dye(paint.strands(thin=thin, seed=seed, wave=.5), color, 1.2, tip); locks(f, 'curls', pick, sh, n, length, width, flow or (lambda p: (p[0] * .5, -.7, (p[2] - .2) * .5)), lift, 0, segs, seed, group=group, grav=grav, morph=group == 'face', coil=coil)
def footfur(f, color): sh = paint.dye(paint.strands(thin=1.5, seed=8, wave=.6), color, 2.1); locks(f, 'footfur', lambda q: (q[:, 1] < -7.2) & (q[:, 1] > -7.95) & (q[:, 2] > .1), sh, 520, .042, .009, (0, -.5, 1), .12, 0, 3, 8, group='hair', morph=False, density=lambda c: np.clip((c[:, 1] + 7.95) / .4, .1, 1))
def legs_down(H, seat, x=.12, z=.2, swing=(0, 0), low=None):
    """Feet that don't reach the floor hang and swing."""
    k = H / 1.7; y = max(0, seat - .43 * k) if low is None else low; return dict(at=(x, y + .02 * abs(swing[0]), z + swing[0] * .06), pitch=18 - 12 * swing[0]), dict(at=(-x, y + .02 * abs(swing[1]), z + swing[1] * .06), pitch=18 - 12 * swing[1])
def stand(H, x=.12, z=0., yaw=10): return dict(at=(x, 0, z), yaw=yaw), dict(at=(-x, 0, z), yaw=-yaw)
def breathing(w, t, every=4.): return np.sin(w.beat(t, every))
def box(*bs): return lambda u, v: np.any([(u > a) & (u < c) & (v > b) & (v < d) for a, b, c, d in bs], 0)
# the parts of MakeHuman's garment pictures: where the shirt, tie and trousers of each one are
DB = dict(shirt=box((.43, .06, .77, .2)), tie=box((.48, .18, .56, .31)), button=box((.8, .04, .97, .19)))
DJ = dict(jacket=box((0, 0, .16, .4), (.32, 0, .67, .4), (.38, .67, .67, 1)), black=box((.16, .02, .31, .46), (.02, .43, .42, 1), (.64, .88, .82, 1), (.2, .38, .32, .45)), shirt=box((.38, .39, .67, .67)))
BT = dict(shirt=box((.74, 0, 1, .22)), tie=box((.8, .23, .96, .44)))
JEANS = lambda u, v: v > .41
def suit(f, id, c, kind='wool', pat=None, shirt='#d9d4c8', tie='#5a1418', tiepat=None, tiekind='satin'):
    """A tailored suit in a new cloth, with its shirt and tie."""
    if 'dinner' in id: return f.outfit(id, [(None, 'wool', '#16161a', None, None), (DJ['jacket'], kind, c, pat, None), (DJ['shirt'], 'linen', shirt, None, None), (DJ['black'], 'satin', tie, None, None)])
    k = BT if 'bowtie' in id else DB; r = [(None, kind, c, pat, None), (k['shirt'], 'linen', shirt, None, None), (k['tie'], tiekind, tie, tiepat, True)]; return f.outfit(id, r)
def glass(alpha=.22, c='#e8f0f0', rough=.04): return dict(col=flat(c)['col'], alpha=alpha, rough=rough)
def liquid(c, alpha=.8): return dict(col=flat(c)['col'], alpha=alpha, rough=.1)
def tumbler(h=.115, r=.034, fill=None, level=.7, a=.85):
    p = Prop().lathe([(0, -h / 2), (r * .85, -h / 2), (r, h / 2), (r * .94, h / 2), (r * .8, -h / 2 + .008), (0, -h / 2 + .008)], glass(), 24, group='glass')
    if fill: y = -h / 2 + .009; p.lathe([(0, y), (r * .79, y), (r * (.79 + .14 * level), y + (h - .012) * level), (0, y + (h - .012) * level)], liquid(fill, a) if a < 1 else flat(fill, .4), 24, group='glass' if a < 1 else 'body')
    return p
def guitar(c1, c2, scale=1.):
    """An electric guitar with a hollow body. Origin in the middle of the body, neck up +Y, strings toward +Z."""
    q = np.linspace(0, 6.2832, 56, endpoint=False); y = -np.cos(q); w = .5 + .5 * np.cos((y + .62) * 3.0); r = .118 + .062 * (y < -.0) * (1 - (np.abs(y + .5) / .5).clip(0, 1) ** 2) + .02 * (y > .45); o = np.stack([np.sin(q) * (r + .01) * np.interp(y, [-1, -.5, .05, .55, 1], [1.05, 1.12, .84, 1.05, .95]), y * .225], 1); n = 512; g = np.mgrid[0:n, 0:n] / (n - 1.) * 2 - 1; d = np.clip(np.hypot(g[1], g[0]), 0, 1)[..., None]
    fl = paint.noise(n, 40, 4, 3, (1, .15))[..., None]; col = paint.col(c1) * (1 - d ** 2) * (.8 + .4 * fl) + paint.col(c2) * d ** 2; top = dict(col=(np.clip(col, 0, 1) * 255).astype(np.uint8), rough=.18, metal=0.); dk = wood('#1c100a', 6, .3); cr = metal('#cfcbc2', .18, 5, dents=0); ivory = flat('#d9ceb0', .35); s = scale; p = Prop().plate(o, .05, top, bulge=.006)
    p.box((.046, .40, .02), wood('#5a2c16', 3, .3), at=(0, .37, .018)).box((.044, .40, .006), dk, at=(0, .37, .031)).box((.066, .15, .014), dk, at=(0, .64, .012), R=rg.rot([1, 0, 0], -.2)); [p.box((.07, .024, .012), cr, at=(0, y_, .036)) for y_ in (.1, -.02)]; p.box((.075, .014, .016), cr, at=(0, -.1, .036)).box((.05, .1, .005), cr, at=(0, -.17, .036)).box((.034, .11, .003), ivory, at=(.07, .0, .043))
    [p.rod([[x, -.1, .046], [x * .85, .57, .037]], .0009, cr, 4, caps=False) for x in np.linspace(-.02, .02, 6)]; [p.box((.042, .0025, .003), cr, at=(0, .19 + .36 * (1 - 2 ** (-i / 9)) * 1.6, .035)) for i in range(1, 13)]; [p.lathe([(0, .012), (.011, .01), (.013, 0)], ivory, 14, at=a, R=rg.rot([1, 0, 0], 1.57)) for a in ((.09, -.13, .032), (.1, -.08, .032))]
    [p.rod([[sg * .03, .59 + i * .04, .01], [sg * .052, .59 + i * .04, .01]], [.004, .007], cr, 6) for sg in (1, -1) for i in range(3)]; p.rod([[-.06, .16, .04], [-.075, .02, .062], [-.05, -.09, .05]], .0035, cr, 6); return p
def ring(f, y, off, n=40, bone=None, group='hair', depth=.012, z=None, wide=.16):
    """Points round the head or neck at base height y, just outside whatever is there."""
    v = np.vstack([f.v[:13380]] + [p.v for p in f.pieces if p.group == group]); c = f.at((0, y, 1.2)); z = (f.at((0, y, 0))[2] + .02) if z is None else z; v = v[np.abs(v[:, 1] - c[1]) < depth]; v = v[np.abs(v[:, 0]) < wide * f.h / 1.7 * f.grow.max()]; a = np.linspace(0, 2 * np.pi, n, endpoint=False); d = np.stack([np.sin(a), np.cos(a)], 1); q = v[:, [0, 2]] - [0, z]; rr, qa = np.hypot(q[:, 0], q[:, 1]), np.arctan2(q[:, 0], q[:, 1]); R = np.array([(lambda m: rr[m].max() if m.any() else np.nan)(np.cos(qa - x) > .985) for x in a]); R = np.interp(a, a[~np.isnan(R)], R[~np.isnan(R)], period=2 * np.pi); R = np.convolve(np.r_[R[-2:], R, R[:2]], [.1, .2, .4, .2, .1], 'valid') + off; x = d * R[:, None]; return [[p[0], c[1], z + p[1]] for p in np.vstack([x, x[:1]])]
def ontable(f, prop, seat, at, name='table', R=np.eye(3)):
    """Something that stays put on the table in front of a seated person whose hips don't move."""
    return f.add(prop.pieces(name, 'hips', R, f.rig.J('hips') + np.asarray(at, float) - np.array(sit(seat, f.h))))
def apron(f, tex, top=4.1, y0=.585, y1=.33, flare=.04, off=.03, straps=None):
    """A bib with a skirt wrapped round the front."""
    shell(f, 'bib', lambda q: (q[:, 1] > .9) & (q[:, 1] < top) & (X(q) < 1.15 - .1 * (q[:, 1] - .9)) & (q[:, 2] > .15), tex, off, 6, 3., .008)
    n0 = len(f.pieces); skirt(f, 'apron', tex, y0, y1, flare, 44, 16, off + .012, 3, (3, 2), open_=2.7, sim=False); a = f.pieces[-1]; z = parts.section(f, y0 * f.h, 48, .045, .3 * f.h / 1.7)[0][2]; a.v[:, [0, 2]] = a.v[:, [0, 2]] * [1, -1] + [0, 2 * z]; a.f = a.f[:, ::-1]; a.t = a.t[:, ::-1]
    s = straps or tex; b = f.pieces[n0 - 1].v; k = f.h / 1.7; cs = {sg: b[np.argmax(b[:, 1] + sg * b[:, 0] * .7)] for sg in (1, -1)}
    for sg in (1, -1): f.add(Prop().rod([cs[sg] + [0, -.012, .002], (cs[sg] + f.at((sg * .75, 4.9, .95)) + [0, .004, .03]) / 2 + [0, .0, .014], f.at((sg * .75, 4.9, .95)) + [0, .004, .03], f.at((sg * .74, 5.52, .3)) + [0, .022, 0], f.at((sg * .5, 5.1, -.7)) + [0, 0, -.02]], .006, s, 6).pieces('strap', 'spine01'))
def tattoos(seed=1, x0=2.0, x1=4.15, n=1024):
    """Line drawings on the arms: a mask for paint.skin."""
    p = paint.skin_map(); a = paint.noise(n, 26, seed, 3); b = paint.noise(n, 11, seed + 1, 2); m = np.maximum(np.clip(1.6 - np.abs(a - .5) / .035, 0, 1), np.clip(1.5 - np.abs(b - .52) / .045, 0, 1)); m = np.maximum(m, (b > .6) * .85); q = np.abs(p[..., 0]); return (m * np.clip((q - x0) / .1, 0, 1) * np.clip((x1 - q) / .1, 0, 1) * (p[..., 1] > 0)).astype(np.float32)
def specs(f, tex, w=.027, h=.021, r=.002, round_=True, tint=.1):
    """A pair of glasses."""
    e = f.at((.31, 7.28, 1.42)); g = Prop(); q = np.linspace(0, 6.283, 22, endpoint=False); ex = 1. if round_ else .55; k = f.h / 1.7 * float(f.grow.max()); pw = lambda v: np.sign(v) * np.abs(v) ** ex; o = np.stack([pw(np.cos(q)) * w, pw(np.sin(q)) * h], 1) * k
    for sg in (1, -1): c = np.array([sg * (e[0] + .002), e[1] - .003, e[2] + .017]); P = [c + [a, b, 0] for a, b in o]; g.rod(P + P[:1], r, tex, 6, caps=False).rod([c + [sg * w * k, .006, 0], [sg * (f.at((.8, 7.2, .3))[0] + .004), e[1] + .006, f.at((.8, 7.2, .3))[2]]], r * .8, tex, 6).plate(o, .001, glass(tint), at=c, group='glass')
    g.rod([[-(e[0] - w * k + .003), e[1] + .001, e[2] + .017], [0, e[1] + .006, e[2] + .021], [e[0] - w * k + .003, e[1] + .001, e[2] + .017]], r, tex, 6); f.add(g.pieces('specs', 'head'))
