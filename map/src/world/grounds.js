import { rng } from './rng.js';
import { LAKE, piece } from './arrange.js';
import { SAVED } from './saved.js';
import { LINE, graded, onLine, railY, under } from './line.js';
import { STATION } from './station.js';

export { LINE, railY };

/**
 * Four places that are the game's own, on ground that is really there: the abandoned Onion Fayre in the
 * field north of the lake, the ruined birds of prey centre on its north bank, scarecrows in the plots at
 * The Butts and The Crofts, and the railway round the edge of town (line.js) with its one station, at Culver Street. Where everything in them stands is
 * decided here; what it looks like is in build/grounds.js, and how it behaves in haunts.js.
 */
const inside = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[i], [bx, bz] = pts[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };

/** A strip of ground laid out along a line: `at(s, o)` is s metres along it and o to its left. */
function along([ax, az], [bx, bz]) { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; return { dx, dz, at: (s, o = 0) => [ax + dx * s + dz * o, az + dz * s - dx * o], take: (x, z) => [(x - ax) * dx + (z - az) * dz, (x - ax) * dz - (z - az) * dx], left: [dz, -dx], right: [-dz, dx], on: [dx, dz], back: [-dx, -dz] }; }
export const MIDWAY = along([84, -345], [160, -335]), BANK = along(LAKE.put(70, -285), LAKE.put(165, -335));

/** The two fields of scarecrows, moved in from the far end of Court Road: from where their plots are mapped to where they are here. */
const BUTTS = piece([312, -137], [274, -150], 1.35), CROFTS = piece([381, -201], [196, 0], -0.35);

/** The places that have their models. The others keep out of the way until theirs are made. */
export const OPEN = new Set(['fayre', 'mews', 'butts', 'crofts', 'halt']);
const ALL = {
  fayre: { name: 'The Onion Fayre', title: 'THE ONION FAYRE', at: MIDWAY.at(34, 4), bounds: [[-5, -23], [-5, 14], [9, 27], [34, 27], [46, 17], [60, 9], [70, 10], [82, 12], [93, 8], [93, -8], [82, -12], [68, -11], [56, -13], [38, -24]].map(([s, o]) => MIDWAY.at(s, o)) },
  mews: { name: 'The Birds of Prey Centre', title: 'BIRDS OF PREY CENTRE', at: BANK.at(52, 12), bounds: [[4, 1.8], [4, 21], [24, 26], [54, 22.5], [100, 20], [106, 1.8]].map(([s, o]) => BANK.at(s, o)) },
  butts: { name: 'The Scarecrow Field', title: 'SCARECROW FIELD', at: BUTTS.put(314, -133), bounds: [[284, -141], [296, -143.5], [312, -141], [339, -152], [341, -148], [323, -134], [288, -121.5]].map((p) => BUTTS.put(...p)) },
  crofts: { name: 'The Crofts', title: 'THE CROFTS', at: CROFTS.put(384, -201), bounds: [[354, -210], [384, -227], [392, -207], [407, -206], [404, -189], [367, -176], [360, -196]].map((p) => CROFTS.put(...p)) },
  halt: { name: 'Culver Street Station', title: 'CULVER STREET STATION', at: LINE.put(LINE.platform.x, 119), has: onLine },
};
export const GROUNDS = Object.fromEntries(Object.entries(ALL).filter(([k]) => OPEN.has(k)));
/** Which of these places a spot is in, if any. */
export function groundAt(x, z) { for (const k in GROUNDS) if (GROUNDS[k].has ? GROUNDS[k].has(x, z) : inside(GROUNDS[k].bounds, x, z)) return k; return null; }
/** Whether a spot is at the station itself, and not only somewhere on the line. */
export const atStation = (x, z) => { const [u, v] = LINE.take(x, z), p = LINE.platform; return u > -14 && u < 5 && v > p.z0 - 12 && v < p.z1 + 12; };
const touches = (b) => { const [cx, cz, nx, nz, w, d] = b; const n = Math.max(2, Math.ceil(w / 4)), m = Math.max(2, Math.ceil(d / 4)); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n - 0.5, v = j / m - 0.5; if (groundAt(cx + nz * w * u + nx * d * v, cz - nx * w * u + nz * d * v)) return true; } return false; };

