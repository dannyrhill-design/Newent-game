import { fittings } from './street.js';
import { rng } from '../world/rng.js';
import { TERRACES } from '../world/layout.js';
import { beside } from '../world/streets.js';
import { frameAt } from './batch.js';
import { CLUB_DOOR, clubSolids } from './interiors.js';

const STOREY = { ground: 2.9, upper: 2.55 };
const GRIME = [[1, 1, 1], [0.86, 0.84, 0.8], [0.95, 0.9, 0.84], [0.75, 0.76, 0.74], [0.9, 0.82, 0.76]];
export const WALL_OF = { brick: 'brick', whitebrick: 'whitebrick', plaster: 'plaster', timber: 'plaster', stone: 'stone' };

/** Turn the terraces into individual plots with world positions. */
export function plots(terrain) {
  const out = [];
  let id = 7;
  for (const t of TERRACES) {
    const total = t.plots.reduce((s, p) => s + p.w, 0);
    // corner posts of the frontage: neighbours share one, so the row stays closed round a bend
    const post = (k) => (t.street ? beside(t.street, t.s[0] + (t.s[1] - t.s[0]) * k, t.side, t.off) : [t.from[0] + (t.to[0] - t.from[0]) * k, t.from[1] + (t.to[1] - t.from[1]) * k]);
    let at = 0;
    t.plots.forEach((p, i) => {
      const [x, z] = post(at / total), [bx, bz] = post((at + p.w) / total), w = Math.hypot(bx - x, bz - z), dx = (bx - x) / w, dz = (bz - z) / w;
      const nx = -dz, nz = dx;
      let y = Infinity;
      for (const u of [0.05, 0.5, 0.95]) y = Math.min(y, terrain.height(x + dx * w * u + nx * 0.4, z + dz * w * u + nz * 0.4));
      const dist = Math.hypot(x + (dx * w) / 2, z + (dz * w) / 2);
      out.push({ ...p, w, x, y, z, dx, dz, depth: t.depth, seed: ++id * 7919, first: i === 0, last: i === t.plots.length - 1, dist, terrace: t.id });
      at += p.w;
    });
  }
  return out;
}

/** Hand-made window: frame, glazing bars, glass, sill. Some are boarded or smashed. */
export function windowInto(b, o, z, r, { wallMat, boarded, bars = [2, 4], tint }) {
  const { x0, x1, y0, y1 } = o, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  b.reveal(wallMat, o, z, 0.16, tint);
  b.darkness(o, z, 0.5);
  const f = z - 0.12, t = 0.055, paint = r.chance(0.6) ? [0.9, 0.88, 0.8] : [0.42, 0.44, 0.4];
  b.box('pale', cx, y1 - t / 2, f, w, t, 0.07, null, paint); b.box('pale', cx, y0 + t / 2, f, w, t, 0.07, null, paint);
  b.box('pale', x0 + t / 2, cy, f, t, h, 0.07, null, paint); b.box('pale', x1 - t / 2, cy, f, t, h, 0.07, null, paint);
  b.box('stone', cx, y0 - 0.05, z + 0.05, w + 0.2, 0.1, 0.24, null, [0.8, 0.78, 0.74]);
  const [nx, ny] = bars;
  for (let i = 1; i < nx; i++) b.box('pale', x0 + (w * i) / nx, cy, f, 0.025, h, 0.04, null, paint);
  for (let j = 1; j < ny; j++) b.box('pale', cx, y0 + (h * j) / ny, f, w, j * 2 === ny ? 0.05 : 0.025, 0.04, null, paint);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (r.chance(0.3)) continue; // smashed pane
    const a = x0 + (w * i) / nx, c = x0 + (w * (i + 1)) / nx, d = y0 + (h * j) / ny, e = y0 + (h * (j + 1)) / ny;
    const k = r.range(0.4, 1.2), s = r.range(-0.006, 0.006);
    b.quad('glass', [a, d, f + s], [c, d, f - s], [c, e, f - s], [a, e, f + s], undefined, [k, k, k]);
  }
  if (boarded) {
    const n = Math.ceil(h / 0.24);
    for (let i = 0; i < n; i++) {
      if (r.chance(0.16)) continue;
      const g = r.range(0.55, 1);
      b.box('wood', cx + r.range(-0.06, 0.06), y0 + (i + 0.5) * (h / n), z + 0.03 + r() * 0.02, w + r.range(0.12, 0.35), 0.19, 0.03, [0, 0, r.range(-0.05, 0.05)], [g, g, g]);
    }
    if (r.chance(0.5)) b.box('wood', cx, cy, z + 0.075, Math.hypot(w, h) * 0.95, 0.17, 0.03, [0, 0, Math.atan2(h, w) * (r.chance(0.5) ? 1 : -1)]);
  }
}

