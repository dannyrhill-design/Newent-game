import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { CHURCH as C, CHURCHYARD, TREES, EVERGREENS, LAMPS } from '../world/layout.js';
import { beside } from '../world/streets.js';
import { Batch, frameAt } from './batch.js';
import { roof } from './houses.js';
import { walls, lantern, churchFittings } from './interiors.js';
import { SAVED, worn } from '../world/saved.js';
import { SOLID } from './octopus.js';
import { CHANCEL_ARCH, NIGHTS, painted, roll, soften, twist, vaults } from './chapel.js';

/**
 * St Mary's: a tall tower and spire on the south side of a wide seventeenth-century
 * nave, with chancel and south chapel gabled to the east. Plan from the mapped
 * outline; heights and details from its listing and photographs (see credits.html).
 *
 * Local frame: x runs east along the nave, +z faces south.
 */
const NAVE = { x0: 0, x1: 21, z0: -23.6, z1: 0, eave: 8.2, rise: 6.2 };
const CHANCEL = { x0: 20.6, x1: 35.4, z0: -17.8, z1: -6.7, eave: 5.6, rise: 5.6 };
const CHAPEL = { x0: 20.6, x1: 31, z0: -6.7, z1: 0, eave: 4.9, rise: 4.1 };
export const HALLS = [NAVE, CHANCEL, CHAPEL]; // eave and rise: the real roof
const TOWER = { x: 8.3, z: 2.3, half: 3.75, top: 18.6 }, SPIRE_TOP = 46;
/** Floor height above the lowest corner, clear of the sloping ground outside, and how thick the walls are. */
const FLOOR = 0.72, T0 = 0.6, INNER = [0.74, 0.7, 0.62];
const DOOR = { y: FLOOR - 0.04, w: 2.2, h: 3.9 }, ARCH = { y: FLOOR, w: 2.1, h: 3.3 };
const SOUTH = [2.1, 15.4, 18.9]; // tall south windows, glazed so the moon falls through them
const STONE = [1, 0.95, 0.86], DRESSED = [1.12, 1.06, 0.95];

