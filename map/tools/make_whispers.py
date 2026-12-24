"""Makes the living forest's voices: public/sounds/whispers.json, which holds every phrase as an mp3 in text form.

Kokoro-82M (Apache 2.0) speaks each phrase clearly. Then it is made to sound backwards, like the Black Lodge in Twin Peaks:
short slices are turned round where they stand, which keeps the words plain, every word swells and stops dead,
and an echo runs up to each word from before it instead of trailing after.
Needs kokoro-onnx, soundfile, scipy and ffmpeg. Models: kokoro-v1.0.onnx and voices-v1.0.bin from
github.com/thewh1teagle/kokoro-onnx/releases, tag model-files-v1.0.
Usage: make_whispers.py <folder with the models> <output folder, public/sounds>"""
import base64, json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve
from kokoro_onnx import Kokoro

ECHO, PLAIN, FS = .22, .9, 24000   # how much echo, and how much of the voice the right way round is left underneath
NICOLE, GEORGE, EMMA, FABLE = 'af_nicole', 'bm_george', 'bf_emma', 'bm_fable'   # Nicole is a whisperer
# what is said, by whom, how fast, and the seconds turned round at a time. Longer slices are stranger, but the words go; with these
# a speech recogniser (Whisper small.en) still writes down the right words for nearly all of them
OFTEN = [('Titmouse.', NICOLE, .8, .028), ('Titmouse.', FABLE, .75, .028), ('Chaka Khan.', NICOLE, .88, .045), ('Chaka Khan.', FABLE, .88, .032), ('Smell my socks.', NICOLE, .88, .042), ('Smell my socks.', GEORGE, .88, .042)]
OTHERS = [('Come closer.', NICOLE, .88, .045), ('We see you.', GEORGE, .75, .034), ('Save Newent.', NICOLE, .88, .026), ('Look behind you.', NICOLE, .88, .045), ('This way.', EMMA, .88, .045), ('Hush now.', NICOLE, .88, .045), ('Cold custard.', NICOLE, .8, .036),
          ('My elbow is singing.', EMMA, .88, .045), ('Who buttered the moon?', NICOLE, .75, .034), ('Onions.', GEORGE, .88, .034), ('Mind the badger.', EMMA, .88, .036), ('The daffodils know.', NICOLE, .8, .034), ('The soup is watching.', GEORGE, .88, .045),
          ('Wet trousers.', EMMA, .88, .034), ('Follow the goose.', NICOLE, .88, .042), ('Pickled eggs.', GEORGE, .88, .045), ('Not today.', EMMA, .88, .045)]


def trim(x):
    loud = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same')) > .012 * np.abs(x).max(); i = np.flatnonzero(loud)
    return x[max(0, i[0] - 480):i[-1] + 960]


def turn(x, size):
    """Turn every slice round where it stands, with the joins smoothed over."""
    n, f = int(size * FS), int(.008 * FS); y = np.zeros(len(x) + n + 2 * f); x = np.pad(x, (f, n + 2 * f)); w = np.ones(n + f); up = np.sin(np.linspace(0, np.pi / 2, f)) ** 2; w[:f] = up; w[-f:] = up[::-1]
    for a in range(0, len(y) - n - f, n): y[a:a + n + f] += x[a:a + n + f][::-1] * w
    return y


def lodge(x, rng, size, plain=PLAIN, echo=ECHO):
    x = trim(x); y = turn(x, size); y[:len(x)] += plain * x
    env = np.sqrt(np.maximum(sosfiltfilt(butter(2, 7, fs=FS, output='sos'), y ** 2), 1e-9)); swell = np.r_[np.zeros(int(.05 * FS)), env[:-int(.05 * FS)]]; y = y * np.clip(swell / (env + .02 * env.max()), .55, 1.25)   # each syllable arrives late and leaves suddenly
    lead = int(.75 * FS); y = np.r_[np.zeros(lead), y]; tail = rng.normal(0, 1, lead) * np.exp(-6 * np.arange(lead) / lead); tail = sosfiltfilt(butter(2, [250, 4200], 'bandpass', fs=FS, output='sos'), tail); tail /= np.sqrt((tail ** 2).sum())
    y = y + echo * fftconvolve(y[::-1], tail)[:len(y)][::-1]; stop = int(.012 * FS); y[-stop:] *= np.linspace(1, 0, stop)
    y = sosfiltfilt(butter(2, 110, 'highpass', fs=FS, output='sos'), y); high = sosfiltfilt(butter(2, 2200, 'highpass', fs=FS, output='sos'), y); y = y + .5 * high   # a little edge, so it carries over wind and music
    y = y / np.sqrt((y[lead:] ** 2).mean()) * .15; return np.tanh(1.25 * y) / 1.25


if __name__ == '__main__':
    models, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); k = Kokoro(f'{models}/kokoro-v1.0.onnx', f'{models}/voices-v1.0.bin'); rng = np.random.default_rng(7); listing = []
    for often, group in ((True, OFTEN), (False, OTHERS)):
        for text, voice, speed, size in group:
            x, fs = k.create(text, voice=voice, speed=speed, lang='en-us' if voice[0] == 'a' else 'en-gb'); assert fs == FS
            name = 'tmp-' + text.lower().strip('.?').replace(' ', '-') + '-' + voice[3:]; y = lodge(x.astype(float), rng, size); wav = f'{out}/{name}.wav'; sf.write(wav, y, FS, subtype='PCM_16')
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-ac', '1', '-b:a', '64k', wav[:-3] + 'mp3'], check=True); listing.append(dict(says=text, often=often, voice=voice, data=base64.b64encode(open(wav[:-3] + 'mp3', 'rb').read()).decode())); os.remove(wav); os.remove(wav[:-3] + 'mp3')
    json.dump(listing, open(f'{out}/whispers.json', 'w'), indent=0); print(len(listing), 'whispers')
