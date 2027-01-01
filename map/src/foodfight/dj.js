import * as THREE from 'three';
import { box, join, orb, rod, turned } from './clay.js';
import { HALL } from './hall.js';
import { cel } from './toon.js';
import { TRex } from './trex.js';

/** DJ T-Rex (trex.js) at his decks, on the balcony over the throne. */
const PINK = '#ff3f9a', GOLD = '#ffc531', INK = '#1c1228', G = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }, put = (g, geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; };
export const BOOTH = { x: 0, z: -HALL.hz + 0.85, wide: 1.9 };
/** What the MC's welcome looks at. */
export const STAR = { x: 0, y: HALL.balcony + 2.15, z: BOOTH.z + 0.3 };
export class DJ {
  constructor() {
    const g = (this.group = new THREE.Group()), plain = cel(), glossy = cel({ shine: 0.9 }), bright = cel({ glow: 1.1, shine: 0.6 }); g.position.set(BOOTH.x, HALL.balcony, BOOTH.z);
    // the decks stand on the rail, with his name on the front of them in lights
    put(g, join(box(0, 1.16, 0.95, 2.9, 0.16, 0.8, INK), box(0, 0.62, 1.16, 2.9, 1.0, 0.24, '#3a1f66'), box(0, 1.25, 1.36, 2.96, 0.05, 0.05, GOLD), box(0, 0.16, 1.3, 2.96, 0.05, 0.05, GOLD), ...[-1, 1].map((s) => box(s * 1.72, 0.95, 0.9, 0.5, 1.8, 0.6, INK)), ...[-1, 1].flatMap((s) => [0.45, 1.0, 1.5].map((y) => turned([[0, 0], [0.05, 0.03], [0.17, 0.06], [0.19, 0.04]], y > 1.3 ? GOLD : PINK, 16).rotateX(Math.PI / 2).translate(s * 1.72, y, 1.19)))), plain);
    const word = (t, y, h) => { const L = { D: ['110', '101', '101', '101', '110'], J: ['001', '001', '001', '101', '010'], T: ['111', '010', '010', '010', '010'], R: ['110', '101', '110', '101', '101'], E: ['111', '100', '110', '100', '111'], X: ['101', '101', '010', '101', '101'], '-': ['000', '000', '111', '000', '000'], ' ': ['0', '0', '0', '0', '0'] }, p = []; let x = 0; for (const c of t) { L[c].forEach((row, j) => [...row].forEach((v, i) => v === '1' && p.push([x + i, 4 - j]))); x += L[c][0].length + 1; } return p.map(([a, b]) => orb((a - (x - 2) / 2) * h, y + b * h, 1.29, h * 0.43, GOLD)); }; put(g, join(...word('DJ T-REX', 0.38, 0.088)), bright);
    // two turntables, tipped towards the hall so that it can see them, a mixer between, and his computer behind that
    const SILVER = '#d5d8e6', STEEL = '#8d92ab'; this.records = [-1, 1].map((s) => { const d = G(g, s * 0.84, 1.35, 1.0); d.rotation.x = 0.5; put(d, join(box(0, 0, 0, 0.92, 0.09, 0.74, SILVER), box(0, -0.05, 0, 0.86, 0.03, 0.68, INK), turned([[0, 0.046], [0.335, 0.046], [0.335, 0.07], [0, 0.07]], STEEL, 32, -0.09), turned([[0, 0.046], [0.05, 0.046], [0.05, 0.095], [0, 0.095]], STEEL, 16, 0.35, 0, -0.24), rod([[0.35, 0.1, -0.24], [0.36, 0.105, 0.02], [0.3, 0.1, 0.17], [0.2, 0.09, 0.2]], 0.014, '#ffffff', 14, 6), box(0.185, 0.09, 0.205, 0.07, 0.025, 0.04, INK), box(0.4, 0.055, 0.12, 0.035, 0.03, 0.3, INK), box(0.4, 0.075, 0.1, 0.06, 0.02, 0.035, '#ffffff'), turned([[0, 0.046], [0.04, 0.046], [0.04, 0.06], [0, 0.06]], PINK, 14, -0.4, 0, 0.3)), glossy); const q = G(d, -0.09, 0.07, 0); put(q, join(turned([[0, 0], [0.315, 0], [0.315, 0.012], [0, 0.014]], '#1b1524', 36), ...[0.27, 0.225, 0.18].map((r) => turned([[r + 0.007, 0.0135], [r, 0.0135]], '#5b5070', 36)), turned([[0.125, 0.016], [0, 0.016]], s > 0 ? PINK : '#3fd0ff', 24), box(0.06, 0.018, 0, 0.1, 0.004, 0.035, '#ffffff'), turned([[0, 0.016], [0.012, 0.016], [0.012, 0.04], [0, 0.04]], '#ffffff', 8), box(0.22, 0.016, 0, 0.13, 0.004, 0.02, '#cfc6e6')), glossy); return q; });
    { const m = G(g, 0, 1.33, 1.08); m.rotation.x = 0.5; put(m, join(box(0, 0, 0, 0.6, 0.1, 0.56, '#2c2640'), ...[-0.2, -0.07, 0.07, 0.2].flatMap((x, i) => [-0.19, -0.08].map((z) => turned([[0, 0.05], [0.026, 0.05], [0.022, 0.085], [0, 0.085]], [PINK, GOLD, '#3fd0ff', '#6ee06a'][i], 12, x, 0, z))), ...[-0.13, 0.13].flatMap((x) => [box(x, 0.052, 0.09, 0.02, 0.006, 0.2, '#8d92ab'), box(x, 0.065, 0.06 + x * 0.3, 0.06, 0.03, 0.035, '#ffffff')])), glossy); }
    { const c = G(g, 0, 1.3, 0.72); put(c, join(box(0, 0, 0, 0.58, 0.025, 0.36, SILVER)), glossy); const lid = G(c, 0, 0.01, 0.18); lid.rotation.x = 0.2; put(lid, join(box(0, 0.19, 0, 0.58, 0.38, 0.02, SILVER), box(0, 0.19, -0.011, 0.54, 0.34, 0.004, '#9adfff')), glossy); put(lid, join(...[[-0.05, 0.245, 0.5], [0, 0.265, 0], [0.05, 0.245, -0.5]].map(([x, y, a]) => orb(0, 0, 0, 0.018, GOLD, 0.042, 0.006).rotateZ(a).translate(x, y, 0.012)), orb(0, 0.165, 0.012, 0.04, GOLD, 0.05, 0.006)), bright); } // his footprint, in lights, on the lid
    this.him = new TRex(); this.him.root.scale.setScalar(1.16); this.him.root.position.set(0, 0.3, 0.3); g.add(this.him.root);
  }
  /** `beat`: the kick, 0 to 1. `greet`: he has just been announced, and answers. */
  update(dt, T, beat = 0, greet = false) { this.him.update(dt, T, beat, greet); this.records.forEach((q, i) => { q.rotation.y = -T * 3.4 - (i ? 0.7 * Math.sin(T * 9) : 0); }); }
}
