import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { MARKET_HOUSE as M } from '../world/layout.js';
import { frameAt } from './batch.js';
import { roof } from './houses.js';
import { lantern } from './interiors.js';
import { furniture, picture } from './furnish.js';
import { SAVED, worn } from '../world/saved.js';

/**
 * The Market House, from its listing description, its mapped outline and openly
 * licensed photographs (see credits.html): an upper hall on heavy black posts,
 * close-studded with white infill under a tiled roof; a broad north-east gable
 * with lattice framing, finial and weathervane; an eight-sided end under its own
 * hipped roof; and wooden steps along the south-west side, climbing to a door at
 * the north-west end.
 *
 * Local frame: x runs along the building towards the apse (south-east),
 * +z faces the steps (south-west), -z faces the street.
 */
const FLOOR = 3.2, EAVE = 5.75, RISE = 3.35;
const L = M.length / 2, W = M.width / 2;
const AW = 2.62, APSE = [[L, -AW], [L + 1.85, -AW], [L + 3.35, -1.2], [L + 3.35, 1.2], [L + 1.85, AW], [L, AW]];
const STAIR = { x0: 1.4, x1: -3.1, z0: W + 0.12, z1: W + 1.22 };
const DOOR = { x0: -4.35, x1: -3.35, y0: FLOOR + 0.02, y1: FLOOR + 2.05 };

const oak = (r) => { const g = r.range(0.13, 0.23); return [g, g * 0.92, g * 0.84]; };

