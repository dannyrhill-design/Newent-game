"""The carousel's carved mounts. Each faces -y with its pole through (0, 0), standing on z = 0."""
import numpy as np
from sculpt import *

H = .0036


def cloth_on(v, n, region, out, edge=.008):
    """Lifts the skin where region (metres inside the edge) is positive, like a cloth laid over it."""
    return v + n * (st(0, edge, region) * out)[:, None]


def locks(c, roots, ends, r0, r1, seed, sway=.05, k=.006, pts=8):
    r = np.random.default_rng(seed)
    for a, b in zip(roots, ends):
        a, b = V(*a), V(*b); s = V(*r.normal(0, 1, 3)); t = np.linspace(0, 1, pts); p = a + (b - a) * t[:, None] + np.sin(t * np.pi * 1.6)[:, None] * s * sway + np.array([0, 0, 1]) * (np.sin(t * np.pi) * .035)[:, None]; c.tube(p, r0 + (r1 - r0) * t ** 1.4 + .004 * np.sin(t * np.pi), k)


def horse(kind):
    """Two gallopers: 'a' with its neck arched, 'b' with its head thrown up and mouth open."""
    b = kind == 'b'; c = Clay((-.34, -1.12, .18), (.34, 1.05, 1.92), H); up = .10 if b else 0.; s = -1 if b else 1
    c.ball((0, 0, 1.0), (.165, .40, .185)); c.ball((0, -.29, 1.03), (.158, .19, .205), k=.08); c.ball((0, .29, 1.06), (.172, .22, .19), k=.08); c.ball((0, .02, .90), (.13, .30, .12), k=.06)
    for x in (-1, 1): c.muscle((x * .10, -.24, 1.16), (x * .125, -.40, .92), .075, .05, .03); c.muscle((x * .09, .22, 1.16), (x * .13, .40, .92), .085, .055, .04); c.muscle((x * .06, -.36, 1.10), (x * .05, -.42, .92), .05, .06, .03)
    nk = [(0, -.30, 1.10), (0, -.43, 1.27 + up * .3), (0, -.52, 1.42 + up * .8), (0, -.565, 1.53 + up * 1.2)]; c.tube(nk, [.155, .122, .098, .082], .05)
    for x in (-1, 1): c.muscle((x * .055, -.34, 1.12), (x * .045, -.54, 1.47 + up), .035, .045, .03)
    P = V(0, -.60, 1.545 + up * 1.2); d = V(0, -.62, -.78) if not b else V(0, -.93, -.36); d /= np.linalg.norm(d); w = np.array([0, d[2], -d[1]], np.float32) * -1; w = w if w[2] > 0 else -w; at = lambda t, h=0., x=0.: P + d * t + w * h + V(x, 0, 0)   # along the face, up from it, sideways
    c.cone(at(-.02), at(.20, .005), .082, .062, .03); c.cone(at(.18, .005), at(.345, -.005), .062, .046, .03); c.ball(at(.355, -.012), (.047, .052, .046), k=.025)
    for x in (-1, 1): c.ball(at(.075, -.045, x * .040), (.040, .075, .072), frame(d), k=.02)
    op = .055 if b else .028; c.tube([at(.07, -.085), at(.20, -.075 - op * .5), at(.315, -.050 - op)], [.046, .032, .027], .02); c.cone(at(.20, -.047 - op * .3), at(.42, -.030 - op * .45), .010, .017 + op * .12, .006, 'sub')
    for i in range(7):   # teeth
        x = (i - 3) * .0095; q = 1 - (abs(i - 3) / 4) ** 2 * .35; c.ball(at(.335 + .028 * q, -.033, x), (.0048, .0065, .011), k=.002); c.ball(at(.292 + .030 * q, -.038 - op, x), (.0046, .006, .010), k=.002)
    for x in (-1, 1):
        c.ball(at(.372, .004, x * .030), (.022, .024, .018), k=.012); c.cone(at(.392, .004, x * .034), at(.352, .010, x * .036), .010, .006, .006, 'sub'); c.ball(at(.105, .028, x * .058), (.028, .034, .026), k=.014); c.ball(at(.110, .026, x * .073), .0175, k=.002)
        c.tube([at(.078, .034, x * .076), at(.10, .049, x * .079), at(.132, .034, x * .075)], [.006, .0085, .005], .006); c.tube([at(.16, .02, x * .052), at(.27, .0, x * .046)], [.013, .008], .014)
        e = at(-.035, .055, x * .042); c.cone(e, e + V(x * .012, .015, .055), .023, .026, .012); c.cone(e + V(x * .012, .015, .05), e + V(x * .004, .012, .125), .026, .005, .01); c.cone(e + V(x * .024, -.018, .045), e + V(x * .010, -.010, .105), .015, .004, .006, 'sub')
    # legs: (points, radii); the hoof is a flared cone
    def leg(x, p, r):
        p = [(x, y, z) for y, z in p]; c.tube(p, r, .03); a, q = V(*p[-2]), V(*p[-1]); u = (q - a) / np.linalg.norm(q - a); c.ball(p[-2], r[-2] * 1.25, k=.015); c.cone(q - u * .005, q + u * .062, r[-1] * 1.0, r[-1] * 1.42, .004); c.ball(p[2], r[2] * 1.2, k=.02)
        g = -1 if p[-1][1] < p[-2][1] else 1; locks(c, [np.array(p[-2]) + (dx, .02, 0) for dx in (-.02, 0, .02)], [np.array(p[-1]) + (dx * 1.4, .05, -.01) for dx in (-.02, 0, .02)], .012, .004, 5, .01, pts=5)
    F = [(-.30, .98), (-.42, .86), (-.60, .80), (-.545, .585), (-.47, .52)]; G = [(-.30, .98), (-.44, .84), (-.66, .74), (-.80, .54), (-.89, .47)]; B1 = [(.30, 1.0), (.30, .80), (.56, .70), (.70, .46), (.78, .39)]; B2 = [(.28, 1.0), (.22, .79), (.43, .63), (.50, .39), (.575, .31)]
    rf, rb = [.085, .062, .044, .029, .036], [.12, .085, .048, .031, .038]
    leg(s * .098, F, rf); leg(-s * .098, G, rf); leg(s * .105, B1, rb); leg(-s * .105, B2, rb)
    # mane and tail
    r = np.random.default_rng(3 if b else 2); t = np.linspace(0, 1, 15); cr = np.array([np.interp(t, np.linspace(0, 1, 4), [q[i] for q in nk]) for i in range(3)]).T + np.stack([t * 0, .125 - .055 * t, .055 + .02 * t], 1); locks(c, cr, cr + np.stack([s * (.085 + r.uniform(0, .05, 15)), .13 + r.uniform(0, .13, 15), -.10 + r.uniform(-.06, .10, 15)], 1), .027, .007, 11, .03); locks(c, cr[2:-1], cr[2:-1] + np.stack([-s * (.06 + r.uniform(0, .03, 12)), .10 + r.uniform(0, .08, 12), -.05 + r.uniform(-.04, .08, 12)], 1), .022, .006, 12, .02)
    e = at(-.05, .07); locks(c, [e + V(x, 0, 0) for x in (-.02, 0, .02)], [e + V(x * 2.2, -.085, -.055) for x in (-.02, 0, .02)], .018, .005, 13, .012)
    root = V(0, .47, 1.14); c.ball(root, .045, k=.03); locks(c, [root + V(*q) for q in r.normal(0, .012, (11, 3))], [root + V(*q) for q in np.stack([r.normal(0, .07, 11), r.uniform(.28, .46, 11), r.uniform(-.55, -.12, 11)], 1)], .034, .007, 14, .05, .01)
    # saddle
    c.ball((0, .03, 1.185), (.125, .185, .030), k=.012); c.tube([(-.115, .185, 1.155), (-.085, .215, 1.235), (0, .225, 1.262), (.085, .215, 1.235), (.115, .185, 1.155)], [.016, .022, .024, .022, .016], .02); c.tube([(-.10, -.125, 1.175), (-.05, -.15, 1.235), (0, -.155, 1.255), (.05, -.15, 1.235), (.10, -.125, 1.175)], [.014, .018, .022, .018, .014], .02)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f)
    # harness, laid over the carved body
    x, y, z = v.T; ax = np.abs(x); body = (y > -.42) & (y < .46) & (z > .72); hang = z - (.915 + .10 * (np.abs(y - .02) / .24) ** 2.0 + .018 * np.cos((y - .02) * 58)); blank = np.where(body, np.minimum(np.minimum(hang, .245 - np.abs(y - .02)), 1.30 - z), -1); girth = np.where(body & (z < 1.2), .022 - np.abs(y + .095), -1)
    br = np.where((y < -.16) & (y > -.62) & (z > .9) & (z < 1.25), .020 - np.abs(z - (1.075 + (y + .30) * -.05)), -1); cr_ = np.where((y > .10) & (z > .9), .017 - np.abs(z - (1.10 - (y - .2) * .16)), -1); q = v - P; tt = q @ d; hh = q @ w; head = (tt > -.06) & (tt < .42) & (y < -.5) & (hh > -.17)
    nose = np.where(head, .0115 - np.abs(tt - .225), -1); cheek = np.where(head & (tt < .235), .0095 - np.abs(hh + .012 + (tt - .1) * .12), -1); brow = np.where(head & (hh > -.06), .010 - np.abs(tt - .035), -1); strap = np.maximum.reduce([br, cr_, nose, cheek, brow, girth])
    v = cloth_on(v, n, blank, .010); v = cloth_on(v, n, strap, .006, .004); n = normals(v, f); p = proud(v, f, n); q = v - P
    saddle = (z > 1.165 - .5 * ax ** 1.0 * .2) & (np.abs(y - .035) < .20) & (ax < .13) & (blank > .0) & (z > 1.15); rim = (blank > 0) & (blank < .020); fringe = (blank > 0) & (hang < .045) & (hang >= .02)
    mane = np.zeros(len(v), bool); hs = noise(v * [1, .5, 1], .012, 9, 2); from scipy.spatial import cKDTree; dist = cKDTree(np.r_[np.array(nk) * [1, 1, 1], [(0, 0, 1.)], [(0, .3, 1.03)]]).query(v)[0]
    tail = (y > .47) & (z > .5) & (ax < .2) & ~((np.abs(ax - .105) < .06) & (z < 1.0)) ; crest = np.stack([np.zeros(200), np.interp(np.linspace(0, 1, 200), t, cr[:, 1]), np.interp(np.linspace(0, 1, 200), t, cr[:, 2])], 1); dc, ic = cKDTree(crest[:, 1:]).query(v[:, 1:]); mane = (y > crest[ic, 1] - .035) & (dc < .30) & (z > 1.13) & (y < .1) & (y < -.10) | ((q @ d < .06) & (hh > .072) & (y < -.55)); mane &= ~saddle
    hoof = np.zeros(len(v), bool)
    for xx, L_ in ((s * .098, F), (-s * .098, G), (s * .105, B1), (-s * .105, B2)): e = np.array([xx, *L_[-1]]); u = e - np.array([xx, *L_[-2]]); u /= np.linalg.norm(u); hoof |= (np.linalg.norm(v - e, axis=1) < .11) & ((v - e) @ u > -.002)
    eye = np.min([np.linalg.norm(v - at(.110, .026, xx * .073), axis=1) for xx in (-1, 1)], 0) < .0185; mouth = head & (np.abs(q @ w + .042 + (op * .5)) < .022 + op * .4) & (q @ d > .2) & (p < -.05) ; teeth = np.min([np.linalg.norm(v - at(.335 + .028 * (1 - (abs(i - 3) / 4) ** 2 * .35), -.033, (i - 3) * .0095), axis=1) for i in range(7)] + [np.linalg.norm(v - at(.292 + .030 * (1 - (abs(i - 3) / 4) ** 2 * .35), -.038 - op, (i - 3) * .0095), axis=1) for i in range(7)], 0) < .0125
    rose = np.zeros(len(v)); ro = np.zeros(len(v), bool)
    for yy, zz, r_ in ((.335, 1.0, .055), (.27, .93, .032), (.40, .92, .030)): a = np.arctan2(z - zz, y - yy); q_ = np.hypot(y - yy, z - zz) / (r_ * (1 + .12 * np.cos(5 * a))); ro |= (q_ < 1) & (ax > .08); rose = np.where(q_ < 1, .5 + .5 * np.sin(q_ * 13 + a * 2), rose)
    out = {}
    SCHEMES = dict(a=dict(cream=('#d9cdb0', '#6b4a22', '#8e1f1a', '#1f3f66'), black=('#26262a', '#c9b98e', '#a3261c', '#d0a03c'), grey=('#a9aeb0', '#3a3a40', '#2c5c46', '#8e1f1a'), rose=('#c98f84', '#e2d4b4', '#24476b', '#7a1b1b')), b=dict(chestnut=('#8a4522', '#d9bf86', '#1f4d3c', '#c89a35'), white=('#dcd8cc', '#9a9488', '#23406b', '#a3261c'), blue=('#6f8c9c', '#e0d6bf', '#97261d', '#d0a03c'), dun=('#b98f52', '#2d2320', '#5a2a55', '#24603f')))[kind]
    for i, (k, (coat, hair, cl, tr)) in enumerate(SCHEMES.items()):
        col = np.tile(hexc(coat), (len(v), 1)); dap = st(.1, .5, noise(v, .07, 20 + i, 2)); col = mix(col, col * 1.12, dap * .5); col = mix(col, col * .6, st(.62, .45, z) * .45); A = lambda m, h: col.__setitem__(m, hexc(h) if isinstance(h, str) else h)
        A(ro, '#a8322b'); col[ro] *= (.6 + .6 * rose[ro])[:, None]; A(mane | tail, hair); col[mane | tail] *= (.8 + .5 * hs[mane | tail])[:, None].clip(.4, 1.3); A(blank > 0, cl); dm = (np.abs(((y - .02) * 14) % 1 - .5) + np.abs(((z) * 14) % 1 - .5) < .22) & (blank > .03); A(dm, tr); A(rim, '#c89a3a'); A(fringe & (((y * 90) % 1) > .4), '#e0c070'); A(saddle, '#5a2c18'); A(strap > 0, '#c33a24' if cl != '#97261d' else '#2d6a4a'); A((strap > .004) & (((v[:, 1] + v[:, 2]) * 22) % 1 < .35), '#d9b04a'); A(hoof, '#33291f'); A(mouth, '#7d2a22'); A(teeth & head, '#d8cda6'); A(eye, '#140d0a')
        colr, rough, on = aged(v, n, p, col, 40 + i * 7 + (100 if b else 0), .42 + .1 * (i % 3)); colr[eye] = (.05, .03, .02); wh = eye & (np.linalg.norm(q - q[eye].mean(0) * 0, axis=1) >= 0) & (p < .1); out[k] = colr; keep = rough
    rough = np.where(eye, .12, keep); return v, f, out, rough


