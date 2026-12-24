import { melody, pitch } from './songs.js';

/**
 * A fairground organ that has stood out in the rain for years. It makes up a waltz as it goes, but some pipes are
 * dead, the rest have drifted out of tune, it sometimes sticks and plays a bar again, and it is driven by the
 * carousel: turn slower and it drags and sinks, stop and it wheezes out.
 */
const WALTZ = [[[0, 1], [1, 1], [2, 1]], [[0, 2], [2, 1]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1]], [[0, 1.5], [1.5, 0.5], [2, 1]]];
const GROUNDS = [[0, 0, 4, 4, 1, 4, 0, 0], [0, 3, 0, 4, 0, 3, 4, 0], [5, 1, 4, 0, 5, 1, 4, 0], [3, 0, 4, 0, 3, 0, 1, 4]];
const BEAT = 0.42; // seconds, at full speed

/** Eight bars of waltz: [{ step, beat, len, part }] for each bar. */
export function waltz(r) {
  const ground = GROUNDS[Math.floor(r() * GROUNDS.length)], tune = melody(r, ground, WALTZ, 7, 15);
  return ground.map((root, b) => [
    { step: root - 7, beat: 0, len: 0.9, part: 'bass' }, ...[1, 2].flatMap((beat) => [0, 2, 4].map((d) => ({ step: root + d, beat, len: 0.4, part: 'chord' }))),
    ...tune[b].map(([step, beat, len]) => ({ step, beat, len: len * 0.9, part: 'tune' })),
  ]);
}

export class Organ {
  constructor(ctx, out, random = Math.random) {
    this.ctx = ctx; this.random = random; this.bars = []; this.beat = 0; this.last = null; this.speed = 0; this.pipes = new Map();
    this.gain = ctx.createGain(); this.gain.gain.value = 0; this.far = ctx.createBiquadFilter(); this.far.type = 'lowpass'; this.far.frequency.value = 3000; this.pan = ctx.createStereoPanner(); this.gain.connect(this.far).connect(this.pan).connect(out);
    const wave = (list) => ctx.createPeriodicWave(new Float32Array(list.length + 1), Float32Array.from([0, ...list])); this.waves = { bass: wave([1, 0.3, 0.35, 0.1, 0.1]), chord: wave([1, 0.1, 0.5, 0.05, 0.25, 0, 0.1]), tune: wave([1, 0.55, 0.3, 0.3, 0.12, 0.1, 0.05, 0.05]) };
  }

  /** What is wrong with a pipe stays wrong with it. */
  pipe(midi) { if (!this.pipes.has(midi)) this.pipes.set(midi, { dead: this.random() < 0.13, cents: (this.random() - 0.5) * 44, slow: this.random() * 0.05 }); return this.pipes.get(midi); }

  /** Every frame: how loud it is and from which side (from Sound.from), how far, and how fast the carousel turns (1 is full speed). */
  update({ k, pan }, distance, speed) {
    const t = this.ctx.currentTime, dt = this.last === null ? 0 : Math.min(0.1, Math.max(0, t - this.last)); this.last = t; this.speed += (Math.min(1.5, Math.max(0, speed)) - this.speed) * (1 - Math.exp(-dt / 0.8));
    const v = distance > 90 ? 0 : k * (1 - distance / 90) * Math.min(1, this.speed * 4);
    this.gain.gain.setTargetAtTime(v, t, 0.15); this.pan.pan.setTargetAtTime(pan, t, 0.1); this.far.frequency.setTargetAtTime(700 + 3800 * Math.max(0, 1 - distance / 60), t, 0.2);
    if (this.speed < 0.04 || v < 0.002) return 0;
    const was = this.beat, now = (this.beat += (dt * this.speed) / BEAT); let count = 0;
    if (!this.bars.length) this.bars = waltz(this.random);
    for (const n of this.bars[0]) if (n.beat >= was && n.beat < now) { this.blow(n, t + 0.02); count++; }
    if (now >= 3) { this.beat = 0; if (this.random() > 0.07) this.bars.shift(); } // now and then the card sticks, and the bar comes again
    return count;
  }

  blow({ step, len, part }, t) {
    const midi = pitch(step) + (part === 'tune' ? 12 : 0), p = this.pipe(midi); if (p.dead) return;
    const c = this.ctx, sink = Math.min(1, 0.72 + 0.28 * this.speed), f = 440 * 2 ** ((midi - 69) / 12) * sink, dur = (len * BEAT) / Math.max(0.2, this.speed), g = c.createGain(), peak = { bass: 0.2, chord: 0.07, tune: 0.14 }[part];
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.03 + p.slow); g.gain.setTargetAtTime(0, t + dur, 0.04); g.connect(this.gain);
    for (const cents of part === 'tune' ? [p.cents, p.cents + 16] : [p.cents]) { const o = c.createOscillator(); o.setPeriodicWave(this.waves[part]); o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); o.detune.value = cents; o.connect(g); o.start(t); o.stop(t + dur + 0.3); }
  }
}
