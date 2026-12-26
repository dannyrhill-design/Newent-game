import { LINE, railY } from './grounds.js';
import { rng } from './rng.js';

/**
 * How the four places in grounds.js behave: the carousel that turns by itself, the owls that watch you,
 * the scarecrows that move when you look away, and the train that never stops. No drawing code in here:
 * build/grounds.js reads these and shows them.
 */
const TURN = Math.PI * 2, wrap = (a) => a - TURN * Math.round(a / TURN), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (from, to, k) => from + (to - from) * Math.min(1, k);

export class Carousel {
  constructor(item, seed = 3) { Object.assign(this, { item, angle: 0, speed: 0.4, mood: 'on', left: 34, r: rng(seed) }); }

  /** Round it goes. Now and then it runs down, stands a while, and starts again the other way. */
  update(dt) {
    if ((this.left -= dt) < 0) { const next = { on: 'stop', stop: 'back', back: 'rest', rest: 'on' }[this.mood]; this.mood = next; this.left = this.r.range(...{ on: [35, 70], stop: [3, 6], back: [12, 22], rest: [2, 4] }[next]); this.onMood?.(next); }
    this.speed = ease(this.speed, { on: 0.46, back: -0.3 }[this.mood] ?? 0, dt * 0.45); this.angle = (this.angle + this.speed * dt) % (TURN * 60);
  }

  /** How far ride number `i` is up its pole, in metres. */
  ride(i) { return 0.2 * Math.sin(this.angle * 2.5 + i * 2.1); }
}

export const TWIST = 2.36; // an owl's head goes this far round and no further
/** Owls on their perches. Each turns its head to keep its eyes on whoever comes, and snaps round the other way when they pass behind. */
export class Owls {
  constructor(items, terrain, seed = 5) {
    const r = (this.r = rng(seed));
    this.list = items.filter((i) => i.owl).map((i) => ({ kind: i.owl, x: i.x, z: i.z, y: i.y + i.h, yaw: Math.atan2(i.fx, i.fz) + r.range(-0.5, 0.5), head: 0, tilt: 0, lids: 0, wait: r.range(0, 2), blink: r.range(1, 6), to: 0, call: r.range(6, 20), watching: false, item: i }));
  }

  update(dt, eye) {
    for (const o of this.list) {
      const dx = eye.x - o.x, dz = eye.z - o.z, d = Math.hypot(dx, dz), was = o.watching; o.watching = d < (was ? 46 : 40); o.away = d; o.wait -= dt; o.blink -= dt;
      if (o.watching) {
        let to = wrap(Math.atan2(dx, dz) - o.yaw); if (Math.abs(to) > TWIST) to = Math.sign(to) * TWIST;
        if (!was) o.wait = Math.min(o.wait, this.r.range(0.1, 0.9)); if (o.wait < 0 && Math.abs(to - o.to) > 0.05) o.to = to; // noticed, a moment after you come near
        o.tilt = ease(o.tilt, clamp(Math.atan2(eye.y - o.y - 0.3, Math.max(0.6, d)), -0.5, 0.5), dt * 6);
        if (d < 26 && (o.call -= dt) < 0) { o.call = this.r.range(14, 40); this.onCall?.(o); }
      } else { if (o.wait < 0) { o.wait = this.r.range(2, 7); o.to = this.r.range(-1.2, 1.2); } o.tilt = ease(o.tilt, 0, dt * 2); }
      const gap = o.to - o.head; o.head += Math.sign(gap) * Math.min(Math.abs(gap), dt * (Math.abs(gap) > 1.6 ? 9 : 4.2)); // steady, then quick
      if (o.blink < 0) o.blink = this.r.range(2.5, 9); o.lids = o.blink < 0.22 ? Math.sin((o.blink / 0.22) * Math.PI) : 0;
    }
  }
}

const SPREAD = 1.3, LEASH = 42, NEARBY = 48, STOP = 1.75;
/** Where the lantern stands before a pole. */
export const CANDLE = (i) => ({ x: i.x + i.fx * 0.95 + i.fz * 0.38, z: i.z + i.fz * 0.95 - i.fx * 0.38 });

/**
 * Scarecrows. They only ever move while nobody can see them: `seen(o)` must say whether any part of
 * one could be in view. Look away for a second and they are nearer; look for too long and nothing happens.
 */
