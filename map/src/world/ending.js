/**
 * The end of the story. When all five puzzles are solved a great door comes up out of the middle of the lake, and a bell
 * stands on the nearest jetty. Ring it and the Beast brings the ferry; ask him, with a gold coin in your purse, and he takes
 * you through the door to the Red Room, where a light is waiting. No drawing code in here.
 *
 * The door and the bell find their own places from the shape of the lake and its jetties (`places`), so they follow the map.
 * The coin is only shown to him, not spent.
 */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const RISE = 12; // seconds the door takes to come up
export const DOOR = { size: 1.25, tall: 10.4, seen: 62, swing: 2.4 }; // how much bigger than its model; metres it comes up; how near you must be to the door for it to begin; seconds for its leaves to open
export const FERRY = { speed: 1.75, bow: 3.3, floor: 0.06, deck: 0.3, you: 1.1, him: [-0.5, -2.3], leave: 32, ask: 3.6 }; // metres a second; metres from its middle to the bow; heights above the water; where each stands, measured from its middle; how far you go before he leaves without you
export const CALL = { every: 7.5, heard: 190, near: 26, wait: 7 }; // the bell calling: seconds between strokes; metres it carries; how near you are told what it is for; seconds before you are told to look for it
export const ROOM = { id: 'ending', name: 'The Red Room', up: 1000, size: 15, h: 6.4, gap: 1.5, light: 0.95 }; // metres; `light` is how near the middle counts as being in it

/** Where it all stands: { door, bell, dock }, each { x, z, yaw }, with yaw the way it faces. */
export function places(lake, decks) {
  let area = 0, x = 0, z = 0; lake.pts.forEach(([ax, az], i) => { const [bx, bz] = lake.pts[(i + 1) % lake.pts.length], k = ax * bz - bx * az; area += k; x += (ax + bx) * k; z += (az + bz) * k; }); x /= 3 * area; z /= 3 * area;
  if (lake.signed(x, z) > -9) for (let r = 2, best = 0; r < 60; r += 2) for (let a = 0; a < 6.28; a += 0.4) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, d = lake.signed(px, pz) + r * 0.15; if (d < best) { best = d; x = px; z = pz; } } // a lake that bends round its own middle
  const jetties = decks.length > 1 ? decks.slice(1) : decks, d = jetties.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)), tip = { x: d.x + (d.dx * d.L) / 2, z: d.z + (d.dz * d.L) / 2 }, u = d.L / 2 - 0.42, v = d.w / 2 - 0.2;
  return {
    door: { x, z, yaw: Math.atan2(tip.x - x, tip.z - z) }, tip, y: d.y, out: [d.dx, d.dz],
    bell: { x: d.x + d.dx * u - d.dz * v, y: d.y, z: d.z + d.dz * u + d.dx * v, yaw: Math.atan2(-d.dz, d.dx) }, // at the corner, with the bell hanging out over the water beside the boards
    dock: { x: tip.x + d.dx * (FERRY.bow + 0.3), z: tip.z + d.dz * (FERRY.bow + 0.3), yaw: Math.atan2(-d.dx, -d.dz) },
    shore: { x: d.x + d.dx * (d.L / 2 - 1), z: d.z + d.dz * (d.L / 2 - 1) },
  };
}

/** On the path behind that jetty, looking along it at the bell. */
export const onTheBank = ({ shore, out, bell }) => { const x = shore.x - out[0] * 5, z = shore.z - out[1] * 5; return { x, z, yaw: Math.atan2(x - bell.x, z - bell.z) }; };

