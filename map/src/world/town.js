import { rng } from './rng.js';
import { past } from './area.js';
import { Lines } from './terrain.js';
import { NAMES } from './names.js';
import { noise } from './lake.js';
import { dressStreets } from './street.js';
import { planLake, bankTrees, underwood, gap } from './lakeside.js';
import { plantForest, inForest } from './forest.js';
import { groundAt, planGrounds } from './grounds.js';
import { onLine } from './line.js';
import { TREES, EVERGREENS, LAMPS, CARS, CHURCHYARD, VENUES } from './layout.js';
import { SAVED, worn } from './saved.js';

/**
 * The rest of Newent, worked out from the mapped outlines: which kind of building
 * stands on each one, its garden, and the lamps, cars and trees between them.
 * Positions, sizes and rough heights are real; the look of each house is chosen
 * to suit its street. No rendering code in here.
 *
 * `physics` must already hold the hand-placed centre, which always wins.
 */
export const CHUNK = 64;

/** Streets of older houses: brick, render and timber rather than estate houses. */
const OLD = /^(High Street|Broad Street|Church Street|Market Square|Court Lane|Bury Bar Lane|The Shambles|Cheapside|Bridge Street|Behind Premier Store|Horsefair Lane|Furnace Lane|Gloucester Street|Southend Lane|Boulsden Lane|Conigree Road)$/;

/** Known buildings that are halls or stations rather than houses. */
const PUBLIC = /FIRE STATION|COMMUNITY CENTRE|SCOUTS|HEALTH CENTRE|LIBRARY|HALL|SCHOOL|HIGHFIELDS/;

/** Estate looks: what the walls, roofs and windows of a whole street have in common. */
export const LOOKS = {
  tilehung: { wall: 'brick', tint: [0.95, 0.8, 0.74], upper: 'slate', upperTint: [0.55, 0.62, 0.56], roof: 'slate', roofTint: [0.6, 0.55, 0.52], pitch: 0.42, unit: 6.2, porch: 'lean' },
  buff: { wall: 'whitebrick', tint: [1.0, 0.9, 0.74], roof: 'slate', roofTint: [0.66, 0.58, 0.52], pitch: 0.46, unit: 6.4, porch: 'slab' },
  council: { wall: 'plaster', tint: [0.86, 0.82, 0.74], roof: 'clay', roofTint: [0.95, 0.85, 0.8], pitch: 0.78, unit: 7, porch: 'slab', chimney: 0.9, plinth: true },
  redbrick: { wall: 'brick', tint: [1, 0.9, 0.86], roof: 'clay', roofTint: [0.8, 0.72, 0.7], pitch: 0.72, unit: 5.6, porch: 'gable', chimney: 0.25, bands: true },
  modern: { wall: 'brick', tint: [1.05, 0.92, 0.84], roof: 'slate', roofTint: [0.62, 0.64, 0.7], pitch: 0.86, unit: 5.4, porch: 'gable', bands: true, mixed: true },
  boarded: { wall: 'brick', tint: [0.9, 0.84, 0.76], upper: 'wood', upperTint: [0.82, 0.8, 0.74], roof: 'slate', roofTint: [0.6, 0.56, 0.52], pitch: 0.5, unit: 6.6, porch: 'lean' },
};
const STREET_LOOK = [
  [/Foley Road|The Crease|Graces Pitch|Hills View|Chedworth|Lightfoot|Ayland/, 'tilehung'], [/Lake Side|Friar|Robinson|Glebe Close|Greenaways/, 'buff'],
  [/Johnstone|Winfield|Craddock|Watery|Vauxhall|Tythings|Bradfords|West View|Glebe Road|Holts|Croft|The Butts|Knights/, 'council'],
  [/Onslow|Meek|Perry|Reevers|Coopers|Blenheim|Russet|Pippin|Ash Tree|Boughton|Ryelands|May Hill|Drovers|Akermans|Peacock/, 'redbrick'],
  [/Manor|Peregrine|Kestrel|Falcon|Eagle|Hawk|Hobby|Merlin|Condor|Osprey|Harrier|Town Farm|Bullock|Valegro|Mantley|Horsefair Close|School View|Poinsettia|Pointsettia|Jubilee|Chase|Connemara|Cherry/, 'modern'],
];
const PAINTED = [[1.05, 1.03, 0.98], [1.05, 0.9, 0.62], [0.9, 0.82, 0.8], [0.8, 0.88, 0.92], [0.95, 0.95, 0.85]];

