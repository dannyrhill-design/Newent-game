"""The street doors: twelve, each saying what is behind it, and what stands on the shelf of each shop's window.

A door's own origin is the middle of its sill on the face of the wall, and the front looks to -y.
The doorway is 1.04 wide, 2.08 high and .75 deep; the leaf hangs at the back of it.
"""
import sys, json, os
from fit import *
import fit
from carvings import carving
import shops_a as A, shops_b as B, shops_c as C

LEAF = .66
def leaf(mat, top='glass', glow=(.02, .015, .008), panels=2, w=1.02, h=2.06):
    """A door leaf of stiles and panels. top: 'glass' for a lit pane, or None for a solid door."""
    g = G((mat, boxat(0, .03, 0, w, .03, h, .003), *[boxat(s * (w / 2 - .06), 0, 0, .12, .05, h, .005).slide(s + 3) for s in (-1, 1)], *[boxat(0, 0, z, w, .05, k, .005).slide(z * 9) for z, k in ((0, .20), (.92, .14), (h - .13, .13))]))
    g.add(mat, *[boxat(x, .004, .24, w / panels - .16, .03, .64, .012).slide(x * 5 + 2) for x in [(i - (panels - 1) / 2) * (w - .2) / panels for i in range(panels)]])
    if top == 'glass': g.add('glow', card(w - .24, h - 1.19).at((0, .010, 1.06)).tint(glow)); g.add(mat, *[boxat(x, 0, 1.06, .022, .03, h - 1.19, .003) for x in (-.13, .13)], *[boxat(0, 0, z, w - .24, .03, .022, .003) for z in (1.35, 1.64)])
    elif top is None: g.add(mat, *[boxat(x, .004, 1.10, w / panels - .16, .03, h - 1.28, .012).slide(x * 7) for x in [(i - (panels - 1) / 2) * (w - .2) / panels for i in range(panels)]])
    return g + knob().at((w / 2 - .06, -.028, 1.0))
def knob(mat='brass'): return G((mat, lathe([(.028, 0), (.028, .005), (.010, .010), (.010, .035), (.026, .045), (.028, .058), (.016, .070), (0, .072)], 16).at(R=rot(90, 0, 0)), boxat(0, .0, -.13, .035, .008, .08, .003)))
def surround(mat, wide=.11, deep=.07, head=.13):
    return G((mat, *[boxat(s * (.52 + wide / 2), -deep / 2 + .01, 0, wide, deep, 2.08, .010).slide(s + 2) for s in (-1, 1)], *[boxat(s * (.52 + wide / 2), -deep / 2, 0, wide + .03, deep + .03, .16, .010) for s in (-1, 1)], boxat(0, -deep / 2 + .01, 2.08, 1.04 + wide * 2 + .04, deep + .02, head, .010), boxat(0, -deep / 2 - .015, 2.08 + head, 1.04 + wide * 2 + .12, deep + .07, .04, .010)))
def hung(g, x, z, y=-.20): return g.at((x, y, z)) + G(('iron', rod((x, .0, z + .02), (x, y, z + .02), .010, 6), tube([(x, 0, z - .16), (x, y * .6, z - .08), (x, y * .85, z + .02)], .007, 5)))


def door_books():
    g = leaf('paint-green', glow=(.012, .030, .009)).at((0, LEAF, 0)) + surround('oak', .06, .04, .07)
    for s, n in ((-1, 3), (1, 5)):
        p, z = A.stack(60, n, 5); k = 2.08 / z; g += p.at(R=rot(0, 0, 90), k=(.78, .66, k)).at((s * .68, -.05, 0))
    return g + A.ring_of(5, .16, 3, .10, .24).at((-.82, -.10, .0)) + A.ring_of(4, .12, 9, .08, .17).at((.86, -.10, 0)) + many([A.toadstool(h, h * .55, i).at((x, -.06, 2.19)) for i, (x, h) in enumerate(((-.42, .15), (-.24, .22), (.02, .13), (.30, .20), (.47, .12)))])
def door_clocks():
    g = leaf('oak', None).at((0, LEAF, 0)) + surround('oak', .13, .07) + (A.face(.33, 0, 11, 57, 48) + A.bezel(.33, .045)).at((0, LEAF - .055, 1.50))
    for s in (-1, 1): g += many([A.gear(R, n, .02).at((s * x, -.085 - .01 * (i % 2), z), rot(0, i * 5, 0)) for i, (x, z, R, n) in enumerate(((.59, .55, .13, 22), (.62, .79, .10, 17), (.57, .97, .085, 14), (.61, 1.17, .115, 20), (.58, 1.39, .105, 18), (.62, 1.58, .08, 14), (.58, 1.74, .09, 15)))])
    return g + many([(A.face(r_, k, h_, 58) + A.bezel(r_, .014)).at((x, -.10, 2.15)) for x, r_, k, h_ in ((-.46, .085, 1, 11), (-.22, .10, 2, 11), (.04, .115, 0, 11), (.30, .09, 3, 11), (.52, .075, 1, 11))])