export function church(b, terrain, physics) {
  const at = (x, z) => ({ x: C.x + x * C.dx - z * C.dz, z: C.z + x * C.dz + z * C.dx }), r = rng(1679);
  let base = Infinity; for (const [x, z] of [[0, 0], [21, 0], [35, -7], [35, -17], [0, -23], [8, 6]]) { const p = at(x, z); base = Math.min(base, terrain.height(p.x, p.z)); }
  const local = frameAt(C.x, base, C.z, C.dx, C.dz);
  const solid = (x0, x1, z0, z1, top) => physics.addBox({ ...at((x0 + x1) / 2, (z0 + z1) / 2), dx: C.dx, dz: C.dz, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0: base - 3, y1: base + top });
  /** Work in the flat frame of a wall: origin at its left foot, x to the right, facing z. */
  const wall = (x, z, dx, dz, draw) => { b.frame(local.clone().multiply(frameAt(x, 0, z, dx, dz))); draw(); b.frame(local); };
  b.frame(local);

  const T = TOWER, H = T.half;
  const hall = (h, mat, faces, cut = {}) => {
    const w = h.x1 - h.x0, d = h.z1 - h.z0;
    const sides = { s: [h.x0, h.z1, 1, 0, w], n: [h.x1, h.z0, -1, 0, w], e: [h.x1, h.z1, 0, -1, d], w: [h.x0, h.z0, 0, 1, d] };
    for (const [k, [x, z, dx, dz, len]] of Object.entries(sides)) if (cut[k] !== null) wall(x, z, dx, dz, () => {
      const end = k === 'e' || k === 'w';
      pierced(b, 'stone', 0, len, -2, h.eave, 0, cut[k], STONE);
      b.box('stone', len / 2, 0.25, 0.06, len + 0.1, 0.9, 0.2, null, [0.86, 0.82, 0.75]);
      if (end) {
        b.tri('stone', [0, h.eave, 0], [len, h.eave, 0], [len / 2, h.eave + h.rise + 0.25, 0], STONE); b.tri('stone', [len, h.eave, -0.02], [0, h.eave, -0.02], [len / 2, h.eave + h.rise + 0.25, -0.02], INNER);
        for (const s of [0, 1]) b.beam('stone', [s ? len + 0.25 : -0.25, h.eave - 0.05, -0.12], [len / 2, h.eave + h.rise + 0.45, -0.12], 0.3, 0.55, DRESSED); // coping
        finial(b, len / 2, h.eave + h.rise + 0.4, -0.12);
      }
      faces?.[k]?.(len);
    });
    roof(b, mat, h.x0 + 0.1, h.x1 - 0.1, h.z1, h.z0, h.eave, h.rise, r, { sag: 0.1, over: 0.3, hole: h.hole || 0, tint: [0.86, 0.84, 0.82] });
  };
  const tall = (x, mat) => { gothic(b, x, 1.9, 2.3, 5.3, 3, mat); b.box('stone', x, 4.6, 0.02, 2.3, 0.14, 0.16, null, DRESSED); };
  hall({ ...NAVE, hole: 0.2 }, 'slate', {
    s: () => { for (const x of SOUTH) tall(x, 'moonglass'); buttress(b, 13.1, 6.4); },
    n: (w) => { for (let i = 0; i < 4; i++) { tall((w * (i + 0.5)) / 4); if (i) buttress(b, (w * i) / 4, 6.6); } },
    w: (w) => { gothic(b, w / 2, 2.4, 3.6, 7.6, 3); gothic(b, w * 0.2, 2, 2.3, 5, 3); gothic(b, w * 0.8, 2, 2.3, 5, 3); buttress(b, 0.4, 6.8); buttress(b, w - 0.4, 6.8); },
  }, { s: { arches: SOUTH.map((x) => [x, 1.9, 2.3, 5.3]), open: [{ x0: T.x - H, x1: T.x + H, y0: -2, y1: NAVE.eave }] }, e: { arches: [[12.25, FLOOR, CHANCEL_ARCH.w, CHANCEL_ARCH.h]], open: [{ x0: 0.9, x1: 5.9, y0: FLOOR, y1: 4.4 }] } });
  hall(CHANCEL, 'clay', {
    e: (w) => { gothic(b, w / 2, 1.7, 6.2, 7.2, 7); buttress(b, 0.45, 5); buttress(b, w - 0.45, 5); },
    n: (w) => { gothic(b, w * 0.3, 1.8, 1.9, 3.1, 2); gothic(b, w * 0.7, 1.8, 1.9, 3.1, 2); buttress(b, w / 2, 4.6); },
    s: () => gothic(b, 12.6, 2.1, 1.4, 2.6, 2),
  }, { w: null, s: { open: [{ x0: 22 - CHANCEL.x0, x1: 30 - CHANCEL.x0, y0: FLOOR, y1: 3.6 }] } });
  hall(CHAPEL, 'clay', {
    e: (w) => { gothic(b, w / 2, 1.6, 2, 4.7, 3); buttress(b, w - 0.4, 4.2); buttress(b, 0.4, 4.2); },
    s: () => { gothic(b, 2.3, 1.5, 1.9, 3, 2); gothic(b, 8.3, 1.5, 1.9, 3, 2); priestsPorch(b, 5.3); },
  }, { w: null, n: { open: [{ x0: 1, x1: 9, y0: FLOOR, y1: 3.6 }] } });

  // --- tower: three stages, a pointed south door standing open, battlements
  for (const [k, x, z, dx, dz] of [['s', T.x - H, T.z + H, 1, 0], ['n', T.x + H, T.z - H, -1, 0], ['e', T.x + H, T.z + H, 0, -1], ['w', T.x - H, T.z - H, 0, 1]]) wall(x, z, dx, dz, () => {
    const w = H * 2;
    pierced(b, 'stone', 0, w, -2, T.top, 0, k === 's' ? { arches: [[w / 2, DOOR.y, DOOR.w, DOOR.h]] } : k === 'n' ? { arches: [[w / 2, ARCH.y, ARCH.w, ARCH.h]] } : {}, STONE);
    for (const y of [0.55, 7.4, 13.1, T.top - 0.15]) b.box('stone', w / 2, y, 0.05, w + 0.24, 0.24, 0.26, null, DRESSED);
    gothic(b, w / 2, 14, 2, 3.3, 2, 'void'); // belfry
    for (let i = 0; i < 6; i++) b.box('wood', w / 2, 14.3 + i * 0.36, 0.05, 1.8, 0.05, 0.16, [0.6, 0, 0], [0.4, 0.38, 0.35]);
    for (let i = 0; i < 5; i++) b.box('stone', 0.75 + (i * (w - 1.5)) / 4, T.top + 0.95, -0.2, 0.92, 0.75, 0.45, null, DRESSED);
    b.box('stone', w / 2, T.top + 0.3, -0.2, w + 0.1, 0.65, 0.45, null, DRESSED);
    if (k === 'n') arch(b, w / 2, ARCH.y, ARCH.w + 0.2, ARCH.h + 0.12, 0.03, 0.22);
    if (k !== 's') { if (k !== 'n') gothic(b, w / 2, 8.4, 1, 2.4, 1); return; }
    // the door: nested arches round two oak leaves
    for (let i = 0; i < 3; i++) arch(b, w / 2, DOOR.y, 3.1 - i * 0.42, 4.55 - i * 0.3, 0.2 - i * 0.055, 0.24);
    b.door('church', w / 2, DOOR.y, -0.2, DOOR.w, DOOR.h);
    gothic(b, w / 2, 5.75, 0.9, 1.4, 1);
    // clock on its diamond, stopped
    b.box('darkwood', w / 2, 10.3, 0.09, 2.3, 2.3, 0.12, [0, 0, Math.PI / 4], [0.24, 0.24, 0.26]);
    disc(b, 'iron', w / 2, 10.3, 0.17, 0.98); disc(b, 'pale', w / 2, 10.3, 0.18, 0.86, [0.78, 0.74, 0.6]);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; b.box('iron', w / 2 + Math.sin(a) * 0.72, 10.3 + Math.cos(a) * 0.72, 0.19, 0.05, 0.17, 0.02, [0, 0, -a]); }
    for (const [a, l] of [[-0.35, 0.62], [2.9, 0.42]]) b.beam('iron', [w / 2 - Math.sin(a) * 0.1, 10.3 - Math.cos(a) * 0.1, 0.205], [w / 2 + Math.sin(a) * l, 10.3 + Math.cos(a) * l, 0.205], 0.055, 0.02);
  });
  b.quad('lead', [T.x - H, T.top + 0.1, T.z + H], [T.x + H, T.top + 0.1, T.z + H], [T.x + H, T.top + 0.1, T.z - H], [T.x - H, T.top + 0.1, T.z - H], undefined, [0.5, 0.5, 0.52]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // diagonal buttresses in three set-backs
    if (sz < 0) continue;
    for (const [y0, y1, d] of [[-2, 7.4, 1.5], [7.4, 13.1, 1.05], [13.1, 16.6, 0.65]]) {
      const c = Math.SQRT1_2, out = d / 2 - 0.1;
      b.box('stone', T.x + sx * (H + out * c), (y0 + y1) / 2, T.z + sz * (H + out * c), d, y1 - y0, 0.95, [0, -Math.atan2(sz, sx), 0], STONE);
      b.box('stone', T.x + sx * (H + out * c), y1 + 0.12, T.z + sz * (H + out * c), d * 0.8, 0.5, 0.9, [0, -Math.atan2(sz, sx), 0], DRESSED, 0.4);
    }
  }
  // spire: eight tapering faces with two tiers of little gabled lights
  const R0 = 3.35, sy = T.top + 0.1, sh = SPIRE_TOP - sy, tier = 14, ring = (a, t) => [T.x + Math.cos(a) * R0 * (1 - t * 0.985), sy + sh * t, T.z - Math.sin(a) * R0 * (1 - t * 0.985)];
  for (let i = 0; i < 8; i++) {
    const a = ((i - 0.5) * Math.PI) / 4, c = ((i + 0.5) * Math.PI) / 4;
    for (let j = 0; j < tier; j++) { const t = j / tier, u = (j + 1) / tier, g = r.range(0.92, 1.04), wd = (k) => R0 * 0.765 * (1 - k * 0.985) / 2; b.quad('stone', ring(a, t), ring(c, t), ring(c, u), ring(a, u), [[-wd(t), sh * t], [wd(t), sh * t], [wd(u), sh * u], [-wd(u), sh * u]], [g, g * 0.96, g * 0.88]); }
    b.beam('stone', ring(a, 0), ring(a, 0.97), 0.14, 0.14, DRESSED);
    if (i % 2 === 0) for (const [t, s] of [[0.1, 1], [0.42, 0.6]]) {
      const m = (i * Math.PI) / 4, p = ring(m, t), k = R0 * (1 - t) * 0.925;
      b.frame(local.clone().multiply(frameAt(T.x + Math.cos(m) * (k - 0.15), 0, T.z - Math.sin(m) * (k - 0.15), Math.sin(m), Math.cos(m))));
      b.box('stone', 0, p[1] + 0.8 * s, -0.05, 1 * s, 1.7 * s, 0.7 * s, null, DRESSED); pointed(b, 'void', 0, p[1] + 0.15 * s, 0.55 * s, 1.35 * s, 0.35 * s - 0.04);
      b.frame(local);
    }
  }
  b.tube('iron', T.x, SPIRE_TOP - 0.4, T.z, 0.05, 0.03, 2, 6);
  b.box('iron', T.x, SPIRE_TOP + 0.75, T.z, 1, 0.05, 0.05); b.box('iron', T.x, SPIRE_TOP + 0.75, T.z, 0.05, 0.05, 1);
  b.box('iron', T.x + 0.1, SPIRE_TOP + 1.5, T.z, 0.75, 0.4, 0.05, [0, 0.6, 0]);

  // --- inside: a soft Sistine Chapel, drawn straight here and bent by `soften` at the end. The paintings and the bend are in chapel.js
  const F = FLOOR, N = { x0: NAVE.x0 + T0, x1: NAVE.x1 - T0, z0: NAVE.z0 + T0, z1: NAVE.z1 - T0 }, Q = { x0: NAVE.x1, x1: CHANCEL.x1 - T0, z0: CHANCEL.z0 + T0, z1: CHANCEL.z1 - T0 }, K = { x0: NAVE.x1, x1: CHAPEL.x1 - T0, z0: CHAPEL.z0 + T0, z1: CHAPEL.z1 - T0 }, P = { x0: T.x - H + T0, x1: T.x + H - T0, z0: T.z - H + T0, z1: T.z + H - T0 };
  const shell = b; b = shell.inside ||= new Batch(); b.frame(local);
  const lay = (x0, x1, z0, z1) => b.quad('marble', [x0, F, z1], [x1, F, z1], [x1, F, z0], [x0, F, z0], [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]].map((q) => q.map((v) => v / 4.4)), [1, 1, 1]); lay(N.x0, N.x1, N.z0, N.z1); lay(P.x0, P.x1, N.z1, T.z + H); lay(N.x1, Q.x1, Q.z0, Q.z1); lay(N.x1, K.x1, Q.z1, K.z1);
  const plain = [1, 1, 1], WALL = { y0: F - 0.1, y1: 9 }, blank = { n: null, s: null, e: null, w: null }, room = (q) => walls(b, local, q, 'fresco', plain, blank), glass = (...q) => gothic(b, ...q, 'glasswork');
  const GOLD = [1, 0.72, 0.2], CLEAR = 0.16; // how far the painted walls east of the nave stand off its old stone wall, which doesn't bend
  const edged = (on, k, x0, x1, y) => on(k, () => { const p = [[x0, F], [x0, y - 0.2], [x0 + 0.2, y]], n = Math.ceil((x1 - x0) / 0.5); for (let i = 1; i < n; i++) p.push([x0 + 0.2 + ((x1 - x0 - 0.4) * i) / n, y]); p.push([x1 - 0.2, y], [x1, y - 0.2], [x1, F]); b.pipe('gilt', p.map(([x, v]) => [x, v, 0.04]), 0.13, GOLD, 9); }); // a soft gilded roll round an opening, over the joint
  const nave = room(N), wide = CHANCEL_ARCH, side = [{ x0: 17.1, x1: 22.1, y0: F, y1: 4.4 }], column = (x, i) => twist(b, x, F, 7.3, 0.27, 2.2, i);
  nave('s', (w) => {
    painted(b, 's', () => pierced(b, 'fresco', 0, w, WALL.y0, WALL.y1, 0, { open: [{ x0: N.x1 - T.x - H, x1: N.x1 - T.x + H, y0: F - 0.1, y1: WALL.y1 }] }, plain));
    for (const x of SOUTH) glass(N.x1 - x, 1.9, 2.3, 5.3, 3); column(3.25, 1); column(16.4, 2); roll(b, 0, N.x1 - T.x - H, 7.3); roll(b, N.x1 - T.x + H, w, 7.3);
  });
  nave('n', (w) => { painted(b, 'n', () => b.wall('fresco', 0, w, WALL.y0, WALL.y1, 0, [], plain)); const o = (NAVE.x1 - NAVE.x0) / 4; for (let i = 0; i < 4; i++) glass(NAVE.x1 - o * (i + 0.5) - T0, 1.9, 2.3, 5.3, 3); [0.32, o - T0, o * 2 - T0, o * 3 - T0, w - 0.32].forEach(column); roll(b, 0, w, 7.3); });
  nave('w', (w) => { painted(b, 'w', () => b.wall('fresco', 0, w, WALL.y0, 11.2, 0, [], plain)); roll(b, 0, w, F + 0.12, 0.2); });
  nave('e', (w) => { painted(b, 'e', () => pierced(b, 'fresco', 0, w, WALL.y0, 11.2, 0, { arches: [[10.75, F, wide.w, wide.h]], open: side }, plain)); archReveal(b, 'daub', 10.75, F, wide.w, wide.h, 0, T0 + CLEAR, [0.95, 0.35, 0.7]); b.reveal('daub', side[0], 0, T0 + CLEAR, [0.3, 0.75, 0.9]); const p = outline(10.75, F, wide.w, wide.h, 12); b.pipe('gilt', p.map(([x, y]) => [x, y, 0.05]), 0.17, [1, 0.72, 0.2], 9);  });
  edged(nave, 'e', 17.1, 22.1, 4.4);
  vaults(b);
  // chancel and chapel, all of them night sky
  const night = (q, y1, cut) => { const on = room(q); for (const [k, len] of [['n', q.x1 - q.x0], ['s', q.x1 - q.x0], ['e', q.z1 - q.z0], ['w', q.z1 - q.z0]]) if (cut[k] !== null) on(k, () => pierced(b, 'sky', 0, len, F - 0.1, /[ew]/.test(k) ? y1 + 3.4 : y1, 0, cut[k], plain)); return on; };
  const chancel = night({ ...Q, x0: Q.x0 + CLEAR }, 6.1, { s: { open: [{ x0: Q.x1 - 30, x1: Q.x1 - 22, y0: F, y1: 3.42 }] }, w: { arches: [[Q.z1 + 12.25, F, wide.w, wide.h]] } });
  chancel('n', () => { for (const x of [25.04, 30.96]) glass(x - Q.x0 - CLEAR, 1.9, 1.9, 3.1, 2); }); chancel('s', () => { b.reveal('daub', { x0: Q.x1 - 30, x1: Q.x1 - 22, y0: F, y1: 3.42 }, 0, 2 * T0, [0.3, 0.75, 0.9]); glass(Q.x1 - 33.2, 2.1, 1.4, 2.6, 2); });
  const chapel = night({ ...K, x0: K.x0 + CLEAR }, 5.5, { n: { open: [{ x0: 22 - K.x0 - CLEAR, x1: 30 - K.x0 - CLEAR, y0: F, y1: 3.42 }] }, w: { open: [{ x0: K.z1 + 0.9, x1: K.z1 + 5.9, y0: F, y1: 4.4 }] } });
  edged(chancel, 's', Q.x1 - 30, Q.x1 - 22, 3.42); edged(chapel, 'n', 22 - K.x0 - CLEAR, 30 - K.x0 - CLEAR, 3.42); edged(chapel, 'w', K.z1 + 0.9, K.z1 + 5.9, 4.4);
  chancel('w', () => b.pipe('gilt', outline(Q.z1 + 12.25, F, wide.w, wide.h, 12).map(([x, y]) => [x, y, 0.04]), 0.15, GOLD, 9));
  chapel('e', (w) => glass(w / 2, 2.3, 2, 3.8, 3)); chapel('s', () => { for (const x of [2.3, 8.3]) glass(K.x1 - CHAPEL.x0 - x, 1.7, 1.7, 2.8, 2); });
  for (const h of NIGHTS) for (let x = h.x0 + 1.2; x < h.x1 - 0.6; x += 2.3) { const mid = (h.z0 + h.z1) / 2, half = (h.z1 - h.z0) / 2; b.pipe('gilt', Array.from({ length: 49 }, (_, i) => { const t = -Math.cos((i / 48) * Math.PI); return [x, h.spring - 0.06 + h.rise * (1 - Math.abs(t) ** 1.5) * 0.985, mid + t * half * 0.985]; }), 0.09, [1, 0.72, 0.2], 8); }
  // the porch under the tower, with ribs for its vault
  const porch = walls(b, local, { ...P, y0: F - 0.1, y1: 5.5 }, 'stone', INNER, { n: null, s: null }), pw = P.x1 - P.x0;
  porch('s', () => { pierced(b, 'stone', 0, pw, F - 0.1, 5.5, 0, { arches: [[pw / 2, DOOR.y, DOOR.w, DOOR.h]] }, INNER); archReveal(b, 'stone', pw / 2, DOOR.y, DOOR.w, DOOR.h, 0, T0, INNER); });
  porch('n', () => { pierced(b, 'stone', 0, pw, F - 0.1, 5.5, 0, { arches: [[pw / 2, ARCH.y, ARCH.w, ARCH.h]] }, INNER); archReveal(b, 'stone', pw / 2, ARCH.y, ARCH.w, ARCH.h, 0, T0, INNER); });
  nave('s', () => painted(b, 's', () => { b.frame(b.m.clone().multiply(frameAt(0, 0, 1.12, 1, 0))); pierced(b, 'fresco', N.x1 - T.x - H, N.x1 - T.x + H, F - 0.1, WALL.y1, 0, { arches: [[N.x1 - T.x, ARCH.y, ARCH.w, ARCH.h]] }, plain); arch(b, N.x1 - T.x, ARCH.y, ARCH.w + 0.2, ARCH.h + 0.12, 0.03, 0.22); archReveal(b, 'daub', N.x1 - T.x, ARCH.y, ARCH.w, ARCH.h, 0, 0.32, [0.95, 0.35, 0.7]); for (const [x, d] of [[N.x1 - T.x - H, -1], [N.x1 - T.x + H, 1]]) b.quad('fresco', ...(d < 0 ? [[x, F, -1.14], [x, F, 0], [x, WALL.y1, 0], [x, WALL.y1, -1.14]] : [[x, F, 0], [x, F, -1.14], [x, WALL.y1, -1.14], [x, WALL.y1, 0]]), [[x, F], [x + 0.9, F], [x + 0.9, WALL.y1], [x, WALL.y1]], plain); })); // the tower stands a little way into the nave: its face there is painted too
  b.quad('stone', [P.x0, 5.5, P.z0], [P.x1, 5.5, P.z0], [P.x1, 5.5, P.z1], [P.x0, 5.5, P.z1], undefined, [0.6, 0.57, 0.5]);
  const mz = (P.z0 + P.z1) / 2; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) for (let i = 0; i < 6; i++) { const q = (k) => { const a = (k / 6) * Math.PI / 2; return [T.x + sx * (pw / 2) * Math.cos(a), 3.6 + 1.85 * Math.sin(a), mz + sz * (P.z1 - mz) * Math.cos(a)]; }; if (!sx || !sz) { if (i < 4) continue; } b.beam('stone', q(i), q(i + 1), 0.13, 0.13, DRESSED); }
  lantern(b, T.x, 3.6, mz, 1.6); b = shell; b.frame(local); lantern(b, T.x + 1.95, 3, T.z + H + 0.42, 0.25); b.beam('iron', [T.x + 1.95, 3.5, T.z + H], [T.x + 1.95, 3.5, T.z + H + 0.45], 0.035);
  const lights = [...churchFittings(shell.inside, local, F, (x0, x1, z0, z1, y0, y1) => physics.addBox({ ...at((x0 + x1) / 2, (z0 + z1) / 2), dx: C.dx, dz: C.dz, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0: base + F + y0 - 0.3, y1: base + F + y1, seeThrough: true })), [T.x, 3.2, mz, 8]]
    .map(([x, y, z, power]) => ({ ...at(x, z), y: base + y, power, room: "St Mary's Church" })); for (const [z, tint] of [[-15.4, [0.25, 0.9, 1]], [-9, [1, 0.25, 0.75]]]) lights.push({ ...at(28.6, z), y: base + F + 2.6, power: 5, tint, room: "St Mary's Church" }); lights.push({ ...at(T.x + 1.95, T.z + H + 0.55), y: base + 3, power: 3.4 });

  soften(shell.inside, local, (x, z) => Math.max(...HALLS.map((h) => (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1 ? h.eave + h.rise * (1 - Math.abs(2 * z - h.z0 - h.z1) / (h.z1 - h.z0)) - 0.3 : -Infinity))));

  // --- walls you can't walk through, floors you can stand on
  const gapX = (z0, z1, x0, x1, top, holes) => { let x = x0; for (const [a, c] of [...holes, [x1, x1]]) { if (a > x) solid(x, a, z0, z1, top); x = c; } }, gapZ = (x0, x1, z0, z1, top, holes) => { let z = z0; for (const [a, c] of [...holes, [z1, z1]]) { if (a > z) solid(x0, x1, z, a, top); z = c; } };
  const top = NAVE.eave + 4; gapX(NAVE.z0 - 0.2, N.z0, NAVE.x0 - 0.2, NAVE.x1 + 0.2, top, []); gapX(N.z1, NAVE.z1 + 0.2, NAVE.x0 - 0.2, NAVE.x1, top, [[T.x - H, T.x + H]]); gapZ(NAVE.x0 - 0.2, N.x0, NAVE.z0, NAVE.z1, top, []); gapZ(N.x1, NAVE.x1, NAVE.z0, NAVE.z1, top, [[-16.8, -7.7], [-5.9, -0.9]]);
  gapX(CHANCEL.z0 - 0.2, Q.z0, NAVE.x1, CHANCEL.x1 + 0.2, 9, []); gapX(Q.z1, K.z0, NAVE.x1, CHANCEL.x1 + 0.2, 9, [[22, 30]]); gapZ(Q.x1, CHANCEL.x1 + 0.2, CHANCEL.z0, CHANCEL.z1, 9, []);
  gapX(K.z1, CHAPEL.z1 + 0.2, NAVE.x1, CHAPEL.x1 + 0.2, 7, []); gapZ(K.x1, CHAPEL.x1 + 0.2, CHAPEL.z0, CHAPEL.z1 + 0.2, 7, []);
  const dw = DOOR.w / 2, aw = ARCH.w / 2; gapX(P.z1, T.z + H + 0.25, T.x - H - 0.6, T.x + H + 0.6, T.top, [[T.x - dw, T.x + dw]]); gapX(T.z - H, P.z0, T.x - H, T.x + H, T.top, [[T.x - aw, T.x + aw]]); gapZ(T.x - H - 0.6, P.x0, 0, T.z + H, T.top, []); gapZ(P.x1, T.x + H + 0.6, 0, T.z + H, T.top, []); gapZ(T.x - H, P.x0, T.z - H, 0, T.top, []); gapZ(P.x1, T.x + H, T.z - H, 0, T.top, []);
  for (const q of SOLID) solid(...q, 3); // the arms of the octopus
  solid(CHAPEL.x0 + 4.1, CHAPEL.x0 + 6.5, 0, 1.6, 3);
  const rect = (x0, x1, z0, z1) => ({ ...at((x0 + x1) / 2, (z0 + z1) / 2), dx: C.dx, dz: C.dz, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 });
  for (const q of [[NAVE.x0, NAVE.x1, NAVE.z0, NAVE.z1], [P.x0, P.x1, NAVE.z1 - 0.1, T.z + H + 0.05], [NAVE.x1 - 0.1, CHANCEL.x1, CHANCEL.z0, CHANCEL.z1], [NAVE.x1 - 0.1, CHAPEL.x1, CHAPEL.z0 - 0.1, CHAPEL.z1]]) { physics.addFloor({ ...rect(...q), y0: base + F }); physics.addRoom({ name: "St Mary's Church", ...rect(q[0], q[1], q[2], q[3] > 1 ? P.z1 : q[3]), y0: base + F - 0.3, y1: base + 9 }); }
  const door = at(T.x, T.z + H + 0.1), glow = at(CHANCEL.x1 + 0.6, (CHANCEL.z0 + CHANCEL.z1) / 2);
  return { base, floor: base + F, frame: local, inside: { nave: at(17.5, -11.8), porch: at(T.x, mz), chancel: at(29.5, -12.2), chapel: at(23, -3.4) }, lights, door, glow: { ...glow, y: base + 4.5 } };
}

