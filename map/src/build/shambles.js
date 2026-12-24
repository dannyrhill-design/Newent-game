import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { PLOT, XS, ZS, BRIDGES, toWorld } from '../world/shambles.js';
import { SHOPS, DOOR } from '../world/shops.js';
import { frameAt } from './batch.js';
import { outside } from './furnish.js';
import { roof, chimney, timbers, windowInto } from './houses.js';
import { SAVED, either, worn } from '../world/saved.js';
import { bloom } from './street.js';

/**
 * The Shambles drawn: tall timbered houses, each floor standing out over the one below
 * and the whole house leaning in, as in York's Shambles. Butchers' shelves and hooks,
 * hanging signs, a gutter down the middle of the cobbles. The houses with a sign are the
 * shops you can go into (world/shops.js); their doors come from Blender (build/shops.js).
 */
export const SHAMBLES_SIGNS = ['THE SHAMBLES', 'MISSION CHAPEL', ...SHOPS.map((q) => q.sign)];

const LIME = [[1.0, 0.98, 0.9], [0.92, 0.86, 0.72], [0.86, 0.82, 0.76], [0.98, 0.84, 0.66], [0.8, 0.8, 0.8], [0.9, 0.74, 0.66]], OAK = [0.26, 0.23, 0.2], JUT = 0.33, GROUND = 2.45, UPPER = 2.2, SIDES = ['s', 'n', 'e', 'w'];
const dim = (c, k) => c.map((v) => v * k);

export function shambles(b, plan, signs) {
  const lights = [], ground = (x, z) => plan.at(x, z), base = (x, y, z) => { const [wx, wz] = toWorld(x, z); return frameAt(wx, y, wz, PLOT.dx, PLOT.dz); };
  const fronts = []; // where the shops' own doors and window displays go

  for (const h of plan.houses) {
    const chapel = h.a0 === 4 && h.b0 === 8, glasshouse = h.a0 === 10 && h.b0 === 5;
    if (chapel) mission(b, h, base(0, h.y, 0), signs); else if (glasshouse) conservatory(b, h, base(0, h.y, 0)); else dwelling(b, h, base(0, h.y, 0), signs, fronts);
  }
  for (const [a, k] of BRIDGES) bridge(b, { x0: XS[a] - 0.35, x1: XS[a + 1] + 0.35, z0: ZS[k + 1] - 0.35, z1: ZS[k] + 0.35 }, a % 2 === 1, Math.max(ground(XS[a], ZS[k]), ground(XS[a + 1], ZS[k + 1])), base, rng(a * 31 + k));
  gatehouse(b, plan.gate, base, signs, lights);
  gutters(b, plan, base);

  // lanterns on iron brackets, at the turnings
  for (const l of plan.lanterns) {
    const y = l.y + 2.2; b.frame(base(l.x, 0, l.z)); lantern(b, 0, y, 0);
    b.small.frame(base(l.x, 0, l.z)); b.small.beam('iron', [0, y + 0.36, 0], [l.sx * 0.5, y + 0.36, 0], 0.03); b.small.beam('iron', [l.sx * 0.1, y + 0.36, 0], [l.sx * 0.5, y - 0.02, 0], 0.022);
    const [x, z] = toWorld(l.x, l.z); lights.push({ x, y: y + 0.05, z, power: 3.6, tint: [1, 0.58, 0.24] });
  }
  for (const f of fronts) if (f.kind === 'door') { const [x, y, z] = new THREE.Vector3(0, 1.75, 0.5).applyMatrix4(f.at).toArray(); lights.push({ x, y, z, power: 2.6, tint: f.shop.tint }); }
  return { lights, fronts };
}

function lantern(b, x, y, z) {
  for (const u of [-1, 1]) for (const w of [-1, 1]) b.small.box('iron', x + u * 0.09, y + 0.08, z + w * 0.09, 0.016, 0.3, 0.016);
  b.box('iron', x, y - 0.08, z, 0.23, 0.03, 0.23); b.box('iron', x, y + 0.27, z, 0.25, 0.1, 0.25, null, undefined, 0.25); b.box('flame', x, y + 0.02, z, 0.024, 0.07, 0.024); b.box('pale', x, y - 0.05, z, 0.05, 0.08, 0.05);
}

