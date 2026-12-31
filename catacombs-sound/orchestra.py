"""A small orchestra: turns written notes into sound, playing real recordings of real instruments.

The players are the Versilian Studios Chamber Orchestra 2 Community Edition (CC0, github.com/sgossner/VSCO-2-CE), with the choir and
the timpani from MuseScore_General (MIT, the Ubuntu package musescore-general-soundfont-lossless, played by fluidsynth).
Set VSCO to the folder of the first. The first run listens to every recording to find its true pitch and loudness, and keeps
the result in CACHE. Needs numpy, scipy, soundfile, numba, fluidsynth and ffmpeg."""
import functools, glob, hashlib, os, pickle, re, subprocess, tempfile
import numpy as np, soundfile as sf
from numba import njit
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

FS = 48000
VSCO = os.environ.get('VSCO', '/tmp/w/VSCO-2-CE')
CACHE = os.environ.get('CACHE', '/tmp/w/cache')
SF2 = '/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

# name: folder, sort of note, players, loudness (dB), where they sit (-1 left to 1 right), how far back (0 to 1), lowest and highest sensible note
SITS = dict(vln1=(-.55, .35), vln2=(-.25, .42), vla=(.2, .42), vc=(.5, .35), cb=(.65, .45), horn=(-.35, .75), trb=(.4, .7), trp=(.1, .75), tuba=(.5, .7), fl=(-.1, .55), ob=(.08, .55), cl=(-.15, .58), bsn=(.18, .58), harp=(-.7, .5), organ=(0, .8), choir=(0, .95), timp=(.05, .8), perc=(-.15, .85))
BANK = {
    'vln1': ('Strings/Violin Section/susVib', 'long', 2, 2), 'vln2': ('Strings/Violin Section/susVib', 'long', 1, 0), 'vla': ('Strings/Viola Section/susvib', 'long', 1, -1), 'vc': ('Strings/Cello Section/susvib', 'long', 2, 0), 'cb': ('Strings/Solo Contrabass/SusVib', 'long', 3, 0),
    'vln1.trem': ('Strings/Violin Section/Trem', 'long', 1, -3), 'vln2.trem': ('Strings/Violin Section/Trem', 'long', 1, -4), 'vla.trem': ('Strings/Viola Section/trem', 'long', 1, -3), 'vc.trem': ('Strings/Cello Section/trem', 'long', 1, -2), 'cb.trem': ('Strings/Solo Contrabass/Trem', 'long', 2, -2),
    'vln1.spic': ('Strings/Violin Section/Spic', 'short', 1, -3), 'vla.spic': ('Strings/Viola Section/spic', 'short', 1, -3), 'vc.spic': ('Strings/Cello Section/spic', 'short', 2, -1), 'cb.spic': ('Strings/Solo Contrabass/Spic', 'short', 2, -1),
    'vla.pizz': ('Strings/Viola Section/pizz', 'short', 1, -4), 'vc.pizz': ('Strings/Cello Section/pizzT', 'short', 1, -2), 'cb.pizz': ('Strings/Solo Contrabass/Pizz', 'short', 2, 0),
    'horn': ('Brass/F Horn/sus', 'long', 3, 0), 'trb': ('Brass/OldTrombone/Sustain', 'long', 2, 0), 'trb2': ('Brass/Tenor Trombone/sus', 'long', 2, 0), 'tuba': ('Brass/Tuba/sus', 'long', 1, 1), 'trp': ('Brass/Trumpet/sus', 'long', 2, -2), 'trp.short': ('Brass/Trumpet/stac', 'short', 2, -2),
    'horn.short': ('Brass/F Horn/stac', 'short', 3, -1), 'trb.short': ('Brass/Tenor Trombone/stac', 'short', 2, 0),
    'fl': ('Woodwinds/Flute/susvib', 'long', 1, -6), 'ob': ('Woodwinds/Oboe/Vib', 'long', 1, -5), 'cl': ('Woodwinds/Clarinet/susLong', 'long', 1, -5), 'bsn': ('Woodwinds/Bassoon/vib', 'long', 1, -4),
    'harp': ('Strings/Harp', 'ring', 1, -3), 'organ': ('Keys/Organ/Loud', 'long', 1, -2), 'choir': ('sf:52', 'long', 2, -3), 'timp': ('sf:47', 'ring', 1, 2),
}
REACH = dict(horn=(33, 67), trb=(36, 67), trb2=(34, 67), trp=(53, 86), vla=(48, 88), vln1=(55, 98), vln2=(55, 96), vc=(36, 79), cl=(49, 91), fl=(60, 98), ob=(58, 91))   # the notes each can really play
PERC = {'anvil': ('Anvil_Hit1_v{1,2,3}_Sum', -7), 'crash': ('cymbal-crash1_ff_rr{1,2}', -4), 'swell': ('susCymb1-cresc-Long*', -5), 'swell.short': ('susCymb1-cresc-Median*', -5), 'gong': ('gongHit_{p,mf,f,fff}', 0), 'scrape': ('gongscrape_{pp,mf}', -10), 'bow': ('susCymb1-bow-{1,2,3,4}', -14), 'drum': ('BDrumNewhit_v*', 2), 'rub': ('bassdrum_rub{1,2,3,4}*', -8)}


