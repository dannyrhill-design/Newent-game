/**
 * The town inside its round globe. The survey is of the real Newent, which is long and thin; to stand in
 * a circle with no empty ground between, it is taken apart here and put back together. The middle of the
 * town stays exactly where it is, and everything is still measured from the Market House. The lake is
 * lifted out with its banks and turned to lie along the north of the town, close behind the forest, and
 * the streets that led nowhere but to more streets are left out. Paths are laid across the joins.
 */
const inPoly = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[i], [bx, bz] = pts[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const away = (pts, x, z) => { let best = Infinity; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[j], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };

/** The glass: a circle. */
export const CIRCLE = { x: 58, z: -142, r: 255 };

/** Picks a piece of ground up at `from` and sets it down at `to`, turned by `turn` (clockwise seen from above). */
export function piece(from, to, turn) {
  const c = Math.cos(turn), s = Math.sin(turn);
  return { put: (x, z) => { const a = x - from[0], b = z - from[1]; return [to[0] + a * c - b * s, to[1] + a * s + b * c]; }, take: (x, z) => { const a = x - to[0], b = z - to[1]; return [from[0] + a * c + b * s, from[1] - a * s + b * c]; }, turn: (dx, dz) => [dx * c - dz * s, dx * s + dz * c] };
}

/** The lake, from where it is mapped to where it lies in the game, and how much higher. */
export const LAKE = piece([200, -290], [75, -252], (24.6 * Math.PI) / 180);
const LIFT = 0.6;
/** What is lifted out with it: its water, its paths and its north bank, on the map. */
const BANKS = [[5, -222], [30, -198], [60, -207], [84, -218], [134, -242], [176, -257], [230, -251], [284, -247], [335, -255], [378, -276], [392, -300], [396, -345], [384, -376], [345, -378], [300, -372], [262, -360], [180, -352], [120, -325], [66, -300], [45, -285], [20, -250]];

/** The part of the town that stays. */
const TOWN = [[-260, 170], [-260, -190], [-172, -262], [-128, -243], [-70, -238], [-40, -232], [0, -214], [60, -203], [118, -196], [128, -168], [214, -160], [256, -156], [262, -112], [340, -112], [340, -52], [232, -40], [150, -34], [112, -22], [92, 60], [84, 170]];

/** Streets of the estates that are left out; only their first few metres would show. */
const GONE = /^(Foley Road|Onslow Road|Hills View)$/;

/** Small closes that would lie across the railway. */
const CLOSES = [[-52, 44], [58, 44], [58, 66], [48, 118], [-52, 118]];

/** Paths laid across the joins, in the game's own places. */
const JOINS = [
  // from the end of Cheapside to the door of the Kebab House
  [[60.8, -21.5], [62.3, -19.5], [64.6, -16.4]],
  // from the forest and the streets to the lake's south shore
  [[-40, -232], [-42, -243]], [[-3, -215], [-4, -228], [-2, -243]], [[23, -210], [22, -226], [27, -242]], [[47, -205], [58, -216], [70, -224]], [[127, -168], [134, -176], [139, -186]],
  [[-118, -240], [-104, -237]], [[-118, -240], [-132, -236], [-155, -234]],
  // round the east of the lake, by the scarecrow field, to the end of Church Street
  [[165, -170], [172, -158], [187, -146]], [[246, -185], [248, -172], [250, -153]],
  // the north side: from the lake up to the fayre, and through it
  [[70, -316], [74, -332], [82, -345], [160, -335], [172, -322], [168, -304], [163, -291]], [[129, -300], [148, -302], [168, -304]],
  // over the hill to the Crofts, and down to the railway
  [[232, -46], [222, -34], [206, -30], [172, -27], [150, -10], [128, 4], [100, 18], [66, 33]], [[150, -10], [150, 20], [128, 40], [108, 44], [82, 46]],
];

const cutTo = (pts, ok) => { const out = []; let run = null; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let k = 0; k < n; k++) { const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], q = [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n]; if (!ok((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) { run = null; continue; } if (!run) out.push((run = [k ? p : a])); else if (k) run.pop(); run.push(k === n - 1 ? b : q); } } return out.filter((r) => r.length > 1 && r.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0) > 4); };

export function arrange(survey) {
  const town = (x, z) => inPoly(TOWN, x, z) && !inPoly(BANKS, ...LAKE.take(x, z)), bank = (x, z) => inPoly(BANKS, x, z), put = ([x, z]) => LAKE.put(x, z);
  const lakes = survey.lakes.filter((l) => bank(...l.pts[0])).map((l) => ({ ...l, y: l.y + LIFT, pts: l.pts.map(put) }));
  return {
    ...survey, lakes, roads: survey.roads.filter((r) => !GONE.test(r.name || '')).flatMap((r) => cutTo(r.pts, (x, z) => town(x, z) && !inPoly(CLOSES, x, z)).map((pts) => ({ ...r, pts }))),
    paths: [...survey.paths.flatMap((p) => cutTo(p, town)), ...survey.paths.flatMap((p) => cutTo(p, bank).map((q) => q.map(put))), ...JOINS],
    streams: survey.streams.flatMap((p) => cutTo(p, town)), areas: survey.areas.map((a) => (/park/.test(a.cls) ? { ...a, pts: a.pts.map(put) } : a)), buildings: survey.buildings.filter((b) => town(b[0], b[1])),
  };
}

/** Ground heights: the lake's own where the lake is, easing into the town's round it. `at(x, z)` reads the survey. */
export function relief(at) { return (x, z) => { const [u, v] = LAKE.take(x, z), k = inPoly(BANKS, u, v) ? 1 : 1 - smooth(0, 34, away(BANKS, u, v)); return k > 0 ? at(x, z) * (1 - k) + (at(u, v) + LIFT) * k : at(x, z); }; }
