"""How the Beast acts his lines: a pose and a face for every moment of a recording, from the sound times in voice/. No Blender in here,
so that both face.py, which makes the talking head from nothing, and bake.py, which adds lines to the one the game has, act alike."""
import glob, json, os, re, numpy as np, anim
from anim import E, ease, sin, up
from scipy.interpolate import PchipInterpolator
from sdf import smooth
CAM = np.array([0, -1.62, 1.90])                                                            # where the eyes look: the player's camera, in metres, facing +Y

# ---------- performance ----------
SHUT = float(os.environ.get('SHUT', -17))
# mouth position for each sound; open is the jaw in degrees from shut
VIS = {'s': dict(open=3.5, wide=.5, upper_raise=.45, lower_drop=.45, tongue_up=.35), 'z': dict(open=3.5, wide=.4, upper_raise=.4, lower_drop=.4, tongue_up=.35), 'ɒ': dict(open=19, round=.45), 'l': dict(open=9, tongue_up=1., wide=.15), 'v': dict(open=3, lower_up=1., upper_raise=.55), 'ð': dict(open=6, tongue_out=1., tongue_up=.4, upper_raise=.3), 'ə': dict(open=9, lower_drop=.2),
       'p': dict(open=0, press=1., puff=.8), 'ʌ': dict(open=19, wide=.35, lower_drop=.3), 'e': dict(open=14, wide=.7, upper_raise=.3, lower_drop=.4), 'ɪ': dict(open=8, wide=1., upper_raise=.3), 'n': dict(open=6, tongue_up=1., wide=.3), 'j': dict(open=5, wide=.4, round=.35), 'u': dict(open=8, round=1.3), 'ɑ': dict(open=18, wide=.2), 'ʊ': dict(open=6, round=1.15), 'g': dict(open=5, wide=.2), 'a': dict(open=19, wide=.35, lower_drop=.2), 'ɐ': dict(open=10), 'i': dict(open=5, wide=1., upper_raise=.25), 'ɜ': dict(open=10, round=.4), 'ʃ': dict(open=3.5, round=.75, upper_raise=.45, lower_drop=.45), 'ɹ': dict(open=6, round=.6), 'w': dict(open=4, round=1.25), 'h': dict(open=9), 'ɔ': dict(open=24, round=.55), 't': dict(open=4, tongue_up=1., wide=.4, upper_raise=.25, lower_drop=.3)}
CH = ('open', 'wide', 'round', 'upper_raise', 'lower_drop', 'lower_up', 'press', 'puff', 'tongue_up', 'tongue_out'); REST = dict(open=5.); LEADS = .035      # lips move a touch before the sound
beat = lambda t, c, a=.10, b=.22: float(ease(c - a, c, t) * (1 - ease(c, c + b, t)))           # a stress: quick rise, slower fall
def common(ph):
    """Breathing and sway shared by both clips; ph counts whole breaths."""
    b = sin(ph); return dict(pel=(0, .045, 1.025 + .003 * b), s2=5 + .8 * b, ch=6 + 1.2 * b, ears=[2 * b, -2 * b], chyz=[0, 0], neck=8 + .5 * b, head=[-3 + .6 * b, 2, 9], look=[0, 0], blink=[0, 0], morph=dict(smile_L=.55, smile_R=.42, brow_up_L=.12, brow_up_R=.06, squint=.38, flare=.12 * max(b, 0)), open=5 + .5 * b)
