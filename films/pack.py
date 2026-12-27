"""Puts everything that the rendering computer needs into one folder: pack.py <folder>. The .blend files come from
src/final.py, the sound from src/sound.py. Also writes the captions and films.json, which the game reads."""
import sys, os, json, shutil; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, f'{HERE}/src'); from kit import fr; import where, triumph, failure
out = sys.argv[1]; os.makedirs(out, exist_ok=True); triumph.ORDER.sort(key=lambda o: o[1]); json.dump({n: [(s, fr(a), fr(b) - 1) for s, a, b in m.ORDER] for n, m in (('triumph', triumph), ('failure', failure))}, open(f'{out}/shots.json', 'w'), indent=1)
for f in ('render.py', 'render.bat', 'blood.bat', 'src/blood.py', 'src/liquid.py'): shutil.copy(f'{HERE}/{f}', out)
for n in ('triumph', 'failure'): shutil.copy(f'{where.WORK}/{n}-sound.wav', out)
at = lambda s: f'{int(s // 60):02d}:{s % 60:06.3f}'
def vtt(name, L): open(f'{out}/{name}.vtt', 'w', encoding='utf-8').write('WEBVTT\n\n' + '\n'.join(f'{at(a)} --> {at(b)}\n{t}\n' for a, b, t in L))
story = [(237.4 + a, 237.4 + b + .25, t) for a, b, t in json.load(open(f'{where.WORK}/snd2/story.json'))]; long = []
for a, b, t in story:                                             # no more than about two lines at a time
    w = t.split(); n = max(1, round(len(t) / 80)); k = -(-len(w) // n); P = [' '.join(w[i:i + k]) for i in range(0, len(w), k)]; T = sum(map(len, P)); q = a
    for p in P: e = q + (b - a) * len(p) / T; long.append((q, e, p)); q = e
vtt('triumph', [(141.9, 146.4, '[The Forsaken roars]'), (171.2, 174.2, '[He laughs]'), (198.6, 205.2, '[He laughs]'), (225.6, 232.4, triumph.ANNOUNCE)] + long); vtt('failure', [(0., 14., '[Stone crumbles]'), (16., 33.8, '[The catacombs fall in]'), (36.8, 40., 'You have failed.\nThe Forsaken is dead.')])
json.dump({'base': '', **{n: dict(length=l, sizes=[1440, 1080, 720], files=f'{n}-<size>.mp4', captions=f'{n}.vtt', still=f'{n}.jpg', words=w) for n, l, w in (('triumph', 290, triumph.ANNOUNCE), ('failure', 48, 'You have failed.\nThe Forsaken is dead.'))}}, open(f'{out}/films.json', 'w'), indent=1); print(sorted(os.listdir(out)))