function doorInto(b, o, z, r, wallMat, tint) {
  const { x0, x1, y0, y1 } = o, w = x1 - x0, h = y1 - y0;
  b.reveal(wallMat, o, z, 0.2, tint);
  if (o.x0 === CLUB_DOOR.x0 && o.y0 === CLUB_DOOR.y0) { b.box('door', x0 + 0.06, y0 + h / 2, z - 0.7, 0.05, h, w, [0, -0.12, 0], [0.42, 0.3, 0.26]); return; } // one you can walk through
  b.darkness(o, z - 0.05, 1.2);
  const ajar = r.chance(0.35) ? r.range(0.25, 0.9) : 0, c = r.pick([[0.5, 0.55, 0.5], [0.6, 0.42, 0.4], [0.42, 0.45, 0.55], [0.7, 0.68, 0.62]]);
  b.box('door', x0 + (Math.cos(ajar) * w) / 2, y0 + h / 2, z - 0.15 - (Math.sin(ajar) * w) / 2, w, h, 0.05, [0, ajar, 0], c);
  if (!ajar && r.chance(0.5)) for (const a of [0.5, -0.42]) b.box('wood', (x0 + x1) / 2, y0 + h * 0.55, z + 0.04, w * 1.5, 0.16, 0.03, [0, 0, a]);
  b.box('stone', (x0 + x1) / 2, y0 - 0.06, z + 0.1, w + 0.3, 0.14, 0.5);
}

function shopfront(b, x0, x1, top, z, r, p, signs) {
  const paint = r.pick([[0.32, 0.4, 0.34], [0.42, 0.25, 0.22], [0.28, 0.33, 0.42], [0.5, 0.46, 0.38], [0.2, 0.2, 0.2]]);
  const fasciaH = 0.52, head = top - 0.32 - fasciaH, door = r.chance(0.5) ? 'left' : 'right', dw = 1.0;
  const l = x0 + 0.3, rr = x1 - 0.3, dx0 = door === 'left' ? l + 0.12 : rr - dw - 0.12, dx1 = dx0 + dw;
  const wx0 = door === 'left' ? dx1 + 0.18 : l + 0.1, wx1 = door === 'left' ? rr - 0.1 : dx0 - 0.18;
  const doorway = { x0: dx0, x1: dx1, y0: 0.08, y1: head }, pane = { x0: wx0, x1: wx1, y0: 0.62, y1: head };
  const Z = z + 0.1;
  b.wall('pale', l - 0.12, rr + 0.12, -0.3, top - 0.3, Z, [doorway, pane], paint);
  b.quad('pale', [l - 0.12, -0.3, z], [l - 0.12, -0.3, Z], [l - 0.12, top - 0.3, Z], [l - 0.12, top - 0.3, z], undefined, paint);
  b.quad('pale', [rr + 0.12, -0.3, Z], [rr + 0.12, -0.3, z], [rr + 0.12, top - 0.3, z], [rr + 0.12, top - 0.3, Z], undefined, paint);
  for (const x of [l, rr]) { b.box('pale', x, top / 2 - 0.2, Z + 0.05, 0.2, top - 0.1, 0.12, null, paint); b.box('pale', x, top - 0.5, Z + 0.12, 0.24, 0.62, 0.24, null, paint); }
  b.box('pale', (l + rr) / 2, top - 0.2, Z + 0.14, rr - l + 0.5, 0.1, 0.4, null, paint);
  doorInto(b, doorway, Z, r, 'pale', paint);
  b.reveal('pale', pane, Z, 0.14, paint);
  b.darkness(pane, Z, 1.4);
  const kind = r.pick(['boards', 'boards', 'shutter', 'glass']);
  if (kind === 'shutter') {
    const n = Math.round((head - 0.62) / 0.085), stop = r.chance(0.4) ? Math.floor(n * 0.3) : 0;
    for (let i = stop; i < n; i++) b.box('metal', (wx0 + wx1) / 2, 0.66 + i * 0.085, Z - 0.05 + (i % 2) * 0.012, wx1 - wx0, 0.082, 0.02, null, [0.62, 0.62, 0.62]);
  } else {
    const n = Math.max(2, Math.round((wx1 - wx0) / 1.1));
    for (let i = 0; i <= n; i++) b.box('pale', wx0 + ((wx1 - wx0) * i) / n, (head + 0.62) / 2, Z - 0.08, 0.06, head - 0.62, 0.08, null, paint);
    for (let i = 0; i < n; i++) {
      const a = wx0 + ((wx1 - wx0) * i) / n, c = wx0 + ((wx1 - wx0) * (i + 1)) / n;
      if (r.chance(0.75)) b.quad('glass', [a, 0.62, Z - 0.1], [c, 0.62, Z - 0.1], [c, head, Z - 0.1], [a, head, Z - 0.1]);
      else { // jagged remains of a pane
        b.tri('glass', [a, 0.62, Z - 0.1], [c, 0.62, Z - 0.1], [a, 0.62 + r.range(0.3, 1), Z - 0.1]);
        b.tri('glass', [c, head - r.range(0.3, 0.9), Z - 0.1], [c, head, Z - 0.1], [a + (c - a) * 0.3, head, Z - 0.1]);
      }
    }
    if (kind === 'boards') {
      const m = Math.round((wx1 - wx0) / 0.27);
      for (let i = 0; i < m; i++) if (!r.chance(0.14)) {
        const g = r.range(0.5, 1);
        b.box('wood', wx0 + ((i + 0.5) * (wx1 - wx0)) / m, 0.62 + (head - 0.62) / 2 + r.range(-0.08, 0.08), Z + 0.02 + r() * 0.02, 0.24, head - 0.5, 0.03, [0, 0, r.range(-0.03, 0.03)], [g, g, g]);
      }
    }
  }
  const s = signs.get(p.shop), droop = r.chance(0.3) ? r.range(-0.05, 0.05) : 0, sw = rr - l - 0.3, cx = (l + rr) / 2, sy = top - 0.56, zz = Z + 0.075;
  b.box('pale', cx, sy, Z + 0.03, sw + 0.1, fasciaH + 0.04, 0.06, [0, 0, droop], paint);
  const c = Math.cos(droop), sn = Math.sin(droop), P = (u, t) => [cx + u * c - t * sn, sy + u * sn + t * c, zz];
  const tw = Math.min(sw, (fasciaH * s.w) / s.h) / 2;
  b.quad('sign', P(-tw, -fasciaH / 2), P(tw, -fasciaH / 2), P(tw, fasciaH / 2), P(-tw, fasciaH / 2), s.uv);
}

