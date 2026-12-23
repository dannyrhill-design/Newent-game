import { rng } from '../world/rng.js';
import { Batch, frameAt } from './batch.js';
import { roof, nameBoard, windowInto } from './houses.js';
import { gothic, pointed, pierced, archReveal, arch, buttress } from './church.js';
import { dog, lion, george } from './inns.js';
import { picture } from './furnish.js';
import { surgery } from './surgery.js';
import { candle, lantern, floor, walls } from './interiors.js';

/**
 * Chamber 22 and Newent Library: two buildings to walk into, each with one big holding
 * room for a puzzle. The inns are in inns.js, the surgery in surgery.js. All stand on their mapped outlines.
 *
 * Local frame: x runs along the front from its left corner, z = 0 is the front
 * wall and -z goes in.
 */
const ASHLAR = [1.02, 0.97, 0.87], DRESSED = [1.14, 1.08, 0.96], BRICK = [0.86, 0.76, 0.7], OAK = [0.42, 0.33, 0.25];

/** Measuring and filing for one building: turns its own metres into places in the town. */
export function siteOf(p, y, terrain, physics, signs) {
  const at = (x, z) => ({ x: p.x + p.dx * x - p.dz * z, z: p.z + p.dz * x + p.dx * z }), rect = (x0, x1, z0, z1) => ({ ...at((x0 + x1) / 2, (z0 + z1) / 2), dx: p.dx, dz: p.dz, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 }), ground = (x, z) => { const q = at(x, z); return terrain.height(q.x, q.z); };
  return {
    y, local: frameAt(p.x, y, p.z, p.dx, p.dz), signs, ground,
    /** How far the earth lies below the building's own zero. */
    fall: (x, z) => y - ground(x, z),
    solid: (x0, x1, z0, z1, y0, y1, seeThrough = false) => physics.addBox({ ...rect(x0, x1, z0, z1), y0: y + y0, y1: y + y1, seeThrough }),
    /** A room and the floor under it. */
    room: (x0, x1, z0, z1, F, top) => { physics.addFloor({ ...rect(x0, x1, z0, z1), y0: y + F }); physics.addRoom({ name: p.room, ...rect(x0, x1, z0, z1), y0: y + F - 0.3, y1: y + top }); },
    deck: (x0, x1, z0, z1, h) => physics.addFloor({ ...rect(x0, x1, z0, z1), y0: y + h }),
    /** Slope rising from (xa, za) to (xb, zb). */
    slope: (xa, za, xb, zb, wide, ya, yb) => { const a = at(xa, za), c = at(xb, zb), l = Math.hypot(c.x - a.x, c.z - a.z); physics.addFloor({ x: (a.x + c.x) / 2, z: (a.z + c.z) / 2, dx: (c.x - a.x) / l, dz: (c.z - a.z) / l, hx: l / 2, hz: wide / 2, y0: y + ya, y1: y + yb }); },
    sink: (x0, x1, z0, z1, h) => terrain.sink({ ...rect(x0, x1, z0, z1), y: y + h }),
    light: (x, h, z, power, inside = true) => ({ ...at(x, z), y: y + h, power, ...(inside && { room: p.room }) }),
  };
}

const KINDS = { chamber, library, dog, lion, surgery };
/** Raises a venue and files what is solid. What stands inside goes in `b.inside`, seen only from close by. Returns the lights in it. */
export function venue(b, p, terrain, physics, signs) {
  const x = p.x + p.dx * p.door - p.dz * 1.5, z = p.z + p.dz * p.door + p.dx * 1.5, y = terrain.height(x, z), site = siteOf(p, y, terrain, physics, signs); b.inside ||= new Batch();
  b.frame(site.local); return { lights: KINDS[p.kind](b, p, site), y };
}

/** The room in a house that stands in a terrace: only the George has one of these. */
export const houseRoom = (b, p, terrain, physics, signs) => ({ lights: george(b, p, siteOf(p, p.y, terrain, physics, signs)) });

/** Ogee hood over a pointed opening, with a carved finial at its tip. */
function hood(b, x, y, w, h) {
  const tip = y + h + w * 0.55; arch(b, x, y + h * 0.45, w + 0.42, h * 0.55 + 0.2, 0.14, 0.2);
  for (const s of [-1, 1]) { b.beam('stone', [x + s * w * 0.34, y + h - 0.06, 0.15], [x + s * w * 0.12, y + h + w * 0.2, 0.15], 0.2, 0.2, DRESSED); b.beam('stone', [x + s * w * 0.13, y + h + w * 0.17, 0.15], [x, tip, 0.15], 0.18, 0.18, DRESSED); b.box('stone', x + s * (w / 2 + 0.2), y + h * 0.44, 0.16, 0.24, 0.24, 0.24, null, DRESSED); for (const k of [0.3, 0.7]) b.box('stone', x + s * (w * 0.3 * (1 - k) + 0.12), y + h + (tip - y - h) * k + 0.05, 0.17, 0.12, 0.12, 0.12, [0, 0, 0.78], DRESSED); }
  b.box('stone', x, tip + 0.12, 0.16, 0.3, 0.14, 0.18, null, DRESSED); b.box('stone', x, tip + 0.3, 0.16, 0.16, 0.34, 0.16, null, DRESSED, 0.3);
}

/** Two-light window with a quatrefoil in its head and, on tall ones, a transom. */
function paired(b, x, y, w, h, transom, lit) {
  if (lit) pointed(b, 'ember', x, y, w, h, 0.008); gothic(b, x, y, w, h, 2, lit ? 'moonglass' : 'stain'); if (transom) b.box('stone', x, y + h * 0.42, 0.07, w, 0.13, 0.16, null, DRESSED);
  const cy = y + h - w * 0.42, n = 12; for (let i = 0; i < n; i++) { const q = (k) => { const a = (k / n) * Math.PI * 2, d = 0.15 + 0.045 * Math.cos(a * 4); return [x + Math.cos(a) * d * w * 0.8, cy + Math.sin(a) * d * w * 0.8, 0.09]; }; b.beam('stone', q(i), q(i + 1), 0.05, 0.08, DRESSED); }
}

/**
 * Chamber 22, 22 Broad Street: the Congregational chapel of 1846, later the United
 * Reformed Church and now a venue. The front follows its Grade II listing: ashlar,
 * three bays, octagonal turrets, battlements up the gable, five steps to the door.
 */
