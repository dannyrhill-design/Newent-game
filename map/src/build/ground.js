import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { KERB_HEIGHT } from '../world/terrain.js';
import { CHURCHYARD } from '../world/layout.js';
import { XS, ZS, GATE, toWorld } from '../world/shambles.js';

/** The natural stone of the square. */
export const SETTS = [[-14.6, -8.5], [-6, -9.5], [2.2, -7], [6.8, 1.5], [9.5, 6], [6.6, 17.6], [-11.1, 8], [-15.8, 7.5]];

const MASK = 2048;
export const MASK_SPAN = 560;

/** Painted map of what the ground is made of: R tarmac, G stone setts, B paving slabs, none = earth and leaf litter. */
export function groundMask(terrain, town) {
  const c = document.createElement('canvas'); c.width = c.height = MASK;
  const g = c.getContext('2d'), k = MASK / MASK_SPAN;
  /** Redraw for the stretch of town around (x, z). */
  return { canvas: c, draw: (x, z) => paint(g, k, x, z, terrain, town) };
}

function paint(g, k, x0, z0, terrain, town) {
  const S = MASK_SPAN / 2 + 8, near = (pts, pad = 0) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const [x, z] of pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return b > x0 - S - pad && a < x0 + S + pad && d > z0 - S - pad && c < z0 + S + pad; };
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, MASK, MASK);
  g.setTransform(k, 0, 0, k, MASK / 2 - x0 * k, MASK / 2 - z0 * k);
  g.lineCap = g.lineJoin = 'round';
  const line = (r, w, col) => { if (!near(r.pts, w)) return; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); r.pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); };
  for (const a of terrain.data.areas) if (a.cls === 'industrial' && near(a.pts)) { g.fillStyle = '#c00'; g.beginPath(); a.pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.fill(); }
  g.lineCap = 'butt'; for (const [ax, az, bx, bz, w] of town.drives) line({ pts: [[ax, az], [bx, bz]] }, w, w > 2 ? '#900' : '#00c'); g.lineCap = 'round';
  for (const r of terrain.roads) if (r.kerbed) line(r, (r.hw + 1.9 + (Math.hypot(r.pts[0][0], r.pts[0][1]) < 420 ? 1.3 : 0)) * 2, '#00f');
  for (const pts of terrain.data.paths) line({ pts }, 1.7, '#a00');
  for (const pts of town.trails) line({ pts }, 2.2, '#880'); // half and half reads as pale gravel
  for (const pts of CHURCHYARD.paths) line({ pts }, 2.1, '#00f');
  // natural stone on the south and west of the square, running under the building
  g.fillStyle = '#0f0'; g.beginPath();
  SETTS.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
  g.closePath(); g.fill();
  for (const [a, c, d, e] of [[XS[0] - 0.4, XS[11] + 0.4, ZS[9] - 0.8, ZS[0] + 0.3], [GATE.x0, GATE.x1, GATE.z0, GATE.z1]]) { g.beginPath(); [[a, d], [c, d], [c, e], [a, e]].forEach(([x, z], i) => { const p = toWorld(x, z); i ? g.lineTo(...p) : g.moveTo(...p); }); g.closePath(); g.fill(); } // cobbles through the Shambles
  for (const r of terrain.roads) line(r, r.hw * 2, r.name === 'Market Square' ? '#0f0' : '#f00');
}

/**
 * One square of ground from (x0, z0), worked out a few rows at a time. Road and
 * pavement are separate sheets, each trimmed exactly at the kerb line (`keep`
 * crosses zero there), so the step stays clean whatever the grid.
 */