export function marketHouse(b, terrain, physics) {
  const r = rng(1668), base = terrain.height(M.x, M.z);
  const at = (x, z) => ({ x: M.x + x * M.dx - z * M.dz, z: M.z + x * M.dz + z * M.dx });
  const local = frameAt(M.x, base, M.z, M.dx, M.dz);
  const ground = (x, z) => { const p = at(x, z); return terrain.height(p.x, p.z) - base; };
  const solid = (x, z, hx, hz, y0, y1, o = {}) => physics.addBox({ ...at(x, z), dx: M.dx, dz: M.dz, hx, hz, y0: base + y0, y1: base + y1, ...o });
  b.frame(local);

  // --- undercroft: twelve posts on stone bases, braced to the floor beams
  const xs = [-L + 0.2, -1.6, 1.6, L - 0.2], zs = [-W + 0.2, 0, W - 0.2];
  for (const z of zs) for (const x of xs) {
    const g = ground(x, z);
    b.box('stone', x, g + 0.17, z, 0.56, 0.7, 0.56, [0, r.range(-0.05, 0.05), 0], [0.85, 0.82, 0.76], 0.86);
    b.box('darkwood', x, (g + 0.5 + FLOOR - 0.45) / 2, z, 0.31, FLOOR - 0.95 - g, 0.31, null, oak(r));
    b.box('darkwood', x, FLOOR - 0.62, z, 0.4, 0.2, 0.4, null, oak(r));
    solid(x, z, 0.2, 0.2, -0.5, FLOOR - 0.3);
    // curved braces, in three straight pieces each
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (Math.abs(x + sx) > L || Math.abs(z + sz) > W) continue;
      const pt = (t) => { const a = (t * Math.PI) / 2, k = 0.95; return [x + sx * (0.1 + k * (1 - Math.cos(a))), FLOOR - 0.5 - k * (1 - Math.sin(a)), z + sz * (0.1 + k * (1 - Math.cos(a)))]; };
      const c = oak(r);
      for (let i = 0; i < 4; i++) b.beam('darkwood', pt(i / 4), pt((i + 1.15) / 4), 0.15, 0.15, c);
    }
  }
  for (const z of zs) b.box('darkwood', 0, FLOOR - 0.38, z, L * 2 + 0.3, 0.32, 0.34, null, oak(r));
  for (const x of xs) b.box('darkwood', x, FLOOR - 0.36, 0, 0.3, 0.3, W * 2 + 0.3, null, oak(r));
  for (let x = -L + 0.45; x < L - 0.2; x += 0.44) b.box('darkwood', x, FLOOR - 0.16, 0, 0.12, 0.17, W * 2 - 0.1, null, oak(r));
  // floor, a few boards missing over the undercroft
  for (let z = -W + 0.12, i = 0; z < W - 0.02; z += 0.235, i++) {
    const g = r.range(0.55, 0.95);
    if (!SAVED && (i === 6 || i === 21)) { b.box('wood', -2.6, FLOOR - 0.035, z, 4.3, 0.045, 0.22, null, [g, g, g]); b.box('wood', 2.9, FLOOR - 0.035, z, 3.6, 0.045, 0.22, null, [g, g, g]); } else b.box('wood', 0, FLOOR - 0.035, z, L * 2 - 0.05, 0.045, 0.228, null, [g, g * 0.97, g * 0.93]);
  }

  // --- upper hall: close studding and white infill
  const lime = [0.95, 0.94, 0.9], WT = 0.16;
  const side = (o) => { // one wall drawn in its own flat frame
    b.frame(local.clone().multiply(frameAt(o.x, 0, o.z, o.dx, o.dz)));
    const { w, open = [] } = o;
    b.wall('plaster', 0, w, FLOOR - 0.1, EAVE, 0, open, lime);
    // inner face
    const inner = open.map((q) => ({ ...q, x0: w - q.x1, x1: w - q.x0 }));
    b.frame(local.clone().multiply(frameAt(o.x + o.dx * w + o.dz * WT, 0, o.z + o.dz * w - o.dx * WT, -o.dx, -o.dz)));
    b.wall('plaster', 0, w, FLOOR, EAVE + 0.15, 0, inner, [0.74, 0.71, 0.64]);
    const M2 = Math.round(w / 0.8);
    for (let i = 0; i <= M2; i++) { const x = 0.08 + ((w - 0.16) * i) / M2; if (!inner.some((q) => q.x0 < x + 0.08 && q.x1 > x - 0.08)) b.box('darkwood', x, (FLOOR + EAVE) / 2, 0.02, 0.15, EAVE - FLOOR, 0.07, null, oak(r)); }
    b.box('darkwood', w / 2, FLOOR + 0.1, 0.03, w, 0.2, 0.05, null, oak(r));
    b.frame(local.clone().multiply(frameAt(o.x, 0, o.z, o.dx, o.dz)));
    b.box('darkwood', w / 2, FLOOR - 0.03, 0.05, w + 0.24, 0.26, 0.2, null, oak(r));
    b.box('darkwood', w / 2, EAVE - 0.08, 0.04, w + 0.1, 0.2, 0.16, null, oak(r));
    const n = Math.round(w / 0.4);
    for (let i = 0; i <= n; i++) {
      const x = 0.09 + ((w - 0.18) * i) / n, main = i === 0 || i === n;
      let y = FLOOR + 0.1;
      const cut = open.filter((q) => x + 0.08 > q.x0 && x - 0.08 < q.x1), spans = [];
      for (const q of cut) { spans.push([y, q.y0]); y = q.y1; }
      spans.push([y, EAVE - 0.18]);
      for (const [a, c] of spans) if (c - a > 0.1) b.box('darkwood', x, (a + c) / 2, 0.028, main ? 0.26 : r.range(0.15, 0.19), c - a, 0.085, null, oak(r));
    }
    for (const q of open) {
      if (q.y0 > FLOOR + 0.1) b.box('darkwood', (q.x0 + q.x1) / 2, q.y0 - 0.05, 0.05, q.x1 - q.x0 + 0.2, 0.12, 0.16, null, oak(r));
      b.box('darkwood', (q.x0 + q.x1) / 2, q.y1 + 0.05, 0.05, q.x1 - q.x0 + 0.2, 0.12, 0.14, null, oak(r));
      b.reveal('darkwood', q, 0.03, WT + 0.03, [0.4, 0.37, 0.33]);
      if (q.shut) b.box('door', (q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, -0.05, q.x1 - q.x0, q.y1 - q.y0, 0.05, null, [0.3, 0.27, 0.24]);
      else if (!q.door) leaded(b, q, r);
    }
    if (o.braced) for (const s of [-1, 1]) { const x = s < 0 ? 0.2 : w - 0.2; b.beam('darkwood', [x, EAVE - 0.45, 0.045], [x - s * 1.05, FLOOR + 0.12, 0.045], 0.17, 0.08, oak(r)); }
  };
  const win = (c, w = 1.15, y = FLOOR + 0.95, h = 1.15) => ({ x0: c - w / 2, x1: c + w / 2, y0: y, y1: y + h });
  // street side (north-east), left to right as seen from the street
  side({ x: L, z: -W, dx: -1, dz: 0, w: 2 * L, braced: true, open: [win(L, 2.3, FLOOR + 0.85, 1.35)] });
  // steps side (south-west)
  side({ x: -L, z: W, dx: 1, dz: 0, w: 2 * L, open: [{ x0: L + DOOR.x0, x1: L + DOOR.x1, y0: DOOR.y0, y1: DOOR.y1, door: true }, win(L - 1.5), win(L + 1.2)] });
  // north-west end
  side({ x: -L, z: -W, dx: 0, dz: 1, w: 2 * W, braced: true, open: [win(W, 1.6)] });
  // south-east end, either side of the apse
  for (const z of [W, -AW]) side({ x: L, z, dx: 0, dz: -1, w: W - AW });
  // apse: a shut door, a narrow light on each slanting face, and one broad window at the end
  for (let i = 0; i < 5; i++) {
    const [ax, az] = APSE[5 - i], [cx, cz] = APSE[4 - i], len = Math.hypot(cx - ax, cz - az);
    const open = i === 0 ? [{ x0: 0.8, x1: 1.6, y0: FLOOR + 0.12, y1: FLOOR + 2.1, shut: true }] : i === 2 ? [win(len / 2, 1.9, FLOOR + 0.95, 1.3)] : i === 4 ? [] : [{ ...win(len / 2, 0.55, FLOOR + 0.9, 1.35), lancet: true }];
    side({ x: ax, z: az, dx: (cx - ax) / len, dz: (cz - az) / len, w: len, open });
  }
  b.frame(local);
  // apse floor, brackets and hipped roof
  const [A0, A1, A2, A3, A4, A5] = APSE, flat = (y) => ([x, z]) => [x, y, z];
  const slab = (mat, y, tint) => { const f = flat(y); b.quad(mat, f(A5), f(A4), f(A1), f(A0), undefined, tint); b.quad(mat, f(A4), f(A3), f(A2), f(A1), undefined, tint); };
  const under = (mat, y, tint) => { const f = flat(y); b.quad(mat, f(A0), f(A1), f(A4), f(A5), undefined, tint); b.quad(mat, f(A1), f(A2), f(A3), f(A4), undefined, tint); };
  slab('wood', FLOOR - 0.02, [0.7, 0.68, 0.64]); under('darkwood', FLOOR - 0.12, [0.3, 0.28, 0.25]);
  for (const [px, pz] of [A1, A2, A3, A4]) {
    const x = px - 0.12, z = pz * 0.95, g = ground(x, z);
    b.box('stone', x, g + 0.03, z, 0.5, 0.16, 0.5, null, [0.85, 0.82, 0.76], 0.9);
    b.box('darkwood', x, (g + 0.1 + FLOOR - 0.15) / 2, z, 0.25, FLOOR - 0.25 - g, 0.25, null, oak(r));
    solid(x, z, 0.16, 0.16, -0.5, FLOOR - 0.3);
  }
  for (let i = 0; i < 5; i++) { // beams under the walls, with braces from the posts
    const [ax, az] = APSE[i], [cx, cz] = APSE[i + 1], len = Math.hypot(cx - ax, cz - az), ux = (cx - ax) / len, uz = (cz - az) / len, k = 0.97;
    b.beam('darkwood', [ax * 1 - 0.1, FLOOR - 0.3, az * k], [cx - 0.1, FLOOR - 0.3, cz * k], 0.24, 0.3, oak(r));
    const reach = Math.min(0.8, len * 0.42);
    if (i > 0) b.beam('darkwood', [ax - 0.12, FLOOR - 0.4 - reach, az * 0.95], [ax - 0.12 + ux * reach, FLOOR - 0.38, az * 0.95 + uz * reach], 0.13, 0.13, oak(r));
    if (i < 4) b.beam('darkwood', [cx - 0.12, FLOOR - 0.4 - reach, cz * 0.95], [cx - 0.12 - ux * reach, FLOOR - 0.38, cz * 0.95 - uz * reach], 0.13, 0.13, oak(r));
  }
  // hipped roof at the main pitch, its short ridge running back into the gable
  const eaveY = EAVE - 0.34, tip = [L + 1.55, EAVE + 2.58, 0], root = [L - 0.02, EAVE + 2.58, 0];
  const E = [[L, -AW - 0.36], [L + 2, -AW - 0.36], [L + 3.72, -1.36], [L + 3.72, 1.36], [L + 2, AW + 0.36], [L, AW + 0.36]].map(([x, z]) => [x, eaveY, z]);
  for (let i = 0; i < 5; i++) {
    const a = E[i + 1], c = E[i], wide = Math.hypot(a[0] - c[0], a[2] - c[2]), shade = r.range(0.92, 1.02), tint = [0.85 * shade, 0.8 * shade, 0.76 * shade];
    const m = [(a[0] + c[0]) / 2, (a[2] + c[2]) / 2], rows = 9;
    // each slope is laid in courses, so the tiles do not stretch towards the tip
    const ta = i === 0 ? tip : i === 4 ? root : tip, tc = i === 0 ? root : tip, slope = Math.hypot(m[0] - (ta[0] + tc[0]) / 2, m[1], ta[1] - eaveY);
    const mix = (p, q, k) => p.map((v, n) => v + (q[n] - v) * k);
    for (let j = 0; j < rows; j++) {
      const k0 = j / rows, k1 = (j + 1) / rows, topw = Math.hypot(ta[0] - tc[0], ta[2] - tc[2]), hw = (k) => (wide + (topw - wide) * k) / 2;
      b.quad('clay', mix(a, ta, k0), mix(c, tc, k0), mix(c, tc, k1), mix(a, ta, k1), [[-hw(k0), slope * k0], [hw(k0), slope * k0], [hw(k1), slope * k1], [-hw(k1), slope * k1]], tint);
    }
    if (i < 4) b.beam('clay', a, tip, 0.15, 0.15, [0.7, 0.62, 0.56]);
    b.beam('darkwood', [a[0], a[1] - 0.04, a[2]], [c[0], c[1] - 0.04, c[2]], 0.12, 0.12, oak(r));
  }
  b.beam('clay', root, tip, 0.2, 0.2, [0.7, 0.62, 0.56], Math.PI / 4);

  // --- main gables
  for (const s of [-1, 1]) {
    const x = s * L, p = (y, z) => [x + s * 0.02, y, z];
    const q = [p(EAVE, W), p(EAVE, -W), p(EAVE + RISE - 0.05, 0), p(EAVE + RISE - 0.05, 0)];
    s > 0 ? b.quad('plaster', ...q, undefined, lime) : b.quad('plaster', q[1], q[0], q[2], q[2], undefined, lime);
    const n = q.map(([, y, z]) => [x - s * 0.1, y, z]); // inner face
    s > 0 ? b.quad('plaster', n[1], n[0], n[2], n[2], undefined, [0.74, 0.71, 0.64]) : b.quad('plaster', ...n, undefined, [0.74, 0.71, 0.64]);
    for (let z = -W + 0.4; z < W - 0.3; z += 0.42) { const h = RISE * (1 - Math.abs(z) / W) - 0.12; b.box('darkwood', x + s * 0.045, EAVE + h / 2, z, 0.08, h, 0.16, null, oak(r)); }
    b.box('darkwood', x + s * 0.05, EAVE + 1.35, 0, 0.09, 0.16, W * 1.15, null, oak(r));
    barge(b, r, [x + s * 0.34, EAVE - 0.28, W + 0.3], [x + s * 0.34, EAVE + RISE + 0.02, 0], [s, 0, 0]);
    barge(b, r, [x + s * 0.34, EAVE - 0.28, -W - 0.3], [x + s * 0.34, EAVE + RISE + 0.02, 0], [s, 0, 0]);
  }
  roof(b, 'clay', -L - 0.36, L + 0.36, W, -W, EAVE, RISE, r, { sag: 0.16, over: 0.36, tint: [0.88, 0.82, 0.78], cut: (x, side, k) => side < 0 && Math.abs(x) < 3.1 * (1 - k) - 0.25 });

  // --- the street gable with its carved bargeboards, finial and weathervane
  const gw = 3.1, gh = 3.05, gy = EAVE + gh, zf = -W - 0.06;
  b.quad('plaster', [gw, EAVE - 0.05, zf], [-gw, EAVE - 0.05, zf], [0, gy, zf], [0, gy, zf], undefined, lime);
  const band = 0.62, half = (y) => gw * (1 - y / gh), zt = zf - 0.03;
  b.box('darkwood', 0, EAVE + 0.06, zt - 0.02, gw * 2, 0.2, 0.12, null, oak(r));
  b.box('darkwood', 0, EAVE + band, zt - 0.02, half(band) * 2, 0.16, 0.11, null, oak(r));
  for (let x = -gw + 0.75; x < gw - 0.6; x += 0.42) b.box('darkwood', x, EAVE + band / 2 + 0.05, zt, 0.13, band - 0.1, 0.07, null, oak(r));
  // lattice above, cut to the triangle
  for (const s of [-1, 1]) for (let c = -gw * 2; c < gw * 2; c += 0.62) {
    const inside = []; for (let y = band; y <= gh - 0.15; y += 0.03) { const x = c + s * (y - band) * 0.8; if (Math.abs(x) < half(y) - 0.06) inside.push([x, EAVE + y, zt - (s > 0 ? 0 : 0.012)]); }
    if (inside.length > 8) b.beam('darkwood', inside[0], inside[inside.length - 1], 0.13, 0.07, oak(r));
  }
  for (const s of [-1, 1]) {
    const e = [s * (gw + 0.34), EAVE - 0.4, 0], f = zf - 0.4, back = -W * (1 - (gy - EAVE) / RISE) - 0.38;
    const eb = -W - 0.38, A = [e[0], e[1], f], T = [0, gy + 0.05, f], T2 = [0, gy + 0.05, back + 0.3], E2 = [e[0], e[1], eb];
    const len = Math.hypot(e[0], gy - e[1]), uv = [[0, 0], [0, len], [T2[2] - f, len], [eb - f, 0]];
    s < 0 ? b.quad('clay', E2, A, T, T2, [uv[3], uv[0], uv[1], uv[2]].map(([u, v]) => [u, v]), [0.86, 0.8, 0.76]) : b.quad('clay', A, E2, T2, T, [uv[0], uv[3], uv[2], uv[1]], [0.86, 0.8, 0.76]);
    barge(b, r, [e[0], e[1] - 0.02, f - 0.03], [0, gy, f - 0.03], [0, 0, -1]);
  }
  b.beam('clay', [0, gy + 0.08, zf - 0.38], [0, gy + 0.08, 0], 0.18, 0.18, [0.65, 0.58, 0.52], Math.PI / 4);
  const fz = zf - 0.42;
  b.box('darkwood', 0, gy + 0.05, fz, 0.13, 1.1, 0.13, null, oak(r));
  b.tube('darkwood', 0, gy + 0.6, fz, 0.1, 0.02, 0.34, 8, [0.4, 0.37, 0.33]);
  b.tube('iron', 0, gy + 0.85, fz, 0.018, 0.014, 0.95, 6);
  for (const a of [0, Math.PI / 2]) b.box('iron', 0, gy + 1.3, fz, 0.52, 0.02, 0.02, [0, a, 0]);
  const vane = { x: 0, y: gy + 1.62, z: fz };

  // --- wooden steps, landing and rail
  const n = 17, foot = ground(STAIR.x0, W + 0.7), rise = (FLOOR - foot) / n, run = (STAIR.x1 - STAIR.x0) / n, zc = (STAIR.z0 + STAIR.z1) / 2, sw = STAIR.z1 - STAIR.z0;
  for (let i = 0; i < n; i++) { const g = r.range(0.55, 0.9); b.box('wood', STAIR.x0 + (i + 0.5) * run, foot + (i + 1) * rise - 0.025, zc, Math.abs(run) + 0.05, 0.05, sw, [r.range(-0.015, 0.015), 0, r.range(-0.01, 0.01)], [g, g, g * 0.96]); }
  for (const z of [STAIR.z0 + 0.03, STAIR.z1 - 0.03]) b.beam('darkwood', [STAIR.x0 - 0.05, foot + 0.02, z], [STAIR.x1, FLOOR - 0.12, z], 0.07, 0.26, oak(r));
  const landing = { x0: -L, x1: STAIR.x1 };
  for (let x = landing.x0 + 0.1; x < landing.x1; x += 0.2) { const g = r.range(0.55, 0.9); b.box('wood', x, FLOOR - 0.03, zc, 0.19, 0.05, sw + 0.04, null, [g, g, g]); }
  for (const x of [landing.x0 + 0.1, landing.x1 - 0.1]) { const g = ground(x, STAIR.z1); b.box('darkwood', x, (FLOOR + g) / 2, STAIR.z1 - 0.08, 0.15, FLOOR - g + 0.3, 0.15, null, oak(r)); solid(x, STAIR.z1 - 0.08, 0.1, 0.1, -0.5, FLOOR - 0.3); }
  const rail = STAIR.z1 - 0.05;
  b.beam('darkwood', [STAIR.x0, foot + 1.02, rail], [STAIR.x1, FLOOR + 0.98, rail], 0.07, 0.09, oak(r));
  b.box('darkwood', (landing.x0 + landing.x1) / 2, FLOOR + 0.98, rail, landing.x1 - landing.x0, 0.09, 0.07, null, oak(r));
  b.box('darkwood', landing.x0 + 0.04, FLOOR + 0.98, zc, 0.07, 0.09, sw, null, oak(r));
  for (let i = 0; i <= 8; i++) if (i !== 3) { const x = STAIR.x0 + ((STAIR.x1 - STAIR.x0) * i) / 8, y = foot + ((FLOOR - foot) * i) / 8; b.box('darkwood', x, y + 0.52, rail, 0.06, 1.02, 0.06, [0, 0, r.range(-0.06, 0.06)], oak(r)); }
  for (const x of [landing.x0 + 0.45, landing.x0 + 0.85, landing.x0 + 1.25]) b.box('darkwood', x, FLOOR + 0.48, rail, 0.05, 1, 0.05, null, oak(r));
  for (const z of [0.3, 0.7]) b.box('darkwood', landing.x0 + 0.04, FLOOR + 0.48, STAIR.z0 + z, 0.05, 1, 0.05, null, oak(r));
  const pass = { seeThrough: true };
  const ramp = at((STAIR.x0 + STAIR.x1) / 2, zc);
  physics.addFloor({ ...ramp, dx: M.dx, dz: M.dz, hx: (STAIR.x0 - STAIR.x1) / 2, hz: sw / 2, y0: base + FLOOR, y1: base + foot + 0.05 });
  physics.addFloor({ ...at((landing.x0 + landing.x1) / 2, zc - 0.1), dx: M.dx, dz: M.dz, hx: (landing.x1 - landing.x0) / 2, hz: sw / 2 + 0.2, y0: base + FLOOR });
  physics.addFloor({ ...at(0, 0), dx: M.dx, dz: M.dz, hx: L, hz: W, y0: base + FLOOR });
  physics.addFloor({ ...at(L + 1.65, 0), dx: M.dx, dz: M.dz, hx: 1.7, hz: AW, y0: base + FLOOR });
  for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6, y = foot + (FLOOR - foot) * u; solid(STAIR.x0 + (STAIR.x1 - STAIR.x0) * u, rail, (STAIR.x0 - STAIR.x1) / 12, 0.04, y - 0.3, y + 1.2, pass); }
  for (let i = 2; i < 6; i++) { const u = i / 6; solid(STAIR.x0 + (STAIR.x1 - STAIR.x0) * (u + 1 / 12), zc, (STAIR.x0 - STAIR.x1) / 12, sw / 2 - 0.1, -0.5, foot + (FLOOR - foot) * u - 0.35, pass); }
  solid((landing.x0 + landing.x1) / 2, rail, (landing.x1 - landing.x0) / 2, 0.04, FLOOR - 0.2, FLOOR + 1.1, pass);
  solid(landing.x0 + 0.04, zc, 0.04, sw / 2, FLOOR - 0.2, FLOOR + 1.1, pass);
  // upper walls
  solid(0, -W + 0.08, L, 0.1, FLOOR - 0.2, EAVE);
  solid(-L + 0.08, 0, 0.1, W, FLOOR - 0.2, EAVE);
  solid((-L + DOOR.x0) / 2, W - 0.08, (L + DOOR.x0) / 2, 0.1, FLOOR - 0.2, EAVE);
  solid((L + DOOR.x1) / 2, W - 0.08, (L - DOOR.x1) / 2, 0.1, FLOOR - 0.2, EAVE);
  for (const s of [-1, 1]) solid(L - 0.08, s * (W + AW) / 2, 0.1, (W - AW) / 2, FLOOR - 0.2, EAVE);
  for (let i = 0; i < 5; i++) { // each apse wall lies along its own line
    const [ax, az] = APSE[i], [cx, cz] = APSE[i + 1], len = Math.hypot(cx - ax, cz - az), ux = (cx - ax) / len, uz = (cz - az) / len;
    physics.addBox({ ...at((ax + cx) / 2, (az + cz) / 2), dx: ux * M.dx - uz * M.dz, dz: ux * M.dz + uz * M.dx, hx: len / 2, hz: 0.18, y0: base + FLOOR - 0.2, y1: base + EAVE });
  }

  b.door('market', (DOOR.x0 + DOOR.x1) / 2, DOOR.y0, W - 0.08, 1, 2.03); { const x = DOOR.x1 + 0.42, y = FLOOR + 1.72, z = W + 0.3; lantern(b, x, y, z, 0.14); b.beam('iron', [x, y + 0.4, W], [x, y + 0.4, z + 0.03], 0.03); }

  // --- inside: boarded, sloping ceiling with a hole in it, and what was left behind
  const cy = EAVE + 1.85, cz = W * (1 - 1.85 / RISE) - 0.1;
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) {
    const x = -L + 0.2 + ((L * 2 - 0.4) * (i + 0.5)) / 22, wd = (L * 2 - 0.4) / 22 - 0.01, g = r.range(0.45, 0.72);
    if (!SAVED && s < 0 && (i === 6 || i === 7)) continue;
    b.beam('wood', [x, EAVE - 0.02, s * (W - 0.14)], [x, cy, s * cz], wd, 0.03, [g * 0.9, g * 0.56, g * 0.36]);
  }
  b.quad('wood', [-L, cy, -cz], [L, cy, -cz], [L, cy, cz], [-L, cy, cz], undefined, [0.44, 0.27, 0.17]);
  under('wood', EAVE, [0.44, 0.27, 0.17]);
  for (const x of [-1.6, 1.6]) { b.box('darkwood', x, EAVE + 0.05, 0, 0.24, 0.28, W * 2 - 0.3, null, oak(r)); }
  for (const x of [-1.6, 1.6]) for (const s of [-1, 1]) b.beam('darkwood', [x, EAVE + 0.15, s * 1.5], [x, cy, s * 0.35], 0.16, 0.18, oak(r));
  // Newent's council chamber, as photographed: oak tables in a horseshoe, red chairs, glass
  // cases under the leaded lights, painted panels beside them, boards of local history
  const F = FLOOR, table = { x: -2.75, z: -0.75 }, k = furniture(b, { local, solid: (x0, x1, z0, z1, y0, y1) => solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1, pass) }, F, r), top = [0.62, 0.4, 0.25], leg = [0.4, 0.25, 0.16];
  b.quad('smooth', [-L + 0.2, F + 0.004, W - 0.2], [L, F + 0.004, W - 0.2], [L, F + 0.004, -W + 0.2], [-L + 0.2, F + 0.004, -W + 0.2], undefined, [0.24, 0.24, 0.27]); b.quad('smooth', [-1.9, F + 0.008, 0.4], [1.9, F + 0.008, 0.4], [1.9, F + 0.008, -1.3], [-1.9, F + 0.008, -1.3], undefined, [0.2, 0.08, 0.08]);
  for (const x of [-1.8, 0, 1.8]) k.table(x, -1.75, 0, 1.78, 0.62, { trestle: true, top, leg }); for (const s of [-1, 1]) k.table(s * 2.4, -0.9, Math.PI / 2, 1.05, 0.62, { trestle: true, top, leg });
  for (const [x, a, down] of [[-2.1, 0.08], [-1.15, -0.1], [0.2, 0, true], [1.2, 0.12], [2.1, -0.15]]) k.council(x, down ? -2.55 : -2.32, a, { down }); k.council(-3.12, -0.95, -Math.PI / 2 + 0.1); k.council(3.12, -1, Math.PI / 2 - 0.25); k.council(L + 2.2, 0, Math.PI / 2);
  b.box('darkwood', 0, F + 0.42, -W + 0.42, 2.9, 0.06, 0.42, null, leg); for (const x of [-1.38, 0, 1.38]) for (const z of [0.24, 0.6]) b.box('darkwood', x, F + 0.4, -W + z, 0.07, 0.8, 0.07, null, leg); b.box('darkwood', 0, F + 0.78, -W + 0.42, 2.96, 0.12, 0.48, null, leg); b.quad('smooth', [-1.4, F + 0.845, -W + 0.62], [1.4, F + 0.845, -W + 0.62], [1.4, F + 0.845, -W + 0.22], [-1.4, F + 0.845, -W + 0.22], undefined, [0.5, 0.44, 0.32]); b.quad('leaded', [-1.44, F + 0.87, -W + 0.64], [1.44, F + 0.87, -W + 0.64], [1.44, F + 0.95, -W + 0.2], [-1.44, F + 0.95, -W + 0.2]); for (let i = 0; i < 9; i++) b.box('pale', -1.25 + i * 0.31, F + 0.85, -W + 0.42, 0.18, 0.012, 0.24, [0, r.range(-0.2, 0.2), 0], r.pick([[0.7, 0.62, 0.44], [0.85, 0.82, 0.74], [0.36, 0.26, 0.18]])); solid(0, -W + 0.42, 1.48, 0.26, F, F + 0.95, pass);
  b.frame(local.clone().multiply(frameAt(-L, 0, -W + WT, 1, 0))); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) picture(b, 'lozenge', L + s * 1.42, F + 0.98 + i * 0.44, 0.44, 0.44, 0.075, i ? undefined : [0.1, 0.16, 0.12]); b.frame(local);
  const board = (x, z, a, name) => k.put(x, z, a, () => { b.box('wood', 0, 1.2, 0, 0.72, 1.36, 0.035, null, [0.8, 0.6, 0.4]); picture(b, name, 0, 1.28, 0.62, 1.05, 0.02); for (const s of [-1, 1]) b.box('wood', s * 0.35, 0.95, 0, 0.045, 1.9, 0.05, null, [0.75, 0.55, 0.36]); b.box('smooth', 0, 0.38, 0, 0.68, 0.34, 0.02, null, [0.7, 0.36, 0.1]); });
  [['history', 0.16], ['history2', -0.16], ['history', 0.16]].forEach(([n, a], i) => board(-L + 0.46, -2.72 + i * 0.7, -Math.PI / 2 + a, n)); [['history2', 0.16], ['history', -0.16], ['history2', 0.16]].forEach(([n, a], i) => board(2.75 + i * 0.7, W - 0.46, Math.PI + a, n)); solid(-L + 0.46, -2.02, 0.14, 1.08, F, F + 1.9, pass); solid(3.45, W - 0.46, 1.08, 0.14, F, F + 1.9, pass);
  for (const [x, z] of [[-1.6, 0], [1.6, 0], [L + 1, 0]]) { b.beam('iron', [x, x > 2 ? EAVE - 0.1 : cy, z], [x, EAVE - 0.3, z], 0.012); b.tube('metal', x, EAVE - 0.33, z, 0.07, 0.07, 0.04, 12); b.tube('smooth', x, EAVE - 1.05, z, 0.065, 0.065, 0.72, 14, [1.5, 1.5, 1.45]); }
  for (let i = 0; i < 12; i++) b.box('pale', i < 5 ? table.x + 0.35 + r.range(-0.2, 0.2) : r.range(-2.5, 2.5), F + 0.757, i < 5 ? table.z + r.range(-0.4, 0.3) : -1.75 + r.range(-0.2, 0.2), 0.2, 0.004, 0.28, [0, r.range(0, 3), 0], [0.72, 0.68, 0.58]);
  b.tube('pale', table.x + 0.35, F + 0.755, table.z, 0.03, 0.026, 0.18, 10, [0.85, 0.8, 0.66]); b.tube('iron', table.x + 0.35, F + 0.75, table.z, 0.07, 0.06, 0.02, 12);

  // a lantern at the foot of the steps shows the way up
  const lx = STAIR.x0 + 0.12, lz = STAIR.z1 + 0.06; b.box('darkwood', lx, foot + 1, lz, 0.1, 2.3, 0.1, null, oak(r)); b.beam('iron', [lx, foot + 2.08, lz], [lx + 0.36, foot + 2.08, lz], 0.03); lantern(b, lx + 0.33, foot + 1.68, lz, 0.14); solid(lx, lz, 0.07, 0.07, -0.5, foot + 2.2, pass);
  physics.addRoom({ name: 'The Market House', ...at(1.5, 0), dx: M.dx, dz: M.dz, hx: L + 1.5, hz: W, y0: base + FLOOR - 0.3, y1: base + EAVE + 2, over: true });

  const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(local);
  return {
    base, local, lights: [{ ...at(lx + 0.33, lz), y: base + foot + 1.66, power: 2.8 }, { ...at(DOOR.x1 + 0.42, W + 0.3), y: base + FLOOR + 1.7, power: 2.4 }],
    candle: world(table.x + 0.35, F + 0.98, table.z), vane: { at: world(vane.x, vane.y, vane.z) },
    chair: world(L + 2.2, F, 0), window: world(0, F, -W + 0.75), hall: world(0, F, 0),
    ivy: [
      { m: local.clone().multiply(frameAt(-L, 0, W, 1, 0)), w: 2 * L, h: EAVE - 0.2, z: 0.05, from: FLOOR - 0.2, amount: 0.3, open: [{ x0: 0, x1: L + 1.9, y0: 0, y1: EAVE }], seed: 31 },
      { m: local.clone().multiply(frameAt(-L, 0, -W, 0, 1)), w: 2 * W, h: EAVE + 1.2, z: 0.05, from: FLOOR - 0.3, amount: 0.75, open: [{ x0: W - 0.7, x1: W + 0.7, y0: FLOOR + 1, y1: FLOOR + 2 }], seed: 32 },
    ],
  };
}

