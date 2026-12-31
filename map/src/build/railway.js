import * as THREE from 'three';
import { Batch, frameAt, still } from './batch.js';
import { tendons } from './creature.js';
import { drape } from './pubs.js';
import { canvas, noise, picture } from '../fx/title.js';
import { weatherise } from '../fx/materials.js';
import { LINE, railY, under } from '../world/line.js';
import { STATION } from '../world/station.js';
import { SAVED } from '../world/saved.js';

/**
 * The railway round the town (world/line.js): rails, sleepers and stones, the boards where a road goes over, the inside of the
 * tunnel, and Culver Street Station. The station is half waiting room, half creature: ribs, vertebrae and ringed hoses of something
 * like black bone, with red velvet hung between them, a zigzag floor, two armchairs, a lamp, a telephone and a television left on.
 * All of it is worked out here, so there is nothing to fetch. Shapes are given in the railway's own metres and bent to its curve.
 */
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = (x, y, z) => { const [X, Z] = LINE.put(x, z); return [X, y, Z]; };
const range = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
/** Local x towards the track, y up, z along the line. */
const frame = (x, y, z, turn = 0) => { const [X, Z] = LINE.put(x, z), [tx, tz] = LINE.way(z); return frameAt(X, y, Z, tz, -tx).multiply(new THREE.Matrix4().makeRotationY(turn)); };

/** A shape seen end on, [x, y] over the rails, drawn out along the line. */
const sweep = (b, mat, shape, zs, tint, tile = 1, up = 0) => b.sheet(mat, zs.map((z) => shape.map(([x, y]) => at(x, railY(z) + y + up, z))), { tint: typeof tint === 'function' ? (i, j) => tint(i, zs[j]) : () => tint, uv: (i, j) => [shape[i][0] / tile, zs[j] / tile] });

/** One length of track. */
function rails(b, z0, z1) {
  const zs = range(z0, z1, 3), W = [1, 1, 1];
  sweep(b, 'stones', [[-2.4, -0.5], [-1.75, -0.2], [-0.6, -0.17], [0.6, -0.17], [1.75, -0.2], [2.4, -0.5]].reverse(), zs, W, 1.6);
  for (const s of [-0.72, 0.72]) sweep(b, 'iron', [[-0.07, -0.13], [-0.035, -0.1], [-0.04, 0], [0.04, 0], [0.035, -0.1], [0.07, -0.13]].map(([x, y]) => [s + x, y]).reverse(), zs, [1.9, 1.5, 1.25], 1);
  for (let z = z0 + 0.35; z < z1; z += 0.7) { const k = noise(z, 1); b.frame(frame(0, railY(z) - 0.16, z, 0.03 * (k - 0.5))); b.box('wood', 0, 0, 0, 2.5, 0.12, 0.25, undefined, [0.42, 0.36, 0.31].map((c) => c * (0.75 + 0.5 * k))); } b.frame(new THREE.Matrix4());
}

/** Planks laid level with the rails. */
function crossing(b, { z0, z1 }) {
  const zs = range(z0 - 0.5, z1 + 0.5, 1), T = (i, z) => [0.7, 0.62, 0.52].map((c) => c * (0.7 + 0.5 * noise(Math.floor(z * 3), i)));
  sweep(b, 'wood', [[-0.62, -0.02], [0.62, -0.02]].reverse(), zs, T, 1); for (const s of [-1, 1]) sweep(b, 'wood', (s > 0 ? [[2.9, -0.36], [1.7, -0.02], [0.8, -0.02]] : [[-0.8, -0.02], [-1.7, -0.02], [-2.9, -0.36]]), zs, T, 1);
}

