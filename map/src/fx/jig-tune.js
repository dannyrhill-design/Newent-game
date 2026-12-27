/**
 * The tune the Beast dances to when you ask how he is: a jig in D, made up for this game. Eight bars of six-eight at half a
 * second to a beat, so a quaver is a sixth of a second, and then one long last note. The steps to it are in beast/src/jig.py.
 * TUNE and BASS: [quavers from the start, note (60 is middle C), how many quavers long]. STAMP: his feet, in quavers.
 */
export const QUAVER = 1 / 6, LONG = 9;
const bars = [[66, 69, 74, 73, 69, 66], [67, 71, 74, 71, 67, 71], [69, 73, 76, 79, 76, 73], [74, 78, 81, 78, 74, 69], [71, 74, 79, 78, 79, 83], [81, 78, 74, 76, 73, 69], [71, 0, 73, 74, 0, 76], [78, 81, 85, 86, 0, 0]];
export const TUNE = bars.flatMap((b, i) => b.map((n, k) => [i * 6 + k, n, i === 7 && k === 3 ? 8 : b[k + 1] === 0 ? 2 : 1])).filter(([, n]) => n);
export const BASS = [[50, 57], [55, 50], [57, 52], [50, 57], [55, 50], [50, 57], [55, 57], [57, 50]].flatMap(([a, b], i) => [[i * 6, a, 2], [i * 6 + 3, b, i === 7 ? 6 : 2]]);
export const STAMP = [...Array(14).keys()].map((n) => n * 3 + 2.2).concat(46.6); // he lands a little before each beat, and from the big jump on the last

/** Plays it. `sound`: the game's. Call `update` with how far the dance has got; a tune that is not called for stops by itself. */
export class JigTune {
  constructor(sound) { this.sound = sound; }

  update(t) {
    const { ctx, cabinet } = this.sound; if (!ctx) return; if (!this.out || t < this.done - 0.6) { this.stop(); this.out = ctx.createGain(); this.out.gain.value = 0.2; this.out.connect(cabinet); this.done = t; }
    const to = t + 0.25, due = (list) => list.filter(([q]) => q * QUAVER >= this.done && q * QUAVER < to), at = (q) => Math.max(ctx.currentTime, ctx.currentTime + q * QUAVER - t); // a little ahead, so that a slow picture never makes it stumble
    for (const [q, n, l] of due(TUNE)) this.fiddle(at(q), n, l * QUAVER, q % 3 === 0 ? 1 : 0.7);
    for (const [q, n, l] of due(BASS)) this.pluck(at(q), n, l * QUAVER);
    for (const [q] of due(STAMP.map((q) => [q]))) this.stamp(at(q)); this.done = to;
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
}
