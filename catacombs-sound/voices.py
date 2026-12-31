"""The voices of the catacombs: the grave, the lift assistant, the souls' clues and murmurs, and for the films the announcer, the closing story, the roar and the laugh.

Kokoro-82M (Apache 2.0) speaks. Each voice is then given its character; the echo of the rooms is added by the game and by the films.
The roar, and the weight under the laugh, are made from nothing: a rough, slow buzz sent through the shape of an enormous throat.
To change words, change them here and run it again. Needs what map/tools/make_howto.py needs.
Usage: voices.py <folder with the models> game|town|films <folder to write to>
`town` adds only the two lines heard above ground: at the grave, and when your life runs out."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, resample, sosfilt, sosfiltfilt
from kokoro_onnx import Kokoro
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'map', 'tools'))
from make_howto import EARLY, FS, starts, timed

# Danny's words, 26 December 2026, with only the spelling put right
GRAVE = 'The Forsaken has cursed Newent. He is still hidden, deep in the catacombs, working his vile magic. He is looking for weak souls from above to help him. Resist!'
LIFT = 'By going to Newent Below you enter the service of The Forsaken, all hail his name. You will not be able to return to Newent Above, and your goal will be to complete the corruption of the town, and return Him to his right place on the throne!'
READY = 'You are almost ready. Find the resting place. The owls are not what they seem.'   # Danny's, 31 December 2026: the lift assistant, through a door that is not all there yet
FAILED = 'You have failed. The Forsaken is dead.'
RETURNED = 'The Forsaken has returned. The destruction of Newent is complete, as was prophesied.'
# written by the thread that makes the films
STORY = ['True! Newent had been warned.', 'Before the hills were, before the stars had names, He lay beneath the red clay, and dreamed.', 'In the deep winter of sixteen seventy-four, upon a Sabbath night, He turned in His sleep; and the snow broke the back of the church, and the vicar, one Jonas Thackwell, gave thanks that the pews stood empty.', 'Fool!', 'They were not empty.',
         'Above, they sold their onions, and dug their coal; and below, He listened, and He learned their names.', 'What is a town, to a thing that has outlived suns?', 'The glass is dark; the bells are dumb;', 'and over Newent, and over all the worlds to come, there is silence, and ash, and nothing more.']
STORY_RESTS = [.9, .6, .5, .7, .55, .9, .8, .4, 0]   # seconds of silence after each
# The main game's narrator is bm_george, so nobody down here is: they speak for the other side.
LORD, NARRATOR = {'bm_daniel': .6, 'am_onyx': .4}, {'bm_fable': .5, 'bm_daniel': .5}   # not the wizard of How to play either
# rooms lie differently in every game, so a clue says what a room is like and never which way it is
CLUES = dict(
    banquet=('Fifty sit down to supper, and not one of them eats. He points along the table. One glass there was never filled with wine.', 'I laid the places. Gold plates, gold chairs, fifty glasses. Forty-nine are for drinking.'),
    skulls=('Find the church that was built out of its own congregation. They are all bone white, but for one, who is blushing.', 'The walls have eyes, where I lie. Hollow ones. Kneel, and look for the skull that still has some colour in its cheeks.'),
    goya=('There is a room where the walls were painted black by a man who could not sleep. One picture has bled more than the rest. Look behind it.', 'Do not look long at the black paintings. He dreamed them. The reddest of them is a door.'),
    palms=('It is warm, under the glass, among the palms. The flowers there have teeth. All of them are hungry, but one. Its mouth is shut.', 'I went in to smell the flowers. Mind the ones that bite. Open the one that is closed.'),
    library=('In the library, the whole world stands upon one leg. Open it. The master kept his drink inside. Break every bottle.', 'He read by the fire, and he drank from the globe. The world is hollow, you know. I have seen inside. Kneel, and look.'),
    sandpit=('The children build such lovely things out of sand. Kick them down. Kick them all down. One is not empty.', 'I can hear playing. There is no one there, only the sand, and what is buried in the castles.'),
    pool=('He stands in the water, with his arms held out, and it pours from his hands, for ever. Look where it falls.', 'I drowned there. A great, quiet pool, with him in the middle of it. What you want is under the falling water.'))
MURMURS = (('Mmm. Ohh.', 'af_nicole'), ('Ahh. Hmm.', 'bm_daniel'), ('Ohh, ohh.', 'bf_emma'), ('Shh. Haa.', 'af_nicole'))
SOULS = (('bf_emma', 'bm_fable'), ('bf_isabella', 'bm_lewis'), ('af_nicole', 'bm_fable'), ('bf_lily', 'bm_daniel'), ('bf_alice', 'bm_lewis'), ('bf_lily', 'af_nicole'), ('bf_isabella', 'bm_fable'))


def cut(x, f, kind): return sosfiltfilt(butter(2, f, kind, fs=FS, output='sos'), x)
def even(x, to=.12): return x / np.sqrt((x[np.abs(x) > .05 * np.abs(x).max()] ** 2).mean()) * to
def soft(x): return np.tanh(1.2 * x) / 1.2


def finish(x):
    x = soft(even(cut(x, 70, 'highpass'))); n = int(.03 * FS); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x


class Mouth:
    def __init__(self, folder): self.k = Kokoro(timed(folder), f'{folder}/voices-v1.0.bin')

    def say(self, text, voice, speed=.9, lower=1., sentence=.4, clause=.1, words=False):
        """voice: a name, or several with their shares. lower: how much deeper, and slower, than it was spoken."""
        style = self.k.get_voice_style(voice) if isinstance(voice, str) else sum(self.k.get_voice_style(v) * w for v, w in voice.items()).astype(np.float32)
        x, fs, spoken = self.k.create_timed(text, voice=style, speed=speed * lower, lang='en-gb', sentence_pause=sentence / lower, clause_pause=clause / lower); assert fs == FS
        x = resample(x.astype(float), int(len(x) * lower)); at = [[round(max(0, t * lower - EARLY), 2), w] for t, w in zip(starts(self.k, text, spoken), text.split())] if words else None; return x, at


def shiver(x, rng, deep=.006, fast=5.3, quaver=.12):
    """The unsteadiness of someone very old, or long dead."""
    t = np.arange(len(x)) / FS; slow = np.interp(t, np.arange(0, t[-1] + 1, .4), np.random.default_rng(rng.integers(1 << 30)).normal(0, 1, int((t[-1] + 1) / .4) + 2)[:len(np.arange(0, t[-1] + 1, .4))]); p = 2 * np.pi * fast * t + slow
    return np.interp(t + deep / (2 * np.pi * fast) * np.sin(p), t, x) * (1 - quaver * (.5 + .5 * np.sin(p * .5)))


def ghost(x, rng, breath=.35, before=.3):
    """A voice with little body left: its breath louder than its throat, and a sigh of itself just before it."""
    e = np.sqrt(np.convolve(x ** 2, np.hanning(480) / 240, 'same')); air = cut(rng.normal(0, 1, len(x)), [1500, 7000], 'bandpass'); air = air / air.std() * e; n = int(.5 * FS)
    tail = rng.normal(0, 1, n) * np.exp(-np.arange(n) / (.13 * FS)); sigh = cut(fftconvolve(x[::-1], tail)[:len(x)][::-1], 500, 'highpass'); sigh *= before * x.std() / sigh.std(); return shiver(x, rng) + breath * air + sigh


# ---- The throat of the Forsaken

def throat(f0, open_, rough, rng):
    """f0: pitch, sample by sample; open_: how hard he is breathing out, 0 to 1; rough: how far the buzz tears."""
    n = len(f0); t = np.arange(n) / FS; out = np.zeros(n)
    def drift(rate, size): k = int(t[-1] * rate) + 3; return np.interp(t * rate, np.arange(k), rng.normal(0, size, k))
    for detune, loud in ((1, 1), (.503, .8), (1.012, .7), (.745, .35)):
        p = np.cumsum(f0 * detune * (1 + rough * drift(38, .03) + drift(5, .015))) / FS; saw = 2 * (p % 1) - 1; out += loud * (np.maximum(0, saw) ** 3 * 2 - .5 + .3 * saw)
    out *= 1 + rough * .8 * np.clip(drift(31, .6) + .5 * np.sin(2 * np.pi * np.cumsum(27 + drift(3, 4)) / FS), -1, 1); out += rng.normal(0, .2, n) * (.4 + .6 * rough); y = np.zeros(n)
    for f, width, loud in ((330, 160, 1), (640, 200, 1.3), (1080, 260, 1.1), (1900, 500, .6), (3000, 900, .3)):   # an "ah", in a throat half as long again as a man's
        y += loud * sosfilt(butter(1, [f - width / 2, f + width / 2], 'bandpass', fs=FS, output='sos'), out)
    y = np.tanh(2.2 * y / y.std() * .5) * open_; return y + .5 * cut(y, 110, 'lowpass')


def roar(mouth, rng):
    """Five seconds: he fills his chest, and lets it go."""
    n = int(5.4 * FS); t = np.arange(n) / FS; f0 = np.interp(t, [0, .5, 1.1, 2.6, 4.2, 5.4], [50, 80, 138, 126, 84, 42]); o = np.interp(t, [0, .25, .6, .9, 2.8, 4.2, 5.3, 5.4], [0, .22, .55, 1, .95, .55, .04, 0]); y = throat(f0, o, np.interp(t, [0, 1, 3, 5.4], [.6, 1, 1, .8]), rng)
    x, _ = mouth.say('Raaaaah!', LORD, .5, 1.5); x = resample(x, int(len(x) * 1.25)); x = np.tanh(3 * x / np.abs(x).max()) * .5; i = int(.45 * FS); m = min(len(x), n - i); y[i:i + m] += .45 * y.std() / x.std() * x[:m]; return soft(even(y, .2))


def laugh(rng, beats, pitch, speed):
    """One laugh: `beats` strokes of "ha", quickening and climbing, then running out of breath."""
    pieces = []
    for i in range(beats):
        u = i / max(1, beats - 1); long = (.36 - .12 * np.sin(np.pi * min(1, u * 1.3))) / speed * rng.uniform(.92, 1.1) * (1.9 if i == beats - 1 else 1); n = int(long * FS); t = np.linspace(0, 1, n); top = pitch * (1 + .45 * np.sin(np.pi * u ** .8)) * rng.uniform(.95, 1.06)
        voice = throat(top * (1.12 - .3 * t), np.interp(t, [0, .16, .26, .5, .85, 1], [0, .06, 1, .75, .1, 0]), .45, rng); h = cut(rng.normal(0, 1, n), [500, 3500], 'bandpass') * np.interp(t, [0, .1, .24, .4, 1], [0, .5, .35, .04, .0]); pieces.append(voice + .6 * h * np.abs(voice).max())
    return np.concatenate(pieces)


def laughs(mouth, rng):
    out = []
    for beats, pitch, speed, words in ((6, 60, .75, 'Ha! Ha! Ha! Ha! Ha! Ha!'), (14, 76, 1.05, 'Ha ha ha ha ha ha ha ha ha ha!'), (26, 92, 1.25, 'Ah ha ha ha ha ha ha ha ha ha ha ha ha ha ha ha ha ha ha ha ha ha ha!')):
        y = laugh(rng, beats, pitch, speed); x, _ = mouth.say(words, LORD, .85, 1.42); x = resample(x, int(len(y) * .97)) if .75 < len(y) / len(x) < 1.35 else x; x = np.tanh(2.5 * x / np.abs(x).max()); n = max(len(x), len(y)); z = np.zeros(n); z[:len(y)] += y / y.std(); z[:len(x)] += .5 * x / x.std(); out.append(soft(even(z, .17)))
    return out


def announcer(mouth, text):
    """Not a man any more: a deep voice, with a deeper one inside it."""
    x, _ = mouth.say(text, LORD, .78, 1.24, .75, .25); t = np.arange(len(x)) / FS; under = cut(x * (.5 + .5 * np.sign(np.sin(2 * np.pi * 34 * t))), 500, 'lowpass'); return finish(x + .4 * under)


def save(path, x, rate): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(FS), '-ac', '1', '-i', '-', '-b:a', rate, path], input=x.astype('<f4').tobytes(), check=True)


def for_game(mouth, game, rng):
    told = {}; os.makedirs(game, exist_ok=True)   # run `town` after this one: it adds to the same list
    def keep(name, x, text='', words=None): save(f'{game}/{name}.mp3', x, '64k'); told[name] = dict(text=text, length=round(len(x) / FS, 2)); told[name].update(dict(words=words) if words else {})
    x, w = mouth.say(GRAVE, {'bm_lewis': .5, 'bm_daniel': .5}, .8, 1.08, .65, .2, True); whisper, _ = mouth.say(GRAVE, 'af_nicole', .8, 1, .65, .2); whisper = resample(whisper, len(x)); keep('grave', finish(ghost(x + .3 * x.std() / whisper.std() * cut(whisper, 900, 'highpass'), rng, .12, .35)), GRAVE, w)
    x, w = mouth.say(LIFT, {'bf_emma': .6, 'bf_isabella': .4}, .86, 1.03, .5, .14, True); keep('lift', finish(x), LIFT, w)
    for (name, lines), voices in zip(CLUES.items(), SOULS):
        for i, (text, voice) in enumerate(zip(lines, voices)): x, w = mouth.say(text, voice, .8, 1.06 if voice[1] == 'm' else 1.02, .55, .14, True); keep(f'soul-{name}-{i + 1}', finish(ghost(x, rng, .22 if voice != 'af_nicole' else .05)), text, w)
    for i, (text, voice) in enumerate(MURMURS): x, _ = mouth.say(text, voice, .6, 1.1, .1); x = np.r_[x[::-1], np.zeros(2400)] if i % 2 else x; keep(f'soul-idle-{i + 1}', finish(ghost(x[:int(3.8 * FS)], rng, .5, .5)) * .8)
    json.dump(told, open(f'{game}/voices.json', 'w'), indent=0); print(round(sum(v['length'] for v in told.values())), 'seconds for the game')


def boom(mouth, text, speed, lower, rng, stress=1.):
    """Said by something the size of a hill, under the ground: three depths of one voice, a blow of the earth beneath it, and a long dark echo."""
    x, _ = mouth.say(text, LORD, speed, lower, .9, .3); loud = np.flatnonzero(np.abs(x) > .02 * np.abs(x).max()); x = np.r_[x[max(0, loud[0] - 300):loud[-1] + 1500], np.zeros(int(.2 * FS))]; n = len(x)
    under = resample(mouth.say(text, LORD, speed, lower * 1.3, .9, .3)[0], n); t = np.arange(n) / FS; growl = cut(x * (.5 + .5 * np.sign(np.sin(2 * np.pi * 31 * t))), 420, 'lowpass')
    y = x / x.std() + .7 * under / under.std() + .5 * growl / growl.std(); y = np.tanh(.55 * y); m = int(3.2 * FS); hall = cut(rng.normal(0, 1, m) * np.exp(-np.arange(m) / (.62 * FS)), 1800, 'lowpass'); hall[:int(.03 * FS)] = 0
    y = np.r_[y, np.zeros(m)]; wet = fftconvolve(y, hall)[:len(y)]; k = np.arange(len(y)) / FS; blow = np.sin(2 * np.pi * (34 * k + 9 * np.exp(-k * 5))) * np.exp(-k * 2.2)
    return finish(y + .55 * y.std() / wet.std() * wet + 1.5 * stress * y.std() * blow)


def for_town(mouth, game, rng):
    told = json.load(open(f'{game}/voices.json'))
    for name, text, speed, lower in (('sees', 'He sees you.', .62, 1.5), ('mine', 'You... are... mine!', .6, 1.55)):
        x = boom(mouth, text, speed, lower, rng); x *= .93 / np.abs(x).max(); save(f'{game}/{name}.mp3', x, '80k'); told[name] = dict(text=text.replace('...', ''), length=round(len(x) / FS, 2), words=[[0, text.replace('...', '')]]); print(name, told[name])
    x, w = mouth.say(READY, {'bf_emma': .6, 'bf_isabella': .4}, .78, 1.03, .8, .2, True); m = int(1.8 * FS); hall = cut(rng.normal(0, 1, m) * np.exp(-np.arange(m) / (.4 * FS)), [300, 5000], 'bandpass'); y = np.r_[x, np.zeros(m)]; wet = fftconvolve(y, hall)[:len(y)]; x = finish(y + .8 * y.std() / wet.std() * wet); save(f'{game}/ready.mp3', x, '64k'); told['ready'] = dict(text=READY, length=round(len(x) / FS, 2), words=w); print('ready', told['ready'])
    json.dump(told, open(f'{game}/voices.json', 'w'), indent=0)


def for_films(mouth, film, rng):
    os.makedirs(film, exist_ok=True)
    def keep(name, x): sf.write(f'{film}/{name}.wav', resample(x, len(x) * 2), 48000, subtype='PCM_24'); print(name, round(len(x) / FS, 2), 's')
    keep('announcement', announcer(mouth, RETURNED)); keep('failed', announcer(mouth, FAILED)); keep('roar', roar(mouth, rng))
    for i, x in enumerate(laughs(mouth, rng)): keep(f'laugh-{i + 1}', x)
    parts = []; lines = []; at = 0
    for text, rest in zip(STORY, STORY_RESTS):
        x, _ = mouth.say(text, NARRATOR, .88, 1.14, .45, .12); loud = np.flatnonzero(np.abs(x) > .02 * np.abs(x).max()); x = shiver(x[max(0, loud[0] - 400):loud[-1] + 1200], rng, .0045, 5.1, .07); lines.append([round(at, 2), round(at + len(x) / FS, 2), text]); parts += [x, np.zeros(int(rest * FS))]; at += len(x) / FS + rest
    keep('story', finish(np.concatenate(parts))); json.dump(lines, open(f'{film}/story.json', 'w'), indent=0)


if __name__ == '__main__':
    models, what, folder = sys.argv[1:4]; dict(game=for_game, town=for_town, films=for_films)[what](Mouth(models), folder, np.random.default_rng(66))
