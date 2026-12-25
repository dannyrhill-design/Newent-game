/** The sounds of the ending, made as you listen like all the others (see audio.js, whose `burst` and `slide` they are built from). */
export class EndingSounds {
  constructor(sound) { this.s = sound; }
  get on() { return !!this.s.ctx; }

  /** The door coming up: the bed of the lake grinding, water falling off it for as long as it takes, and three deep notes. */
  rise(at, seconds) {
    if (!this.on) return; const { s } = this, k = 0.45 + 0.55 * s.from(at.x, at.z).k, { pan } = s.from(at.x, at.z);
    s.burst(s.brown, 'lowpass', 55, 120, 2.6 * k, seconds + 2, pan * 0.4, 2.5); s.burst(s.brown, 'bandpass', 160, 90, 1.5 * k, seconds, pan * 0.6, 1.5, 0.8); s.burst(s.white, 'bandpass', 900, 1500, 0.32 * k, seconds + 1, pan, 3, 1);
    for (let i = 0; i < 26; i++) s.burst(s.brown, 'bandpass', 220 + Math.random() * 260, 90, 0.9 * k, 0.18 + Math.random() * 0.3, pan, 0.006, 0.6 + Math.random() * (seconds - 1.6)); // stone on stone
    for (let i = 0; i < 40; i++) s.burst(s.white, 'bandpass', 1300 + Math.random() * 2600, 800, 0.08 * k, 0.1, pan + Math.random() * 0.4 - 0.2, 0.004, 1.5 + Math.random() * seconds);
    [[55, 0.5], [82.4, 0.28], [110, 0.2]].forEach(([f, v], i) => { s.slide('sine', f, f * 1.004, v * k, 7, pan * 0.3, 1 + i * 3, 2); s.slide('triangle', f * 2, f * 2.01, v * 0.12 * k, 6, pan * 0.3, 1.2 + i * 3, 2); }); s.burst(s.brown, 'lowpass', 160, 38, 3 * k, 2.2, pan * 0.5, 0.01, seconds - 0.2);
  }

  /** The bell showing itself: a few small notes going up. */
  appear() { if (this.on) [587, 740, 880, 1175, 1480].forEach((f, i) => { this.s.slide('sine', f, f, 0.05, 1.8, 0, i * 0.16, 0.01); this.s.slide('sine', f * 2.76, f * 2.76, 0.01, 0.8, 0, i * 0.16, 0.004); }); }

  /** Two strokes on the ferry bell, and the answer from across the water. */
  bell(at) {
    if (!this.on) return; const { s } = this, { k, pan } = s.from(at.x, at.z), strike = (delay, v, base) => { for (const [r, a, d] of [[0.5, 0.05, 5], [1, 0.16, 4.2], [1.19, 0.08, 3], [1.5, 0.05, 2.4], [2, 0.09, 2], [2.66, 0.05, 1.2], [3.9, 0.03, 0.6]]) s.slide('sine', base * r, base * r * 0.999, a * v, d, pan, delay, 0.003); s.burst(s.white, 'bandpass', 4200, 2600, 0.12 * v, 0.03, pan, 0.001, delay); };
    strike(0, k, 698); strike(0.62, 0.8 * k, 698); strike(2.6, 0.12, 349);
  }

  /** One stroke, when the bell sounds by itself. It carries across the lake and gets louder as you come near; `heard` is how many metres off it dies away. */
  toll(at, d, heard) {
    if (!this.on || d > heard) return; const { s } = this, { k, pan } = s.from(at.x, at.z), v = (0.13 * (1 - d / heard) + 0.5 * k); for (const [r, a, t] of [[0.5, 0.05, 4.4], [1, 0.16, 3.6], [1.19, 0.06, 2.4], [2, 0.07, 1.6], [2.66, 0.03 * k, 0.9]]) s.slide('sine', 698 * r, 698 * r * 0.999, a * v, t, pan, 0, 0.003);
  }

