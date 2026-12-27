import { CIRCLE } from './arrange.js';
import { BANK } from './grounds.js';
import { LINE, railY } from './line.js';
import { through } from './fair-finale.js';
import { smooth } from './finale.js';
import { HALT } from './haunts.js';

/**
 * The ending at the birds of prey centre, for whoever has collected ten finds and left puzzles undone. A building shaped like an
 * eagle comes up out of the ground there, and its birds leave you alone from then on. Then the train that never stops, stops
 * (world/haunts.js), and you are told to find it. Climb aboard and you ride at the front of it: once
 * round the whole town faster and faster, under the fayre and back past Culver Street, and at the second sight of the eagle up off the line on to rails of light and into its breast. After that you
 * are flying. No drawing code in here.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), { x: CX, z: CZ } = CIRCLE;

/** The building: its middle, the way it looks, how far round its feet nobody can walk, and how high and wide it is, all in metres. It looks at where the train will come from. */
export const EAGLE = (() => { const [x, z] = BANK.at(62, 13), fx = -0.867, fz = 0.498; return { x, z, fx, fz, r: 4.9, tall: 23, breast: 9.5, deep: 3.4 }; })();
export const RISE = 14; // seconds it takes to come up
export const CALL = { after: 3.5, every: 17, lost: 90, near: 45 }; // seconds after that before the train comes; between its whistles; before you are told more and the map shows it; metres at which the eagle is explained

/**
 * What is going on, until you climb aboard. `state`: sleep, rising, up, or sinking if another ending has opened instead.
 * `lift` is how far up it is, 0 to 1. `lost`: you have been looking for the train for so long that the map may show it.
 */
export class Roost {
  /** `due()`: whether this is the ending that is open now (world/wins.js). `train`: the one of world/haunts.js. */
  constructor({ train, due = () => false }) { Object.assign(this, { train, due }); this.onSay = this.onRise = this.onUp = this.onStopped = this.onWhistle = null; this.reset(); }

  /** Begin from how things stand: if it was up when the player left, it is up now, with the train on its way. */
  reset() { const up = this.due(); this.lift = up ? 1 : 0; this.set(up ? 'up' : 'sleep'); this.train.release(); this.told = {}; this.since = 0; this.whistled = 0; }
  set(state) { this.state = state; this.t = 0; }
  /** The birds are yours from the moment it begins to rise. */
  get tame() { return this.state === 'rising' || this.state === 'up'; }
  get waiting() { return this.state === 'up' && this.train.waiting; }
  get lost() { return this.waiting && this.since > CALL.lost; }

  /** `player`: where you are; `free`: whether the screen is yours, so that something may begin or be said. */
  update(dt, player, free = true) {
    const due = this.due(); this.t += dt; if (this.state === 'sleep') { if (due && free) { this.set('rising'); this.onRise?.(); } return; }
    if (!due && this.state !== 'sinking') { this.set('sinking'); this.train.release(); }
    if (this.state === 'sinking') { this.lift = Math.max(0, this.lift - (1.6 * dt) / RISE); if (!this.lift) this.reset(); return; }
    if (this.state === 'rising') { this.lift = smooth(0, 1, this.t / RISE); if (this.t >= RISE) { this.lift = 1; this.set('up'); this.onUp?.(); } return; }
    if (this.t > CALL.after) this.train.call(); if (!this.train.waiting) return;
    if (!this.told.stopped) { if (!free) return; this.told.stopped = true; this.since = this.whistled = 0; this.onStopped?.(); }
    this.since += dt; if ((this.whistled += dt) > CALL.every) { this.whistled = 0; this.onWhistle?.(); }
    if (this.lost && free && !this.told.lost) { this.told.lost = true; this.onSay?.('Listen for the whistle. The train waits at Culver Street Station, in the south. It is on your map now.', 9); }
    if (free && player && this.since > 12 && !this.told.eagle && Math.hypot(player.x - EAGLE.x, player.z - EAGLE.z) < CALL.near) { this.told.eagle = true; this.onSay?.('Its doors are shut fast. It would take a train to open them.', 7); }
  }

