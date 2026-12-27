"""The railway in the game's metres, from trains/railway-path.json. x is across the track, towards the glass; z along it."""
import json, os
import numpy as np
PARTS = os.environ.get('BIRDS_WORK', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work'))
DATA = json.load(open(f'{PARTS}/railway-path.json')); R = np.array(DATA['rails']); N = len(R); HALT = DATA['stops']; MID = np.array([58., -142.])
def rail(z):
    """x, height of the rail, z of the spot, and the unit way forward (x, z), for an array of metres."""
    z = np.atleast_1d(np.asarray(z, float)) % DATA['long']; i = np.floor(z).astype(int) % N; j = (i + 1) % N; f = (z - np.floor(z))[:, None]; P = R[i, :3] * (1 - f) + R[j, :3] * f; a = np.stack([np.sin(R[:, 3]), np.cos(R[:, 3])], 1); D = a[i] * (1 - f) + a[j] * f; return P, D / np.linalg.norm(D, axis=1, keepdims=True)
def spot(x, h, z):
    """A place by the line as the game's (x, height, z): x metres towards the glass, h over the rails."""
    P, D = rail(z); p = P[0]; d = D[0]; return (p[0] + d[1] * x, p[1] + h, p[2] - d[0] * x)
def across(X, Z):
    """The other way round, for many places: (x, z) in the railway's metres."""
    from scipy.spatial import cKDTree
    t = cKDTree(R[:, [0, 2]]); _, i = t.query(np.stack([X, Z], 1)); d = np.stack([X, Z], 1) - R[i][:, [0, 2]]; s, c = np.sin(R[i, 3]), np.cos(R[i, 3]); return d[:, 0] * c - d[:, 1] * s, i + d[:, 0] * s + d[:, 1] * c
