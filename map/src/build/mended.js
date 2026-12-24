// The fayre, the birds of prey centre and the railway halt as they are once Newent is saved: new stalls and a new marquee
// in place of the rotten ones, boxes of good onions where sacks had spilled, and fresh boards wherever there were holes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CREAM = 0xf6ecd6, WHITE = 0xf4f1e8, OAK = 0xb98a58, STRAW = 0xd8b878, LEAF = 0x4f8a4c, ONION = 0xc98a3c, RED = 0xc8352e, BLUE = 0x2f6fae, GOLD = 0xe0a52e;
let paint; // one plain painted finish for everything here; the colours are in the shapes

/** A handful of simple shapes, joined into one: x along the front, y up, z towards whoever is looking. */
class Kit {
  constructor() { this.list = []; }
  put(g, colour, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    const c = new THREE.Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.list.push(g); return this;
  }
  box(colour, x, y, z, w, h, d, ...turn) { return this.put(new THREE.BoxGeometry(w, h, d), colour, x, y, z, ...turn); }
  ball(colour, x, y, z, r) { return this.put(new THREE.SphereGeometry(r, 9, 6), colour, x, y, z); }
  /** Striped cloth between two edges, each given as [y, z], from x0 to x1. */
  cloth(colours, x0, x1, n, [ya, za], [yb, zb]) {
    const w = (x1 - x0) / n, long = Math.hypot(yb - ya, zb - za);
    for (let i = 0; i < n; i++) this.box(colours[i % colours.length], x0 + w * (i + 0.5), (ya + yb) / 2, (za + zb) / 2, w, 0.03, long, -Math.atan2(yb - ya, zb - za)); return this;
  }
  /** A box of onions, or of anything else that is round. */
  crate(x, y, z, colour = ONION, w = 0.56, d = 0.4) {
    for (const s of [-1, 1]) { this.box(STRAW, x, y + 0.1, z + (s * d) / 2, w, 0.2, 0.025); this.box(STRAW, x + (s * w) / 2, y + 0.1, z, 0.025, 0.2, d); } this.box(OAK, x, y + 0.03, z, w, 0.04, d);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) this.ball(colour, x + (i - 1.5) * w * 0.23, y + 0.18 + ((i * 3 + k) % 3) * 0.015, z + (k - 1) * d * 0.28, 0.064); return this;
  }
  mesh() { paint ??= new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8a8a8a, roughness: 0.8 }); const m = new THREE.Mesh(mergeGeometries(this.list), paint); m.castShadow = m.receiveShadow = true; return m; }
  model() { const o = new THREE.Group(); o.add(this.mesh()); o.updateMatrixWorld(true); return o; }
}

function stall(colour, goods) {
  const k = new Kit(), stripes = [colour, WHITE];
  for (const x of [-1.5, 1.5]) for (const [z, h] of [[-0.95, 2.3], [0.75, 2.45]]) k.box(WHITE, x, h / 2, z, 0.08, h, 0.08);
  k.box(CREAM, 0, 1.1, -0.95, 3, 2.2, 0.04); for (const x of [-1.5, 1.5]) k.box(CREAM, x, 0.5, -0.1, 0.04, 1, 1.7);
  for (let i = 0; i < 10; i++) k.box(i % 2 ? WHITE : colour, -1.35 + i * 0.3, 0.45, 0.75, 0.29, 0.9, 0.04); k.box(OAK, 0, 0.93, 0.6, 3.1, 0.06, 0.62); k.box(OAK, 0, 1.45, -0.8, 2.8, 0.04, 0.3);
  k.cloth(stripes, -1.65, 1.65, 10, [2.4, -1.05], [2.85, -0.1]).cloth(stripes, -1.65, 1.65, 10, [2.85, -0.1], [2.4, 1.05]);
  for (let i = 0; i < 10; i++) k.box(stripes[i % 2], -1.485 + i * 0.33, 2.29, 1.05, 0.33, 0.22, 0.02); goods(k); return k.model();
}
const onions = (k) => { for (const x of [-1.1, -0.4, 0.35, 1.1]) k.crate(x, 0.96, 0.6, x > 0 ? 0xa8425c : ONION); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) k.ball(ONION, -1.2 + i * 0.4, 2.02 - j * 0.1, -0.72 + (j % 2) * 0.05, 0.055); };
const hoopla = (k) => { const c = [RED, BLUE, GOLD, LEAF]; for (let i = 0; i < 7; i++) { k.put(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 10), c[i % 4], -1.2 + i * 0.4, 1.11, 0.5 + (i % 2) * 0.2); k.ball(c[(i + 1) % 4], -1.2 + i * 0.4, 1.6, -0.8, 0.12); } for (let i = 0; i < 3; i++) k.put(new THREE.TorusGeometry(0.11, 0.012, 6, 18), WHITE, -0.9 + i * 0.9, 0.98, 0.8, Math.PI / 2); };
const teas = (k) => { for (let i = 0; i < 6; i++) k.put(new THREE.CylinderGeometry(0.05, 0.035, 0.08, 10), WHITE, -1.2 + i * 0.22, 1, 0.75).put(new THREE.CylinderGeometry(0.08, 0.06, 0.012, 12), WHITE, -1.2 + i * 0.22, 0.965, 0.75); for (const x of [0.35, 0.95]) { k.put(new THREE.CylinderGeometry(0.17, 0.15, 0.02, 14), WHITE, x, 0.98, 0.6); k.put(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 14), x < 0.5 ? 0xe8b0b8 : 0x8a5a36, x, 1.04, 0.6).ball(RED, x, 1.11, 0.6, 0.02); } k.put(new THREE.CylinderGeometry(0.13, 0.15, 0.4, 12), 0xc9a24a, -0.2, 1.16, 0.5); for (let i = 0; i < 6; i++) k.put(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 10), [BLUE, WHITE][i % 2], -1 + i * 0.4, 1.54, -0.8); };

