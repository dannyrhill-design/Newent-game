"""The Forsaken's head again, for one picture that fills the screen: sculpted at 1 mm instead of 1.25, then every edge halved, with flesh that has gone bad.
Usage: sculpt_face.py head|teeth   (writes <work>/face.npz and <work>/teeth.npz; about two minutes). Uses forsaken/src/sculpt.py."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('CINEMA_WORK', os.path.join(HERE, '..', 'work')); os.makedirs(WORK, exist_ok=True)
sys.path.insert(0, os.path.join(HERE, '..', '..', 'forsaken', 'src'))
import sculpt as S
from sculpt import EYE, cracks, noise, normals, ridge, smooth
FINE = .8
_Mould = S.Mould
class Fine(_Mould):
    def __init__(s, lo, hi, h): super().__init__(lo, hi, h * FINE)


def flesh(v, n):
    """Colour, wetness and extra depth: grey drowned skin, bruised and veined, black where it has died, raw where that ends."""
    ax, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; g = lambda s, k, o=3: noise(v, s, k, o)
    pale, sick, bruise, raw, dead, fat = [np.array(c, np.float32) for c in ((.34, .315, .27), (.21, .235, .165), (.13, .085, .115), (.20, .038, .028), (.024, .019, .017), (.38, .31, .18))]
    mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[:, None]
    c = pale * (.62 + .7 * g(16, 1, 4))[:, None]; c = mix(c, sick, .75 * smooth(.45, .68, g(19, 2))); c = mix(c, bruise, .8 * smooth(.56, .75, g(24, 3)))
    mouth = np.linalg.norm((v - (0, 1.7785, .150)) / (1.35, .85, 1.2), axis=1); eye = np.minimum(*[np.linalg.norm((v - EYE * (s, 1, 1)) / (1.3, 1, 1.4), axis=1) for s in (1, -1)])
    c = mix(c, raw * .9, .85 * smooth(.034, .015, mouth) * (.5 + .8 * g(90, 4))); c = mix(c, bruise * .5, .85 * smooth(.040, .023, eye)); c = mix(c, raw * .55, .9 * smooth(.026, .019, eye)); c = mix(c, raw, .35 * smooth(.030, .012, np.linalg.norm(v - (0, 1.823, .175), axis=1)))
    vein = smooth(.93, 1., ridge(noise(v * (1, .7, 1), 42, 9, 2))) * smooth(.42, .58, g(13, 12, 2)); c = mix(c, np.array([.075, .055, .10]), .75 * vein)
    rot = g(21, 21, 4) + .16 * smooth(.02, .06, ax) * (z > .0) - .10 * smooth(.05, .02, ax) * smooth(1.90, 1.95, y); hole = smooth(.665, .73, rot); edge = smooth(.60, .655, rot) * (1 - hole); c = mix(c, fat, .55 * edge * (g(70, 5) > .5)); c = mix(c, raw, .8 * edge); c = mix(c, dead, .94 * hole)
    line = cracks(v, .015, 31, .07) * smooth(.45, .62, g(12, 32, 2)); c = mix(c, raw * .35, .8 * line); tear = smooth(.0045, .0015, np.abs(ax - .036 - .005 * g(40, 30))) * smooth(1.864, 1.85, y) * smooth(1.72, 1.80, y) * (z > .06); c = mix(c, dead * .8, .8 * tear); c = mix(c, dead, .85 * smooth(1.94, 1.985, y) * smooth(.40, .60, g(28, 33)))
    deep = -.0016 * hole * (.5 + g(120, 6)) + .0007 * edge - .0009 * line + .0006 * vein + .0005 * (g(330, 7, 3) - .5); wet = np.clip(.75 * edge + .6 * tear + .8 * smooth(.030, .012, mouth) + .7 * smooth(.028, .018, eye) + .5 * smooth(.5, .7, g(15, 8)) * smooth(1.90, 1.93, y), 0, 1)
    return c * (.9 + .25 * g(400, 9, 2))[:, None], deep, wet, hole


def keep(part, v, f, col, rough, glow=None):
    v, f = S.divide(v.astype(np.float32), f.astype(np.int64)); v = v.astype(np.float32); f = f.astype(np.int32); n = normals(v, f)
    if part == 'head': c, d, wet, hole = flesh(v, n); v = v + n * d[:, None]; np.savez(f'{WORK}/face.npz', v=v, f=f, col=c.astype(np.float32), wet=wet.astype(np.float32), dead=hole.astype(np.float32)); print('face', len(v), len(f))


def teeth():
    S.Mould = Fine; v, f, _, _, _ = S.teeth(); k = np.arange(len(v)) >= S.UPPER; n = normals(v, f); root = np.where(k, 1.7610, 1.7970); gum = smooth(.0062, .0040, np.abs(v[:, 1] - root) + .0016 * (noise(v, 160, 3, 2) - .5)); tip = smooth(.006, .017, np.abs(v[:, 1] - root))
    rot = noise(v, 210, 5, 4); hole = smooth(.60, .70, rot + .06 * smooth(.35, .0, tip)); chip = smooth(.62, .72, noise(v, 130, 8, 2)) * smooth(.55, .9, tip); v = v - n * (.0011 * hole + .0021 * chip)[:, None] * (1 - gum)[:, None]
    lines = noise(v * (1, .12, 1), 700, 6, 2); c = np.array([.50, .36, .15]) * (.45 + .75 * noise(v, 120, 7, 3) + .25 * lines)[:, None]; brown = np.array([.12, .055, .020]); q = np.clip(smooth(.45, .62, rot) * .8 + .7 * (1 - smooth(.0, .35, tip)), 0, 1)[:, None]; c = c + (brown - c) * q; c = c + (np.array([.008, .006, .005]) - c) * hole[:, None]; c = c + (np.array([.11, .022, .024]) * (.5 + noise(v, 200, 9, 3))[:, None] - c) * gum[:, None]
    np.savez(f'{WORK}/teeth.npz', v=v.astype(np.float32), f=f.astype(np.int32), col=np.clip(c, 0, 1).astype(np.float32), lower=k, gum=gum.astype(np.float32)); print('teeth', len(v))


if __name__ == '__main__':
    S.Mould = Fine; S.save = keep; what = sys.argv[1]
    S.head() if what == 'head' else teeth()
