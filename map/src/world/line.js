import { CIRCLE } from './arrange.js';

/**
 * The railway: one track, right round the town a few metres inside the glass, with no end to it. It is laid out in metres of its
 * own: z along the track the way the train goes, which is clockwise on the map, and x to its left, towards the glass. z is 0 due
 * south of the middle and comes back to 0 after `long`. It goes into a tunnel beyond the birds of prey centre, swings in under the
 * Onion Fayre, and comes out in the low ground to the east. The only station is at Culver Street.
 * `put`, `take` and `turn` go between these metres and the town's. No drawing code in here.
 */
const { x: CX, z: CZ, r: GLASS } = CIRCLE, R = GLASS - 10, FULL = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (z) => ((z % LONG) + LONG) % LONG, LONG = FULL * R;

/** How far in from its circle the line has swung: only underground, to pass beneath the fayre. */
const swing = (z) => 23 * smooth(655, 780, z) * (1 - smooth(845, 965, z));
const put = (x, z) => { const s = wrap(z), a = -s / R, r = R - swing(s) + x; return [CX + r * Math.sin(a), CZ + r * Math.cos(a)]; };
const way = (z) => { const [ax, az] = put(0, z - 0.5), [bx, bz] = put(0, z + 0.5), l = Math.hypot(bx - ax, bz - az); return [(bx - ax) / l, (bz - az) / l]; };

export const LINE = {
  long: LONG, tunnel: [592, 940], crossing: 155, put, way, wrap,
  /** The platform: its middle and depth across, both ends, how far its floor is over the rails' foot. On the town's side of the track. */
  platform: { x: -4.35, z0: 96, z1: 142, h: 0.95, deep: 5.5 },
  take(X, Z) { const z = wrap(-Math.atan2(X - CX, Z - CZ) * R); return [Math.hypot(X - CX, Z - CZ) - R + swing(z), z]; },
  /** A direction in the railway's metres, at `z`, as one in the town's. */
  turn(dx, dz, z) { const [tx, tz] = way(z); return [tz * dx + tx * dz, -tx * dx + tz * dz]; },
  /** Metres from `a` on to `b`, the way the train goes. */
  ahead: (a, b) => wrap(b - a),
};
/** Is it in the tunnel there? */
export const under = (z, pad = 0) => { const s = wrap(z); return s > LINE.tunnel[0] + pad && s < LINE.tunnel[1] - pad; };

/** Heights of the rails: degrees round from due south, against the clock, and metres. They follow the ground where it is gentle enough for a train. */
const HEIGHTS = [[0, 6.9], [-9, 5], [-17, 3.2], [-22, 2.2], [-34, 2.2], [-38, 1.4], [-44, 0.4], [-54, -1.1], [-62, -1.9], [-70, -1.5], [-78, -0.6], [-90, 0.5], [-102, 0.8], [-114, 1.2], [-119, 0.9], [-140, -2.8], [-150, -3.9], [-165, -5.1], [-180, -5.9], [-195, -6.8], [-219, -7.2], [-229, -6.3], [-240, -5], [-252, -4.2], [-258, -3.1], [-264, -1.8], [-270, -0.4], [-276, 1.1], [-282, 2.6], [-288, 4.2], [-294, 5.8], [-300, 7.2], [-306, 8.6], [-312, 9.8], [-324, 11.2], [-334, 11.4], [-343, 10.4], [-351, 8.8], [-360, 6.9]];
const STEP = 2, N = Math.round(LONG / STEP), rough = Array.from({ length: N }, (_, i) => { const d = (-i / N) * 360; let k = 1; while (HEIGHTS[k][0] > d) k++; const [a, y0] = HEIGHTS[k - 1], [b, y1] = HEIGHTS[k]; return y0 + ((y1 - y0) * (d - a)) / (b - a); });
const LEVEL = rough.map((_, i) => { let s = 0, w = 0; for (let k = -9; k <= 9; k++) { const g = Math.exp(-((k / 5) ** 2)); s += g * rough[(i + k + N) % N]; w += g; } return s / w; });
export const railY = (z) => { const f = (LINE.wrap(z) / LONG) * N, i = Math.floor(f) % N; return LEVEL[i] + (LEVEL[(i + 1) % N] - LEVEL[i]) * (f - Math.floor(f)); };

const BED = 0.38; // the ground lies this far below the rails
/** The ground made ready for the rails: `y` as it was, and what it is now. Banks and cuttings are as wide as they are high. */
export function graded(X, Z, y) {
  const r = Math.hypot(X - CX, Z - CZ); if (r < R - 34 || r > R + 40) return y; const [x, z] = LINE.take(X, Z); if (under(z, 1.2)) return y;
  const p = LINE.platform, yard = smooth(p.z0 - 12, p.z0 - 4, z) * (1 - smooth(p.z1 + 2, p.z1 + 10, z)), side = x < 0 ? 2.4 + 5.6 * yard : 2.4, out = Math.abs(x) - side, to = railY(z) - BED, fade = 2.5 + 1.15 * Math.abs(y - to);
  return out >= fade ? y : to + (y - to) * smooth(0, fade, out);
}
/** Whether a spot belongs to the railway: the strip the train needs, and the station. */
export function onLine(X, Z, pad = 0) { const r = Math.hypot(X - CX, Z - CZ); if (r < R - 26 || r > R + 8) return false; const [x, z] = LINE.take(X, Z), p = LINE.platform; return (Math.abs(x) < 4.2 + pad && !under(z, 6)) || (x > -10.5 - pad && x < 0 && z > p.z0 - 7 - pad && z < p.z1 + 7 + pad); }
