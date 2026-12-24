/**
 * What lives at the bottom of the lake. Now and then, and never when you expect it, an arm
 * comes up out of the deep water: sometimes only the tip, sometimes all of it, once in a
 * while more than one. No rendering in here, so it can be tested on its own.
 */
export const CLIPS = { peek: { length: 7, up: 1.5, gone: 5.5 }, rise: { length: 4, up: 1.5 }, sway: { length: 8 }, slap: { length: 5.2, hit: 2.1, rate: 1.12 }, sink: { length: 3.6, gone: 2.6 } };
export const UP = 10; // seconds: whatever comes up together is back under within this
const NEAR = 42, OMEN = 2.6; // metres from the water that count as being at the lake; seconds of bubbles first

export class Deep {
  /** `lake`: world/lake.js. Nothing comes up inside the circles in `clear`, { x, z, r }. The callbacks get the arm: `onStir` as bubbles come up, `onBreak` as it comes through, `onSlap(arm, x, z)` where it lands, `onGone` when it has sunk. */
  constructor(lake, random = Math.random) { this.lake = lake; this.random = random; this.wait = 16 + random() * 26; this.arms = []; this.clear = []; this.onStir = this.onBreak = this.onSlap = this.onGone = null; }

  range(a, b) { return a + (b - a) * this.random(); }

  /** Metres from a point to the lake's nearest edge, 0 over the water. */
  away(p) { const l = this.lake, d = Math.hypot(Math.max(l.x0 - p.x, 0, p.x - l.x1), Math.max(l.z0 - p.z, 0, p.z - l.z1)); return d > 12 ? d : Math.max(0, l.signed(p.x, p.z)); }

  /** A place over deep water to come up at: where the player is likely to see it, with room to come down flat. */
  place(eye, yaw, near = 19, far = 42) {
    let best = null; const l = this.lake, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    for (let i = 0; i < 160; i++) {
      const a = this.random() * 6.283, d = this.range(near, far), x = eye.x + Math.cos(a) * d, z = eye.z + Math.sin(a) * d; if (l.signed(x, z) > -9 || this.clear.some((c) => Math.hypot(c.x - x, c.z - z) < c.r)) continue;
      const turn = Math.atan2(eye.x - x, eye.z - z) + this.range(-1.2, 1.2); if (![5, 10, 14.5].every((k) => l.signed(x + Math.sin(turn) * k, z + Math.cos(turn) * k) < -1.5)) continue;
      const ahead = (Math.cos(a) * fx + Math.sin(a) * fz), score = ahead * 1.4 - Math.abs(d - 23) / 22 + this.random() * 0.7; if (!best || score > best.score) best = { x, z, yaw: turn, score };
    }
    return best;
  }

  /** Bring something up now. `kind`: 'peek', 'arm' or 'several'. */
  stir(eye, yaw, kind = this.random() < 0.34 ? 'peek' : this.random() < 0.16 ? 'several' : 'arm') {
    const n = kind === 'several' ? 2 + Math.floor(this.random() * 2) : 1, first = this.place(eye, yaw); if (!first) return false;
    for (let i = 0; i < n; i++) {
      let at = first; if (i) { at = null; for (let k = 0; k < 30 && !at; k++) { const a = this.random() * 6.283, d = this.range(4.5, 9), x = first.x + Math.cos(a) * d, z = first.z + Math.sin(a) * d; if (this.lake.signed(x, z) < -5 && this.arms.every((o) => Math.hypot(o.x - x, o.z - z) > 4)) at = { x, z, yaw: first.yaw + this.range(-0.9, 0.9) }; } if (!at) continue; }
      const late = i * this.range(0.5, 1.1), plan = kind === 'peek' ? ['peek'] : ['rise', !i && this.random() < 0.55 ? 'slap' : 'sway', 'sink'], sway = UP - 0.35 - late - (CLIPS.rise.length - CLIPS.rise.up) - CLIPS.sink.gone; // those that follow the first go down with it
      this.arms.push({ x: at.x, z: at.z, yaw: at.yaw, sway, size: i ? this.range(1.1, 1.4) : this.range(1.6, 1.95), plan, step: -1, clip: null, t: -(OMEN + late), stirred: false, up: false, hit: false });
    }
    return true;
  }

  /** Solid shapes for things that fly about: { x, z, y0, y1, r }. */
  bodies() { return this.arms.filter((a) => a.up).map((a) => ({ x: a.x, z: a.z, y0: this.lake.y - 1, y1: this.lake.y + (a.clip === 'peek' ? 2 : 7.4) * a.size, r: 1.5 * a.size })); }

  update(dt, eye, yaw) {
    if (!this.arms.length && eye && this.away(eye) < NEAR && (this.wait -= dt) <= 0) this.wait = this.stir(eye, yaw) ? this.range(45, 150) : 3;
    for (const a of this.arms) {
      a.t += dt * (a.rate = CLIPS[a.clip]?.rate || 1); if (!a.stirred) { a.stirred = true; this.onStir?.(a); }
      if (a.step < 0) { if (a.t < 0) continue; a.step = 0; a.clip = a.plan[0]; }
      const lasts = () => (a.clip === 'sway' ? a.sway : c.length); let c = CLIPS[a.clip]; while (c && a.t >= lasts()) { a.t -= lasts(); a.clip = a.plan[++a.step]; a.hit = false; c = CLIPS[a.clip]; if (!c) a.done = true; }
      if (!c) continue;
      if (!a.up && c.up && a.t >= c.up && !(c.gone && a.t >= c.gone)) { a.up = true; this.onBreak?.(a); }
      if (a.up && c.gone && a.t >= c.gone) { a.up = false; this.onGone?.(a); }
      if (c.hit && !a.hit && a.t >= c.hit) { a.hit = true; this.onSlap?.(a, a.x + Math.sin(a.yaw) * 5.5 * a.size, a.z + Math.cos(a.yaw) * 5.5 * a.size); }
    }
    this.arms = this.arms.filter((a) => !a.done);
  }
}
