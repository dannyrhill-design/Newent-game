"""Makes the Beast's voice: out/beast-solve-the-puzzles.mp3 (and .wav), plus phonemes.json with the time of every sound.

Kokoro-82M (Apache 2.0) speaks the line; the WORLD vocoder (pyworld) then gives it a huge throat, a deep but lively pitch and a growl.
Models: kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases, tag model-files-v1.0.
Usage: speak.py <folder with the models> <output folder> [voice]"""
import json, os, subprocess, sys
import numpy as np, onnx, onnxruntime as ort, pyworld as pw, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly
from kokoro_onnx import Kokoro
models, out = sys.argv[1], sys.argv[2]; VOICE = sys.argv[3] if len(sys.argv) > 3 else 'bm_fable'
LINE = 'sˈɒlv ðə pˈʌzəlz! … sˈeɪv njˈuːənt!'; STRETCH, THROAT, PITCH, LIVELY, LILT = 1.28, .82, 104, 1.5, .30      # slower, longer throat, middle pitch in Hz, wider ups and downs, happy lift on the stressed vowels
LEAD, GAP, LENGTH = .42, .18, 5.0                                                                              # quiet before; extra pause after "puzzles"; length of the whole clip, so the face can settle
# where each sound really starts in this voice's recording, read off its spectrogram (the model's own lengths run a little late); last one is the end
HEARD = [('s', .259), ('ɒ', .379), ('l', .517), ('v', .578), ('ð', .621), ('ə', .655), ('p', .698), ('ʌ', .746), ('z', .845), ('ə', .922), ('l', .99), ('z', 1.069), ('', 1.181), ('s', 1.276), ('e', 1.397), ('ɪ', 1.49), ('v', 1.552), ('n', 1.603), ('j', 1.681), ('u', 1.759), ('ə', 1.862), ('n', 1.922), ('t', 2.017), ('', 2.10)]; PAUSE, END = 1.24, 2.35

# speech, with the model's own length for each sound (25 ms steps)
timed = f'{models}/kokoro-timed.onnx'
if not os.path.exists(timed):
    m = onnx.load(f'{models}/kokoro-v1.0.onnx'); m.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Clip_output_0', onnx.TensorProto.FLOAT, None)); onnx.save(m, timed)
k = Kokoro.from_session(ort.InferenceSession(timed, providers=['CPUExecutionProvider']), f'{models}/voices-v1.0.bin'); toks = k.tokenizer.tokenize(LINE); inv = {v: c for c, v in k.tokenizer.vocab.items()}
r = k.sess.run(None, dict(tokens=np.array([[0, *toks, 0]], np.int64), style=k.get_voice_style(VOICE)[len(toks)].astype(np.float32), speed=np.array([1.], np.float32))); x = np.asarray(r[0]).ravel().astype(np.float64); dur = np.asarray(r[1]).ravel(); fs = 24000
ends = np.cumsum(dur) * 600 / fs; starts = np.r_[0, ends[:-1]]; sounds = [(inv.get(t, ''), float(a), float(b)) for t, a, b in zip([0, *toks, 0], starts, ends)]
x = x[:int(END * fs)]