/** A wall with square openings and pointed arches ([x, y, w, h]) cut through it. */
export function pierced(b, mat, x0, x1, y0, y1, z, { open = [], arches = [] } = {}, tint) {
  b.wall(mat, x0, x1, y0, y1, z, [...open, ...arches.map(([x, y, w, h]) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h }))], tint);
  for (const [x, y, w, h] of arches) { // fill the square corners over each arch
    const p = outline(x, y, w, h), n = (p.length - 1) / 2;
    for (let i = 1; i < n; i++) for (const s of [-1, 1]) { const u = (k) => x + s * (x - p[k][0]), e = x + (s * w) / 2, q = [[e, p[i][1], z], [u(i), p[i][1], z], [u(i + 1), p[i + 1][1], z], [e, p[i + 1][1], z]]; s < 0 ? b.quad(mat, ...q, undefined, tint) : b.quad(mat, q[1], q[0], q[3], q[2], undefined, tint); }
  }
}

/** The thickness of the wall round an arch, going back from z. */
export function archReveal(b, mat, x, y, w, h, z, depth, tint) {
  const p = outline(x, y, w, h); for (let i = 1; i < p.length; i++) { const [a, c] = [p[i - 1], p[i]]; b.quad(mat, [...a, z], [...a, z - depth], [...c, z - depth], [...c, z], undefined, tint); }
  b.quad(mat, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y, z - depth], [x - w / 2, y, z - depth], undefined, tint);
}

