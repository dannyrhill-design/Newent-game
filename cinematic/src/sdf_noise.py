"""The noise, blends and normals of the sculpting kit (beast/src/sdf.py), without the parts of it that need scikit-image."""
import os, re, types
import numpy as np
from scipy.spatial import cKDTree
_s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'beast', 'src', 'sdf.py')).read().replace('from skimage.measure import marching_cubes', ''); _m = types.ModuleType('sdf_plain'); exec(_s, _m.__dict__)
noise, smooth, normals, Clay, euler, frame = _m.noise, _m.smooth, _m.normals, _m.Clay, _m.euler, _m.frame
