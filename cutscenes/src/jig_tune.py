"""The jig's tune for the film, by real players: a fiddle, a plucked bass, and a drum under his feet. The notes are those of map/src/fx/jig-tune.js.
    VSCO=... CACHE=... python jig_tune.py jig.wav      (9 s and a tail; see catacombs-sound/README.md for the players)"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'catacombs-sound'))
import numpy as np, soundfile as sf
import orchestra as o
from score import Score
o.BANK['fiddle'] = ('Strings/Solo Violin/Arco Vib', 'long', 1, 2); o.BANK['fiddle.spic'] = ('Strings/Solo Violin/spic', 'short', 1, 3); o.SITS['fiddle'] = (-.15, .18)
Q = 1 / 6
BARS = [[66, 69, 74, 73, 69, 66], [67, 71, 74, 71, 67, 71], [69, 73, 76, 79, 76, 73], [74, 78, 81, 78, 74, 69], [71, 74, 79, 78, 79, 83], [81, 78, 74, 76, 73, 69], [71, 0, 73, 74, 0, 76], [78, 81, 85, 86, 0, 0]]
LOW = [(50, 57), (55, 50), (57, 52), (50, 57), (55, 50), (50, 57), (55, 57), (57, 50)]
p = Score(4); s = p.section(9, t0=0, t1=9, beats=1)
for i, b in enumerate(BARS):
    for k, n in enumerate(b):
        if not n: continue
        long = 7 if (i, k) == (7, 3) else 2 if k < 5 and b[k + 1] == 0 else 1; loud = .92 if k % 3 == 0 else .66
        s.put('fiddle', n, (i * 6 + k) * Q, long * Q * 1.05, loud); s.put('fiddle.spic', n, (i * 6 + k) * Q, Q, loud)
        if k == 0 or (i, k) == (7, 3): s.put('fiddle', 62 if n > 69 else 57, (i * 6 + k) * Q, long * Q * 1.1, .5)          # an open string under the first of a bar
    for k, n in zip((0, 3), LOW[i]): s.put('cb.pizz', n - 12, (i * 6 + k) * Q, .4, .8); s.put('vc.pizz', n, (i * 6 + k) * Q, .4, .62)
x = p.play(tail=2., wet=.28, seconds=1.1); x = np.pad(x, ((0, max(0, 11 * o.FS - len(x))), (0, 0)))[:11 * o.FS]; rng = np.random.default_rng(2); t = np.arange(int(.3 * o.FS)) / o.FS
def stamp(at, v, hi=120):
    f = 46 + hi * np.exp(-t * 34); y = np.sin(2 * np.pi * np.cumsum(f) / o.FS) * np.exp(-t * 15) + .25 * rng.standard_normal(len(t)) * np.exp(-t * 90); i = int(at * o.FS); x[i:i + len(t)] += v * y[:, None]
k = np.abs(x).max()
for q in [n * 3 + 2.2 for n in range(14)] + [46.6]: stamp(q * Q, (.42 if q < 46 else .9) * k)
for q in range(48): q % 3 == 0 or q > 44 or stamp(q * Q, .10 * k, 260)
x = o.master(x, -17); f = int(.8 * o.FS); x[-f:] *= np.linspace(1, 0, f)[:, None]; sf.write(sys.argv[1], x, o.FS, subtype='PCM_24'); print(len(x) / o.FS, np.abs(x).max())
