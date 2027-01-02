import { FIGHTERS, FOOD } from './rules.js';
import { HALL } from './hall.js';
import { LORD } from './twists.js';

/**
 * The best shots again, once the Food Fight is won: five of them, four seconds each, from five different places, slowed down as
 * the food arrives. Nothing is filmed while you play. Where everybody stands and what is in the air is written into a short
 * ring of numbers, and a few seconds of it are kept when something worth seeing happens; the hall is then drawn from those.
 * No drawing code in here.
 */
export const REPLAY = { rate: 24, before: 1.9, after: 0.9, keep: 8, clips: 5, long: 4, slow: [0.3, 0.25], drag: 0.32, air: 8 };
const WHO = Object.keys(FIGHTERS), EACH = 8, BIT = 8, SIZE = 1 + WHO.length * EACH + REPLAY.air * BIT, FULL = Math.ceil((REPLAY.before + REPLAY.after + 0.5) * REPLAY.rate), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const BY = [...WHO, 'lord'];

/** Writes it down. */
export class Recorder {
  constructor() { this.ring = new Float32Array(FULL * SIZE); this.kept = []; this.reset(); }
  /** A new round: nothing before it belongs to it. */
  reset() { this.at = this.n = 0; this.t = 0; this.due = 0; this.waiting = []; }

  /** One moment of the match, `dt` after the last. */
  note(dt, m) {
    this.t += dt; while (this.waiting.length && this.waiting[0].t + REPLAY.after <= this.t) this.cut(this.waiting.shift()); if ((this.due -= dt) > 0) return; this.due = Math.max(0, this.due + 1 / REPLAY.rate);
    const r = this.ring; let i = (this.at++ % FULL) * SIZE; this.n = Math.min(FULL, this.n + 1); r[i++] = this.t;
    for (const f of m.all) { r[i] = f.x; r[i + 1] = f.z; r[i + 2] = f.yaw; r[i + 3] = f.id === 'you' ? Math.hypot(f.vx, f.vz) * m.pace : f.went || 0; r[i + 4] = f.down; r[i + 5] = f.safe; r[i + 6] = f.hands[0] ? FOOD.indexOf(f.hands[0]) + 1 : 0; i += EACH; }
    for (let k = 0; k < REPLAY.air; k++) { const p = m.flying[k]; if (!p || p.done) r[i] = 0; else { r[i] = p.n; r[i + 1] = p.x; r[i + 2] = p.y; r[i + 3] = p.z; r[i + 4] = p.t; r[i + 5] = FOOD.indexOf(p.food); r[i + 6] = p.big ? 1 : 0; r[i + 7] = BY.indexOf(p.by.id ?? 'lord'); } i += BIT; }
  }

