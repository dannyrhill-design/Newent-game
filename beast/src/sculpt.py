"""Sculpts the high-detail Beast. Usage: sculpt.py body|head [voxel_mm]. Writes work/<part>_hi.npz with paint."""
import sys, numpy as np
from sdf import *
from shape import *
part = sys.argv[1] if len(sys.argv) > 1 else ''; h = float(sys.argv[2]) / 1000 if len(sys.argv) > 2 else (.0025 if part == 'body' else .0014)

def flow(v, n):
    """Which way the hair lies: down the body, along the arms."""
    s = np.sign(v[:, 0]); ax = np.abs(v[:, 0]); a = J['wrist'] - J['elbow']; a = a / np.linalg.norm(a); w = (smooth(.27, .40, ax) * smooth(.95, 1.02, v[:, 2] + .3 * smooth(.4, .6, ax)))[:, None]
    g = (1 - w) * np.stack([s * .22 * smooth(.02, .1, ax), .10 + 0 * s, -np.ones_like(s)], 1) + w * np.stack([s * a[0], a[1] + 0 * s, a[2] + 0 * s], 1)
    g = g + .55 * (np.stack([noise(v, 6, k, 2) for k in (201, 202, 203)], 1) - .5); g = g - n * (g * n).sum(1)[:, None]; return (g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)).astype(np.float32)

def headflow(v, n):
    """Head space: back from the snout over the skull, down the cheeks."""
    g = np.stack([np.sign(v[:, 0]) * .25 * smooth(.02, .08, np.abs(v[:, 0])), .75 + 0 * v[:, 0], -.25 - .9 * smooth(.05, .1, np.abs(v[:, 0]))], 1) + .5 * (np.stack([noise(v, 12, k, 2) for k in (204, 205, 206)], 1) - .5); g = g - n * (g * n).sum(1)[:, None]; return (g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)).astype(np.float32)

def locks(v, G, seed, across=95., along=13., quant=5):
    """Matted locks: ropes of hair stuck together. Height 0..1, sharp gaps between ropes; directions snap to a few so the ropes run straight."""
    out = np.zeros(len(v), np.float32); tot = np.zeros(len(v), np.float32); rng = np.random.default_rng(1); C = G[rng.choice(len(G), 4000)]
    from scipy.cluster.vq import kmeans2; C = kmeans2(C.astype(float), 18, seed=2, minit='++')[0]; C /= np.linalg.norm(C, axis=1, keepdims=True); D = G @ C.T.astype(np.float32); top = np.argsort(-D, 1)[:, :2]
    for k in range(2):
        g = C[top[:, k]].astype(np.float32); w = np.clip(np.take_along_axis(D, top[:, [k]], 1)[:, 0] - np.sort(D, 1)[:, -3], 1e-4, None) ** 1.5
        p = (v * g).sum(1)[:, None]; q = (v - p * g) * across + g * p * along + 7 * top[:, [k]]; q = q + 1.1 * (noise(v, 26, seed + 9, 2)[:, None] - .5) * np.array([1, -1, 1], np.float32)
        a = np.abs(2 * noise(q, 1., seed, 1) - 1) ** .55; fine = np.abs(2 * noise(q * np.float32(3.1), 1., seed + 1, 1) - 1) ** .7; h = .72 * a + .28 * fine; out += w * h; tot += w
    return out / tot, None

def pelt(v, G, lk, shade):
    """Oily, dirty black-brown hair; shared by body and head so that they match."""
    a = noise(v, 5, 31, 4)[:, None]; b = noise(v, 24, 32, 3)[:, None]; col = np.array([.020, .0175, .0165]) * (1 - a) + np.array([.046, .037, .030]) * a; col = col * (.35 + 1.0 * lk[:, None]) * (.7 + .6 * b) * shade
    mud = smooth(.60, .74, noise(v, 8, 55, 4))[:, None]; col = col * (1 - .5 * mud) + .5 * mud * np.array([.050, .038, .026]) * (.4 + lk[:, None]); return col, np.clip(.50 - .20 * lk + .22 * mud[:, 0] - .08 * (b[:, 0] - .5), .22, .8)

