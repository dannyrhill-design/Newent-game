import * as THREE from 'three';
import { Kit, arc } from '../catacombs/kit.js';

/**
 * The old lift behind the great doorway of the Coffin Maker: a brass cage in a stone shaft, with its folding
 * gate, its dial, and the wheel and ropes above. Metres from the middle of the sill; -z goes in.
 */
export const LIFT = { w: 3.22, tall: 5, stands: { x: -0.78, z: -1.5, turn: 0.42 }, lamps: [{ x: 0, y: 2.75, z: -1.5, colour: [1, 0.66, 0.34], power: 4.2, reach: 6.5 }, { x: 0, y: 4.6, z: -0.5, colour: [0.5, 0.68, 1], power: 2.5, reach: 5 }] };
const OAK = [0.3, 0.17, 0.1], DARK = [0.16, 0.09, 0.06], BRASS = [0.5, 0.33, 0.13], OLD = [0.2, 0.14, 0.07], RED = [0.2, 0.012, 0.015], STONE = [0.26, 0.25, 0.27];

function car(k) {
  const W = 2.9, D = 2.7, H = 3.05, z0 = -0.3, z1 = z0 - D, zm = (z0 + z1) / 2, X = W / 2;
  // floor: boards round a red carpet with a brass strip
  k.box('oak', 0, -0.12, zm, W, 0.12, D, { t: DARK }); k.box('velvet', 0, 0, zm, W - 0.5, 0.014, D - 0.5, { t: RED }); for (const s of [-1, 1]) { k.box('brass', s * (X - 0.25), 0, zm, 0.03, 0.02, D - 0.5, { t: BRASS }); k.box('brass', 0, 0, zm + s * (D / 2 - 0.25), W - 0.5, 0.02, 0.03, { t: BRASS }); }
  for (let i = 0; i < 9; i++) k.box('brass', -X + 0.18 + (i * (W - 0.36)) / 8, -0.02, z0 + 0.1, 0.26, 0.03, 0.2, { t: OLD }); // the tread at the door
  // three walls: panelled below, brass lattice above, and a looking glass gone dark at the back
  const wall = (len, back) => {
    k.box('oak', 0, 0, 0, len, 0.16, 0.07, { t: DARK, c: 0.012 }); k.box('oak', 0, 0.16, -0.01, len, 0.92, 0.03, { t: OAK }); k.box('oak', 0, 1.08, 0.01, len, 0.07, 0.1, { t: DARK, c: 0.015 }); k.box('brass', 0, 1.15, 0.02, len, 0.02, 0.05, { t: BRASS });
    const n = Math.round(len / 0.55), w = len / n; for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * w; k.box('oak', x, 0.25, 0.012, w - 0.12, 0.72, 0.03, { t: DARK, c: 0.012 }); k.box('oak', x, 0.33, 0.03, w - 0.24, 0.56, 0.022, { t: OAK, c: 0.01 }); }
    const y0 = 1.17, y1 = H - 0.35, m = Math.round(len / 0.27), g = len / m; for (let i = 0; i <= m; i++) k.box('brass', -len / 2 + i * g, y0, 0, 0.014, y1 - y0, 0.014, { t: OLD });
    for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) { const h = (y1 - y0) / 4, x = -len / 2 + (i + 0.5) * g, y = y0 + (j + 0.5) * h; if (back && Math.abs(x) < 0.62) continue; k.tube('brass', arc(10, 0.1, 0, Math.PI * 2, x, y).map(([a, b]) => [a, b, 0]), 0.008, 5, { t: BRASS }); k.ball('brass', x, y, 0, 0.022, { t: BRASS, seg: 6 }); }
    if (back) { k.box('oak', 0, 1.2, 0.02, 1.2, 1.45, 0.05, { t: DARK, c: 0.015 }); k.box('gloss', 0, 1.27, 0.04, 1.04, 1.31, 0.02, { t: [0.03, 0.035, 0.04] }); k.tube('brass', [[-0.55, 1.24, 0.06], [-0.55, 2.61, 0.06], [0.55, 2.61, 0.06], [0.55, 1.24, 0.06]], 0.018, 6, { t: BRASS, closed: true }); }
    k.box('oak', 0, y1, 0, len, 0.12, 0.08, { t: DARK, c: 0.012 });
  };
  k.at({ z: z1 + 0.05 }, () => wall(W, true)); for (const s of [-1, 1]) k.at({ x: s * (X - 0.05), z: zm, ry: -s * Math.PI / 2 }, () => wall(D, false));
  // a bench at the back in buttoned velvet, and posts at the corners
  k.box('oak', 0, 0, z1 + 0.32, 1.9, 0.36, 0.42, { t: DARK, c: 0.015 }); k.box('velvet', 0, 0.36, z1 + 0.33, 1.94, 0.13, 0.46, { t: RED, c: 0.045 }); for (let i = 0; i < 7; i++) k.ball('brass', -0.81 + i * 0.27, 0.42, z1 + 0.565, 0.014, { t: BRASS, seg: 6 });
  for (const x of [-X + 0.06, X - 0.06]) for (const z of [z0 - 0.04, z1 + 0.06]) { k.lathe('brass', x, 0, z, [[0, 0], [0.085, 0], [0.085, 0.12], [0.05, 0.17], [0.045, 1.1], [0.065, 1.14], [0.045, 1.18], [0.04, H - 0.45], [0.075, H - 0.36], [0.06, H - 0.3], [0.06, H]], 10, { t: BRASS }); }
  // ceiling, with a ring of lamps; crown and dial over the door
  k.box('oak', 0, H, zm, W + 0.1, 0.1, D + 0.1, { t: DARK }); k.lathe('brass', 0, H - 0.09, zm, [[0.62, 0.09], [0.6, 0.03], [0.5, 0], [0.46, 0.03], [0.46, 0.09]], 28, { t: BRASS }); k.lathe('neon', 0, H - 0.05, zm, [[0, 0], [0.45, 0.0]], 24, { t: [0.9, 0.5, 0.2] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.ball('neon', Math.cos(a) * 0.55, H - 0.115, zm + Math.sin(a) * 0.55, 0.035, { t: [2.4, 1.4, 0.55], seg: 8 }); }
  k.box('oak', 0, H - 0.42, z0, W, 0.5, 0.1, { t: DARK, c: 0.02 }); k.box('brass', 0, H - 0.44, z0 + 0.03, W, 0.03, 0.12, { t: BRASS }); k.box('brass', 0, H + 0.08, z0 + 0.03, W + 0.06, 0.06, 0.14, { t: BRASS, c: 0.015 });
  k.at({ y: H + 0.14, z: z0 + 0.02 }, () => {
    k.cut('oak', [...arc(20, 0.72), [-0.72, 0], [0.72, 0]].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.01), 0.07, { t: DARK }); k.tube('brass', arc(24, 0.72).map(([x, y]) => [x, y, 0.07]), 0.028, 7, { t: BRASS }); k.tube('brass', arc(20, 0.46).map(([x, y]) => [x, y, 0.075]), 0.01, 5, { t: BRASS });
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.06 + (0.88 * i) / 8), c = Math.cos(a), s = Math.sin(a); k.tube(i > 6 ? 'neon' : 'brass', [[c * 0.52, s * 0.52, 0.08], [c * 0.64, s * 0.64, 0.08]], i > 6 ? 0.013 : 0.009, 5, { t: i > 6 ? [2.6, 0.12, 0.05] : BRASS }); } // it goes a long way down, and the last marks are red
    for (const s of [-1, 1]) { k.tube('brass', Array.from({ length: 26 }, (_, i) => { const a = i * 0.32, r = 0.26 * (1 - i / 29); return [s * (1.06 + Math.cos(a) * r - 0.05), 0.27 + Math.sin(a) * r, 0.03]; }), (q) => 0.022 - 0.01 * q, 6, { t: BRASS }); k.lathe('brass', s * (X - 0.02), 0, 0, [[0, 0], [0.07, 0], [0.05, 0.1], [0.09, 0.2], [0.03, 0.32], [0, 0.4]], 10, { t: BRASS }); }
  });
  // the assistant's lever, on its pillar
  k.at({ x: -1.12, z: z0 - 0.62, ry: 0.5 }, () => { k.lathe('brass', 0, 0, 0, [[0, 0], [0.13, 0], [0.12, 0.05], [0.05, 0.1], [0.045, 0.86], [0.07, 0.9], [0.07, 0.94], [0, 0.94]], 12, { t: BRASS }); k.at({ y: 1.02, rx: Math.PI / 2 }, () => { k.rod('brass', 0, -0.05, 0, 0.17, 0.1, { t: OLD, seg: 22 }); }); k.tube('brass', [[0, 1.02, 0.06], [0.1, 1.2, 0.08], [0.13, 1.27, 0.08]], 0.014, 6, { t: BRASS }); k.ball('gloss', 0.14, 1.3, 0.08, 0.035, { t: [0.4, 0.02, 0.02], seg: 8 }); });
  // the ropes, the yoke they pull on, and the wheel far up
  k.box('iron', 0, H + 0.12, zm, W * 0.8, 0.16, 0.16, { t: [0.4, 0.38, 0.36] }); k.box('iron', 0, H + 0.12, zm, 0.16, 0.16, D * 0.85, { t: [0.4, 0.38, 0.36] }); for (const x of [-0.12, -0.04, 0.04, 0.12]) k.rod('iron', x, H + 0.2, zm, 0.012, 5.4, { t: [0.5, 0.46, 0.4], seg: 5 });
}
function shaft(k) {
  const X = 1.95, Z = -3.6, T = 9; const course = (w, f) => { for (let y = -0.2, j = 0; y < T; y += 0.42, j++) f(y, j, w); };
  course(X * 2, (y, j) => { const n = 5, w = (X * 2) / n; for (let i = 0; i < n; i++) { const g = 0.8 + 0.4 * k.r(); k.box('stone', -X + (i + (j % 2 ? 0.5 : 1)) * w - w / 2 + (j % 2 ? w / 2 : 0), y, Z, w - 0.02, 0.4, 0.16 + 0.05 * k.r(), { t: STONE.map((v) => v * g), c: 0.02 }); } });
  for (const s of [-1, 1]) course(3.6, (y, j) => { const n = 5, w = 3.7 / n; for (let i = 0; i < n; i++) { const g = 0.8 + 0.4 * k.r(); k.box('stone', s * X, y, -0.02 - (i + (j % 2 ? 0.75 : 0.5)) * w, 0.16 + 0.05 * k.r(), 0.4, w - 0.02, { t: STONE.map((v) => v * g), c: 0.02 }); } });
  for (const [a, b, c, d] of [[[-X, -0.3, Z - 0.05], [X, -0.3, Z - 0.05], [X, T, Z - 0.05], [-X, T, Z - 0.05]], [[-X - 0.05, -0.3, 0], [-X - 0.05, -0.3, Z], [-X - 0.05, T, Z], [-X - 0.05, T, 0]], [[X + 0.05, -0.3, Z], [X + 0.05, -0.3, 0], [X + 0.05, T, 0], [X + 0.05, T, Z]], [[-X, T, Z], [X, T, Z], [X, T, 0], [-X, T, 0]], [[-X, -0.3, 0], [X, -0.3, 0], [X, -0.3, Z], [-X, -0.3, Z]]]) k.quad('stone', a, b, c, d, { t: [0.02, 0.02, 0.022] });
  for (const s of [-1, 1]) { k.box('iron', s * 1.72, -0.2, -1.65, 0.09, T, 0.14, { t: [0.3, 0.27, 0.25] }); for (let y = 0.4; y < T; y += 1.4) k.box('iron', s * 1.8, y, -1.65, 0.16, 0.08, 0.3, { t: [0.3, 0.27, 0.25] }); }
}
/** The folding gate, as wide as it is when shut: drawn narrower to open it. */
function trellis(k, w, h) {
  const n = 9, d = w / n, rows = 5; for (let i = 0; i <= n; i++) k.box('brass', i * d, 0, 0, i % n ? 0.016 : 0.035, h, 0.024, { t: BRASS });
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const y0 = 0.12 + (j * (h - 0.24)) / rows, y1 = 0.12 + ((j + 1) * (h - 0.24)) / rows; for (const [a, b, z] of [[y0, y1, 0.014], [y1, y0, -0.014]]) k.tube('brass', [[i * d, a, z], [(i + 1) * d, b, z]], 0.008, 4, { t: OLD }); }
  k.ball('brass', 0.05, h * 0.38, 0.05, 0.035, { t: BRASS, seg: 8 });
}

