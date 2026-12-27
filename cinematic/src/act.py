"""Movements Epic has no clip for, made for one of Unreal's people: kneeling, digging, cowering, holding a torch, offering a flower.

    python act.py BODY.fbx MOVE SEED PICTURES OUT      (or blender -b --python act.py -- ...)
OUT.fbx: the skeleton with its movement, for dress.py. OUT.npz: for Unreal: names (bones), delta (pictures, bones, 3, 4): how far each bone has gone from the
reference pose, in metres and world axes (z up, he faces -y, his left is +x): new = delta @ reference. Every seed is another person's way of doing it."""
import math, os, sys
import bpy, numpy as np
from mathutils import Matrix
FPS = 30; TAU = 2 * math.pi
def rot(axis, a):
    """Turns about a fixed axis; a in degrees, one for each picture."""
    a = np.radians(np.asarray(a, float)); c, s = np.cos(a), np.sin(a); x, y, z = axis; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]], float); return np.eye(3) + s[..., None, None] * K + (1 - c)[..., None, None] * (K @ K)
X, Y, Z = np.eye(3)
def swing(a, b):
    """The shortest turn from direction a to b."""
    a, b = (q / np.linalg.norm(q, axis=-1, keepdims=True) for q in np.broadcast_arrays(np.asarray(a, float), np.asarray(b, float))); v = np.cross(a, b); c = (a * b).sum(-1); K = np.zeros((*c.shape, 3, 3)); K[..., 0, 1], K[..., 0, 2], K[..., 1, 0], K[..., 1, 2], K[..., 2, 0], K[..., 2, 1] = -v[..., 2], v[..., 1], v[..., 2], -v[..., 0], -v[..., 1], v[..., 0]; return np.eye(3) + K + K @ K / np.maximum(1 + c, 1e-6)[..., None, None]
def frame(f, u):
    f = f / np.linalg.norm(f, axis=-1, keepdims=True); s = np.cross(f, u); s /= np.linalg.norm(s, axis=-1, keepdims=True) + 1e-9; return np.stack([f, s, np.cross(f, s)], -1)
class Life:
    """Slow, never repeating unrest: every name its own, every seed another."""
    def __init__(s, seed, t): s.seed, s.t = seed, t
    def __call__(s, name, amp=1., pace=.35): r = np.random.default_rng([s.seed, *name.encode()]); return amp * sum(np.sin(TAU * s.t * pace * f * r.uniform(.8, 1.25) + r.uniform(0, TAU)) / (1 + i) for i, f in enumerate((1, 1.93, 3.71))) / 1.5
    def r(s, name, a, b): return np.random.default_rng([s.seed, 7, *name.encode()]).uniform(a, b)