def body():
    c = Clay((0, -.42, 0), (1.13, .44, 1.95), h); j = J
    # torso: barrel chest on a thick waist
    c.ball((0, .065, 1.49), (.250, .185, .245), euler(8), .05); c.ball((0, .045, 1.24), (.185, .135, .21), None, .08); c.ball((0, .055, 1.05), (.185, .135, .12), None, .07)
    c.cone((0, .1, 1.62), (0, .035, 1.88), .165, .128, .08)
    c.muscle((.035, .12, 1.88), (.285, .09, 1.69), .098, .082, .06); c.ball((.14, .205, 1.56), (.115, .055, .15), euler(0, 0, -14), .035); c.muscle((.045, .20, 1.62), (.05, .165, 1.12), .045, .045, .03)     # traps, shoulder blade, back columns
    c.muscle((.045, -.105, 1.555), (.265, -.015, 1.625), .112, .068, .018, (0, 1, 0)); c.muscle((.04, -.105, 1.49), (.225, -.05, 1.53), .082, .06, .016)                      # pecs
    c.muscle((.235, .11, 1.56), (.135, .10, 1.17), .062, .09, .04)                                                                          # lats
    c.cone((.02, -.045, 1.68), (.26, .025, 1.715), .018, .017, .02)
    for z, w in ((1.36, .046), (1.285, .046), (1.21, .044), (1.13, .042)): c.ball((.044, -.098 + (1.36 - z) * .03, z), (w * 1.0, .022, .042), None, .020)
    c.muscle((.155, -.01, 1.36), (.165, .02, 1.08), .046, .075, .025)
    # arm
    S, E, W = j['shoulder'], j['elbow'], j['wrist']; L = lambda a, b, t, o=(0, 0, 0): a + (b - a) * t + np.array(o)
    c.ball(S + (.012, -.005, .0), (.125, .122, .135), euler(0, -35), .02); c.muscle(L(S, E, -.02, (.016, 0, .03)), L(S, E, .52, (.018, 0, .018)), .108, .098, .02)
    c.cone(S, E, .085, .066, .03); c.muscle(L(S, E, .22, (-.014, -.050, -.014)), L(S, E, .94, (-.008, -.030, -.008)), .074, .070, .014); c.muscle(L(S, E, .1, (0, .052, 0)), L(S, E, .84, (.004, .044, .004)), .080, .068, .014)
    c.ball(E + (.004, .030, .004), .036, None, .02)
    c.cone(E, W, .060, .043, .03); c.muscle(L(E, W, -.10, (.026, -.028, .022)), L(E, W, .66, (.010, -.012, .010)), .070, .060, .016); c.muscle(L(E, W, .0, (-.016, .020, -.016)), L(E, W, .68, (-.006, .010, -.006)), .068, .056, .016)
    # hand
    c.ball(W, (.040, .044, .04), frame(HF, HS), .02); c.ball(W + HF * .055, (.056, .033, .064), np.stack([HS, HN, HF], 1).astype(np.float32), .025)
    for n, p in hand_digits().items():
        r = [.0265, .0215, .0185, .015] if n != 'rear' else [.027, .0215, .019, .0155]
        c.tube(p[:4], r, .012); [c.ball(q, q_r, None, .008) for q, q_r in ((p[1], .0245), (p[2], .0212))]
        if n != 'rear': c.cone(W - HN * .018, p[1] - HN * .019, .009, .007, .009)
    # leg
    H, K, A, B = j['hip'], j['knee'], j['hock'], j['ball']
    c.cone(H, K, .115, .068, .04); c.ball((.115, .125, 1.0), (.105, .095, .125), None, .03)
    c.muscle(L(H, K, .0, (.030, -.042, 0)), L(H, K, .96, (.026, -.018, 0)), .100, .090, .018); c.muscle(L(H, K, .05, (-.03, -.03, 0)), L(H, K, .97, (-.030, -.012, .01)), .068, .070, .016); c.muscle(L(H, K, .05, (0, .072, 0)), L(H, K, 1.0, (0, .052, .0)), .096, .078, .018)
    c.ball(K + (0, -.040, .005), (.042, .032, .046), None, .018)
    c.cone(K, A, .062, .036, .03); c.muscle(L(K, A, -.04, (-.020, .050, .0)), L(K, A, .74, (-.008, .028, 0)), .058, .054, .016); c.muscle(L(K, A, .0, (.028, .044, .0)), L(K, A, .66, (.010, .024, 0)), .054, .050, .016)
    c.cone(L(K, A, .5, (0, .045, 0)), A + (0, .028, .01), .020, .017, .016); c.cone(L(K, A, .05, (0, -.040, 0)), L(K, A, .95, (0, -.024, 0)), .024, .018, .02)
    c.ball(A + (0, .014, 0), (.038, .044, .04), None, .018); c.cone(A, B, .036, .036, .025); c.cone(A + (0, .026, -.01), B + (0, .02, -.01), .018, .016, .014)
    c.ball(B + (0, -.005, -.010), (.054, .058, .040), None, .02)
    for n, p in foot_digits().items():
        r = [.033, .0265, .0235, .0185] if n != 'rear' else [.030, .024, .0215, .018]
        c.tube(p[:4], r, .014); [c.ball(q, q_r, None, .008) for q, q_r in ((p[1], .0295), (p[2], .0258))]
        if n != 'rear': c.cone(L(A, B, .3, (0, -.028, 0)), p[1] + (0, 0, .020), .010, .008, .01)
    v, f = biggest(*c.mirror().mesh()); n = normals(v, f); ax = np.abs(v[:, 0]); z = v[:, 2]; d = np.zeros(len(v), np.float32)
    bare = np.maximum(smooth(.24, .10, z), smooth(.90, .97, ax)); hairy = 1 - bare
    G = flow(v, n); lk, tip = locks(v, G, 3); d += hairy * (.0105 * (lk - .55)) + bare * (.004 * (noise(v, (60, 60, 60), 3, 3) - .5) - .0014 * smooth(.8, 1, 1 - np.abs(2 * noise(v, 60, 5, 2) - 1)))
    v = v + n * d[:, None]; n = normals(v, f)
    col, rough = pelt(v, G, lk, 1); b = noise(v, 22, 32, 3)
    skin = np.array([.040, .033, .029]) * (.5 + b[:, None]); col = col * hairy[:, None] + skin * bare[:, None]; rough = rough * hairy + (.42 - .12 * b) * bare
    # blood soaked down from the cut neck
    run = noise(v, (46, 46, 3.2), 61, 2); edge = 1.66 - .55 * smooth(.46, .80, run); bl = np.clip(smooth(-.03, .02, z - edge) * smooth(.15, .05, ax) * smooth(-.02, -.07, v[:, 1]) + smooth(1.76, 1.81, z) * .8, 0, 1)
    col = col * (1 - .7 * bl[:, None]) + .7 * bl[:, None] * np.array([.050, .005, .0045]) * (.45 + b[:, None]); rough = rough * (1 - .4 * bl) + .24 * .4 * bl
    return v, f, col, rough, hairy