  /** Nobody walks through its feet, or stands where it is coming up. */
  push(p) { if (this.lift < 0.02) return; const dx = p.x - EAGLE.x, dz = p.z - EAGLE.z, d = Math.hypot(dx, dz), r = EAGLE.r + 0.35; if (d >= r) return; const k = d > 1e-3 ? r / d : 0; p.x = k ? EAGLE.x + dx * k : EAGLE.x + r; p.z = k ? EAGLE.z + dz * k : EAGLE.z; }
}

// --- the ride

export const LOOK = 13; // seconds in which you see the train from end to end, before you are on it
export const RIDE = 50; // seconds from the first turn of the wheels to the eagle's breast
export const SEAT = 2.75; // metres above the rails you ride
export const STEP = 2; // metres between the points of the course
const STILL = 1.6, HASTE = 1.8; // seconds before it moves; how the speed grows
/** Where along the line it leaves the ground, the second time, and where it leaves the line itself; and how far it has ridden by then. */
export const LIFT = 405, LEAVE = 495, ALOFT = LINE.long + LIFT - HALT;
/** From `a` to `b`, leaving and arriving the way each is facing. */
function bend(a, da, b, db, n = 40) { const k = Math.hypot(b.x - a.x, b.z - a.z); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t, f = (o, d) => u * u * u * a[o] + 3 * u * u * t * (a[o] + (da[d] * k) / 3) + 3 * u * t * t * (b[o] - (db[d] * k) / 3) + t * t * t * b[o]; return { x: f('x', 0), z: f('z', 1) }; }); }

/** The way round on the ground, as points { x, z } every STEP metres. */
export function route() {
  const rough = [], on = (z) => { const [x, y] = LINE.put(0, z); return { x, z: y }; }, end = LINE.long + LEAVE, breast = { x: EAGLE.x + EAGLE.fx * EAGLE.deep, z: EAGLE.z + EAGLE.fz * EAGLE.deep };
  for (let z = HALT; z < end; z += STEP) rough.push(on(z)); rough.push(...bend(on(end), LINE.way(end), breast, [-EAGLE.fx, -EAGLE.fz]));
  const out = [rough[0]]; let left = STEP; for (let i = 1; i < rough.length; i++) { let a = rough[i - 1]; const b = rough[i]; for (let l = Math.hypot(b.x - a.x, b.z - a.z); l >= left; l = Math.hypot(b.x - a.x, b.z - a.z)) { a = { x: a.x + ((b.x - a.x) * left) / l, z: a.z + ((b.z - a.z) * left) / l }; out.push(a); left = STEP; } left -= Math.hypot(b.x - a.x, b.z - a.z); } return out;
}

/** The look at it, as it stands at the platform: seconds; then where you are and what you look at, both in the railway's metres, x, height over the rails and z. Along its side from the tail, past the faces, round to the front, and up to its mouth. */
const GAZE = [[0, -2.9, 2.7, 99, -0.9, 2.6, 104], [3.2, -2.45, 2.5, 113, -1.1, 2.35, 116], [6.4, -2.4, 2.35, 128, -1, 2.2, 131.2], [8.6, -3, 2.1, 140, -0.4, 1.9, 138.6], [10.3, -1.9, 1.9, 145, 0, 1.75, 140.6], [11.8, -0.2, 1.75, 145.4, 0, 1.72, 141], [13.2, 0, 1.45, 142.9, 0, 1.3, 141]];
export function gaze(t) { const [x, y, z, u, v, w] = through(GAZE, t), [X, Z] = LINE.put(x, z), [U, W] = LINE.put(u, w), base = railY(HALT); return { x: X, y: base + y, z: Z, yaw: Math.atan2(-(U - X), -(W - Z)), pitch: Math.atan2(v - y, Math.hypot(U - X, W - Z)) }; }

const blur = (list, r) => list.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-((k / r) ** 2) * 3); s += g * list[clamp(i + k, 0, list.length - 1)]; w += g; } return s / w; });