/** A curve along the water that leaves `a` and arrives at `b` the way each is facing, as points { x, z, yaw, s }, s being metres from the start. */
function curve(a, b, before = 0, after = 0) {
  const pts = [], put = (x, z) => { const l = pts.at(-1), s = l ? l.s + Math.hypot(x - l.x, z - l.z) : 0; if (!l || s > l.s) pts.push({ x, z, s }); }, go = (p, d) => ({ x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d });
  const p = go(a, before), q = go(b, -after), k = Math.hypot(q.x - p.x, q.z - p.z) * 0.4, c = go({ ...p, yaw: a.yaw }, k), e = go({ ...q, yaw: b.yaw }, -k);
  put(a.x, a.z); for (let i = 0; i <= 60; i++) { const t = i / 60, n = 1 - t, f = (o) => n * n * n * p[o] + 3 * n * n * t * c[o] + 3 * n * t * t * e[o] + t * t * t * q[o]; put(f('x'), f('z')); } put(b.x, b.z);
  pts.forEach((o, i) => { const m = pts[Math.max(0, i - 1)], n = pts[Math.min(pts.length - 1, i + 1)]; o.yaw = Math.atan2(n.x - m.x, n.z - m.z); }); return pts;
}
/** Along a curve: how far you have come after `t` seconds, slow to start and to stop. */
const EASE = 2.6, lasts = (l) => l / FERRY.speed + EASE, along = (l, t) => { const T = lasts(l), v = FERRY.speed; t = clamp(t, 0, T); return t < EASE ? (v * t * t) / (2 * EASE) : t > T - EASE ? l - (v * (T - t) ** 2) / (2 * EASE) : v * (t - EASE / 2); };
const at = (pts, s) => { let i = 1; while (i < pts.length - 1 && pts[i].s < s) i++; const a = pts[i - 1], b = pts[i], k = clamp((s - a.s) / (b.s - a.s || 1)); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + wrap(b.yaw - a.yaw) * k }; };

/** The two journeys: `out` from behind the door to the jetty, and `home`, which backs away, turns, and stops before the door; `into` is the last few metres through it. Each is { length, at(t) }. */
export function journeys({ door, dock, out }) {
  const ahead = (d, yaw = door.yaw) => ({ x: door.x + Math.sin(door.yaw) * d, z: door.z + Math.cos(door.yaw) * d, yaw }), ride = (pts) => { const l = pts.at(-1).s; return { length: lasts(l), at: (t) => at(pts, along(l, t)) }; };
  const back = wrap(door.yaw + Math.PI), clear = { x: dock.x + out[0] * 3.4, z: dock.z + out[1] * 3.4 }, stop = ahead(6.2, back); clear.yaw = Math.atan2(stop.x - clear.x, stop.z - clear.z);
  const turn = wrap(clear.yaw - dock.yaw), TURN = 9, sail = ride(curve(clear, stop, 0, 1.5)), away = (t) => { const k = smooth(0, 0.62, t / TURN); return { x: dock.x + (clear.x - dock.x) * k, z: dock.z + (clear.z - dock.z) * k, yaw: dock.yaw + turn * smooth(0.12, 1, t / TURN) }; };
  return { out: ride(curve(ahead(-4.6), dock, 7.6, 1.2)), back: ride(curve(ahead(1.4), dock, 4, 1.2)), home: { length: TURN - 1.2 + sail.length, at: (t) => { if (t < TURN - 1.2) return away(t); const p = sail.at(t - TURN + 1.2), k = smooth(TURN - 1.2, TURN + 1.2, t), a = away(Math.min(t, TURN)); return { x: a.x + (p.x - a.x) * k + 0, z: a.z + (p.z - a.z) * k, yaw: a.yaw + wrap(p.yaw - a.yaw) * k }; } }, into: ride([ahead(6.2, back), ahead(0.6, back)].map((p, i) => ({ ...p, s: i * 5.6 }))), gone: ride([ahead(6.2, back), ahead(-4.6, back)].map((p, i) => ({ ...p, s: i * 10.8 }))) };
}

const OUT = 0.9, IN = 1.1; // seconds to fade out and back in

