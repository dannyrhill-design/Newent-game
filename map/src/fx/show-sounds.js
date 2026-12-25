import { FinaleSounds } from './finale-sounds.js';

const VOWELS = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [440, 1020], [660, 1720]], pick = (list) => list[Math.floor(Math.random() * list.length)], some = (a, b) => a + Math.random() * (b - a);

/** People, flowers, thaw, frost and glass, for the scenes that play by themselves. Made as you listen, like the rest. */
export class ShowSounds extends FinaleSounds {
  constructor(sound) { super(sound); this.breeze.gain.value = 0; this.talkers = null; this.people = 0; this.wet = 0; this.nextDrip = 0; this.nextLaugh = 1; }

  // ---- people

  /** How much of a crowd there is, 0 to 1. Call it as often as you like. */
  crowd(level) {
    this.people = level; if (!this.talkers && level > 0) this.gather(); this.hall?.gain.setTargetAtTime(level * 3, this.c.currentTime, 0.4);
  }

  /** A dozen people, each a voice that hums through one vowel after another, too many at once to make out a word. */
  gather() {
    const { c } = this; this.hall = c.createGain(); this.hall.gain.value = 0; this.hall.connect(this.out);
    const bed = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); bed.buffer = this.s.white; bed.loop = true; f.type = 'bandpass'; f.frequency.value = 720; f.Q.value = 0.7; g.gain.value = 0.035; bed.connect(f).connect(g).connect(this.hall); bed.start(); this.beds = [bed];
    this.talkers = Array.from({ length: 12 }, (_, i) => {
      const o = c.createOscillator(), mouth = c.createGain(), p = c.createStereoPanner(), high = i % 2, base = high ? some(185, 260) : some(95, 140), throat = [0, 1].map((k) => { const b = c.createBiquadFilter(), a = c.createGain(); b.type = 'bandpass'; b.Q.value = 6; b.frequency.value = VOWELS[0][k]; a.gain.value = k ? 0.5 : 1; o.connect(b).connect(a).connect(mouth); return b; });
      o.type = 'sawtooth'; o.frequency.value = base; mouth.gain.value = 0; p.pan.value = some(-0.85, 0.85); mouth.connect(p).connect(this.hall); o.start(); this.beds.push(o); return { o, mouth, throat, base, high, at: c.currentTime + some(0, 1.5), left: 0, loud: some(0.03, 0.075) };
    });
  }

  /** The next few syllables of everyone. */
  chatter() {
    const now = this.c.currentTime; for (const p of this.talkers) {
      if (p.at < now) p.at = now + 0.02;
      while (p.at < now + 0.4) {
        if (p.left <= 0) { p.left = 3 + Math.floor(Math.random() * 9); p.at += some(0.2, 1.6); continue; } p.left--; const long = some(0.11, 0.24), [a, b] = pick(VOWELS), k = p.high ? 1.15 : 1, pitch = p.base * some(0.9, 1.3) * (p.left ? 1 : 0.85);
        p.o.frequency.setTargetAtTime(pitch, p.at, 0.05); p.throat[0].frequency.setTargetAtTime(a * k, p.at, 0.03); p.throat[1].frequency.setTargetAtTime(b * k, p.at, 0.03); p.mouth.gain.setTargetAtTime(p.loud * some(0.6, 1.2), p.at, 0.025); p.mouth.gain.setTargetAtTime(0, p.at + long * 0.7, 0.03); p.at += long;
      }
    }
  }

  /** One voice calling out: the pitch goes through `path` ([seconds, hertz]), on a vowel. */
  call(path, vowel, peak, pan, delay = 0) {
    const { c } = this, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(), out = this.to(pan), end = path.at(-1)[0]; o.type = 'sawtooth'; path.forEach(([at, f], i) => (i ? o.frequency.linearRampToValueAtTime(f, t + at) : o.frequency.setValueAtTime(f, t)));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.06); g.gain.setValueAtTime(peak, t + end * 0.65); g.gain.linearRampToValueAtTime(0, t + end); vowel.forEach((f, i) => { const b = c.createBiquadFilter(), a = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; a.gain.value = i ? 0.6 : 1; o.connect(b).connect(a).connect(g); }); g.connect(out); o.start(t); o.stop(t + end + 0.05);
  }

  laugh(pan = some(-0.8, 0.8), k = 1) { const high = Math.random() < 0.6, f = high ? some(260, 380) : some(140, 190), n = 3 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) this.call([[0, f * (1.15 - i * 0.05)], [0.12, f * (0.95 - i * 0.05)]], VOWELS[0], 0.26 * k * (1 - i / (n + 3)), pan, i * 0.17); }

  /** Everyone at once: whoops, and clapping. */
  cheer(pan = 0) {
    for (let i = 0; i < 9; i++) { const f = i % 2 ? some(240, 330) : some(130, 180), side = pan * 0.5 + some(-0.6, 0.6); this.call(i % 3 ? [[0, f], [0.25, f * 1.6], [some(0.8, 1.6), f * 1.35]] : [[0, f], [0.18, f * 2.1], [0.5, f * 1.7]], i % 3 ? VOWELS[5] : [350, 800], some(0.12, 0.22), side, some(0, 0.35)); }
    this.puff(this.s.white, 'bandpass', 900, 1300, 0.16, 2.4, pan * 0.5, 0, 0.35); for (let i = 0; i < 70; i++) this.puff(this.s.white, 'bandpass', some(1100, 2100), 900, some(0.08, 0.2), 0.04, pan * 0.5 + some(-0.7, 0.7), 0.3 + 2.4 * Math.random() ** 1.3, 0.001);
  }

  // ---- the curse lifting

  /** A flower waking: `n` is which, 0 to 4, each a little higher. */
  flower(n, pan = 0) { const root = [349.23, 392, 440, 523.25, 587.33][n % 5]; [1, 1.5, 2, 3, 4].forEach((k, i) => { this.note('sine', root * k * 0.995, root * k, 0.075 / (1 + i * 0.4), 2.6 - i * 0.3, pan + (i - 2) * 0.12, i * 0.11, 0.02); }); this.puff(this.s.white, 'bandpass', 2200, 6800, 0.02, 1.6, pan, 0, 0.8); }

  /** Sunlight spreading: a warm chord that swells and goes. */
  bloom(pan = 0) { [174.61, 261.63, 349.23, 440, 523.25, 698.46].forEach((f, i) => { for (const d of [0.997, 1.003]) this.note(i < 3 ? 'triangle' : 'sine', f * d, f * d, 0.05 / (1 + i * 0.25), 4.2, pan + (i - 2.5) * 0.14, i * 0.08, 1.3); }); this.puff(this.s.white, 'bandpass', 900, 4200, 0.03, 3.6, pan, 0, 1.4); }

  /** Straw bursting into butterflies. */
  wings(pan = 0) {
    this.puff(this.s.white, 'bandpass', 1500, 3200, 0.24, 0.3, pan, 0, 0.012); this.puff(this.s.brown, 'lowpass', 300, 120, 0.4, 0.25, pan);
    for (let i = 0; i < 46; i++) { const k = i / 46; this.puff(this.s.white, 'bandpass', some(700, 1500), 600, 0.12 * (1 - k) ** 1.2, 0.05, pan + (Math.random() - 0.5) * (0.3 + 1.2 * k), 0.12 + k * 2.4 + Math.random() * 0.03, 0.012); } for (let i = 0; i < 9; i++) this.note('sine', some(1400, 2600), some(2400, 3800), 0.014, 0.22, pan + some(-0.4, 0.4), 0.2 + i * 0.16);
  }

  /** Snow turning to water, 0 to 1. */
  thaw(level) {
    this.wet = level; if (!this.stream && level > 0) { const { c } = this, s = c.createBufferSource(), f = c.createBiquadFilter(); this.stream = c.createGain(); s.buffer = this.s.white; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.6; this.stream.gain.value = 0; s.connect(f).connect(this.stream).connect(this.out); s.start(); (this.beds ??= []).push(s); }
    this.stream?.gain.setTargetAtTime(0.028 * level, this.c.currentTime, 0.6);
  }

  // ---- the globe

  ping(f, peak, dur, pan, delay = 0) { for (const [k, v, d] of [[1, 1, 1], [2.32, 0.5, 0.6], [4.25, 0.25, 0.35]]) if (f * k < 15000) this.note('sine', f * k, f * k * 0.999, peak * v, dur * d, pan, delay, 0.002); }

  /** The glass coming over the town: a finger round the rim, then it settles. */
  globe() { [[523.25, 0], [783.99, 0.5], [1174.66, 1], [1567.98, 1.5]].forEach(([f, at], i) => { this.note('sine', f * 0.985, f, 0.055, 5.5 - at, -0.5 + i * 0.33, at, 1.6); this.note('sine', f * 0.99, f * 1.004, 0.04, 5.5 - at, 0.5 - i * 0.33, at, 1.6); }); this.puff(this.s.white, 'bandpass', 1800, 7000, 0.05, 3, 0, 0, 2.6); this.ping(311, 0.1, 3, 0, 3); this.puff(this.s.brown, 'lowpass', 220, 60, 0.6, 0.5, 0, 3); }

  /** Frost and wind creeping in over `seconds`. */
  freeze(seconds = 8) {
    const { c } = this, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.s.white; s.loop = true; f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(320, t); for (let at = 1.5; at < seconds + 3; at += 1.5) f.frequency.linearRampToValueAtTime(some(300, 780), t + at);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + seconds * 0.7); g.gain.linearRampToValueAtTime(0, t + seconds + 3); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 3); s.stop(t + seconds + 3.1);
    for (let i = 0; i < seconds * 9; i++) { const at = seconds * Math.random() ** 0.7; if (Math.random() < 0.75) this.puff(this.s.white, 'highpass', some(3500, 8000), 3000, 0.05 * Math.random(), 0.03, some(-0.9, 0.9), at, 0.001); else this.ping(some(2200, 5200), 0.012, 0.3, some(-0.9, 0.9), at); }
  }

  /** A crack running through the glass. */
  crack(pan = 0) { this.puff(this.s.white, 'highpass', 5200, 1800, 0.5, 0.07, pan, 0, 0.001); this.puff(this.s.brown, 'lowpass', 900, 200, 0.5, 0.09, pan); this.ping(some(1500, 2400), 0.07, 0.9, pan); for (let i = 0; i < 9; i++) this.puff(this.s.white, 'highpass', some(3000, 7000), 2500, 0.16 * Math.random(), 0.03, pan + some(-0.3, 0.3), 0.05 + i * some(0.03, 0.07), 0.001); }

  /** All of it at once, and the pieces falling. */
  shatter() {
    this.puff(this.s.brown, 'lowpass', 420, 38, 1.8, 1.6, 0, 0, 0.002); for (const side of [-0.6, 0.6]) { this.puff(this.s.white, 'highpass', 2600, 1400, 0.6, 0.45, side, 0, 0.001); this.puff(this.s.white, 'highpass', 6000, 3800, 0.2, 2.2, side, 0.05, 0.02); }
    for (let i = 0; i < 90; i++) { const at = 3.2 * Math.random() ** 1.7; this.ping(some(1300, 6200), 0.055 * (1 - at / 3.8) * some(0.3, 1), some(0.15, 0.9), some(-0.9, 0.9), at); } for (let i = 0; i < 40; i++) this.puff(this.s.white, 'highpass', some(3000, 8000), 3000, 0.14 * Math.random(), 0.04, some(-0.9, 0.9), 0.1 + 2.6 * Math.random(), 0.001);
  }

  /** Every frame. */
  update(dt) {
    if (this.talkers && this.people > 0) { this.chatter(); if ((this.nextLaugh -= dt * this.people) < 0) { this.nextLaugh = some(0.7, 2.6); this.laugh(undefined, 0.5 + 0.5 * this.people); } }
    if (this.wet > 0 && (this.nextDrip -= dt * this.wet) < 0) { this.nextDrip = some(0.04, 0.3); const f = some(700, 2100); this.note('sine', f * 0.6, f, some(0.02, 0.06), 0.09, some(-0.85, 0.85), 0, 0.003); }
  }

  stop(s = 1.5) { super.stop(s); const { beds, talkers } = this; this.talkers = null; this.people = this.wet = 0; if (beds) setTimeout(() => { for (const b of beds) try { b.stop(); } catch { /* already gone */ } }, s * 1000 + 300); }
}