/** A painted name on a dark board, flat against the wall. */
export function nameBoard(b, signs, name, x, y, z, room, h = 0.42) {
  const s = signs.get(name), w = Math.min(room, (h * s.w) / s.h), k = (w * s.h) / s.w; if (w < 0.5) return;
  b.box('darkwood', x, y, z, w + 0.24, k + 0.14, 0.05); b.quad('sign', [x - w / 2, y - k / 2, z + 0.035], [x + w / 2, y - k / 2, z + 0.035], [x + w / 2, y + k / 2, z + 0.035], [x - w / 2, y + k / 2, z + 0.035], s.uv);
}

/** Timber frame laid over plaster, broken around the openings. */
function timbers(b, x0, x1, y0, y1, z, openings, r, dense) {
  const t = () => { const g = r.range(0.2, 0.34); return [g, g * 0.93, g * 0.86]; };
  const w = 0.17, Z = z + 0.025, step = dense ? 0.46 : 0.95, n = Math.max(2, Math.round((x1 - x0) / step));
  b.box('darkwood', (x0 + x1) / 2, y0 + 0.1, Z, x1 - x0, 0.22, 0.09, null, t());
  b.box('darkwood', (x0 + x1) / 2, y1 - 0.09, Z, x1 - x0, 0.18, 0.09, null, t());
  for (let i = 0; i <= n; i++) {
    const x = x0 + w / 2 + ((x1 - x0 - w) * i) / n, spans = [];
    let y = y0 + 0.2;
    for (const o of openings.filter((q) => x + w / 2 > q.x0 && x - w / 2 < q.x1).sort((a, c) => a.y0 - c.y0)) { spans.push([y, o.y0 - 0.02]); y = o.y1 + 0.02; }
    spans.push([y, y1 - 0.18]);
    for (const [a, c] of spans) if (c - a > 0.12) b.box('darkwood', x, (a + c) / 2, Z + 0.004, w * r.range(0.85, 1.1), c - a, 0.08, null, t());
  }
  for (const o of openings) for (const y of [o.y0 - 0.07, o.y1 + 0.07]) b.box('darkwood', (o.x0 + o.x1) / 2, y, Z + 0.01, o.x1 - o.x0 + 0.3, 0.14, 0.1, null, t());
  if (!dense) for (const s of [1, -1]) {
    const x = s > 0 ? x0 + 0.15 : x1 - 0.15;
    if (!openings.some((o) => o.x0 < Math.max(x, x + s) && o.x1 > Math.min(x, x + s))) b.beam('darkwood', [x, y0 + 0.3, Z + 0.012], [x + s * 0.75, y1 - 0.25, Z + 0.012], 0.16, 0.08, t());
  }
}

/**
 * Pitched roof over x0..x1, from the eaves at z=front/back up to a sagging ridge.
 * `hole` (0..1) tears tiles away to show the rafters.
 */