/** Outline of a pointed arch, from its left foot round to its right foot. */
export function outline(x, y, w, h, n = 7) {
  const spring = Math.max(h - w * 0.87, h * 0.45), up = h - spring, pts = [[x - w / 2, y], [x - w / 2, y + spring]];
  const R = (up * up + (w / 2) ** 2) / w, a1 = Math.asin(Math.min(1, up / R)); // each side is an arc centred on the springing line
  for (let i = 1; i <= n; i++) { const a = (a1 * i) / n; pts.push([x - w / 2 + R - R * Math.cos(a), y + spring + R * Math.sin(a)]); }
  return [...pts, ...pts.slice(0, -1).reverse().map(([u, v]) => [2 * x - u, v])];
}

export function pointed(b, mat, x, y, w, h, z, tint) {
  const p = outline(x, y, w, h), n = p.length;
  for (let i = 0; i < (n - 1) / 2; i++) b.quad(mat, [p[i][0], p[i][1], z], [p[n - 1 - i][0], p[n - 1 - i][1], z], [p[n - 2 - i][0], p[n - 2 - i][1], z], [p[i + 1][0], p[i + 1][1], z], undefined, tint);
}

export function arch(b, x, y, w, h, z, thick) {
  const p = outline(x, y, w, h);
  for (let i = 1; i < p.length; i++) b.beam('stone', [...p[i - 1], z], [...p[i], z], thick, thick, DRESSED);
}