/**
 * What is going on. `state`:
 *   sleep    nothing to see: this is not the ending that is open, or you have not been back to the lake yet
 *   rising   the door is on its way up
 *   sinking  another ending has opened instead, and it goes down again
 *   away     it stands there, and the bell waits to be rung
 *   coming   the ferry is on its way to the jetty        waiting  it lies there; he takes you if you ask
 *   leaving  you are on your way to the door             room     you are in the Red Room
 *   back     you are on your way ashore again            going    he goes home without you
 * `boat` is null or { x, y, z, yaw, roll, moving }, `lift` how far the door is up, `open` how far its leaves are, `show` how much of the bell is there, all 0 to 1. `veil` is how dark the screen is.
 */
export class Ending {
  /** `due()`: whether this is the ending that is open now (see world/wins.js). */
  constructor({ lake, decks, quest, purse, beast, due = () => quest.all && !quest.saved }) {
    Object.assign(this, { lake, quest, purse, beast, due }); this.at = places(lake, decks); this.ways = journeys(this.at); this.time = 0;
    this.onSay = this.onToll = this.onRise = this.onBell = this.onRing = this.onLeaves = this.onAsk = this.onEnter = this.onLeave = this.onLight = null; this.reset();
  }

  reset() { const up = this.due() && this.quest.risen; if (this.beast?.aboard) this.beast.aboard = null; this.set(up ? 'away' : 'sleep'); this.lift = this.show = up ? 1 : 0; this.open = 0; this.ajar = false; this.boat = null; this.aboard = false; this.veil = 0; this.dark = null; this.asking = 0; this.rung = this.tolled = 9; this.idle = 0; this.told = {}; this.lit = false; }
  set(state) { this.state = state; this.t = 0; }
  get up() { return this.lift === 1; }
  /** Somebody ought to come and ring the bell: this ending is open, and has not been seen yet. */
  get calling() { return this.due() && (this.state === 'sleep' || this.state === 'rising' || this.state === 'away'); }
  get inRoom() { return this.state === 'room'; }

  /** The leaves of the door, opening or closing. */
  leaves(open) { if (this.ajar !== open) { this.ajar = open; this.onLeaves?.(open); } }

  ring() { if (this.state !== 'away' || !this.up) return false; this.rung = 0; this.onRing?.(); this.set('coming'); return true; }
  board() { if (this.state !== 'waiting' || this.aboard) return false; this.aboard = true; return true; }
  ashore() { if (this.state !== 'waiting' || !this.aboard) return false; this.aboard = false; return true; }

  /** Ask him to take you. Without a gold coin he holds out his hand for one. */
  ask() {
    if (this.state !== 'waiting' || !this.aboard || this.asking > 0) return false;
    if (!(this.purse.coins > 0)) { this.asking = FERRY.ask; this.onAsk?.(false); this.onSay?.('He holds out his hand for a gold coin. Win one on a fruit machine in one of the pubs.'); return false; }
    this.onAsk?.(true); this.onSay?.('You show him your gold coin. He nods, and pushes off.'); this.set('leaving'); return true;
  }

  /** The bell sounding by itself now and then, and a word in your ear: once to send you to the lake, and once by the jetty. */
  call(dt, player, free) {
    if (this.state === 'away') { if (this.tolled > CALL.every && player) { this.tolled = 0; this.onToll?.(Math.hypot(player.x - this.at.bell.x, player.z - this.at.bell.z)); } } else this.tolled = this.state === 'sleep' ? 9 : CALL.every - 3;
    if (!player || !free || this.state === 'rising') return; this.idle += dt; const near = Math.hypot(player.x - this.at.bell.x, player.z - this.at.bell.z) < CALL.near;
    if (near && this.state === 'away' && !this.told.near) { this.told.near = this.told.far = true; this.onSay?.('Ring the bell at the end of the jetty, under the golden light, to call the ferry.', 8); }
    else if (!near && !this.told.far && this.idle > CALL.wait) { this.told.far = true; this.onSay?.('A bell is waiting for you on a jetty by the lake. Follow the gold bell on your map.', 8); }
  }

