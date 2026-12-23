/**
 * The shape of Newent Lake where it meets the land. The mapped outline is a run of
 * straight lines and the survey a smooth slope, so here the edge is made to wander,
 * with a shelf of mud under the shallows, beaches in some places and a cut bank in others.
 * No rendering code in here.
 */
import { Lines } from './terrain.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth random hills between 0 and 1, one unit apart. */
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

export const REACH = 16; // metres either side of the shore that distances are worked out for
const inPoly = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[i], [bx, bz] = pts[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };

export class Lake {
  /** `ways(x, z)`: metres to the nearest road or path, which are left as they are. `lift`: how much the finished ground is raised above the bare. */
  constructor(l, ways, lift) {
    this.pts = l.pts; this.y = l.y; this.ways = ways; this.lift = lift; this.lines = new Lines([{ pts: [...l.pts, l.pts[0]] }], REACH);
    const xs = l.pts.map((p) => p[0]), zs = l.pts.map((p) => p[1]); this.x0 = Math.min(...xs); this.x1 = Math.max(...xs); this.z0 = Math.min(...zs); this.z1 = Math.max(...zs);
  }

  near(x, z, pad = REACH) { return x > this.x0 - pad && x < this.x1 + pad && z > this.z0 - pad && z < this.z1 + pad; }

  /** Metres to the mapped shore: negative over the water. */
  signed(x, z) { if (!this.near(x, z)) return REACH; const d = this.lines.distance(x, z); return inPoly(this.pts, x, z) ? -d : d; }

  /** The same for the real water's edge, with its bays and points. */
  edge(x, z) { const d = this.signed(x, z); return Math.abs(d) > 5 ? d : d + (noise(x / 5.3, z / 5.3) - 0.5) * 1.5 + (noise(x / 1.4 + 9, z / 1.4) - 0.5) * 0.5; }

  /** Ground height `y` reshaped into bank, beach and lake bed. */
  shape(x, z, y) {
    if (!this.near(x, z, 6)) return y;
    const e = this.edge(x, z); if (e > 5.5) return y;
    const top = this.y - this.lift; let to;
    if (e < 0) to = top - 0.02 - 0.4 * smooth(0, 1.6, -e) - 1.6 * smooth(0.8, 9, -e);
    else { const cut = smooth(0.5, 0.68, noise(x / 11 + 40, z / 11)), rise = 0.06 + 0.34 * cut; to = top + rise * smooth(0, 1.7 - 1.35 * cut, e) + 0.05 * Math.min(e, 1); to += (Math.max(y, to) - to) * smooth(0.6, 5.2, e); if (y < to) to += (y - to) * smooth(3, 5.4, e); }
    const w = smooth(0.3, 2.2, this.ways(x, z)), dry = Math.max(y, top + 0.16); // a path across the edge stays above the water
    return dry + (to - dry) * w;
  }
}