def pig():
    c = Clay((-.36, -.92, .22), (.36, .82, 1.62), H); c.ball((0, .02, .98), (.215, .43, .225)); c.ball((0, .24, 1.0), (.215, .24, .225), k=.08); c.ball((0, -.26, 1.0), (.20, .22, .215), k=.08); c.ball((0, -.02, .84), (.17, .32, .13), k=.08); c.ball((0, -.50, 1.08), (.155, .19, .155), k=.07)
    for x in (-1, 1): c.ball((x * .085, -.52, 1.02), (.075, .12, .085), k=.03)
    c.cone((0, -.60, 1.06), (0, -.76, 1.045), .095, .070, .03); c.ball((0, -.775, 1.045), (.072, .022, .060), k=.008); c.cone((0, -.62, .955), (0, -.74, .972), .045, .024, .02); c.cone((-.05, -.72, .992), (.05, -.72, .992), .006, .006, .004, 'sub')
    for i in range(4): c.tube([(-.05, -.66 - i * .024, 1.135 - i * .008), (0, -.665 - i * .024, 1.148 - i * .010), (.05, -.66 - i * .024, 1.135 - i * .008)], [.004, .008, .004], .008)
    for x in (-1, 1):
        c.cone((x * .026, -.81, 1.05), (x * .026, -.77, 1.05), .013, .009, .004, 'sub'); c.ball((x * .098, -.625, 1.135), (.022, .026, .022), k=.012); c.ball((x * .107, -.637, 1.137), .0155, k=.002); c.tube([(x * .085, -.605, 1.165), (x * .108, -.645, 1.163), (x * .115, -.67, 1.145)], [.006, .010, .005], .006)
        for t in np.linspace(0, 1, 9): w = .055 * np.sin(np.pi * min(1, .25 + t * .75)) + .008; c.ball((x * (.10 + .065 * t + .03 * t * t), -.47 - .13 * t, 1.215 + .055 * np.sin(t * 2.2) - .16 * t * t), (w, .012, .022), euler(20, x * 18, 0), k=.012)
    def leg(x, p, r): p = [(x, y, z) for y, z in p]; c.tube(p, r, .035); a, q = V(*p[-2]), V(*p[-1]); u = (q - a) / np.linalg.norm(q - a); [c.cone(q + V(dx, 0, 0), q + u * .058 + V(dx * 1.1, 0, 0), .024, .029, .004) for dx in (-.022, .022)]
    leg(.13, [(-.28, .92), (-.44, .78), (-.55, .64)], [.115, .07, .042]); leg(-.13, [(-.27, .92), (-.36, .74), (-.30, .60)], [.115, .07, .042]); leg(.13, [(.28, .95), (.42, .72), (.56, .60)], [.14, .075, .043]); leg(-.13, [(.26, .95), (.28, .72), (.40, .58)], [.14, .075, .043])
    a = np.linspace(0, 4.4 * np.pi, 40); c.tube(np.stack([.045 * np.sin(a), .455 + a * .010, 1.09 + .045 * np.cos(a)], 1), np.linspace(.021, .008, 40), .004)
    c.ball((0, .03, 1.215), (.125, .18, .028), k=.012); c.tube([(-.12, .18, 1.17), (-.085, .21, 1.255), (0, .22, 1.275), (.085, .21, 1.255), (.12, .18, 1.17)], [.016, .022, .024, .022, .016], .02); c.tube([(-.10, -.13, 1.19), (0, -.155, 1.268), (.10, -.13, 1.19)], [.014, .022, .014], .02)
    # ruff of onions round the neck
    for t in np.linspace(0, TAU, 15, endpoint=False): q = V(np.sin(t) * .185, -.365, 1.035 + np.cos(t) * .185); c.ball(q, (.036, .034, .036), k=.004); c.cone(q, q + V(np.sin(t) * .05, -.01, np.cos(t) * .05), .014, .004, .012)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); x, y, z = v.T; ax = np.abs(x); body = (y > -.3) & (y < .4) & (z > .74); hang = z - (.93 + .022 * np.cos((y - .02) * 50)); blank = np.where(body, np.minimum(np.minimum(hang, .23 - np.abs(y - .02)), 1.30 - z), -1); girth = np.where(body, .022 - np.abs(y + .05), -1); v = cloth_on(v, n, blank, .010); v = cloth_on(v, n, girth, .006, .004); n = normals(v, f); p = proud(v, f, n)
    col = np.tile(hexc('#d39a8c'), (len(v), 1)); col = mix(col, hexc('#b86a60'), st(-.62, -.76, y) * .7 + st(.72, .55, z) * .4); A = lambda m, h: col.__setitem__(m, hexc(h)); A(blank > 0, '#2a5a3e'); A((blank > 0) & (blank < .02), '#c89a3a'); spot = (np.hypot((y * 11) % 1 - .5, (z * 11) % 1 - .5) < .2) & (blank > .03); A(spot, '#e4d6ac'); A((z > 1.17) & (np.abs(y - .035) < .2) & (blank > 0) & (ax < .14), '#5a2c18'); A(girth > 0, '#c33a24')
    on_ = np.zeros(len(v), bool)
    for t in np.linspace(0, TAU, 15, endpoint=False): on_ |= np.linalg.norm(v - [np.sin(t) * .19, -.367, 1.035 + np.cos(t) * .19], axis=1) < .046
    A(on_, '#c98a3c'); col[on_] *= (.75 + .4 * np.sin(np.arctan2(x, z - 1.035)[on_] * 90))[:, None].clip(.6, 1.1); feet = z < .585 + .05 * (y < 0); A(feet, '#33291f'); eye = np.min([np.linalg.norm(v - [s * .107, -.637, 1.137], axis=1) for s in (-1, 1)], 0) < .0168; c1, r1, _ = aged(v, n, p, col, 61, .45); c1[eye] = (.04, .02, .02); return v, f, dict(paint=c1), np.where(eye, .12, r1)


