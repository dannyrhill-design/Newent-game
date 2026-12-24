import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { LOOKS } from '../world/town.js';
import { frameAt } from './batch.js';
import { LAKESIDE } from './lakeside.js';
import { STREET, bloom, fittings } from './street.js';
import { house, nameBoard, roof, chimney, curtains } from './houses.js';
import { gothic, finial, headstone } from './church.js';
import { SAVED, either, worn } from '../world/saved.js';

const WHITE = [0.98, 0.97, 0.92], SOOT = [0.16, 0.15, 0.15];

/** Plain white window of an estate house: a casement or two, often smashed, boarded or screened. */
function casement(b, o, z, r, { mat, tint, fate, lit }) {
  if (SAVED) { fate = 'left'; lit = false; }
  const { x0, x1, y0, y1 } = o, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, f = z - 0.06, t = 0.06;
  b.reveal(mat, o, z, 0.1, tint);
  if (fate === 'steel' || (fate !== 'burnt' && worn(r, 0.04))) { // council steel screen, punched with holes
    b.quad('sheet', [x0 - 0.05, y0 - 0.05, z + 0.03], [x1 + 0.05, y0 - 0.05, z + 0.03], [x1 + 0.05, y1 + 0.05, z + 0.03], [x0 - 0.05, y1 + 0.05, z + 0.03], undefined, [0.6, 0.62, 0.62]);
    for (const x of [x0, x1]) b.box('metal', x, cy, z + 0.03, 0.05, h + 0.1, 0.05, null, [0.5, 0.5, 0.5]); return;
  }
  b.darkness(o, z, 0.7); if (SAVED) curtains(b, o, z - 0.17, o.x0 * 3.1 + o.y0 + z);
  const g = r.range(0.7, 0.95), paint = fate === 'burnt' ? SOOT : [WHITE[0] * g, WHITE[1] * g, WHITE[2] * g * 0.94], n = w > 1.5 ? 3 : w > 0.75 ? 2 : 1;
  b.box('pale', cx, y1 - t / 2, f, w, t, 0.06, null, paint); b.box('pale', cx, y0 + t / 2, f, w, t, 0.06, null, paint);
  for (let i = 0; i <= n; i++) b.box('pale', Math.min(x1 - t / 2, Math.max(x0 + t / 2, x0 + (w * i) / n)), cy, f, t, h, 0.06, null, paint);
  if (n > 1 && h > 0.9) b.box('pale', x0 + w / n / 2, y1 - h * 0.28, f, w / n, 0.045, 0.05, null, paint);
  b.box('concrete', cx, y0 - 0.04, z + 0.03, w + 0.12, 0.07, 0.16, null, fate === 'burnt' ? SOOT : [0.8, 0.78, 0.74]);
  if (lit) b.quad('ember', [x0, y0, z - 0.4], [x1, y0, z - 0.4], [x1, y1, z - 0.4], [x0, y1, z - 0.4]);
  for (let i = 0; i < n; i++) {
    const a = x0 + (w * i) / n, c = x0 + (w * (i + 1)) / n, k = r.range(0.4, 1.1), s = r.range(-0.005, 0.005);
    if (worn(r, fate === 'burnt' ? 0.75 : lit ? 0 : 0.2)) { if (r.chance(0.5)) b.tri('glass', [a, y0, f], [c, y0, f], [r.chance(0.5) ? a : c, y0 + h * r.range(0.3, 0.8), f]); continue; }
    b.quad('glass', [a, y0, f + s], [c, y0, f - s], [c, y1, f - s], [a, y1, f + s], undefined, [k, k, k]);
  }
  if (worn(r, 0.45) && fate !== 'burnt') for (const s of [-1, 1]) if (r.chance(0.8)) { // curtains left half drawn
    const cw = w * r.range(0.12, 0.5), e = s < 0 ? x0 : x1, drop = r.range(0, 0.25) * h, k = r.range(0.06, 0.2), q = [e, e - s * cw].sort((m, v) => m - v);
    b.quad('pale', [q[0], y0 + (s < 0 ? 0 : drop), z - 0.17], [q[1], y0 + (s < 0 ? drop : 0), z - 0.17], [q[1], y1, z - 0.17], [q[0], y1, z - 0.17], undefined, [k, k * 0.92, k * 0.86]);
  }
  if (worn(r, fate === 'boarded' ? 0.85 : 0.1)) { // chipboard sheet screwed over the hole
    const v = r.range(0.55, 0.9), slip = r.chance(0.15) ? r.range(-0.2, 0.2) : 0; b.box('wood', cx, cy - Math.abs(slip) * 0.6, z + 0.03, w + 0.14, h + 0.1, 0.025, [0, 0, slip], [v, v * 0.92, v * 0.78]);
  }
}

function frontDoor(b, o, z, r, { mat, tint, fate }) {
  if (SAVED) fate = 'left';
  const { x0, x1, y0, y1 } = o, w = x1 - x0, h = y1 - y0;
  b.reveal(mat, o, z, 0.12, tint); b.darkness(o, z, 1.1);
  b.box('concrete', (x0 + x1) / 2, y0 - 0.05, z + 0.2, w + 0.35, 0.14, 0.7, null, [0.75, 0.74, 0.7]);
  if (fate === 'steel') { b.quad('sheet', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], undefined, [0.6, 0.62, 0.62]); return; }
  if (worn(r, 0.08)) return; // no door left
  const ajar = worn(r, 0.2) ? r.range(0.2, 1.1) : 0, c = r.pick(either([WHITE, [0.42, 0.2, 0.18], [0.24, 0.34, 0.28], [0.25, 0.3, 0.42], [0.55, 0.4, 0.26]], [WHITE, [0.85, 0.16, 0.13], [0.14, 0.5, 0.32], [0.16, 0.34, 0.75], [0.95, 0.68, 0.2]])), cs = Math.cos(ajar), sn = Math.sin(ajar);
  b.box('pale', x0 + (cs * w) / 2, y0 + h / 2, z - 0.09 - (sn * w) / 2, w, h, 0.045, [0, ajar, 0], fate === 'burnt' ? SOOT : c);
  const p = (u, y) => [x0 + cs * u, y, z - 0.09 - sn * u + 0.026];
  if (r.chance(0.6)) b.quad('glass', p(w * 0.22, y0 + h * 0.55), p(w * 0.78, y0 + h * 0.55), p(w * 0.78, y0 + h * 0.9), p(w * 0.22, y0 + h * 0.9));
  if (fate === 'boarded' && r.chance(0.6)) for (const a of [0.45, -0.4]) b.box('wood', (x0 + x1) / 2, y0 + h * 0.55, z + 0.03, w * 1.45, 0.16, 0.03, [0, 0, a]);
}