# voice
f0, t = pw.harvest(x, fs, 60, 420); f0 = pw.stonemask(x, f0, t, fs); sp = pw.cheaptrick(x, f0, t, fs); ap = pw.d4c(x, f0, t, fs)
v = f0 > 0; mid = np.exp(np.mean(np.log(f0[v]))); lift = sum(np.exp(-((t - (a + b) / 2 - .05) / .10) ** 2) for i, (s, a, b) in enumerate(sounds) if i and sounds[i - 1][0] == 'ˈ')
f1 = np.where(v, np.clip(PITCH * (np.maximum(f0, 1) / mid) ** LIVELY * (1 + LILT * lift), 66, 250), 0); print('pitch: was', mid, 'now', np.percentile(f1[v], [5, 50, 95]))
cut = int(PAUSE * 200); hold = round(GAP / STRETCH * 200); f1 = np.insert(f1, [cut] * hold, 0); sp, ap = (np.insert(q, [cut] * hold, q[cut] * k, axis=0) for q, k in ((sp, 1e-4), (ap, 1)))
bins = np.arange(sp.shape[1]); src = np.minimum(bins / THROAT, bins[-1]); warp = lambda a: np.stack([np.interp(src, bins, q) for q in a]); mix = np.clip((bins * fs / 2 / bins[-1] - 3800) / 1500, 0, 1)   # keep the hiss of s, z and t where it was, so the words stay clear
sp1 = np.exp(np.log(warp(sp)) * (1 - mix) + np.log(sp) * mix); ap1 = warp(ap) * (1 - mix) + ap * mix; rng = np.random.default_rng(4)
walk = lambda n, hz: np.interp(np.arange(n) / 200, np.arange(int(n / 200 * hz) + 2) / hz, rng.normal(0, 1, int(n / 200 * hz) + 2))
syn = lambda f, s, a: pw.synthesize(np.ascontiguousarray(f), np.ascontiguousarray(s), np.ascontiguousarray(a), fs, frame_period=5 * STRETCH)
tone = np.arange(len(f1)) * .005; gain = 1 + 1.6 * np.exp(-((tone - 1.98 - hold * .005) / .09) ** 2); sp1 = sp1 * gain[:, None] * (1 - .62 * np.clip((bins * fs / 2 / bins[-1] - 3500) / 1500, 0, 1))   # firm up the soft end of 'Newent', soften the hiss
main = syn(f1 * (1 + .012 * walk(len(f1), 30)), sp1, ap1); low = syn(f1 / 2 * (1 + .02 * walk(len(f1), 40)), sp1, np.clip(ap1 * 1.3, 0, 1)); n = min(len(main), len(low)); main, low = main[:n], low[:n]
fil = lambda s, lo=None, hi=None: sosfiltfilt(butter(3, [lo, hi] if lo and hi else lo or hi, 'bandpass' if lo and hi else 'highpass' if lo else 'lowpass', fs=fs, output='sos'), s)
env = np.sqrt(np.maximum(fil(main ** 2, hi=18), 0)); tt = np.arange(n) / fs; flutter = 1 + .42 * np.sin(2 * np.pi * 31 * tt + 1.5 * np.interp(tt, np.arange(0, tt[-1] + 1, .05), rng.normal(0, 1, len(np.arange(0, tt[-1] + 1, .05)))))
breath = fil(rng.normal(0, 1, n), 250, 1900) * env * .16; y = main + .55 * fil(low, hi=1400) * flutter + breath; y = y / np.abs(y).max(); y = np.tanh(2.1 * y) / np.tanh(2.1); y = y + .35 * fil(y, 60, 180)
y = np.r_[np.zeros(int(LEAD * fs)), y, np.zeros(int(LENGTH * fs))][:int(LENGTH * fs)]
wet = np.zeros_like(y)                                                                                       # a little chest-and-cave room
for d, g in ((.013, .22), (.029, .16), (.047, .11), (.083, .08), (.127, .05)): q = int(d * fs); wet[q:] += g * y[:-q]
y = y + fil(wet, hi=2600); y = y / np.abs(y).max() * .89; y = resample_poly(y, 2, 1)
os.makedirs(out, exist_ok=True); wav = f'{out}/beast-solve-the-puzzles.wav'; sf.write(wav, y, fs * 2, subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', '-b:a', '128k', wav[:-3] + 'mp3'], check=True)
at = lambda t: round(LEAD + t * STRETCH + (hold * .005 * STRETCH if t > PAUSE else 0), 3)
times = [(s, at(a)) for s, a in HEARD]; json.dump(dict(length=LENGTH, sounds=times), open(f'{out}/sounds.json', 'w'), ensure_ascii=False, indent=0); print(times)
