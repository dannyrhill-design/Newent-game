"""The Forsaken's laugh: a man laughing, recorded by an actor, and brought down to where the Forsaken's voice is.

Played slower, which makes his chest bigger and the strokes further apart, and then his throat alone lower still. Nothing else is done to
it but a little of the hall he sits in. The recordings are from the ESC-50 collection, cut from Freesound (see RECORDINGS; credited in the game).
Usage: laugh_real.py <folder with the recordings> <folder to write to>: 48 kHz."""
import os, sys
import numpy as np, soundfile as sf, pyworld as pw
from scipy.signal import butter, fftconvolve, resample, sosfiltfilt
FS = 48000
RECORDINGS = {  # file in ESC-50: (whose, licence, seconds used)
    '4-132803-A-26.wav': ('evil laugh-07 by Nanakisan, freesound.org/s/132803', 'CC BY 3.0', (0, 2.62)),
    '3-132747-A-26.wav': ('evil laugh-04 by Nanakisan, freesound.org/s/132747', 'CC BY 3.0', (0, 2.9)),
    '4-167571-A-26.wav': ('evil-laugh by dlovere, freesound.org/s/167571', 'CC0', (0, 2.3))}
LAUGHS = {'a': ('4-132803-A-26.wav', 1.36, 98), 'b': ('3-132747-A-26.wav', 1.42, 92), 'c': ('4-167571-A-26.wav', 1.22, 88)}   # how much slower; the middle of his pitch afterwards, in hertz


def laugh(folder, name, low=(70, 480)):
    file, slow, pitch = LAUGHS[name]; x, fs = sf.read(f'{folder}/{file}' if os.path.exists(f'{folder}/{file}') else f'{folder}/{file.replace("-26", "")}'); x = x if x.ndim == 1 else x.mean(1); a, z = RECORDINGS[file][2]; x = x[int(a * fs):int(z * fs)].astype(float)
    x = resample(np.concatenate([np.zeros(fs // 10), x]), int((len(x) + fs // 10) * slow * FS / fs)); f0, t = pw.harvest(x.copy(), FS, f0_floor=low[0], f0_ceil=low[1]); f0 = pw.stonemask(x, f0, t, FS); loud = np.array([np.abs(x[max(0, int(s * FS) - 480):int(s * FS) + 480]).max() for s in t]); v = (f0 > 0) & (loud > .08 * loud.max()); mid = np.median(f0[v])
    far = np.where(v, np.log2(np.maximum(f0, 1) / mid), 0); far = np.where(np.abs(far) > .75, 0, far); new = np.where(v, pitch * 2 ** (.7 * far), 0.)                   # where the reading jumps an octave it is wrong
    y = pw.synthesize(new, pw.cheaptrick(x, np.where(v, f0, 0), t, FS), pw.d4c(x, np.where(v, f0, 0), t, FS), FS)[:len(x)]
    y = sosfiltfilt(butter(2, 60, 'highpass', fs=FS, output='sos'), y); y += .5 * sosfiltfilt(butter(1, [90, 260], 'bandpass', fs=FS, output='sos'), y); g = np.random.default_rng(3); n = int(1.1 * FS); room = g.normal(0, 1, n) * np.exp(-np.arange(n) / FS * 6.5); room = sosfiltfilt(butter(2, [200, 3800], 'bandpass', fs=FS, output='sos'), room); room /= np.sqrt((room ** 2).sum())
    y = np.concatenate([y, np.zeros(int(.5 * FS))]); y = y + .16 * fftconvolve(y, room)[:len(y)]; on = np.flatnonzero(np.abs(y) > .01 * np.abs(y).max()); y = y[max(0, on[0] - 480):on[-1]]; f = int(.06 * FS); y[-f:] *= np.linspace(1, 0, f); return np.tanh(1.3 * y / np.abs(y).max()) * .75


if __name__ == '__main__':
    folder, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
    for name in LAUGHS: x = laugh(folder, name); sf.write(f'{out}/{name}.wav', x, FS, subtype='PCM_24'); print(name, f'{len(x) / FS:.2f} s')
