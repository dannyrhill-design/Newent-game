"""Records Madame Vesper asking her questions: map/public/models/puzzles/voice/00.json to 19.json, ten questions in each.

Kokoro-82M (Apache 2.0) speaks. She is a mix of two of its English voices, played a little slow, which makes her lower and older.
The model also says how long each sound lasts, and that is what moves her lips (map/src/puzzles/lips.js).
Models: kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases, tag model-files-v1.0.
Needs kokoro-onnx, onnx, soundfile, scipy, ffmpeg and node. Usage: speak.py <folder with the models> [numbers of the files to remake ...]"""
import base64, json, os, pathlib, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
FS, STEP = 24000, 600           # samples in a second, and in one of the model's steps
VOICE = dict(bf_emma=.6, bf_isabella=.4); SPEED, SLOW = .88, .915     # SLOW: how fast the recording is played, 1 as spoken
BEFORE, AFTER = .10, .30        # quiet kept round each question, seconds
LATE = .070                     # the model's own times run this much late, seconds
EACH = 10                       # questions in a file
here = pathlib.Path(__file__).resolve().parent; game = here.parent.parent / 'map'; out = game / 'public/models/puzzles/voice'

# words the speller gets wrong. First what to read, then how it should sound
READ = [(r'symbol Au\b', 'symbol A.U.'), (r'symbol Ag\b', 'symbol A.G.'), (r'symbol Na\b', 'symbol N.A.'), (r'symbol Fe\b', 'symbol F.E.'), (r'VIII', 'the Eighth'), (r'Elizabeth I\b', 'Elizabeth the First'), (r'Edward VI\b', 'Edward the Sixth'), (r'40-40', 'forty forty'), (r'["“”]', '')]
SOUND = {'Reykjavik': 'ɹˈeɪkjəvˌɪk', 'Picchu': 'pˈiːtʃuː', 'moai': 'mˈəʊ ˌaɪ', 'stapes': 'stˈeɪpiːz', 'heptagon': 'hˈɛptəɡən', 'octagon': 'ˈɒktəɡən', 'dodecagon': 'dəʊdˈɛkəɡən', 'Fagin': 'fˈeɪɡɪn', 'triskaidekaphobia': 'tɹˌɪskaɪdˌɛkəfˈəʊbiə', 'coulrophobia': 'kˌɒlɹəfˈəʊbiə',
         'patella': 'pətˈɛlə', 'Iago': 'iˈɑːɡəʊ', 'None': 'nˈʌn', 'castling': 'kˈɑːslɪŋ', 'last': 'lˈɑːst', 'one': 'wˈʌn', '1': 'wˈʌn', 'Chichen': 'tʃɪtʃˈɛn', 'Shakespeare': 'ʃˈeɪkspˌɪə', 'Zeus': 'zˈuːs', 'for May': 'fə mˈeɪ', 'Angkor': 'ˈaŋkɔː', 'allegro': 'alˈɛɡɹəʊ', 'Dracula': 'dɹˈakjʊlˌə', 'from?': 'fɹˈɒm?'}
SIGNS = [('tʃ', 'ʧ'), ('dʒ', 'ʤ'), ('eɪ', 'A'), ('aɪ', 'I'), ('əʊ', 'Q'), ('aʊ', 'W'), ('ɔɪ', 'Y'), ('iə', 'ɪə'), ('eə', 'ɛː')]


def spell(text, speller):
    for a, b in READ: text = re.sub(a, b, text)
    parts = re.split(r'\b(' + '|'.join(re.escape(w) for w in SOUND) + r')(?!\w)', text); s = ''.join(SOUND[p] if i % 2 else re.match(r'\s*', p)[0] + speller.phonemize(p.strip(), 'en-gb') + (' ' if p[-1:] == ' ' else '') if p.strip() else p for i, p in enumerate(parts))
    for a, b in SIGNS: s = s.replace(a, b)
    return re.sub(r'\s+', ' ', re.sub(r'\s+([?,.])', r'\1', s)).strip()


# the shapes a mouth makes, one letter for each. lips.js says what each looks like
SHAPE = {**dict.fromkeys('pbm', 'm'), **dict.fromkeys('fv', 'f'), **dict.fromkeys('θð', 't'), **dict.fromkeys('tdnlszɾᵊ', 'd'), **dict.fromkeys('kɡŋhj', 'k'), **dict.fromkeys('ʃʒʧʤ', 'c'), 'ɹ': 'r', 'w': 'u',
         **dict.fromkeys('aɑʌɐ', 'a'), **dict.fromkeys('ɛeə', 'e'), 'ɜ': 'r', **dict.fromkeys('iɪ', 'i'), **dict.fromkeys('ɒɔ', 'o'), **dict.fromkeys('uʊ', 'u')}