/** Pointed window: glass, stone mullions and simple tracery in the head. */
export function gothic(b, x, y, w, h, lights, mat = 'stain') {
  pointed(b, mat, x, y, w, h, 0.015);
  arch(b, x, y, w + 0.16, h + 0.12, 0.05, 0.26);
  b.box('stone', x, y - 0.08, 0.12, w + 0.5, 0.18, 0.36, null, DRESSED);
  const lw = w / lights, spring = y + Math.max(h - w * 0.87, h * 0.45), top = outline(x, y, w, h);
  const roofAt = (u) => { let best = y; for (let i = 1; i < top.length; i++) { const [a, c] = [top[i - 1], top[i]]; if ((a[0] - u) * (c[0] - u) <= 0 && a[0] !== c[0]) best = Math.max(best, a[1] + ((c[1] - a[1]) * (u - a[0])) / (c[0] - a[0])); } return best; };
  for (let i = 1; i < lights; i++) { const u = x - w / 2 + lw * i, t = roofAt(u); b.box('stone', u, (y + t) / 2, 0.06, 0.12, t - y, 0.15, null, DRESSED); }
  for (let i = 0; i < lights; i++) {
    const u = x - w / 2 + lw * (i + 0.5), s = Math.min(spring, roofAt(u) - lw * 0.75);
    b.beam('stone', [u - lw / 2, s, 0.06], [u, s + lw * 0.7, 0.06], 0.09, 0.12, DRESSED); b.beam('stone', [u + lw / 2, s, 0.06], [u, s + lw * 0.7, 0.06], 0.09, 0.12, DRESSED);
  }
}

