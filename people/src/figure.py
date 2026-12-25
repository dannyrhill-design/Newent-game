"""Puts a person together: body, face, clothes, hair, things held; lets loose cloth fall in Blender; paints one picture for the lot and writes the .glb."""
import os, json, struct, io
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy import ndimage as nd
import mh, body, rig as rg, paint, parts
from parts import Piece, normals
from rig import IX, NAMES, PAR
OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", 'out')
BODYF = body.FACES[body.FACES.max(1) < 13380]; BODYT = body.FUV[body.FACES.max(1) < 13380]
CAT = {o['id']: o for k in ('outfits', 'hair', 'shoes', 'hats', 'eyebrows', 'eyelashes', 'teeth') for o in mh.CAT[k]}
E_ = 'expression/units/caucasian/'
MORPHS = dict(blink={E_ + 'eye-left-closure': 1.}, smile={E_ + 'mouth-corner-puller': .9, E_ + 'eye-left-slit': .25}, open={E_ + 'mouth-open': 1.}, browup={E_ + 'eyebrows-left-up': 1.}, frown={E_ + 'eyebrows-left-down': 1.}, sad={E_ + 'mouth-depression': 1., E_ + 'eyebrows-left-inner-up': 1.}, pucker={E_ + 'mouth-protusion': .8, E_ + 'mouth-pursing': .4}, grin={E_ + 'mouth-retraction': .8, E_ + 'mouth-corner-puller': .6, E_ + 'mouth-part-later': .8}, wide={E_ + 'eye-left-opened-up': 1.},
    # for lips that follow speech: teeth showing, corners back, lips shut tight, lower lip up to the teeth
    part={E_ + 'mouth-part-later': 1.}, stretch={E_ + 'mouth-retraction': 1.}, press={E_ + 'mouth-compression': 1.}, tuck={E_ + 'mouth-elevation': 1.}, worry={E_ + 'eyebrows-left-inner-up': 1.})
def flatten(v, gender):
    """Clothes hang smoothly over a chest and a seat: evens both out, on the body and on everything that is fitted to it."""
    P = body.P0; v = v.copy(); b = P[:13380]; back = (np.abs(b[:, 0]) < 1.3) & (b[:, 2] < .2); ys = np.linspace(-1, 2.4, 35); zs = nd.gaussian_filter1d([v[:13380][back & (np.abs(b[:, 1] - y) < .22), 2].min() for y in ys], 2)
    m = (np.abs(P[:, 0]) < 1.7) & (P[:, 2] < .15) & (P[:, 1] > -.9) & (P[:, 1] < 2.3); q = P[m]; x = np.abs(q[:, 0]); to = np.interp(q[:, 1], ys, zs) * .96 * (1 - .13 * (x / 1.3) ** 2); k = np.clip((q[:, 1] + .8) / .7, 0, 1) * np.clip((2.2 - q[:, 1]) / .8, 0, 1) * np.clip((1.65 - x) / .5, 0, 1) * np.clip((.15 - q[:, 2]) / .3, 0, 1); v[m, 2] += (to - v[m, 2]) * k * .92
    if gender > .7: # men's trousers are cut with some room at the front, so they don't lie flat
        k = np.exp(-(P[:, 0] / .42) ** 2 - ((P[:, 1] - .12) / .5) ** 2) * np.clip((P[:, 2] - .3) / .4, 0, 1); v += k[:, None] * [0, -.05, .24]; return v
    for sg in (1, -1):
        z = np.where((P[:13380, 0] * sg > .4) & (P[:13380, 0] * sg < 1.3) & (P[:13380, 1] > 2.6) & (P[:13380, 1] < 4.6) & (P[:13380, 2] > .4))[0]; tip = v[z[np.argmax(v[z, 2] + sg * v[z, 0] * .25)]].copy(); n = rg.nz(np.array([sg * .25, 0, 1.])); d = v - tip; h = d @ n; r = np.linalg.norm(d - h[:, None] * n, axis=1); m = (r < .9) & (np.abs(h) < .6); k = np.exp(-(r / .45) ** 2); v[m] -= (k * .13)[m][:, None] * n
    return v