function garageDoor(b, o, z, r) {
  const { x0, x1, y0, y1 } = o, up = worn(r, 0.14) ? r.range(0.25, 0.8) * (y1 - y0) : 0, c = r.pick(either([WHITE, [0.4, 0.42, 0.42], [0.3, 0.36, 0.32], [0.42, 0.28, 0.24]], [WHITE, [0.8, 0.84, 0.86], [0.3, 0.6, 0.48], [0.75, 0.3, 0.24]])), n = Math.round((x1 - x0) / 0.2);
  b.darkness(o, z, 2.4);
  b.quad('sheet', [x0, y0 + up, z - 0.06], [x1, y0 + up, z - 0.06], [x1, y1, z - 0.06], [x0, y1, z - 0.06], undefined, c);
  for (let i = 1; i < n; i += 2) b.box('sheet', x0 + ((x1 - x0) * i) / n, (y0 + up + y1) / 2, z - 0.05, 0.05, y1 - y0 - up - 0.1, 0.02, null, [c[0] * 0.85, c[1] * 0.85, c[2] * 0.85]);
}

/** Terrace, semi, detached house or bungalow from an outline. Returns the walls where ivy can climb. */
function estateHouse(b, p) {
  const r = rng(p.seed), L = LOOKS[p.look], burnt = p.fate === 'burnt', g = r.range(0.86, 1.04), mat = p.wallMat || L.wall, tint = (p.tint || L.tint).map((v) => (burnt ? v * 0.62 : v * g)), W = p.w, D = p.depth, n = p.units, U = W / n;
  const G = 2.55, H = G * p.storeys + 0.12, two = p.storeys === 2, base = frameAt(p.x, p.y, p.z, p.dx, p.dz), rearM = frameAt(p.x + p.dx * W - p.nx * D, p.y, p.z + p.dz * W - p.nz * D, -p.dx, -p.dz);
  const upper = L.upper && two && !p.wallMat ? L.upper : null, ut = upper && L.upperTint.map((v) => (burnt ? v * 0.4 : v * g)), rise = (D / 2) * L.pitch, ivy = [], doors = []; let front;
  for (const back of [false, true]) {
    b.frame(back ? rearM : base);
    const open = []; if (!back) front = open;
    for (let u = 0; u < n; u++) {
      const x = (back ? n - 1 - u : u) * U, flip = (u % 2 === 1) === back, X = (a, c) => (flip ? { x0: x + U - c, x1: x + U - a } : { x0: x + a, x1: x + c }), lit = p.ember === u, wide = U > 8.6;
      const at = U * 0.62; // the door, where the garden path arrives
      if (!back) {
        const s = x + at + 0.2, d = { x0: s, x1: s + 0.92, y0: 0.06, y1: 2.12, door: true }; open.push(d); doors.push(d);
        if (wide) open.push({ x0: x + 0.5, x1: x + 2.9, y0: 0.02, y1: 2.15, garage: true }, { x0: x + 3.5, x1: x + Math.min(at - 0.3, 5.3), y0: 0.85, y1: 2.12 }); else open.push({ x0: x + at * 0.16, x1: x + at * 0.86, y0: 0.8, y1: 2.12, lit });
        if (two) { open.push({ x0: x + U * 0.1, x1: x + U * 0.1 + Math.min(1.9, U * 0.34), y0: G + 0.85, y1: G + 2.05 }, { x0: x + U * 0.62, x1: x + U * 0.62 + Math.min(1.2, U * 0.26), y0: G + 0.85, y1: G + 2.05, lit: lit && r.chance(0.5) }); }
        else if (U > 9.5) open.push({ x0: x + at + 1.6, x1: x + U - 0.6, y0: 0.85, y1: 2.1 });
      } else {
        open.push({ ...X(U * 0.08, U * 0.08 + Math.min(2.2, U * 0.4)), y0: 0.06, y1: 2.1, patio: true }, { ...X(U * 0.6, U * 0.6 + Math.min(1.3, U * 0.3)), y0: 1.02, y1: 2.12 });
        if (two) open.push({ ...X(U * 0.1, U * 0.1 + Math.min(1.7, U * 0.34)), y0: G + 0.85, y1: G + 2.05 }, { ...X(U * 0.66, U * 0.66 + 0.6), y0: G + 1.05, y1: G + 2.05 });
      }
    }
    const lowT = upper ? G + 0.02 : H;
    b.wall(mat, 0, W, -2.2, lowT, 0, open.filter((o) => upper ? o.y0 < G : true), tint);
    if (upper) { b.wall(upper, 0, W, G + 0.02, H, 0.05, open.filter((o) => o.y0 > G), ut); b.quad('pale', [0, G, 0], [W, G, 0], [W, G + 0.02, 0.05], [0, G + 0.02, 0.05], undefined, [0.4, 0.4, 0.4]); }
    if (L.plinth) b.wall('concrete', 0, W, -2.2, 0.28, 0.035, open.filter((o) => o.y0 < 0.2), [0.42, 0.41, 0.4]);
    for (const o of open) {
      const z = upper && o.y0 > G ? 0.05 : 0, look = { mat: z ? upper : mat, tint: z ? ut : tint, fate: p.fate, lit: o.lit };
      o.door ? frontDoor(b, o, z, r, look) : o.garage ? (b.reveal(look.mat, o, z, 0.1, look.tint), garageDoor(b, o, z, r)) : casement(b, o, z, r, look);
      if (L.bands && !o.door) b.box(mat === 'brick' ? 'concrete' : 'brick', (o.x0 + o.x1) / 2, o.y1 + 0.1, z + 0.01, o.x1 - o.x0 + 0.25, 0.18, 0.04, null, burnt ? SOOT : [0.86, 0.8, 0.7]);
      if (burnt && !o.garage) b.quad(z ? upper : mat, [o.x0 - 0.1, o.y1, z + 0.012], [o.x1 + 0.1, o.y1, z + 0.012], [o.x1 + 0.3, Math.min(H, o.y1 + 0.9), z + 0.012], [o.x0 - 0.3, Math.min(H, o.y1 + 0.9), z + 0.012], undefined, [0.05, 0.05, 0.05]);
    }
    b.box('pale', W / 2, H - 0.12, upper ? 0.24 : 0.2, W + 0.1, 0.2, 0.03, null, burnt ? SOOT : [0.8, 0.79, 0.74]); // fascia
    b.box('iron', W / 2 + r.range(-0.2, 0.2), H - 0.07, 0.3, W + 0.1, 0.09, 0.1, [0, 0, worn(r, 0.2) ? r.range(-0.05, 0.05) : 0]);
    b.beam('iron', [W - 0.2, 0, 0.1], [W - 0.2 + (worn(r, 0.2) ? 0.5 : 0), H - 0.1, 0.12], 0.07);
    if (p.ivy && (back || r.chance(0.6))) ivy.push({ m: back ? rearM : base, w: W, h: H, z: upper ? 0.05 : 0, amount: p.ivy, open, seed: p.seed + (back ? 9 : 0) });
  }
  b.frame(base);
  // gable ends, with the odd small window
  for (const x of [0, W]) {
    const q = (a, c, d, e) => (x ? b.quad(mat, c, a, e, d, undefined, tint) : b.quad(mat, a, c, d, e, undefined, tint));
    q([x, -2.2, -D], [x, -2.2, 0], [x, H, 0], [x, H, -D]);
    q([x, H, -D], [x, H, 0], [x, H + rise - 0.06, -D / 2], [x, H + rise - 0.06, -D / 2]);
    if (r.chance(0.6)) { b.frame(x ? frameAt(p.x + p.dx * W, p.y, p.z + p.dz * W, p.dz, -p.dx) : frameAt(p.x + p.dz * D, p.y, p.z - p.dx * D, -p.dz, p.dx)); const o = { x0: D * 0.5, x1: D * 0.5 + 0.65, y0: two ? G + 1 : 1.1, y1: two ? G + 2 : 2.1 }; b.quad('void', [o.x0, o.y0, 0.008], [o.x1, o.y0, 0.008], [o.x1, o.y1, 0.008], [o.x0, o.y1, 0.008]); casement(b, o, 0.09, r, { mat: 'pale', tint: [0.7, 0.7, 0.66], fate: p.fate }); b.frame(base); }
  }
  const rt = L.roofTint.map((v) => (burnt ? v * 0.55 : v * g)), ridge = roof(b, L.roof, -0.22, W + 0.22, 0, -D, H, rise, r, { sag: burnt ? 0.5 : r.range(0.02, 0.09), hole: burnt ? 1.6 : r.chance(0.12) ? r.range(0.2, 0.7) : 0, tint: rt, cell: burnt ? 0.6 : 1.3, ny: burnt ? 8 : 4, over: 0.3 });
  const stacks = []; if (L.chimney) for (let u = 0; u < n; u += 2) if (r.chance(L.chimney)) { const x = Math.min(W - 0.6, Math.max(0.6, n > 1 ? (u + 1) * U : 0.6)), h = r.range(0.7, 1.1); chimney(b, x, ridge(0.5) - 0.2, -D / 2, h, r, tint); stacks.push([x, ridge(0.5) - 0.2 + h, -D / 2]); }
  if (!stacks.length) for (let u = 0; u < n; u++) stacks.push([(u + 0.3) * U, ridge(0.5) - 0.1, -D / 2 - 0.33]);
  for (const o of doors) { // porch
    const c = (o.x0 + o.x1) / 2, paint = burnt ? SOOT : [0.75, 0.74, 0.7];
    if (L.porch === 'slab') { b.box('concrete', c, 2.42, 0.42, 1.7, 0.12, 0.9, null, [0.6, 0.59, 0.56]); if (r.chance(0.5)) b.beam('iron', [c + 0.75, 0, 0.8], [c + 0.75, 2.4, 0.8], 0.05); }
    else if (L.porch === 'lean') { const w = Math.min(2.3, U * 0.42), e = Math.min(W - w / 2, Math.max(w / 2, c)); b.quad(L.roof, [e - w / 2, 2.3, 0.95], [e + w / 2, 2.3, 0.95], [e + w / 2, 2.85, 0.02], [e - w / 2, 2.85, 0.02], undefined, rt); b.box('pale', e, 2.27, 0.95, w, 0.14, 0.04, null, paint); for (const s of [-1, 1]) b.beam('pale', [e + s * (w / 2 - 0.05), 2.28, 0.9], [e + s * (w / 2 - 0.05), 1.75, 0.02], 0.07, 0.07, paint); }
    else { for (const s of [-1, 1]) { const q = [[c + s * 0.95, 2.35, 0.85], [c + s * 0.95, 2.35, 0], [c, 2.95, 0], [c, 2.95, 0.85]]; s > 0 ? b.quad(L.roof, ...q, undefined, rt) : b.quad(L.roof, q[1], q[0], q[3], q[2], undefined, rt); b.beam('pale', [c + s * 0.8, 2.36, 0.8], [c + s * 0.8, 1.8, 0.02], 0.07, 0.07, paint); } b.tri('pale', [c - 0.9, 2.36, 0.8], [c + 0.9, 2.36, 0.8], [c, 2.9, 0.8], paint); }
  }
  fittings(b, base, rng(p.seed + 77), { W, D, H, storeys: p.storeys, front: upper ? 0.05 : 0, doors, open: front, stacks, gutter: false, mat, tint });
  if (r.chance(0.35)) { const x = r.range(0.4, W - 0.4), y = H - 0.5; b.beam('iron', [x, y, 0.02], [x, y, 0.35], 0.03); b.box('metal', x, y + 0.02, 0.4, 0.55, 0.55, 0.03, [-0.35, r.range(-0.7, 0.7), 0.7], [0.5, 0.5, 0.5]); } // satellite dish
  return ivy;
}