TWO = dict(A='ei', I='ai', Q='eu', W='au', Y='oi')


def lips(sounds):
    """[(shape, from, to)] and the times of the stressed sounds."""
    shapes, beats, strong = [], [], False
    for s, a, b in sounds:
        if s in 'ˈˌ' and s: strong = strong or (s == 'ˈ' and a) or False
        elif s in TWO: m = a + (b - a) * .55; shapes += [(TWO[s][0], strong or a, m), (TWO[s][1], m, b)]; strong and beats.append(strong + .06); strong = False
        elif s in SHAPE:
            shapes.append((SHAPE[s], strong or a, b))
            if strong and SHAPE[s] in 'aeiour': beats.append(a + .06); strong = False
        elif s == 'ː' and shapes: shapes[-1] = (*shapes[-1][:2], b)
        elif s and s in '.,?!': shapes.append(('-', a, b))
    return shapes, beats


def main():
    import onnx, onnxruntime as ort
    from kokoro_onnx import Kokoro
    from kokoro_onnx.tokenizer import Tokenizer
    models = sys.argv[1]; timed = f'{models}/kokoro-timed.onnx'
    if not os.path.exists(timed): m = onnx.load(f'{models}/kokoro-v1.0.onnx'); m.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Clip_output_0', onnx.TensorProto.FLOAT, None)); onnx.save(m, timed)
    asks = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import {{ QUESTIONS }} from '{game}/src/puzzles/questions.js'; console.log(JSON.stringify(QUESTIONS.map((q) => q.ask)))"]))
    o = ort.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('THREADS', 4)); k = Kokoro.from_session(ort.InferenceSession(timed, o, providers=['CPUExecutionProvider']), f'{models}/voices-v1.0.bin'); speller = Tokenizer(); name = {v: c for c, v in k.tokenizer.vocab.items()}
    style = sum(w * k.get_voice_style(v) for v, w in VOICE.items()); out.mkdir(parents=True, exist_ok=True)
    for n in [int(a) for a in sys.argv[2:]] or range((len(asks) + EACH - 1) // EACH):
        rows = []
        for ask in asks[n * EACH:(n + 1) * EACH]:
            toks = k.tokenizer.tokenize(spell(ask, speller)); r = k.sess.run(None, dict(tokens=np.array([[0, *toks, 0]], np.int64), style=style[len(toks)].astype(np.float32), speed=np.array([SPEED], np.float32)))
            x = np.asarray(r[0]).ravel().astype(np.float64); ends = np.cumsum(np.asarray(r[1]).ravel()) * STEP / FS; starts = np.r_[0, ends[:-1]]
            loud = np.flatnonzero(np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same')) > .015 * np.abs(x).max()); cut, end = max(0, loud[0] - int(BEFORE * SLOW * FS)), min(len(x), loud[-1] + int(AFTER * SLOW * FS)); x = x[cut:end].copy(); q = int(.02 * FS); x[:q] *= np.linspace(0, 1, q); x[-q:] *= np.linspace(1, 0, q)
            x = sosfiltfilt(butter(2, 90, 'highpass', fs=FS, output='sos'), x); at = lambda t: max(0, (t - LATE - cut / FS) / SLOW)
            shapes, beats = lips([(name.get(t, ''), at(a), at(b)) for t, a, b in zip([0, *toks, 0], starts, ends)])
            with tempfile.TemporaryDirectory() as d:
                sf.write(f'{d}/a.wav', x / np.abs(x).max() * .9, round(FS * SLOW)); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{d}/a.wav', '-af', 'aecho=1:.9:23|41|67:.10|.07|.05,loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '24000', '-ac', '1', '-b:a', '40k', f'{d}/a.mp3'], check=True); sound = base64.b64encode(open(f'{d}/a.mp3', 'rb').read()).decode()
            whole = round(len(x) / FS / SLOW * 100); rows.append(dict(ask=ask, length=round(len(x) / FS / SLOW, 2), lips=' '.join(f'{s}{min(whole, round(a * 100))}' for s, a in [*((s, a) for s, a, _ in shapes), ('-', shapes[-1][2])]), beats=[round(b, 2) for b in beats], sound=sound))
        (out / f'{n:02}.json').write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':'))); print(n, sum(q['length'] for q in rows), (out / f'{n:02}.json').stat().st_size // 1024, 'KB', flush=True)


if __name__ == '__main__': main()