export class Course {
  /**
   * `height(x, z)`: the ground. `things`: whatever it has to go over, each { x, z, r, top }. It keeps to the railway for a whole
   * lap and more; then the rails leave the ground, clear every roof and tree on the way, and come down at the end to the eagle's breast.
   */
  constructor({ height, things = [] }) {
    const pts = route(), n = pts.length, cells = new Map(), key = (x, z) => `${Math.floor(x / 16)},${Math.floor(z / 16)}`; for (const t of things) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(t.x + i * 16, t.z + j * 16); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
    const need = pts.map((p) => (cells.get(key(p.x, p.z)) || []).reduce((y, t) => (Math.hypot(t.x - p.x, t.z - p.z) < t.r + 2.2 ? Math.max(y, t.top + 1) : y), height(p.x, p.z) + 3.5)); // under the wheels
    const REACH = 13, high = need.map((_, i) => Math.max(...need.slice(Math.max(0, i - REACH), i + REACH + 1))), soft = blur(high, REACH), y1 = height(EAGLE.x, EAGLE.z) + EAGLE.breast - SEAT;
    const up = Math.round(ALOFT / STEP), top = Math.round((LINE.long + LEAVE - HALT) / STEP), down = 40; this.pts = pts.map((p, i) => { const a = smooth(up, top, i), y0 = railY(HALT + i * STEP), b = smooth(n - down, n - 4, i); return { ...p, y: (y0 + (soft[i] - y0) * a) * (1 - b) + y1 * b }; }); this.length = (n - 1) * STEP;
    this.pts.forEach((p, i) => { const a = this.pts[Math.max(0, i - 1)], b = this.pts[Math.min(n - 1, i + 1)]; p.yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z)); }); this.pts.forEach((p, i) => { const a = this.pts[Math.max(0, i - 4)], b = this.pts[Math.min(n - 1, i + 4)]; p.turn = wrap(b.yaw - a.yaw) / (8 * STEP); });
  }

  /** `s` metres along it: { x, y, z, yaw, turn }: the rails there, the way they go, and how sharply they bend, in radians a metre. */
  at(s) { const f = clamp(s / STEP, 0, this.pts.length - 1), i = Math.min(this.pts.length - 2, Math.floor(f)), k = f - i, a = this.pts[i], b = this.pts[i + 1], m = (o) => a[o] + (b[o] - a[o]) * k; return { x: m('x'), y: m('y'), z: m('z'), turn: m('turn'), yaw: a.yaw + wrap(b.yaw - a.yaw) * k }; }

  /** How far you have come after `t` seconds, and how fast you are going. */
  gone(t) { return this.length * clamp((t - STILL) / (RIDE - STILL)) ** HASTE; }
  speed(t) { return t <= STILL || t > RIDE ? 0 : (this.length * HASTE * ((t - STILL) / (RIDE - STILL)) ** (HASTE - 1)) / (RIDE - STILL); }

  /** Where your eyes are at `t` and the way you look: { x, y, z, yaw, pitch, roll, fov, speed, s }; `fov` is how much wider than usual you see. `calm`: held steady, for people who would rather not be shaken. */
  ride(t, calm = false) {
    const s = this.gone(t), v = this.speed(t), p = this.at(s), far = 9 + v * 0.45, q = this.at(Math.min(this.length, s + far)), end = this.length - s < far, rush = clamp(v / 60), k = calm ? 0 : rush ** 1.4;
    const yaw = end ? p.yaw : Math.atan2(-(q.x - p.x), -(q.z - p.z)), pitch = (end ? 0 : Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z))) * 0.8 - 0.05 * (1 - rush), shake = (a, b) => Math.sin(t * a) * Math.sin(t * b + 1);
    return { s, speed: v, x: p.x, z: p.z, y: p.y + SEAT + k * 0.05 * shake(31, 17), yaw: yaw + k * 0.008 * shake(23, 13), pitch: pitch + k * 0.010 * shake(37, 19), roll: calm ? 0 : clamp(p.turn * v * 0.6, -0.16, 0.16) + k * 0.012 * shake(19, 11), fov: 1 + (calm ? 0.08 : 0.3) * rush };
  }
}

// --- the flight, in seconds from the crash

export const SKY = { white: 3.2, dusk: 30, dark: 41.5, first: 40.5, words: 58, press: 62 }; // as in world/finale.js
/** And of the whole scene, which begins with the look at the train. `gallop`, `race`, `soar`: only for the music. */
export const TIMES = { depart: LOOK, gallop: LOOK + 15, race: LOOK + 33, crash: LOOK + RIDE, soar: LOOK + RIDE + 2.6, ...Object.fromEntries(Object.entries(SKY).map(([k, v]) => [k, v + LOOK + RIDE])) };

