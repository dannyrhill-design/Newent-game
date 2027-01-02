import * as THREE from 'three';
import { ball, bone, box, decal, join, less, melt, orb, paint, rod, skin, turned } from './clay.js';
import { cel, painted } from './toon.js';
import { bones, bright, eye, faced, hand, looks, put as lay, reach } from './people.js';

/**
 * DJ T-Rex, drawn with the kind permission of the man himself: orange mirrored sunglasses, short dark hair, a day's stubble, and a white
 * suit with black satin lapels. His left arm is a man's; his right is a tyrannosaur's, 24 inches from shoulder to claw.
 * `made()` is the whole of him, down to his shoes (the films want him too); his right is at -x.
 */
const TAU = Math.PI * 2, SKIN = '#ffd3ba', STUBBLE = '#cfa797', GREY = '#b5a19b', HAIR = '#2b1b18', FADE = '#6a5850', WHITE = '#fbfaff', BLACK = '#16131c', GOLD = '#ffc531', GREEN = '#4fb865', DARK = '#237a48', PALE = '#e6e6a4', CLAW = '#f7efd6';
// a little light of his own, so that he stands out when the hall goes dark
const satin = cel({ shine: 0.16, glow: 0.06 }), plain = cel({ glow: 0.06 }), glossy = cel({ shine: 0.7, glow: 0.06 }), put = (g, geo, m = plain) => lay(g, geo, m);
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), both = (f) => [-1, 1].map(f), A_ = new THREE.Color(), B_ = new THREE.Color(), mix = (a, b, k) => `#${A_.set(a).lerp(B_.set(b), clamp(k, 0, 1)).getHexString()}`;
/** Metres: shoulder to elbow and elbow to wrist, for the arm of each side; the claw adds the rest of the 0.61. */
export const ARMS = { left: [0.31, 0.28], right: [0.2, 0.2], claw: 0.21 };

