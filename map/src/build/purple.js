import * as THREE from 'three';
import { frameAt } from './batch.js';
import { turned, neon, write } from './pubs.js';

/**
 * What makes Chamber 22 belong to Prince: rain of purple light over the stage, a purple motorcycle on a turntable, a white
 * guitar with a curling horn, a purple grand piano with candles, irises and a raspberry beret, white doves in the lighting rig, a
 * canopy bed of lace on the gallery, and his songs' names in neon. No emblem of his is used.
 */
const N = Math.PI, V = [0.3, 0.02, 0.62], GILT = [0.95, 0.64, 0.2], CHROME = [0.85, 0.86, 0.92], INK = [0.02, 0.018, 0.026], mul = (c, k) => c.map((v) => v * k);

/** A flat shape with a round edge, standing in the present frame's x and y, `deep` thick, its middle at z = 0. */
function slab(b, mat, pts, deep, tint, z = 0) {
  const m = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), at = (p, k, d) => [m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k, z + d], ring = [...pts, pts[0]];
  b.sheet(mat, [[0.001, deep / 2], [0.93, deep / 2], [0.985, deep * 0.36], [1, 0], [0.985, -deep * 0.36], [0.93, -deep / 2], [0.001, -deep / 2]].reverse().map(([k, d]) => ring.map((p) => at(p, k, d))), { tint: () => tint });
}
/** A smooth closed line through a few points. */
const round = (P, n = 6) => new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(P.length * n).slice(0, -1).map((v) => [v.x, v.y]);

function whiteGuitar(b) {
  const c = [1.25, 1.22, 1.15]; slab(b, 'gloss', round([[0.02, 0], [0.17, 0.04], [0.21, 0.17], [0.13, 0.28], [0.17, 0.38], [0.12, 0.47], [0.05, 0.42], [-0.05, 0.44], [-0.13, 0.5], [-0.16, 0.36], [-0.11, 0.26], [-0.2, 0.16], [-0.15, 0.03]]), 0.045, c);
  b.pipe('gloss', [[-0.13, 0.47, 0], [-0.17, 0.62, 0], [-0.13, 0.73, 0], [-0.07, 0.7, 0], [-0.085, 0.64, 0], [-0.115, 0.655, 0]], (t) => 0.024 * (1 - t * 0.55), c, 9); // the horn, curled over
  b.box('oak', 0, 0.76, 0.012, 0.045, 0.68, 0.028, null, [0.24, 0.12, 0.07]); slab(b, 'gloss', round([[-0.03, 1.09], [0.03, 1.09], [0.06, 1.24], [0.015, 1.33], [-0.05, 1.27], [-0.035, 1.18]]), 0.022, c); b.pipe('gloss', [[0.03, 1.29, 0], [0.09, 1.34, 0], [0.1, 1.28, 0], [0.065, 1.27, 0]], 0.012, c, 7);
  for (let i = 0; i < 6; i++) { b.beam('metal', [-0.016 + i * 0.0064, 0.14, 0.036], [-0.013 + i * 0.0052, 1.16, 0.032], 0.0016, 0.0016, [0.95, 0.85, 0.5]); b.box('brass', i % 2 ? 0.065 : -0.055, 1.13 + i * 0.025, 0.004, 0.026, 0.012, 0.016, null, GILT); } for (const y of [0.2, 0.33]) b.box('gloss', 0, y, 0.027, 0.085, 0.03, 0.014, null, INK); b.box('brass', 0, 0.13, 0.03, 0.1, 0.03, 0.016, null, GILT); for (let i = 0; i < 3; i++) turned(b, 'brass', 0.1 + i * 0.018, 0.1 + i * 0.045, 0.022, [[0.012, 0], [0.012, 0.004]], 10, GILT);
}

