// Writes the game's five posies, drawn three times as finely, from dead to alive, for Blender.
//   node flowers.mjs OUT_FOLDER
// The game draws every petal from a formula (map/src/build/posy.js), so the films use the same formula with more points.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FINER = 3, STEPS = 28, KINDS = ['sunflower', 'carnation', 'rose', 'tulip', 'daffodil'];
const here = dirname(fileURLToPath(import.meta.url)), src = join(here, '../../map/src'), out = process.argv[2];
mkdirSync(out, { recursive: true });

const swap = (text, from, to) => { if (!text.includes(from)) throw new Error(`posy.js has changed, not found: ${from}`); return text.replace(from, to); };
let code = readFileSync(join(src, 'build/posy.js'), 'utf8');
code = swap(code, "import * as THREE from 'three';", 'class Geometry { setAttribute() {} setIndex() {} } class Mesh {}');
code = swap(code, "'../world/rng.js'", `'${pathToFileURL(join(src, 'world/rng.js'))}'`);
code = swap(code, 'const B = cross(A, R), spine', `n *= ${FINER}; m *= ${FINER}; const B = cross(A, R), spine`);
code = swap(code, 'sides = 7)', 'sides = 20)');
code = swap(code, 'g.sheet(119, 20,', 'g.sheet(476, 90,');
code = swap(code, 'g.sheet(48, 10,', 'g.sheet(192, 40,');
code = swap(code, 'g.sheet(12, 6,', 'g.sheet(48, 24,');
code = swap(code, 'const KINDS =', 'export const KINDS =');
code = swap(code, 'class Sheets {', 'export class Sheets {');
// `set` ends by handing the shape to three.js, which is not needed here
code = swap(code, 'const G = this.geometry; if (g.first)', 'return; const G = this.geometry; if (g.first)');
code = swap(code, 'this.geometry = new THREE.BufferGeometry(); this.mesh = new THREE.Mesh(this.geometry, material);', 'this.mesh = {};');
const file = join(out, 'posy-fine.mjs'); writeFileSync(file, code);
const { Posy } = await import(pathToFileURL(file));

for (const kind of KINDS) {
  const p = new Posy(kind, null, { life: 0, drop: 0.219 }), g = p.sheets, about = { kind, steps: STEPS + 1, points: g.n };
  writeFileSync(join(out, `${kind}-uv.bin`), new Float32Array(g.uv)); writeFileSync(join(out, `${kind}-idx.bin`), new Uint32Array(g.idx));
  const P = new Float32Array(g.n * 3 * (STEPS + 1)), C = new Float32Array(g.n * 3 * (STEPS + 1)); g.first = false;
  for (let i = 0; i <= STEPS; i++) { p.life = -1; p.set(i / STEPS); P.set(g.pos, i * g.n * 3); C.set(g.col, i * g.n * 3); }
  writeFileSync(join(out, `${kind}-pos.bin`), P); writeFileSync(join(out, `${kind}-col.bin`), C); writeFileSync(join(out, `${kind}.json`), JSON.stringify(about)); console.log(about);
}
