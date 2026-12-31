import { LINE, under } from '../world/line.js';

/** The sounds of the four places (the carousel's organ is in organ.js): owls, straw underfoot, and the train. `sound` is the game's Sound. */
export class Haunting {
  constructor(sound) { this.s = sound; this.roll = null; }

  hoot(o) {
    const s = this.s; if (!s.ctx) return; const { k, pan } = s.from(o.x, o.z), v = 0.16 * k;
    if (o.kind === 'barn') { s.burst(s.white, 'bandpass', 1700, 2900, v * 1.5, 1.25, pan, 0.25); s.slide('sawtooth', 1500, 2350, v * 0.05, 1.1, pan, 0, 0.3); return; } // barn owls scream
    const f = o.kind === 'eagle' ? 232 : 415; for (const [at, len, a] of o.kind === 'eagle' ? [[0, 0.55, 1], [0.75, 0.32, 0.6]] : [[0, 0.7, 1], [1.7, 0.12, 0.45], [1.95, 0.1, 0.4], [2.15, 1.3, 1]]) { s.slide('sine', f * 1.02, f * 0.93, v * a, len, pan, at, 0.09); s.slide('sine', f * 2.03, f * 1.86, v * a * 0.12, len, pan, at, 0.1); }
  }

  /** A bird of prey calling. `loud` when it is coming for you. */
  cry(q, loud) {
    const s = this.s; if (!s.ctx) return; const { k, pan } = s.from(q.x, q.z), v = (loud ? 0.16 + 0.10 * k : 0.09 * k), note = (f0, f1, len, at, a = 1) => { s.slide('sawtooth', f0, f1, v * a * 0.34, len, pan, at, 0.02); s.slide('sine', f0, f1, v * a, len, pan, at, 0.02); s.burst(s.white, 'bandpass', f0 * 1.4, f1 * 1.2, v * a * 0.5, len * 0.8, pan, 0.02, at); };
    if (q.kind === 'peregrine' || q.kind === 'goshawk' || q.kind === 'kestrel') { const f = { peregrine: 1500, goshawk: 1750, kestrel: 2700 }[q.kind], n = loud ? 7 : 4; for (let i = 0; i < n; i++) note(f * 1.08, f * 0.82, 0.11, i * 0.15, 0.7 + 0.3 * Math.sin((i / n) * 3.1)); }
    else if (q.kind === 'kite') { note(2300, 1750, 0.55, 0); for (let i = 0; i < 4; i++) note(1850 + i * 40, 2150 + i * 30, 0.13, 0.55 + i * 0.14, 0.7); } else if (q.kind === 'eagle') for (let i = 0; i < 3; i++) note(1480, 960, 0.26, i * 0.3); else note(2550, 1350, loud ? 1 : 0.8, 0);
  }
  /** Wings close over your head, and claws if it caught you. */
  swoop(q, hit) { const s = this.s; if (!s.ctx) return; s.burst(s.white, 'bandpass', 500, 1700, 0.5, 0.42, 0, 0.1); s.burst(s.brown, 'lowpass', 420, 120, 0.9, 0.4, 0, 0.05); for (let i = 0; i < 4; i++) s.burst(s.brown, 'lowpass', 620, 180, 0.7, 0.1, 0, 0.02, 0.3 + i * 0.17); if (!hit) return; s.burst(s.white, 'highpass', 2600, 4200, 0.4, 0.07, 0, 0.002); s.burst(s.white, 'bandpass', 1900, 700, 0.5, 0.2, 0, 0.004, 0.05); }

  rustle(o, d) { const s = this.s; if (!s.ctx || d > 24) return; const { k, pan } = s.from(o.x, o.z); for (let i = 0; i < 5; i++) s.burst(s.white, 'bandpass', 2400 + Math.random() * 2600, 1700, 0.09 * k, 0.09 + Math.random() * 0.1, pan, 0.02, i * 0.07 + Math.random() * 0.05); }
  caw(o) { const s = this.s; if (!s.ctx) return; const { k, pan } = s.from(o.x, o.z), n = 2 + Math.floor(Math.random() * 2), f = 520 + Math.random() * 90; for (let i = 0; i < n; i++) { s.slide('sawtooth', f, f * 0.72, 0.05 * k, 0.24, pan, i * 0.36, 0.03); s.burst(s.white, 'bandpass', 1500, 1000, 0.2 * k, 0.24, pan, 0.03, i * 0.36); } for (let i = 0; i < 7; i++) s.burst(s.brown, 'lowpass', 700, 200, 0.4 * k, 0.09, pan, 0.02, i * 0.13); }
  notice(o, d) { const s = this.s; if (!s.ctx || d > 9) return; s.slide('sine', 61, 38, 0.32, 1.5, 0, 0, 0.02); s.creak(0.05, 0); }