export function roof(b, mat, x0, x1, zf, zb, eave, rise, r, { sag = 0.1, hole = 0, over = 0.28, tint = [1, 1, 1], cut, cell = 0.55, ny = 8 } = {}) {
  const zm = (zf + zb) / 2, half = (zf - zb) / 2, W = x1 - x0, nx = Math.max(cell > 1 ? 3 : 6, Math.ceil(W / cell)), slope = Math.hypot(half, rise);
  const wob = [r() * 6, r() * 6];
  const y = (u, k) => eave + rise * k - (sag * Math.sin(Math.PI * u) + 0.035 * Math.sin(u * 9 + wob[0])) * (0.35 + 0.65 * k);
  for (const side of [1, -1]) {
    const holes = [];
    if (hole && r.chance(0.35 + hole)) for (let i = 0; i < 2; i++) holes.push([r.range(0.2, 0.8), r.range(0.35, 0.8), r.range(0.5, 0.9 + hole)]);
    const kEave = -over / half;
    const P = (i, j) => { const u = i / nx, k = kEave + (1 - kEave) * (j / ny); return [x0 + W * u, y(u, k), zm + side * half * (1 - k)]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const u = (i + 0.5) / nx, k = (j + 0.5) / ny;
      const gone = holes.some(([hu, hk, hr]) => Math.hypot((u - hu) * W, (k - hk) * slope) < hr * (0.75 + 0.5 * r()));
      if (cut?.(x0 + W * u, side, k)) continue;
      if (gone || (hole && r.chance(0.012))) continue;
      const a = P(i, j), c = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1);
      const uv = (q, jj) => [q[0] * side, (jj / ny) * slope * (1 - kEave)];
      const g = r.range(0.86, 1.04), tt = [tint[0] * g, tint[1] * g, tint[2] * g];
      if (side > 0) b.quad(mat, a, c, d, e, [uv(a, j), uv(c, j), uv(d, j + 1), uv(e, j + 1)], tt);
      else b.quad(mat, c, a, e, d, [uv(c, j), uv(a, j), uv(e, j + 1), uv(d, j + 1)], tt);
    }
    if (holes.length) for (let i = 1; i < W / 0.45; i++) {
      const u = (i * 0.45) / W;
      if (holes.some(([hu, , hr]) => Math.abs(u - hu) * W < hr + 0.5)) b.beam('wood', [x0 + W * u, y(u, 0) - 0.1, zm + side * half], [x0 + W * u, y(u, 1) - 0.1, zm], 0.07, 0.11, [0.5, 0.46, 0.42]);
    }
    const e = P(0, 0), f = P(nx, 0);
    if (!cut) b.beam('pale', [e[0], e[1] - 0.05, e[2]], [f[0], f[1] - 0.05, f[2]], 0.12, 0.1, [0.3, 0.3, 0.3]);
  }
  for (let i = 0; i < nx; i++) if (!r.chance(0.07)) {
    const a = i / nx, c = (i + 1) / nx;
    b.beam(mat, [x0 + W * a, y(a, 1) + 0.02, zm], [x0 + W * c, y(c, 1) + 0.02, zm], 0.2, 0.2, [0.7 * tint[0], 0.7 * tint[1], 0.7 * tint[2]], Math.PI / 4);
  }
  return (u) => y(u, 1);
}

export function chimney(b, x, y, z, h, r, tint) {
  b.box('brick', x, y + h / 2 - 0.8, z, 0.95, h + 1.6, 0.6, null, tint);
  b.box('brick', x, y + h, z, 1.08, 0.16, 0.73, null, tint);
  for (const o of [-0.25, 0.25]) if (!r.chance(0.25)) b.tube('clay', x + o, y + h + 0.06, z, 0.13, 0.1, r.range(0.35, 0.6), 9, [0.9, 0.85, 0.75]);
}

