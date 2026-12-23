"""Three stone bird baths, carved from scratch: python baths.py classic|shell|staddle"""
import sys, numpy as np, kit, climbers

K = 900  # points round each carving


def turn(profile, step, shape=None, k=K):
    """A turned stone; `shape(radius, height, angle, place 0..1)` may change the radius to carve it."""
    p = kit.resample(profile, step, 3); a = np.linspace(0, 2 * np.pi, k, endpoint=False); s = np.linspace(0, 1, len(p)); R, A = np.meshgrid(p[:, 0], a, indexing='ij'); Z = np.repeat(p[:, 1][:, None], k, 1); S = np.repeat(s[:, None], k, 1)
    if shape: R, Z = shape(R, Z, A, S)
    return kit.grid(np.stack([R * np.cos(A), R * np.sin(A), Z], -1))


bump = lambda x, a, b: np.clip(np.minimum((x - a), (b - x)) / ((b - a) * .25), 0, 1)
bump = (lambda f: lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(f(x, a, b)))(bump)


def classic():
    """A turned baluster under a bowl with a gadrooned belly and a beaded rim."""
    base = kit.plinth(.42, .42, .13, .004, seed=11, panel=False)
    prof = [(.17, .12), (.175, .14), (.175, .165), (.16, .18), (.125, .19), (.115, .205), (.12, .22), (.14, .235), (.14, .25), (.09, .275), (.075, .31), (.085, .36), (.115, .43), (.122, .48), (.105, .55), (.075, .62), (.062, .665), (.085, .675), (.09, .69), (.085, .705), (.066, .715), (.075, .735), (.12, .752), (.20, .785), (.27, .825), (.305, .865), (.312, .885), (.335, .893), (.345, .905), (.345, .925), (.335, .937), (.315, .938), (.30, .925), (.26, .890), (.18, .868), (.08, .860), (.004, .858)]
    def carve(R, Z, A, S):
        body = bump(Z, .335, .60) * (R < .13); R = R - body * .012 * (.5 + .5 * np.cos(16 * (A + Z * 2.4))) ** 1.5      # twisted flutes on the shaft
        under = bump(Z, .745, .885) * (S < .78) * (R > .09); R = R + under * (.022 * np.abs(np.cos(14 * A)) ** .6 - .012)                # lobes under the bowl
        rim = np.exp(-((Z - .915) / .008) ** 2) * (R > .34); R = R + rim * .008 * np.abs(np.cos(36 * A)) ** .6; return R, Z
    v, f = turn(prof, .0028, carve); v, f = kit.worn(v, f, .0014, .09, .007, 4); return kit.join((v, f), base), .94, (.300, .918), dict(moss=.75, lichen=.8, tint=(.55, .51, .43))


def shell():
    """A great scallop shell on a pillar of three twisted dolphins' tails."""
    foot = [(.21, -kit.FOOTING), (.215, .02), (.21, .05), (.19, .065), (.17, .07), (.155, .085), (.11, .11), (.085, .15), (.072, .25), (.066, .36), (.07, .47), (.085, .55), (.115, .61), (.14, .645), (.10, .665), (.004, .67)]
    def twist(R, Z, A, S):
        m = bump(Z, .085, .635); return R * (1 - m * .30 * (1 - np.abs(np.cos(1.5 * (A - Z * 9))) ** .8)) + m * .010 * np.maximum(0, np.cos(1.5 * (A - Z * 9))) ** 8 + m * .0025 * np.cos(60 * Z / .1) * np.cos(12 * A), Z
    a = turn(foot, .003, twist, 700)
    # the shell: fans out from a hinge at the back; ribs spread from the hinge
    nr, na = 260, 900; prof = kit.resample([(0, 0), (.35, .010), (.7, .055), (.93, .125), (1, .165), (1.0, .185), (.965, .185), (.88, .137), (.66, .072), (.35, .034), (0, .026)], 2.2 / nr, 3); th = np.linspace(0, 2 * np.pi, na, endpoint=False); R, T = np.meshgrid(prof[:, 0], th, indexing='ij'); H = np.repeat(prof[:, 1][:, None], na, 1); top = np.repeat((np.arange(len(prof)) > len(prof) * .5)[:, None], na, 1)
    X = R * np.cos(T) * .36; Y = R * np.sin(T) * .31; hinge = np.array([0, .33]); g = np.arctan2(X - hinge[0], hinge[1] - Y); rib = np.cos(g * 34); rib = np.sign(rib) * np.abs(rib) ** .7; fan = np.clip((1.25 - np.abs(g)) / .3, 0, 1); m = np.clip(R * 1.25 - .10, 0, 1) * fan
    k = 1 + m * R ** 3 * .035 * rib; X, Y = X * k, Y * k; Z = H * 1.15 + m * .0105 * rib + np.clip(-Y - .1, 0, 1) * .03
    b = kit.grid(np.stack([X, Y, Z + .640], -1))
    v, f = kit.join(kit.worn(*a, .0016, .09, .012, 7), kit.worn(*b, .0011, .10, .004, 9)); return (v, f), .86, None, dict(moss=.7, lichen=.7, tint=(.62, .59, .52))