/** Things that happen in the town while you walk about in it. `at` is where, { x, z }. Quiet while there is no sound yet. */
export class TownSounds {
  constructor(sound) { this.s = sound; }
  heard(at) { const { k, pan } = this.s.from(at.x, at.z); return { k: 0.3 + 0.7 * k, pan }; }

  /** A stone doorway pushing up through a street: cobbles lifting, grit running off, and a deep note under it. */
  rise(at, seconds = 6) {
    const { s } = this; if (!s.ctx) return; const { k, pan } = this.heard(at); s.burst(s.brown, 'lowpass', 60, 130, 2.4 * k, seconds + 1, pan * 0.4, seconds * 0.4); s.burst(s.brown, 'bandpass', 210, 120, 1.4 * k, seconds, pan, 1);
    for (let i = 0; i < seconds * 6; i++) { const t = Math.random() * (seconds - 0.4); s.burst(s.brown, 'bandpass', some(300, 720), 140, 0.9 * k, some(0.08, 0.24), pan + some(-0.2, 0.2), 0.004, t); s.burst(s.white, 'bandpass', some(1800, 4200), 1500, 0.07 * k, 0.09, pan + some(-0.3, 0.3), 0.003, t + 0.06); }
    for (const [f, v] of [[43.65, 0.45], [87.31, 0.2], [130.81, 0.1]]) s.slide('sine', f, f * 1.003, v * k, seconds + 2, pan * 0.3, 0.2, seconds * 0.5);
  }