function chamber(b, p, s) {
  const r = rng(1846), W = p.w, D = p.depth, F = 0.85, H = 6.1, RISE = 4.1, HALL = 15.4, T = 0.5, mid = W / 2, door = [mid, F, 1.75, 3.15], X0 = T, X1 = W - T, Z1 = -T, Z0 = -HALL + T, TOP = 8.2;
  // --- the front
  pierced(b, 'concrete', 0, W, -2.2, H, 0, { arches: [door] }, ASHLAR); b.tri('concrete', [0, H, 0], [W, H, 0], [mid, H + RISE, 0], ASHLAR);
  for (let y = 0.4; y < H; y += 0.42) for (const [a, c] of y < F + 3.2 ? [[0.5, mid - 1.15], [mid + 1.15, W - 0.5]] : [[0.5, W - 0.5]]) b.quad('void', [a, y, 0.004], [c, y, 0.004], [c, y + 0.012, 0.004], [a, y + 0.012, 0.004]); // joints between the courses
  for (const [a, c] of [[0, mid - 1.1], [mid + 1.1, W]]) { b.box('concrete', (a + c) / 2, -0.75, 0.1, c - a, 2.9, 0.26, null, ASHLAR); b.box('stone', (a + c) / 2, 0.74, 0.08, c - a, 0.12, 0.22, null, DRESSED); }
  archReveal(b, 'stone', ...door, 0, T, DRESSED); arch(b, mid, F, door[2] + 0.2, door[3] + 0.12, 0.05, 0.2); hood(b, mid, F, door[2], door[3]);
  for (const x of [2.55, W - 2.55]) { paired(b, x, F + 0.85, 1.55, 3.1, true, true); hood(b, x, F + 0.85, 1.55, 3.1); }
  paired(b, mid, F + 4.85, 1.5, 2.3, false, true);
  // string course under the battlements, with carved flowers along it
  const slope = Math.atan2(RISE, mid), run = Math.hypot(RISE, mid);
  for (const k of [-1, 1]) {
    const on = (d, up) => [mid + k * (mid - Math.cos(slope) * d) + k * Math.sin(slope) * up, H + Math.sin(slope) * d + Math.cos(slope) * up];
    const [ax, ay] = on(0.3, -0.25), [cx, cy] = on(run, -0.25); b.beam('stone', [ax, ay, 0.08], [cx, cy, 0.08], 0.14, 0.2, DRESSED);
    for (let d = 1.3; d < run - 0.3; d += 1.15) { const [x, y] = on(d, -0.25); b.box('stone', x, y, 0.16, 0.3, 0.3, 0.12, [0, 0, 0.78], DRESSED, 0.7); b.box('stone', x, y, 0.2, 0.26, 0.26, 0.1, null, DRESSED, 0.6); }
    const [px, py] = on(0, 0.12), [qx, qy] = on(run, 0.12); b.beam('concrete', [px, py, -0.14], [qx, qy, -0.14], 0.34, 0.42, ASHLAR);
    for (let i = 0; i < 6; i++) { const [x, y] = on(0.95 + i * 1.02, 0); b.box('concrete', x, y + 0.6, -0.14, 0.56, 0.95, 0.4, null, ASHLAR); b.box('stone', x, y + 1.1, -0.14, 0.68, 0.1, 0.52, null, DRESSED); } // merlons stepping up
  }
  const oct = (x, z, y0, stages, tip) => { let y = y0; for (const [rad, h] of stages) { b.tube('concrete', x, y, z, rad, rad, h, 8, ASHLAR); b.tube('stone', x, y + h - 0.09, z, rad + 0.09, rad + 0.09, 0.18, 8, DRESSED); y += h; } b.tube('stone', x, y, z, stages.at(-1)[0] + 0.03, 0.05, tip, 8, DRESSED); b.box('stone', x, y + tip + 0.05, z, 0.2, 0.2, 0.2, [0, 0.4, 0], DRESSED, 0.6); };
  for (const x of [0.05, W - 0.05]) { oct(x, -0.1, -2.2, [[0.56, 6.2], [0.46, 3.6]], 1.25); }
  oct(mid, -0.14, H + RISE - 0.1, [[0.2, 1.1]], 0.75); b.box('stone', mid, H + RISE - 0.55, 0.16, 0.24, 0.6, 0.2, null, DRESSED, 0.8);
  // one leaf of the door stands open, the other hangs shut behind it
  const leaf = (x, a) => { b.m.multiply(frameAt(x, 0, -T + 0.06, Math.cos(a), Math.sin(a))); const w = 0.85, g = x > mid ? -w : 0; b.box('door', g + w / 2, F + 1.25, 0, w, 2.5, 0.07, null, [0.34, 0.24, 0.2]); for (const u of [0.22, 0.44, 0.66]) b.box('darkwood', g + u, F + 1.3, 0, 0.04, 2.35, 0.12, null, [0.3, 0.22, 0.18]); for (const h of [0.35, 1.9]) b.box('iron', g + w / 2, F + h, 0, w * 0.9, 0.06, 0.13); b.frame(s.local); };
  leaf(mid - 0.87, 1.5); leaf(mid + 0.87, -1.42);
  // five steps, a half landing, iron rails
  b.box('stone', mid, F / 2 - 0.6, 0.65, 2.7, F + 1.16, 1.3, null, [0.86, 0.82, 0.74]); for (let i = 0; i < 5; i++) { const h = F - (i + 1) * (F / 5.5); b.box('stone', mid, h / 2 - 0.5, 1.45 + i * 0.3, 2.7, h + 1, 0.32, [0, r.range(-0.01, 0.01), 0], [0.84, 0.8, 0.72]); }
  for (const k of [-1, 1]) { const x = mid + k * 1.25; for (let i = 0; i < 12; i++) { const z = 0.15 + i * 0.24, f = z < 1.3 ? F : F * (1 - (z - 1.3) / 1.6); if (!r.chance(0.07)) { b.box('iron', x, f + 0.45, z, 0.025, 0.95, 0.025); b.box('iron', x, f + 0.55, z, 0.09, 0.09, 0.025, [0, 0, 0.78]); } } b.beam('iron', [x, F + 0.93, 0.05], [x, F + 0.93, 1.3], 0.05); b.beam('iron', [x, F + 0.93, 1.3], [x, 0.98, 2.9], 0.05); b.tube('iron', x, 0, 2.9, 0.05, 0.04, 1.1, 8); b.box('iron', x, 1.14, 2.9, 0.1, 0.12, 0.1, null, undefined, 0.3); s.solid(x - 0.05, x + 0.05, 0, 2.95, -0.5, F + 0.95, true); }
  s.deck(mid - 1.35, mid + 1.35, -0.1, 1.3, F); s.slope(mid, 3, mid, 1.25, 2.5, 0, F); s.solid(mid - 1.35, mid - 1.25, 0, 1.3, -1, F); s.solid(mid + 1.25, mid + 1.35, 0, 1.3, -1, F);
  // --- sides: brick, buttressed, the same windows without their hoods; dentils at the eaves; slates
  const flank = [2.9, 6.3, 9.7, 13.1];
  for (const k of [0, 1]) {
    b.frame(s.local.clone().multiply(k ? frameAt(W, 0, 0, 0, -1) : frameAt(0, 0, -D, 0, 1))); const u = (z) => (k ? z : D - z);
    b.wall('brick', 0, D, -2.2, H, 0, [], BRICK); b.box('stone', D / 2, 0.3, 0.05, D, 0.3, 0.16, null, DRESSED);
    for (const z of flank) paired(b, u(z), F + 0.85, 1.4, 3.1, true); for (const z of [1.2, 4.6, 8, 11.4, 14.8]) buttress(b, u(z), 4.7);
    for (let z = 0.2; z < D; z += 0.42) b.box('stone', z, H - 0.18, 0.09, 0.2, 0.18, 0.2, null, DRESSED);
  }
  b.frame(s.local.clone().multiply(frameAt(W, 0, -D, -1, 0))); b.wall('brick', 0, W, -2.2, H, 0, [], BRICK); b.tri('brick', [0, H, 0], [W, H, 0], [mid, H + RISE, 0], BRICK); for (const x of [3, W - 3]) paired(b, x, 1.5, 1.2, 2.2); b.box('door', mid, 1.05, 0.02, 1, 2.1, 0.08, null, [0.4, 0.32, 0.28]); b.box('stone', mid, 2.2, 0.06, 1.4, 0.2, 0.2, null, DRESSED);
  b.frame(s.local.clone().multiply(frameAt(W, 0, 0, 0, -1))); roof(b, 'slate', 0.3, D + 0.15, 0, -W, H, RISE, r, { sag: 0.1, over: 0.25, tint: [0.72, 0.7, 0.72] }); b.frame(s.local);
  nameBoard(b, s.signs, p.name, 2.55, 0.42 + F, 0.24, 3.1, 0.4); // the venue's board, under the left window
  for (const x of [mid - 1.5, mid + 1.5]) { lantern(b, x, F + 2.2, 0.42, 0.25); b.beam('iron', [x, F + 2.72, 0], [x, F + 2.72, 0.46], 0.035); }

  // --- the hall: painted near black, a green bar behind slats, as the venue's own pictures show it
  const OAK = [0.17, 0.155, 0.15];
  const G = F + 2.95, gz = -4.3, hall = walls(b, s.local, { x0: X0, x1: X1, z0: Z0, z1: Z1, y0: F - 0.1, y1: H }, 'plaster', [0.13, 0.13, 0.14], { s: null });
  floor(b, 'wood', X0, X1, Z0, 0, F, r, [2.4, 0.17], [0.46, 0.47, 0.5]);
  hall('s', () => { pierced(b, 'plaster', 0, X1 - X0, F - 0.1, H, 0, { arches: [[mid - X0, ...door.slice(1)]] }, [0.13, 0.13, 0.14]); paired(b, mid - X0, F + 4.75, 1.4, 2); });
  for (const k of ['e', 'w']) hall(k, (len) => { for (const z of flank) { const v = k === 'e' ? -z - Z0 : z - T; if (v > 1 && v < len - 1) paired(b, v, F + 0.95, 1.4, 3, true); } });
  for (const k of ['n', 'e', 'w']) hall(k, (len) => { for (let u = 0.25; u < len; u += 0.5) { const g = r.range(0.8, 1.05); if (!r.chance(0.04)) b.box('darkwood', u, F + 0.42, 0.02, 0.47, 0.84, 0.04, null, OAK.map((v) => v * g)); b.box('darkwood', u, F + 0.42, 0.045, 0.33, 0.6, 0.03, null, OAK.map((v) => v * g * 1.15)); } b.box('darkwood', len / 2, F + 0.87, 0.05, len, 0.07, 0.11, null, OAK); });
  // panelled timber ceiling, sloping up to a flat middle; it lost a panel or two
  const ribs = 7, prof = [[X0, H], [3.3, TOP], [W - 3.3, TOP], [X1, H]], bay = (Z1 - Z0) / ribs;
  for (let j = 0; j < ribs; j++) for (let q = 0; q < 3; q++) { const [ax, ay] = prof[q], [cx, cy] = prof[q + 1], n = q === 1 ? 4 : 3, z0 = Z0 + bay * j, z1 = z0 + bay; for (let i = 0; i < n; i++) { const x = (k) => ax + ((cx - ax) * k) / n, y = (k) => ay + ((cy - ay) * k) / n, g = r.range(0.7, 1), lost = (j === 2 && q === 1 && i === 2) || (j === 4 && q === 0 && i === 1); b.quad(lost ? 'void' : 'darkwood', [x(i), y(i), z0], [x(i + 1), y(i + 1), z0], [x(i + 1), y(i + 1), z1], [x(i), y(i), z1], undefined, [0.13 * g, 0.12 * g, 0.12 * g]); b.beam('darkwood', [x(i), y(i) - 0.03, z0], [x(i), y(i) - 0.03, z1], 0.08, 0.08, [0.1, 0.095, 0.09]); } b.beam('darkwood', [ax, ay - 0.06, z0], [cx, cy - 0.06, z0], 0.16, 0.18, [0.12, 0.11, 0.105]); }
  hall('n', (len) => b.quad('plaster', [0, H, 0], [len, H, 0], [len - 2.8, TOP, 0], [2.8, TOP, 0], undefined, [0.11, 0.11, 0.12])); hall('s', (len) => b.quad('plaster', [0, H, 0], [len, H, 0], [len - 2.8, TOP, 0], [2.8, TOP, 0], undefined, [0.11, 0.11, 0.12]));
  // porch under the gallery, with the way through left open
  const P = -2.6, pw = 1.5; for (const [a, c] of [[X0, mid - pw / 2], [mid + pw / 2, X1]]) { b.box('darkwood', (a + c) / 2, (F + G) / 2, P, c - a, G - F, 0.12, null, OAK); for (let u = a + 0.45; u < c - 0.2; u += 0.85) for (const k of [-1, 1]) b.box('darkwood', u, F + 1.4, P + k * 0.07, 0.62, 2.2, 0.03, null, OAK.map((v) => v * 1.18)); s.solid(a, c, P - 0.1, P + 0.1, F - 1, G); }
  b.box('darkwood', mid, G - 0.3, P, pw, 0.6, 0.12, null, OAK);
  b.box('darkwood', mid, G, (Z1 + gz) / 2, X1 - X0, 0.2, Z1 - gz, null, [0.32, 0.25, 0.2]); for (let i = 0; i < 12; i++) { const x = X0 + ((i + 0.5) * (X1 - X0)) / 12, g = r.range(0.85, 1.1); b.box('darkwood', x, G + 0.5, gz, (X1 - X0) / 12 - 0.03, 0.95, 0.06, null, OAK.map((v) => v * g)); b.box('darkwood', x, G + 0.5, gz - 0.04, 0.55, 0.62, 0.04, null, OAK.map((v) => v * g * 1.2)); } b.box('darkwood', mid, G + 1.02, gz, X1 - X0, 0.09, 0.2, null, [0.5, 0.38, 0.29]); b.box('darkwood', mid, G - 0.02, gz, X1 - X0, 0.26, 0.14, null, [0.46, 0.35, 0.27]);
  for (const x of [2.7, W - 2.7]) { b.tube('iron', x, F, gz + 0.12, 0.09, 0.07, G - F, 12); b.tube('iron', x, F, gz + 0.12, 0.16, 0.11, 0.18, 12); s.solid(x - 0.12, x + 0.12, gz, gz + 0.24, F - 1, G, true); }
  // stage with a hanging screen and two stacks of speakers
  const sz = Z0 + 3, sh = 0.62; b.box('darkwood', mid, F + sh / 2, (Z0 + sz) / 2, 7.4, sh, 3, null, [0.24, 0.2, 0.17]); floor(b, 'wood', mid - 3.7, mid + 3.7, Z0, sz, F + sh + 0.004, r, [2.4, 0.2], [0.34, 0.29, 0.25]); s.deck(mid - 3.7, mid + 3.7, Z0, sz, F + sh); s.solid(mid - 3.7, mid - 1, sz - 0.05, sz, F - 1, F + sh, true); s.solid(mid + 1, mid + 3.7, sz - 0.05, sz, F - 1, F + sh, true); for (const k of [-1, 1]) s.solid(mid + k * 3.7 - 0.04, mid + k * 3.7 + 0.04, Z0, sz, F - 1, F + sh, true);
  b.box('darkwood', mid, F + sh / 4, sz + 0.2, 2, sh / 2, 0.4, null, [0.3, 0.25, 0.21]); s.deck(mid - 1, mid + 1, sz, sz + 0.4, F + sh / 2);
  const scr = [mid - 1.75, mid + 1.75, F + sh + 1.25, F + sh + 3.2, Z0 + 0.35]; b.quad('pale', [scr[0], scr[2] + 0.12, scr[4]], [scr[1], scr[2] - 0.1, scr[4] + 0.12], [scr[1], scr[3], scr[4]], [scr[0], scr[3], scr[4]], undefined, [1.7, 1.7, 1.65]); b.box('void', mid, (scr[2] + scr[3]) / 2 + 0.03, scr[4] - 0.03, 3.74, scr[3] - scr[2] + 0.2, 0.02); b.beam('metal', [scr[0] - 0.1, scr[3] + 0.04, scr[4]], [scr[1] + 0.1, scr[3] + 0.04, scr[4]], 0.1); for (const x of [scr[0] + 0.3, scr[1] - 0.3]) b.beam('iron', [x, scr[3], scr[4]], [x, TOP, scr[4]], 0.02);
  for (const k of [-1, 1]) { const x = mid + k * 3.05, z = Z0 + 1; for (const [h, y, w] of [[0.75, 0, 0.7], [0.62, 0.77, 0.5]]) { b.box('darkwood', x, F + sh + y + h / 2, z, w, h, 0.55, [0, -k * 0.2, 0], [0.09, 0.09, 0.1]); b.tube('iron', x, F + sh + y + h / 2 - 0.02, z + 0.29, 0.02, 0.02, 0.04, 6); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, c = ((i + 1) / 12) * 6.283, R = w * 0.34; b.tri('void', [x, F + sh + y + h / 2, z + 0.34], [x + Math.cos(a) * R, F + sh + y + h / 2 + Math.sin(a) * R, z + 0.34], [x + Math.cos(c) * R, F + sh + y + h / 2 + Math.sin(c) * R, z + 0.34]); } } s.solid(x - 0.4, x + 0.4, z - 0.35, z + 0.35, F, F + sh + 1.5, true); }
  // the bar down the right-hand side: slatted front, thick timber top, tiles, lit fridges, BAR in bulbs
  const bx = X1 - 1.7, z0 = -10.3, z1 = -5.6, zc = (z0 + z1) / 2, len = z1 - z0; b.box('darkwood', bx, F + 0.52, zc, 0.36, 1.04, len, null, [0.07, 0.07, 0.07]); for (let z = z0 + 0.04; z < z1; z += 0.085) b.box('wood', bx - 0.2, F + 0.52, z, 0.045, 1.02, 0.045, null, [0.42, 0.28, 0.18]); b.box('wood', bx - 0.06, F + 1.1, zc, 0.72, 0.075, len + 0.2, null, [0.98, 0.68, 0.42]); s.solid(bx - 0.42, bx + 0.25, z0, z1, F - 1, F + 1.14, true);
  b.frame(s.local.clone().multiply(frameAt(X1 - 0.08, 0, z0 - 0.1, 0, 1))); // facing the hall from the wall behind the bar
  for (let i = 0; i < 6; i++) for (const y of [1.4, 2.2]) picture(b, 'tiles', 0.42 + i * 0.8, F + y, 0.8, 0.8, 0.02); for (let i = 0; i < 5; i++) { const x = 0.52 + i * 0.94; b.box('iron', x, F + 0.46, 0.27, 0.9, 0.9, 0.5); b.box('opal', x, F + 0.46, 0.523, 0.76, 0.76, 0.004, null, i === 2 ? [0.02, 0.02, 0.03] : [0.04, 0.07, 0.11]); for (const y of [0.2, 0.46, 0.7]) for (let k = 0; k < 7; k++) if (r.chance(0.75)) b.tube('smooth', x - 0.33 + k * 0.11, F + y - 0.08, 0.545, 0.03, 0.026, 0.15, 7, r.pick([[0.2, 0.5, 0.2], [0.7, 0.3, 0.1], [0.75, 0.75, 0.7], [0.5, 0.1, 0.1]])); b.quad('leaded', [x - 0.4, F + 0.05, 0.59], [x + 0.4, F + 0.05, 0.59], [x + 0.4, F + 0.87, 0.59], [x - 0.4, F + 0.87, 0.59]); } b.box('wood', 2.4, F + 0.95, 0.3, 4.8, 0.06, 0.6, null, [0.98, 0.68, 0.42]);
  b.frame(s.local.clone().multiply(frameAt(X1 - 0.06, F, z0 + 2.3, 0, 1))); for (const y of [1.32, 1.72, 2.12, 2.56]) { b.box('wood', 0, y, 0.16, 4.7, 0.045, 0.28, null, [0.85, 0.58, 0.36]); if (y < 2.5) for (let x = -2.2; x < 2.25; x += 0.115) if (r.chance(0.72)) { const c = r.pick([[4, 9, 4], [9, 5, 2], [7, 8, 9], [9, 2, 2]]), h = r.range(0.17, 0.25); b.tube('glass', x, y + 0.02, 0.16, 0.036, 0.035, h * 0.7, 7, c); b.tube('glass', x, y + 0.02 + h * 0.7, 0.16, 0.03, 0.012, h * 0.4, 7, c); } } for (const x of [-2.33, -0.8, 0.8, 2.33]) b.box('wood', x, 1.94, 0.16, 0.045, 1.28, 0.28, null, [0.85, 0.58, 0.36]);
  picture(b, 'bar', 0, 2.95, 1.7, 0.62, 0.14, [0.06, 0.05, 0.05]); for (let i = 0; i < 26; i++) b.box('opal', -2.3 + i * 0.184, 2.62 + Math.sin(i * 1.7) * 0.03, 0.31, 0.022, 0.022, 0.022, null, [1, 0.8, 0.5]); b.frame(s.local);
  for (const z of [-7.4, -7.7, -8, -8.3]) { b.tube('metal', bx + 0.02, F + 1.14, z, 0.035, 0.028, 0.26, 8, [1.3, 0.95, 0.4]); b.box('metal', bx - 0.05, F + 1.36, z, 0.14, 0.05, 0.04, null, [1.3, 0.95, 0.4]); }
  // walls of leaves either end of the bar, and a chalkboard in an arched window frame
  hall('e', (l) => { const at = (z) => z - Z0; for (const z of [-4.95, -10.95]) for (const y of [0.55, 1.65, 2.75]) picture(b, 'leaves', at(z), F + y, 1.1, 1.1, 0.12); for (let i = 0; i < 150; i++) { const z = r.chance(0.5) ? -4.95 : -10.95, g = r.range(0.5, 1.2); b.box('smooth', at(z) + r.range(-0.58, 0.58), F + r.range(0.05, 3.3), 0.15, 0.1, 0.13, 0.012, [r.range(-0.7, 0.7), r.range(-0.7, 0.7), r() * 3], [0.1 * g, 0.24 * g, 0.07 * g]); } void l; });
  hall('n', (l) => { picture(b, 'chalk', l - 1.35, F + 1.75, 1.15, 1.5, 0.05); b.box('darkwood', l - 1.35, F + 0.95, 0.06, 1.35, 0.1, 0.1, null, [0.2, 0.14, 0.12]); arch(b, l - 1.35, F + 1, 1.2, 2.2, 0.06, 0.1); });
  // balls of lights over the floor and strings of them along the walls, a few still burning
  for (const [x, y, z, R] of [[3.4, 5.6, -9.5, 0.5], [7.9, 5.2, -10.6, 0.34]]) { b.beam('iron', [x, y, z], [x, TOP, z], 0.015); for (let i = 0; i < 6; i++) { const a = -1.571 + (i * Math.PI) / 6, c = a + Math.PI / 6; b.tube('iron', x, y + Math.sin(a) * R, z, Math.cos(a) * R + 0.001, Math.cos(c) * R + 0.001, (Math.sin(c) - Math.sin(a)) * R, 14); } for (let i = 0; i < 90; i++) { const v = 1 - (2 * (i + 0.5)) / 90, a = i * 2.39996, q = Math.sqrt(1 - v * v) * (R + 0.012); if (!r.chance(0.3)) b.box('opal', x + Math.cos(a) * q, y + v * (R + 0.012), z + Math.sin(a) * q, 0.022, 0.022, 0.022, null, [0.75, 0.9, 1.2]); } }
  for (const x of [X0 + 0.1, X1 - 0.1]) for (let i = 0; i < 90; i++) { const z = Z0 + 0.3 + i * 0.12; if (z < gz - 0.2 && r.chance(0.7)) b.box('opal', x, F + 4.75 - Math.abs(Math.sin(i * 0.21)) * 0.45, z, 0.018, 0.018, 0.018, null, [1, 0.72, 0.36]); }
  // chairs: a stack by the wall, some thrown over, one facing the stage
  const chair = (x, y, z, a, tip = 0) => { b.m.multiply(frameAt(x, F + y, z, Math.cos(a), Math.sin(a))); if (tip) b.m.multiply(frameAt(0, 0.25, 0, 1, 0).makeRotationX(tip).setPosition(0, 0.24, 0)); b.box('red', 0, 0.46, 0, 0.42, 0.05, 0.42, null, [0.55, 0.5, 0.5]); b.box('red', 0, 0.78, -0.2, 0.4, 0.3, 0.04, [-0.12, 0, 0], [0.55, 0.5, 0.5]); for (const i of [-1, 1]) { b.beam('metal', [i * 0.19, 0, 0.2], [i * 0.19, 0.46, 0.17], 0.025); b.beam('metal', [i * 0.19, 0, -0.22], [i * 0.19, 0.95, -0.22], 0.025); } b.frame(s.local); };
  for (let i = 0; i < 6; i++) chair(1, i * 0.13, -5.4, -1.57 + r.range(-0.04, 0.04)); for (let i = 0; i < 4; i++) chair(1, i * 0.13, -6.1, -1.57); s.solid(0.6, 1.3, -6.4, -5.1, F - 1, F + 1.3, true);
  chair(1.6, 0, -8.6, 0.8, 1.5); chair(2.1, 0, -10.6, 2.2, -1.45); chair(mid - 0.4, 0, -9.6, 3.14); s.solid(mid - 0.62, mid - 0.18, -9.85, -9.35, F - 1, F + 0.9, true);
  // candles along the stage and one on the bar; a dead mirror ball
  const lit = []; for (const x of [mid - 2.9, mid - 2.6, mid - 1.5, mid + 1.4, mid + 2.5, mid + 2.8]) candle(b, x, F + sh, sz - 0.2 - r() * 0.2, 0.1 + r() * 0.14); lit.push({ ...s.light(mid - 2, F + sh + 0.9, sz - 0.1, 16), tint: [0.55, 0.2, 1] }, { ...s.light(mid + 2.1, F + sh + 0.9, sz - 0.1, 16), tint: [0.75, 0.2, 0.95] }); candle(b, bx - 0.1, F + 1.14, -6.1, 0.2); lit.push(s.light(bx - 0.3, F + 1.65, -6.1, 7));
  b.beam('iron', [mid, TOP, -8.2], [mid, 6.75, -8.2], 0.02); for (let i = 0; i < 6; i++) { const a = -1.571 + (i * Math.PI) / 6, c = a + Math.PI / 6; b.tube('metal', mid, 6.45 + Math.sin(a) * 0.3, -8.2, Math.cos(a) * 0.3 + 0.001, Math.cos(c) * 0.3 + 0.001, (Math.sin(c) - Math.sin(a)) * 0.3, 14, [1.5, 1.5, 1.6]); }
  lantern(b, mid, F + 2.3, -1.5, 0.3); lit.push(s.light(mid, F + 2.1, -1.5, 5), s.light(mid + 1.5, F + 2.1, 0.75, 5, false), s.light(mid - 1.5, F + 2.1, 0.75, 5, false));
  for (let i = 0; i < 40; i++) b.box(r.chance(0.5) ? 'plaster' : 'pale', r.range(X0 + 0.3, X1 - 2.4), F + 0.015, r.range(sz + 0.5, -3), r.range(0.06, 0.24), 0.025, r.range(0.06, 0.24), [0, r() * 3, 0], [0.6, 0.56, 0.48]);
  // --- what you can't walk through
  s.solid(-0.1, X0, -D, 0, -3, 12); s.solid(X1, W + 0.1, -D, 0, -3, 12); s.solid(0, W, -D, Z0, -3, 12); s.solid(-0.5, mid - door[2] / 2, Z1, 0.2, -3, 12); s.solid(mid + door[2] / 2, W + 0.5, Z1, 0.2, -3, 12); s.solid(0, W, Z1, 0, F + 3, 12); for (const z of [1.2, 4.6, 8, 11.4, 14.8]) for (const x of [-0.55, W + 0.55]) s.solid(x - 0.55, x + 0.55, -z - 0.4, -z + 0.4, -3, 5);
  s.room(X0, X1, Z0, -0.05, F, TOP + 0.5); s.sink(-0.1, W + 0.1, -D, 0, F - 0.14);
  return lit;
}