VIS.update({b: VIS[a] for a, b in (('g', 'ɡ'), ('e', 'ɛ'), ('ə', 'ɚ'), ('a', 'æ'), ('ɔ', 'o'), ('p', 'b'), ('p', 'm'), ('v', 'f'), ('t', 'd'), ('g', 'k'), ('g', 'ŋ'), ('ʃ', 'ʧ'), ('ʃ', 'ʤ'), ('ʃ', 'ʒ'), ('ð', 'θ'), ('ə', 'ᵊ'), ('l', 'ɫ'))})
def speech(line, accents, turn=lambda t: 0, go=None, blink=(.26, 2.02, 4.62)):
    """The acting for one line. accents: (kind, sound, which one of them, seconds after it starts); go: number of the sound that gets the big finish."""
    SND = json.load(open(f'voice/{line}.json')); LEN = SND['length']; snd = SND['sounds']; BREATHS = round(LEN / 2.5); GO = snd[go][1] if go else 0; AGAIN = [snd[i + 1][1] for i, q in enumerate(snd[:-1]) if not q[0]]; BLINK = blink; TURN = turn
    keys = [(0., REST), (.30, REST), (.58, dict(open=11, round=.15))]                             # a breath in, then the words
    for i, (s, a) in enumerate(snd[:-1]):
        b = snd[i + 1][1]
        if not s: keys += [(a + .07, dict(open=5, wide=.3))] + ([(b - .30, dict(open=6, wide=.35))] if b - a > .45 else []) + [(b - .07, dict(open=9, wide=.2))]; continue
        mid = a + (b - a) * (.45 if s in 'ɒʌeu' else .5) - LEADS
        if s in 'pbm': keys += [(a - .015, VIS[s]), (b - .02, VIS[s])]
        else: keys.append((mid, VIS[s]))
    e = snd[-1][1]; keys += [(e + .12, dict(open=8, wide=.4)), (e + .45, dict(open=11, wide=.5, upper_raise=.25, lower_drop=.2)), (e + 1.0, dict(open=9, wide=.4, upper_raise=.15)), (LEN - .05, REST), (LEN, REST)]; keys = [q for i, q in enumerate(keys) if i == 0 or q[0] > max(k[0] for k in keys[:i]) + .006]
    MOUTH = {c: PchipInterpolator([k[0] for k in keys], [k[1].get(c, 0.) for k in keys]) for c in CH}
    ACCENT = [a if len(a) == 2 else (a[0], [t for q, t in snd if q == a[1]][a[2]] + a[3]) for a in accents]; END = e
    def talk(u):
        t = u * LEN; P = common(u * BREATHS); m = P['morph']; q = {c: max(0., float(f(t))) for c, f in MOUTH.items()}; P['open'] += q.pop('open') - 5; m.update(q)
        on = ease(.15, .6, t) * (1 - ease(LEN - .75, LEN - .05, t)); st = {k: sum(beat(t, c) for q, c in ACCENT if q == k) for k in ('solve', 'puz', 'save', 'new', 'go')}; grin = ease(END, END + .35, t) * (1 - ease(LEN - .7, LEN - .05, t)); breath = up(t, .52, .16) + sum(.6 * up(t, c - .12, .08) for c in AGAIN); wink = up(t, END + .62, .11)
        talkk = ease(.5, .75, t) * (1 - ease(END, END + .3, t)); sml = .62 * (1 - .55 * q['round']) * (1 - .7 * q['press']); m['smile_L'] += (sml - .55) * talkk + .45 * grin; m['smile_R'] += (sml - .50) * talkk + .50 * grin
        m['brow_up_L'] += .25 * on * talkk + .55 * st['solve'] + .30 * st['puz'] + .75 * st['save'] + .4 * st['new'] + .35 * breath + .30 * grin; m['brow_up_R'] += .15 * on * talkk + .45 * st['solve'] + .5 * st['puz'] + .65 * st['save'] + .4 * st['new'] + .3 * breath + .12 * grin - .3 * wink
        m['squint'] += .45 * grin + .25 * st['puz'] + .2 * st['new'] + .45 * wink; m['flare'] += .9 * breath + .3 * st['save']; m['snout_up'] = .25 * q['upper_raise'] + .35 * grin + .35 * st['save'] + .3 * st['solve']; m['brow_down'] = .25 * up(t, 1.75, .15)
        h = P['head']; h[0] += -4 * breath + 5.0 * st['solve'] - 2.5 * st['puz'] + 5.5 * st['save'] + 3.0 * st['new'] - 3.5 * grin - 1.5 * talkk + 2.0 * wink; h[1] += on * (4.5 * np.sin((t - .5) * 2.3)) + 6 * grin; h[2] += on * (-7 * ease(.6, 1.4, t) + 12 * ease(1.95, 2.45, t) + TURN(t) - 6 * ease(END, END + .5, t)) + 1.3 * np.sin(t * 5.1) * talkk
        P['chyz'] = [1.5 * on * np.sin((t - .5) * 2.0), 2.5 * on * np.sin((t - .9) * 1.9)]; P['s2'] -= 1.2 * breath - 1.0 * st['save']; P['neck'] += 2.5 * st['solve'] + 3 * st['save'] - 2 * breath; er = -9 * breath - 8 * st['solve'] - 11 * st['save'] - 8 * grin; P['ears'] = [P['ears'][0] + er - 5 * st['puz'], P['ears'][1] + er * .8 - 7 * up(t, END + .3, .07)]
        bl = sum(up(t, c, .055) for c in BLINK); go = float(ease(GO - .30, GO - .06, t) * (1 - ease(GO, GO + .10, t))) if GO else 0; big = float(ease(GO - .02, GO + .10, t) * (1 - ease(GO + .45, GO + .95, t))) if GO else 0      # winds up, then throws the last word at you
        h[0] += -8 * go + 5 * big; P['neck'] += -3 * go + 6 * big; P['s2'] += -1.5 * go + 3 * big; m['brow_up_L'] += .3 * go + .8 * big; m['brow_up_R'] += .3 * go + .8 * big; m['squint'] -= .25 * big; m['flare'] += .8 * go + .5 * big; m['snout_up'] += .4 * big; P['ears'] = [x + 6 * go - 16 * big for x in P['ears']]; P['blink'] = [bl, min(1, bl + wink)]; P['look'] = [.8 * np.sin(t * 7.3) * on * .5, 1.1 * np.sign(np.sin(t * 4.1)) * .35 * on]; return P
    return LEN, talk
