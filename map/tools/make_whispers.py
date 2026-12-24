"""Makes the living forest's voices: public/sounds/whispers.json, which holds every phrase as an mp3 in text form.

Kokoro-82M (Apache 2.0) speaks each phrase. The phrase is reversed, played into a large room, and reversed again,
so the words come out the right way round but the room's echo swells up before them and stops dead with them.
Needs kokoro-onnx, soundfile, scipy and ffmpeg. Models: kokoro-v1.0.onnx and voices-v1.0.bin from
github.com/thewh1teagle/kokoro-onnx/releases, tag model-files-v1.0.
Usage: make_whispers.py <folder with the models> <output folder, public/sounds>"""
import base64, json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve
from kokoro_onnx import Kokoro

ROOM, WET, FS = 3.4, .85, 24000   # seconds the room takes to fall silent, and how loud its echo is beside the voice
NICOLE, GEORGE, EMMA, FABLE = 'af_nicole', 'bm_george', 'bf_emma', 'bm_fable'   # Nicole is a whisperer
# what is said, by whom, and how fast
OFTEN = [('Titmouse.', NICOLE, .8), ('Titmouse.', FABLE, .75), ('Chaka Khan.', NICOLE, .88), ('Chaka Khan.', FABLE, .88), ('Smell my socks.', NICOLE, .88), ('Smell my socks.', GEORGE, .88)]
OTHERS = [('Come closer.', NICOLE, .88), ('We see you.', GEORGE, .75), ('Save Newent.', NICOLE, .88), ('Look behind you.', NICOLE, .88), ('This way.', EMMA, .88), ('Hush now.', NICOLE, .88), ('Cold custard.', NICOLE, .8),
          ('My elbow is singing.', EMMA, .88), ('Who buttered the moon?', NICOLE, .75), ('Onions.', GEORGE, .88), ('Mind the badger.', EMMA, .88), ('The daffodils know.', NICOLE, .8), ('The soup is watching.', GEORGE, .88),
          ('Wet trousers.', EMMA, .88), ('Follow the goose.', NICOLE, .88), ('Pickled eggs.', GEORGE, .88), ('Not today.', EMMA, .88)]


def trim(x):
    loud = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same')) > .012 * np.abs(x).max(); i = np.flatnonzero(loud)
    return x[max(0, i[0] - 480):i[-1] + 960]


def hall(rng, seconds=ROOM):
    """The sound of a large room: a few early bounces, then a long tail whose bright part dies first."""
    t = np.arange(int(seconds * FS)) / FS; y = np.zeros(len(t)); edges = [120, 500, 1500, 3500, 7000]
    for i, (lo, hi) in enumerate(zip(edges, edges[1:])): y += sosfiltfilt(butter(2, [lo, hi], 'bandpass', fs=FS, output='sos'), rng.normal(0, 1, len(t))) * [1, .9, .7, .45][i] * 10 ** (-3 * t / (seconds * [1, .92, .74, .5][i]))
    y *= np.clip(t / .06, 0, 1)
    for d in (.019, .031, .047, .068): y[int(d * FS)] += 9 * np.exp(-d * 9) * rng.choice([-1, 1])
    return y / np.sqrt((y ** 2).sum())


def lodge(x, rng, wet=WET):
    x = trim(x); x = x / np.sqrt((x ** 2).mean()); back = np.r_[x[::-1], np.zeros(int(ROOM * .8 * FS))]
    echo = fftconvolve(back, hall(rng))[:len(back)]; echo *= wet / np.sqrt((echo[:len(x)] ** 2).mean()); y = (back + echo)[::-1].copy()
    lead = len(y) - len(x); y[:int(.4 * FS)] *= np.linspace(0, 1, int(.4 * FS)) ** 2; stop = int(.01 * FS); y[-stop:] *= np.linspace(1, 0, stop)
    y = sosfiltfilt(butter(2, 110, 'highpass', fs=FS, output='sos'), y); y = y + .4 * sosfiltfilt(butter(2, 2200, 'highpass', fs=FS, output='sos'), y)   # a little edge, so it carries over wind and music
    y = y / np.sqrt((y[lead:] ** 2).mean()) * .15; return np.tanh(1.25 * y) / 1.25, lead / FS


if __name__ == '__main__':
    models, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); k = Kokoro(f'{models}/kokoro-v1.0.onnx', f'{models}/voices-v1.0.bin'); rng = np.random.default_rng(7); listing = []
    for often, group in ((True, OFTEN), (False, OTHERS)):
        for text, voice, speed in group:
            x, fs = k.create(text, voice=voice, speed=speed, lang='en-us' if voice[0] == 'a' else 'en-gb'); assert fs == FS
            name = 'tmp-' + text.lower().strip('.?').replace(' ', '-') + '-' + voice[3:]; y, lead = lodge(x.astype(float), rng); wav = f'{out}/{name}.wav'; sf.write(wav, y, FS, subtype='PCM_16')
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-ac', '1', '-b:a', '64k', wav[:-3] + 'mp3'], check=True); listing.append(dict(says=text, often=often, voice=voice, lead=round(lead, 2), data=base64.b64encode(open(wav[:-3] + 'mp3', 'rb').read()).decode())); os.remove(wav); os.remove(wav[:-3] + 'mp3')
    json.dump(listing, open(f'{out}/whispers.json', 'w'), indent=0); print(len(listing), 'whispers')