/**
 * The round green beyond the far arch, kept level and clear. Nothing stands on it until the finds have been collected; then it
 * is where the big top goes up (world/way.js), and in the last scene the maypole. It faces back down the midway.
 * `s`: metres along the midway, `r`: how big the tent is, `porch`: how far in front of its middle you go in, `half`: half as wide as that is, `clear`: out to the pegs.
 */
export const GREEN = (() => { const s = 81, [x, z] = MIDWAY.at(s, 0), [fx, fz] = MIDWAY.back; return { s, x, z, fx, fz, r: 8, porch: 8.9, half: 1.2, clear: 11 }; })();

/** The survey without the outlines that stand on these grounds. */
export function clearGrounds(data) { return { ...data, buildings: data.buildings.filter((b) => !touches(b)) }; }

// --- what stands where. `f` is the way it faces; hx, hz, h its half width, half depth and height; `solid` how it stops you
const box = (hx, hz, h, o = {}) => ({ hx, hz, h, solid: 'box', ...o }), thing = (hx, hz, h) => ({ hx, hz, h, solid: null });
const SIZES = {
  carousel: { hx: 5.1, hz: 5.1, h: 7.8, solid: 'round' }, 'helter-skelter': box(1.75, 1.75, 11), 'fayre-arch': { hx: 3.4, hz: 0.6, h: 4.6, solid: 'posts', posts: [[-2.85, 0], [2.85, 0]], post: 0.55 }, 'show-wagon': box(2.5, 1.1, 3.3), 'stall-onions': box(1.6, 1.05, 2.9), 'stall-hoopla': box(1.6, 1.05, 2.9), 'stall-teas': box(1.6, 1.05, 2.9), marquee: box(5, 3.5, 3.6),
  'ticket-booth': box(0.65, 0.65, 2.6), 'onion-giant': box(1, 1, 2.8), 'onion-heap': box(0.75, 0.55, 0.8, { low: true }), 'contest-table': box(1.3, 0.4, 0.78, { low: true }), 'fayre-bench': box(1.1, 0.16, 0.46, { low: true }), 'straw-bale': box(0.5, 0.25, 0.46, { low: true }), 'fayre-lamp': { hx: 0.1, hz: 0.1, h: 3.6, solid: 'box', thin: true }, bunting: thing(3, 0.05, 0.6), 'onion-string': thing(0.12, 0.12, 0.8),
  'mews-hut': { hx: 3.2, hz: 2.25, h: 3.6, solid: 'walls', tall: 2.45, walls: [[-1.75, 1.95, 1.2, 0.07], [1.95, 1.95, 1, 0.07], [0, -1.95, 2.95, 0.07], [-2.95, 0, 0.07, 1.95], [2.95, 0, 0.07, 1.95], [1.7, 0.35, 0.28, 0.75]] }, 'aviary-row': box(4.6, 1.55, 2.8, { thin: true }), aviary: box(1.55, 1.55, 2.8, { thin: true }), 'arena-bench': box(2, 0.75, 1.1, { low: true }), 'mews-sign': box(1.1, 0.12, 2.3, { thin: true }),
  'perch-block': { ...box(0.2, 0.2, 1), thin: true }, 'perch-bow': thing(0.45, 0.06, 0.6), 'perch-stump': { ...box(0.26, 0.26, 0.72), low: true }, roost: thing(0.1, 0.1, 1.5), 'nest-box': thing(0.2, 0.2, 0.4), 'red-grave': { ...box(0.56, 0.22, 1.8), thin: true },
  'scarecrow-pole': { ...box(0.08, 0.08, 2.1), thin: true }, crow: thing(0.1, 0.1, 0.3), 'halt-shelter': { hx: 2.92, hz: 1.45, h: 3.1, solid: 'walls', tall: 2.2, walls: [[0, -1.12, 2.6, 0.05], [-2.6, 0, 0.05, 1.15], [2.6, 0, 0.05, 1.15], [-1.95, 1.12, 0.65, 0.05], [1.95, 1.12, 0.65, 0.05]] }, 'halt-sign': { ...box(1.52, 0.1, 2.4), thin: true }, 'halt-lamp': { ...box(0.1, 0.1, 3), thin: true }, 'halt-bench': box(0.9, 0.28, 0.85, { low: true }), 'halt-signal': { ...box(0.18, 0.18, 6), thin: true }, 'milk-churns': box(0.45, 0.4, 0.75, { low: true }), 'luggage-trolley': box(0.85, 0.36, 0.9, { low: true }), 'crossing-gate': { ...box(2.1, 0.1, 1.3), thin: true }, 'telegraph-pole': { ...box(0.14, 0.14, 7), thin: true },
  track: thing(2, 5, 0.1), 'halt-platform': thing(3, 1.5, 0.95), 'halt-ramp': thing(1.5, 1.5, 0.95), 'tunnel-mouth': { hx: 4.5, hz: 1.5, h: 6.5, solid: 'tunnel' },
};