/** A picture on his jacket, drawn in metres: `w` by `h` about (x, y), y upwards. */
const cloth = (w, h, x, y, draw) => painted(Math.round(w * 1400), Math.round(h * 1400), (c) => { c.scale(1400, -1400); c.translate(w / 2 - x, -h / 2 - y); c.lineJoin = c.lineCap = 'round'; draw(c); });
const shape = (c, pts, fill, line = 0, ink = BLACK) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = ink; c.stroke(); } };
const FRONT = [0.44, 0.7, 0, 0.11], front = () => cloth(...FRONT, (c) => {
  c.fillStyle = WHITE; c.fillRect(-0.3, -0.3, 0.6, 0.8); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.strokeStyle = '#b9b3cf'; c.lineWidth = 0.004; c.beginPath(); c.moveTo(0.13, 0.17); c.quadraticCurveTo(0.1, 0.02, 0.12, -0.24); c.stroke(); c.restore(); }
  shape(c, [[-0.085, 0.47], [0.085, 0.47], [0, 0.07]], '#ffffff'); shape(c, [[0, 0.07], [0.1, -0.26], [-0.1, -0.26]], BLACK); // the shirt, and the trousers below the one button
  shape(c, [[-0.02, 0.405], [0.02, 0.405], [0.013, 0.37], [0.027, 0.14], [0, 0.085], [-0.027, 0.14], [-0.013, 0.37]], BLACK); shape(c, [[-0.0235, 0.235], [0.0235, 0.235], [0.0245, 0.222], [-0.0245, 0.222]], GOLD); c.strokeStyle = '#5a5470'; c.lineWidth = 0.004; c.beginPath(); c.moveTo(0.006, 0.36); c.lineTo(0.012, 0.25); c.stroke();
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); shape(c, [[0.066, 0.47], [0.1, 0.47], [0.125, 0.335], [0.178, 0.352], [0.15, 0.24], [0.002, 0.045], [0.001, 0.085]], BLACK, 0.005); shape(c, [[0.085, 0.4], [0.096, 0.4], [0.088, 0.22], [0.05, 0.125]], '#4b4660'); c.strokeStyle = WHITE; c.lineWidth = 0.0035; c.beginPath(); c.moveTo(0.1, 0.345); c.lineTo(0.127, 0.335); c.stroke(); c.strokeStyle = BLACK; c.lineWidth = 0.011; c.beginPath(); c.moveTo(0.0, 0.05); c.quadraticCurveTo(0.035, -0.12, 0.1, -0.26); c.stroke(); shape(c, [[0.1, -0.04], [0.185, -0.028], [0.187, -0.055], [0.102, -0.067]], BLACK); c.restore(); }
  shape(c, [[0.13, 0.215], [0.19, 0.225], [0.192, 0.208], [0.132, 0.198]], BLACK); shape(c, [[0.137, 0.216], [0.143, 0.25], [0.158, 0.226], [0.17, 0.256], [0.184, 0.224]], BLACK); c.fillStyle = GOLD; c.strokeStyle = BLACK; c.lineWidth = 0.004; c.beginPath(); c.arc(0.006, 0.048, 0.0125, 0, TAU); c.fill(); c.stroke();
});
/** A great black three-toed footprint across his back. */
const back = () => cloth(0.36, 0.4, 0, 0.16, (c) => { for (const [x, y, a] of [[-0.115, 0.235, 0.62], [0, 0.305, 0], [0.115, 0.235, -0.62]]) { c.save(); c.translate(x, y); c.rotate(a); shape(c, [[-0.018, -0.1], [-0.034, -0.03], [0, 0.05], [0.034, -0.03], [0.018, -0.1]], BLACK); c.restore(); } shape(c, [[-0.06, 0.13], [0, 0.175], [0.06, 0.13], [0.035, 0.03], [0, 0.0], [-0.035, 0.03]], BLACK); });
/** open: half a smile. shut: shouting along. smug: a grin. */
const mouth = () => looks(256, 160, (c, k) => {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#4a1a1c'; c.lineWidth = 9; const lower = (y) => { c.strokeStyle = '#d98a7c'; c.lineWidth = 13; c.beginPath(); c.moveTo(96, y); c.quadraticCurveTo(130, y + 10, 166, y - 2); c.stroke(); };
  if (k === 'open' || k === 'hurt') { lower(106); c.strokeStyle = '#4a1a1c'; c.lineWidth = 10; c.beginPath(); c.moveTo(50, 70); c.quadraticCurveTo(128, 106, 210, 58); c.stroke(); return; }
  const d = k === 'shut' ? 142 : 116; c.beginPath(); c.moveTo(40, 48); c.quadraticCurveTo(128, 72, 216, 42); c.bezierCurveTo(206, d, 160, d + 8, 128, d + 8); c.bezierCurveTo(92, d + 8, 52, d, 40, 48); c.closePath(); c.fillStyle = '#6a1018'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f2788a'; c.beginPath(); c.ellipse(128, d + 6, 52, 26, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(30, 30); c.lineTo(226, 30); c.lineTo(206, 82); c.quadraticCurveTo(128, 98, 54, 82); c.fill(); c.restore(); c.stroke();
});

