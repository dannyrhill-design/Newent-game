"""Makes the voices of the townspeople who thank you once Newent is saved: public/sounds/thanks.json, every line as an mp3 in text form.

Kokoro-82M (Apache 2.0) speaks, in its British voices. For the children the same voices are played faster and higher, so nobody's
own voice is in it. Needs kokoro-onnx, soundfile, scipy and ffmpeg, and the models that make_whispers.py needs.
Run it again after changing any words. Usage: make_thanks.py <folder with the models> [folder for .wav files, to listen to]"""
import base64, json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
from kokoro_onnx import Kokoro
from tell import told

FS = 24000
EMMA, ISABELLA, ALICE, LILY, GEORGE, LEWIS, DANIEL, FABLE = 'bf_emma', 'bf_isabella', 'bf_alice', 'bf_lily', 'bm_george', 'bm_lewis', 'bm_daniel', 'bm_fable'
YOUNG = 1.2   # how much higher, and quicker, a child is than the voice that speaks for them
# what is said, by whom, and how fast
LINES = {
    'woman': [('Thank you! Oh, thank you!', EMMA, 1), ('You saved us all!', ISABELLA, 1), ('Bless you, my love.', ALICE, .92), ("The sun's out! Look at it! That's you, that is!", LILY, 1), ('You saved Newent!', EMMA, .98),
              ("Oh, we never thought we'd see daylight again!", ISABELLA, 1), ('Look, everyone! There they are!', ALICE, 1.05), ("We'll never forget this. Never!", LILY, .95)],
    'man': [('Thank you, my friend!', GEORGE, 1), ('You did it! You really did it!', DANIEL, 1.05), ('Well done, you!', LEWIS, .95), ("We owe you everything, you know.", FABLE, .95), ('Three cheers for you!', GEORGE, 1),
            ("I can't thank you enough. Really, I can't.", LEWIS, .98), ('Oh, it\'s good to have the old place back.', DANIEL, .98), ('Ah, much obliged to you!', FABLE, .95)],
    'child': [('Thank you!', LILY, .9), ("You're my hero!", EMMA, .9), ('No more scary snow!', LILY, .9), ('Hello! Hello! Thank you!', ALICE, .92), ('You saved my house!', EMMA, .9), ('Were you scared?', LILY, .88)],
}
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def trim(x):
    loud = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same')) > .012 * np.abs(x).max(); i = np.flatnonzero(loud)
    return x[max(0, i[0] - 480):i[-1] + 1440]


def even(x):
    x = sosfiltfilt(butter(2, 90, 'highpass', fs=FS, output='sos'), x); x = x / np.sqrt((x[np.abs(x) > .02 * np.abs(x).max()] ** 2).mean()) * .14; x = np.tanh(1.2 * x) / 1.2
    n = 240; x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x


if __name__ == '__main__':
    k = Kokoro(f'{sys.argv[1]}/kokoro-v1.0.onnx', f'{sys.argv[1]}/voices-v1.0.bin'); takes = []; total = 0
    for who, lines in LINES.items():
        for says, voice, speed in lines:
            x, _ = told(lambda text, fast: trim(np.asarray(k.create(text, voice=voice, speed=speed * fast, lang='en-gb')[0], float)), says, FS, .6)
            if who == 'child': x = np.interp(np.arange(0, len(x) - 1, YOUNG), np.arange(len(x)), x)
            x = even(x); total += len(x) / FS
            with tempfile.TemporaryDirectory() as tmp:
                sf.write(f'{tmp}/a.wav', x, FS, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{tmp}/a.wav', '-ac', '1', '-b:a', '48k', f'{tmp}/a.mp3'], check=True)
                takes.append(dict(who=who, says=says, long=round(len(x) / FS, 2), data=base64.b64encode(open(f'{tmp}/a.mp3', 'rb').read()).decode()))
            if len(sys.argv) > 2: sf.write(f'{sys.argv[2]}/{len(takes) - 1:02d}-{who}.wav', x, FS)
    path = f'{HERE}/public/sounds/thanks.json'; json.dump(takes, open(path, 'w')); print(len(takes), 'lines,', round(total), 'seconds,', os.path.getsize(path), 'bytes')
