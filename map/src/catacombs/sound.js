import { again } from './assemble.js';
import { FILES } from './images.js';
import voices from './files/sound/voices.json';
import music from './files/sound/music.json';

/** Everything you hear: one long piece of music that comes round without a join, the voices, and small sounds made on the spot. */
export { voices };
const url = (n) => FILES[`sound/${n}.mp3`];
export class Sound {
  constructor({ volume = 0.8, music: m = 0.7 } = {}) { this.volume = volume; this.musicVolume = m; this.ctx = null; this.read = new Map(); this.air = 0; }
  /** Browsers let sound begin only when something has been pressed. */
  start() {
    if (this.ctx) { this.ctx.resume(); if (this.playing) for (const p of this.players) if (p.on) p.el.play().catch(() => {}); return; } const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; const c = (this.ctx = new C()), gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.limit = c.createDynamicsCompressor(); this.limit.threshold.value = -8; this.limit.ratio.value = 8; this.limit.connect(c.destination); this.main = gain(this.volume, this.limit); this.dip = gain(1, this.main); this.tune = gain(this.musicVolume, this.dip); this.dry = gain(1, this.main);
    const long = Math.round(c.sampleRate * 2.6), ir = c.createBuffer(2, long, c.sampleRate); for (let i = 0; i < 2; i++) { const d = ir.getChannelData(i); let lp = 0; for (let n = 0; n < long; n++) { const k = n / long; lp += ((Math.random() * 2 - 1) - lp) * (0.75 - 0.6 * k); d[n] = lp * (1 - k) ** 3.2; } } this.hall = c.createConvolver(); this.hall.buffer = ir; this.hall.connect(gain(0.55, this.main));
    const s = c.sampleRate * 2, noise = (this.noise = c.createBuffer(1, s, c.sampleRate)), nd = noise.getChannelData(0); for (let i = 0; i < s; i++) nd[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const b = c.createBufferSource(); b.buffer = noise; b.loop = true; const k = c.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = q; const g = gain(0, this.main); b.connect(k).connect(g); b.start(); return g; }; this.water = loop('bandpass', 1400, 0.4); this.fire = loop('lowpass', 260, 0.8); this.wind = loop('bandpass', 180, 1.2);
    this.players = [0, 1].map(() => { const el = new Audio(); el.crossOrigin = 'anonymous'; el.preload = 'auto'; el.src = url('music'); c.createMediaElementSource(el).connect(this.tune); return { el, on: false }; }); this.play();
  }
  play() { this.playing = true; const p = this.players[0]; p.on = true; p.el.currentTime = 0; p.el.play().catch(() => {}); }
  /** The piece is laid over its own beginning: a second player starts where it says, and both are heard out. */
  update() {
    if (!this.ctx || !this.playing) return; const [a, b] = this.players; if (a.on && !b.on && a.el.currentTime >= music.loop) { b.on = true; b.el.currentTime = Math.max(0, a.el.currentTime - music.loop); b.el.play().catch(() => {}); } if (a.on && (a.el.ended || a.el.currentTime >= music.length - 0.05)) { a.on = false; this.players.reverse(); }
  }
  hush(on) { if (!this.ctx) return; if (on) { for (const p of this.players) p.el.pause(); this.ctx.suspend(); } else this.start(); }
  setVolume(v, m) { this.volume = v; this.musicVolume = m; if (this.ctx) { this.main.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); this.tune.gain.setTargetAtTime(m, this.ctx.currentTime, 0.05); } }
  /** The music dies away over so many seconds, and does not come back. */
  end(s = 2) { if (!this.ctx) return; this.playing = false; this.tune.gain.setTargetAtTime(0, this.ctx.currentTime, s / 3); this.stopSaying(); setTimeout(() => { for (const p of this.players) { p.el.pause(); p.el.removeAttribute('src'); p.el.load(); } }, s * 1000 + 300); }
  dispose() { this.end(0); setTimeout(() => this.ctx?.close(), 400); }

  fetch(name) { if (!this.read.has(name)) this.read.set(name, again(url(name), (r) => r.arrayBuffer()).catch((e) => { this.read.delete(name); throw e; })); return this.read.get(name); }
  /** Say one of the lines. Resolves when it is over; `onWords` is told the words so far. Without sound it takes as long as reading it would. */
  async say(name, { caption = () => {}, at = 0, quiet = false } = {}) {
    this.stopSaying(); const v = voices[name], mine = (this.saying = {}); let from = 0; if (!quiet) caption(v.text);
    try { if (!this.ctx) throw new Error('no sound'); const buffer = await this.ctx.decodeAudioData((await this.fetch(name)).slice(0)); if (this.saying !== mine) return; const c = this.ctx, s = c.createBufferSource(), p = c.createStereoPanner(), wet = c.createGain(); s.buffer = buffer; p.pan.value = Math.max(-0.7, Math.min(0.7, at)); wet.gain.value = 0.4; s.connect(p); p.connect(this.dry); p.connect(wet).connect(this.hall); mine.stop = () => s.stop(); if (!quiet) this.dip.gain.setTargetAtTime(0.5, c.currentTime, 0.15); s.start(); from = buffer.duration; } catch (e) { if (this.ctx) console.warn(e); from = v.length || 3; }
    await new Promise((f) => { mine.done = f; mine.timer = setTimeout(f, from * 1000 + 250); }); if (this.saying === mine) this.stopSaying(); if (!quiet) caption('');
  }
  stopSaying() { const s = this.saying; if (!s) return; this.saying = null; clearTimeout(s.timer); try { s.stop?.(); } catch { /* it is over */ } s.done?.(); if (this.ctx) this.dip.gain.setTargetAtTime(1, this.ctx.currentTime, 0.5); }

  /** What the air of a room sounds like, from 0 to 1 of each. */
  mood({ water = 0, fire = 0, wind = 0.2 }) { if (!this.ctx) return; const t = this.ctx.currentTime; this.water.gain.setTargetAtTime(water * 0.09, t, 0.7); this.fire.gain.setTargetAtTime(fire * 0.16, t, 0.7); this.wind.gain.setTargetAtTime(wind * 0.12, t, 1); }
  burst({ f = 800, q = 1, type = 'bandpass', long = 0.2, loud = 0.3, to = f, wait = 0, hall = 0.3 }) { const c = this.ctx; if (!c) return; const t = c.currentTime + wait, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(k).connect(g); g.connect(this.dry); if (hall) { const h = c.createGain(); h.gain.value = hall; g.connect(h).connect(this.hall); } s.start(t, Math.random() * 1.5, long + 0.05); }
  tone({ f = 440, to = f, long = 0.6, loud = 0.12, type = 'sine', wait = 0, hall = 0.6 }) { const c = this.ctx; if (!c) return; const t = c.currentTime + wait, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + long); o.connect(g); g.connect(this.dry); const h = c.createGain(); h.gain.value = hall; g.connect(h).connect(this.hall); o.start(t); o.stop(t + long + 0.05); }
  /** The small sounds, by name. */
  make(name) {
    if (name === 'creak') { for (let i = 0; i < 9; i++) this.tone({ f: 170 + 40 * Math.sin(i * 1.3), to: 150 + 60 * Math.random(), long: 0.09, loud: 0.05, type: 'sawtooth', wait: i * 0.085 + Math.random() * 0.02, hall: 0.4 }); } else if (name === 'door') { this.burst({ f: 220, long: 0.35, loud: 0.3, type: 'lowpass' }); for (let i = 0; i < 5; i++) this.tone({ f: 95 + i * 9, to: 90 + i * 6, long: 0.1, loud: 0.05, type: 'sawtooth', wait: 0.08 + i * 0.09 }); } else if (name === 'shut') { this.burst({ f: 130, to: 60, long: 0.4, loud: 0.55, type: 'lowpass', hall: 0.7 }); }
    else if (name === 'wet') { for (let i = 0; i < 5; i++) this.burst({ f: 500 + 300 * Math.random(), to: 1500, q: 5, long: 0.12, loud: 0.3, wait: i * 0.13 }); } else if (name === 'smash') { for (let i = 0; i < 22; i++) this.tone({ f: 2200 + Math.random() * 4500, long: 0.12 + Math.random() * 0.3, loud: 0.035, wait: Math.random() * 0.45, hall: 0.5 }); this.burst({ f: 5200, long: 0.45, loud: 0.4, type: 'highpass' }); } else if (name === 'sand') { this.burst({ f: 1900, to: 500, q: 0.5, long: 0.8, loud: 0.4 }); this.burst({ f: 160, to: 70, long: 0.25, loud: 0.5, type: 'lowpass' }); }
    else if (name === 'vial') { [196, 233.1, 293.7, 392, 466.2].forEach((f, i) => this.tone({ f, long: 2.6 - i * 0.2, loud: 0.09, wait: i * 0.1, hall: 1 })); this.tone({ f: 49, to: 46, long: 3, loud: 0.3, hall: 0.8 }); } else if (name === 'boing') { this.tone({ f: 130, to: 330, long: 0.35, loud: 0.16, hall: 0.2 }); } else if (name === 'quake') { this.burst({ f: 90, to: 45, long: 3.4, loud: 1, type: 'lowpass', hall: 0.6 }); for (let i = 0; i < 16; i++) this.burst({ f: 300 + Math.random() * 900, to: 120, long: 0.4, loud: 0.35, wait: Math.random() * 2.8 }); } else if (name === 'late') { for (const w of [0, 1.1]) this.tone({ f: 98, to: 97, long: 2.4, loud: 0.28, wait: w, hall: 1 }); }
  }
  step(kind) { const [f, l] = { wet: [900, 0.28], soft: [260, 0.16], wood: [330, 0.26], sand: [1300, 0.14] }[kind] || [620, 0.2]; this.burst({ f: f * (0.9 + Math.random() * 0.2), to: f * 0.5, q: 0.9, long: 0.09, loud: l * 0.6, hall: kind === 'soft' ? 0.05 : 0.22 }); }
}
