/**
 * Collision world: rotated boxes, walkable platforms and ramps.
 * Kept free of rendering code so it can drive the player, creatures, and
 * "can it see me?" checks alike.
 */
import { past, inward } from './area.js';

const CELL = 8, EMPTY = { boxes: [], floors: [] };

const within = (b, x, z, pad) => { const rx = x - b.x, rz = z - b.z; return Math.abs(rx * b.dx + rz * b.dz) < b.hx + pad && Math.abs(-rx * b.dz + rz * b.dx) < b.hz + pad; };

const GLASS = 0.12; // how thick the glass round the town is, on this side of its middle

export class Physics {
  constructor(terrain) {
    this.terrain = terrain;
    this.boxes = [];
    this.floors = [];
    this.rooms = []; // insides of buildings you can enter
    this.cells = new Map(); // boxes and floors by 8 m square, so a whole town of walls stays cheap
  }

  file(kind, o) {
    const r = Math.hypot(o.hx, o.hz) + 1;
    for (let i = Math.floor((o.x - r) / CELL); i <= Math.floor((o.x + r) / CELL); i++) for (let j = Math.floor((o.z - r) / CELL); j <= Math.floor((o.z + r) / CELL); j++) {
      const cx = (i + 0.5) * CELL - o.x, cz = (j + 0.5) * CELL - o.z, m = CELL / 2 * (Math.abs(o.dx) + Math.abs(o.dz)) + 1;
      if (Math.abs(cx * o.dx + cz * o.dz) > o.hx + m || Math.abs(-cx * o.dz + cz * o.dx) > o.hz + m) continue;
      const k = i * 4096 + j; let c = this.cells.get(k); if (!c) this.cells.set(k, (c = { boxes: [], floors: [] })); c[kind].push(o);
    }
  }

  /** Everything within a metre of the 8 m square round a point. */
  near(x, z) { return this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || EMPTY; }

  /** The inside of a building, as a rectangle between two heights. Nothing gets planted, parked or spawned there, unless it is `over` open ground. */
  addRoom(o) { this.rooms.push(o); }

  /** Which room a point is in, if any. */
  roomAt(x, y, z) { return this.rooms.find((b) => y > b.y0 && y < b.y1 && within(b, x, z, 0)); }

  /** Is the point inside something solid (or within `pad` metres of it)? */
  blocked(x, z, pad = 0) { return this.rooms.some((b) => !b.over && !b.pocket && within(b, x, z, pad)) || this.near(x, z).boxes.some((b) => { if (b.pocket) return false; const rx = x - b.x, rz = z - b.z; return Math.abs(rx * b.dx + rz * b.dz) < b.hx + pad && Math.abs(-rx * b.dz + rz * b.dx) < b.hz + pad; }); }

  /** Solid box. (dx,dz) is its unit x-axis; hx/hz half sizes; y0..y1 vertical span. */
  addBox({ x, z, dx = 1, dz = 0, hx, hz, y0, y1, seeThrough = false, pocket = false }) {
    const b = { pocket, x, z, dx, dz, hx, hz, y0, y1, seeThrough, r: Math.hypot(hx, hz) }; this.boxes.push(b); this.file('boxes', b); return b;
  }

  /** Take a solid box away again. */
  removeBox(b) {
    this.boxes.splice(this.boxes.indexOf(b), 1);
    const r = b.r + 1; for (let i = Math.floor((b.x - r) / CELL); i <= Math.floor((b.x + r) / CELL); i++) for (let j = Math.floor((b.z - r) / CELL); j <= Math.floor((b.z + r) / CELL); j++) { const c = this.cells.get(i * 4096 + j), k = c ? c.boxes.indexOf(b) : -1; if (k >= 0) c.boxes.splice(k, 1); }
  }

  /** Walkable rectangle whose height runs from y0 to y1 along its x-axis. */
  addFloor({ x, z, dx = 1, dz = 0, hx, hz, y0, y1 = y0, pocket = false }) {
    const f = { pocket, x, z, dx, dz, hx, hz, y0, y1 }; this.floors.push(f); this.file('floors', f);
  }

