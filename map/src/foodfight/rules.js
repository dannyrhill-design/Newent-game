import { COUNT, CROWN, DOOM } from './doom.js';
import { FLAT, HALL, STARTS, TABLES, solids } from './hall.js';
import { CHANGES, LORD, TWISTS, atLord } from './twists.js';

/**
 * The Food Fight: five of you, each for yourself. Food appears on the tables; run up to it and it is in your
 * hand; a hit is a point; most points after three minutes takes the round,  and three rounds take the game. If nobody
 * has three after five, the Forsaken calls sudden death (doom.js): whoever wins the sixth wins everything. Food that hits the Forsaken changes the
 * rules, once a round (twists.js).
 * The other four are fair: they see what is in front of them and not behind a table, they throw at whoever
 * they can see, you or each other, and their arms and eyes are only as good as FIGHTERS says. No drawing code in here.
 */
export const FIGHTERS = {
  you: { name: 'You', speed: 5.6, range: 20, tall: 1.75, wide: 0.36, every: 0.55 },
  horse: { name: 'Bad Horse', speed: 5.6, range: 15, tall: 2.15, wide: 0.42, every: 1.1, off: 0.15, lead: 0.1, quick: 0.45, grip: 9 },
  lips: { name: 'Liver Lips', speed: 2.5, range: 8, tall: 1.45, wide: 0.38, every: 1.3, off: 0.03, lead: 0.8, quick: 0.5, grip: 9 },
  event: { name: 'The Event', speed: 7.2, range: 10, tall: 1.9, wide: 0.38, every: 1.0, off: 0.014, lead: 0.95, quick: 0.35, grip: 1.15, wheels: true }, // brakes slowly, and throws only standing still
  blob: { name: 'Blobber', speed: 1.35, range: 20, tall: 2.7, wide: 0.85, every: 1.9, off: 0.012, lead: 0.95, quick: 0.8, grip: 7, guards: 0.85 },
};
export const RULES = { round: 180, pause: 15, intro: 5, wins: 3, rounds: 5, down: 2, safe: 0.9, back: 4, hold: 2, reach: 1.15, fast: 17, drop: 5, end: 9 };
export const FOOD = ['cupcake', 'chicken', 'pie', 'tomato', 'donut', 'jelly', 'burger', 'cake'];

const CELL = 0.5, NX = Math.round((HALL.hx * 2) / CELL), NZ = Math.round((HALL.hz * 2) / CELL), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Which squares of the floor can be stood on, and the way from one to another round what is not. */
export class Ways {
  constructor(physics, wide) { this.open = new Uint8Array(NX * NZ); for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const [x, z] = this.mid(j * NX + i), p = { x, y: 0, z }; physics.resolve(p, Math.min(wide, 0.6)); this.open[j * NX + i] = Math.hypot(p.x - x, p.z - z) < 0.14 ? 1 : 0; } }
  mid(k) { return [((k % NX) + 0.5) * CELL - HALL.hx, (Math.floor(k / NX) + 0.5) * CELL - HALL.hz]; }
  at(x, z) { const i = clamp(Math.floor((x + HALL.hx) / CELL), 0, NX - 1), j = clamp(Math.floor((z + HALL.hz) / CELL), 0, NZ - 1); let best = j * NX + i, least = Infinity; if (this.open[best]) return best; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= NX || q >= NZ || !this.open[q * NX + p]) continue; const d = a * a + b * b; if (d < least) { least = d; best = q * NX + p; } } return best; }

  /** How far everywhere is from (x, z), walking. */
  from(x, z) { const far = new Float32Array(NX * NZ).fill(Infinity), k0 = this.at(x, z), q = [k0]; far[k0] = 0; for (let h = 0; h < q.length; h++) { const k = q[h], i = k % NX, j = (k - i) / NX; for (const [a, b, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]]) { const p = i + a, r = j + b, n = r * NX + p; if (p < 0 || r < 0 || p >= NX || r >= NZ || !this.open[n] || (a && b && (!this.open[j * NX + p] || !this.open[r * NX + i]))) continue; if (far[k] + w * CELL < far[n] - 1e-4) { far[n] = far[k] + w * CELL; q.push(n); } } } return far; }

  /** The next step from (x, z) towards where `far` is 0. */
  step(far, x, z) { let k = this.at(x, z); const seek = (k) => { const i = k % NX, j = (k - i) / NX; let best = k; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = i + a, r = j + b, n = r * NX + p; if (p < 0 || r < 0 || p >= NX || r >= NZ || !this.open[n] || (a && b && (!this.open[j * NX + p] || !this.open[r * NX + i]))) continue; if (far[n] < far[best]) best = n; } return best; }; for (let n = 0; n < 3; n++) k = seek(k); return this.mid(k); }
}

