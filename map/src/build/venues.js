import { rng } from '../world/rng.js';
import { frameAt } from './batch.js';
import { roof, nameBoard, dormer, windowInto, chimney } from './houses.js';
import { gothic, pointed, pierced, archReveal, arch, buttress } from './church.js';
import { candle, lantern, floor, walls } from './interiors.js';

/**
 * Chamber 22 and Newent Library: two more buildings to walk into, each with one
 * big holding room for a puzzle. Both stand on their mapped outlines.
 *
 * Local frame: x runs along the front from its left corner, z = 0 is the front
 * wall and -z goes in.
 */
const ASHLAR = [1.02, 0.97, 0.87], DRESSED = [1.14, 1.08, 0.96], BRICK = [0.86, 0.76, 0.7], OAK = [0.42, 0.33, 0.25];

/** Raises a venue and files what is solid. Returns the lights in it. */
export function venue(b, p, terrain, physics, signs) {
  const at = (x, z) => ({ x: p.x + p.dx * x - p.dz * z, z: p.z + p.dz * x + p.dx * z }), foot = at(p.door, 1.5), y = terrain.height(foot.x, foot.z), local = frameAt(p.x, y, p.z, p.dx, p.dz);
  const rect = (x0, x1, z0, z1) => ({ ...at((x0 + x1) / 2, (z0 + z1) / 2), dx: p.dx, dz: p.dz, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 });
  const site = {
    y, local, signs,
    solid: (x0, x1, z0, z1, y0, y1, seeThrough = false) => physics.addBox({ ...rect(x0, x1, z0, z1), y0: y + y0, y1: y + y1, seeThrough }),
    /** A room and the floor under it. */
    room: (x0, x1, z0, z1, F, top) => { physics.addFloor({ ...rect(x0, x1, z0, z1), y0: y + F }); physics.addRoom({ name: p.room, ...rect(x0, x1, z0, z1), y0: y + F - 0.3, y1: y + top }); },
    deck: (x0, x1, z0, z1, h) => physics.addFloor({ ...rect(x0, x1, z0, z1), y0: y + h }),
    /** Slope rising from (xa, za) to (xb, zb). */
    slope: (xa, za, xb, zb, wide, ya, yb) => { const a = at(xa, za), c = at(xb, zb), l = Math.hypot(c.x - a.x, c.z - a.z); physics.addFloor({ x: (a.x + c.x) / 2, z: (a.z + c.z) / 2, dx: (c.x - a.x) / l, dz: (c.z - a.z) / l, hx: l / 2, hz: wide / 2, y0: y + ya, y1: y + yb }); },
    sink: (x0, x1, z0, z1, h) => terrain.sink({ ...rect(x0, x1, z0, z1), y: y + h }),
    light: (x, h, z, power, inside = true) => ({ ...at(x, z), y: y + h, power, ...(inside && { room: p.room }) }),
  };
  b.frame(local); const lights = (p.kind === 'chamber' ? chamber : library)(b, p, site); return { lights, y };
}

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

  // --- the hall
  const G = F + 2.95, gz = -4.3, hall = walls(b, s.local, { x0: X0, x1: X1, z0: Z0, z1: Z1, y0: F - 0.1, y1: H }, 'plaster', [0.56, 0.52, 0.45], { s: null });
  floor(b, 'wood', X0, X1, Z0, 0, F, r, [2.4, 0.17], [0.6, 0.49, 0.39]);
  hall('s', () => { pierced(b, 'plaster', 0, X1 - X0, F - 0.1, H, 0, { arches: [[mid - X0, ...door.slice(1)]] }, [0.56, 0.52, 0.45]); paired(b, mid - X0, F + 4.75, 1.4, 2); });
  for (const k of ['e', 'w']) hall(k, (len) => { for (const z of flank) { const v = k === 'e' ? -z - Z0 : z - T; if (v > 1 && v < len - 1) paired(b, v, F + 0.95, 1.4, 3, true); } });
  for (const k of ['n', 'e', 'w']) hall(k, (len) => { for (let u = 0.25; u < len; u += 0.5) { const g = r.range(0.8, 1.05); if (!r.chance(0.04)) b.box('darkwood', u, F + 0.42, 0.02, 0.47, 0.84, 0.04, null, OAK.map((v) => v * g)); b.box('darkwood', u, F + 0.42, 0.045, 0.33, 0.6, 0.03, null, OAK.map((v) => v * g * 1.15)); } b.box('darkwood', len / 2, F + 0.87, 0.05, len, 0.07, 0.11, null, OAK); });
  // panelled timber ceiling, sloping up to a flat middle; it lost a panel or two
  const ribs = 7, prof = [[X0, H], [3.3, TOP], [W - 3.3, TOP], [X1, H]], bay = (Z1 - Z0) / ribs;
  for (let j = 0; j < ribs; j++) for (let q = 0; q < 3; q++) { const [ax, ay] = prof[q], [cx, cy] = prof[q + 1], n = q === 1 ? 4 : 3, z0 = Z0 + bay * j, z1 = z0 + bay; for (let i = 0; i < n; i++) { const x = (k) => ax + ((cx - ax) * k) / n, y = (k) => ay + ((cy - ay) * k) / n, g = r.range(0.7, 1), lost = (j === 2 && q === 1 && i === 2) || (j === 4 && q === 0 && i === 1); b.quad(lost ? 'void' : 'darkwood', [x(i), y(i), z0], [x(i + 1), y(i + 1), z0], [x(i + 1), y(i + 1), z1], [x(i), y(i), z1], undefined, [0.4 * g, 0.31 * g, 0.24 * g]); b.beam('darkwood', [x(i), y(i) - 0.03, z0], [x(i), y(i) - 0.03, z1], 0.08, 0.08, [0.3, 0.23, 0.18]); } b.beam('darkwood', [ax, ay - 0.06, z0], [cx, cy - 0.06, z0], 0.16, 0.18, [0.32, 0.25, 0.19]); }
  hall('n', (len) => b.quad('plaster', [0, H, 0], [len, H, 0], [len - 2.8, TOP, 0], [2.8, TOP, 0], undefined, [0.52, 0.48, 0.42])); hall('s', (len) => b.quad('plaster', [0, H, 0], [len, H, 0], [len - 2.8, TOP, 0], [2.8, TOP, 0], undefined, [0.52, 0.48, 0.42]));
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
  // the bar down the right-hand side
  const bx = X1 - 1.7, z0 = -10.3, z1 = -5.6; b.box('darkwood', bx, F + 0.54, (z0 + z1) / 2, 0.42, 1.08, z1 - z0, null, [0.2, 0.26, 0.22]); b.box('darkwood', bx - 0.06, F + 1.11, (z0 + z1) / 2, 0.66, 0.06, z1 - z0 + 0.2, null, [0.5, 0.38, 0.29]); for (let i = 0; i < 7; i++) b.box('darkwood', bx - 0.225, F + 0.55, z0 + ((i + 0.5) * (z1 - z0)) / 7, 0.03, 0.72, 0.5, null, [0.26, 0.33, 0.28]); s.solid(bx - 0.4, bx + 0.25, z0, z1, F - 1, F + 1.14, true);
  for (const y of [1.2, 1.6]) { b.box('darkwood', X1 - 0.2, F + y, -7.98, 0.28, 0.035, 1.6, null, OAK); for (let i = 0; i < 8; i++) if (r.chance(0.65)) { const c = r.pick([[0.7, 1.2, 0.7], [1.2, 0.75, 0.35], [0.8, 0.9, 1]]), h = r.range(0.17, 0.25), z = -8.7 + i * 0.2; b.tube('glass', X1 - 0.2, F + y + 0.02, z, 0.037, 0.035, h * 0.7, 8, c); b.tube('glass', X1 - 0.2, F + y + 0.02 + h * 0.7, z, 0.032, 0.012, h * 0.4, 8, c); } }
  for (const z of [-7.4, -7.7, -8]) { b.tube('iron', bx + 0.02, F + 1.14, z, 0.03, 0.025, 0.24, 8); b.box('pale', bx - 0.02, F + 1.48, z, 0.05, 0.22, 0.05, [0, 0, 0.12], [0.7, 0.66, 0.55]); }
  // chairs: a stack by the wall, some thrown over, one facing the stage
  const chair = (x, y, z, a, tip = 0) => { b.m.multiply(frameAt(x, F + y, z, Math.cos(a), Math.sin(a))); if (tip) b.m.multiply(frameAt(0, 0.25, 0, 1, 0).makeRotationX(tip).setPosition(0, 0.24, 0)); b.box('red', 0, 0.46, 0, 0.42, 0.05, 0.42, null, [0.55, 0.5, 0.5]); b.box('red', 0, 0.78, -0.2, 0.4, 0.3, 0.04, [-0.12, 0, 0], [0.55, 0.5, 0.5]); for (const i of [-1, 1]) { b.beam('metal', [i * 0.19, 0, 0.2], [i * 0.19, 0.46, 0.17], 0.025); b.beam('metal', [i * 0.19, 0, -0.22], [i * 0.19, 0.95, -0.22], 0.025); } b.frame(s.local); };
  for (let i = 0; i < 6; i++) chair(1, i * 0.13, -5.4, -1.57 + r.range(-0.04, 0.04)); for (let i = 0; i < 4; i++) chair(1, i * 0.13, -6.1, -1.57); s.solid(0.6, 1.3, -6.4, -5.1, F - 1, F + 1.3, true);
  chair(1.6, 0, -8.6, 0.8, 1.5); chair(2.1, 0, -10.6, 2.2, -1.45); chair(mid - 0.4, 0, -9.6, 3.14); s.solid(mid - 0.62, mid - 0.18, -9.85, -9.35, F - 1, F + 0.9, true);
  // candles along the stage and one on the bar; a dead mirror ball
  const lit = []; for (const x of [mid - 2.9, mid - 2.6, mid - 1.5, mid + 1.4, mid + 2.5, mid + 2.8]) candle(b, x, F + sh, sz - 0.2 - r() * 0.2, 0.1 + r() * 0.14); lit.push(s.light(mid - 2, F + sh + 0.55, sz - 0.1, 9), s.light(mid + 2.1, F + sh + 0.55, sz - 0.1, 9)); candle(b, bx - 0.1, F + 1.14, -6.1, 0.2); lit.push(s.light(bx - 0.3, F + 1.65, -6.1, 7));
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