  /** Highest surface you could stand on at (x,z) without climbing more than `step`. */
  ground(x, z, y = Infinity, step = 0.45) {
    let best = this.terrain.height(x, z);
    for (const f of this.near(x, z).floors) {
      if (f.pocket && y === Infinity) continue; // rooms that stand apart from the town
      const rx = x - f.x, rz = z - f.z;
      const u = rx * f.dx + rz * f.dz, v = -rx * f.dz + rz * f.dx;
      if (Math.abs(u) > f.hx || Math.abs(v) > f.hz) continue;
      const h = f.y0 + (f.y1 - f.y0) * (u / f.hx + 1) / 2;
      if (h <= y + step && h > best) best = h;
    }
    return best;
  }

  /** Push an upright cylinder out of every box it overlaps. Mutates and returns p. */
  resolve(p, radius = 0.3, height = 1.75, step = 0.35) {
    for (let pass = 0; pass < 3; pass++) {
      let hit = false;
      for (const b of this.near(p.x, p.z).boxes) {
        if (p.y + height < b.y0 || p.y + step > b.y1) continue;
        const rx = p.x - b.x, rz = p.z - b.z;
        if (rx * rx + rz * rz > (b.r + radius) ** 2) continue;
        const u = rx * b.dx + rz * b.dz, v = -rx * b.dz + rz * b.dx;
        const cu = Math.min(b.hx, Math.max(-b.hx, u)), cv = Math.min(b.hz, Math.max(-b.hz, v));
        let nu = u - cu, nv = v - cv;
        const d = Math.hypot(nu, nv);
        if (d >= radius) continue;
        let push;
        if (d > 1e-6) { push = (radius - d) / d; nu *= push; nv *= push; }
        else if (b.hx - Math.abs(u) < b.hz - Math.abs(v)) { nu = Math.sign(u || 1) * (b.hx - Math.abs(u) + radius); nv = 0; }
        else { nu = 0; nv = Math.sign(v || 1) * (b.hz - Math.abs(v) + radius); }
        p.x += nu * b.dx - nv * b.dz;
        p.z += nu * b.dz + nv * b.dx;
        hit = true;
      }
      const over = past(p.x, p.z) + radius + GLASS; if (over > 0) { const n = inward(p.x, p.z); p.x += n[0] * over; p.z += n[1] * over; hit = true; } // the glass
      if (!hit) break;
    }
    return p;
  }

  /** True when nothing solid stands between two points ({x,y,z}). */
  lineOfSight(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const seen = new Set(), far = Math.hypot(dx, dz), hops = Math.max(1, Math.ceil(far / (CELL / 4)));
    for (let i = 0; i <= hops; i++) for (const o of this.near(a.x + (dx * i) / hops, a.z + (dz * i) / hops).boxes) seen.add(o);
    for (const o of seen) {
      if (o.seeThrough) continue;
      const rx = a.x - o.x, rz = a.z - o.z;
      let t0 = 0, t1 = 1;
      const slab = (s, d, lo, hi) => {
        if (Math.abs(d) < 1e-9) return s >= lo && s <= hi;
        let p = (lo - s) / d, q = (hi - s) / d;
        if (p > q) [p, q] = [q, p];
        t0 = Math.max(t0, p); t1 = Math.min(t1, q);
        return t0 <= t1;
      };
      if (slab(rx * o.dx + rz * o.dz, dx * o.dx + dz * o.dz, -o.hx, o.hx)
        && slab(-rx * o.dz + rz * o.dx, -dx * o.dz + dz * o.dx, -o.hz, o.hz)
        && slab(a.y, dy, o.y0, o.y1)) return false;
    }
    const n = Math.ceil(Math.hypot(dx, dz) / 2);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (this.terrain.bare(a.x + dx * t, a.z + dz * t) > a.y + dy * t) return false;
    }
    return true;
  }
}