function layout() {
  const list = [], put = (ground, name, [x, z], f, o = {}) => { const l = Math.hypot(...f); list.push({ ground, name, x, z, fx: f[0] / l, fz: f[1] / l, ...SIZES[name], ...o }); return list.at(-1); }, r = rng(1298);
  { // --- the fayre: nothing in rows. The old path goes through the middle of it; to the north the stalls stand about the carousel, to the south round a hollow where the onions were judged, and the rest has sprawled over the field. Each thing looks at a spot, `to`
    const { at } = MIDWAY, F = (n, s, o, to, q) => { const [x, z] = at(s, o), [X, Z] = at(...to); return put('fayre', n, [x, z], [X - x, Z - z], q); }, ROUND = [21, 12.5], HOLLOW = [16, -12];
    F('fayre-arch', 1, 0, [0, 0]); F('fayre-arch', 67, 0, [68, 0]); F('ticket-booth', 4.6, 5.2, [3, 0]); F('carousel', ...ROUND, [17, 3]); F('helter-skelter', 39, -15.5, [35, -8]); F('marquee', 39.6, 14.6, [36, 6]); F('onion-giant', 34, 8.9, [32, 4]); F('show-wagon', 2.5, -14.5, [9, -11]); F('show-wagon', 32.5, -20, [36, -12]);
    F('stall-hoopla', 9.4, 7, ROUND); F('stall-onions', 9.6, 17.6, ROUND); F('stall-hoopla', 31.6, 19.4, [25, 15]); F('stall-teas', 26, 4.4, [25, -3]); F('stall-onions', 8, -7.6, HOLLOW); F('stall-teas', 10, -18.8, HOLLOW); F('stall-hoopla', 23.6, -15, HOLLOW); F('stall-onions', 32, -9.6, [34, -4]); F('stall-hoopla', 48.5, -10.4, [43, -6]); F('stall-teas', 52.2, 6.2, [50, 0]); F('stall-onions', 58.4, -5.8, [55, -1]);
    for (const [s, o, to] of [[8.8, 10.2, ROUND], [12, 20.4, ROUND], [5.8, -10.6, HOLLOW], [34.6, -10.8, [34, -4]], [45.6, -12.4, [43, -6]], [30.2, 4.7, [30, 0]], [55.4, 7.2, [54, 2]], [61, -7.4, [57, -2]], [20.6, -16.8, HOLLOW]]) F('onion-heap', s, o, to); F('contest-table', 15.6, -13.2, [14, -8]); F('contest-table', 18.8, -9.4, [15, -12]); F('contest-table', 56, 8.6, [54, 13]);
    F('fayre-bench', 17.4, 3.2, [19, 8]); F('fayre-bench', 24.4, -8.6, HOLLOW); F('fayre-bench', 43.4, 7.9, [45, 4]); F('fayre-bench', 53, -7.4, [51, -1]); for (const [s, o] of [[14.4, -15.6], [18, -14.6], [16.4, -8.9], [21, -11.9], [4.6, -9.4], [36.2, -10.9], [43, -13.6], [60.6, 5.6], [55.8, -9], [24.6, 22.6], [7, 13.4]]) F('straw-bale', s, o, [s + r.range(-1, 1), o + r.range(-1, 1)]);
    const posts = [[3.4, -3.6], [13, 2.9], [22, -4.6], [33, 4.9], [43, -3.8], [49.4, 4.4], [62, -3.2]].map(([s, o], i) => F('fayre-lamp', s, o, [s, 0], { lit: i % 3 !== 1 }));
    // flags from lamp to lamp across the path, each run made of as many lengths as it needs
    for (let i = 1; i < posts.length; i++) { const p = posts[i - 1], q = posts[i], dx = q.x - p.x, dz = q.z - p.z, n = Math.max(1, Math.round(Math.hypot(dx, dz) / 6)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; put('fayre', 'bunting', [p.x + dx * t, p.z + dz * t], [-dz, dx], { from: [p.x, p.z], to: [q.x, q.z], t, up: 3.3, stretch: Math.hypot(dx, dz) / n / 6 }); } }
  }
  { // --- the birds of prey centre: a line of old cages above the lake path, and the flying ground they looked over
    const { at, right, on, left } = BANK, M = (n, s, o, f = right, q) => put('mews', n, at(s, o), f, q);
    M('mews-sign', 9, 3.4); M('mews-hut', 22, 13.5); const cages = [M('aviary-row', 37, 12.8), M('aviary-row', 88, 12.4)], single = [M('aviary', 14, 12.5), M('aviary', 46.6, 11.4), M('aviary', 97.5, 9.8)]; M('arena-bench', 63.5, 4.6, left); M('arena-bench', 69.5, 4.6, left);
    M('perch-block', 16.6, 6, right, { owl: 'barn' }); M('perch-bow', 28, 6.6, right, { owl: 'tawny' }); M('perch-stump', 44, 5.4, right, { owl: 'eagle' }); M('perch-block', 57.5, 11, right, { owl: 'snowy' }); M('perch-stump', 66, 14.5, right, { owl: 'grey' }); M('perch-bow', 71.5, 11.5, right, { owl: 'tawny' }); M('perch-block', 77.5, 9, right, { owl: 'barn' }); M('perch-stump', 94, 4.4, right, { owl: 'eagle' }); M('perch-block', 101, 6.4, on, { owl: 'snowy' });
    // posts along the flying ground, where the birds of world/raptors.js come down
    M('perch-stump', 10.5, 8.6, right, { raptor: 'goshawk' }); M('perch-block', 36, 7.4, right, { raptor: 'peregrine' }); M('perch-block', 51, 8.2, right, { raptor: 'kestrel' }); M('perch-stump', 85, 6.2, right, { raptor: 'eagle' });
    // some never left their cages
    const roost = (c, u, owl) => list.push({ ground: 'mews', name: 'roost', x: c.x + c.fz * u - c.fx * 0.23, z: c.z - c.fx * u - c.fz * 0.23, fx: c.fx, fz: c.fz, ...SIZES.roost, owl }); roost(cages[0], -3, 'barn'); roost(cages[0], 3, 'grey'); roost(cages[1], 0, 'tawny'); roost(cages[1], 3, 'snowy'); roost(single[1], 0, 'eagle');
    M('nest-box', 57.5, 17, right); M('nest-box', 30.6, 9.8, on); M('nest-box', 81, 13, left);
    M('red-grave', 88, 17.4); // the grave of the Vile One, in the quiet behind the last of the cages; it looks at their backs (build/church.js draws it)
  }
  { // --- the plots: each has the pole it was put up on
    const face = (p, q) => [q[0] - p[0], q[1] - p[1]];
    for (const [g, p, q] of [['butts', [296, -137], [300, -147]], ['butts', [306, -132.5], [308, -145]], ['butts', [317, -138], [318, -148]], ['butts', [327, -143], [336, -152]], ['crofts', [370, -212], [360, -219]], ['crofts', [382, -214], [388, -228]], ['crofts', [381, -196], [372, -186]], ['crofts', [396, -197], [402, -186]]]) { const at = g === 'butts' ? BUTTS : CROFTS; put(g, 'scarecrow-pole', at.put(...p), at.turn(...face(p, q))); }
    // two that have been put up, or have got to, where the streets are emptiest
    for (const [p, q] of [[[132, 14], [122, 6]], [[-150, 38], [-142, 30]]]) put('butts', 'scarecrow-pole', p, face(p, q), { stray: true });
    for (const [g, x, z, up] of [['butts', 301, -129, 0], ['butts', 302.2, -130.1, 0], ['butts', 322, -145, 0], ['butts', 312, -139, 0], ['butts', 296, -137.02, 2.1], ['crofts', 376, -204, 0], ['crofts', 377, -202.6, 0], ['crofts', 390, -203, 0], ['crofts', 366, -204, 0], ['crofts', 381, -196.02, 2.1]]) put(g, 'crow', (g === 'butts' ? BUTTS : CROFTS).put(x, z), [r.range(-1, 1), r.range(-1, 1)], { lift: up });
  }
  { // --- the railway: a mouth at each end of the tunnel, and what stands beside the line. The station is in station.js
    const H = (n, X, z, f, q) => put('halt', n, LINE.put(X, z), LINE.turn(...f, z), { along: z, ...q }), [into, out] = LINE.tunnel;
    H('tunnel-mouth', 0, into - 2.5, [0, -1]); H('tunnel-mouth', 0, out + 2.5, [0, 1]); // a little out from the hill, whose slope begins behind them
    H('halt-signal', 3.3, 84, [0, -1]); H('crossing-gate', 3.4, LINE.crossing - 9, [1, 0]); H('crossing-gate', -3.4, LINE.crossing + 8, [-1, 0]); const roads = [79, 155, 235, 378, 494, 1225, 1509, 1537]; for (let z = 190; z < LINE.long; z += 43) if (!under(z, -8) && roads.every((q) => Math.abs(q - z) > 10)) H('telegraph-pole', 3.9, z, [0, 1]);
  }
  return list;
}
const ITEMS = layout().filter((i) => OPEN.has(i.ground) && !(SAVED && i.stray)); // no scarecrow waits in the streets of the saved town
export const grounded = (name) => ITEMS.filter((i) => i.name === name);