def staddle():
    """A Gloucestershire staddle stone, the mushroom-shaped foot of an old granary, hollowed out for the birds."""
    leg = [(.215, -kit.FOOTING), (.21, 0), (.205, .12), (.18, .30), (.155, .46), (.145, .55), (.14, .57)]; p = kit.resample(leg, .004); a = np.linspace(0, 2 * np.pi, 700, endpoint=False); c, s = np.cos(a), np.sin(a); sq = (np.abs(c) ** 5 + np.abs(s) ** 5) ** (-1 / 5); L = np.stack([p[:, 0][:, None] * sq * c, p[:, 0][:, None] * sq * s, np.repeat(p[:, 1][:, None], 700, 1)], -1)
    cap = [(.02, .545), (.25, .55), (.325, .565), (.355, .595), (.35, .635), (.32, .68), (.285, .708), (.26, .715), (.245, .705), (.215, .672), (.12, .652), (.004, .648)]
    leg = kit.worn(*kit.grid(L), .012, .22, .035, 21); cap = kit.worn(*turn(cap, .0035), .011, .24, .045, 23)
    cv, cf = cap; t = np.radians(4.); cv = cv @ np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]]) + [.012, 0, 0]
    return kit.join(leg, (cv, cf)), .73, (.225, .690), dict(moss=1., lichen=1., tint=(.42, .37, .28))


def pond(g, radius, height, seed, shape=None):
    """Still dark water with a few dead leaves lying on it."""
    n = 40; a = np.linspace(0, 2 * np.pi, n, endpoint=False); x, y = (radius * np.cos(a), radius * np.sin(a)) if shape is None else shape(a); v = np.r_[np.c_[x, y, np.full(n, height)], [[x.mean(), y.mean(), height]]]; m = g.material('water', pbr=dict(baseColorFactor=[.018, .024, .020, .90], roughnessFactor=.04, metallicFactor=0.), alphaMode='BLEND')
    i = np.arange(n); g.mesh('water', [(v, np.tile([0, 0, 1.], (n + 1, 1)), None, None, None, np.stack([np.full(n, n), i, (i + 1) % n], 1), m)])


if __name__ == '__main__':
    name = sys.argv[1]; (v, f), h, water, look = dict(classic=classic, shell=shell, staddle=staddle)[name](); kit.fresh(); mat = kit.stone('stone', h, .05, look['moss'], .85, look['lichen'], tint=look['tint'], seed=len(name))
    kinds = climbers.leaf_kinds()
    def extra(g, suffix):
        far = suffix; oval = (lambda a: (.285 * np.cos(a), .245 * np.sin(a) - .005)); level = .778 if name == 'shell' else water[1]; pond(g, *(water or (0, .778)), 1, oval if name == 'shell' else None) if name != 'shell' else pond(g, 0, level, 1, oval)
        if far: return
        rng = np.random.default_rng(len(name)); im, nm = climbers.leaf_picture(512); m = g.material('dead leaves', im, nm, doubleSided=True, pbr=dict(metallicFactor=0., roughnessFactor=.7)); V, N, U, F, C, k = [], [], [], [], [], 0
        for i in range(6):
            P, T, t = kinds[rng.integers(len(kinds))]; a = rng.uniform(0, 7); r = .19 * np.sqrt(rng.random()); q = np.c_[P[:, 0], P[:, 2] + .5, np.abs(P[:, 1]) * .1] * rng.uniform(.05, .075); c, s = np.cos(a), np.sin(a); q = q @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) + [r * np.cos(a * 3), r * np.sin(a * 3), level + .002]
            V.append(q); N.append(np.tile([0, 0, 1.], (len(q), 1))); U.append(T); F.append(t + k); k += len(q); C.append(np.tile([1., .62, .38, 1.], (len(q), 1)))
        g.mesh('dead-leaves', [tuple(np.concatenate(x) for x in (V, N))[0:2] + (np.concatenate(U), None, np.concatenate(C), np.concatenate(F), m)])
    kit.finish(f'bath-{name}', v, f, mat, [('', 16000, 1024)] if '--test' in sys.argv else [('', 16000, 2048), ('-far', 1600, 512)], .012, 'Modelled for Newent in 3D. Surface textures from Poly Haven (CC0).', dict(solid=dict(shape='cylinder', radius=.36 if name != 'classic' else .33, height=h), height=h), extra=extra)
