import { whereIn } from './ending.js';

/**
 * A way into the Red Room that comes up out of the ground in the town, and is walked into: the big top at the Onion Fayre.
 * It comes up when its ending is open and the player is near enough to see it, and goes down again if another ending opens
 * instead. The room itself is the lake's (world/ending.js). No drawing code in here.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const OUT = 0.9, IN = 1.1; // seconds to fade out and back in

/**
 * `state`:
 *   sleep    nothing there      rising, sinking   on its way up or down      up   it stands there, and can be walked into
 *   room     you are in the Red Room
 * `lift` is how far it is up and `veil` how dark the screen is, 0 to 1.
 */
export class Way {
  /**
   * `at`: { x, y, z, fx, fz, r, porch, half }: its middle and the way it faces, how far round it nobody can walk, and how far in front
   * and how wide the way in is. `room`: the middle of the Red Room, { x, z }. `due()`: whether this ending is open.
   * `seen`: metres from which it is seen to come up; `rise`: seconds that takes; `near`, `far`: what it says, close by and from anywhere else.
   */
  constructor({ at, room, due, seen = 75, rise = 10, near = '', far = '', wait = 7 }) { Object.assign(this, { at, room, due, seen, rise, words: { near, far }, wait }); this.onSay = this.onRise = this.onCall = this.onEnter = this.onLeave = this.onLight = null; this.reset(); }

  reset() { this.set('sleep'); this.lift = 0; this.veil = 0; this.dark = null; this.lit = false; this.idle = 0; this.called = 9; this.told = {}; }
  set(state) { this.state = state; this.t = 0; }
  get inRoom() { return this.state === 'room'; }
  /** Somebody ought to come: it is open, and nobody is in it. */
  get calling() { return this.due() && !this.inRoom; }

  /** Metres to its left and in front of it. */
  local(p) { const { x, z, fx, fz } = this.at, u = p.x - x, v = p.z - z; return [u * fz - v * fx, u * fx + v * fz]; }
  /** Outside, on the way in, `d` metres in front of it, looking away from it. */
  before(d = 2.4) { const { x, z, fx, fz, porch } = this.at; return { x: x + fx * (porch + d), z: z + fz * (porch + d), yaw: Math.atan2(-fx, -fz) }; }

  /** Nobody walks through its sides, or stands where it is coming up. */
  push(p) {
    if (this.lift < 0.02 || this.inRoom) return; const { x, z, r, porch, half } = this.at, [side, fore] = this.local(p), d = Math.hypot(p.x - x, p.z - z), pad = 0.35; if (d > porch + pad) return;
    if (fore > 0 && Math.abs(side) < half + pad && fore > r * 0.8) { // in the porch
      const s = this.state === 'up' ? clamp(side, -half + pad, half - pad) : side, f = this.state === 'up' ? fore : porch + pad; const { fx, fz } = this.at; p.x = x + fz * s + fx * f; p.z = z - fx * s + fz * f; return;
    }
    if (d < r + pad) { const k = (r + pad) / (d || 1); p.x = d ? x + (p.x - x) * k : x + r + pad; p.z = z + (p.z - z) * k; }
  }

  fade(then) { if (!this.dark) this.dark = then; }

  /** `player`: where you stand, or null when nobody is out there. `free`: whether the screen is yours, so that something may begin. */
  update(dt, player, free = true) {
    if (this.dark) { this.veil = Math.min(1, this.veil + dt / OUT); if (this.veil === 1) { const then = this.dark; this.dark = null; then(); } } else this.veil = Math.max(0, this.veil - dt / IN);
    this.t += dt; this.called += dt; const open = this.due(), d = player ? Math.hypot(player.x - this.at.x, player.z - this.at.z) : Infinity;
    if (this.state === 'room') { if (player && free && !this.dark) this.inside(player); return; }
    if (open && player && free) this.call(dt, d);
    if (this.state === 'sleep') { if (open && free && d < this.seen) { this.set('rising'); this.onRise?.(); } return; }
    if (!open && this.state !== 'sinking') this.set('sinking');
    if (this.state === 'sinking') { this.lift = Math.max(0, this.lift - (1.6 * dt) / this.rise); if (!this.lift) this.reset(); return; }
    if (this.state === 'rising') { this.lift = smooth(this.t / this.rise); if (this.t >= this.rise) { this.lift = 1; this.set('up'); } return; }
    if (!player || !free) return; const [side, fore] = this.local(player);
    if (fore > 0 && fore < this.at.porch - 0.5 && Math.abs(side) < this.at.half) this.fade(() => { this.set('room'); this.lit = false; this.onEnter?.(); });
  }

  /** Heard now and then from wherever you are, and a word in your ear once from afar and once close by. */
  call(dt, d) {
    if (this.called > 14) { this.called = 0; this.onCall?.(d); } this.idle += dt;
    if (d < this.seen) { if (this.state === 'up' && !this.told.near) { this.told.near = this.told.far = true; this.onSay?.(this.words.near, 8); } } else if (!this.told.far && this.idle > this.wait) { this.told.far = true; this.onSay?.(this.words.far, 8); }
  }

  /** In the Red Room: into the light, or out through the gap in the curtains. */
  inside(pos) {
    const w = whereIn(this.room, pos); if (w === 'light') { if (!this.lit) { this.lit = true; this.onLight?.(); } } else if (w) this.lit = false;
    if (w === 'out') this.fade(() => { this.set('up'); this.lift = 1; this.onLeave?.(this.before()); });
  }
}
