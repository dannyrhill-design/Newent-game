"""The people of Newent in 2027, before he came back: the game's happy crowd, in colours of their own and with large pictures.

    python townsfolk.py [NAME ...]      writes $CINEMA_WORK/people/tf-NAME.glb and adds to grips.json"""
import sys
from villagers import *
import crowd_moves
PALETTE = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32) ** 2.2
WHO2 = {f.__name__.replace('_', '-'): f for f in crowd.W}
def colours(f, top, low):
    """The game dyes clothes as it draws them; here the dye goes into the picture."""
    m = f.maps['solid']; D = m['orm'][..., [0, 2]].astype(np.float32) / 255; c = (m['col'].astype(np.float32) / 255) ** 2.2
    for k, q in enumerate((top, low)): c *= 1 - D[..., k:k + 1] * (1 - PALETTE(q))
    m['col'] = (np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8); m['orm'] = m['orm'].copy(); m['orm'][..., 0] = 255; m['orm'][..., 2] = 0
def build2(name, i):
    fn = WHO2[name]; f = fn(); tag = 'tf-' + name; colours_ = (fn.tops[(i * 3 + 1) % len(fn.tops)], fn.bottoms[(i * 2) % len(fn.bottoms)]); p = dict(h=f.h, kind=fn.kind, name=name, tags=()); M, X_ = crowd_moves.make(p); f.finish(crowd_moves.rest(f), size=2048); colours(f, *colours_); people_hi.lighten(f); keep = [k for k in ('walk', 'chat', 'browse', 'wave', 'awe', 'skip', 'clap') if k in M]; w = Wob(8., i); fl, fr = stand(f.h, .115 * f.h / 1.7, 0, 12)
    def still_(t): k = f.h / 1.7; a = 1.4 * np.sin(6.283 * t / 8); return dict(hips=(.02 * k * np.sin(6.283 * t / 8), f.h * .53 - .012 * k, 0), hipr=(0, a, a * .5), spine=(1 + breathing(w, t) * .6, 4 * w('a', t, .1, .3), 0), neck=(-1, 0, 0), head=(-2 + 3 * w('b', t), 10 * w('c', t, .1, .3), 3 * w('d', t)), handL=down(1, f.h), handR=down(-1, f.h), footL=fl, footR=fr)
    C = {k: (M[k][0], M[k][3]) for k in keep}; C['stand'] = (8., still_); print(tag, export.write(f, C, f'{OUT}/{tag}.glb', step=24), flush=True); g = f'{OUT}/grips.json'; J = json.load(open(g)); J[tag] = dict(height=f.h, speed=X_['walk'], **{S: dict(at=f.rig.hold(S)[0].tolist(), axes=np.asarray(f.rig.hold(S)[1]).tolist()) for S in 'LR'}); json.dump(J, open(g, 'w'), indent=1)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for i, n in enumerate(WHO2):
        if len(sys.argv) < 2 or n in sys.argv[1:]: build2(n, i)
