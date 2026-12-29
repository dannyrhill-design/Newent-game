"""The three things that can be worn: the glass eye, the boots and the scarecrow's hat. `python wear.py` writes model/wear/*.glb.
Then, in map/: python3 tools/pack_finds.py --whole ../shops/model/wear public/models/wear
The hat sits with its band at nought, the boots stand with their toes to the front, the eye looks to the front."""
import fit, lib, numpy as np
from fit import *
from shops_b import eye
from shops_c import boot
surface('felt', lambda: lib.surfaces.cloth(), .5, doubleSided=True)

def glass_eye():
    return eye((.05, .62, .30), seg=72).at(k=(.036,) * 3).at((0, 0, .062)) + G(('brass', lathe([(.030, 0), (.030, .004), (.010, .010), (.009, .020), (.022, .030), (.031, .042), (.034, .052), (.030, .050), (.018, .034), (0, .030)], 40).both()))

def pair():
    g = G()
    for s in (1, -1):
        b = boot(.33, 'leather', s, fine=True)
        b += many([G(('leather-black', tube([(np.cos(a) * r * .92, y + np.sin(a) * r * 1.12, z + .006 * np.sin(a)) for a in np.linspace(0, TAU, 41)[:-1]], .0055, 8, closed=True))) for z, r, y in ((.150, .046, .070), (.275, .056, .077))])
        for z, y in ((.150, .014), (.275, .010)): b.add('brass', tube([(s * .012 + x, y - .004, z + h) for x, h in ((-.014, -.012), (.014, -.012), (.014, .012), (-.014, .012))], .0024, 6, closed=True), rod((s * .012 - .014, y - .005, z), (s * .012 + .012, y - .007, z), .0018, 6))
        g += b.at((s * .075, 0, 0), rot(0, 0, s * 7))
    return g

def hat():
    """A black felt hat with a wide, tired brim, an oxblood band, and three feathers a crow has not asked for back."""
    m = lathe([(.262, -.018), (.225, -.012), (.178, -.002), (.138, .004), (.119, .008), (.1175, .035), (.115, .080), (.106, .122), (.088, .143), (.050, .146), (0, .134)], 96, True)
    m = m.bend(lambda v: v + np.stack([0 * v[:, 0], 0 * v[:, 1], -.050 * st(.13, .26, np.hypot(v[:, 0], v[:, 1])) * (.45 + .55 * np.sin(2 * np.arctan2(v[:, 1], v[:, 0]) + .5)) + .014 * noise(v, .10, 3, 3) * st(.12, .2, np.hypot(v[:, 0], v[:, 1])) - .040 * np.exp(-(v[:, 0] / .032) ** 2) * st(.08, .13, v[:, 2])], 1) + .004 * noise(v, .05, 6, 2)[:, None])
    m = clip(m, .256 - np.hypot(m.v[:, 0], m.v[:, 1]) + .022 * noise(m.v, .05, 8, 3)); g = G(); g.add('felt', m, col='#2b2830')
    band = lathe([(.1205, .008), (.1215, .012), (.1195, .040), (.1180, .043)], 72, True).both(); g.add('felt', band, col='#7a1a20')
    for i, (a, l, lean) in enumerate(((22, .235, .30), (34, .205, .12), (10, .180, .50))):
        A = np.radians(a); base = np.array([np.cos(A) * .121, -np.sin(A) * .121, .020]); up_ = np.array([.25 * np.cos(A) + lean * .3, lean, 1.]); up_ /= np.linalg.norm(up_); side = np.cross(up_, [np.cos(A), -np.sin(A), 0]); side /= np.linalg.norm(side); out_ = np.cross(side, up_)
        f = sheet(lambda u, v: base + up_ * (v * l)[..., None] + side * (((u - .5) * .040 * np.sin(np.pi * np.clip(v * .92 + .06, 0, 1)) ** .55 * (.55 + .45 * v)))[..., None] + out_ * (.004 - .05 * v ** 2 * l / .2 + .010 * np.abs(u - .5) * 2)[..., None], 8, 30); g.add('felt', f, col='#101116'); g.add('limed', tube([base + up_ * (t * l) + out_ * (.0055 - .05 * t ** 2 * l / .2) for t in np.linspace(0, .96, 12)], np.linspace(.0016, .0004, 12), 5), col='#8a8478')
    return g

if __name__ == '__main__':
    import os; os.makedirs(f'{lib.OUT}/wear', exist_ok=True)
    for name, make in (('eye', glass_eye), ('boots', pair), ('hat', hat)):
        n = Node(name); make().into(n); lib.shade(n, reach=.3, ground=False, strength=.6, damp=0.); g = Glb('Made in Blender for Newent in 3D.'); i = g.node(n); g.save(f'{lib.OUT}/wear/{name}.glb'); print(name, g.tris(i))
