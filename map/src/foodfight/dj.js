import * as THREE from 'three';
import { box, join, orb, turned } from './clay.js';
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
    put(g, join(box(0, 1.16, 0.95, 2.9, 0.16, 0.8, INK), box(0, 0.62, 1.16, 2.9, 1.0, 0.24, '#3a1f66'), box(0, 1.25, 1.36, 2.96, 0.05, 0.05, GOLD), box(0, 0.16, 1.3, 2.96, 0.05, 0.05, GOLD), box(0, 1.27, 0.95, 0.5, 0.06, 0.6, '#3b3350'), ...[-1, 1].map((s) => box(s * 1.72, 0.95, 0.9, 0.5, 1.8, 0.6, INK)), ...[-1, 1].flatMap((s) => [0.45, 1.0, 1.5].map((y) => turned([[0, 0], [0.05, 0.03], [0.17, 0.06], [0.19, 0.04]], y > 1.3 ? GOLD : PINK, 16).rotateX(Math.PI / 2).translate(s * 1.72, y, 1.19)))), plain);
    const word = (t, y, h) => { const L = { D: ['110', '101', '101', '101', '110'], J: ['001', '001', '001', '101', '010'], T: ['111', '010', '010', '010', '010'], R: ['110', '101', '110', '101', '101'], E: ['111', '100', '110', '100', '111'], X: ['101', '101', '010', '101', '101'], '-': ['000', '000', '111', '000', '000'], ' ': ['0', '0', '0', '0', '0'] }, p = []; let x = 0; for (const c of t) { L[c].forEach((row, j) => [...row].forEach((v, i) => v === '1' && p.push([x + i, 4 - j]))); x += L[c][0].length + 1; } return p.map(([a, b]) => orb((a - (x - 2) / 2) * h, y + b * h, 1.29, h * 0.43, GOLD)); }; put(g, join(...word('DJ T-REX', 0.38, 0.088)), bright);
    this.records = [-1, 1].map((s) => { const q = G(g, s * 0.78, 1.26, 0.95); put(q, join(turned([[0, 0], [0.34, 0], [0.34, 0.02], [0, 0.025]], '#241a30', 28), turned([[0, 0.027], [0.12, 0.027]], s > 0 ? PINK : '#3fd0ff', 20), box(0.2, 0.028, 0, 0.14, 0.004, 0.02, '#6a5a80')), glossy); return q; });
    this.him = new TRex(); this.him.root.scale.setScalar(1.16); this.him.root.position.set(0, 0.3, 0.3); g.add(this.him.root);
  }
  /** `beat`: the kick, 0 to 1. `greet`: he has just been announced, and answers. */
  update(dt, T, beat = 0, greet = false) { this.him.update(dt, T, beat, greet); this.records.forEach((q, i) => { q.rotation.y = -T * 3.4 - (i ? 0.7 * Math.sin(T * 9) : 0); }); }
}
