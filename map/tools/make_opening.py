"""Makes the announcement heard as you fly into the globe: public/sounds/opening.json, an mp3 in text form with the time of each sentence.

Kokoro-82M (Apache 2.0) speaks it, low and slow, with a whisperer close behind. The echo of a vast room swells up before
each sentence and hangs on after it, and every sentence comes back three times, each time further off, lower and duller.
Needs what make_whispers.py needs. Usage: make_opening.py <folder with the models> <output folder, public/sounds>"""
import re, base64, json, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve, resample
from kokoro_onnx import Kokoro
from make_whispers import FS, hall, trim

LINES = ['Do not kneel to the Forsaken.', 'Solve the puzzles, and save Newent from eternal darkness.', 'Seek the Beast.', 'He can help.']
VOICE, SPEED, WHISPERER, UNDER = 'bm_george', .8, 'af_nicole', .3   # the whisperer's loudness beside the voice
LOWER = 1.09        # how much deeper (and slower) than the voice was recorded
LEAD, GAP, TAIL = .7, 1.05, 4.5   # seconds before the first word, between sentences, and after the last
BEFORE, AFTER = .26, .45          # loudness of the echo that swells up before the words, and of the one that follows
REPEATS = [(.46, .3, 1500, -.7), (.92, .19, 1000, .7), (1.38, .11, 700, -.4)]   # seconds late, loudness, dullness (Hz), side


def level(x): return x / np.sqrt((x ** 2).mean())
def cut(x, f, kind): return sosfiltfilt(butter(2, f, kind, fs=FS, output='sos'), x)


def aloud(k, text, lang):
    """Sounds in place of letters for a line with "fair" or "Fayre" in it, which the voice would draw out into two syllables: one steady vowel, as in "fare". (words, whether they are sounds)"""
    if not re.search(r'fayre|fair', text, re.I): return text, False
    return re.sub('f([ˈˌ]?)(eɪə|eɪɚ|eə)', r'f\1ɛː', k.tokenizer.phonemize(text, lang)), True


def speak(k, text, voice, speed, phonemes=False):
    lang = 'en-gb' if voice[0] == 'b' else 'en-us'
    if not phonemes: text, phonemes = aloud(k, text, lang)
    x, fs = k.create(text, voice=voice, speed=speed, lang=lang, is_phonemes=phonemes); assert fs == FS
    return level(trim(x.astype(float)))


if __name__ == '__main__':
    models, out = sys.argv[1:3]; k = Kokoro(f'{models}/kokoro-v1.0.onnx', f'{models}/voices-v1.0.bin'); rng = np.random.default_rng(11)
    said = []; at = LEAD; lines = []
    for text in LINES:
        x = speak(k, text, VOICE, SPEED * LOWER); x = resample(x, int(len(x) * LOWER)); w = speak(k, text, WHISPERER, SPEED); w = resample(w, len(x))   # breath and voice end together
        x = x + UNDER * level(cut(w, 900, 'highpass')); said.append((int(at * FS), x)); lines.append([round(at, 2), text]); at += len(x) / FS + GAP
    end = at - GAP; dry = np.zeros(int((end + TAIL) * FS))
    for i, x in said: dry[i:i + len(x)] += x
    both = []
    for side in (-1, 1):   # each ear gets its own room, which is what makes it wide
        wet = cut(fftconvolve(dry, hall(rng, 5))[:len(dry)], 180, 'highpass'); early = cut(fftconvolve(dry[::-1], hall(rng, 2.4))[:len(dry)][::-1], 180, 'highpass')
        talk = np.sqrt(np.mean(np.concatenate([wet[i:i + len(x)] for i, x in said]) ** 2)); talk2 = np.sqrt(np.mean(np.concatenate([early[i:i + len(x)] for i, x in said]) ** 2)); y = dry + AFTER * wet / talk + BEFORE * early / talk2
        for late, loud, dull, where in REPEATS: n = int(late * FS); y[n:] += loud * np.sqrt(1 + side * where) * cut(dry, dull, 'lowpass')[:-n]
        both.append(y)
    y = np.array(both).T; n = int(.25 * FS); y[:n] *= np.linspace(0, 1, n)[:, None] ** 2; n = int(2.5 * FS); y[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
    y = y / np.sqrt((y[int(LEAD * FS):int(end * FS)] ** 2).mean()) * .16; y = np.tanh(1.2 * y) / 1.2
    wav = f'{out}/tmp-opening.wav'; mp3 = wav[:-3] + 'mp3'; sf.write(wav, y, FS, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-b:a', '80k', mp3], check=True)
    json.dump(dict(lines=lines, end=round(end, 2), data=base64.b64encode(open(mp3, 'rb').read()).decode()), open(f'{out}/opening.json', 'w')); subprocess.run(['rm', wav, mp3]); print(lines, 'ends', round(end, 2), 'of', round(len(y) / FS, 2))
