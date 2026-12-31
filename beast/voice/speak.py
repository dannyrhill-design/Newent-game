"""Makes the Beast's voice: beast-<line>.mp3 (and .wav), plus <line>.json with the time of every sound.

Kokoro-82M (Apache 2.0) speaks the line; the WORLD vocoder (pyworld) then gives it a huge throat, a deep but lively pitch and a growl.
Models: kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases, tag model-files-v1.0.
Usage: speak.py <folder with the models> <output folder> <name of a line, or: all>"""
import json, os, subprocess, sys
import numpy as np, onnx, onnxruntime as ort, pyworld as pw, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly
from kokoro_onnx import Kokoro
models, out = sys.argv[1], sys.argv[2]; NAME = sys.argv[3]; VOICE = 'bm_fable'
if NAME == 'all':
    from concurrent.futures import ThreadPoolExecutor
    import re; names = re.findall(r"^    '([a-z0-9-]+)':", open(__file__, encoding='utf8').read(), re.M); sys.exit(max(ThreadPoolExecutor(3).map(lambda n: subprocess.run([sys.executable, __file__, models, out, n]).returncode, names)))
STRETCH, THROAT, PITCH, LIVELY, LILT, LEAD = 1.28, .82, 104, 1.5, .30, .42      # slower, longer throat, middle pitch in Hz, wider ups and downs, happy lift on the stressed vowels, quiet before the voice
# say: the sounds. heard: where each really starts in this voice's recording, read off its spectrogram (the model's own lengths run late); the last one is the end.
# rest: extra silence (where, seconds). hold: a stretch made longer (from, to, times). firm: parts made louder (where, how much, how wide). length: the whole clip, so the face can settle.
LINES = {
    'solve-the-puzzles': dict(say='sˈɒlv ðə pˈʌzəlz! … sˈeɪv njˈuːənt!', rest=[(1.24, .18)], hold=[], firm=[(1.98, 1.6, .09)], end=2.35, length=5.0,
        heard=[('s', .259), ('ɒ', .379), ('l', .517), ('v', .578), ('ð', .621), ('ə', .655), ('p', .698), ('ʌ', .746), ('z', .845), ('ə', .922), ('l', .99), ('z', 1.069), ('', 1.181), ('s', 1.276), ('e', 1.397), ('ɪ', 1.49), ('v', 1.552), ('n', 1.603), ('j', 1.681), ('u', 1.759), ('ə', 1.862), ('n', 1.922), ('t', 2.017), ('', 2.10)]),
    'puzzles-are-open': dict(say='sˈɒlv ðə pˈʌzᵊlz! … sˈAv njˈuːənt! … ðə pˈʌzᵊlz ɑː ˈQpən! … ɡˈQ!', rest=[(1.24, .18), (2.15, .35)], hold=[(3.60, 3.74, 2.6)], firm=[(1.94, 1.6, .09), (3.06, 1.0, .08), (3.66, .7, .14)], end=3.92, length=7.8,
        heard=[('s', .27), ('ɒ', .40), ('l', .54), ('v', .57), ('ð', .615), ('ə', .64), ('p', .69), ('ʌ', .74), ('z', .855), ('ə', .93), ('l', 1.01), ('z', 1.09), ('', 1.205), ('s', 1.28), ('e', 1.425), ('ɪ', 1.50), ('v', 1.565), ('n', 1.63), ('j', 1.715), ('u', 1.77), ('ə', 1.86), ('n', 1.91), ('t', 1.99), ('', 2.05),
               ('ð', 2.215), ('ə', 2.235), ('p', 2.28), ('ʌ', 2.34), ('z', 2.44), ('ə', 2.50), ('l', 2.55), ('z', 2.59), ('ɑ', 2.65), ('ə', 2.73), ('ʊ', 2.79), ('p', 2.87), ('ə', 2.94), ('n', 3.02), ('', 3.12), ('g', 3.50), ('ɔ', 3.56), ('ʊ', 3.70), ('', 3.80)]),
    # his answers: written out in words; sound times come from the model, moved by the lag measured on the two lines above.
    # ask: when you find him again. where-: a puzzle still to do, and how to go about it. find-: something still to be collected. hidden-: what else there is, and no more than that
    'ask': dict(text='Hello again! You may ask me one question.'),
    'where-market': dict(text='The Market House, behind blue curtains! When you are lost, stand still, and a finger will show you.'),
    'where-library': dict(text='The library, behind green curtains! The one in the middle makes all the trouble. Take it first!'),
    'where-surgery': dict(text='The doctor, behind purple curtains! Do not weigh them all at once. Four against four!'),
    'where-club': dict(text='The Circle Club, behind yellow curtains! She has the questions. The answers are in your head!'),
    'where-church': dict(text="Saint Mary's Church, behind gold curtains! I am in pieces. Find my edges first!"),
    'find-david': dict(text='A giant, a very long way from Florence. He must be freezing!'),
    'find-venus': dict(text='She is beautiful. But she will never wave back!'),
    'find-pergola-1': dict(text='It was a roof, once. Now the ivy is holding it up!'),
    'find-pergola-2': dict(text='Eight friends stood in a ring. One of them fell over!'),
    'find-statue-1': dict(text='She has a crown, a book, and a chain. But nobody has seen her face.'),
    'find-statue-2': dict(text='Shh! She is listening. She heard you coming.'),
    'find-statue-3': dict(text='It has nine lives, and every one of them is stone.'),
    'find-statue-4': dict(text='A little man, with a little light. He never sleeps!'),
    'find-bird-bath-1': dict(text='A bath for very small guests. They stopped coming.'),
    'find-bird-bath-2': dict(text='A shell, that has never heard the sea.'),
    'find-bird-bath-3': dict(text='Once it kept out the rats. Now it waits for wings.'),
    'find-all': dict(text='You have found them all! Every single one!'),
    'hidden-grave': dict(text='There are always hidden things. Somebody is lying very still, under a red stone.'),
    'hidden-doors': dict(text='There are always hidden things. Not every door goes out. Some of them go down.'),
    'hidden-token': dict(text='There are always hidden things. Something red is laughing, inside the machines.'),
    'hidden-none': dict(text='There are always hidden things. But you have seen what I have seen!'),
    'how-are-you': dict(text='How am I? I am happy! So happy, that I have to dance!'),
    'done': dict(text='You did it! The flowers are alive, and Newent is saved! Thank you!')}
