import { GREEN, MIDWAY } from './grounds.js';
import { along, beside } from './streets.js';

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
 * Heights are metres over the ground there. `high`: where the sun is, if it has to be higher than usual to shine into a street; `fill`: how much more light there is in the shade. The sun is in the south, so most of these look north, with the light behind them.
 */
const S = (s, off = 0) => { const p = along('church', s); return [p.x - p.dz * off, p.z + p.dx * off]; };
const F = (s, y, off) => { const [x, z] = MIDWAY.at(s, off); return [x, y, z]; };
// The street begins past the car left at the kerb outside the sports shop, whose roof would fill the picture on a phone.
export const PLACES = {
  butts: { fov: 46, eye: [[279.6, 1.5, -129.6], [278.6, 1.9, -131.6]], aim: [[281, 1.7, -143], [280, 3, -143]], tall: { eye: [[286.2, 1.5, -130.2], [285.4, 1.9, -131.6]], aim: [[279.2, 2.1, -142.3], [278.6, 4.2, -142.6]] }, sun: [274, -146], reach: 95, burst: { from: 2.6, step: 0.45 } },
  crofts: { fov: 46, eye: [[200.6, 1.4, 12.6], [199.6, 1.8, 11.4]], aim: [[199.4, 1.6, 0], [200.4, 2.9, 0]], tall: { eye: [[201.6, 1.4, 11.5], [201, 1.8, 10.6]], aim: [[193.6, 2, -0.8], [193.4, 4.2, -0.8]] }, sun: [199, 4], reach: 95, burst: { from: 2.3, step: 0.45 } },
  fayre: { eye: [F(GREEN.s + 15, 1.9, 1.5), F(GREEN.s + 8, 4.6, 4)], aim: [F(GREEN.s - 12, 2.2, 0), F(GREEN.s - 14, 1.4, 0)], sun: [GREEN.x, GREEN.z], reach: 110 },
  street: { eye: [[...S(29.6, 0)].toSpliced(1, 0, 2.1), [...S(44, 0)].toSpliced(1, 0, 4.4)], aim: [[...S(60, 0)].toSpliced(1, 0, 2.6), [...S(84, 0)].toSpliced(1, 0, 2.2)], sun: S(36), reach: 190, high: [-0.3, 0.72, 0.62], fill: 1.25 },
};

/** The camera, `k` of the way through a shot of a place: { x, y, z } and what it looks at, { tx, ty, tz }; y is over the ground. `tall`: on a phone held upright, which has room for less to the sides, so the scarecrows are seen one behind another. */
export function view(place, k, tall = false) {
  const { eye: [a, b], aim: [c, d] } = (tall && PLACES[place].tall) || PLACES[place], e = mix(k, smooth(0, 1, k), 0.6), [x, y, z] = a.map((v, i) => mix(v, b[i], e)), [tx, ty, tz] = c.map((v, i) => mix(v, d[i], e)); return { x, y, z, tx, ty, tz };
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

/**
 * The people who fill the two places: { at, move, from, path, then }, children where they skip. `at`: seconds into the shot when they set off; `from` and
 * `path`: points in the town. In Church Street they come out of the houses, starting behind the fronts; at the fair they run in from
 * behind you. `low`: fewer of them, for phones.
 */
export function comers(place, low = false) {
  const out = [], hash = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  if (place === 'fayre') { for (let i = 0, n = low ? 14 : 34; i < n; i++) { const o = (i % 2 ? 1 : -1) * (1.4 + 5.5 * hash(i)), s = GREEN.s + 17 + 9 * hash(i + 50), end = GREEN.s + 4.5 - 4 * hash(i + 90), out_ = Math.sign(o) * (4 + 5 * hash(i + 70)); out.push({ at: 3 + 4.6 * (i / n), move: i % 4 === 1 ? 'skip' : i % 4 ? 'run' : 'walk', from: MIDWAY.at(s, o), path: [MIDWAY.at((s + end) / 2, (o + out_) / 2), MIDWAY.at(end, out_)], then: ['dance', 'cheer', 'clap', 'dance', 'wave'][i % 5] }); } return out; }
  for (let i = 0, n = low ? 46 : 112; i < n; i++) {
    const side = i % 2 ? 1 : -1, s = 25 + 58 * ((i + 0.6 * hash(i)) / n), far = 1.2 + 2.9 * hash(i + 20), way = hash(i + 40) > 0.45 ? 1 : -1, go = 5 + 16 * hash(i + 60), stay = i % 3 === 0;
    out.push({ at: 2.9 + 0.045 * (s - 26) + 2.6 * hash(i + 10), move: i % 6 === 4 ? 'skip' : 'walk', from: beside('church', s, side, 7.6), path: [beside('church', s, side, 5), beside('church', s, side, far), ...(stay ? [] : [beside('church', s + way * go * 0.5, side, far * 0.8), beside('church', s + way * go, side, far)])], then: ['chat', 'cheer', 'dance', 'wave', 'clap'][i % 5] });
  }
  return out;
}