/** Garages, sheds and outbuildings. */
function outhouse(b, p) {
  const r = rng(p.seed), W = p.w, D = p.depth, hut = p.kind === 'hut', H = hut ? 1.95 : 2.35, mat = hut ? 'wood' : r.pick(['brick', 'brick', 'concrete']), g = r.range(0.6, 0.95), t = [g, g * 0.95, g * 0.9], flat = !hut && r.chance(0.55), rise = flat ? 0 : W * 0.24;
  b.frame(frameAt(p.x, p.y, p.z, p.dx, p.dz));
  const o = hut ? { x0: W * 0.3, x1: Math.min(W * 0.3 + 0.8, W - 0.2), y0: 0, y1: 1.75 } : { x0: Math.max(0.2, W / 2 - 1.2), x1: Math.min(W - 0.2, W / 2 + 1.2), y0: 0.02, y1: 2.05 };
  b.wall(mat, 0, W, -1.8, H, 0, [o], t); b.reveal(mat, o, 0, 0.1, t);
  if (hut) { b.darkness(o, 0, 1); if (r.chance(0.7)) b.box('door', (o.x0 + o.x1) / 2, 0.87, -0.05, o.x1 - o.x0, 1.75, 0.04, null, t); } else garageDoor(b, o, 0, r);
  b.quad(mat, [W, -1.8, -D], [0, -1.8, -D], [0, H, -D], [W, H, -D], undefined, t); b.quad(mat, [0, -1.8, -D], [0, -1.8, 0], [0, H, 0], [0, H, -D], undefined, t); b.quad(mat, [W, -1.8, 0], [W, -1.8, -D], [W, H, -D], [W, H, 0], undefined, t);
  if (flat) { b.box('lead', W / 2, H + 0.05, -D / 2, W + 0.3, 0.16, D + 0.3, [r.range(-0.02, 0.02), 0, 0], [0.55, 0.55, 0.55]); return; }
  b.tri(mat, [0, H, 0], [W, H, 0], [W / 2, H + rise, 0], t); b.tri(mat, [W, H, -D], [0, H, -D], [W / 2, H + rise, -D], t);
  for (const s of [-1, 1]) { const x = s < 0 ? -0.15 : W + 0.15, y = H - 0.06, a = [x, y, 0.15], c = [x, y, -D - 0.15], d = [W / 2, H + rise + 0.03, -D - 0.15], e = [W / 2, H + rise + 0.03, 0.15], m = hut ? 'lead' : 'slate'; s > 0 ? b.quad(m, a, c, d, e, undefined, [0.6, 0.58, 0.56]) : b.quad(m, c, a, e, d, undefined, [0.6, 0.58, 0.56]); }
}