/** The bore, for whoever rides through it: hoops of bone, hoses along the walls, and the roots of a great many onions under the fayre. */
function bore(z0, z1) {
  const b = new Batch(), arch = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [Math.cos(a) * 2.75, 2.4 + Math.sin(a) * 2.5]; }), shape = [[2.6, -0.5], ...arch, [-2.6, -0.5]];
  sweep(b, 'flesh', shape, range(z0, z1, 2.5), (i, z) => [0.6, 0.55, 0.55].map((c) => c * (0.6 + 0.5 * noise(i, Math.round(z)))), 1.5);
  for (let z = Math.ceil(z0 / 3.5) * 3.5; z < z1; z += 3.5) b.pipe('hoop', shape.map(([x, y]) => at(x * 0.965, railY(z) + (y < 0 ? y : y * 0.98), z + 0.25 * Math.sin(y))), (t) => 0.13 + 0.06 * Math.abs(Math.sin(t * 25)), [1, 1, 1], 7);
  for (const [x, y, r] of [[2.45, 1.3, 0.09], [2.5, 1.65, 0.06], [-2.45, 1.4, 0.1], [-2.42, 2.2, 0.06], [1.2, 4.35, 0.08]]) b.pipe('bone', range(z0, z1, 0.8).map((z) => at(x, railY(z) + y + 0.09 * Math.sin(z * 0.9), z)), r, [0.8, 0.8, 0.85], 6);
  if (z1 > 780) for (let i = 0; i < (z1 - z0) * 1.2; i++) { const z = z0 + noise(i, z0) * (z1 - z0), x = (noise(i, 2 + z0) - 0.5) * 3.4, top = 2.4 + Math.sqrt(Math.max(0, 1 - (x / 2.75) ** 2)) * 2.45, long = 0.25 + 0.7 * noise(i, 3); if (top - long < 3.95 && Math.abs(x) < 1.5) continue; const y = railY(z) + top - long; b.pipe('smooth', [at(x, y + long, z), at(x + 0.05, y + long / 2, z), at(x, y, z)], 0.012, [0.7, 0.6, 0.4], 4); b.pipe('bulb', [0.02, 0, -0.05, -0.12, -0.18, -0.21].map((h) => at(x, y + h, z)), (t) => [0.012, 0.03, 0.09, 0.11, 0.06, 0.005][Math.round(t * 5)], [1, 1, 1], 9); }
  return b;
}

/** A bone from point to point through `pts` in the railway's metres, thick at the joints. */
const bone = (b, pts, r0, r1, joints, base, tint = [1, 1, 1], sides = 10) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = Math.max(12, joints * 7); b.pipe('bone', c.getPoints(n).map((p) => at(p.x, base + p.y, p.z)), (t) => mix(r0, r1, t) * (0.78 + 0.42 * Math.abs(Math.cos(t * joints * Math.PI)) ** 3), tint, sides); };
/** A ringed hose. */
const hose = (b, pts, r, base, tint = [0.55, 0.55, 0.6]) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = Math.round(c.getLength() / 0.045); b.pipe('bone', c.getSpacedPoints(n).map((p) => at(p.x, base + p.y, p.z)), (t) => r * (Math.round(t * n) % 2 ? 1 : 0.8), tint, 8); };

