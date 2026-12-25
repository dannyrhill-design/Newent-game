import { along } from './streets.js';

/**
 * The full ending: what is seen after the light, and when. The flowers wake in their five rooms, the sun comes back to
 * the scarecrows, the Onion Fayre and Church Street, then the whole town is there in its globe, and the glass breaks.
 * The music (fx/show-music.js) is written to the same times. No drawing code in here.
 */
export const TIMES = { flowers: 0, scarecrows: 15, fair: 29, street: 43, globe: 59, shatter: 70, words: 75.5, press: 79 }; // seconds after the light
const CUT = 0.45; // seconds of white on each side of a change of scene, less between the flowers
export const CRACKS = [65.4, 67.4, 69]; // when the glass begins to go

const clamp = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Every picture in turn. `place` is one of PLACES, or which flower, 0 to 4. */
export const SHOTS = [
  ...[0, 1, 2, 3, 4].map((n) => ({ kind: 'flower', place: n, from: n * 3, to: n * 3 + 3 })),
  { kind: 'field', place: 'butts', from: 15, to: 22 }, { kind: 'field', place: 'crofts', from: 22, to: 29 },
  { kind: 'fair', place: 'fayre', from: 29, to: 43 }, { kind: 'street', place: 'street', from: 43, to: 59 }, { kind: 'globe', from: 59, to: Infinity },
];
export const shotAt = (t) => SHOTS.find((s) => t < s.to);

/**
 * Where the sunshine first lands, and the way the camera goes: from `eye[0]` to `eye[1]`, looking from `aim[0]` to `aim[1]`.
 * Heights are metres over the ground there. The sun is in the south, so most of these look north, with the light behind them.
 */
const S = (s, off = 0) => { const p = along('church', s); return [p.x - p.dz * off, p.z + p.dx * off]; };
export const PLACES = {
  butts: { eye: [[274, 1.7, -127], [273.5, 2.1, -132]], aim: [[274, 1.9, -150], [274, 2.6, -150]], sun: [274, -146], reach: 95, burst: { from: 2.6, step: 0.45 } },
  crofts: { eye: [[200, 1.5, 15.5], [199, 1.9, 13]], aim: [[200, 1.6, -3], [201, 2.4, -3]], sun: [199, 4], reach: 95, burst: { from: 2.3, step: 0.45 } },
  fayre: { eye: [[118, 2, -316], [118, 6, -322]], aim: [[118, 2, -345], [118, 1.5, -346]], sun: [118, -340], reach: 110 },
  street: { eye: [[...S(22, 0.6)].toSpliced(1, 0, 2.1), [...S(40, 0)].toSpliced(1, 0, 4.4)], aim: [[...S(60, 0)].toSpliced(1, 0, 2.6), [...S(84, 0)].toSpliced(1, 0, 2.2)], sun: S(36), reach: 190 },
};

/** The camera, `k` of the way through a shot of a place: { x, y, z } and what it looks at, { tx, ty, tz }; y is over the ground. */
export function view(place, k) {
  const { eye: [a, b], aim: [c, d] } = PLACES[place], e = mix(k, smooth(0, 1, k), 0.6), [x, y, z] = a.map((v, i) => mix(v, b[i], e)), [tx, ty, tz] = c.map((v, i) => mix(v, d[i], e)); return { x, y, z, tx, ty, tz };
}

/** `s` seconds into the shot of a place: how far the night has turned to day, and how far the sunshine has spread, in metres. */
export function sunrise(place, s) {
  const { reach } = PLACES[place]; return { dawn: smooth(0.5, 3.2, s), far: s < 0.9 ? 0 : reach * clamp((s - 0.9) / 5.2) ** 1.7 + 3 };
}

/** Flowers: from dead to in full bloom, `s` seconds into each. */
export const life = (s) => smooth(0.35, 2.3, s);

/** How white the picture is: the light that ends the walk through the red room, then a blink at each change of scene, and a flash as the glass goes. */
export function white(t) {
  let w = 1 - smooth(0.05, 0.9, t);
  for (const s of SHOTS.slice(1)) { const soft = s.kind === 'flower' ? 0.24 : CUT, d = Math.abs(t - s.from); if (d < soft) w = Math.max(w, (s.kind === 'flower' ? 0.75 : 1) * (1 - smooth(0.06, soft, d))); }
  const g = t - TIMES.shatter; return Math.max(w, g >= 0 ? 0.8 * Math.exp(-g * 3.2) : 0);
}

/** The globe: how far the camera has pulled away, from close over the roofs, 0, to all of it, 1. */
export const pulled = (t) => smooth(TIMES.globe, TIMES.globe + 6.4, t);
/** How far the cracks have run, 0 to 1. */
export const cracked = (t) => CRACKS.reduce((k, at) => k + (1 / CRACKS.length) * (1 - Math.exp(-Math.max(0, t - at) * 7)), 0);
