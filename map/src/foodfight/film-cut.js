import { HALL, STARTS, THRONE } from './hall.js';
import { BOOTH, STAR } from './dj.js';
import { KEBAB, INSIDE, STAND } from '../world/kebab.js';

/**
 * The film of the way into the Food Fight, shot by shot: when everything happens and where the camera is, in seconds and metres.
 * No drawing code in here. The shop and the hall are two sets; each has its own origin, as in the game.
 */
export const FPS = 30, BEAT = 60 / 129.58, HALLWAY = 37;
const H = (t) => HALLWAY + t, DROP = H(10.2), on = (n) => DROP + n * BEAT;
/** What happens when. */
export const AT = {
  no: 0.35, grin: 3.5, wall: 5.5, point: 6.2, turn: 10.4, pierce: 12.25, cut: 13.2, cutEnd: 17, open: 18.5, flood: 19.3, opened: 23, go: 24.4, walk: 26.3, bend: 34.4, through: HALLWAY,
  crowd: H(3.2), four: H(4.4), each: 0.8, lord: H(7.6), welcome: H(6.75), dj: H(9.2), drop: DROP, decks: on(4), face: on(6), hero: on(10), down: on(14), end: HALLWAY + 18.2,
};
export const LONG = AT.end, FRAMES = Math.round(LONG * FPS), CAST = ['horse', 'lips', 'event', 'blob'];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, go = (a, b, x) => clamp((x - a) / (b - a)), out = (k) => 1 - (1 - k) ** 3, mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
const WALL = KEBAB.w / 2, Z = INSIDE.way.z, END = WALL + INSIDE.way.deep, MAN = INSIDE.man, EYE = 1.6, hit = (t, a, d = 0.45) => (t >= a ? Math.max(0, 1 - (t - a) / d) : 0);
/** Shots of the shop: [name, from, camera, looked at, lens, tilt], each from and to. */
const SHOP = [
  ['counter', 0, [[1.55, 1.95, -0.75], [1.15, 1.8, -1.25]], [[0.15, 1.32, -5], [0.3, 1.38, -5.1]], [44, 40], [0, 0]],
  ['contender', 3.5, [[0.72, 1.42, -4.05], [0.52, 1.5, -4.28]], [[0.35, 1.66, -5.2], [0.35, 1.68, -5.2]], [34, 30], [0.07, 0.03]],
  ['look', 5.4, [[-0.75, 1.5, -3.35], [-0.5, 1.5, -3.15]], [[0.62, 1.42, -5.15], [0.85, 1.42, -5.1]], [46, 44], [-0.04, 0]],
  ['you', 10.3, [[2.2, 1.5, -2.72], [1.9, 1.52, -2.8]], [[0.3, 1.5, -3.45], [0.3, 1.52, -3.4]], [34, 32], [0.03, 0]],
  ['bare', 11.4, [[0.5, 1.45, -2.2], [1.1, 1.5, -2.2]], [[3.7, 1.5, -2.2], [3.7, 1.55, -2.2]], [46, 44], [0, 0]],
  ['blade', AT.pierce - 0.15, [[2.92, 2.18, -1.86], [3.02, 2.17, -1.9]], [[3.7, 2.2, -2.2], [3.7, 2.18, -2.2]], [34, 30], [-0.12, -0.1]],
  ['cutting', AT.cut, [[2.35, 1.95, -1.35], [2.15, 0.75, -1.45]], [[3.7, 2.02, -2.2], [3.7, 0.42, -2.2]], [44, 46], [-0.08, 0.05]],
  ['breathing', AT.cutEnd, [[-0.95, 1.75, -3.05], [-0.7, 1.72, -2.95]], [[3.7, 1.25, -2.35], [3.7, 1.25, -2.3]], [42, 41], [0, 0]],
  ['opening', AT.open, [[1.15, 1.35, -2.15], [0.55, 1.5, -2.25]], [[3.7, 1.35, -2.2], [3.7, 1.15, -2.2]], [48, 54], [0, 0.03]],
  ['flood', 20.9, [[0.75, 0.36, -1.2], [0.45, 0.52, -1.1]], [[3.4, 0.95, -2.25], [3.4, 0.85, -2.25]], [56, 58], [0.1, 0.06]],
  ['hungry', 23.6, [[0.88, 1.5, -4.0], [0.72, 1.53, -4.15]], [[0.36, 1.64, -5.2], [0.36, 1.66, -5.2]], [34, 31], [-0.06, -0.03]],
];
const ACROSS = { look: [7.1, 8.3] };
const stare = [29.6, 31.0];
/** The picture at `t`. `set`: 'shop' or 'hall'. `rush`: speed lines; `flash`: white; `neg`: one or two pictures with their colours reversed; `fade`: black. */
export function picture(t) {
  const base = { set: 'shop', roll: 0, rush: 0, flash: 0, neg: 0, fade: clamp(1 - t / 0.35), snow: 0, focus: 0 };
  if (t < AT.walk) {
    let i = SHOP.findIndex((s) => s[1] > t) - 1; if (i < -1) i = SHOP.length - 1; const s = SHOP[i], next = SHOP[i + 1]?.[1] ?? AT.walk, k = go(s[1], next, t), [name, , at, to, fov, roll] = s, q = name === 'cutting' ? ease(0, 1, k) : name === 'flood' || name === 'opening' ? out(k) : k; let p = { ...base, shot: name, at: mix(at[0], at[1], q), to: mix(to[0], to[1], q), fov: fov[0] + (fov[1] - fov[0]) * q, roll: roll[0] + (roll[1] - roll[0]) * q };
    if (name === 'look') { const a = ease(...ACROSS.look, t); p.to = mix(p.to, [3.4, 1.5, -3.1], a * 0.62); p.at = mix(p.at, [-1.05, 1.55, -3.55], a); }
    if (name === 'contender') p.rush = 0.35 * hit(t, s[1], 0.5); if (name === 'blade') { p.flash = t > AT.pierce && t < AT.pierce + 0.034 ? 1 : 0; p.neg = t >= AT.pierce + 0.034 && t < AT.pierce + 0.134 ? 1 : 0; p.rush = 0.9 * hit(t, AT.pierce, 0.5); }
    const shake = name === 'opening' ? 0.035 * ease(AT.flood - 0.1, AT.flood + 0.2, t) * Math.exp(-Math.max(0, t - AT.flood) * 1.1) : name === 'flood' ? 0.016 * (1 - k) : name === 'cutting' ? 0.006 : 0, n = Math.floor(t * 15); p.at = p.at.map((v, j) => v + shake * Math.sin(n * (12.9 + j * 4.1) + j)); if (name === 'opening') { p.rush = 0.7 * hit(t, AT.flood, 0.8); p.flash = 0.35 * hit(t, AT.flood, 0.12); } return p;
  }
  if (t < AT.through) {
    if (t >= stare[0] && t < stare[1]) { const k = go(...stare, t); return { ...base, shot: 'eyes', at: [WALL + 2.55 + 0.12 * k, 1.42, Z + 0.08 - 0.06 * k], to: [WALL + 3.3, 1.4, Z - 0.75], fov: 46 - 6 * k, roll: 0.14 - 0.05 * k }; }
    const k = go(AT.walk, AT.through - 0.45, t), f = k * k * 0.3 + k * 0.7, x = (END - 0.32) * f, step = x / 0.66, mid = ease(0, 0.28, k), side = Math.sin(Math.PI * clamp((k - 0.36) / 0.48) * 2.5) * ease(0.36, 0.46, k) * ease(0.86, 0.74, k); return { ...base, shot: 'tunnel', at: [x, EYE - 0.06 * mid + 0.03 * Math.abs(Math.sin(step * Math.PI)), -2.3 + (Z + 2.3) * mid + 0.02 * Math.sin(step * Math.PI)], to: [x + 3.4, 1.32 + 0.2 * ease(0.75, 1, k) + 0.25 * side * side, Z + 1.7 * side], fov: 62 - 6 * ease(0.8, 1, k), roll: 0.045 * Math.sin(t * 1.3), snow: ease(AT.through - 0.5, AT.through - 0.05, t), steps: step };
  }
  const h = { ...base, set: 'hall', snow: clamp(1 - (t - AT.through) / 0.55) ** 1.5, fade: 0 };
  if (t < AT.crowd) { const k = ease(AT.through, AT.crowd, t), a = -2.35 + 2.35 * k; return { ...h, shot: 'hall', at: [0, 4.9 + 0.7 * k, 7 - 2.2 * k], to: [Math.sin(a) * 10, 5.1 + 1.0 * Math.sin(k * 3), 6.5 - Math.cos(a) * 14], fov: 66, roll: 0.05 * Math.sin(k * 3.1) }; }
  if (t < AT.four) { const k = go(AT.crowd, AT.four, t); return { ...h, shot: 'crowd', at: [-HALL.hx + 4.1, HALL.balcony + 1.5, 3.6 - 3 * k], to: [-HALL.hx + 0.9, HALL.balcony + 1.2, 1.1 - 3 * k], fov: 44, roll: -0.09, rush: 0.4 * hit(t, AT.crowd) }; }
  if (t < AT.lord) { const n = Math.min(3, Math.floor((t - AT.four) / AT.each)), from = AT.four + n * AT.each, k = go(from, from + AT.each, t), who = CAST[n], [x, z, yaw] = STARTS[who], tall = [1.95, 1.3, 1.75, 2.75][n], d = (1.0 + tall * 0.82) * (1.16 - 0.16 * out(clamp(k * 3)) - 0.03 * k), a = yaw + [0.45, -0.45, 0.4, -0.35][n]; return { ...h, shot: 'four', who, n, at: [x - Math.sin(a) * d, tall * 0.5, z - Math.cos(a) * d], to: [x, tall * 0.72, z], fov: 46, roll: [0.12, -0.12, 0.1, -0.08][n], rush: 0.3 + 0.7 * hit(t, from), flash: 0.8 * hit(t, from, 0.1) }; }
  if (t < AT.dj) { const k = go(AT.lord, AT.dj, t); return { ...h, shot: 'lord', at: [1.35 - 0.45 * k, 1.45, THRONE.z + 5.0 - 1.1 * k], to: [0, 2.4, THRONE.z], fov: 46, roll: -0.05, rush: 0.8 * hit(t, AT.lord), flash: 0.5 * hit(t, AT.lord, 0.1) }; }
  const S = [STAR.x, STAR.y, STAR.z], desk = HALL.balcony + 1.3, hs = STAR.y + 0.28;
  if (t < AT.drop) { const k = ease(AT.dj, AT.drop, t); return { ...h, shot: 'dj', at: [-1.5 + 0.9 * k, S[1] + 1.0 - 0.1 * k, S[2] + 5.0 - 1.7 * k], to: [0, S[1] - 0.2, S[2]], fov: 42, roll: 0.03 * (1 - k), rush: 0.5 * hit(t, AT.dj) }; }
  if (t < AT.decks) { const k = out(go(AT.drop, AT.decks, t)); return { ...h, shot: 'drop', at: [0.35 - 0.35 * k, S[1] + 0.95, S[2] + 3.1 - 0.5 * k], to: [0, S[1] - 0.12, S[2]], fov: 44, roll: -0.04 * (1 - k), rush: 0.9 * hit(t, AT.drop, 0.9), flash: 0.9 * hit(t, AT.drop, 0.16) }; }
  if (t < AT.face) { const k = go(AT.decks, AT.face, t); return { ...h, shot: 'decks', at: [-1.55 + 0.5 * k, desk + 0.95, BOOTH.z + 2.05 - 0.15 * k], to: [-0.3 + 0.2 * k, desk - 0.05, BOOTH.z + 0.8], fov: 40, roll: 0.1 - 0.05 * k, rush: 0.3 * hit(t, AT.decks, 0.3) }; }
  if (t < AT.hero) { const k = go(AT.face, AT.hero, t); return { ...h, shot: 'face', at: [0.62 - 0.35 * k, hs + 0.02, S[2] + 1.35 - 0.1 * k], to: [0.03, hs - 0.02, S[2]], fov: 32 - 2 * k, roll: -0.07 + 0.05 * k, rush: 0.35 * hit(t, AT.face, 0.3) }; }
  if (t < AT.down) { const k = ease(AT.hero, AT.down, t); return { ...h, shot: 'hero', at: [-0.2 + 0.2 * k, S[1] + 1.05 + 0.5 * k, S[2] + 3.2 + 0.7 * k], to: [0, S[1] - 0.25 - 0.3 * k, S[2]], fov: 46 + 14 * k, roll: 0.04 * (1 - k), rush: 0.6 * hit(t, AT.hero, 0.4) }; }
  const k = ease(AT.down, AT.end - 0.15, t), [x, z] = STARTS.you; return { ...h, shot: 'down', at: mix([0, S[1] + 1.55, S[2] + 3.9], [x, EYE, z], k).map((v, i) => v + (i ? 0 : 3.6 * Math.sin(Math.PI * k) ** 0.85)), to: mix([0, S[1] - 0.55, S[2]], [x, EYE, z - 6], k), fov: 60 + 2 * k, rush: 0.9 * Math.sin(k * Math.PI) };
}
