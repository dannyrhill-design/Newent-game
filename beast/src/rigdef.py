"""Bones (rest pose) shared by the build and the animations."""
import numpy as np
from shape import *
WING_ROOT = np.array([.085, .235, 1.60]); HIND_ROOT = np.array([.075, .235, 1.50])
def wing_frame(elev, back):
    """Columns: along the span, up across the wing (towards the leading edge), wing normal. Left side."""
    e, b = np.radians([elev, back]); x = np.array([np.cos(e) * np.cos(b), np.cos(e) * np.sin(b), np.sin(e)]); n = np.array([np.sin(b), -np.cos(b), 0.]); u = np.cross(n, x); u = u if u[2] > 0 else -u; return np.stack([x, u, np.cross(x, u)], 1)
FORE, HIND = wing_frame(24, 14), wing_frame(-14, 14)
def bones():
    B = {}; add = lambda n, h, t, p: B.__setitem__(n, (np.array(h, float), np.array(t, float), p))
    add('root', (0, 0, 0), (0, -.3, 0), None); add('pelvis', J['pelvis'], J['spine1'], 'root'); add('spine1', J['spine1'], J['spine2'], 'pelvis'); add('spine2', J['spine2'], J['chest'], 'spine1'); add('chest', J['chest'], J['neck'], 'spine2'); add('neck', J['neck'], J['head'], 'chest')
    add('head', J['head'], J['head'] + (0, 0, .22), 'neck'); add('jaw', to_world((0, .005, -.045)), to_world((0, -.21, -.13)), 'head')
    add('tongue1', to_world((0, -.10, -.090)), to_world((.012, -.19, -.112)), 'jaw'); add('tongue2', to_world((.012, -.19, -.112)), to_world((.03, -.262, -.16)), 'tongue1')
    hd, fd = hand_digits(), foot_digits()
    for S, s in (('.L', 1), ('.R', -1)):
        m = np.array([s, 1, 1]); a = lambda n, h, t, p: add(n + S, np.asarray(h) * m, np.asarray(t) * m, p + S if p not in ('chest', 'pelvis', 'head') else p)
        e = to_world(EYE); a('eye', e, e + (0, -.06, 0), 'head'); a('lid', e, e + (0, -.05, .01), 'head'); a('ear', to_world((.082, .05, .118)), to_world((.18, -.02, .06)), 'head')
        a('clavicle', J['clav'], J['shoulder'], 'chest'); a('upperarm', J['shoulder'], J['elbow'], 'clavicle'); a('forearm', J['elbow'], J['wrist'], 'upperarm'); a('hand', J['wrist'], J['wrist'] + HF * .085, 'forearm')
        for k, p in hd.items(): a(f'claw_{k}1', p[0], p[1], 'hand'); a(f'claw_{k}2', p[1], p[4], f'claw_{k}1')
        a('thigh', J['hip'], J['knee'], 'pelvis'); a('shin', J['knee'], J['hock'], 'thigh'); a('foot', J['hock'], J['ball'], 'shin')
        for k, p in fd.items(): a(f'toe_{k}1', p[0], p[1], 'foot'); a(f'toe_{k}2', p[1], p[4], f'toe_{k}1')
        x = FORE[:, 0]; a('wing1', WING_ROOT, WING_ROOT + x * .5, 'chest'); a('wing2', WING_ROOT + x * .5, WING_ROOT + x * .95, 'wing1'); a('wing3', WING_ROOT + x * .95, WING_ROOT + x * 1.4, 'wing2'); a('hindwing', HIND_ROOT, HIND_ROOT + HIND[:, 0] * .7, 'chest')
    return B