export function buttress(b, x, h) {
  b.box('stone', x, h * 0.3 - 1, 0.5, 0.8, h * 0.6 + 2, 1.1, null, STONE); b.box('stone', x, h * 0.6 + 0.2, 0.42, 0.78, 0.5, 0.95, null, DRESSED, 0.55);
  b.box('stone', x, h * 0.78, 0.25, 0.7, h * 0.44, 0.62, null, STONE); b.box('stone', x, h + 0.2, 0.2, 0.68, 0.5, 0.5, null, DRESSED, 0.4);
}

export function finial(b, x, y, z) {
  b.box('stone', x, y + 0.25, z, 0.4, 0.5, 0.4, null, DRESSED, 0.5); b.box('stone', x, y + 0.95, z, 0.13, 1.1, 0.13, null, DRESSED); b.box('stone', x, y + 1.05, z, 0.62, 0.13, 0.13, null, DRESSED);
}

function disc(b, mat, x, y, z, rad, tint) {
  const n = 28, p = (i) => [x + Math.cos((i / n) * Math.PI * 2) * rad, y + Math.sin((i / n) * Math.PI * 2) * rad, z];
  for (let i = 0; i < n; i++) b.tri(mat, [x, y, z], p(i), p(i + 1), tint);
}

function priestsPorch(b, x) {
  for (const s of [-1, 1]) { b.box('darkwood', x + s * 0.95, 1.05, 1.35, 0.18, 2.3, 0.18, null, [0.4, 0.37, 0.33]); b.box('stone', x + s * 0.95, 0.2, 0.7, 0.3, 0.9, 1.3, null, STONE); }
  pointed(b, 'void', x, 0.05, 1, 2.1, 0.012); b.box('darkwood', x, 2.2, 1.35, 2.2, 0.18, 0.18, null, [0.4, 0.37, 0.33]);
  b.tri('plaster', [x - 1.05, 2.28, 1.35], [x + 1.05, 2.28, 1.35], [x, 3.3, 1.35], [0.8, 0.78, 0.72]);
  b.quad('clay', [x - 1.35, 2.05, 1.6], [x, 3.42, 1.6], [x, 3.42, 0], [x - 1.35, 2.05, 0], [[0, 0], [0, 1.9], [1.6, 1.9], [1.6, 0]]);
  b.quad('clay', [x + 1.35, 2.05, 0], [x, 3.42, 0], [x, 3.42, 1.6], [x + 1.35, 2.05, 1.6], [[1.6, 0], [1.6, 1.9], [0, 1.9], [0, 0]]);
  for (const s of [-1, 1]) b.beam('darkwood', [x + s * 1.35, 2.02, 1.62], [x, 3.4, 1.62], 0.16, 0.05, [0.4, 0.37, 0.33]);
}

export function inside(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, az] = poly[i], [bx, bz] = poly[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; }
  return c;
}

const toSegment = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const pathDistance = (x, z) => Math.min(...CHURCHYARD.paths.flatMap((p) => p.slice(1).map((q, i) => toSegment(x, z, p[i], q))));