function motorcycle(b) {
  const wheel = (x, R) => { const ring = Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * 2 * N; return [x + Math.cos(a) * R, R + 0.055 + Math.sin(a) * R, 0]; }); b.pipe('paint', ring, 0.055, [0.018, 0.018, 0.02], 12); b.pipe('brass', ring.map(([u, v]) => [x + (u - x) * 0.84, R + 0.055 + (v - R - 0.055) * 0.84, 0]), 0.018, CHROME, 8); for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * N; b.beam('metal', [x, R + 0.055, i % 2 ? 0.04 : -0.04], [x + Math.cos(a) * R * 0.84, R + 0.055 + Math.sin(a) * R * 0.84, 0], 0.005, 0.005, CHROME); } b.box('brass', x, R + 0.055, 0, 0.09, 0.09, 0.16, [0, 0, 0.78], CHROME);
    b.pipe('gloss', Array.from({ length: 13 }, (_, i) => { const a = 0.25 + (i / 12) * 2.3; return [x + Math.cos(a) * (R + 0.1), R + 0.055 + Math.sin(a) * (R + 0.1), 0]; }), 0.055, V, 10); };
  wheel(-0.72, 0.29); wheel(0.8, 0.31);
  // frame, tank, seats with a back rest, engine and pipes
  for (const e of [-1, 1]) { b.pipe('gloss', [[0.45, 0.93, e * 0.03], [0.32, 0.45, e * 0.13], [0.1, 0.24, e * 0.14], [-0.35, 0.24, e * 0.14], [-0.72, 0.345, e * 0.12]], 0.02, INK, 8); b.beam('brass', [0.8, 0.365, e * 0.09], [0.5, 1.05, e * 0.1], 0.045, 0.045, CHROME); b.beam('brass', [-0.72, 0.345, e * 0.13], [-0.5, 0.72, e * 0.13], 0.04, 0.04, CHROME); b.pipe('brass', [[0.18, 0.55, e * 0.1], [0.28, 0.36, e * 0.17], [0.1, 0.24, e * 0.2], [-0.4, 0.25, e * 0.2], [-1.0, 0.31, e * 0.2]], (t) => 0.024 + 0.018 * t, CHROME, 10); }
  slab(b, 'gloss', round([[0.44, 0.84], [0.42, 0.98], [0.2, 1.02], [-0.06, 0.9], [-0.08, 0.8], [0.2, 0.78]]), 0.3, V); slab(b, 'gloss', round([[-0.34, 0.75], [-0.95, 0.85], [-1.02, 0.78], [-0.85, 0.66], [-0.4, 0.6]]), 0.24, V);
  slab(b, 'velvet', round([[-0.05, 0.86], [-0.2, 0.79], [-0.42, 0.8], [-0.55, 0.92], [-0.86, 0.94], [-0.88, 0.86], [-0.5, 0.78], [-0.2, 0.72], [-0.06, 0.78]]), 0.27, [0.035, 0.02, 0.05]); b.pipe('brass', [[-0.8, 0.9, -0.11], [-0.98, 1.32, -0.1], [-1.0, 1.36, 0], [-0.98, 1.32, 0.1], [-0.8, 0.9, 0.11]], 0.014, CHROME, 8); slab(b, 'velvet', round([[-0.9, 1.06], [-0.97, 1.3], [-0.92, 1.31], [-0.84, 1.07]]), 0.18, [0.035, 0.02, 0.05]);
  b.box('metal', 0.1, 0.42, 0, 0.36, 0.26, 0.24, null, [0.5, 0.5, 0.54]); for (const e of [-0.09, 0.13]) for (let i = 0; i < 7; i++) b.box('metal', 0.1 + e * 0.9, 0.56 + i * 0.03, 0, 0.17, 0.012, 0.2, [0, 0, e * 0.5], CHROME); for (const e of [-1, 1]) turned(b, 'brass', 0.1, 0.42, 0, [[0.001, 0], [0.001, 0.001]], 6, CHROME);
  // fairing, windscreen, lamp, high handlebars
  slab(b, 'gloss', round([[0.5, 0.86], [0.72, 0.9], [0.74, 1.12], [0.58, 1.28], [0.46, 1.2], [0.42, 1.0]]), 0.42, V); slab(b, 'glass', round([[0.56, 1.26], [0.68, 1.18], [0.5, 1.58], [0.44, 1.56]]), 0.36, [0.5, 0.3, 0.8]); b.box('neon', 0.755, 1.0, 0, 0.012, 0.15, 0.2, null, [6, 5.2, 4.2]); for (const e of [-1, 1]) { b.pipe('brass', [[0.45, 1.05, e * 0.06], [0.4, 1.28, e * 0.2], [0.3, 1.26, e * 0.38], [0.16, 1.2, e * 0.42]], 0.013, CHROME, 8); b.beam('paint', [0.24, 1.235, e * 0.4], [0.12, 1.18, e * 0.425], 0.036, 0.036, INK); b.beam('brass', [0.36, 1.27, e * 0.3], [0.4, 1.46, e * 0.36], 0.008, 0.008, CHROME); b.box('brass', 0.39, 1.5, e * 0.37, 0.02, 0.09, 0.14, null, CHROME); }
  neon(b, [[0.3, 0.91, 0.155], [0.12, 0.93, 0.155], [0.02, 0.86, 0.15]], [1.5, 1.2, 0.5], 0.01); b.beam('metal', [-0.1, 0.24, 0.12], [-0.16, 0, 0.3], 0.02, 0.02, CHROME);
}

