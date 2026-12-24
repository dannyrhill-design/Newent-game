/**
 * The last scene, second by second: you float up out of the light over the lake, turning slowly, in full daylight; then the
 * sun goes down, fireworks go up all over town, and the words appear. The music is written to these times (fx/finale-music.js).
 * No drawing code in here.
 */
export const TIMES = { white: 3.2, dusk: 33, dark: 45, first: 44, words: 62, press: 66 }; // the light clears; the sun starts down; it is night; the first firework; "You saved Newent"; when a press takes you back to the front page
export const TOP = 118; // metres up, in the end
const clamp = (v) => Math.min(1, Math.max(0, v)), TAU = Math.PI * 2; export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Where you are and which way you look at `t`: { x, y, z, yaw, pitch }. `from`: the middle of the lake, `town`: the middle of the town, `y`: the water. `calm`: half the turn, for people who would rather not be turned about. */
export function flight(t, { from, town, y }, calm = false) {
  const l = Math.hypot(from.x - town.x, from.z - town.z) || 1, ax = (from.x - town.x) / l, az = (from.z - town.z) / l, back = 100 * smooth(20, 76, t), home = Math.atan2(ax, az);
  const round = (calm ? 1.6 : 4.4) * (1 - smooth(-5, 27, t) / smooth(-5, 27, 27)) / (1 - smooth(-5, 27, 0)), west = (calm ? 0.25 : 0.75) * smooth(28, 36, t) * (1 - smooth(36, 44, t)), sway = 0.3 * smooth(48, 60, t) * Math.sin((t - 48) * 0.085); // round over the lake to the town, a look at the sunset, then the town again
  return { x: from.x + ax * back, z: from.z + az * back, y: y + 1.9 + (TOP - 1.9) * smooth(-2, 70, t) ** 1.15 - (TOP - 1.9) * smooth(-2, 70, 0) ** 1.15 + 0.25 * Math.sin(t * 0.5), yaw: home - round + west + sway, pitch: 0.07 - 0.40 * smooth(8, 30, t) + 0.27 * smooth(34, 47, t) };
}

/** How much day, sunset and night there is, 0 to 1. */
export const light = (t) => ({ day: 1 - smooth(TIMES.dusk, TIMES.dark - 1, t), glow: smooth(TIMES.dusk - 2, TIMES.dusk + 6, t) * (1 - smooth(TIMES.dark - 4, TIMES.dark + 5, t)), night: smooth(TIMES.dusk + 5, TIMES.dark + 1, t) });

export const KINDS = ['peony', 'willow', 'ring', 'palm', 'crackle', 'flower'], RISING = 1.7; // seconds from the ground to the burst
export const PAINTS = [[[1, 0.72, 0.28], [1, 0.45, 0.1]], [[1, 0.16, 0.3], [1, 0.6, 0.7]], [[0.25, 0.55, 1], [0.7, 0.85, 1]], [[0.25, 1, 0.45], [0.9, 1, 0.5]], [[0.8, 0.3, 1], [1, 0.6, 0.95]], [[1, 0.35, 0.75], [1, 0.85, 0.4]], [[1, 0.98, 0.9], [0.6, 0.8, 1]], [[0.1, 0.9, 0.95], [1, 0.9, 0.5]]];

/** Decides what goes up, where and when. `spots`: { x, z } over the town. The first bursts at TIMES.first exactly. */
export class Show {
  constructor(spots, { calm = false, random = Math.random } = {}) { Object.assign(this, { spots, calm, random }); this.next = TIMES.first; this.n = 0; this.out = []; }

  shell(at, eye, more = {}) {
    const r = this.random, far = this.spots.filter((s) => Math.hypot(s.x - eye.x, s.z - eye.z) > 95), s = far.length ? far[Math.floor(r() * far.length)] : { x: eye.x, z: eye.z + 180 }, kind = KINDS[Math.floor(r() * KINDS.length)], [a, b] = PAINTS[Math.floor(r() * PAINTS.length)];
    return { at, x: s.x + (r() - 0.5) * 30, z: s.z + (r() - 0.5) * 30, y: 105 + r() * 80, kind, a, b, big: 0.75 + r() * 0.5, seed: r(), ...more };
  }

  /** The shells to send up by `t`, each { at (when it bursts), x, y, z, kind, a, b, big, seed }. */
  update(t, eye) {
    const out = []; while (this.next - RISING <= t) {
      const at = this.next, n = this.n++, r = this.random; if (!n) out.push(this.shell(at, eye, { ...this.spots.reduce((m, s) => ({ x: m.x + s.x / this.spots.length, z: m.z + s.z / this.spots.length }), { x: 0, z: 0 }), y: 140, kind: 'willow', a: PAINTS[0][0], b: PAINTS[0][1], big: 1.45 })); else out.push(this.shell(at, eye));
      const volley = n && n % 11 === 0 && !this.calm; if (volley) for (let i = 1; i < 4; i++) out.push(this.shell(at + i * 0.16, eye, { big: 0.9 })); // several together now and then
      this.next = at + (n ? (this.calm ? 1.5 + r() * 1.3 : volley ? 1.6 : 0.3 + r() * 0.55) : 1.3);
    }
    return out;
  }
}
