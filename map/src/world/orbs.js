import { rng } from './rng.js';

/**
 * Little lights that drift about like fireflies: they hover, dart, curl and pulse.
 * One that touches anything at all goes out, and comes back a few metres away.
 * No rendering in here, so it can be tested on its own.
 */
export const ORB = 0.06; // metres across the middle to the edge
const ROAM = 7, LOW = 0.55, HIGH = 2.7, CELL = 8;

const DANCERS = 3;

export class Orbs {
  /**
   * `homes`: [x, z, colour] spots they stay near; the colour is optional. `surface(x, z)`: height of the ground or water.
   * `trees`: { x, z, trunk, r, y0, y1 }, solid between two heights above the ground out to r, with a bare trunk below.
   */
  constructor({ homes, surface, physics, trees = [], seed = 909 }) {
    this.surface = surface; this.physics = physics; this.r = rng(seed); this.onTouch = null; this.time = 0; this.invite = 2;
    this.grid = new Map(); for (const t of trees) t.g = surface(t.x, t.z); for (const t of trees) for (let i = Math.floor((t.x - t.r - 1) / CELL); i <= Math.floor((t.x + t.r + 1) / CELL); i++) for (let j = Math.floor((t.z - t.r - 1) / CELL); j <= Math.floor((t.z + t.r + 1) / CELL); j++) { const k = i * 4096 + j; this.grid.has(k) ? this.grid.get(k).push(t) : this.grid.set(k, [t]); }
    this.list = homes.map(([hx, hz, colour]) => ({ hx, hz, colour, x: hx, y: 0, z: hz, vx: 0, vy: 0, vz: 0, heading: this.r() * 6.283, turn: 0, speed: 0.4, climb: 0, change: 0, phase: this.r() * 9, beat: this.r.range(2.6, 5.2), dance: 0, tired: 0, lit: false, wait: this.r() * 2, glow: 0, flare: 0 }));
  }

  /** Height below an orb, worked out afresh only once it has moved a hand's breadth. */
  under(o, x = o.x, z = o.z) { if (!(Math.abs(x - o.gx) < 0.12 && Math.abs(z - o.gz) < 0.12)) { o.gx = x; o.gz = z; o.g = this.surface(x, z); } return o.g; }

  /** Does something at this point touch ground, water, a wall, a tree or one of `others` ({x, y0, y1, z, r})? */
  touching(x, y, z, pad, others = [], self) {
    if (y - pad < (self ? this.under(self, x, z) : this.surface(x, z))) return true;
    for (const b of this.physics.near(x, z).boxes) { if (y + pad < b.y0 || y - pad > b.y1) continue; const rx = x - b.x, rz = z - b.z; if (Math.abs(rx * b.dx + rz * b.dz) < b.hx + pad && Math.abs(-rx * b.dz + rz * b.dx) < b.hz + pad) return true; }
    for (const t of this.grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || []) { const h = y - t.g, d = Math.hypot(x - t.x, z - t.z); if (h < t.y1 && d < (h > t.y0 ? t.r : t.trunk) + pad) return true; }
    for (const o of others) if (y + pad > o.y0 && y - pad < o.y1 && Math.hypot(x - o.x, z - o.z) < o.r + pad) return true;
    for (const o of this.list) if (o !== self && o.lit && Math.abs(o.x - x) < pad * 2 && Math.hypot(o.x - x, o.y - y, o.z - z) < ORB + pad) return true;
    return false;
  }

  /** Somewhere clear between `near` and `far` metres off, not straying from home. */
  reappear(o, others, near, far) {
    const { r } = this;
    for (let i = 0; i < 24; i++) {
      const a = r() * 6.283, d = r.range(near, far), x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; if (Math.hypot(x - o.hx, z - o.hz) > Math.max(ROAM + 5, Math.hypot(o.x - o.hx, o.z - o.hz) - 1)) continue;
      const y = this.surface(x, z) + r.range(0.8, 2); if (this.touching(x, y, z, 0.45, others, o)) continue;
      Object.assign(o, { x, y, z, vx: 0, vy: 0, vz: 0, lit: true, glow: 0, flare: 0, change: 0, heading: r() * 6.283 }); return true;
    }
    return false;
  }

