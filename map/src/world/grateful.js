import { rng } from './rng.js';
import { Route, turn } from './crowd.js';
import { MIDWAY } from './grounds.js';
import { crossing } from './shambles.js';

/**
 * The people of Newent once it has been saved. They stand about, chat and stroll in every street, and whoever has the player
 * near turns, waves and says thank you. They step out of the player's way, so nobody is ever walked into or in the way.
 * `posts` finds where they belong, `Grateful` says what they do. No drawing code in here; build/grateful.js shows them.
 */
export const RULES = {
  notice: [26, 38], // metres at which one or another of them sees you
  lose: 5, // and how much further you have to go before they turn back to what they were doing
  hear: 9, // from how near they speak to you
  gap: [2.2, 4.5], // seconds of quiet between one voice and the next
  again: 40, // seconds before the same person speaks to you again
  room: 0.8, // metres they keep from you
  pace: 1.25, // metres a second when strolling
};
const BUSY = { 'Church Street': 2.3, 'Broad Street': 2.6, 'High Street': 3, 'Market Square': 2.2, 'Culver Street': 4 }, QUIET = 6.5, TRAIL = 9; // metres of street to one of them
const IDLE = ['chat', 'chat', 'clap', 'dance', 'chat', 'cheer'];
const WHO = [...Array.from({ length: 8 }, (_, i) => `woman-${i + 1}`), ...Array.from({ length: 8 }, (_, i) => `man-${i + 1}`), ...Array.from({ length: 4 }, (_, i) => `child-${i + 1}`)];
export const kindOf = (who) => who.replace(/-\d+$/, '');

/** Everywhere somebody belongs: { x, z, face, who, move, path }. The same every time. `path`: there and back along the street, for those who stroll. */
export function posts({ terrain, physics, trails }) {
  const r = rng(1226), out = [], grid = new Map(), cell = (x, z) => `${Math.round(x)},${Math.round(z)}`; let deck = [];
  const free = (x, z, pad = 0.45) => terrain.beyond(x, z) < -3 && !(terrain.lake?.signed(x, z) < 1) && !physics.blocked(x, z, pad);
  const alone = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(cell(x + i, z + j)) || []) if (Math.hypot(q.x - x, q.z - z) < 0.85) return false; return true; };
  const deal = () => { if (!deck.length) { deck = [...WHO]; for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } } return deck.pop(); }; // everybody once before anybody twice, so no two alike stand together
  const put = (x, z, face, o = {}) => { if (!free(x, z) || !alone(x, z)) return null; const p = { x, z, face, who: deal(), move: IDLE[Math.floor(r() * IDLE.length)], path: null, ...o }, k = cell(x, z); grid.has(k) ? grid.get(k).push(p) : grid.set(k, [p]); out.push(p); return p; };
  /** Along a line of points, `every` so many metres, from `near` to `far` to the side of its middle. */
  const string = (pts, every, near, far) => {
    let left = every * r(), side = r.chance(0.5) ? 1 : -1;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.01) continue; const dx = (bx - ax) / l, dz = (bz - az) / l;
      for (; left < l; left += every * r.range(0.6, 1.4)) {
        side = -side; const off = side * r.range(near, far), at = (s) => [ax + dx * s - dz * off, az + dz * s + dx * off], [x, z] = at(left), along = Math.atan2(dx, dz);
        if (r.chance(0.3)) { const way = r.chance(0.5) ? 1 : -1; let s = 0; while (s < 16 && left + way * (s + 1) > 0 && left + way * (s + 1) < l && free(...at(left + way * (s + 1)))) s++; if (s >= 5) { put(x, z, along + (way < 0 ? Math.PI : 0), { move: 'walk', path: [[x, z], at(left + way * s)] }); continue; } }
        const p = put(x, z, along + side * -Math.PI / 2 + r.range(-0.7, 0.7)); // looking over the street
        if (p && r.chance(0.35)) { const a = r.range(0, 6.28), q = put(x + Math.sin(a) * 1.05, z + Math.cos(a) * 1.05, a + Math.PI, { move: 'chat' }); if (q) { p.face = a; p.move = 'chat'; } } // two of them, talking
      }
      left -= l;
    }
  };
  for (const road of terrain.roads) if (road.name) string(road.pts, BUSY[road.name] ?? QUIET, 1.1, road.hw + (road.kerbed ? 0.9 : 0));
  for (const pts of trails) string(pts, TRAIL, 0.7, 1.1);
  for (let c = 0; c < 5; c++) for (let q = 0; q < 4; q++) { const [x, z] = crossing(c, q), a = r.range(0, 6.28); put(x + Math.sin(a) * 0.55, z + Math.cos(a) * 0.55, a + Math.PI); } // the lanes of the Shambles
  for (let s = 4; s < 76; s += 2) { const o = (r.chance(0.5) ? 1 : -1) * r.range(1.2, s < 50 ? 19 : 8), [x, z] = MIDWAY.at(s, o); put(x, z, r.range(0, 6.28)); } // the fair
  return out;
}

/** The ones who are about now, near the player. */
export class Grateful {
  /** `sees(person, player)`: whether nothing stands between them. `free(x, z)`: whether somebody can stand there. `lines`: [{ who: 'woman', 'man' or 'child', ... }], what can be said. */
  constructor(list, { most = 80, reach = 60, sees = () => true, free = () => true, lines = [], random = Math.random } = {}) {
    Object.assign(this, { most, reach, sees, free, lines, random }); this.posts = list.map((post, i) => ({ ...post, i })); this.here = new Map(); this.since = 1; this.quiet = 1; this.last = null; this.said = new Map(); this.at = { x: NaN, z: NaN }; this.onThanks = this.onCome = this.onGo = null;
  }
  some([a, b]) { return a + (b - a) * this.random(); }