/** Dark, square sunglasses with mirrored lenses, orange going to yellow. They wrap a little round his face. */
function shades(head) {
  const ring = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), true, 'catmullrom', 0.35).getPoints(72).slice(0, -1).map((p) => new THREE.Vector2(p.x, p.y)), flip = (pts) => pts.map(([x, y]) => [-x, y]).reverse(), bent = (g, out) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) + 0.203, p.getZ(i) + out - 2.7 * p.getX(i) ** 2 + 0.1 * p.getY(i)); g.computeVertexNormals(); return g; };
  const half = [[0.03, 0.034], [0.064, 0.0375], [0.1, 0.0345], [0.108, 0.016], [0.1, -0.022], [0.078, -0.041], [0.048, -0.0405], [0.027, -0.022], [0.016, 0.003], [0.006, 0.0125]], lens = [[0.022, 0.024], [0.055, 0.0285], [0.091, 0.0255], [0.097, 0.011], [0.091, -0.019], [0.074, -0.0325], [0.05, -0.032], [0.034, -0.018], [0.0235, 0.004]], rim = new THREE.Shape(ring([...half, ...flip(half)])); rim.holes = [lens, flip(lens)].map((l) => new THREE.Path(ring(l)));
  lay(head, join(paint(bent(new THREE.ExtrudeGeometry(rim, { depth: 0.011, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 }), 0.181), '#3b3a42'), ...both((s) => rod([[s * 0.103, 0.222, 0.166], [s * 0.139, 0.22, 0.1], [s * 0.148, 0.214, 0.03], [s * 0.153, 0.196, -0.03]], (t) => 0.0078 - 0.0025 * t, '#3b3a42', 14, 6))), cel({ shine: 0.35, glow: 0.05 }));
  lay(head, join(...both((s) => paint(bent(new THREE.ShapeGeometry(new THREE.Shape(ring(s > 0 ? lens : flip(lens)))), 0.188), (x, y) => mix('#ff3a10', '#ffc81e', 0.42 + (y - 0.203) * 13 + x * 2.2))), ...both((s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0.05, 0.026, 0, 0.066, 0.0265, 0, 0.056, -0.03, 0, 0.044, -0.027, 0].map((v, i) => (i % 3 ? v : v + (s > 0 ? 0 : -0.112))), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); return paint(bent(g, 0.1893), '#ffe48a'); })), cel({ shine: 0.3, glow: 0.3 }));
}