/** One whole building. Returns the wall areas where ivy can climb. */
export function house(b, p, signs) {
  const r = rng(p.seed), W = p.w, D = p.depth, wallMat = WALL_OF[p.wall], tint = p.paint || r.pick(GRIME);
  b.frame(frameAt(p.x, p.y, p.z, p.dx, p.dz));
  const top0 = STOREY.ground, H = top0 + (p.storeys - 1) * STOREY.upper + (p.storeys === 3 ? -0.15 : 0.15) + (p.tall || 0);
  const jet = p.jetty || 0, fancy = p.dist < 45 || !!p.listed;
  const ivy = [];
  // ground floor
  const groundOpen = [];
  if (!p.shop) {
    const dx = r.chance(0.5) ? W * 0.2 : W * 0.72;
    groundOpen.push({ x0: dx, x1: dx + 0.95, y0: 0.1, y1: 2.15, door: true });
    const wx = dx < W / 2 ? W * 0.62 : W * 0.3;
    groundOpen.push({ x0: wx - 0.6, x1: wx + 0.6, y0: 0.9, y1: 2.25 });
  }
  if (p.enter) Object.assign(groundOpen[0], CLUB_DOOR), Object.assign(groundOpen[1], { x0: W * 0.62, x1: W * 0.62 + 1.2 });
  const shopHole = p.shop ? [{ x0: 0.3, x1: W - 0.3, y0: -0.3, y1: top0 - 0.3 }] : [];
  const low = p.wall === 'timber' ? 'plaster' : wallMat;
  b.wall(low, 0, W, -1.6, top0, 0, [...groundOpen, ...shopHole], tint);
  b.wall('stone', 0, W, -1.6, 0.35, 0.05, [...groundOpen, ...shopHole], [0.75, 0.73, 0.7]);
  b.quad('stone', [0, 0.35, 0.05], [W, 0.35, 0.05], [W, 0.35, 0], [0, 0.35, 0], undefined, [0.7, 0.7, 0.7]);
  for (const o of groundOpen) o.door ? doorInto(b, o, 0, r, low, tint) : windowInto(b, o, 0, r, { wallMat: low, boarded: r.chance(0.65), bars: [2, 4], tint });
  if (p.shop) shopfront(b, 0, W, top0, 0, r, p, signs);
  else if (p.wall === 'timber') timbers(b, 0, W, 0.35, top0, 0, groundOpen, r, false);
  if (p.wall !== 'timber' && !p.shop) b.box('stone', W / 2, top0, 0.03, W, 0.14, 0.1, null, [0.85, 0.82, 0.78]);
  // upper floors
  const open = [], n = p.windows || (W < 5.2 ? 1 : Math.max(2, Math.round(W / 2.5)));
  for (let s = 1; s < p.storeys; s++) {
    const y0 = top0 + (s - 1) * STOREY.upper + 0.62, wh = s === 2 ? 1.15 : p.wall === 'timber' ? 1.15 : 1.5, ww = p.wall === 'timber' ? 1.25 : 0.95;
    for (let i = 0; i < n; i++) { const cx = (W * (i + 0.5)) / n; open.push({ x0: cx - ww / 2, x1: cx + ww / 2, y0, y1: y0 + wh, s }); }
  }
  b.wall(wallMat, 0, W, top0, H, jet, open, tint);
  if (jet) {
    b.quad('darkwood', [0, top0, 0], [W, top0, 0], [W, top0, jet], [0, top0, jet], undefined, [0.4, 0.38, 0.35]);
    for (let x = 0.15; x < W; x += 0.42) b.box('darkwood', x, top0 - 0.09, jet / 2, 0.13, 0.17, jet + 0.1, null, [0.4, 0.37, 0.33]);
    for (const x of [0, W]) b.quad(wallMat, x ? [x, top0, jet] : [x, top0, 0], x ? [x, top0, 0] : [x, top0, jet], x ? [x, H, 0] : [x, H, jet], x ? [x, H, jet] : [x, H, 0], undefined, tint);
  }
  for (const o of open) {
    windowInto(b, o, jet, r, { wallMat, boarded: p.boarded || r.chance(0.28), bars: p.wall === 'timber' ? [3, 3] : [3, 4], tint });
    if (p.wall === 'brick' || p.wall === 'whitebrick') b.box('stone', (o.x0 + o.x1) / 2, o.y1 + 0.12, jet + 0.015, o.x1 - o.x0 + 0.3, 0.24, 0.06, null, [0.9, 0.86, 0.8]);
  }
  if (p.wall === 'timber') for (let s = 1; s < p.storeys; s++) timbers(b, 0, W, top0 + (s - 1) * STOREY.upper, s === p.storeys - 1 ? H : top0 + s * STOREY.upper, jet, open.filter((o) => o.s === s), r, fancy && r.chance(0.6));
  if (p.quoins || (p.wall === 'plaster' && p.storeys === 3)) for (let y = 0.5; y < H; y += 0.42) for (const x of [0.17, W - 0.17]) b.box('stone', x, y, jet + 0.01, 0.34, 0.36, 0.06, null, [0.95, 0.92, 0.85]);
  if (p.steps) for (const o of groundOpen) if (o.door) for (let i = 0; i < 3; i++) b.box('stone', (o.x0 + o.x1) / 2, 0.02 - i * 0.13, 0.35 + i * 0.27, 1.5 + i * 0.3, 0.14, 0.7, null, [0.8, 0.78, 0.74]);
  if (p.steps) for (const o of groundOpen) if (o.door) { // flat hood on brackets
    const x = (o.x0 + o.x1) / 2; b.box('pale', x, o.y1 + 0.28, 0.3, 1.5, 0.12, 0.6, null, [0.8, 0.78, 0.72]);
    for (const s of [-0.6, 0.6]) b.box('pale', x + s, o.y1 + 0.08, 0.15, 0.1, 0.3, 0.26, null, [0.8, 0.78, 0.72]);
  }
  if (p.sign === 'dog') { b.beam('iron', [W * 0.42, top0 + 0.95, 0], [W * 0.42, top0 + 0.95, 1.25], 0.05); b.box('pale', W * 0.42, top0 + 0.42, 0.75, 0.05, 0.85, 0.75, [0, 0, 0.09], [0.12, 0.12, 0.12]); }
  // sides, back, gables
  const rise = Math.min(4.2, (D / 2) * 1.02), apex = H + rise, zm = (jet - D) / 2;
  for (const x of [0, W]) {
    const f = x ? -1 : 1, P = (y, z) => [x, y, z], q = (a, c, d, e) => (f > 0 ? b.quad(wallMat, a, c, d, e, undefined, tint) : b.quad(wallMat, c, a, e, d, undefined, tint));
    q(P(-1.6, -D), P(-1.6, 0), P(H, 0), P(H, -D));
    q(P(H, -D), P(H, jet), P(apex - (p.sag || 0.08) * 0.1 - 0.04, zm), P(apex - 0.04, zm));
  }
  if (p.enter || W < 3) b.quad(wallMat, [W, -1.6, -D], [0, -1.6, -D], [0, H, -D], [W, H, -D], undefined, tint);
  else { // the back: plainer than the front, with a yard door, odd windows and all the pipes
    const s = rng(p.seed + 31), home = frameAt(p.x, p.y, p.z, p.dx, p.dz), holes = [], side = s.chance(0.5), dx = side ? 0.7 : W - 1.6; b.frame(home.clone().multiply(frameAt(W, 0, -D, -1, 0)));
    holes.push({ x0: dx, x1: dx + 0.88, y0: 0.08, y1: 2.08, door: true }); if (W > 4) { const x = side ? W * 0.62 : W * 0.2; holes.push({ x0: x, x1: x + 1.05, y0: 1, y1: 2.15 }); }
    for (let k = 1; k < p.storeys; k++) for (let i = 0; i < Math.max(1, Math.round(W / 3.4)); i++) if (!s.chance(0.14)) { const c = (W * (i + 0.5)) / Math.max(1, Math.round(W / 3.4)) + s.range(-0.25, 0.25), small = s.chance(0.3), y = top0 + (k - 1) * STOREY.upper + (small ? 1 : 0.7); holes.push({ x0: c - (small ? 0.3 : 0.48), x1: c + (small ? 0.3 : 0.48), y0: y, y1: y + (small ? 0.85 : 1.2) }); }
    b.wall(wallMat, 0, W, -1.6, H, 0, holes, tint); for (const o of holes) { o.door ? doorInto(b, o, 0, s, wallMat, tint) : windowInto(b, o, 0, s, { wallMat, boarded: s.chance(0.35), bars: [2, s.chance(0.5) ? 2 : 4], tint }); if (wallMat !== 'plaster') b.box(wallMat, (o.x0 + o.x1) / 2, o.y1 + 0.09, 0.012, o.x1 - o.x0 + 0.24, 0.19, 0.04, null, tint.map((v) => v * 0.8)); }
    const px = side ? W * 0.45 : W * 0.55; b.beam('iron', [px, 0, 0.1], [px, H + 0.55, 0.1], 0.1); b.beam('iron', [0.05, H - 0.04, 0.27], [W - 0.05, H - 0.1, 0.27], 0.11, 0.08); b.beam('iron', [0.16, 0, 0.08], [0.16, H - 0.1, 0.16], 0.07); for (let k = 1; k < p.storeys; k++) b.beam('iron', [px, top0 + k * 0.4, 0.1], [px + (side ? 0.9 : -0.9), top0 + k * 0.4 + 0.25, 0.05], 0.05);
    if (s.chance(0.4)) { const x = side ? W - 0.9 : 0.9; b.box('metal', x, 3.1, 0.2, 0.5, 0.5, 0.36, null, [0.5, 0.48, 0.44]); b.beam('metal', [x, 3.35, 0.24], [x, H + 0.4, 0.24], 0.16, 0.16, [0.5, 0.48, 0.44]); }
    b.frame(home);
  }
  if (p.sideWindows) for (const side of [0, W]) {
    b.frame(side ? frameAt(p.x + p.dx * W, p.y, p.z + p.dz * W, p.dz, -p.dx) : frameAt(p.x + p.dz * D, p.y, p.z - p.dx * D, -p.dz, p.dx));
    for (let s = 0; s < p.storeys; s++) for (const cx of [D * 0.3, D * 0.7]) {
      const y0 = s ? top0 + (s - 1) * STOREY.upper + 0.62 : 0.9;
      const o = { x0: cx - 0.5, x1: cx + 0.5, y0, y1: y0 + 1.3 };
      b.quad('void', [o.x0, o.y0, 0.01], [o.x1, o.y0, 0.01], [o.x1, o.y1, 0.01], [o.x0, o.y1, 0.01]);
      windowInto(b, o, 0.15, r, { wallMat: 'pale', boarded: r.chance(0.5), bars: [2, 4], tint: [0.6, 0.6, 0.55] });
    }
    b.frame(frameAt(p.x, p.y, p.z, p.dx, p.dz));
  }
  const ridge = roof(b, p.roof, p.first ? -0.18 : 0, p.last ? W + 0.18 : W, jet, -D, H, rise, r, { sag: p.sag || 0.07, hole: p.hole || 0, tint, cut: p.cross ? (x, s, k) => s > 0 && k < 0.05 : undefined });
  const slope = (jet + D) / 2;
  if (p.dormers) for (let i = 0; i < p.dormers; i++) dormer(b, (W * (i + 0.5)) / p.dormers, H + rise * 0.24 - 0.12, jet - slope * 0.24, rise / slope, p, r, tint);
  if (p.pediment) {
    const w = Math.min(5, W * 0.34), x = W / 2, y = H - 0.1, z = jet + 0.12;
    b.tri('pale', [x - w / 2, y, z], [x + w / 2, y, z], [x, y + w * 0.27, z], [0.8, 0.77, 0.7]);
    b.box('pale', x, y, z, w + 0.3, 0.16, 0.3, null, [0.85, 0.82, 0.75]);
    for (const s of [-1, 1]) b.beam('pale', [x + s * (w / 2 + 0.15), y, z], [x, y + w * 0.3, z], 0.16, 0.3, [0.85, 0.82, 0.75]);
    for (const s of [-1, 1]) b.quad(p.roof, ...(s < 0 ? [[x - w / 2, y, z], [x, y + w * 0.29, z], [x, y + w * 0.29, z - 1.6], [x - w / 2, y, z - 1.6]] : [[x + w / 2, y, z - 1.6], [x, y + w * 0.29, z - 1.6], [x, y + w * 0.29, z], [x + w / 2, y, z]]), undefined, tint);
  }
  if (p.gable || p.cross) { // front-facing gable, or a cross-wing whose whole front is one
    const gw = p.cross ? Math.min(W - 0.25, rise / 0.56) : Math.min(3.6, W * 0.5), gx = W / 2, gy = H + gw * 0.55, back = p.cross ? zm - 0.1 : zm;
    b.quad('plaster', [gx - gw / 2, H - 0.05, jet + 0.03], [gx + gw / 2, H - 0.05, jet + 0.03], [gx, gy, jet + 0.03], [gx, gy, jet + 0.03], undefined, tint);
    for (const s of [-1, 1]) {
      const e = [gx + s * (gw / 2 + 0.25), H - 0.28, jet + 0.3], t = [gx, gy + 0.03, jet + 0.3], t2 = [gx, gy + 0.03, back], e2 = [gx + s * (gw / 2 + 0.25), H - 0.28, back];
      const L = Math.hypot(gw / 2, gw * 0.55), uv = [[0, 0], [0, L], [jet - back, L], [jet - back, 0]];
      s > 0 ? b.quad(p.roof, e, e2, t2, t, [uv[0], uv[3], uv[2], uv[1]], tint) : b.quad(p.roof, e2, e, t, t2, [uv[3], uv[0], uv[1], uv[2]], tint);
      b.beam('darkwood', [e[0], e[1], jet + 0.31], [gx, gy, jet + 0.31], 0.2, 0.06, [0.45, 0.42, 0.38]);
      b.beam('darkwood', [gx + s * gw * 0.22, H, jet + 0.05], [gx, gy - 0.5, jet + 0.05], 0.13, 0.05, [0.45, 0.42, 0.38]);
    }
    b.box('darkwood', gx, (H + gy) / 2, jet + 0.05, 0.16, gy - H, 0.06, null, [0.45, 0.42, 0.38]);
    if (p.cross) for (let i = -3; i <= 3; i++) if (i) { const x = (i * gw) / 8, y = (gy - H) * (1 - Math.abs(x) / (gw / 2)) - 0.1; if (y > 0.3) b.box('darkwood', gx + x, H + y / 2, jet + 0.055, 0.14, y, 0.06, null, [0.3, 0.28, 0.25]); }
  }
  const stacks = [], stack = (x, y, h) => { chimney(b, x, y, zm, h, r, tint); stacks.push([x, y + h, zm]); };
  if (r.chance(0.8)) stack(0.55, ridge(0.05), r.range(1.1, 1.7));
  if (p.storeys === 3 || r.chance(0.4)) stack(W - 0.55, ridge(0.95), r.range(1, 1.5));
  fittings(b, frameAt(p.x, p.y, p.z, p.dx, p.dz), rng(p.seed + 77), { W, D, H, storeys: p.storeys, front: jet, doors: groundOpen.filter((o) => o.door), open: [...groundOpen, ...open, ...(p.shop ? [{ x0: 0, x1: W, y0: 0, y1: top0 + 0.1 }] : [])], ends: [!!p.first && !p.sideWindows, !!p.last && !p.sideWindows], stacks, old: true, gutter: !p.gable && !p.cross && !p.pediment, mat: wallMat, tint });
  // drainpipe, half off its brackets
  const px = W - 0.12, lean = r.chance(0.3) ? r.range(0.1, 0.5) : 0;
  b.beam('iron', [px - lean, 0.1, jet + 0.1 + lean * 0.4], [px, H - 0.2, jet + 0.12], 0.08);
  if (p.label) nameBoard(b, signs, p.label, W / 2, top0 + 0.32, jet + 0.06, W - 0.8);
  if (p.plate) { const s = signs.get(p.plate), w = (0.24 * s.w) / s.h; b.quad('sign', [W - w - 0.5, top0 + 0.12, jet + 0.05], [W - 0.5, top0 + 0.12, jet + 0.05], [W - 0.5, top0 + 0.36, jet + 0.05], [W - w - 0.5, top0 + 0.36, jet + 0.05], s.uv); }
  if (p.ivy) ivy.push({ m: frameAt(p.x, p.y, p.z, p.dx, p.dz), w: W, h: H, z: jet, foot: jet ? 0 : null, amount: p.ivy, open: [...open, ...groundOpen, ...(p.shop ? [{ x0: 0.8, x1: W - 0.8, y0: 0, y1: top0 - 0.9 }] : [])], seed: p.seed });
  return ivy;
}