function station(b, small, y) {
  const p = LINE.platform, { front: F, back: B, ribs, high: H } = STATION, zs = range(p.z0, p.z1, 1.5), W = [1, 1, 1];
  // the platform: a zigzag floor, a pale edge, and a row of ribs like gills down to the stones
  b.sheet('zigzag', zs.map((z) => [F - 0.45, B].map((x) => at(x, y, z))), { uv: (i, j) => [(i ? p.deep - 0.45 : 0) / 1.6, zs[j] / 1.6], tint: () => W });
  b.sheet('pale', zs.map((z) => [[F, -1.4], [F, -0.04], [F - 0.04, 0.012], [F - 0.45, 0.012]].map(([x, h]) => at(x, y + h, z))), { uv: (i, j) => [i * 0.3, zs[j]], tint: (i) => (i < 2 ? [0.12, 0.12, 0.13] : [1.3, 1.25, 1.1]) });
  for (const [z, s] of [[p.z0, -1], [p.z1, 1]]) { const foot = z + s * 3.2, down = railY(foot) - 0.36 - y, rows = [[F, F], [B, B]].map(([x]) => x); const list = [[z, 0], [foot, down]]; if (s < 0) list.reverse(); b.sheet('zigzag', list.map(([q, h]) => rows.map((x) => at(x, y + h, q))), { uv: (i, j) => [(i * p.deep) / 1.6, list[j][0] / 1.6], tint: () => W }); }
  for (let z = p.z0 + 0.3; z < p.z1; z += 0.62) small.pipe('bone', [[F + 0.02, -0.02], [F + 0.13, -0.16], [F + 0.15, -0.5], [F + 0.06, -0.95], [F + 0.12, -1.3]].map(([x, h]) => at(x, y + h, z + 0.05 * h)), (t) => 0.10 - 0.035 * t, [0.9, 0.88, 0.85], 6);
  // the ribs, springing from behind the curtains, over your head and down to hooks above the edge of the platform
  ribs.forEach((z, i) => {
    bone(b, [[B + 0.1, -0.2, z], [B - 0.22, 1.2, z], [B - 0.05, 2.8, z], [B + 1.1, H + 0.05, z], [B + 2.9, H - 0.05, z], [F - 0.75, H - 0.65, z], [F - 0.5, H - 1.25, z]], 0.27, 0.05, 9, y, W, 12);
    for (const s of [-1, 1]) { bone(b, [[B + 0.35, 2.75, z], [B + 0.9, 3.35, z + s * 0.55], [B + 1.5, H + 0.05, z + s * 1.25]], 0.075, 0.05, 4, y); small.pipe('bone', [[B + 0.15, 0, z + s * 0.24], [B + 0.05, 1.1, z + s * 0.2], [B + 0.18, 2.4, z + s * 0.14], [B + 0.75, 3.5, z + s * 0.09]].map(([x, h, q]) => at(x, y + h, q)), (t) => 0.05 + 0.02 * Math.abs(Math.sin(t * 22)), [0.6, 0.6, 0.64], 7); }
    // where it meets the backbone: a long skull with no eyes and no face, only a brow
    b.pipe('bone', Array.from({ length: 13 }, (_, k) => { const t = k / 12; return at(B + 1.9 + t * 1.25, y + H + 0.1 - 0.55 * t ** 2, z); }), (t) => 0.30 * Math.sin(Math.PI * (0.12 + 0.83 * t)) ** 0.7, [0.85, 0.83, 0.8], 14); if (i % 3 === 1) small.pipe('bone', [at(B + 3.05, y + H - 0.5, z), at(B + 3.1, y + H - 0.8, z), at(B + 3.0, y + H - 1.05, z)], (t) => 0.06 * (1 - t) + 0.012, W, 8);
  });
  // the backbone, one vertebra after another, with a spine on each
  const Z = range(ribs[0] - 0.8, ribs.at(-1) + 0.8, 0.075); b.pipe('bone', Z.map((z) => at(B + 1.75, y + H + 0.12, z)), (t) => 0.12 + 0.13 * Math.abs(Math.sin((t * (Z.at(-1) - Z[0]) * Math.PI) / 0.62)) ** 0.8, W, 10);
  for (let z = Z[0] + 0.31; z < Z.at(-1); z += 0.62) { small.pipe('bone', [at(B + 1.75, y + H + 0.25, z), at(B + 1.68, y + H + 0.55, z - 0.1), at(B + 1.55, y + H + 0.78, z - 0.26)], (t) => 0.075 * (1 - t) + 0.008, W, 6); for (const s of [-1, 1]) small.pipe('bone', [at(B + 1.75 + s * 0.15, y + H + 0.1, z), at(B + 1.75 + s * 0.42, y + H + 0.05, z - 0.06)], (t) => 0.06 * (1 - t) + 0.02, W, 6); }
  // the skin between the ribs, drawn tight and sagging
  for (let i = 1; i < ribs.length; i++) { const a = ribs[i - 1], c = ribs[i], over = [[B - 0.12, 2.7], [B + 0.25, 3.45], [B + 1.05, 4.0], [B + 2, 4.1], [B + 2.95, 4.0], [B + 3.9, 3.7], [F - 0.75, 3.36]]; b.sheet('skin', range(a, c, 0.36).map((z) => { const t = (z - a) / (c - a), sag = Math.sin(Math.PI * t); return over.map(([x, h], k) => at(x - (k === 6 ? 0.75 * sag : 0), y + h + 0.08 - 0.34 * sag * (0.5 + 0.5 * Math.sin((k / 6) * Math.PI)), z)); }), { uv: (k, j) => [j * 0.13, k * 0.28], tint: (k, j) => { const v = 0.6 + 0.5 * noise(k * 3 + i, j); return [v, v * 0.9, v * 0.86]; } }); }
  // hoses, looped from rib to rib
  for (const [x, h, r, sag, n] of [[B + 0.75, 3.35, 0.07, 0.35, 1], [B + 2.9, 3.75, 0.055, 0.28, 2], [B + 3.3, 3.62, 0.04, 0.42, 1], [B + 0.42, 0.13, 0.085, -0.02, 1]]) { const pts = []; ribs.forEach((z, i) => { pts.push([x, h, z]); if (i < ribs.length - 1) pts.push([x + 0.08 * Math.sin(i * 2 + n), h - sag * (0.7 + 0.5 * noise(i, n)), (z + ribs[i + 1]) / 2]); }); hose(small, pts, r, y); }
  // red velvet in every bay
  for (let i = 1; i < ribs.length; i++) { const z = ribs[i], long = ribs[i] - ribs[i - 1]; b.frame(frame(B + 0.32, y, z, Math.PI / 2)); drape(b, 0.02, long - 0.02, 0.01, 3.1, 0, [0.62, 0.035, 0.03], { seed: i * 1.7, fine: 9, rows: 16 }); } b.frame(new THREE.Matrix4());
  furniture(b, small, y);
}