/** Openings along one lane side of a ground floor: a door, and a shop window or two. `mid`: where a shop's own door must be. */
function shopfront(L, r, mid, span) {
  if (mid !== undefined) {
    const door = { x0: mid - DOOR.w / 2, x1: mid + DOOR.w / 2, y0: 0.02, y1: DOOR.tall }, windows = [];
    for (const [a, c] of [[Math.max(0.3, span[0] + 0.1), mid - 1], [mid + 1, Math.min(L - 0.3, span[1] - 0.1)]]) if (c - a > 0.55) { const n = Math.max(1, Math.round((c - a) / 1.75)), w = (c - a) / n; for (let i = 0; i < n; i++) windows.push({ x0: a + i * w + 0.08, x1: a + (i + 1) * w - 0.08, y0: 0.92, y1: 1.92 }); }
    return { door, windows };
  }
  const list = [], dw = 0.88, left = r.chance(0.5), door = L > 2.6 ? { x0: left ? 0.35 : L - 0.35 - dw, x1: left ? 0.35 + dw : L - 0.35, y0: 0.05, y1: 1.98 } : null, from = door && left ? door.x1 + 0.35 : 0.35, to = door && !left ? door.x0 - 0.35 : L - 0.35, n = Math.max(1, Math.round((to - from) / 1.75)), w = (to - from) / n;
  if (to - from > 0.8) for (let i = 0; i < n; i++) list.push({ x0: from + i * w + 0.12, x1: from + (i + 1) * w - 0.12, y0: 0.92, y1: 1.92 });
  return { door, windows: list };
}

