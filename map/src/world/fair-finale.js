import { GREEN, MIDWAY } from './grounds.js';

/**
 * The last scene when the finds were collected, second by second: the big top is gone and you stand on the green where it was,
 * in full sunshine, with a maypole going round in front of you and the whole fair behind it. You drift past the dancers, over the arch
 * and down the midway above everybody's heads; then up, and round, always with the fair in the middle, until the sun goes
 * down and the fireworks begin. The music keeps to these times (fx/show-music.js). No drawing code in here.
 */
export const TIMES = { white: 3.2, dance: 0, rise: 22, dusk: 48, first: 58, dark: 59, words: 76, press: 80 }; // as in world/finale.js; `rise`: when you leave the fair for the sky
export const HEART = 38; // metres along the midway to the middle of it all

const [, , SPOT] = [0, 0, (() => { const [ax, az] = MIDWAY.at(0, 0), [dx, dz] = MIDWAY.on; return (GREEN.x - ax) * dx + (GREEN.z - az) * dz; })()]; // the green, in metres along the midway
/** On the ground: seconds; then metres along the midway, to its left and above the green; then what you look at, the same way. */
const WALK = [[0, SPOT + 9.2, 0, 1.75, SPOT - 6, 0, 2.6], [4.5, SPOT + 8.6, 0.6, 1.8, SPOT - 6, 0.2, 2.6], [10, SPOT + 3.8, 7.4, 2.9, SPOT - 14, -2, 1.9], [16, SPOT - 11, 5.2, 6.4, 40, -2, 0.8], [22, 57, 1.6, 8.2, 30, -3, 0]];
/** In the air: seconds; then metres from the heart of the fair, the way round from the line of the midway, and metres up. */
const FLY = [[22, 19, 0.085, 8.2], [30, 26, 0.36, 14], [40, 44, 0.78, 30], [50, 64, 1.12, 50], [62, 84, 1.38, 72], [76, 98, 1.55, 90], [96, 106, 1.72, 104], [140, 110, 1.95, 110]];

/** A smooth way through a table of numbers by its first column, never overshooting between two of them. */
export function through(table, t) {
  const n = table.length; if (t <= table[0][0]) return table[0].slice(1); if (t >= table[n - 1][0]) return table[n - 1].slice(1);
  let i = 1; while (table[i][0] < t) i++; const slope = (k, c) => { if (!k || k === n - 1) return 0; const [a, b, d] = [table[k - 1], table[k], table[k + 1]], l = (b[c] - a[c]) / (b[0] - a[0]), r = (d[c] - b[c]) / (d[0] - b[0]); return l * r <= 0 ? 0 : (2 * l * r) / (l + r); };
  const a = table[i - 1], b = table[i], h = b[0] - a[0], u = (t - a[0]) / h; return a.slice(1).map((_, k) => { const c = k + 1, m = slope(i - 1, c) * h, q = slope(i, c) * h, d = b[c] - a[c]; return a[c] + u * (m + u * (3 * d - 2 * m - q + u * (m + q - 2 * d))); });
}

const JOIN = 5, ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Where you are and which way you look at `t`: { x, y, z, yaw, pitch }. `y`: the height of the green. `calm`: a straighter way, for people who would rather not be turned about. */
export function flight(t, y, calm = false) {
  const walk = () => { const [s, o, h, a, b, c] = through(WALK, t); return { p: [s, o, h], q: [a, b, c] }; };
  const fly = () => { const [r, turn, h] = through(FLY, t), a = turn * (calm ? 0.45 : 1); return { p: [HEART + r * Math.cos(a), r * Math.sin(a), h], q: [HEART - 8 * (1 - ease(22, 40, t)), -3 * (1 - ease(22, 40, t)), 0] }; };
  const k = ease(TIMES.rise - JOIN, TIMES.rise + JOIN, t), A = k < 1 ? walk() : null, B = k > 0 ? fly() : null, mix = (u, v) => u.map((e, i) => e + (v[i] - e) * k), { p, q } = !B ? A : !A ? B : { p: mix(A.p, B.p), q: mix(A.q, B.q) };
  const [x, z] = MIDWAY.at(p[0], p[1]), [X, Z] = MIDWAY.at(q[0], q[1]), dx = X - x, dz = Z - z; return { x, z, y: y + p[2] + 0.04 * Math.sin(t * 0.6), yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(q[2] - p[2], Math.hypot(dx, dz)) + 0.13 * ease(40, 62, t) };
}
