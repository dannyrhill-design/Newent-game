"""python make.py [-k word]: builds the people and heads, draws every frame of every move, and leaves the frames in work/frames.
Needs people/work (people/get-data.sh)."""
import json, os, subprocess, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); WORK = os.path.join(HERE, '..', 'work'); PX = 50 # dots per metre on the arcade screen
sys.path.insert(0, HERE)
def person(i, group):
    import cast, export, moves; t0 = time.time(); f, m, o = getattr(cast, group)[i](); H = f.h; m = {k: v for k, v in m.items() if v}; seq = [(k, j, p) for k, v in m.items() for j, p in enumerate(v)]; frames = [moves.solve(p, H, o.get('wide', 1.)) for _, _, p in seq]; n = len(frames)
    f.finish(frames[0], 1024); path = f'{WORK}/models/{f.name}.glb'; export.write(f, dict(loop=(n / 15, lambda t: frames[int(round(t * 15)) % n])), path, sizes=(1024, 512, 256), hsizes=(512, 512))
    big = H > 1.95; job = dict(name=f.name, file=f'/arcade/work/models/{f.name}.glb', out=f'{WORK}/frames/{f.name}', px=PX * 4, w=3.6 if not big else 5.4, h=3.2 if not big else 4.8, foot=.56 if not big else .8, names=[f'{k}{j}' for k, j, _ in seq], frames=[dict(t=k / 15 + 1e-4) for k in range(n)])
    if 'head' in o: job['parts'] = [dict(file=f'/arcade/work/models/head-{o["head"]}.glb', on='head', at=[0, 0, 0], scale=o.get('headscale', 1.) * H / 1.8)]
    json.dump(job, open(f'{WORK}/jobs/{f.name}.json', 'w')); print(f.name, n, 'frames', round(time.time() - t0), 's', flush=True)
def main():
    for d in ('models', 'jobs', 'frames'): os.makedirs(f'{WORK}/{d}', exist_ok=True)
    if sys.argv[1] == 'person': return person(int(sys.argv[3]), sys.argv[2])
    if sys.argv[1] == 'head':
        import heads; from flesh import Solid
        for n in sys.argv[2:] or heads.ALL: Solid().add(*heads.ALL[n]()).save(f'{WORK}/models/head-{n}.glb'); print(n)
    if sys.argv[1] == 'creature':
        import creatures; from flesh import Solid
        for n in sys.argv[2:] or creatures.ALL:
            fn, o = creatures.ALL[n]; fr = fn(); t0 = time.time(); fs = []
            for i, (nm, fl) in enumerate(fr): Solid().add(*fl.mesh(o.get('step', .02), o.get('rough', .003), 7, o.get('grain', .12))).save(f'{WORK}/models/{n}-{i}.glb'); fs.append(dict(file=f'/arcade/work/models/{n}-{i}.glb'))
            json.dump(dict(name=n, file='', out=f'{WORK}/frames/{n}', px=PX * 4, w=o['w'], h=o['h'], foot=o.get('foot', .4), yaw=o.get('yaw', -18), names=[q[0] for q in fr], frames=fs), open(f'{WORK}/jobs/{n}.json', 'w')); print(n, len(fr), round(time.time() - t0), 's')
    if sys.argv[1] == 'drive':
        import drive; k = sys.argv[2]; L = dict(sun=[-3, 5, -1.5], sunPower=3.4, fill=1.5, rimPower=1.2, rim=[2, 3, 4], rimColour=0xffd0a0)
        if k in drive.CARS:
            fr = [('drive%d%d' % (i, g), dict(yaw=90 + 11 * d, file=f'/arcade/work/models/{k}-{g}.glb')) for i, d in enumerate((-2, -1, 0, 1, 2)) for g in ((0, 1) if k == 'roadster' else (0,))]
            if k == 'roadster': fr += [('spin%d' % i, dict(yaw=90 + 45 * i, file=f'/arcade/work/models/{k}-0.glb')) for i in range(8)]; [drive.roadster(g * 2 - 1).save(f'{WORK}/models/{k}-{g}.glb') for g in (0, 1)]
            else: drive.CARS[k]().save(f'{WORK}/models/{k}-0.glb')
            j = dict(px=(44 if k == 'roadster' else 36) * 4, w=5.6 if k == 'coach' else 4.8, h=5.2 if k == 'coach' else 4.4, foot=.8, pitch=13, rough=.35, names=[q[0] for q in fr], frames=[q[1] for q in fr])
        else: fn, w, h, px = drive.ROADSIDE[k]; fn().save(f'{WORK}/models/{k}.glb'); j = dict(px=px * 4, w=w, h=h, foot=.25, pitch=5, yaw=90 + (0 if k in ('arrow', 'orange', 'fish', 'moonboard', 'grave', 'turnip', 'gull', 'lamp') else 24), names=[k], frames=[dict(file=f'/arcade/work/models/{k}.glb')])
        json.dump(dict(j, name='dr-' + k, file='', out=f'{WORK}/frames/dr-{k}', light=L), open(f'{WORK}/jobs/dr-{k}.json', 'w')); print(k)
main()