def ease(t, a, b): q = np.clip((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)
class Body:
    def __init__(s, path):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = FPS; bpy.ops.import_scene.fbx(filepath=path); s.arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); s.arm.animation_data_clear(); W = np.array(s.arm.matrix_world); s.W = W; B = s.arm.data.bones; s.names = [b.name for b in B]; s.par = [s.names.index(b.parent.name) if b.parent else -1 for b in B]; s.rest = np.array([W @ np.array(b.matrix_local) for b in B]); s.p0 = s.rest[:, :3, 3]; s.i = {n: k for k, n in enumerate(s.names)}
    def at(s, n): return s.p0[s.i[n]]
    def solve(s, n, pel, Rp, spine, head, feet, hands, curl):
        """pel (n, 3) hips; Rp their turn; spine, head: turns shared out along the back and neck; feet, hands: {side: (place, turn, knee or elbow direction)}; curl {side: degrees}."""
        N = len(s.names); D = np.tile(np.eye(3), (n, N, 1, 1)); P = np.tile(s.p0, (n, 1, 1)).copy(); own = {}
        order = {f'spine_0{k}': spine for k in range(1, 6)}; order.update(neck_01=head[0], neck_02=head[0], head=head[1]); given = {}
        def fk(k):
            p = s.par[k]; D[:, k] = D[:, p] if p >= 0 else np.eye(3); P[:, k] = P[:, p] + (D[:, p] @ (s.p0[k] - s.p0[p])[None, :, None])[..., 0] if p >= 0 else s.p0[k]
        def limb(a, b, c, goal, turn, pole):
            """Two bones to a goal."""
            A = P[:, a]; l1, l2 = np.linalg.norm(s.p0[b] - s.p0[a]), np.linalg.norm(s.p0[c] - s.p0[b]); v = goal - A; d = np.clip(np.linalg.norm(v, axis=1), .12, (l1 + l2) * .995); u = v / np.linalg.norm(v, axis=1, keepdims=True); pole = np.broadcast_to(pole, u.shape); q = pole - (pole * u).sum(1, keepdims=True) * u; q /= np.linalg.norm(q, axis=1, keepdims=True) + 1e-9; ca = np.clip((l1 ** 2 + d ** 2 - l2 ** 2) / (2 * l1 * d), -1, 1); el = A + u * (ca * l1)[:, None] + q * (np.sqrt(1 - ca ** 2) * l1)[:, None]; end = A + u * d[:, None]; r1, r2 = s.p0[b] - s.p0[a], s.p0[c] - s.p0[b]; bend = np.cross(r1, r2); n0 = np.cross(np.broadcast_to(bend, u.shape), 0 * u + r1); up0 = lambda r: np.broadcast_to(np.cross(bend, r) * 1., u.shape); nb = np.cross(el - A, end - el); w = np.linalg.norm(nb, axis=1, keepdims=True); nb = np.where(w > 1e-6, nb / (w + 1e-12), np.cross(u, q)); f0 = lambda r: frame(np.broadcast_to(r, u.shape), np.broadcast_to(bend / np.linalg.norm(bend), u.shape)); given[a] = frame(el - A, nb) @ f0(r1).transpose(0, 2, 1); given[b] = frame(end - el, nb) @ f0(r2).transpose(0, 2, 1); given[c] = turn if turn is not None else given[b]
        ends = {}
        for sd in 'lr': g = 1 if sd == 'l' else -1; ends[s.i[f'thigh_{sd}']] = ('calf_' + sd, 'foot_' + sd, feet[sd]); ends[s.i[f'upperarm_{sd}']] = ('lowerarm_' + sd, 'hand_' + sd, hands[sd])
        done = [False] * N
        def visit(k):
            if done[k]: return
            if s.par[k] >= 0: visit(s.par[k])
            fk(k); nm = s.names[k]
            if nm == 'pelvis': P[:, k] = pel; D[:, k] = Rp
            elif nm in order: D[:, k] = D[:, k] @ order[nm]
            elif k in ends and hasattr(ends[k][2], '__len__') and ends[k][2] is not None: b, c, (goal, turn, pole) = ends[k]; limb(k, s.i[b], s.i[c], goal(P, D) if callable(goal) else goal, turn(D) if callable(turn) else turn, pole)
            if k in given: D[:, k] = given[k]
            for sd in 'lr':
                q = curl.get(sd, 0)
                if nm.endswith('_' + sd) and nm.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb') and 'metacarpal' not in nm and np.any(q):
                    hand = s.i['hand_' + sd]; o = s.p0[s.i['middle_01_' + sd]] - s.p0[hand]; side = s.p0[s.i['index_01_' + sd]] - s.p0[s.i['pinky_01_' + sd]]; palm = np.cross(o, side) * (1 if sd == 'l' else -1); ax = np.cross(o, palm); ax = ax / np.linalg.norm(ax); sg = own.setdefault(sd, 1. if s.p0[s.i['middle_03_' + sd]] @ palm < 0 else 1.); a = np.asarray(q, float) * (.45 if 'thumb' in nm else 1.) * {'01': .9, '02': 1.1, '03': .8}[nm.split('_')[1]]; D[:, k] = D[:, k] @ rot(ax, np.broadcast_to(a, (n,)))
            done[k] = True
        for k in range(N): visit(k)
        return np.concatenate([D, (P - (D @ s.p0[None, :, :, None])[..., 0])[..., None]], -1)
    def write(s, M, out):
        """M: deltas. Out go the numbers for Unreal and an .fbx for the clothes."""
        np.savez_compressed(out + '.npz', names=np.array(s.names), delta=M.astype(np.float32), fps=FPS); n = len(M); H = np.zeros((n, len(s.names), 4, 4)); H[:, :, :3] = M; H[:, :, 3, 3] = 1; Wi = np.linalg.inv(s.W); L = np.array([np.array(b.matrix_local) for b in s.arm.data.bones]); S = Wi @ H @ s.W @ L; act = bpy.data.actions.new('move'); s.arm.animation_data_create().action = act
        for k, nm in enumerate(s.names):
            p = s.par[k]; loc = np.linalg.inv(L[k]) @ S[:, k] if p < 0 else np.linalg.inv(np.linalg.inv(L[p]) @ L[k]) @ np.linalg.inv(S[:, p]) @ S[:, k]
            if np.abs(loc - np.eye(4)).max() < 1e-6: continue
            b = s.arm.pose.bones[nm]; b.rotation_mode = 'QUATERNION'; q0 = None
            for f in range(n):
                m = Matrix(loc[f].tolist()); q = m.to_quaternion(); q0 is not None and q.dot(q0) < 0 and q.negate(); q0 = q; b.rotation_quaternion = q; b.location = m.translation; b.keyframe_insert('rotation_quaternion', frame=f + 1); b.keyframe_insert('location', frame=f + 1)
        sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, n; [o.select_set(o == s.arm or o.type == 'MESH') for o in bpy.data.objects]; bpy.context.view_layer.objects.active = s.arm; bpy.ops.export_scene.fbx(filepath=out + '.fbx', use_selection=True, add_leaf_bones=False, bake_anim=True, bake_anim_simplify_factor=0., bake_anim_use_nla_strips=False, bake_anim_use_all_actions=False)
