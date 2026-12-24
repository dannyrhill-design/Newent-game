const NEAR = 2.7, IN = 0.55, OPEN = 0.5, BACK = 1.1; // metres, then seconds: into the mist, his face appears, back outside

/**
 * Walking up to the Beast: the mist closes in, his face fills the screen and he speaks,
 * then it clears on the lake again and he has gone elsewhere. Keeps the order of events only.
 * `length`: seconds he is on screen. `clock()`: how far his voice has got, or null, so that
 * his lips keep to it. `moved()` is called while the screen is covered.
 */
export class Meeting {
  constructor({ length, speak, hush, moved, clock = () => null }) { Object.assign(this, { length, speak, hush, moved, clock, stage: '', t: 0, fade: 0, met: 0 }); }

  get on() { return this.stage !== ''; }

  get face() { return this.stage === 'face'; }

  /** Is `eye` close enough, on the same level and in plain view? */
  meets(eye, beast, physics) { const p = beast.pos, d = Math.hypot(eye.x - p.x, eye.z - p.z); return !this.on && d < NEAR && Math.abs(eye.y - 1.66 - p.y) < 1.5 && physics.lineOfSight({ x: p.x, y: p.y + 1.9, z: p.z }, eye); }

  begin() { this.stage = 'in'; this.t = 0; this.met++; }

  /** Drop it, whatever stage it is at. */
  reset() { if (this.talking) this.hush(); this.talking = false; this.stage = ''; this.t = this.fade = 0; }

  /** `dt`: real seconds. While `paused`, everything holds and he stops talking; he picks up where he left off. */
  update(dt, paused = false) {
    if (!this.on) return; if (paused) { if (this.talking) { this.talking = false; this.hush(); } return; }
    this.t += dt;
    if (this.stage === 'in') { this.fade = Math.min(1, this.t / IN); if (this.t >= IN + 0.1) { this.stage = 'face'; this.t = 0; } } else if (this.stage === 'face') {
      if (!this.talking) { this.talking = true; this.speak(this.t); } else this.t = this.clock() ?? this.t;
      this.fade = Math.max(0, 1 - this.t / OPEN, 1 - (this.length - this.t) / OPEN);
      if (this.t >= this.length) { this.talking = false; this.hush(); this.stage = 'out'; this.t = 0; this.fade = 1; this.moved(); }
    } else { this.fade = Math.max(0, 1 - this.t / BACK); if (this.t >= BACK) { this.stage = ''; this.fade = 0; } }
  }
}