  /** Who is about: the nearest, and no more than there is room for. */
  muster(pos) {
    const near = []; for (const p of this.posts) { const d = Math.hypot(p.x - pos.x, p.z - pos.z); if (d < this.reach) near.push([d, p]); }
    near.sort((a, b) => a[0] - b[0]); near.length = Math.min(near.length, this.most); const want = new Set(near.map(([, p]) => p.i));
    for (const [i, f] of this.here) if (!want.has(i)) { this.here.delete(i); this.onGo?.(f); }
    for (const [, p] of near) if (!this.here.has(p.i)) { const f = { post: p, who: p.who, kind: kindOf(p.who), x: p.x, z: p.z, face: p.face, move: p.move, route: p.path && new Route(p.path, true), thanking: false, wait: 0, next: 0, spoke: -1e9, sight: this.some(RULES.notice) }; this.here.set(p.i, f); this.onCome?.(f); }
  }

  /** `pos`: the player's feet, { x, z }. `talk`: whether anybody may speak now. */
  update(dt, pos, talk = true) {
    this.clock = (this.clock ?? 0) + dt; this.since += dt; if (this.since > 0.4 || Math.hypot(pos.x - this.at.x, pos.z - this.at.z) > 4 || Number.isNaN(this.at.x)) { this.since = 0; this.at = { x: pos.x, z: pos.z }; this.muster(pos); }
    let speaker = null, best = RULES.hear;
    for (const f of this.here.values()) {
      const dx = pos.x - f.x, dz = pos.z - f.z, d = Math.hypot(dx, dz), { post } = f;
      if (!f.thanking) { if (d < f.sight) { if ((f.wait += dt) > 0.15 + (post.i % 7) * 0.09) { f.thanking = true; f.wait = 0; f.move = 'wave'; f.next = this.some([4, 9]); } } else f.wait = 0; }
      else if (d > f.sight + RULES.lose) { if ((f.wait += dt) > 1) { f.thanking = false; f.wait = 0; f.move = post.move; } } else f.wait = 0;
      if (f.thanking) {
        f.face += turn(f.face, Math.atan2(dx, dz)) * Math.min(1, dt * 5);
        if ((f.next -= dt) < 0) { const now = f.move !== 'wave' ? 'wave' : this.random() < 0.7 ? 'wave' : this.random() < 0.5 ? 'cheer' : 'clap'; f.move = now; f.next = now === 'wave' ? this.some([4, 9]) : this.some([2, 3.2]); }
        if (d < best && this.clock - f.spoke > RULES.again) { best = d; speaker = f; }
      } else if (f.route) { const to = f.route.go(RULES.pace * dt); if (to.face !== null) f.face += turn(f.face, to.face) * Math.min(1, dt * 6); f.x += (to.x - f.x) * Math.min(1, dt * 4); f.z += (to.z - f.z) * Math.min(1, dt * 4); }
      else f.face += turn(f.face, post.face) * Math.min(1, dt * 2);
      if (d < RULES.room) this.aside(f, d > 0.01 ? -dx / d : 1, d > 0.01 ? -dz / d : 0, Math.min(RULES.room - d, dt * 3.2)); // out of the way
      else if (!f.route && d > 3 && (f.x !== post.x || f.z !== post.z)) { const hx = post.x - f.x, hz = post.z - f.z, h = Math.hypot(hx, hz), k = Math.min(1, (dt * 0.7) / (h || 1)); f.x += hx * k; f.z += hz * k; }
    }
    this.quiet -= dt; if (!talk || !speaker || this.quiet > 0 || !this.sees(speaker, pos)) return;
    const line = this.line(speaker.kind); if (!line) return; speaker.spoke = this.clock; speaker.move = 'wave'; speaker.next = 4; this.quiet = (line.long ?? 1.5) + this.some(RULES.gap); this.onThanks?.(speaker, line);
  }

  /** Back a little, or to one side where there is a wall behind. Where there is neither, the player goes through. */
  aside(f, ux, uz, by) { for (const [x, z] of [[ux, uz], [-uz, ux], [uz, -ux]]) if (this.free(f.x + x * (by + 0.05), f.z + z * (by + 0.05))) { f.x += x * by; f.z += z * by; return; } }

  /** Something to say, for a woman, a man or a child: every line once before any comes round again. */
  line(kind) {
    const fits = this.lines.filter((l) => l.who === kind); if (!fits.length) return null; const n = (l) => this.said.get(l) ?? 0, least = Math.min(...fits.map(n)), fresh = fits.filter((l) => n(l) === least && (l !== this.last || fits.length === 1)), from = fresh.length ? fresh : fits;
    const l = from[Math.floor(this.random() * from.length)]; this.said.set(l, n(l) + 1); this.last = l; return l;
  }
  /** How many are waving at you, from 0 to 1, with the near ones counting most: for the sound of them. */
  warmth(pos) { let k = 0; for (const f of this.here.values()) if (f.thanking) k += Math.max(0, 1 - Math.hypot(f.x - pos.x, f.z - pos.z) / 26); return Math.min(1, k / 9); }
}
