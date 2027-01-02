"""Makes the old wizard who reads "How to play" aloud: public/howto/voice.json, one mp3 in text form for each line of src/howto.json,
with the moment each word begins, so that the page can follow him.

Kokoro-82M (Apache 2.0) speaks, in a mix of two English voices. He is brought down a little, and given the slight unsteadiness of
great age. There is no echo and no effect on him: the words must be clear.
Needs kokoro-onnx, onnx, soundfile, scipy and ffmpeg, and the models that make_whispers.py needs.
Run it again after changing any words. Usage: make_howto.py <folder with the models>"""
import base64, json, os, subprocess, sys, tempfile
import numpy as np, onnx, soundfile as sf
from scipy.signal import butter, sosfiltfilt
from kokoro_onnx import Kokoro
from tell import plan

MIX, SPEED, LOWER = {'bm_lewis': .65, 'bm_fable': .35}, .9, 1.05   # who he is made of; how fast; how much deeper (and slower) than they speak
EARLY = .1   # seconds: the model's word times came out this late when checked against a speech aligner (pocketsphinx)
CLAUSE, REST = .08, 1.45          # seconds of rest added after a comma; how long his rests between sentences are beside other people's (tell.py)
WOBBLE, QUAVER, SHAKE = .0045, .07, 5.1   # how far his pitch and his loudness waver, and how many times a second
FS = 24000
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def timed(folder):
    """The model works out how long each sound lasts but keeps it to itself: a copy of it that tells."""
    path = f'{folder}/kokoro-timed.onnx'
    if not os.path.exists(path):
        m = onnx.load(f'{folder}/kokoro-v1.0.onnx'); m.graph.node.append(onnx.helper.make_node('Cast', ['/encoder/Clip_output_0'], ['duration'], to=onnx.TensorProto.INT64))
        m.graph.output.append(onnx.helper.make_tensor_value_info('duration', onnx.TensorProto.INT64, None)); onnx.save(m, path)
    return path


def starts(k, text, spoken):
    """When each word of `text` begins. Small words may be run together when spoken ("with the"), so each group of sounds is matched to one, two or three words."""
    groups = []; fresh = True
    for s in spoken:
        if s.phoneme == ' ': fresh = True
        elif s.phoneme.isalpha() or s.phoneme in 'ˈˌː':
            if fresh: groups.append([s.start, s.end, 0]); fresh = False
            groups[-1][1] = s.end; groups[-1][2] += 1
    words = text.split(); size = [sum(c.isalpha() or c in 'ˈˌː' for c in k.tokenizer.phonemize(w, 'en-gb')) for w in words]
    best = {(0, 0): (0, None)}
    for g in range(len(groups)):
        for w in range(len(words)):
            if (g, w) not in best: continue
            for n in (1, 2, 3):
                if w + n > len(words): break
                cost = best[g, w][0] + abs(groups[g][2] - sum(size[w:w + n])) + (n - 1) * .5; to = (g + 1, w + n)
                if to not in best or cost < best[to][0]: best[to] = (cost, (g, w))
    at = (len(groups), len(words)); out = [0] * len(words); assert at in best, (text, len(groups), len(words))
    while best[at][1]:
        g, w = best[at][1]; a, b, _ = groups[g]; own = size[w:at[1]]; done = 0
        for i, n in enumerate(own): out[w + i] = a + (b - a) * done / sum(own); done += n
        at = (g, w)
    return out


def old(x, rng):
    n = len(x); t = np.arange(n) / FS; drift = np.interp(t, np.arange(0, t[-1] + 1, .35), rng.normal(0, 1, int((t[-1] + 1) / .35) + 1)[:len(np.arange(0, t[-1] + 1, .35))])
    phase = 2 * np.pi * SHAKE * t + drift; late = WOBBLE / (2 * np.pi * SHAKE) * np.sin(phase)
    y = np.interp(np.arange(0, n / FS, 1 / (FS * LOWER)) , t + late, x)   # LOWER times as many samples, so slower and deeper
    y *= 1 - QUAVER * (.5 + .5 * np.interp(np.arange(len(y)) / (FS * LOWER), t, np.sin(phase * .5 + 1)))
    y = sosfiltfilt(butter(2, 70, 'highpass', fs=FS, output='sos'), y); y = y + .35 * sosfiltfilt(butter(2, 2600, 'highpass', fs=FS, output='sos'), y)   # rumble out, consonants up
    y = y / np.sqrt((y[np.abs(y) > .02 * np.abs(y).max()] ** 2).mean()) * .13; return np.tanh(1.2 * y) / 1.2


if __name__ == '__main__':
    models = sys.argv[1]; k = Kokoro(timed(models), f'{models}/voices-v1.0.bin'); voice = sum(k.get_voice_style(v) * w for v, w in MIX.items()).astype(np.float32); rng = np.random.default_rng(5); takes = []; total = 0
    for line in json.load(open(f'{HERE}/src/howto.json')):
        out, words, at = [], [], 0.   # told, not read out: every sentence at a pace of its own
        for s, fast, rest in plan(line['text'], REST):
            x, fs, spoken = k.create_timed(s, voice=voice, speed=SPEED * fast, lang='en-gb', sentence_pause=0, clause_pause=CLAUSE); assert fs == FS
            words += [round(max(0, (at + t) * LOWER - EARLY), 2) for t in starts(k, s, spoken)]; out += [x.astype(float), np.zeros(int(rest * FS))]; at += (len(x) + len(out[-1])) / FS
        assert words == sorted(words) and len(words) == len(line['text'].split()); y = old(np.r_[np.concatenate(out), np.zeros(FS // 5)], rng); total += len(y) / FS
        with tempfile.TemporaryDirectory() as tmp:
            sf.write(f'{tmp}/a.wav', y, FS, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{tmp}/a.wav', '-ac', '1', '-b:a', '56k', f'{tmp}/a.mp3'], check=True)
            takes.append(dict(says=line['text'], words=words, long=round(len(y) / FS, 2), data=base64.b64encode(open(f'{tmp}/a.mp3', 'rb').read()).decode()))
        if len(sys.argv) > 2: sf.write(f'{sys.argv[2]}/{len(takes) - 1:02d}.wav', y, FS)   # to listen to
    os.makedirs(f'{HERE}/public/howto', exist_ok=True); json.dump(takes, open(f'{HERE}/public/howto/voice.json', 'w')); print(len(takes), 'lines,', round(total), 'seconds')