/** On a touch screen: how fast the four and the food go, and how fast you walk. You lose less than they do. */
export const TOUCH = { pace: 0.65, legs: 0.8 };

export class Match {
  /** `physics`: a world of its own (hall.js puts the solids in). `you`: {x, y, z, yaw} of the player, moved from outside. `pace`: below 1, the four and the food go slower (TOUCH, for thumbs); the clock, falls and full tables keep real time. */
  constructor(physics, { random = Math.random, on = () => {}, pace = 1 } = {}) {
    this.physics = physics; this.pace = pace; this.random = random; this.on = on; physics.terrain ??= FLAT; solids(physics); const ways = {};
    this.all = Object.entries(FIGHTERS).map(([id, f]) => ({ id, ...f, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, hands: [], score: 0, wins: 0, down: 0, safe: 0, wait: 0, think: 0, mood: this.random() * 10, ways: id === 'you' ? null : (ways[f.wide > 0.6 ? 'big' : 'small'] ??= new Ways(physics, f.wide)) }));
    this.you = this.all[0]; this.tables = TABLES.map((t) => ({ ...t, food: null, empty: 0 })); this.flying = []; this.round = 0; this.serial = 0; this.last = null; this.hat = []; this.begin();
  }
  say(what, o) { this.on(what, o); }
  get(id) { return this.all.find((f) => f.id === id); }

  begin() {
    this.round++; this.phase = 'intro'; this.flying.length = 0; this.champion = null; this.doom = false; this.sudden = this.round > RULES.rounds; this.left = this.sudden ? COUNT : RULES.intro; this.golden = this.twisted = false; this.twist = null; this.wait = 1;
    for (const f of this.all) { const [x, z, yaw] = STARTS[f.id]; Object.assign(f, { x, z, yaw, vx: 0, vz: 0, hands: [], score: 0, down: 0, safe: 0, wait: 0.6 + this.random(), goal: null, foe: null, think: 0, warm: 0 }); } for (const t of this.tables) { t.food = this.fresh(); t.empty = 0; } this.say('round', this.round);
  }
  fresh() { return FOOD[Math.floor(this.random() * FOOD.length)]; }

  /** How fast food flies just now. */
  get fast() { return RULES.fast * (this.twist === 'heavy' ? CHANGES.heavy : 1); }
  /** The Forsaken has been hit: something changes, if nothing has in this round. */
  change(id) { if (this.twisted) return; this.twisted = true; if (!this.hat.length) { this.hat = Object.keys(TWISTS); for (let i = this.hat.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [this.hat[i], this.hat[j]] = [this.hat[j], this.hat[i]]; } } this.twist = id ?? this.hat.pop(); this.hat = this.hat.filter((t) => t !== this.twist); this.twistLeft = TWISTS[this.twist].long ?? Infinity; this.wait = 1.5; for (const f of this.all) f.warm = 0; this.say('twist', this.twist); }
  /** What goes on by itself while it lasts. */
  twisting(dt) {
    if (!this.twist) return; if ((this.twistLeft -= dt) <= 0) { this.twist = null; this.say('settled'); return; }
    if (this.twist === 'hot') for (const f of this.all) { f.warm = f.hands.length ? f.warm + dt : 0; if (f.warm >= CHANGES.hot) { const food = f.hands.shift(); f.warm = 0; this.say('gone', { who: f, food }); } }
    if (this.twist === 'lord' && (this.wait -= dt * this.pace) <= 0) { const [a, b] = CHANGES.every, up = this.all.filter((f) => !f.down && f.safe <= 0), o = up[Math.floor(this.random() * up.length)]; this.wait = a + (b - a) * this.random(); if (o) { const from = { x: LORD.x + 0.6, y: 3.5, z: LORD.z + 1.9 }, t = Math.hypot(o.x - from.x, o.z - from.z) / this.fast; this.launch(LORD, this.fresh(), from, { x: o.x + (o.vx || 0) * t * LORD.lead, y: o.tall * 0.6, z: o.z + (o.vz || 0) * t * LORD.lead }, LORD.off); } }
  }

