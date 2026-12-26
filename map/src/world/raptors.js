import { GROUNDS } from './grounds.js';
import { rng } from './rng.js';

/**
 * The birds at the ruined birds of prey centre. They sit about on the cages and posts, take wing, circle
 * above the flying ground and come back; and while you are there, one of the hunters among them now and
 * then folds its wings and dives at you. It cries as it starts, so there is time to step aside, and it cannot
 * reach you under a roof. No drawing code in here: build/raptors.js shows them. The numbers are in DIVE.
 */
export const DIVE = { first: [5, 9], gap: [7, 14], lock: 0.6, touch: 0.85, near: 9, far: 46, over: 1.5, least: 1.6, most: 2.7 }; // seconds, metres. `lock`: how long before it strikes it stops following you
export const KINDS = { kestrel: 0.35, peregrine: 0.46, goshawk: 0.58, buzzard: 0.55, kite: 0.63, eagle: 0.86 }; // lengths, as the models are
const TURN = Math.PI * 2, wrap = (a) => a - TURN * Math.round(a / TURN), ease = (a, b, k) => a + (b - a) * Math.min(1, k);

/** Where they sit: `[kind of thing in grounds.js, which of them, across, forward, up, bird]`, measured on the models. */
const SEATS = [['aviary-row', 0, -4.4, 1.45, 2.74, 'buzzard'], ['aviary-row', 0, -1.5, 1.45, 2.74, 'kestrel'], ['aviary-row', 0, 1.5, 1.3, 2.76, 'kite'], ['aviary-row', 0, 3.9, 1.3, 2.77, 'goshawk'], ['aviary-row', 1, -3, 1.3, 2.77, 'eagle'], ['aviary-row', 1, 0, 1.3, 2.75, 'kestrel'], ['aviary-row', 1, 1.5, 1.3, 2.76, 'peregrine'], ['aviary-row', 1, 4.4, 1.45, 2.79, 'buzzard'],
  ['aviary', 0, 0, 1.3, 2.76, 'peregrine'], ['aviary', 1, 0, 1.3, 2.76, 'kite'], ['aviary', 2, 0.4, 1.3, 2.76, 'goshawk'], ['mews-hut', 0, -2.6, 0, 3.6, 'buzzard'], ['mews-hut', 0, 2.6, 0, 3.64, 'eagle'], ['mews-sign', 0, -1.02, 0, 2.32, 'kestrel'], ['arena-bench', 0, 0.4, -0.55, 1.03, 'kite'], ['arena-bench', 1, -0.7, -0.55, 1.03, 'buzzard']];
/** And those that are already up when you come. */
const ALOFT = ['kite', 'buzzard', 'peregrine', 'kite', 'goshawk', 'eagle', 'buzzard', 'kestrel', 'kite', 'peregrine', 'buzzard', 'eagle'];

export class Raptors {
  constructor(items, terrain, physics, seed = 31) { // `seen`: set by build/raptors.js once they are drawn; nothing should strike you before that
   
    const r = (this.r = rng(seed)), here = items.filter((i) => i.ground === 'mews'), of = (n) => here.filter((i) => i.name === n); Object.assign(this, { terrain, physics, list: [], roofs: of('mews-hut'), wait: 0, there: false, was: null, vx: 0, vz: 0 });
    if (!GROUNDS.mews) return; const b = GROUNDS.mews.bounds, xs = b.map((p) => p[0]), zs = b.map((p) => p[1]); this.box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const seat = (i, u, v, up, kind, post) => this.add(kind, { x: i.x + i.fz * u + i.fx * v, z: i.z - i.fx * u + i.fz * v, y: i.y + up, yaw: Math.atan2(i.fx, i.fz) + r.range(-0.5, 0.5), post });
    for (const [n, k, u, v, up, kind] of SEATS) { const i = of(n)[k]; if (i) seat(i, u, v, up, kind); } for (const i of here) if (i.raptor) seat(i, 0, 0, i.h, i.raptor, true);
    for (const kind of ALOFT) { const q = this.add(kind, null); this.ring(q); q.a = r.range(0, TURN); q.state = 'soar'; this.soar(q, 0); q.sit = 0; }
    this.list.forEach((q, n) => { q.hunter = n % 5 !== 1; }); // most of them will have a go
  }

