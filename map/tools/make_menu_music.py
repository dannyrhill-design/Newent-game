"""The front page's music: slow, ominous and industrial, an original piece made here, sample by sample. Danny asked for
Nine Inch Nails filtered through David Bowie, so: machines, a bass torn by distortion and a drum like a door being shut, and over
them a piano with one wrong note in it, chords that turn where they shouldn't, and a long guitar that bends into its notes.

F minor, 84 beats a minute, 40 bars, 114 s. It comes up out of a hum and sinks back into it, so it can go round for ever:
  1-4 the hum and the piano      5-12 the bass, then the drum      13-20 all of it, the chords turning, the guitar
  21-24 only the machines, and the piano      25-36 all of it, harder, with the voices      37-40 the piano alone, and the hum
Usage: make_menu_music.py [wav to keep]. Writes public/sounds/menu.mp3."""
import subprocess, sys, tempfile
import numpy as np, soundfile as sf
from pathlib import Path
from scipy.signal import butter, sosfilt, fftconvolve
FS = 44100; BEAT = 60 / 84; BAR = 4 * BEAT; LONG = 40 * BAR; N = int(LONG * FS); rng = np.random.default_rng(1995)
hz = lambda n: 440 * 2 ** ((n - 69) / 12); T = lambda s: np.arange(int(s * FS)) / FS
def filt(x, f, kind='lowpass', order=2): return sosfilt(butter(order, f, kind, fs=FS, output='sos'), x, axis=0)
def put(bus, x, at, g=1., pan=0.):
    i = int(at * FS); x = x if x.ndim == 2 else np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414; n = min(len(x), N - i)
    if n > 0: bus[i:i + n] += g * x[:n]
new = lambda: np.zeros((N, 2)); noise = lambda s: rng.normal(0, 1, int(s * FS))
def saw(f, t):                                                                   # `f` may be a curve
    p = (np.cumsum(f) / FS if np.ndim(f) else f * t) % 1; dt = np.broadcast_to(np.asarray(f) / FS, t.shape); y = 2 * p - 1; a = p < dt; q = p[a] / dt[a]; y[a] -= 2 * q - q * q - 1; b = p > 1 - dt; q = (p[b] - 1) / dt[b]; y[b] -= q * q + 2 * q + 1; return y
def moving(x, cut, res=.6, step=256):
    """A filter that opens and shuts: `cut` a curve in Hz, `res` how much it sings (two one-pole pairs, a state-variable one)."""
    lo = band = 0.; y = np.empty(len(x)); g = np.tan(np.pi * np.minimum(cut, FS * .3) / FS); k = 2 - 2 * res; a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2
    for i in range(len(x)): v3 = x[i] - lo; v1 = a1[i] * band + a2[i] * v3; v2 = lo + a2[i] * band + a3[i] * v3; band = 2 * v1 - band; lo = 2 * v2 - lo; y[i] = v2
    return y
edge = lambda t, up, down: np.minimum(1, t / up) * np.clip((t[-1] - t) / down, 0, 1)

def kick(): t = T(.55); f = 41 + 150 * np.exp(-t * 34); return np.tanh(3.4 * np.sin(2 * np.pi * np.cumsum(f) / FS) * np.exp(-t * 6.5)) * .8 + filt(noise(.55), 2400) * np.exp(-t * 130) * .35
def slam():
    """The snare: a steel door, a clap of steam, and a short ugly room cut off at once."""
    t = T(.75); ring = sum(np.sin(2 * np.pi * f * t + f) * np.exp(-t * d) * a for f, d, a in ((187, 15, 1), (311, 18, .6), (463, 13, .5), (1127, 20, .35), (1871, 24, .22), (2893, 28, .15)))
    x = ring * .5 + filt(noise(.75), [500, 7500], 'bandpass') * np.exp(-t * 15) * .9; room = filt(noise(.75), [300, 4200], 'bandpass') * np.exp(-t * 2.5) * (t < .33) * .33; return np.tanh(2.3 * (x + room)) * np.clip((.37 - t) / .02, .0, 1) * .8
def clank(f, d=9.): t = T(1.1); return sum(np.sin(2 * np.pi * f * k * t + k) * np.exp(-t * d * (.6 + .4 * k)) * a for k, a in ((1, 1), (1.47, .7), (2.09, .6), (2.56, .4), (3.63, .3), (5.2, .15))) * np.minimum(1, t / .001) * .3
def tick(): t = T(.05); return filt(noise(.05), 6000, 'highpass') * np.exp(-t * 110) * .5
def steam(s): t = T(s); return filt(noise(s), [2200, 9000], 'bandpass') * edge(t, s * .75, s * .1) ** 2 * .4
def piano(n, s, hard=.7):
    t = T(s); f = hz(n); y = sum(np.sin(2 * np.pi * f * k * np.sqrt(1 + .0005 * k * k) * (1 + .0012 * (k % 2)) * t + k) * k ** (-1.9 + .6 * hard) * np.exp(-t * (.55 + .5 * k)) for k in range(1, 14) if f * k < 12000)
    return (y * .4 + filt(noise(s), 900) * np.exp(-t * 60) * .12) * edge(t, .003, .3) * hard
