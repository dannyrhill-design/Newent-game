import { Score } from './score.js';
import { SONGS } from './songs.js';
import { MOOD_NAMES } from '../world/moods.js';

/**
 * Plays what the composer in score.js writes. Every instrument is synthesised, so
 * there are no recordings to license or download.
 *
 * Each mood has its own channel, and walking fades the channels against each other.
 * They all share one long reverb and one tape-style echo, so the tail of one place
 * is still ringing as the next one begins. The pubs are the exception: going in or
 * out shuts one side's music off, echoes and all, within a second.
 */
const LOOKAHEAD = 0.6;  // seconds of notes handed to the sound card in advance, so slow frames can't be heard
const BLEND = 3.5;      // seconds for most of a change of mood to happen, on top of the soft edges on the ground
const DOOR = 0.4;       // the same as BLEND for a pub's band, which stays behind its door
const DUCKED = 0.25;    // how much of the music is left while someone is speaking

/** level evens out how loud the moods are; hall and echo are how much goes to each. */
const CHANNELS = {
  square: { level: 0.76, hall: 0.55, echo: 0.22 }, church: { level: 0.85, hall: 1, echo: 0.1 }, lake: { level: 0.8, hall: 0.8, echo: 0.5 },
  homes: { level: 0.63, hall: 0.6, echo: 0.6 }, railway: { level: 0.85, hall: 0.9, echo: 0.3 }, fields: { level: 0.82, hall: 0.9, echo: 0.2 }, club: { level: 1, hall: 0.5, echo: 0.2 },
  fayre: { level: 1, hall: 0.7, echo: 0.35 }, birds: { level: 1, hall: 0.9, echo: 0.45 }, scarecrows: { level: 1, hall: 0.6, echo: 0.3 },
  // the pubs keep a beat, so they get a small room in place of the long echoes
  george: { level: 0.66, hall: 0.1, room: 0.6 }, blackdog: { level: 1, hall: 0.02, room: 0.3 }, redlion: { level: 1.1, hall: 0.02, room: 0.2 },
};

/** The pub these shares put you in, if any. */
export const pubIn = (shares) => Object.keys(SONGS).find((n) => shares[n] > 0.5) || null;

