"""Records what the people in the pubs and the club can tell you: public/sounds/clues/<id>-w.mp3 and <id>-m.mp3, and clues.json with every line's words and lengths.

Kokoro-82M (Apache 2.0) speaks; the room is added here. The George's people are heard in the echo before they speak, as in make_whispers.py.
Only lines whose words have changed are recorded again. Usage: make_clues.py <folder with the models>, from map/ (needs node, kokoro-onnx, soundfile, scipy, ffmpeg)."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve
from kokoro_onnx import Kokoro
from make_opening import aloud
from tell import told
from make_whispers import trim, lodge, hall, FS

#        a woman's voice, a man's voice, how fast, the room: how loud its echo is and how long
VENUES = {'tavern': ('bf_isabella', 'bm_lewis', .98, .10, .5), 'roadhouse': ('bf_emma', 'bm_george', .74, .5, 3.4), 'gastro': ('bf_lily', 'bm_daniel', 1.08, .05, .3), 'glam': ('af_bella', 'am_puck', 1.08, .16, .8)}
OUT = 'public/sounds/clues'

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); lines = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import { CLUES } from './src/world/clues.js'; console.log(JSON.stringify(CLUES))"])); k = Kokoro(f'{sys.argv[1]}/kokoro-v1.0.onnx', f'{sys.argv[1]}/voices-v1.0.bin')
    try: old = json.load(open(f'{OUT}/clues.json'))
    except FileNotFoundError: old = {}
    new = {}; again = '--all' in sys.argv   # every line once more, for a change in how they are said. The George's people are meant to sound strange, so they say theirs in one go, as ever
    for l in lines:
        i, says = l['id'], l['says']
        if old.get(i, {}).get('says') == says and not (again and l['venue'] != 'roadhouse'): new[i] = old[i]; continue
        w, m, speed, wet, long = VENUES[l['venue']]; new[i] = {'says': says}
        for sex, voice in (('w', w), ('m', m)):
            lang = 'en-us' if voice[0] == 'a' else 'en-gb'; 
            def say(text, fast):
                said, sounds = aloud(k, text, lang); x, fs = k.create(said, voice=voice, speed=speed * fast, lang=lang, is_phonemes=sounds); assert fs == FS; return trim(x.astype(float))
            x = say(says, 1) if l['venue'] == 'roadhouse' else told(say, says, FS)[0]; rng = np.random.default_rng(7); lead = 0.
            if l['venue'] == 'roadhouse': y, lead = lodge(x, rng, wet)
            else:
                x = trim(x); x = np.r_[x / np.sqrt((x ** 2).mean()), np.zeros(int(long * FS))]; e = fftconvolve(x, hall(rng, long))[:len(x)]; y = x + e * wet / np.sqrt((e ** 2).mean()); y = sosfiltfilt(butter(2, 110, 'highpass', fs=FS, output='sos'), y); y = np.tanh(1.25 * y * .15) / 1.25; n = int(.05 * FS); y[-n:] *= np.linspace(1, 0, n)
            wav = f'/tmp/{i}-{sex}.wav'; sf.write(wav, y, FS, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-ac', '1', '-b:a', '48k', f'{OUT}/{i}-{sex}.mp3'], check=True); os.remove(wav); new[i][sex] = [round(lead, 2), round(len(y) / FS, 2)]
        print(i, new[i]['w'], new[i]['m'], flush=True); json.dump({**old, **new}, open(f'{OUT}/clues.json', 'w'), indent=0)
    json.dump(new, open(f'{OUT}/clues.json', 'w'), indent=0)