def note(name):
    m = re.fullmatch(r'([A-G])([#b]*)(-?\d)', name); return NAMES[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)


# ---- Listening to the recordings

def read(path):
    x, fs = sf.read(path, dtype='float32', always_2d=True); x = x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)
    loud = np.abs(x).max(1); first = int(np.argmax(loud > .03 * loud.max())); return x[max(0, first - int(.004 * fs)):], fs


def pitch(x, fs, klass=None, sure=None):
    """The note a recording really holds, to a hundredth of a semitone, given which of the twelve notes its name says it is, or the very note."""
    a = x[int(.25 * fs):int(1.75 * fs)].mean(1); a = a if len(a) > fs // 5 else x.mean(1)[:fs]; n = 1 << 18; s = np.abs(np.fft.rfft(a * np.hanning(len(a)), n)); f = np.fft.rfftfreq(n, 1 / fs)
    def at(hz): i = slice(np.searchsorted(f, hz * .975), np.searchsorted(f, hz * 1.026) + 1); i0 = i.start + int(np.argmax(s[i])); return i0, float(s[i0])
    best = None
    for m in [sure] if sure else range(klass + 24, 109, 12):
        hz = 440 * 2 ** ((m - 69) / 12); power = [at(hz * h)[1] for h in range(1, 13) if hz * h < fs * .45]; between = [at(hz * (h + .5))[1] for h in range(0, 8) if hz * (h + .5) < fs * .45]
        score = sum(np.sqrt(power)) - 1.5 * sum(np.sqrt(between))
        if best is None or score > best[0]: best = (score, m, hz)
    _, m, hz = best; c, p = np.array([(12 * np.log2(f[i] / (hz * h)), p) for h in range(1, 7) for i, p in [at(hz * h)]]).T; return m + float((c * p).sum() / p.sum())


def measure(x, fs, kind):
    """Loudness, and the stretch in the middle that is steady enough to go round and round."""
    hop = fs // 20; e = np.sqrt((x[:len(x) // hop * hop].reshape(-1, hop, 2) ** 2).mean((1, 2))) + 1e-9
    if kind != 'long': return float(np.sort(e)[-max(2, min(5, len(e))):].mean()), 0, 0
    body = np.median(e[e > .25 * e.max()]); good = np.flatnonzero(e > .55 * body); a, b = good[0] * hop, (good[-1] + 1) * hop; span = b - a
    return float(np.sqrt((x[a:b] ** 2).mean())), int(a + min(.3 * span, 1.2 * fs)), int(b - min(.12 * span, .5 * fs))