/** A big striped tent, open along the front, with long tables inside. */
function marquee() {
  const k = new Kit(), stripes = [BLUE, WHITE], W = 4.6, D = 3.1, H = 2.2;
  k.cloth(stripes, -W, W, 14, [H, -D], [3.55, 0]).cloth(stripes, -W, W, 14, [3.55, 0], [H, D]);
  for (let i = 0; i < 14; i++) { const x = -W + (i + 0.5) * ((2 * W) / 14); k.box(stripes[i % 2], x, H / 2, -D, (2 * W) / 14, H, 0.03); k.box(stripes[i % 2], x, H - 0.13, D, (2 * W) / 14, 0.26, 0.03); }
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const z = -D + (i + 0.5) * ((2 * D) / 10), h = H + (3.55 - H) * (1 - Math.abs(z) / D); k.box(stripes[i % 2], s * W, h / 2, z, 0.03, h, (2 * D) / 10); }
  for (const x of [-W, -W / 3, W / 3, W]) k.box(WHITE, x, H / 2, D, 0.07, H, 0.07); for (const x of [-3, 0, 3]) { k.box(WHITE, x, 0.4, -1.4, 2.4, 0.8, 0.8); k.crate(x - 0.6, 0.8, -1.4).crate(x + 0.5, 0.8, -1.4, 0xa8425c); }
  for (const x of [-W, W]) { k.box(WHITE, x, 3.9, 0, 0.05, 0.8, 0.05); k.box(RED, x + 0.28, 4.12, 0, 0.55, 0.32, 0.02); } return k.model();
}

/** New boards behind the old ones, in fresh paint, on top of a model that has holes in it. */
const boards = (across, x0, x1, y0, y1, z, colour) => { const k = new Kit(), n = Math.round((x1 - x0) / 0.22), w = (x1 - x0) / n; for (let i = 0; i < n; i++) across(k, x0 + w * (i + 0.5), (y0 + y1) / 2, z, w - 0.008, y1 - y0, new THREE.Color(colour).multiplyScalar(i % 3 ? 1 : 0.94)); return k; };
const upright = (k, x, y, z, w, h, c) => k.box(c, x, y, z, w, h, 0.03), side = (k, u, y, x, w, h, c) => k.box(c, x, y, u, 0.03, h, w);
const cage = (hx) => { const k = boards(upright, -hx, hx, 0.05, 2.35, -1.42, 0x6f9a70); for (const x of [-hx, hx]) k.list.push(...boards(side, -1.42, 1.2, 0.05, 2.3, x, 0x6f9a70).list); k.box(LEAF, 0, 2.62, 0, 2 * hx + 0.5, 0.05, 3.5, 0.1); return k; };

/** Puts all of that into what has been read of one place: `kit.of` is its models by name. */
export function mend(kit) {
  const { of } = kit, renew = (name, make) => { if (of.has(name)) { of.set(name, make()); of.delete(`${name}-far`); } }, onto = (name, make) => { for (const n of [name, `${name}-far`]) of.get(n)?.add(make().mesh()); };
  renew('stall-onions', () => stall(LEAF, onions)); renew('stall-hoopla', () => stall(RED, hoopla)); renew('stall-teas', () => stall(BLUE, teas)); renew('marquee', marquee);
  renew('onion-heap', () => new Kit().crate(-0.35, 0, 0).crate(0.35, 0, 0.02, 0xa8425c).crate(0, 0.24, 0).model());
  onto('halt-platform', () => { const k = new Kit(); for (let i = 0; i < 20; i++) k.box(i % 2 ? 0xc9b392 : 0xc2aa86, -2.85 + i * 0.3, 0.925, 0, 0.292, 0.05, 2.9); return k; });
  onto('aviary-row', () => cage(4.5)); onto('aviary', () => cage(1.45)); onto('mews-hut', () => { const k = boards(upright, -2.9, 2.9, 0.05, 2.4, -1.9, 0x6f9a70); for (const x of [-2.9, 2.9]) k.list.push(...boards(side, -1.9, 1.9, 0.05, 2.35, x, 0x6f9a70).list); return k; });
}