/** Seconds; then where you are, x and z, and metres over the eagle's own ground. Straight up out of the roof, over the lake and the town, round, and back to hang behind the eagle's shoulder with the town beyond it. */
const E = EAGLE, WAY = [[0, E.x, E.z, 13], [3, E.x + 2, E.z + 2, 27], [7, E.x + 16, E.z + 26, 52], [12, 58, -234, 64], [17, 112, -150, 60], [22, 178, -168, 66], [27, 196, -262, 76], [32, 134, -372, 84], [38, 74, -428, 78], [48, 22, -446, 68], [62, 6, -452, 66], [140, -8, -462, 70]];
const place = (u) => { const [x, z, y] = through(WAY, u); return { x, z, y }; };
/** What you look at once it gets dark: the middle of the town. */
export const HEART = { x: 64, z: -118 };

/** Where you are and which way you look `u` seconds after the crash: { x, y, z, yaw, pitch, roll }, y over the eagle's ground. */
export function soar(u, calm = false) {
  const p = place(u), a = place(Math.max(0, u - 0.6)), b = place(u + 1.4), dx = b.x - a.x, dz = b.z - a.z, going = Math.atan2(-dx, -dz), c = place(u + 2.4), d = place(u + 0.8), next = Math.atan2(-(c.x - d.x), -(c.z - d.z)), look = Math.atan2(-(HEART.x - p.x), -(HEART.z - p.z));
  const start = 1 - smooth(1.5, 6, u), home = smooth(29, 38, u), first = Math.atan2(-(HEART.x - E.x), -(HEART.z - E.z)), fly = going + wrap(first - going) * start, yaw = fly + wrap(look - fly) * home;
  const down = -0.2 * smooth(3, 9, u) + 0.16 * smooth(26, 34, u) - 0.16 * smooth(33, 38, u) + 0.24 * smooth(37, 46, u); return { ...p, y: p.y + 0.3 * Math.sin(u * 0.6), yaw, pitch: 0.12 * start + down, roll: calm ? 0 : clamp(wrap(next - going) * 0.5, -0.3, 0.3) * (1 - start) * (1 - home) + 0.012 * Math.sin(u * 0.4) };
}

/**
 * Who flies with you: each with a place of its own beside you, in metres to the right, up and ahead. As it gets dark and you stop
 * to look, they go round in front of you instead.
 */
export const FLOCK = [['eagle', 4.6, 0.4, 9], ['kite', -4.2, 0.9, 8], ['peregrine', 2.2, -1.3, 6.4], ['kestrel', -2.3, -1.1, 5.4], ['buzzard', -7.8, 2.4, 13], ['goshawk', 7.4, -0.6, 11.5], ['kite', 9.6, 3.4, 18], ['peregrine', -9.8, -1.8, 16], ['eagle', -13, 4.6, 24], ['buzzard', 13.5, 5.2, 26], ['kestrel', 0.6, 2.9, 12], ['goshawk', -5.6, 4.6, 21], ['kite', 4.2, -3.2, 20], ['peregrine', 16, 1, 30]];

/** Where bird `i` of FLOCK is `u` seconds after the crash, y as in `soar`. */
export function wing(i, u) {
  const [, side, up, ahead] = FLOCK[i], p = soar(u, true), w = i * 1.7, here = smooth(1.2 + i * 0.22, 5 + i * 0.3, u), away = smooth(30, 40, u), s = side * (1.5 - 0.5 * here) + 0.9 * Math.sin(u * 0.55 + w), f = ahead + 1.6 * Math.sin(u * 0.4 + w * 2) - 34 * (1 - here), h = up + 0.7 * Math.sin(u * 0.7 + w * 3) - 9 * (1 - here), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw);
  const near = { x: p.x + cs * s - sn * f, y: p.y + h, z: p.z - sn * s - cs * f }; if (!away) return near;
  const r = 9 + (i % 5) * 3.2, a = (i % 2 ? 1 : -1) * (u * (8.5 / r) * 0.8) + w, o = 30 + (i % 4) * 7, far = { x: p.x - sn * o + Math.cos(a) * r, y: p.y - 3 + (i % 6) * 1.7 + Math.sin(a * 2 + w) * 0.7, z: p.z - cs * o + Math.sin(a) * r };
  return { x: near.x + (far.x - near.x) * away, y: near.y + (far.y - near.y) * away, z: near.z + (far.z - near.z) * away };
}