/**
 * Newent Library, once the vicarage: late seventeenth-century red brick with a
 * gabled timber porch, curving steps and colour-patterned glass, as the council's
 * conservation appraisal describes it. The ramp, the two sets of automatic doors
 * and a public library all on one floor are real too; how many windows it has and
 * how it is fitted out are made up.
 */
function library(b, p, s) {
  const r = rng(1690), W = p.w, D = p.depth, F = 0.36, H = 5.9, RISE = 2.9, T = 0.32, X0 = T, X1 = W - T, Z1 = -T, Z0 = -D + T, C = 2.95 + F, c = p.door, door = { x0: c - 0.9, x1: c + 0.9, y0: F, y1: F + 2.3, door: true }, tint = [1, 0.8, 0.72], tiles = [0.92, 0.82, 0.78];
  // --- outside: two storeys of old red brick under a tiled roof
  const bays = [1.7, 4.8, 7.9, 17.2, 20.3, 23.4], tall = bays.map((x) => ({ x0: x, x1: x + 1.4, y0: F + 0.75, y1: F + 2.55 })), upper = [...bays, 12.5].map((x) => ({ x0: x + 0.08, x1: x + 1.32, y0: 4, y1: 5.5 }));
  b.wall('brick', 0, W, -2.2, H, 0, [door, ...tall, ...upper], tint); b.reveal('brick', door, 0, T, tint);
  for (const o of upper) windowInto(b, o, 0, r, { wallMat: 'brick', boarded: r.chance(0.2), bars: [2, 4], tint });
  for (const o of tall) { // coloured glass above, plain below
    const n = 2, w = (o.x1 - o.x0) / n, y = o.y0 + 1.1; b.reveal('brick', o, 0, T, tint); b.box('stone', (o.x0 + o.x1) / 2, o.y0 - 0.06, 0.05, 1.65, 0.13, 0.26, null, [0.85, 0.82, 0.75]);
    for (let i = 0; i <= n; i++) b.box('pale', o.x0 + w * i, (o.y0 + o.y1) / 2, -0.14, 0.07, o.y1 - o.y0, 0.07, null, [0.75, 0.74, 0.7]); for (const h of [o.y0 + 0.03, y, o.y1 - 0.03]) b.box('pale', (o.x0 + o.x1) / 2, h, -0.14, 1.4, 0.07, 0.07, null, [0.75, 0.74, 0.7]);
    b.quad('moonglass', [o.x0, y, -0.14], [o.x1, y, -0.14], [o.x1, o.y1, -0.14], [o.x0, o.y1, -0.14]); if (r.chance(0.8)) b.quad('leaded', [o.x0, o.y0, -0.14], [o.x1, o.y0, -0.14], [o.x1, y, -0.14], [o.x0, y, -0.14]); else b.box('wood', (o.x0 + o.x1) / 2, (o.y0 + y) / 2, 0.02, 1.5, 1.15, 0.03, null, [0.8, 0.74, 0.62]);
  }
  for (const o of [...tall, ...upper]) for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; b.box('brick', (o.x0 + o.x1) / 2 + u * 0.68, o.y1 + 0.13, 0.02, 0.12, 0.26, 0.05, [0, 0, -u * 0.3], [1.15, 0.85, 0.74]); } // rubbed brick over each window
  b.box('brick', W / 2, 3.35, 0.05, W, 0.2, 0.12, null, [1.05, 0.82, 0.74]); b.box('pale', W / 2, H - 0.06, 0.14, W + 0.2, 0.2, 0.3, null, [0.6, 0.58, 0.52]);
  for (let y = 0.4; y < H - 0.2; y += 0.44) for (const x of [0.17, W - 0.17]) b.box('stone', x, y, 0.02, y % 0.88 < 0.44 ? 0.34 : 0.46, 0.38, 0.06, null, [0.85, 0.81, 0.73]);
  for (const [x, z, dx, dz, w] of [[W, 0, 0, -1, D], [W, -D, -1, 0, W], [0, -D, 0, 1, D]]) { b.frame(s.local.clone().multiply(frameAt(x, 0, z, dx, dz))); b.wall('brick', 0, w, -2.2, H, 0, [], tint); if (w < 10) b.tri('brick', [0, H, 0], [w, H, 0], [w / 2, H + RISE, 0], tint); else for (const u of [2.4, 6.8, 13, 19, 23]) { const o = { x0: u, x1: u + 1.1, y0: 4, y1: 5.4 }; b.quad('void', [o.x0, o.y0, 0.006], [o.x1, o.y0, 0.006], [o.x1, o.y1, 0.006], [o.x0, o.y1, 0.006]); windowInto(b, o, 0.17, r, { wallMat: 'brick', boarded: r.chance(0.5), bars: [2, 4], tint }); } }
  b.frame(s.local); roof(b, 'clay', -0.25, W + 0.25, 0, -D, H, RISE, r, { sag: 0.22, over: 0.35, cell: 0.9, hole: 0.15, tint: tiles }); const pitch = RISE / (D / 2);
  for (const x of [5.5, W / 2, W - 5.5]) dormer(b, x, H + 0.55, -0.75, pitch, { wall: 'brick', roof: 'clay' }, r, tiles); for (const x of [0.75, 9.4, W - 0.75]) chimney(b, x, H + RISE - 0.35, -D / 2, 1.2, r, tint);
  // gabled timber porch
  for (const k of [-1, 1]) { const x = c + k * 1.3; b.box('darkwood', x, F + 1.2, 1.4, 0.16, 2.4, 0.16, null, OAK); b.beam('darkwood', [x, F + 1.8, 1.4], [x - k * 0.55, F + 2.36, 1.4], 0.1, 0.12, OAK); b.box('darkwood', x, F + 2.42, 0.78, 0.16, 0.18, 1.6, null, OAK); s.solid(x - 0.09, x + 0.09, 1.31, 1.49, -1, F + 2.4, true); const e = c + k * 1.75, y = F + 2.3, t = F + 3.75; const q = [[e, y, 1.75], [e, y, 0], [c, t, 0], [c, t, 1.75]]; k > 0 ? b.quad('clay', ...q, [[0, 0], [1.75, 0], [1.75, 2.2], [0, 2.2]], tiles) : b.quad('clay', q[1], q[0], q[3], q[2], [[1.75, 0], [0, 0], [0, 2.2], [1.75, 2.2]], tiles); b.beam('darkwood', [e, y - 0.06, 1.78], [c, t - 0.02, 1.78], 0.2, 0.07, [0.5, 0.4, 0.31]); }
  for (let i = 0; i < 9; i++) b.box('darkwood', c + 1.13, F + 0.45, 0.2 + i * 0.13, 0.045, 0.8, 0.045, null, OAK); b.box('darkwood', c + 1.13, F + 0.88, 0.72, 0.09, 0.07, 1.3, null, OAK); s.solid(c + 1.08, c + 1.2, 0, 1.4, -1, F + 0.9, true);
  b.box('darkwood', c, F + 2.5, 1.4, 2.8, 0.2, 0.16, null, OAK); b.box('darkwood', c, F + 3.05, 1.4, 0.12, 0.95, 0.1, null, OAK); b.tri('plaster', [c - 1.35, F + 2.6, 1.36], [c + 1.35, F + 2.6, 1.36], [c, F + 3.6, 1.36], [0.75, 0.71, 0.62]);
  nameBoard(b, s.signs, p.name, c, F + 2.52, 1.55, 2.7, 0.3); lantern(b, c, F + 1.98, 1.95, 0.75); b.beam('iron', [c, F + 3, 1.4], [c, F + 3, 1.98], 0.035);
  for (let i = 0; i < 2; i++) b.tube('stone', c, -1, 1.35, 1.85 - i * 0.32, 1.85 - i * 0.32, 1 + (F * (i + 1)) / 3, 28, [0.82, 0.79, 0.72]); // steps that curve round it
  // landing, and a ramp with a handrail coming up from the left
  const L = 4.6; b.box('concrete', c, F / 2 - 0.5, 0.75, 2.4, F + 0.98, 1.5, null, [0.7, 0.69, 0.65]); b.quad('concrete', [c - 1.2 - L, 0.02, 1.45], [c - 1.2, F - 0.01, 1.45], [c - 1.2, F - 0.01, 0.1], [c - 1.2 - L, 0.02, 0.1], undefined, [0.68, 0.67, 0.63]); b.quad('concrete', [c - 1.2 - L, -1, 1.45], [c - 1.2, -1, 1.45], [c - 1.2, F - 0.01, 1.45], [c - 1.2 - L, 0.02, 1.45], undefined, [0.6, 0.59, 0.55]);
  for (let i = 0; i <= 5; i++) { const x = c - 1.2 - (L * i) / 5, y = F * (1 - i / 5); b.beam('metal', [x, y - 0.1, 1.4], [x, y + 0.95, 1.4], 0.045); } for (const h of [0.55, 0.95]) b.beam('metal', [c - 1.2, F + h, 1.4], [c - 1.2 - L, h, 1.4], 0.05);
  s.deck(c - 1.2, c + 1.2, -T - 0.1, 1.5, F); s.deck(c - 1.2, c + 1.3, 1.45, 2.4, F / 2); s.slope(c - 1.2 - L, 0.78, c - 1.15, 0.78, 1.35, 0, F); s.solid(c - 1.2 - L, c - 1.2, 1.38, 1.44, -1, F + 0.95, true);
  for (const k of [-1, 1]) { b.box('metal', c + k * 0.86, F + 1.15, -0.2, 0.07, 2.3, 0.08, null, [0.55, 0.56, 0.58]); b.box('metal', c + k * 0.72, F + 1.1, -0.27, 0.05, 2.2, 0.05, null, [0.55, 0.56, 0.58]); } // outer doors, stuck open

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
  for (let x = X0 + 0.15; x < X1 - 1.9; x += 1.95) { if (Math.abs(x - 11.95) < 1 || Math.abs(x - 13.9) < 0.6) continue; bookcase(x, Z0, 1, 0, 1.85, 2.15, { books: 0.88 }); s.solid(x, x + 1.85, Z0, Z0 + 0.32, F - 1, F + 2.15); }
  for (const x of [3.4, 5.6, 7.8]) { bookcase(x, -2.2, 0, -1, 2.3, 1.5, { double: true, books: 0.8 }); s.solid(x - 0.54, x + 0.02, -4.5, -2.2, F - 1, F + 1.5, true); }
  // the last case went over
  for (const x of [18.4, 19.5]) { bookcase(x, -4.6, 0, 1, 2.3, 1.5); s.solid(x - 0.28, x + 0.3, -4.6, -2.3, F - 1, F + 1.5, true); }
  bookcase(21.4, -2.1, 0, -1, 2.3, 1.5, { lean: 1.38 }); s.solid(19.85, 21.45, -4.45, -2.05, F - 1, F + 0.4, true);
  for (let i = 0; i < 70; i++) { const near = r.chance(0.6), x = near ? r.range(21.2, 24.6) : r.range(1, 17), z = near ? r.range(-4.8, -1.6) : r.range(-5.9, -2.4), g = r.range(0.4, 0.9), k = r.pick([[0.55, 0.16, 0.13], [0.16, 0.26, 0.4], [0.2, 0.34, 0.22], [0.75, 0.72, 0.66]]); b.box('pale', x, F + 0.025, z, 0.16, 0.035, 0.23, [r.range(-0.08, 0.08), r() * 6.3, 0], k.map((v) => v * g)); }
  // the counter, facing the doors, with a dead screen and a date stamp
  const kz = Z0 + 1.35; b.box('darkwood', c, F + 0.5, kz, 3, 1, 0.55, null, [0.5, 0.42, 0.34]); b.box('pale', c, F + 1.03, kz, 3.15, 0.05, 0.72, null, [0.62, 0.6, 0.54]); for (let i = 0; i < 5; i++) b.box('darkwood', c - 1.2 + i * 0.6, F + 0.5, kz + 0.285, 0.54, 0.8, 0.02, null, [0.58, 0.48, 0.38]); s.solid(c - 1.55, c + 1.55, kz - 0.36, kz + 0.36, F - 1, F + 1.05, true);
  b.box('iron', c - 0.85, F + 1.32, kz - 0.05, 0.5, 0.34, 0.05, [0.1, 0.3, 0]); b.box('iron', c - 0.85, F + 1.1, kz - 0.05, 0.16, 0.12, 0.12); for (let i = 0; i < 6; i++) b.box('pale', c + 0.95 + r.range(-0.02, 0.02), F + 1.075 + i * 0.04, kz, 0.17, 0.036, 0.24, [0, r.range(-0.3, 0.3), 0], r.pick([[0.45, 0.14, 0.12], [0.15, 0.22, 0.34], [0.5, 0.46, 0.36]])); const h1 = candle(b, c + 0.35, F + 1.055, kz, 0.17);
  // a reading table, its chairs pushed back, one book left open
  const tx = 10.3, tz = -4.1; b.tube('darkwood', tx, F + 0.7, tz, 0.72, 0.72, 0.045, 24, [0.5, 0.4, 0.31]); b.tube('iron', tx, F, tz, 0.3, 0.05, 0.06, 12); b.tube('iron', tx, F, tz, 0.045, 0.04, 0.7, 10); s.solid(tx - 0.5, tx + 0.5, tz - 0.5, tz + 0.5, F - 1, F + 0.75, true); for (const k of [-1, 1]) b.box('pale', tx + 0.1 + k * 0.1, F + 0.765, tz + 0.28, 0.2, 0.025, 0.28, [0, 0, -k * 0.13], [0.85, 0.82, 0.72]); const h2 = candle(b, tx - 0.25, F + 0.745, tz - 0.1, 0.2);
  for (const a of [0.5, 2.6, 4.4]) { const x = tx + Math.cos(a) * 1.1, z = tz + Math.sin(a) * 1.1; b.m.multiply(frameAt(x, F, z, Math.sin(a), -Math.cos(a))); b.box('darkwood', 0, 0.45, 0, 0.42, 0.04, 0.42, null, plank); b.box('darkwood', 0, 0.8, -0.2, 0.42, 0.26, 0.03, null, plank); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box('darkwood', i * 0.18, j > 0 ? 0.22 : 0.46, -j * -0.18, 0.035, j > 0 ? 0.44 : 0.93, 0.035, null, plank); b.frame(s.local); }
  // the children's corner: a little table, little stools
  const nx = 24.2, nz = -5; b.tube('red', nx, F + 0.42, nz, 0.5, 0.5, 0.04, 18, [1, 0.9, 0.9]); b.tube('metal', nx, F, nz, 0.04, 0.04, 0.42, 8); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; b.tube(i % 2 ? 'red' : 'pale', nx + Math.cos(a) * 0.85, F, nz + Math.sin(a) * 0.85, 0.15, 0.17, 0.3, 12, i % 2 ? [1, 0.9, 0.9] : [0.35, 0.45, 0.6]); } s.solid(nx - 0.35, nx + 0.35, nz - 0.35, nz + 0.35, F - 1, F + 0.46, true); const h3 = candle(b, nx, F + 0.46, nz, 0.1);
  const h4 = candle(b, 18.26, F + 1.51, -3.3, 0.15);
  // --- what you can't walk through
  s.solid(-0.1, X0, -D, 0, -3, 9); s.solid(X1, W + 0.1, -D, 0, -3, 9); s.solid(0, W, -D - 0.1, Z0, -3, 9); s.solid(0, door.x0, Z1, 0.1, -3, 9); s.solid(door.x1, W, Z1, 0.1, -3, 9); s.solid(0, W, Z1, 0, F + 2.3, 9);
  s.room(X0, X1, Z0, -0.05, F, C + 0.2); s.sink(-0.1, W + 0.1, -D - 0.1, 0, F - 0.14);
  return [s.light(c + 0.35, h1 + 0.3, kz + 0.1, 9), s.light(tx - 0.25, h2 + 0.3, tz, 9), s.light(nx, h3 + 0.35, nz, 7), s.light(c, F + 1.95, 2.15, 6, false), s.light(18.2, h4 + 0.35, -3.3, 9)];
}