def door_butcher():
    g = G(('paint-maroon', *[boxat((i - 2.5) * .17, 0, 0 if z == 0 else 1.06, .165, .04, z or 1.03, .004).slide(i) for z in (0, 1.0) for i in range(6)], *[boxat(0, -.028, z, .98, .025, .10, .004) for z in (.14, .82, 1.18, 1.86)]), ('iron', *[boxat(-.22, -.045, z, .52, .012, .045, .003) for z in (.17, .85, 1.21, 1.89)])).at((0, LEAF, 0)); g += surround('tiles', .16, .05, .16) + G(('steel', rod((-.80, -.20, 2.14), (.80, -.20, 2.14), .013, 8), *[rod((s * .74, 0, 2.14), (s * .74, -.20, 2.14), .010, 6) for s in (-1, 1)]))
    for i, x in enumerate((-.72, .72, -.58)): g += (A.hook().at((0, 0, 0)) + A.ham(.78 + .1 * i).at(R=rot(180, 0, 0)).at((0, -.04, -.12))).at((x, -.17, 2.14))
    pig = carving('pig'); return g + A.sausage(11, seed=2, sag=.16).at(k=(.92, 1, 1)).at((0, -.21, 2.12)) + A.cleaver().at(R=rot(0, 60, 0)).at((.06, LEAF - .07, 1.52)) + pig.at(k=(.62,) * 3).at((0, -.02, 2.20))
def door_apothecary():
    g = leaf('ebony', glow=(.006, .030, .012)).at((0, LEAF, 0)) + surround('paint-green', .15, .08, .15)
    for s, c in ((-1, (.9, .10, .05)), (1, (.12, .35, .95))): g += G(('oak', boxat(s * .62, -.15, 1.32, .24, .24, .04, .01), box(.05, .20, .14, .01).at((s * .62, -.10, 1.25)))) + A.carboy(.095, .44, c).at((s * .62, -.16, 1.36))
    sn = [(np.sin(t * 9) * .042, -.05 - .03 * np.cos(t * 9), .55 + t * .75) for t in np.linspace(0, 1, 26)]; g += G(('gloss', tube(sn, list(np.interp(np.linspace(0, 1, 26), [0, .15, .85, .94, 1], [.003, .013, .014, .018, .007])), 8).tint((.05, .16, .05)))).at((.0, LEAF, .32)) + G(('brass', rod((0, LEAF - .05, .82), (0, LEAF - .05, 1.72), .012, 8))); return g + A.mortar(1.25).at((0, -.05, 2.27)) + carving('skull').at((-.40, -.04, 2.27)) + carving('skull').at((.40, -.04, 2.27), rot(0, 0, -20))
def door_coffins():
    g = G(('limed', *[boxat((i - 2.5) * .17, .03, 0, .166, .03, 2.06, .003).slide(i) for i in range(6)])) + B.colid('ebony', 1.03, True, 2).at((0, 0, .04)); g = g.at((0, LEAF, 0)) + knob().at((.40, LEAF - .01, 1.0)) + surround('ebony', .09, .06)
    for s in (-1, 1): g += (B.coffin('oak' if s < 0 else 'limed', .13, .82) + B.colid('oak' if s < 0 else 'limed', .82, True, 4 + s)).at((s * .90, -.14, 0), rot(0, s * 2, 0))
    return g + (B.coffin('oak', .10, .26) + B.colid('oak', .26)).at(R=rot(0, 90, 0)).at((-.25, -.10, 2.36))
def door_eyes():
    e = B.eye((.12, .26, .40), seg=48).at(k=(.29,) * 3); g = leaf('ebony', None, panels=1).at((0, LEAF, 0)) + e.at((0, LEAF + .06, 1.42)); t = np.linspace(0, np.pi, 15)
    for s in (-1, 1): g.add('leather-black', fix(sheet(lambda u, v: np.stack([np.cos(u * np.pi) * (.40 - .02 * v), -.07 - .24 * np.sin(u * np.pi) * v ** .6 , s * np.sin(u * np.pi) * (.36 - .20 * v)], -1), 22, 8), (0, -1, 0)).at((0, LEAF, 1.42)))
    g += surround('ebony', .14, .07); return g + many([(B.eye(c).at(k=(r_,) * 3) + A.bezel(r_ * .95, .010, 'brass', .012)).at((x, -.075, z)) for x, z, r_, c in [(s * .59, .45 + i * .30, .045, [(.10, .22, .42), (.09, .20, .07), (.20, .085, .02)][(i + (s > 0)) % 3]) for s in (-1, 1) for i in range(6)] + [(x, 2.145, .045, (.30, .22, .05)) for x in (-.4, -.2, 0, .2, .4)]])