/** Standing grand, the player's side towards +z, its long side along -z. */
function piano(b, s) {
  const out = round([[-0.72, 0], [0.72, 0], [0.74, -0.35], [0.7, -0.75], [0.35, -1.05], [0.2, -1.55], [-0.1, -1.85], [-0.55, -1.8], [-0.74, -1.4], [-0.74, -0.4]], 5), flat = (y, d, tint, k = 1) => { const m = b.m.clone(); b.m.multiply(new THREE.Matrix4().makeRotationX(-N / 2).setPosition(0, y, 0)); slab(b, 'gloss', out.map(([x, z]) => [x * k, -z * k]), d, tint); b.m.copy(m); }; void s;
  flat(0.82, 0.34, V); { const m = b.m.clone(); b.m.multiply(new THREE.Matrix4().makeTranslation(-0.72, 1.0, 0)).multiply(new THREE.Matrix4().makeRotationZ(0.62)).multiply(new THREE.Matrix4().makeTranslation(0.72, 0, 0)); flat(0, 0.03, V); b.m.copy(m); } b.beam('brass', [0.62, 0.98, -0.6], [0.42, 1.66, -0.6], 0.022, 0.022, GILT);
  b.box('gloss', 0, 0.74, 0.17, 1.44, 0.1, 0.34, null, V); for (let i = 0; i < 52; i++) { b.box('gloss', -0.62 + i * 0.0243, 0.8, 0.2, 0.0225, 0.02, 0.15, null, [1.0, 0.97, 0.88]); if (![0, 3].includes(i % 7)) b.box('gloss', -0.632 + i * 0.0243, 0.817, 0.165, 0.012, 0.02, 0.09, null, INK); } for (const [x, z] of [[-0.62, -0.1], [0.62, -0.1], [-0.32, -1.6]]) { turned(b, 'gloss', x, 0, z, [[0.03, 0], [0.045, 0.1], [0.035, 0.2], [0.06, 0.45], [0.075, 0.66]], 16, V); turned(b, 'brass', x, 0, z, [[0.04, 0], [0.04, 0.05]], 12, GILT); }
  b.box('gloss', 0, 1.12, -0.12, 0.8, 0.26, 0.02, [-0.3, 0, 0], V); b.box('paint', -0.1, 1.13, -0.1, 0.34, 0.24, 0.006, [-0.3, 0, 0], [0.9, 0.86, 0.76]); b.box('velvet', 0, 0.5, 0.78, 0.72, 0.09, 0.34, null, [0.1, 0.02, 0.16]); for (const e of [-1, 1]) for (const q of [-1, 1]) b.beam('brass', [e * 0.32, 0.46, 0.78 + q * 0.13], [e * 0.34, 0, 0.78 + q * 0.15], 0.025, 0.025, GILT);
  // candles, a beret thrown down, irises in a vase
  for (const [x, h] of [[-0.62, 0.2], [-0.54, 0.13], [0.6, 0.17]]) { turned(b, 'paint', x, 1.0, -0.06, [[0.022, 0], [0.02, h]], 10, [0.95, 0.88, 0.8]); turned(b, 'neon', x, 1.005 + h, -0.06, [[0.002, 0], [0.011, 0.02], [0.001, 0.055]], 8, [6, 3.2, 0.9]); }
  turned(b, 'velvet', 0.56, 0.99, -0.36, [[0.1, 0], [0.15, 0.02], [0.16, 0.045], [0.12, 0.065], [0.02, 0.07], [0.008, 0.09]], 20, [0.78, 0.03, 0.2]);
}

/** One iris: three petals up, three down. */
function iris(b, x, y, z, a) { b.beam('paint', [x, y - 0.42, z], [x + Math.sin(a) * 0.07, y, z + Math.cos(a) * 0.07], 0.008, 0.008, [0.08, 0.25, 0.08]); for (let i = 0; i < 6; i++) { const q = a + i * 1.047, u = i % 2; b.pipe('velvet', [[x + Math.sin(a) * 0.07, y, z + Math.cos(a) * 0.07], [x + Math.sin(a) * 0.07 + Math.sin(q) * 0.05, y + (u ? 0.05 : 0.02), z + Math.cos(a) * 0.07 + Math.cos(q) * 0.05], [x + Math.sin(a) * 0.07 + Math.sin(q) * (u ? 0.02 : 0.085), y + (u ? 0.1 : -0.04), z + Math.cos(a) * 0.07 + Math.cos(q) * (u ? 0.02 : 0.085)]], (t) => 0.007 + 0.02 * Math.sin(t * N * 0.8), u ? [0.5, 0.15, 0.95] : [0.3, 0.04, 0.75], 7); } }