def cockerel():
    c = Clay((-.34, -.78, .20), (.34, .95, 1.98), H); c.ball((0, .02, .98), (.175, .36, .19), euler(-12)); c.ball((0, -.24, 1.05), (.165, .20, .22), k=.07); c.tube([(0, -.30, 1.15), (0, -.36, 1.34), (0, -.36, 1.50), (0, -.38, 1.60)], [.15, .105, .075, .066], .05); c.ball((0, -.41, 1.625), (.062, .080, .066), k=.03)
    c.cone((0, -.47, 1.625), (0, -.575, 1.598), .030, .004, .008); c.cone((0, -.465, 1.596), (0, -.54, 1.575), .018, .004, .006)
    for i, (y, h, r) in enumerate(((-.46, .05, .016), (-.43, .085, .019), (-.39, .105, .021), (-.35, .095, .021), (-.315, .065, .018))): c.cone((0, y + .01, 1.675), (0, y + .012, 1.69 + h), r + .006, r * .55, .012)
    for x in (-1, 1): c.tube([(x * .022, -.465, 1.575), (x * .030, -.47, 1.53), (x * .028, -.462, 1.485)], [.012, .022, .015], .008); c.ball((x * .056, -.43, 1.640), (.018, .021, .018), k=.008); c.ball((x * .064, -.433, 1.641), .0125, k=.002)
    r = np.random.default_rng(4)
    for i in range(17):   # sickle feathers
        x = (i - 8) / 8; h = 1 - abs(x) * .5; t = np.linspace(0, 1, 14); y = .28 + .50 * np.sin(t * 2.1) * (.75 + .25 * h); z = 1.10 + h * (.62 * np.sin(t * 1.9) - .05) - .42 * t ** 3 * h; X = x * (.05 + .20 * t) + .01 * r.normal(); rr = .034 * np.sin(np.pi * (.12 + .86 * t)) + .006
        for a, b, d, e in zip(np.stack([t * 0 + X, y, z], 1)[:-1], np.stack([t * 0 + X, y, z], 1)[1:], rr[:-1], rr[1:]): c.cone(a, b, d * .75, e * .75, .004)
    def leg(x, p, rr):
        p = [(x, y, z) for y, z in p]; c.tube(p, rr, .03); q = V(*p[-1])
        for dx, dy in ((-.05, -.11), (0, -.14), (.05, -.11), (0, .09)): e = q + V(dx, dy, -.02); c.tube([q, (q + e) / 2 + V(0, 0, .012), e], [.022, .019, .015], .01); c.cone(e, e + V(dx * .3, dy * .3, -.02), .013, .003, .004)
        c.cone(V(*p[-2]) * .4 + q * .6, V(*p[-2]) * .4 + q * .6 + V(0, .07, .015), .014, .003, .006)
    leg(.10, [(-.02, .88), (-.12, .70), (-.03, .52), (-.17, .38)], [.12, .07, .034, .027]); leg(-.10, [(.10, .88), (.12, .70), (.28, .56), (.33, .37)], [.12, .07, .034, .027])
    for x in (-1, 1):   # folded wings, three rows of feathers
        c.ball((x * .15, .02, 1.06), (.045, .24, .13), euler(-14), k=.02)
        for row, (n_, y0, z0, ln, rr) in enumerate(((7, -.12, 1.14, .16, .030), (7, -.06, 1.08, .24, .030), (7, .02, 1.02, .34, .028))):
            for i in range(n_): a = V(x * (.178 + .006 * (2 - row)), y0 + i * .028, z0 - i * .020 + .03); b = a + V(-x * .02, ln * (.9 + .05 * i), .03 - .012 * i + .02 * row); c.tube([a, a * .5 + b * .5 + V(x * .010, 0, 0), b], [rr * .5, rr * .72, rr * .22], .003)
    c.ball((0, .06, 1.185), (.115, .16, .026), k=.012); c.tube([(-.10, .19, 1.16), (0, .215, 1.255), (.10, .19, 1.16)], [.014, .022, .014], .02)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); x, y, z = v.T
    # hackle and breast feathers: overlapping scales
    u, w = np.arctan2(x, -(y + .30)) * 9, z * 26 + y * 6; row = np.floor(w); q = (u + (row % 2) * .5) % 1 - .5; sc = (1 - (w % 1)) * np.sqrt(np.clip(1 - (q * 2) ** 2, 0, 1)); area = st(-.05, -.20, y) * st(1.56, 1.48, z) * st(.86, .95, z); v = v + n * (area * sc * .009)[:, None]; n = normals(v, f); p = proud(v, f, n)
    col = np.tile(hexc('#a8421f'), (len(v), 1)); col = mix(col, hexc('#d9a03c'), st(1.15, 1.35, z) * (y < -.2)); col = mix(col, hexc('#2a2620'), st(1.06, .95, z) * st(.1, -.1, y)); tail = (y > .30) & (z > .98); col[tail] = mix(np.tile(hexc('#12352f'), (tail.sum(), 1)), hexc('#2f7a66'), st(-.2, .5, noise(v[tail], .05, 3))); wing = (np.abs(x) > .155) & (z > .92) & (z < 1.25) & (y > -.2); col[wing] = mix(np.tile(hexc('#7a2416'), (wing.sum(), 1)), hexc('#1d3f5e'), st(.02, .16, y[wing])); A = lambda m, h: col.__setitem__(m, hexc(h))
    red = ((z > 1.672) & (y < -.29) & (np.abs(x) < .032)) | ((y < -.44) & (z < 1.578) & (z > 1.45) & (np.abs(x) < .055)); A(red, '#a3180f'); A((y < -.478) & (z > 1.565) & (z < 1.66), '#c99a3a'); A(z < .60, '#c99a3a'); A((z > 1.155) & (np.abs(y - .07) < .17) & (np.abs(x) < .12), '#24406a'); eye = np.min([np.linalg.norm(v - [s * .064, -.433, 1.641], axis=1) for s in (-1, 1)], 0) < .0135; c1, r1, _ = aged(v, n, p, col, 71, .40); c1[eye] = (.05, .03, .01); return v, f, dict(paint=c1), np.where(eye, .12, r1)


