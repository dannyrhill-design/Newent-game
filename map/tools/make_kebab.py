"""Makes what is said in the Kebab House and in the Food Fight: public/sounds/kebab/<id>.mp3 and public/foodfight/voices/<id>.mp3,
each with the lengths of its lines in voices.json beside them.

Kokoro-82M (Apache 2.0) speaks. The man behind the counter has lived here for years and has a little Turkish in his English:
his w leans to v, his th to t and d, and his r is a tap, and no more than that. Needs what make_whispers.py needs.
Usage: make_kebab.py <folder with the models> [only these ids]"""
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import resample
from kokoro_onnx import Kokoro
from make_whispers import FS, trim
from tell import told
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
HIM = 'am_michael'
# id: (words, voice, speed, how much deeper the voice is made: 1 leaves it alone)
SHOP = {
    'nom': ('Nom, nom, nom.', 'am_puck', .72, 1.04), 'nom-2': ('Nom nom nom nom. Mmmm.', 'bf_emma', .8, .97), 'hello': ("Ah, come in, come in. We're almost closing. So, what you would like?", HIM, .95, 1.03), 'good': ('Very good choice, my friend. There you go. Enjoy!', HIM, .95, 1.03), 'salad': ('Salad?', HIM, .9, 1.03),
    'yes': ('Salad, of course. There you go. Is good for the heart.', HIM, .95, 1.03), 'no': ("Ahhh! A contender! We've been expecting you.", HIM, .82, 1.06), 'bye': ("Sorry, my friend, we're closed now. Good night, eh?", HIM, .95, 1.03), 'go': ("Go on, go on. They're hungry.", HIM, .8, 1.06),
    'wall': ("Look to your right, my friend. No, no, the wall. It's been waiting for you.", HIM, .84, 1.06),
}
H, L, E, B, A = ('am_fenrir', 1.0, 1.12), ('am_puck', 1.12, .84), ('af_bella', 1.0, 1.0), ('bm_lewis', .95, 1.42), ('am_onyx', 1.0, 1.04)
FIGHT = {
    'horse-taunt': ('Bad Horse is in front, by a nose!', *H), 'horse-win': ('Bad Horse! Bad Horse! Bad Horse!', *H),
    'lips-taunt': ("Read my lips. You're losing!", *L), 'lips-win': ('Small man, big win! Mwah!', *L),
    'event-taunt': ("Oh, do try to keep up, darlings! I'm The Event!", *E), 'event-win': ("Good night, Newent! You've been wonderful!", *E),
    'blob-taunt': ('Blobber hungry. Blobber winning.', *B), 'blob-win': ('Blobber champion! Blobber full.', *B),
    'round-1': ('Round one!', *A), 'round-2': ('Round two!', *A), 'round-3': ('Round three!', *A), 'round-4': ('Round four!', *A), 'round-5': ('Round five!', *A), 'fight': ('Food fight!', 'am_onyx', .86, 1.04), 'time': ('Time! Put the food down!', *A), 'you-lead': ("The contender's winning!", *A), 'you-win': ('The contender wins the Food Fight!', *A), 'draw': ('A draw! Nobody gets that one.', *A),
    'twist': ('The Forsaken, has changed the rules!', *A), 'sudden': ('Sudden death! The winner takes everything!', 'am_onyx', .9, 1.06), 'golden': ("Nobody's in front! Next hit wins!", *A),
    'welcome': ('Hey, gang! Please welcome! Dee-Jay, Tee, Rex!', 'af_nova', .98, .97),
}

# the Forsaken on his throne laughs anew, with the throat of the laugh Danny chose (films/src/laugh.py): how hard, and which of the chances it is
LAUGHS = {'forsaken-laugh-1': (.5, 8), 'forsaken-laugh-2': (.72, 1), 'forsaken-laugh-3': (.97, 6)}