def door_games():
    n, m = 6, 12; w, h = 1.02 / n, 2.06 / m; g = G(*[('ebony' if (i + j) % 2 else 'limed', boxat((i - (n - 1) / 2) * w, 0, j * h, w - .004, .04, h - .004, .004).slide(i * 7 + j)) for i in range(n) for j in range(m)]).at((0, LEAF, 0)) + knob().at((.43, LEAF - .02, 1.0)) + surround('oak', .10, .05)
    return g + B.piece_('king', 1.62, 1).at(k=(.72, .72, 1)).at((-.80, -.13, 0)) + B.piece_('queen', 1.50, 0).at(k=(.72, .72, 1)).at((.80, -.13, 0)) + many([B.piece_('pawn', .20, i % 2).at((-.40 + i * .2, -.05, 2.25)) if i != 2 else B.die(.13, 1).at(R=rot(0, 0, 25)).at((0, -.05, 2.315)) for i in range(5)])
def door_birds():
    g = leaf('paint-green', glow=(.022, .013, .004)).at((0, LEAF, 0)) + surround('oak', .11, .07); crow = many(list(borrow(f'{B.AREAS}/scarecrows.glb', 'crow', 'crow').values()))
    for s, k in ((-1, 'tawny'), (1, 'barn')):
        c = G(('brass', *[tube([(np.cos(a) * .13, np.sin(a) * .13, 0), (np.cos(a) * .13, np.sin(a) * .13, .34), (np.cos(a) * .09, np.sin(a) * .09, .45), (0, 0, .50)], .0035, 4) for a in np.arange(14) * TAU / 14], lathe([(.135, 0), (.14, .02), (0, .02)], 24), tube([(np.cos(a) * .132, np.sin(a) * .132, .30) for a in np.linspace(0, TAU, 25)[:-1]], .004, 5, closed=True))) + many(list(borrow(f'{B.AREAS}/mews.glb', f'owl-{k}', 'owl').values())).at(k=(.85,) * 3).at((0, 0, .02)); g += hung(c.at((0, 0, -.52)), s * .64, 1.98, -.17)
    return g + crow.at(k=(.72,) * 3).at((-.12, -.06, 2.25), rot(0, 0, 25)) + many([B.feather(.30 - .03 * abs(i), [(.05, .05, .07), (.35, .22, .10)][i % 2]).at((0, -.09, 2.10), rot(0, i * 13, 0)) for i in range(-4, 5)]).at((.36, 0, .02))
def door_tallow():
    g = leaf('paint-cream', glow=(.030, .014, .004)).at((0, LEAF, 0)) + surround('limed', .14, .10, .14); g.add('wax', *[m.at((0, -.10, 0)) for m in C.drips(0, 2.10, 1.3, 3)], *[m.at((0, -.115, 0)) for m in C.drips(0, 2.24, 1.35, 4)]); g += many([C.cluster(7, .10, 30 + i, .8, .20).at((x, -.05, 2.25)) for i, x in enumerate((-.52, -.26, .0, .27, .53))])
    for s in (-1, 1): g += C.cluster(17, .17, 50 + s, .65, .55).at((s * .80, -.10, 0)) + G(('wax', lathe([(0, 0), (.075, 0), (.072, .06), (.068, 1.30), (.060, 1.33), (0, 1.32)], 18, True).at((s * .60, -.12, .0))), ('glow', lathe([(0, 1.33), (.018, 1.36), (.012, 1.42), (0, 1.47)], 8, True).at((s * .60, -.12, 0)).tint((1, .52, .16)))) + G(('wax', *[m.at((s * .60, -.185, 0)) for m in C.drips(0, 1.32, .13, 7 + s)]))
    return g
