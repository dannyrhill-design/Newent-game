"""The ruined birds of prey centre: python mews.py [object ...]"""
import sys, numpy as np
import lib, surfaces, owls, sculpt
from lib import *
from surfaces import st, Image, S
from fayre import boards, torn, CREAM, GREEN, RED

Ca = 'cabin/files/cabin-latin-700-normal'; IM = 'im-fell-english/files/im-fell-english-latin-400-normal'; SIGN = {}
def _rows():
    rows = []
    def put(name, x, y, w, h, g, words): SIGN[name] = (x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024, w / h); rows.append(((x, y, x + w - 1, y + h - 1), g, words))
    c, k = '#e9dfc4', '#1d2a22'
    put('main', 0, 0, 1024, 420, '#2f4a3a', [('BIRDS OF PREY', IM, 150, c, None, .27, 0), ('CENTRE', IM, 130, c, None, .60, 0), ('FLYING DISPLAYS DAILY  11.30  2.00  4.15', Ca, 40, '#d9b45a', None, .87, 0)]); put('feed', 0, 420, 1024, 170, c, [('DO NOT FEED', Ca, 120, '#9c2a1e', None, .5, 0)])
    for i, (a, b) in enumerate((('BARN OWL', 'Tyto alba'), ('EAGLE OWL', 'Bubo bubo'), ('TAWNY OWL', 'Strix aluco'), ('SNOWY OWL', 'Bubo scandiacus'), ('GREAT GREY OWL', 'Strix nebulosa'), ('NOT YET NAMED', 'keep back'))): put(f'n{i}', (i % 2) * 512, 590 + (i // 2) * 140, 512, 140, c, [(a, Ca, 58, k, None, .36, 0), (b, IM, 44, k, None, .74, 0)])
    return rows
_R = _rows(); surface('mews-signs', lambda: surfaces.lettered(_R, (1024, 1024)), 1.); CREDIT = 'Made in Blender for Newent in 3D. Slates from Poly Haven (CC0). Letters: Cabin and IM Fell English (SIL Open Font Licence).'


def _iris():
    """An owl's eye: v is measured out from the middle of the pupil."""
    r = 1 - surfaces.Y; a = surfaces.X; f = surfaces.N(110, 6, 1, 2); c = surfaces.mix((.98, .62, .10), (.85, .30, .03), st(.22, .50, r)); c = c * (.62 + .55 * f)[..., None]; c = c * (1 - st(.44, .52, r))[..., None]; c = c * st(.165, .185, r)[..., None]; c = np.where((r > .52)[..., None], np.array([.02, .018, .015]), c); return surfaces.u8(c), None, surfaces.orm(.06)
surface('eyes', _iris, 1., emissiveFactor=[.8, .8, .8], glow=True)


def sign(name, w, h=None): x0, y0, x1, y1, r = SIGN[name]; return card(w, h or w / r, (x0, y0, x1, y1)).at((0, -.017, 0))


# ---------- the birds ----------
def owl(kind):
    def b():
        k = owls.KINDS[kind]; H = k['height']; n = Node(f'owl-{kind}', height=H, solid=dict(shape='cylinder', radius=.2 * H, height=H)); n.add(owls.load(f'{kind}-body')['paint'], sculpt.piece(f'{kind}-body')); h = n.kid(Node('head', owls.NECK * H)); h.add(owls.load(f'{kind}-head')['paint'], sculpt.piece(f'{kind}-head'))
        rx, ry, rz = k['head']; er = k['eye']; ex, ey, ez = k['disc'][0] * .80, -.02 - ry * .80, .806; r = er * 1.02 * H
        for s, nm in ((1, 'l'), (-1, 'r')):  # its own left is +x
            p = (np.array([s * ex, ey + er * .42, ez]) - owls.NECK) * H; q = L.far; a = np.linspace(0, TAU, 9 if q else 25); t = np.linspace(0, 1, 5 if q else 13); T_, A_ = np.meshgrid(t, a, indexing='ij'); w = T_ * np.pi * .62; P = np.stack([r * np.sin(w) * np.cos(A_), -r * np.cos(w), r * np.sin(w) * np.sin(A_)], -1); m = grid(P, uv=np.stack([A_ / TAU, T_], -1)); m.n = m.v / r; m = agree(m); L.small, keep = 0, L.small; h.add('eyes', m.at(p, rot(z=s * 10)))
            lid = h.kid(Node(f'lid-{nm}', p)); g = np.linspace(rad(26), rad(172), 5 if q else 12); u = np.linspace(-1, 1, 7 if q else 15); G, U = np.meshgrid(g, u, indexing='ij'); R_ = r * 1.09; c = np.sqrt(np.maximum(1 - (U * .97) ** 2, 0)); m = grid(np.stack([R_ * U * .97, -R_ * c * np.cos(G), R_ * c * np.sin(G)], -1)); m = m if (m.n * m.v).sum() > 0 else M(m.v, -m.n, m.uv, m.f[:, ::-1]); lid.add('cloth', m.both(), col=k['disc_c'][1]); L.small = keep
        return n
    b.shade = dict(rays=24, ground=False, reach=.12, strength=.55, damp=0); return b


# ---------- perches ----------
def perch_block():
    n = Node('perch-block', perch=1.0, solid=dict(shape='cylinder', radius=.2, height=1.)); n.add('timber', lathe([(.155, -.02), (.165, .02), (.16, .16), (.15, .19)], 18).at((0, 0, .80)), lathe([(.04, .1), (.045, .82)], 10)); n.add('canvas', lathe([(.155, .955), (.17, .965), (.172, .99), (.12, 1.0), (0, 1.0)], 18, True), col='#56703f'); n.add('rust', lathe([(.024, -.3), (.024, .12)], 8), tube([(.17 * np.cos(a), .17 * np.sin(a), .90) for a in np.linspace(0, TAU, 21)], .006, 5), tube([(-.17, -.02, .90), (-.20, -.04, .86), (-.19, -.05, .81), (-.18, -.04, .86)], .005, 5)); n.add('hessian', tube([(-.19, -.05, .81), (-.24, -.09, .55), (-.22, -.16, .2), (-.30, -.24, .02), (-.42, -.20, .01)], .006, 5)); return n


def perch_bow():
    n = Node('perch-bow', perch=.60, solid=solid_box(.9, .6, .1)); a = np.linspace(np.pi, 0, 25); n.add('rust', tube(np.stack([.42 * np.cos(a), a * 0, .16 + .41 * np.sin(a)], 1), .013, 8), rod((-.42, 0, -.25), (-.42, 0, .18), .013), rod((.42, 0, -.25), (.42, 0, .18), .013), rod((-.42, 0, .10), (.42, 0, .10), .010)); b = a[7:18]; n.add('hessian', tube(np.stack([.42 * np.cos(b), b * 0, .16 + .415 * np.sin(b)], 1), .026, 10)); n.add('rust', tube([(.05 * np.cos(t) + .1, .05 * np.sin(t), .10) for t in np.linspace(0, TAU, 14)], .005, 5)); return n


def perch_stump():
    n = Node('perch-stump', perch=.72, solid=dict(shape='cylinder', radius=.26, height=.72)); m = lathe([(.42, -.15), (.34, 0), (.27, .12), (.235, .35), (.24, .62), (.25, .70), (.23, .72), (0, .715)], 30); n.add('timber', m.bend(lambda v: v * np.c_[1 + .16 * np.sin(5 * np.arctan2(v[:, 1], v[:, 0]) + 1)[:, None] * np.ones((1, 2)), np.ones(len(v))] + noise(v, .15, 3, 3)[:, None] * [.02, .02, .0]), col='#b8a890'); return n


# ---------- buildings ----------
def bay(n, x0, w, d, h, seed, gone, base=True):
    """One flight: posts, rails and rusted wire, boarded at the back and half the sides."""
    q = np.random.default_rng(seed); x1 = x0 + w; f, b = -d / 2, d / 2; P = lambda x, y, z: np.array([x, y, z])
    n.add('timber', *[beam(P(x, y, -.25), P(x + q.normal(0, .015), y, z), .09, .09, (0, 1, 0), bev=.008, seed=seed + i) for i, (x, y, z) in enumerate(((x0, f, h), (x1, f, h), (x0, b, h - .35), (x1, b, h - .35)))]); n.add('timber', beam(P(x0, f, h), P(x1, f, h), .06, .12, sag=.03, seed=seed), beam(P(x0, b, h - .35), P(x1, b, h - .35), .06, .12, seed=seed + 1), beam(P(x0, f, .9), P(x1, f, .9), .05, .09, seed=seed + 2), *[beam(P(x, f - .15, h + .09), P(x, b + .15, h - .28), .06, .10, seed=seed + 3 + i, sag=.02) for i, x in enumerate(np.linspace(x0, x1, 4))])
    n.add('timber', *[m.at(((x0 + x1) / 2, f, 0)) for m in boards(int(w / .15), w - .1, .86, .02, seed=seed + 5, gone=gone * .6)], *[m.at(((x0 + x1) / 2, b, 0)) for m in boards(int(w / .16), w - .06, h - .4, .02, seed=seed + 6, gone=gone * .25)])
    def wire(u, v): return np.stack([x0 + .05 + u * (w - .1), f - .035 + .10 * np.sin(u * np.pi) * np.sin(v * np.pi) * q0 + .03 * noise(np.stack([u, v, u * 0], -1).reshape(-1, 3), .3, seed).reshape(u.shape), .92 + v * (h - 1.0)], -1)
    q0 = q.uniform(-.6, 1.2); m = sheet(wire, 24, 20); m.uv = m.v[:, [0, 2]] - [x0, 0]; hole = np.linalg.norm((m.v - P(x0 + w * q.uniform(.35, .65), f, h * .62)) * [1, 0, 1.2], axis=1); n.add('netting', clip(m, hole - gone * 1.9 + noise(m.v, .35, seed + 7, 3) * .22))
    curl = sheet(lambda u, v: np.stack([x0 + w * .3 + u * w * .4, f - .06 - .28 * v - .1 * np.sin(v * 5), .95 + .20 * v * np.sin(u * 3 + 1) - .55 * v], -1), 14, 8); curl.uv = np.c_[curl.uv]; n.add('netting', clip(curl, noise(curl.v, .3, seed + 9, 3) + .1))
    n.add('timber', rod(P(x0, .25, 1.45), P(x1, .22, 1.45), .05, 9), *([] if gone > .4 else [beam(P(x0 + w * .62, .25, 1.45), P(x0 + w * .60, .9, .3), .05, .05)])); return x0 + w / 2


def roof(n, x0, x1, d, h, seed, gone):
    """Corrugated sheets, some slipped and some gone."""
    q = np.random.default_rng(seed); w = .82; k = int(np.ceil((x1 - x0 + .3) / w))
    for i in range(k):
        for j, (a, b) in enumerate(((-d / 2 - .25, .1), (0, d / 2 + .22))):
            if q.random() < gone: continue
            s = q.normal(0, .02); t = -(.37 / d); z = lambda y: h + .16 + (y + d / 2) * t + j * .012; slip = q.random() < .16; f = lambda u, v: np.stack([x0 - .15 + (i + u) * w * 1.0 + s * v, a + (b - a) * v - (.22 if slip else 0), z(a + (b - a) * v) + .018 * np.sin(u * TAU * 10) - (.05 * u if slip else 0)], -1); m = sheet(f, 60, 3) if not L.far else grid(np.stack([f(np.array([0, 1.]), np.array([v, v])) for v in (0, 1.)])); n.add('rust2', m)


def aviary():
    n = Node('aviary', perch=1.50, solid=dict(shape='walls', at=[[0, 1.45, 3, .15], [-1.45, 0, .15, 3], [1.45, 0, .15, 3], [0, -1.45, 3, .15]], height=2.8)); bay(n, -1.45, 2.9, 2.9, 2.62, 3, .52)
    for s in (-1, 1): n.add('timber', *[m.at((s * 1.45, 0, 0), rot(z=90)) for m in boards(18, 2.8, 2.25, .02, seed=8 + s, gone=.12)])
    roof(n, -1.45, 1.45, 2.9, 2.62, 4, .12); n.add('timber', box(.72, .02, .22, .004).at((-.9, -1.50, .66), rot(0, 5, 0))); n.add('mews-signs', sign('n5', .7, .2).at((0, .004, -.1)).at((-.9, -1.50, .66), rot(0, 5, 0))); return n


def aviary_row():
    n = Node('aviary-row', perch=1.50, bays=[-3., 0., 3.], solid=solid_box(9.1, 2.8, 3.0))
    for i, g in enumerate((.34, .80, .22)):
        bay(n, -4.5 + 3 * i, 3., 2.9, 2.62, 20 + 11 * i, g); n.add('timber', box(.72, .02, .22, .004).at((-3.7 + 3 * i, -1.50, .66), rot(0, (3, -14, 2)[i], 0))); n.add('mews-signs', sign(f'n{i}', .7, .2).at((0, .004, -.1)).at((-3.7 + 3 * i, -1.50, .66), rot(0, (3, -14, 2)[i], 0)))
    for i in range(4): n.add('timber', *[m.at((-4.5 + 3 * i, 0, 0), rot(z=90)) for m in boards(18, 2.8, 2.25, .02, seed=50 + i, gone=.16 if i in (1, 2) else .06)])
    roof(n, -4.5, 4.5, 2.9, 2.62, 30, .14); q = np.random.default_rng(7); n.add('timber', *[box(.14, .02, q.uniform(.7, 1.6), .004).slide(i).at((q.uniform(-1.3, 1.6), -1.9 + q.uniform(-.4, .4), .02 + .012 * i), rot(90, 0, 0) if False else rot(q.normal(88, 2), 0, q.uniform(0, 180))) for i in range(7)]); return n


def hut():
    """Ticket and glove hut, 6 x 4, with a fallen-in roof. The door is open; the walls are drawn on both sides."""
    w, d, h = 5.9, 3.9, 2.45; n = Node('mews-hut', solid=dict(shape='walls', at=[[-1.75, -1.95, 2.4, .14], [1.95, -1.95, 2.0, .14], [0, 1.95, 5.9, .14], [-2.95, 0, .14, 3.9], [2.95, 0, .14, 3.9], [1.7, -.35, .55, 1.5]], height=2.45), door=dict(x=.2, width=1.5, height=2.1)); q = np.random.default_rng(9)
    def lap(L_, z0, z1, seed, gone=.05):  # weatherboards, each a tapered plank lying on the next
        out = []; m = int((z1 - z0) / .15)
        for i in range(m):
            z = z0 + i * .15; cuts = [0, q.uniform(.3, .7), 1] if L_ > 2 else [0, 1]
            for a, b in zip(cuts[:-1], cuts[1:]):
                if q.random() < gone: continue
                g = box(.17, .018, (b - a) * L_ - .006, .003).at(R=rot(0, 90, 0)).slide(seed + i).at((-L_ / 2 + (a + b) / 2 * L_, -.012, z + .085), rot(6, q.normal(0, .25), 0)); t = q.uniform(.75, 1.05); out.append(g.tint([t] * 3))
        return out
    def wall(L_, at, R, seed, zs=(0, h), studs=True): n.add('paint', *[m.at(at, R) for m in lap(L_, *zs, seed)], col=GREEN); n.add('timber', *([beam((x, .05, zs[0]), (x, .05, zs[1]), .06, .08, (0, 1, 0), seed=seed + i).at(at, R) for i, x in enumerate(np.linspace(-L_ / 2 + .04, L_ / 2 - .04, max(2, int(L_ / .62))))] if studs else []))
    f = -d / 2; wall(2.40, (-1.75, f, 0), None, 1, (0, .95)); wall(.45, (-2.72, f, 0), None, 3, (.95, h)); wall(.40, (-.75, f, 0), None, 4, (.95, h)); wall(1.55, (-1.75, f, 0), None, 5, (2.02, h)); wall(2.0, (1.95, f, 0), None, 6); wall(1.5, (.2, f, 0), None, 7, (2.12, h)); wall(w, (0, d / 2, 0), rot(z=180), 8); wall(d, (-w / 2, 0, 0), rot(z=-90), 9); wall(d, (w / 2, 0, 0), rot(z=90), 10)
    n.add('paint', *[beam((x, y, -.2), (x, y, h), .13, .13, (0, 1, 0), bev=.01, seed=int(x * 3)) for x in (-w / 2, w / 2) for y in (-d / 2, d / 2)], *[beam(a, b, .10, .07, (0, 1, 0), bev=.008) for a, b in (((-.56, f - .03, 0), (-.56, f - .03, 2.14)), ((.96, f - .03, 0), (.96, f - .03, 2.14)))], beam((-.62, f - .03, 2.15), (1.02, f - .03, 2.15), .07, .10, bev=.008), beam((-2.55, f - .06, .95), (-.92, f - .06, .95), .22, .04, bev=.008), beam((-2.55, f - .03, 2.0), (-.92, f - .03, 2.0), .06, .08), *[beam((x, f - .03, .95), (x, f - .03, 2.0), .05, .06, (0, 1, 0)) for x in (-2.5, -1.73, -.96)], col=CREAM); pane = clip(sheet(lambda u, v: np.stack([-2.48 + u * .74, u * 0 + f, .97 + v * 1.0], -1), 10, 14), 1 * 0 + (lambda m: noise(m.v, .5, 3, 3) + .1)(sheet(lambda u, v: np.stack([-2.48 + u * .74, u * 0 + f, .97 + v * 1.0], -1), 10, 14)) if not L.far else np.ones(len(sheet(lambda u, v: np.stack([u, v, v], -1), 10, 14).v))); n.add('glass', pane)
    # door, hanging from its top hinge
    door = [m.at((.36, 0, 0)) for m in boards(6, .74, 1.98, .025, seed=70)] + [beam((.02, -.03, z), (.72, -.03, z), .025, .11) for z in (.3, 1.0, 1.7)] + [beam((.06, -.03, .36), (.68, -.03, 1.62), .025, .09)]; n.add('paint', *[m.at((-.52, f - .04, .04), rot(0, 3, -112)) for m in door], col=GREEN)
    n.add('timber', *[box(.17, d - .1, .03, .004).slide(i).at((-w / 2 + .15 + i * .178, 0, .0 + q.normal(0, .003)), rot(0, 0, q.normal(0, .3))) for i in range(32) if i not in (6, 7, 21)]); n.add('dark', box(w - .1, d - .1, .01, 0).at((0, 0, -.09)))
    # roof: slates on boards, the ridge broken-backed, one hole
    rz = lambda x: 3.55 - .38 * np.exp(-((x + .6) / 1.3) ** 2); hole = lambda m: np.hypot(m.v[:, 0] + .9, (m.v[:, 1] - .8) * 1.1) - .62 + noise(m.v, .35, 3, 3) * .3
    for s in (-1, 1):
        fn = lambda u, v, o=0.: (lambda x: np.stack([x, s * (d / 2 + .28) * (1 - v), (h + .02 + o) + (rz(x) - h - .02) * v - .06 * np.sin(np.pi * v) * np.exp(-((x + .6) / 1.3) ** 2) - (1 - v) * .16], -1))((u - .5) * (w + .5))
        for o, k in ((.05, 'slate'), (.0, 'timber')):
            m = sheet(lambda u, v: fn(u, v, o), 40, 16, uv=lambda u, v: np.stack([u * 6.4 * (-s if k == 'slate' else 1), v * 2.5], -1) if k == 'slate' else np.stack([v * 2.5, u * 6.4], -1)); up = (m.n[:, 2].mean() > 0) == (k == 'slate'); m = m if up else M(m.v, -m.n, m.uv, m.f[:, ::-1]); n.add(k, clip(m, hole(m)) if s > 0 else m)
        n.add('timber', *[beam((x, s * (d / 2 + .1), h - .13), (x, 0, float(rz(np.array(x))) - .16), .05, .10, seed=int(x * 9 + 40)) for x in np.linspace(-w / 2, w / 2, 9)])
        g = [(x, y, z) for x, y, z in ((-d / 2, 0, h), (d / 2, 0, h), (0, 0, 3.5))]; m = board([(-d / 2, h - .02), (d / 2, h - .02), (0, 3.44)], .03, 0); n.add('paint', m.at((s * w / 2, 0, 0), rot(z=90)), col=GREEN)
    x = np.linspace(-w / 2 - .25, w / 2 + .25, 21); n.add('concrete', tube(np.stack([x, x * 0, rz(x) + .04], 1), .07, 8), col='#a88a78')
    # inside: counter, shelves, hooks with gloves and hoods, a cabinet that has fallen
    n.add('timber', box(.6, 1.5, .04, .006).at((1.7, -.35, .98)), *[m.at((1.45, -.35, .02), rot(z=-90)) for m in boards(9, 1.45, .94, .02, seed=80)], box(2.4, .26, .03).at((-1.2, 1.76, 1.35)), box(2.4, .26, .03).at((-1.2, 1.76, 1.75), rot(0, 4, 0)), box(3.0, .02, .12).at((1.1, 1.86, 1.7)))
    for i in range(8): X = -.25 + i * .36; n.add('rust', tube([(X, 1.85, 1.72), (X, 1.78, 1.70), (X, 1.76, 1.75)], .006, 5)); n.add('cloth', *([lathe([(.0, -.34), (.05, -.32), (.062, -.2), (.055, -.1), (.075, .02), (.07, .02), (.045, -.1)], 10).at((X, 1.77, 1.70)), *[ball(.017, 6, (1, 1, 2.6)).at((X - .035 + j * .023, 1.77, 1.35)) for j in range(4)], ball(.017, 6, (1, 1, 2.2)).at((X + .062, 1.77, 1.45), rot(0, -25, 0))] if i % 2 else [lathe([(.0, .06), (.03, .05), (.036, .0), (.03, -.03)], 10, True).at((X, 1.76, 1.66)), lathe([(0, .10), (.012, .09), (.004, .06)], 6).at((X, 1.76, 1.66))]), col='#8a5a34')
    for i in range(9): n.add('glass' if i % 2 else 'iron', lathe([(0, 0), (.045, 0), (.045, .11), (.036, .13), (.036, .15), (0, .15)], 12).at((-2.2 + i * .24, 1.76, 1.365)))
    n.add('mews-signs', sign('feed', 1.5).at((-1.75, f - .05, 2.10))); n.add('timber', box(1.54, .02, .28, .004).at((-1.75, f - .045, 2.225))); return n


def arena_bench():
    n = Node('arena-bench', solid=dict(shape='steps', at=[[-.55, .40], [0, .72], [.55, 1.05]], size=[4, .5])); q = np.random.default_rng(10)
    for j, (y, z) in enumerate(((-.55, .40), (0, .72), (.55, 1.05))): n.add('timber', *[box(4., .17, .04, .006, 3).slide(j * 3 + i).at((q.normal(0, .02), y + (i - .5) * .18, z), rot(0, (0, 0, 1.4)[j] * i, 0)) for i in range(2) if (i, j) != (1, 1)], *[beam((x, y, -.1), (x, y, z - .02), .08, .08, (0, 1, 0), seed=j + int(x + 3)) for x in (-1.8, 0, 1.8)])
    n.add('timber', *[beam((x, -.62, .30), (x, .72, .98), .05, .10, seed=int(x + 9)) for x in (-1.72, .08, 1.72)]); return n


def mews_sign():
    n = Node('mews-sign', solid=solid_box(2.1, 2.4, .2)); R = rot(0, -3.5, 0); n.add('timber', *[beam((x, 0, -.3), (x * 1.01, .0, 2.25 if x < 0 else 2.42), .11, .11, (0, 1, 0), bev=.012, seed=int(x + 5)) for x in (-1.02, 1.02)], *[box(.225, .035, 2.08, .005).at(R=rot(0, 90, 0)).slide(i).at((0, -.08, 1.33 + i * .23), R) for i in range(4)], box(1.3, .03, .25, .005).at((.12, -.08, 1.02), rot(0, 7, 0))); n.add('mews-signs', sign('main', 2.0, .86).at((0, -.082, 1.26), R), sign('feed', 1.24, .21).at((0, 0, -.105)).at((.12, -.08, 1.02), rot(0, 7, 0)))
    n.add('paint', beam((-1.2, -.06, 2.28), (1.2, -.06, 2.44), .22, .05, bev=.008), col=GREEN); return n


def nest_box():
    n = Node('nest-box'); n.add('timber', box(.42, .02, .46).at((0, .20, .23)), box(.02, .4, .46).at((-.2, 0, .23)), box(.02, .4, .46).at((.2, 0, .23)), box(.46, .50, .025, .005).at((0, -.02, .48), rot(9, 0, 0)), box(.42, .4, .02).at((0, 0, .01)), board([(-.2, 0), (.2, 0), (.2, .44), (-.2, .44)], .02, .004, holes=[np.stack([.085 * np.cos(np.linspace(0, TAU, 20)[:-1]), .27 + .085 * np.sin(np.linspace(0, TAU, 20)[:-1])], 1)]).at((0, -.2, 0)), box(.42, .14, .02).at((0, -.27, .08))); n.add('dark', box(.38, .36, .42, 0).at((0, .01, .23))); return n


BUILD = [(f'owl-{k}', owl(k)) for k in owls.KINDS] + [('perch-block', perch_block), ('perch-bow', perch_bow), ('perch-stump', perch_stump), ('aviary', aviary), ('aviary-row', aviary_row), ('mews-hut', hut), ('arena-bench', arena_bench), ('mews-sign', mews_sign), ('nest-box', nest_box)]
if __name__ == '__main__': make('mews' if not sys.argv[1:] else f'mews-{sys.argv[1]}', BUILD, CREDIT, sys.argv[1:] or None)
