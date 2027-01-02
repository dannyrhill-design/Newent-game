"""How the Beast feels: he dances, to 1990s eurodance (map/tools/make_eurodance.py, which keeps the same bars). Forty beats of thirteen
frames each, 17.3 seconds. Added to the game's copy of him by bake.py.

A raver bounces on every beat and never stops between two moves, so that is what holds it together: knees on the beat, and everything
above and behind follows a little later than what moves it: the ribs after the hips, the head after the ribs, the ears and tongue last.
beats  0- 8  he finds it: step, touch, step, touch, with his elbows going
       8-16  the running man
      16-24  hands in the air and side to side, while she sings
      24-28  the drums drop out: his arms roll round each other, and he goes down and down
      28-36  up! Jumping on every beat with a fist in the air, and once round on the way
      36-40  the last beat: a finger at the sky, a hand on his hip, out of breath and very pleased with himself"""
from anim import *

BEAT = 13 / 30; BEATS = 40; LONG = BEAT * BEATS
PARTS = (('step', 0, 8), ('run', 8, 16), ('wave', 16, 24), ('roll', 24, 28), ('jump', 28, 36), ('proud', 36, 40))
SOFT = (0, .5, .6, .5, .3, .35)                                                 # beats either side of each part's beginning, in which both are there
def shares(t):
    g = [ease(a - SOFT[i], a + SOFT[i], t) if i else 1. for i, (_, a, _) in enumerate(PARTS)] + [0.]; return {n: g[i] - g[i + 1] if i + 1 < len(PARTS) else g[i] for i, (n, _, _) in enumerate(PARTS)}
V3 = lambda *a: np.array(a, float)
sway = lambda t, late=0.: float(np.sin(np.pi * (t - late)))                      # one way and back in two beats
dip = lambda t, late=0.: float(.5 + .5 * np.cos(TAU * (t - late)))               # 1 on the beat, 0 between
def glide(t, late=0.):
    """Side to side in two beats too, but there on the beat and staying a moment: a step, not a pendulum."""
    x = float(np.cos(np.pi * (t - late))); return float(np.tanh(1.9 * x) / np.tanh(1.9))
def air(t, a=28, z=36):                                                          # how high off the floor, 0 to 1: down on the beat, up between
    return max(0., 1 - ((t % 1 - .5) / .36) ** 2) if a + .05 < t < z else 0.
TWIRL = (31.1, 32.95)

def arm(s, t, w):
    """Where a hand is in each part, mixed. s: 1 his left, -1 his right."""
    a = {}; up_ = .5 + .5 * s * sway(t, .62); pump = float(np.sin(np.pi * t + (0 if s > 0 else np.pi))); puff = float(np.sin(TAU * t * .6))
    a['step'] = (V3(s * (.40 + .05 * dip(t, .3)) + .05 * glide(t, .2), -.34 - .10 * up_, 1.16 + .30 * up_ + .05 * dip(t, .2)), V3(s * 0 + .95, .55, -.35), 54, 4 + 10 * (1 - up_), 0., 3 + 6 * up_)
    a['run'] = (V3(s * .36, -.16 - .30 * pump, 1.16 + .17 * max(pump, -.3) + .04 * dip(t, .2)), V3(.55, 1., -.1), 60, 6, 0., 3 + 4 * max(pump, 0))
    g = glide(t, .30); late = glide(t, .52)
    a['wave'] = (V3(s * .46 + .27 * g, -.14, 2.00 - .09 * s * g + .05 * dip(t, .35)), V3(.9, .35, -.7), 10, -14 * (late - g) * s, 1., 11)
    turn = TAU * (1.0 * (t - 24) + .16 * max(0, t - 24) ** 2) + (0 if s > 0 else np.pi); sink = ease(24.2, 27.5, t)
    a['roll'] = (V3(s * .03, -.50 - .12 * float(np.cos(turn)), 1.34 - .22 * sink + .13 * float(np.sin(turn))), V3(1., .15, -.25), 50, 8, 0., 5)
    hit = dip(t, .48) ** 1.2; k = ease(32.02, 32.86, t); lead = 1 - k if s < 0 else k; fling = up(t, np.mean(TWIRL), .55)          # the fist changes hands as he comes out of his turn
    fist = (V3(s * (.50 - .05 * hit), -.16, 1.84 + .46 * hit + .12 * air(t)), V3(.9, .35, -.7), 66, 4, 1., 6 + 10 * hit); other = (V3(s * (.46 + .30 * fling), -.22 + .1 * fling, 1.14 + .12 * hit + .34 * fling), V3(.9, .6, -.3), 46, 10, 0., 4)
    a['jump'] = tuple(f * lead + o * (1 - lead) for f, o in zip(fist, other))
    a['proud'] = (V3(-.50, -.22, 2.10 + .012 * puff), V3(1., .4, -.5), 16, 0, 1., 12) if s < 0 else (V3(.40, -.06, 1.10 + .01 * puff), V3(1., .8, .1), 40, 26, 0., 2 + 3 * puff)
    mix = [sum(w[n] * a[n][k] for n in a) for k in range(6)]; lean = .34 * late * w['wave']
    return dict(p=mix[0], pole=mix[1], curl=mix[2], bend=mix[3], greet=min(max(mix[4], 0), 1), fingers=(lean + (-.55 * w['proud'] if s < 0 else 0), -.10, 1.), palm=(0., -1., -.1), shrug=mix[5])