/** Buildings known from their listings or photographs. `at` is the listed position; the nearest outline within 26 m takes the description. */
const PALE = [0.95, 0.94, 0.9];
const KNOWN = [
  { name: 'Tan House', at: [-108, 120], kind: 'old', set: { storeys: 2, wall: 'brick', roof: 'slate', paint: [0.95, 0.72, 0.64], hipped: true, windows: 5, ground: 'wwdww', doorcase: true, cornice: PALE, trim: PALE, lintel: null, tall: 0.5 } },
  { name: 'Tannery', at: [-106.7, 102.2], kind: 'old', set: { storeys: 2, wall: 'brick', roof: 'slate', paint: [1, 0.82, 0.72], windows: 2, ground: 'w.w', lintel: null, tall: 0.4 } },
  { name: 'Wesleyan chapel', at: [-103, 45.7], kind: 'chapel', face: [1, 0.17], label: 'THE OLD CHAPEL', set: { mat: 'brick', tint: [1.05, 0.82, 0.72], porch: true } },
  { name: 'Culver Street semis', at: [-82.7, 127.9], face: [-1, -0.13], kind: 'old', set: { storeys: 3, wall: 'brick', roof: 'slate', paint: [1.05, 0.8, 0.7], windows: 4, ground: 'dwwd', trim: PALE } },
  { name: 'Redwood House', at: [-109.7, -205.4], kind: 'old', split: [[13, { windows: 3, ground: 'www' }], [21, { windows: 5, ground: 'wwdww', doorcase: true, dormers: 2, tall: 0.5, label: 'REDWOOD HOUSE' }]], set: { storeys: 2, wall: 'brick', roof: 'slate', paint: [1, 0.8, 0.72], trim: PALE, lintel: PALE } },
  { name: 'Cleeve House', at: [-127.6, -220.8], kind: 'old', set: { storeys: 2, wall: 'brick', roof: 'slate', paint: [1, 0.74, 0.66], windows: 6, ground: 'wbwdbw', dormers: 3, tall: 0.5, sideWindows: true, trim: PALE, lintel: null } },
  { name: 'Ivy House', at: [-212.4, -320.7], kind: 'old', set: { storeys: 2, wall: 'brick', roof: 'clay', paint: [1.05, 0.8, 0.7], windows: 3, ground: 'wdw', steps: true, trim: PALE, lintel: null, ivy: 0.5, label: 'IVY HOUSE' } },
  { name: 'Town House', at: [275.5, -60.9], kind: 'old', set: { storeys: 2, wall: 'brick', roof: 'slate', paint: [1.05, 0.8, 0.7], hipped: true, windows: 3, ground: 'wdw', keystones: true, trim: PALE, lintel: PALE } },
  { name: 'Newent Kebab House', at: [61.8, -9.5], kind: 'old', set: { storeys: 2, wall: 'brick', roof: 'slate', paint: [1, 0.8, 0.72], windows: 3, ground: 'wdwdw', lintel: [0.2, 0.2, 0.22], trim: [0.3, 0.1, 0.1] } },
  { name: 'Nicholson House', at: [-34.2, -116.6], kind: 'court' },
  { name: '32 Culver Street', at: [-82, 78], kind: 'old', set: { storeys: 2, wall: 'plaster', roof: 'clay', dormers: 1, windows: 2 } },
  { name: '50 and 52 Culver Street', at: [-89.8, 144.3], kind: 'old', set: { storeys: 2, wall: 'timber', roof: 'slate', paint: [1.02, 0.74, 0.8], windows: 2, ground: 'wdw', tall: 0.4 } },
  { name: '62 to 70 Culver Street', at: [-91, 165], kind: 'old', set: { storeys: 2, wall: 'timber', roof: 'clay', paint: [1.05, 1.03, 0.98], ground: 'dw', windows: 2, base: [0.08, 0.08, 0.085], trim: PALE, sag: 0.3 } },
  { name: '62 to 70 Culver Street', at: [-94, 180], kind: 'old', set: { storeys: 2, wall: 'timber', roof: 'clay', paint: [1.05, 1.03, 0.98], ground: 'dw', windows: 2, base: [0.08, 0.08, 0.085], trim: PALE, sag: 0.3 } },
  { name: 'Bury Bar House', at: [113, 176], kind: 'old', set: { storeys: 2, wall: 'plaster', roof: 'clay', windows: 3, dormers: 3, steps: true, ivy: 0.6 } },
  { name: "Queen Anne's Cottage", at: [-291, 895], kind: 'old', set: { storeys: 2, wall: 'timber', roof: 'thatch', sag: 0.25 } },
  { name: 'Bradfords Cottage', at: [-921, 169], kind: 'old', set: { storeys: 2, wall: 'timber', roof: 'thatch', sag: 0.3 } },
  { name: 'Southerns', at: [128, 981], kind: 'old', set: { storeys: 2, wall: 'brick', roof: 'slate', windows: 5 } },
  { name: 'Old Court', at: [46, -129], kind: 'old', set: { storeys: 2, wall: 'brick', roof: 'clay', windows: 5, quoins: true, ivy: 0.7 } },
  { name: 'Kings Arms', at: [-280, -398], kind: 'old', set: { storeys: 2, wall: 'plaster', roof: 'slate', windows: 4, shop: 'KINGS ARMS', tint: [1.05, 1.03, 0.98] } },
  { name: 'Our Lady of Lourdes', at: [-418, -336], kind: 'rc' },
  { name: 'Cemetery chapels', at: [-630, 336], kind: 'chapel', set: { stone: true } },
  { name: 'Cemetery lodge', at: [-589, 334], kind: 'old', set: { storeys: 2, wall: 'stone', roof: 'clay', cross: true } },
];