def head():
    c = Clay((-.24, -.36, -.22), (.24, .20, .19), h)
    for s in (1, -1):
        c.ball((0, .035, .055), (.112, .115, .10), None, .03) if s > 0 else None
        c.ball((s * .062, .0, -.035), (.062, .098, .088), None, .04); c.ball((s * .066, -.045, -.062), (.042, .062, .05), None, .03)        # jowls
        c.ball((s * .062, -.085, .012), (.036, .055, .036), None, .03); c.cone((s * .024, -.140, .088), (s * .092, -.098, .101), .018, .015, .022)          # cheekbone, brow
    c.cone((0, -.04, .050), (0, -.255, -.006), .074, .0445, .05); c.ball((0, -.2, -.012), (.054, .07, .034), None, .03)                              # muzzle
    c.ball((0, -.283, -.004), (.050, .017, .041), euler(-12), .012); c.ball((0, -.297, -.004), (.040, .012, .031), euler(-12), .008, 'sub')            # snout disc
    c.ball((0, -.289, -.004), (.043, .012, .034), euler(-12), .006)
    for s in (1, -1): c.ball((s * .0185, -.303, -.002), (.0105, .024, .0135), euler(0, s * 18), .006, 'sub')
    # slack lower jaw, hung open about 17 degrees
    R = euler(17); P = np.array([0, .0, -.052]); jw = lambda *p: R @ (np.array(p) - P) + P
    c.cone(jw(0, -.03, -.095), jw(0, -.215, -.078), .052, .030, .03); c.ball(jw(0, -.222, -.076), (.031, .026, .022), R, .02)
    for s in (1, -1): c.cone(jw(s * .062, .01, -.09), jw(s * .02, -.215, -.074), .034, .022, .025)
    # mouth hollow
    c.cone((0, -.05, -.072), jw(0, -.275, -.050), .018, .030, .010, 'sub'); [c.cone((s * .028, -.065, -.066), jw(s * .022, -.27, -.046), .008, .021, .010, 'sub') for s in (1, -1)]
    # ears: broad, limp, thin; one torn
    for s in (1, -1):
        e0 = np.array([s * .078, .055, .118]); mid = np.array([s * .135, .035, .128]); tip = np.array([s * .185, -.035, .058]) if s > 0 else np.array([s * .182, .0, .020])
        up = (0, -.75, .65)
        for a, b, w0, w1 in ((e0, mid, .045, .062), (mid, (mid + tip) / 2, .062, .048), ((mid + tip) / 2, tip, .047, .010)):
            for t in np.linspace(0, 1, 5): q = a + (b - a) * t; w = w0 + (w1 - w0) * t; c.ball(q, (w, .0085, .024), frame(b - a, up)[:, [0, 1, 2]], .012)
        for t in np.linspace(.1, .75, 9): q = e0 + (mid - e0) * min(1, t * 2) if t < .5 else mid + (tip - mid) * (t - .5) * 1.7; fr = frame(tip - e0, up); nn = fr[:, 1] * np.sign(fr[:, 1] @ np.array([0, -.8, .3])); c.ball(q + nn * .012, (.026 * (1 - .5 * t), .0062, .02), fr, .012, 'sub')
    c.ball((-.178, .035, .062), (.02, .03, .016), euler(0, 30, 20), .004, 'sub')
    # eyes: human lids round a socket
    for s in (1, -1):
        e = EYE * (s, 1, 1); c.ball(e + (0, .010, 0), .038, None, .018); c.ball(e + (s * -.002, -.016, 0), (.029, .018, .021), euler(0, s * 8, s * 14), .010, 'sub')
        c.ball(e + (s * -.026, -.034, .002), (.017, .030, .017), euler(0, 0, s * -12), .016, 'sub'); c.ball(e, EYE_R + .0042, None, .006)
        c.ball(e + (s * .0025, -.025, .0005), (.0180, .016, .0112), euler(0, s * 7, s * 8), .003, 'sub'); c.ball(e, EYE_R + .0004, None, .001, 'sub')
        c.tube([e + (s * -.021, -.020, .0125), e + (0, -.0250, .0195), e + (s * .023, -.012, .0195)], [.004, .0058, .004], .009)                     # upper fold
        c.tube([e + (s * -.018, -.020, -.019), e + (0, -.0225, -.0225), e + (s * .021, -.013, -.018)], [.003, .0045, .003], .009)                   # bag
    # neck: cut off raggedly
    c.cone((0, .07, -.02), (0, .115, -.17), .098, .094, .05)
    v, f = c.mesh(); v, f = biggest(v, f)
    cutp = (v @ np.array([0, .36, -.93])); lim = .118 + .035 * noise(v * (1, 1, 0) , 26, 71, 3) + .012 * np.sin(np.arctan2(v[:, 0], v[:, 1] - .09) * 3)
    n = normals(v, f); ax = np.abs(v[:, 0]); d = np.zeros(len(v), np.float32)
    muz = smooth(-.10, -.15, v[:, 1]) if False else smooth(.09, .16, -v[:, 1])
    top = smooth(-.01, .03, v[:, 2]); eyed = np.minimum(*[np.linalg.norm(v - EYE * (s, 1, 1), axis=1) for s in (1, -1)]); lid = smooth(.028, .045, eyed)
    d += .0042 * top * muz * lid * smooth(-.275, -.25, v[:, 1]) * (np.sin((v[:, 1] + .010 * noise(v, 20, 72) + .10 * ax) / .0165 * 2 * np.pi) * .5 - .2)     # snout wrinkles
    fore = smooth(.075, .10, v[:, 2]) * smooth(.07, .02, ax) * smooth(.04, -.02, v[:, 1]); d += .0035 * fore * np.sin((v[:, 2] - v[:, 1] * .5 + .008 * noise(v, 18, 73)) / .017 * 2 * np.pi)
    cr = 1 - np.abs(2 * noise(v + .012 * noise(v, 30, 74)[:, None], (52, 40, 52), 75, 2) - 1); d -= .0012 * smooth(.8, 1, cr) * lid
    d += .0022 * (noise(v, 38, 76, 3) - .5) * (.3 + .7 * lid); por = noise(v, 420, 77); d -= .00055 * smooth(.62, .8, por) * lid
    # knife cuts
    cuts = [((.085, -.075, .012), (.055, -.195, .008), .0055), ((-.05, -.02, .150), (-.098, -.075, .085), .005), ((-.088, -.03, -.03), (-.075, -.12, -.055), .0045)]; wound = np.zeros(len(v), np.float32); shorn = wound.copy()
    for a, b, w in cuts:
        a, b = V(*a), V(*b); t = np.clip((v - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); q = np.linalg.norm(v - (a + t[:, None] * (b - a)), axis=1); q = np.linalg.norm(np.cross(v - a, (b - a) / np.linalg.norm(b - a)) - np.cross(((v - a) * n).sum(1)[:, None] * n, (b - a) / np.linalg.norm(b - a)), axis=1) + 9 * ((t <= 0) | (t >= 1)) + 9 * (q > .05)
        ww = w * np.sin(np.pi * np.clip(t, .02, .98)) ** .6 * (1 + .5 * (noise(v, 90, 78) - .5)); g = smooth(1.0, .35, q / ww) * (q < ww * 1.01); d -= .006 * g; d += .0016 * smooth(2.1, 1.2, q / ww) * (q > ww); wound = np.maximum(wound, smooth(1.35, .8, q / ww)); shorn = np.maximum(shorn, smooth(5.5, 3., q / ww))
    lipz = np.minimum(*[np.linalg.norm((v - V(0, -.17, zz)) / (1.1, 1.75, .55), axis=1) for zz in (-.05, -.075)])
    hairy = smooth(.036, .058, eyed) * smooth(-.205, -.13, v[:, 1] - .10 * smooth(-.02, -.08, v[:, 2]) * 0) * smooth(.070, .088, lipz) * (1 - .8 * smooth(.095, .125, ax) * smooth(.0, -.5, n[:, 1]) * (v[:, 2] > .0)); hairy = np.clip(hairy, 0, 1) * (1 - shorn)
    G = headflow(v, n); lk, _ = locks(v, G, 13, 120., 17.); d += hairy * .0068 * (lk - .5) * (1 - wound)
    v = v + n * d[:, None]
    # paint: the same oily dark hide as the body, hair everywhere but the snout, lids, lips and inside the ears
    b = noise(v, 45, 82, 3)[:, None]; mix = lambda col, m, k: col * (1 - m[:, None]) + m[:, None] * np.array(k)
    skin = (np.array([.062, .046, .040]) * noise(v, 9, 81, 4)[:, None] + np.array([.036, .031, .030]) * (1 - noise(v, 9, 81, 4)[:, None])) * (.55 + .9 * b); skin = mix(skin, .5 * smooth(.8, 1, cr), (.014, .010, .009)); fur_c, fur_r = pelt(v, G, lk, 1); hv = hairy[:, None]
    col = skin * (1 - hv) + fur_c * hv; rough = (.40 - .12 * b[:, 0]) * (1 - hairy) + fur_r * hairy
    col = mix(col, .75 * smooth(.036, .024, eyed), (.085, .020, .018)); rough -= .15 * smooth(.039, .025, eyed)                                                          # sore eye rims
    disc = smooth(-.274, -.284, v[:, 1]) * (v[:, 2] > -.06); col = mix(col, .7 * disc, (.105, .055, .050)); rough -= .16 * disc
    nos = np.minimum(*[np.linalg.norm((v - V(s * .0185, -.298, -.002)) / (1, 2, 1.2), axis=1) for s in (1, -1)]); col = mix(col, smooth(.013, .007, nos), (.05, .006, .006))
    cav = np.full(len(v), 1.); caps = [((0, -.05, -.072), jw(0, -.275, -.050), .018, .030)] + [((q * .028, -.065, -.066), jw(q * .022, -.27, -.046), .008, .021) for q in (1, -1)]
    for a0, b0, ra, rb in caps: a0 = V(*a0); ba = V(*b0) - a0; t = np.clip((v - a0) @ ba / (ba @ ba), 0, 1); cav = np.minimum(cav, np.linalg.norm(v - a0 - t[:, None] * ba, axis=1) - (ra + (rb - ra) * t))
    mouth = smooth(.0045, .0015, cav + .003 * (noise(v, 70, 91) - .5)); col = mix(col, .6 * smooth(.012, .003, cav), (.10, .040, .038)); col = mix(col, mouth, (.065, .013, .013)); rough = rough * (1 - mouth) + .25 * mouth
    drip = noise(v, (75, 40, 5), 87, 2); under = smooth(-.03, -.06, v[:, 2]) * smooth(.57, .70, drip + .08 * smooth(-.09, -.16, v[:, 2])); under = np.maximum(under * (1 - mouth) * .9, smooth(.030, .012, nos) * smooth(.4, .55, drip) * (v[:, 2] < -.004)); col = mix(col, under, (.055, .006, .006)); rough = rough * (1 - under) + .22 * under
    col = mix(col, wound, (.095, .008, .008)); rough = rough * (1 - wound) + .20 * wound
    trail = np.zeros(len(v))
    for a0, b0, _ in cuts:
        t = np.clip((v[:, 1] - b0[1]) / (a0[1] - b0[1]), 0, 1); zc = b0[2] + (a0[2] - b0[2]) * t; ok = (np.sign(v[:, 0]) == np.sign(a0[0])) & (v[:, 1] > min(a0[1], b0[1])) & (v[:, 1] < max(a0[1], b0[1])) & (ax > .03); ln = .02 + .09 * noise(v * (0, 1, 0), 110, 88); trail = np.maximum(trail, ok * smooth(0, .004, zc - v[:, 2]) * smooth(1, .7, (zc - v[:, 2]) / ln) * smooth(.45, .6, noise(v * (0, 1, 0), 150, 89)))
    col = mix(col, .9 * trail * lid, (.06, .006, .006)); rough = rough * (1 - trail) + .25 * trail
    rim = smooth(-.030, -.004, cutp - lim + .012 * noise(v, 60, 90)); col = mix(col, rim, (.075, .008, .008)); rough = rough * (1 - rim) + .25 * rim
    keep = cutp < lim; kf = keep[f].all(1); f = f[kf]; u = np.unique(f); m = np.full(len(v), -1); m[u] = np.arange(len(u)); f = m[f].astype(np.int32); v, col, rough = v[u], col[u], rough[u]
    v = to_world(v); return v.astype(np.float32), f, col, rough, hairy[u]

if __name__ == '__main__':
    v, f, col, rough, fur = body() if part == 'body' else head()
    np.savez(f'work/{part}_hi.npz', v=v, f=f, col=np.clip(col, 0, 1).astype(np.float32), rough=np.clip(rough, .05, 1).astype(np.float32), fur=np.asarray(fur, np.float32))
    print(part, len(v), len(f), v.min(0), v.max(0))