const LEVEL = { carousel: 6.2, 'mews-hut': 3.4, 'aviary-row': 4.8, aviary: 2.1, 'show-wagon': 2.6, marquee: 5.2, 'stall-onions': 1.9, 'stall-hoopla': 1.9, 'stall-teas': 1.9 };
/** Ground made level before anything else is worked out: { x, z, dx, dz, hx, hz, y0, y1, fade }, y rising along its x-axis. */
export function levelled(survey) {
  const pads = ITEMS.filter((i) => LEVEL[i.name]).map((i) => { const y = survey(i.x, i.z); return { x: i.x, z: i.z, dx: i.fz, dz: -i.fx, hx: Math.max(i.hx, LEVEL[i.name] - 0.6), hz: Math.max(i.hz, Math.min(i.hz + 0.8, LEVEL[i.name])), y0: y, y1: y, fade: 1.6 }; });
  if (OPEN.has('fayre')) { const y = survey(GREEN.x, GREEN.z); pads.push({ x: GREEN.x, z: GREEN.z, dx: GREEN.fz, dz: -GREEN.fx, hx: 8.4, hz: 10, y0: y, y1: y, fade: 5 }); }
  return pads;
}
/** And for the rails (line.js). */
export const bedded = (x, z, y) => (OPEN.has('halt') ? graded(x, z, y) : y);