/** Flat-roofed public building: school blocks, health centre, supermarket. */
function block(b, p) {
  const r = rng(p.seed), H = p.storeys * 3.2 + 0.4, t = [0.92, 0.84, 0.76], panel = r.pick([[0.3, 0.4, 0.5], [0.52, 0.5, 0.42], [0.36, 0.44, 0.38]]);
  for (const [x, z, dx, dz, w] of around(p)) {
    b.frame(frameAt(x, p.y, z, dx, dz)); const n = Math.max(1, Math.round(w / 3.4)), open = [], cell = w / n;
    for (let s = 0; s < p.storeys; s++) for (let i = 0; i < n; i++) if (w > 4 && !r.chance(0.12)) open.push(s === 0 && i === Math.floor(n / 2) ? { x0: i * cell + cell / 2 - 0.95, x1: i * cell + cell / 2 + 0.95, y0: 0.05, y1: 2.3, door: true } : { x0: i * cell + 0.3, x1: (i + 1) * cell - 0.3, y0: s * 3.2 + 1, y1: s * 3.2 + 2.6 });
    b.wall('brick', 0, w, -2.4, H, 0, open, t);
    for (const o of open) { casement(b, o, 0, r, { mat: 'concrete', tint: [0.7, 0.7, 0.68], fate: r.chance(0.2) ? 'boarded' : 'left' }); if (!o.door) b.box('pale', (o.x0 + o.x1) / 2, o.y0 - 0.42, 0.01, o.x1 - o.x0, 0.66, 0.04, null, panel); }
    b.box('concrete', w / 2, H - 0.2, 0.12, w + 0.24, 0.5, 0.3, null, [0.62, 0.61, 0.58]);
    for (let i = 0; i <= n; i += 2) b.box('concrete', Math.min(w - 0.15, i * cell + 0.15), H / 2 - 0.4, 0.05, 0.28, H - 0.2, 0.12, null, [0.7, 0.69, 0.66]);
  }
  b.frame(frameAt(p.x, p.y, p.z, p.dx, p.dz)); b.quad('lead', [0, H - 0.05, 0], [p.w, H - 0.05, 0], [p.w, H - 0.05, -p.depth], [0, H - 0.05, -p.depth], undefined, [0.4, 0.4, 0.4]);
}

/** The four walls of an outline as [x, z, dx, dz, width], each running left to right as seen from outside. */
const around = (p) => { const { x, z, dx, dz, nx, nz, w, depth: d } = p; return [[x, z, dx, dz, w], [x + dx * w, z + dz * w, -nx, -nz, d], [x + dx * w - nx * d, z + dz * w - nz * d, -dx, -dz, w], [x - nx * d, z - nz * d, nx, nz, d]]; };

/** Steel-clad industrial shed with roller doors. */
function works(b, p) {
  const r = rng(p.seed), H = p.height - 1, t = r.pick([[0.42, 0.48, 0.5], [0.5, 0.52, 0.48], [0.32, 0.4, 0.36], [0.56, 0.54, 0.5]]), rise = Math.min(2.4, p.depth * 0.09);
  around(p).forEach(([x, z, dx, dz, w], side) => {
    b.frame(frameAt(x, p.y, z, dx, dz)); const open = [], n = side % 2 ? 0 : Math.min(4, Math.floor(w / 9));
    for (let i = 0; i < n; i++) { const c = (w * (i + 0.5)) / n; open.push({ x0: c - 2, x1: c + 2, y0: 0.02, y1: Math.min(4, H - 0.6) }); }
    b.wall('brick', 0, w, -2.6, 1.2, 0.04, open, [0.85, 0.76, 0.7]); b.wall('sheet', 0, w, 1.2, H, 0, open, t);
    for (let u = 0.6; u < w; u += Math.max(1.2, w / 40)) if (!open.some((o) => u > o.x0 - 0.1 && u < o.x1 + 0.1)) b.box('sheet', u, (H + 1.2) / 2, 0.02, 0.09, H - 1.2, 0.07, null, [t[0] * 0.9, t[1] * 0.9, t[2] * 0.9]);
    for (const o of open) garageDoor(b, o, 0.03, r);
    if (side % 2) b.tri('sheet', [0, H, 0], [w, H, 0], [w / 2, H + rise, 0], t);
    b.box('sheet', w / 2, H, 0.08, w + 0.2, 0.3, 0.16, null, [0.4, 0.4, 0.4]);
  });
  b.frame(frameAt(p.x, p.y, p.z, p.dx, p.dz)); const W = p.w, D = p.depth;
  b.quad('sheet', [-0.1, H, 0.1], [W + 0.1, H, 0.1], [W + 0.1, H + rise, -D / 2], [-0.1, H + rise, -D / 2], undefined, [0.36, 0.37, 0.38]); b.quad('sheet', [W + 0.1, H, -D - 0.1], [-0.1, H, -D - 0.1], [-0.1, H + rise, -D / 2], [W + 0.1, H + rise, -D / 2], undefined, [0.36, 0.37, 0.38]);
}

