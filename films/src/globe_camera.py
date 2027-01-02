"""The camera of the full ending's last shot, from second 59 (close over the roofs) to 90, in the globe's own measures, Z up.
globe_camera.py <CENTRE x> <CENTRE z> OUT.json"""
import sys, json, numpy as np
cx, cz = map(float, sys.argv[1:3]); S = .0165; A, END, BLOW = 59., 90., 70.; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a)))); mix = lambda a, b, t: a + (b - a) * t; out = []
for i in range(int((END - A) * 30)):
    t = A + i / 30; k = ss(A, A + 6.4, t); age = t - BLOW; close = ss(.8, 11, age); late = max(0, age - 8); far = max(5.5, 6 / (16 / 9 * .62)) / np.tan(np.pi / 12) * (1 - .45 * close)
    turn = .5 - .3 * k + .010 * (t - A); lift = mix(.62, .3, k) + .1 * close - .10 * ss(8, 20, age); d = np.exp(mix(np.log(2.1), np.log(far), k)) * (1 - .10 * ss(7, 20, age)); w = ss(0, .8, k)
    roofs = np.array([(30 - cx) * S, .25, (-60 - cz) * S]); aim = mix(roofs, np.array([0, 1.75 - .7 * close, 0]), w); e = aim + d * np.array([np.sin(turn) * np.cos(lift), np.sin(lift), np.cos(turn) * np.cos(lift)])
    out.append([round(float(v), 4) for v in (e[0], -e[2], e[1], aim[0], -aim[2], aim[1])])
o = np.array(out); v = np.linalg.norm(np.diff(o[:, :3], axis=0), axis=1) * 30; print(len(o), 'pictures; quickest', v.max().round(2), 'a second; steepest change', np.abs(np.diff(v)).max().round(3))
for t in (59, 62, 65, 70, 76, 82, 89): print(t, o[int((t - A) * 30)])
json.dump(dict(about='One line a picture, 30 a second, from second 59 of the film: eye x y z, aim x y z. Globe measures (ball radius 5.2, middle at z 2, table at z -2.3), Z up, x east, y north. Vertical field of view 30 degrees. Town metres: globe x = (X - centre X) * 0.0165, globe y = -(Z - centre Z) * 0.0165 with the game\'s X east, Z south.', first_second=A, blow=BLOW, fps=30, centre=[cx, cz], scale=S, path=out), open(sys.argv[3], 'w'))
