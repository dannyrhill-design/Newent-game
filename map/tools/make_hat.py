"""The last words of whoever has lost the scarecrow's hat: src/catacombs/files/sound/my-hat.mp3, heard from under the snow.

Kokoro-82M (Apache 2.0), two voices in one so that it could be anybody's. Usage: make_hat.py <folder with the models>"""
import os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve
from kokoro_onnx import Kokoro
from make_whispers import FS, trim
k = Kokoro(f'{sys.argv[1]}/kokoro-v1.0.onnx', f'{sys.argv[1]}/voices-v1.0.bin'); v = (.5 * k.get_voice_style('bf_emma') + .5 * k.get_voice_style('bm_george')).astype(np.float32)
x, fs = k.create('mˌI hˈæːt!', voice=v, speed=.82, lang='en-gb', is_phonemes=True); assert fs == FS; x = trim(x.astype(float))
under = sosfiltfilt(butter(2, 1500, fs=FS, output='sos'), x); g = np.random.default_rng(5); n = int(.5 * FS); room = sosfiltfilt(butter(2, 900, fs=FS, output='sos'), g.normal(0, 1, n)) * np.exp(-np.arange(n) / FS * 13); room /= np.sqrt((room ** 2).sum())
y = np.concatenate([under + .22 * x, np.zeros(n)]); y = y + .35 * fftconvolve(y, room)[:len(y)]; y = np.tanh(1.5 * y / np.abs(y).max()) * .85; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/catacombs/files/sound/my-hat.mp3')
with tempfile.NamedTemporaryFile(suffix='.wav') as w: sf.write(w.name, y, FS); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-b:a', '64k', out], check=True)
print(round(len(x) / FS, 2), 's of words')