  /** Something has been hit. `what`: 'hit', 'blocked' or 'lord'; `who`: whom, if anybody. */
  event(what, { p, who = null, by = p.by, worth = 1 }) {
    const far = Math.hypot(p.x - p.x0, p.z - p.z0), mine = by.id === 'you'; let good = (mine ? 4 : 0) + Math.min(4, far / 4) + (p.to ? 3 : 0) + (worth > 1 ? 2 : 0) + (what === 'lord' ? 2.5 : what === 'blocked' ? 0.5 : 0) - (by === LORD ? 1 : 0);
    if (!p.to && far < 1.5) good -= 3; this.waiting.push({ what, good, t: this.t, n: p.n, food: p.food, far, mine, by: by.id ?? 'lord', who: who?.id ?? (what === 'lord' ? 'lord' : null), to: !!p.to, x: p.x, y: p.y, z: p.z });
  }
  /** Keep it, if it is better than what there is. Of two that are nearly one moment, the better. */
  cut(e) {
    const near = this.kept.find((c) => c.round === this.round && Math.abs(c.t - e.t) < REPLAY.before); if (near) { if (near.good >= e.good) return; this.kept.splice(this.kept.indexOf(near), 1); } else if (this.kept.length >= REPLAY.keep) { const worst = this.kept.reduce((a, b) => (b.good < a.good ? b : a)); if (worst.good >= e.good) return; this.kept.splice(this.kept.indexOf(worst), 1); }
    const from = e.t - REPLAY.before, rows = []; for (let k = this.at - this.n; k < this.at; k++) { const i = (k % FULL) * SIZE; if (this.ring[i] >= from - 1 / REPLAY.rate) rows.push(i); } if (rows.length < REPLAY.rate) return; const film = new Float32Array(rows.length * SIZE); rows.forEach((i, j) => film.set(this.ring.subarray(i, i + SIZE), j * SIZE)); this.kept.push({ ...e, round: this.round, film, frames: rows.length });
  }
  /** The round is over: what was still waiting for its ending is as long as it is. */
  close() { for (const e of this.waiting.splice(0)) this.cut(e); }
  /** The ones to show, the best last. A second of the same sort has to be better than the first was. */
  best() {
    const left = [...this.kept], out = []; while (left.length && out.length < REPLAY.clips) { const worth = (c) => c.good - out.reduce((n, o) => n + (o.who === c.who ? 0.9 : 0) + (c.what !== 'hit' && o.what === c.what ? 3 : 0), 0), top = left.reduce((a, b) => (worth(b) > worth(a) ? b : a)); out.push(top); left.splice(left.indexOf(top), 1); }
    return out.sort((a, b) => a.good - b.good);
  }
}

/** How far into the moment the film is, `s` seconds after its clip begins: time runs slowly round the hit, which is at 0. */
export function when(s) { const { before, slow: [a, b], drag } = REPLAY, lead = before - a, long = (a + b) / drag; return s < lead ? s - before : s < lead + long ? -a + (s - lead) * drag : b + (s - lead - long); }
/** How fast it runs there. */
export const pace = (s) => { const { before, slow: [a, b], drag } = REPLAY; return s >= before - a && s < before - a + (a + b) / drag ? drag : 1; };

/** One clip, at any moment of it: `read(t)` gives { all: the five as rules.js has them, air: what is flying }, `t` seconds from the hit. */
export class Clip {
  constructor(kept) { Object.assign(this, kept); this.all = WHO.map((id) => ({ ...FIGHTERS[id], id, x: 0, z: 0, yaw: 0, went: 0, hands: [], down: 0, safe: 0 })); this.known = new Map(); this.air = []; this.thrown = []; this.first = this.film[0] - this.t; this.last = this.film[(this.frames - 1) * SIZE] - this.t; }
  get(id) { return this.all.find((f) => f.id === id); }

