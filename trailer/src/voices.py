"""The trailer's spoken lines: voices.py <folder with the Kokoro models> <output folder>. Kokoro-82M, Apache 2.0."""
import sys, json, numpy as np, soundfile as sf
import where; sys.path.insert(0, f'{where.MAP}/tools')
from kokoro_onnx import Kokoro
from make_whispers import trim, FS
from make_opening import cut, level
from scipy.signal import resample
TELL = [(1.6, 'Welcome to Newent.'), (6.2, 'A small town. A quiet town.'), (13.0, 'The lamps still burn.'), (21.6, 'But everyone has gone.'), (30.0, 'Nearly everyone.'), (46.5, 'Do not look away.'), (55.0, 'The fair still turns.'), (62.8, 'The last train never stops.'), (69.9, 'And something sleeps beneath the lake.'),
        (98.3, 'Find the Beast.'), (109.3, 'Five rooms. Five puzzles.'), (124.0, 'Choose carefully.'), (132.0, 'And do not get lost.'), (137.6, 'Solve them all, and Newent will live again.'), (148.6, 'But there is one thing nobody told you.'), (159.4, 'You cannot leave.'), (167.8, 'You never could.'), (174.2, 'The Newent Horror.')]
WHISPER = [(38.6, 'Come closer.', 'af_nicole', .88), (40.5, 'We see you.', 'bm_george', .75), (42.5, 'Smell my socks.', 'af_nicole', .88), (44.1, 'Save Newent.', 'af_nicole', .85)]
if __name__ == '__main__':
    models, out = sys.argv[1:3]; k = Kokoro(f'{models}/kokoro-v1.0.onnx', f'{models}/voices-v1.0.bin'); say = lambda t, v, s: level(trim(k.create(t, voice=v, speed=s, lang='en-gb' if v[0] == 'b' else 'en-us')[0].astype(float))); L = []
    for i, (at, t) in enumerate(TELL):
        low = 1.10; x = say(t, 'bm_george', .8 * low); x = resample(x, int(len(x) * low)); w = resample(say(t, 'af_nicole', .8), len(x)); x = x + .28 * level(cut(w, 900, 'highpass')); sf.write(f'{out}/tell{i:02d}.wav', x / np.abs(x).max() * .9, FS); L.append([at, round(len(x) / FS, 2), t]); print(L[-1], flush=True)
    for i, (at, t, v, s) in enumerate(WHISPER): x = say(t, v, s); sf.write(f'{out}/whisper{i}.wav', x / np.abs(x).max() * .9, FS); L.append([at, round(len(x) / FS, 2), t]); print(L[-1], flush=True)
    json.dump(L, open(f'{out}/lines.json', 'w'))