function dwelling(b, h, m, signs, fronts) {
  const r = rng(h.seed), { R } = h, lime = dim(r.pick(LIME), r.range(0.8, 1)), brick = r.chance(0.35), old = r.chance(0.45), W = R.x1 - R.x0, D = R.z1 - R.z0;
  // the lean: towards the lanes, and more the higher you look
  const push = (r.chance(0.5) ? 1 : 0.4), lx = ((h.lane.e ? 1 : 0) - (h.lane.w ? 1 : 0)) * r.range(0.006, 0.02) * push, lz = ((h.lane.s ? 1 : 0) - (h.lane.n ? 1 : 0)) * r.range(0.006, 0.02) * push;
  const lean = (y0) => m.clone().multiply(new THREE.Matrix4().set(1, lx, 0, -lx * y0, 0, 1, 0, 0, 0, lz, 1, -lz * y0, 0, 0, 0, 1));
  let y = 0;
  for (let k = 0; k < h.storeys; k++) {
    const tall = k ? UPPER + (k === 1 ? 0.1 : 0) : GROUND, s = { local: k ? lean(GROUND) : m }, j = JUT * Math.min(k, 2), Q = { x0: R.x0 - (h.lane.w ? j : 0), x1: R.x1 + (h.lane.e ? j : 0), z0: R.z0 - (h.lane.n ? j : 0), z1: R.z1 + (h.lane.s ? j : 0) }, y1 = y + tall;
    b.frame(s.local); b.small.frame(s.local);
    if (k) b.quad('darkwood', [Q.x0, y, Q.z0], [Q.x1, y, Q.z0], [Q.x1, y, Q.z1], [Q.x0, y, Q.z1], undefined, [0.3, 0.27, 0.24]); // the underside, seen from the lane
    for (const side of SIDES) {
      const lane = h.lane[side], from = k ? y : -0.9;
      outside(b, s, Q, side, (L) => {
        b.small.frame(b.m);
        if (!lane) { // a party wall, or one that looks out over the backs
          const back = h.outer[side] && L > 2.6, n = Math.max(1, Math.round(L / 2.6)), o = back ? Array.from({ length: n }, (_, i) => { const c = ((i + 0.5) * L) / n; return { x0: c - 0.45, x1: c + 0.45, y0: y + 0.85, y1: y + 1.75 }; }).filter(() => r.chance(0.75)) : [], bricks = brick && !k;
          b.wall(bricks ? 'brick' : 'plaster', 0, L, from, y1, 0, o, bricks ? [0.8, 0.74, 0.7] : lime); if (back && !bricks) timbers(b, 0, L, y, y1, 0, o, r, false); for (const q of o) windowInto(b, q, 0, r, { wallMat: 'darkwood', boarded: r.chance(0.3), bars: [2, 3], tint: OAK, trim: OAK });
          return;
        }
        if (k) {
          const n = Math.max(1, Math.round(L / 2.3)), o = Array.from({ length: n }, (_, i) => { const c = ((i + 0.5) * L) / n, w = Math.min(0.62, L / n / 2 - 0.2); return { x0: c - w, x1: c + w, y0: y + 0.72, y1: y + 1.66 }; }).filter(() => r.chance(0.88));
          b.wall('plaster', 0, L, y, y1, 0, o, lime); timbers(b, 0, L, y, y1, 0, o, r, r.chance(0.4));
          for (const q of o) { windowInto(b, q, 0, r, { wallMat: 'darkwood', boarded: r.chance(0.12), bars: [3, 3], tint: OAK, trim: [0.22, 0.2, 0.18] }); if (worn(r, 0.07)) b.quad('ember', [q.x0, q.y0, -0.4], [q.x1, q.y0, -0.4], [q.x1, q.y1, -0.4], [q.x0, q.y1, -0.4]); }
          if (j && k < 3) { // joist ends, and brackets holding up the overhang
            for (let u = 0.15; u < L - 0.1; u += 0.42) b.small.box('darkwood', u, y - 0.09, -JUT / 2 + 0.03, 0.13, 0.16, JUT + 0.06, null, dim(OAK, r.range(0.8, 1.2)));
            for (const u of L > 3 ? [0.12, L / 2, L - 0.12] : [0.12, L - 0.12]) b.beam('darkwood', [u, y - 0.75, -JUT + 0.02], [u, y - 0.1, -0.06], 0.13, 0.12, OAK);
          }
          return;
        }
        // the shop below
        const shop = h.shop?.side === side ? h.shop : null, butcher = shop ? shop.id === 'butcher' : old && !h.shop, { door, windows } = shopfront(L, r, shop?.mid, shop?.span), all = [...(door ? [door] : []), ...windows]; b.wall(brick ? 'brick' : 'plaster', 0, L, from, y1, 0, all, brick ? [0.82, 0.74, 0.7] : dim(lime, 0.86)); b.box('stone', L / 2, -0.32, 0.03, L, 1.0, 0.1, null, [0.55, 0.53, 0.5]);
        if (!brick) timbers(b, 0, L, 0.12, y1, 0, all, r, false);
        if (shop) { // the leaf and all that is round it are a model of their own
          b.reveal('darkwood', door, 0, DOOR.deep, OAK); b.quad('stone', [door.x0, 0.02, 0], [door.x1, 0.02, 0], [door.x1, 0.02, -DOOR.deep], [door.x0, 0.02, -DOOR.deep], undefined, [0.5, 0.48, 0.45]); b.darkness(door, -DOOR.deep + 0.01, 0.1); b.box('stone', shop.mid, -0.06, 0.1, 1.24, 0.16, 0.3);
          const put = (kind, x, y, z, k = 1) => fronts.push({ kind, shop, at: b.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).scale(new THREE.Vector3(k, k, k)) }), near = (q) => Math.abs((q.x0 + q.x1) / 2 - shop.mid), wide = windows.slice().sort((p, q) => near(p) - near(q))[0]; put('door', shop.mid, 0.02, 0);
          if (wide) put('window', (wide.x0 + wide.x1) / 2, 0.875, 0.15, Math.min(1, (wide.x1 - wide.x0 + 0.1) / 0.95));
          if (wide) hanging(b, signs, shop.sign, (wide.x0 + wide.x1) / 2, 2.12); else facing(b, signs, shop.sign, shop.mid, 2.42);
        } else if (door) { b.reveal('darkwood', door, 0, 0.18, OAK); b.darkness(door, -0.02, 0.9); const c = r.pick(either([[0.4, 0.3, 0.24], [0.3, 0.36, 0.32], [0.42, 0.2, 0.18]], [[0.9, 0.55, 0.3], [0.3, 0.75, 0.5], [1.1, 0.28, 0.22]])); b.box('door', (door.x0 + door.x1) / 2, 1.02, -0.1, 0.88, 1.93, 0.06, null, c); b.box('stone', (door.x0 + door.x1) / 2, 0, 0.12, 1.1, 0.12, 0.34); b.small.box('iron', door.x1 - 0.12, 1, -0.05, 0.05, 0.16, 0.04); }
        for (const q of windows) {
          const c = (q.x0 + q.x1) / 2, w = q.x1 - q.x0; windowInto(b, q, 0, r, { wallMat: 'darkwood', boarded: !shop && r.chance(butcher ? 0.35 : 0.5), bars: [Math.max(2, Math.round(w / 0.24)), 4], tint: OAK, trim: [0.24, 0.21, 0.18] });
          if (shop && !SAVED) b.quad('ember', [q.x0, q.y0, -0.4], [q.x1, q.y0, -0.4], [q.x1, q.y1, -0.4], [q.x0, q.y1, -0.4]);
          b.box('wood', c, 0.84, 0.14, w + 0.2, 0.06, 0.3, [0.05, 0, 0], [0.62, 0.52, 0.42]); for (const u of [q.x0 + 0.1, q.x1 - 0.1]) b.small.beam('darkwood', [u, 0.5, 0.02], [u, 0.8, 0.24], 0.06, 0.06, OAK); if (SAVED) bloom(b.small, r, c, 0.86, 0.16, w, 0.2, Math.round(w * 14), 0.24); // the shelf where the meat was laid out: flowers now
          if (butcher) { b.small.box('iron', c, 2.08, 0.2, w + 0.1, 0.03, 0.03); for (const u of [q.x0, q.x1]) b.small.box('iron', u, 2.08, 0.1, 0.025, 0.025, 0.22); for (let u = q.x0 + 0.12; u < q.x1; u += 0.2) { const l = r.range(0.1, 0.2); b.small.beam('iron', [u, 2.07, 0.2], [u, 2.07 - l, 0.2], 0.012); b.small.beam('iron', [u, 2.07 - l, 0.2], [u + 0.05, 2.02 - l, 0.2], 0.012); b.small.beam('iron', [u + 0.05, 2.02 - l, 0.2], [u + 0.07, 2.1 - l, 0.2], 0.01); } if (worn(r, 0.5)) b.small.box('stain', c + r.range(-0.2, 0.2), 0.6, 0.012, 0.3, 0.5, 0.004); }
        }
      });
    }
    y = y1;
  }
  // steep roof, its gable to the lane where the house is narrow
  const local = lean(GROUND), j = JUT * 2, Q = { x0: R.x0 - (h.lane.w ? j : 0), x1: R.x1 + (h.lane.e ? j : 0), z0: R.z0 - (h.lane.n ? j : 0), z1: R.z1 + (h.lane.s ? j : 0) }, w = Q.x1 - Q.x0, d = Q.z1 - Q.z0, along = w >= d, rise = Math.min(w, d) * 0.62, cx = (Q.x0 + Q.x1) / 2, cz = (Q.z0 + Q.z1) / 2, len = Math.max(w, d) / 2, half = Math.min(w, d) / 2;
  const turned = local.multiply(along ? frameAt(cx, 0, cz, 1, 0) : frameAt(cx, 0, cz, 0, 1)); b.frame(turned);
  roof(b, r.chance(0.7) ? 'clay' : 'slate', -len - 0.12, len + 0.12, half, -half, y, rise, r, { sag: 0.18, hole: worn(r, 0.25) ? 0.3 : 0, over: 0.14, cell: 0.9, ny: 5, tint: dim([1, 1, 1], r.range(0.6, 0.85)) });
  for (const s of [1, -1]) { const x = s * len, A = [x, y, s * half], B = [x, y, -s * half], C = [x, y + rise, 0]; b.tri('plaster', A, B, C, lime); for (const q of [0.33, 0.66]) b.box('darkwood', x + s * 0.03, y + rise * q, 0, 0.07, 0.15, 2 * half * (1 - q), null, OAK); b.box('darkwood', x + s * 0.03, y + rise / 2, 0, 0.07, rise, 0.16, null, OAK); for (const e of [1, -1]) b.beam('darkwood', [x + s * 0.1, y - 0.05, e * (half + 0.1)], [x + s * 0.1, y + rise, 0], 0.2, 0.05, OAK); }
  if (r.chance(0.6)) chimney(b, r.range(-len * 0.6, len * 0.6), y + rise * 0.7, -half * 0.4, 1.3 + r(), r, [0.75, 0.68, 0.64]);
}