  /** A steam organ at the fair, a long way off: the clowns' march, Julius Fučík's of 1897. `d`: metres to it. */
  circus(at, d) {
    if (!this.on) return; const { s } = this, { k, pan } = s.from(at.x, at.z), v = 0.012 + 0.05 * k + 0.02 * Math.max(0, 1 - d / 260), S = 0.115;
    [76, 75, 76, 75, 74, 73, 74, 73, 72, 71, 70, 71, 70, 69, 68, 67].forEach((n, i) => { const f = 440 * 2 ** ((n - 69 + (i % 5 ? 0 : 0.12)) / 12); s.slide('triangle', f, f, v, 0.2, pan, i * S, 0.012); s.slide('square', f * 2, f * 2, v * 0.12, 0.14, pan, i * S, 0.01); }); for (let i = 0; i < 8; i++) { const f = i % 2 ? 196 : 98 * [1, 0.75][(i >> 1) % 2]; s.slide('triangle', f, f, v * 1.1, 0.16, pan, i * 2 * S, 0.01); }
  }

  /** The great leaves on their hinges. */
  leaves(at, open) {
    if (!this.on) return; const { s } = this, f = s.from(at.x, at.z), k = 0.25 + 0.75 * f.k; if (!open) { s.burst(s.brown, 'lowpass', 240, 45, 3 * k, 1.6, f.pan, 0.004, 2.25); s.burst(s.brown, 'lowpass', 900, 120, 1.2 * k, 0.2, f.pan, 0.002, 2.25); }
    s.burst(s.brown, 'lowpass', 130, 70, 1.2 * k, 2.6, f.pan, 0.5); for (let i = 0; i < 9; i++) s.slide('sawtooth', 62 + Math.random() * 34, 48 + Math.random() * 50, 0.05 * k, 0.24 + Math.random() * 0.35, f.pan, Math.random() * 2, 0.08);
  }

  /** The pole going in, and the water running off it as it comes out. */
  pole(at, into) { if (!this.on) return; const { s } = this, { k, pan } = s.from(at.x, at.z); if (into) { s.burst(s.white, 'bandpass', 900, 380, 0.3 * k, 0.28, pan, 0.01); s.burst(s.brown, 'lowpass', 420, 120, 0.8 * k, 0.3, pan, 0.01, 0.05); s.burst(s.brown, 'lowpass', 180, 70, 0.6 * k, 1.7, pan, 0.5, 0.3); } else for (let i = 0; i < 9; i++) s.burst(s.white, 'bandpass', 1500 + Math.random() * 1900, 900, 0.07 * k, 0.05, pan, 0.003, Math.random() * 0.9); }

  /** Stepping onto the boat or off it. */
  step() { if (this.on) this.s.close(() => { const { s } = this; s.burst(s.brown, 'lowpass', 300, 70, 1.3, 0.24); s.burst(s.white, 'bandpass', 700, 300, 0.14, 0.7, 0, 0.12, 0.1); s.creak(0.05, 0); }); }

  /** The bottom of his throat: no. Or a grunt that will do. */
  grunt(yes) { if (!this.on) return; const { s } = this; for (const [f, d] of yes ? [[78, 0]] : [[92, 0], [70, 0.42]]) { s.slide('sawtooth', f, f * (yes ? 1.18 : 0.74), 0.14, 0.34, 0, d, 0.05); s.slide('sawtooth', f * 1.51, f * 1.2, 0.06, 0.3, 0, d, 0.05); s.burst(s.brown, 'bandpass', 420, 240, 0.8, 0.32, 0, 0.05, d); } }

  /** The cloth closing behind you. */
  curtain() { if (this.on) this.s.close(() => { const { s } = this; s.burst(s.white, 'bandpass', 500, 1500, 0.12, 1.2, 0, 0.35); s.burst(s.brown, 'lowpass', 260, 90, 0.6, 1.1, 0, 0.3); s.slide('sine', 49, 49.2, 0.3, 6, 0, 0.2, 2); }); }
}