export function* groundTile(terrain, material, x0, z0, size, step) {
  const n1 = Math.round(size / step), n = (n1 + 1) ** 2, edge = new Float32Array(n), pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), keep = new Float32Array(n * 2), idx = [], cut = []; // whole triangles, and those the kerb runs through
  const m = n1 + 3, flat = new Float32Array(m * m); // bare heights, one step wider all round so neighbouring tiles light alike
  for (let j = 0, v = 0; j < m; j++) { for (let i = 0; i < m; i++, v++) flat[v] = terrain.bare(x0 + (i - 1) * step, z0 + (j - 1) * step); if (j % 8 === 7) yield; }
  for (let j = 0, v = 0; j <= n1; j++) {
    for (let i = 0; i <= n1; i++, v++) {
      const x = x0 + i * step, z = z0 + j * step, e = (edge[v] = terrain.roadEdge(x, z)), o = (j + 1) * m + i + 1, y = flat[o];
      const nx = (flat[o - 1] - flat[o + 1]) / (2 * step), nz = (flat[o - m] - flat[o + m]) / (2 * step), l = 1 / Math.hypot(nx, 1, nz);
      pos.set([x, y + Math.min(Math.max(-e, 0), 2.5) * 0.018, z], v * 3); pos.set([x, y + KERB_HEIGHT, z], (n + v) * 3);
      nor.set([nx * l, l, nz * l], v * 3); nor.set([nx * l, l, nz * l], (n + v) * 3); keep[v] = -e; keep[n + v] = e;
    }
    if (j % 12 === 11) yield;
  }
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    const a = j * (n1 + 1) + i, q = [a, a + n1 + 1, a + 1, a + 1, a + n1 + 1, a + n1 + 2], es = [edge[a], edge[a + 1], edge[a + n1 + 1], edge[a + n1 + 2]];
    const least = Math.min(...es), most = Math.max(...es);
    if (least < 0) (most > 0 ? cut : idx).push(...q);
    if (most > 0) (least < 0 ? cut : idx).push(...q.map((k) => k + n));
  }
  return sheet(pos, nor, keep, idx, material, cut);
}

/** Rough ground for the distance, tucked just under the fine squares. */
export function* coarseTile(terrain, material, x0, z0, size, step) {
  const n1 = Math.round(size / step), n = (n1 + 1) ** 2, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), keep = new Float32Array(n).fill(1), idx = [];
  for (let j = 0, v = 0; j <= n1; j++) for (let i = 0; i <= n1; i++, v++) {
    const x = x0 + i * step, z = z0 + j * step, y = (a, b) => terrain.bank(x + a, z + b), nx = (y(-2, 0) - y(2, 0)) / 4, nz = (y(0, -2) - y(0, 2)) / 4, l = 1 / Math.hypot(nx, 1, nz);
    pos.set([x, Math.min(y(0, 0), y(step, 0), y(0, step), y(-step, 0), y(0, -step)) - 0.12 - (terrain.streamLines.distance(x, z) < 4 ? 1.2 : 0), z], v * 3); nor.set([nx * l, l, nz * l], v * 3);
    if (i < n1 && j < n1) idx.push(v, v + n1 + 1, v + 1, v + 1, v + n1 + 1, v + n1 + 2);
  }
  yield; return sheet(pos, nor, keep, idx, material);
}

function sheet(pos, nor, keep, idx, material, cut = []) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('keep', new THREE.BufferAttribute(keep, 1)); g.setIndex(idx);
  if (cut.length) { g.setIndex([...idx, ...cut]); g.addGroup(0, idx.length, 0); g.addGroup(idx.length, cut.length, 1); }
  const m = new THREE.Mesh(g, cut.length ? [material, material.userData.cut] : material); m.receiveShadow = true; m.name = 'ground'; m.userData.own = true; return m;
}

