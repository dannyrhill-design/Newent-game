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
    'twist': ('The Forsaken, has changed the rules!', *A), 'golden': ("Nobody's in front! Next hit wins!", *A),
    'welcome': ('Hey, gang! Please welcome! Dee-Jay, Tee, Rex!', 'af_nova', .98, .97),
}

# the Forsaken on his throne laughs anew, with the throat of the laugh Danny chose (films/src/laugh.py): how hard, and which of the chances it is
LAUGHS = {'forsaken-laugh-1': (.5, 8), 'forsaken-laugh-2': (.72, 1), 'forsaken-laugh-3': (.97, 6)}

# and when nobody has won after five rounds he has had enough: [(words, pace)], and how high he raises his voice (Danny, 2 January 2027)
LORD = {'forsaken-enough': ('Enough!', .80, 104), 'forsaken-bored': ("I'm bored!", .74, 98), 'forsaken-sudden': ('Sudden, death!', .72, 92), 'forsaken-trex': ('Tee Rex. You know what to do.', .86, 82)}


def hall(y, fs, rng, much=.3, long=.9):
    """The walls answer."""
    from scipy.signal import butter, fftconvolve, sosfilt
    m = int(long * fs); q = np.arange(m) / fs; h = sosfilt(butter(1, 2200, fs=fs, output='sos'), rng.normal(0, 1, m)) * np.exp(-q * 5.5) * np.clip(q / .02, 0, 1); dry = np.r_[y, np.zeros(m)]; wet = fftconvolve(y, h); wet = np.r_[wet, np.zeros(len(dry))][:len(dry)]; z = dry + much * dry.std() / wet.std() * wet; n = int(.2 * fs); z[-n:] *= np.linspace(1, 0, n); return z


def lord(models, words, pace, pitch):
    """He speaks, with the throat he laughs with (catacombs-sound/lord.py), and louder than he ever does there."""
    sys.path.insert(0, f'{HERE}/../../catacombs-sound'); import lord as his, voices
    him = his.Lord(f'{HERE}/../../catacombs-sound/forsaken-laugh-source.wav'); y = him.say(voices.Mouth(models), [(words, pace, 0)], np.random.default_rng(5), pitch=pitch); z = hall(y, his.RATE, np.random.default_rng(3)); return np.tanh(1.9 * z / np.abs(z).max()) / 1.05, his.RATE


def crowd(k, long=6.5, people=150):
    """A hall full of people, all at once: everybody the speech model has, shouting, whistling and clapping, near and far. Nobody's recording."""
    from scipy.signal import butter, resample_poly, sosfilt
    fs = 48000; rng = np.random.default_rng(11); out = np.zeros((int(long * fs) + fs, 2)); cries = ['Yeah!', 'Yeaaah!', 'Woooo!', 'Wooohoo!', 'Aaaah!', 'Heyyy!', 'Raaah!', 'Yes!']; ones = []
    for v in ['am_adam', 'am_echo', 'am_eric', 'am_fenrir', 'am_liam', 'am_michael', 'am_onyx', 'am_puck', 'af_bella', 'af_nova', 'af_sarah', 'af_sky', 'bf_emma', 'bm_george', 'bm_lewis', 'bf_alice']:
        for c in rng.choice(cries, 3, replace=False): x, r = k.create(str(c), voice=v, speed=float(rng.uniform(.55, .8)), lang='en-us'); ones.append(resample_poly(trim(x.astype(float)), fs, r))
    def put(x, at, gain, side): a = int(at * fs); x = x[:max(0, len(out) - a)]; out[a:a + len(x)] += x[:, None] * gain * np.array([1 - side, 1 + side])
    for _ in range(people):
        x = ones[rng.integers(len(ones))]; x = resample(x, int(len(x) * rng.uniform(.62, 1.25))); far = rng.uniform(0, 1); x = sosfilt(butter(1, 7000 - 5400 * far, fs=fs, output='sos'), x); x = np.tanh(3 * x / (np.abs(x).max() + 1e-6)); put(x, abs(rng.normal(0, .25)) if rng.random() < .55 else rng.uniform(.3, long - 1.4), .05 + .16 * (1 - far) ** 2, rng.uniform(-.8, .8))
    for _ in range(9):   # whistles
        n = int(rng.uniform(.35, .8) * fs); q = np.linspace(0, 1, n); f = rng.uniform(1900, 2700) * (1 + .28 * np.sin(np.pi * q) * rng.choice([-1, 1])); put(np.sin(2 * np.pi * np.cumsum(f) / fs) * np.sin(np.pi * q) ** .5, rng.uniform(.2, long - 1.5), .035, rng.uniform(-.8, .8))
    for _ in range(1500):   # hands
        n = int(.02 * fs); put(sosfilt(butter(2, [700, 3800], 'bandpass', fs=fs, output='sos'), rng.normal(0, 1, n) * np.exp(-np.linspace(0, 7, n))), rng.uniform(0, long - .2), .10 * rng.uniform(.3, 1), rng.uniform(-.9, .9))
    for i in (0, 1): n = len(out); z = sosfilt(butter(2, [280, 1900], 'bandpass', fs=fs, output='sos'), rng.normal(0, 1, n)); out[:, i] += .5 * out.std() * z / z.std()   # and all those too far off to tell apart
    out = np.stack([hall(out[:, i], fs, np.random.default_rng(20 + i), .55, 1.1)[:len(out)] for i in (0, 1)], 1); q = np.arange(len(out)) / fs; out *= np.interp(q, [0, .05, 2.4, long, long + .95], [.3, 1, .9, .28, 0])[:, None]; return np.tanh(1.7 * out / np.percentile(np.abs(out), 99.7)) / 1.05, fs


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
            for name in [*LORD, 'crowd']:
                if sys.argv[2:] and name not in sys.argv[2:]: continue
                z, fs = crowd(k) if name == 'crowd' else lord(sys.argv[1], *LORD[name]); print(name, round(len(z) / fs, 2))
                with tempfile.NamedTemporaryFile(suffix='.wav') as w: sf.write(w.name, z, fs); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-b:a', '112k' if name == 'crowd' else '80k', f'{out}/{name}.mp3'], check=True)
                long[name] = round(len(z) / fs, 2)
        json.dump(long, open(index, 'w'), indent=0)
