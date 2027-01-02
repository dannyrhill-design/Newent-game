import { GREEN, MIDWAY } from './grounds.js';

/**
 * What goes on at the Onion Fayre in the endings besides its stalls and rides: where the band plays and the vegetables are judged, and the ways the
 * llamas go. All in metres along the midway and to its left. `old`: the fair with the maypole; `modern`: the one with the castle. No drawing code in here.
 */
/** A smooth line through points, one about every metre. */
export function winding(pts) { const at = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))], out = []; for (let i = 0; i < pts.length - 1; i++) { const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let j = 0; j < n; j++) { const u = j / n; out.push([0, 1].map((k) => 0.5 * (2 * a[k] + (b[k] - p[k]) * u + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * u * u + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * u ** 3))); } } out.push(pts.at(-1)); return out; }
/** `off` metres to the left of point `i` of such a line. */
export function beside(line, i, off) { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [line[i][0] - (off * (b[1] - a[1])) / l, line[i][1] + (off * (b[0] - a[0])) / l]; }
const MAIN = [[-9, 2], [1, 0], [8, -1.6], [15, -2], [24, -0.9], [33, 0.6], [41, 2], [48, 0.2], [57, 0.2], [66, 0]], NORTH = [[8, -1.6], [13.6, 5], [13, 12.4], [15.6, 18.6], [21.6, 20.6], [27.4, 17], [29.2, 11.4], [32, 4.6], [36, 1.4]];
/** Where people have trodden ways through the grass: no street of stalls, but one that winds along and others that leave it, go round what stands about and come back. */
export const LANES = {
  old: [MAIN, NORTH, [[10, -1.8], [12.4, -8], [10.9, -13.4], [14.6, -18], [21, -19.6], [27.6, -16.6], [34.4, -13.2], [41, -9.6], [46, -4.8], [50, 0]], [[46, 0.9], [46.8, 6], [49.4, 11], [56, 13.8], [64.5, 13], [72, 8.6]]].map(winding),
  modern: [MAIN, NORTH, [[10, -1.8], [12.4, -8], [10.9, -13.4], [14.6, -18], [21, -19.6], [27, -16.6], [28.2, -11.6], [28.6, -6.6], [35, -5.6], [42, -7], [46, -4.8], [50, 0]], [[46, 0.9], [46.8, 6], [49.4, 12], [51, 19], [46.5, 24.6]], [[60, 0], [63.4, -7], [61.6, -11], [56, -20], [53, -22.6]]].map(winding),
};
/** Metres from there to the middle of the nearest of them. */
export const offLane = (kind, s, o) => LANES[kind].reduce((m, l) => l.reduce((n, [a, b]) => Math.min(n, Math.hypot(a - s, b - o)), m), Infinity);
/** Along one of them from one point to another and back again, a little to the side, as a ring for llamas. */
const lane = (line, from, to, gap = 0.5) => { const ids = []; for (let i = from; i <= Math.min(to, line.length - 1); i += 2) ids.push(i); return [...ids.map((i) => beside(line, i, -gap)), ...ids.reverse().map((i) => beside(line, i, gap))]; };
export const SHOWS = {
  old: {
    band: { s: 79, o: -21, r: 3.9 }, tug: { s: 33, o: 31.5, r: 5.5 }, show: { s: 61.5, o: 8.2, r: 2.6 }, morris: { s: 80, o: 17.6, r: 3 }, juggler: { s: 78.5, o: -12.6, r: 1 }, eating: { s: 66, o: -8.8, r: 2.2 }, balloon: { s: -8, o: -22, r: 4 }, stilts: [{ s: 63, o: 0.4, r: 1.4 }, { s: 24, o: 25.6, r: 1.3 }],
    tents: [[71, 20.5, 0], [73, 27.5, 1], [41, -24.5, 2], [47.5, -28.5, 3], [45, 23.5, 4], [29, -27.5, 5], [17, 27.5, 0], [-5, 15.5, 2], [-5, -9.5, 4]], stalls: [['stall-hoopla', 71.6, 14.4, [73, 8]], ['stall-teas', 70.6, -13.4, [74, -7]], ['stall-onions', 46, -18.6, [41, -12]], ['stall-teas', -4.4, 7.6, [0, 1]]],
    llamas: [{ way: lane(winding(MAIN), 14, 68), n: 5 }, { way: [[78.6, -10.2], [73.6, -7.2], [71.5, 0], [73.5, 7.2], [78.6, 9.8], [75.6, 11.4], [70.4, 7.6], [69.4, 0], [70.3, -7.6], [75.4, -11.4]].map(([s, o]) => [s, o * 0.93]), n: 4 }], still: [[66.8, 5.4, 2.2], [84, -14.6, -1.2]],
  },
  modern: {
    band: { s: 47, o: -35, r: 3.9 }, tug: { s: 39, o: 29, r: 5.5 }, show: { s: 40.5, o: 13.5, r: 2.6 }, morris: { s: 67, o: -17, r: 3 }, juggler: { s: 21, o: 25.5, r: 1 }, eating: { s: 17.4, o: -11.6, r: 2.2 }, balloon: { s: -15, o: 25, r: 4 }, stilts: [{ s: 61.5, o: 4, r: 1.4 }, { s: 37.4, o: 6.8, r: 1.2 }, { s: 3.4, o: 8.6, r: 1 }],
    tents: [], stalls: [['stall-hoopla', 74, -11.4, [68, -8]], ['stall-onions', -11.5, 9, [-8, 3]], ['stall-teas', 3, 14, [9, 12.5]]],
    llamas: [{ way: lane(winding(MAIN), 14, 66), n: 5 }, { way: lane(winding(NORTH), 12, 36), n: 3 }, { way: lane(winding([[60, 0], [63.4, -7], [61.6, -11], [56, -20], [53, -22.6]]), 4, 26), n: 3 }], still: [[44, 9.9, 2.4], [70, -7.8, -0.9], [79, 14.8, 2.8]],
  },
};
/** What must be out of the way of people besides the shows, { s, o, r }: world/new-fair.js puts its rides in here. */
export const STANDS = { old: [], modern: [] };
/** Ground that must be free of trees: { x, z, r }. */
export const cleared = (kind) => { const { band, tug, show, morris, juggler, eating, balloon, tents, stalls, llamas, still } = SHOWS[kind]; return [...[band, tug, show, morris, juggler, eating, balloon].map((p) => [p.s, p.o, p.r + 2.5]), ...tents.map(([s, o]) => [s, o, 4.5]), ...stalls.map(([, s, o]) => [s, o, 4]), ...llamas.flatMap((l) => l.way.map(([s, o]) => [s, o, 3])), ...still.map(([s, o]) => [s, o, 3.5]), ...LANES[kind].flatMap((l) => l.filter((_, i) => i % 3 === 0).map(([s, o]) => [s, o, 3.5]))].map(([s, o, r]) => { const [x, z] = MIDWAY.at(s, o); return { x, z, r }; }); };
/** Whether anybody else may stand there: not in the llamas' way, nor in the middle of a show. */
export function open(kind, s, o) {
  const S = SHOWS[kind]; for (const p of [S.band, S.tug, S.show, S.morris, S.juggler, S.eating, S.balloon]) if (Math.hypot(s - p.s, o - p.o) < p.r + 0.5) return false; for (const p of STANDS[kind]) if (Math.hypot(s - p.s, o - p.o) < p.r) return false; for (const [a, b] of S.tents) if (Math.hypot(s - a, o - b) < 2.6) return false; for (const [, a, b] of S.stalls) if (Math.hypot(s - a, o - b) < 1.9) return false; for (const [a, b] of S.still) if (Math.hypot(s - a, o - b) < 1.9) return false; if (kind === 'old' && Math.hypot(s - GREEN.s, o) < 4.6) return false; if (kind === 'modern' && s > 65.6 && s < 82.6 && o > 5.6 && o < 11.8) return false; // the ghost train's platform
  for (const { way } of S.llamas) for (let i = 0; i < way.length; i++) { const [a, b] = way[i], [c, d] = way[(i + 1) % way.length], l = (c - a) ** 2 + (d - b) ** 2 || 1, k = Math.min(1, Math.max(0, ((s - a) * (c - a) + (o - b) * (d - b)) / l)); if (Math.hypot(s - a - k * (c - a), o - b - k * (d - b)) < 0.75) return false; } return true;
}
/** How far apart the llamas of one string walk, and how fast. */
export const TREAD = { gap: 3, pace: 0.85, stride: 1.25 };