CAPTIONS = {'solve-the-puzzles': 'Solve the puzzles! Save Newent!', 'puzzles-are-open': 'Solve the puzzles! Save Newent! The puzzles are open! GO!'}
def spell(text):
    from kokoro_onnx.tokenizer import Tokenizer
    s = Tokenizer().phonemize(text.replace('Shh', 'Hush'), 'en-gb')
    for a, b in (('hˈʌʃ', 'ʃˈʃʃ'), ('tʃ', 'ʧ'), ('dʒ', 'ʤ'), ('eɪ', 'A'), ('aɪ', 'I'), ('əʊ', 'Q'), ('aʊ', 'W'), ('ɔɪ', 'Y')): s = s.replace(a, b)
    return s
Q = LINES[NAME]; AUTO = 'text' in Q; LINE = spell(Q['text']) if AUTO else Q['say']

# speech, with the model's own length for each sound (25 ms steps)
timed = f'{models}/kokoro-timed.onnx'
if not os.path.exists(timed):
    m = onnx.load(f'{models}/kokoro-v1.0.onnx'); m.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Clip_output_0', onnx.TensorProto.FLOAT, None)); onnx.save(m, timed)
k = Kokoro.from_session(ort.InferenceSession(timed, providers=['CPUExecutionProvider']), f'{models}/voices-v1.0.bin'); toks = k.tokenizer.tokenize(LINE); inv = {v: c for c, v in k.tokenizer.vocab.items()}
r = k.sess.run(None, dict(tokens=np.array([[0, *toks, 0]], np.int64), style=k.get_voice_style(VOICE)[len(toks)].astype(np.float32), speed=np.array([1.], np.float32))); x = np.asarray(r[0]).ravel().astype(np.float64); dur = np.asarray(r[1]).ravel(); fs = 24000
ends = np.cumsum(dur) * 600 / fs; starts = np.r_[0, ends[:-1]]; sounds = [(inv.get(t, ''), float(a), float(b)) for t, a, b in zip([0, *toks, 0], starts, ends)]
if AUTO:
    TWO = dict(A='eɪ', I='aɪ', Q='əʊ', W='aʊ', Y='ɔɪ'); HEARD, rest, quiet, stressed = [], [], True, False
    for i, (s, a, b) in enumerate(sounds[1:-1], 1):
        if s == 'ˈ' or s == 'ˌ': stressed = a; continue
        if s in ' ː': continue
        if s in '.!?,…':
            if not quiet: HEARD.append(('', min(a - .045, HEARD[-1][1] + .22))); s in '.!?' and i < len(sounds) - 3 and rest.append((a + .03, .14))
            quiet = True; continue
        t0 = (stressed or a) - (.055 if stressed else .13 if quiet and s in 'sʃfθh' else .08 if quiet else .06); t0 = max(t0, HEARD[-1][1] + .02) if HEARD else t0; quiet = False; stressed = False
        if s in TWO: HEARD += [(TWO[s][0], t0), (TWO[s][1], t0 + max(.05, (b - a) * .55 + .03))]
        else: HEARD.append((s, t0))
    HEARD = [q if i == 0 or q[1] > HEARD[i - 1][1] else (q[0], HEARD[i - 1][1] + .02) for i, q in enumerate(HEARD)]; END = min(HEARD[-1][1] + .35, len(x) / fs); Q.update(rest=rest, hold=[], firm=[(HEARD[-1][1] - .08, .6, .10)], length=round((HEARD[-1][1] * STRETCH + LEAD + sum(q for _, q in rest) + 1.45) * 30) / 30)
