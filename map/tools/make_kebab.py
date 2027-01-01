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
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'catacombs-sound'))
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
HIM = 'am_michael'
# id: (words, voice, speed, how much deeper the voice is made: 1 leaves it alone)
SHOP = {
    'nom': ('Nom, nom, nom.', 'am_puck', .72, 1.04), 'nom-2': ('Nom nom nom nom. Mmmm.', 'bf_emma', .8, .97), 'hello': ("We're almost closing. What you would like?", HIM, .95, 1.03), 'good': ('Very good choice, my friend. Here you are. Enjoy.', HIM, .95, 1.03), 'salad': ('Salad?', HIM, .9, 1.03),
    'yes': ('Salad, of course. Here you are. Good for the heart.', HIM, .95, 1.03), 'no': ('Ahhh! A contender! We have been expecting you.', HIM, .82, 1.06), 'bye': ('We are closed now, my friend. Good night.', HIM, .95, 1.03), 'go': ('Go on. They are hungry.', HIM, .8, 1.06),
    'wall': ('Look to your right, my friend. To the wall. It has been waiting for you.', HIM, .84, 1.06),
}
H, L, E, B, A = ('am_fenrir', 1.0, 1.12), ('am_puck', 1.12, .84), ('af_bella', 1.0, 1.0), ('bm_lewis', .95, 1.42), ('am_onyx', 1.0, 1.04)
FIGHT = {
    'horse-hit-1': ('Hay! Watch the mane!', *H), 'horse-hit-2': ('That was completely uncalled foal!', *H), 'horse-hit-3': ('Neigh! Neigh, I say!', *H), 'horse-hit-4': ('Why the long face? Because there is cake in it!', *H), 'horse-taunt': ('Bad Horse is in front, by a nose!', *H), 'horse-win': ('Bad Horse! Bad Horse! Bad Horse!', *H),
    'lips-hit-1': ('Right in the kisser!', *L), 'lips-hit-2': ('Mmm! Needs salt!', *L), 'lips-hit-3': ('Oh, my beautiful lips!', *L), 'lips-hit-4': ('Mwah! Is that chicken?', *L), 'lips-taunt': ('Read my lips. You are losing!', *L), 'lips-win': ('Small man, big win! Mwah!', *L),
    'event-hit-1': ('Darling! This is couture!', *E), 'event-hit-2': ('Not the sequins!', *E), 'event-hit-3': ('Oh, you did not just do that!', *E), 'event-hit-4': ('The show must go on!', *E), 'event-taunt': ('Try to keep up, darlings. I am The Event!', *E), 'event-win': ('Good night, Newent! You have been wonderful!', *E),
    'blob-hit-1': ('Blub! That tickled.', *B), 'blob-hit-2': ('Mind the boots!', *B), 'blob-hit-3': ('Oooh. Second helpings.', *B), 'blob-hit-4': ('Blorp!', *B), 'blob-taunt': ('Blobber hungry. Blobber winning.', *B), 'blob-win': ('Blobber champion! Blobber full.', *B),
    'round-1': ('Round one!', *A), 'round-2': ('Round two!', *A), 'round-3': ('Round three!', *A), 'round-4': ('Round four!', *A), 'round-5': ('Round five!', *A), 'round-last': ('Another round!', *A), 'fight': ('Food fight!', 'am_onyx', .86, 1.04), 'time': ('Time! Put the food down!', *A), 'you-lead': ('The contender is winning!', *A), 'you-win': ('The contender wins the Food Fight!', *A), 'draw': ('A draw! Nobody gets that one.', *A),
    'welcome': ('Hey, gang! Please welcome! Dee-Jay, Tee, Rex!', 'af_nova', .98, .97),
}

# the Forsaken on his throne: the films' laugh (catacombs-sound/voices.py), quicker and higher, for a cartoon. Strokes, pitch, speed, words
LAUGHS = {'forsaken-laugh-1': (6, 104, 1.35, 'Ha ha ha ha ha ha!'), 'forsaken-laugh-2': (7, 122, 1.5, 'Hoo hoo hoo hoo hoo hoo hoo!'), 'forsaken-laugh-3': (15, 112, 1.4, 'Mwah ha ha ha ha ha ha ha ha ha ha ha!')}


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
            lang = 'en-gb' if voice[0] == 'b' else 'en-us'; said = k.tokenizer.phonemize(words, lang)
            if voice == HIM: said = accent(said); print(name, said)
            x, fs = k.create(said, voice=voice, speed=speed * deep, lang=lang, is_phonemes=True); assert fs == FS; x = trim(x.astype(float)); x = resample(x, int(len(x) * deep)); x = booming(x) if name == 'welcome' else x; x = np.tanh(1.5 * x / np.sqrt((x ** 2).mean()) * .15) / 1.3
            with tempfile.NamedTemporaryFile(suffix='.wav') as w: sf.write(w.name, x, FS); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-b:a', '56k', f'{out}/{name}.mp3'], check=True)
            long[name] = round(len(x) / FS, 2)
        if folder.startswith('foodfight'):
            for i, (name, (beats, pitch, speed, words)) in enumerate(LAUGHS.items()):
                if sys.argv[2:] and name not in sys.argv[2:]: continue
                from voices import LORD, laugh; y = laugh(np.random.default_rng(31 + i), beats, pitch, speed); style = sum(k.get_voice_style(v) * w for v, w in LORD.items()).astype(np.float32); x, _ = k.create(words, voice=style, speed=1.15, lang='en-gb'); x = trim(x.astype(float)); x = resample(x, len(y)) if .7 < len(y) / len(x) < 1.4 else resample(x, int(len(x) * 1.15))
                n = max(len(x), len(y)); z = np.zeros(n); z[:len(y)] += .55 * y / y.std(); z[:len(x)] += x / x.std(); z = np.tanh(z * .3) / 1.3; print(name, len(x) / FS, len(y) / FS)
                with tempfile.NamedTemporaryFile(suffix='.wav') as w: sf.write(w.name, z, FS); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-b:a', '56k', f'{out}/{name}.mp3'], check=True)
                long[name] = round(n / FS, 2)
        json.dump(long, open(index, 'w'), indent=0)
