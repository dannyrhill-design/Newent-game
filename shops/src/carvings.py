"""The shaped things: a very detailed carving of each, thinned and baked in Blender by areas/src/sculpt.py."""
import inspect, numpy as np
import fit
from sculpt import carve, piece, Clay, V, euler, normals, biggest, smoothed, proud, mix, hexc
from surfaces import st
from kit_noise import noise


def _skull():
    c = Clay((-.10, -.13, -.02), (.10, .12, .20), .0011); c.ball((0, .018, .125), (.070, .086, .066), k=.01); c.ball((0, -.040, .118), (.056, .050, .050), k=.03); c.ball((0, -.060, .062), (.036, .034, .036), k=.02)
    for s in (-1, 1): c.muscle((s * .062, -.050, .078), (s * .070, .015, .080), .007, .009, .010); c.ball((s * .040, -.066, .072), (.018, .014, .014), k=.015); c.muscle((s * .012, -.092, .124), (s * .052, -.078, .122), .008, .009, .012); c.ball((s * .031, -.092, .099), (.019, .026, .0165), k=.006, op='sub'); c.ball((s * .066, -.010, .108), (.010, .036, .026), k=.02, op='sub'); c.cone((s * .058, .012, .070), (s * .056, .004, .034), .013, .009, .01); c.tube([(s * .056, -.002, .036), (s * .050, -.012, .010), (s * .030, -.066, .000), (0, -.088, -.002)], [.010, .010, .010, .012], .008)
    c.ball((0, -.098, .078), (.010, .020, .014), k=.004, op='sub'); c.cone((0, -.086, .106), (0, -.100, .090), .006, .005, .005)
    for i in range(12):
        a = (i - 5.5) * .235; x, y = np.sin(a) * .028, -.062 - np.cos(a) * .030
        c.ball((x, y, .040), (.0036, .0034, .0075), k=.001); c.ball((x, y + .001, .0215), (.0034, .0032, .0070), k=.001)
    c.ball((0, -.045, .030), (.030, .040, .0035), k=.002, op='sub'); v, f = biggest(*c.mesh()); n = normals(v, f); p = proud(v, f, n, 14, .0016); v = v + n * ((noise(v, .012, 3, 4)) * .0006)[:, None]; crack = np.exp(-(noise(v, .05, 7, 3) / .012) ** 2) * (v[:, 2] > .09); m = noise(v, .05, 5, 4) * .5 + .5; col = mix(hexc('#8f7a55'), hexc('#ddcda6'), np.clip(m + p * .4, 0, 1)); col = mix(col, hexc('#2a1d10'), np.clip(-p * .75 + crack * .7, 0, .9)); return v, f, dict(paint=col), .55 + .2 * m


def _pig():
    c = Clay((-.22, -.36, -.03), (.22, .20, .40), .0024); c.ball((0, .02, .16), (.135, .16, .145), k=.03); c.cone((0, -.06, .135), (0, -.245, .105), .108, .066, .06); c.cone((0, -.22, .108), (0, -.285, .115), .060, .056, .01); c.ball((0, -.290, .116), (.058, .012, .050), euler(-8), k=.008)
    for s in (-1, 1):
        c.ball((s * .022, -.302, .118), (.0105, .016, .015), k=.004, op='sub'); c.ball((s * .085, -.02, .10), (.075, .10, .085), k=.05); c.muscle((s * .035, -.115, .235), (s * .095, -.075, .232), .020, .018, .02); c.ball((s * .066, -.128, .205), (.020, .012, .010), k=.008); c.muscle((s * .042, -.142, .205), (s * .090, -.120, .205), .0035, .010, .004, op='sub')
        c.tube([(s * .085, .02, .285), (s * .145, -.02, .325), (s * .165, -.10, .275), (s * .150, -.155, .215)], [.034, .046, .034, .008], .02); c.ball((s * .150, -.075, .290), (.018, .06, .045), euler(30, s * -30, 0), k=.02, op='sub'); c.tube([(s * .048, -.20, .070), (s * .064, -.225, .092), (s * .058, -.235, .112)], [.010, .008, .002], .004)
    c.muscle((-.07, -.17, .068), (.07, -.17, .068), .006, .10, .008, op='sub')
    for i in range(5): c.muscle((-.05, -.135 - i * .028, .178 - i * .010), (.05, -.135 - i * .028, .178 - i * .010), .004, .006, .006, op='sub')
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 2); n = normals(v, f); p = proud(v, f, n, 14, .003); fold = np.sin((v[:, 1] * 60 + noise(v, .09, 3, 3) * 5)) * .0009; v = v + n * (fold + noise(v, .008, 5, 3) * .0006)[:, None]; m = noise(v, .10, 8, 4) * .5 + .5; col = mix(hexc('#b98672'), hexc('#dcb49c'), np.clip(m + p * .3, 0, 1)); col = mix(col, hexc('#7d3a35'), np.clip(-p * .7, 0, .8)); nose = v[:, 1] < -.272; col[nose] = col[nose] * [.92, .68, .66]
    cut = st(.10, .15, v[:, 1] + noise(v, .05, 9, 3) * .03); col = mix(col, mix(hexc('#5e0f0c'), hexc('#a5322a'), noise(v, .02, 11, 3) * .5 + .5), cut); dirt = st(.3, .7, noise(v, .06, 12, 4)); col = mix(col, hexc('#4a2a22'), dirt * .35); return v, f, dict(paint=np.clip(col, 0, 1)), .42 + .2 * dirt - .1 * cut