function furniture(b, small, y) {
  const S = STATION, LEATHER = [0.03, 0.026, 0.026], put = (o, turn = 0) => b.frame(frame(o.x, y, o.z, turn));
  // in these frames x points to the track. The armchairs: soft and black, on little clawed feet
  for (const c of S.chairs) { put(c, c.turn); b.box('gloss', 0.02, 0.33, 0, 0.72, 0.24, 0.62, undefined, LEATHER); b.box('gloss', 0.03, 0.48, 0, 0.62, 0.13, 0.56, [0, 0, 0.05], LEATHER.map((v) => v * 1.4), 0.93); b.box('gloss', -0.36, 0.64, 0, 0.17, 0.82, 0.78, [0, 0, 0.16], LEATHER, 0.94); for (const s of [-1, 1]) { b.box('gloss', 0.02, 0.44, s * 0.38, 0.78, 0.46, 0.15, undefined, LEATHER, 0.95); b.pipe('gloss', [[-0.38, 0.67, s * 0.38], [0.1, 0.68, s * 0.38], [0.41, 0.66, s * 0.38]], 0.085, LEATHER, 10); for (const u of [-0.3, 0.32]) b.pipe('bone', [[u, 0.24, s * 0.3], [u + 0.05, 0.12, s * 0.35], [u + 0.02, 0, s * 0.36]], (t) => 0.035 - 0.02 * t, [1, 1, 1], 6); } }
  // the standard lamp, on a backbone of its own
  put(S.lamp); b.tube('bone', 0, 0, 0, 0.17, 0.12, 0.05, 16); b.pipe('bone', Array.from({ length: 45 }, (_, i) => [0.03 * Math.sin(i * 0.22), 0.05 + i * 0.032, 0]), (t) => 0.022 + 0.018 * Math.abs(Math.sin(t * 44)), [1.2, 1.1, 1], 8); b.tube('shade', 0, 1.38, 0, 0.25, 0.15, 0.32, 20, [1, 0.72, 0.42]); b.tube('opal', 0, 1.42, 0, 0.05, 0.05, 0.12, 8, [1, 0.9, 0.7]);
  // the television: a wooden set on a stalk, showing nothing at all
  put(S.telly); b.pipe('bone', [[-0.05, 0, 0], [-0.08, 0.25, 0], [0, 0.5, 0], [0, 0.6, 0]], (t) => 0.2 - 0.12 * Math.sin(t * 3), [1, 1, 1], 12); b.box('darkwood', 0, 0.88, 0, 0.5, 0.55, 0.72, undefined, [0.55, 0.4, 0.3]); b.box('gloss', 0.25, 0.88, -0.06, 0.02, 0.46, 0.54, undefined, [0.05, 0.05, 0.05]); const n = 8, tv = (i, j) => { const u = i / n - 0.5, v = j / n - 0.5; return [0.262 + 0.035 * (1 - 4 * u * u) * (1 - 4 * v * v), 0.88 + v * 0.4, -0.06 - u * 0.48]; }; b.sheet('static', range(0, n, 1).map((j) => range(0, n, 1).map((i) => tv(i, j))), { uv: (i, j) => [i / n, j / n] }); for (const h of [0.98, 0.86]) { b.frame(frame(S.telly.x, y, S.telly.z)); b.pipe('brass', [[0.25, h, 0.28], [0.285, h, 0.28]], 0.026, [0.8, 0.65, 0.35], 10); } for (const s of [-1, 1]) b.beam('brass', [0, 1.15, s * 0.03], [-0.05, 1.62, s * 0.34], 0.008, 0.008, [0.8, 0.8, 0.8]);
  // the telephone: red, off its hook, and nobody there
  put(S.phone); b.pipe('bone', [[0, 0, 0], [0.03, 0.3, 0.02], [0, 0.6, 0], [0, 0.74, 0]], (t) => 0.13 - 0.08 * Math.sin(t * Math.PI), [1, 1, 1], 10); b.tube('gloss', 0, 0.74, 0, 0.22, 0.22, 0.03, 20, [0.08, 0.06, 0.05]); b.box('gloss', 0, 0.82, 0, 0.17, 0.11, 0.19, undefined, [0.7, 0.02, 0.02], 0.72); b.tube('gloss', 0.02, 0.875, 0, 0.055, 0.05, 0.015, 16, [0.9, 0.85, 0.75]); const cord = Array.from({ length: 70 }, (_, i) => { const t = i / 69; return [0.12 + 0.13 * t + 0.014 * Math.cos(i * 1.5), 0.78 - 1.7 * t + 1.25 * t * t, 0.1 + 0.12 * t + 0.014 * Math.sin(i * 1.5)]; }); b.pipe('gloss', cord, 0.005, [0.6, 0.02, 0.02], 5); b.pipe('gloss', [[0.25, 0.45, 0.22], [0.27, 0.36, 0.22], [0.27, 0.24, 0.22], [0.25, 0.16, 0.22]], (t) => 0.022 + 0.022 * Math.abs(Math.cos(t * Math.PI)) ** 4, [0.7, 0.02, 0.02], 10);
  // the ticket office: a pod, split down the front, lit red inside, with a counter and no clerk
  put(S.booth); const R = S.booth.r, gap = 0.55, rows = range(0, 1, 1 / 22).map((t) => { const r = R * (0.62 + 0.38 * Math.sin(Math.PI * (0.12 + 0.86 * t))) * (t > 0.8 ? Math.sqrt(Math.max(0.002, 1 - ((t - 0.8) / 0.2) ** 2)) : 1), open = gap * Math.sin(Math.PI * clamp((t - 0.22) / 0.55)); return range(0, 1, 1 / 40).map((u) => { const a = open + u * (TAU - 2 * open), ridge = 1 + 0.035 * Math.abs(Math.sin(a * 9 + t * 3)); return [Math.cos(a) * r * ridge, t * 2.75, -Math.sin(a) * r * ridge]; }); }); b.sheet('shell', rows, { uv: (i, j) => [i * 0.12, j * 0.12] }); b.sheet('womb', rows.map((r) => r.map(([x, h, z]) => [x * 0.94, h, z * 0.94])), { uv: (i, j) => [i * 0.1, j * 0.1] });
  for (const s of [-1, 1]) b.pipe('bone', rows.filter((_, j) => j > 3 && j < 18).map((r) => r[s > 0 ? 0 : r.length - 1]), (t) => 0.05 + 0.03 * Math.sin(t * Math.PI), [1.1, 1, 0.95], 9); b.box('gloss', 0.62, 0.98, 0, 0.42, 0.05, 0.9, undefined, [0.09, 0.05, 0.04]); b.tube('brass', 0.68, 1.005, 0.22, 0.045, 0.02, 0.05, 12, [1, 0.8, 0.4]);
  // a clock, held out on a claw. Its hands are put on by the view, because they go the wrong way
  const cz = S.clock.z, top = S.high; bone(small, [[S.back + 2.9, top - 0.1, cz], [S.back + 3.1, top - 0.45, cz], [S.back + 3.05, top - 0.75, cz]], 0.06, 0.035, 3, y); b.frame(frame(S.back + 3.05, y + top - 1.02, cz)); b.pipe('bone', range(0, TAU, TAU / 40).map((a) => [Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0]), 0.05, [1, 1, 1], 8); for (const s of [-1, 1]) b.sheet('dial', [0.001, 0.3].map((r) => range(0, TAU, TAU / 32).map((a) => [Math.cos(a * s) * r, Math.sin(a * s) * r, s * 0.03])), { uv: (i, j) => [0.5 + (j ? 0.5 : 0) * Math.cos((i / 32) * TAU), 0.5 + (j ? 0.5 : 0) * Math.sin((i / 32) * TAU)] });
  // the name, on lit glass between finger bones
  for (const z of S.signs) { const x = S.back + 1.05; b.frame(frame(x, y + 2.35, z, Math.PI / 2)); b.box('iron', 0, 0, -0.03, 2.3, 0.5, 0.05); b.quad('name', [-1.1, -0.2, 0.0], [1.1, -0.2, 0.0], [1.1, 0.2, 0.0], [-1.1, 0.2, 0.0], [[0, 0], [1, 0], [1, 1], [0, 1]]); for (const s of [-1, 1]) { b.pipe('bone', [[s * 1.02, 1.35, 0], [s * 1.22, 0.8, 0.05], [s * 1.2, 0.1, 0.06], [s * 1.02, -0.18, 0.05]], (t) => 0.05 - 0.032 * t + 0.012 * Math.abs(Math.cos(t * 9)), [1, 1, 1], 8); } }
  b.frame(new THREE.Matrix4());
}

