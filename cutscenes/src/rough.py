"""The opening cut out of the trailer's finished film: rough.py TRAILER.mp4 SOUND.wav OUT.mp4 [height]. Ends in the snow from which the game goes on."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [f'{HERE}/../render', f'{HERE}/../../cinematic/src']
import films
from times import SHOTS
at = {n[:2]: a for n, a, b in SHOTS}; src, snd, out = sys.argv[1:4]; h = sys.argv[4] if len(sys.argv) > 4 else '1080'; F = []; I = []
for k, (name, a, b, fast) in enumerate(films.OPENING):
    s = at[name[:2]] + a; n = round((b - a) / abs(fast) * films.FPS); I += ['-ss', f'{s:.4f}', '-t', f'{b - a:.4f}', '-i', src]
    F.append(f'[{k}:v]' + ('reverse,' if fast < 0 else '') + f'setpts=(PTS-STARTPTS)/{abs(fast)},fps={films.FPS},tpad=stop_mode=clone:stop_duration=1,trim=end_frame={n},setpts=PTS-STARTPTS,scale=-2:{h},setsar=1[v{k}]')
K = len(films.OPENING); G = ';'.join(F) + ';' + ''.join(f'[v{k}]' for k in range(K)) + f'concat=n={K}:v=1:a=0,fade=t=in:st=0:d=0.8,fade=t=out:st={films.LENGTH - 1.6:.3f}:d=1.5:color=0x{films.WHITE}[v]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *I, '-i', snd, '-filter_complex', G, '-map', '[v]', '-map', f'{K}:a', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True); print('film', round(films.LENGTH, 2), 's')