/** Small Victorian chapel, its pointed windows and door in the gable that faces the road. */
function chapel(b, p) {
  const r = rng(p.seed), front = p.w <= p.depth, W = front ? p.w : p.depth, D = front ? p.depth : p.w, H = 4.6, rise = (W / 2) * 1.05, [x, z, dx, dz] = front ? [p.x, p.z, p.dx, p.dz] : around(p)[3];
  const long = { x: x - dz * 0 , z, dx, dz }; b.frame(frameAt(long.x, p.y, long.z, dx, dz)); const S = p.tint || [1, 0.95, 0.86], M = p.mat || 'stone';
  b.wall(M, 0, W, -2.2, H, 0, [], S); b.tri(M, [0, H, 0], [W, H, 0], [W / 2, H + rise, 0], S);
  if (p.porch) { // gabled brick porch with its double doors
    const w = 3, d = 1.3, e = 2.7, t = 4.5; b.wall(M, W / 2 - w / 2, W / 2 + w / 2, -2.2, e, d, [], S); b.tri(M, [W / 2 - w / 2, e, d], [W / 2 + w / 2, e, d], [W / 2, t, d], S);
    for (const s of [-1, 1]) { const x = W / 2 + (s * w) / 2, q = [[x, -2.2, d], [x, -2.2, 0], [x, e, 0], [x, e, d]], f = [[x + s * 0.2, e - 0.24, d + 0.2], [x + s * 0.2, e - 0.24, 0], [W / 2, t + 0.05, 0], [W / 2, t + 0.05, d + 0.2]]; s > 0 ? b.quad(M, ...q, undefined, S) : b.quad(M, q[1], q[0], q[3], q[2], undefined, S); s > 0 ? b.quad('slate', ...f) : b.quad('slate', f[1], f[0], f[3], f[2]); }
    b.m.multiply(new THREE.Matrix4().makeTranslation(0, 0, d)); gothic(b, W / 2, 0.1, 1.7, 2.7, 1, 'void'); for (const s of [-1, 1]) b.box('door', W / 2 + s * 0.42, 1.05, -0.06, 0.8, 2, 0.05, [0, s * 0.12, 0], [1.1, 0.8, 0.5]); b.frame(frameAt(long.x, p.y, long.z, dx, dz));
  } else gothic(b, W / 2, 0.1, 1.7, 2.9, 1, 'void'); gothic(b, W / 2, p.porch ? 5.1 : 3.9, p.porch ? 1.3 : Math.min(2.2, W * 0.4), p.porch ? 1.7 : 3, p.porch ? 1 : 2); if (W > 7) for (const s of [0.2, 0.8]) gothic(b, W * s, 1.4, 1, 2.6, 1); finial(b, W / 2, H + rise, -0.1);
  for (const s of [1, -1]) { b.frame(frameAt(x + (s > 0 ? dx * W : 0) + (s > 0 ? 0 : dz * D), p.y, z + (s > 0 ? dz * W : 0) + (s > 0 ? 0 : -dx * D), s > 0 ? dz : -dz, s > 0 ? -dx : dx)); b.wall(M, 0, D, -2.2, H, 0, [], S); const n = Math.max(1, Math.round(D / 3.6)); for (let i = 0; i < n; i++) gothic(b, (D * (i + 0.5)) / n, 1.5, 1, 2.5, 1); }
  b.frame(frameAt(x + dx * W + dz * D, p.y, z + dz * W - dx * D, -dx, -dz)); b.wall(M, 0, W, -2.2, H, 0, [], S); b.tri(M, [0, H, 0], [W, H, 0], [W / 2, H + rise, 0], S);
  b.frame(frameAt(x + dx * W, p.y, z + dz * W, dz, -dx)); roof(b, 'slate', -0.1, D + 0.1, 0, -W, H, rise, r, { hole: 0.25, sag: 0.12, cell: 1, ny: 5 });
}

/** The old court and police station: striped brick, a steep gable with a round window, a low range beside it with an arched porch. */
function court(b, p) {
  const r = rng(p.seed), W = p.w, D = p.depth, T = [1.08, 0.78, 0.66], INK = [0.2, 0.2, 0.24], H = 3.5, gw = Math.min(8.6, W * 0.32), gx = W - 4 - gw / 2, G = 4.6, rise = gw * 0.86, base = frameAt(p.x, p.y, p.z, p.dx, p.dz), open = [], n = 5, run = gx - gw / 2;
  for (let i = 0; i < n; i++) { const c = (run * (i + 0.5)) / n; open.push(i === 2 ? { x0: c - 0.75, x1: c + 0.75, y0: 0.05, y1: 2.5, door: true } : { x0: c - 0.75, x1: c + 0.75, y0: 0.9, y1: 2.4 }); }
  around(p).forEach(([x, z, dx, dz, w], side) => {
    b.frame(frameAt(x, p.y, z, dx, dz)); b.wall('brick', 0, w, -2.4, H, 0, side ? [] : open, T); for (const y of [0.9, 1.7, 2.6]) for (const [a, c] of side ? [[0, w]] : [[0, open[0].x0], ...open.slice(1).map((o, i) => [open[i].x1, o.x0])]) b.box('brick', (a + c) / 2, y, 0.005, c - a, 0.16, 0.03, null, INK);
    if (side % 2) b.tri('brick', [0, H, 0], [w, H, 0], [w / 2, H + D * 0.46, 0], T); else if (side) for (let i = 1; i < w / 4; i++) { const o = { x0: i * 4 - 0.6, x1: i * 4 + 0.6, y0: 1, y1: 2.4 }; b.quad('void', [o.x0, o.y0, 0.01], [o.x1, o.y0, 0.01], [o.x1, o.y1, 0.01], [o.x0, o.y1, 0.01]); casement(b, o, 0.09, r, { mat: 'pale', tint: [0.7, 0.68, 0.62], fate: 'left' }); }
  });
  b.frame(base); for (const o of open) { o.door ? frontDoor(b, o, 0, r, { mat: 'stone', tint: [0.9, 0.86, 0.78], fate: 'boarded' }) : casement(b, o, 0, r, { mat: 'stone', tint: [0.9, 0.86, 0.78], fate: 'left' }); b.box('stone', (o.x0 + o.x1) / 2, o.y1 + 0.13, 0.02, 1.9, 0.26, 0.08, null, [0.95, 0.9, 0.8]); }
  roof(b, 'clay', -0.25, W + 0.25, 0, -D, H, D * 0.46, r, { sag: 0.08, tint: [0.85, 0.75, 0.7], cell: 1, ny: 5 });
  const gable = (x, w, h, up, z) => { // a gable standing forward of the range, its roof running back
    const a = x - w / 2, c = x + w / 2; b.wall('brick', a, c, -2.4, h, z, [], T); b.tri('brick', [a, h, z], [c, h, z], [x, h + up, z], T);
    for (const s of [-1, 1]) { const e = x + (s * w) / 2, q = [[e, -2.4, z], [e, -2.4, 0], [e, h, 0], [e, h, z]], f = [[e + s * 0.3, h - 0.5, z + 0.35], [e + s * 0.3, h - 0.5, -D * 0.5], [x, h + up + 0.05, -D * 0.5], [x, h + up + 0.05, z + 0.35]]; s > 0 ? b.quad('brick', ...q, undefined, T) : b.quad('brick', q[1], q[0], q[3], q[2], undefined, T); s > 0 ? b.quad('clay', ...f, undefined, [0.85, 0.75, 0.7]) : b.quad('clay', f[1], f[0], f[3], f[2], undefined, [0.85, 0.75, 0.7]); b.beam('darkwood', [e + s * 0.3, h - 0.5, z + 0.36], [x, h + up + 0.02, z + 0.36], 0.24, 0.07, [0.4, 0.3, 0.26]); }
  };
  gable(gx, gw, G, rise, 1.4); const z = 1.4; for (const y of [0.9, 1.7, 3.6, 4.4]) b.box('brick', gx, y, z + 0.005, gw, 0.16, 0.03, null, INK); for (const y of [5.6, 8.6]) { const w = gw * (1 - (y - G) / rise); if (w > 0.6) b.box('brick', gx, y, z + 0.005, w, 0.16, 0.03, null, INK); }
  const R = 1.25, cy = G + rise * 0.34, ring = (i, k) => [gx + Math.cos((i / 20) * 6.283) * k, cy + Math.sin((i / 20) * 6.283) * k];
  for (let i = 0; i < 20; i++) { const [ax, ay] = ring(i, R), [bx, by] = ring(i + 1, R), [cx, dy] = ring(i + 1, R + 0.28), [ex, ey] = ring(i, R + 0.28); b.quad('stone', [ax, ay, z + 0.05], [ex, ey, z + 0.05], [cx, dy, z + 0.05], [bx, by, z + 0.05], undefined, [0.95, 0.9, 0.8]); b.tri('void', [gx, cy, z + 0.02], [ax, ay, z + 0.02], [bx, by, z + 0.02]); b.tri('glass', [gx, cy, z + 0.03], [ax, ay, z + 0.03], [bx, by, z + 0.03]); }
  for (const up of [1, -1]) for (let i = 0; i < 3; i++) { const at = (k) => { const a = (k / 3) * 6.283 + (up * Math.PI) / 2; return [gx + Math.cos(a) * R, cy + Math.sin(a) * R, z + 0.06]; }; b.beam('pale', at(i), at(i + 1), 0.09, 0.05, [0.9, 0.88, 0.8]); }
  for (const s of [-1, 1]) gothic(b, gx + s * gw * 0.24, 1.5, 0.75, 2.1, 1); gothic(b, gx, G + rise * 0.68, 0.45, 0.9, 1, 'void');
  const px = (open[2].x0 + open[2].x1) / 2; for (const s of [-1, 1]) b.box('stone', px + s * 1, 1.3, 0.3, 0.35, 2.7, 0.7, null, [0.95, 0.9, 0.8]); b.tri('stone', [px - 1.4, 2.7, 0.62], [px + 1.4, 2.7, 0.62], [px, 4.5, 0.62], [0.95, 0.9, 0.8]); for (const s of [-1, 1]) { const f = [[px + s * 1.6, 2.5, 0.75], [px + s * 1.6, 2.5, -0.6], [px, 4.6, -2.4], [px, 4.6, 0.75]]; s > 0 ? b.quad('clay', ...f) : b.quad('clay', f[1], f[0], f[3], f[2]); }
  for (const u of [0.1, 0.38, 0.55]) chimney(b, W * u, H + D * 0.4, -D / 2, 2.1, r, T);
}