  add(kind, home) { const r = this.r, q = { kind, size: KINDS[kind], home, state: 'sit', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sit: 1, head: 0, look: 0, flap: 0, beat: 0, sweep: 0, claws: 0, left: r.range(8, 60), phase: r.range(0, 9), call: r.range(8, 40), vel: { x: 0, y: 0, z: 0 } }; if (home) Object.assign(q, { x: home.x, y: home.y, z: home.z, yaw: home.yaw }); this.list.push(q); return q; }

  /** A circle in the air over the centre, for a bird to go round. */
  ring(q) {
    const r = this.r, [x0, x1, z0, z1] = this.box; for (let k = 0; k < 40; k++) { q.rad = r.range(8, 17); q.cx = r.range(x0 + 8, x1 - 8); q.cz = r.range(z0 - 2, z1 + 6); if ([0, 1, 2, 3, 4, 5, 6, 7].every((i) => this.terrain.beyond(q.cx + Math.cos(i * 0.785) * q.rad, q.cz + Math.sin(i * 0.785) * q.rad) < -8)) break; }
    q.way = r() < 0.5 ? 1 : -1; q.pace = r.range(6.5, 9) * (q.kind === 'kestrel' || q.kind === 'eagle' ? 0.85 : 1); q.up = Math.max(this.terrain.height(q.cx, q.cz), 0) + r.range(9, 22) + (this.gentle ? 15 : 0); q.left = r.range(20, 55);
  }

  at(q, a) { const w = (q.way * q.pace) / q.rad; return { p: { x: q.cx + Math.cos(a) * q.rad, y: q.up + Math.sin(a * 2 + q.phase) * 0.9, z: q.cz + Math.sin(a) * q.rad }, v: { x: -Math.sin(a) * q.rad * w, y: Math.cos(a * 2 + q.phase) * 1.8 * w, z: Math.cos(a) * q.rad * w } }; }
  soar(q, dt) { q.a += (q.way * q.pace * dt) / q.rad; const { p, v } = this.at(q, q.a); this.move(q, p, v, dt); q.roll = ease(q.roll, -q.way * Math.min(0.75, (q.pace * q.pace) / q.rad / 9.8), dt * 2); }

  /** Fly a smooth curve in `time` seconds from here to a point, arriving with the velocity given. */
  fly(q, state, time, p, v, from = q.vel) { Object.assign(q, { state, t: 0, time, p0: { x: q.x, y: q.y, z: q.z }, v0: { ...from }, p1: p, v1: v }); }
  along(q, dt) {
    q.t = Math.min(q.time, q.t + dt); const s = q.t / q.time, T = q.time, s2 = s * s, s3 = s2 * s, a = 2 * s3 - 3 * s2 + 1, b = (s3 - 2 * s2 + s) * T, c = -2 * s3 + 3 * s2, d = (s3 - s2) * T, a1 = (6 * s2 - 6 * s) / T, b1 = 3 * s2 - 4 * s + 1, d1 = 3 * s2 - 2 * s, p = {}, v = {};
    for (const k of ['x', 'y', 'z']) { p[k] = q.p0[k] * a + q.v0[k] * b + q.p1[k] * c + q.v1[k] * d; v[k] = q.p0[k] * a1 + q.v0[k] * b1 - q.p1[k] * a1 + q.v1[k] * d1; }
    if (!q.home || q.state !== 'land') p.y = Math.max(p.y, this.terrain.height(p.x, p.z) + 0.9); this.move(q, p, v, dt); return s >= 1;
  }

  move(q, p, v, dt) {
    q.x = p.x; q.y = p.y; q.z = p.z; q.vel = v; const h = Math.hypot(v.x, v.z), yaw = h > 0.3 ? Math.atan2(v.x, v.z) : q.yaw, turn = wrap(yaw - q.yaw); q.yaw = dt ? q.yaw + turn * Math.min(1, dt * 14) : yaw; q.pitch = ease(q.pitch, Math.atan2(v.y, Math.max(h, 1.5)), dt ? dt * 8 : 1);
    if (q.state !== 'soar') q.roll = ease(q.roll, dt ? Math.max(-1.1, Math.min(1.1, (-turn / dt) * Math.hypot(h, v.y) * 0.02)) : 0, dt * 5);
  }