/** Books in a run along a shelf, some leaning, some gone. */
function shelf(b, r, x0, x1, y, z, deep, face) {
  for (let x = x0; x < x1 - 0.05;) { if (r.chance(0.13)) { x += r.range(0.1, 0.4); continue; } const w = Math.min(x1 - x, r.range(0.05, 0.16)), h = r.range(0.19, 0.28), g = r.range(0.3, 0.9), c = r.pick([[0.55, 0.16, 0.13], [0.16, 0.26, 0.4], [0.2, 0.34, 0.22], [0.62, 0.55, 0.4], [0.4, 0.3, 0.22], [0.75, 0.72, 0.66], [0.35, 0.2, 0.35]]); b.box('pale', x + w / 2, y + h / 2, z + face * r.range(0, 0.03), w - 0.004, h, deep, [0, 0, r.chance(0.08) ? r.range(-0.25, 0.25) : 0], c.map((v) => v * g)); x += w; }
}

/** Four slopes meeting at a short ridge, over a block that runs from zf back to zb. */
function hipped(b, mat, x0, x1, zf, zb, eave, rise, over, tint) {
  const a = x0 - over, c = x1 + over, f = zf + over, k = zb - over, half = Math.min(c - a, f - k) / 2, y = eave - 0.1, t = eave + rise, l = [a + half, t, (f + k) / 2 + Math.max(0, (f - k) / 2 - half)], r = [c - half, t, (f + k) / 2 - Math.max(0, (f - k) / 2 - half)];
  b.quad(mat, [a, y, f], [c, y, f], r, l, undefined, tint); b.quad(mat, [c, y, k], [a, y, k], l, r, undefined, tint); b.quad(mat, [a, y, k], [a, y, f], l, l, undefined, tint); b.quad(mat, [c, y, f], [c, y, k], r, r, undefined, tint);
  for (const [m, n] of [[[a, y, f], l], [[a, y, k], l], [[c, y, f], r], [[c, y, k], r], [l, r]]) if (m[0] !== n[0]) b.beam('clay', [m[0], m[1] + 0.03, m[2]], [n[0], n[1] + 0.03, n[2]], 0.2, 0.09, tint.map((v) => v * 0.85));
  for (const [m, n] of [[[a, y, f], [c, y, f]], [[c, y, f], [c, y, k]], [[c, y, k], [a, y, k]], [[a, y, k], [a, y, f]]]) { b.beam('pale', [m[0], y - 0.05, m[2]], [n[0], y - 0.05, n[2]], 0.05, 0.2, [0.3, 0.24, 0.2]); b.beam('iron', [m[0], y + 0.02, m[2]], [n[0], y + 0.02, n[2]], 0.11, 0.09); }
  b.quad('pale', [a, y - 0.12, k], [c, y - 0.12, k], [c, y - 0.12, f], [a, y - 0.12, f], undefined, [0.3, 0.25, 0.21]);
}