const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export class Music {
  constructor(ctx, { volume = 0.7, random = Math.random, destination = ctx.destination } = {}) {
    this.ctx = ctx; this.random = random; this.score = new Score(random); this.shares = null; this.last = 0; this.volume = volume;
    const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    // a gentle ceiling, apart from the other sounds so footsteps don't pump the music
    const ceiling = ctx.createDynamicsCompressor(); ceiling.threshold.value = -12; ceiling.knee.value = 12; ceiling.ratio.value = 4; ceiling.attack.value = 0.05; ceiling.release.value = 0.6;
    this.master = gain(0); this.speech = gain(1); this.speech.connect(this.master).connect(ceiling).connect(destination);
    this.master.gain.setTargetAtTime(volume ** 1.5, ctx.currentTime, 2.5);

    // the town's music and the pubs' go through a door each, with their echoes, and only one is ever open
    this.town = gain(1); this.bar = gain(1); this.town.connect(this.speech); this.bar.connect(this.speech); this.pub = undefined;
    this.hall = ctx.createConvolver(); this.hall.buffer = this.space(7.5, 2.4); const hallCut = this.filter('highpass', 110); hallCut.connect(this.hall).connect(this.town);
    this.room = ctx.createConvolver(); this.room.buffer = this.space(1.7, 1.6); const roomCut = this.filter('highpass', 160); roomCut.connect(this.room).connect(this.bar);
    const barHall = ctx.createConvolver(); barHall.buffer = this.hall.buffer; const barCut = this.filter('highpass', 110); barCut.connect(barHall).connect(this.bar);
    this.echo = gain(1); const tape = ctx.createDelay(8), again = gain(0.52), worn = this.filter('lowpass', 1500), thin = this.filter('highpass', 180), heard = gain(0.6); tape.delayTime.value = 5.7;
    this.echo.connect(tape).connect(worn).connect(thin); thin.connect(again).connect(tape); thin.connect(heard).connect(this.town); thin.connect(hallCut);

    // slow waver, as from an old tape machine, and a faster one for the voices
    this.waver = this.wobble(0.19, 4); this.vibrato = this.wobble(4.6, 7);
    const wave = (list) => ctx.createPeriodicWave(new Float32Array(list.length + 1), Float32Array.from([0, ...list]));
    this.waves = { piano: wave([1, 0.42, 0.16, 0.1, 0.05, 0.03, 0.012]), organ: wave([1, 0.5, 0.08, 0.22, 0, 0.05, 0, 0.06]), reed: wave([1, 0.12, 0.3, 0.05, 0.1, 0.02, 0.03]) };
    this.breath = this.hiss(5);

    this.channels = {};
    for (const [name, c] of Object.entries(CHANNELS)) {
      const input = gain(c.level), fade = gain(0), hall = gain(c.hall), pub = name in SONGS; input.connect(fade); fade.connect(pub ? this.bar : this.town); fade.connect(hall).connect(pub ? barCut : hallCut);
      if (pub) { const g = gain(c.room); fade.connect(g).connect(roomCut); } else { const g = gain(c.echo); fade.connect(g).connect(this.echo); }
      this.channels[name] = { input, fade };
    }
    // under the surface: two delays that keep stretching and shrinking, so the lake's notes sway as if heard through water
    this.water = gain(1); this.water.connect(this.channels.lake.input);
    for (const [late, deep, rate, side] of [[0.021, 0.0045, 0.31, -0.8], [0.034, 0.006, 0.23, 0.8]]) { const d = ctx.createDelay(0.1), g = gain(0.55), p = ctx.createStereoPanner(); d.delayTime.value = late; this.wobble(rate, deep).connect(d.delayTime); p.pan.value = side; this.water.connect(d).connect(g).connect(p).connect(this.channels.lake.input); }
    // the George: a guitar amplifier that shivers, and a singer's throat
    this.amp = gain(0.72); const shiver = ctx.createOscillator(), depth = gain(0.26); shiver.frequency.value = 5.2; shiver.connect(depth).connect(this.amp.gain); shiver.start(); this.amp.connect(this.filter('lowpass', 2600)).connect(this.channels.george.input);
    this.throat = gain(1); for (const [f, q, v] of [[520, 3, 1], [1080, 5, 0.6], [2750, 6, 0.22]]) { const b = this.filter('bandpass', f, q), g = gain(v); this.throat.connect(b).connect(g).connect(this.channels.george.input); }
    this.kept = new Map();
    // the choir's mouth: three resonances that turn a buzz into an "ooh"
    this.mouth = gain(1); for (const [f, q, v] of [[380, 4, 1], [820, 7, 0.42], [2500, 9, 0.07]]) { const b = this.filter('bandpass', f, q), g = gain(v); this.mouth.connect(b).connect(g).connect(this.channels.church.input); }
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

  setVolume(v) { this.volume = v; this.master.gain.setTargetAtTime(v ** 1.5, this.ctx.currentTime, 0.15); }

  /** Sink under a voice, then come back slowly: duck(true) when it starts, duck(false) when it ends. */
  duck(on) { const g = this.speech.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(on ? DUCKED : 1, t, on ? 0.25 : 1.4); }

  /** Through a pub's door. The music you leave goes quickly; the town's comes back gently. */
  door(pub) {
    const t = this.ctx.currentTime, first = this.pub === undefined; this.pub = pub;
    for (const [side, open, slow] of [[this.town, !pub, 0.8], [this.bar, pub, 0.1]]) first ? side.gain.setValueAtTime(open ? 1 : 0, t) : side.gain.setTargetAtTime(open ? 1 : 0, t, open ? slow : 0.2);
  }

  /** Call every frame with the shares from Moods.at. Cheap: it only does anything four times a second, or as you go through a pub's door. */
  update(shares) {
    const t = this.ctx.currentTime, dt = t - this.last, pub = pubIn(shares), moved = pub !== this.pub; if (moved) this.door(pub); if (this.shares && dt < 0.25 && !moved) return;
    this.last = t;
    if (!this.shares) this.shares = Object.fromEntries(MOOD_NAMES.map((n) => [n, shares[n] || 0])); // begin where you are standing
    if (moved && !pub) for (const n of MOOD_NAMES) if (!(n in SONGS)) this.shares[n] = shares[n] || 0; // back in the street, its door does the fading
    const planned = {}, part = (over) => 1 - Math.exp(-Math.min(dt, 2) / over), slow = part(BLEND), quick = part(DOOR);
    for (const n of MOOD_NAMES) {
      const now = (this.shares[n] += ((shares[n] || 0) - this.shares[n]) * (n in SONGS ? quick : slow));
      this.channels[n].fade.gain.setTargetAtTime(Math.sqrt(now), t, 0.3); // square root keeps the loudness level through a blend
      planned[n] = Math.max(now, shares[n] || 0);
    }
    for (const note of this.score.advance(t + LOOKAHEAD, planned)) this.play(note);
  }

  play({ mood, voice, midi, at, len, vel, pan }) {
    const c = this.ctx, t = Math.max(at, c.currentTime + 0.01), p = c.createStereoPanner(); p.pan.value = pan; p.connect(voice === 'choir' ? this.mouth : voice === 'twang' ? this.amp : voice === 'croon' ? this.throat : mood === 'lake' && voice !== 'lapping' ? this.water : this.channels[mood].input);
    this[voice](hertz(midi), t, len, vel, p);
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
}