  read(t) {
    const F = this.film, T = clamp(t, this.first, this.last) + this.t; let k = 0; while (k < this.frames - 2 && F[(k + 1) * SIZE] <= T) k++; const A = k * SIZE, B = Math.min(k + 1, this.frames - 1) * SIZE, u = B > A ? clamp((T - F[A]) / (F[B] - F[A]), 0, 1) : 0, mix = (i) => F[A + i] + (F[B + i] - F[A + i]) * u; let i = 1;
    for (const f of this.all) { const jump = Math.hypot(F[B + i] - F[A + i], F[B + i + 1] - F[A + i + 1]) > 2; f.x = jump ? F[A + i] : mix(i); f.z = jump ? F[A + i + 1] : mix(i + 1); f.yaw = F[A + i + 2] + wrap(F[B + i + 2] - F[A + i + 2]) * u; f.went = mix(i + 3); const a = F[A + i + 4], b = F[B + i + 4]; f.down = b > a ? (u > 0.5 ? b : a) : mix(i + 4); f.safe = F[A + i + 5]; const h = F[A + i + 6]; if (!h) f.hands.length = 0; else f.hands[0] = FOOD[h - 1]; i += EACH; }
    const slots = new Map(); for (let q = 0; q < REPLAY.air; q++) { const j = B + i + q * BIT; if (F[j]) slots.set(F[j], j); } this.air.length = 0; this.thrown.length = 0;
    for (let q = 0; q < REPLAY.air; q++) { const a = A + i + q * BIT, n = F[a]; if (!n) continue; const b = slots.get(n); let p = this.known.get(n); if (!p) { p = { n, food: FOOD[F[a + 5]], big: !!F[a + 6], by: BY[F[a + 7]], vx: 0, vy: 0, vz: 0 }; this.known.set(n, p); if (F[a + 4] < 0.15) this.thrown.push(p); }
      if (b !== undefined) { const s = F[B] - F[A] || 1; p.x = F[a + 1] + (F[b + 1] - F[a + 1]) * u; p.y = F[a + 2] + (F[b + 2] - F[a + 2]) * u; p.z = F[a + 3] + (F[b + 3] - F[a + 3]) * u; p.t = F[a + 4] + (F[b + 4] - F[a + 4]) * u; p.vx = (F[b + 1] - F[a + 1]) / s; p.vy = (F[b + 2] - F[a + 2]) / s; p.vz = (F[b + 3] - F[a + 3]) / s; } else { const s = T - F[A]; if (s > 0.03 && p.x !== undefined) { if (n === this.n && t < 0) { p.x = F[a + 1] + p.vx * s; p.y = F[a + 2] + p.vy * s; p.z = F[a + 3] + p.vz * s; } else continue; } else { p.x = F[a + 1]; p.y = F[a + 2]; p.z = F[a + 3]; p.t = F[a + 4]; } }
      this.air.push(p); }
    return this;
  }
  /** Where the food that did it was, `t` seconds from the hit; before it was thrown, its thrower's hand. */
  where(t) { this.read(Math.min(t, -0.02)); const p = this.known.get(this.n); if (t <= -0.02 && p && this.air.includes(p)) return { x: p.x, y: p.y, z: p.z }; if (t > -0.02) return { x: this.x, y: this.y, z: this.z }; const f = this.get(this.by) || { ...LORD, tall: 3.5 }; return { x: f.x, y: f.tall * 0.82, z: f.z }; }
}