  /** Up to three at a time leave their places to circle the Beast (`host`: { pos, vx, vz }), then drift off so that others can have a turn. */
  ask(dt, host) {
    const { r } = this, p = host.pos; let n = 0; for (const o of this.list) if (o.dance > 0) n++;
    if ((this.invite -= dt) > 0 || n >= DANCERS) return; this.invite = r.range(0.8, 3.5); let best = null, bd = 28;
    for (const o of this.list) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (o.lit && o.dance <= 0 && o.tired <= 0 && d < bd && d > 1.2) { bd = d; best = o; } }
    if (best) Object.assign(best, { dance: r.range(11, 20), angle: Math.atan2(best.z - p.z, best.x - p.x), spin: r.range(0.9, 1.6) * (r.chance(0.5) ? 1 : -1), wide: r.range(1.75, 2.05) });
  }

  /** The dance is over: everyone drifts off. */
  scatter() { for (const o of this.list) if (o.dance > 0) o.dance = 1e-6; }

  update(dt, others = [], host = null) {
    const { r } = this; this.time += dt; if (host) this.ask(dt, host);
    for (const o of this.list) {
      o.tired -= dt; if (o.dance > 0 && ((o.dance -= dt) <= 0 || !o.lit || !host)) { o.dance = 0; o.tired = r.range(22, 40); o.change = 0; }
      if (!o.lit) { o.flare = Math.max(0, o.flare - dt * 3.5); if ((o.wait -= dt) < 0 && !this.reappear(o, others, o.seen ? 2.5 : 0, o.seen ? 6 : 6)) o.wait = 0.4; else if (o.lit) o.seen = true; continue; }
      if ((o.change -= dt) < 0) { // a new mood: hang still, amble, or dart
        const k = r(); o.speed = k < 0.3 ? r.range(0.03, 0.12) : k < 0.85 ? r.range(0.3, 0.75) : r.range(1, 1.7); o.change = k < 0.85 ? r.range(0.7, 2.4) : r.range(0.25, 0.6); o.turn = r.range(-2.4, 2.4); o.climb = r.range(-0.32, 0.34);
      }
      o.heading += (o.turn + Math.sin(this.time * 2.3 + o.phase) * 0.8) * dt;
      const ax = o.hx - o.x, az = o.hz - o.z, far = Math.hypot(ax, az); // too far out: curl back towards home
      if (far > ROAM) { let d = Math.atan2(az, ax) - o.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); o.heading += d * Math.min(1, dt * 1.6); }
      if (o.dance > 0) { // spiral in, then loop round him, rising and dipping
        const p = host.pos; o.angle += o.spin * dt * (1 + 0.35 * Math.sin(this.time * 1.3 + o.phase)); const now = Math.hypot(o.x - p.x, o.z - p.z), R = o.wide + 0.22 * Math.sin(this.time * 2.1 + o.phase), a = now > R + 1.5 ? (o.angle = Math.atan2(o.z - p.z, o.x - p.x) + 0.25 * Math.sign(o.spin)) : o.angle;
        let ux = p.x + Math.cos(a) * R - o.x, uz = p.z + Math.sin(a) * R - o.z; const far = Math.hypot(ux, uz), go = Math.min(2.3, far * 2.6) / (far || 1), k = 1 - Math.exp(-dt * 6), up = p.y + 1.4 + 0.6 * Math.sin(this.time * 1.15 + o.phase * 2);
        o.vx += (ux * go + host.vx - o.vx) * k; o.vz += (uz * go + host.vz - o.vz) * k; o.vy += (Math.max(-0.9, Math.min(0.9, (up - o.y) * 1.8)) - o.vy) * k; o.heading = Math.atan2(o.vz, o.vx); o.change = 0;
      } else {
      const h = o.y - this.under(o), lift = h < LOW ? (LOW - h) * 1.6 : h > HIGH ? (HIGH - h) * 0.9 : 0, k = 1 - Math.exp(-dt * 2.6);
      o.vx += (Math.cos(o.heading) * o.speed - o.vx) * k; o.vz += (Math.sin(o.heading) * o.speed - o.vz) * k; o.vy += (o.climb + lift + Math.sin(this.time * 1.7 + o.phase * 3) * 0.12 - o.vy) * k;
      }
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const beat = ((this.time + o.phase) / o.beat) % 1, pulse = beat < 0.18 ? beat / 0.18 : Math.pow(1 - (beat - 0.18) / 0.82, 1.4); // quick to brighten, slow to fade, never quite out
      o.glow += ((o.dance > 0 ? 0.62 + 0.38 * pulse : 0.34 + 0.66 * pulse) - o.glow) * (1 - Math.exp(-dt * 5));
      if (this.touching(o.x, o.y, o.z, ORB, others, o)) { o.lit = false; o.wait = r.range(0.7, 1.7); o.flare = 1; o.glow = 0; this.onTouch?.(o); }
    }
  }
}
