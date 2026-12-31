import { ShowSounds } from './show-sounds.js';

const CHUFF = 2.7, some = (a, b) => a + Math.random() * (b - a); // metres the train goes between two of them

/** What is heard on the train that carries you round the town, at the crash, and up among the birds. */
export class RideSounds extends ShowSounds {
  constructor(sound) { super(sound); this.gone = 0; this.nextCry = 3; const { s } = this; this.loops = { roll: this.loop(s.brown, 'lowpass', 130, 0.8), wind: this.loop(s.white, 'bandpass', 500, 0.6), sing: this.loop(s.white, 'bandpass', 2900, 7) }; }

  loop(buffer, type, freq, q) { const { c } = this, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buffer; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.out); s.start(0, Math.random() * 2); return { s, f, g }; }

  /** Two blasts of the whistle, close by. `loud`: of 1. */
  whistle(loud = 1, delay = 0) { for (const [f, v] of [[587, 0.13], [698, 0.11], [880, 0.08], [1174, 0.03]]) for (const [at, len] of [[0, 0.7], [0.95, 2.2]]) this.note('triangle', f * 0.985, f * (at ? 0.95 : 1), v * loud, len, 0, delay + at, 0.09); this.puff(this.s.white, 'bandpass', 2300, 1900, 0.09 * loud, 3, 0, delay, 0.15); }
  /** Climbing aboard: a foot on the iron, then the steam let in. */
  board() { this.puff(this.s.brown, 'lowpass', 420, 120, 0.9, 0.16, 0); this.note('triangle', 210, 180, 0.05, 0.5, 0, 0, 0.002); this.puff(this.s.white, 'highpass', 2600, 4200, 0.16, 2.6, -0.4, 0.5, 0.2); this.puff(this.s.white, 'highpass', 2900, 4600, 0.16, 2.6, 0.4, 0.8, 0.2); }
  /** It breathes in, and out, all along its length. */
  breathe() { const { white, brown } = this.s; this.puff(white, 'bandpass', 380, 900, 0.16, 1.5, -0.2, 0, 0.7); this.puff(white, 'bandpass', 700, 240, 0.24, 1.9, 0.2, 1.6, 0.3); this.puff(brown, 'lowpass', 160, 70, 0.7, 2, 0, 1.6, 0.4); }
  /** And this is what it has instead of a whistle, from close to. */
  roar() { const { white, brown } = this.s; for (const [f, g, v] of [[74, 52, 0.3], [111, 71, 0.2], [157, 98, 0.13], [622, 370, 0.05], [940, 505, 0.035]]) this.note('sawtooth', f, g, v, 1.9, 0, 0.02 * (f % 7), 0.12); this.puff(brown, 'lowpass', 700, 90, 1.8, 1.9, 0, 0, 0.1); this.puff(white, 'bandpass', 1500, 420, 0.4, 1.8, 0, 0, 0.12); }
  chuff(k) { const side = (this.odd = !this.odd) ? 0.3 : -0.3; this.puff(this.s.white, 'bandpass', some(560, 760) + 300 * k, 260, 0.62 - 0.3 * k, 0.22 - 0.1 * k, side, 0, 0.01); this.puff(this.s.brown, 'lowpass', 190 + 80 * k, 60, 1.1 - 0.4 * k, 0.24 - 0.1 * k, side * 0.5, 0, 0.008); }

  /** Every frame of the ride: `going` is { speed, s, on }, metres a second and metres. */
  ride({ speed, s, on }) {
    const now = this.c.currentTime, k = Math.min(1, speed / 65), { roll, wind, sing } = this.loops, set = (p, v, slow = 0.12) => p.setTargetAtTime(v, now, slow); set(roll.g.gain, on ? 0.14 + 0.5 * k : 0); set(roll.f.frequency, 110 + 260 * k); set(wind.g.gain, on ? 0.2 * k ** 1.6 : 0.03); set(wind.f.frequency, 380 + 900 * k); set(sing.g.gain, on ? 0.09 * k * k : 0); set(sing.f.frequency, 2300 + 1500 * k);
    if (!on) return; const apart = CHUFF * (1 + 1.6 * k); // no more than ten or so a second, however fast it goes
    if (s - this.gone > apart || s < this.gone) { this.gone = s; this.chuff(k); } if (k > 0.3 && Math.floor(s / 90) !== this.blown) { if (this.blown !== undefined && Math.floor(s / 90) % 4 === 0) this.whistle(0.55); this.blown = Math.floor(s / 90); }
  }

  /** Off the rails and through the wall. */
  crash() {
    const { white, brown } = this.s; this.puff(brown, 'lowpass', 520, 30, 2.6, 2.4, 0, 0, 0.002); this.puff(white, 'lowpass', 4200, 180, 0.8, 0.9, 0, 0, 0.002); this.note('sine', 84, 30, 0.8, 1.7, 0, 0, 0.003); for (let i = 0; i < 34; i++) { const at = 2.6 * Math.random() ** 1.6; this.puff(brown, 'bandpass', some(240, 900), 120, 0.7 * (1 - at / 3), some(0.08, 0.25), some(-0.8, 0.8), at); this.ping(some(900, 3600), 0.035 * (1 - at / 3), some(0.2, 0.8), some(-0.8, 0.8), at + 0.1); }
    this.puff(white, 'bandpass', 500, 2600, 0.22, 4.5, 0, 0.7, 2.2); this.wings(0);
  }

  /** One of the birds round you says so. */
  cry() {
    const kind = Math.floor(Math.random() * 3), pan = some(-0.8, 0.8), v = some(0.06, 0.13), one = (f0, f1, len, at, a = 1) => { this.note('sine', f0, f1, v * a, len, pan, at, 0.02); this.note('sawtooth', f0, f1, v * a * 0.22, len, pan, at, 0.02); };
    if (kind === 0) { one(2300, 1750, 0.55, 0); for (let i = 0; i < 4; i++) one(1850 + i * 40, 2150 + i * 30, 0.13, 0.55 + i * 0.14, 0.7); } else if (kind === 1) for (let i = 0; i < 3; i++) one(1480, 960, 0.26, i * 0.3); else one(2550, 1350, 0.9, 0);
  }
  /** Every frame of the flight. `day`: how much of it is left. */
  fly(dt, day) { if ((this.nextCry -= dt) > 0) return; this.nextCry = some(2.5, 6) * (day > 0.3 ? 1 : 2.5); if (Math.random() < 0.6) this.cry(); else for (let i = 0; i < 5; i++) this.puff(this.s.brown, 'lowpass', 520, 160, 0.34, 0.12, some(-0.7, 0.7) * (i ? 0.2 : 1), i * 0.19, 0.03); }

  stop(s = 1.5) { super.stop(s); setTimeout(() => { for (const { s: q } of Object.values(this.loops)) try { q.stop(); } catch { /* already gone */ } }, s * 1000 + 300); }
}
