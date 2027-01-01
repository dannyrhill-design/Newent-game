/**
 * The tune the Beast dances to when you ask how he is: a jig in D, made up for this game. Fourteen bars of six-eight at half a
 * second to a beat, so a quaver is a sixth of a second. The steps to it are in beast/src/jig.py, which keeps the same bars: it
 * finds its feet, runs up and down with the wave, climbs for the knees, holds its breath for the leap, and has the last word.
 * TUNE and BASS: [quavers from the start, note (60 is middle C), how many quavers long]. STAMP and CLAP: in quavers.
 */
export const QUAVER = 1 / 6, LONG = 14;
const bars = [[62, 0, 66, 69, 0, 66], [67, 0, 71, 69, 66, 62], [64, 0, 67, 71, 0, 67], [69, 73, 76, 74, 69, 66], [66, 69, 74, 78, 74, 69], [67, 71, 74, 79, 74, 71], [69, 73, 76, 81, 79, 76], [78, 76, 74, 73, 71, 69], [74, 78, 81, 78, 74, 78], [79, 83, 79, 78, 81, 78], [76, 79, 83, 81, 85, 88], [90, 0, 0, 0, 0, 62], [86, 0, 0, 0, 0, 0], [0, 81, 81, 83, 0, 0]];
const played = bars.flatMap((b, i) => b.map((n, k) => [i * 6 + k, n])).filter(([, n]) => n); // each note until the next, but none for longer than a breath
export const TUNE = [...played.map(([q, n], i) => [q, n, Math.min((played[i + 1]?.[0] ?? q + 2) - q, 4)]), [82, 85, 1], [83, 86, 1]].sort((a, b) => a[0] - b[0]);
export const BASS = [[50, 57], [55, 50], [52, 59], [57, 52], [50, 57], [55, 50], [57, 52], [57, 45], [50, 57], [55, 50], [57, 52], [45, 0], [38, 50]].flatMap(([a, b], i) => [[i * 6, a, i === 12 ? 6 : 2], [i * 6 + 3, b, 2]]).filter(([, n]) => n);
export const STAMP = [...[2, 4, 6, 8, 10].map((b) => b * 3), ...[17, 18, 19, 20, 21].map((b) => b * 3), 70.7]; // his feet: under each change of hip, under each knee, and down from the leap
export const CLAP = [...Array(20).keys()].map((b) => b * 3 + 3).filter((q) => q >= 15 && q < 64); // somebody by the water keeps time

/** Plays it. `sound`: the game's. Call `update` with how far the dance has got; a tune that is not called for stops by itself. */
export class JigTune {
  constructor(sound) { this.sound = sound; }

  update(t) {
    const { ctx, cabinet } = this.sound; if (!ctx) return; if (!this.out || t < this.done - 0.6) { this.stop(); this.out = ctx.createGain(); this.out.gain.value = 0.2; this.out.connect(cabinet); this.done = t; }
    const to = t + 0.25, due = (list) => list.filter(([q]) => q * QUAVER >= this.done && q * QUAVER < to), at = (q) => Math.max(ctx.currentTime, ctx.currentTime + q * QUAVER - t); // a little ahead, so that a slow picture never makes it stumble
    for (const [q, n, l] of due(TUNE)) this.fiddle(at(q), n, l * QUAVER, q % 3 === 0 ? 1 : 0.7);
    for (const [q, n, l] of due(BASS)) this.pluck(at(q), n, l * QUAVER);
    for (const [q] of due(STAMP.map((q) => [q]))) this.stamp(at(q)); for (const [q] of due(CLAP.map((q) => [q]))) this.clap(at(q)); this.done = to;
  }

  stop() { if (!this.out) return; const { out } = this, c = this.sound.ctx; this.out = null; out.gain.setTargetAtTime(0, c.currentTime, 0.05); setTimeout(() => out.disconnect(), 500); }

  voice(type, f, t, long, peak, rise, filter) {
    const c = this.sound.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + rise); g.gain.exponentialRampToValueAtTime(0.001, t + long);
    let end = g; if (filter) { end = c.createBiquadFilter(); end.type = 'lowpass'; end.frequency.value = filter; g.connect(end); } o.connect(g); end.connect(this.out); o.start(t); o.stop(t + long + 0.02); return o;
  }

  /** Two strings, not quite together, with a flick up to the note. */
  fiddle(t, n, long, loud) { const f = 440 * 2 ** ((n - 69) / 12); for (const [k, v] of [[1, 0.3], [1.006, 0.2]]) { const o = this.voice('sawtooth', f * k, t, long * 1.15 + 0.06, v * loud, 0.022, 2600 + 900 * loud); o.frequency.setValueAtTime(f * k * 0.965, t); o.frequency.linearRampToValueAtTime(f * k, t + 0.03); } }
  pluck(t, n, long) { const f = 440 * 2 ** ((n - 69) / 12); this.voice('triangle', f, t, long + 0.2, 0.75, 0.006); this.voice('triangle', f * 2, t, long * 0.6, 0.2, 0.006); }
  stamp(t) { const o = this.voice('sine', 120, t, 0.16, 1.1, 0.004); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); }
  /** A skin drum, lightly, on the second half of the beat as well. */
  clap(t) { for (const [d, v] of [[0, 0.5], [QUAVER * 2, 0.22]]) { const o = this.voice('triangle', 210, t + d, 0.11, v, 0.003, 900); o.frequency.setValueAtTime(210, t + d); o.frequency.exponentialRampToValueAtTime(140, t + d + 0.08); } }
}
