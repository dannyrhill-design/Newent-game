import { STAR } from './dj.js';
import { STARTS, THRONE } from './hall.js';

/**
 * Nobody has won after five rounds, and the Forsaken has had enough. In the middle of the pose he stops the music, calls sudden
 * death, and tells DJ T-Rex what to do, who does it: one red button, and Danny's record for the last round starts as he presses it.
 * Seconds from the end of the fifth round. No drawing code in here.
 */
/** Danny's record, public/foodfight/final.mp3: the drop, and a beat (141.1 a minute). The round begins on the drop, ten seconds of countdown before it. `up`: it was made much quieter than the other, and this is when it should be loudest. */
export const FINAL = { drop: 15.385, beat: 60 / 141.1, again: 15.385, up: 5 };
export const COUNT = 10;
const PRESS = 14.4;
export const DOOM = { taunt: 2.3, enough: 5, desk: 12.5, press: PRESS, back: PRESS + 0.45, down: PRESS + 3.3, end: PRESS + FINAL.drop - COUNT };
/** What he says, and when. `at` is in step with the recordings: 1.82, 2.26, 2.50 and 2.94 s, each with the hall's echo at its end. */
export const LINES = [{ at: DOOM.enough, id: 'forsaken-enough', big: 'ENOUGH!!!' }, { at: 6.55, id: 'forsaken-bored', big: 'I’M BORED!!!' }, { at: 8.3, id: 'forsaken-sudden', big: 'SUDDEN DEATH!!!' }, { at: 10.25, id: 'forsaken-trex', small: 'T-Rex, you know what to do.' }];
/** A flash of everything at once comes on every other beat, and never more often than this many a second; each lamp takes its own turn between. */
export const FLASH = 1 / (2 * FINAL.beat);

const clamp = (v) => Math.min(1, Math.max(0, v)), soft = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), EYE = 1.6;
/** The picture at `t`, as welcome.js has it: { shot, at, to, fov, tilt, rush }. `button`: where that is, [x, y, z]. */
export function scene(t, button) {
  const D = DOOM, hit = (a) => Math.max(0, 1 - (t - a) / 0.4);
  if (t < D.desk) { const n = LINES.findLastIndex((l) => t >= l.at), from = LINES[Math.max(0, n)].at, k = clamp((t - from) / 2), [x, y, z, up, fov, tilt] = [[0.9, 1.5, 6.6, 2.5, 46, -0.07], [-1.5, 1.8, 4.9, 2.55, 44, 0.09], [0.25, 1.2, 3.9, 2.75, 50, -0.04], [1.9, 1.7, 4.8, 2.9, 50, 0.05]][Math.max(0, n)]; return { shot: `lord-${n}`, at: [x, y, THRONE.z + z - 0.45 * k], to: [0, up, THRONE.z], fov, tilt, rush: n < 3 ? hit(from) : 0.5 * hit(from) }; }
  if (t < D.back) { const k = soft(clamp((t - D.desk) / (D.press - D.desk))); return { shot: 'desk', at: mix([button[0] - 0.62, button[1] + 0.8, button[2] + 0.7], [button[0] - 0.36, button[1] + 0.5, button[2] + 0.48], k), to: [button[0], button[1] + 0.06, button[2] - 0.05], fov: 46, tilt: 0.06 * (1 - k), rush: 0.25 * hit(D.press) }; }
  if (t < D.down) { const k = soft(clamp((t - D.back) / (D.down - D.back))); return { shot: 'dj', at: [0.9 - 1.5 * k, STAR.y + 0.2 + 0.3 * k, STAR.z + 3.4 + 2.2 * k], to: [STAR.x, STAR.y - 0.42, STAR.z], fov: 52, tilt: 0.08 * Math.sin(k * 3), rush: 0.4 + 0.6 * hit(D.back) }; }
  const k = soft(clamp((t - D.down) / (D.end - D.down))), [x, z] = STARTS.you; return { shot: 'down', at: mix([0, 7.4, -7], [x, EYE, z], k), to: mix([0, 5.4, -15], [x, EYE, z - 6], k), fov: 64, tilt: 0.1 * Math.sin(k * Math.PI), rush: 0.9 * Math.sin(k * Math.PI) };
}
/** The last round is over: seconds of the crowd alone, over the whole hall, before anybody is named. */
export const CROWN = 2.8;
export const hail = (left) => { const k = soft(clamp(1 - left / CROWN)), a = 0.5 - 0.9 * k; return { at: [Math.sin(a) * 7.5, 4.6 + 0.9 * k, Math.cos(a) * 13], to: [0, 3.2, -4], fov: 66 }; };
