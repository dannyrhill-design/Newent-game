/** Where everything stands in the banqueting hall, in metres: x across, z along, with 0, 0 in the middle of the floor and the throne at -z. No drawing code in here. */
export const HALL = { hx: 10, hz: 17, high: 14, balcony: 5.6, deep: 1.7 };
/** Tables along the walls, laid with food. `turn`: the long side runs along z. */
export const TABLES = [
  ...[-11.4, -6.2, -1, 4.2, 9.4].flatMap((z, i) => [-1, 1].map((s) => ({ x: s * 6.7, z: z + s * 0.7, hx: 0.55, hz: 1.35, kind: (i + (s > 0)) % 2 ? 'cake' : 'candles' }))),
  { x: -3.1, z: -13.2, hx: 1.35, hz: 0.55, kind: 'candles' }, { x: 3.1, z: -13.2, hx: 1.35, hz: 0.55, kind: 'cake' }, { x: -3.4, z: 13.7, hx: 1.35, hz: 0.55, kind: 'cake' }, { x: 3.4, z: 13.7, hx: 1.35, hz: 0.55, kind: 'candles' },
].map((t, id) => ({ id, high: 0.78, ...t }));
/** Things to get behind: banquet tables tipped on their sides, with their legs out behind (`legs`: how far), a swan, a piano, a tower of glasses. `a` turns it. */
export const THINGS = [
  { kind: 'fallen', x: -3.3, z: -5.2, a: 0.5, hx: 1.2, hz: 0.1, high: 1.5, legs: 0.62 }, { kind: 'fallen', x: 3.5, z: 5.4, a: 0.35, hx: 1.2, hz: 0.1, high: 1.5, legs: 0.62 }, { kind: 'fallen', x: -3.6, z: 6.9, a: -0.6, hx: 1.2, hz: 0.1, high: 1.5, legs: 0.62 }, { kind: 'fallen', x: 3.2, z: -7.2, a: -0.45, hx: 1.2, hz: 0.1, high: 1.5, legs: 0.62 },
  { kind: 'swan', x: 0, z: 9.6, a: 0, hx: 0.5, hz: 0.5, high: 2.1 }, { kind: 'piano', x: -3.7, z: -9.5, a: 0.2, hx: 0.95, hz: 0.75, high: 1.45 }, { kind: 'tower', x: 0, z: 0.4, a: 0, hx: 0.6, hz: 0.6, high: 2.3 },
  { kind: 'fallen', x: -0.6, z: 5, a: 1.5, hx: 1.2, hz: 0.1, high: 1.5, legs: 0.62 }, { kind: 'fallen', x: 0.7, z: -4.6, a: 1.7, hx: 1.2, hz: 0.1, high: 1.5, legs: 0.62 },
];
export const COLUMNS = [-13.6, -8.8, -3.6, 1.6, 6.8, 12].flatMap((z) => [-1, 1].map((s) => ({ x: s * 8.75, z, r: 0.3 })));
export const THRONE = { x: 0, z: -15.6, hx: 1.6, hz: 1.2, high: 3 };
/** Where each begins a round. */
export const STARTS = { you: [0, 14.9, 0], horse: [-8.2, -14.6, Math.PI], lips: [8.1, -14.6, Math.PI], event: [-8.2, 14.6, 0], blob: [4.6, -9.6, Math.PI] };

/** All that is solid, for world/physics.js. */
export function solids(physics) {
  const wall = (x, z, hx, hz, y1 = 30) => physics.addBox({ x, z, hx, hz, y0: -1, y1 }), { hx, hz } = HALL;
  wall(-hx - 1, 0, 1, hz + 2); wall(hx + 1, 0, 1, hz + 2); wall(0, -hz - 1, hx + 2, 1); wall(0, hz + 1, hx + 2, 1);
  for (const c of COLUMNS) wall(c.x, c.z, c.r, c.r, HALL.balcony); wall(THRONE.x, THRONE.z, THRONE.hx, THRONE.hz, THRONE.high);
  for (const t of TABLES) { physics.addBox({ x: t.x, z: t.z, hx: t.hx, hz: t.hz, y0: -1, y1: t.high }); if (t.kind === 'cake') physics.addBox({ x: t.x, z: t.z, hx: 0.3, hz: 0.3, y0: 0, y1: 1.75 }); }
  for (const o of THINGS) physics.addBox({ x: o.x, z: o.z, dx: Math.cos(o.a), dz: Math.sin(o.a), hx: o.hx, hz: o.hz, y0: -1, y1: o.high });
  for (const { x, z, a, hx, legs } of THINGS) if (legs) physics.addBox({ x: x + Math.sin(a) * legs * 0.55, z: z - Math.cos(a) * legs * 0.55, dx: Math.cos(a), dz: Math.sin(a), hx: hx - 0.12, hz: legs * 0.5, y0: -1, y1: 0.45 }); // you can't walk through the legs, but food flies over the lower ones
}
/** The flat earth under it, for the same. */
export const FLAT = { height: () => 0, bare: () => -1 };