/** Kerb stones and drains along the roads inside one square. */
export function kerbs(b, terrain, x0, z0, size) {
  const r = rng((x0 * 31 + z0 * 17 + 99) >>> 0), seen = new Set(), old = Math.hypot(x0 + size / 2, z0 + size / 2) < 420, step = old ? 0.9 : 1.8;
  for (let i = 8; i < size; i += 16) for (let j = 8; j < size; j += 16) for (const q of terrain.roadLines.nearby(x0 + i, z0 + j)) seen.add(q);
  for (const { ax, az, bx, bz, hw, kerbed, line } of seen) if (kerbed && line.name !== 'Market Square') for (const s of [-1, 1]) {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let t = step / 2 - 0.05; t < len; t += step) {
      const x = ax + dx * t - dz * s * (hw + 0.02), z = az + dz * t + dx * s * (hw + 0.02);
      if (x < x0 || z < z0 || x >= x0 + size || z >= z0 + size || terrain.roadEdge(x, z) < -0.12) continue;
      const g = r.range(0.7, 1), y = (k) => terrain.height(x + dx * k - dz * s * 0.3, z + dz * k + dx * s * 0.3), h = step / 2, y0 = y(-h), y1 = y(h);
      b.box('concrete', x, (y0 + y1) / 2 - 0.085, z, step - 0.01, 0.2, 0.17, [r.range(-0.02, 0.02), -Math.atan2(dz, dx) + (old ? r.range(-0.015, 0.015) : 0), Math.atan2(y1 - y0, step)], [g, g, g * 0.97]);
      if (r.chance(0.02)) b.box('iron', x + dz * s * 0.32, terrain.height(x + dz * s * 0.32, z - dx * s * 0.32) + 0.002, z - dx * s * 0.32, 0.45, 0.02, 0.4, [0, -Math.atan2(dz, dx), 0]);
    }
  }
}

const LINED = /^(High Street|Broad Street|Church Street|Culver Street|Bury Bar Lane|Watery Lane)$/;

/** Worn paint and iron in the road: broken white centre lines, double yellows in the old streets, manhole covers, patched trenches. */
export function markings(b, terrain, x0, z0, size) {
  const r = rng((x0 * 53 + z0 * 29 + 7) >>> 0), seen = new Set(), white = [1.02, 1.16, 2.0], yellow = [0.95, 0.85, 0.5];
  for (let i = 8; i < size; i += 16) for (let j = 8; j < size; j += 16) for (const q of terrain.roadLines.nearby(x0 + i, z0 + j)) seen.add(q);
  for (const { ax, az, bx, bz, hw, kerbed, line } of seen) {
    if (!kerbed || line.name === 'Market Square') continue; const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, P = (t, v, up) => { const x = ax + dx * t - dz * v, z = az + dz * t + dx * v; return [x, terrain.height(x, z) + up, z]; };
    const strip = (t, l, v, w, c) => { const [x, , z] = P(t + l / 2, v, 0); if (x < x0 || z < z0 || x >= x0 + size || z >= z0 + size) return; const g = r.range(0.35, 0.8); b.quad('lines', P(t, v + w / 2, 0.012), P(t + l, v + w / 2, 0.012), P(t + l, v - w / 2, 0.012), P(t, v - w / 2, 0.012), undefined, c.map((q) => q * g)); };
    // nothing is painted where another road runs in
    const alone = (t, v) => { const [x, , z] = P(t, v, 0); return ![...seen].some((q) => q.line !== line && q.kerbed && near(q, x, z) < q.hw + 0.6); };
    if (hw > 2.3) for (let t = 0.4; t + 0.7 < len; t += 0.7) if ((t + ax * dx + az * dz + 1e4) % 5 < 2 && alone(t, 0) && !r.chance(0.16)) strip(t, 0.7, 0, 0.1, white);
    if (LINED.test(line.name || '')) for (const s of [-1, 1]) for (let t = 0; t + 1.2 < len; t += 1.2) if (alone(t, s * hw) && terrain.roadEdge(...P(t + 0.6, s * (hw - 0.3), 0).filter((_, i) => i !== 1)) < -0.15) for (const o of [0.24, 0.42]) if (!r.chance(0.13)) strip(t, 1.2, s * (hw - o), 0.07, yellow);
    for (let t = r.range(2, 12); t < len; t += r.range(9, 26)) {
      const v = r.range(-0.6, 0.6) * hw, [x, y, z] = P(t, v, 0); if (x < x0 || z < z0 || x >= x0 + size || z >= z0 + size) continue;
      if (r.chance(0.6)) { b.tube('iron', x, y - 0.03, z, 0.34, 0.34, 0.045, 18, [1.5, 1.45, 1.4]); for (let k = -2; k <= 2; k++) b.box('metal', x + k * 0.1, y + 0.018, z, 0.05, 0.01, 0.5 - Math.abs(k) * 0.1, null, [0.5, 0.48, 0.45]); } else { b.box('concrete', x, y + 0.004, z, 0.62, 0.03, 0.48, [0, -Math.atan2(dz, dx), 0], [0.6, 0.6, 0.6]); b.box('iron', x, y + 0.012, z, 0.5, 0.03, 0.36, [0, -Math.atan2(dz, dx), 0], [1.4, 1.35, 1.3]); }
    }
  }
}
const near = (q, x, z) => { const l = (q.bx - q.ax) ** 2 + (q.bz - q.az) ** 2, t = Math.max(0, Math.min(1, ((x - q.ax) * (q.bx - q.ax) + (z - q.az) * (q.bz - q.az)) / l)); return Math.hypot(q.ax + (q.bx - q.ax) * t - x, q.az + (q.bz - q.az) * t - z); };

