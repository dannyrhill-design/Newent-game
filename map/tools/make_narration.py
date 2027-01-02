"""Makes the narrator's lines for the film that begins a new game, for the endings, for the train that stops, for the red token, and for a game begun again to look for another ending: public/sounds/narration-<scene>.json,
every line as an mp3 in text form with the length of its words. What is said, and when, is in src/narration.json; a change
of words needs this run again, a change of times does not.

It is the voice of the announcement (make_opening.py), nearer to you: the same low speaker with a little of the whisperer
and a large room round him, but without the repeats, so that long sentences stay clear.
Needs what make_whispers.py needs. Usage: make_narration.py <folder with the models> [folder for .wav files, to listen to, or -] [only these scenes]
The lines of `seek` have no times: src/world/endings.js picks two of them."""
import base64, json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, resample
from kokoro_onnx import Kokoro
from make_opening import LOWER, VOICE, WHISPERER, cut, level, speak
from make_whispers import FS, hall
from tell import plan

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TAIL = 2.2   # seconds of echo after the last word
# how fast, how loud the whisperer and the echo are beside the voice: colder at the beginning, warmer once Newent is saved
SPEED = dict(film=.92, lake=.9, fair=.92, full=.9, train=.86, token=.84, birds=.92, journey=.9, seek=.9); UNDER = dict(film=.22, train=.24, token=.24); ECHO = dict(film=.34, train=.36, token=.36); WARM_UNDER, WARM_ECHO = .08, .2

# lines that lean on one word: how it is said, how fast beside the rest, and how much louder the leaned-on end is
LEANS = {'Somewhere strange.': ('sˌʌmweə stɹˈeɪːndʒ.', .82, 1.45)}


def line(k, rng, text, scene):
    said, slow, lean = LEANS.get(text, (text, 1, 1)); speed = SPEED[scene] * slow; own = text in LEANS
    parts = []   # every sentence at a pace of its own, and no two rests alike (tell.py)
    for s, fast, rest in [(said, 1., 0.)] if own else plan(said, 1.3):
        x = speak(k, s, VOICE, speed * fast * LOWER, own); x = resample(x, int(len(x) * LOWER)); parts.append([x, resample(speak(k, s, WHISPERER, speed * fast, own), len(x)), np.zeros(int(rest * FS))])
    x, w = (np.concatenate([q for p in parts for q in (p[i], p[2])]) for i in (0, 1))
    if own: x = level(x * np.interp(np.linspace(0, 1, len(x)), [0, .38, .5, 1], [1, 1, lean, lean]))
    x = x + UNDER.get(scene, WARM_UNDER) * level(cut(w, 900, 'highpass')); n = len(x); dry = np.r_[x, np.zeros(int(TAIL * FS))]; both = []
    for _ in range(2):   # each ear gets its own room
        wet = cut(fftconvolve(dry, hall(rng, 2.6))[:len(dry)], 180, 'highpass'); both.append(dry + ECHO.get(scene, WARM_ECHO) * wet / np.sqrt((wet[:n] ** 2).mean()))
    y = np.array(both).T; e = int(1.2 * FS); y[-e:] *= np.linspace(1, 0, e)[:, None] ** 1.5; y = y / np.sqrt((y[:n] ** 2).mean()) * .16
    return np.tanh(1.2 * y) / 1.2, n / FS


if __name__ == '__main__':
    k = Kokoro(f'{sys.argv[1]}/kokoro-v1.0.onnx', f'{sys.argv[1]}/voices-v1.0.bin'); rng = np.random.default_rng(23)
    for scene, lines in json.load(open(f'{HERE}/src/narration.json')).items():
        if sys.argv[3:] and scene not in sys.argv[3:]: continue
        said = []
        for i, l in enumerate(lines):
            y, long = line(k, rng, l['text'], scene)
            with tempfile.TemporaryDirectory() as tmp:
                wav = f'{sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '-' else tmp}/{scene}-{i}.wav'; mp3 = f'{tmp}/line.mp3'; sf.write(wav, y, FS, subtype='PCM_16')
                subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-b:a', '56k', mp3], check=True); data = base64.b64encode(open(mp3, 'rb').read()).decode()
            said.append(dict(text=l['text'], long=round(long, 2), data=data)); after = lines[i + 1]['at'] if i + 1 < len(lines) and scene != 'seek' else None
            print(scene, l['at'], 'to', round(l['at'] + long, 2), '' if after is None else f"(next {after})", l['text'], '' if after is None or after >= l['at'] + long else '  << TOO LONG')
        json.dump(said, open(f'{HERE}/public/sounds/narration-{scene}.json', 'w'), indent=0)