  place(z) { const [x, at] = LINE.put(0, z), deep = under(z, 4) ? 0.35 : 1, e = this.s.ear || { x, z: at }, dz = at - e.z, d = Math.hypot(x - e.x, dz); return { k: deep / (1 + (d / 22) ** 1.6), pan: (((x - e.x) * Math.cos(e.yaw || 0) - dz * Math.sin(e.yaw || 0)) / (d || 1)) * 0.8 }; }
  /** The rails beginning to sing where you are. */
  sing(z) { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place(z); s.burst(s.white, 'bandpass', 3100, 4300, 0.05 * k, 7.4, pan, 6.5); }
  /** The bell on the platform. */
  due() { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place((LINE.platform.z0 + LINE.platform.z1) / 2); for (let i = 0; i < 9; i++) for (const [f, v] of [[1046, 0.07], [2637, 0.03]]) s.slide('sine', f, f * 0.998, v * k, 0.7, pan, i * 0.42, 0.003); s.burst(s.white, 'bandpass', 3100, 4300, 0.035 * k, 7.4, pan, 6.5); }
  whistle(delay = 0, loud = 1, from = LINE.platform.z1) { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place(from); for (const [f, v] of [[587, 0.13], [698, 0.11], [880, 0.08]]) for (const [at, len] of [[0, 1.5], [1.7, 2.3]]) s.slide('triangle', f * 0.985, f * (at ? 0.93 : 1), v * k * loud, len, pan, delay + at, 0.12); s.burst(s.white, 'bandpass', 2300, 1900, 0.07 * k * loud, 3.6, pan, 0.2, delay); }
  /** The ghost train's brakes, which nobody has ever heard, and the sigh when it stands still. */
  brakes() { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place((LINE.platform.z0 + LINE.platform.z1) / 2), v = 0.35 + 0.65 * k; for (const [f, a] of [[1870, 0.05], [2490, 0.035], [3120, 0.02]]) s.slide('sawtooth', f, f * 0.86, a * v, 6.5, pan, 0, 1.2); s.burst(s.white, 'bandpass', 2600, 1700, 0.16 * v, 6.8, pan, 1.5); }
  halted() { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place(LINE.platform.z1), v = 0.35 + 0.65 * k; s.burst(s.brown, 'lowpass', 300, 60, 1.4 * v, 0.7, pan, 0.01); for (const at of [0.5, 2.2]) s.burst(s.white, 'highpass', 2400, 4200, 0.16 * v, 1.5, pan, 0.1, at); }
  chuff(z) { const s = this.s; if (!s.ctx) return; const { k, pan } = this.place(z); s.burst(s.white, 'bandpass', 620 + Math.random() * 120, 260, 0.75 * k, 0.21, pan, 0.012); s.burst(s.brown, 'lowpass', 190, 60, 1.2 * k, 0.24, pan, 0.008); if (Math.random() < 0.5) for (const at of [0.05, 0.13]) s.burst(s.white, 'bandpass', 1900, 900, 0.16 * k, 0.05, pan, 0.002, at); }
  through() { const s = this.s; if (!s.ctx) return; s.burst(s.white, 'lowpass', 900, 5200, 0.5, 2.6, 0, 0.7); for (let i = 0; i < 6; i++) s.slide('sine', 300 + i * 83, 240 + i * 61, 0.035, 2.8, Math.random() * 1.6 - 0.8, i * 0.12, 0.8); s.whisper(); }
  /** The weight of it on the rails, all the while it goes by. */
  rumble(train) {
    const s = this.s; if (!s.ctx) return; this.roll ??= s.loop(s.brown, 'lowpass', 130, 0.8); const t = s.ctx.currentTime; if (!train.running) { this.roll.g.gain.setTargetAtTime(0, t, 0.6); return; }
    this.roll.g.gain.setTargetAtTime(1.3 * this.place(train.at - 10).k, t, 0.15);
  }
}