def jig(u):
    t = u * BEATS; w = shares(t); on = ease(0, 1.0, t) * (1 - ease(38.4, 39.9, t)); P, R, W, D, J, Z = (w[n] for n, _, _ in PARTS)
    size = (.72 + .28 * ease(1, 5, t)) * (1 + .12 * float(np.sin(t * .9 + .4)) + .06 * float(np.sin(t * 2.17)))                     # smaller at first, and never twice quite the same
    fly = air(t) * J; give = dip(t, .03); sink = ease(24.2, 27.5, t) * (1 - ease(27.75, 28.1, t)); land = ease(35.9, 36.1, t) * (1 - ease(36.2, 37.2, t))
    g, ribs, skull = glide(t), glide(t, .17), glide(t, .36); feet = []
    for i, s in enumerate((1, -1)):
        x, y, z, a, curl = s * .185, (.02 if i == 0 else .05), 0., 0., 0.
        # step and touch: the weight goes over one foot, and the other comes to it on its toes
        free = ease(-.1, .8, -s * g); lift = max(0., float(np.sin(np.pi * ((t - .35) % 1)))) * (.4 + .6 * free); k = P + W
        x += (.11 * g + s * .05 - s * .05 * free) * k * size; z += .055 * lift * free * k; a += 24 * free * k
        # the running man: one knee up while the other foot slides back, and change
        q = ((t + (0 if s > 0 else 1)) % 2); knee = max(0., float(np.sin(np.pi * min(q, 1.)))) ** 1.1 if q < 1 else 0.; slide = (q - 1) if q >= 1 else 0.; fore = -.20 * ease(.35, 1., q) + .28 * slide + .28 * (1 - ease(0, .55, q)) * (q < 1)
        y += (fore - .05 - .10 * knee) * R; z += .34 * knee * R; a += (26 * knee + 15 * slide) * R; curl += 14 * knee * R
        # jumping: both feet, a little apart, toes down in the air
        z += (.19 * air(t) + .02 * s * sway(t) * air(t)) * J; a += 30 * air(t) * J; curl += 18 * air(t) * J; x += s * .035 * J; y += -.05 * s * sway(t, .5) * air(t) * J
        tw = TWIRL[0] < t < TWIRL[1]; x += s * (.05 * D + .10 * Z); y += (-.06 if i == 0 else .05) * Z
        feet.append(dict(p=(x * on + s * .20 * (1 - on), y * on + (.03 if i == 0 else .06) * (1 - on), z * on), a=a * on, yaw=s * (8 + (4 + 8 * Z + 5 * D) * on), curl=curl * on, out=(.28 + .2 * sink) * on))
    bob = (-.035 - .050 * give * size) * (P + W) + (-.045 - .040 * dip(t, .0)) * R + (-.035 - .03 * dip(t) - .17 * sink) * D + (-.055 * (1 - air(t)) + .215 * air(t)) * J + (-.03 - .09 * land) * Z
    side = (.105 * g * size * (P + W) + .02 * sway(t) * R + .03 * sway(t * 2) * D - .05 * Z); round_ = 360 * ease(*TWIRL, t); nod = dip(t, .20)
    pant = float(np.sin(TAU * t * .6)) * Z * (1 - ease(38.4, 39.6, t)); laugh = .8 * up(t, 37.3, .6) * float(np.sin(TAU * t * 1.6)); sing = W * (.5 + .5 * sway(t, .1))
    B = idle_stand(0); arms = []
    for i, s in enumerate((1, -1)):
        a, b = arm(s, t, w), {**BASE['arm'][0], **B['arm'][i]}; m = lambda q: tuple(np.array(b[q], float) * (1 - on) + np.array(a[q], float) * on); arms.append(dict(p=m('p'), pole=m('pole'), curl=b['curl'] * (1 - on) + a['curl'] * on, bend=8 * (1 - on) + a['bend'] * on, greet=a['greet'] * on, fingers=a['fingers'], palm=a['palm'], shrug=(a['shrug'] + 4 * laugh) * on))
    m = lambda a, b: a * (1 - on) + b * on; H = B['head']; beatwing = float(np.sin(TAU * (t - .2)))
    return {**B, 'pel': (m(B['pel'][0], side), .045 - .04 * sink * on - .05 * R * on, 1.025 + bob * on), 'pr': (m(1, 2 + 3 * give * (P + W) + 9 * R + 22 * sink * D - 4 * fly + 7 * land), m(0, -7.5 * g * size * (P + W) - 4 * sway(t) * R + 7 * Z), m(0, 6 * sway(t, .4) * P + 9 * sway(t, .25) * R + 4 * sway(t) * D + 6 * sway(t, .3) * J)),
        's1': 2, 's2': m(5, 3 + 4 * R + 10 * sink * D - 4 * fly + 1.5 * pant), 'ch': m(6, 4 + 6 * dip(t, .14) * (P + W) + 5 * dip(t, .1) * R + 8 * sink * D - 7 * fly - 6 * Z + 3 * pant), 'chyz': (m(0, 9 * ribs * size * (P + W) - 5 * Z), m(0, -10 * sway(t, .55) * P - 13 * sway(t, .35) * R - 6 * sway(t, .5) * J + 8 * Z)),
        'neck': m(13, 10 - 4 * R - 4 * fly), 'head': (m(H[0], 3 + 10 * nod * (P + R + .6 * W) - 7 * W + 12 * nod * D - 4 * sink * D - 8 * fly + 7 * (1 - air(t)) * J - 9 * Z + 2 * pant + 3 * laugh), m(H[1], -10 * skull * size * (P + W) + 6 * sway(t, .45) * R - 9 * Z), m(H[2], 9 * sway(t, .8) * P + 5 * sway(t, .7) * R + 6 * skull * W - 30 * up(t, TWIRL[0] - .1, .35) + 26 * up(t, TWIRL[1] - .5, .4) - 14 * Z)),
        'jaw': m(B['jaw'], 3 + 3 * nod + 13 * sing + 11 * fly + 8 * up(t, 28.2, .7) + 5 * abs(pant) + 6 * laugh), 'look': (0, m(B['look'][1], 5 * skull * (P + W) - 6 * Z)), 'blink': sum(up(t, c, .2) for c in (4.6, 11.8, 19.9, 24.1, 35.6)) + .85 * up(t, 37.4, .6),
        'ear': tuple(m(B['ear'][i], -10 + 15 * sway(t, .55 + .1 * i) * (1 if i == 0 else -1) * (P + W) + 20 * dip(t, .42) * (R + D) - 30 * air(t - .12) * J + 20 * dip(t, .2) * J + 22 * land) for i in (0, 1)), 'tongue': (m(B['tongue'][0], 9 * dip(t, .4) - 9 * fly + 5 * pant), m(B['tongue'][1], 9 * sway(t, .55))),
        'wing': m(B['wing'], .40 + .08 * sway(t, .5) * P + .12 * R + .22 * W - .22 * sink * D + (.42 + .10 * beatwing) * J + .40 * Z), 'flap': m(B['flap'], 9 * sway(t, .8) * (P + W) + 9 * beatwing * R + 24 * beatwing * J), 'foot': feet, 'arm': arms, 'spin': round_ % 360 if abs(round_ % 360) > 1e-6 else 0.}

MOVES = [('jig', LONG, jig, round(LONG * 30), False)]