/** A painted board hung out over the lane, read from either way. */
function hanging(b, signs, name, x, y) {
  const s = signs.get(name), w = 0.92, h = Math.min(0.3, (w * s.h) / s.w), z = 0.62; b.small.box('iron', x, y + 0.3, 0.55, 0.025, 0.025, 1.1); b.small.beam('iron', [x, y + 0.02, 0.02], [x, y + 0.3, 0.5], 0.018); for (const u of [z - 0.35, z + 0.35]) b.small.box('iron', x, y + 0.24, u, 0.012, 0.12, 0.012);
  b.box('darkwood', x, y, z, 0.035, 0.36, w + 0.08, null, [0.5, 0.42, 0.36]); const [y0, y1, a, c] = [y - h / 2, y + h / 2, z - w / 2, z + w / 2];
  b.quad('sign', [x + 0.02, y0, c], [x + 0.02, y0, a], [x + 0.02, y1, a], [x + 0.02, y1, c], s.uv); b.quad('sign', [x - 0.02, y0, a], [x - 0.02, y0, c], [x - 0.02, y1, c], [x - 0.02, y1, a], s.uv);
}

/** The same, turned to meet you: for a door at the end of a lane. */
function facing(b, signs, name, x, y) {
  const s = signs.get(name), w = 1.16, h = Math.min(0.2, (w * s.h) / s.w), z = 0.66; for (const u of [-0.5, 0.5]) b.small.box('iron', x + u, y + 0.24, z, 0.012, 0.26, 0.012);
  b.box('darkwood', x, y, z, w + 0.1, 0.25, 0.035, null, [0.5, 0.42, 0.36]); b.quad('sign', [x - w / 2, y - h / 2, z + 0.02], [x + w / 2, y - h / 2, z + 0.02], [x + w / 2, y + h / 2, z + 0.02], [x - w / 2, y + h / 2, z + 0.02], s.uv);
}

