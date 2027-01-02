import { FINAL } from './doom.js';
/** Seconds into replay.mp3 at which the drop comes: when the first clip's hit does (`when(REEL)` is 0 in replay.js). Cut from Danny's record, 861.54 s in. */
export const REEL = 2.5375;
const some = (a, b) => a + Math.random() * (b - a);
/** All that is heard in the hall: Danny's own record from wherever the needle falls, food in flight and food arriving, and what everybody shouts about it. */
export class HallSounds {
  constructor(sound, base) {
    this.sound = sound; this.base = base; this.takes = {}; this.beat = 0; this.low = 0.2; this.t = 0; const c = (this.c = sound.ctx); this.track = new Audio(`${base}foodfight/trex.mp3`); this.track.loop = true; this.track.preload = 'metadata'; this.record = this.track;
    this.reel = new Audio(`${base}foodfight/replay.mp3`); this.reel.loop = true; this.reel.preload = 'none'; // for the best shots: the same record, two and a half seconds before its biggest drop, which comes as the first of them hits
    this.final = new Audio(`${base}foodfight/final.mp3`); this.final.preload = 'none'; this.final.onended = () => { if (!this.over) { this.final.currentTime = FINAL.again; this.play(); } }; // for sudden death, another record of Danny's (doom.js). It is longer than the round; if nobody can win it, back to the drop
    // somewhere else in the record each time, but not in its last two minutes
    const drop = () => { const long = this.track.duration; if (Number.isFinite(long) && long > 200) this.track.currentTime = Math.random() * (long - 120); this.track.preload = 'auto'; }; /* and begin to fetch it there, before it is wanted */ if (this.track.readyState > 0) drop(); else this.track.addEventListener('loadedmetadata', drop, { once: true });
    if (!c) return; this.out = c.createGain(); this.out.connect(sound.cabinet); this.music = c.createGain(); this.music.gain.value = 0; this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 700; const src = c.createMediaElementSource(this.track), reel = c.createMediaElementSource(this.reel), last = c.createMediaElementSource(this.final); this.fader = c.createGain(); this.fader.connect(this.tone); src.connect(this.fader); reel.connect(this.tone); const up = c.createGain(); up.gain.value = FINAL.up; last.connect(up).connect(this.fader); this.tone.connect(this.music).connect(this.out);
    this.ear = c.createAnalyser(); this.ear.fftSize = 1024; this.ear.smoothingTimeConstant = 0.2; src.connect(this.ear); reel.connect(this.ear); last.connect(this.ear); this.bins = new Uint8Array(this.ear.frequencyBinCount);
  }
  /** The voices, fetched while the first round is announced. */
  async load(ids) { if (!this.c) return; await Promise.all(ids.map(async (id) => { try { const r = await fetch(`${this.base}foodfight/voices/${id}.mp3`); this.takes[id] = await this.c.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('No voice:', id, e); } })); }
  play() { if (!this.silent) this.track.play().catch(() => {}); } pause() { this.track.pause(); }
  /** The last round may be next: fetch its music, in good time. */
  stand() { if (this.final.preload === 'auto') return; this.final.preload = 'auto'; this.final.load(); }
  /** The music stops, and so does whoever was talking. The needle is torn off it. */
  cut() { this.stand(); this.silent = true; this.track.pause(); this.puff('bandpass', 900, 4200, 0.9, 0.16, 0, 0, 0.01); this.puff('bandpass', 3800, 300, 0.8, 0.3, 0, 0.13, 0.01); if (this.talker) this.talker.gain.setTargetAtTime(0, this.c.currentTime, 0.03); this.ducked = this.spoken = 0; }
  /** The button goes down, and the last record starts with it. A phone may only let the player it already knows make a sound: then that one plays it, and if it can't either, his own record goes on. */
  press() { this.note('square', 190, 90, 0.25, 0.05); this.puff('highpass', 3000, 2500, 0.4, 0.03); this.silent = false; const old = this.track; this.track = this.final; this.final.currentTime = 0; this.final.play().catch(() => { if (this.over) return; const was = old.src, { final } = this; old.src = final.src; this.final = this.track = old; this.fader.gain.value = FINAL.up; old.play().catch(() => { old.src = was; this.final = final; this.fader.gain.value = 1; this.play(); }); }); }
  /** Seconds into the last record, or null while it isn't playing. */
  get clock() { return this.track === this.final && !this.final.paused && this.final.readyState > 2 ? this.final.currentTime : null; }
  /** The round is over: the whole hall roars, and under it the record goes, quickly. */
  roar() { const b = this.takes.crowd, c = this.c; if (b) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 1.5; s.connect(g).connect(this.out); s.start(); } if (this.track !== this.final) return; this.silent = true; if (!c) return this.final.pause(); this.fader.gain.setTargetAtTime(0, c.currentTime + 0.35, 0.28); setTimeout(() => { if (!this.over) this.final.pause(); }, 2200); }
  /** It is won: fetch the replay's music before it is wanted. */
  ready() { this.reel.preload = 'auto'; this.reel.load(); }
  /** The DJ changes over for the replay. If that piece won't play, his record goes on as it was. */
  cue() { const old = this.track, reel = this.reel, hush = this.silent; this.silent = false; if (old === reel) return; reel.play().then(() => { if (this.over) return reel.pause(); if (old.paused && !hush) reel.pause(); else old.pause(); this.track = reel; }, () => {}); }
  /** The first hit, and the drop with it, however slowly the pictures have come. */
  drop() { if (this.track === this.reel && Math.abs(this.reel.currentTime - REEL) > 0.15) this.reel.currentTime = REEL; }
  /** How far off, and on which side: `at` is { x, z }, `you` the player. */
  from(at, you) { if (!at) return { k: 1, pan: 0 }; const dx = at.x - you.x, dz = at.z - you.z, d = Math.hypot(dx, dz) || 1; return { k: 1 / (1 + (d / 11) ** 1.4), pan: ((dx * Math.cos(you.yaw) - dz * Math.sin(you.yaw)) / d) * 0.75 }; }
  say(id, { k = 1, pan = 0 } = {}, delay = 0) { const b = this.takes[id]; if (!b) return 0; const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; g.gain.value = 1.7 * k; p.pan.value = pan; s.connect(g).connect(p).connect(this.out); s.start(c.currentTime + delay); const from = c.currentTime + delay, to = from + b.duration; if (id.startsWith('forsaken-laugh')) this.under(g.gain, k, from, to); else { this.spoken = Math.max(this.spoken || 0, to); if (this.laughing && this.laughing.to > from) this.under(this.laughing.gain, this.laughing.k, from, this.laughing.to); } this.ducked = Math.max(this.ducked || 0, to); if (id === 'welcome') this.mc = g; this.talker = g; return b.duration; }
  /** His laugh is never as loud as whoever is speaking, and drops right down while they do, so that every word of the MC is clear (Danny, 1 January 2027). */
  under(gain, k, from, to) { const now = this.c.currentTime, until = Math.max(this.spoken || 0, 0); this.laughing = { gain, k, to }; gain.cancelScheduledValues(now); gain.setTargetAtTime(until > from ? 0.2 * k : 0.85 * k, from, 0.04); if (until > from && until < to) gain.setTargetAtTime(0.85 * k, until + 0.1, 0.15); }
  /** The MC stops in the middle of a word, if the welcome is skipped. */
  hush() { if (this.mc) this.mc.gain.setTargetAtTime(0, this.c.currentTime, 0.05); this.mc = null; }
  puff(type, f0, f1, peak, dur, pan = 0, delay = 0, attack = 0.004, brown = false) { if (!this.c) return; const c = this.c, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = brown ? this.sound.brown : this.sound.white; f.type = type; f.Q.value = 1.1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); p.pan.value = pan; s.connect(f).connect(g).connect(p).connect(this.out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05); }
  note(type, f0, f1, peak, dur, pan = 0, delay = 0) { if (!this.c) return; const c = this.c, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); p.pan.value = pan; o.connect(g).connect(p).connect(this.out); o.start(t); o.stop(t + dur + 0.05); }
  whoosh({ k, pan }) { this.puff('bandpass', 700, 2300, 0.35 * k, 0.22, pan, 0, 0.07); }
  splat({ k, pan }, big = false) { const v = (big ? 1.1 : 0.55) * k; this.puff('lowpass', 1900, 180, v, 0.16, pan); this.puff('bandpass', some(900, 1500), 350, v * 0.7, 0.3, pan, 0.03, 0.02); this.note('sine', 190, 60, v * 0.7, 0.16, pan); for (let i = 0; i < 4; i++) this.note('sine', some(300, 700), some(90, 160), v * 0.12, 0.08, pan, 0.08 + i * some(0.03, 0.07)); }
  /** A slide whistle down, and a thump. */
  fall({ k, pan }) { this.note('triangle', 1250, 260, 0.13 * k, 0.4, pan, 0.08); this.note('sine', 120, 45, 0.8 * k, 0.2, pan, 0.46); }
  take() { this.note('square', 620, 640, 0.045, 0.06); this.note('square', 930, 940, 0.05, 0.1, 0, 0.06); }
  point() { [784, 988, 1319].forEach((f, i) => this.note('triangle', f, f, 0.16, 0.2, 0, i * 0.055)); }
  empty() { this.note('square', 170, 120, 0.05, 0.12); }
  clash({ k, pan }) { this.splat({ k, pan }, true); this.note('triangle', 1600, 700, 0.12 * k, 0.25, pan); }
  tick(last) { this.note('square', last ? 1200 : 800, last ? 1190 : 790, 0.06, last ? 0.3 : 0.06); }
  /** Two very large hands. */
  clap({ k, pan }) { this.puff('bandpass', 1500, 750, 0.55 * k, 0.09, pan); this.puff('bandpass', 620, 380, 0.5 * k, 0.12, pan, 0.006); }
  horn() { for (const f of [311, 392, 466, 622]) for (const d of [0, 0.24, 0.42]) this.note('sawtooth', f, f * 0.995, 0.055, d > 0.3 ? 1.1 : 0.15, (f - 440) / 600, d); }
  /** Something rubber, off a wall. */
  boing({ k, pan }) { this.note('triangle', 170, 520, 0.3 * k, 0.16, pan); this.note('sine', 520, 240, 0.16 * k, 0.2, pan, 0.12); }
  /** The rules have just changed: up a crooked stair. */
  turn() { [196, 277, 370, 523, 740, 1047].forEach((f, i) => this.note('sawtooth', f, f * 1.03, 0.07, 0.14, (i - 2.5) * 0.2, i * 0.055)); }
  /** It was in your hand a moment ago. */
  poof() { this.puff('bandpass', 1800, 300, 0.3, 0.3); this.note('sine', 900, 200, 0.1, 0.25); }
  /** `loud`: 0 to 1, the music. `open`: whether it is being played in the room or heard through the floor. */
  update(dt, volume, { loud = 1, open = 1 } = {}) {
    this.t += dt; if (!this.c) { this.track.volume = Math.min(1, volume * loud * 0.6); this.beat = Math.max(0, Math.sin(this.t * 13)) ** 3; return; } const now = this.c.currentTime, talk = now < (this.ducked || 0) ? 0.6 : 1; this.music.gain.setTargetAtTime(volume * loud * talk * 0.75, now, 0.12); this.tone.frequency.setTargetAtTime(open ? 19000 : 520, now, 0.25);
    this.ear.getByteFrequencyData(this.bins); let e = 0; for (let i = 1; i < 4; i++) e += this.bins[i] / 765; this.low += (e - this.low) * Math.min(1, dt * 1.2); const kick = Math.max(0, Math.min(1, (e - this.low * 0.96) * 5)); this.beat = Math.max(this.beat - dt * 3.6, kick, 0);
  }
  stop() { this.over = true; for (const a of new Set([this.track, this.reel, this.final, this.record])) { a.pause(); a.removeAttribute('src'); a.load(); } if (!this.c) return; this.out.gain.setTargetAtTime(0, this.c.currentTime, 0.15); setTimeout(() => this.out.disconnect(), 1500); }
}