/** What all this is made of, besides the town's own materials. */
function stuffs(mats, anisotropy) {
  const tile = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy }, std = (o, p = {}) => weatherise(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), { snow: 0.5, porous: 0.5, ...p });
  const zigzag = picture(canvas(256, 256, (g) => { g.fillStyle = '#e4dcc6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#15110f'; for (const y of [-128, 0, 128, 256]) { g.beginPath(); for (const [i, x] of [0, 64, 128, 192, 256].entries()) g.lineTo(x, y + (i % 2 ? 64 : 0)); for (const [i, x] of [256, 192, 128, 64, 0].entries()) g.lineTo(x, y + 64 + (i % 2 ? 64 : 0)); g.closePath(); g.fill(); } for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70, 55, 40, ${0.2 * noise(i, 3)})`; g.beginPath(); g.arc(noise(i, 1) * 256, noise(i, 2) * 256, 1 + 5 * noise(i, 4), 0, 7); g.fill(); } }), tile);
  const grain = tendons();
  const rubble = picture(canvas(256, 256, (g) => { g.fillStyle = '#1d1b19'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { const v = 60 + 90 * noise(i, 3), x = noise(i, 1) * 256, y = noise(i, 2) * 256, r = 4 + 6 * noise(i, 4); g.fillStyle = `rgb(${v}, ${v * 0.95}, ${v * 0.88})`; for (const dx of [0, x < 12 ? 256 : -256]) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k + noise(i, k + 9); g.lineTo(x + dx + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); } g.fill(); } } }), tile);
  const plate = picture(canvas(1024, 192, (g) => { g.fillStyle = '#f3e6c4'; g.fillRect(0, 0, 1024, 192); g.fillStyle = '#17110d'; g.font = '700 118px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CULVER STREET', 512, 102, 940); g.strokeStyle = '#17110d'; g.lineWidth = 7; g.strokeRect(12, 12, 1000, 168); }), { anisotropy });
  const dial = picture(canvas(256, 256, (g) => { g.fillStyle = '#efe4c8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1a1410'; for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate((i / 12) * TAU); g.fillRect(-4, -118, 8, i % 3 ? 18 : 32); g.restore(); } }), { anisotropy }), time = { value: 0 };
  return { time, ...mats,
    zigzag: std({ map: zigzag, roughness: 0.28 }, { snow: 0 }), stones: std({ map: rubble, bumpMap: rubble, bumpScale: 3, roughness: 0.95 }, { snow: 0.75 }),
    bone: std({ color: SAVED ? 0xb8ab98 : 0x8a7f72, bumpMap: grain, bumpScale: 2, roughness: 0.34, metalness: 0.42 }), hoop: std({ color: 0x8a7f72, bumpMap: grain, bumpScale: 2, roughness: 0.38, metalness: 0.4, emissive: 0x120a06, emissiveIntensity: 0.6 }, { snow: 0 }), flesh: std({ color: 0x5b4d4a, bumpMap: grain, bumpScale: 5, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide, emissive: 0x0c1614, emissiveIntensity: 0.5 }, { snow: 0 }), bulb: std({ color: 0xd9a648, roughness: 0.35, emissive: 0xc06a18, emissiveIntensity: 0.8 }, { snow: 0 }),
    skin: std({ color: 0x4a3b3a, bumpMap: grain, bumpScale: 4, roughness: 0.3, metalness: 0.2, side: THREE.DoubleSide }), shell: std({ color: 0x5d5651, bumpMap: grain, bumpScale: 4, roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide }), womb: std({ color: 0x8a1c12, roughness: 0.4, side: THREE.DoubleSide, emissive: 0xff2a0c, emissiveIntensity: 0.22 }, { snow: 0 }),
    drape: std({ roughness: 0.78, side: THREE.DoubleSide }, { snow: 0, porous: 0.1 }), shade: std({ side: THREE.DoubleSide, roughness: 0.8, emissive: 0xff9a40, emissiveIntensity: 0.9 }, { snow: 0 }), dial: std({ map: dial, emissiveMap: dial, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.3 }, { snow: 0 }), name: std({ map: plate, emissiveMap: plate, emissive: 0xffe2b0, emissiveIntensity: 0.55, roughness: 0.3 }, { snow: 0 }),
    static: new THREE.ShaderMaterial({ uniforms: { uTime: time }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uTime; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } void main(){ vec2 p = floor(vUv * vec2(150., 110.)); float t = floor(uTime * 24.), n = h(p + mod(t, 61.) * 7.3); n = mix(n, 1., .35 * smoothstep(.06, .0, abs(fract(vUv.y + uTime * .13) - .5))); vec2 e = smoothstep(vec2(0.), vec2(.07), vUv) * smoothstep(vec2(1.), vec2(.93), vUv); gl_FragColor = vec4(vec3(.62, .78, 1.) * n * n * 2.6 * e.x * e.y, 1.); }' }),
  };
}

export class RailwayView {
  /** `add(object, x, z, radius, reach)`: hands a piece to the town, which shows it when it is near. `plan`: town.grounds. */
  constructor(plan, mats, add, { scene, anisotropy = 4 }) {
    const all = stuffs(mats, anisotropy), LONG = 48; this.time = all.time; this.tunnel = [];
    for (let z = 0; z < LINE.long; z += LONG) {
      const z1 = Math.min(LINE.long, z + LONG), [x, y] = LINE.put(0, (z + z1) / 2), deep = under(z) && under(z1), b = new Batch(); rails(b, z, z1); for (const c of plan.crossings) if (c.z0 >= z && c.z0 < z1) crossing(b, c); const o = still(b.build(all, { castShadow: false }));
      if (deep) { scene.add(o); this.tunnel.push(o); } else add(o, x, y, LONG / 2 + 2);
    }
    for (let [z, end] = [LINE.tunnel[0] - 0.2, LINE.tunnel[1] + 0.2]; z < end; z += LONG) { const o = still(bore(z, Math.min(end, z + LONG)).build(all, { castShadow: false })); scene.add(o); this.tunnel.push(o); }
    for (const o of this.tunnel) o.visible = false;
    // from outside, both ends are simply black, however misty it is
    const dark = new Batch(), hole = [[2.75, -0.6], [2.75, 2.4], ...Array.from({ length: 11 }, (_, i) => { const q = ((i + 1) / 12) * Math.PI; return [Math.cos(q) * 2.75, 2.4 + Math.sin(q) * 2.5]; }), [-2.75, 2.4], [-2.75, -0.6]]; for (const z of LINE.tunnel) { const q = z === LINE.tunnel[0] ? z - 0.3 : z + 0.3; dark.sheet('dark', [hole.map(([X, Y]) => at(X, railY(q) + Y, q)), hole.map(([X]) => at(X, railY(q) - 0.6, q))]); }
    this.dark = still(dark.build({ dark: new THREE.MeshBasicMaterial({ color: 0x020203, fog: false, side: THREE.DoubleSide }) }, { castShadow: false })); scene.add(this.dark);
    const b = new Batch(), small = new Batch(), p = LINE.platform, [x, z] = LINE.put(p.x, plan.platform.mid); this.y = plan.platform.y; station(b, small, this.y); add(still(b.build(all)), x, z, 25); add(still(small.build(all, { castShadow: false })), x, z, 25, 34);
    this.hands = [0.13, 0.22].map((long, i) => { const o = new THREE.Mesh(new THREE.BoxGeometry(i ? 0.012 : 0.02, long, 0.075).translate(0, long / 2 - 0.02, 0), all.void), at = new THREE.Group(); at.matrixAutoUpdate = false; at.matrix.copy(frame(STATION.back + 3.05, this.y + STATION.high - 1.02, STATION.clock.z)); at.add(o); add(at, x, z, 25, 30); return o; });
  }

  /** `riding`: whether somebody is on the train, and so may see the inside of the tunnel. */
  update(t, riding) { this.time.value = t % 1000; this.hands[1].rotation.z = t * 0.5; this.hands[0].rotation.z = 1 + t * 0.0417; for (const o of this.tunnel) o.visible = riding; this.dark.visible = !riding; }
}

/** The station's lights, for the town's list of small fires. */
export const stationLights = (y) => STATION.lights.map(({ x, z, up, power, tint }) => { const [X, Z] = LINE.put(x, z); return { x: X, y: y + up, z: Z, power, tint }; });