/** Still black water: the lake and ponds as flat sheets, the brooks as ribbons in their channels. */
export function water(terrain, material, add) { // the big lake has its own: see fx/water.js
  const mesh = (pos, idx, x, z, r) => { const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / 5, pos[i + 2] / 5); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(pos.map(() => 1), 3)); g.setIndex(idx); const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.castShadow = false; m.name = 'water'; add(m, x, z, r); };
  for (const l of terrain.data.lakes) {
    if (l.pts === terrain.lake?.pts) continue; const pts = l.pts.map(([x, z]) => new THREE.Vector2(x, z)), c = new THREE.Box2().setFromPoints(pts), m = c.getCenter(new THREE.Vector2()), pos = pts.flatMap((p) => [p.x, l.y, p.y]);
    mesh(pos, THREE.ShapeUtils.triangulateShape(pts, []).flatMap(([a, b, d]) => { const s = (pts[b].x - pts[a].x) * (pts[d].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[d].x - pts[a].x); return s < 0 ? [a, b, d] : [a, d, b]; }), m.x, m.y, c.getSize(new THREE.Vector2()).length() / 2);
  }
  for (const line of terrain.data.streams) for (let k = 0; k < line.length - 1; k += 12) {
    const part = line.slice(k, k + 13), pos = [], idx = []; let mx = 0, mz = 0;
    const fine = []; for (let i = 1; i < part.length; i++) { const [ax, az] = part[i - 1], [bx, bz] = part[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 3); for (let j = 0; j < n; j++) fine.push([ax + ((bx - ax) * j) / n, az + ((bz - az) * j) / n]); } fine.push(part[part.length - 1]);
    fine.forEach(([x, z], i) => { const [px, pz] = fine[Math.max(0, i - 1)], [qx, qz] = fine[Math.min(fine.length - 1, i + 1)], l = Math.hypot(qx - px, qz - pz) || 1, nx = -(qz - pz) / l, nz = (qx - px) / l, y = terrain.bank(x, z) - 0.72; pos.push(x + nx * 1.6, y, z + nz * 1.6, x - nx * 1.6, y, z - nz * 1.6); mx += x; mz += z; if (i) { const o = i * 2; idx.push(o - 2, o - 1, o, o, o - 1, o + 1); } });
    mx /= fine.length; mz /= fine.length; mesh(pos, idx, mx, mz, Math.max(...fine.map(([x, z]) => Math.hypot(x - mx, z - mz))));
  }
}
