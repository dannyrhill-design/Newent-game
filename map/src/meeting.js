const NEAR = 2.7, IN = 0.55, OPEN = 0.5, BACK = 1.1; // metres, then seconds: into the mist, his face appears, back outside

/**
 * Walking up to the Beast: the mist closes in, his face fills the screen and he speaks, then it clears on the lake again and he
 * has gone elsewhere. Once the puzzles are open he waits, after his first words, for a question, and only goes when he has
 * answered it. Keeps the order of events only.
 * `length`: seconds he is on screen. `clock()`: how far his voice has got, or null, so that his lips keep to it.
 * `moved()` is called while the screen is covered, as he goes. `onAsk()`: his face is here, and he will take a question.
 * `jig`: how long he dances after an answer that asks for it; `onDance()` is called as he begins.
 */
export class Meeting {
  constructor({ length, speak, hush, moved, clock = () => null, onAsk = () => {}, onDance = () => {}, jig = 9 }) { Object.assign(this, { length, speak, hush, moved, clock, onAsk, onDance, jig, stage: '', t: 0, fade: 0, met: 0, asks: false, dances: false }); }

  get on() { return this.stage !== ''; }

  get face() { return this.stage === 'face'; }

  get dancing() { return this.stage === 'dance'; }

  /** Has he said his first words, and is he waiting for yours? */
  get waiting() { return this.face && this.asks && this.t >= this.length; }

  /** Is `eye` close enough, on the same level and in plain view? */
  meets(eye, beast, physics) { const p = beast.pos, d = Math.hypot(eye.x - p.x, eye.z - p.z); return !this.on && !(beast.gone > 0) && d < NEAR && Math.abs(eye.y - 1.66 - p.y) < 1.5 && physics.lineOfSight({ x: p.x, y: p.y + 1.9, z: p.z }, eye); }

  /** `asks`: he will wait for a question. */
  begin(asks = false) { this.stage = 'in'; this.t = 0; this.met++; this.asks = asks; this.dances = this.after = false; }

  /** You have asked: he answers for `length` seconds, and then dances if that is part of it. */
  answer(length, dances = false) { if (!this.face || !this.asks) return; this.quiet(); this.asks = false; this.after = true; this.length = length; this.dances = dances; this.t = 0; }

  quiet() { if (this.talking) { this.talking = false; this.hush(); } }

  /** Out of sight, and back to the lake. */
  leave() { this.quiet(); this.asks = false; this.stage = 'out'; this.t = 0; this.fade = 1; this.moved(); }

  /** Drop it, whatever stage it is at. */
  reset() { this.quiet(); this.asks = false; this.stage = ''; this.t = this.fade = 0; }

  /** `dt`: real seconds. While `paused`, everything holds and he stops talking; he picks up where he left off. */
  update(dt, paused = false) {
    if (!this.on) return; if (paused) { this.quiet(); return; }
    this.t += dt;
    if (this.stage === 'in') { this.fade = Math.min(1, this.t / IN); if (this.t >= IN + 0.1) { this.stage = 'face'; this.t = 0; if (this.asks) this.onAsk(); } } else if (this.stage === 'face') {
      if (this.waiting) { this.quiet(); this.fade = 0; return; }
      if (!this.talking) { this.talking = true; this.speak(this.t); } else this.t = this.clock() ?? this.t;
      this.fade = Math.max(0, this.after ? 0 : 1 - this.t / OPEN, this.asks ? 0 : 1 - (this.length - this.t) / OPEN);
      if (this.t < this.length || this.asks) return;
      if (this.dances) { this.quiet(); this.stage = 'dance'; this.t = 0; this.fade = 1; this.onDance(); } else this.leave();
    } else if (this.stage === 'dance') { this.fade = Math.max(0, 1 - this.t / OPEN, 1 - (this.jig - this.t) / OPEN); if (this.t >= this.jig) this.leave(); }
    else { this.fade = Math.max(0, 1 - this.t / BACK); if (this.t >= BACK) { this.stage = ''; this.fade = 0; } }
  }
}
