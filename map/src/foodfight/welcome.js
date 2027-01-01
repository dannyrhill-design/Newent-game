import { HALL, STARTS, THRONE } from './hall.js';
import { STAR } from './dj.js';

/**
 * What is seen before the first round: round the hall, the crowd on the balcony, the four, the Forsaken, and the DJ as his name
 * is called; then down to where you stand. Cut as an anime's opening would be, in seconds. No drawing code in here.
 */
export const WELCOME = { round: 2.9, crowd: 4, each: 0.75, lord: 7, says: 5.9, dj: 8.35, music: 9.35, down: 11, end: 12.3 };
export const CAST = ['horse', 'lips', 'event', 'blob'];
const clamp = (v) => Math.min(1, Math.max(0, v)), soft = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), EYE = 1.6;
/** The picture at `t`: { at, to, fov, tilt, rush: the speed lines, 0 to 1, shot, who }. `tall(id)`: how tall they are. */
export function look(t, tall = () => 1.8) {
  const W = WELCOME, hit = (a) => Math.max(0, 1 - (t - a) / 0.45);
  if (t < W.round) { const k = soft(clamp(t / W.round)), a = -2.3 + 2.3 * k; return { shot: 'hall', at: [0, 5.1 + 0.6 * k, 6.5 - 1.5 * k], to: [Math.sin(a) * 10, 5.1 + 1.1 * Math.sin(k * 3), 6.5 - Math.cos(a) * 14], fov: 72, tilt: 0.05 * Math.sin(k * 3.1), rush: 0 }; }
  if (t < W.crowd) { const k = (t - W.round) / (W.crowd - W.round); return { shot: 'crowd', at: [-HALL.hx + 4.6, HALL.balcony + 1.5, 4 - 4.5 * k], to: [-HALL.hx + 0.9, HALL.balcony + 1.15, 1.2 - 4.5 * k], fov: 52, tilt: -0.1, rush: 0.5 * hit(W.round) }; }
  if (t < W.lord) { const n = Math.min(3, Math.floor((t - W.crowd) / W.each)), from = W.crowd + n * W.each, k = (t - from) / W.each, who = CAST[n], [x, z, yaw] = STARTS[who], h = tall(who), d = (1.15 + h * 0.85) * (1.12 - 0.12 * soft(clamp(k * 3))), a = yaw + [0.45, -0.45, 0.4, -0.35][n]; return { shot: 'four', who, at: [x - Math.sin(a) * d, h * 0.55, z - Math.cos(a) * d], to: [x, h * 0.74, z], fov: 50, tilt: [0.12, -0.12, 0.1, -0.08][n], rush: 0.35 + 0.65 * hit(from) }; }
  if (t < W.dj) { const k = (t - W.lord) / (W.dj - W.lord); return { shot: 'lord', at: [1.5 - 0.5 * k, 1.5, THRONE.z + 5.4 - 1.1 * k], to: [0, 2.35, THRONE.z], fov: 48, tilt: -0.05, rush: hit(W.lord) }; }
  if (t < W.down) { const k = soft(clamp((t - W.dj) / (W.down - W.dj))), near = soft(clamp((t - W.dj) / 0.3)); return { shot: 'dj', at: [-1.3 + 2 * k, STAR.y - 0.55 + 0.2 * k, STAR.z + 6.2 - 1.9 * near - 1.9 * k], to: [STAR.x, STAR.y - 0.25 + 0.15 * k, STAR.z], fov: 50, tilt: 0.1 - 0.16 * k, rush: 0.4 + 0.6 * hit(W.dj) }; }
  const k = soft(clamp((t - W.down) / (W.end - W.down))), [x, z] = STARTS.you; return { shot: 'down', at: mix([0, 6.4, -4], [x, EYE, z], k), to: mix([0, 3.4, -15], [x, EYE, z - 6], k), fov: 62, tilt: 0, rush: 0.9 * Math.sin(k * Math.PI) };
}