def door_mourning():
    g = leaf('ebony', glow=(.007, .005, .014)).at((0, LEAF, 0)) + surround('ebony', .13, .08) + C.wreath(.20).at((0, LEAF - .05, 1.52))
    for s in (-1, 1): g.add('black', sheet(lambda u, v: np.stack([s * (.70 - (u) * (.40 * np.sin(np.clip(v * 1.15, 0, 1) * np.pi * .5 + np.pi / 2) ** 2 + .08 + .10 * np.clip(v - .55, 0, 1))), -.11 - .022 * np.sin(u * 26 + v * 2), 2.20 - v * 2.0], -1), 34, 24))
    g.add('black', sheet(lambda u, v: np.stack([(u - .5) * 1.46, -.14 - .025 * np.sin(v * 16), 2.24 - .05 - v * (.06 + .20 * np.sin(u * TAU) ** 2)], -1), 40, 10)); return g + C.bonnet(2).at((0, -.04, 2.25)) + many([G(('velvet', ball(.045, 10, (1, .7, 1)).at((x, -.16, 2.18)).tint((.2, .2, .3)))) for x in (-.70, 0, .70)])
def door_gifts():
    g = leaf('paint-red', None).at((0, LEAF, 0)) + G(('glow', fix(disc(.24, 34).at(R=rot(90, 0, 0)), (0, -1, 0)).tint((.028, .020, .010)))).at((0, LEAF - .030, 1.54)) + (A.bezel(.24, .05, 'paint-cream', .03) + G(('paint-cream', boxat(0, 0, -.24, .025, .02, .48), box(.48, .02, .025).at((0, 0, 0))))).at((0, LEAF - .035, 1.54)) + surround('paint-cream', .13, .07)
    for s in (-1, 1):
        for i, z in enumerate((.62, 1.08, 1.52)): g += G(('oak', boxat(s * .64, -.11, z - .03, .22, .20, .025, .006), box(.03, .15, .09, .006).at((s * .64, -.08, z - .07)))) + C.snowglobe(.085, C.scene(i + (3 if s > 0 else 0)), i, 'ebony').at((s * .64, -.12, z - .005))
    q = rng(6)
    for i in range(130): t = q.random(); x = (t - .5) * 1.42; z = 2.30 - .10 * np.sin((t * 3 % 1) * np.pi); g.add('flat', sheet(lambda u, v: np.stack([(u - .5) * .035, 0 * u, v * .12], -1), 1, 1).both().at(R=rot(q.uniform(-80, 80), q.uniform(0, 360), 0)).at((x, -.11, z)).tint((.02, q.uniform(.05, .11), .025)))
    return g + G(('gloss', *[ball(.024, 10).at((x, -.16, 2.30 - .10 * np.sin((((x / 1.42) + .5) * 3 % 1) * np.pi))).tint(c) for x, c in zip(np.linspace(-.62, .62, 11), [(.5, .02, .02), (.6, .42, .08), (.03, .08, .4)] * 4)]))
def door_boots():
    g = leaf('oak', None).at((0, LEAF, 0)); o = [(-.10, 1.98), (.10, 1.98), (.085, 1.62), (.10, 1.48), (.25, 1.38), (.27, 1.30), (.24, 1.27), (-.02, 1.27), (-.03, 1.23), (-.12, 1.23), (-.12, 1.45)]; o = [(x - .04, z - .05) for x, z in o]; g += G(('glow', board(o, .01, 0).at((0, LEAF - .028, 0)).tint((.026, .015, .005))), ('leather-tan', *[rod((a, LEAF - .036, b), (c, LEAF - .036, d), .012, 6) for (a, b), (c, d) in zip(o, o[1:] + o[:1])])) + surround('oak', .11, .07)
    g += C.boot(.34, 'leather', 1, .03, fine=True).at(k=(2.9,) * 3).at((-.86, -.03, 0), rot(0, 0, 8)); g += many([C.boot(H, m, s).at((0, -.07, -H - .02)).at(R=rot(12, 0, 0)).at((x, -.10, z)) for x, z, H, m, s in ((.62, 1.95, .30, 'leather-black', 1), (.72, 1.80, .30, 'leather-black', -1), (.62, 1.35, .24, 'leather', 1), (.74, 1.26, .24, 'leather', -1), (.63, .82, .19, 'leather-tan', 1), (.74, .74, .19, 'leather-tan', -1))]); g += G(('linen', *[rod((x, -.09, z - .02), (x - .03, 0, z + .13), .003, 4) for x, z in ((.62, 1.95), (.72, 1.80), (.62, 1.35), (.74, 1.26), (.63, .82), (.74, .74))]))
    return g + many([C.last(1 if i % 2 else -1).at((-.45 + i * .15, -.02, 2.25)) for i in range(7)])