  /** One moment of it. */
  update(dt) {
    this.left -= dt; const live = this.phase === 'play', slow = live ? dt * this.pace : dt;
    if (this.left <= 0) { if (this.phase === 'intro') { this.phase = 'play'; this.left = RULES.round; this.say('fight'); } else if (live) this.finish(); else if (this.phase === 'break') this.begin(); else if (this.phase === 'end') { this.phase = 'over'; this.say('over', this.champion); } }
    for (const f of this.all) { f.wait = Math.max(0, f.wait - (f === this.you ? dt : slow)); f.safe = Math.max(0, f.safe - dt); if (f.down > 0 && (f.down -= dt) <= 0) { f.down = 0; f.safe = RULES.safe; this.say('up', f); } }
    if (live) { for (const t of this.tables) if (!t.food && (t.empty += dt) >= RULES.back) { t.food = this.fresh(); t.empty = 0; this.say('food', t); } for (const f of this.all) { if (f !== this.you) this.play(f, slow); this.gather(f); } this.apart(); this.twisting(dt); } else for (const f of this.all) if (f !== this.you) this.move(f, 0, 0, dt);
    this.fly(slow);
  }

  gather(f) { if (f.down || f.hands.length >= RULES.hold) return; for (const t of this.tables) { if (!t.food) continue; const dx = Math.max(0, Math.abs(f.x - t.x) - t.hx), dz = Math.max(0, Math.abs(f.z - t.z) - t.hz); if (Math.hypot(dx, dz) > RULES.reach - 0.36 + Math.min(0.75, f.wide)) continue; f.hands.push(t.food); t.food = null; t.empty = 0; this.say('take', { who: f, table: t }); return; } }