/** Stand it all up: solids for the town, and each thing with its height. */
export function planGrounds(terrain, physics) {
  const p = LINE.platform, mid = (p.z0 + p.z1) / 2, top = railY(mid) - 0.38 + p.h, items = ITEMS.map((i) => ({ ...i })), crossings = [];
  const solid = (i, u, v, hx, hz, h, more = {}) => physics.addBox({ x: i.x + i.fz * u + i.fx * v, z: i.z - i.fx * u + i.fz * v, dx: i.fz, dz: -i.fx, hx, hz, y0: i.y - 1, y1: i.y + h, ...more });
  if (OPEN.has('halt')) {
    // everything here is in the railway's own metres, in lengths short enough to follow its curve
    const lay = (x, z, long, wide, o) => { const [X, Z] = LINE.put(x, z), [dx, dz] = LINE.turn(0, 1, z); return { x: X, z: Z, dx, dz, hx: long / 2 + 0.06, hz: wide / 2, ...o }; }, ground = (x, z) => terrain.height(...LINE.put(x, z));
    terrain.decked = (X, Z) => { const [x, z] = LINE.take(X, Z); return (x > p.x - p.deep / 2 - 0.2 && x < 0 && z > p.z0 - 3.3 && z < p.z1 + 3.3) || (Math.abs(x) < 2.2 && !under(z)); }; // no grass comes up through the boards
    const n = 10, l = (p.z1 - p.z0) / n, front = p.x + p.deep / 2, back = p.x - p.deep / 2, edge = (x, z, long, y1) => physics.addBox(lay(x, z, long, 0.1, { y0: top - 2, y1, seeThrough: y1 < top + 1.5 }));
    for (let i = 0; i < n; i++) { const z = p.z0 + l * (i + 0.5); physics.addFloor(lay(p.x, z, l, p.deep, { y0: top })); edge(front - 0.05, z, l, top - 0.02); edge(back + 0.05, z, l, top + 3); }
    for (const [z, a, b] of [[p.z0 - 1.6, ground(p.x, p.z0 - 3.2), top], [p.z1 + 1.6, top, ground(p.x, p.z1 + 3.2)]]) { physics.addFloor(lay(p.x, z, 3.24, p.deep, { y0: a, y1: b })); edge(front - 0.05, z, 3, top - 0.45); edge(back + 0.05, z, 3, top + 1); }
    for (const s of STATION.solids) physics.addBox(lay(s.x, s.z, s.long, s.wide, { y0: top - 1, y1: top + s.h, seeThrough: s.h < 1.5 }));
    // boards and stones between the rails, and where a road or a path goes over them
    for (let z = 0; z < LINE.long; z += 6) { if (under(z + 3, -3)) continue; physics.addFloor(lay(0, z + 3, 6, 2.9, { y0: railY(z) - 0.12, y1: railY(z + 6) - 0.12 })); }
    let open = null; for (let z = 0; z <= LINE.long; z += 0.5) { const [X, Z] = LINE.put(0, z), way = !under(z, -4) && z < LINE.long && (terrain.roadEdge(X, Z) < 0.3 || terrain.pathLines.distance(X, Z) < 0.2); if (way && !open) open = { z0: z }; if (!way && open) { open.z1 = z; crossings.push(open); open = null; } }
    for (const c of crossings) { const m = (c.z0 + c.z1) / 2; physics.addFloor(lay(0, m, c.z1 - c.z0, 3.6, { y0: railY(c.z0), y1: railY(c.z1) })); }
  }
  for (const i of items) {
    i.y = i.from ? i.up + terrain.height(...i.from) * (1 - i.t) + terrain.height(...i.to) * i.t : i.name === 'tunnel-mouth' ? railY(i.along) : terrain.height(i.x, i.z); const see = { seeThrough: !!(i.thin || i.low) };
    if (i.solid === 'box') { if (i.open) { solid(i, 0, -i.hz + 0.1, i.hx, 0.1, i.h); for (const s of [-1, 1]) solid(i, s * (i.hx - 0.08), 0, 0.08, i.hz, i.h); } else solid(i, 0, 0, i.hx, i.hz, i.h, see); }
    else if (i.solid === 'walls') for (const [u, v, hx, hz] of i.walls) solid(i, u, v, hx, hz, i.tall);
    else if (i.solid === 'posts') for (const [u, v] of i.posts) solid(i, u, v, i.post, i.post, i.h);
    else if (i.solid === 'round') for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a), long = i.hx * 0.981, half = i.hx * 0.4; physics.addBox({ x: i.x, z: i.z, dx: c, dz: s, hx: long, hz: half, y0: i.y - 1, y1: i.y + 0.62, seeThrough: true }); physics.addBox({ x: i.x, z: i.z, dx: -s, dz: c, hx: long, hz: half, y0: i.y - 1, y1: i.y + 0.62, seeThrough: true }); }
    else if (i.solid === 'tunnel') { solid(i, 0, -0.6, i.hx, i.hz - 0.6, i.h); for (const s of [-1, 1]) solid(i, s * 3.4, 0, 1.1, i.hz, i.h); }
  }
  return { items, crossings, platform: { ...p, y: top, mid }, of: (n) => items.filter((i) => i.name === n) };
}

