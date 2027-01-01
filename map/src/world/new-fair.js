import { MIDWAY } from './grounds.js';
import { cleared } from './bustle.js';
import { through } from './fair-finale.js';

/**
 * The Onion Fayre as it is today, for the end of the Train Journey while there is no film of it: you burst out of a ghost train
 * and stop at its station, draw back until you see what you have been riding, turn, and there is a great modern fair behind you;
 * past the castle it stands in; then up and away until the town lies in its own country with no glass round it. Broad daylight all the way.
 * Places are { s, o }, metres along the midway of the old fair and to its left. No drawing code in here.
 */
export const TIMES = { white: 1.1, dance: 0, rise: 14, high: 34, dusk: 900, first: 900, dark: 910, words: 56, press: 60 }; // seconds after the doors; the night that ends the other scenes never comes

/**
 * The ghost train, in its castle (build/castle.js): its front, the line that you come out on, where the car stops and when, and how big it is.
 * `from`: where you are, still in the dark, as the doors burst open. The films use the same numbers.
 */
export const STATION = { s: 84, o: 5, stop: 74.5, from: 89.5, still: 4.6, wide: 32, deep: 19, high: 12, arch: { w: 3.4, h: 3.7 } };
/**
 * The line it runs on, in metres from the middle of the castle's front at the ground: x into the castle, z to the right of whoever looks at it. Out of the
 * left arch, past the platform, round a bend, and in again by the right one; and in the dark behind, round another bend to where it began.
 */
export const LOOP = (() => { const z = STATION.o, out = 12, back = 12, straight = out + back, bend = Math.PI * z, long = 2 * (straight + bend); return { z, out, back, straight, bend, long, rail: 0.42 }; })();
/** `u` metres along the line from where it leaves the inner bend: { x, z, turn, lean }, `turn` the way it goes: 0 straight out of the castle, then on round to the left of whoever rides. */
export function rail(u) {
  const { z, out, back, straight: S, bend: B, long } = LOOP; u = ((u % long) + long) % long; if (u < S) return { x: back - u, z: -z, turn: 0, lean: 0 }; const arc = (k) => 0.05 * Math.sin(Math.PI * k);
  if (u < S + B) { const k = (u - S) / B, a = k * Math.PI; return { x: -out - z * Math.sin(a), z: -z * Math.cos(a), turn: a, lean: arc(k) }; }
  if (u < 2 * S + B) return { x: -out + (u - S - B), z, turn: Math.PI, lean: 0 }; const k = (u - 2 * S - B) / B, a = k * Math.PI; return { x: back + z * Math.sin(a), z: z * Math.cos(a), turn: Math.PI + a, lean: arc(k) };
}
/** The cars: how many, seconds at the platform, and seconds from one to the next. They all keep to the same timetable. */
export const CARS = { n: 4, stay: 6.4, every: 11 };
const STOP = LOOP.back + (STATION.s - STATION.stop), ROUND = CARS.n * CARS.every, EASE = 3.2;
/** How far beyond the platform a car is, `q` seconds after it came to a stand there: it pulls away and comes in gently. */
const gone = (q) => { const n = Math.floor(q / ROUND), t = Math.max(0, q - n * ROUND - CARS.stay), T = ROUND - CARS.stay, v = LOOP.long / (T - EASE), d = t < EASE ? (v * t * t) / (2 * EASE) : t < T - EASE ? v * (t - EASE / 2) : LOOP.long - (v * (T - t) ** 2) / (2 * EASE); return n * LOOP.long + d; };
/** Where the front of your car is, along the midway, until it stands. */
export const car = (t) => { const k = Math.min(1, Math.max(0, t / STATION.still)); return STATION.from + (STATION.stop - STATION.from) * (1 - (1 - k) ** 2.2); };
/** Where the front of the `i`th car is on the line: yours is 0, and comes in faster than any other will. `since`: seconds since it last came to a stand, or -1 while it is on its way. */
export function carAt(i, t) { const q = t - STATION.still + i * CARS.every; if (!i && t < STATION.still) return { u: LOOP.back + (STATION.s - car(t)), since: -1 }; const at = ((q % ROUND) + ROUND) % ROUND; return { u: STOP + gone(q), since: at < CARS.stay ? at : -1 }; }