  /** Nobody stands inside anybody else. */
  apart() { for (let i = 0; i < this.all.length; i++) for (let j = i + 1; j < this.all.length; j++) { const a = this.all[i], b = this.all[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-3, over = Math.min(0.55, a.wide) + Math.min(0.55, b.wide) - d; if (over <= 0) continue; const wa = b.wide / (a.wide + b.wide), k = over / d; a.x -= dx * k * wa; a.z -= dz * k * wa; b.x += dx * k * (1 - wa); b.z += dz * k * (1 - wa); } }

  /** Somebody throws what is in their hand at a point. `off`: how far from true, in radians. */
  toss(f, at, off = 0, kind = 'food') {
    if (!f.hands.length || f.down) return null; const food = f.hands.shift(); f.wait = f.every; f.warm = 0; return this.launch(f, food, { x: f.x - Math.sin(f.yaw + 0.5) * 0.35, y: f.tall * 0.82, z: f.z - Math.cos(f.yaw + 0.5) * 0.35 }, at, off, kind);
  }
  /** Food leaves `from` for `at`. */
  launch(f, food, from, at, off = 0, kind = 'food') {
    let dx = at.x - from.x, dy = at.y - from.y, dz = at.z - from.z; const g = () => (this.random() + this.random() + this.random() - 1.5) * 1.15;
    if (off) { const a = g() * off, c = Math.cos(a), s = Math.sin(a); [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; dy += g() * off * 0.6 * Math.hypot(dx, dz); }
    const flat = Math.hypot(dx, dz) || 1e-3, t = Math.max(0.05, Math.hypot(flat, dy) / this.fast), p = { n: ++this.serial, food, by: f, ...from, x0: from.x, z0: from.z, vx: dx / t, vy: dy / t + (RULES.drop * t) / 2, vz: dz / t, range: f.range, t: 0, kind, big: this.twist === 'giant', met: new Set() }; this.flying.push(p); this.say('throw', p); return p;
  }

  /** The player lets fly at whatever is under the crosshairs: from the eye, along (dx, dy, dz). */
  shoot(eye, dir) {
    const f = this.you; if (this.phase !== 'play' || f.down || f.wait > 0) return null; if (!f.hands.length) { this.say('empty', f); return null; } let far = f.range; for (const o of [...this.all, LORD]) { if (o === f || o.down) continue; const h = this.cross(eye, dir, o, 0.15); if (h !== null && h < far) far = h; }
    for (let d = 1; d < far; d += 0.25) if (this.solid(eye.x + dir.x * d, eye.y + dir.y * d, eye.z + dir.z * d)) { far = d; break; } return this.toss(f, { x: eye.x + dir.x * far, y: eye.y + dir.y * far, z: eye.z + dir.z * far });
  }
  /** How far along a line somebody is, or null. */
  cross(e, d, o, more = 0) { const n = d.x * d.x + d.z * d.z || 1e-6, t = ((o.x - e.x) * d.x + (o.z - e.z) * d.z) / n; if (t < 0) return null; const off = Math.hypot(e.x + d.x * t - o.x, e.z + d.z * t - o.z), y = e.y + d.y * t; return off < o.wide + more && y > -0.1 && y < o.tall + more ? t : null; }
  solid(x, y, z) { if (y < 0 || Math.abs(x) > HALL.hx || Math.abs(z) > HALL.hz) return true; for (const b of this.physics.near(x, z).boxes) { if (y > b.y1 || y < b.y0) continue; const rx = x - b.x, rz = z - b.z; if (Math.abs(rx * b.dx + rz * b.dz) < b.hx && Math.abs(-rx * b.dz + rz * b.dx) < b.hz) return true; } return false; }

  /** Everything in the air: it flies nearly straight as far as its thrower can throw, and then it falls. */
  fly(dt) {
    for (const p of [...this.flying]) {
      const n = Math.max(1, Math.ceil((RULES.fast * dt) / 0.2)), s = dt / n;
      for (let i = 0; i < n && !p.done; i++) {
        p.t += s; const gone = Math.hypot(p.x - p.x0, p.z - p.z0) > p.range; p.vy -= RULES.drop * (gone ? 5 : 1) * s; if (gone) { p.vx *= 1 - 1.5 * s; p.vz *= 1 - 1.5 * s; } const x = p.x, y = p.y, z = p.z; if (p.to) this.home(p, s); p.x += p.vx * s; p.y += p.vy * s; p.z += p.vz * s;
        if (p.kind === 'guard') { if (p.foe.done || p.t > p.meet) { p.done = true; if (!p.foe.done) { p.foe.done = true; this.say('blocked', { p: p.foe, by: p.by }); } } continue; }
        if (this.phase === 'play') for (const o of this.all) {
          if (o === p.by || o.down || p.done) continue; if (o.guards && !p.met.has(o)) this.guard(o, p);
          if (o.safe <= 0 && Math.hypot(p.x - o.x, p.z - o.z) < o.wide + 0.14 + (p.big ? CHANGES.giant : 0) && p.y > 0.05 && p.y < o.tall + (p.big ? 0.4 : 0.1)) { p.done = true; this.hit(o, p); }
        }
        if (!p.done && p.by !== LORD && this.phase === 'play' && atLord(p)) { p.done = true; this.say('lord', p); this.change(); }
        if (!p.done && this.solid(p.x, p.y, p.z)) { if (this.twist === 'rubber' && (p.bounced = (p.bounced || 0) + 1) <= CHANGES.bounces) this.spring(p, x, y, z); else { p.done = true; this.say('splat', p); } }
      }
    } this.flying = this.flying.filter((p) => !p.done);
  }

  /** Off whatever it has met, from where it was a moment ago. */
  spring(p, x, y, z) { const k = CHANGES.spring, a = this.solid(p.x, y, z), b = this.solid(x, p.y, z), c = this.solid(x, y, p.z), all = !a && !b && !c; if (a || all) p.vx *= -1; if (c || all) p.vz *= -1; if (b) p.vy = Math.max(Math.abs(p.vy), 3) * Math.sign(-p.vy || 1); p.vx *= k; p.vz *= k; p.x = p.x0 = x; p.y = y; p.z = p.z0 = z; this.say('boing', p); }
  /** Food that has bounced off somebody makes for the next. */
  home(p, s) { const o = p.to, v = Math.hypot(p.vx, p.vz), dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1e-3, k = Math.min(1, s * 8); p.vx += ((dx / d) * v - p.vx) * k; p.vz += ((dz / d) * v - p.vz) * k; p.vy += ((o.tall * 0.6 - p.y) / Math.max(0.1, d / v) - p.vy) * k; }

  hit(o, p) {
    const worth = this.twist === 'bounty' && this.leader === o ? CHANGES.bounty : 1; this.struck(o, p, worth);
    if (this.twist === 'bounce' && !p.to) { const next = this.all.filter((q) => q !== o && q !== p.by && !q.down && q.safe <= 0).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; if (next) { const q = this.launch(p.by, p.food, { x: o.x, y: o.tall * 0.8, z: o.z }, { x: next.x, y: next.tall * 0.6, z: next.z }); q.to = next; q.range = 40; } }
  }
  struck(o, p, worth) { o.down = RULES.down; o.vx = p.vx * 0.12; o.vz = p.vz * 0.12; if (p.by !== LORD) { p.by.score += worth; if (o.foe !== p.by && this.random() < 0.4) o.foe = p.by; } this.say('hit', { who: o, by: p.by, p, worth }); }

  /** Blobber sees something coming and throws at it. It is worth a try whenever there is something in hand. */
  guard(o, p) {
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz), v = Math.hypot(p.vx, p.vz); if (d > 7.5 || v < 2) return; const t = (dx * p.vx + dz * p.vz) / (v * v); if (t < 0.06) return; const miss = Math.hypot(p.x + p.vx * t - o.x, p.z + p.vz * t - o.z); if (miss > o.wide + 0.35) return; p.met.add(o); if (!o.hands.length || o.down) return;
    const good = this.random() < o.guards, meet = clamp(t * 0.5, 0.05, 0.3), at = { x: p.x + p.vx * meet, y: Math.max(0.3, p.y + p.vy * meet), z: p.z + p.vz * meet }; o.yaw = Math.atan2(o.x - p.x, o.z - p.z); const g = this.toss(o, at); if (!g) return; g.kind = 'guard'; if (good) { g.foe = p; g.meet = meet; const f = { x: g.x, y: g.y, z: g.z }; g.vx = (at.x - f.x) / meet; g.vz = (at.z - f.z) / meet; g.vy = (at.y - f.y) / meet + (RULES.drop * meet) / 2; } else { g.kind = 'food'; g.vy += 3; } this.say('guard', { who: o, good });
  }

  sees(a, b) { return this.physics.lineOfSight({ x: a.x, y: a.tall * 0.85, z: a.z }, { x: b.x, y: b.tall * 0.72, z: b.z }); }
  /** One of the four makes up its mind. */
  play(f, dt) {
    if (f.down) { f.x += f.vx * dt; f.z += f.vz * dt; f.vx *= 1 - 4 * dt; f.vz *= 1 - 4 * dt; this.physics.resolve(f, Math.min(0.6, f.wide), f.tall, 0.1); return; } f.think -= dt;
    if (f.think <= 0) {
      f.think = 0.22 + this.random() * 0.2; const far = (f.far = f.ways.from(f.x, f.z)), walk = (x, z) => far[f.ways.at(x, z)];
      // whoever can be seen, near enough to hit; one is as good as another, but you stay with the one you began on for a while
      const seen = this.all.filter((o) => o !== f && !o.down && o.safe < 0.3 && Math.abs(wrap(Math.atan2(f.x - o.x, f.z - o.z) - f.yaw)) < 1.75 && this.sees(f, o)), near = (o) => Math.hypot(o.x - f.x, o.z - f.z);
      if (f.foe && ((f.tired = (f.tired ?? 4) - 0.32) < 0 || !seen.includes(f.foe))) f.foe = null; if (!f.foe && seen.length) { const w = seen.map((o) => 1 / (3 + near(o))), all = w.reduce((a, b) => a + b, 0); let r = this.random() * all; f.foe = seen.find((_, i) => (r -= w[i]) <= 0) || seen[0]; f.tired = 2.5 + this.random() * 3; }
      const want = f.hands.length < (f.guards ? 2 : 1) || (f.hands.length < RULES.hold && !f.foe); let best = null, least = Infinity; for (const t of this.tables) { if (!t.food && t.empty < RULES.back - 1.5) continue; const spots = [[t.x + t.hx + 0.6, t.z], [t.x - t.hx - 0.6, t.z], [t.x, t.z + t.hz + 0.6], [t.x, t.z - t.hz - 0.6]]; for (const [x, z] of spots) { const d = walk(x, z) + (t === f.table ? -1 : 0); if (d < least) { least = d; best = [x, z]; f.table = t; } } }
      if (want && best) f.goal = best; else if (f.foe && near(f.foe) > f.range * 0.8) f.goal = [f.foe.x, f.foe.z]; else if (f.foe) { if (!f.dance || Math.hypot(f.dance[0] - f.x, f.dance[1] - f.z) < 0.8 || this.random() < 0.12) { const a = this.random() * 6.283, r = 1.5 + this.random() * 3; f.dance = [clamp(f.x + Math.cos(a) * r, -9, 9), clamp(f.z + Math.sin(a) * r, -16, 16)]; } f.goal = f.dance; } else { const o = this.all.filter((q) => q !== f && !q.down).sort((a, b) => walk(a.x, a.z) - walk(b.x, b.z))[0]; f.goal = o ? [o.x, o.z] : best; }
      if (f.goal) f.to = f.ways.from(...f.goal);
    }
    const foe = f.foe && !f.foe.down ? f.foe : null, d = foe ? Math.hypot(foe.x - f.x, foe.z - f.z) : Infinity, ready = foe && f.hands.length && f.wait <= 0 && d < f.range * 0.97, speed = Math.hypot(f.vx, f.vz); f.stop = !!(f.wheels && ready);
    // look where you are throwing, or where you are going
    const face = foe && f.hands.length && d < f.range * 1.2 ? Math.atan2(f.x - foe.x, f.z - foe.z) : speed > 0.4 ? Math.atan2(-f.vx, -f.vz) : f.yaw; f.yaw += wrap(face - f.yaw) * Math.min(1, dt * 7);
    if (ready && Math.abs(wrap(Math.atan2(f.x - foe.x, f.z - foe.z) - f.yaw)) < 0.22) { f.aim = (f.aim ?? 0) + dt; if (f.aim > f.quick && (!f.wheels || speed < 0.25)) { f.aim = 0; if (this.sees(f, foe)) { const t = d / this.fast; this.toss(f, { x: foe.x + (foe.vx || 0) * t * f.lead, y: foe.tall * 0.6, z: foe.z + (foe.vz || 0) * t * f.lead }, f.off); f.think = 0; } } } else f.aim = 0;
    // and get out of the way of what is coming, if you are quick on your feet
    let gx = 0, gz = 0; if (f.goal && f.to) { const [x, z] = f.ways.step(f.to, f.x, f.z); gx = x - f.x; gz = z - f.z; const n = Math.hypot(gx, gz); if (n < 0.12) gx = gz = 0; else { gx /= n; gz /= n; } } if (f.stop) gx = gz = 0;
    if (f.speed > 5 && !f.stop) for (const p of this.flying) { if (p.by === f) continue; const dx = f.x - p.x, dz = f.z - p.z, v = Math.hypot(p.vx, p.vz) || 1, t = (dx * p.vx + dz * p.vz) / (v * v); if (t < 0 || t > 0.55) continue; const side = dx * -p.vz + dz * p.vx; if (Math.abs(side) / v < 0.8 && (p.dodge ??= this.random()) < 0.4) { const s = Math.sign(side) || 1; gx = (-p.vz / v) * s; gz = (p.vx / v) * s; } }
    const v = f.speed * (this.twist === 'sugar' ? CHANGES.sugar : 1); this.move(f, gx * v, gz * v, dt);
  }
  move(f, vx, vz, dt) { const k = 1 - Math.exp(-dt * Math.min(f.wheels && Math.hypot(vx, vz) > 1 ? 2.6 : f.grip || 8, this.twist === 'slippery' ? CHANGES.grip : 99)); f.vx += (vx - f.vx) * k; f.vz += (vz - f.vz) * k; if (Math.hypot(f.vx, f.vz) < 0.02) f.vx = f.vz = 0; const x = f.x, z = f.z; f.x += f.vx * dt; f.z += f.vz * dt; this.physics.resolve(f, Math.min(0.55, f.wide), f.tall, 0.1); f.went = Math.hypot(f.x - x, f.z - z) / Math.max(dt, 1e-4); if (f.wheels && f.went < Math.hypot(f.vx, f.vz) * 0.4) { f.vx *= 0.6; f.vz *= 0.6; } }

  /** In front now: most points, then most rounds. null while it is a draw. */
  get leader() { const s = [...this.all].sort((a, b) => b.score - a.score); return s[0].score > s[1].score ? s[0] : null; }
  /** Time. Sudden death can't be drawn: if it is level, it goes on until somebody is in front. */
  finish() { const w = this.leader; if (this.sudden && !w) { if (!this.golden) { this.golden = true; this.say('golden'); } return; } if (w) w.wins++; this.last = w; this.twist = null; if (w && (this.sudden || w.wins >= RULES.wins)) { this.champion = w; this.phase = 'end'; this.left = RULES.end + (this.sudden ? CROWN : 0); } else { this.phase = 'break'; this.doom = this.round >= RULES.rounds; this.left = this.doom ? DOOM.end : RULES.pause; } this.flying.length = 0; this.say('time', w); }
  /** Who is ahead in the whole game, for the taunt between rounds. */
  get ahead() { return [...this.all].sort((a, b) => b.wins - a.wins || b.score - a.score)[0]; }
}