export function made() {
  const r = bones({ hip: 0.97, waist: 0.13, chest: 0.4, neck: 0.135, wide: 0.262, arm: ARMS.left, leg: [0.46, 0.45], apart: 0.1 });
  // the jacket
  const coat = melt([ball(0, 0.27, 0, 0.255, 0.215, 0.165), ball(0, 0.05, 0.005, 0.205, 0.2, 0.155), ball(0, -0.13, 0, 0.215, 0.12, 0.162), ...both((s) => ball(s * 0.235, 0.37, -0.005, 0.1, 0.085, 0.095))], 0.1); put(r.spine, skin(coat, 0.024, (x, y) => (y < -0.222 ? BLACK : WHITE)), satin); const cut = (tex, geo) => put(r.spine, geo, cel({ map: tex, glow: 0.06 })); cut(front(), decal(coat, FRONT[2], FRONT[3], FRONT[0], FRONT[1], { out: 0.005, n: 30 })); cut(back(), decal((x, y, z) => coat(-x, y, -z), 0, 0.16, 0.36, 0.4, { out: 0.005, n: 20 }).rotateY(Math.PI));
  put(r.spine, join(rod([[0.07, 0.45, 0.1], [0.108, 0.475, 0.02], [0.07, 0.505, -0.075], [0, 0.515, -0.1], [-0.07, 0.505, -0.075], [-0.108, 0.475, 0.02], [-0.07, 0.45, 0.1]], (t) => 0.026 + 0.008 * Math.sin(Math.PI * t), BLACK, 30)), glossy); put(r.spine, join(...both((s) => rod([[s * 0.09, 0.5, 0.04], [s * 0.066, 0.478, 0.105], [s * 0.034, 0.432, 0.158]], (t) => 0.021 * (1 - 0.45 * t), '#ffffff', 12)), orb(0, 0.437, 0.146, 0.02, BLACK, 0.024, 0.016)));
  // headphones, resting round his neck
  put(r.spine, join(rod([[-0.125, 0.475, 0.105], [-0.155, 0.53, 0.0], [-0.09, 0.565, -0.115], [0, 0.575, -0.14], [0.09, 0.565, -0.115], [0.155, 0.53, 0.0], [0.125, 0.475, 0.105]], 0.016, BLACK, 30), ...both((s) => [[0.062, 0.05, BLACK], [0.046, 0.064, GOLD], [0.03, 0.07, BLACK]].map(([a, h, c]) => paint(new THREE.CylinderGeometry(a, a, h, 22).rotateX(Math.PI / 2).rotateY(s * 0.35).translate(s * 0.13, 0.43, 0.165), c)))), glossy);
  put(r.body, skin(melt([ball(0, -0.01, 0, 0.18, 0.13, 0.145)], 0.03), 0.024, BLACK));
  // his head: a broad, open face with a strong jaw
  const f = melt([ball(0, 0.245, -0.015, 0.138, 0.15, 0.162), ball(0, 0.15, 0.03, 0.128, 0.15, 0.128), ...both((s) => ball(s * 0.068, 0.062, 0.035, 0.066, 0.055, 0.08)), ball(0, 0.026, 0.088, 0.062, 0.043, 0.058), ...both((s) => ball(s * 0.07, 0.13, 0.095, 0.05, 0.04, 0.045))], 0.055);
  const beard = (x, y, z) => { const a = Math.abs(x), edge = z > 0.06 ? 0.07 + 0.55 * Math.max(0, a - 0.045) : 0.17 + (0.06 - z) * 0.3, chin = (edge - y) / 0.022, lip = Math.min((0.12 - a * 0.25 - y) / 0.022, (y - 0.05) / 0.01, (0.078 - a) / 0.03); return clamp(Math.max(chin, z > 0.06 ? lip : 0), 0, 1) * (z < -0.06 ? 0 : 1); };
  put(r.head, skin(f, 0.0115, (x, y, z) => mix(mix(SKIN, STUBBLE, beard(x, y, z)), GREY, y < 0.035 ? beard(x, y, z) * 0.55 : 0))); put(r.head, skin(melt([bone([0, -0.17, -0.02], [0, 0.07, -0.005], 0.085, 0.082)], 0.02), 0.02, SKIN)); put(r.head, skin(melt([bone([0, 0.225, 0.145], [0, 0.145, 0.185], 0.015, 0.023), ...both((s) => ball(s * 0.02, 0.135, 0.17, 0.016, 0.014, 0.018))], 0.022), 0.0075, '#fdc9ae')); put(r.head, orb(0.0145, 0.163, 0.2, 0.0035, '#9a5a48'));
  put(r.head, join(...both((s) => [orb(s * 0.139, 0.175, -0.012, 0.016, SKIN, 0.042, 0.028), orb(s * 0.15, 0.178, -0.005, 0.007, '#e09a84', 0.024, 0.014)])));
  // dark hair, cropped very short, greying at the sides, over a rounded forehead
  const line = (x, y, z) => y - (z > 0.035 ? 0.255 : z > 0.0 ? 0.185 + (z / 0.035) * 0.07 : z > -0.05 ? 0.2 : 0.2 + (z + 0.05) * 1.1), crop = melt([ball(0, 0.25, -0.0165, 0.1435, 0.1545, 0.1665), less(line), less(ball(0, 0.235, 0.16, 0.118, 0.098, 0.1))], 0.03); crop.box = [-0.16, 0.05, -0.2, 0.16, 0.43, 0.17]; put(r.head, skin(crop, 0.0105, (x, y) => mix(FADE, HAIR, (y - 0.265) / 0.07)));
  const over = (x, z) => 0.25 + 0.1545 * Math.sqrt(Math.max(0, 1 - (x / 0.1435) ** 2 - ((z + 0.0165) / 0.1665) ** 2)), strand = (x, z) => rod([0, 0.5, 1].map((t) => { const a = x + 0.016 * t, b = z + 0.036 * t; return [a, over(a, b) + 0.0005 + 0.0035 * t, b]; }), (t) => 0.0075 * (1 - t) ** 0.8 + 0.001, HAIR, 5, 5); put(r.head, join(...[-0.08, -0.058, -0.036, -0.014, 0.008, 0.03, 0.052].flatMap((x, i) => [0.062 - Math.abs(x) * 0.45, 0.034, 0.006, -0.022, -0.05].map((z, k) => strand(x + (k % 2) * 0.011, z + (i % 2) * 0.012)))));
  // brown eyes, if you could see them
  const E = eye(['#2a1208', '#6b3a1c', '#b87a42']); r.eyes = both((s) => faced(r.head, f, E, s * 0.058, 0.203, 0.07, 0.066, { flip: s < 0 })).reverse(); put(r.head, join(...both((s) => rod([[s * 0.026, 0.25, 0.152], [s * 0.06, 0.264, 0.14], [s * 0.096, 0.25, 0.112]], (t) => 0.0085 * (1 - 0.45 * t), HAIR, 8)))); r.mouth = faced(r.head, f, mouth(), 0, 0.066, 0.098, 0.062, { out: 0.004 });
  shades(r.head);
  // legs: black, a white stripe down the side, and two-tone shoes
  for (const [i, s] of [[0, -1], [1, 1]]) { const L = r.legs[i]; put(L.a, join(skin(melt([bone([0, 0, 0], [0, -0.46, 0], 0.102, 0.072)], 0.02), 0.026, BLACK), rod([[s * 0.1, 0.0, 0], [s * 0.073, -0.47, 0]], 0.008, WHITE, 4))); put(L.b, join(turned([[0.07, 0.03], [0.07, -0.12], [0.08, -0.435], [0.07, -0.44]], BLACK, 18), rod([[s * 0.07, 0.0, 0], [s * 0.076, -0.4, 0]], 0.008, WHITE, 4))); put(L.h, join(skin(melt([bone([0, 0.0, -0.045], [0, -0.012, 0.19], 0.056, 0.043)], 0.02), 0.014, (x, y, z) => (z > 0.1 ? WHITE : BLACK)), box(0, -0.05, 0.07, 0.095, 0.014, 0.31, BLACK)), glossy); }
  // the left arm: his own
  { const A = r.arms[1]; put(A.a, skin(melt([bone([0, 0, 0], [0, -0.31, 0], 0.083, 0.062)], 0.02), 0.024, WHITE), satin); put(A.b, join(skin(melt([bone([0, 0, 0], [0, -0.215, 0], 0.062, 0.052)], 0.02), 0.022, WHITE), turned([[0.05, -0.248], [0.059, -0.246], [0.06, -0.205], [0.05, -0.2]], BLACK, 18), turned([[0.043, -0.272], [0.05, -0.27], [0.05, -0.245]], '#ffffff', 16), orb(0.052, -0.226, 0.026, 0.008, GOLD)), satin); put(A.h, hand(SKIN, 1, 1.08)); put(A.h, turned([[0.038, -0.005], [0.046, -0.002], [0.046, 0.014], [0.038, 0.018]], GOLD, 16), bright); }
  // the right arm: a tyrannosaur's, out of a sleeve cut to fit it
  { const A = r.arms[0], [u, v] = ARMS.right; A.b.position.y = -u; A.h.position.y = -v; const scales = (x, y, z) => (z > 0.022 ? PALE : Math.sin(y * 62 + Math.sin(x * 50) * 0.9) > 0.5 ? DARK : GREEN); put(A.a, join(skin(melt([bone([0, 0, 0], [0, -u * 0.72, 0], 0.083, 0.064)], 0.02), 0.022, WHITE), turned([[0.05, -u * 0.99], [0.068, -u * 0.97], [0.072, -u * 0.72], [0.06, -u * 0.7]], BLACK, 20), orb(-0.071, -u * 0.84, 0.0, 0.009, GOLD)), satin);
    put(A.b, skin(melt([ball(0, 0, 0, 0.056, 0.06, 0.056), bone([0, 0, 0], [0, -v, 0], 0.05, 0.034), ball(0, -0.06, -0.01, 0.052, 0.07, 0.05)], 0.03), 0.0135, scales), satin); put(A.h, skin(melt([ball(0, -0.025, 0, 0.042, 0.045, 0.034), ...both((s) => bone([s * 0.018, -0.04, 0], [s * 0.042, -0.115, 0.018], 0.023, 0.017)), bone([0.03, -0.01, 0], [0.056, -0.045, 0.012], 0.013, 0.008)], 0.022), 0.0095, (x, y, z) => (z > 0.026 ? PALE : GREEN)), glossy);
    put(A.h, join(...both((s) => rod([[s * 0.042, -0.112, 0.018], [s * 0.05, -0.16, 0.034], [s * 0.044, -ARMS.claw, 0.072]], (t) => 0.0165 * (1 - t) ** 0.75 + 0.0015, CLAW, 10, 8)), rod([[0.055, -0.042, 0.012], [0.068, -0.066, 0.026]], (t) => 0.007 * (1 - t) + 0.001, CLAW, 5, 6)), glossy); }
  return r;
}

