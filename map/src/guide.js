/**
 * Getting round things for somebody walking with a joystick, who can't make small corrections as a mouse can.
 * It feels a little way ahead. When the way is shut it finds the nearest direction that is open, so you walk
 * round a lamp post or along a wall, and through a doorway you are nearly in line with. No drawing code in here.
 * Directions are angles like the player's yaw: 0 looks along -z, and more is to the left.
 */
const AHEAD = 0.8, STRIDE = 0.2, TURNS = [12, 24, 36, 48, 60, 72, 84, 100, 120, 140].map((d) => (d * Math.PI) / 180);
const STEADY = 0.45; // how much further round it would rather go, in radians, than change its mind about which side
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Can you walk that way for `far` metres without being pushed aside? */
export function open(physics, pos, way, far = AHEAD) {
  const p = { x: pos.x, y: pos.y, z: pos.z }, dx = -Math.sin(way) * STRIDE, dz = -Math.cos(way) * STRIDE; physics.resolve(p);
  for (let d = 0; d < far; d += STRIDE) { const x = p.x + dx, z = p.z + dz; p.x = x; p.z = z; physics.resolve(p); if (Math.hypot(p.x - x, p.z - z) > 0.05) return false; const g = physics.ground(p.x, p.z, p.y); if (g > p.y - 0.4) p.y = g; }
  return true;
}

export class Guide {
  /** `doorways()`: the ways in and out near by, { x, z, nx, nz, half, y }, with n square to the opening. */
  constructor(physics, doorways = () => []) { this.physics = physics; this.doorways = doorways; this.side = 0; this.shut = 0; this.clear = 0; }

  /** A doorway just ahead that you are nearly in line with: the way to the middle of it, or null. */
  door(pos, way) {
    const hx = -Math.sin(way), hz = -Math.cos(way);
    for (const d of this.doorways()) {
      if (d.y !== undefined && Math.abs(d.y - pos.y) > 1.2) continue; const ax = pos.x - d.x, az = pos.z - d.z; if (ax * ax + az * az > 6) continue;
      const s = Math.sign(ax * d.nx + az * d.nz) || 1, far = (ax * d.nx + az * d.nz) * s, off = Math.abs(-ax * d.nz + az * d.nx), into = -(hx * d.nx + hz * d.nz) * s;
      if (far < 0.05 || far > 2 || off > d.half + 0.7 || into < 0.55) continue; // behind you, too far to one side, or not where you are going
      const past = off < d.half - 0.32 ? 0.8 : -Math.min(0.45, far * 0.6); return Math.atan2(-(d.x - d.nx * s * past - pos.x), -(d.z - d.nz * s * past - pos.z)); // first in front of it, then through
    }
    return null;
  }

  /** How far to one side of `way` to walk, in radians. `lean`: the side you are pushing towards, 1 left, -1 right. `pressing`: standing where there is something to use, so stay put for a while. */
  veer(dt, pos, way, lean = 0, pressing = false) {
    const door = this.door(pos, way); if (door !== null) { this.shut = 0; return wrap(door - way); }
    if (open(this.physics, pos, way)) { this.shut = 0; if ((this.clear += dt) > 0.6) this.side = 0; return 0; }
    this.clear = 0; this.shut += dt; if (pressing && this.shut < 1.2) return 0;
    const most = this.shut < 0.25 ? 1.1 : this.shut < 0.7 ? 1.5 : 9; let best = 0, least = Infinity; // straight at a wall you stop for a moment before being taken along it, and out of a corner after another
    for (const t of TURNS) { if (t > most || t - STEADY > least) break; for (const s of [1, -1]) { const cost = t + (this.side && s !== this.side ? STEADY : 0) + (lean && s !== lean ? 0.2 : 0); if (cost < least && open(this.physics, pos, way + s * t)) { best = s * t; least = cost; } } }
    if (best) this.side = Math.sign(best); return best;
  }
}