/** A room across the lane, from one house to the next. `over`: the lane runs along z beneath it. */
function bridge(b, Q, over, ground, base, r) {
  const y0 = ground + 2.5, y1 = y0 + 2.15, s = { local: base(0, 0, 0) }, lime = dim(r.pick(LIME), 0.85); b.frame(s.local);
  b.quad('darkwood', [Q.x0, y0, Q.z0], [Q.x1, y0, Q.z0], [Q.x1, y0, Q.z1], [Q.x0, y0, Q.z1], undefined, OAK);
  const n = 6; for (let i = 0; i <= n; i++) { const u = i / n; if (over) b.box('darkwood', (Q.x0 + Q.x1) / 2, y0 - 0.08, Q.z0 + 0.1 + (Q.z1 - Q.z0 - 0.2) * u, Q.x1 - Q.x0, 0.17, 0.15, null, OAK); else b.box('darkwood', Q.x0 + 0.1 + (Q.x1 - Q.x0 - 0.2) * u, y0 - 0.08, (Q.z0 + Q.z1) / 2, 0.15, 0.17, Q.z1 - Q.z0, null, OAK); }
  for (const side of over ? ['s', 'n'] : ['e', 'w']) outside(b, s, Q, side, (L) => { const o = [{ x0: L / 2 - 0.5, x1: L / 2 + 0.5, y0: y0 + 0.7, y1: y0 + 1.6 }]; b.wall('plaster', 0, L, y0, y1, 0, o, lime); timbers(b, 0, L, y0, y1, 0, o, r, true); windowInto(b, o[0], 0, r, { wallMat: 'darkwood', boarded: r.chance(0.3), bars: [3, 3], tint: OAK, trim: [0.22, 0.2, 0.18] }); });
  b.frame(s.local); if (over) b.frame(s.local.clone().multiply(frameAt((Q.x0 + Q.x1) / 2, 0, (Q.z0 + Q.z1) / 2, 0, 1))); else b.frame(s.local.clone().multiply(frameAt((Q.x0 + Q.x1) / 2, 0, (Q.z0 + Q.z1) / 2, 1, 0)));
  const len = (over ? Q.z1 - Q.z0 : Q.x1 - Q.x0) / 2, half = (over ? Q.x1 - Q.x0 : Q.z1 - Q.z0) / 2; roof(b, 'clay', -len, len, half, -half, y1, 0.9, r, { sag: 0.1, over: 0.1, cell: 0.9, ny: 4, tint: [0.7, 0.66, 0.62] });
}