def soundfont(program):
    """Every third note of a soundfont's instrument, soft and loud."""
    from struct import pack
    out = []
    def var(n): b = [n & 127]; n >>= 7; return bytes(b) if not n else bytes([n & 127 | 128] + b)
    for vel in (55, 118):
        for m in range(36, 85, 3):
            ev = b'\0\xc0' + bytes([program]) + b'\0' + bytes([0x90, m, vel]) + var(960 * 6) + bytes([0x80, m, 0]) + var(960 * 2) + b'\xff\x2f\0'
            with tempfile.TemporaryDirectory() as tmp:
                open(f'{tmp}/a.mid', 'wb').write(b'MThd' + pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + pack('>I', len(ev)) + ev)
                subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.6', '-r', '44100', '-F', f'{tmp}/a.wav', SF2, f'{tmp}/a.mid'], check=True, capture_output=True); x, fs = read(f'{tmp}/a.wav')
            out.append((m, vel // 100, x[:int(5.9 * fs)] if program != 47 else x, fs))
    return out


@functools.lru_cache(None)
def bank(name):
    folder, kind, _, _ = BANK[name]; key = f'{CACHE}/{hashlib.md5((folder + kind + "4").encode()).hexdigest()}.pkl'
    if os.path.exists(key): return pickle.load(open(key, 'rb'))
    got = []
    if folder.startswith('sf:'): got = [(float(m), layer, x, fs) for m, layer, x, fs in soundfont(int(folder[3:]))]
    else:
        found = []
        for path in sorted(glob.glob(f'{VSCO}/{folder}/*.wav')):
            base = os.path.basename(path); organ = re.search(r'Pedal_(\d+)\.wav', base); hit = re.search(r'_([A-G]#?)(-?\d)_', base)
            if not (organ or hit): continue
            x, fs = read(path); named = 23 + int(organ[1]) if organ else note(hit[1] + hit[2]); found.append((named, int((re.search(r'_v(\d)', base) or [0, 1])[1]), x, fs, round((pitch(x, fs, named % 12) - named) / 12)))
        shift = 12 * max({f[4] for f in found}, key=[f[4] for f in found].count)   # the makers number octaves in different ways: go by what most of the recordings say
        got = [(pitch(x, fs, sure=named + shift), layer, x, fs) for named, layer, x, fs, _ in found]
    layers = sorted({g[1] for g in got}); notes = []
    for m, layer, x, fs in got: loud, a, b = measure(x, fs, kind); notes.append(dict(m=m, layer=layers.index(layer) / max(1, len(layers) - 1), x=x / max(loud, 1e-6), fs=fs, a=a, b=b))
    os.makedirs(CACHE, exist_ok=True); pickle.dump(notes, open(key, 'wb')); return notes


# ---- Playing

@njit(cache=True, fastmath=True)
def play(out, at, x, step, gain, a, b, cross):
    """Adds x to out from `at`, `step` samples of x for each one of out. Past b it goes back to a, melting from one into the other."""
    n = len(x) - 3; pos = 1.0; span = b - a
    for i in range(len(gain)):
        j = at + i
        if span > 0 and pos >= b: pos -= span
        if pos >= n: return
        if 0 <= j < len(out):
            k = int(pos); f = pos - k; w = 0.0
            if span > 0 and pos > b - cross and pos - span > 1: w = (pos - (b - cross)) / cross
            g0 = np.sqrt(1 - w); g1 = np.sqrt(w)
            for c in range(2):
                p, q, r, s = x[k - 1, c], x[k, c], x[k + 1, c], x[k + 2, c]; v = q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))
                if w > 0:
                    h = int(pos - span); p, q, r, s = x[h - 1, c], x[h, c], x[h + 1, c], x[h + 2, c]; v = g0 * v + g1 * (q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))))
                out[j, c] += gain[i] * v
        pos += step


def choose(notes, m, copy, rng):
    """For each loudness, a recording near the wanted note; second and third players use neighbouring recordings, so that they are not one player twice."""
    out = {}
    for layer in sorted({n['layer'] for n in notes}):
        near = sorted((n for n in notes if n['layer'] == layer), key=lambda n: abs(n['m'] - m) + (n['m'] < m - 5) * 2)
        best = [n for n in near[:6] if abs(n['m'] - m) < abs(near[0]['m'] - m) + 3.2]; out[layer] = best[copy % len(best)] if copy else near[0]
    return out


