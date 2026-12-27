"""The birds of areas/src/raptors.py again, sixteen times as fine, for a film: fine_birds.py KIND ... -> work/raptors-KIND.glb"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, '..', '..', 'areas', 'src'); W = os.environ.get('BIRDS_WORK', os.path.join(HERE, '..', 'work')); os.environ.setdefault('WORK', W + '/areas'); os.environ['OUT'] = W; sys.path.insert(0, A)
import sculpt
_carve = sculpt.carve
sculpt.carve = lambda name, make, tris=4500, size=1024, cage=.012, *a, **k: _carve(name, make, tris * 16, 2048, cage, *a, **k)
t = open(A + '/raptors.py').read()
for a, b in (("np.linspace(0, 1, 2 if L.far else 3)", "np.linspace(0, 1, 2 if L.far else 7)"), ("np.array([0, .25, .5, .7, .9, 1.])", "np.r_[np.linspace(0, .9, 14), .94, .97, .99, 1.]"), ("for far in (False, True):", "for far in (False,):")): assert a in t, a; t = t.replace(a, b)
t = t.replace("os.path.abspath(__file__)", repr(A + '/raptors.py'))
import types; m = types.ModuleType('raptors'); m.__file__ = A + '/raptors.py'; sys.modules['raptors'] = m; exec(compile(t, A + '/raptors.py', 'exec'), m.__dict__); m.main()
