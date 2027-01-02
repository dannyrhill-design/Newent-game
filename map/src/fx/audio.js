import { Drums } from './drums.js';
import { Music } from './music.js';
import { Organ } from './organ.js';
import { Whispers, loadPhrases } from './whispers.js';

/** Every sound but the voices of the Beast and the trees is worked out as you listen, so there are no recordings to license or download. */
export class Sound {
  constructor() { this.volume = 0.8; this.musicVolume = 0.7; this.whispers = null;
    /** The living forest's voices: update(dt, ear, yaw, trees) each frame, and onWhisper(tree, seconds) says who is speaking. Silent until the sound starts. */
    this.trees = { onWhisper: null, faces: () => this.whispers?.faces() || [], update: (dt, ear, yaw, trees) => { if (!this.whispers) return; this.whispers.onWhisper = this.trees.onWhisper; this.whispers.update(dt, ear, yaw, trees); } };
  }

  start() {
    if (this.ctx) return this.ctx.resume();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not every browser has it */ } // this page only ever plays sound: tell the system it never listens
    const phone = matchMedia('(pointer: coarse)').matches, c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)(phone ? { latencyHint: 0.08 } : {})); // a phone is given more time to work each piece out, so that it doesn't stutter
    this.main = c.createGain(); this.main.gain.value = this.volume;
    // everything goes through `out`, which is shut inside the pubs, but for what is in the room with you: see `close`
    this.out = c.createGain(); this.out.connect(this.main); this.into = this.out; this.shut = false;
    const comp = (this.comp = c.createDynamicsCompressor()); this.main.connect(comp).connect(c.destination); this.cabinet = c.createGain(); this.cabinet.gain.value = this.volume; this.cabinet.connect(comp); // the arcade machines' own way out
    const n = c.sampleRate * 4; this.white = c.createBuffer(2, n, c.sampleRate); this.brown = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const w = this.white.getChannelData(ch), b = this.brown.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { w[i] = Math.random() * 2 - 1; l = (l + 0.02 * w[i]) / 1.02; b[i] = l * 3.5; } }
    this.wind = this.loop(this.brown, 'bandpass', 380, 0.7); this.howl = this.loop(this.white, 'bandpass', 620, 14);
    this.drone = c.createGain(); this.drone.gain.value = 0.035; this.drone.connect(this.out);
    for (const f of [43.65, 44.05, 65.4, 87.3]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = c.createGain(); g.gain.value = f > 80 ? 0.18 : 0.5; o.connect(g).connect(this.drone); o.start(); }
    this.music = new Music(c, { volume: this.volume * this.musicVolume, brief: phone });
    this.whispers = new Whispers(c, this.out, loadPhrases(`${import.meta.env.BASE_URL}sounds/whispers.json`)); this.whispers.ready.catch((e) => console.warn('The trees have nothing to say:', e));
    this.nextBell = 18; this.nextCreak = 9;
  }

  setVolume(v, music = this.musicVolume) { this.volume = v; this.musicVolume = music; if (!this.out) return; const k = this.playing ? this.left : 1, t = this.ctx.currentTime; this.main.gain.setTargetAtTime(v * k, t, 0.1); this.cabinet.gain.setTargetAtTime(v, t, 0.1); this.music.setVolume(v * music * k * (this.menu ? 0 : 1)); }

  /** The menu has music of its own (menu-music.js): the town's waits. */
  behind(menu) { this.menu = menu; this.setVolume(this.volume, this.musicVolume); }

  /** Every frame out in the town: whether a scarecrow is drinking, and how much life is left. Drums in the music; without music, only the heart. */
  drain(on, life, dt) { if (!this.ctx) return; (this.drums ??= new Drums(this.music)).update(on, life); this.sinceBeat = on ? (this.sinceBeat ?? 1) + dt : undefined; if (on && this.sinceBeat >= 1) { this.sinceBeat = 0; if (this.musicVolume < 0.1) this.heartbeat(); } }

  /** Turn everything else down to `left` while an arcade game is being played. */
  game(on, left = 0.08) { this.playing = on; this.left = left; this.setVolume(this.volume, this.musicVolume); }

  /** Take the town's wind, music and echoes off altogether, once they have faded, while something else has the whole screen: turned right down they are still worked out, and a phone has no time for that. */
  rest(on) { clearTimeout(this.resting); if (!this.ctx) return; if (on) this.resting = setTimeout(() => { this.rested = true; this.main.disconnect(); this.music.rest(true); }, 900); else if (this.rested) { this.rested = false; this.main.connect(this.comp); this.music.rest(false); } }

  loop(buffer, type, freq, q) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = buffer; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(this.out); s.start(0, Math.random() * 3); return { f, g };
  }

  /** Play what is in the room with you, which can be heard in a pub too. */
  close(play) { this.into = this.main; try { play(); } finally { this.into = this.out; } }

  burst(buffer, type, f0, f1, peak, dur, pan = 0, attack = 0.004, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(); s.buffer = buffer; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); const p = c.createStereoPanner(); p.pan.value = pan; s.connect(f).connect(g).connect(p).connect(this.into); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
  }

  /** `fine`: a summer's day, with a breeze and none of the howling, humming and creaking. */
  update(dt, { snow, covered, time, church, moods, fine = false }) {
    if (!this.ctx) return; this.music.update(moods); const t = this.ctx.currentTime, pub = !!this.music.pub; if (pub !== this.shut) { this.shut = pub; this.out.gain.setTargetAtTime(pub ? 0 : 1, t, pub ? 0.15 : 0.5); }
    const gust = 0.5 + 0.5 * Math.sin(time * 0.23) * Math.sin(time * 0.071 + 2);
    this.wind.g.gain.setTargetAtTime((fine ? 0.03 + gust * 0.04 : 0.10 + gust * 0.2) * (1 - 0.3 * snow) * (covered ? 0.6 : 1), t, 0.8); this.wind.f.frequency.setTargetAtTime(260 + gust * 420, t, 0.8);
    this.howl.g.gain.setTargetAtTime(fine ? 0 : Math.max(0, gust - 0.55) * 0.16, t, 1); this.drone.gain.setTargetAtTime(fine ? 0 : 0.035, t, 1); this.howl.f.frequency.setTargetAtTime(430 + gust * 380, t, 1.3);
    if ((this.nextBell -= dt) < 0) { this.bell(church); this.nextBell = 70 + Math.random() * 90; }
    if (!fine && (this.nextCreak -= dt) < 0) { this.creak(); this.nextCreak = 10 + Math.random() * 28; }
  }

  step(surface, run) { if (this.ctx) this.close(() => this.tread(surface, run)); }

  tread(surface, run) {
    const k = run ? 1.4 : 1, p = Math.random() * 0.2 - 0.1;
    if (surface === 'wood') { this.burst(this.brown, 'lowpass', 420, 90, 0.85 * k, 0.16, p); this.burst(this.white, 'bandpass', 900, 500, 0.05 * k, 0.05, p); if (Math.random() < 0.18) this.creak(0.05, p); }
    else if (surface === 'snow') { this.burst(this.white, 'bandpass', 900 + Math.random() * 300, 420, 0.10 * k, 0.17, p, 0.02); for (let i = 0; i < 4; i++) this.burst(this.white, 'bandpass', 1900 + Math.random() * 1700, 1200, 0.035 * k, 0.035, p, 0.004, 0.015 + i * 0.03 + Math.random() * 0.015); this.burst(this.brown, 'lowpass', 200, 70, 0.28 * k, 0.12, p); }
    else { this.burst(this.white, 'bandpass', 1500 + Math.random() * 700, 600, 0.085 * k, 0.09, p); this.burst(this.brown, 'lowpass', 260, 80, 0.4 * k, 0.1, p); }
  }

  /** A clock: the tick, or its lower answer. */
  tick(tock, delay = 0) { this.burst(this.white, 'bandpass', tock ? 1900 : 2600, tock ? 1500 : 2100, 0.16, 0.035, 0.25, 0.002, delay); this.burst(this.brown, 'lowpass', 500, 160, 0.12, 0.05, 0.25, 0.002, delay); }

  creak(peak = 0.028, pan = Math.random() * 1.6 - 0.8) {
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 760; f.Q.value = 7; p.pan.value = pan;
    const d = 0.5 + Math.random() * 0.9, b = 48 + Math.random() * 40; o.frequency.setValueAtTime(b, t); o.frequency.linearRampToValueAtTime(b * (1.3 + Math.random()), t + d * 0.6); o.frequency.linearRampToValueAtTime(b * 0.8, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + d * 0.3); g.gain.linearRampToValueAtTime(0, t + d); o.connect(f).connect(g).connect(p).connect(this.into); o.start(t); o.stop(t + d);
  }

  /** How a sound on the lake reaches you: { k: loudness, pan }. `ear` is set each frame: { x, z, yaw }. */
  from(x, z) { const e = this.ear; if (!e) return { k: 0.5, pan: 0 }; const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz) || 1; return { k: 1 / (1 + (d / 16) ** 1.5), pan: ((dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw)) / d) * 0.8 }; }

  /** The carousel's organ. Call it every frame with where it stands, { x, z }, and how fast it turns: 1 is full speed, 0 stopped. */
  organ(at, speed = 1) { if (!this.ctx || !this.ear) return; (this.pipes ??= new Organ(this.ctx, this.out)).update(this.from(at.x, at.z), Math.hypot(at.x - this.ear.x, at.z - this.ear.z), speed); }

  /** A note that slides from f0 to f1. */
  slide(type, f0, f1, peak, dur, pan = 0, delay = 0, attack = 0.02) { const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); p.pan.value = pan; o.connect(g).connect(p).connect(this.into); o.start(t); o.stop(t + dur + 0.05); }

  /** The thing in the lake: bubbles and a groan from below, then the water breaking, the slap, and the swallow as it goes. */
  deep = {
    stir: (a) => { if (!this.ctx) return; const { k, pan } = this.from(a.x, a.z); for (let i = 0; i < 16; i++) { const f = 130 + Math.random() * 330; this.slide('sine', f, f * 2.1, 0.16 * k, 0.07 + Math.random() * 0.08, pan, Math.random() * 2.8, 0.008); } this.slide('sine', 52, 34, 0.75 * k, 4.2, pan * 0.5, 0.5, 1.2); this.slide('triangle', 79, 47, 0.16 * k, 3.6, pan * 0.5, 0.9, 1); },
    surface: (a) => { if (!this.ctx) return; const { k, pan } = this.from(a.x, a.z); this.burst(this.white, 'bandpass', 700, 1900, 0.75 * k, 1.5, pan, 0.12); this.burst(this.brown, 'lowpass', 380, 90, 1.5 * k, 1.9, pan, 0.06); for (let i = 0; i < 26; i++) this.burst(this.white, 'bandpass', 1500 + Math.random() * 2600, 900, 0.07 * k, 0.06 + Math.random() * 0.1, pan, 0.004, 0.5 + Math.random() * 3.2); },
    slap: (a, x, z) => { if (!this.ctx) return; const { k, pan } = this.from(x, z); this.burst(this.white, 'lowpass', 6500, 500, 1.5 * k, 0.55, pan, 0.002); this.burst(this.brown, 'lowpass', 210, 45, 2.6 * k, 1.5, pan, 0.004); this.burst(this.white, 'bandpass', 1200, 2600, 0.6 * k, 2.4, pan, 0.18, 0.06); for (let i = 0; i < 40; i++) this.burst(this.white, 'bandpass', 1400 + Math.random() * 3000, 900, 0.08 * k, 0.07, pan + Math.random() * 0.4 - 0.2, 0.004, 0.5 + Math.random() * 1.9); },
    gone: (a) => { if (!this.ctx) return; const { k, pan } = this.from(a.x, a.z); this.burst(this.brown, 'lowpass', 600, 80, 1.3 * k, 1.8, pan, 0.2); for (let i = 0; i < 10; i++) { const f = 90 + Math.random() * 180; this.slide('sine', f, f * 1.9, 0.14 * k, 0.1, pan, 0.4 + Math.random() * 2, 0.01); } },
  };

  /** One snap from the tavern fire, `d` metres off, and now and then the low roar of it. */
  crackle(d) { if (this.ctx) this.close(() => this.snap(d)); }
  snap(d) { const v = 0.6 / (1 + (d / 5) ** 2); this.burst(this.white, 'bandpass', 1300 + Math.random() * 3200, 700, (0.05 + 0.22 * Math.random() ** 4) * v, 0.02 + Math.random() * 0.05, Math.random() * 0.6 - 0.3, 0.001); if (Math.random() < 0.3) this.burst(this.brown, 'lowpass', 260, 120, 0.38 * v, 1.3, 0, 0.5); }

  /** A tree opening its mouth: old wood straining, and a voice somewhere inside it. */
  groan(f, d) {
    if (!this.ctx) return; const { k, pan } = this.from(f.x, f.z), c = this.ctx, t = c.currentTime, v = k * (1 - d / 26) * 0.5, base = 42 + f.phase * 38, dur = 2.8 + f.phase * 1.2; if (v < 0.01) return;
    const out = c.createGain(), p = c.createStereoPanner(); p.pan.value = pan; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(v, t + 0.55); out.gain.setValueAtTime(v, t + dur * 0.5); out.gain.exponentialRampToValueAtTime(0.0001, t + dur); out.connect(p).connect(this.out);
    const lfo = c.createOscillator(), deep = c.createGain(); lfo.frequency.value = 19 + f.phase * 9; deep.gain.value = base * 0.13; lfo.connect(deep); lfo.start(t); lfo.stop(t + dur);
    for (const [ff, q, g] of [[340 + f.face * 45, 5, 1], [780 + f.face * 60, 8, 0.45], [2100, 6, 0.09]]) { const b = c.createBiquadFilter(), a = c.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(ff * 0.6, t); b.frequency.linearRampToValueAtTime(ff * 1.25, t + dur * 0.35); b.frequency.linearRampToValueAtTime(ff * 0.55, t + dur); a.gain.value = g; b.connect(a).connect(out); for (const m of [1, 1.51]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * m * 0.8, t); o.frequency.linearRampToValueAtTime(base * m * 1.2, t + dur * 0.3); o.frequency.linearRampToValueAtTime(base * m * 0.62, t + dur); deep.connect(o.frequency); o.connect(b); o.start(t); o.stop(t + dur); } }
    for (let i = 0; i < 7; i++) this.burst(this.white, 'bandpass', 900 + Math.random() * 1400, 500, 0.12 * v, 0.05, pan, 0.002, Math.random() * 0.9); // splitting bark
  }

  /** St Mary's strikes. Louder the nearer you are, from the side it stands on. */
  bell({ near = 0.3, pan = 0.5 } = {}) {
    const c = this.ctx, t = c.currentTime, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 650 + near * 1500; const p = c.createStereoPanner(); p.pan.value = pan; f.connect(p).connect(this.out);
    for (const [r, a, d] of [[0.5, 0.05, 9], [1, 0.055, 7], [1.19, 0.03, 5], [1.5, 0.022, 4], [2, 0.03, 3.4], [2.74, 0.012, 2]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 233 * r * (1 + (Math.random() - 0.5) * 0.002); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * (0.7 + near * 2), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(f); o.start(t); o.stop(t + d); }
  }

  /** Fetch a recording (sound file as base64 in JSON) to be played later with `say`. Returns whatever else the file tells about it. */
  async record(url) { let about; this.takes ??= new Map(); this.takes.set(url, await fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); }).then(({ data, ...rest }) => { about = rest; return Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer; })); return about; }

  /** Speak a recording from `at` seconds in. `said` tells how far it has got. */
  async say(url, at = 0) {
    if (!this.ctx) return; this.hush(); const c = this.ctx, asked = c.currentTime, mine = (this.saying = {}); let take = this.takes?.get(url); if (!take) return;
    if (!(take instanceof AudioBuffer)) this.takes.set(url, (take = await c.decodeAudioData(take.slice(0)))); at += c.currentTime - asked; if (this.saying !== mine || at >= take.duration) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = take; g.gain.value = 1.15; s.connect(g).connect(this.out); s.start(0, at); mine.stop = () => s.stop(); mine.from = c.currentTime - at;
  }

  /** Somebody beside you speaks: a sound file, played at `rate` (which is also how high the voice is). Resolves when it begins, or not at all if something else was said meanwhile. */
  async tell(url, rate = 1) {
    if (!this.ctx) return; this.hush(); const c = this.ctx, mine = (this.saying = {}), take = await fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); }).then((b) => c.decodeAudioData(b)); if (this.saying !== mine) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = take; s.playbackRate.value = rate; g.gain.value = 1.3; s.connect(g).connect(this.main); s.start(); mine.stop = () => s.stop();
  }

  /** Seconds into the recording that can be heard right now, or null when nothing is running. */
  said() { const s = this.saying; return s?.from === undefined || this.ctx.state !== 'running' ? null : Math.max(0, this.ctx.currentTime - s.from - (this.ctx.outputLatency || 0)); }

  hush() { this.saying?.stop?.(); this.saying = null; }

  /** A tiny glassy note as an orb goes out. */
  chime(near) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, f = [1175, 1397, 1568, 1760, 2093][Math.floor(Math.random() * 5)];
    for (const [k, v] of [[1, 0.035], [2.76, 0.012]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * near * near, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4 / k); o.connect(g).connect(this.into); o.start(t); o.stop(t + 1.5); }
  }

  /** Knuckles on thick glass, and the whole globe ringing after it. */
  glass() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime; this.burst(this.brown, 'lowpass', 900, 200, 0.5, 0.05); for (const [f, v, d] of [[311, 0.05, 2.6], [847, 0.03, 1.9], [1672, 0.018, 1.2], [2743, 0.01, 0.7]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * (1 + Math.random() * 0.004); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d + 0.05); } }

  /** A red onion bursting underfoot, or a beak and claws in your hair, and the sting of it. */
  sting() { if (!this.ctx) return; this.burst(this.white, 'bandpass', 2600, 500, 0.5, 0.16, 0, 0.002); this.burst(this.brown, 'lowpass', 500, 70, 1.1, 0.35); this.slide('sawtooth', 196, 82, 0.09, 0.55); this.slide('sawtooth', 208, 87, 0.07, 0.6); for (let i = 0; i < 5; i++) this.burst(this.white, 'highpass', 3800, 5200, 0.06, 0.05, Math.random() * 0.6 - 0.3, 0.002, 0.05 + i * 0.05); }

  /** Life coming back: a crisp bite, and three soft notes going up. `big` for the Beast's gift. */
  heal(big = false) { if (!this.ctx) return; if (!big) for (let i = 0; i < 4; i++) this.burst(this.white, 'bandpass', 3200 - i * 300, 1400, 0.22, 0.05, 0, 0.002, i * 0.045); (big ? [196, 294, 392, 494, 587] : [392, 494, 587]).forEach((f, i) => { this.slide('sine', f, f * 1.003, 0.09, big ? 2.2 : 1.1, 0, 0.1 + i * 0.1, 0.03); this.slide('triangle', f * 2, f * 2.004, 0.018, 0.8, 0, 0.1 + i * 0.1, 0.03); }); }

  /** Teleporting: `out`, coins ringing faster and faster over a rising wind; `through`, the rush of the tunnel; `in`, the landing. Heard wherever you are, so it does not go through `out`, which the pubs shut. */
  warp(part, coins = 5) {
    if (!this.ctx) return; const { out, into } = this; this.out = this.into = this.main;
    try {
      if (part === 'out') { this.burst(this.white, 'bandpass', 240, 3600, 0.32, 1.75, 0, 1.45); this.slide('sine', 55, 220, 0.22, 1.7, 0, 0, 1.3); this.slide('triangle', 110, 660, 0.05, 1.65, 0, 0.05, 1.3); const n = Math.min(24, 8 + coins); for (let i = 0; i < n; i++) { const k = i / n, f = [1568, 1760, 2093, 2349, 2637][i % 5] * (1 + 0.4 * k), d = 1.45 * (1 - (1 - k) ** 1.7), pan = Math.sin(i * 2.4) * 0.7; this.slide('sine', f, f, 0.05, 0.5, pan, d, 0.003); this.slide('sine', f * 2.76, f * 2.76, 0.016, 0.22, pan, d, 0.002); } }
      if (part === 'through') { this.burst(this.white, 'bandpass', 2600, 700, 0.3, 1.9, 0, 0.12); this.burst(this.brown, 'lowpass', 240, 90, 1.1, 2, 0, 0.25); for (const [f, p] of [[196, -0.5], [293.7, 0.5], [440, 0]]) this.slide('sine', f * 1.5, f, 0.05, 2.2, p, 0, 0.2); }
      if (part === 'in') { this.burst(this.brown, 'lowpass', 420, 45, 1.6, 1.1, 0, 0.005); this.slide('sine', 110, 41, 0.5, 0.9, 0, 0, 0.006); this.burst(this.white, 'bandpass', 3200, 500, 0.24, 1.3, 0, 0.03); [587, 740, 880, 1175, 1480, 1760].forEach((f, i) => this.slide('sine', f, f, 0.05, 1.8, Math.sin(i * 2) * 0.6, 0.12 + i * 0.075, 0.004)); }
    } finally { this.out = out; this.into = into; }
  }

  /** Dead flowers coming to life: a low breath, notes climbing one over another, and a chord that opens at the end, as the bloom does. */
  bloom() {
    if (!this.ctx) return; this.close(() => {
      for (const [f, d] of [[98, 0], [146.8, 0.6], [196, 1.4]]) this.slide('sine', f, f * 1.002, 0.075, 8 - d, 0, d, 1.8); this.burst(this.white, 'bandpass', 500, 4200, 0.05, 5.5, 0, 4);
      [294, 370, 440, 494, 587, 740, 880, 988, 1175, 1480, 1760, 1976].forEach((f, i) => { const d = 1.1 + i * 0.42, pan = Math.sin(i * 1.9) * 0.5; this.slide('sine', f, f, 0.034, 1.7, pan, d, 0.03); this.slide('sine', f * 2.76, f * 2.76, 0.007, 0.7, pan, d, 0.006); });
      [294, 440, 587, 740, 1175].forEach((f, i) => this.slide('triangle', f, f, 0.04, 3.4, (i - 2) * 0.2, 6.2 + i * 0.03, 0.05));
    });
  }

  /** Time is up. */
  gong() { if (!this.ctx) return; this.close(() => { for (const [f, v, d] of [[92, 0.22, 3.6], [139, 0.1, 2.6], [221, 0.07, 2], [357, 0.04, 1.2]]) this.slide('sine', f, f * 0.985, v, d, 0, 0, 0.006); this.burst(this.brown, 'lowpass', 420, 70, 0.8, 0.5); }); }

  /** A clear, high ping: something has just been put on the map. */
  ping() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime; for (const [f, v, long] of [[1568, 0.16, 1.6], [3136, 0.05, 0.9], [4710, 0.02, 0.4]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(this.out); o.start(t); o.stop(t + long + 0.05); } }

  /** Two heartbeats, as a scarecrow takes a second of your life. */
  heartbeat() { if (!this.ctx) return; for (const [d, v] of [[0, 1], [0.24, 0.7]]) { this.slide('sine', 74, 38, 0.6 * v, 0.2, 0, d, 0.012); this.burst(this.brown, 'lowpass', 150, 60, 0.6 * v, 0.14, 0, 0.01, d); } }

  /** 'rumble': far off and low. 'clap': right overhead. 'storm': strike after strike for some seconds, at the times of fx/storm.js. */
  thunder(kind, strikes = []) {
    if (!this.ctx) return; this.close(() => {
      const roll = (at, v, long, f = 150) => { for (let i = 0; i < 5; i++) this.burst(this.brown, 'lowpass', f * (0.8 + Math.random() * 0.6), 38, v * (1 - i * 0.13) * (0.75 + Math.random() * 0.4), long * (0.45 + Math.random() * 0.3), (Math.random() - 0.5) * 1.2, 0.18 + Math.random() * 0.3, at + (i * long) / 8); this.slide('sine', 44, 27, 0.2 * v, long * 0.8, 0, at, 0.3); };
      const clap = (at, v, pan) => { for (let i = 0; i < 4; i++) this.burst(this.white, 'highpass', 2600 - i * 500, 500, 0.5 * v * (1 - i * 0.18), 0.1 + i * 0.05, pan, 0.002, at + i * 0.045 + Math.random() * 0.02); this.burst(this.white, 'lowpass', 3800, 160, 0.75 * v, 0.9, pan, 0.003, at + 0.02); this.burst(this.brown, 'lowpass', 900, 45, 2.6 * v, 1.9, pan * 0.5, 0.008, at + 0.03); };
      if (kind === 'rumble') roll(0.2, 0.85, 5.5, 110);
      if (kind === 'clap') { clap(0.05, 1, 0.1); roll(0.4, 1.5, 6.5, 230); }
      if (kind === 'storm') { for (const [at, b, way] of strikes) { clap(at + 0.12 * (1.4 - b), 0.55 + 0.45 * b, -Math.sin(way)); roll(at + 0.4, 0.9 * b, 3.6, 220); } this.burst(this.brown, 'lowpass', 190, 45, 1.3, 9, 0, 1.2); }
    });
  }

  /** The end: everything sinks. */
  over() { if (!this.ctx) return; for (const f of [147, 175, 220]) { this.slide('sawtooth', f, f / 4, 0.05, 4.5, 0, 0, 0.1); this.slide('sine', f / 2, f / 8, 0.2, 5, 0, 0, 0.1); } this.bell({ near: 0.6, pan: 0 }); }

  whisper() { if (this.ctx) for (let i = 0; i < 7; i++) this.burst(this.white, 'bandpass', 1400 + Math.random() * 1800, 900 + Math.random() * 2200, 0.05, 0.12 + Math.random() * 0.22, Math.random() * 2 - 1, 0.05, i * 0.17); }
}
