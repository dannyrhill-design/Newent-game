import { rng } from './rng.js';

/**
 * Where the friendly Beast goes and what he is up to: he strolls the lake paths on two feet,
 * stops now and then to look about, and turns to wave when somebody comes near.
 * No rendering in here. `doing` is one of walk, idle, turn, wave; or, while he is `aboard` the ferry
 * (see ending.js, which sets it to { x, y, z, yaw, doing }), punt, ferry, ask.
 */
export const WALK = 1.07; // metres a second, to match his stride
const NOTICE = 17, CLOSE = 3.2, STEP = 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Joins the paths into one network of spots about two metres apart, and keeps the part of it that he can walk round. */
export function network(trails, ok) {
  const spots = [], join = (a, b) => { if (a !== b && !spots[a].to.includes(b)) { spots[a].to.push(b); spots[b].to.push(a); } };
  for (const pts of trails) { let last = null; for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / STEP));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; if (!ok(x, z)) { last = null; continue; } spots.push({ x, z, to: [] }); if (last !== null) join(last, spots.length - 1); last = spots.length - 1; }
  } }
  for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) if (Math.hypot(spots[a].x - spots[b].x, spots[a].z - spots[b].z) < 1.3 && ok((spots[a].x + spots[b].x) / 2, (spots[a].z + spots[b].z) / 2)) join(a, b);
  let best = []; const seen = new Set(); // the largest joined-up piece
  for (let s = 0; s < spots.length; s++) { if (seen.has(s)) continue; const q = [s], part = []; seen.add(s); while (q.length) { const a = q.pop(); part.push(a); for (const b of spots[a].to) if (!seen.has(b)) { seen.add(b); q.push(b); } } if (part.length > best.length) best = part; }
  const at = new Map(best.map((s, i) => [s, i])); return best.map((s) => ({ x: spots[s].x, z: spots[s].z, to: spots[s].to.map((t) => at.get(t)) }));
}

export class Beast {
  constructor({ spots, physics, terrain, seed = 1789 }) {
    this.spots = spots; this.physics = physics; this.terrain = terrain; this.r = rng(seed); this.doing = 'walk';
    this.next = Math.floor(this.r() * spots.length); this.from = this.next; const s = spots[this.next];
    this.pos = { x: s.x, y: terrain.height(s.x, s.z), z: s.z }; this.yaw = 0; this.time = 0; this.rest = 25; this.shy = 0; this.waveFor = 3; this.greeted = 0; this.aboard = null; this.hail = 0; this.gone = 0; this.vx = this.vz = 0; this.choose();
  }

  /** The next spot along: straight on where possible, any branch at a fork, back only from a dead end. */
  choose() {
    const here = this.spots[this.next], ways = here.to.filter((t) => t !== this.from), hx = Math.sin(this.yaw), hz = Math.cos(this.yaw);
    const on = ways.filter((t) => { const p = this.spots[t], d = Math.hypot(p.x - here.x, p.z - here.z) || 1; return ((p.x - here.x) * hx + (p.z - here.z) * hz) / d > -0.35; });
    const to = this.r.pick(on.length ? on : ways.length ? ways : here.to); this.from = this.next; this.next = to ?? this.next;
  }

  face(yaw, dt, rate = 2.4) { const d = wrap(yaw - this.yaw); this.yaw = wrap(this.yaw + Math.sign(d) * Math.min(Math.abs(d), rate * dt)); return Math.abs(d); }

