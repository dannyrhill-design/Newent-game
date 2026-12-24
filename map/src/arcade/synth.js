/** A small sound chip: tunes and noises made from waves, nothing recorded. Harmless without a sound card. */
const STEPS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** 'f#4' as a frequency. */
export const pitch = (n) => { const m = /^([a-g])([#b]?)(\d)$/.exec(n); return m ? 440 * 2 ** ((STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + (+m[3] + 1) * 12 - 69) / 12) : 0; };
const SHAPES = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], sus: [0, 5, 7], dim: [0, 3, 6], 5: [0, 7, 12], 6: [0, 4, 7, 9] };
/** 'Am7' as [root, intervals]. */
const chord = (n) => { const m = /^([A-G][#b]?)(.*)$/.exec(n); return [pitch(m[1].toLowerCase() + '2'), SHAPES[m[2]] || SHAPES['']]; };

export class Synth {
  constructor(ctx, out) {
    this.ctx = ctx; this.song = null; if (!ctx) return;
    const c = ctx, sr = c.sampleRate; this.out = c.createGain(); this.out.gain.value = 0.55; this.out.connect(out || c.destination);
    this.music = c.createGain(); this.music.gain.value = 0.6; this.fx = c.createGain(); this.fx.gain.value = 0.9; const squash = c.createDynamicsCompressor(); this.music.connect(squash); this.fx.connect(squash); squash.connect(this.out);
    this.echo = c.createDelay(1); this.echo.delayTime.value = 0.24; const back = c.createGain(); back.gain.value = 0.3; this.wet = c.createGain(); this.wet.gain.value = 0.22; this.wet.connect(this.echo); this.echo.connect(back); back.connect(this.echo); this.echo.connect(this.music);
    this.hiss = c.createBuffer(1, sr, sr); const d = this.hiss.getChannelData(0); let q = 1; for (let i = 0; i < sr; i++) { q = (q * 16807) % 2147483647; d[i] = q / 1073741824 - 1; }
    const wave = (n, f) => { const re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = f(i); return c.createPeriodicWave(re, im); };
    this.waves = { pulse: wave(24, (i) => (2 / (i * Math.PI)) * Math.sin(i * Math.PI * 0.25)), organ: wave(12, (i) => [0, 1, 0.6, 0.3, 0.4, 0, 0.15, 0, 0.25][i] || 0), reed: wave(20, (i) => (i % 2 ? 1 / i : 0.25 / i)) };
  }
  now() { return this.ctx ? this.ctx.currentTime : 0; }
  gain(t, peak, attack, dur, release, to) { const g = this.ctx.createGain(), p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + attack); p.setTargetAtTime(peak * 0.62, t + attack, dur * 0.6 + 0.02); p.setTargetAtTime(0, t + dur, release / 4); g.connect(to); return g; }
  /** One note. kind is an instrument below. */
  note(kind, f, t, dur, vol = 0.2, to = this.music) {
    if (!this.ctx || !f) return; const c = this.ctx, end = t + dur + 0.5, osc = (type, freq, dest, det = 0) => { const o = c.createOscillator(); if (this.waves[type]) o.setPeriodicWave(this.waves[type]); else o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = det; o.connect(dest); o.start(t); o.stop(end); return o; };
    if (kind === 'lead') { const g = this.gain(t, vol, 0.012, dur, 0.16, to); g.connect(this.wet); const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.007, t + 0.3); v.connect(vg); v.start(t); v.stop(end); for (const d of [-6, 6]) vg.connect(osc('pulse', f, g, d).frequency); }
    else if (kind === 'brass') { const g = this.gain(t, vol, 0.03, dur, 0.2, to), l = c.createBiquadFilter(); l.frequency.setValueAtTime(f * 1.5, t); l.frequency.linearRampToValueAtTime(f * 7, t + 0.06); l.frequency.setTargetAtTime(f * 3, t + 0.08, 0.2); l.connect(g); g.connect(this.wet); osc('sawtooth', f, l, -7); osc('sawtooth', f, l, 7); }
    else if (kind === 'steel' || kind === 'bell') { const g = this.gain(t, vol, 0.004, 0.04, kind === 'bell' ? 1.4 : 0.7, to); g.connect(this.wet); const o = osc('sine', f, g), m = osc('sine', f * (kind === 'bell' ? 3.5 : 2), (this.mod = c.createGain())); this.mod.gain.setValueAtTime(f * 2.4, t); this.mod.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.28); this.mod.connect(o.frequency); m.detune.value = 3; }
    else if (kind === 'bass') { const g = this.gain(t, vol, 0.006, dur * 0.8, 0.08, to), o = osc('triangle', f, g), q = c.createGain(); osc('sine', f, q); q.gain.setValueAtTime(f * 3, t); q.gain.exponentialRampToValueAtTime(f * 0.3, t + 0.16); q.connect(o.frequency); }
    else if (kind === 'pad') { const g = this.gain(t, vol, 0.12, dur, 0.5, to); osc('reed', f, g, -8); osc('triangle', f, g, 8); }
    else if (kind === 'organ') osc('organ', f, this.gain(t, vol, 0.01, dur, 0.1, to));
    else if (kind === 'stab') { const g = this.gain(t, vol, 0.004, dur * 0.5, 0.1, to); g.connect(this.wet); osc('pulse', f, g); }
  }
  /** Noise through a filter, sliding from f0 to f1. */
  rush(t, dur, f0, f1, vol, { type = 'bandpass', q = 1, to = this.fx, attack = 0.004 } = {}) { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(l); l.connect(g); g.connect(to); s.start(t, (t * 7.3) % 0.9); s.stop(t + dur + 0.05); }
  /** A tone that slides. */
  slide(t, dur, f0, f1, vol, type = 'square', to = this.fx) { if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); if (this.waves[type]) o.setPeriodicWave(this.waves[type]); else o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(16, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.03); }
  drum(k, t, v = 1) {
    const m = this.music;
    if (k === 'k') { this.slide(t, 0.16, 150, 42, 0.62 * v, 'sine', m); this.rush(t, 0.02, 3000, 900, 0.16 * v, { to: m }); } else if (k === 's') { this.rush(t, 0.16, 2400, 1500, 0.36 * v, { to: m, q: 0.5 }); this.slide(t, 0.09, 230, 150, 0.24 * v, 'triangle', m); }
    else if (k === 'h') this.rush(t, 0.04, 9000, 8000, 0.13 * v, { to: m, type: 'highpass' }); else if (k === 'o') this.rush(t, 0.2, 8000, 7000, 0.12 * v, { to: m, type: 'highpass' }); else if (k === 't') this.slide(t, 0.2, 190, 85, 0.42 * v, 'sine', m); else if (k === 'c') this.slide(t, 0.12, 420, 300, 0.26 * v, 'sine', m); else if (k === 'C') this.slide(t, 0.16, 280, 205, 0.3 * v, 'sine', m); else if (k === 'x') this.rush(t, 1.1, 7000, 4000, 0.2 * v, { to: m, type: 'highpass' });
  }
  /**
   * Play a tune until another is asked for. { bpm, swing, chords: one or two a bar, bass, comp: 16 steps, drums: [...],
   * lead: [bars of 16 notes], voices: { lead, comp }, loop: the bar to go back to }
   */
  play(song) { if (this.song === song) return; this.song = song; this.at = 0; this.next = this.now() + 0.06; }
  stop() { this.song = null; }
  tick() {
    const s = this.song; if (!s || !this.ctx) return; const now = this.now(); if (this.next < now - 0.3) this.next = now + 0.02; const step = 60 / s.bpm / 4;
    while (this.next < now + 0.14) {
      const bars = s.chords.length, bar = Math.floor(this.at / 16), i = this.at % 16, t = this.next + (i % 2 ? step * (s.swing || 0) : 0); if (bar >= bars) { if (s.once) { this.song = null; return; } this.at = (s.loop || 0) * 16; continue; }
      const two = s.chords[bar].split(' '), [root, shape] = chord(two[two.length > 1 && i >= 8 ? 1 : 0]), v = s.voices || {}, len = (str) => { let n = 1; while (i + n < 16 && str[i + n] === '-') n++; return n * step; }, pick = (p) => (Array.isArray(p) ? p[bar % p.length] : p);
      const b = pick(s.bass); if (b && !'.-'.includes(b[i])) { const f = { 1: 1, 3: 2 ** (shape[1] / 12), 5: 2 ** (7 / 12), 7: 2 ** (10 / 12), 8: 2, 6: 2 ** (9 / 12), 2: 2 ** (2 / 12), 4: 2 ** (5 / 12) }[b[i]]; this.note('bass', root * f * (root > 110 ? 0.5 : 1), t, len(b), 0.4); }
      const c = pick(s.comp); if (c && !'.-'.includes(c[i])) for (const n of shape) this.note(v.comp || 'stab', root * 2 * 2 ** (n / 12) * (root * 2 ** (n / 12) > 180 ? 1 : 2), t, len(c), (v.compVol || 0.05));
      for (const d of (pick(s.drums) || '').split('/')) if (d[i + 1] && d[i + 1] !== '.') this.drum(d[0], t, d[i + 1] === 'o' ? 0.55 : 1);
      for (const [part, kind, vol] of [['lead', v.lead || 'lead', v.leadVol || 0.11], ['second', v.second || 'brass', v.secondVol || 0.06]]) { const l = s[part]; if (!l) continue; const n = (l[bar % l.length] || '').split(/\s+/); if (n[i] && n[i] !== '.' && n[i] !== '-') { let d = 1; while (n[i + d] === '-') d++; this.note(kind, pitch(n[i]), t, d * step * 0.94, vol); } }
      this.at++; this.next += step;
    }
  }
  /** A noise by name. */
  sfx(n, v = 1) {
    if (!this.ctx) return; const t = this.now() + 0.005, r = (...a) => this.rush(t, ...a), s = (...a) => this.slide(t, ...a), at = (d, f) => { const q = t + d; f(q); };
    switch (n) {
      case 'swish': r(0.14, 900, 3200, 0.2 * v, { q: 2, attack: 0.04 }); break;
      case 'hit': r(0.1, 1800, 300, 0.6 * v); s(0.12, 200, 60, 0.5 * v, 'triangle'); break;
      case 'smack': r(0.2, 1400, 160, 0.9 * v, { q: 0.6 }); s(0.24, 170, 38, 0.8 * v, 'triangle'); break;
      case 'clang': for (const [f, k] of [[1180, 0.12], [1770, 0.09], [2690, 0.07]]) s(0.3, f, f * 0.97, k * v, 'square'); r(0.06, 5000, 2500, 0.35 * v); break;
      case 'ouch': s(0.22, 420, 130, 0.22 * v, 'pulse'); r(0.1, 900, 400, 0.25 * v); break;
      case 'die': s(0.55, 380, 45, 0.24 * v, 'pulse'); r(0.5, 1200, 90, 0.3 * v); break;
      case 'jump': s(0.16, 210, 520, 0.12 * v, 'pulse'); break;
      case 'land': r(0.1, 400, 90, 0.4 * v); break;
      case 'gem': [659, 880, 1109, 1319].forEach((f, i) => at(i * 0.06, (q) => this.note('bell', f, q, 0.1, 0.22 * v, this.fx))); break;
      case 'eat': [523, 659, 784].forEach((f, i) => at(i * 0.07, (q) => this.note('stab', f, q, 0.08, 0.14 * v, this.fx))); break;
      case 'roar': s(1.3, 95, 48, 0.55 * v, 'sawtooth'); s(1.3, 142, 61, 0.35 * v, 'sawtooth'); r(1.4, 260, 900, 0.7 * v, { q: 0.8, attack: 0.3 }); break;
      case 'change': [0, 0.14, 0.28, 0.42, 0.56, 0.7].forEach((d, i) => at(d, (q) => { this.slide(q, 0.2, 160 * 1.26 ** i, 320 * 1.26 ** i, 0.18 * v, 'pulse'); this.rush(q, 0.2, 500 * 1.3 ** i, 1800 * 1.3 ** i, 0.2 * v); })); break;
      case 'bolt': r(0.3, 4500, 700, 0.6 * v, { q: 0.5 }); s(0.26, 1700, 120, 0.2 * v, 'sawtooth'); break;
      case 'thunder': r(1.5, 1600, 60, 1 * v, { type: 'lowpass', q: 0.4 }); s(1.1, 90, 28, 0.7 * v, 'triangle'); break;
      case 'fire': r(0.9, 300, 1500, 0.7 * v, { q: 0.5, attack: 0.15 }); s(0.7, 70, 45, 0.4 * v, 'triangle'); break;
      case 'leaf': r(1.0, 3500, 1200, 0.45 * v, { q: 0.8, attack: 0.2 }); [392, 494, 587, 784].forEach((f, i) => at(i * 0.09, (q) => this.note('bell', f, q, 0.1, 0.14 * v, this.fx))); break;
      case 'dart': s(0.1, 1400, 700, 0.12 * v, 'pulse'); r(0.08, 4000, 2500, 0.18 * v); break;
      case 'growl': s(0.4, 110, 62, 0.35 * v, 'sawtooth'); r(0.4, 320, 180, 0.4 * v, { q: 1.4 }); break;
      case 'coin': this.note('bell', 988, t, 0.06, 0.3 * v, this.fx); at(0.08, (q) => this.note('bell', 1319, q, 0.3, 0.3 * v, this.fx)); break;
      case 'pick': this.note('stab', 740, t, 0.05, 0.14 * v, this.fx); break;
      case 'go': [523, 784].forEach((f, i) => at(i * 0.12, (q) => this.note('stab', f, q, 0.1, 0.18 * v, this.fx))); break;
      case 'beep': this.note('organ', 440, t, 0.22, 0.3 * v, this.fx); break;
      case 'beeep': this.note('organ', 880, t, 0.6, 0.3 * v, this.fx); break;
      case 'crash': r(0.9, 2600, 120, 1 * v, { q: 0.4 }); s(0.4, 130, 30, 0.8 * v, 'triangle'); at(0.18, (q) => this.rush(q, 0.4, 5000, 1500, 0.35 * v)); break;
      case 'horn': for (const f of [415, 523]) s(0.32, f, f * 0.995, 0.12 * v, 'pulse'); break;
      case 'woof': s(0.13, 420, 190, 0.3 * v, 'sawtooth'); r(0.12, 900, 400, 0.35 * v); break;
      case 'check': [784, 988, 1175, 1568].forEach((f, i) => at(i * 0.09, (q) => this.note('steel', f, q, 0.12, 0.26 * v, this.fx))); break;
    }
  }
  /** A noise that goes on: an engine or tyres. Returns set(frequency, loudness). */
  drone(kind) {
    if (!this.ctx) return () => {}; const c = this.ctx, g = c.createGain(), l = c.createBiquadFilter(); g.gain.value = 0; l.connect(g); g.connect(this.fx); let set;
    if (kind === 'engine') { const a = c.createOscillator(), b = c.createOscillator(), h = c.createOscillator(); a.type = 'sawtooth'; b.setPeriodicWave(this.waves.pulse); h.type = 'triangle'; for (const o of [a, b, h]) { o.connect(l); o.start(); } l.frequency.value = 500; set = (f, v) => { const t = c.currentTime; a.frequency.setTargetAtTime(f, t, 0.04); b.frequency.setTargetAtTime(f * 1.503, t, 0.04); h.frequency.setTargetAtTime(f * 0.5, t, 0.04); l.frequency.setTargetAtTime(260 + f * 4.5, t, 0.05); g.gain.setTargetAtTime(v, t, 0.05); }; (this.on ??= []).push(a, b, h); }
    else { const s = c.createBufferSource(); s.buffer = this.hiss; s.loop = true; s.connect(l); s.start(); l.type = 'bandpass'; l.Q.value = kind === 'skid' ? 5 : 0.6; set = (f, v) => { const t = c.currentTime; l.frequency.setTargetAtTime(f, t, 0.04); g.gain.setTargetAtTime(v, t, 0.04); }; (this.on ??= []).push(s); }
    return set;
  }
  close() { this.song = null; if (!this.ctx) return; const t = this.now(); this.out.gain.setTargetAtTime(0, t, 0.04); setTimeout(() => { for (const o of this.on || []) try { o.stop(); } catch { /* already stopped */ } this.out.disconnect(); }, 400); }
}