def rest(u):
    t = u * 6; P = common(u * 2); m = P['morph']; b = up(t, 1.4, .06) + up(t, 4.1, .06) + up(t, 4.42, .055); P['blink'] = [b, b]; d = lambda c, w: up(t, c, w) * float(smooth(0, .3, t) * smooth(6, 5.7, t))
    m['brow_up_L'] += .45 * d(2.6, .4); m['brow_up_R'] += .2 * d(2.7, .4); m['flare'] += .8 * d(3.4, .12) + .7 * d(3.75, .12); m['snout_up'] = .55 * d(3.4, .13) + .5 * d(3.75, .13); m['smile_L'] += .25 * d(2.8, .7); m['smile_R'] += .15 * d(5.0, .4); P['open'] += 2 * d(2.8, .8); h = P['head']; h[0] += 1.4 * (sin(u, .1) - sin(0, .1)) - 2 * d(3.5, .3); h[1] += 3 * sin(u) - 4 * d(2.8, .6); h[2] += 4 * sin(u); P['ears'][0] += -10 * d(1.9, .07); P['ears'][1] += -11 * d(4.8, .07) - 6 * d(5.0, .06); P['look'] = [.5 * d(2, .3), 1.2 * d(5., .3)]; return P
old = anim.solve; FACE = []
def solve(P):
    D, X = old(dict(pel=P['pel'], s2=P['s2'], ch=P['ch'], chyz=P['chyz'], neck=P['neck'], head=tuple(P['head']), jaw=SHUT + P['open'], ear=tuple(P['ears']), arm=[dict(p=(.49, 0, .915), curl=16), dict(p=(-.50, .02, .91), curl=20)])); hd = D['head']
    p = X + D['pelvis'] @ (anim.HEADS['spine1'] - anim.HEADS['pelvis'])
    for a, b in (('spine1', 'spine2'), ('spine2', 'chest'), ('chest', 'neck'), ('neck', 'head')): p = p + D[a] @ (anim.HEADS[b] - anim.HEADS[a])
    for i, q in enumerate(('.L', '.R')):
        d = hd.T @ (CAM - (p + hd @ (anim.HEADS['eye' + q] - anim.HEADS['head']))); yaw = np.degrees(np.arctan2(d[0], -d[1])) + P['look'][1]; pit = np.degrees(np.arctan2(-d[2], np.hypot(d[0], d[1]))) + P['look'][0]; D['eye' + q] = hd @ E(0, 0, yaw) @ E(pit); D['lid' + q] = hd @ E(50 * min(P['blink'][i], 1) + pit * .5 + 7 + 6 * P['morph'].get('squint', 0) - 8 * P['morph']['brow_up' + q.replace('.', '_')])
    FACE.append(P['morph']); return D, X
anim.solve = solve

COMMON = [('solve', 'ɒ', 0, .06), ('puz', 'ʌ', 0, .05), ('save', 'e', 0, .06), ('new', 'u', 0, .04)]
SAY = [('say_open', *speech('puzzles-are-open', COMMON + [('puz', 'ʌ', 1, .05), ('save', 'ʊ', 0, -.03)], lambda t: -11 * ease(3.45, 3.95, t) + 5 * ease(5.0, 5.5, t), -3, (.26, 2.02, 3.45, 5.12, 7.4)))]
for path in sorted(p for p in glob.glob('voice/*.json') if not re.search('the-puzzles|puzzles-are', p)):                   # his answers: nods on stressed words, a blink and a new angle for each sentence
    line = os.path.basename(path)[:-5]; q = json.load(open(path)); beats = []
    for t in q['stress']:
        if not beats or t - beats[-1][1] > .46: beats.append((('solve', 'puz', 'save', 'new')[len(beats) % 4], t))
    begins = [w[0] for w in q['words']][1:]; way = 1 if len(line) % 2 else -1; SAY.append(('say_' + line.replace('-', '_'), *speech(line, beats, lambda t, begins=begins, way=way: sum(way * (-1) ** i * 7 * ease(b - .35, b + .25, t) for i, b in enumerate(begins)), None, (.26, *[b - .16 for b in begins], q['length'] - .4))))
