import { GREEN, MIDWAY } from './grounds.js';

/**
 * What goes on at the Onion Fayre in the endings besides its stalls and rides: where the band plays and the vegetables are judged, and the ways the
 * llamas go. All in metres along the midway and to its left. `old`: the fair with the maypole; `modern`: the one with the castle. No drawing code in here.
 */
/** A way there and back, a little apart, as a ring. */
const lane = (s0, s1, o, gap = 0.5) => { const n = Math.round((s1 - s0) / 4), go = (k, e) => [s0 + ((s1 - s0) * k) / n, o + e * gap + 0.25 * Math.sin(k * 1.9)]; return [...Array.from({ length: n + 1 }, (_, k) => go(k, -1)), [s1 + 1.1, o], ...Array.from({ length: n + 1 }, (_, k) => go(n - k, 1)), [s0 - 1.1, o]]; };
export const SHOWS = {
  old: {
    band: { s: 71.5, o: -17.5, r: 3.9 }, tug: { s: 70, o: 17, r: 5.5 }, show: { s: 61, o: 11.5, r: 2.6 }, morris: { s: 80, o: 16.4, r: 3 }, juggler: { s: 77.5, o: -12.2, r: 1 }, eating: { s: 64.5, o: -8.4, r: 2.2 }, balloon: { s: 0, o: -24, r: 4 }, stilts: [{ s: 63, o: 0.4, r: 1.4 }, { s: 74.5, o: 12, r: 1.3 }],
    tents: [[66, 21, 0], [76, 21.5, 1], [63, -20, 2], [79, -19, 3], [52, 25, 4], [20, -22, 5], [14, 21, 0], [3, 15, 2], [-3, -9, 4]], stalls: [['stall-hoopla', 74.5, 9.8, 1], ['stall-teas', 72.5, -10.6, -1], ['stall-onions', 62, 6.4, 1], ['stall-hoopla', 32, -6, -1], ['stall-teas', 2.5, 7.8, 1], ['stall-onions', 20, -5.4, -1]],
    llamas: [{ way: lane(5, 62, 0), n: 5 }, { way: [[78.6, -10.2], [73.6, -7.2], [71.5, 0], [73.5, 7.2], [78.6, 9.8], [75.6, 11.4], [70.4, 7.6], [69.4, 0], [70.3, -7.6], [75.4, -11.4]].map(([s, o]) => [s, o * 0.93]), n: 4 }], still: [[69, 11.4, 2.2], [77, -14.6, -1.2]],
  },
  modern: {
    band: { s: 68.5, o: -27.5, r: 3.9 }, tug: { s: 57, o: 24.3, r: 5.5 }, show: { s: 9, o: 14.5, r: 2.6 }, morris: { s: 34, o: -18, r: 3 }, juggler: { s: 61, o: 8.4, r: 1 }, eating: { s: 20, o: -11.8, r: 2.2 }, balloon: { s: -9, o: -32, r: 4 }, stilts: [{ s: 59.5, o: -7, r: 1.4 }, { s: 31, o: 9.6, r: 1.3 }, { s: 63.5, o: 6.6, r: 1 }],
    tents: [], stalls: [['stall-hoopla', 62.5, 5.8, 1], ['stall-teas', 33, -6, -1], ['stall-onions', 20, -5.4, -1], ['stall-hoopla', 2.5, 7.8, 1], ['stall-onions', -6, 6, 1], ['stall-teas', -5, -7, -1]],
    llamas: [{ way: lane(5, 61, 0), n: 5 }, { way: lane(30, 63, 17.4), n: 3 }, { way: lane(40, 78, -19.3), n: 4 }], still: [[65.5, 12.4, 2.4], [64.5, -10.6, -0.9], [75, 13.6, 2.8]],
  },
};
/** Ground that must be free of trees: { x, z, r }. */
export const cleared = (kind) => { const { band, tug, show, morris, juggler, eating, balloon, tents, stalls, llamas, still } = SHOWS[kind]; return [...[band, tug, show, morris, juggler, eating, balloon].map((p) => [p.s, p.o, p.r + 2.5]), ...tents.map(([s, o]) => [s, o, 4.5]), ...stalls.map(([, s, o]) => [s, o, 4]), ...llamas.flatMap((l) => l.way.map(([s, o]) => [s, o, 3])), ...still.map(([s, o]) => [s, o, 3.5])].map(([s, o, r]) => { const [x, z] = MIDWAY.at(s, o); return { x, z, r }; }); };
/** Whether anybody else may stand there: not in the llamas' way, nor in the middle of a show. */
export function open(kind, s, o) {
  const S = SHOWS[kind]; for (const p of [S.band, S.tug, S.show, S.morris, S.juggler, S.eating, S.balloon]) if (Math.hypot(s - p.s, o - p.o) < p.r + 0.5) return false; for (const [a, b] of S.tents) if (Math.hypot(s - a, o - b) < 2.6) return false; for (const [a, b] of S.still) if (Math.hypot(s - a, o - b) < 1.9) return false; if (kind === 'old' && Math.hypot(s - GREEN.s, o) < 4.6) return false; if (kind === 'modern' && s > 65.6 && s < 82.6 && o > 5.6 && o < 11.8) return false; // the ghost train's platform
  for (const { way } of S.llamas) for (let i = 0; i < way.length; i++) { const [a, b] = way[i], [c, d] = way[(i + 1) % way.length], l = (c - a) ** 2 + (d - b) ** 2 || 1, k = Math.min(1, Math.max(0, ((s - a) * (c - a) + (o - b) * (d - b)) / l)); if (Math.hypot(s - a - k * (c - a), o - b - k * (d - b)) < 0.75) return false; } return true;
}
/** How far apart the llamas of one string walk, and how fast. */
export const TREAD = { gap: 3, pace: 0.85, stride: 1.25 };
