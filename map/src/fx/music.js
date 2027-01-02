import { Instruments, hertz } from './instruments.js';
import { Score } from './score.js';
import { SONGS } from './songs.js';
import { MOOD_NAMES } from '../world/moods.js';

/**
 * Plays what the composer in score.js writes. The instruments are in instruments.js.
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
  day: { level: 0.76, hall: 0.6, echo: 0.25 }, square: { level: 0.76, hall: 0.55, echo: 0.22 }, church: { level: 0.85, hall: 1, echo: 0.1 }, lake: { level: 0.8, hall: 0.8, echo: 0.5 },
  homes: { level: 0.63, hall: 0.6, echo: 0.6 }, railway: { level: 0.85, hall: 0.9, echo: 0.3 }, fields: { level: 0.82, hall: 0.9, echo: 0.2 }, club: { level: 1, hall: 0.5, echo: 0.2 },
  fayre: { level: 1, hall: 0.7, echo: 0.35 }, birds: { level: 1, hall: 0.9, echo: 0.45 }, scarecrows: { level: 1, hall: 0.6, echo: 0.3 },
  redroom: { level: 1, hall: 0.8, echo: 0.3 },
  // the pubs keep a beat, so they get a small room in place of the long echoes
  george: { level: 0.66, hall: 0.1, room: 0.6 }, blackdog: { level: 1, hall: 0.02, room: 0.3 }, redlion: { level: 1.1, hall: 0.02, room: 0.2 }, glam: { level: 0.65, hall: 0.02, room: 0.16 },
};

/** The pub these shares put you in, if any. */
export const pubIn = (shares) => Object.keys(SONGS).find((n) => shares[n] > 0.5) || null;

export class Music extends Instruments {
  constructor(ctx, { volume = 0.7, random = Math.random, brief = false, destination = ctx.destination } = {}) {
    super(ctx, random); this.score = new Score(random); this.shares = null; this.last = 0; this.volume = volume;
    const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    // a gentle ceiling, apart from the other sounds so footsteps don't pump the music
    const ceiling = ctx.createDynamicsCompressor(); ceiling.threshold.value = -12; ceiling.knee.value = 12; ceiling.ratio.value = 4; ceiling.attack.value = 0.05; ceiling.release.value = 0.6;
    this.master = gain(0); this.speech = gain(1); this.speech.connect(this.master).connect(ceiling).connect(destination); this.rest = (on) => (on ? ceiling.disconnect() : ceiling.connect(destination));
    this.master.gain.setTargetAtTime(volume ** 1.5, ctx.currentTime, 2.5);

    // the town's music and the pubs' go through a door each, with their echoes, and only one is ever open
    this.town = gain(1); this.bar = gain(1); this.town.connect(this.speech); this.bar.connect(this.speech); this.pub = undefined; this.shutting = new Map();
    this.hall = ctx.createConvolver(); this.hall.buffer = brief ? this.space(4.5, 1.5) : this.space(7.5, 2.4); /* on a phone the last of the echo, too faint to hear, is left off: working it out is half of what the music costs */ const hallCut = this.filter('highpass', 110); hallCut.connect(this.hall).connect(this.town); this.far = hallCut;
    this.room = ctx.createConvolver(); this.room.buffer = this.space(1.7, 1.6); const roomCut = this.filter('highpass', 160); roomCut.connect(this.room).connect(this.bar);
    const barHall = ctx.createConvolver(); barHall.buffer = this.hall.buffer; const barCut = this.filter('highpass', 110); barCut.connect(barHall).connect(this.bar);
    this.echo = gain(1); const tape = ctx.createDelay(8), again = gain(0.52), worn = this.filter('lowpass', 1500), thin = this.filter('highpass', 180), heard = gain(0.6); tape.delayTime.value = 5.7;
    this.echo.connect(tape).connect(worn).connect(thin); thin.connect(again).connect(tape); thin.connect(heard).connect(this.town); thin.connect(hallCut);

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
    // the choir's mouth: three resonances that turn a buzz into an "ooh"
    this.mouth = gain(1); for (const [f, q, v] of [[380, 4, 1], [820, 7, 0.42], [2500, 9, 0.07]]) { const b = this.filter('bandpass', f, q), g = gain(v); this.mouth.connect(b).connect(g).connect(this.channels.church.input); }
  }

  setVolume(v) { this.volume = v; this.master.gain.setTargetAtTime(v ** 1.5, this.ctx.currentTime, 0.15); }

  /** Sink under a voice, then come back slowly: duck(true) when it starts, duck(false) when it ends. */
  duck(on) { const g = this.speech.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(on ? DUCKED : 1, t, on ? 0.25 : 1.4); }

  /** Through a pub's door. The music you leave goes quickly; the town's comes back gently. */
  door(pub) {
    const t = this.ctx.currentTime, first = this.pub === undefined; this.pub = pub;
    for (const [side, open, slow] of [[this.town, !pub, 0.8], [this.bar, pub, 0.1]]) { this.plug(side, !!open); first ? side.gain.setValueAtTime(open ? 1 : 0, t) : side.gain.setTargetAtTime(open ? 1 : 0, t, open ? slow : 0.2); }
  }

  /** A side that is shut is unplugged as soon as it has died away: its echoes are most of what the sound costs, and would be worked out all the same. */
  plug(side, open) { clearTimeout(this.shutting.get(side)); if (open) side.connect(this.speech); else this.shutting.set(side, setTimeout(() => side.disconnect(), 1500)); }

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

  /** Beats gone by in the pub or club you are in, for dancers and lights; null anywhere else. */
  get beat() { return this.pub ? this.score.bands.find((b) => b.mood === this.pub).beatAt(this.ctx.currentTime) : null; }

  play({ mood, voice, midi, at, len, vel, pan }) {
    const c = this.ctx, t = Math.max(at, c.currentTime + 0.01), p = c.createStereoPanner(); p.pan.value = pan; p.connect(voice === 'choir' ? this.mouth : voice === 'twang' ? this.amp : voice === 'croon' ? this.throat : mood === 'lake' && voice !== 'lapping' ? this.water : this.channels[mood].input);
    this[voice](hertz(midi), t, len, vel, p);
  }
}