def move(B, kind, seed, n):
    t = np.arange(n) / FPS; L = Life(seed, t); J = B.at; hip = J('pelvis'); H = B.p0[:, 2].max() / 1.7; o = np.zeros(n); col = lambda *v: np.stack(np.broadcast_arrays(*[np.asarray(q, float) for q in v], o)[:-1], -1); br = np.sin(TAU * t / L.r('breath', 3.0, 4.6) + L.r('b0', 0, 6)); fast = np.sin(TAU * t / L.r('gasp', .9, 1.4))
    pel = col(hip[0] + L('px', .008), hip[1] + L('py', .008), hip[2] - .012 + L('pz', .003)); Rp = rot(Z, L('pyaw', 2.)) @ rot(Y, L('proll', 1.2)); lean = o + 1.; side = L('side', .7); tw = L('tw', 1.); nod = L('nod', 3.); look = L('look', 6., .22); tilt = L('tilt', 2.); feet = {}; hands = {}; curl = dict(l=o + 14 + L('cl', 5), r=o + 14 + L('cr', 5)); W_ = {}
    for sd, g in (('l', 1), ('r', -1)): a = J('foot_' + sd); feet[sd] = (col(a[0] + g * L.r('wide' + sd, -.01, .05), a[1] + L.r('step' + sd, -.09, .09), a[2]), rot(Z, o + g * L.r('toe' + sd, 2, 16)), np.array([g * .18, -1., 0]))
    hang = lambda sd, g: (lambda P, D: P[:, B.i['upperarm_' + sd]] + col(g * (.075 + .015 * L('hx' + sd)), -.05 + .03 * L('hy' + sd), -.555 * H), None, np.array([g * .15, 1., 0]))
    def rel(x, y, z, sd): # a place before the chest, moving with it
        return lambda P, D: P[:, B.i['spine_04']] + (D[:, B.i['spine_04']] @ col(x, y, z)[..., None])[..., 0]
    grip = lambda sd, *turns: (lambda D: np.broadcast_to(np.linalg.multi_dot(turns) if len(turns) > 1 else turns[0], (n, 3, 3)))
    for sd, g in (('l', 1), ('r', -1)): hands[sd] = hang(sd, g)
    down = lambda a, b=0., c=0.: rot(X, o + a) @ rot(Y, o + b) @ rot(Z, o + c)
    pitch = lambda a: rot(X, a) # + leans him forward: he faces -y
    if kind == 'watch': lean = lean + 1.5 + br * .4
    if kind == 'chat':
        for sd, g in (('l', 1), ('r', -1)): k = ease(L('talk' + sd, 1., .30), -.1, .8); hands[sd] = ((lambda k, sd, g: lambda P, D: hang(sd, g)[0](P, D) * (1 - k[:, None]) + rel(g * (.20 + .05 * L('gx' + sd, 1, .9)), -.30, -.12 + .07 * L('gz' + sd, 1, .8), sd)(P, D) * k[:, None])(k, sd, g), None, np.array([g * .8, .7, -.5]))
        nod = nod + L('yes', 4, .8); look = look + L('look2', 8, .3)
    if kind in ('kneel', 'bowed', 'tend'):
        sit = L.r('sit', .0, 1.); kn = .10 * H; ka = np.linalg.norm(J('calf_l') - J('foot_l')); th = np.linalg.norm(J('thigh_l') - J('calf_l')); bow = dict(kneel=16 + 9 * np.sin(TAU * t / L.r('bowp', 4.5, 8) + L.r('bow0', 0, 6)) + L('bow', 4), bowed=92 + 5 * L('bow', 1.) + 3 * br, tend=34 + 5 * L('bow', 1.))[kind]; back = .20 + .12 * sit if kind == 'kneel' else .27; pel = col(L('px', .01), hip[1] + back + L('py', .01), kn + th * (.86 - .32 * sit if kind == 'kneel' else .56) + .012 * br); Rp = rot(Z, L('pyaw', 2.)) @ pitch(bow * .35); lean = bow * .65; nod = nod + (18 if kind != 'tend' else 14)
        for sd, g in (('l', 1), ('r', -1)): w = g * (.10 + L.r('kw' + sd, 0, .05)); feet[sd] = (col(w, hip[1] - .02 + ka * .93, .085), rot(X, o - 62.), np.array([g * .10, -1., -.55]))
        if kind == 'kneel':
            for sd, g in (('l', 1), ('r', -1)): hands[sd] = (rel(g * .030, -.235 + .01 * L('cx', 1), .035 + .02 * br * .3, sd), (lambda sd, g: lambda D: D[:, B.i['spine_04']] @ np.broadcast_to(swing(J('middle_01_' + sd) - J('hand_' + sd), np.array([-g * .16, -.42, 1.])), (n, 3, 3)))(sd, g), np.array([g * .9, .3, -1.])); curl[sd] = o + 26
        if kind == 'bowed':
            for sd, g in (('l', 1), ('r', -1)): hands[sd] = (col(g * (.17 + .03 * L.r('hw' + sd, 0, 1)), hip[1] - .52 * H + L('hf' + sd, .008), .055), np.broadcast_to(swing(J('middle_01_' + sd) - J('hand_' + sd), np.array([-g * .15, -1., -.05])), (n, 3, 3)), np.array([g * 1., .4, .4])); curl[sd] = o + 10
        if kind == 'tend':
            for sd, g in (('l', 1), ('r', -1)): hands[sd] = (col(g * .10 + .05 * L('tx' + sd, 1, .5), hip[1] - .36 * H + .05 * L('ty' + sd, 1, .45), .30 + .06 * L('tz' + sd, 1, .5)), np.broadcast_to(swing(J('middle_01_' + sd) - J('hand_' + sd), np.array([-g * .35, -.8, -.45])), (n, 3, 3)), np.array([g * 1., .5, .1])); curl[sd] = 28 + 16 * L('pinch' + sd, 1, .7)
    if kind == 'dig':
        T = L.r('dig', 2.3, 3.1); ph = (t / T + L.r('dig0', 0, 1)) % 1; up = ease(ph, 0, .42) * (1 - ease(ph, .50, .64)); hit = ease(ph, .52, .64) * (1 - ease(ph, .72, .98)); bend = 14 + 26 * (1 - up) + 8 * hit; lean = bend * .6 + L('dl', 1.5); Rp = Rp @ pitch(bend * .4) @ rot(Z, 6 * up); pel = pel + col(0, .07 * (1 - up) + .02, -.075 * (1 - up)); nod = nod + 8
        a, b = feet['l'], feet['r']; feet['l'] = (a[0] + [.05, -.17, 0], a[1], a[2]); feet['r'] = (b[0] + [-.05, .17, 0], b[1], b[2])
        A = np.radians(-28 + 108 * up); ax = np.stack([o + .05, -np.cos(A), np.sin(A)], -1); c0 = lambda P: P[:, B.i['spine_04']] + col(0, -.33 - .02 * up, -.24 + .36 * up)
        for sd, g, k in (('l', 1, .20), ('r', -1, -.24)): hands[sd] = ((lambda k: lambda P, D: c0(P) + ax * k)(k), swing(np.broadcast_to(np.cross(J('middle_01_' + sd) - J('hand_' + sd), J('index_01_' + sd) - J('pinky_01_' + sd)), (n, 3)), np.broadcast_to(np.array([-g * 1., 0, 0.]), (n, 3))), np.array([g * 1., .3, -.6])); curl[sd] = o + 62
    if kind in ('hold', 'cry', 'bear'):
        tr = L('tr', .012, 1.3); hands['r'] = (rel(-.27 + L('tx', .02) + tr, -.36, .24 + .02 * L('tz', 1, .4), 'r'), lambda D: rot(X, o - 78 + L('tq', 4)) @ rot(Z, o - 12), np.array([-.7, .2, -1.])); curl['r'] = o + 66; look = look + L('l2', 9, .25)
        if kind == 'cry': k = .5 + .5 * L('cry', 1, .55); lean = lean - 6 + 3 * fast; nod = nod - 14; hands['l'] = (rel(.33 + .05 * L('fx', 1, .8), -.26, .34 + .16 * k + .03 * L('fz', 1, 1.6), 'l'), None, np.array([1., .3, -.3])); curl['l'] = o + 58; hands['r'] = (rel(-.30 + tr, -.28, .36 + .05 * k, 'r'), hands['r'][1], hands['r'][2])
    if kind == 'offer':
        for sd, g in (('l', 1), ('r', -1)): hands[sd] = (rel(g * .045, -.30 + .008 * br, -.06 + .01 * L('oz', 1), sd), (lambda sd, g: lambda D: D[:, B.i['spine_04']] @ np.broadcast_to(rot(Y, np.array(-g * 62.)) @ swing(J('middle_01_' + sd) - J('hand_' + sd), np.array([-g * .55, -.75, .30])), (n, 3, 3)))(sd, g), np.array([g * .9, .5, -1.])); curl[sd] = o + 34
        lean = lean + 3; nod = nod + 9
    if kind == 'cower':
        k = ease(t, L.r('c0', 0, .8), L.r('c1', 1.2, 2.2)); dep = L.r('dep', .7, 1.); pel = pel + col(0, .13 * k * dep, -.34 * H * k * dep + .008 * fast); Rp = Rp @ pitch(16 * k) @ rot(Z, L.r('cz', -24, 24) * k); lean = lean + 30 * k * dep + 1.5 * fast; nod = nod + 16 * k; look = look + L.r('away', -34, 34) * k
        a, b = feet['l'], feet['r']; feet['l'] = (a[0] + [.04, -.13, 0], a[1], a[2]); feet['r'] = (b[0] + [-.04, .15, .0], b[1], b[2]); hi = 'l' if L.r('which', 0, 1) < .5 else 'r'
        for sd, g in (('l', 1), ('r', -1)): top = sd == hi; goal = rel(g * (.02 if top else .10), -.30, .40 if top else .16, sd); h0 = hang(sd, g)[0]; hands[sd] = ((lambda goal, h0, sd: lambda P, D: h0(P, D) * (1 - k[:, None]) + (goal(P, D) + col(L('sx' + sd, .012, 1.7), 0, L('sz' + sd, .012, 1.5))) * k[:, None])(goal, h0, sd), None, np.array([g * 1., -.2, .1 if top else -.8])); curl[sd] = o + 24
    S = np.einsum('nij,njk->nik', pitch(lean / 5), rot(Y, side / 5)) @ rot(Z, tw / 5); hd = (pitch(nod / 3) @ rot(Z, look / 3), pitch(nod / 3) @ rot(Z, look / 3) @ rot(Y, tilt)); return B.solve(n, pel, Rp, S, hd, feet, hands, curl)
MOVES = ('watch', 'chat', 'kneel', 'bowed', 'tend', 'dig', 'hold', 'cry', 'offer', 'cower')
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; B = Body(A[0]); B.write(move(B, A[1], int(A[2]), int(A[3])), A[4]); print('done', A[1], A[2])