  /** Go dark, do `then`, and come back. */
  fade(then) { if (!this.dark) this.dark = then; }
  /** Out through the gap in the curtains, and into the light in the middle. `pos` is where you stand, in town metres. */
  inside(pos) { const w = whereIn(this.at.door, pos); if (w === 'light') { if (!this.lit) { this.lit = true; this.onLight?.(); } } else if (w) this.lit = false; if (w === 'out') this.fade(() => { this.set('back'); this.aboard = true; this.open = 1; this.ajar = true; this.move(0); this.onLeave?.(); }); }

  /** Put the boat where it should be by now, and everybody on it. */
  move(dt) {
    const w = { coming: this.ways.out, leaving: this.ways.home, going: this.ways.home, back: this.ways.back }[this.state], last = this.boat; let p = null, moving = true, t = this.t;
    if (this.state === 'coming') { t -= 1.6; if (t < 0) return; p = w.at(t); }
    else if (w) { p = w.at(t); if (this.state === 'leaving' || this.state === 'going') { const past = t - w.length - DOOR.swing * 0.8, on = this.state === 'leaving' ? this.ways.into : this.ways.gone; if (past > 0) p = on.at(past); else if (t > w.length) moving = false; } }
    else if (this.state === 'waiting') { p = this.at.dock; moving = false; }
    if (!p) return; const T = this.time; this.boat = { x: p.x, z: p.z, yaw: p.yaw, y: this.lake.y + 0.018 * Math.sin(T * 0.9) + 0.008 * Math.sin(T * 2.3), roll: 0.012 * Math.sin(T * 0.77 + 1) + (moving ? 0.01 * Math.sin(T * 1.43) : 0), moving, turned: last ? wrap(p.yaw - last.yaw) : 0, speed: last && dt ? Math.hypot(p.x - last.x, p.z - last.z) / dt : 0 };
    if (this.beast) { const b = this.seat(FERRY.him[0], FERRY.him[1], FERRY.deck); this.beast.aboard = { ...b, doing: this.asking > 0 ? 'ask' : moving ? 'punt' : 'ferry' }; }
  }

  /** A spot on the boat, { x, y, z, yaw }: `side` to its left, `fore` towards the bow, `up` from the water. */
  seat(side, fore, up) { const b = this.boat, s = Math.sin(b.yaw), c = Math.cos(b.yaw); return { x: b.x + c * side + s * fore, y: b.y + up - Math.sin(b.roll) * side, z: b.z - s * side + c * fore, yaw: b.yaw }; }

