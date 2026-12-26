import { HUB, into } from './layout.js';
import { SILL } from './rooms/tunnel.js';

/**
 * What you stand on and what stops you, in metres of the catacombs: the same questions player.js and guide.js ask of the
 * town's physics. Every place that is up hands over its own list; only the lists of those near by are looked at. No
 * drawing code in here.
 */
const BODY = 0.3, STEP = 0.55, TALL = 1.7;
/** Is a point inside a room, or inside the thickness of its walls by `by`? */
export function inside(at, x, z, by = 0) { if (at.round) return Math.hypot(x - at.x, z - at.z) <= HUB.r + by; const p = into(at, x, z); return Math.abs(p.x) <= at.w / 2 + by && Math.abs(p.z) <= at.d / 2 + by; }

/** A place's own lists, turned into the catacombs' metres. Rooms are given their four walls, open at the doorways. */
export function solidsOf(place) {
  const { at, kit } = place, turn = at.tunnel || at.round ? 0 : at.turn, ct = Math.cos(turn), st = Math.sin(turn);
  const move = (o) => { const p = place.toWorld(o.x, 0, o.z); return { ...o, of: o, x: p.x, z: p.z, ...(o.c === undefined ? {} : { c: o.c * ct - o.s * st, s: o.s * ct + o.c * st }) }; }, walls = [];
  if (!at.tunnel && !at.round) for (const [side, long, off] of [['n', at.w, -at.d / 2], ['s', at.w, at.d / 2], ['w', at.d, -at.w / 2], ['e', at.d, at.w / 2]]) {
    const ns = side === 'n' || side === 's', T = 0.6, put = (a, b) => { if (b - a < 0.02) return; const u = (a + b) / 2, v = off + Math.sign(off) * T / 2; walls.push({ x: ns ? u : v, z: ns ? v : u, c: 1, s: 0, hx: ns ? (b - a) / 2 : T / 2, hz: ns ? T / 2 : (b - a) / 2, y0: -3, y1: 20 }); }; let from = -long / 2 - T;
    for (const d of at.doors.filter((q) => q.side === side).sort((p, q) => p.at - q.at)) { put(from, d.at - 1); from = d.at + 1; } put(from, long / 2 + T);
  }
  return { solids: [...kit.solids, ...walls].map(move), floors: kit.floors.map(move), pits: kit.pits.map(move) };
}

export class Solid {
  constructor() { this.places = new Map(); this.shut = []; }
  add(place) { this.places.set(place.id, { at: place.at, ...solidsOf(place) }); }
  remove(id) { this.places.delete(id); }
  /** Takes one thing away, by the id the room gave it. */
  free(place, id) { const p = this.places.get(place); if (p) p.solids = p.solids.filter((s) => s.id !== id); }
  *near(x, z) { for (const p of this.places.values()) if (p.at.tunnel || inside(p.at, x, z, SILL + 0.6)) yield p; }

  ground(x, z, y = Infinity) {
    let g = 0; const on = (o, by = 0) => { const dx = x - o.x, dz = z - o.z; if (o.r) return Math.hypot(dx, dz) < o.r + by; return Math.abs(dx * o.c - dz * o.s) < o.hx + by && Math.abs(dx * o.s + dz * o.c) < o.hz + by; };
    for (const p of this.near(x, z)) { for (const o of p.pits) if (on(o)) g = Math.min(g, o.y); for (const o of p.floors) if (o.y0 > g && o.y0 <= y + STEP && on(o)) g = o.y0; } return g;
  }

  resolve(p) {
    const lists = [...this.near(p.x, p.z)].map((q) => q.solids); if (this.shut.length) lists.push(this.shut);
    for (let pass = 0; pass < 3; pass++) { let moved = false;
      for (const list of lists) for (const o of list) {
        if (o.y0 > p.y + TALL || o.y1 < p.y + 0.3) continue; const dx = p.x - o.x, dz = p.z - o.z;
        if (o.r) { const d = Math.hypot(dx, dz), q = o.r + BODY; if (d >= q) continue; const k = d > 1e-5 ? q / d : 0; p.x = k ? o.x + dx * k : o.x + q; p.z = o.z + dz * k; moved = true; continue; }
        const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, au = Math.abs(u) - o.hx, av = Math.abs(v) - o.hz; if (au >= BODY || av >= BODY) continue; let nu = u, nv = v;
        if (au > 0 && av > 0) { const d = Math.hypot(au, av); if (d >= BODY) continue; nu = Math.sign(u) * (o.hx + (au / d) * BODY); nv = Math.sign(v) * (o.hz + (av / d) * BODY); } else if (au > av) nu = (Math.sign(u) || 1) * (o.hx + BODY); else nv = (Math.sign(v) || 1) * (o.hz + BODY);
        p.x = o.x + nu * o.c + nv * o.s; p.z = o.z - nu * o.s + nv * o.c; moved = true;
      }
      if (!moved) return;
    }
  }
}