def laugh(force, seed):
    """One breath of his laughter, in the hall. 48 kHz."""
    import pyworld as pw
    sys.path.insert(0, f'{HERE}/../../films/src'); import laugh as his
    T, rng = his.Throat(f'{HERE}/../../catacombs-sound/forsaken-laugh-source.wav'), np.random.default_rng(seed); f, s, a = his.phrase(T, force, rng); y = pw.synthesize(f.astype(float), np.exp(np.ascontiguousarray(s)), np.clip(np.ascontiguousarray(a), 0, 1).astype(float), his.FS, his.STEP * 1000)
    y = his.sosfilt(his.butter(2, 50, 'highpass', fs=his.FS, output='sos'), y); m = int(.9 * his.FS); q = np.arange(m) / his.FS; hall = his.sosfilt(his.butter(1, 2200, fs=his.FS, output='sos'), rng.normal(0, 1, m)) * np.exp(-q * 5.5) * np.clip(q / .02, 0, 1); hall[0] = 0
    dry = np.r_[y, np.zeros(m)]; wet = his.fftconvolve(y, hall)[:len(dry)]; z = dry + .32 * dry.std() / wet.std() * wet[:len(dry)] if len(wet) == len(dry) else dry + .32 * np.r_[wet, np.zeros(len(dry) - len(wet))] * dry.std() / wet.std(); z[-int(.2 * his.FS):] *= np.linspace(1, 0, int(.2 * his.FS)); return np.tanh(1.3 * z / np.abs(z).max()) / 1.05, his.FS


def booming(x):
    """The MC: through the hall's own loudspeakers, doubled, with the walls answering."""
    n = len(x) + int(1.1 * FS); y = np.zeros(n); y[:len(x)] = x; wide = resample(x, int(len(x) * 1.012)); y[int(.011 * FS):int(.011 * FS) + len(wide)] += .55 * wide
    low = np.fft.rfft(y); f = np.fft.rfftfreq(n, 1 / FS); low *= 1 + 1.3 * np.exp(-((f - 190) / 110) ** 2) + .8 * np.exp(-((f - 3200) / 1500) ** 2); y = np.fft.irfft(low, n); dry = y.copy()
    for at, k in ((.083, .3), (.131, .24), (.197, .2), (.29, .16), (.41, .11), (.56, .07), (.74, .04)): d = int(at * FS); y[d:] += k * dry[:-d]
    return y


def accent(p):
    for a, b in (('θ', 't'), ('ð', 'd'), ('ɹ', 'ɾ'), ('ɚ', 'ɛɾ')): p = p.replace(a, b)
    return ' '.join('v' + w[1:] if w.startswith('w') else w for w in p.split(' ')).replace('wˈ', 'vˈ')


if __name__ == '__main__':
    k = Kokoro(f'{sys.argv[1]}/kokoro-v1.0.onnx', f'{sys.argv[1]}/voices-v1.0.bin')
    for folder, lines in (('sounds/kebab', SHOP), ('foodfight/voices', FIGHT)):
        out = f'{HERE}/{folder}'; os.makedirs(out, exist_ok=True); index = f'{out}/voices.json'; long = json.load(open(index)) if os.path.exists(index) else {}
        for name, (words, voice, speed, deep) in lines.items():
            if sys.argv[2:] and name not in sys.argv[2:]: continue
            lang = 'en-gb' if voice[0] == 'b' else 'en-us'
            def say(text, fast):
                said = k.tokenizer.phonemize(text, lang); said = accent(said) if voice == HIM else said; x, fs = k.create(said, voice=voice, speed=speed * deep * fast, lang=lang, is_phonemes=True); assert fs == FS; return trim(x.astype(float))
            x = say(words, 1) if name == 'welcome' else told(say, words, FS, .8 if folder.startswith('foodfight') else 1)[0]   # the MC in one breath: the pictures are cut to her (welcome.js)
            x = resample(x, int(len(x) * deep)); x = booming(x) if name == 'welcome' else x; x = np.tanh(1.5 * x / np.sqrt((x ** 2).mean()) * .15) / 1.3
            with tempfile.NamedTemporaryFile(suffix='.wav') as w: sf.write(w.name, x, FS); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-b:a', '56k', f'{out}/{name}.mp3'], check=True)
            long[name] = round(len(x) / FS, 2)
        if folder.startswith('foodfight'):
            for name, (force, seed) in LAUGHS.items():
                if sys.argv[2:] and name not in sys.argv[2:]: continue
                z, fs = laugh(force, seed); print(name, round(len(z) / fs, 2))
                with tempfile.NamedTemporaryFile(suffix='.wav') as w: sf.write(w.name, z, fs); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-b:a', '80k', f'{out}/{name}.mp3'], check=True)
                long[name] = round(len(z) / fs, 2)
        json.dump(long, open(index, 'w'), indent=0)