def _side():
    """Half a beast hung by the leg, cut face to the front."""
    c = Clay((-.34, -.30, -.02), (.34, .30, 1.95), .0060); c.tube([(0, .02, 1.90), (.01, .02, 1.72), (.03, .03, 1.50)], [.036, .050, .11], .04); c.ball((.04, .03, 1.36), (.17, .14, .26), k=.08); c.ball((.02, .04, .95), (.19, .13, .42), k=.10); c.ball((-.01, .04, .50), (.21, .15, .32), k=.10); c.cone((-.02, .03, .30), (-.08, .0, .10), .13, .085, .08); c.tube([(.12, -.03, .48), (.20, -.10, .36), (.17, -.14, .18)], [.075, .052, .038], .05)
    c.ball((.03, -.17, .78), (.125, .16, .50), k=.05, op='sub')
    for i in range(10): z = .44 + i * .070; w = .13 * np.sin(np.pi * (.22 + .07 * i)) ** .5; c.tube([(-.12, .00, z + .03), (-.02, .035, z + .012), (.11, .012, z - .03), (.17, -.03, z - .06)], [.0125, .014, .013, .010], .012)
    c.tube([(-.135, .0, z) for z in np.linspace(.28, 1.42, 12)], [.032] * 12, .02)
    for z in np.linspace(.30, 1.40, 20): c.ball((-.150, -.018, z), (.020, .020, .018), k=.006)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 1); n = normals(v, f); p = proud(v, f, n, 12, .006); inside = st(-.1, .35, -n[:, 1]) * (np.abs(v[:, 0]) < .30); m = noise(v, .16, 3, 4) * .5 + .5; g = noise(v * [1, 1, .25], .03, 6, 3) * .5 + .5; red = mix(hexc('#4e0d0c'), hexc('#a1332b'), g); fat = mix(hexc('#b9966f'), hexc('#e2cba4'), m); k = st(.42, .56, noise(v * [1, 1, .4], .13, 9, 4) * .5 + .5 + .25 * p); col = mix(red, fat, np.where(inside > .4, k * .55 + .45 * st(.3, .9, p), .35 + .6 * k)); col = mix(col, hexc('#2a0706'), np.clip(-p, 0, 1) * .75); return v + n * (g * .0012)[:, None], f, dict(paint=np.clip(col, 0, 1)), .36 + .25 * k


def _knight():
    """A chessman's horse, head to foot, one unit wide in the neck."""
    c = Clay((-.22, -.46, .0), (.22, .32, 1.05), .0042); c.tube([(0, .06, .05), (0, .08, .28), (0, .05, .52), (0, -.02, .72)], [.19, .165, .135, .115], .05); c.cone((0, -.05, .74), (0, -.30, .56), .115, .070, .05); c.ball((0, -.335, .535), (.066, .055, .060), k=.03)
    for s in (-1, 1): c.ball((s * .055, -.05, .70), (.065, .095, .095), k=.03); c.cone((s * .045, .0, .83), (s * .062, .01, .95), .032, .006, .02); c.ball((s * .060, -.03, .885), (.014, .012, .04), k=.01, op='sub'); c.ball((s * .092, -.135, .735), (.020, .030, .018), euler(-30), k=.008); c.ball((s * .085, -.145, .757), (.03, .05, .012), euler(-30), k=.012); c.ball((s * .038, -.372, .555), (.014, .018, .014), k=.006, op='sub'); c.muscle((s * .075, -.31, .503), (s * .082, -.22, .545), .006, .012, .006, op='sub'); c.muscle((s * .075, -.12, .66), (s * .060, -.29, .60), .012, .010, .015)
    for i in range(11): t = i / 10; y, z = .02 + .20 * np.sin(t * 2.4), .90 - t * .78; c.tube([(0, y - .03, z + .05), (.03 * (-1) ** i, y + .025, z - .01), (.055 * (-1) ** i, y + .035, z - .09)], [.030, .032, .010], .012)
    v, f = biggest(*c.mesh()); v = smoothed(v, f, 1); n = normals(v, f); p = proud(v, f, n, 14, .004); g = noise(v * [1, 1, .15], .012, 4, 3) * .5 + .5; k = (.72 + .22 * g)[:, None] * np.ones(3); k = mix(k, (.18, .15, .12), np.clip(-p * .8, 0, .9)); k = mix(k, (1, .97, .9), np.clip(p, 0, 1) * .35); return v, f, dict(paint=np.clip(k, 0, 1)), .38 + .2 * g


SIZE = dict(skull=(5200, 512, .003), pig=(6500, 1024, .008), side=(9000, 1024, .018), knight=(6000, 1024, .012)); MAKE = dict(skull=_skull, pig=_pig, side=_side, knight=_knight)
def carving(k):
    t, s, cage = SIZE[k]; fn = MAKE[k]; return fit.G((carve(f'shop-{k}', fn, t, s, cage, src=inspect.getsource(fn))['paint'], piece(f'shop-{k}')))
if __name__ == '__main__':
    import sys
    for k in sys.argv[1:]: carving(k)