def sound(out, name, m, t, dur, dyn, rng, legato=False):
    """One note. dyn: (loudness as it starts, loudness as it ends), 0 to 1."""
    _, kind, players, db = BANK[name]; notes = bank(name); d0, d1 = dyn; level = 10 ** ((db - 26) / 20) / np.sqrt(players)
    for copy in range(players):
        picks = choose(notes, m, copy, rng); layers = sorted(picks); late = rng.normal(0, .007) + (rng.uniform(0, .018) if copy else 0); off = rng.normal(0, .035) if players > 1 else rng.normal(0, .015)
        if kind == 'long':
            release = .16 if legato else .3; rise = .07 if legato else .02; rise += .1 * max(0, .35 - d0); n = int((dur + release) * FS); u = np.linspace(0, 1, n)
            d = d0 + (d1 - d0) * np.minimum(1, u * (dur + release) / dur); env = np.minimum(1, np.arange(n) / (rise * FS)); k = int(release * FS); env[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 1.5
        else: n = int((8 if kind == 'ring' else 2) * FS); d = np.full(n, d0); env = np.ones(n)
        env = env * level * np.maximum(d, .02) ** 1.55; where = np.clip((d - .25) / .55, 0, 1) * (len(layers) - 1)
        for i, layer in enumerate(layers):
            w = np.clip(1 - np.abs(where - i), 0, 1)
            if kind != 'long': w = np.full(n, float(round(where[0]) == i))
            if w.max() < .001: continue
            s = picks[layer]; step = 2 ** ((m + off - s['m']) / 12) * s['fs'] / FS; begin = int(.05 * s['fs']) if legato and kind == 'long' else 0
            play(out, int((t + late) * FS), s['x'][begin:], step, (env * np.sqrt(w)).astype(np.float64), max(0, s['a'] - begin), max(0, s['b'] - begin), min(.35 * s['fs'], (s['b'] - s['a']) * .4))


@functools.lru_cache(None)
def struck(pattern):
    m = re.search(r'\{(.*)\}', pattern); names = [pattern[:m.start()] + p + pattern[m.end():] for p in m[1].split(',')] if m else [pattern]
    paths = [p for n in names for p in sorted(glob.glob(f'{VSCO}/Percussion/{n}.wav'))]; assert paths, pattern
    out = []
    for p in paths: x, fs = read(p); out.append((x / measure(x, fs, 'short')[0], fs))
    return out


def strike(out, name, t, dyn, rng, end=False):
    """A stroke on something without a note. With end=True, t is when a swell reaches its peak."""
    pattern, db = PERC[name]; takes = struck(pattern); x, fs = takes[min(len(takes) - 1, int(dyn * len(takes)))] if name in ('anvil', 'gong', 'drum', 'scrape') else takes[rng.integers(len(takes))]
    if end: hop = fs // 20; e = (x[:len(x) // hop * hop].reshape(-1, hop, 2) ** 2).mean((1, 2)); t -= int(np.argmax(e)) * hop / fs
    n = int(len(x) / fs * FS) - 4; play(out, int(t * FS), x, fs / FS, np.full(n, 10 ** ((db - 24) / 20) * dyn ** 1.55), 0, 0, 1.)


# ---- The hall

def hall(seconds=2.9, seed=3):
    """The echo of a great stone hall, different in each ear: a scatter of early bounces, then a long tail whose bright part dies first."""
    rng = np.random.default_rng(seed); n = int(seconds * 1.25 * FS); t = np.arange(n) / FS; edges = [40, 140, 400, 1200, 3500, 9000]; ears = []
    for side in range(2):
        y = np.zeros(n)
        for (lo, hi), loud, long in zip(zip(edges, edges[1:]), (.8, 1, .95, .6, .28), (1.1, 1.05, 1, .75, .42)): b = sosfilt(butter(2, [lo, hi], 'bandpass', fs=FS, output='sos'), rng.normal(0, 1, n)); y += loud * b / b.std() * 10 ** (-3 * t / (seconds * long))
        y *= np.clip((t - .018) / .05, 0, 1)
        for d in np.sort(rng.uniform(.012, .085, 14)): y[int(d * FS)] += 14 * np.exp(-d * 14) * rng.choice([-1, 1])
        ears.append(y / np.sqrt((y ** 2).sum()))
    return np.array(ears).T


def mix(stems, wet=.62, seconds=2.9):
    """Seats each group in the hall. stems: {group: stereo sound}. Those further back are heard more by way of the walls."""
    n = max(len(s) for s in stems.values()) ; dry = np.zeros((n, 2)); send = np.zeros((n, 2))
    for group, s in stems.items():
        pan, back = SITS[group]; mid = s.mean(1); side = (s[:, 0] - s[:, 1]) / 2; angle = (pan * .75 + 1) * np.pi / 4; width = .55
        placed = np.stack([mid * np.cos(angle) * 1.414 + side * width, mid * np.sin(angle) * 1.414 - side * width], 1)
        if back > .6: placed = sosfilt(butter(1, 9000 - 3500 * back, fs=FS, output='sos'), placed, axis=0)
        dry[:len(s)] += placed * (1 - .45 * back); send[:len(s)] += placed * (.5 + .7 * back)
    ir = hall(seconds); echo = np.stack([fftconvolve(send[:, c] * .8 + send[:, 1 - c] * .2, ir[:, c])[:n] for c in range(2)], 1); return dry + wet * echo


def master(x, loud=-19., ceiling=.89, ride=0.):
    """Takes out rumble below hearing, opens up the top, sets the loudness, and rounds off the highest peaks without squashing the rest.
    ride (0 to 1) is a hand on the volume, slowly drawing the quietest and the loudest passages towards each other, for a room with other sounds in it."""
    from scipy.ndimage import gaussian_filter1d, maximum_filter1d, uniform_filter1d
    x = sosfiltfilt(butter(2, 28, 'highpass', fs=FS, output='sos'), x, axis=0); x = x + .7 * sosfilt(butter(1, 2200, 'highpass', fs=FS, output='sos'), x, axis=0) - .2 * sosfilt(butter(1, [220, 480], 'bandpass', fs=FS, output='sos'), x, axis=0)
    if ride:
        hop = FS // 10; p = (x[:len(x) // hop * hop].reshape(-1, hop, 2) ** 2).mean((1, 2)); p = 10 * np.log10(gaussian_filter1d(p, 25) + 1e-9); p = np.maximum(p, np.percentile(p, 97) - 26); x = x * 10 ** (-ride * np.interp(np.arange(len(x)), np.arange(len(p)) * hop + hop / 2, p - p.max()) / 20)[:, None]
    x = x * 10 ** ((loud - lufs(x)) / 20)
    hop = 48; m = len(x) // hop; peak = np.abs(x[:m * hop]).reshape(m, -1).max(1); need = np.minimum(1, ceiling / np.maximum(peak, 1e-9)); need = -maximum_filter1d(-need, 121); need = uniform_filter1d(need, 121)
    return np.clip(x * np.interp(np.arange(len(x)), np.arange(m) * hop + hop / 2, need)[:, None], -.98, .98)


def lufs(x):
    """Loudness as heard, after ITU BS.1770."""
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); y = lfilter([1., -2., 1.], [1, -1.99004745483398, .99007225036621], y, axis=0)
    hop = int(.1 * FS); p = (y[:len(y) // hop * hop].reshape(-1, hop, 2) ** 2).mean(1).sum(1); p = np.convolve(p, np.ones(4) / 4, 'valid') + 1e-12; g = p[-.691 + 10 * np.log10(p) > -70]; g = g[g > .1 * g.mean()]; return -.691 + 10 * np.log10(g.mean())