/** Our Lady of Lourdes: golden brick under one big roof, plain windows in pairs, glazed west front. */
function lourdes(b, p) {
  const r = rng(p.seed), W = p.w, D = p.depth, H = 3.4, rise = D * 0.5, t = [1.12, 0.92, 0.58];
  around(p).forEach(([x, z, dx, dz, w], side) => {
    b.frame(frameAt(x, p.y, z, dx, dz)); const open = [];
    if (side % 2 === 0) for (let i = 0; i < 5; i++) for (const s of [-0.75, 0.75]) open.push({ x0: (w * (i + 0.5)) / 5 + s - 0.4, x1: (w * (i + 0.5)) / 5 + s + 0.4, y0: 1, y1: 2.9 });
    else if (side === 1) { open.push({ x0: w / 2 - 2.4, x1: w / 2 - 0.9, y0: 0.05, y1: 3 }, { x0: w / 2 - 0.8, x1: w / 2 + 0.8, y0: 0.05, y1: 2.3, door: true }, { x0: w / 2 + 0.9, x1: w / 2 + 2.4, y0: 0.05, y1: 3 }); }
    b.wall('brick', 0, w, -2.4, H, 0, open, t); if (side % 2) { b.tri('brick', [0, H, 0], [w, H, 0], [w / 2, H + rise, 0], t); b.box('darkwood', w / 2, H + rise * 0.45, 0.08, 0.2, 2.6, 0.1); b.box('darkwood', w / 2, H + rise * 0.55, 0.08, 1.4, 0.2, 0.1); }
    for (const o of open) casement(b, o, 0, r, { mat: 'brick', tint: t, fate: 'left', lit: side === 0 && o.x0 > w * 0.8 });
  });
  b.frame(frameAt(p.x, p.y, p.z, p.dx, p.dz)); roof(b, 'slate', -0.4, W + 0.4, 0, -D, H, rise, r, { hole: 0.2, tint: [0.62, 0.54, 0.46], cell: 1.2, ny: 6, over: 0.6 });
}

export function building(b, p, signs) {
  if (p.label && p.kind !== 'old') { const big = p.kind === 'block' || p.kind === 'works'; b.frame(frameAt(p.x, p.y, p.z, p.dx, p.dz)); nameBoard(b, signs, p.label, p.w / 2, big ? 2.75 : 2.62, 0.16, p.w - 0.6, big ? 0.6 : 0.4); }
  if (p.kind === 'old') return p.plots.flatMap((q) => house(b, q, signs));
  if (p.kind === 'estate') return estateHouse(b, p);
  ({ hut: outhouse, garage: outhouse, block, works, chapel, court, rc: lourdes })[p.kind](b, p); return [];
}