def hare():
    c = Clay((-.30, -1.0, .22), (.30, .85, 1.95), H); c.ball((0, .0, 1.0), (.145, .36, .155), euler(8)); c.ball((0, .25, 1.0), (.165, .23, .20), k=.07); c.ball((0, -.26, 1.05), (.125, .18, .155), k=.06); c.tube([(0, -.34, 1.12), (0, -.44, 1.27), (0, -.50, 1.36)], [.115, .085, .080], .05); c.ball((0, -.545, 1.385), (.078, .115, .085), euler(-18), k=.03); c.ball((0, -.645, 1.345), (.045, .052, .044), k=.03); c.ball((0, .50, 1.13), (.055, .07, .06), k=.03)
    for x in (-1, 1):
        c.ball((x * .034, -.64, 1.325), (.032, .04, .030), k=.015); c.ball((x * .066, -.575, 1.405), (.022, .028, .024), k=.012); c.ball((x * .075, -.580, 1.407), .0175, k=.002); t = np.linspace(0, 1, 10)
        for a, b, r0, r1 in [(V(x * (.035 + .05 * p), -.49 + .30 * p, 1.45 + .36 * p), V(x * (.035 + .05 * q), -.49 + .30 * q, 1.45 + .36 * q), .030 * np.sin(np.pi * (.22 + .74 * p)) + .004, .030 * np.sin(np.pi * (.22 + .74 * q)) + .004) for p, q in zip(t[:-1], t[1:])]: c.cone(a, b, r0, r1, .006)
        for p, q in zip(t[1:-2], t[2:-1]): c.cone(V(x * (.035 + .05 * p), -.522 + .30 * p, 1.47 + .36 * p), V(x * (.035 + .05 * q), -.522 + .30 * q, 1.47 + .36 * q), .017 * np.sin(np.pi * (.15 + .8 * p)), .017 * np.sin(np.pi * (.15 + .8 * q)), .004, 'sub')
    c.cone((0, -.695, 1.345), (0, -.68, 1.31), .004, .003, .003, 'sub')
    def leg(x, p, rr): p = [(x, y, z) for y, z in p]; c.tube(p, rr, .03); q = V(*p[-1]); [c.ball(q + V(dx, -.02, -.005), (.013, .026, .015), k=.006) for dx in (-.022, 0, .022)]
    leg(.08, [(-.26, .98), (-.38, .82), (-.58, .72), (-.70, .70)], [.085, .05, .032, .030]); leg(-.08, [(-.26, .98), (-.33, .80), (-.50, .64), (-.61, .60)], [.085, .05, .032, .030]); leg(.10, [(.26, 1.0), (.16, .82), (.50, .66), (.40, .47), (.32, .42)], [.15, .10, .045, .036, .036]); leg(-.10, [(.28, 1.0), (.26, .80), (.60, .72), (.62, .50), (.56, .43)], [.15, .10, .045, .036, .036])
    c.ball((0, .02, 1.155), (.105, .17, .026), k=.012); c.tube([(-.10, .165, 1.12), (0, .195, 1.225), (.10, .165, 1.12)], [.014, .022, .014], .02); c.tube([(-.08, -.12, 1.13), (0, -.145, 1.21), (.08, -.12, 1.13)], [.012, .019, .012], .02)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); fur = noise(v * [1, .3, 1], .012, 5, 2); v = v + n * (fur * .0018)[:, None]; x, y, z = v.T; hang = z - (.915 + .02 * np.cos(y * 50)); blank = np.where((np.abs(y) < .3) & (z > .8), np.minimum(hang, .215 - np.abs(y - .02)), -1); col_ = np.where((y < -.33) & (y > -.52), .022 - np.abs((z - 1.24) + (y + .42) * .9), -1); v = cloth_on(v, n, blank, .010); v = cloth_on(v, n, col_, .008, .005); n = normals(v, f); p = proud(v, f, n)
    col = np.tile(hexc('#a87c4a'), (len(v), 1)); col = mix(col, hexc('#e0d2b0'), st(.93, .84, z) * st(.3, 0., np.abs(y)) + st(.03, .0, np.abs(x)) * 0); col = mix(col, hexc('#5a3d22'), st(1.62, 1.78, z)); A = lambda m, h: col.__setitem__(m, hexc(h)); A(blank > 0, '#5a2350'); A((blank > 0) & (blank < .02), '#c89a3a'); star = (np.hypot((y * 12) % 1 - .5, (z * 12) % 1 - .5) < .17) & (blank > .03); A(star, '#e0c878'); A((z > 1.125) & (np.abs(y - .02) < .19) & (blank > 0) & (np.abs(x) < .11), '#5a2c18'); A(col_ > 0, '#b32b1e'); eye = np.min([np.linalg.norm(v - [s * .075, -.580, 1.407], axis=1) for s in (-1, 1)], 0) < .0185; c1, r1, _ = aged(v, n, p, col, 81, .43); c1[eye] = (.06, .03, .01); return v, f, dict(paint=c1), np.where(eye, .1, r1)


