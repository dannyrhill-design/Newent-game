import { rng } from './rng.js';

/**
 * The living forest: everything between St Mary's churchyard and the lake has grown over,
 * and some of the trees have faces. Where the ground is, and the paths through it, are
 * mapped; the trees and what is in them are the game's own. No drawing code in here.
 */
export const FOREST = [[-30, -176], [-14, -158], [0, -146], [30, -145], [46, -152], [58, -147], [80, -161], [117, -163], [128, -170], [133, -182], [104, -201], [74, -219], [42, -238], [0, -241], [-44, -241], [-54, -232], [-30, -212], [-16, -196]];
const X0 = Math.min(...FOREST.map((p) => p[0])), X1 = Math.max(...FOREST.map((p) => p[0])), Z0 = Math.min(...FOREST.map((p) => p[1])), Z1 = Math.max(...FOREST.map((p) => p[1]));
const inside = (x, z) => { let c = false; for (let i = 0, j = FOREST.length - 1; i < FOREST.length; j = i++) { const [ax, az] = FOREST[i], [bx, bz] = FOREST[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };
export const inForest = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 && inside(x, z);
export const FACES = 5; // how many different faces there are

const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const CYCLE = 7.5, NEAR = 5, FAR = 17;
/** How far a waking tree's mouth is open (0 to 1), `d` metres from whoever is looking. The same sum is done in `build/forest.js` for the picture. */
export function gape(t, phase, d) { const p = (t / CYCLE + phase) % 1, k = 1 - step(NEAR, FAR, d); return step(0, 0.1, p) * (1 - step(0.34, 0.56, p)) * (0.3 + 0.7 * k); }

/**
 * Decide where the trees stand. `room(x, z, pad)`: is there space; `away(x, z)`: metres from the nearest path.
 * Those with faces stand by the paths and look at whoever comes along them.
 */
export function plantForest({ room, away, plant, dark, note, crowded, terrain, physics, ways }) {
  const r = rng(6660), faces = [], apart = (x, z, d) => faces.every((f) => Math.hypot(f.x - x, f.z - z) > d);
  const put = (x, z, yaw) => {
    const s = r.range(0.88, 1.3), awake = r.chance(0.55), y = terrain.height(x, z);
    faces.push({ x, z, y, yaw, s, face: r.int(0, FACES - 1), awake, phase: r(), ajar: awake ? 0 : r.chance(0.6) ? r.range(0.3, 1) : 0 }); note(x, z);
    physics.addBox({ x, z, hx: 0.6 * s, hz: 0.6 * s, y0: y - 1, y1: y + 5 });
  };
  // along the paths first, one side and then the other
  for (const pts of ways) { let run = 3; for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let t = 0; t < len; t += 1) {
      if ((run += 1) < 4.6) continue; const x0 = ax + dx * t, z0 = az + dz * t; if (!inForest(x0, z0)) continue;
      for (const side of r.chance(0.5) ? [1, -1] : [-1, 1]) { const o = r.range(2.3, 4.2), x = x0 - dz * o * side, z = z0 + dx * o * side; if (!inForest(x, z) || !apart(x, z, 5.4) || away(x, z) < 1.9 || crowded(x, z, 1.6) || !room(x, z, 1)) continue; put(x, z, Math.atan2(x0 + dx * r.range(-2, 2) - x, z0 + dz * r.range(-2, 2) - z)); run = 0; break; }
    }
  } }
  // more of them back among the trees, looking any way
  for (let n = 0; n < 700; n++) { const x = r.range(X0, X1), z = r.range(Z0, Z1); if (inForest(x, z) && apart(x, z, 9) && away(x, z) > 4 && !crowded(x, z, 2) && room(x, z, 1)) put(x, z, r.range(0, 6.283)); }
  // and the ordinary trees between, close enough to shut out the sky
  for (let gx = X0; gx < X1; gx += 2.9) for (let gz = Z0; gz < Z1; gz += 2.9) {
    const x = gx + r.range(-1.3, 1.3), z = gz + r.range(-1.3, 1.3), a = r(), k = r(); if (a > 0.93 || !inForest(x, z) || away(x, z) < 1.2 || crowded(x, z, 2.1) || !room(x, z, 0.8)) continue;
    note(x, z); k < 0.09 ? dark([x, z, r.range(5, 11), r.range(2.6, 4)]) : plant(x, z, r.range(0.85, 1.7));
  }
  return faces;
}
