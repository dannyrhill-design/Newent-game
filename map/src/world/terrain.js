/**
 * Ground heights, roads, paths, water and the limits of the town. No rendering
 * code in here: game logic (movement, line of sight, AI) can use it on its own.
 */
import { Lake } from './lake.js';
import { trim, past } from './area.js';

const HALF_WIDTH = { secondary: 3.1, tertiary: 3.0, residential: 2.6, unclassified: 2.3, service: 1.8 };
const KERBED = new Set(['secondary', 'tertiary', 'residential', 'unclassified']);
export const KERB_HEIGHT = 0.11;
const CELL = 16, FAR = 20;

function segmentDistance(x, z, s) {
  const dx = s.bx - s.ax, dz = s.bz - s.az;
  const t = Math.min(1, Math.max(0, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t);
}

/** Polylines filed by 16 m squares, for quick "how far is the nearest one" answers up to `far` metres. */
export class Lines {
  constructor(lines, far) {
    this.far = far; this.cells = new Map();
    for (const l of lines) for (let i = 1; i < l.pts.length; i++) {
      const [ax, az] = l.pts[i - 1], [bx, bz] = l.pts[i], s = { ax, az, bx, bz, hw: l.hw || 0, kerbed: l.kerbed, line: l }, m = far + s.hw;
      for (let p = Math.floor((Math.min(ax, bx) - m) / CELL); p <= Math.floor((Math.max(ax, bx) + m) / CELL); p++) for (let q = Math.floor((Math.min(az, bz) - m) / CELL); q <= Math.floor((Math.max(az, bz) + m) / CELL); q++) {
        if (segmentDistance((p + 0.5) * CELL, (q + 0.5) * CELL, s) > CELL * 0.71 + m) continue;
        const k = p * 4096 + q; this.cells.has(k) ? this.cells.get(k).push(s) : this.cells.set(k, [s]);
      }
    }
  }

  nearby(x, z) { return this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || NONE; }

  /** Metres to the edge of the nearest line (negative = on it). */
  distance(x, z) { let best = this.far; for (const s of this.nearby(x, z)) { const d = segmentDistance(x, z, s) - s.hw; if (d < best) best = d; } return best; }
}
const NONE = [];

const unpack = (text, Type) => { const s = atob(text), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Type(u.buffer); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Terrain {
  constructor(survey) {
    const data = (this.data = trim(survey));
    this.half = data.size / 2;
    [this.cx, this.cz] = data.center;
    this.heights = Float32Array.from(unpack(data.heights, Int16Array), (v) => v / 100);
    this.edge = Float32Array.from({ length: data.n ** 2 }, (_, k) => Math.min(60, past(this.cx - this.half + (k % data.n) * data.step, this.cz - this.half + Math.floor(k / data.n) * data.step)));
    this.roads = data.roads
      .filter((r) => HALF_WIDTH[r.cls])
      .map((r) => ({ ...r, hw: HALF_WIDTH[r.cls], kerbed: KERBED.has(r.cls) }));
    this.roadLines = new Lines(this.roads, FAR);
    this.pathLines = new Lines(data.paths.map((pts) => ({ pts, hw: 0.8 })), 6);
    this.sunk = [];
    this.streamLines = new Lines(data.streams.map((pts) => ({ pts })), 4);
    if (data.lakes.length) this.lake = new Lake(data.lakes.reduce((a, b) => (b.pts.length > a.pts.length ? b : a)), (x, z) => Math.min(this.pathLines.distance(x, z), this.roadEdge(x, z)), KERB_HEIGHT);
  }

  /** Dig a rectangle down to at most height y, for a floor laid into a slope. */
  sink(o) { this.sunk.push(o); }

  /** Ground heights before any stream is cut into them. */
  bank(x, z) {
    let y = this.survey(x, z); if (this.lake) y = this.lake.shape(x, z, y);
    for (const b of this.sunk) { const rx = x - b.x, rz = z - b.z; if (y > b.y && Math.abs(rx * b.dx + rz * b.dz) < b.hx && Math.abs(-rx * b.dz + rz * b.dx) < b.hz) y = b.y; }
    return y;
  }

  /** Surveyed heights, smoothly interpolated. */
  survey(x, z) {
    const { n, step } = this.data, heights = this.heights;
    const fx = Math.min(Math.max((x - this.cx + this.half) / step, 1), n - 2.001);
    const fz = Math.min(Math.max((z - this.cz + this.half) / step, 1), n - 2.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const cubic = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    const row = (r) => { const o = Math.min(r, n - 1) * n; return cubic(heights[o + i - 1], heights[o + i], heights[o + i + 1], heights[o + Math.min(i + 2, n - 1)], u); };
    return cubic(row(j - 1), row(j), row(j + 1), row(j + 2), v);
  }

  /** Bare ground, with the brooks cut in. They run in pipes under roads. */
  bare(x, z) {
    const y = this.bank(x, z), d = this.streamLines.distance(x, z);
    return d > 2.4 ? y : y - 0.95 * (1 - smooth(0.5, 2.4, d)) * smooth(1, 3, this.roadEdge(x, z)) * smooth(0.2, 1.4, this.pathLines.distance(x, z));
  }

  /** Metres past the edge of the walkable town. Negative inside it. */
  beyond(x, z) {
    const { n, step } = this.data, g = this.edge, fx = (x - this.cx + this.half) / step, fz = (z - this.cz + this.half) / step;
    if (!(fx >= 0 && fz >= 0 && fx < n - 1 && fz < n - 1)) return 60;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * n + i;
    return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + n] * (1 - u) + g[o + n + 1] * u) * v;
  }

  /** Where the mist puts you back: on the nearest road a little way into town, facing inwards. `ok(x, z)` can turn a spot down. */
  wayBack(x, z, ok = () => true) {
    if (!this.returns) {
      this.returns = [];
      for (const r of this.roads) if (r.kerbed) for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
        for (let t = 0; t < len; t += 3) { const px = ax + dx * t, pz = az + dz * t; if (this.beyond(px, pz) < -14) this.returns.push([px, pz, dx, dz]); }
      }
    }
    const near = this.returns.map((p) => [Math.hypot(p[0] - x, p[1] - z), p]).sort((a, b) => a[0] - b[0]);
    const [px, pz, dx, dz] = (near.find(([, p]) => ok(p[0], p[1])) || near[0])[1], s = this.beyond(px + dx * 10, pz + dz * 10) < this.beyond(px - dx * 10, pz - dz * 10) ? 1 : -1;
    return { x: px, z: pz, yaw: Math.atan2(-dx * s, -dz * s) };
  }

  /** Distance beyond the edge of the nearest road (negative = on the road), up to FAR metres. */
  roadEdge(x, z) { return this.roadLines.distance(x, z); }

  /** Is this spot clear of every road by `road` metres and of every path by `path` metres? */
  offWays(x, z, road = 0.5, path = 0.35) { return this.roadEdge(x, z) > road && this.pathLines.distance(x, z) > path; }

  /** Walkable ground, including the raised pavement either side of a road. */
  height(x, z) {
    const e = this.roadEdge(x, z);
    const lift = Math.min(1, Math.max(0, e / 0.12 + 0.5));
    // slight camber so water collects at the kerb
    const camber = e < 0 ? Math.min(-e, 2.5) * 0.018 : 0;
    return this.bare(x, z) + lift * KERB_HEIGHT + camber;
  }
}
