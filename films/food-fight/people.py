"""python people.py <out folder>: the man behind the counter and you, as in the game but with finer pictures, for a camera that comes close. Uses people/src and its data (people/README.md)."""
import os, sys; OUT = os.path.abspath(sys.argv[1]); os.makedirs(OUT, exist_ok=True); os.environ['OUT'] = OUT; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../people/src'))
import numpy as np, kebab, paint, export, importlib
def shadow(c='#241a15', a=.62):   # the same beard, trimmed closer, each hair a speck
    m = np.clip(paint.near((0, 6.33, 1.25), .72, .45, sq=(1, 1.05, 1)) * 1.3 + paint.near((.86, 6.62, .55), .42, .7) + .75 * paint.near((0, 6.86, 1.62), .30, .6, sq=(1, 3., 1)), 0, 1) * (1 - paint.near((0, 6.63, 1.6), .26, .55, sq=(.75, 2., 1))); n = m.shape[0]; g = paint.noise(n, 900, 5, 1); h = paint.noise(n, 420, 17, 1); return (np.clip(m * (.35 + 1.1 * np.clip((g - .4) * 3, 0, 1) * (.5 + h)), 0, 1).astype(np.float32), c, a)
kebab.shadow = shadow; who = sys.argv[2:] or ['man', 'you']
for w in who:
    fn = kebab.CAST[0] if w == 'man' else importlib.import_module('you').CAST[0]; f, D, pose, o = fn(); f.finish(pose(o.get('at', 0.)), seat=o.get('seat'), relax=o.get('relax', ())); print(w, export.write(f, dict(loop=(D, pose)), f'{OUT}/{w}.glb', sizes=(4096, 2048, 1024), hsizes=(2048, 1024), q=(88, 86)))
