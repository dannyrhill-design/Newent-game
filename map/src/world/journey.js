import { LINE, railY } from './line.js';
import { HALT } from './haunts.js';
import { smooth } from './finale.js';

/**
 * The ending on the last train: for whoever has the red token and every one of the finds, whatever has become of the puzzles. A
 * station bell and a conductor are then on the platform at Culver Street. Ring it, and the train comes in, slowly, and stops;
 * the conductor opens the door of the first carriage; and you go in and sit down. What happens after that is a film made
 * beforehand, or fx/journey.js until there is one. No drawing code in here.
 */
const TURN = Math.PI * 2, wrap = (a) => a - TURN * Math.round(a / TURN), mix = (a, b, k) => a + (b - a) * k;

/** The carriage with a door is the first behind the engine: its middle is so far behind the front of the train, and the middle of the door so far ahead of that, in metres. */
export const CARRIAGE = { back: 17.2, door: 0.76, wide: 1.28, sill: 1.05, bench: 0.62 };
const DOORWAY = HALT - CARRIAGE.back + CARRIAGE.door, FLOOR = railY((LINE.platform.z0 + LINE.platform.z1) / 2) - 0.38 + LINE.platform.h;
/** Where things are, in the railway's metres (line.js): x across, z along. */
export const PLACES = { bell: { x: -3.35, z: DOORWAY + 3.5 }, conductor: { x: -2.75, z: DOORWAY + 1.75 }, step: { x: -2.6, z: DOORWAY - 0.1 }, door: { x: -1.25, z: DOORWAY } };
/** The same in the town's: { x, y, z }, y the platform. */
export const spot = (name) => { const { x, z } = PLACES[name], [X, Z] = LINE.put(x, z); return { x: X, y: FLOOR, z: Z }; };

export const COMES = 235; // metres before the platform from which the train is seen to come, wherever it was when you rang
export const NEAR = 24; // metres at which you notice the bell
export const OPENS = 2.6, SITS = 4.4, SHUTS = 2.2, STAYS = 1.5; // seconds: the door; from the platform to the bench; the door again; and before the light goes

/**
 * `state`: sleep, waiting (the bell is there), called, stopped (the door is opening), open, boarding, gone (sitting inside with the door shut).
 * `door`: how far open it is, 0 to 1. `swing`: how hard the bell still swings.
 */
export class Journey {
  /** `due()`: whether this is the ending that is open now (world/wins.js), and nothing else has the train. */
  constructor({ train, due = () => false }) { Object.assign(this, { train, due }); this.onRise = this.onNear = this.onRing = this.onStopped = this.onDoor = this.onShut = this.onAway = null; this.set('sleep'); this.clear(); }
  clear() { this.door = this.swing = 0; this.met = false; this.from = null; }
  set(state) { this.state = state; this.t = 0; }
  reset() { if (this.up) this.train.release(); this.train.gentle = false; this.set('sleep'); this.clear(); }

  /** The bell and the conductor are there. */
  get up() { return this.state !== 'sleep'; }
  get aboard() { return this.state === 'boarding' || this.state === 'gone'; }
  /** Sheltered from the snow. */
  get indoors() { return this.state === 'gone' || (this.state === 'boarding' && this.t > 2.3); }
  /** The bell may be rung; the door is open to you. */
  get rings() { return this.state === 'waiting'; }
  get open() { return this.state === 'open'; }

  /** `player`: where you are; `free`: whether the screen is yours, so that something may begin or be said. */
  update(dt, player, free = true) {
    this.t += dt; this.swing *= Math.exp(-dt * 0.45); const { state, t } = this;
    if (state === 'sleep') { if (free && this.due()) { this.set('waiting'); this.onRise?.(); } return; }
    if (!this.aboard && !this.due()) return this.reset(); // another town, or another game
    if (state === 'waiting') { if (!this.met && free && player && this.away(player) < NEAR) { this.met = true; this.onNear?.(); } return; }
    if (state === 'called') { this.fetch(player); if (this.train.waiting) { this.set('stopped'); this.onStopped?.(); } return; }
    if (state === 'stopped') { const k = smooth(1.6, 1.6 + OPENS, t); if (k && !this.door) this.onDoor?.(); this.door = k; if (k === 1) this.set('open'); return; }
    if (state === 'boarding') { this.door = 1 - smooth(SITS, SITS + SHUTS, t); if (t >= SITS && !this.shut) { this.shut = true; this.onShut?.(); } if (t >= SITS + SHUTS + STAYS) { this.set('gone'); this.onAway?.(); } }
  }

  away(p) { const b = spot('bell'); return Math.hypot(p.x - b.x, p.z - b.z); }
  ring() { if (!this.rings) return; this.swing = 1; this.fetched = false; this.set('called'); this.train.gentle = true; this.onRing?.(); }
  /** It comes from just out of sight, unless you are somewhere you would see it go. */
  fetch(player) { const { train } = this, togo = train.togo(HALT); train.call(); if (this.fetched || togo <= COMES) return; const [x, z] = LINE.put(0, train.at - 20); if (player && Math.hypot(player.x - x, player.z - z) < 130) return; this.fetched = true; train.at = LINE.wrap(HALT - COMES); }

