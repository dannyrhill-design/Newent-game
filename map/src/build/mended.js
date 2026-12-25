// The birds of prey centre and the railway halt as they are once Newent is saved: fresh boards wherever there were holes.
// The fayre has a whole model of its own, `places/fair.json`, made by areas/src/fair.py.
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
  mesh() { paint ??= new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8a8a8a, roughness: 0.8 }); const m = new THREE.Mesh(mergeGeometries(this.list), paint); m.castShadow = m.receiveShadow = true; return m; }
}

/** New boards behind the old ones, in fresh paint, on top of a model that has holes in it. */
const boards = (across, x0, x1, y0, y1, z, colour) => { const k = new Kit(), n = Math.round((x1 - x0) / 0.22), w = (x1 - x0) / n; for (let i = 0; i < n; i++) across(k, x0 + w * (i + 0.5), (y0 + y1) / 2, z, w - 0.008, y1 - y0, new THREE.Color(colour).multiplyScalar(i % 3 ? 1 : 0.94)); return k; };
const upright = (k, x, y, z, w, h, c) => k.box(c, x, y, z, w, h, 0.03), side = (k, u, y, x, w, h, c) => k.box(c, x, y, u, 0.03, h, w);
const cage = (hx) => { const k = boards(upright, -hx, hx, 0.05, 2.35, -1.42, 0x6f9a70); for (const x of [-hx, hx]) k.list.push(...boards(side, -1.42, 1.2, 0.05, 2.3, x, 0x6f9a70).list); k.box(LEAF, 0, 2.62, 0, 2 * hx + 0.5, 0.05, 3.5, 0.1); return k; };

/** Puts all of that into what has been read of one place: `kit.of` is its models by name. */
export function mend(kit) {
  const { of } = kit, onto = (name, make) => { for (const n of [name, `${name}-far`]) of.get(n)?.add(make().mesh()); };
  onto('halt-platform', () => { const k = new Kit(); for (let i = 0; i < 20; i++) k.box(i % 2 ? 0xc9b392 : 0xc2aa86, -2.85 + i * 0.3, 0.925, 0, 0.292, 0.05, 2.9); return k; });
  onto('aviary-row', () => cage(4.5)); onto('aviary', () => cage(1.45)); onto('mews-hut', () => { const k = boards(upright, -2.9, 2.9, 0.05, 2.4, -1.9, 0x6f9a70); for (const x of [-2.9, 2.9]) k.list.push(...boards(side, -1.9, 1.9, 0.05, 2.35, x, 0x6f9a70).list); return k; });
}