/** One panel of fence, wall or railing. */
export function barrier(b, q) {
  const r = rng(q.seed), { w, h } = q, g = r.range(0.5, 0.95); b.frame(frameAt(q.x, q.y, q.z, q.dx, q.dz));
  if (q.type === 'wall') { const hh = q.down ? h * 0.4 : h; b.box('brick', 0, hh / 2 - 0.4, 0, w + 0.01, hh + 0.8, 0.22, null, [0.85, 0.76, 0.7]); if (!q.down) b.box('concrete', 0, h + 0.03, 0, w + 0.02, 0.07, 0.3, [0, 0, r.range(-0.01, 0.01)], [0.7, 0.69, 0.66]); return; }
  if (q.type === 'rail') { for (let i = 0; i < 9; i++) if (!worn(r, 0.08)) b.box('iron', -w / 2 + ((i + 0.5) * w) / 9, h / 2, 0, 0.02, h, 0.02); for (const y of [0.15, h - 0.1]) b.box('iron', 0, y, 0, w, 0.03, 0.03); b.box('stone', 0, -0.1, 0, w, 0.4, 0.25, null, [0.7, 0.68, 0.64]); return; }
  b.box('wood', -w / 2, h / 2 - 0.2, 0, 0.09, h + 0.45, 0.09, [r.range(-0.05, 0.05), 0, r.range(-0.03, 0.03)], [g * 0.8, g * 0.78, g * 0.74]);
  if (q.type === 'picket') { for (let i = 0; i < 9; i++) if (!worn(r, 0.16) && !q.down) { const k = either(r.range(0.5, 0.9), 1.15); b.box('pale', -w / 2 + ((i + 0.5) * w) / 9, h * 0.47, 0.03, 0.09, h * 0.94, 0.02, [0, 0, r.range(-0.06, 0.06)], [k, k, k * 0.94]); } for (const y of [0.25, h - 0.25]) if (!q.down) b.box('pale', 0, y, 0, w, 0.07, 0.04, null, either([0.6, 0.6, 0.56], [1.1, 1.1, 1.06])); return; }
  if (q.down) { b.box('wood', 0, 0.1, 0.8, w - 0.1, 0.03, h - 0.1, [r.range(0.02, 0.1), r.range(-0.2, 0.2), 0], [g * 0.7, g * 0.68, g * 0.62]); return; }
  const lean = worn(r, 0.15) ? r.range(-0.14, 0.14) : 0;
  for (let i = 0; i < 6; i++) { if (worn(r, 0.05)) continue; const k = (SAVED ? 1.1 : g) * r.range(0.85, 1.1), u = -w / 2 + ((i + 0.5) * w) / 6; b.quad('wood', [u - w / 12, 0.02, 0.02], [u + w / 12, 0.02, 0.02], [u + w / 12, h, 0.02 + lean], [u - w / 12, h, 0.02 + lean], [[0, u], [0, u + 0.3], [h, u + 0.3], [h, u]], [k, k * 0.96, k * 0.88]); b.quad('wood', [u + w / 12, 0.02, -0.01], [u - w / 12, 0.02, -0.01], [u - w / 12, h, lean - 0.01], [u + w / 12, h, lean - 0.01], [[0, u], [0, u + 0.3], [h, u + 0.3], [h, u]], [k, k * 0.96, k * 0.88]); }
  for (const y of [0.35, h - 0.3]) b.box('wood', 0, y, -0.03 + (lean * y) / h, w, 0.07, 0.04, null, [g * 0.7, g * 0.68, g * 0.62]);
}

/** Steel street light with an outreach arm. Returns where its bulb hangs. */
export function column(b, l) {
  b.frame(frameAt(l.x, l.y, l.z, l.dx, l.dz)); const lean = l.glow === 'dead' && !SAVED ? 0.03 : 0;
  b.tube('metal', 0, -0.2, 0, 0.085, 0.07, 1.3, 8, [0.5, 0.52, 0.5]); b.tube('metal', 0, 1.1, 0, 0.055, 0.045, 4, 8, [0.5, 0.52, 0.5]); b.beam('metal', [0, 5.06, 0], [0.75, 5.3 - lean, 0], 0.05, 0.05, [0.5, 0.52, 0.5]); b.box('metal', 0.95, 5.32 - lean, 0, 0.6, 0.1, 0.2, [0, 0, 0.1], [0.42, 0.43, 0.42]);
  return new THREE.Vector3(0.97, 5.24, 0).applyMatrix4(b.m);
}

const ramp = (b, q) => { const { w, y0, y1 } = q, h = w / 2, a = y0 - q.y, c = y1 - q.y; b.quad('concrete', [-h, a, 1.5], [h, c, 1.5], [h, c, -1.5], [-h, a, -1.5], undefined, [0.6, 0.6, 0.57]); for (const s of [1, -1]) { const p = [[-h, a - 1.2, s * 1.5], [h, a - 1.2, s * 1.5], [h, c, s * 1.5], [-h, a, s * 1.5]]; b.quad('brick', ...(s > 0 ? p : [p[1], p[0], p[3], p[2]])); } };

