/**
 * How much of Newent is in the game: the centre and the whole of the lake, as the owner
 * marked it out on the big map. The survey behind it covers the whole town, so
 * widening this rectangle (metres, x east and z south of the Market House) brings more back.
 */
export const AREA = { x0: -272, x1: 432, z0: -430, z1: 194, round: 45 };

/** Metres past the edge of the area. Negative inside it. */
export function past(x, z) {
  const { x0, x1, z0, z1, round } = AREA, u = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + round, v = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + round;
  return Math.min(Math.max(u, v), 0) + Math.hypot(Math.max(u, 0), Math.max(v, 0)) - round;
}

/** The way back in from the nearest edge, as a unit vector. */
export function inward(x, z) { const e = 0.05, a = past(x + e, z) - past(x - e, z), b = past(x, z + e) - past(x, z - e), l = Math.hypot(a, b) || 1; return [-a / l, -b / l]; }

const SEEN = 30; // metres past the edge still worked out, so that streets and ground run cleanly up to the glass

/** The parts of the survey that can be seen from inside the area. */
export function trim(data) {
  const near = (x, z) => past(x, z) < SEEN;
  /** A line, cut into the stretches that matter. */
  const cut = (pts) => { const out = []; let run = null; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20)); if (Array.from({ length: n + 1 }, (_, k) => near(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n)).some(Boolean)) { if (!run) out.push((run = [a])); run.push(b); } else run = null; } return out; };
  const touches = ({ pts }) => { const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); return Math.min(...xs) < AREA.x1 + SEEN && Math.max(...xs) > AREA.x0 - SEEN && Math.min(...zs) < AREA.z1 + SEEN && Math.max(...zs) > AREA.z0 - SEEN; };
  return { ...data, roads: data.roads.flatMap((r) => cut(r.pts).map((pts) => ({ ...r, pts }))), paths: data.paths.flatMap(cut), streams: data.streams.flatMap(cut), lakes: data.lakes.filter(touches), areas: data.areas.filter(touches), buildings: data.buildings.filter((b) => near(b[0], b[1])) };
}