/** The way in from Church Street: a passage under a timbered house with the name over it. */
function gatehouse(b, g, base, signs, lights) {
  const r = rng(20), s = { local: base(0, g.y, 0) }, T = g.tall, top = T + 4.5, R = { x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1 }, lime = [0.98, 0.94, 0.84], arch = { x0: g.in0, x1: g.in1, y0: -0.9, y1: T }; b.frame(s.local); b.small.frame(s.local);
  for (const side of ['s', 'n']) outside(b, s, R, side, (L, at) => {
    const a = { x0: Math.min(at(arch.x0), at(arch.x1)), x1: Math.max(at(arch.x0), at(arch.x1)), y0: -0.9, y1: T }, shops = side === 's' ? [{ x0: a.x0 - 3.2, x1: a.x0 - 1.7, y0: 0.8, y1: 2.05 }, { x0: a.x0 - 1.3, x1: a.x0 - 0.5, y0: 0.05, y1: 2.05 }] : [], n = side === 's' ? 3 : 2, up = Array.from({ length: n * 2 }, (_, i) => { const c = (((i % n) + 0.5) * L) / n, y = T + 0.8 + (i >= n ? 2.15 : 0); return { x0: c - 0.55, x1: c + 0.55, y0: y, y1: y + 1 }; });
    b.wall('brick', 0, L, -0.9, T, 0, [a, ...shops], [0.85, 0.76, 0.7]); b.wall('plaster', 0, L, T, top, 0, up, lime); for (let k = 0; k < 2; k++) timbers(b, 0, L, T + k * 2.25, T + (k + 1) * 2.25, 0, up.slice(k * n, (k + 1) * n), r, k === 1);
    for (const q of up) windowInto(b, q, 0, r, { wallMat: 'darkwood', boarded: r.chance(0.15), bars: [3, 3], tint: OAK, trim: [0.22, 0.2, 0.18] });
    if (shops.length) { windowInto(b, shops[0], 0, r, { wallMat: 'brick', bars: [5, 4], tint: [0.8, 0.72, 0.68], trim: [0.2, 0.3, 0.26] }); b.reveal('brick', shops[1], 0, 0.2); b.darkness(shops[1], 0, 0.8); b.box('door', a.x0 - 0.9, 1.05, -0.12, 0.8, 2, 0.06, null, [0.3, 0.42, 0.36]); b.box('stone', a.x0 - 0.9, -0.02, 0.1, 1, 0.14, 0.4); }
    b.box('darkwood', (a.x0 + a.x1) / 2, T + 0.1, 0.05, a.x1 - a.x0 + 0.7, 0.32, 0.24, null, OAK); for (const [x, e] of [[a.x0, 1], [a.x1, -1]]) { b.box('darkwood', x - e * 0.1, T / 2 - 0.4, 0.03, 0.22, T + 0.8, 0.2, null, OAK); b.beam('darkwood', [x, T - 0.75, 0.02], [x + e * 0.62, T - 0.05, 0.02], 0.16, 0.16, OAK); }
    if (side === 's') { const q = signs.get('THE SHAMBLES'), w = 2.7, h = (w * q.h) / q.w, c = (a.x0 + a.x1) / 2, y = T + 0.5; b.box('darkwood', c, y, 0.17, w + 0.3, h + 0.2, 0.06, null, [0.35, 0.28, 0.24]); b.quad('sign', [c - w / 2, y - h / 2, 0.21], [c + w / 2, y - h / 2, 0.21], [c + w / 2, y + h / 2, 0.21], [c - w / 2, y + h / 2, 0.21], q.uv); }
  });
  for (const side of ['e', 'w']) outside(b, s, R, side, (L) => b.wall('brick', 0, L, -0.9, top, 0, [], [0.8, 0.72, 0.68]));
  // the passage: brick below, beams above, light at the far end
  b.frame(s.local); const { in0, in1, z0, z1 } = g, tint = [0.7, 0.62, 0.58];
  b.quad('brick', [in0, -0.9, z1], [in0, -0.9, z0], [in0, T, z0], [in0, T, z1], undefined, tint); b.quad('brick', [in1, -0.9, z0], [in1, -0.9, z1], [in1, T, z1], [in1, T, z0], undefined, tint);
  b.quad('darkwood', [in0, T, z0], [in1, T, z0], [in1, T, z1], [in0, T, z1], undefined, dim(OAK, 0.8)); for (let z = z0 + 0.4; z < z1; z += 0.8) b.box('darkwood', (in0 + in1) / 2, T - 0.09, z, in1 - in0, 0.18, 0.16, null, OAK);
  const zl = (z0 + z1) / 2, yl = T - 0.6; lantern(b, (in0 + in1) / 2, yl, zl); b.small.box('iron', (in0 + in1) / 2, yl + 0.42, zl, 0.014, 0.25, 0.014); { const [x, z] = toWorld((in0 + in1) / 2, zl); lights.push({ x, y: g.y + yl, z, power: 3.6, tint: [1, 0.58, 0.24] }); }
  b.frame(s.local.clone().multiply(frameAt((g.x0 + g.x1) / 2, 0, (z0 + z1) / 2, 1, 0))); const len = (g.x1 - g.x0) / 2, half = (z1 - z0) / 2; roof(b, 'clay', -len, len, half, -half, top, 3.8, r, { sag: 0.22, cell: 0.9, ny: 6, tint: [0.78, 0.72, 0.68] }); for (const e of [1, -1]) b.tri('brick', [e * len, top, e * half], [e * len, top, -e * half], [e * len, top + 3.8, 0], [0.8, 0.72, 0.68]); chimney(b, -len + 0.6, top + 2.6, 0, 1.6, r, [0.8, 0.72, 0.68]);
}