/** Leaning headstones, chest tombs, the war memorial, and the railed front with its gateway. */
export function churchyard(b, terrain, physics) {
  const r = rng(1349), { bounds, front, gate } = CHURCHYARD;
  const taken = [...TREES.map(([x, z]) => [x, z, 0.7]), ...EVERGREENS.map(([x, z, , w]) => [x, z, w * 0.4]), ...LAMPS.map((l) => [l.x, l.z, 0.5]), [93.6, -98.4, 1.6]];
  const free = (x, z, rad) => {
    if (!inside(bounds, x, z) || physics.blocked(x, z, rad) || pathDistance(x, z) < 1.7 + rad || !terrain.offWays(x, z, 0.5 + rad, 0.4 + rad) || taken.some(([u, v, q]) => Math.hypot(u - x, v - z) < q + rad)) return false;
    const p = { x, y: terrain.height(x, z), z }; physics.resolve(p, rad + 0.5); return Math.hypot(p.x - x, p.z - z) < 0.01;
  };
  const xs = bounds.map((p) => p[0]), zs = bounds.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  // stones stand in rough rows and face east, as the church does
  for (let row = 0; row < 40; row++) for (let i = 0; i < 52; i++) {
    const u = row * 2.7 - 14 + r.range(-0.4, 0.4), v = i * 1.75 - 64 + r.range(-0.3, 0.3), x = C.x + u * C.dx - v * C.dz, z = C.z + u * C.dz + v * C.dx;
    if (x < x0 || x > x1 || z < z0 || z > z1 || r.chance(0.52)) continue;
    const chest = r.chance(0.09), rad = chest ? 1.1 : 0.5; if (!free(x, z, rad)) continue;
    taken.push([x, z, rad]);
    const y = terrain.height(x, z), a = r.range(-0.14, 0.14), g = r.range(0.45, 0.85), tint = [g, g * 0.98, g * r.range(0.85, 0.95)];
    b.frame(frameAt(x, y, z, C.dz * -1 * Math.cos(a) - C.dx * Math.sin(a), C.dx * Math.cos(a) - C.dz * Math.sin(a)));
    if (chest) {
      b.box('stone', 0, 0.08, 0, 1.15, 0.2, 2.1, null, tint); b.box('stone', 0, 0.5, 0, 0.8, 0.75, 1.75, null, tint);
      b.box('concrete', r.range(-0.1, 0.1), 0.93, r.range(-0.08, 0.08), 1.05, 0.13, 2.05, [r.range(-0.03, 0.03), r.chance(0.25) ? r.range(-0.3, 0.3) : 0, r.range(-0.03, 0.05)], tint);
      if (r.chance(0.3)) { b.tube('stone', 0, 0.98, 0, 0.18, 0.3, 0.3, 10, tint); }
      physics.addBox({ x, z, dx: C.dx, dz: C.dz, hx: 1.05, hz: 0.6, y0: y - 1, y1: y + 1, seeThrough: true });
    } else {
      const size = headstone(b, r, tint); if (!size) continue;
      const { w, h } = size;
      physics.addBox({ x, z, dx: -C.dz, dz: C.dx, hx: w / 2, hz: 0.1, y0: y - 1, y1: y + h, seeThrough: true });
    }
  }
  const vile = vileOne(b, terrain, physics, (x, z) => free(x, z, 0.75), taken);
  // war memorial: a tall cross on steps by the path
  const m = { x: 93.6, z: -98.4 }, my = terrain.height(m.x, m.z);
  b.frame(frameAt(m.x, my, m.z, C.dx, C.dz));
  for (let i = 0; i < 3; i++) b.box('stone', 0, 0.1 + i * 0.24, 0, 2.3 - i * 0.6, 0.26, 2.3 - i * 0.6, null, DRESSED);
  b.box('stone', 0, 1.2, 0, 0.6, 1.1, 0.6, null, DRESSED); b.box('stone', 0, 3, 0, 0.26, 2.8, 0.26, null, DRESSED, 0.75); b.box('stone', 0, 3.75, 0, 1.15, 0.22, 0.22, null, DRESSED);
  physics.addBox({ ...m, hx: 1.1, hz: 1.1, y0: my - 1, y1: my + 2, seeThrough: true });

  // railings on a low wall, bent and gapped, with stone gate piers
  for (let s = front[0]; s < front[1]; s += 1.6) {
    const [ax, az] = beside('church', s, -1, 5.6), [bx, bz] = beside('church', s + 1.6, -1, 5.6), cx = (ax + bx) / 2, cz = (az + bz) / 2;
    if (Math.hypot(cx - gate[0], cz - gate[1]) < 2.1 || ![[ax, az], [cx, cz], [bx, bz]].every(([x, z]) => terrain.offWays(x, z, 0.3, 0.25))) continue;
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, y = terrain.height(cx, cz), lost = worn(r, 0.07);
    b.frame(frameAt(cx, y, cz, dx, dz));
    b.box('stone', 0, 0.1, 0, len + 0.03, 0.9, 0.34, null, [0.8, 0.76, 0.7]); b.box('concrete', 0, 0.58, 0, len + 0.04, 0.1, 0.42, null, [0.75, 0.73, 0.7]);
    if (!lost) {
      const tilt = worn(r, 0.1) ? r.range(-0.18, 0.18) : r.range(-0.015, 0.015);
      for (const h of [0.75, 1.5]) b.box('iron', 0, h, tilt * (h - 0.6), len, 0.035, 0.035);
      for (let i = 0; i < 11; i++) if (!worn(r, 0.04)) { const u = -len / 2 + ((i + 0.5) * len) / 11; b.box('iron', u, 1.15, tilt * 0.55, 0.022, 1.1, 0.022, [tilt, 0, 0]); b.box('iron', u, 1.75, tilt * 1.15, 0.05, 0.13, 0.03, [tilt, 0, 0], undefined, 0.1); }
    }
    physics.addBox({ x: cx, z: cz, dx, dz, hx: len / 2, hz: 0.2, y0: y - 1, y1: y + 1.7, seeThrough: true });
  }
  const g = Math.hypot(0.83, 0.55), gx = 0.83 / g, gz = -0.55 / g;
  for (const s of [-1, 1]) {
    const x = gate[0] + gx * s * 1.75, z = gate[1] + gz * s * 1.75, y = terrain.height(x, z);
    b.frame(frameAt(x, y, z, gx, gz)); b.box('stone', 0, 1.05, 0, 0.62, 2.5, 0.62, null, DRESSED); b.box('stone', 0, 2.38, 0, 0.84, 0.18, 0.84, null, DRESSED); b.box('stone', 0, 2.56, 0, 0.5, 0.2, 0.5, null, DRESSED, 0.6);
    for (let i = 0; i < 6; i++) { const t0 = -Math.PI / 2 + (i * Math.PI) / 6, t1 = t0 + Math.PI / 6; b.tube('stone', 0, 2.94 + Math.sin(t0) * 0.3, 0, Math.cos(t0) * 0.3, Math.cos(t1) * 0.3, (Math.sin(t1) - Math.sin(t0)) * 0.3, 12, DRESSED); }
    physics.addBox({ x, z, dx: gx, dz: gz, hx: 0.34, hz: 0.34, y0: y - 1, y1: y + 3, seeThrough: true });
    // one leaf open, the other off a hinge
    const a = s > 0 ? 1.9 : 1.2; b.m.multiply(new THREE.Matrix4().makeRotationY(s > 0 ? a : -a).setPosition(-s * 0.33, 0, 0)); if (s < 0) b.m.multiply(new THREE.Matrix4().makeRotationZ(-0.09));
    for (let i = 0; i < 8; i++) b.box('iron', -s * (0.08 + i * 0.17), 0.95, 0, 0.024, 1.6, 0.024); for (const h of [0.3, 1.1, 1.65]) b.box('iron', -s * 0.67, h, 0, 1.3, 0.04, 0.04);
  }
  return { vile };
}

