"""The arm's 30 bones: short ones at the thin end, where it curls tightest."""
import numpy as np
from arm import LEN, UNDER, radius
N = 30; _s = np.linspace(0, LEN, 4001); _d = np.r_[0, np.cumsum(np.diff(_s) / (radius((_s[1:] + _s[:-1]) / 2) + .10))]; JOINT = np.interp(np.linspace(0, _d[-1], N + 1), _d, _s); MID = (JOINT[1:] + JOINT[:-1]) / 2; NAMES = [f'arm_{i:02d}' for i in range(N)]
def weights(s):
    """Four bones a point, blended with a cubic so that bends stay round."""
    p = np.interp(s, np.r_[MID[0] - (MID[1] - MID[0]), MID, MID[-1] + (MID[-1] - MID[-2])], np.arange(-1, N + 1)); i = np.floor(p).astype(int); f = p - i; B = np.stack([(1 - f) ** 3, 3 * f ** 3 - 6 * f ** 2 + 4, -3 * f ** 3 + 3 * f ** 2 + 3 * f + 1, f ** 3], 1) / 6; return np.clip(i[:, None] + np.arange(-1, 3), 0, N - 1), B
