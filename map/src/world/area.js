import { CIRCLE, arrange } from './arrange.js';

/**
 * How much of Newent is in the game: everything inside a circle, the round glass of the snow globe.
 * What stands where in it is worked out in arrange.js.
 */
const { x: CX, z: CZ, r: R } = CIRCLE, SIDES = 180;

/** The circle as a run of points, for drawing. */
export const OUTLINE = Array.from({ length: SIDES }, (_, i) => { const a = (i / SIDES) * 2 * Math.PI; return [CX + R * Math.cos(a), CZ + R * Math.sin(a)]; });

/** The square round it, and its middle. */
export const AREA = { x0: CX - R, x1: CX + R, z0: CZ - R, z1: CZ + R };
export const MIDDLE = [CX, CZ];

/** Metres past the glass. Negative inside it. */
export function past(x, z) { return Math.hypot(x - CX, z - CZ) - R; }

/** The way back in from the nearest glass, as a unit vector. */
export function inward(x, z) { const l = Math.hypot(x - CX, z - CZ) || 1; return [(CX - x) / l, (CZ - z) / l]; }

const SEEN = 30; // metres past the edge still worked out, so that streets and ground run cleanly up to the glass

/** The parts of the survey that can be seen from inside the area. */
export function trim(survey) {
  const data = arrange(survey);
  const near = (x, z) => past(x, z) < SEEN;
  /** A line, cut into the stretches that matter. */
  const cut = (pts) => { const out = []; let run = null; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20)); if (Array.from({ length: n + 1 }, (_, k) => near(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n)).some(Boolean)) { if (!run) out.push((run = [a])); run.push(b); } else run = null; } return out; };
  const touches = ({ pts }) => { const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); return Math.min(...xs) < AREA.x1 + SEEN && Math.max(...xs) > AREA.x0 - SEEN && Math.min(...zs) < AREA.z1 + SEEN && Math.max(...zs) > AREA.z0 - SEEN; };
  return { ...data, roads: data.roads.flatMap((r) => cut(r.pts).map((pts) => ({ ...r, pts }))), paths: data.paths.flatMap(cut), streams: data.streams.flatMap(cut), lakes: data.lakes.filter(touches), areas: data.areas.filter(touches), buildings: data.buildings.filter((b) => near(b[0], b[1])) };
}