/** The grave that unlocks the way to the catacombs: dark red among the grey, at the back of the churchyard, a red ember at its foot, and the only one that faces the church. */
function vileOne(b, terrain, physics, free, taken) {
  const near = [71, -139], spot = Array.from({ length: 160 }, (_, i) => { const a = i * 2.4, r = 0.55 * Math.sqrt(i); return [near[0] + Math.cos(a) * r, near[1] + Math.sin(a) * r]; }).find(([x, z]) => free(x, z)); if (!spot) throw new Error('No room for the Vile One');
  const [x, z] = spot, y = terrain.height(x, z), RED = [1.25, 0.09, 0.07], DEEP = [0.62, 0.05, 0.045]; taken.push([x, z, 1.1]);
  b.frame(frameAt(x, y, z, C.dz, -C.dx));
  b.box('stone', 0, 0.06, 0, 1.12, 0.3, 0.42, null, DEEP); b.box('stone', 0, 0.86, 0, 0.8, 1.36, 0.17, null, RED); const top = (k) => [0.4 * (1 - k), 1.54 + 0.34 * (1 - (1 - k) ** 2) ]; // a head drawn up to a point
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const [u0, v0] = top(i / 5), [u1, v1] = top((i + 1) / 5), p = (u, v, w) => [s * u, v, w], o = s > 0 ? (q) => q : (q) => q.slice().reverse(); b.quad('stone', ...o([p(0, 1.54, 0.085), p(u0, v0, 0.085), p(u1, v1, 0.085), p(0, 1.54, 0.085)]), undefined, RED); b.quad('stone', ...o([p(0, 1.54, -0.085), p(0, 1.54, -0.085), p(u1, v1, -0.085), p(u0, v0, -0.085)]), undefined, RED); b.quad('stone', ...o([p(u0, v0, 0.085), p(u0, v0, -0.085), p(u1, v1, -0.085), p(u1, v1, 0.085)]), undefined, RED); }
  for (const s of [-1, 1]) { b.box('stone', s * 0.47, 0.72, 0, 0.13, 1.1, 0.2, null, DEEP); b.box('stone', s * 0.47, 1.34, 0, 0.17, 0.14, 0.24, null, DEEP, 0.55); }
  b.quad('vile', [-0.36, 0.42, 0.088], [0.36, 0.42, 0.088], [0.36, 1.5, 0.088], [-0.36, 1.5, 0.088], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]);
  physics.addBox({ x, z, dx: C.dz, dz: -C.dx, hx: 0.56, hz: 0.22, y0: y - 1, y1: y + 1.8, seeThrough: true }); b.m.identity(); return { x, y: y + 1.05, z, fire: { x: x + C.dx * 0.6, y: y + 0.3, z: z + C.dz * 0.6, power: 0.55, tint: [1, 0.16, 0.08] } };
}

/** The words cut into it. */
export function vileWords() {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 384 }), g = c.getContext('2d'); g.clearRect(0, 0, 256, 384); g.textAlign = 'center'; g.textBaseline = 'middle';
  const cut = (t, y, size, wide = 236) => { g.font = `700 ${size}px Georgia, "Times New Roman", serif`; g.fillStyle = '#5c1712'; g.fillText(t, 129.5, y + 2, wide); g.fillStyle = '#d9a566'; g.fillText(t, 128, y, wide); };
  cut('HERE LIES', 118, 26); cut('THE', 172, 44); cut('VILE ONE', 224, 58); cut('MAY HE NEVER WAKE', 290, 21); g.strokeStyle = '#d9a566'; g.lineWidth = 3; g.beginPath(); g.ellipse(128, 52, 46, 22, 0, 0, 7); g.moveTo(128, 34); g.lineTo(128, 70); g.moveTo(40, 318); g.lineTo(216, 318); g.stroke(); // a shut eye with a slit in it
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.35, roughness: 0.6, vertexColors: true, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.05, polygonOffset: true, polygonOffsetFactor: -1 });
}

/** One gravestone standing (or fallen) in the current frame. Returns its size, or null if it is flat. */
export function headstone(b, r, tint) {
  const w = r.range(0.5, 0.8), h = r.range(0.7, 1.45), lean = [r.range(-0.2, 0.14), 0, r.range(-0.13, 0.13)], fallen = worn(r, 0.06); if (SAVED) lean.fill(0);
  if (fallen) { b.box('stone', 0, 0.06, 0.4, w, 0.11, h, [0.04, r.range(-0.4, 0.4), 0.03], tint); return null; }
  const q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...lean)); b.m.multiply(q);
  const kind = r(), t = 0.11;
  if (kind < 0.12) { b.box('stone', 0, 0.12, 0, 0.7, 0.3, 0.5, null, tint); b.box('stone', 0, 0.85, 0, 0.17, 1.4, 0.14, null, tint); b.box('stone', 0, 1.1, 0, 0.68, 0.17, 0.14, null, tint); }
  else { // slab with a rounded or pointed head
    b.box('stone', 0, h / 2 - 0.2, 0, w, h + 0.4, t, null, tint);
    const n = kind < 0.35 ? 2 : 8, top = (k) => { const f = (k / n) * Math.PI; return [-Math.cos(f) * w / 2, h + Math.sin(f) * w * 0.32]; };
    for (let k = 0; k < n; k++) { const [ax, ay] = top(k), [bx, by] = top(k + 1); b.tri('stone', [0, h, t / 2], [bx, by, t / 2], [ax, ay, t / 2], tint); b.tri('stone', [0, h, -t / 2], [ax, ay, -t / 2], [bx, by, -t / 2], tint); b.quad('stone', [ax, ay, t / 2], [bx, by, t / 2], [bx, by, -t / 2], [ax, ay, -t / 2], undefined, tint); }
  }
  return { w, h };
}