def growl(n, s, open_):
    """The bass: two saws and a square an octave down, torn, then shut by a filter that closes on every note."""
    t = T(s); f = hz(n); x = saw(f * 1.004, t) + saw(f * .996, t) + .8 * np.sign(np.sin(np.pi * f * t)); x = moving(np.tanh(1.7 * x), 90 + open_ * np.exp(-t * 7) + open_ * .12, .72); return np.tanh(1.5 * x) * edge(t, .004, .03)
def chord(notes, s, cut):
    """Chords from a broken string machine: the two sides never quite agree."""
    t = T(s); out = []
    for side in (-1, 1): out.append(sum(saw(hz(n) * (1 + side * .0021 + .0016 * np.sin(2 * np.pi * (.31 + .05 * i) * t + side + i)), t) for i, n in enumerate(notes)) / len(notes))
    return filt(np.stack(out, 1), cut) * edge(t, .5, .7)[:, None]
def guitar(line, s):
    """One long held guitar: it slides into each note and never lets go between them. line: (beat, note)."""
    t = T(s); pitch = np.full(len(t), float(line[0][1])); 
    for (b, n) in line[1:]: pitch += (n - pitch[-1]) * (1 / (1 + np.exp(-(t - b * BEAT - .05) * 26)))
    f = hz(pitch + .13 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / 2)); x = np.tanh(6 * (saw(f, t) * .6 + np.sin(2 * np.pi * np.cumsum(f) / FS))); x = filt(filt(x, [320, 2600], 'bandpass'), 2300); return x * edge(t, .6, 1.1) * .5
def voices(n, s):
    """Men a long way down a corridor, singing one vowel."""
    t = T(s); x = sum(saw(hz(n) * (1 + d + .003 * np.sin(2 * np.pi * (4.3 + 9 * abs(d)) * t + 40 * d)), t) for d in (-.006, -.002, .0025, .007)); return sum(filt(x, [f * .88, f * 1.12], 'bandpass') * a for f, a in ((430, 1), (760, .7), (2400, .12))) * edge(t, .9, 1.) * .5

drums, low, pad, keys, lead, machine = new(), new(), new(), new(), new(), new(); K, S, H = kick(), slam(), tick()
# the hum, all the way through: a transformer at 43.65 Hz, something turning in it, and the air of the place
t = T(LONG); turn = .55 + .45 * np.sin(2 * np.pi * t / (BAR / 2)) ** 3; hum = sum(np.sin(2 * np.pi * 43.654 * k * t + k) * a for k, a in ((1, 1), (2, .5), (3, .22), (5, .1), (7, .05))) * .16; air = filt(noise(LONG + .1)[:N], [140, 700], 'bandpass') * turn * .05
come = np.minimum(1, t / 6) * np.clip((LONG - t) / 7, 0, 1); machine += ((hum + air) * come)[:, None]
TURN = [(41, 53, 56, 60), (41, 53, 56, 60), (37, 53, 56, 61), (42, 54, 58, 61),                           # Fm, Fm, D flat, G flat: the last has no business there
        (41, 53, 56, 60), (44, 51, 56, 60), (37, 53, 56, 60), (36, 52, 55, 58)]                         # Fm, A flat, D flat major seventh, C seventh
busy = lambda b: 4 <= b < 20 or 24 <= b < 36
for b in range(40):
    at = b * BAR; root, *notes = TURN[b % 8]; hard = b >= 24
    # the piano: three notes falling, and a fourth that is wrong, different in the second of each pair
    if b < 4 or 12 <= b < 24 or b >= 28:
        fig = [(0, 72), (1.5, 68), (2.5, 65)] + ([(3.25, 66)] if b % 2 == 0 else [(3, 64)]) if b < 39 else [(0, 65), (2, 66)]
        for q, n in fig: put(keys, piano(n, 3.6, .8 if hard else .6), at + q * BEAT, .8, -.2); put(keys, piano(n - 12, 3.2, .45), at + q * BEAT + .012, .4, .25)
    if busy(b):                                                                 # the bass, in sixteenths with holes in them
        opening = 260 + 90 * (b - 4) if b < 12 else (900 if b < 20 else 1500)
        for q, l in ((0, .7), (.75, .2), (1.5, .45), (2.25, .2), (2.5, .2), (3, .2), (3.5, .45)): put(low, growl(root - 12 + (1 if q == 3.5 and b % 4 == 1 else 0) + (12 if q == 2.5 else 0), l * BEAT, opening), at + q * BEAT, .5)
    if 8 <= b < 20 or 24 <= b < 36:                                             # the drum
        for q in ((0, 1.75, 2.5) if b % 2 == 0 else (0, .75, 2.25, 3.75)): put(drums, K, at + q * BEAT, .95)
        for q in (1, 3): put(drums, S, at + q * BEAT, .8)
        if hard:
            for q in np.arange(0, 4, .25): put(drums, H, at + q * BEAT, .5 if q % 1 == .5 else .26, .3)
    if b >= 2 and b < 38:                                                       # machines: a pipe struck, a press, steam
        for q, f, p in ((2.5, 233, .7), (3.25, 349, -.7)) if b % 2 else ((1.25, 277, -.5),): put(machine, clank(f * (1 + .01 * rng.normal())), at + q * BEAT, .34 if busy(b) else .2, p)
        if b % 4 == 3: put(machine, steam(BEAT * 1.9), at + 2 * BEAT, .55, rng.uniform(-.6, .6))
    if 12 <= b < 20 or b >= 24 and b < 37: put(pad, chord([n for n in notes] + [notes[0] - 12], BAR + .7, 1500 if hard else 900), at, .55)