def window_books(): a, z = A.stack(6, 21, 9); return a.at((-.26, 0, 0)) + A.stack(4, 22, 12)[0].at((.28, 0, 0)) + openbook(.26, .18).at((0, -.01, .0), rot(0, 0, 6)) + A.ring_of(4, .06, 8, .07, .14).at((-.26, 0, z - .01)) + A.ring_of(3, .04, 18, .05, .1).at((.12, .02, 0))
def window_clocks(): return many([(A.face(r_, k, 11, 58) + A.bezel(r_, .016, 'brass', .03)).at((x, .02, r_ + .02)) for x, r_, k in ((-.32, .10, 0), (-.06, .15, 2), (.18, .085, 1), (.36, .11, 3))])
def window_butcher(): p = carving('pig'); return p.at(k=(.62,) * 3).at((-.22, .05, 0), rot(0, 0, 10)) + A.sausage(5, seed=4, sag=0).at((.18, -.04, .025)) + many([A.ham(.5).at(R=rot(90, 0, 0)).at((.12 + i * .17, .14, .055)) for i in range(2)])
def window_apothecary(): q = rng(3); return many([bottle(q.uniform(.03, .045), q.uniform(.14, .26), np.array(c), 0).at((-.36 + i * .12, q.uniform(-.03, .03), 0)) for i, c in enumerate(((.35, .03, .02), (.05, .2, .06), (.05, .1, .3), (.4, .3, .08), (.2, .05, .25), (.05, .2, .06), (.35, .03, .02)))])
def window_coffins(): return many([(B.coffin(m, .08, k) + B.colid(m, k, True)).at((x, -.04, 0)) for x, k, m in ((-.28, .20, 'oak'), (0, .27, 'ebony'), (.26, .16, 'limed'))])
def window_eyes(): q = rng(8); return many([(B.eye(c).at(k=(.045,) * 3).at((0, 0, .075)) + G(('brass', lathe([(.03, 0), (.008, .008), (.007, .025), (.03, .045), (.026, .043)], 12)))).at((-.36 + i * .12, 0, 0), rot(0, 0, q.uniform(-25, 25))) for i, c in enumerate(((.10, .22, .42), (.09, .20, .07), (.20, .085, .02), (.30, .22, .05), (.10, .22, .42), (.09, .20, .07), (.35, .02, .02)))])
def window_games(): return B.boardgame(0, .26).at((0, 0, 0)) + many([B.piece_(k, h_, w_).at((x, y, .02)) for k, h_, w_, x, y in (('king', .20, 1, -.08, .05), ('queen', .19, 0, .05, -.04), ('pawn', .10, 1, .08, .08), ('rook', .13, 0, -.05, -.07))]) + B.die(.09).at((-.30, 0, .045), rot(0, 0, 20)) + B.die(.07, 1).at(R=rot(90, 0, 0)).at((.30, -.02, .035), rot(0, 0, -25))
def window_birds(): return B.nest(1).at((-.28, 0, 0)) + B.nest(2).at((.28, 0, 0)) + G(('ebony', lathe([(.05, 0), (.05, .01), (.012, .02), (.010, .08), (0, .08)], 14))) + many([B.feather(.24 - .02 * abs(i), [(.05, .05, .07), (.35, .22, .10)][i % 2]).at((0, 0, .05), rot(0, i * 15, 0)) for i in range(-3, 4)])
def window_tallow(): return many([C.cluster(9, .11, 60 + i, .7, .26).at((x, 0, 0)) for i, x in enumerate((-.28, 0, .27))])
def window_mourning(): return many([G(('ebony', lathe([(.06, 0), (.06, .01), (.010, .018), (.010, .10), (.05, .13), (0, .17)], 14))).at((x, 0, 0)) + C.bonnet(i + 1).at(k=(.9,) * 3).at((x, 0, .10)) for i, x in enumerate((-.24, .22))])
def window_gifts(): return many([C.snowglobe(r_, C.scene(i), i, m).at((x, 0, 0)) for i, (x, r_, m) in enumerate(((-.32, .07, 'oak'), (-.10, .10, 'ebony'), (.13, .075, 'limed'), (.32, .085, 'oak')))])
def window_boots(): return many([C.boot(H, m, s).at((x, .02, 0), rot(0, 0, a)) for x, H, m, s, a in ((-.32, .24, 'leather', 1, 8), (-.20, .24, 'leather', -1, -4), (.02, .30, 'leather-black', 1, 5), (.14, .30, 'leather-black', -1, -6), (.33, .15, 'leather-tan', 1, 14))])


def main():
    g = Glb('Made in Blender for Newent in 3D.'); lib.L.far = False
    for f in ('door', 'window'):
        for s in rooms(): n = Node(f'{f}-{s}'); globals()[f'{f}_{s}']().into(n); shade(n); i = g.node(n); print(n.name, g.tris(i))
    g.save(f'{lib.OUT}/doors.glb')
if __name__ == '__main__': main()