  /** Up off its perch, or away after a dive, to a new circle. */
  rise(q, time, from) { this.ring(q); q.a = Math.atan2(q.z - q.cz, q.x - q.cx) + q.way * 0.9; const { p, v } = this.at(q, q.a); this.fly(q, 'rise', time, p, v, from); }
  leave(q) { const f = 2.6; this.rise(q, this.r.range(2.8, 3.8), { x: Math.sin(q.yaw) * f, y: 2.4, z: Math.cos(q.yaw) * f }); }

  /** Under the roof of the hut, which the solids know nothing of: they are only its walls. */
  covered(p) { return this.roofs.some((i) => { const x = p.x - i.x, z = p.z - i.z; return Math.abs(x * i.fz - z * i.fx) < 3.1 && Math.abs(x * i.fx + z * i.fz) < 2.3; }); }

  /** Nothing solid between a bird and somebody's head. */
  clear(q, p) { return !this.covered(p) && this.physics.lineOfSight({ x: q.x, y: q.y + 0.25, z: q.z }, { x: p.x, y: p.y + DIVE.over, z: p.z }); }

  /** One of the hunters picks you out. Returns the bird, or nothing if none can. */
  hunt(prey) {
    const able = this.list.filter((q) => { if (!q.hunter || !(q.state === 'soar' || (q.state === 'sit' && q.sit > 0.99))) return false; const d = Math.hypot(q.x - prey.x, q.z - prey.z); return d > DIVE.near && d < DIVE.far && q.y > prey.y + 2 && this.clear(q, prey); }); if (!able.length) return null;
    const q = this.r.pick(able), d = Math.hypot(q.x - prey.x, q.y - prey.y, q.z - prey.z), from = q.state === 'sit' ? { x: Math.sin(q.yaw) * 3, y: 1.5, z: Math.cos(q.yaw) * 3 } : q.vel; this.fly(q, 'dive', Math.min(DIVE.most, Math.max(DIVE.least, d / 13)), null, null, from); q.locked = false; this.aim(q, prey, 0); this.onCry?.(q, true); return q;
  }

  /** Where it means to strike: at your head as it will be `ahead` seconds from now. */
  aim(q, prey, ahead) { const x = prey.x + this.vx * ahead, z = prey.z + this.vz * ahead, dx = x - q.p0.x, dz = z - q.p0.z, l = Math.hypot(dx, dz) || 1; q.p1 = { x, y: prey.y + DIVE.over, z }; q.v1 = { x: (dx / l) * 15, y: -2.5, z: (dz / l) * 15 }; }

  dive(q, dt, prey) {
    const left = q.time - q.t; if (!q.locked && prey) { this.aim(q, prey, Math.min(DIVE.lock, left)); if (left <= DIVE.lock) { q.locked = true; if (!this.clear(q, prey)) { this.rise(q, 2.6); return; } } } // you have got under something: it gives up
    if (!this.along(q, dt)) return; const hit = !!prey && Math.hypot(prey.x - q.x, prey.z - q.z) < DIVE.touch && Math.abs(prey.y + DIVE.over - q.y) < 1 && this.clear(q, prey), v = q.vel;
    this.rise(q, 2.6, { x: v.x * 0.8, y: 4.5, z: v.z * 0.8 }); q.struck = 0.5; hit ? this.onStrike?.(q) : this.onMiss?.(q);
  }

