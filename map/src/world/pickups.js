/**
 * Things to find and pick up that come back: game tokens, onions. `scatter` finds free
 * places to put them all over town, by rule and not by hand, so they follow the map when it
 * changes. `Pickups` keeps so many of one kind out at a time. No drawing code in here.
 */
import { GROUNDS, groundAt } from './grounds.js';
import { crossing, inShambles } from './shambles.js';

/** How many metres (3 at most) are free to one side of a spot at least, whichever way you come: room to walk round what lies there. */
function roomAt(physics, x, z) { const side = (a) => { let d = 0; while (d < 3 && !physics.blocked(x + Math.cos(a) * (d + 0.25), z + Math.sin(a) * (d + 0.25), 0.05)) d += 0.25; return d; }; return Math.min(...[0, 1, 2, 3].map((i) => Math.max(side(i * 0.7854), side(i * 0.7854 + Math.PI)))); }

/** Free spots on the ground, { x, y, z, room }, at least `apart` metres from one another, in a chance order. */
export function scatter({ terrain, town, physics, apart = 9, random = Math.random }) {
  const tries = [], put = (x, z) => tries.push([x, z]);
  const along = (pts, half, every) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l; for (let s = random() * every; s < l; s += every) { const o = (random() * 2 - 1) * half; put(ax + ux * s - uz * o, az + uz * s + ux * o); } } };
  for (const r of terrain.roads) along(r.pts, r.hw * 0.85, 5); for (const t of town.trails) along(t, 0.7, 5);
  for (const g of Object.values(GROUNDS)) for (let i = 0; i < 60; i++) { const a = random() * 6.283, d = Math.sqrt(random()) * 40, x = g.at[0] + Math.cos(a) * d, z = g.at[1] + Math.sin(a) * d; if (GROUNDS[groundAt(x, z)] === g) put(x, z); }
  for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) { const p = crossing(c, r); if (p.every(Number.isFinite) && inShambles(...p)) put(...p); }
  for (let i = tries.length; i > 1;) { const j = Math.floor(random() * i--); [tries[i], tries[j]] = [tries[j], tries[i]]; }
  const spots = [], cells = new Map(), cell = (x, z) => `${Math.floor(x / apart)},${Math.floor(z / apart)}`;
  const crowded = (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if ((cells.get(cell(x + i * apart, z + j * apart)) || []).some((s) => Math.hypot(s.x - x, s.z - z) < apart)) return true; return false; };
  for (const [x, z] of tries) {
    if (terrain.beyond(x, z) > -2 || crowded(x, z) || physics.blocked(x, z, 0.75) || physics.rooms.some((b) => !b.pocket && Math.hypot(b.x - x, b.z - z) < Math.hypot(b.hx, b.hz) + 0.5 && Math.abs((x - b.x) * b.dx + (z - b.z) * b.dz) < b.hx + 1.2 && Math.abs(-(x - b.x) * b.dz + (z - b.z) * b.dx) < b.hz + 1.2)) continue; // off the map, too close, or in a wall or a doorway
    if (town.finds?.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + 0.8)) continue; const y = physics.ground(x, z); if (Math.abs(y - terrain.height(x, z)) > 0.3) continue;
    const s = { x, y, z, room: roomAt(physics, x, z) }, k = cell(x, z); spots.push(s); cells.has(k) ? cells.get(k).push(s) : cells.set(k, [s]);
  }
  return spots;
}

export class Pickups {
  /**
   * `spots` from scatter; `count` out at once; one taken is back, somewhere else, after `back` seconds of play, and
   * never within `away` metres of the player. Kinds that share a `taken` set never lie in the same place.
   */
  constructor({ spots, count, back = 90, away = 45, taken = new Set(), random = Math.random }) { Object.assign(this, { spots, count, back, away, taken, random, items: [], due: [], made: 0 }); this.reset(); }

  /** All of them out again, in new places. */
  reset() { for (const i of this.items) this.taken.delete(i.spot); this.items = []; this.due = []; while (this.items.length < this.count && this.lay(null)); }

  /** Put one somewhere, spread out from the others. */
  lay(pos) {
    let best = null, most = -1; for (let i = 0; i < 14; i++) { const s = this.spots[Math.floor(this.random() * this.spots.length)]; if (!s || this.taken.has(s) || (pos && Math.hypot(s.x - pos.x, s.z - pos.z) < this.away)) continue; const room = Math.min(120, ...this.items.map((o) => Math.hypot(o.x - s.x, o.z - s.z))); if (room > most) { best = s; most = room; } }
    if (!best) return null; const item = { id: ++this.made, spot: best, x: best.x, y: best.y, z: best.z, seed: this.random() * 100 }; this.taken.add(best); this.items.push(item); return item;
  }

  /** The nearest one within `r` metres of a place, on about the same level. */
  near(pos, r) { let best = null, d = r; for (const i of this.items) { const q = Math.hypot(i.x - pos.x, i.z - pos.z); if (q < d && Math.abs(i.y - pos.y) < 1.5) { best = i; d = q; } } return best; }

  /** Move any that lie within `r` metres of a place, such as where the player is about to stand. */
  clear(pos, r) { for (const i of this.items.filter((o) => Math.hypot(o.x - pos.x, o.z - pos.z) < r)) { this.items.splice(this.items.indexOf(i), 1); this.taken.delete(i.spot); if (!this.lay(pos)) this.due.push(0); } }

  /** Pick one up. */
  take(item) { const i = this.items.indexOf(item); if (i < 0) return false; this.items.splice(i, 1); this.taken.delete(item.spot); this.due.push(this.back); return true; }

  /** `pos`: where the player is. */
  update(dt, pos) { for (let i = this.due.length; i--;) if ((this.due[i] -= dt) <= 0 && this.lay(pos)) this.due.splice(i, 1); }
}