/** The little mission chapel at the end of a blind lane, with a light still in its window. */
function mission(b, h, m, signs) {
  const { R } = h, r = rng(9), s = { local: m }, H = 4.6, stone = [0.86, 0.83, 0.78], xc = (XS[5] + XS[6]) / 2 - R.x0, L = R.x1 - R.x0; b.frame(m); b.small.frame(m);
  for (const side of SIDES) outside(b, s, R, side, (W) => {
    if (side !== 's') { b.wall('stone', 0, W, -0.9, H, 0, [], stone); return; }
    const door = { x0: xc - 0.6, x1: xc + 0.6, y0: 0.05, y1: 2.1 }, others = [1.1, 3.2].map((x) => ({ x0: x - 0.4, x1: x + 0.4, y0: 1.4, y1: 3.4 }));
    b.wall('stone', 0, W, -0.9, H, 0, [door, ...others], stone); b.reveal('stone', door, 0, 0.3, stone); b.darkness(door, -0.1, 0.8); b.box('door', xc, 1.08, -0.2, 1.2, 2.05, 0.07, null, [0.34, 0.24, 0.2]); for (const y of [0.5, 1.7]) b.box('iron', xc, y, -0.155, 1, 0.05, 0.02);
    b.box('stone', xc, 0, 0.2, 1.6, 0.14, 0.5); for (const e of [-1, 1]) b.beam('stone', [xc + e * 0.8, 2.1, 0.06], [xc, 2.95, 0.06], 0.16, 0.18, stone);
    for (const q of others) { b.reveal('stone', q, 0, 0.25, stone); b.quad('ember', [q.x0, q.y0, -0.4], [q.x1, q.y0, -0.4], [q.x1, q.y1, -0.4], [q.x0, q.y1, -0.4]); b.quad('moonglass', [q.x0, q.y0, -0.15], [q.x1, q.y0, -0.15], [q.x1, q.y1, -0.15], [q.x0, q.y1, -0.15]); }
    // gable, rose window and bell
    b.tri('stone', [xc - 1.7, H, 0.02], [xc + 1.7, H, 0.02], [xc, H + 3, 0.02], stone); for (const e of [-1, 1]) b.beam('stone', [xc + e * 1.8, H - 0.1, 0.05], [xc, H + 3.1, 0.05], 0.2, 0.24, stone); for (let i = 0; i < 14; i++) { const t = (i / 14) * 6.283, u = ((i + 1) / 14) * 6.283, P = (a, k, z) => [xc + Math.cos(a) * k, 3.75 + Math.sin(a) * k, z]; b.tri('ember', P(t, 0.52, 0.03), P(u, 0.52, 0.03), P(0, 0, 0.03)); b.tri('moonglass', P(t, 0.52, 0.05), P(u, 0.52, 0.05), P(0, 0, 0.05)); b.beam('stone', P(t, 0.58, 0.05), P(u, 0.58, 0.05), 0.13, 0.12, stone); if (i % 2) b.small.beam('lead', P(t, 0.52, 0.06), P(0, 0, 0.06), 0.025); }
    const q = signs.get('MISSION CHAPEL'), w = 1.25, k = (w * q.h) / q.w; b.box('darkwood', xc, 2.32, 0.07, w + 0.14, k + 0.1, 0.04); b.quad('sign', [xc - w / 2, 2.32 - k / 2, 0.095], [xc + w / 2, 2.32 - k / 2, 0.095], [xc + w / 2, 2.32 + k / 2, 0.095], [xc - w / 2, 2.32 + k / 2, 0.095], q.uv);
  });
  b.frame(m.clone().multiply(frameAt((R.x0 + R.x1) / 2, 0, (R.z0 + R.z1) / 2, 1, 0))); const half = (R.z1 - R.z0) / 2; roof(b, 'slate', -L / 2, L / 2, half, -half, H, 3.1, r, { sag: 0.05, cell: 0.9, ny: 6, tint: [0.62, 0.64, 0.68] }); for (const e of [1, -1]) b.tri('stone', [e * L / 2, H, e * half], [e * L / 2, H, -e * half], [e * L / 2, H + 3.1, 0], stone);
}