def onion_shell(v, seed=0, girth=1.):
    """Onion skin seen on screen: papery, streaked from root to neck, torn to paler layers."""
    x, y, z = v.T; a = np.arctan2(x, y); q = np.stack([np.sin(a), np.cos(a), z * .12 / girth], 1); s = noise(q, .035, seed, 3) * .5 + .5; m = noise(q * [1, 1, 3], .5, seed + 1, 4); c = mix(hexc('#6e3410'), hexc('#c88a3e'), s); c = mix(c, hexc('#d8b67a'), st(.05, .12, m) * .75); return mix(c, hexc('#4a2410'), np.exp(-(np.abs(m - .06) / .018) ** 2) * .8), m


def coach():
    """An onion big enough to ride in: open sides, a bench across each end."""
    c = Clay((-.62, -.98, .10), (.62, .98, 1.86), .0045); c.ball((0, 0, .80), (.56, .80, .62)); c.cone((0, 0, 1.25), (0, .02, 1.62), .26, .055, .16); c.cone((0, 0, .30), (0, 0, .20), .30, .16, .1); c.ball((0, 0, .84), (.51, .75, .56), k=.01, op='sub')
    for t, l in ((0, .2), (1.6, .15), (3.2, .22), (4.6, .16)): e = V(.03 * np.cos(t), .02 + .03 * np.sin(t), 1.58); c.tube([e, e + V(.05 * np.cos(t), .05 * np.sin(t), l * .6), e + V(.16 * np.cos(t), .16 * np.sin(t), l)], [.030, .020, .005], .02)
    for x in (-1, 1): c.ball((x * .50, 0, 1.00), (.30, .40, .36), k=.02, op='sub'); c.tube([(x * .475, .41 * np.cos(q), 1.0 + .36 * np.sin(q)) for q in np.linspace(0, TAU, 40)], [.022] * 40, .01)
    c.f = np.minimum(c.f, 9); 
    for y in (-1, 1): c.muscle((-.36, y * .40, .62), (.36, y * .40, .62), .17, .06, .02); c.muscle((-.34, y * .57, .86), (.34, y * .57, .86), .05, .18, .02)
    c.ball((0, 0, .42), (.42, .60, .08), k=.03)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); a = np.arctan2(v[:, 0], v[:, 1]); outer = (((v - [0, 0, .8]) / [.535, .775, .59]) ** 2).sum(1) > 1; q = np.stack([np.sin(a), np.cos(a), v[:, 2] * .1], 1); v = v + n * (outer * noise(q, .05, 3, 3) * .006)[:, None]; col, m = onion_shell(v, 5); v = v + n * (outer * st(.05, .10, m) * -.005)[:, None]; n = normals(v, f); p = proud(v, f, n)
    A = lambda k, h: col.__setitem__(k, hexc(h)); A(~outer & (v[:, 2] < 1.9), '#8d1f1c'); ring = np.zeros(len(v), bool); r_ = np.hypot(v[:, 1] / .41, (v[:, 2] - 1.0) / .36); ring = (np.abs(r_ - 1) < .075) & (np.abs(np.abs(v[:, 0]) - .475) < .06); A(ring, '#c89a3a'); g = st(1.52, 1.66, v[:, 2]); col = mix(col, hexc('#5c7034'), g); c1, r1, _ = aged(v, n, p, col, 91, .36); return v, f, dict(paint=c1), r1


from lib import TAU
ALL = dict(horse_a=lambda: horse('a'), horse_b=lambda: horse('b'), pig=pig, cockerel=cockerel, hare=hare, coach=coach)
ALL = {k: (lambda g: (setattr(g, '__module__', __name__), g)[1])(v) for k, v in ALL.items()}


def load(name): return carve(name.replace('_', '-'), ALL[name], dict(coach=5200).get(name, 4400))


if __name__ == '__main__':
    import sys
    for k in sys.argv[1:] or ALL: load(k)
