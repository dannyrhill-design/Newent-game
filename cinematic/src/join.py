"""The trailer out of its shots.

    python join.py SHOTS_FOLDER cinematic-sound.wav OUT.mp4 [height]

SHOTS_FOLDER holds S01.mp4 to S37.mp4 (30 a second); a shot that is missing or too short is filled with its last
picture, its S??-sheet.png, or black. Every shot starts exactly where the soundtrack expects it. Needs only ffmpeg.
"""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from times import SHOTS
FPS = 30; FADES = {'36': ('out', 4.6, .9)}
def frames(p):
    q = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets,width,height', '-of', 'json', p], capture_output=True, text=True).stdout)['streams'][0]; return int(q['nb_read_packets'])
def main():
    src, sound, out, *h = sys.argv[1:]; H = int(h[0]) if h else 1440; W = H * 16 // 9; ins, fil, lab, now, note = [], [], [], 0, []
    fit = f'scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:-1:-1,setsar=1,format=yuv420p'
    def add(args, chain): n = len([a for a in ins if a == '-i']); ins.extend(args); fil.append(f'[{n}:v]{chain}[v{n}]'); lab.append(f'[v{n}]')
    black = lambda k: add(['-f', 'lavfi', '-i', f'color=black:s={W}x{H}:r={FPS}'], f'trim=end_frame={k},setpts=PTS-STARTPTS,setsar=1,format=yuv420p')
    for name, a, b in SHOTS:
        s, e = round(a * FPS), round(b * FPS); k = e - s; num = name[:2]; mp4, png = (os.path.join(src, f'S{num}{x}') for x in ('.mp4', '-sheet.png'))
        if s > now: black(s - now)
        if os.path.exists(mp4):
            n = frames(mp4); note.append(f'{name}: {n} of {k}' + ('' if n == k else '  <- length differs')); f = FADES.get(num); add(['-i', mp4], f'fps={FPS},{fit},tpad=stop_mode=clone:stop={max(0, k - n)},trim=end_frame={k},setpts=PTS-STARTPTS' + (f',fade=t={f[0]}:st={f[1]}:d={f[2]}' if f else ''))
        elif os.path.exists(png): note.append(f'{name}: MISSING, still picture'); add(['-loop', '1', '-r', str(FPS), '-i', png], f'crop=iw:iw*9/16:0:0,{fit},trim=end_frame={k},setpts=PTS-STARTPTS')
        else: note.append(f'{name}: MISSING, black'); black(k)
        now = e
    n = len([a for a in ins if a == '-i']); g = ';'.join(fil) + ';' + ''.join(lab) + f'concat=n={len(lab)}:v=1:a=0[v]'
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-i', sound, '-filter_complex', g, '-map', '[v]', '-map', f'{n}:a', '-r', str(FPS), '-c:v', 'libx264', '-preset', 'slow' if H > 800 else 'veryfast', '-crf', '14' if H > 800 else '22', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-t', str(now / FPS), out]); print('\n'.join(note)); print(out, now, 'pictures', 'done' if r.returncode == 0 else 'FAILED'); return r.returncode
if __name__ == '__main__': sys.exit(main())