function dove(b, spread) { const c = [1.35, 1.35, 1.4]; b.pipe('gloss', [[0, 0.04, -0.17], [0, 0.05, -0.09], [0, 0.09, 0], [0, 0.15, 0.07], [0, 0.185, 0.1], [0, 0.18, 0.135]], (t) => [0.012, 0.035, 0.055, 0.042, 0.03, 0.006][Math.round(t * 5)], c, 10); b.sheet('velvet', [[[-0.05, 0.03, -0.28], [0.05, 0.03, -0.28]], [[-0.02, 0.05, -0.1], [0.02, 0.05, -0.1]]], { tint: () => c }); for (const e of [-1, 1]) { const w = spread ? [[e * 0.03, 0.12, 0.05], [e * 0.2, 0.26, 0.06], [e * 0.36, 0.24, -0.05], [e * 0.24, 0.17, -0.12], [e * 0.03, 0.09, -0.08]] : [[e * 0.045, 0.12, 0.04], [e * 0.062, 0.1, -0.03], [e * 0.045, 0.07, -0.18], [e * 0.055, 0.05, -0.08], [e * 0.05, 0.06, 0.02]]; for (let i = 1; i < 4; i++) { b.tri('velvet', w[0], w[i], w[i + 1], c); b.tri('velvet', w[0], w[i + 1], w[i], c); } } }

/** `face(x, y, z, a, draw)` as in club.js. */
export function purple(b, s, p, { face, lampAt, S, G, O, H }) {
  const D = p.d;
  // his bike, on a turntable of steel in the corner by the stage
  const bx = -12.95, bz = -24.3; turned(b, 'brass', bx, 0, bz, [[1.42, 0], [1.42, 0.26], [1.36, 0.3], [0.001, 0.3]], 44, [0.3, 0.3, 0.34]); turned(b, 'neon', bx, 0.27, bz, [[1.43, 0], [1.43, 0.02]], 44, [2.6, 0.25, 5]); s.solid(bx - 1.35, bx + 1.35, bz - 1.35, bz + 1.35, -1, 1.5, true); face(bx, 0.3, bz, 0.55, () => motorcycle(b)); lampAt(bx + 0.6, 3.0, bz + 1.4, [0.95, 0.75, 1], 20, 6, { to: [bx, 0.8, bz], cut: 0.6 });
  // on the stage: the piano and the white guitar
  face(-6.0, S.h, -26.0, 0.7, () => { piano(b, s); turned(b, 'gloss', -0.44, 1.0, -0.4, [[0.05, 0], [0.075, 0.1], [0.04, 0.2], [0.055, 0.25]], 14, [0.6, 0.55, 0.7]); for (let i = 0; i < 9; i++) iris(b, -0.44 + Math.sin(i * 2.4) * 0.04, 1.55 + (i % 3) * 0.07, -0.4 + Math.cos(i * 2.4) * 0.04, i * 2.4); });
  b.frame(s.local.clone().multiply(frameAt(1.9, S.h + 0.12, -25.35, 1, 0)).multiply(new THREE.Matrix4().makeRotationX(-0.2))); whiteGuitar(b); b.frame(s.local); for (const e of [-1, 1]) b.beam('metal', [1.9 + e * 0.16, S.h, -25.2], [1.9 + e * 0.05, S.h + 0.45, -25.5], 0.018, 0.018, INK);
  // names of songs, in neon
  face(-O.x + 0.03, 0, -16.9, N / 2, () => write(b, 'PURPLE RAIN', 0, G - 0.52, 0.05, 0.46, [2.5, 0.35, 6], 0.86)); face(O.x - 0.03, 0, -16.9, -N / 2, () => write(b, 'LETS GO CRAZY', 0, G - 0.52, 0.05, 0.46, [6, 0.5, 2.8], 0.86));
  face(0, 0, -D + 0.5, 0, () => { write(b, '1999', -11.6, 5.7, 0.05, 1.05, [5.4, 0.7, 2.6]); write(b, 'KISS', 11.6, 5.7, 0.05, 1.05, [6, 0.25, 0.7]); });
  // doves in the rig
  for (const [x, z, a, up] of [[-3.1, -11.4, 0.4, 0], [-2.6, -11.4, -0.5, 0], [2.4, -22.4, 0.2, 1], [3.3, -22.4, -0.6, 0], [-6.35, -17.2, 1.4, 0], [6.35, -14.2, -1.7, 1], [6.35, -14.8, -1.2, 0]]) face(x, 7.46, z, a, () => dove(b, up));
  // rain of purple light, in sheets one behind another across the stage
  for (let i = 0; i < 4; i++) { const z = S.z - 0.15 - i * 0.55, w = S.x - 0.3; b.quad('rain', [-w, S.h, z], [w, S.h, z], [w, H - 0.6, z], [-w, H - 0.6, z], [[0, 0], [1, 0], [1, 1], [0, 1]], [i / 4, 1 - i * 0.16, 0]); }
}
