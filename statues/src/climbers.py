"""Climbing plants: woody stems that wander over given lines, hung with real photographed leaves."""
import os, numpy as np, trimesh, kit
from PIL import Image

LEAF = os.environ.get('LEAVES', os.path.join(kit.HERE, '..', 'work', 'shrub_03'))


def leaf_kinds(points=8):
    """Leaf outlines cut from the Poly Haven plant's own leaves: (outline and midrib points, texture places, triangles)."""
    m = next(iter(trimesh.load(f'{LEAF}/2k/shrub_03_2k.gltf', process=False).geometry.values())); uv = m.visual.uv; kinds = {}
    for c in trimesh.graph.connected_components(m.face_adjacency, nodes=np.arange(len(m.faces)), min_len=20):
        u = uv[np.unique(m.faces[c])]; key = tuple(u.min(0).round(2)); a, b = u.min(0), u.max(0)
        if key in kinds or b[1] > .9 and a[1] < .1 or a[0] > .7 or b[0] - a[0] > .33: continue
        if a[1] < .06 and b[0] - a[0] > .3: continue
        q = u - (a + b) / 2; ang = np.arctan2(q[:, 0], q[:, 1]); ring = []
        for t in np.linspace(-np.pi, np.pi, points, endpoint=False):
            d = np.stack([np.sin(t), np.cos(t)]); ring.append(u[np.argmax(q @ d)])
        ring = np.array(ring); mid = np.array([[ring[:, 0].mean(), a[1] + (b[1] - a[1]) * .5]]); T = np.r_[ring, mid]; h = b[1] - a[1]
        # the stalk is at the bottom of each picture; the leaf hangs from it, folded along its midrib
        P = np.c_[(T[:, 0] - T[:, 0].mean()) / h, np.zeros(len(T)), (a[1] - T[:, 1]) / h]; P[:, 1] = -.45 * np.abs(P[:, 0]) - .22 * (P[:, 2] + .5) ** 2 * (1 if len(kinds) % 2 else -1)
        i = np.arange(points); kinds[key] = (P, T, np.stack([np.full(points, points), i, (i + 1) % points], 1))
    return list(kinds.values())


def leaf_picture(size):
    """The plant's leaf texture, darkened and browned: late December, long untended."""
    im = np.asarray(Image.open(f'{LEAF}/2k/textures/shrub_03_diff_2k.jpg').convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
    g = im.mean(2, keepdims=True); im = im * .55 + g * .45; im = im * np.array([.62, .74, .58]); return (im.clip(0, 1) * 255).astype(np.uint8), np.asarray(Image.open(f'{LEAF}/2k/textures/shrub_03_nor_gl_2k.jpg').convert('RGB').resize((size, size), Image.LANCZOS))


def tube(path, r, sides=6, seed=0, vscale=2.):
    """A stem along `path` (n, 3) with radius r (number or one for each point): positions, normals, texture places, triangles."""
    path = np.asarray(path, float); r = np.broadcast_to(r, len(path)); t = np.gradient(path, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    n = np.cross(t, [.31, .17, .93]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; b = np.cross(t, n); a = np.linspace(0, 2 * np.pi, sides + 1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    N = n[:, None] * np.cos(a)[None, :, None] + b[:, None] * np.sin(a)[None, :, None]; P = path[:, None] + N * r[:, None, None]; u = np.stack([np.broadcast_to(a / (2 * np.pi) * max(.1, r.mean() * 8), (len(path), sides + 1)), np.broadcast_to(L[:, None] * vscale * .5, (len(path), sides + 1))], -1)
    i = np.arange(len(path) * (sides + 1)).reshape(len(path), -1); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    return P.reshape(-1, 3), N.reshape(-1, 3), u.reshape(-1, 2), np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def smooth(p, n):
    """n points along a soft curve through p."""
    from scipy.interpolate import CubicSpline
    p = np.asarray(p, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return CubicSpline(d, p)(np.linspace(0, d[-1], n))


def leaves(rng, stems, count, size, kinds, spread=.05):
    """Scatters leaves along stems. Returns positions, normals, texture places, triangles, tints."""
    V, N, U, F, C = [], [], [], [], []; k = 0; w = np.array([len(s) for s in stems], float); w /= w.sum()
    for _ in range(count):
        s = stems[rng.choice(len(stems), p=w)]; p = s[rng.integers(len(s))] + rng.normal(0, spread, 3) * [1, 1, .8]; P, T, f = kinds[rng.integers(len(kinds))]; a = rng.uniform(0, 2 * np.pi); tilt = rng.normal(.35, .45); z = size * rng.uniform(.55, 1.25)
        ca, sa, ct, st = np.cos(a), np.sin(a), np.cos(tilt), np.sin(tilt); Rx = np.array([[1, 0, 0], [0, ct, -st], [0, st, ct]]); Rz = np.array([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]]); M = Rz @ Rx; q = P * z @ M.T + p
        out = M @ np.array([0, -1., .25]); n = np.repeat(out[None], len(P), 0) + (q - q.mean(0)) / z * .6; n /= np.linalg.norm(n, axis=1, keepdims=True); d = rng.random(); tint = np.array([1.15, .80, .50]) * .8 if d < .16 else np.array([.75, .85, .75]) * rng.uniform(.65, 1.15)
        c = np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]]).sum(0)
        V.append(q); N.append(n); U.append(T); F.append((f if c @ out > 0 else f[:, [0, 2, 1]]) + k); C.append(np.repeat(np.r_[tint.clip(0, 1), 1][None], len(P), 0)); k += len(P)
    return tuple(np.concatenate(x) for x in (V, N, U, F, C))