/** Carved bargeboard: a board with drops cut along its lower edge. */
function barge(b, r, foot, top, n) {
  const c = oak(r);
  const thin = 0.05, off = 0.12;
  b.beam('darkwood', [foot[0], foot[1] - off, foot[2]], [top[0], top[1] - off, top[2]], n[0] ? thin : 0.3, n[0] ? 0.3 : thin, c);
  const len = Math.hypot(...foot.map((v, i) => top[i] - v)), k = Math.floor(len / 0.24);
  for (let i = 1; i < k; i++) {
    const t = i / k, p = foot.map((v, j) => v + (top[j] - v) * t);
    b.box('darkwood', p[0], p[1] - off - 0.27, p[2], n[0] ? thin : 0.11, 0.17, n[0] ? 0.11 : thin, n[0] ? [Math.PI / 4, 0, 0] : [0, 0, Math.PI / 4], c);
  }
}

/** Small leaded panes; a scattering are missing. */
function leaded(b, q, r) {
  const w = q.x1 - q.x0, h = q.y1 - q.y0, z = -0.07, lights = q.lancet ? 1 : Math.round(w / 0.5), lw = w / lights;
  for (let i = 1; i < lights; i++) b.box('darkwood', q.x0 + lw * i, (q.y0 + q.y1) / 2, z + 0.03, 0.08, h, 0.12, null, oak(r));
  for (let i = 0; i < lights; i++) {
    const nx = Math.max(2, Math.round(lw / 0.17)), ny = Math.round(h / 0.22), x0 = q.x0 + lw * i;
    for (let a = 0; a < nx; a++) for (let c = 0; c < ny; c++) if (!worn(r, 0.17)) {
      const u0 = x0 + (lw * a) / nx, u1 = x0 + (lw * (a + 1)) / nx, v0 = q.y0 + (h * c) / ny, v1 = q.y0 + (h * (c + 1)) / ny, t = r.range(-0.008, 0.008), k = r.range(0.4, 1.3);
      b.quad('leaded', [u0, v0, z + t], [u1, v0, z - t], [u1, v1, z - t], [u0, v1, z + t], undefined, [k, k, k * 0.95]);
    }
    for (let a = 1; a < nx; a++) b.box('iron', x0 + (lw * a) / nx, (q.y0 + q.y1) / 2, z, 0.012, h, 0.014);
    for (let c = 1; c < ny; c++) b.box('iron', x0 + lw / 2, q.y0 + (h * c) / ny, z, lw, 0.012, 0.014);
  }
  if (q.lancet) for (const s of [-1, 1]) { // pointed head
    const x = s < 0 ? q.x0 : q.x1, m = (q.x0 + q.x1) / 2;
    b.quad('darkwood', ...(s < 0 ? [[x, q.y1 - 0.4, 0.035], [m, q.y1, 0.035], [m, q.y1, 0.035], [x, q.y1, 0.035]] : [[x, q.y1 - 0.4, 0.035], [x, q.y1, 0.035], [m, q.y1, 0.035], [m, q.y1, 0.035]]), undefined, [0.38, 0.35, 0.31]);
  }
}