  /** `prey`: your feet, { x, y, z }, or null while you are not to be touched. */
  update(dt, prey) {
    if (!this.box || !dt) return; const r = this.r, [x0, x1, z0, z1] = this.box, there = !!prey && prey.x > x0 - 6 && prey.x < x1 + 6 && prey.z > z0 - 6 && prey.z < z1 + 6, close = !!prey && prey.x > x0 - 90 && prey.x < x1 + 90 && prey.z > z0 - 90 && prey.z < z1 + 90;
    if (prey && this.was) { const k = Math.min(1, dt * 9), c = (v) => Math.max(-7, Math.min(7, v)); this.vx += (c((prey.x - this.was.x) / dt) - this.vx) * k; this.vz += (c((prey.z - this.was.z) / dt) - this.vz) * k; } else this.vx = this.vz = 0; this.was = prey && { x: prey.x, z: prey.z };
    if (!there || this.gentle) this.there = false; else if (!this.there) { this.there = true; this.wait = r.range(...DIVE.first); } else if ((this.wait -= dt) < 0) this.wait = this.hunt(prey) ? r.range(...DIVE.gap) : 1;
    for (const q of this.list) {
      q.struck = Math.max(0, (q.struck || 0) - dt); if (!close && q.state !== 'dive') { if (q.state === 'soar') q.a += (q.way * q.pace * dt) / q.rad; continue; }
      if (q.state === 'sit') {
        q.sit = ease(q.sit, 1.02, dt * 7); if (q.sit > 1) q.sit = 1; q.pitch = ease(q.pitch, 0, dt * 8); q.roll = ease(q.roll, 0, dt * 8); q.yaw += wrap(q.home.yaw - q.yaw) * Math.min(1, dt * 2); q.sweep = ease(q.sweep, 0, dt * 4); q.claws = q.flap = 0;
        const d = prey ? Math.hypot(prey.x - q.x, prey.z - q.z) : 99; if ((q.look -= dt) < 0) { q.look = r.range(0.5, 2.6); q.to = d < 34 && r() < 0.75 ? Math.max(-1.7, Math.min(1.7, wrap(Math.atan2(prey.x - q.x, prey.z - q.z) - q.yaw))) : r.range(-1.2, 1.2); } const gap = (q.to || 0) - q.head; q.head += Math.sign(gap) * Math.min(Math.abs(gap), dt * 8);
        if ((q.left -= dt) < 0 || (d < 2.4 && Math.abs(q.y - prey.y) < 2)) this.leave(q);
      } else {
        q.sit = ease(q.sit, q.state === 'land' && q.time - q.t < 0.3 ? 0.6 : -0.02, dt * 9); if (q.sit < 0) q.sit = 0; q.head = ease(q.head, 0, dt * 5); const s = q.state;
        if (s === 'soar') { this.soar(q, dt); if ((q.left -= dt) < 0) { if (q.home && !(prey && Math.hypot(prey.x - q.home.x, prey.z - q.home.z) < 6)) { const h = q.home, d = Math.hypot(h.x - q.x, h.y - q.y, h.z - q.z); this.fly(q, 'land', Math.max(2.4, d / 7), { x: h.x, y: h.y, z: h.z }, { x: Math.sin(h.yaw) * 1.6, y: -0.3, z: Math.cos(h.yaw) * 1.6 }); } else if (!q.home) { this.rise(q, 4); } else q.left = 5; } }
        else if (s === 'dive') this.dive(q, dt, prey);
        else if (this.along(q, dt)) { if (s === 'rise') q.state = 'soar'; else { q.state = 'sit'; q.left = r.range(25, 80); } }
        const now = q.state, left = q.time - q.t, beats = now === 'rise' ? 1 : now === 'land' ? 0.75 : now === 'soar' ? (Math.sin(q.a * 1.3 + q.phase) > 0.55 ? 0.7 : 0) : 0; q.flap = ease(q.flap, beats, dt * 5); q.beat += dt * (now === 'soar' ? 15 : 21) * (0.55 / q.size) ** 0.5;
        q.sweep = ease(q.sweep, now === 'dive' && left > 0.32 ? 1 : 0, dt * (now === 'dive' ? 7 : 5)); q.claws = ease(q.claws, (now === 'dive' && left < 0.45) || (now === 'land' && left < 0.6) || q.struck ? 1 : 0, dt * 10);
      }
      if (close && (q.call -= dt) < 0) { q.call = r.range(18, 60); if (q.state !== 'dive') this.onCry?.(q, false); }
    }
  }

  /** For the ending at the centre (world/birds.js): from now on they leave you alone, and fly higher, round the building. */
  get tame() { return !!this.gentle; }
  set tame(yes) { if (yes === this.tame) return; this.gentle = yes; if (yes && this.box) for (const q of this.list) if (q.state === 'dive' || q.state === 'soar') this.rise(q, this.r.range(3, 5)); }

  /** Begin again: whoever was diving thinks better of it. */
  reset() { this.there = false; this.was = null; for (const q of this.list) if (q.state === 'dive') this.rise(q, 3); }
}