export class Scarecrows {
  constructor(items, terrain, physics, seed = 13) {
    const r = (this.r = rng(seed)); this.terrain = terrain; this.physics = physics;
    this.list = items.filter((i) => i.name === 'scarecrow-pole').map((i, n) => { const yaw = Math.atan2(i.fx, i.fz); return { look: n % 5, field: i.ground, home: { x: i.x + i.fx * 0.2, z: i.z + i.fz * 0.2, yaw }, x: i.x + i.fx * 0.2, z: i.z + i.fz * 0.2, y: i.y, yaw, pose: 'hung', hidden: 0, moved: 0, pace: r.range(1.5, 2.6), at: true }; });
  }

  /** Can they see it? `view` is { x, y, z, yaw, half }, half the width of the view in radians. */
  seen(o, view) {
    const dx = o.x - view.x, dz = o.z - view.z, d = Math.hypot(dx, dz); if (d > 90) return false; if (d < 0.8) return true;
    const off = Math.abs(wrap(Math.atan2(-dx, -dz) - view.yaw)); if (off > view.half + Math.atan2(0.9, d) + 0.05) return false;
    const eye = { x: view.x, y: view.y, z: view.z }; for (const [h, s] of [[1.7, 0], [1.1, 0.5], [1.1, -0.5], [0.4, 0]]) if (this.physics.lineOfSight(eye, { x: o.x + (dz / d) * s, y: o.y + h, z: o.z - (dx / d) * s })) return true; return false;
  }

  room(o, x, z) { return this.terrain.beyond(x, z) < -2 && !this.physics.blocked(x, z, 0.7) && Math.abs(this.terrain.height(x, z) - this.terrain.height(o.x, o.z)) < 0.5 && this.terrain.streamLines.distance(x, z) > 2 && this.list.every((q) => q === o || Math.hypot(q.x - x, q.z - z) > SPREAD); }

  update(dt, view) {
    for (const o of this.list) {
      const d = Math.hypot(view.x - o.x, view.z - o.z), far = Math.hypot(view.x - o.home.x, view.z - o.home.z); if (far > 130) { if (!o.at) this.back(o); continue; }
      if (this.seen(o, view)) { o.hidden = 0; if (o.moved > 0.4 && !o.noticed) { o.noticed = true; this.onNotice?.(o, d); } continue; }
      o.noticed = false; if (!o.hidden) o.moved = 0; if ((o.hidden += dt) < 0.35) continue;
      const hunting = far < NEARBY, to = hunting ? view : o.home, dx = to.x - o.x, dz = to.z - o.z, l = Math.hypot(dx, dz) || 1, stop = hunting ? STOP : 0.05;
      if (!hunting && (l < 0.3 || o.hidden > 9)) { if (!o.at) this.back(o); continue; }
      if (l > stop) {
        const step = Math.min(l - stop, o.pace * dt); let went = false;
        for (const a of [0, 0.6, -0.6, 1.2, -1.2]) { const c = Math.cos(a), s = Math.sin(a), x = o.x + ((dx * c - dz * s) / l) * step, z = o.z + ((dz * c + dx * s) / l) * step; if ((hunting && Math.hypot(x - o.home.x, z - o.home.z) > LEASH) || (!this.room(o, x, z) && !(o.at || Math.hypot(x - o.home.x, z - o.home.z) < 1))) continue; o.x = x; o.z = z; went = true; break; }
        if (went) { o.at = false; o.moved += step; o.y = this.terrain.height(o.x, o.z); if (Math.floor(o.moved / 1.5) !== Math.floor((o.moved - step) / 1.5)) this.onRustle?.(o, d); }
      }
      if (!o.at) { o.yaw = Math.atan2(view.x - o.x, view.z - o.z); if (o.hidden - dt < 0.35 || !o.posed) { o.posed = true; o.turn = this.r.pick(['pointing', 'stepping', 'crouched', 'turned', 'stepping']); } o.pose = l < 4.5 && hunting ? 'reaching' : o.turn; }
    }
  }

  back(o) { Object.assign(o, { x: o.home.x, z: o.home.z, yaw: o.home.yaw, pose: 'hung', at: true, posed: false, y: this.terrain.height(o.home.x, o.home.z) }); }

  /** You can't walk through one. */
  push(p) { for (const o of this.list) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d < 0.6 && d > 1e-4) { p.x += (dx / d) * (0.6 - d); p.z += (dz / d) * (0.6 - d); } } return p; }
}