  /** `eye`: where the player's eyes are, or null when there is nobody about. */
  update(dt, eye) {
    if (this.gone > 0) { if (!this.aboard && (this.gone -= dt) > 0) return; this.gone = 0; if (!this.aboard) this.slipAway(eye || this.pos); }
    if (this.aboard) { const a = this.aboard, p = this.pos; this.vx = dt ? (a.x - p.x) / dt : 0; this.vz = dt ? (a.z - p.z) / dt : 0; if (Math.hypot(this.vx, this.vz) > 9) this.vx = this.vz = 0; Object.assign(p, { x: a.x, y: a.y, z: a.z }); this.yaw = a.yaw; this.doing = a.doing; return; }
    this.time += dt; this.shy -= dt; this.hail -= dt; const p = this.pos, x0 = p.x, z0 = p.z, dx = eye ? eye.x - p.x : 0, dz = eye ? eye.z - p.z : 0, d = eye ? Math.hypot(dx, dz) : Infinity, near = d < NOTICE, to = Math.atan2(dx, dz);
    if (this.doing === 'wave') { this.face(to, dt, 1.2); if ((this.left -= dt) < 0) { this.doing = 'idle'; this.left = this.r.range(2.5, 4.5); this.watching = true; } }
    else if (this.doing === 'turn') { if (!near) this.doing = 'walk'; else if (this.face(to, dt) < 0.12) { this.doing = 'wave'; this.left = this.waveFor; this.greeted++; } }
    else if (near && this.shy < 0 && this.physics.lineOfSight({ x: p.x, y: p.y + 1.9, z: p.z }, eye)) {
      this.shy = this.r.range(13, 20);
      if (this.doing === 'walk' && this.greeted && d > 6 && Math.abs(wrap(to - this.yaw)) < 1 && this.r.chance(0.6)) this.hail = 3.9 - 0.3; else this.doing = 'turn'; // a wave in passing once you have met, or he stops for you
    }
    else if (this.doing === 'idle') { if (this.watching && near) this.face(to, dt, 1.4); if ((this.left -= dt) < 0 && d > CLOSE) { this.doing = 'walk'; this.watching = false; this.rest = this.r.range(22, 50); } }
    else {
      const s = this.spots[this.next], sx = s.x - p.x, sz = s.z - p.z, gap = Math.hypot(sx, sz), ahead = d < 1.9 && Math.abs(wrap(to - this.yaw)) < 1.2; // he won't walk into you
      if (gap < 0.35) this.choose(); else { const off = this.face(Math.atan2(sx, sz), dt, 1.9), go = ahead ? 0 : Math.min(gap, WALK * dt * Math.max(0.15, 1 - off)); p.x += (sx / gap) * go; p.z += (sz / gap) * go; }
      if ((this.rest -= dt) < 0 || ahead) { this.doing = 'idle'; this.left = this.r.range(3.5, 7); this.watching = ahead; }
    }
    p.y += (this.terrain.height(p.x, p.z) - p.y) * (1 - Math.exp(-dt * 12)); if (dt) { this.vx = (p.x - x0) / dt; this.vz = (p.z - z0) / dt; }
  }

  /** Be nowhere at all for so many seconds, and then somewhere else on the lake paths. The ferry can still call him. */
  vanish(seconds) { this.gone = seconds; this.vx = this.vz = 0; }

  /** Is he anywhere to be found? */
  get about() { return !(this.gone > 0) || !!this.aboard; }

  /** Slip away to somewhere else on the lake paths, well away from `eye` and out of its sight if there is such a place. */
  slipAway(eye) {
    const far = this.spots.map((s, i) => ({ i, d: Math.hypot(s.x - eye.x, s.z - eye.z), s })), most = Math.max(...far.map((f) => f.d)), away = far.filter((f) => f.d > Math.min(70, most * 0.7));
    let to = this.r.pick(away); for (let k = 0; k < 30 && this.physics.lineOfSight(eye, { x: to.s.x, y: this.terrain.height(to.s.x, to.s.z) + 1.9, z: to.s.z }); k++) to = this.r.pick(away);
    const p = this.pos; p.x = to.s.x; p.z = to.s.z; p.y = this.terrain.height(p.x, p.z); this.from = this.next = to.i; this.yaw = this.r() * 6.283; this.doing = 'walk'; this.left = 0; this.watching = false; this.rest = this.r.range(22, 50); this.shy = 0; this.hail = 0; this.vx = this.vz = 0; this.choose();
  }

  /** Keep someone from walking through him. */
  push(q, radius = 0.85) { if (this.aboard || this.gone > 0) return; const dx = q.x - this.pos.x, dz = q.z - this.pos.z, d = Math.hypot(dx, dz); if (d < radius && d > 1e-4 && Math.abs(q.y - this.pos.y) < 2) { q.x += (dx / d) * (radius - d); q.z += (dz / d) * (radius - d); } }
}
