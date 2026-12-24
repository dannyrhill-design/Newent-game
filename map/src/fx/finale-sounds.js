/** Birds, wings, and the bangs of the fireworks, for the last scene. Made as you listen, from the noise that `sound` (audio.js) keeps. */
export class FinaleSounds {
  constructor(sound) { const c = (this.c = sound.ctx); this.s = sound; this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(sound.cabinet); this.nextBird = 1; const air = (this.air = c.createBufferSource()), f = c.createBiquadFilter(); this.breeze = c.createGain(); air.buffer = sound.brown; air.loop = true; f.type = 'lowpass'; f.frequency.value = 420; this.breeze.gain.value = 0.16; air.connect(f).connect(this.breeze).connect(this.out); air.start(); this.out.gain.setTargetAtTime(1, c.currentTime, 1.2); }

  to(pan) { const p = this.c.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); p.connect(this.out); return p; }
  puff(buffer, type, f0, f1, peak, dur, pan, delay = 0, attack = 0.004) { const { c } = this, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buffer; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.to(pan)); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05); }
  note(type, f0, f1, peak, dur, pan, delay = 0, attack = 0.01) { const { c } = this, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(this.to(pan)); o.start(t); o.stop(t + dur + 0.05); }

  /** The light taking you. */
  light() { [349, 440, 523, 698, 880, 1047].forEach((f, i) => this.note('sine', f, f * 1.003, 0.05, 4.5, (i - 2.5) * 0.2, i * 0.13, 1.1)); this.puff(this.s.white, 'bandpass', 600, 5200, 0.09, 3.6, 0, 0, 2.2); }

  /** A small bird says something. */
  bird() { const pan = Math.random() * 1.6 - 0.8, v = 0.018 + Math.random() * 0.03, base = 2400 + Math.random() * 1700, kind = Math.floor(Math.random() * 3); if (kind === 0) for (let i = 0, n = 3 + Math.floor(Math.random() * 5); i < n; i++) this.note('sine', base * (i % 2 ? 1.16 : 1), base * (i % 2 ? 0.98 : 1.22), v, 0.09, pan, i * 0.12); else if (kind === 1) for (let i = 0; i < 11; i++) this.note('sine', base * 1.2, base, v * 0.8, 0.05, pan, i * 0.056); else [1, 1.26, 0.84, 1.12].forEach((k, i) => this.note('sine', base * 0.62 * k, base * 0.6 * k, v * 1.2, 0.2, pan, i * 0.19, 0.03)); }

  /** A hummingbird going by. */
  hum(pan) { this.note('triangle', 96, 118, 0.05, 0.9, pan, 0, 0.3); this.note('triangle', 192, 236, 0.02, 0.9, pan, 0, 0.3); }

  /** A rocket going up, to burst `wait` seconds from now, `d` metres away. */
  rocket(wait, d, pan) { const k = 60 / (60 + d); if (Math.random() < 0.45) this.note('sine', 900, 2100, 0.035 * k, wait, pan, 0, 0.2); this.puff(this.s.white, 'bandpass', 900, 2600, 0.10 * k, wait, pan, 0, 0.3); }
  bang(s, d, pan) {
    const k = (s.big * 120) / (90 + d), late = d / 340, { white, brown } = this.s; this.puff(brown, 'lowpass', 340, 34, 1.9 * k, 1.5, pan, late, 0.003); this.puff(white, 'lowpass', 2600, 160, 0.34 * k, 0.32, pan, late, 0.002); this.puff(brown, 'lowpass', 130, 40, 0.8 * k, 3, pan * 0.4, late + 0.25, 0.15); // the bang, and the hills answering
    if (s.kind === 'crackle') for (let i = 0; i < 26; i++) this.puff(white, 'highpass', 2400 + Math.random() * 2600, 2000, 0.10 * k * Math.random(), 0.035, pan + (Math.random() - 0.5) * 0.5, late + 1.1 + Math.random() * 1.7, 0.001); if (s.kind === 'willow' || s.kind === 'palm') this.puff(white, 'highpass', 5200, 3400, 0.035 * k, 3.4, pan, late + 0.3, 0.5);
  }

  /** `day`: how much of it there is. */
  update(dt, day) { if ((this.nextBird -= dt) < 0) { this.nextBird = 0.35 + Math.random() * 1.7; if (Math.random() < day) this.bird(); } this.breeze.gain.setTargetAtTime(0.07 + 0.1 * day, this.c.currentTime, 1); }
  stop(s = 1.5) { const t = this.c.currentTime; this.out.gain.setTargetAtTime(0, t, s / 4); setTimeout(() => { try { this.air.stop(); this.out.disconnect(); } catch { /* already gone */ } }, s * 1000 + 300); }
}