for b0 in (16, 28): put(lead, guitar([(0, 72), (3, 73), (4.5, 72), (8, 68), (11, 70), (12, 66), (15, 65)], 16.5 * BEAT), b0 * BAR, .62, .15)
put(lead, guitar([(0, 77), (2, 78), (3, 77), (6, 75), (8, 73), (10, 72), (12, 76), (14.5, 77)], 16.5 * BEAT), 32 * BAR, .55, -.1)
for b in range(24, 36): r, *n = TURN[b % 8]; put(pad, voices(n[0] - 0, BAR + .8), b * BAR, .9, -.4); put(pad, voices(n[2] - 12, BAR + .8), b * BAR, .8, .4)
roll = [20 + 3 + q / 4 for q in (2, 2.5, 3, 3.25, 3.5, 3.75)]                    # back in, out of the quiet
for i, b in enumerate(roll): put(drums, S, b * BAR, .2 + .09 * i)

def room(s, decay, top): t = T(s); r = filt(filt(rng.normal(0, 1, (len(t), 2)), 200, 'highpass'), top) * np.exp(-t * decay)[:, None]; return r / np.sqrt((r ** 2).sum(0))
hall, plate = room(4.5, 1.3, 3200), room(.9, 6, 5500); wet = lambda x, r, g: g * np.stack([fftconvolve(x[:, c], r[:, c])[:N] for c in (0, 1)], 1)
duck = np.ones(N); hits = [b * BAR + q * BEAT for b in range(40) if 8 <= b < 20 or 24 <= b < 36 for q in ((0, 1.75, 2.5) if b % 2 == 0 else (0, .75, 2.25, 3.75))]
for h in hits: i = int(h * FS); u = T(.4); j = min(N, i + len(u)); duck[i:j] = np.minimum(duck[i:j], (1 - .5 * np.exp(-u * 12))[:j - i])
torn = filt(filt(np.tanh(7 * low), [900, 5200], 'bandpass'), 7000) * .3                                 # the edge of it, heard even on a phone
mix = (.9 * low + torn + .8 * pad + wet(pad, hall, .3) + .55 * lead + wet(lead, hall, .4)) * duck[:, None] + .85 * keys + wet(keys, hall, .5) + .9 * drums + wet(drums, plate, .16) + machine + wet(machine, hall, .35)
mix = filt(mix, 28, 'highpass'); mix += .9 * filt(mix, 1700, 'highpass', 1); mix = np.tanh(mix / np.percentile(np.abs(mix), 99.5) * .95) * (np.minimum(1, t / .5) * np.clip((LONG - t) / 1.2, 0, 1))[:, None]; mix *= .85 / np.abs(mix).max()
out = Path(__file__).parent.parent / 'public/sounds/menu.mp3'
with tempfile.NamedTemporaryFile(suffix='.wav') as f: sf.write(f.name, mix, FS); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-b:a', '144k', str(out)], check=True)
if len(sys.argv) > 1: sf.write(sys.argv[1], mix, FS)
rms = lambda a, b: 20 * np.log10(np.sqrt((mix[int(a * BAR * FS):int(b * BAR * FS)] ** 2).mean()) + 1e-9)
print(f'{LONG:.2f} s, {out.stat().st_size // 1024} kB; loudness by part (dB):', [round(rms(*p), 1) for p in ((0, 4), (4, 8), (8, 12), (12, 16), (16, 20), (20, 24), (24, 28), (28, 36), (36, 40))])
for n, x in dict(drums=drums, low=low, pad=pad, keys=keys, lead=lead, machine=machine).items(): print(n, round(20 * np.log10(np.sqrt((x[int(28 * BAR * FS):int(32 * BAR * FS)] ** 2).mean()) + 1e-9), 1))