class Figure:
    def __init__(s, name, height=1.75, head=1., mods=None, sculpt=None, morphs=('blink', 'smile', 'open', 'browup', 'frown'), **kw):
        """height: metres in bare feet. head: makes the head bigger. sculpt(P0, v): free changes, in metres."""
        s.name = name; v = flatten(body.shape(mods={'breast/nipple-point': -1., 'breast/nipple-size': -1., **(mods or {})}, **kw), kw.get('gender', 1.)); b = v[:13380]; v = v - [0, b[:, 1].min(), 0]; k = height / v[:13380, 1].max(); s.k = k; v = v * k; s.W = rg.base_weights(); s.h = height; w = s.W[:, IX['head']] + s.W[:, IX['eye.L']] + s.W[:, IX['eye.R']] + .5 * s.W[:, IX['neck02']]; piv = body.joint(v, 'neck02____head'); s.grow = 1 + (head - 1) * w[:, None]; v = piv + (v - piv) * s.grow
        if sculpt: v = sculpt(body.P0, v)
        # finer detail in helper points (eyes, teeth, lashes) follows the same rules, so everything fitted to them fits
        s.v = v; s.tri = np.concatenate([BODYF[:, [0, 1, 2]], BODYF[:, [0, 2, 3]]]); s.tree = cKDTree(v[:13380]); s.rig = rg.Rig(v); s.rig.mouth = (body.joint(v, 'oris01____head') + body.joint(v, 'oris05____head')) / 2; s.morphs = {}
        for m in morphs:
            d = np.zeros_like(v)
            for t, x in MORPHS[m].items():
                for q in {t, t.replace('-left-', '-right-')}: i, z = body.target(q); d[i] += z * x * k
            s.morphs[m] = d * s.grow
        s.pieces, s.hide, s.solid = [], np.zeros(len(v), bool), []
    def add(s, p): s.pieces += p if isinstance(p, list) else [p]; return p
    def part(s, path, tex, group='body', dens=1., hide=True, off=0., cloth=None, two=False, keep=None, bone=None, adjust=None, thin=None, soften=0, tuck=None):
        P = body.Part(path); v = P.fit(s.v); W = P.weights(s.W); W = W / np.maximum(W.sum(1, keepdims=True), 1e-9); fs, ts = P.faces, P.fuv
        if thin: fs, ts = parts.thinned(P.id, P.fit(body.P0) * .1, fs, ts, thin)
        if tuck: # this part of the garment goes a little way under the rest of it
            f = np.concatenate([[(q[0], q[k], q[k + 1]) for k in range(1, len(q) - 1)] for q in fs]); i = np.unique(np.concatenate([list(q) for q, t in zip(fs, ts) if tuck(P.uv[list(t)].mean(0)[0], 1 - P.uv[list(t)].mean(0)[1])])); i = i[v[i, 1] > s.at((0, -1.2, 1))[1]]; n = normals(v, f)[i]; o = v[i] - s.at((0, 0, 0)) * [1, 0, 1]; n *= np.sign((n * o * [1, 0, 1]).sum(1))[:, None]; v[i] -= n * .012
        if off or adjust or soften:
            f = np.concatenate([[(q[0], q[k], q[k + 1]) for k in range(1, len(q) - 1)] for q in fs]); 
            if off: v = v + normals(v, f) * off
            if adjust: v = adjust(v)
            if soften: y0, y1 = s.at((0, 2.4, 1.2))[1], s.at((0, 4.7, 1.2))[1]; v = parts.smooth(v, f, soften, .5, (v[:, 1] < y0) | (v[:, 1] > y1) | (v[:, 2] < s.at((0, 3.5, .5))[2]))
        if keep is not None: m = [keep(P.uv[t].mean(0), v[f].mean(0)) for f, t in zip(fs, ts)]; fs = [f for f, z in zip(fs, m) if z]; ts = [t for t, z in zip(ts, m) if z]
        if hide: s.hide[P.dele] = True
        p = Piece(P.id, v, fs, ts, P.uv, W if bone is None else parts.one(bone, len(v)), tex, group, dens, cloth=cloth, two=two)
        if group in ('head', 'face'): p.morph = {m: P.fit(s.v + d) - P.fit(s.v) for m, d in s.morphs.items()}
        return s.add(p)
    # --- the usual pieces
    def skin(s, src, dens_head=2.1, eye='brown', teeth='#d8cbb0', lashes=True, brows='eyebrow001', brow='#3a2a1c', gaze=None, eyetint=None, **kw):
        c, n, r = paint.skin(src, **kw); s.skintex = dict(col=c, nrm=n, rough=r, metal=0.); s.dens_head = dens_head
        e = paint.load(f'eyes_{eye}.png', mode='RGBA'); al = e[..., 3]; ec = e[..., :3].astype(np.float32) * (np.array([.94, .92, .9]) if eyetint is None else paint.col(eyetint)); E = body.Part(mh.CAT['eyeMesh']); n_ = al.shape[0]
        s.part(mh.CAT['eyeMesh'], dict(col=np.clip(ec, 0, 255).astype(np.uint8), rough=.12, metal=0.), 'head', .55, False, keep=lambda u, c: al[int((1 - u[1] % 1) * (n_ - 1)), int(u[0] % 1 * (n_ - 1))] > 128)
        p = s.pieces[-1]; p.W = np.zeros_like(p.W); L = p.v[:, 0] > 0; p.W[L, IX['eye.L']] = 1; p.W[~L, IX['eye.R']] = 1; p.morph = {}
        t = paint.load('teeth_teeth_base.png'); s.part(CAT['teeth_base']['file'], dict(col=np.clip(t * paint.col(teeth), 0, 255).astype(np.uint8), rough=.3, metal=0.), 'head', .3, False, keep=lambda u, c, z=s.rig.mouth[2] - .028 * s.h / 1.7 * float(s.grow.max()): c[2] > z)
        if lashes: a = paint.load('eyelashes_eyelashes02.png', mode='RGBA'); s.part(CAT['eyelashes02']['file'], dict(col=a, rough=.7), 'face', .5, False)
        if brows: a = paint.load(CAT[brows]['material']['diffuse'], mode='RGBA'); s.part(CAT[brows]['file'], dict(col=paint.dye(a, brow, .9), rough=.8), 'face', .9, False)
    def outfit(s, id, regions=None, dens=1., raw=None, seed=0, **kw):
        m = CAT[id]['material']; c = paint.load(m['diffuse']); n = paint.load(m['normal']) if m.get('normal') else None
        if regions: c, n, r = paint.recolor(c, n, regions, seed=seed)
        else:
            r = m['roughness']; h = paint.weave('wool')[:c.shape[0], :c.shape[0]]; b = paint.bump(h, 1.); n = b if n is None else paint.join_n(np.asarray(Image.fromarray(n).resize(b.shape[:2])), b); c = c if raw is None else raw(c)
        return s.part(CAT[id]['file'], dict(col=c, nrm=n, rough=r, metal=0.), 'body', dens, **kw)
    def hair(s, id, color=None, gain=1.25, tip=None, dens=1., rough=.55, soft=1., **kw):
        c = paint.load(CAT[id]['material']['diffuse'], mode='RGBA'); c = c if color is None else paint.dye(c, color, gain, tip, soft); return s.part(CAT[id]['file'], dict(col=c, rough=rough), 'hair', dens, False, two=True, **kw)
    def shoes(s, id='shoes03', color=None, sock=None, kind='leather', dens=.8):
        c = paint.load(CAT[id]['material']['diffuse'], 1024); L = paint.lum(c); nm = CAT[id]['material'].get('normal'); n = paint.load(nm, 1024) if nm else None; r = .45
        if color: f, fn, r = paint.fabric(kind, color, 1024, seed=3, dirt=.25); v, u = np.mgrid[0:1024, 0:1024] / 1024.; c = np.clip(f * np.clip(L / max(.03, np.median(L[L < .9])), .45, 1.7)[..., None] ** .7, 0, 255).astype(np.uint8); n = fn if n is None else paint.join_n(n, fn)
        return s.part(CAT[id]['file'], dict(col=c, nrm=n, rough=r, metal=0.), 'body', dens)
    def held(s, S, prop, turn=np.eye(3), at=(0, 0, 0), name='held', scale=1.):
        o, R = s.rig.hold(S); s.add(prop.pieces(name, f'wrist.{S}', R @ turn, o + R @ np.asarray(at, float), scale))
    def onbone(s, bone, prop, at=(0, 0, 0), R=np.eye(3), name='prop', scale=1.): s.add(prop.pieces(name, bone, R, s.rig.J(bone) + np.asarray(at, float), scale))
    def tusk(s, base, tip, r, c='#d9c9a0', name='tusk', bow=.25):
        """A tooth that rides on the lower lip. base and tip are base-mesh points; both sides."""
        for sg in (1, -1):
            A, B = [s.at(np.array(q) * [sg, 1, 1]) for q in (base, tip)]; mid = (A + B) / 2 + (np.array([sg * .3, -.1, 1]) * bow * np.linalg.norm(B - A)); T = np.linspace(0, 1, 9)[:, None]; pts = (1 - T) ** 2 * A + 2 * T * (1 - T) * mid + T ** 2 * B; g = paint.noise(256, 6, 3); tex = dict(col=(np.clip(paint.col(c) * (.7 + .5 * g)[..., None] * np.linspace(1.1, .62, 256)[:, None, None], 0, 1) * 255).astype(np.uint8), rough=.35, metal=0.)
            q = parts.Prop().rod(pts, r * s.h / 1.7 * (1 - T[:, 0] ** 2 * .93), tex, 10).pieces(name, 'head')[0]; q.group = 'head'; i = np.linalg.norm(body.P0[:13380] - np.array(base) * [sg, 1, 1.05] , axis=1).argmin(); q.morph = {k: np.repeat(d[i:i + 1], len(q.v), 0) for k, d in s.morphs.items()}; s.add(q)
    def at(s, p):
        """Where a point given on the base mesh ends up on this person."""
        d = np.linalg.norm(body.P0[:13380] - p, axis=1); i = np.argsort(d)[:6]; w = 1 / (d[i] + .02) ** 2; w /= w.sum(); k = s.h / 16.95 * (s.grow[i[0], 0]); return (w[:, None] * (s.v[i] + (np.asarray(p) - body.P0[i]) * k)).sum(0)
    # --- finishing
    def bodypiece(s):
        d = s.hide[:13380]; hid = d[BODYF].any(1); 
        inner = body.P0[BODYF].mean(1); F, T = BODYF[~hid], BODYT[~hid]; hd = body.P0[F][:, :, 1].min(1) > 5.55; 
        a = Piece('skin-head', s.v[:13380], F[hd], T[hd], body.UV, s.W[:13380], s.skintex, 'head', s.dens_head); a.morph = {k: q[:13380] for k, q in s.morphs.items()}; b = Piece('skin', s.v[:13380], F[~hd], T[~hd], body.UV, s.W[:13380], s.skintex, 'body', .9); return [a] + ([b] if len(b.f) else [])
    def drape(s, R, H, floor=0., seat=None, frames=34, settle=40, mass=.25, stiff=8.):
        """Lets skirts and cloaks fall over the posed body in Blender's cloth solver, then takes the result back to rest."""
        import bpy
        for p in [q for q in s.pieces if q.cloth and q.cloth.get('sim')]:
            import look; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; K = 12
            def at(k):
                e = 3 * k * k - 2 * k ** 3; Rk = np.array([rg.slerp(np.eye(3), x, e) for x in R]); Hk = np.zeros_like(H)
                for i in range(len(NAMES)): Hk[i] = s.rig.head[0] * (1 - e) + H[0] * e if PAR[i] < 0 else Hk[PAR[i]] + Rk[PAR[i]] @ (s.rig.head[i] - s.rig.head[PAR[i]])
                return Rk, Hk
            z = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); steps = [at(k / K) for k in range(K + 1)]
            u, inv = np.unique(np.round(p.v, 6), axis=0, return_inverse=True); inv = inv.ravel(); first = np.zeros(len(u), int); first[inv] = np.arange(len(p.v)); fw = inv[p.f]; fw = fw[(fw[:, 0] != fw[:, 1]) & (fw[:, 1] != fw[:, 2]) & (fw[:, 0] != fw[:, 2])]
            def anim(o, series):
                o.shape_key_add(name='Basis')
                for k, q in enumerate(series[1:], 1):
                    b = o.shape_key_add(name=f'k{k}'); b.data.foreach_set('co', q.astype(np.float32).ravel())
                    for kk, val in ((k - 1, 0), (k, 1), (k + 1, 0 if k < K else 1)): b.value = val; b.keyframe_insert('value', frame=1 + kk * frames / K)
                a = o.data.shape_keys.animation_data.action
            sk = lambda v, W, k: rg.skin(v, W, s.rig, *steps[k])[0]
            bo = look.mesh('body', z(s.v[:13380]), s.tri, yup=False); anim(bo, [z(sk(s.v[:13380], s.W[:13380], k)) for k in range(K + 1)]); bo.modifiers.new('c', 'COLLISION'); bo.collision.thickness_outer = p.cloth.get('gap', .008) * s.h / 1.7; bo.collision.cloth_friction = 8
            co = look.mesh('cloth', z(p.v[first]), fw, yup=False); anim(co, [z(sk(p.v[first], p.W[first], k)) for k in range(K + 1)])
            for box in ([] if seat is None else [seat]): x0, x1, z0, z1, y = box; bx = look.mesh('seat', np.array([[x0, -z0, y], [x1, -z0, y], [x1, -z1, y], [x0, -z1, y]] , float), [(0, 1, 2, 3)], yup=False); 
            g = co.vertex_groups.new(name='pin'); pw = p.cloth['pin'][first]
            for i, w in enumerate(pw):
                if w > 0: g.add([i], float(w), 'REPLACE')
            m = co.modifiers.new('cl', 'CLOTH'); q = m.settings; q.quality = 7; q.mass = mass; q.tension_stiffness = q.compression_stiffness = 14; q.shear_stiffness = 6; q.bending_stiffness = p.cloth.get('bend', .4); q.vertex_group_mass = 'pin'; q.pin_stiffness = 1.5; q.air_damping = 2; m.collision_settings.collision_quality = 4; m.collision_settings.distance_min = .006 * s.h / 1.7; m.point_cache.frame_end = frames + settle + 1; sc.frame_end = frames + settle + 1
            f = look.mesh('floor', np.array([[-4, -4, floor], [4, -4, floor], [4, 4, floor], [-4, 4, floor]], float), [(0, 1, 2, 3)], yup=False); f.modifiers.new('c', 'COLLISION')
            for i in range(1, frames + settle + 1): sc.frame_set(i)
            ev = co.evaluated_get(bpy.context.evaluated_depsgraph_get()); w = np.zeros(len(first) * 3, np.float32); ev.data.vertices.foreach_get('co', w); w = w.reshape(-1, 3); w = np.stack([w[:, 0], w[:, 2], -w[:, 1]], 1); w = parts.smooth(w, fw, 1, .4); w = w[inv]
            if not np.isfinite(w).all() or np.abs(w).max() > 6: print('cloth went wrong, kept as it was', p.name); continue
            # follow whatever body is under it: nearest body points give the weights, so a lap moves the cloth on it
            bv = rg.skin(s.v[:13380], s.W[:13380], s.rig, R, H)[0]; d, i = cKDTree(bv).query(w, k=6); kw = 1 / (d + .02) ** 2; kw /= kw.sum(1, keepdims=True); W = (s.W[:13380][i] * kw[..., None]).sum(1); loose = np.clip((d[:, 0] - .03) / .12, 0, 1)[:, None] * .7; p.W = parts_smoothW(W * (1 - loose) + p.W * loose, inv, fw); _, M, t = rg.skin(w, p.W, s.rig, R, H); bad = np.linalg.det(M) < .45
            if bad.any(): b = p.W[bad].argmax(1); p.W[bad] = 0; p.W[np.where(bad)[0], b] = 1; _, M, t = rg.skin(w, p.W, s.rig, R, H)
            p.v = rg.unskin(w, M, t)
    def finish(s, base, size=2048, seat=None, relax=()):
        """base: the pose everything is settled in."""
        R, H = s.rig.solve(base); s.base = (R, H); s.pieces = s.bodypiece() + s.pieces; s.drape(R, H, seat=seat)
        for p in s.pieces:
            q, M, t = rg.skin(p.v, p.W, s.rig, R, H)
            if p.name in relax: u, inv = np.unique(np.round(p.v, 6), axis=0, return_inverse=True); inv = inv.ravel(); fi = np.zeros(len(u), int); fi[inv] = np.arange(len(p.v)); q = parts.smooth(q[fi], inv[p.f], 3, .5)[inv]; p.v = rg.unskin(q, M, t)
            u, inv = np.unique(np.round(p.v, 6), axis=0, return_inverse=True); inv = inv.ravel(); n = np.zeros((len(u), 3)); f = inv[p.f]; fi = np.zeros(len(u), int); fi[inv] = np.arange(len(p.v)); n = normals(q[fi], f)[inv]
            if p.group == 'hair' or (p.group == 'face' and p.two):
                i = IX['head']; c = H[i] + R[i] @ (s.rig.J('head') * [0, 0, 0] + [0, .09 * s.h / 1.7, .02 * s.h / 1.7]); rad = q - c; rad /= np.linalg.norm(rad, axis=1, keepdims=True) + 1e-9; rad = rad if not hasattr(p, 'rn') else np.einsum('vij,vj->vi', M, p.rn); g = np.cross(q[p.f[:, 1]] - q[p.f[:, 0]], q[p.f[:, 2]] - q[p.f[:, 0]]); flip = (g * rad[p.f].mean(1)).sum(1) < 0; p.f[flip] = p.f[flip][:, ::-1]; p.t[flip] = p.t[flip][:, ::-1]; n = normals(q, p.f); n = n * .3 + rad * .7; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
            p.n = np.linalg.solve(M, n[..., None])[..., 0]; p.n /= np.linalg.norm(p.n, axis=1, keepdims=True) + 1e-9
        s.atlas(size); return s
    def atlas(s, size):
        s.maps = {}
        for kind, groups, n in (('solid', ('head', 'body'), size), ('hair', ('face', 'hair'), size // 2)):
            isl = []; ps = [p for p in s.pieces if p.group in groups]
            if not ps: continue
            for p in ps:
                u, inv = np.unique(np.round(p.uv, 5), axis=0, return_inverse=True); lab = np.arange(len(u)); inv = inv.ravel(); t = inv[p.t]
                from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
                g = coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (len(u), len(u))); _, lab = connected_components(g, False); fl = lab[t[:, 0]]; boxes = []
                for l in np.unique(fl): q = p.uv[p.t[fl == l].ravel()]; boxes.append([q.min(0), q.max(0), [l]])
                k = True
                while k: # join boxes that overlap
                    k = False
                    for a in range(len(boxes)):
                        for b in range(a + 1, len(boxes)):
                            A, B = boxes[a], boxes[b]; w = np.minimum(A[1], B[1]) - np.maximum(A[0], B[0])
                            if (w > 1e-4).all(): boxes[a] = [np.minimum(A[0], B[0]), np.maximum(A[1], B[1]), A[2] + B[2]]; boxes.pop(b); k = True; break
                        if k: break
                area = np.linalg.norm(np.cross(p.v[p.f[:, 1]] - p.v[p.f[:, 0]], p.v[p.f[:, 2]] - p.v[p.f[:, 0]]), axis=1)
                for lo, hi, ls in boxes: m = np.isin(fl, ls); uva = np.abs(np.cross(np.c_[p.uv[p.t[m][:, 1]] - p.uv[p.t[m][:, 0]], np.zeros(m.sum())], np.c_[p.uv[p.t[m][:, 2]] - p.uv[p.t[m][:, 0]], np.zeros(m.sum())])[:, 2]).sum(); sc = np.sqrt(area[m].sum() / max(uva, 1e-9)) * p.dens; tw = np.maximum(hi - lo, 1e-4) * sc; isl.append(dict(p=p, lo=lo, hi=hi, m=m, w=tw[0], h=tw[1], src=p.tex['col'].shape[0]))
            isl.sort(key=lambda i: -i['h']); pad = 4
            def packit(k):
                x = y = row = 0
                for i in isl:
                    small = i['src'] <= 64; w, h = [int(np.clip(np.ceil(q * k), 6, n - 2 * pad)) for q in (i['w'], i['h'])]; 
                    if small: w, h = min(w, 12), min(h, 12)
                    if x + w + 2 * pad > n: x, y, row = 0, y + row, 0
                    if y + h + 2 * pad > n: return False
                    i['at'] = (x + pad, y + pad, w, h); x += w + 2 * pad; row = max(row, h + 2 * pad)
                return True
            # tallest-first shelves waste room on mixed sizes, so try and shrink until it fits
            lo, hi = 10., 20000.
            for _ in range(26): mid = (lo * hi) ** .5; lo, hi = (mid, hi) if packit(mid) else (lo, mid)
            packit(lo); C = np.zeros((n, n, 4 if kind == 'hair' else 3), np.uint8); N = np.full((n, n, 3), 128, np.uint8); N[..., 2] = 255; O = np.full((n, n, 3), 255, np.uint8); O[..., 2] = 0
            if getattr(s, 'dyes', False): O[..., 0] = 0
            for i in isl:
                p = i['p']; x, y, w, h = i['at']; tx = p.tex; sx, sy = w / (i['hi'][0] - i['lo'][0]), h / (i['hi'][1] - i['lo'][1])
                def cut(img):
                    S = img.shape[0], img.shape[1]; px = pad; box = ((i['lo'][0] - px / sx) * S[1], (1 - i['hi'][1] - px / sy) * S[0], (i['hi'][0] + px / sx) * S[1], (1 - i['lo'][1] + px / sy) * S[0])
                    if box[0] < 0 or box[1] < 0 or box[2] > S[1] or box[3] > S[0]: ox, oy = np.floor(box[0] / S[1]), np.floor(box[1] / S[0]); img = np.tile(img, (int(np.ceil(box[3] / S[0]) - oy), int(np.ceil(box[2] / S[1]) - ox)) + (1,) * (img.ndim - 2)); box = (box[0] - ox * S[1], box[1] - oy * S[0], box[2] - ox * S[1], box[3] - oy * S[0])
                    return np.asarray(Image.fromarray(img).resize((w + 2 * px, h + 2 * px), Image.LANCZOS if (box[2] - box[0]) < 8 * w else Image.BOX, box=box))
                sl = np.s_[y - pad:y + h + pad, x - pad:x + w + pad]; c = tx['col']; C[sl] = cut(c if kind == 'hair' else c[..., :3]) if kind != 'hair' or c.shape[2] == 4 else np.dstack([cut(c), np.full((h + 2 * pad, w + 2 * pad), 255, np.uint8)])
                if tx.get('nrm') is not None: N[sl] = cut(tx['nrm'])
                r = tx.get('rough', .8); O[sl][..., 1] = cut((np.clip(r, 0, 1) * 255).astype(np.uint8)) if isinstance(r, np.ndarray) else int(r * 255); O[sl][..., 2] = int(tx.get('metal', 0.) * 255)
                if tx.get('dye') is not None: d = cut(tx['dye']); O[sl][..., 0], O[sl][..., 2] = d[..., 0], d[..., 1] # which parts of the cloth may be given another colour: tops in red, trousers and skirts in blue
                idx = p.t[i['m']]; nu = p.uv[idx]; nu = np.stack([(x + (nu[..., 0] - i['lo'][0]) * sx) / n, (y + (i['hi'][1] - nu[..., 1]) * sy) / n], -1)
                if not hasattr(p, 'auv'): p.auv = np.zeros(p.f.shape + (2,))
                p.auv[i['m']] = nu
            if kind == 'hair': # keep colour under the clear parts so edges don't go dark
                a = C[..., 3] < 20; j = nd.distance_transform_edt(a, return_distances=False, return_indices=True); C[..., :3] = C[..., :3][j[0], j[1]]
            s.maps[kind] = dict(col=C, nrm=N, orm=O); s.maps[kind]['scale'] = lo
def parts_smoothW(W, inv, f):
    n = inv.max() + 1; w = np.zeros((n, W.shape[1])); w[inv] = W; w = parts.smooth(w, f, 6, .5); w = np.maximum(w, 0); w /= w.sum(1, keepdims=True); return w[inv]
