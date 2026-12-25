export const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/**
 * Every instrument in the game's music, played as (hertz, when, seconds, how hard, where to). All of them are
 * synthesised, so there are no recordings to license or download.
 */
export class Instruments {
  constructor(ctx, random = Math.random) {
    this.ctx = ctx; this.random = random; this.kept = new Map();
    // slow waver, as from an old tape machine, and a faster one for the voices
    this.waver = this.wobble(0.19, 4); this.vibrato = this.wobble(4.6, 7);
    const wave = (list) => ctx.createPeriodicWave(new Float32Array(list.length + 1), Float32Array.from([0, ...list]));
    this.waves = { piano: wave([1, 0.42, 0.16, 0.1, 0.05, 0.03, 0.012]), organ: wave([1, 0.5, 0.08, 0.22, 0, 0.05, 0, 0.06]), reed: wave([1, 0.12, 0.3, 0.05, 0.1, 0.02, 0.03]) };
    this.breath = this.hiss(5);
  }

  filter(type, frequency, q = 0.5) { const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = q; return f; }

  /** A slow wobble: `depth` is hundredths of a semitone for pitch, seconds for a delay. */
  wobble(rate, depth) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); o.start(); return g; }

  hiss(seconds) { const c = this.ctx, b = c.createBuffer(1, Math.round(seconds * c.sampleRate), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = this.random() * 2 - 1; return b; }

  /** The echo of a big stone space: noise that dies away and grows duller as it goes. */
  space(seconds, decay) {
    const c = this.ctx, n = Math.round(seconds * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate), soft = Math.round(0.06 * c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const k = i / n, dull = 0.03 + 0.5 * (1 - k) ** 3; l += ((this.random() * 2 - 1) - l) * dull; d[i] = l * Math.min(1, i / soft) * Math.exp(-decay * 2.9 * k) * (1 - k); } }
    return b;
  }

  /** One oscillator, wavering slightly, stopped once the note is over. */
  tone(type, f, from, to, out, cents = 0, waver = this.waver) {
    const o = this.ctx.createOscillator(); typeof type === 'string' ? (o.type = type) : o.setPeriodicWave(type); o.frequency.value = f; o.detune.value = cents; waver.connect(o.detune); o.connect(out); o.start(from); o.stop(to);
    o.onended = () => { try { waver.disconnect(o.detune); } catch { /* already gone */ } o.disconnect(); }; return o;
  }

  /** Struck: up quickly, then dying away over `len`. */
  struck(t, attack, len, peak) { const g = this.ctx.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.setTargetAtTime(0, t + attack, len / 5); return g; }

  /** Swelled: in and out like breathing, `len` in all. */
  swelled(t, len, peak, rise = 0.35, fall = 0.45) { const g = this.ctx.createGain(), n = 32, up = new Float32Array(n), down = new Float32Array(n); for (let i = 0; i < n; i++) { up[i] = peak * (0.5 - 0.5 * Math.cos((Math.PI * i) / (n - 1))); down[n - 1 - i] = up[i]; } g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(up, t, len * rise); g.gain.setValueCurveAtTime(down, t + len * (1 - fall), len * fall); return g; }

  piano(f, t, len, vel, out) {
    const g = this.struck(t, 0.018, len, vel * 0.2), lid = this.filter('lowpass', 900 + vel * 1500); lid.frequency.setValueAtTime(900 + vel * 1500, t); lid.frequency.setTargetAtTime(420, t + 0.05, len / 6); lid.connect(g).connect(out);
    this.tone(this.waves.piano, f, t, t + len * 1.6, lid, -2); this.tone(this.waves.piano, f, t, t + len * 1.6, lid, 3);
    const felt = this.ctx.createBufferSource(), soft = this.filter('lowpass', 420), fg = this.struck(t, 0.006, 0.25, vel * 0.05); felt.buffer = this.breath; felt.connect(soft).connect(fg).connect(out); felt.start(t, this.random() * 4, 0.4);
  }

  keys(f, t, len, vel, out) { // a bell-like overtone that fades first, then a round, slightly out of tune body
    const g = this.struck(t, 0.012, len, vel * 0.17); g.connect(out); const body = this.tone('sine', f, t, t + len * 1.6, g, -5), m = this.ctx.createGain(); this.tone('sine', f, t, t + len * 1.6, g, 6);
    m.gain.setValueAtTime(f * vel * 1.6, t); m.gain.setTargetAtTime(f * 0.12, t, len / 9); this.tone('sine', f, t, t + len * 1.6, m); m.connect(body.frequency);
  }

  glass(f, t, len, vel, out) { for (const [k, v, d] of [[1, 0.13, 1], [2.756, 0.035, 0.45], [5.4, 0.01, 0.2]]) { const g = this.struck(t, 0.03, len * d, v * vel); g.connect(out); this.tone('sine', f * k, t, t + len * d * 1.6, g, (this.random() - 0.5) * 6); } }

  /** A drop falling in: the pitch swoops up as the bubble closes, and lands on the note. Often a smaller one follows. */
  drop(f, t, len, vel, out) {
    const plop = (at, note, v) => {
      const g = this.struck(at, 0.004, len, v), o = this.tone('sine', note, at, at + len * 1.6, g), h = this.struck(at, 0.002, len * 0.12, v * 0.3); g.connect(out); h.connect(out);
      o.frequency.setValueAtTime(note * 0.5, at); o.frequency.exponentialRampToValueAtTime(note, at + 0.055); const s = this.tone('sine', note * 2, at, at + len * 0.4, h); s.frequency.setValueAtTime(note * 1.2, at); s.frequency.exponentialRampToValueAtTime(note * 2, at + 0.03);
    };
    plop(t, f, vel * 0.2); if (this.random() < 0.45) plop(t + 0.09 + this.random() * 0.08, f * 2, vel * 0.07);
  }

  /** One note of a run: soft and round, bending slightly into place. */
  ripple(f, t, len, vel, out) { const g = this.struck(t, 0.022, len, vel * 0.13); g.connect(out); const o = this.tone('sine', f, t, t + len * 1.6, g); o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09); const h = this.struck(t, 0.01, len * 0.3, vel * 0.03); h.connect(out); this.tone('sine', f * 3, t, t + len * 0.6, h); }

  /** A long note from below the surface, its brightness rolling like a slow swell. */
  deep(f, t, len, vel, out) {
    const g = this.swelled(t, len, vel * 0.075), lid = this.filter('lowpass', 300, 3); lid.frequency.setValueAtTime(260, t); let at = t, up = true; while ((at += 1.8 + this.random() * 1.6) < t + len) { lid.frequency.linearRampToValueAtTime(up ? 700 + this.random() * 500 : 260 + this.random() * 120, at); up = !up; }
    lid.connect(g).connect(out); for (const d of [-6, 6]) this.tone('sawtooth', f, t, t + len, lid, d);
  }

  /** Small waves on the bank: hiss that rises and falls unevenly, with a trickle of tiny bubbles. */
  lapping(f, t, len, vel, out) {
    const all = this.swelled(t, len, vel, 0.3, 0.35), s = this.ctx.createBufferSource(), low = this.filter('bandpass', 420, 0.8), high = this.filter('bandpass', 1500, 0.7), wave = this.ctx.createGain(), wash = this.ctx.createGain(); s.buffer = this.breath; s.loop = true; all.connect(out);
    wave.gain.value = wash.gain.value = 0; wave.gain.setValueAtTime(0.03, t); wash.gain.setValueAtTime(0.004, t); low.frequency.setValueAtTime(380, t);
    for (let at = t; at < t + len - 2.5;) { const rise = 0.35 + this.random() * 0.5, fall = 0.9 + this.random() * 1.1, k = 0.5 + this.random() * 0.5; wave.gain.linearRampToValueAtTime(0.3 * k, at + rise); wash.gain.linearRampToValueAtTime(0.05 * k, at + rise * 1.3); low.frequency.linearRampToValueAtTime(420 + 420 * k, at + rise); at += rise + fall; wave.gain.linearRampToValueAtTime(0.03, at); wash.gain.linearRampToValueAtTime(0.004, at); low.frequency.linearRampToValueAtTime(360, at); }
    s.connect(low).connect(wave).connect(all); s.connect(high).connect(wash).connect(all); s.start(t, this.random() * 4); s.stop(t + len);
    for (let at = t + len * 0.15; at < t + len * 0.8; at += 0.12 + this.random() ** 2 * 1.6) { const n = f * 2 * [1, 1.5, 2, 3][Math.floor(this.random() * 4)] * (0.97 + this.random() * 0.06), g = this.struck(at, 0.003, 0.09 + this.random() * 0.12, 0.05 * (0.3 + this.random() * 0.7)), o = this.tone('sine', n, at, at + 0.35, g); g.connect(all); o.frequency.setValueAtTime(n * 0.75, at); o.frequency.exponentialRampToValueAtTime(n * 1.15, at + 0.07); }
  }

  /**
   * A plucked string, worked out the way a real one behaves (Karplus and Strong's method): a burst of noise going
   * round a loop as long as the string, losing its edge each time. Kept, so each note is only worked out once.
   */
  string(f, seconds, bright, hold) {
    const c = this.ctx, key = `${Math.round(f * 10)} ${seconds} ${bright}`; if (this.kept.has(key)) return this.kept.get(key);
    const rate = c.sampleRate, n = Math.round(seconds * rate), b = c.createBuffer(1, n, rate), d = b.getChannelData(0), period = rate / f - 0.5, len = Math.floor(period), frac = period - len, loss = 0.001 ** (1 / (hold * f)), line = new Float32Array(len + 1); let l = 0, peak = 0;
    for (let i = 0; i <= len; i++) { l += (this.random() * 2 - 1 - l) * bright; line[i] = l; }
    const pluck = Math.max(1, Math.round(len * 0.18)), was = line.slice(); for (let i = 0; i <= len; i++) line[i] = was[i] - was[(i + pluck) % (len + 1)]; // plucked near one end
    let mean = 0; for (const v of line) mean += v / line.length; for (let i = 0; i <= len; i++) line[i] -= mean;
    let old = 0; for (let i = 0; i < n; i++) { const j = i % (len + 1), k = (j + 1) % (len + 1), out = line[j], read = out * frac + line[k] * (1 - frac); d[i] = out; line[j] = (read + old) * 0.5 * loss; old = read; peak = Math.max(peak, Math.abs(out)); }
    for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / (0.2 * rate)) / peak;
    this.kept.set(key, b); return b;
  }

  pluck(f, t, len, peak, out, seconds, bright, hold, cut) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), lid = this.filter('lowpass', cut); s.buffer = this.string(f, seconds, bright, hold); g.gain.value = peak; g.gain.setValueAtTime(peak, t); g.gain.setTargetAtTime(0, t + len, 0.12); s.connect(lid).connect(g).connect(out); s.start(t); s.stop(t + Math.min(seconds, len + 0.8));
  }

  lute(f, t, len, vel, out) { this.pluck(f, t, len, vel * 0.5, out, 2.2, 0.45, 4.5, 1400 + vel * 3600); this.pluck(f * 1.0025, t + 0.006, len, vel * 0.26, out, 2.2, 0.45, 4, 3200); }

  nylon(f, t, len, vel, out) { this.pluck(f, t, len, vel * 0.6, out, 2.2, 0.28, 5.5, 900 + vel * 2400); }

  twang(f, t, len, vel, out) { this.pluck(f, t, len, vel * 0.8, out, 4, 0.3, 11, 2600); this.pluck(f * 1.003, t, len, vel * 0.4, out, 4, 0.3, 11, 2200); }

  upright(f, t, len, vel, out) { this.pluck(f, t, len, vel * 0.7, out, 2.2, 0.2, 4.5, 700); const g = this.struck(t, 0.012, len * 1.5, vel * 0.2); g.connect(out); this.tone('sine', f, t, t + len * 2, g); }

  bass(f, t, len, vel, out) { const g = this.swelled(t, len + 0.12, vel * 0.17, 0.05, 0.25), lid = this.filter('lowpass', 360); lid.connect(g).connect(out); this.tone('triangle', f, t, t + len + 0.12, lid, -3); this.tone('sawtooth', f, t, t + len + 0.12, lid, 4); }

  strings(f, t, len, vel, out) { const g = this.swelled(t, len, vel * 0.13, 0.22, 0.25), lid = this.filter('lowpass', 1900); lid.connect(g).connect(out); for (const d of [-10, 0, 11]) this.tone('sawtooth', f, t, t + len, lid, d, this.vibrato); }

  /** A soft, breathy singer, close to the microphone, sliding up into each note. */
  croon(f, t, len, vel, out) {
    const end = len + 0.25, rise = Math.min(0.3, 0.16 / end), g = this.swelled(t, end, vel * 0.3, rise, Math.min(0.6, 0.4 / end)); g.connect(out);
    for (const d of [-6, 6]) { const o = this.tone('sawtooth', f, t, t + end, g, d, this.vibrato); o.frequency.setValueAtTime(f * 0.965, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14); }
    const s = this.ctx.createBufferSource(), a = this.ctx.createGain(); s.buffer = this.breath; a.gain.value = 0.3; s.connect(a).connect(g); s.start(t, this.random() * 2, end);
  }

  /** A wooden recorder: nearly a pure note, with a puff of breath at the front. */
  pipe(f, t, len, vel, out) {
    const end = len + 0.06, g = this.swelled(t, end, vel * 0.15, Math.min(0.3, 0.045 / end), Math.min(0.5, 0.08 / end)); g.connect(out);
    for (const [k, v] of [[1, 1], [2, 0.09], [3, 0.13], [5, 0.02]]) { const a = this.ctx.createGain(); a.gain.value = v; a.connect(g); const o = this.tone('sine', f * k, t, t + end, a, 0, len > 0.5 ? this.vibrato : this.waver); o.frequency.setValueAtTime(f * k * 0.985, t); o.frequency.exponentialRampToValueAtTime(f * k, t + 0.05); }
    this.puff(t, 'bandpass', f * 2, 2, 0.07, vel * 0.09, out);
  }

  drone(f, t, len, vel, out) { const g = this.swelled(t, len, vel * 0.1, 0.08, 0.08), lid = this.filter('lowpass', 1300); lid.connect(g).connect(out); this.tone('sawtooth', f, t, t + len, lid, -4); this.tone(this.waves.reed, f, t, t + len, lid, 4); }

  /** A short burst of filtered noise, which is most of what a drum is. */
  puff(t, type, f, q, len, peak, out) { const s = this.ctx.createBufferSource(), b = this.filter(type, f, q), g = this.struck(t, 0.002, len * 1.6, peak); s.buffer = this.breath; s.connect(b).connect(g).connect(out); s.start(t, this.random() * 3, len * 3); }

  thump(t, from, to, len, peak, out) { const g = this.struck(t, 0.003, len, peak); g.connect(out); const o = this.tone('sine', to, t, t + len * 1.8, g); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + 0.06); }

  kick(f, t, len, vel, out) { this.thump(t, 130, 52, 0.5, vel * 0.55, out); this.puff(t, 'lowpass', 900, 0.5, 0.02, vel * 0.1, out); }

  snare(f, t, len, vel, out) { this.thump(t, 230, 175, 0.2, vel * 0.14, out); this.puff(t, 'bandpass', 1900, 0.5, 0.2, vel * 0.6, out); }

  ride(f, t, len, vel, out) { this.puff(t, 'highpass', 6500, 0.5, 0.09, vel * 0.22, out); }

  tabor(f, t, len, vel, out) { this.thump(t, 150, 96, 0.35, vel * 0.42, out); this.puff(t, 'bandpass', 700, 0.8, 0.05, vel * 0.2, out); this.puff(t + 0.004, 'highpass', 2600, 0.5, 0.05, vel * 0.03, out); }

  jingle(f, t, len, vel, out) { this.puff(t, 'bandpass', 7200, 3, 0.12, vel * 0.4, out); }

  rim(f, t, len, vel, out) { this.thump(t, 900, 780, 0.06, vel * 0.1, out); this.puff(t, 'bandpass', 2300, 1.5, 0.04, vel * 0.7, out); }

  brush(f, t, len, vel, out) { this.puff(t, 'bandpass', 4800, 0.6, 0.08, vel * 0.4, out); }

  metal(f, t, len, vel, out) { for (const [k, v, d] of [[1, 0.18, 1], [1.503, 0.07, 0.8], [2.42, 0.055, 0.6], [3.87, 0.03, 0.4], [5.31, 0.012, 0.25]]) { const g = this.struck(t, 0.05, len * d, v * vel); g.connect(out); this.tone('sine', f * k, t, t + len * d * 1.6, g, (this.random() - 0.5) * 10); } }

  pad(f, t, len, vel, out) {
    const g = this.swelled(t, len, vel * 0.13), lid = this.filter('lowpass', 300, 0.4), top = Math.min(1500, 260 + f * 2.2); lid.frequency.setValueAtTime(top * 0.5, t); lid.frequency.linearRampToValueAtTime(top, t + len * 0.45); lid.frequency.linearRampToValueAtTime(top * 0.45, t + len); lid.connect(g).connect(out);
    for (const d of [-7, 1, 8]) this.tone('sawtooth', f, t, t + len, lid, d);
  }

  organ(f, t, len, vel, out) { const g = this.swelled(t, len, vel * 0.13, 0.25, 0.35); g.connect(out); this.tone(this.waves.organ, f, t, t + len, g, -3); this.tone(this.waves.organ, f, t, t + len, g, 4); }

  choir(f, t, len, vel, out) { const g = this.swelled(t, len, vel * 0.2, 0.32, 0.5); g.connect(out); for (const d of [-11, -3, 5, 12]) this.tone('sawtooth', f, t, t + len, g, d + (this.random() - 0.5) * 4, this.vibrato); }

  reed(f, t, len, vel, out) { const g = this.swelled(t, len, vel * 0.11, 0.3, 0.55), lid = this.filter('lowpass', Math.min(2200, f * 3)); lid.connect(g).connect(out); this.tone(this.waves.reed, f, t, t + len, lid, -4); this.tone(this.waves.reed, f, t, t + len, lid, 4); }

  /** Low, with enough overtones to be heard on small speakers. */
  hum(f, t, len, vel, out) { for (const [type, k, v, rise, cents] of [['sine', 1, 0.085, 0.35, -4], ['triangle', 1, 0.05, 0.4, 5], ['sine', 2, 0.085, 0.5, 3], ['sine', 3, 0.04, 0.42, -5], ['sine', 4, 0.022, 0.55, 6]]) { const g = this.swelled(t, len, vel * v, rise, 0.4); g.connect(out); this.tone(type, f * k, t, t + len, g, cents); } }

  bowed(f, t, len, vel, out) { for (const [k, v] of [[1, 0.17], [2.01, 0.07], [2.98, 0.04], [4.12, 0.016]]) { const g = this.swelled(t + this.random() * 0.8, len * (0.7 + this.random() * 0.2), v * vel, 0.5, 0.4); g.connect(out); this.tone('sine', f * k, t, t + len, g, (this.random() - 0.5) * 8, this.vibrato); } }

  /** Breath blown across a note: noise squeezed to a narrow band, with a faint tone inside it. */
  air(f, t, len, vel, out) {
    const s = this.ctx.createBufferSource(), b1 = this.filter('bandpass', f, 45), b2 = this.filter('bandpass', f * 2, 60), g = this.swelled(t, len, vel * 1.5), q = this.ctx.createGain(); q.gain.value = 0.4; s.buffer = this.breath; s.loop = true;
    s.connect(b1).connect(g); s.connect(b2).connect(q).connect(g); g.connect(out); s.start(t, this.random() * 4); s.stop(t + len);
    const h = this.swelled(t, len, vel * 0.08); h.connect(out); this.tone('sine', f, t, t + len, h, -3); this.tone('triangle', f, t, t + len, h, 4);
  }

  // ---- the club band

  clap(f, t, len, vel, out) { for (const late of [0, 0.011, 0.024]) this.puff(t + late, 'bandpass', 1500, 1.2, 0.05, vel * 0.5, out); }

  /** A drum machine's bass drum, tight and clicking. */
  boom(f, t, len, vel, out) { this.thump(t, 190, 50, 0.34, vel * 0.7, out); this.puff(t, 'bandpass', 3200, 0.8, 0.012, vel * 0.3, out); }

  /** Its snare: short, dry and high. */
  crack(f, t, len, vel, out) { this.thump(t, 330, 215, 0.1, vel * 0.26, out); this.puff(t, 'bandpass', 2400, 0.4, 0.09, vel * 0.8, out); }

  hat(f, t, len, vel, out) { this.puff(t, 'highpass', 8200, 0.7, 0.03, vel * 0.8, out); }

  open(f, t, len, vel, out) { this.puff(t, 'highpass', 7400, 0.7, 0.16, vel * 0.55, out); }

  /** A knock on wood, tuned down until it nearly sings. */
  tock(f, t, len, vel, out) { const g = this.struck(t, 0.001, 0.13, vel * 0.34), o = this.tone('triangle', f, t, t + 0.25, g); o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.025); g.connect(out); this.puff(t, 'bandpass', 1300, 2, 0.02, vel * 0.5, out); }

  /** A synthesiser bass that opens with a quack and closes at once. */
  rubber(f, t, len, vel, out) {
    const g = this.ctx.createGain(), lid = this.filter('lowpass', 200, 7), end = t + Math.max(0.07, len); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.22, t + 0.006); g.gain.setTargetAtTime(vel * 0.15, t + 0.02, 0.12); g.gain.setTargetAtTime(0, end, 0.025);
    lid.frequency.setValueAtTime(300 + vel * 1500, t); lid.frequency.setTargetAtTime(f * 3, t + 0.01, 0.07); lid.connect(g).connect(out); this.tone('sawtooth', f, t, end + 0.2, lid, -5); this.tone('square', f, t, end + 0.2, lid, 5);
  }

  /** A clean electric guitar, clipped short by lifting the fingers. */
  chank(f, t, len, vel, out) { const s = this.ctx.createBufferSource(), b = this.filter('peaking', 2600, 0.8), low = this.filter('highpass', 330), g = this.ctx.createGain(); b.gain.value = 9; s.buffer = this.string(f, 1, 0.9, 3); g.gain.value = 0; g.gain.setValueAtTime(vel * 0.74, t); g.gain.setTargetAtTime(0, t + len, 0.012); s.connect(low).connect(b).connect(g).connect(out); s.start(t); s.stop(t + len + 0.12); }

  /** The same strings scraped with the hand laid across them: a scratch with hardly a note in it. */
  damp(f, t, len, vel, out) { this.puff(t, 'bandpass', 2700, 1.4, 0.022, vel * 1.15, out); this.puff(t, 'bandpass', f * 2, 6, 0.03, vel * 1.3, out); }

  /** Synthesiser brass: wide, and bright for a moment. */
  brassy(f, t, len, vel, out) {
    const g = this.ctx.createGain(), lid = this.filter('lowpass', 800, 1.5), end = t + len; g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.19, t + 0.012); g.gain.setTargetAtTime(vel * 0.13, t + 0.05, 0.15); g.gain.setTargetAtTime(0, end, 0.05);
    lid.frequency.setValueAtTime(700, t); lid.frequency.linearRampToValueAtTime(4200 + vel * 2500, t + 0.03); lid.frequency.setTargetAtTime(1900, t + 0.06, 0.16); lid.connect(g).connect(out); for (const d of [-14, -3, 12]) this.tone('sawtooth', f, t, end + 0.35, lid, d);
  }

  /** A high, breathy voice singing "ooh", sliding up into each note. */
  coo(f, t, len, vel, out) {
    const end = len + 0.12, g = this.swelled(t, end, vel * 0.55, Math.min(0.35, 0.06 / end), Math.min(0.55, 0.16 / end)), mouth = this.ctx.createGain(); g.connect(out);
    for (const [freq, q, v] of [[Math.max(430, f), 3, 1], [1250, 4, 0.8], [2900, 4, 0.5]]) { const b = this.filter('bandpass', freq, q), a = this.ctx.createGain(); a.gain.value = v; mouth.connect(b).connect(a).connect(g); }
    for (const d of [-5, 6]) { const o = this.tone('sawtooth', f, t, t + end, mouth, d, this.vibrato); o.frequency.setValueAtTime(f * 0.95, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08); } const s = this.ctx.createBufferSource(), a = this.ctx.createGain(); s.buffer = this.breath; a.gain.value = 0.22; s.connect(a).connect(mouth); s.start(t, this.random() * 2, end);
  }

  /**
   * A few people shouting one short syllable together. `from` and `to` are the shapes of the mouth, as the three
   * resonances of the vowel it starts and ends on; `bend` is where the pitch starts, peaks and falls to.
   */
  shout(f, t, len, vel, out, from, to, bend = [0.94, 1.02, 0.9]) {
    const end = len + 0.08, g = this.ctx.createGain(), mouth = this.ctx.createGain(), on = t + 0.03; g.connect(out); g.gain.value = 0; g.gain.setValueAtTime(0, on); g.gain.linearRampToValueAtTime(vel * 1.15, on + 0.012); g.gain.setTargetAtTime(vel * 0.7, on + 0.03, 0.08); g.gain.setTargetAtTime(0, t + len, 0.025);
    from.forEach((freq, i) => { const b = this.filter('bandpass', freq, [5, 8, 9][i]), a = this.ctx.createGain(); b.frequency.setValueAtTime(freq, on + len * 0.25); b.frequency.linearRampToValueAtTime(to[i], t + len); a.gain.value = [1, 1.5, 1.1][i]; mouth.connect(b).connect(a).connect(g); });
    for (const d of [-22, 3, 19]) { const o = this.tone('sawtooth', f, on, t + end + 0.1, mouth, d + (this.random() - 0.5) * 12, this.vibrato); o.frequency.setValueAtTime(f * bend[0], on); o.frequency.exponentialRampToValueAtTime(f * bend[1], on + 0.045); o.frequency.exponentialRampToValueAtTime(f * bend[2], t + end); }
    this.puff(t, 'bandpass', from[1], 1, 0.035, vel * 0.5, out); // the h
  }

  hah(f, t, len, vel, out) { this.shout(f, t, len, vel, out, [780, 1250, 2600], [700, 1180, 2500]); }

  hey(f, t, len, vel, out) { this.shout(f, t, len, vel, out, [580, 1800, 2550], [330, 2250, 2950]); }

  /** One singer's whoop, up and over. */
  yow(f, t, len, vel, out) { this.shout(f, t, len, vel * 0.9, out, [820, 1400, 2700], [380, 850, 2400], [0.75, 1.12, 0.5]); }

  /** A thin, bright synthesiser line, gliding a little. */
  thin(f, t, len, vel, out) { const end = t + len, g = this.ctx.createGain(), lid = this.filter('lowpass', 3600, 2); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.22, t + 0.008); g.gain.setTargetAtTime(0, end, 0.03); lid.connect(g).connect(out); for (const [type, k, d] of [['square', 1, -5], ['sawtooth', 1, 6], ['square', 2, 3]]) { const o = this.tone(type, f * k, t, end + 0.2, lid, d, this.vibrato); o.frequency.setValueAtTime(f * k * 0.97, t); o.frequency.exponentialRampToValueAtTime(f * k, t + 0.03); } }
}
