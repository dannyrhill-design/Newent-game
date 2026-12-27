"""How the Beast feels: a jig, eight bars of six-eight, two steps to a bar and half a second to a step. Added to the game's copy of him by bake.py.

 1- 2  hops from foot to foot, the other knee up, fists on his hips
 3- 4  heels: right out, back, left out, back, with the arms going up on that side
 5- 6  once round on the spot, hopping, both hands in the air
 7     two jumps, feet apart and together, with a flap of the wings
 8     a big jump with the wings wide open, and down with both arms out
The tune is JIG in map/src/fx/jig-tune.js, which keeps the same bars."""
from anim import *

STEP, STEPS = .5, 16; LONG = STEP * STEPS + 1.                                              # a second at the end to stand and be pleased with himself
HIP = lambda s, w=0.: dict(p=(s * (.34 - .02 * w), -.10, 1.16), pole=(1., .55, .2), curl=52, bend=40)
def hands(s, k, sway):
    """An arm between the hip (0) and high in the air (1)."""
    a, b = HIP(s), dict(p=(s * .60 + sway, -.14, 1.98), pole=(.8, .3, -.9)); m = lambda x, y: tuple(np.array(x, float) * (1 - k) + np.array(y, float) * k)
    return dict(p=m(a['p'], b['p']), pole=m(a['pole'], b['pole']), curl=52 * (1 - k) + 6 * k, bend=40 * (1 - k), greet=k, fingers=(.12, -.12, 1.), palm=(-.1, -1., 0), shrug=9 * k)
def jig(u):
    t = u * LONG / STEP; n = min(int(t), STEPS - 1); p = min(t - n, 1.); into = ease(0, .35, t); out = 1 - ease(STEPS + .5, STEPS + 1.9, t); on = into * out; side = 1 if n % 2 == 0 else -1
    hop = np.sin(np.pi * min(p / .62, 1)) if t < STEPS else 0.; land = up(p, .72, .12) if t < STEPS else 0.                            # in the air, then the knees give
    lift, high, feet, arms, wing, spin, tip = .07 * hop, [0., 0.], [[.17, .03, 0., 0.], [-.17, .03, 0., 0.]], [0., 0.], 0., 0., 0.
    swing = float(np.sin(np.pi * p))
    if n < 4: i = 0 if side > 0 else 1; feet[i][2] += .34 * swing; feet[i][1] -= .24 * swing; feet[i][3] = 26 * swing; tip = 5 * side * swing
    elif n < 8:
        i = 0 if n % 4 < 2 else 1; k = ease(0, .4, p) if n % 2 == 0 else 1 - ease(.1, .6, p); feet[i][1] -= .36 * k; feet[i][3] = -24 * k; feet[i][2] += .05 * k; arms[i] = k; tip = (-6 if i == 0 else 6) * k; lift *= .6
    elif n < 12: i = 0 if side > 0 else 1; feet[i][2] += .22 * swing; feet[i][3] = 20 * swing; arms = [ease(8, 8.6, t)] * 2; spin = 360 * ease(8, 12, t)
    elif n < 14: apart = .13 * (swing if n == 12 else ease(0, .5, p) * (1 - ease(.6, 1, p))); feet[0][0] += apart; feet[1][0] -= apart; lift = .13 * hop; wing = .45 * swing; arms = [1 - .35 * swing] * 2
    else: h = float(np.sin(np.pi * np.clip((t - 14.3) / 1.1, 0, 1))); lift = .30 * h - .10 * up(t, 14.2, .16) - .09 * up(t, 15.55, .2); wing = ease(14.2, 14.7, t); arms = [1.] * 2; land = 0.; hop = h; feet[0][0] += .10 * ease(14.4, 15.2, t); feet[1][0] -= .10 * ease(14.4, 15.2, t)
    wing *= out; air = max(lift, 0.); down = -.045 * land - .02 * on; bob = float(np.cos(TAU * p))
    foot = [dict(p=(x * on + (.20 if i == 0 else -.20) * (1 - on), (y - .03) * on + (.03 if i == 0 else .06), (z * on + air)), a=a * on + 22 * min(air / .12, 1), yaw=(8 if i == 0 else -8), curl=18 * min(air / .12, 1), out=.25 * on) for i, (x, y, z, a) in enumerate(feet)]
    rest_ = idle_stand(0); arm = []
    for i, s in enumerate((1, -1)): a = hands(s, arms[i], .07 * float(np.sin(TAU * t / 2)) * s); r = {**BASE['arm'][0], **rest_['arm'][i]}; m = lambda q: tuple(np.array(r[q], float) * (1 - on) + np.array(a[q], float) * on); arm.append(dict(p=m('p'), pole=m('pole'), curl=r['curl'] * (1 - on) + a['curl'] * on, bend=8 * (1 - on) + a['bend'] * on, greet=a['greet'] * on, fingers=a['fingers'], palm=a['palm'], shrug=a['shrug'] * on))
    grin = on; return {**rest_, 'pel': (.045 * -np.sign(tip or 0) * abs(tip) / 6 * on, .045, 1.025 + (lift + down) * on), 'pr': (1 + 3 * land * on, tip * .6 * on, 0), 's2': 5 - 2 * on, 'ch': 6 - 4 * on + 3 * land * on, 'chyz': (-tip * .8 * on, 6 * on * float(np.sin(TAU * t / 4))), 'neck': 13 - 3 * on, 'head': (rest_['head'][0] * (1 - on) + on * (3 + 5 * land - 6 * hop), rest_['head'][1] * (1 - on) + on * (tip * 1.2 + 6 * float(np.sin(TAU * t / 4))), rest_['head'][2] * (1 - on)), 'jaw': -9 + 13 * grin + 4 * hop * on, 'ear': (-14 * on + 16 * land * on - 10 * hop * on, -14 * on + 16 * land * on - 10 * hop * on), 'look': (0, 0), 'blink': up(t, 3.8, .12) + up(t, 11.9, .12), 'tongue': (6 * bob * on, 5 * float(np.sin(TAU * t / 2)) * on),
        'wing': rest_['wing'] * (1 - wing) + (.95 * wing), 'flap': rest_['flap'] + 16 * swing * (wing > .02) * on, 'foot': foot, 'arm': arm, 'spin': spin % 360 if spin < 360 else 0.}

MOVES = [('jig', LONG, jig, round(LONG * 30), False)]
if __name__ == '__main__':
    for m in MOVES: clip(*m)
    rig.animation_data.action = None; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('work/beast_jig.blend'), compress=True)