/** Bins, boards, graves, playground things, platforms. Returns anything that moves by itself. */
export function prop(b, q, terrain, plates) {
  const r = rng(q.seed || 3), y = q.y ?? terrain.height(q.x, q.z), dx = q.dx ?? Math.cos(q.a || 0), dz = q.dz ?? Math.sin(q.a || 0); b.frame(frameAt(q.x, y, q.z, dx, dz));
  const post = (x0, y0, z0, x1, y1, z1, w = 0.06, mat = 'metal', t = [0.5, 0.42, 0.36]) => b.beam(mat, [x0, y0, z0], [x1, y1, z1], w, w, t);
  if (LAKESIDE[q.kind]) LAKESIDE[q.kind](b, q, terrain, plates, y, r); else if (STREET[q.kind]) STREET[q.kind](b, q, terrain, plates, y, r);
  else if (q.kind === 'bin') { const c = r.pick([[0.12, 0.13, 0.13], [0.12, 0.22, 0.15], [0.3, 0.16, 0.12]]); if (q.over && !SAVED) { b.box('pale', 0, 0.28, 0, 1, 0.55, 0.52, [0, 0, 0.03], c); b.box('pale', 0.62, 0.12, 0.1, 0.5, 0.04, 0.5, [0, 0.3, 0.12], c); for (let i = 0; i < 4; i++) b.box('void', 0.8 + r() * 0.7, 0.1, r.range(-0.5, 0.5), 0.3, 0.2, 0.28, [0, r() * 3, 0]); } else { b.box('pale', 0, 0.52, 0, 0.55, 0.95, 0.6, null, c, 1.12); b.box('pale', 0, 1.02, 0.02, 0.62, 0.06, 0.7, [r.range(-0.06, 0.02), 0, 0], c); } }
  else if (q.kind === 'board') { b.m.multiply(new THREE.Matrix4().makeRotationZ(SAVED ? 0 : q.lean)); b.box('wood', 0, 1.2, 0, 0.08, 2.8, 0.08); b.box('pale', 0.42, 2.1, 0.05, 0.8, 0.6, 0.03, null, [0.72, 0.7, 0.62]); b.box('red', 0.42, 2.24, 0.07, 0.66, 0.16, 0.01); }
  else if (q.kind === 'grave') { const g = r.range(0.45, 0.85); headstone(b, r, [g, g * 0.98, g * 0.9]); }
  else if (q.kind === 'edging') { const h = (u) => terrain.height(q.x + dx * u, q.z + dz * u) - y, e = q.w / 2, g = r.range(0.5, 0.8), c = [g, g * 0.92, g * 0.8]; b.beam('wood', [-e, h(-e) + 0.05, 0], [e, h(e) + 0.05 + r.range(0, 0.03), r.range(-0.03, 0.03)], 0.06, 0.2, c, Math.PI / 2); b.box('wood', e - 0.1, h(e) + 0.06, 0, 0.09, 0.3, 0.12, null, c); }
  else if (q.kind === 'waymark') { const t = [0, r.range(-1, 1), r.range(-0.07, 0.07)]; b.box('wood', 0, 0.36, 0, 0.13, 1.1, 0.13, t, [0.72, 0.66, 0.56]); b.box('pale', 0, 0.78, 0, 0.145, 0.09, 0.145, t, [1, 0.98, 0.9]); }
  else if (q.kind === 'bench') { const c = () => { const g = r.range(0.55, 0.85) * either(1, 1.4); return [g, g * 0.92, g * 0.82]; }; for (const u of [-0.65, 0.65]) { b.box('iron', u, 0.2, 0.18, 0.06, 0.5, 0.06); b.box('iron', u, 0.42, -0.2, 0.06, 0.95, 0.06, [-0.12, 0, 0]); b.box('iron', u, 0.42, 0, 0.06, 0.05, 0.46); } for (const w of [-0.14, 0, 0.14]) b.box('wood', 0, 0.46, w, 1.7, 0.04, 0.125, null, c()); for (const [h, w] of [[0.64, -0.225], [0.8, -0.245]]) b.box('wood', 0, h, w, 1.7, 0.12, 0.035, [-0.12, 0, 0], c()); }
  else if (q.kind === 'plate') { b.m.multiply(new THREE.Matrix4().makeRotationZ(SAVED ? 0 : q.lean)); const s = plates.get(q.name), h = 0.17, w = (h * s.w) / s.h; for (const u of [-w * 0.35, w * 0.35]) b.box('metal', u, 0.3, -0.03, 0.05, 0.9, 0.04, null, [0.3, 0.3, 0.3]); b.box('metal', 0, 0.62, -0.01, w + 0.04, h + 0.04, 0.02, null, [0.4, 0.4, 0.4]); b.quad('plates', [-w / 2, 0.62 - h / 2, 0.004], [w / 2, 0.62 - h / 2, 0.004], [w / 2, 0.62 + h / 2, 0.004], [-w / 2, 0.62 + h / 2, 0.004], s.uv); }
  else if (q.kind === 'goal') { const c = [0.75, 0.75, 0.72]; for (const s of [-1, 1]) post(s * 3.6, -0.1, 0, s * 3.6, 2.44, 0, 0.1, 'metal', c); post(-3.6, 2.44, 0, 3.6, 2.4, 0, 0.1, 'metal', c); }
  else if (q.kind === 'slide') { for (const s of [-0.3, 0.3]) { post(s, 0, 0, s, 2.7, 0); post(s, 0, -0.9, s, 2.0, -0.1); } for (let i = 1; i < 7; i++) post(-0.3, i * 0.28, -0.9 + i * 0.12, 0.3, i * 0.28, -0.9 + i * 0.12, 0.04); b.quad('metal', [-0.28, 0.35, 3], [0.28, 0.35, 3], [0.28, 1.95, 0], [-0.28, 1.95, 0], undefined, [0.75, 0.75, 0.75]); for (const s of [-0.3, 0.3]) b.beam('metal', [s, 0.48, 3], [s, 2.1, 0], 0.03, 0.2, [0.5, 0.2, 0.16]); post(0, 0, 2.9, 0, 0.35, 2.9); }
  else if (q.kind === 'platform') {
    b.box('brick', 0, -0.95, 0, q.w + 0.01, 1.9, 2.8, null, [0.62, 0.52, 0.48]); b.box('concrete', 0, -0.05, 0, q.w + 0.01, 0.1, 3, [0, 0, 0], [0.55, 0.54, 0.5]); b.box('pale', 0, 0.003, -q.s * 1.2, q.w, 0.01, 0.12, null, [0.7, 0.7, 0.62]);
    if (q.seat) { b.box('wood', 0, 0.45, q.s * 0.7, 1.7, 0.05, 0.4); b.box('wood', 0, 0.8, q.s * 0.92, 1.7, 0.3, 0.04, [0, 0, 0.05]); for (const u of [-0.7, 0.7]) b.box('iron', u, 0.22, q.s * 0.7, 0.06, 0.45, 0.4); }
    if (q.sign) { const s = plates.get('NEWENT'), h = 0.42, w = (h * s.w) / s.h, f = -q.s; for (const u of [-w * 0.42, w * 0.42]) b.box('wood', u, 1.1, q.s * 1.1, 0.1, 2.3, 0.1); b.box('wood', 0, 1.9, q.s * 1.1, w + 0.2, h + 0.16, 0.05, [0, 0, 0.03]); const zz = q.s * 1.1 + f * 0.035, P = (u, v) => [f * u, 1.9 + v + f * u * 0.03, zz]; b.quad('plates', P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), s.uv); }
  } else if (q.kind === 'ramp') ramp(b, { ...q, y });
  else { // swings and roundabout: part of them moves
    const rope = (w, h) => { const g = new THREE.BufferGeometry(), pos = []; const box = (x, yy, z, sx, sy, sz) => { const m = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); m.translate(x, yy, z); pos.push(...m.attributes.position.array); }; for (const s of [-w / 2, w / 2]) box(s, -h / 2, 0, 0.018, h, 0.018); box(0, -h, 0, w + 0.06, 0.04, 0.2); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
    const movers = [], small = q.kind === 'garden-swing', H = small ? 2 : 2.4, half = small ? 0.9 : 1.9;
    if (q.kind === 'roundabout') { b.tube('metal', 0, 0, 0, 0.08, 0.08, 1.1, 8, [0.4, 0.4, 0.4]); const g = new THREE.CylinderGeometry(1.3, 1.3, 0.08, 14); movers.push({ geometry: g, y: 0.32, spin: true }); }
    else { for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) post(s * half, -0.05, z * (small ? 0.8 : 1), s * half, H, 0, 0.07); post(-half, H, 0, half, H, 0, 0.07); for (const u of small ? [0] : [-0.9, 0.9]) movers.push({ geometry: rope(0.5, H - 0.55), x: u, y: H, phase: r() * 6 }); }
    return movers.map((m) => ({ ...m, frame: b.m.clone() }));
  }
  return null;
}