/** The rides: a great wheel, chairs on a tower, a tower that drops you, the arch over the midway, and three that keep to the ground. */
export const RIDES = { wheel: { s: 54, o: 36, r: 18, hub: 20.5 }, flyer: { s: 22, o: -36, high: 34, r: 8.5 }, drop: { s: 88, o: 33, high: 38 }, arch: { s: 35, o: 0 }, waltzer: { s: 25, o: 31, r: 8 }, octopus: { s: 3, o: 31, r: 9.5 }, dodgems: { s: 53, o: -32, w: 19, d: 12 } };
/** Vans and gazebos: { s, o }; a van's third number turns it round. */
export const VANS = [[14, 14, 0], [27, 13.5, 0], [44, 14.5, 0], [57, 13, 0], [12, -12, 1], [42, -14, 1], [55, -14, 1], [66, -15, 1]];
export const GAZEBOS = [[-4, 12], [5, 17], [13, 20], [35, 21], [42, 21], [66, 20], [72, 22], [0, -12], [4, -20], [33, -23], [39, -31], [-10, -14], [-10, 20], [72, -19]];
/** Ground that must be free of trees: { s, o, r }. */
export const CLEAR = [{ s: 92, o: 0, r: 20 }, { s: 92, o: 12, r: 15 }, { s: 92, o: -12, r: 15 }, { s: 74, o: 16, r: 12 }, { s: 74, o: -16, r: 12 }, { s: 60, o: 18, r: 11 }, { s: 42, o: -26, r: 12 }, { s: 60, o: -26, r: 14 }, { s: 48, o: -36, r: 10 }, { s: 4, o: 14, r: 11 }, { s: 4, o: -16, r: 12 }, { s: 90, o: 33, r: 10 }, { s: 22, o: -36, r: 14 }, ...[-8, 8, 24, 40, 56, 72].flatMap((s) => [30, 44].map((o) => ({ s, o, r: 12 })))].map(({ s, o, r }) => { const [x, z] = MIDWAY.at(s, o); return { x, z, r }; }).concat(cleared('modern'));

/** How far the doors have been thrown open, 0 to 1: they swing back a little. */
export const doors = (t) => (t <= 0 ? 0 : 1 - Math.exp(-t * 9) * Math.cos(t * 7));

/** Seconds; metres along the midway, to its left and above the green; and what you look at, the same way. */
const WAY = [[5.6, STATION.stop + 1.1, STATION.o, 2, 50, 3.5, 2.6], [7.3, 73.2, 3, 2.9, 60, -12, 3], [9.1, 68, 1.8, 3.5, 78, -14, 6], [10.9, 60.5, 0.4, 4.1, 87, -3, 10], [13.6, 51, -1, 4.8, 86, 0, 11], [17.5, 42, 0, 7.5, 86, 2, 11], [21.5, 34, -2, 13, 58, 34, 13], [26, 17, -5, 13, 36, 30, 7], [31.5, 2, -8, 14, 40, 6, 5], [38, -28, -16, 24, 40, 6, 8], [47, -66, -14, 48, 46, 4, 2], [58, -112, 4, 82, 50, 4, -6], [76, -165, 34, 118, 56, 6, -14], [140, -205, 64, 140, 60, 6, -16]];

/** Where you are and which way you look at `t`: { x, y, z, yaw, pitch }. `y`: the height of the ground at the station. `calm`: without the jolts of the car. */
export function flight(t, y, calm = false) {
  let p, q; if (t < WAY[0][0]) { const s = car(t) + 1.1, k = calm ? 0 : Math.max(0, 1 - t / STATION.still); p = [s, STATION.o, 2 + 0.03 * k * Math.sin(t * 21)]; q = [s - 24, STATION.o - 0.7 * Math.min(1, t / WAY[0][0]), 2 + 0.6 * Math.min(1, t / WAY[0][0])]; } else { const w = through(WAY, t); p = w.slice(0, 3); q = w.slice(3); }
  const [x, z] = MIDWAY.at(p[0], p[1]), [u, v] = MIDWAY.at(q[0], q[1]), dx = u - x, dz = v - z; return { x, y: y + p[2], z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(q[2] - p[2], Math.hypot(dx, dz)) };
}
/** The rides that have come to the old fair too, out beyond its stalls, and their ground. */
export const GUESTS = ['flyer', 'octopus', 'dodgems'], ROOM = [[22, -36, 14], [3, 31, 13], [53, -32, 13]].map(([s, o, r]) => { const [x, z] = MIDWAY.at(s, o); return { x, z, r }; });