const inside = (p) => { p.x = clamp(p.x, -HALL.hx + 0.5, HALL.hx - 0.5); p.z = clamp(p.z, -HALL.hz + 0.5, HALL.hz - 0.5); return p; };
/** Places to watch from. Each is given the clip, and returns (t) => { at, to, fov }: where the camera is, and what it looks at. */
export const ANGLES = {
  /** Over the thrower's shoulder. */
  thrower(c) { const from = c.get(c.by) ? { ...c.get(c.by) } : { ...LORD, tall: 2 }, dx = c.x - from.x, dz = c.z - from.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, at = inside({ x: from.x - ux * (1.6 + from.wide) - uz * 0.75, y: Math.min(3.2, from.tall + 0.12), z: from.z - uz * (1.6 + from.wide) + ux * 0.75 }), near = clamp((Math.atan(2.1 / (d + 1.6)) * 360) / Math.PI, 16, 50); /* and close in on whoever it is for, as it goes */ return (t) => ({ at: { x: at.x + ux * (t + 2) * 0.25, y: at.y, z: at.z + uz * (t + 2) * 0.25 }, to: { x: c.x, y: Math.min(1.5, c.y), z: c.z }, fov: near + (54 - near) * (1 - clamp((t + 0.75) / 0.6, 0, 1) ** 2 * (3 - 2 * clamp((t + 0.75) / 0.6, 0, 1))) }); },
  /** With the food, all the way. */
  food(c) { const a = c.where(-0.6), dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; return (t) => { const p = c.where(Math.min(t, 0)), back = 1.5 + 1.1 * clamp(t / 0.5, 0, 1); return { at: inside({ x: p.x - ux * back, y: Math.max(0.5, p.y + 0.42), z: p.z - uz * back }), to: { x: p.x + ux * 2, y: p.y - 0.1 - 0.5 * clamp(t / 0.5, 0, 1), z: p.z + uz * 2 }, fov: 62 }; }; },
  /** From behind whoever is about to be hit. */
  victim(c) { const a = c.where(-0.6), who = c.get(c.who), dx = a.x - c.x, dz = a.z - c.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, w = who?.wide ?? 0.5, tall = who?.tall ?? 1.8; const at = inside({ x: c.x - ux * (2 + w) + uz * 1.15, y: tall * 0.72 + 0.35, z: c.z - uz * (2 + w) - ux * 1.15 }); return () => ({ at, to: { x: c.x + ux * 1.6, y: tall * 0.66, z: c.z + uz * 1.6 }, fov: 58 }); },
  /** From up by the balcony. */
  high(c) { const a = c.where(-0.6), dx = a.x - c.x, dz = a.z - c.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, s = c.x * -uz + c.z * ux > 0 ? -1 : 1, near = Math.min(d, 5); return (t) => ({ at: inside({ x: clamp(c.x + ux * near * 0.6 - uz * s * (3.4 - t * 0.3), -7.8, 7.8), y: 4.3, z: clamp(c.z + uz * near * 0.6 + ux * s * (3.4 - t * 0.3), -14.5, 15) }), to: { x: c.x + ux * near * 0.22, y: 1, z: c.z + uz * near * 0.22 }, fov: 56 }); },
  /** From the floor, across the line it flies. */
  low(c, side = 1) { const a = c.where(-0.6), dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; c.read(0); const who = c.get(c.who), tall = who?.tall ?? 1.8, far = c.what === 'blocked' ? 0.5 : 0, x = c.x + ((who?.x ?? c.x) - c.x) * far, z = c.z + ((who?.z ?? c.z) - c.z) * far, r = 2.1 + tall * 0.75 + far * 1.6, at = inside({ x: x - uz * r * side - ux * 0.9, y: 0.32, z: z + ux * r * side - uz * 0.9 }); return (t) => ({ at: { ...at, y: at.y + 0.1 * (t + 2) }, to: { x: x - ux * 0.5, y: tall * 0.6, z: z - uz * 0.5 }, fov: 60 }); },
  /** The same, from the other side. */
  across(c) { return ANGLES.low(c, -1); },
};
/** One place for each clip: all different, and nothing in the way of the moment itself. `clear(a, b)`: can b be seen from a? `solid(x, y, z)`: is there something there? */
export function direct(clips, { clear = () => true, solid = () => false } = {}) {
  const left = ['thrower', 'food', 'high', 'low', 'victim', 'across'], out = clips.map(() => null);
  const good = (c, name) => { if (c.who === 'you' && name === 'thrower' && c.by === 'lord') return null; const look = ANGLES[name](c), who = c.get(c.who); c.read(0); if (who && name !== 'thrower' && !clear(look(0).at, { x: who.x, y: who.tall * 0.8, z: who.z })) return null; for (const t of [-0.5, 0, 0.5]) { const { at } = look(t); if (solid(at.x, at.y, at.z) || !clear(at, { x: c.x, y: c.y, z: c.z })) return null; } return look; };
  clips.forEach((c, i) => { const turn = [...left.slice(i % left.length), ...left.slice(0, i % left.length)]; for (const name of turn) { const look = good(c, name); if (look) { out[i] = { name, look }; left.splice(left.indexOf(name), 1); return; } } out[i] = { name: 'high', look: ANGLES.high(c) }; }); return out;
}
/** What is written under a clip. `names`: id to name. */
export function caption(c, names) { const by = c.by === 'lord' ? 'The Forsaken' : names[c.by], m = Math.round(c.far), far = m >= 6 ? `, from ${m} metres` : ''; return c.what === 'lord' ? `${by} ${c.by === 'you' ? 'hit' : 'hits'} the Forsaken with a ${c.food}` : c.what === 'blocked' ? `${names.blob} stops a ${c.food} in the air` : `${by} ${c.by === 'you' ? 'get' : 'gets'} ${c.who === 'you' ? 'you' : names[c.who]} with a ${c.food}${c.to ? ', off somebody else' : far}`; }
