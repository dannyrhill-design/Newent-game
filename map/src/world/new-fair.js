import { MIDWAY } from './grounds.js';
import { through } from './fair-finale.js';

/**
 * The Onion Fayre as it is today, for the end of the Train Journey while there is no film of it: you burst out of a ghost train
 * and stop at its station, draw back until you see what you have been riding, turn, and there is a great modern fair behind you;
 * then up and away until the town lies in its own country with no glass round it. Broad daylight all the way.
 * Places are { s, o }, metres along the midway of the old fair and to its left. No drawing code in here.
 */
export const TIMES = { white: 1.1, dance: 0, rise: 14, high: 34, dusk: 900, first: 900, dark: 901, words: 56, press: 60 }; // seconds after the doors; the night that ends the other scenes never comes

/** The ghost train: its front, the line that you come out on, where the car stops and when, and how big the building is. */
export const STATION = { s: 84, o: 2.2, stop: 74.5, from: 89.5, still: 4.6, wide: 19, deep: 9, high: 8.5 };
/** The rides: a great wheel, chairs on a tower, a tower that drops you, and the arch over the midway. */
export const RIDES = { wheel: { s: 54, o: 36, r: 18, hub: 20.5 }, flyer: { s: 22, o: -36, high: 34, r: 8.5 }, drop: { s: 88, o: 27, high: 38 }, arch: { s: 35, o: 0 } };
/** The line of the roller coaster: s, o, metres up, and which way is up for whoever sits in it, as along, across and up. */
const LOOP = (s, o, r, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [s + r * Math.sin(a) + i * 0.25, o + i * 0.45, 3 + r * (1 - Math.cos(a)), -Math.sin(a), 0, Math.cos(a)]; });
export const COASTER = [[-8, 28, 3, 0, 0, 1], [-14, 36, 6, 0, 0, 1], [-10, 46, 14, 0, 0, 1], [0, 52, 24, 0, 0, 1], [11, 55, 27, 0, 0, 1], [20, 56, 17, 0, 0, 1], [27, 56.5, 6, 0, 0, 1], ...LOOP(36, 57, 7.5), [52, 62, 6, 0, 0, 1], [64, 62, 15, 0, 0, 1], [78, 58, 17, 0, -0.3, 1], [88, 48, 11, -0.3, -0.5, 1], [82, 40, 5, 0, -0.4, 1], [70, 44, 8, 0, 0, 1], [56, 46, 12, 0, 0, 1], [40, 45, 6, 0, 0, 1], [26, 42, 11, 0, 0, 1], [12, 36, 5, 0, 0, 1], [2, 29, 3, 0, 0, 1]];
/** Ground that must be free of trees: { s, o, r }. */
export const CLEAR = [{ s: 88, o: 0, r: 15 }, { s: 74, o: 16, r: 12 }, { s: 60, o: 18, r: 11 }, { s: 42, o: -26, r: 10 }, { s: 62, o: -24, r: 10 }, { s: 4, o: 14, r: 11 }, { s: 4, o: -16, r: 10 }, { s: 88, o: 27, r: 9 }, { s: 22, o: -36, r: 14 }, ...[-8, 8, 24, 40, 56, 72, 88].flatMap((s) => [30, 44, 58].map((o) => ({ s, o, r: 12 })))].map(({ s, o, r }) => { const [x, z] = MIDWAY.at(s, o); return { x, z, r }; });

/** Where the front of your car is, along the midway. */
export const car = (t) => { const k = Math.min(1, Math.max(0, t / STATION.still)); return STATION.from + (STATION.stop - STATION.from) * (1 - (1 - k) ** 2.2); };
/** How far the doors have been thrown open, 0 to 1: they swing back a little. */
export const doors = (t) => (t <= 0 ? 0 : 1 - Math.exp(-t * 9) * Math.cos(t * 7));

/** Seconds; metres along the midway, to its left and above the green; and what you look at, the same way. */
const WAY = [[5.6, STATION.stop + 1.1, STATION.o, 2, 50, 1.5, 2.6], [7.6, 73.6, 0.6, 2.9, 70, -7, 3], [9.8, 68, -1.4, 3.6, 80, -3, 4], [13, 59, -1, 5.4, 85, 0.5, 5], [16.5, 50, 0, 8, 80, 10, 8], [20, 40, -1, 10, 62, 30, 13], [25, 22, -3, 11.5, 40, 26, 10], [31, 0, -9, 14, 34, 12, 8], [38, -28, -16, 24, 40, 8, 8], [47, -66, -14, 48, 46, 6, 2], [58, -112, 4, 82, 50, 4, -6], [76, -165, 34, 118, 56, 6, -14], [140, -205, 64, 140, 60, 6, -16]];

/** Where you are and which way you look at `t`: { x, y, z, yaw, pitch }. `y`: the height of the ground at the station. `calm`: without the jolts of the car. */
export function flight(t, y, calm = false) {
  let p, q; if (t < WAY[0][0]) { const s = car(t) + 1.1, k = calm ? 0 : Math.max(0, 1 - t / STATION.still); p = [s, STATION.o, 2 + 0.03 * k * Math.sin(t * 21)]; q = [s - 24, STATION.o - 0.7 * Math.min(1, t / WAY[0][0]), 2 + 0.6 * Math.min(1, t / WAY[0][0])]; } else { const w = through(WAY, t); p = w.slice(0, 3); q = w.slice(3); }
  const [x, z] = MIDWAY.at(p[0], p[1]), [u, v] = MIDWAY.at(q[0], q[1]), dx = u - x, dz = v - z; return { x, y: y + p[2], z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(q[2] - p[2], Math.hypot(dx, dz)) };
}