/** Small gabled window standing on the front slope of a roof. (y, z) is the middle of its sill. */
export function dormer(b, x, y, z, pitch, p, r, tint) {
  const w = 1.15, h = 1.05, back = z - (h + 0.35) / pitch - 0.2, peak = y + h + 0.5, wall = p.wall === 'brick' ? 'slate' : 'plaster';
  const o = { x0: x - w / 2 + 0.12, x1: x + w / 2 - 0.12, y0: y + 0.12, y1: y + h - 0.06 };
  b.wall('pale', x - w / 2, x + w / 2, y - 0.25, y + h, z, [o], [0.7, 0.68, 0.62]);
  windowInto(b, o, z, r, { wallMat: 'pale', boarded: r.chance(0.3), bars: [2, 3], tint: [0.7, 0.68, 0.62] });
  b.tri('pale', [x - w / 2, y + h, z], [x + w / 2, y + h, z], [x, peak, z], [0.62, 0.6, 0.55]);
  for (const s of [-1, 1]) {
    const u = x + (s * w) / 2, c = [[u, y - 0.25, z], [u, y - 0.25, back], [u, y + h, back], [u, y + h, z]];
    s > 0 ? b.quad(wall, ...c, undefined, tint) : b.quad(wall, c[1], c[0], c[3], c[2], undefined, tint);
    const e = [x + s * (w / 2 + 0.16), y + h - 0.12, z + 0.16], t = [x, peak + 0.04, z + 0.16], t2 = [x, peak + 0.04, back - 0.7], e2 = [e[0], e[1], back - 0.1], L = 0.9, d = z - back;
    s > 0 ? b.quad(p.roof, e, e2, t2, t, [[0, 0], [d, 0], [d, L], [0, L]], tint) : b.quad(p.roof, e2, e, t, t2, [[d, 0], [0, 0], [0, L], [d, L]], tint);
    b.beam('pale', [e[0], e[1] - 0.03, z + 0.17], [x, peak, z + 0.17], 0.1, 0.05, [0.6, 0.58, 0.52]);
  }
}

export function houseCollider(p) {
  const cx = p.w / 2, cz = -p.depth / 2 + 0.06;
  return { x: p.x + p.dx * cx - p.dz * cz, z: p.z + p.dz * cx + p.dx * cz, dx: p.dx, dz: p.dz, hx: p.w / 2, hz: p.depth / 2 + 0.06, y0: p.y - 3, y1: p.y + 9 };
}

/** File a house's walls: one solid block, unless it has a room to go into. */
export function houseSolids(p, terrain, physics) { p.enter ? clubSolids(p, terrain, physics) : physics.addBox(houseCollider(p)); }
