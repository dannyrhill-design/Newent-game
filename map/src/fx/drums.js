/**
 * A scarecrow is drinking your life: a machine starts up in the music, and gets busier as there is less of you left. It is a heartbeat
 * to begin with, two blows a second apart; then a steel door, pipes, and steam. It comes in on the beat as soon as you are too near,
 * and is gone about a second after you are clear.
 */
export const STEP = 0.125, STEPS = 32, AHEAD = 0.25; // seconds: sixteenths at 120 beats a minute; two bars
/** What is struck on step `n` with `life` of 100 left: [[what, how hard, higher or lower]]. */
export function struck(n, life = 100) {
  const s = n % 16, second = n % STEPS > 15, out = [];
  if (s === 0 || s === 2 || s === 10 || (second && s === 13)) out.push(['press', s === 2 || s === 13 ? 0.7 : 1]);
  if (s === 8) out.push(['door', 1]); if (s === 6 || (second && s === 11)) out.push(['pipe', 0.6, second ? 1.335 : 1]);
  if (life < 65 && s % 4 === 2) out.push(['steam', 0.5]); if (life < 35) { if (s % 2) out.push(['steam', 0.3]); if (second && s > 12) out.push(['door', 0.35 + (s - 12) * 0.12]); }
  return out;
}
export class Drums {
  /** `music`: fx/music.js, whose instruments these borrow. */
  constructor(music) {
    const c = (this.c = music.ctx), gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; }; this.m = music; this.on = false; this.next = 0; this.n = 0; this.clear = 0;
    const torn = c.createWaveShaper(); torn.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3.2)); this.in = gain(0.9); this.out = gain(0); this.in.connect(torn).connect(this.out); this.out.connect(music.town); const far = gain(0.16); this.out.connect(far).connect(music.far);
  }
  /** Every frame: whether it is happening, and how much life there is. */
  update(on, life) {
    const { c } = this, t = c.currentTime;
    if (on !== this.on) { this.on = on; const g = this.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(on ? 0.6 : 0, t, on ? 0.03 : 0.3); if (on && t > this.clear) { this.n = 0; this.next = t + 0.03; } if (!on) this.clear = t + 1.4; }
    if (!on && t > this.clear) return; if (this.next < t) this.next = t + 0.02; // the page was asleep
    for (; this.next < t + AHEAD; this.next += STEP, this.n++) for (const [what, hard, k] of struck(this.n, life)) this[what](this.next, hard, k);
  }
  press(t, v) { this.m.thump(t, 150, 43.65, 0.5, 0.95 * v, this.in); this.m.puff(t, 'lowpass', 1800, 0.6, 0.03, 0.5 * v, this.in); }
  door(t, v) { const { m } = this; m.puff(t, 'bandpass', 1500, 0.5, 0.17, 1.1 * v, this.in); m.thump(t, 260, 174.6, 0.22, 0.35 * v, this.in); this.ring(t, 311, 0.3, 0.16 * v); this.ring(t, 1127, 0.2, 0.09 * v); }
  pipe(t, v, k = 1) { for (const [f, a] of [[349.2, 0.2], [513, 0.14], [894, 0.1], [1268, 0.06]]) this.ring(t, f * k, 0.5, a * v); }
  steam(t, v) { this.m.puff(t, 'highpass', 5200, 0.5, 0.035, 0.5 * v, this.in); }
  ring(t, f, len, peak) { const g = this.m.struck(t, 0.002, len, peak); g.connect(this.in); this.m.tone('sine', f, t, t + len * 1.6, g); }
}
