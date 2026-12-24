"""Smooth 3D noise, about -1..1, without needing Blender."""
import functools, numpy as np
from scipy.ndimage import map_coordinates


@functools.lru_cache(None)
def _g(seed): return np.random.default_rng(seed).uniform(-1, 1, (32, 32, 32)).astype(np.float32)


def noise(p, scale, seed=0, octaves=3):
    """At points p (n, 3); `scale` is the size of the largest lumps in metres."""
    out = 0; amp = 1; tot = 0
    for o in range(octaves): out = out + amp * map_coordinates(_g(seed), ((p / scale) * 2 ** o + 7.3 * o + 16).T, order=1, mode='grid-wrap'); tot += amp; amp *= .5
    return out / tot * 1.6