  /** You go in, from `p`, looking along `yaw`. */
  board(p, yaw) { if (!this.open) return; this.from = { x: p.x, y: p.y, z: p.z, yaw }; this.shut = false; this.seen = 0; this.set('boarding'); }
  /**
   * Where your feet are while you do, { x, y, z }, and how you turn: up the step, across to the bench against the far wall, round, and down on to it, looking back out of the door.
   * `yaw`: the way you look now; you are turned towards where you should look, and once you sit you may look about.
   */
  seat(yaw) {
    const t = this.state === 'gone' ? 99 : this.t, base = railY(HALT) + CARRIAGE.sill, w = (x, z, y) => { const [X, Z] = LINE.put(x, z); return { x: X, y, z: Z }; }, { step, door } = PLACES;
    const way = [[0, this.from], [1.3, w(step.x, step.z, FLOOR)], [2.1, w(door.x, door.z, base)], [3.1, w(CARRIAGE.bench - 0.35, door.z, base)], [SITS, w(CARRIAGE.bench - 0.1, door.z, base - 0.52)]]; let i = 1; while (i < way.length - 1 && way[i][0] < t) i++;
    const [t0, a] = way[i - 1], [t1, b] = way[i], k = smooth(t0, t1, t), l = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))), e = i === 1 || i === way.length - 1 ? k : l, q = { x: mix(a.x, b.x, e), y: mix(a.y, b.y, k), z: mix(a.z, b.z, e) };
    const [ix, iz] = LINE.turn(1, 0, door.z), into = Math.atan2(-ix, -iz), dt = Math.max(0, t - this.seen); this.seen = t; q.turned = t < SITS + 0.8 ? wrap((t < 2.5 ? into : into + Math.PI) - yaw) * Math.min(1, dt * (t < 2.5 ? 3 : 2.6)) : 0; return q;
  }

  /** Nobody walks through the bell or the conductor. */
  push(p) { if (!this.up || this.aboard) return; for (const [name, r] of [['bell', 0.45], ['conductor', 0.6]]) { const s = spot(name), dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { p.x = s.x + (dx / d) * r; p.z = s.z + (dz / d) * r; } } }
}

// --- what is shown until there is a film: once round to the tunnel seen from the air, and out into the fair

/** Seconds: the train moves; its front goes into the tunnel; the dark; and the doors at the end of it. */
export const TIMES = { depart: 1.6, tunnel: 37, black: 39.4, emerge: 43 };
const LAP = LINE.tunnel[0] - HALT;
/** How far the train has come after `t` seconds, in metres, and how fast it goes. */
export const gone = (t) => { const k = Math.max(0, t - TIMES.depart) / (TIMES.tunnel - TIMES.depart); return LAP * k ** 1.55; };
export const speed = (t) => (gone(t + 0.05) - gone(t - 0.05)) / 0.1;
/** Seconds; where the camera is, x across the line, metres over the rails, and metres ahead of the front of the train; then what it looks at, the same way. It keeps to the side of the glass, with the town behind the train, or high above. */
const DRONE = [[0, 5.2, 2.4, -34, 0, 2.2, -20], [6, 5.6, 2.2, -13, 0, 2.1, -4], [11, 4.6, 1.9, 7, 0, 1.9, -2], [16, 3.2, 5.5, 17, 0, 1.6, -6], [22, 1, 17, 8, -8, 0, -22], [28, 2, 24, -34, -6, 0, 10], [33, 1.2, 11, -30, 0, 2, 12], [37, 0, 5.2, -24, 0, 2.4, 10], [40, 0, 3.6, -14, 0, 2.2, 20]];
const between = (t) => { let i = 1; while (i < DRONE.length - 1 && DRONE[i][0] < t) i++; const at = (n) => DRONE[Math.min(DRONE.length - 1, Math.max(0, n))], a = at(i - 1), b = at(i), l = b[0] - a[0], u = Math.min(1, Math.max(0, (t - a[0]) / l)), slope = (n, o) => (at(n + 1)[o] - at(n - 1)[o]) / (at(n + 1)[0] - at(n - 1)[0]) || 0; return a.slice(1).map((_, k) => { const o = k + 1, h = u * u * (3 - 2 * u), p = u * (1 - u) * l; return a[o] + (b[o] - a[o]) * h + p * ((1 - u) * slope(i - 1, o) - u * slope(i, o)); }); };
/** The camera `t` seconds in: { x, y, z, yaw, pitch, at }; `at`: where the front of the train is on the line. */
export function drone(t) { const front = HALT + gone(t), [x, y, dz, u, v, dw] = between(t), eye = LINE.put(x, front + dz), look = LINE.put(u, front + dw), Y = railY(front + dz) + y, V = railY(front + dw) + v, dx = look[0] - eye[0], dy = V - Y, dq = look[1] - eye[1]; return { x: eye[0], y: Y, z: eye[1], yaw: Math.atan2(-dx, -dq), pitch: Math.atan2(dy, Math.hypot(dx, dq)), at: front }; }