export const inPoly = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[i], [bx, bz] = pts[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** A rectangle in the ground plane as house front-left corner, direction and size. */
function frontage(b) {
  const [cx, cz, nx, nz, w, d] = b, dx = nz, dz = -nx;
  return { cx, cz, nx, nz, dx, dz, w, depth: d, x: cx + (nx * d) / 2 - (dx * w) / 2, z: cz + (nz * d) / 2 - (dz * w) / 2 };
}

/**
 * The biggest rectangle inside `p`, square to it, with nothing already standing in it.
 * Returns `p` itself when all of it is clear, or null when no useful part is.
 */
function clearPart(p, taken) {
  const nu = Math.max(3, Math.ceil(p.w / 0.8)), nv = Math.max(3, Math.ceil(p.depth / 0.8)), su = p.w / nu, sv = p.depth / nv, run = new Int32Array(nu + 1);
  let all = true, best = 0, at = null;
  for (let v = 0; v <= nv; v++) { // grid points, edges included; largest rectangle under a histogram
    const stack = [];
    for (let u = 0; u <= nu + 1; u++) {
      let h = 0;
      if (u <= nu) { const a = u * su, b = -v * sv, clear = !taken(p.x + p.dx * a + p.nx * b, p.z + p.dz * a + p.nz * b); if (!clear) all = false; h = run[u] = clear ? run[u] + 1 : 0; }
      let from = u;
      while (stack.length && stack[stack.length - 1][1] >= h) { const [s, k] = stack.pop(), w = (u - 1 - s) * su, d = (k - 1) * sv, area = w * d; if (w >= 2.4 && d >= 2.4 && area > best) { best = area; at = [s, u - 1, v - k + 1, v]; } from = s; }
      stack.push([from, h]);
    }
  }
  if (all) return p;
  if (!at || best < 12) return null;
  const w = (at[1] - at[0]) * su, depth = (at[3] - at[2]) * sv, a = at[0] * su, b = -at[2] * sv, x = p.x + p.dx * a + p.nx * b, z = p.z + p.dz * a + p.nz * b;
  return { ...p, x, z, w, depth, cx: x + (p.dx * w) / 2 - (p.nx * depth) / 2, cz: z + (p.dz * w) / 2 - (p.nz * depth) / 2 };
}

export function town(data, terrain, physics) {
  const chunks = new Map(), out = { chunks, buildings: [], lamps: [], cars: [], drives: VENUES.map((v) => [...v.way, 1.6]), plates: [], trails: [], orbs: [] };
  const chunk = (x, z) => { const i = Math.floor(x / CHUNK), j = Math.floor(z / CHUNK), k = i + ',' + j; let c = chunks.get(k); if (!c) chunks.set(k, (c = { x: (i + 0.5) * CHUNK, z: (j + 0.5) * CHUNK, buildings: [], barriers: [], lamps: [], cars: [], trees: [], evergreens: [], hedges: [], props: [] })); return c; };
  const areas = data.areas.map((a) => { const xs = a.pts.map((p) => p[0]), zs = a.pts.map((p) => p[1]); return { ...a, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
  const inArea = (x, z, re) => areas.find((a) => re.test(a.cls) && x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1 && inPoly(a.pts, x, z));
  const lakeLines = new Lines(data.lakes.map((l) => ({ pts: [...l.pts, l.pts[0]] })), 14), ponds = data.lakes.map(({ pts }) => { const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); return { pts, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; }), inLake = (x, z) => ponds.some((l) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && inPoly(l.pts, x, z));
  const wet = (x, z, pad) => lakeLines.distance(x, z) < pad || terrain.streamLines.distance(x, z) < Math.min(pad, 3.5) || inLake(x, z);
  out.grounds = planGrounds(terrain, physics);
  const open = (x, z, pad) => !terrain.paved?.(x, z) && !groundAt(x, z) && !physics.blocked(x, z, pad) && !wet(x, z, 2);
  const free = [];
  // the lake and its park: paths there are laid with gravel between boards
  const lake = data.lakes.reduce((a, b) => (b.pts.length > a.pts.length ? b : a)), shore = new Lines([{ pts: [...lake.pts, lake.pts[0]] }], 48), park = areas.find((a) => a.cls === 'park' && lake.pts.some(([x, z]) => inPoly(a.pts, x + 6, z) || inPoly(a.pts, x, z - 6)));
  const inPark = (x, z) => park && x > park.x0 && x < park.x1 && z > park.z0 && z < park.z1 && inPoly(park.pts, x, z), byLake = (x, z) => shore.distance(x, z) < 44 || inPark(x, z);
  for (const pts of data.paths) { let run = null; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; if (byLake((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) { if (!run) out.trails.push((run = [a])); run.push(b); } else run = null; } }
  out.inForest = inForest; out.byLake = byLake; out.stroll = (x, z) => shore.distance(x, z) < 20; terrain.trailLines = new Lines(out.trails.map((pts) => ({ pts, hw: 1 })), 7);
  // the churchyard and square are laid out by hand
  const byHand = (x, z) => inPoly(CHURCHYARD.bounds, x, z) || Math.hypot(x, z) < 24;

  // --- buildings
  const raw = data.buildings.map((b) => ({ ...frontage(b), h: b[6], cls: data.classes[b[7]], street: data.streets[b[8]], roadGap: b[9], wing: b[10] === 1 })).filter((p) => [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].every(([u, v]) => past(p.cx + p.dx * p.w * u + p.nx * p.depth * v, p.cz + p.dz * p.w * u + p.nz * p.depth * v) < -1)); // none that the glass would cut through
  const known = new Map();
  for (const k of KNOWN) { let best = null, bd = 26; for (const p of raw) { if (p.w < 10 && (p.w * p.depth < 45 || p.wing)) continue; const d = Math.hypot(p.cx - k.at[0], p.cz - k.at[1]); if (d < bd) { bd = d; best = p; } } if (best && !known.has(best)) known.set(best, k); }
  const labels = new Map(); // each known name goes on the nearest building that isn't a shed or garage
  for (const [x, z, name] of NAMES) {
    let best = null, bd = 20;
    for (const p of raw) {
      if (p.w * p.depth < 45 || labels.has(p) || known.has(p)) continue;
      const ox = Math.abs((x - p.cx) * p.dx + (z - p.cz) * p.dz) - p.w / 2, oz = Math.abs((x - p.cx) * p.nx + (z - p.cz) * p.nz) - p.depth / 2, d = Math.hypot(Math.max(0, ox), Math.max(0, oz)) - Math.min(3, (p.w * p.depth) / 200);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) labels.set(best, name);
  }
  for (const [p, k] of known) if (k.face) { // turn an outline so that the front is the side the photographs show
    const [fx, fz] = k.face, turn = [[p.nx, p.nz, p.w, p.depth], [-p.nx, -p.nz, p.w, p.depth], [-p.nz, p.nx, p.depth, p.w], [p.nz, -p.nx, p.depth, p.w]].sort((a, b) => b[0] * fx + b[1] * fz - (a[0] * fx + a[1] * fz))[0]; Object.assign(p, frontage([p.cx, p.cz, ...turn]));
  }
  raw.sort((a, b) => known.has(b) - known.has(a) || labels.has(b) - labels.has(a)); // buildings we know get their ground first
  let count = 0;
  const onPath = (x, z) => terrain.pathLines.distance(x, z) < 0.15;
  const taken = (x, z) => byHand(x, z) || physics.blocked(x, z, 0.3);
  // one at a time, so that each is trimmed against those already standing
  for (const whole of raw) for (let bit = 0; bit < 3; bit++) {
    // keep the clear part of an outline that overlaps the hand-placed centre or a neighbour
    let p = clearPart(whole, taken); const i = count++; if (!p) break;
    { const q = clearPart(p, (x, z) => taken(x, z) || onPath(x, z)), all = p.w * p.depth, some = q ? q.w * q.depth : 0; if (some > all * 0.7) p = q; else if (all < 42 && some < all) { if (!q) break; p = q; } } // off the mapped paths, unless one runs clean through it
    const trimmed = p !== whole; p.wing ||= bit > 0;
    if (p.depth < 5.5 && p.w > 10) { // a sliver of a terrace: give it back its depth where there is room behind
      const extra = 7 - p.depth, back = clearPart({ ...p, x: p.x - p.nx * (p.depth + 0.4), z: p.z - p.nz * (p.depth + 0.4), depth: extra }, (x, z) => taken(x, z) || terrain.roadEdge(x, z) < 1);
      if (back && back.w > p.w - 0.1 && back.depth > extra - 0.1) { p.depth += extra; p.cx -= (p.nx * extra) / 2; p.cz -= (p.nz * extra) / 2; }
    }
    const area = p.w * p.depth, r = rng(i * 7919 + 13), k = bit ? undefined : known.get(whole), label = bit ? undefined : k?.label || labels.get(whole);
    const school = inArea(p.cx, p.cz, /^school$/), works = inArea(p.cx, p.cz, /industrial/), min = Math.min(p.w, p.depth);
    const oldStreet = OLD.test(p.street) || (p.street === 'Culver Street' && p.cz < 330) || Math.hypot(p.cx, p.cz) < 150;
    let kind = k?.kind || (label && PUBLIC.test(label) ? 'block' : area < 13 || min < 2.3 ? 'hut' : area < 42 || min < 4 ? 'garage' : works || /industrial|garages/.test(p.cls) || area > 620 && !school ? 'works' : school || area > 420 || /school|civic|retail|library/.test(p.cls) ? 'block' : oldStreet && p.depth < 14 ? 'old' : 'estate');
    const front = [0.1, 0.5, 0.9].map((u) => terrain.height(p.x + p.dx * p.w * u + p.nx * 0.5, p.z + p.dz * p.w * u + p.nz * 0.5)), back = terrain.height(p.cx - p.nx * (p.depth / 2 + 0.5), p.cz - p.nz * (p.depth / 2 + 0.5));
    const y = Math.max((front[0] + front[1] + front[2]) / 3, Math.min(back, front[1] + 0.8) - 0.5), h = hash(p.street || 'none');
    const o = { ...p, y, kind, area, seed: i * 7919 + 101, dist: 999, name: k?.name, label, first: true, last: true };
    let top = 4;
    if (kind === 'old') {
      const s = k?.set || {}, n = k && !/62 to 70|50 and 52/.test(k.name) ? 1 : Math.max(1, Math.round(p.w / 7.5)), storeys = s.storeys || (p.h > 6.8 && r.chance(0.6) ? 3 : 2);
      o.plots = Array.from({ length: n }, (_, j) => { const w = p.w / n; return { x: p.x + p.dx * w * j, z: p.z + p.dz * w * j, y, dx: p.dx, dz: p.dz, w, depth: p.depth, storeys, wall: r.pick(['brick', 'brick', 'plaster', 'whitebrick', 'timber']), roof: r.pick(['clay', 'clay', 'slate']), sag: r.range(0.05, 0.25), hole: worn(r, 0.2) ? r.range(0.2, 0.6) : 0, ivy: r.chance(0.28) ? r.range(0.3, 0.8) : 0, boarded: r.chance(0.15), paint: undefined, ...s, seed: o.seed + j * 31, first: j === 0, last: j === n - 1, dist: 999, listed: k?.name }; });
      if (k?.split) { const all = k.split.reduce((s, q) => s + q[0], 0); let at = 0; o.plots = k.split.map(([v, more], j) => { const w = (p.w * v) / all, q = { ...o.plots[0], x: p.x + p.dx * at, z: p.z + p.dz * at, w, ...more, seed: o.seed + j * 31, first: j === 0, last: j === k.split.length - 1 }; at += w; return q; }); }
      top = 9;
    } else if (kind === 'estate') {
      const look = (STREET_LOOK.find(([re]) => re.test(p.street)) || [0, ['council', 'redbrick', 'buff', 'boarded', 'redbrick'][h % 5]])[1], L = LOOKS[look];
      o.look = look; o.storeys = p.h ? (p.h < 3.75 || (p.h < 4.3 && area > 125 && p.w < 16) ? 1 : 2) : area > 95 && p.w < 15 ? 1 : 2;
      o.units = p.w > 11.4 && p.depth < 12 ? Math.max(2, Math.round(p.w / (L.unit + (o.storeys === 1 ? 2 : 0)))) : 1;
      o.fate = r.chance(0.035) ? 'burnt' : r.chance(0.16) ? 'boarded' : r.chance(0.1) ? 'steel' : 'left'; if (SAVED) o.fate = 'left';
      if (L.mixed) { o.wallMat = ['brick', 'brick', 'plaster', 'whitebrick'][(h + (i % 3)) % 4]; o.tint = o.wallMat === 'plaster' ? r.pick(PAINTED) : o.wallMat === 'whitebrick' ? [1, 0.88, 0.72] : undefined; }
      if (r.chance(0.14)) o.ivy = r.range(0.4, 0.9);
      if (o.units > 1 ? worn(r, 0.02 * o.units) : worn(r, 0.018)) o.ember = r.int(0, o.units - 1); // someone, or something, has left a light on
      top = 3 + o.storeys * 2.5;
    } else if (kind === 'works') { o.height = Math.max(4.5, Math.min(9, (p.h || 5) + 1.5)); top = o.height; } else if (kind === 'block') { o.storeys = p.h > 5 || (school && area > 260) ? 2 : 1; top = 1 + o.storeys * 3.2; } else if (k) { Object.assign(o, k.set); top = 9; } else top = 2.6;
    if (label && o.plots) o.plots[o.plots.length >> 1].label = label;
    o.box = physics.addBox({ x: p.cx, z: p.cz, dx: p.dx, dz: p.dz, hx: p.w / 2 + 0.05, hz: p.depth / 2 + 0.05, y0: y - 3, y1: y + top });
    out.buildings.push(o); chunk(p.cx, p.cz).buildings.push(o); if ((kind === 'estate' || kind === 'old') && !p.wing && p.w > 4.5) free.push(o);
    if (!trimmed) break;
  }

  // --- water's edge
  for (const l of data.lakes) for (let i = 0; i < l.pts.length; i++) {
    const [ax, az] = l.pts[i], [bx, bz] = l.pts[(i + 1) % l.pts.length], w = Math.hypot(bx - ax, bz - az); if (w < 0.05) continue;
    if (l === lake) continue; // its banks have landings and fishing places in them: see lakeside.js
    physics.addBox({ x: (ax + bx) / 2, z: (az + bz) / 2, dx: (bx - ax) / w, dz: (bz - az) / w, hx: w / 2 + 0.1, hz: 0.25, y0: l.y - 3, y1: l.y + 2.2, seeThrough: true });
  }

  // --- gardens
  const posts = new Set(), postKey = (x, z) => Math.round(x / 0.9) * 8192 + Math.round(z / 0.9);
  const clearWay = (x, z, road) => terrain.roadEdge(x, z) > road && terrain.pathLines.distance(x, z) > 1.3 && !byHand(x, z) && open(x, z, 0.35);
  /** One stretch of wall, fence or hedge between two points. It breaks off wherever something is in the way. */
  const barrier = (type, ax, az, bx, bz, h, r, gaps = []) => {
    const len = Math.hypot(bx - ax, bz - az); if (len < 1) return; const n = Math.max(1, Math.round(len / 1.83)), dx = (bx - ax) / len, dz = (bz - az) / len, step = len / n;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * step, x = ax + dx * u, z = az + dz * u;
      if (gaps.some(([p, q]) => u > p && u < q) || !clearWay(x, z, 1.5) || !clearWay(x - dx * step * 0.5, z - dz * step * 0.5, 1.5) || !clearWay(x + dx * step * 0.5, z + dz * step * 0.5, 1.5)) continue;
      const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => posts.has(postKey(x + a * 0.9, z + b * 0.9)));
      if (near) continue;
      const down = type !== 'hedge' && worn(r, type === 'fence' ? 0.13 : 0.05), y = terrain.height(x, z), c = chunk(x, z), hh = h * r.range(0.96, 1.04);
      const item = { type, x, z, y, dx, dz, w: step, h: hh, down, seed: Math.floor(r() * 1e9) };
      (type === 'hedge' ? c.hedges : c.barriers).push(item); fresh.push(postKey(x, z));
      const solid = down ? null : { x, z, dx, dz, hx: step / 2 + 0.02, hz: type === 'hedge' ? 0.4 : 0.07, y0: y - 1, y1: y + hh };
      if (solid) pending.push([solid, item]); put.push(item);
    }
  };
  let fresh = [], pending = []; const put = [], solids = new Map();
  const settle = () => { for (const k of fresh) posts.add(k); for (const [b, item] of pending) solids.set(item, physics.addBox(b)); fresh = []; pending = []; }; // a house's own fences may meet
  for (const p of free) {
    const r = rng(p.seed + 5), at = (u, v) => [p.x + p.dx * u + p.nx * v, p.z + p.dz * u + p.nz * v], mid = at(p.w / 2, 0), street = hash(p.street || 'x');
    let f = 0; while (f < 16 && terrain.roadEdge(...at(p.w / 2, f + 0.5)) > 2.1 && !physics.blocked(...at(p.w / 2, f + 1), 0.2)) f += 0.5;
    p.garden = f; const reaches = terrain.roadEdge(...at(p.w / 2, f + 0.6)) <= 2.3;
    if (reaches && f > 2.6) {
      const type = p.kind === 'old' ? r.pick(['wall', 'wall', 'hedge', 'rail']) : r.chance(0.6) ? ['hedge', 'wall', 'none', 'fence', 'wall', 'hedge', 'none'][street % 7] : r.pick(['hedge', 'wall', 'none', 'picket']);
      const units = p.units || p.plots?.length || 1, W = p.w / units;
      for (let u = 0; u < units; u++) {
        const drive = f > 4.8 && terrain.roadEdge(...at(u * W + W * 0.2, f + 0.6)) < 2.6 && (units < 3 || r.chance(0.5)), a = [u * W + W * 0.62, u * W + W * 0.62 + 1.3], g = [a]; if (drive) g.push([u * W - 0.6, u * W + 2.6]);
        const x0 = u ? u * W : -1.4, x1 = u === units - 1 ? p.w + 1.4 : (u + 1) * W;
        if (type !== 'none') barrier(type, ...at(x0, f), ...at(x1, f), type === 'hedge' ? r.range(1.1, 2.1) : type === 'wall' ? 0.75 : type === 'picket' || type === 'rail' ? 0.95 : 1.75, r, g.map(([m, n]) => [m - x0, n - x0]));
        out.drives.push([...at(u * W + W * 0.62 + 0.65, 0), ...at(u * W + W * 0.62 + 0.65, f + 2.2), 1.1]);
        if (drive) {
          out.drives.push([...at(u * W + 1, -0.2), ...at(u * W + 1, f + 2.4), 2.9]);
          if (r.chance(0.17)) { const v = r.range(2.6, Math.max(2.7, f - 2.2)), [x, z] = at(u * W + 1.05, v); if ([-1.9, 0, 1.9].every((q) => open(x + p.nx * q, z + p.nz * q, 1.0) && terrain.roadEdge(x + p.nx * q, z + p.nz * q) > 0.4)) out.cars.push({ x, z, a: Math.atan2(p.nx, p.nz) + r.range(-0.06, 0.06) }); }
        }
        if (r.chance(0.3)) { const [x, z] = at(u * W + W * 0.4, r.range(0.6, 1.4)); if (open(x, z, 0.35) && terrain.offWays(x, z, 1, 0.7)) chunk(x, z).props.push({ kind: 'bin', x, z, a: r() * 6.3, over: worn(r, 0.45), seed: Math.floor(r() * 1e6) }); }
        if (r.chance(0.04)) { const [x, z] = at(u * W + W * 0.5, f - 0.6); if (open(x, z, 0.2) && terrain.roadEdge(x, z) > 1) chunk(x, z).props.push({ kind: 'board', x, z, dx: p.dx, dz: p.dz, lean: r.range(-0.25, 0.25) }); }
      }
    }
    if (p.kind === 'estate' || r.chance(0.5)) { // back garden
      const back = (u) => { let d = 0; while (d < 9 && open(...at(u, -p.depth - d - 1.2), 0.2) && terrain.roadEdge(...at(u, -p.depth - d - 1.2)) > 2.4) d += 0.6; return d; }, d = Math.min(back(0.5), back(p.w - 0.5), back(p.w / 2));
      if (d > 2.4) {
        const units = p.units || 1, W = p.w / units, D = -p.depth - d;
        for (let u = 0; u <= units; u++) { const x = u === 0 ? -0.5 : u === units ? p.w + 0.5 : u * W; barrier('fence', ...at(x, -p.depth - 0.2), ...at(x, D), 1.75, r); }
        barrier('fence', ...at(-0.5, D), ...at(p.w + 0.5, D), 1.75, r);
        const [x, z] = at(r.range(1, p.w - 1), D + r.range(1.4, 2.4));
        if (r.chance(0.2) && open(x, z, 1.2)) chunk(x, z).trees.push([x, z, r.range(0.55, 0.95)]);
        else if (r.chance(0.12) && open(x, z, 1.2)) chunk(x, z).evergreens.push([x, z, r.range(3, 8), r.range(1.4, 2.6)]);
        else if (r.chance(0.12) && open(x, z, 1.3) && terrain.offWays(x, z, 1.9, 1.2)) chunk(x, z).props.push({ kind: 'garden-swing', x, z, dx: p.dx, dz: p.dz, seed: Math.floor(r() * 1e6) });
      }
    }
    settle(); void mid;
  }

  // a neighbour's fence never stands across somebody's front path or drive
  const fronts = [1.1, 1.6, 2.9].map((w) => new Lines(out.drives.filter((d) => d[4] === w).map(([ax, az, bx, bz]) => ({ pts: [[ax, az], [bx, bz]], hw: w / 2 })), 2)), across = new Set();
  for (const i of put) if ([-0.5, -0.25, 0, 0.25, 0.5].some((f) => fronts.some((l) => l.distance(i.x + i.dx * i.w * f, i.z + i.dz * i.w * f) < 0.12))) { across.add(i); if (solids.has(i)) physics.removeBox(solids.get(i)); }
  for (const c of chunks.values()) { c.barriers = c.barriers.filter((i) => !across.has(i)); c.hedges = c.hedges.filter((i) => !across.has(i)); }

  // --- street lamps: iron ones in the old streets, plain steel columns on the estates
  for (const l of LAMPS) out.lamps.push({ ...l, iron: true });
  const dull = rng(4242);
  for (const road of terrain.roads) if (road.kerbed) {
    let gap = 14, side = 1, old = OLD.test(road.name || '');
    for (let i = 1; i < road.pts.length; i++) {
      const [ax, az] = road.pts[i - 1], [bx, bz] = road.pts[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
      for (let t = 0; t < len; t += 1.5) {
        if ((gap += 1.5) < 36) continue;
        const x = ax + dx * t - dz * side * (road.hw + 0.6), z = az + dz * t + dx * side * (road.hw + 0.6), e = terrain.roadEdge(x, z);
        if (terrain.beyond(x, z) > -1.5 || onLine(x, z, 0.3) || e < 0.35 || physics.blocked(x, z, 0.4) || byHand(x, z) || terrain.pathLines.distance(x, z) < 0.4 || out.lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 24)) continue;
        const iron = old && Math.hypot(x, z) < 420, u = dull();
        out.lamps.push({ x, z, dx: dz * side, dz: -dx * side, iron, glow: u < (iron ? 0.5 : 0.42) ? 'steady' : u < (iron ? 0.74 : 0.6) ? 'flicker' : 'dead' }); gap = 0; side = -side;
      }
    }
  }
  out.lamps.forEach((l, i) => { l.seed = (i * 37.7) % 100; l.y = terrain.height(l.x, l.z); chunk(l.x, l.z).lamps.push(l); physics.addBox({ x: l.x, z: l.z, hx: l.iron ? 0.13 : 0.08, hz: l.iron ? 0.13 : 0.08, y0: l.y - 1, y1: l.y + 3.8, seeThrough: true }); });

  // --- cars left at the kerb
  for (const c of CARS) out.cars.push(c);
  for (const road of terrain.roads) if (road.kerbed && !/^(Market Square|Church Street|Broad Street|High Street)$/.test(road.name || '')) for (let i = 1; i < road.pts.length; i++) {
    const [ax, az] = road.pts[i - 1], [bx, bz] = road.pts[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    if (len < 7 || !dull.chance(len / 260)) continue;
    const s = dull.chance(0.5) ? 1 : -1, t = dull.range(3, len - 3), x = ax + dx * t - dz * s * (road.hw - 1), z = az + dz * t + dx * s * (road.hw - 1);
    if (terrain.beyond(x, z) < -4 && [-1.9, 0, 1.9].every((q) => open(x + dx * q, z + dz * q, 1)) && out.cars.every((c) => Math.hypot(c.x - x, c.z - z) > 7)) out.cars.push({ x, z, a: Math.atan2(dx, dz) + dull.range(-0.09, 0.09) });
  }
  out.cars = out.cars.filter((c) => { if ([-2, 0, 2].some((q) => onLine(c.x + Math.sin(c.a) * q, c.z + Math.cos(c.a) * q))) return false; const y = terrain.height(c.x, c.z); chunk(c.x, c.z).cars.push(c); physics.addBox({ x: c.x, z: c.z, dx: Math.sin(c.a), dz: Math.cos(c.a), hx: 2.15, hz: 0.86, y0: y - 1, y1: y + 1.4 }); return true; });

  // --- trees: the lake's woods, the arboretum, the railway cutting, field edges
  const plant = (x, z, s) => { if (!onLine(x, z, 3.6 * s)) chunk(x, z).trees.push([x, z, s]); }, dark = (t) => { if (!onLine(t[0], t[1], t[3] / 2)) chunk(t[0], t[1]).evergreens.push(t); }; // no branches in the way of the train
  TREES.forEach((t) => open(t[0], t[1], 0.4) && plant(...t)); EVERGREENS.forEach((t) => open(t[0], t[1], 0.4) && dark(t));
  const wood = rng(606), S = 8, rail = new Lines(data.rail.map((pts) => ({ pts })), 16);
  const spacious = (x, z, pad) => open(x, z, pad) && !byHand(x, z) && terrain.roadEdge(x, z) > 2.2 && terrain.pathLines.distance(x, z) > 1.2;
  const { cx, cz, half } = terrain, site = { out, chunk, terrain, physics, shore, byLake, spacious }, { clear, rim } = planLake(site); Object.assign(site, { clear, rim });
  // the hill and the ground beyond the railway: little woods, with clearings between them
  const hill = (x, z) => (x > 92 && z > -36) || z > 74, copses = (x, z) => Math.sin(x * 0.083 + 1.3 * Math.sin(z * 0.051)) + Math.sin(z * 0.097 + 1.1 * Math.sin(x * 0.043)) > 0.25;
  for (let gx = cx - half + S; gx < cx + half - S; gx += S) for (let gz = cz - half + S; gz < cz + half - S; gz += S) {
    const x = gx + wood.range(-3.4, 3.4), z = gz + wood.range(-3.4, 3.4), a = wood(), b = wood(), edge = terrain.beyond(x, z); if (edge > -3.5) continue;
    const place = inArea(x, z, /^(park|grass|recreation_ground|cemetery|school|farmland|playground)$/), lake = lakeLines.distance(x, z), track = rail.distance(x, z);
    let p = 0.015, ever = 0.12;
    if (/Arboretum/.test(place?.name)) { p = 0.5; ever = 0.2; } else if (track < 16) { p = track < 4.5 ? 0 : 0.6; ever = 0.3; } else if (lake < 14) { p = 0.7; ever = 0.3; } else if (place?.cls === 'park') { p = 0.4; ever = 0.25; } else if (place?.cls === 'cemetery') { p = 0.14; ever = 0.75; } else if (place?.cls === 'grass') p = 0.1; else if (place?.cls === 'school' || place?.cls === 'recreation_ground') p = edge > -9 ? 0.4 : 0.02; else if (terrain.streamLines.distance(x, z) < 4) p = 0.5; else p = shore.distance(x, z) < 47 ? 0.3 : noise(x / 34 + 5, z / 34) > 0.6 ? 0.26 : 0.045;
    if (hill(x, z)) { p = Math.max(p, copses(x, z) ? 0.5 : 0.07); ever = 0.24; }
    if (a > p || !spacious(x, z, 1.4) || clear(x, z, 1)) continue;
    b < ever ? dark([x, z, wood.range(6, 14), wood.range(3, 5)]) : plant(x, z, wood.range(0.7, 1.35));
  }
  // the lakeside grows thick, holly under bare branches, with gaps here and there to see the water
  const copse = rng(707), stand = new Map(), key = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4), crowded = (x, z, gap) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [u, v] of stand.get(key(x + i * 4, z + j * 4)) || []) if (Math.hypot(u - x, v - z) < gap) return true; return false; };
  const note = (x, z) => { const k = key(x, z); stand.has(k) ? stand.get(k).push([x, z]) : stand.set(k, [[x, z]]); }, box = { x0: Math.min(...lake.pts.map((p) => p[0])) - 48, x1: Math.max(...lake.pts.map((p) => p[0])) + 48, z0: Math.min(...lake.pts.map((p) => p[1])) - 48, z1: Math.max(...lake.pts.map((p) => p[1])) + 48 };
  for (const c of chunks.values()) for (const t of [...c.trees, ...c.evergreens]) note(t[0], t[1]);
  for (let gx = box.x0; gx < box.x1; gx += 3.2) for (let gz = box.z0; gz < box.z1; gz += 3.2) {
    const x = gx + copse.range(-1.6, 1.6), z = gz + copse.range(-1.6, 1.6), a = copse(), b = copse(), d = shore.distance(x, z), here = inPark(x, z); if (d > 46 && !here) continue;
    const view = !gap(x, z) && d < 11, p = view ? 0.06 : d < 26 ? 0.78 : here ? 0.62 : 0.5;
    if (a > p || !(here || d < 20 || inArea(x, z, /^(park|grass|farmland)$/)) || inArea(x, z, /^playground$/) || terrain.trailLines.distance(x, z) < 0.75 || crowded(x, z, 2.5) || !spacious(x, z, 1) || clear(x, z, 0.8)) continue;
    note(x, z); b < 0.17 ? dark([x, z, copse.range(1.3, 2.6), copse.range(1.5, 2.6)]) : b < 0.3 ? dark([x, z, copse.range(6, 13), copse.range(3, 4.8)]) : plant(x, z, copse.range(0.75, 1.5));
  }
  // the living forest, between the churchyard and the lake
  { const away = (x, z) => Math.min(terrain.pathLines.distance(x, z), terrain.trailLines.distance(x, z));
    out.faces = plantForest({ terrain, physics, note, crowded, plant, dark, away, ways: [...data.paths, ...CHURCHYARD.paths], room: (x, z, pad) => spacious(x, z, pad) && !clear(x, z, pad) && !inArea(x, z, /^playground$/) && fronts.every((l) => l.distance(x, z) > pad) && terrain.lake.signed(x, z) > pad + 1.5 });
    let n = 0; for (const f of out.faces) if (f.awake && ++n % 2) f.lit = true; }
  bankTrees(site);
  for (const c of chunks.values()) { // nothing leans over a lake path so far that you can't get by
    c.trees = c.trees.filter(([x, z, s]) => terrain.trailLines.distance(x, z) > 0.3 + 0.24 * s); c.evergreens = c.evergreens.filter(([x, z, , w]) => terrain.trailLines.distance(x, z) > w * 0.42);
    c.trees = c.trees.filter(([x, z, s]) => terrain.offWays(x, z, 0.1 + 0.24 * s, 0.1 + 0.24 * s) && fronts.every((l) => l.distance(x, z) > 0.3 * s)); c.evergreens = c.evergreens.filter(([x, z, , w]) => terrain.offWays(x, z, w * 0.24, w * 0.3) && fronts.every((l) => l.distance(x, z) > w * 0.24));
    for (const { kind, x, z, s } of c.special || []) { const y = terrain.height(x, z), k = (kind === 'fir' ? 0.5 : 0.42) * s; physics.addBox({ x, z, hx: k, hz: k, y0: y - 1, y1: y + 4 }); }
    for (const [x, z, s] of c.trees) { const y = terrain.height(x, z); physics.addBox({ x, z, hx: 0.24 * s, hz: 0.24 * s, y0: y - 1, y1: y + 4, seeThrough: true }); }
    for (const [x, z, h, w] of c.evergreens) { const y = terrain.height(x, z); physics.addBox({ x, z, hx: w * 0.24, hz: w * 0.24, y0: y - 1, y1: y + h * 0.8 }); }
  }

  const allowed = (x, z) => shore.distance(x, z) < 26 || inPark(x, z) || inArea(x, z, /^(park|grass|farmland)$/); underwood({ ...site, allowed });
  dressStreets({ out, chunk, terrain, physics, free, open, byHand, drives: fronts, byLake, clear });

  // --- boards along the lake paths, posts to find them by, benches facing the water
  const laid = rng(808), offPath = (x, z) => terrain.trailLines.distance(x, z) > 0.02 && terrain.pathLines.distance(x, z) > 0.15 && terrain.roadEdge(x, z) > 0.8 && terrain.streamLines.distance(x, z) > 2.4 && !physics.blocked(x, z, 0.12); let sat = 0;
  for (const pts of out.trails) { let run = 7; for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2.2)), dx = (bx - ax) / len, dz = (bz - az) / len, w = len / n;
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
      const x = ax + dx * (k + 0.5) * w - dz * s * 1.08, z = az + dz * (k + 0.5) * w + dx * s * 1.08, half = w / 2; run += w / 2;
      if (![-half, 0, half].every((u) => offPath(x + dx * u, z + dz * u))) continue;
      if (!laid.chance(0.05)) chunk(x, z).props.push({ kind: 'edging', x, z, dx, dz, w, seed: Math.floor(laid() * 1e6) });
      if (s > 0 && run > 15 && open(x - dz * 0.25, z + dx * 0.25, 0.2)) { run = 0; const px = x - dz * 0.22, pz = z + dx * 0.22, y = terrain.height(px, pz); chunk(px, pz).props.push({ kind: 'waymark', x: px, z: pz, dx, dz, seed: Math.floor(laid() * 1e6) }); physics.addBox({ x: px, z: pz, hx: 0.08, hz: 0.08, y0: y - 1, y1: y + 0.95, seeThrough: true }); }
      const sx = x - dz * s * 1.0, sz = z + dx * s * 1.0, near = shore.distance(sx, sz); // the seat stands back from the path and looks at the lake across it
      if ((sat += w) > 34 && near < 13 && shore.distance(sx + dz * s * 3, sz - dx * s * 3) < near - 1.5 && [-0.8, 0, 0.8].every((u) => open(sx + dx * u, sz + dz * u, 0.4) && terrain.pathLines.distance(sx + dx * u, sz + dz * u) > 0.45)) { sat = 0; const y = terrain.height(sx, sz), f = { dx: -dx * s, dz: -dz * s }; chunk(sx, sz).props.push({ kind: 'bench', x: sx, z: sz, ...f, seed: Math.floor(laid() * 1e6) }); physics.addBox({ x: sx, z: sz, dx, dz, hx: 0.85, hz: 0.3, y0: y - 1, y1: y + 0.9, seeThrough: true }); }
    }
  } }

  // --- where the lights over the lake live: along its banks, its paths and out on the water
  const glowing = rng(1212), homes = out.orbs, apart = (x, z, d) => homes.every(([u, v]) => Math.hypot(u - x, v - z) > d);
  for (let tries = 0; homes.length < 85 && tries < 9000; tries++) { const x = glowing.range(box.x0, box.x1), z = glowing.range(box.z0, box.z1), d = shore.distance(x, z), afloat = inPoly(lake.pts, x, z); if (afloat) continue; if (d > 16 && !(terrain.trailLines.distance(x, z) < 2.5 && glowing.chance(0.6))) continue; if (apart(x, z, 8) && !physics.blocked(x, z, 0.8) && terrain.roadEdge(x, z) > 6) homes.push([x, z]); }
  const ashore = homes.length; for (let tries = 0; homes.length < ashore + 72 && tries < 9000; tries++) { const x = glowing.range(box.x0, box.x1), z = glowing.range(box.z0, box.z1); if (inPoly(lake.pts, x, z) && shore.distance(x, z) > 2.5 && apart(x, z, 7.5)) homes.push([x, z, (homes.length - ashore) % 2 ? 'orange' : 'green']); } // brighter, coloured ones over the water
  out.surface = (x, z) => { if (x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1 && shore.distance(x, z) > 4 && inPoly(lake.pts, x, z)) return lake.y; const y = terrain.height(x, z); return x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1 && inPoly(lake.pts, x, z) ? Math.max(y, lake.y) : y; };
  out.lakeTrees = []; for (const c of chunks.values()) { for (const [x, z, s] of c.trees) if (byLake(x, z)) out.lakeTrees.push({ x, z, trunk: 0.34 * s, r: 1.5 * s, y0: 1.9 * s, y1: 9 * s }); for (const [x, z, h, w] of c.evergreens) if (byLake(x, z)) out.lakeTrees.push({ x, z, trunk: w * 0.5, r: w * 0.5, y0: 0, y1: h }); for (const { kind, x, z, s } of c.special || []) out.lakeTrees.push(kind === 'fir' ? { x, z, trunk: 0.6 * s, r: 2.6 * s, y0: 2.4 * s, y1: 20 * s } : { x, z, trunk: 0.5 * s, r: 3.4 * s, y0: 1.4 * s, y1: 8 * s }); }
  out.lakeTrees.push(...(out.bushes || []));

  // --- the odd things: graves, goalposts, swings, the station
  const prop = (kind, x, z, o = {}) => { chunk(x, z).props.push({ kind, x, z, ...o }); };
  for (const a of areas) {
    if (a.cls === 'cemetery') for (let x = a.x0; x < a.x1; x += 2.6) for (let z = a.z0; z < a.z1; z += 3.4) { const px = x + wood.range(-0.3, 0.3), pz = z + wood.range(-0.3, 0.3); if (wood.chance(0.55) && inPoly(a.pts, px, pz) && spacious(px, pz, 0.8) && terrain.beyond(px, pz) < 4) { prop('grave', px, pz, { a: wood.range(-0.12, 0.12), seed: Math.floor(wood() * 1e6) }); const y = terrain.height(px, pz); physics.addBox({ x: px, z: pz, hx: 0.36, hz: 0.12, y0: y - 1, y1: y + 0.95, seeThrough: true }); } }
    if (a.cls === 'playground') { const x = (a.x0 + a.x1) / 2, z = (a.z0 + a.z1) / 2; for (const [k, ox, oz] of [['swings', -3.4, 0], ['slide', 3.6, 1.5], ['roundabout', 1, -4.2]]) if (spacious(x + ox, z + oz, 1.6)) prop(k, x + ox, z + oz, { seed: Math.floor(wood() * 1e6) }); }
    if (a.cls === 'pitch' && a.x1 - a.x0 > 40) { // goals at both ends of the longer axis
      const mx = (a.x0 + a.x1) / 2, mz = (a.z0 + a.z1) / 2, long = a.pts.map((p, i) => { const q = a.pts[(i + 1) % a.pts.length]; return [q[0] - p[0], q[1] - p[1]]; }).sort((p, q) => Math.hypot(...q) - Math.hypot(...p))[0], L = Math.hypot(...long), dx = long[0] / L, dz = long[1] / L;
      for (const s of [-1, 1]) { const x = mx + dx * s * (L / 2 - 6), z = mz + dz * s * (L / 2 - 6); if (terrain.beyond(x, z) < -3 && spacious(x, z, 1)) prop('goal', x, z, { dx: -dz * s, dz: dx * s }); }
    }
  }
  const [sx, sz] = [-228, -512]; let line = null, best = 40; // Newent station: two platforms beside the old line
  for (const pts of data.rail) for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), t = Math.max(0, Math.min(1, ((sx - ax) * (bx - ax) + (sz - az) * (bz - az)) / (l * l))), d = Math.hypot(ax + (bx - ax) * t - sx, az + (bz - az) * t - sz); if (d < best) { best = d; line = { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / l, dz: (bz - az) / l }; } }
  if (line && terrain.beyond(sx, sz) < -8) for (const s of [-1, 1]) {
    const L = 52, ox = line.x - line.dx * 30 - line.dz * s * 3.6, oz = line.z - line.dz * 30 + line.dx * s * 3.6, n = 13;
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * L, x = ox + line.dx * u, z = oz + line.dz * u; if (terrain.roadEdge(x, z) < 1.5 || physics.blocked(x, z, 1.6)) continue;
      const y = Math.max(terrain.height(x, z), terrain.height(x + line.dz * s * 2.6, z - line.dx * s * 2.6)) + 0.6;
      prop('platform', x, z, { dx: line.dx, dz: line.dz, w: L / n, s, y, sign: i === 6 && s > 0, seat: i % 5 === 2 });
      physics.addBox({ x, z, dx: line.dx, dz: line.dz, hx: L / n / 2, hz: 1.5, y0: y - 2, y1: y }); physics.addFloor({ x, z, dx: line.dx, dz: line.dz, hx: L / n / 2 + 0.05, hz: 1.5, y0: y });
    }
    const e = [ox - line.dx * (L / 2 + 1.8), oz - line.dz * (L / 2 + 1.8)], y0 = terrain.height(...e), top = chunk(ox, oz) && Math.max(terrain.height(ox - line.dx * 24, oz - line.dz * 24), terrain.height(ox - line.dx * 24 + line.dz * s * 2.6, oz - line.dz * 24 - line.dx * s * 2.6)) + 0.6;
    if (!physics.blocked(...e, 1.2)) { prop('ramp', ...e, { dx: line.dx, dz: line.dz, w: 3.6, y0: terrain.height(e[0] - line.dx * 1.8, e[1] - line.dz * 1.8), y1: top }); physics.addFloor({ x: e[0], z: e[1], dx: line.dx, dz: line.dz, hx: 1.85, hz: 1.5, y0: y0 - 0.1, y1: top }); }
  }

  // --- street name plates, on low posts at each end
  const named = new Map();
  for (const road of terrain.roads) if (road.name && road.kerbed) named.set(road.name, [...(named.get(road.name) || []), road]);
  for (const [name, roads] of named) for (const road of [roads[0], roads[roads.length - 1]]) for (const end of [0, 1]) {
    if ((road === roads[0]) !== (end === 0) && roads.length > 1) continue;
    const pts = end ? [...road.pts].reverse() : road.pts, len = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), dx = (pts[1][0] - pts[0][0]) / len, dz = (pts[1][1] - pts[0][1]) / len;
    for (const [t, s] of [[9, 1], [9, -1], [13, 1], [13, -1], [6, 1], [6, -1]]) {
      const x = pts[0][0] + dx * t - dz * s * (road.hw + 1.9), z = pts[0][1] + dz * t + dx * s * (road.hw + 1.9);
      if (terrain.beyond(x, z) > -2 || terrain.roadEdge(x, z) < 1.4 || physics.blocked(x, z, 0.8) || terrain.pathLines.distance(x, z) < 0.6 || byHand(x, z)) continue;
      prop('plate', x, z, { name: name.toUpperCase(), dx: -dx * s, dz: -dz * s, lean: dull.range(-0.09, 0.09) }); out.plates.push(name.toUpperCase()); break;
    }
  }
  out.plates = [...new Set(out.plates)];
  return out;
}