function drawn(kit, mats) {
  const g = new THREE.Group(); for (const [stuff, p] of kit.parts) { const geo = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', p.pos, 3], ['normal', p.nor, 3], ['uv', p.uv, 2], ['color', p.col, 3]]) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), n)); geo.setIndex(p.idx); const m = new THREE.Mesh(geo, mats[stuff]); m.name = `lift-${stuff}`; g.add(m); } return g;
}

/** `mats`: the pubs' own materials. `gate(k)` folds the gate, from 0 shut to 1 open; `hand` is the pointer on the dial. */
export function lift(mats) {
  const group = new THREE.Group(), k = new Kit(7), t = new Kit(8), p = new Kit(9); group.name = 'lift'; shaft(k); car(k); trellis(t, 2.72, 2.6);
  p.tube('brass', [[0, -0.08, 0], [0, 0.58, 0]], (q) => 0.018 * (1 - 0.7 * q), 6, { t: BRASS }); p.ball('brass', 0, 0, 0, 0.045, { t: BRASS, seg: 8 });
  const fold = drawn(t, mats), hand = drawn(p, mats); fold.position.set(1.36, 0.01, -0.24); hand.position.set(0, 3.19, -0.17); hand.rotation.z = -1.35; group.add(drawn(k, mats), fold, hand);
  const gate = (q) => { fold.scale.x = -(1 - 0.88 * q); }; fold.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; Object.assign(o.material, { onBeforeCompile: mats.brass.onBeforeCompile, customProgramCacheKey: mats.brass.customProgramCacheKey }); } }); gate(0);
  return { group, gate, hand };
}
