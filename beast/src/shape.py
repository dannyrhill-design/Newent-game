"""The Beast's proportions, in metres. Z is up, it faces -Y, and its left side is +X. Standing height is 7 ft."""
import numpy as np
HEIGHT = 2.1336
J = dict(
    pelvis=(0, .045, 1.05), spine1=(0, .03, 1.2), spine2=(0, .055, 1.38), chest=(0, .08, 1.54), neck=(0, .06, 1.72), head=(0, .012, 1.86),
    clav=(.04, .04, 1.64), shoulder=(.285, .065, 1.635), elbow=(.595, .09, 1.345), wrist=(.885, .02, 1.06),
    hip=(.125, .045, 1.02), knee=(.175, -.055, .585), hock=(.185, .125, .235), ball=(.19, .045, .062))
J = {k: np.array(v, float) for k, v in J.items()}
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
# hand frame: f runs along the forearm, n points out of the palm, s across the knuckles (towards the front)
HF = unit(J['wrist'] - J['elbow']); HN = unit(np.cross(HF, (0, 1, 0))); HN = HN if HN[0] < 0 else -HN; HS = unit(np.cross(HF, HN)); HS = HS if HS[1] < 0 else -HS
def hand_digits():
    w = J['wrist']; out = {}
    for name, side, sp in (('front', 1, .30), ('back', -1, .30)):
        d = unit(HF + HS * side * sp); a = w + HF * .085 + HS * side * .032
        b = a + d * .085 + HN * .004; c = b + unit(d + HN * .32) * .07; e = c + unit(d + HN * .75) * .035
        tip = c + unit(d + HN * .55) * .06 + unit(d * .6 + HN) * .075
        out[name] = [a, b, c, e, tip]
    d = unit(-HF * .62 + HN * .78); a = w + HF * .03 + HN * .022; b = a + d * .06; c = b + unit(-HF + HN * .55) * .045; tip = c + unit(-HF + HN * .5) * .035 + unit(-HF * .45 + HN) * .055
    out['rear'] = [a, b, (b + c) / 2, c, tip]; return out
def foot_digits():
    b0 = J['ball']; out = {}
    for name, ang in (('inner', -15), ('outer', 20)):
        t = np.radians(ang); d = np.array([np.sin(t), -np.cos(t), 0]); z = np.array([0, 0, 1.])
        a = b0 + d * .03; b = a + d * .085 + z * .004; c = b + d * .07 - z * .016; e = c + d * .03 - z * .004; tip = c + d * .115 - z * .0497
        out[name] = [a, b, c, e, tip]
    d = np.array([.10, .995, 0]); a = b0 + d * .02; b = a + d * .06 - np.array([0, 0, .008]); c = b + d * .035 - np.array([0, 0, .006]); tip = c + d * .075 - np.array([0, 0, .043])
    out['rear'] = [a, b, (b + c) / 2, c, tip]; return out
# head: sculpted in its own space, then pitched and placed
HEAD_PITCH = 9.0
HEAD_AT = np.array([0, -.045, 1.9005]); HEAD_SCALE = 1.26
_c, _s = np.cos(np.radians(HEAD_PITCH)), np.sin(np.radians(HEAD_PITCH)); _M = np.array([[1, 0, 0], [0, _c, -_s], [0, _s, _c]])
EYE = np.array([.0635, -.127, .060]); EYE_R = .0238
to_world = lambda p: HEAD_SCALE * (np.asarray(p, float) @ _M.T) + HEAD_AT
