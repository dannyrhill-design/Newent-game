import * as THREE from 'three';
import { inForest } from '../world/forest.js';
import { CHUNK } from '../world/town.js';
import { Batch } from './batch.js';
import { building, barrier, column, prop } from './estate.js';

const JUNK = /^(bags|crates|pallets|trolley|sofa|pram|mattress|drums|cones|boxes|barrel)$/; // what is cleared away when the town is saved
import { ironLamp, car } from './props.js';
import { ivy } from './vegetation.js';
import { mirrored } from '../fx/water.js';
import { groundTile, coarseTile, kerbs, markings } from './ground.js';

const TILE = 32, ROUGH = 128;

/** Hand every patch of the town to the stream: ground, houses and gardens, greenery, litter. */
export function fillStream(stream, { town, terrain, mats, signs, plates, gltf, far, plants, kits }) {
  const { cx, cz, half } = terrain, bulbShape = new THREE.BoxGeometry(0.5, 0.05, 0.15), rust = new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: 0.7, metalness: 0.5 });
  for (let i = Math.floor((cx - half) / TILE) + 1; (i + 1) * TILE < cx + half; i++) for (let j = Math.floor((cz - half) / TILE) + 1; (j + 1) * TILE < cz + half; j++) {
    const x0 = i * TILE, z0 = j * TILE, x = x0 + TILE / 2, z = z0 + TILE / 2; if (terrain.beyond(x, z) > 26) continue;
    stream.add({ x, z, radius: 22, reach: Math.min(110, far * 0.7), make: function* () {
      const ground = yield* groundTile(terrain, mats.ground, x0, z0, TILE, Math.hypot(x, z) < 40 ? 0.4 : terrain.lake?.near(x, z, 20) ? 0.64 : 0.8), b = new Batch(); kerbs(b, terrain, x0, z0, TILE); markings(b, terrain, x0, z0, TILE); yield;
      const k = b.build(mats); k.traverse((o) => { o.castShadow = false; }); return [ground, k];
    } });
    if (terrain.beyond(x, z) < 14) stream.add({ x, z, radius: 22, reach: 48, make: function* () { return yield* kits.litter(i, j); } });
  }
  for (let x0 = cx - half; x0 < cx + half - 4; x0 += ROUGH) for (let z0 = cz - half; z0 < cz + half - 4; z0 += ROUGH) stream.add({ x: x0 + ROUGH / 2, z: z0 + ROUGH / 2, radius: 91, reach: far + 30, make: function* () { return [yield* coarseTile(terrain, mats.ground, x0, z0, ROUGH, 4)]; } });

  // trees in three tiers: whole ones close by, plainer ones beyond, then pictures of them
  const groves = new Map(); for (const c of town.chunks.values()) for (const t of c.trees) { const thick = inForest(t[0], t[1]), size = thick ? TILE / 2 : TILE, i = Math.floor(t[0] / size), j = Math.floor(t[1] / size), k = `${i},${j},${size}`; groves.has(k) ? groves.get(k).trees.push(t) : groves.set(k, { x: (i + 0.5) * size, z: (j + 0.5) * size, thick, trees: [t] }); } // smaller patches in the forest, where there are so many
  for (const { x, z, trees, thick } of groves.values()) for (const [tier, from, reach] of thick ? [[0, undefined, 1 + 5 * plants], [1, 1 + 5 * plants, 14 + 14 * plants], [2, 14 + 14 * plants, far]] : [[0, undefined, 2 + 8 * plants], [1, 2 + 8 * plants, 18 + 22 * plants], [2, 18 + 22 * plants, far]]) stream.add({ x, z, radius: thick ? 11 : 22, from, reach, make: function* () { return kits.trees(trees, tier).map(mirrored); } });

  // trees with faces, in smaller patches because the near ones are so detailed
  const S = 16, stands = new Map(); for (const t of town.faces) { t.ground = (x, z) => terrain.height(x, z); const i = Math.floor(t.x / S), j = Math.floor(t.z / S), k = `${i},${j}`; stands.has(k) ? stands.get(k).trees.push(t) : stands.set(k, { x: (i + 0.5) * S, z: (j + 0.5) * S, trees: [t] }); }
  for (const { x, z, trees } of stands.values()) for (const [tier, from, reach] of [[0, undefined, 3 + 4 * plants], [1, 3 + 4 * plants, 24], [2, 24, far]]) stream.add({ x, z, radius: 11, from, reach, make: function* () { return kits.living(trees, tier).map(mirrored); } });

  for (const p of town.flora.values()) for (const tall of [true, false]) stream.add({ x: (p.i + 0.5) * TILE, z: (p.j + 0.5) * TILE, radius: 22, reach: tall ? 34 + 26 * plants : 6 + 14 * plants, make: function* () { const out = yield* kits.flora(p, tall); return tall ? out.map(mirrored) : out; } });

  for (const c of town.chunks.values()) {
    // big things can be seen from as far as anything; small ones only from close by
    if (c.buildings.length || c.evergreens.length) stream.add({ x: c.x, z: c.z, radius: CHUNK * 0.72, reach: far, make: function* () {
      const b = new Batch(), green = []; b.small = new Batch(); // pipes, wires and lamps, drawn only from close by
      for (const p of c.buildings) { green.push(...building(b, p, signs)); yield; }
      const out = [b.build(mats)]; yield; { const s = b.small.build(mats, { castShadow: false }); s.userData.reach = 30; out.push(s); yield; } if (green.length) { out.push(ivy(green, plants * 0.7)); yield; }
      out.push(...kits.dark.trees(c.evergreens)); return out.map((o) => (o.userData.reach ? o : mirrored(o)));
    } });
    if (c.special) stream.add({ x: c.x, z: c.z, radius: CHUNK * 0.72, reach: far, make: function* () { return kits.giants(c.special).map(mirrored); } });
    if (c.barriers.length || c.hedges.length || c.cars.length || c.lamps.length || c.props.length) stream.add({ x: c.x, z: c.z, radius: CHUNK * 0.72, reach: Math.min(100, far * 0.62), make: function* () {
      const b = new Batch(), out = [], small = new Batch(); let n = 0;
      for (const q of c.barriers) { barrier(b, q); if (++n % 12 === 0) yield; }
      for (const q of c.props) { const put = () => prop(small, q, terrain, plates), moving = JUNK.test(q.kind) ? small.passing(put) : put(); if (moving?.length) out.push(...moving.map(mover(rust))); if (++n % 8 === 0) yield; }
      for (const l of c.lamps) {
        if (l.iron) { out.push(ironLamp(gltf, l)); l.top = l.y + 3.26; l.px = l.x; l.pz = l.z; continue; }
        const at = column(b, l); l.top = at.y; l.px = at.x; l.pz = at.z;
        if (l.glow !== 'dead') { l.bulb = new THREE.Mesh(bulbShape, new THREE.MeshBasicMaterial({ color: 0 })); l.bulb.position.copy(at); l.bulb.rotation.y = -Math.atan2(l.dz, l.dx); out.push(l.bulb); }
      }
      yield; for (const q of c.cars) out.push(car(gltf, terrain, q));
      out.push(b.build(mats), small.build(mats), ...kits.dark.hedges(c.hedges)); return out;
    }, gone: () => { for (const l of c.lamps) l.bulb = l.glass = null; } });
  }
}

/** Playground parts that go on moving with nobody there. */
const mover = (material) => (m) => {
  const o = new THREE.Mesh(m.geometry, material), hold = new THREE.Group(); hold.matrixAutoUpdate = false; hold.matrix.copy(m.frame); hold.add(o);
  o.position.set(m.x || 0, m.y, 0); o.castShadow = false; o.receiveShadow = true; o.userData.own = true;
  hold.userData.tick = (t) => { if (m.spin) o.rotation.y = t * 0.22 + Math.sin(t * 0.13) * 1.4; else o.rotation.x = Math.sin(t * 1.9 + m.phase) * (0.1 + 0.16 * Math.max(0, Math.sin(t * 0.07 + m.phase))); };
  return hold;
};
