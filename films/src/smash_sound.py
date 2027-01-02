"""The sound of the Triumph's last scene, 27 s: the burning town in the globe, his hand, the smash, glass, water and fire over the table, his laughter over the
fanfare, silence, and "Where next?". It follows straight on the film's sound (290 s), and has the same loudness.
Usage: smash_sound.py <smash.wav, from catacombs-sound/films.py> <forsaken-laugh-source.wav> <where-next.wav, from catacombs-sound/lord.py> <wav to write>"""
import os, sys, types
import numpy as np, soundfile as sf
given = sys.argv[1:5]; sys.argv = ['sound.py', 'triumph']; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
for name in ('kit', 'bpy'): sys.modules.setdefault(name, types.ModuleType(name))
sys.modules.setdefault('where', types.SimpleNamespace(WORK='.')); import laugh as L, sound as S
FS, LONG, SMASH, TOUCH, LIFT, QUIET, SAYS = S.FS, 27., 13.4, 5.2, 6.4, 20.6, 23.6   # LIFT: the globe leaves the table; QUIET: the picture goes black
S.N = N = int(LONG * FS); bus = lambda: np.zeros((N, 2), np.float32); fx, near, he, word = bus(), bus(), bus(), bus(); add, hall, room, t_ = S.add, S.hall, S.room, S.t_


def inside(x):   # heard through thick glass
    return S.cut(S.cut(x, 900), 90, 'highpass') * 1.6


add(fx, 0, inside(S.fire(SMASH, [(0, .7), (6, 1), (SMASH, 1.2)], 1.2)), .55); add(fx, 0, inside(S.stones(SMASH, 260, [(0, .4), (SMASH, 1)], 120, 1400, .1)), .45); add(fx, 0, S.rumble(SMASH, [(0, .2), (SMASH, .6)], 70), .5)
for t, p in zip((TOUCH, TOUCH + .09, TOUCH + .2, TOUCH + .33), (.5, .45, .55, -.1)): add(near, t, sum(np.sin(2 * np.pi * f * t_(.5)) * np.exp(-t_(.5) * d) * a for f, d, a in ((2350, 26, .5), (3910, 38, .3), (880, 30, .4))) * .3, .5, p)   # his nails on the glass
q = t_(1.3); add(near, LIFT - .5, S.cut(S.cut(S.noise(1.3), 1300), 160, 'highpass') * np.sin(np.pi * q / 1.3) ** 2 * .35, .6)   # the foot drags over the wood
add(near, LIFT + .5, S.liquid(5.6, [(0, .2), (1.5, .6), (5.6, .5)], 1.6, 30), .16); add(fx, SMASH - 1.0, S.whoosh(1.1, 1.3), .9)   # the water swings in it; down comes his arm
# the blow: wood, thick glass, water, and the fire that gets out
add(near, SMASH, S.boom(44, 3., 1.3), 1.0); add(near, SMASH, S.cut(S.noise(.25), 700) * np.exp(-t_(.25) * 26) * 2.2, .9)
for k, (d, g) in enumerate(((0, 1.3), (.035, 1.), (.10, .8), (.22, .5), (.5, .32))): add(near, SMASH + d, S.shards(150 if k < 2 else 70, 1.9), g, (-.3, .35, -.5, .55, 0)[k])
add(near, SMASH + .05, S.liquid(5.5, [(0, 1.8), (.5, 1.2), (1.8, .5), (5.5, .15)], 1.15, 90), .8); add(near, SMASH + .1, S.hiss(5., [(0, 0), (.3, 1.6), (1.6, .8), (5, .1)], 900, 7000), .8); add(near, SMASH + .2, S.fire(6.9, [(0, 0), (.5, 1.4), (4, 1.1), (6.9, .9)], 1.2), .9)
g = np.random.default_rng(9)
for t in np.cumsum(g.uniform(.12, .5, 24)) + SMASH + 1.3:   # drips and the last splinters, from the table's edge to the floor
    if t < QUIET - .3: f = g.uniform(500, 1300); z = t_(.12); add(near, t, np.sin(2 * np.pi * np.cumsum(f * (1 + 4 * z)) / FS) * np.exp(-z * 45) * .22, .5, g.uniform(-.7, .7)); g.random() < .35 and add(near, t + .1, S.shards(3, .1), .35, g.uniform(-.7, .7))
# he laughs: a chuckle while he looks at it, and everything he has when it breaks
close = L.laughing(given[1], QUIET - 1., seed=12, arc=((0, .12), (4, .2), (8, .42), (11, .6), (12.2, 1.), (19.6, 1.)))
r = np.sqrt((close[np.abs(close) > .05] ** 2).mean()); add(he, 1., close / r * .12, 1.); he[:] = room(he, hall(2.6, 2600), .32)
v, fs = sf.read(given[2]); assert fs == FS; add(word, SAYS, v / np.sqrt((v[np.abs(v) > .05] ** 2).mean()) * .15, 1.); word[:] = room(word, hall(3.2, 2200), .30)
fx[:] = room(fx, hall(2.4, 2600), .35); near[:] = room(near, hall(2.0, 4200), .22); e = np.ones(N, np.float32); i, j = int((QUIET - .05) * FS), int((QUIET + 1.5) * FS); e[i:j] = np.cos(np.linspace(0, np.pi / 2, j - i)) ** 2; e[j:] = 0
music, _ = sf.read(given[0]); music = music[:N].astype(np.float32); loud = np.sqrt(np.convolve((he ** 2).mean(1), np.ones(4800) / 4800, 'same')) if False else None
k = np.interp(np.arange(N) / FS, [0, 1, SMASH - .3, SMASH, SMASH + 1.2, QUIET - .6, QUIET - .3, LONG], [.8, .62, .62, .8, .55, .55, .95, .95]).astype(np.float32); m = music * k[:, None] + (fx * .30 + near * .42 + he * 1.4) * e[:, None] + word; m = S.cut(m, 24, 'highpass')
m *= 10 ** ((-15.5 - S.loud(m)[0]) / 20); c = .80; a = np.abs(m); over = a > c; m[over] = np.sign(m[over]) * (c + (.93 - c) * np.tanh((a[over] - c) / (.93 - c))); m[-int(.5 * FS):] *= np.linspace(1, 0, int(.5 * FS))[:, None]; sf.write(given[3], m, FS, 'PCM_24')
db = lambda x, s: round(20 * np.log10(float(np.sqrt((x[int(s * FS):int((s + 1) * FS)] ** 2).mean())) + 1e-6)); print('softened', round(float(over.mean()) * 100, 2), '%')
for s in range(int(LONG)): print(s, 'music', db(music * k[:, None], s), 'he', db(he * e[:, None], s), 'near', db(near * .42 * e[:, None], s), 'word', db(word, s), 'all', db(m, s))