/** The Victorian glasshouse, its plants long dead. */
function conservatory(b, h, m) {
  const { R } = h, r = rng(31), s = { local: m }, H = 2.5, paint = either([0.7, 0.72, 0.68], [1.15, 1.15, 1.1]); b.frame(m); b.small.frame(m);
  for (const side of SIDES) outside(b, s, R, side, (L) => {
    if (side !== 'w') { b.wall('brick', 0, L, -0.9, H + 1.4, 0, [], [0.78, 0.7, 0.66]); b.quad('brick', [L, 0, -0.02], [0, 0, -0.02], [0, H + 1.4, -0.02], [L, H + 1.4, -0.02], undefined, [0.7, 0.64, 0.6]); return; }
    b.wall('brick', 0, L, -0.9, 0.6, 0, [], [0.82, 0.72, 0.68]); b.box('stone', L / 2, 0.63, 0, L, 0.08, 0.26); const n = 4; for (let i = 0; i <= n; i++) b.box('pale', (L * i) / n, 1.55, 0, 0.06, 1.9, 0.07, null, paint); for (const y of [1.6, 2.1, H]) b.box('pale', L / 2, y, 0, L, 0.05, 0.07, null, paint);
    for (let i = 0; i < n; i++) for (const [y0, y1] of [[0.68, 1.6], [1.6, 2.1], [2.1, H]]) if (!worn(r, 0.2)) b.quad('glass', [(L * i) / n, y0, 0], [(L * (i + 1)) / n, y0, 0], [(L * (i + 1)) / n, y1, 0], [(L * i) / n, y1, 0]);
  });
  b.frame(m); b.quad('stone', [R.x0, 0.03, R.z1], [R.x1, 0.03, R.z1], [R.x1, 0.03, R.z0], [R.x0, 0.03, R.z0], undefined, [0.5, 0.5, 0.48]);
  for (let i = 0; i <= 6; i++) { const x = R.x0 + ((R.x1 - R.x0) * i) / 6; b.beam('pale', [x, H + 1.35, R.z0 + 0.05], [x, H, R.z1], 0.05, 0.08, paint); if (i < 6 && !r.chance(0.2)) b.quad('glass', [x, H, R.z1], [x + (R.x1 - R.x0) / 6, H, R.z1], [x + (R.x1 - R.x0) / 6, H + 1.35, R.z0], [x, H + 1.35, R.z0]); }
  for (let i = 0; i < 7; i++) { const x = R.x0 + 0.5 + i * 0.58, z = (i % 2 ? R.z0 + 0.5 : R.z1 - 0.45); b.tube('clay', x, 0.03, z, 0.13, 0.2, 0.32, 9, [0.8, 0.66, 0.58]); if (SAVED) bloom(b.small, r, x, 0.34, z, 0.45, 0.45, 26, 0.95); else for (let k = 0; k < 7; k++) { const a = r() * 6.28, q = r.range(0.2, 0.5), t = r.range(0.7, 1.5), mid = [x + Math.cos(a) * q * 0.4, 0.3 + t * 0.6, z + Math.sin(a) * q * 0.4]; b.small.beam('wood', [x, 0.3, z], mid, 0.02, 0.02, [0.4, 0.34, 0.24]); b.small.beam('wood', mid, [x + Math.cos(a) * q, 0.3 + t * 0.8, z + Math.sin(a) * q], 0.012, 0.03, [0.42, 0.36, 0.22]); } }
}

/** A stone runnel down the middle of every lane, laid in short lengths over the cobbles. */
function gutters(b, plan, base) {
  const r = rng(8), q = b.small; q.frame(base(0, 0, 0)); const line = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.7), dx = (x1 - x0) / L, dz = (z1 - z0) / L; for (let i = 0; i < n; i++) { const P = (t, v) => { const x = x0 + dx * t - dz * v, z = z0 + dz * t + dx * v; return [x, plan.at(x, z) + 0.014, z]; }, a = (i * L) / n, c = ((i + 1) * L) / n - 0.02, g = r.range(0.5, 0.75); q.quad('stone', P(a, 0.15), P(c, 0.15), P(c, -0.15), P(a, -0.15), undefined, [g, g, g]); } };
  const X = (c) => (XS[2 * c + 1] + XS[2 * c + 2]) / 2, Z = (k) => (ZS[2 * k + 1] + ZS[2 * k + 2]) / 2; for (const [c, k] of plan.down) line(X(c), Z(k), X(c), Z(k + 1)); for (const [c, k] of plan.across) line(X(c), Z(k), X(c + 1), Z(k)); line(X(3), plan.gate.z1, X(3), Z(0)); line(XS[0], Z(1), X(0), Z(1)); line(X(4), Z(3), X(4), ZS[9]);
}
