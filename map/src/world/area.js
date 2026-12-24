/**
 * How much of Newent is in the game: the centre, the forest, the whole of the lake and the places round
 * it. The survey behind it covers the whole town, so moving these corners out (metres, x east and z south
 * of the Market House, clockwise seen from above) brings more back. The corners are rounded off.
 */
const CORNERS = [[-92, -350], [55, -362], [185, -392], [300, -412], [402, -402], [422, -300], [446, -285], [440, -190], [365, -112], [285, -56], [200, -40], [122, 8], [60, 46], [-22, 50], [-60, 114], [-166, 114], [-168, 0], [-182, -70], [-182, -190], [-120, -250]];

/** The outline itself: each corner cut twice, so that no part of the glass has a sharp edge. */
export const OUTLINE = [0, 1, 2].reduce((pts) => pts.flatMap(([x, z], i) => { const [u, v] = pts[(i + 1) % pts.length]; return [[x * 0.75 + u * 0.25, z * 0.75 + v * 0.25], [x * 0.25 + u * 0.75, z * 0.25 + v * 0.75]]; }), CORNERS);

const span = (k, f) => f(...OUTLINE.map((p) => p[k]));
/** The rectangle round it, and its middle. */
export const AREA = { x0: span(0, Math.min), x1: span(0, Math.max), z0: span(1, Math.min), z1: span(1, Math.max) };
export const MIDDLE = [(AREA.x0 + AREA.x1) / 2, (AREA.z0 + AREA.z1) / 2];

/** The nearest place on the outline: how far, and whether (x, z) is inside. */
function nearest(x, z) {
  let best = Infinity, u = 0, v = 0, inside = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [ax, az] = OUTLINE[j], [bx, bz] = OUTLINE[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), px = ax + dx * t, pz = az + dz * t, d = (x - px) ** 2 + (z - pz) ** 2;
    if (d < best) { best = d; u = px; v = pz; } if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return { d: Math.sqrt(best), u, v, inside };
}

/** Metres past the edge of the area. Negative inside it. */
export function past(x, z) { const n = nearest(x, z); return n.inside ? -n.d : n.d; }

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