/**
 * Newent Library as photographed from the road (Geograph 3063550): a square
 * red-brick block of two storeys under a hipped roof of brown tiles, slit windows
 * in pairs, a porch with a white gable on brick piers, and long low wings whose
 * windows rise into little gables. How it is fitted out inside is made up.
 */
function library(b, p, s) {
  const r = rng(1690), W = p.w, D = p.depth, F = 0.36, T = 0.32, X0 = T, X1 = W - T, Z1 = -T, Z0 = -D + T, C = 2.95 + F, c = p.door, door = { x0: c - 0.9, x1: c + 0.9, y0: F, y1: F + 2.3, door: true }, tint = [1.02, 0.8, 0.7], tiles = [0.62, 0.56, 0.5];
  // --- outside: the block, towards the right-hand end, stands a little forward of its wings
  const L0 = c - 4.4, L1 = c + 4.4, H = 5.9, LOW = 3.45, UP = 2.5, f = 0.1, grey = [0.34, 0.36, 0.38], bays = [1.9, 5.6, 9.3, 23.9], tall = bays.map((x) => ({ x0: x, x1: x + 1.3, y0: F + 0.45, y1: F + 2.75 }));
  const slits = [[1.5, 3.95, 5.2], [2.45, 3.95, 5.2], [-2.6, 1, 2.45], [1.75, 0.75, 2.45]].map(([x, y0, y1]) => ({ x0: c + x, x1: c + x + 0.5, y0, y1 }));
  const slit = (o, z) => { b.reveal('brick', o, z, 0.14, tint); b.darkness(o, z, 0.5); const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2, h = o.y1 - o.y0; for (const e of [o.x0 + 0.03, o.x1 - 0.03]) b.box('pale', e, y, z - 0.1, 0.05, h, 0.05, null, grey); for (const e of [o.y0 + 0.03, o.y0 + h * 0.62, o.y1 - 0.03]) b.box('pale', x, e, z - 0.1, 0.5, 0.05, 0.05, null, grey); if (r.chance(0.75)) b.quad('glass', [o.x0, o.y0, z - 0.1], [o.x1, o.y0, z - 0.1], [o.x1, o.y1, z - 0.1], [o.x0, o.y1, z - 0.1]); b.box('brick', x, o.y0 - 0.05, z + 0.03, 0.62, 0.1, 0.12, null, [0.8, 0.62, 0.55]); };
  b.wall('brick', L0, L1, -2.2, H, f, [door, ...slits], tint); b.reveal('brick', door, f, T + f, tint); for (const o of slits) slit(o, f);
  b.wall('brick', 0, L0, -2.2, LOW, 0, tall.filter((o) => o.x1 < L0), tint); b.wall('brick', L1, W, -2.2, LOW, 0, tall.filter((o) => o.x0 > L1), tint);
  for (const x of [L0, L1]) { for (const [z0, z1, y0] of [[-D - f, f, LOW - 0.04], [0, f, -2.2], [-D - f, -D, -2.2]]) { const q = [[x, y0, z0], [x, y0, z1], [x, H, z1], [x, H, z0]]; x === L0 ? b.quad('brick', ...q, undefined, tint) : b.quad('brick', q[1], q[0], q[3], q[2], undefined, tint); } } // only above the wings and where it stands forward: lower down it would cut across the reading room
  for (const y of [0.3, 3.55]) b.box('brick', c, y, f + 0.01, L1 - L0, 0.09, 0.05, null, [0.72, 0.52, 0.46]); // a course of darker brick
  const back = s.local.clone().multiply(frameAt(W, 0, -D, -1, 0)), rear = [3, 7, 11, 15.5, 19.5, 23.5].map((u) => ({ x0: u - 0.6, x1: u + 0.6, y0: 1.6, y1: 2.6 }));
  b.frame(back); b.wall('brick', 0, W, -2.2, LOW, 0, rear, tint); b.wall('brick', W - L1, W - L0, -2.2, H, f, rear.filter((o) => o.x0 > W - L1 && o.x1 < W - L0), tint); for (const o of rear) windowInto(b, o, 0, r, { wallMat: 'brick', boarded: r.chance(0.5), bars: [2, 2], tint });
  // the wings, their roofs, and a small gable over every window
  const pitch = UP / (D / 2);
  for (const [u, v, end] of [[0, L0, 0], [L1, W, W]]) {
    b.frame(s.local.clone().multiply(end ? frameAt(W, 0, 0, 0, -1) : frameAt(0, 0, -D, 0, 1))); b.wall('brick', 0, D, -2.2, LOW, 0, [], tint); b.tri('brick', [0, LOW, 0], [D, LOW, 0], [D / 2, LOW + UP, 0], tint); for (const k of [-1, 1]) b.beam('pale', [D / 2 + k * (D / 2 + 0.3), LOW - 0.2, 0.12], [D / 2, LOW + UP + 0.02, 0.12], 0.06, 0.2, [0.3, 0.24, 0.2]);
    b.frame(s.local); roof(b, 'clay', u - (end ? 0 : 0.3), v + (end ? 0.3 : 0), 0, -D, LOW, UP, r, { sag: 0.07, over: 0.35, cell: 0.8, hole: 0.12, tint: tiles, cut: (x, side, k) => side > 0 && k < 0.05 && bays.some((q) => Math.abs(x - q - 0.65) < 0.8) });
    b.beam('iron', [u, LOW - 0.08, 0.36], [v, LOW - 0.08, 0.36], 0.1, 0.09); for (const x of end ? [W - 0.18] : [0.18]) b.beam('iron', [x, 0, 0.09], [x, LOW - 0.1, 0.2], 0.08);
  }
  for (const o of tall) {
    const m = (o.x0 + o.x1) / 2, e = 1.0, y = LOW - 0.12, t = LOW + 1.05, z = 0.34, k = -(t - LOW) / pitch, n = 2, w = (o.x1 - o.x0) / n;
    b.tri('brick', [m - 0.86, LOW - 0.1, 0.012], [m + 0.86, LOW - 0.1, 0.012], [m, t - 0.1, 0.012], tint); b.tri('glass', [m - 0.42, LOW + 0.04, 0.02], [m + 0.42, LOW + 0.04, 0.02], [m, LOW + 0.56, 0.02]);
    for (const q of [-1, 1]) { const g = [[m + q * e, y, z], [m + q * e, y, 0.05], [m, t, k], [m, t, z]]; q > 0 ? b.quad('clay', ...g, undefined, tiles) : b.quad('clay', g[1], g[0], g[3], g[2], undefined, tiles); b.beam('pale', [m + q * e, y - 0.06, z], [m, t - 0.04, z], 0.05, 0.17, [0.3, 0.24, 0.2]); b.beam('pale', [m + q * 0.44, LOW + 0.03, 0.04], [m, LOW + 0.58, 0.04], 0.05, 0.05, grey); }
    b.reveal('brick', o, 0, T, tint); b.box('brick', m, o.y0 - 0.05, 0.05, 1.5, 0.11, 0.2, null, [0.8, 0.62, 0.55]); for (let i = 0; i <= n; i++) b.box('pale', o.x0 + w * i, (o.y0 + o.y1) / 2, -0.14, 0.06, o.y1 - o.y0, 0.07, null, grey); for (const h of [o.y0 + 0.03, o.y0 + 1.5, o.y1 - 0.03]) b.box('pale', m, h, -0.14, 1.3, 0.06, 0.07, null, grey);
    if (r.chance(0.8)) b.quad('leaded', [o.x0, o.y0, -0.14], [o.x1, o.y0, -0.14], [o.x1, o.y1, -0.14], [o.x0, o.y1, -0.14]); else b.box('wood', m, (o.y0 + o.y1) / 2, 0.02, 1.45, 1.9, 0.03, [0, 0, 0.03], [0.8, 0.74, 0.62]);
  }
  hipped(b, 'clay', L0, L1, f, -D - f, H, 2.5, 0.55, tiles); for (const x of [L0 + 0.15, L1 - 0.15]) b.beam('iron', [x, 0, f + 0.08], [x, H - 0.2, f + 0.12], 0.08);
  b.box('pale', L0 + 0.7, H - 0.75, f + 0.1, 0.24, 0.32, 0.12, null, [0.9, 0.9, 0.84]); // burglar alarm, silent
  // porch: a white gable on two brick piers, red rails between them and the wall
  for (const k of [-1, 1]) {
    const x = c + k * 1.42; b.box('brick', x, F + 0.72, 1.95, 0.46, 3.44, 0.46, null, tint); b.box('concrete', x, F + 2.42, 1.95, 0.54, 0.08, 0.54, null, [0.6, 0.58, 0.54]); s.solid(x - 0.23, x + 0.23, 1.72, 2.18, -1, F + 2.4); b.box('darkwood', x, F + 2.5, 1.05, 0.18, 0.18, 2.1, null, [0.4, 0.33, 0.28]);
    const e = c + k * 2.05, y = F + 2.45, t = F + 3.8, q = [[e, y, 2.4], [e, y, 0], [c, t, 0], [c, t, 2.4]]; k > 0 ? b.quad('clay', ...q, undefined, tiles) : b.quad('clay', q[1], q[0], q[3], q[2], undefined, tiles); b.beam('pale', [e, y - 0.05, 2.4], [c, t - 0.02, 2.4], 0.05, 0.18, [0.92, 0.91, 0.85]);
  }
  b.box('pale', c, F + 2.52, 2.2, 3.7, 0.16, 0.12, null, [0.92, 0.91, 0.85]); b.tri('pale', [c - 1.85, F + 2.58, 2.2], [c + 1.85, F + 2.58, 2.2], [c, F + 3.76, 2.2], [0.95, 0.94, 0.88]); b.quad('pale', [c - 1.9, F + 2.56, 0.1], [c + 1.9, F + 2.56, 0.1], [c + 1.9, F + 2.56, 2.2], [c - 1.9, F + 2.56, 2.2], undefined, [0.5, 0.49, 0.45]);
  for (const h of [0.35, 0.65, 0.95]) b.beam('red', [c + 1.42, F + h, 0.1], [c + 1.42, F + h, 1.75], 0.05); for (let i = 0; i < 4; i++) b.beam('red', [c + 1.42, F, 0.3 + i * 0.42], [c + 1.42, F + 0.95, 0.3 + i * 0.42], 0.04); s.solid(c + 1.36, c + 1.48, 0, 1.75, -1, F + 0.95, true);
  b.box('smooth', c + 3.35, F + 1.65, f + 0.05, 1.95, 0.72, 0.06, null, [0.03, 0.03, 0.035]); { const g = s.signs.get('The Library'), w = Math.min(1.75, (0.36 * g.w) / g.h), x = c + 3.35, y = F + 1.68, h = (w * g.h) / g.w; b.quad('sign', [x - w / 2, y - h / 2, f + 0.09], [x + w / 2, y - h / 2, f + 0.09], [x + w / 2, y + h / 2, f + 0.09], [x - w / 2, y + h / 2, f + 0.09], g.uv, [1.5, 1.6, 2]); [[0.75, 0.6, 0.08], [0.75, 0.3, 0.06], [0.7, 0.08, 0.2], [0.35, 0.12, 0.45], [0.1, 0.3, 0.65], [0.1, 0.45, 0.25]].forEach((t, i) => b.box('smooth', c + 2.55 + i * 0.32, F + 1.33, f + 0.085, 0.32, 0.07, 0.012, null, t)); } lantern(b, c, F + 2.02, 1.6, 0.6);
  b.box('brick', c, F / 4 - 0.5, 1.95, 2.38, F / 2 + 1, 1, null, [0.9, 0.72, 0.64]); // one deep step
  // landing, and a ramp with a handrail coming up from the left
  const L = 4.6; b.box('brick', c, F / 2 - 0.5, 0.75, 2.4, F + 0.98, 1.5, null, [0.8, 0.68, 0.62]); b.quad('concrete', [c - 1.2 - L, 0.02, 1.45], [c - 1.2, F - 0.01, 1.45], [c - 1.2, F - 0.01, 0.1], [c - 1.2 - L, 0.02, 0.1], undefined, [0.68, 0.67, 0.63]); b.quad('brick', [c - 1.2 - L, -1, 1.45], [c - 1.2, -1, 1.45], [c - 1.2, F - 0.01, 1.45], [c - 1.2 - L, 0.02, 1.45], undefined, [0.8, 0.68, 0.62]);
  for (let i = 0; i <= 5; i++) { const x = c - 1.2 - (L * i) / 5, y = F * (1 - i / 5); b.beam('iron', [x, y - 0.1, 1.4], [x, y + 0.95, 1.4], 0.045); } for (const h of [0.55, 0.95]) b.beam('iron', [c - 1.2, F + h, 1.4], [c - 1.2 - L, h, 1.4], 0.05);
  s.deck(c - 1.2, c + 1.2, -T - 0.1, 1.5, F); s.deck(c - 1.2, c + 1.3, 1.45, 2.45, F / 2); s.slope(c - 1.2 - L, 0.78, c - 1.15, 0.78, 1.35, 0, F); s.solid(c - 1.2 - L, c - 1.2, 1.38, 1.44, -1, F + 0.95, true);
  for (const k of [-1, 1]) { b.box('metal', c + k * 0.86, F + 1.15, -0.2, 0.07, 2.3, 0.08, null, [0.55, 0.56, 0.58]); b.box('metal', c + k * 0.72, F + 1.1, -0.27, 0.05, 2.2, 0.05, null, [0.55, 0.56, 0.58]); } // outer doors, stuck open
  // the flagpole, with what the weather has left of the flag
  const fx = c + 5.4, fz = 1.5; b.tube('pale', fx, -0.6, fz, 0.07, 0.035, 8.6, 10, [1, 1, 0.96]); b.tube('concrete', fx, -0.3, fz, 0.2, 0.18, 0.4, 12); s.solid(fx - 0.1, fx + 0.1, fz - 0.1, fz + 0.1, -1, 4, true);
  for (let i = 0; i < 6; i++) { const u = i * 0.12, y = 7.5 - i * 0.1, h = 0.9 - i * 0.08 - r() * 0.16, q = [fx + 0.05 + u, fx + 0.17 + u], z = [Math.sin(i * 1.2) * 0.09, Math.sin((i + 1) * 1.2) * 0.09]; b.quad(i % 3 === 1 ? 'pale' : 'red', [q[0], y - h, fz + z[0]], [q[1], y - h - 0.1, fz + z[1]], [q[1], y - 0.1, fz + z[1]], [q[0], y, fz + z[0]], undefined, i % 3 === 1 ? [0.7, 0.7, 0.66] : [0.8, 0.8, 0.8]); }

  // --- the reading room
  const backs = tall.map((o) => ({ ...o, x0: X1 - o.x1, x1: X1 - o.x0 })), way = { ...door, x0: X1 - door.x1, x1: X1 - door.x0, y0: F - 0.1 }; walls(b, s.local, { x0: X0, x1: X1, z0: Z0, z1: Z1, y0: F - 0.1, y1: C }, 'plaster', [0.66, 0.65, 0.58], { s: [way, ...backs] });
  floor(b, 'concrete', X0, X1, Z0, 0, F, r, [0.5, 0.5], [0.3, 0.33, 0.36]); // carpet tiles
  for (let i = 0; i < 42; i++) for (let j = 0; j < 11; j++) { const w = (X1 - X0) / 42, d = (Z1 - Z0) / 11, x = X0 + w * i, z = Z0 + d * j, gone = r.chance(0.06), g = r.range(0.7, 0.95); if (gone) { if (r.chance(0.5)) b.box('plaster', x + r.range(-0.3, 0.3), F + 0.03, z + r.range(-0.2, 0.2), 0.55, 0.03, 0.55, [r.range(-0.05, 0.05), r() * 3, 0], [0.7, 0.69, 0.62]); } else b.quad('plaster', [x, C, z], [x + w, C, z], [x + w, C, z + d], [x, C, z + d], undefined, [g, g * 0.98, g * 0.88]); }
  b.box('void', W / 2, C + 0.35, -D / 2, W - 0.1, 0.1, D - 0.1); for (const z of [-0.06, 0.06 - D]) b.box('void', W / 2, C + 0.2, z, W - 0.1, 0.36, 0.02); // dark above the tiles
  for (let j = 0; j <= 11; j++) b.box('pale', W / 2, C - 0.01, Z0 + ((Z1 - Z0) * j) / 11, X1 - X0, 0.02, 0.03, null, [0.6, 0.6, 0.56]); for (let i = 0; i <= 42; i += 1) b.box('pale', X0 + ((X1 - X0) * i) / 42, C - 0.01, (Z0 + Z1) / 2, 0.03, 0.02, Z1 - Z0, null, [0.6, 0.6, 0.56]);
  // entrance lobby with the inner doors, and the lavatory off it
  const lz = Z1 - 1.75; for (const [a, d] of [[c - 1.15, c - 0.75], [c + 0.75, c + 1.15]]) { b.box('pale', (a + d) / 2, F + 1.55, lz, d - a, 3.1, 0.09, null, [0.6, 0.6, 0.55]); s.solid(a, d, lz - 0.08, lz + 0.08, F - 1, C); } b.box('pale', c, F + 2.72, lz, 1.5, 0.85, 0.09, null, [0.6, 0.6, 0.55]);
  b.box('pale', c - 1.15, F + 1.55, (lz + Z1) / 2, 0.09, 3.1, Z1 - lz, null, [0.62, 0.62, 0.56]); s.solid(c - 1.2, c - 1.1, lz, Z1, F - 1, C);
  b.box('pale', c + 2.25, F + 1.57, (lz + Z1) / 2, 2.2, 3.14, Z1 - lz, null, [0.62, 0.62, 0.56]); s.solid(c + 1.15, c + 3.35, lz - 0.02, Z1, F - 1, C); b.box('door', c + 1.13, F + 1.02, (lz + Z1) / 2, 0.05, 2.04, 0.95, null, [0.5, 0.44, 0.38]); b.box('metal', c + 1.09, F + 1.02, (lz + Z1) / 2 - 0.36, 0.05, 0.05, 0.16);
  // bookcases round the walls and in short rows that leave the middle clear
  const plank = [0.52, 0.42, 0.32];
  /** Back at z = 0 facing +z in its own frame. `lean` tips it forward. */
  const bookcase = (x, z, dx, dz, w, h, { lean = 0, books = 0.85, double = false } = {}) => {
    const place = s.local.clone().multiply(frameAt(x, F, z, dx, dz)); if (lean) place.multiply(frameAt(0, 0, 0, 1, 0).makeRotationX(lean)); b.frame(place); const d = double ? 0.52 : 0.28;
    for (const u of [0.015, w - 0.015]) b.box('darkwood', u, h / 2, d / 2, 0.03, h, d, null, plank); b.box('darkwood', w / 2, h / 2, double ? d / 2 : 0.01, w, h, 0.02, null, [0.38, 0.31, 0.24]);
    const n = Math.round(h / 0.36); for (let i = 0; i <= n; i++) { const y = 0.06 + (i * (h - 0.08)) / n; b.box('darkwood', w / 2, y, d / 2, w, 0.025, d, null, plank); if (i < n && !lean) { if (r.chance(books)) shelf(b, r, 0.04, w - 0.04, y + 0.013, double ? d - 0.13 : 0.15, 0.19, 1); if (double && r.chance(books)) shelf(b, r, 0.04, w - 0.04, y + 0.013, 0.13, 0.19, -1); } }
    b.frame(s.local);
  };
  for (let x = X0 + 0.15; x < X1 - 1.9; x += 1.95) { if (x + 1.85 > c - 1.7 && x < c + 1.5) continue; bookcase(x, Z0, 1, 0, 1.85, 2.15, { books: 0.88 }); s.solid(x, x + 1.85, Z0, Z0 + 0.32, F - 1, F + 2.15); }
  for (const x of [3.4, 5.6, 7.8]) { bookcase(x, -2.2, 0, -1, 2.3, 1.5, { double: true, books: 0.8 }); s.solid(x - 0.02, x + 0.54, -4.5, -2.2, F - 1, F + 1.5, true); }
  // the last case went over
  for (const x of [12.6, 13.8]) { bookcase(x, -4.6, 0, 1, 2.3, 1.5); s.solid(x - 0.28, x + 0.3, -4.6, -2.3, F - 1, F + 1.5, true); }
  bookcase(24.9, -4.4, 0, 1, 2.3, 1.5, { lean: 1.38 }); s.solid(23.35, 24.95, -4.45, -2.05, F - 1, F + 0.4, true);
  for (let i = 0; i < 70; i++) { const near = r.chance(0.6), x = near ? r.range(22.2, 25.7) : r.range(1, 17), z = near ? r.range(-4.8, -1.6) : r.range(-5.9, -2.4), g = r.range(0.4, 0.9), k = r.pick([[0.55, 0.16, 0.13], [0.16, 0.26, 0.4], [0.2, 0.34, 0.22], [0.75, 0.72, 0.66]]); b.box('pale', x, F + 0.025, z, 0.16, 0.035, 0.23, [r.range(-0.08, 0.08), r() * 6.3, 0], k.map((v) => v * g)); }
  // the counter, facing the doors, with a dead screen and a date stamp
  const kz = Z0 + 1.35; b.box('darkwood', c, F + 0.5, kz, 3, 1, 0.55, null, [0.5, 0.42, 0.34]); b.box('pale', c, F + 1.03, kz, 3.15, 0.05, 0.72, null, [0.62, 0.6, 0.54]); for (let i = 0; i < 5; i++) b.box('darkwood', c - 1.2 + i * 0.6, F + 0.5, kz + 0.285, 0.54, 0.8, 0.02, null, [0.58, 0.48, 0.38]); s.solid(c - 1.55, c + 1.55, kz - 0.36, kz + 0.36, F - 1, F + 1.05, true);
  b.box('iron', c - 0.85, F + 1.32, kz - 0.05, 0.5, 0.34, 0.05, [0.1, 0.3, 0]); b.box('iron', c - 0.85, F + 1.1, kz - 0.05, 0.16, 0.12, 0.12); for (let i = 0; i < 6; i++) b.box('pale', c + 0.95 + r.range(-0.02, 0.02), F + 1.075 + i * 0.04, kz, 0.17, 0.036, 0.24, [0, r.range(-0.3, 0.3), 0], r.pick([[0.45, 0.14, 0.12], [0.15, 0.22, 0.34], [0.5, 0.46, 0.36]])); const h1 = candle(b, c + 0.35, F + 1.055, kz, 0.17);
  // a reading table, its chairs pushed back, one book left open
  const tx = 10, tz = -3.6; b.tube('darkwood', tx, F + 0.7, tz, 0.72, 0.72, 0.045, 24, [0.5, 0.4, 0.31]); b.tube('iron', tx, F, tz, 0.3, 0.05, 0.06, 12); b.tube('iron', tx, F, tz, 0.045, 0.04, 0.7, 10); s.solid(tx - 0.5, tx + 0.5, tz - 0.5, tz + 0.5, F - 1, F + 0.75, true); for (const k of [-1, 1]) b.box('pale', tx + 0.1 + k * 0.1, F + 0.765, tz + 0.28, 0.2, 0.025, 0.28, [0, 0, -k * 0.13], [0.85, 0.82, 0.72]); const h2 = candle(b, tx - 0.25, F + 0.745, tz - 0.1, 0.2);
  for (const a of [0.5, 2.6, 4.4]) { const x = tx + Math.cos(a) * 1.1, z = tz + Math.sin(a) * 1.1; b.m.multiply(frameAt(x, F, z, Math.sin(a), -Math.cos(a))); b.box('darkwood', 0, 0.45, 0, 0.42, 0.04, 0.42, null, plank); b.box('darkwood', 0, 0.8, -0.2, 0.42, 0.26, 0.03, null, plank); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box('darkwood', i * 0.18, j > 0 ? 0.22 : 0.46, -j * -0.18, 0.035, j > 0 ? 0.44 : 0.93, 0.035, null, plank); b.frame(s.local); }
  // the children's corner: a little table, little stools
  const nx = 24.6, nz = -5.35; b.tube('red', nx, F + 0.42, nz, 0.5, 0.5, 0.04, 18, [1, 0.9, 0.9]); b.tube('metal', nx, F, nz, 0.04, 0.04, 0.42, 8); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; b.tube(i % 2 ? 'red' : 'pale', nx + Math.cos(a) * 0.85, F, nz + Math.sin(a) * 0.85, 0.15, 0.17, 0.3, 12, i % 2 ? [1, 0.9, 0.9] : [0.35, 0.45, 0.6]); } s.solid(nx - 0.35, nx + 0.35, nz - 0.35, nz + 0.35, F - 1, F + 0.46, true); const h3 = candle(b, nx, F + 0.46, nz, 0.1);
  const h4 = candle(b, 12.46, F + 1.51, -3.3, 0.15);
  // four public computers, the local history corner, and where young children made things
  const ex = c - 3; b.box('pale', ex, F + 0.72, Z1 - 0.32, 2.7, 0.04, 0.62, null, [0.7, 0.66, 0.56]); for (const x of [-1.3, 0, 1.3]) b.box('iron', ex + x, F + 0.36, Z1 - 0.32, 0.05, 0.72, 0.5); s.solid(ex - 1.35, ex + 1.35, Z1 - 0.65, Z1, F - 1, F + 0.76, true); for (let i = 0; i < 4; i++) { const x = ex - 1 + i * 0.66; b.box('iron', x, F + 1.02, Z1 - 0.2, 0.48, 0.31, 0.04, [0.1, 0, 0]); b.box('glass', x, F + 1.02, Z1 - 0.223, 0.44, 0.27, 0.01, [0.1, 0, 0]); b.box('iron', x, F + 0.8, Z1 - 0.2, 0.05, 0.16, 0.05); b.box('iron', x, F + 0.75, Z1 - 0.48, 0.4, 0.02, 0.14); }
  b.frame(s.local.clone().multiply(frameAt(X0, 0, Z1, 0, -1))); picture(b, 'history', 1.2, F + 1.6, 0.85, 1.2, 0.03, [0.5, 0.38, 0.26]); picture(b, 'map', 2.3, F + 1.65, 1, 1, 0.03, [0.5, 0.38, 0.26]); picture(b, 'history2', 3.4, F + 1.6, 0.85, 1.2, 0.03, [0.5, 0.38, 0.26]); b.frame(s.local.clone().multiply(frameAt(X1, 0, Z0, 0, 1))); picture(b, 'poster2', 1.6, F + 1.6, 0.7, 1, 0.02); picture(b, 'poster', 2.6, F + 1.5, 0.7, 1, 0.02, null, 0.07); for (let i = 0; i < 9; i++) b.box('smooth', 0.7 + (i % 5) * 0.42, F + 2.4 + (i > 4 ? 0.36 : 0), 0.02, 0.28, 0.2, 0.004, [0, 0, r.range(-0.2, 0.2)], r.pick([[0.9, 0.86, 0.7], [0.8, 0.3, 0.2], [0.25, 0.45, 0.8], [0.85, 0.7, 0.15], [0.2, 0.55, 0.3]])); b.frame(s.local);
  // --- what you can't walk through
  s.solid(-0.1, X0, -D, 0, -3, 9); s.solid(X1, W + 0.1, -D, 0, -3, 9); s.solid(0, W, -D - 0.1, Z0, -3, 9); s.solid(0, door.x0, Z1, 0.1, -3, 9); s.solid(door.x1, W, Z1, 0.1, -3, 9); s.solid(0, W, Z1, 0, F + 2.3, 9);
  s.room(X0, X1, Z0, -0.05, F, C + 0.2); s.sink(-0.1, W + 0.1, -D - 0.1, 0, F - 0.14);
  return [s.light(c + 0.35, h1 + 0.3, kz + 0.1, 9), s.light(tx - 0.25, h2 + 0.3, tz, 9), s.light(nx, h3 + 0.35, nz, 7), s.light(c, F + 1.95, 2.15, 6, false), s.light(12.4, h4 + 0.35, -3.3, 9)];
}