  /** `player`: where you stand, or null when nobody is out there. `free`: whether the screen is yours, so that something may begin. */
  update(dt, player, free = true) {
    this.time += dt; this.rung += dt; this.tolled += dt; this.asking = Math.max(0, this.asking - dt);
    if (this.dark) { this.veil = Math.min(1, this.veil + dt / OUT); if (this.veil === 1) { const then = this.dark; this.dark = null; then(); } } else this.veil = Math.max(0, this.veil - dt / IN);
    const { door } = this.at, near = player ? Math.hypot(player.x - door.x, player.z - door.z) : Infinity; this.open += clamp((this.ajar ? 1 : 0) - this.open, -dt / DOOR.swing, dt / DOOR.swing);
    if (this.calling) this.call(dt, player, free);
    if (this.state === 'sleep') { if (this.due() && free && near < DOOR.seen) { this.set('rising'); this.onRise?.(); } return; }
    if ((this.state === 'rising' || this.state === 'away') && !this.due()) this.set('sinking');
    this.t += dt; const { t, state } = this;
    if (state === 'sinking') { this.lift = Math.max(0, this.lift - (dt * 1.6) / RISE); this.show = Math.max(0, this.show - dt / 2.6); if (!this.lift && !this.show) this.reset(); return; }
    if (state === 'rising') { this.lift = smooth(0.05, 1, t / RISE); if (this.show === 0 && t > RISE * 0.72) { this.told.near = this.told.far = true; this.onBell?.(); } this.show = smooth(RISE * 0.72, RISE * 0.72 + 2.6, t); if (t >= RISE) { this.lift = 1; } if (t >= RISE + 1.5) { this.show = 1; this.quest.rise(); this.set('away'); } return; }
    if (state === 'room') { if (player && free && !this.dark) this.inside(player); return; }
    if (state === 'away') return;
    this.move(dt);
    if (state === 'coming') { if (t < 6) this.leaves(true); else if (t > 7.9) this.leaves(false); if (t - 1.6 >= this.ways.out.length) { this.set('waiting'); this.onSay?.('The ferry is here. Step aboard.'); } }
    else if (state === 'back') { if (t > 4.5) this.leaves(false); if (t >= this.ways.back.length) this.set('waiting'); }
    else if (state === 'waiting') { if (!this.aboard && t > 4 && Math.hypot((player?.x ?? 1e6) - this.at.dock.x, (player?.z ?? 1e6) - this.at.dock.z) > FERRY.leave) this.set('going'); }
    else if (state === 'leaving' || state === 'going') {
      const over = t - this.ways.home.length; if (over > 0) this.leaves(true); const past = over - DOOR.swing * 0.8;
      if (state === 'leaving' && past > this.ways.into.length - OUT - 0.7) this.fade(() => { this.set('room'); this.aboard = false; this.boat = null; this.free(player); this.open = 0; this.ajar = false; this.lit = false; this.onEnter?.(); });
      if (state === 'going' && past > this.ways.gone.length) { this.boat = null; this.free(player); this.leaves(false); this.set('away'); }
    }
  }

  /** He is off the boat, and back somewhere on the lake paths. */
  free(eye) { if (this.beast?.aboard) { this.beast.aboard = null; this.beast.slipAway(eye ? { x: eye.x, y: eye.y + 1.7, z: eye.z } : this.at.shore); } }
}

/** Where somebody at `pos` is in the Red Room over `at`: 'light', 'clear' of the light, 'out' through the gap in the curtains, or ''. */
export function whereIn({ x: X, z: Z }, pos) { const x = pos.x - X, z = pos.z - Z, d = Math.hypot(x, z); return d < ROOM.light ? 'light' : z > ROOM.size / 2 - 0.35 && Math.abs(x) < ROOM.gap ? 'out' : d > ROOM.light + 0.6 ? 'clear' : ''; }

/** Files the walls and the floor of the Red Room. `stands`: what there is to walk round in it, as [x, z, half its width, height]. */
export function roomSolids(physics, { door }, stands = []) {
  const { size: S, up, gap, h } = ROOM, k = S / 2, thick = 0.3, box = (x0, x1, z0, z1) => physics.addBox({ x: door.x + (x0 + x1) / 2, z: door.z + (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0: up - 2, y1: up + h, pocket: true });
  for (const e of [-1, 1]) box(e < 0 ? -k - 1 : k - thick, e < 0 ? -k + thick : k + 1, -k - 1, k + 1); box(-k, k, -k - 1, -k + thick); box(-k, -gap, k - thick, k + 1); box(gap, k, k - thick, k + 1); box(-gap, gap, k + 0.35, k + 1);
  for (const [x, z, half, tall] of stands) physics.addBox({ x: door.x + x, z: door.z + z, hx: half, hz: half, y0: up - 1, y1: up + tall, pocket: true, seeThrough: true });
  physics.addFloor({ x: door.x, z: door.z, hx: k, hz: k + 1, y0: up, pocket: true }); physics.addRoom({ name: ROOM.name, puzzle: ROOM.id, x: door.x, z: door.z, dx: 1, dz: 0, hx: k, hz: k + 1, y0: up - 0.3, y1: up + h, pocket: true });
}