/** Crows among the scarecrows. They are not afraid of those, but they are of you: they go up when you come close, and drift back when you have gone. */
export class Crows {
  constructor(items, seed = 21) { const r = (this.r = rng(seed)); this.list = items.filter((i) => i.name === 'crow').map((i) => ({ item: i, x: i.x, y: i.y + (i.lift || 0), z: i.z, yaw: r.range(-3, 3), up: 0, away: 0, nerve: r.range(6, 10), phase: r() })); }

  update(dt, eye) {
    for (const c of this.list) {
      const { item: i } = c, perch = i.y + (i.lift || 0), d = Math.hypot(eye.x - i.x, eye.z - i.z);
      if (!c.up) { if (d < c.nerve) { c.up = 1e-3; c.yaw = Math.atan2(i.x - eye.x, i.z - eye.z) + this.r.range(-0.7, 0.7); this.onCaw?.(c); } continue; }
      c.up += dt; if (c.up < 9) { const k = Math.min(1, c.up / 0.8), v = 7.5 * k; c.yaw += dt * 0.22; c.x += Math.sin(c.yaw) * v * dt; c.z += Math.cos(c.yaw) * v * dt; c.y += dt * (3.4 - c.up * 0.2); } else if (d > 48) Object.assign(c, { x: i.x, z: i.z, y: perch, up: 0 });
    }
  }
}

export const TRAIN = { long: 40.6, speed: 9.5, warn: 7.5, wheel: 0.705 };
export const HALT = 104; // where along the line its front stops, by the far end of the platform
const BRAKE = 1.1; // metres a second it loses each second
/**
 * The train. It comes when somebody is near the line, and never stops. `at` is where its front buffers are along the track.
 * Only for the ending at the birds of prey centre does it stop: `call()` brings it to the platform, wherever anybody is, and there it stays until `release()`.
 */
export class GhostTrain {
  constructor(seed = 8) { Object.assign(this, { r: rng(seed), step: 'away', left: 5, at: -99, arm: 0, runs: 0, chill: 0, called: false }); }

  get x() { return LINE.x; }
  y(z) { return railY(z); }
  /** It is there to be seen, moving or not. `hidden`: you are on it. */
  get running() { return !this.hidden && (this.step === 'running' || this.waiting); }
  get waiting() { return this.step === 'waiting'; }
  call() { if (this.called) return; this.called = true; if (this.step === 'away') this.left = Math.min(this.left, 0.5); }
  release() { this.called = false; if (this.waiting) this.step = 'running'; }

  update(dt, eye) {
    this.chill = Math.max(0, this.chill - dt * 0.45); this.arm = ease(this.arm, this.step === 'away' ? 0 : 1, dt * 3);
    if (eye) { const [x, z] = LINE.take(eye.x, eye.z); eye = { x, z, y: eye.y }; }
    const near = eye && Math.abs(eye.x - LINE.x) < 58 && eye.z > LINE.z0 - 35 && eye.z < LINE.z1 + 10;
    if (this.step === 'away') { if (this.called) this.left = Math.min(this.left, 6); if ((near || this.called) && (this.left -= dt) < 0) { this.step = 'due'; this.left = TRAIN.warn; this.onDue?.(); } return; }
    if (this.step === 'due') { if ((this.left -= dt) < 0) { this.step = 'running'; this.at = LINE.z0 - 1; this.runs++; this.met = false; this.onRun?.(); } return; }
    if (this.waiting) return;
    const was = this.at, togo = HALT - this.at, stops = this.called && togo > -0.5; this.at += (stops ? Math.min(TRAIN.speed, Math.max(0.3, Math.sqrt(2 * BRAKE * Math.max(0, togo)))) : TRAIN.speed) * dt; if (stops && was < HALT - 41 && this.at >= HALT - 41) this.onBrake?.();
    if (stops && this.at >= HALT) { this.at = HALT; this.step = 'waiting'; this.onStop?.(); return; }
    const beat = (TURN * TRAIN.wheel) / 4; if (Math.floor(this.at / beat) !== Math.floor(was / beat)) this.onBeat?.(clamp(this.at - 3, LINE.z0, LINE.z1));
    if (eye && !this.met && Math.abs(eye.x - LINE.x) < 1.55 && eye.y < this.y(eye.z) + 4 && this.at > eye.z && this.at - TRAIN.long < eye.z) { this.met = true; this.chill = 1; this.onThrough?.(); }
    if (this.at - TRAIN.long > LINE.z1) { this.step = 'away'; this.left = this.r.range(38, 75); this.at = -99; this.onGone?.(); }
  }
}
