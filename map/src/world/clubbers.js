import { rng } from './rng.js';

/**
 * Who is in the club in Chamber 22 tonight, and where: metres in the room as in regulars.js, `y` the floor they stand on
 * (or their seat stands on), `face` 0 towards the way out. Their names and moves are those of public/models/crowd/club.json
 * (people/README.md). `dances`: this one goes from dance to dance. No drawing code in here.
 */
const IN = Math.PI, E = Math.PI / 2, W = -E, UP = 3.6;
export const DANCES = ['groove', 'bounce', 'hands', 'slink', 'dance'];
const fan = (n) => `fan-${((n - 1) % 16) + 1}`;

const staff = [
  { who: 'singer', move: 'sing', x: 0.75, y: 0.9, z: -25.6, face: 0 }, { who: 'guitarist', move: 'play', x: -2.4, y: 0.9, z: -25.9, face: 0.25, solos: 'solo' }, { who: 'keytar', move: 'play', x: 3.7, y: 0.9, z: -26.1, face: -0.3, solos: 'solo' },
  { who: 'dj', move: 'decks', x: 11.4, y: 0.5, z: -26.7, face: 0, solos: 'hands' },
  { who: 'bartender', move: 'serve', x: 13.2, y: 0, z: -16.2, face: W, top: '#1c1c22' }, { who: 'bartender', move: 'shake', x: -13.2, y: 0, z: -18.8, face: E, top: '#5b1f8f' }, { who: 'bartender', move: 'chat', x: 6.4, y: UP, z: -1.35, face: IN, top: '#8a1538' },
];
/** On the way in, at the bars, in the booths and up on the balcony. A stool's middle is 0.36 from its bar's edge; anyone leaning has the bar on their left. */
const company = [
  ...[[11.68, -21.8, E], [11.68, -16.88, E], [-11.68, -14.42, W], [-11.68, -18.11, W]].map(([x, z, face]) => ({ move: 'perch', x, y: 0, z, face })),
  { move: 'lean', x: 11.72, y: 0, z: -14.95, face: 0 }, { move: 'lean', x: -11.72, y: 0, z: -20.0, face: IN },
  { move: 'chat', x: 8.6, y: 0, z: -13.2, face: 2.2 }, { move: 'chat', x: 9.35, y: 0, z: -13.9, face: -0.9 }, { move: 'chat', x: -8.5, y: 0, z: -11.2, face: 1 }, { move: 'drink', x: -7.55, y: 0, z: -10.5, face: -2.1 }, { move: 'chat', x: -8.4, y: 0, z: -9.95, face: 2.5 },
  ...[[-6.9, 0.3], [6.5, -0.2], [10.9, 0.3], [-3.6, 0.2], [3.2, 0]].map(([x, d]) => ({ move: 'sit', x: x + d, y: 0, z: -0.42, face: IN - d * 0.6 })),
  ...[[-6.4, 0.1], [-3.3, -0.1], [3.4, 0.15], [4.6, -0.3], [8.4, 0]].map(([x, d]) => ({ move: 'rail', x, y: UP, z: -8.5, face: IN + d })), { move: 'rail', x: 11.32, y: UP, z: -19.4, face: W }, { move: 'rail', x: -11.32, y: UP, z: -17.4, face: E },
  ...[[-5.4, 0.5], [5.4, -0.6], [5.4, 0.65], [12.6, 0]].map(([x, t]) => ({ move: 'sit', x: x + Math.sin(t) * 0.8, y: UP, z: -5.9 + Math.cos(t) * 0.8, face: t + IN })), { move: 'sit', x: 14.5, y: UP, z: -15.7, face: W },
];
/** The dance floor: apart from one another, with a way left through the middle. */
const dancers = (() => {
  const r = rng(1984), out = []; for (let k = 0; k < 900 && out.length < 30; k++) { const x = r.range(-5.2, 5.2), z = r.range(-22.1, -11.7); if (Math.abs(x) < 0.85 || out.some((q) => Math.hypot(q.x - x, q.z - z) < 1.38)) continue; out.push({ move: DANCES[out.length % 5], x, y: 0, z, face: IN + r.range(-0.8, 0.8) * (r.chance(0.3) ? 3 : 1), dances: true }); } return out;
})();
let n = 0; const HOLDING = [7, 8, 13, 15], named = (list, skip) => list.map((o) => { do n++; while (skip && HOLDING.includes(((n - 1) % 16) + 1)); return { who: fan(n), ...o }; });
const seated = named(company);
export const CLUBBERS = [...staff, ...seated, ...named(dancers, true)]; // nobody dances with a glass in their hand

/** Who can tell you something (clues.js): everybody who stays where they are and is not at work, by their number in CLUBBERS. The first eight of the regulars are women, the rest men; the second number is how fast the voice is played. */
export const TALKERS = Object.fromEntries(seated.map((o, i) => [staff.length + i, [Number(o.who.slice(4)) <= 8 ? 'w' : 'm', 0.92 + ((i * 7) % 11) * 0.02]]));

/** Which dance someone is on after so many beats: a new one every sixteen, not all at the same moment. */
export const danceAt = (i, beat) => { const turn = Math.floor((beat + (i % 4) * 4) / 16), k = Math.abs(Math.sin(i * 12.9898 + turn * 78.233) * 43758.5453) % 1; return k > 0.93 ? 'cheer' : k > 0.87 ? 'clap' : DANCES[Math.floor((k / 0.87) * 5)]; };