const P = V(), Tip = V(), Palm = V();
/** One hand on the record, one claw on the fader. `update(dt, T, beat, greet)` as the decks' own; `move` ('decks', 'point' or 'up') takes the choice from him, for a film. */
export class TRex {
  constructor() { this.r = made(); this.root = this.r.root; this.up = 0; this.at = [V(-0.2, 0.1, 0.35), V(0.34, -0.1, 0.4)]; this.root.traverse((o) => { o.frustumCulled = false; }); }
  update(dt, T, beat = 0, greet = false, move = '') {
    if (move) greet = move === 'up';
    const { r } = this; this.up += ((greet ? 1 : 0) - this.up) * Math.min(1, dt * 8); const k = this.up, sway = Math.sin(T * 3.4), point = Math.max(0, Math.sin(T * 0.43) - 0.72) / 0.28, high = this.aim = move ? (this.aim ?? 0) + ((move === 'decks' ? 0 : 1) - (this.aim ?? 0)) * Math.min(1, dt * 9) : Math.max(k, Math.min(1, point * 3)); // now and then he points at the roof
    r.body.position.y = r.hip - 0.05 * beat; r.body.rotation.z = 0.035 * sway; r.spine.rotation.set(0.1 * (1 - high) + 0.05 * beat - 0.07 * high, 0.1 * Math.sin(T * 1.7) * (1 - k) - 0.14 * high, -0.05 * sway); r.head.rotation.set((0.16 + 0.05 * beat) * (1 - high) - 0.1 * high + 0.09 * beat, 0.24 * Math.sin(T * 0.85) * (1 - high) + 0.1 * high, 0.07 * sway);
    for (const L of r.legs) { const b = 0.24 * beat; L.a.rotation.set(-b, 0, L.s * 0.1 - r.body.rotation.z); L.b.rotation.x = b * 2; L.h.rotation.x = -b; }
    P.set(0.36 + 0.06 * Math.sin(T * 9), -0.14, 0.45).lerp(Tip.set(0.5, 0.8 + 0.13 * beat, 0.16), high); this.at[1].lerp(P, Math.min(1, dt * 14)); reach(r.arms[1], ARMS.left, this.at[1], Tip.set(0, -0.35, 1).lerp(Palm.set(0.12, 1, 0), high), Palm.set(0, -1, -0.2).lerp(V(0, 0, 1), high));
    P.set(-0.17 + 0.07 * Math.sin(T * 6.8), 0.17 + 0.05 * beat, 0.31).lerp(Tip.set(-0.42, 0.5 + 0.12 * beat, 0.26), k); const press = this.press, q = press ? press.k : 0; // one claw for the red button: { k: how far he is into it, to: where his wrist goes }
    if (press) { r.spine.rotation.x += (0.26 - r.spine.rotation.x) * q; r.spine.rotation.y += (0.1 - r.spine.rotation.y) * q; r.head.rotation.x += (0.3 - r.head.rotation.x) * q; r.root.updateWorldMatrix(true, true); P.lerp(r.spine.worldToLocal(Palm.copy(press.to)), q); }
    this.at[0].lerp(P, Math.min(1, dt * (press ? 30 : 14))); reach(r.arms[0], ARMS.right, this.at[0], Tip.set(0.1, -0.15 - 0.3 * beat, 1).lerp(Palm.set(-0.2, 1, 0.35 + 0.5 * Math.sin(T * 13)), k).lerp(Palm.set(-0.1, -1, 0.1), q), Palm.set(0, -1, 0).lerp(V(0, 0, 1), k));
    const wink = T % 4.1 < 0.13; for (const e of r.eyes) e.userData.look(wink ? 1 : 0); r.mouth.userData.look(greet ? 1 : high > 0.5 || beat > 0.72 ? 3 : 0);
  }
}