  /** And settling. */
  thud(at) { const { s } = this; if (!s.ctx) return; const { k, pan } = this.heard(at); s.burst(s.brown, 'lowpass', 240, 36, 3 * k, 1.6, pan * 0.5, 0.003); s.slide('sine', 72, 38, 0.6 * k, 1.1, pan * 0.4, 0, 0.004); for (let i = 0; i < 14; i++) s.burst(s.white, 'bandpass', some(1200, 3600), 900, 0.09 * k, 0.07, pan + some(-0.3, 0.3), 0.002, 0.08 + Math.random() ** 2 * 1.5); }

  /** The big top: canvas filling and flapping, ropes and poles taking the strain. `loud` of about 0.25 suits walking in. */
  tent(at, seconds = 6, loud = 1) {
    const { s } = this; if (!s.ctx) return; const { k: near, pan } = this.heard(at), k = near * loud; s.burst(s.brown, 'lowpass', 190, 420, 1.3 * k, seconds, pan * 0.5, seconds * 0.45);
    for (let t = 0.2; t < seconds - 0.4; t += some(0.25, 0.7)) { s.burst(s.brown, 'lowpass', 620, 130, 1.5 * k, 0.3, pan + some(-0.3, 0.3), 0.03, t); s.burst(s.white, 'bandpass', some(500, 900), 1500, 0.13 * k, 0.4, pan + some(-0.3, 0.3), 0.12, t); }
    for (let i = 0; i < seconds * 0.8; i++) { const f = some(58, 96); s.slide('sawtooth', f, f * some(1.1, 1.5), 0.035 * k, some(0.4, 0.9), pan, Math.random() * (seconds - 1), 0.15); }
  }
}
