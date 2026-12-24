import { LINE } from '../world/grounds.js';

/** The sounds of the four places: a broken organ, owls, straw underfoot, and the train. `sound` is the game's Sound. */
const TUNE = [0, 4, 7, 12, 11, 7, 9, 5, 7, 4, 5, 2, 4, 0, 2, -5, 0, 4, 7, 12, 14, 12, 11, 7, 9, 12, 11, 9, 7, 5, 4, 2]; // a waltz of its own, in quavers
export class Haunting {
  constructor(sound) { this.s = sound; this.beat = 0; this.note = 0; this.roll = null; }

  /** Pipes worked by the turning of the carousel: slower and flatter as it runs down. */
  organ(item, speed, dt) {
    const s = this.s; if (!s.ctx || !s.ear) return; const d = Math.hypot(item.x - s.ear.x, item.z - s.ear.z), rate = Math.abs(speed) / 0.46; if (d > 75 || rate < 0.12) return;
    if ((this.beat -= dt * rate) > 0) return; this.beat = 0.29; const n = this.note++, { k, pan } = s.from(item.x, item.z), v = 0.075 * k * Math.min(1, (75 - d) / 25), sour = 0.94 + 0.06 * rate + (n % 7 === 3 ? 0.018 : 0) - (speed < 0 ? 0.05 : 0), f = 392 * 2 ** (TUNE[(speed < 0 ? 3200 - (n % 3200) : n) % TUNE.length] / 12) * sour, long = 0.3 / Math.max(0.35, rate);
    if (n % 11 !== 6) { s.slide('triangle', f, f * 0.996, v, long, pan, 0, 0.03); s.slide('square', f * 2.004, f * 1.99, v * 0.1, long * 0.9, pan, 0.01, 0.03); }
    if (n % 3 === 0) s.slide('triangle', 98 * sour * (n % 6 ? 1.5 : 1), 97 * sour * (n % 6 ? 1.5 : 1), v * 1.1, long * 1.3, pan, 0, 0.03); else if (n % 2) s.burst(s.white, 'highpass', 5200, 4200, v * 0.22, 0.05, pan);
  }

  hoot(o) {
    const s = this.s; if (!s.ctx) return; const { k, pan } = s.from(o.x, o.z), v = 0.16 * k;
    if (o.kind === 'barn') { s.burst(s.white, 'bandpass', 1700, 2900, v * 1.5, 1.25, pan, 0.25); s.slide('sawtooth', 1500, 2350, v * 0.05, 1.1, pan, 0, 0.3); return; } // barn owls scream
    const f = o.kind === 'eagle' ? 232 : 415; for (const [at, len, a] of o.kind === 'eagle' ? [[0, 0.55, 1], [0.75, 0.32, 0.6]] : [[0, 0.7, 1], [1.7, 0.12, 0.45], [1.95, 0.1, 0.4], [2.15, 1.3, 1]]) { s.slide('sine', f * 1.02, f * 0.93, v * a, len, pan, at, 0.09); s.slide('sine', f * 2.03, f * 1.86, v * a * 0.12, len, pan, at, 0.1); }
  }

  rustle(o, d) { const s = this.s; if (!s.ctx || d > 24) return; const { k, pan } = s.from(o.x, o.z); for (let i = 0; i < 5; i++) s.burst(s.white, 'bandpass', 2400 + Math.random() * 2600, 1700, 0.09 * k, 0.09 + Math.random() * 0.1, pan, 0.02, i * 0.07 + Math.random() * 0.05); }
  notice(o, d) { const s = this.s; if (!s.ctx || d > 9) return; s.slide('sine', 61, 38, 0.32, 1.5, 0, 0, 0.02); s.creak(0.05, 0); }

  place(z) { const e = this.s.ear || { x: LINE.x, z }, dz = Math.max(LINE.z0, Math.min(LINE.z1, z)) - e.z, d = Math.hypot(LINE.x - e.x, dz); return { k: 1 / (1 + (d / 22) ** 1.6), pan: (((LINE.x - e.x) * Math.cos(e.yaw || 0) - dz * Math.sin(e.yaw || 0)) / (d || 1)) * 0.8 }; }
  /** A bell on the platform, and the rails beginning to sing. */
  due() { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place(40); for (let i = 0; i < 9; i++) for (const [f, v] of [[1046, 0.07], [2637, 0.03]]) s.slide('sine', f, f * 0.998, v * k, 0.7, pan, i * 0.42, 0.003); s.burst(s.white, 'bandpass', 3100, 4300, 0.035 * k, 7.4, pan, 6.5); this.whistle(4.6, 0.35); }
  whistle(delay = 0, loud = 1) { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place(LINE.z0); for (const [f, v] of [[587, 0.13], [698, 0.11], [880, 0.08]]) for (const [at, len] of [[0, 1.5], [1.7, 2.3]]) s.slide('triangle', f * 0.985, f * (at ? 0.93 : 1), v * k * loud, len, pan, delay + at, 0.12); s.burst(s.white, 'bandpass', 2300, 1900, 0.07 * k * loud, 3.6, pan, 0.2, delay); }
  chuff(z) { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place(z); s.burst(s.white, 'bandpass', 620 + Math.random() * 120, 260, 0.75 * k, 0.21, pan, 0.012); s.burst(s.brown, 'lowpass', 190, 60, 1.2 * k, 0.24, pan, 0.008); if (Math.random() < 0.5) for (const at of [0.05, 0.13]) s.burst(s.white, 'bandpass', 1900, 900, 0.16 * k, 0.05, pan, 0.002, at); }
  through() { const s = this.s; if (!s.ctx) return; s.burst(s.white, 'lowpass', 900, 5200, 0.5, 2.6, 0, 0.7); for (let i = 0; i < 6; i++) s.slide('sine', 300 + i * 83, 240 + i * 61, 0.035, 2.8, Math.random() * 1.6 - 0.8, i * 0.12, 0.8); s.whisper(); }
  /** The weight of it on the rails, all the while it goes by. */
  rumble(train) {
    const s = this.s; if (!s.ctx) return; this.roll ??= s.loop(s.brown, 'lowpass', 130, 0.8); const t = s.ctx.currentTime; if (!train.running) { this.roll.g.gain.setTargetAtTime(0, t, 0.6); return; }
    this.roll.g.gain.setTargetAtTime(1.3 * this.place(train.at - 10).k, t, 0.15);
  }
}
