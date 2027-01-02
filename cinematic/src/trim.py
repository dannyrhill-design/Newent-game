"""Takes the snow gust, and the hooded figures in the grey light before it, out of the finished trailer (Danny, 2 January 2027).

    python trim.py trailer-4k.mp4 cinematic-sound-5.wav OUT.mp4 [crf]

3.9 s go: the sound jumps from 65.1 to 69.0 s, both on a beat (half a bar of C minor's Db and one bar of Eb minor are left out), and
the picture melts from dusk to the snowed-in square at the same distance, so everything after it keeps its sound. Needs numpy, scipy, soundfile, ffmpeg."""
import subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
A, B, FPS, MELT0, MELT = 65.1, 69.0, 30, 65.5, .8   # sound leaves, sound comes back, pictures a second, the melt begins (old time), its length


def sound(src, out):
    x, fs = sf.read(src, always_2d=True); a, b = int(A * fs), int(B * fs); k = int(.03 * fs)                # 30 ms just before the beat
    w = np.linspace(0, np.pi / 2, k)[:, None]
    rest = x[b:].copy(); n = int(2.4 * fs); rest[:n] *= 10 ** (np.linspace(-2.5, 0, n)[:, None] / 20)          # the bar left out would have carried the rise
    join = x[a - k:a] * np.cos(w) + x[b - k:b] * np.sin(w) * 10 ** (-2.5 / 20)
    m = int(2.2 * fs); h = np.random.default_rng(3).standard_normal((m, 2)) * np.exp(-6.9 * np.arange(m) / m)[:, None]; h[:int(.01 * fs)] = 0; h /= np.sqrt((h ** 2).sum(0))
    last = x[a - int(1.2 * fs):a]; tail = np.stack([fftconvolve(last[:, c], h[:, c]) for c in (0, 1)], 1)[len(last):] * .35; rest[:len(tail)] += tail   # the hall goes on ringing with the old chord
    y = np.concatenate([x[:a - k], join, rest]); assert np.abs(y).max() < .99; sf.write(out, y, fs, subtype='PCM_24'); return len(y) / fs


def main():
    film, src, out, *q = sys.argv[1:]; wav = out[:-4] + '-sound.wav'; s = sound(src, wav); cut = round((B - A) * FPS); p = round(MELT0 * FPS); k = round(MELT * FPS)
    g = (f'[0:v]split[u][v];[u]trim=end_frame={p + k},setpts=PTS-STARTPTS,settb=1/{FPS}[a];[v]trim=start_frame={p + cut},setpts=PTS-STARTPTS,settb=1/{FPS}[b];'
         f'[a][b]xfade=transition=fade:duration={k / FPS}:offset={p / FPS},format=yuv420p[o]')
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', film, '-i', wav, '-filter_complex', g, '-map', '[o]', '-map', '1:a', '-r', str(FPS), '-c:v', 'libx264', '-preset', 'slow', '-crf', q[0] if q else '14',
                        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', out]); print(out, round(s, 3), 's sound'); return r.returncode


if __name__ == '__main__': sys.exit(main())