else: HEARD, END = Q['heard'], Q['end']
LENGTH = Q['length']; x = x[:int(END * fs)]

# voice
f0, t = pw.harvest(x, fs, 60, 420); f0 = pw.stonemask(x, f0, t, fs); sp = pw.cheaptrick(x, f0, t, fs); ap = pw.d4c(x, f0, t, fs)
v = f0 > 0; mid = np.exp(np.mean(np.log(f0[v]))); lift = sum(np.exp(-((t - (a + b) / 2 - .05) / .10) ** 2) for i, (s, a, b) in enumerate(sounds) if i and sounds[i - 1][0] == 'ˈ')
f1 = np.where(v, np.clip(PITCH * (np.maximum(f0, 1) / mid) ** LIVELY * (1 + LILT * lift), 66, 250), 0); print('pitch: was', mid, 'now', np.percentile(f1[v], [5, 50, 95]))
slow = np.ones(len(f1)); [slow.__setitem__(slice(int(a * 200), int(b * 200)), k) for a, b, k in Q['hold']]; new = np.r_[0, np.cumsum(slow)]; pick = np.interp(np.arange(int(new[-1])), new[:-1], np.arange(len(f1))).round().astype(int); f1, sp, ap = f1[pick], sp[pick], ap[pick]; place = lambda x: float(np.interp(x * 200, np.arange(len(new)), new))      # frame that a moment of the recording has moved to
for a, sec in sorted(Q['rest'], reverse=True): cut = int(place(a)); hold = round(sec / STRETCH * 200); f1 = np.insert(f1, [cut] * hold, 0); sp, ap = (np.insert(q, [cut] * hold, q[cut] * k, axis=0) for q, k in ((sp, 1e-4), (ap, 1)))
at = lambda x: (place(x) + sum(round(sec / STRETCH * 200) for a, sec in Q['rest'] if x > a)) * .005                # moment of the recording to moment of the finished voice, before slowing
bins = np.arange(sp.shape[1]); src = np.minimum(bins / THROAT, bins[-1]); warp = lambda a: np.stack([np.interp(src, bins, q) for q in a]); mix = np.clip((bins * fs / 2 / bins[-1] - 3800) / 1500, 0, 1)   # keep the hiss of s, z and t where it was, so the words stay clear
sp1 = np.exp(np.log(warp(sp)) * (1 - mix) + np.log(sp) * mix); ap1 = warp(ap) * (1 - mix) + ap * mix; rng = np.random.default_rng(4)
walk = lambda n, hz: np.interp(np.arange(n) / 200, np.arange(int(n / 200 * hz) + 2) / hz, rng.normal(0, 1, int(n / 200 * hz) + 2))
syn = lambda f, s, a: pw.synthesize(np.ascontiguousarray(f), np.ascontiguousarray(s), np.ascontiguousarray(a), fs, frame_period=5 * STRETCH)
tone = np.arange(len(f1)) * .005; gain = 1 + sum(k * np.exp(-((tone - at(a)) / w) ** 2) for a, k, w in Q['firm']); sp1 = sp1 * gain[:, None] * (1 - .62 * np.clip((bins * fs / 2 / bins[-1] - 3500) / 1500, 0, 1))   # firm up soft endings, soften the hiss
main = syn(f1 * (1 + .012 * walk(len(f1), 30)), sp1, ap1); low = syn(f1 / 2 * (1 + .02 * walk(len(f1), 40)), sp1, np.clip(ap1 * 1.3, 0, 1)); n = min(len(main), len(low)); main, low = main[:n], low[:n]
fil = lambda s, lo=None, hi=None: sosfiltfilt(butter(3, [lo, hi] if lo and hi else lo or hi, 'bandpass' if lo and hi else 'highpass' if lo else 'lowpass', fs=fs, output='sos'), s)
env = np.sqrt(np.maximum(fil(main ** 2, hi=18), 0)); tt = np.arange(n) / fs; flutter = 1 + .42 * np.sin(2 * np.pi * 31 * tt + 1.5 * np.interp(tt, np.arange(0, tt[-1] + 1, .05), rng.normal(0, 1, len(np.arange(0, tt[-1] + 1, .05)))))
breath = fil(rng.normal(0, 1, n), 250, 1900) * env * .16; y = main + .55 * fil(low, hi=1400) * flutter + breath; y = y / np.abs(y).max(); y = np.tanh(2.1 * y) / np.tanh(2.1); y = y + .35 * fil(y, 60, 180)
y = np.r_[np.zeros(int(LEAD * fs)), y, np.zeros(int(LENGTH * fs))][:int(LENGTH * fs)]
wet = np.zeros_like(y)                                                                                       # a little chest-and-cave room
for d, g in ((.013, .22), (.029, .16), (.047, .11), (.083, .08), (.127, .05)): q = int(d * fs); wet[q:] += g * y[:-q]
y = y + fil(wet, hi=2600); y = y / np.abs(y).max() * .89; y = resample_poly(y, 2, 1)
os.makedirs(out, exist_ok=True); wav = f'{out}/beast-{NAME}.wav'; sf.write(wav, y, fs * 2, subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', '-b:a', '64k', wav[:-3] + 'mp3'], check=True)
clock = lambda a: round(LEAD + at(a) * STRETCH, 3); times = [(s, clock(a)) for s, a in HEARD]; stress = [clock(a + .05) for (_, a, b), (m, _, _) in zip(sounds[1:], sounds) if m == 'ˈ']
import re
parts = re.findall(r'[^.!?]+[.!?]', Q.get('text') or CAPTIONS[NAME]); begin = [times[0][1]] + [t for (q, _), (_, t), p in zip(times, times[1:], Q['heard'] if not AUTO else HEARD) if q == '']; marks = [q for q in re.findall(r'[.!?,]', LINE)]; begin = [begin[0]] + [b for b, m in zip(begin[1:], marks) if m != ',']      # when each sentence starts
json.dump(dict(length=LENGTH, sounds=times, stress=stress, words=[[max(0, round(b - .05, 2)), w.strip()] for b, w in zip(begin, parts)]), open(f'{out}/{NAME}.json', 'w'), ensure_ascii=False, indent=0); print(NAME, LENGTH, [[b, w] for b, w in zip(begin, parts)])
