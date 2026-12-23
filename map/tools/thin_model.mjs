/**
 * Thin out one mesh of a packed model, keeping its shape and texture mapping.
 * Usage: node tools/thin_model.mjs public/models/street_lamp_01/street_lamp_01_1k.json 0.16
 */
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';

const [, , file, keep] = process.argv, doc = JSON.parse(fs.readFileSync(file));
await S.ready;
const bin = Buffer.from(doc.buffers[0].uri.split(',')[1], 'base64'), out = [bin]; let end = bin.length;
const read = (i, T, n) => { const a = doc.accessors[i], v = doc.bufferViews[a.bufferView]; const at = (v.byteOffset || 0) + (a.byteOffset || 0); if (v.byteStride && v.byteStride !== n * T.BYTES_PER_ELEMENT) throw new Error('interleaved'); return new T(bin.buffer.slice(bin.byteOffset + at, bin.byteOffset + at + a.count * n * T.BYTES_PER_ELEMENT)); };
for (const m of doc.meshes) for (const p of m.primitives) {
  const acc = doc.accessors[p.indices], T = acc.componentType === 5125 ? Uint32Array : Uint16Array;
  const idx = new Uint32Array(read(p.indices, T, 1)), pos = read(p.attributes.POSITION, Float32Array, 3), nor = read(p.attributes.NORMAL, Float32Array, 3), uv = read(p.attributes.TEXCOORD_0, Float32Array, 2);
  if (idx.length < 6000) continue;
  const n = pos.length / 3, attr = new Float32Array(n * 5); for (let i = 0; i < n; i++) attr.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5);
  const [thin, error] = S.simplifyWithAttributes(idx, pos, 3, attr, 5, [0.3, 0.3, 0.3, 0.6, 0.6], null, Math.floor((idx.length * keep) / 3) * 3, 0.02, []);
  const pad = (4 - (end % 4)) % 4, data = Buffer.from(new T(thin).buffer); out.push(Buffer.alloc(pad), data);
  doc.bufferViews.push({ buffer: 0, byteOffset: end + pad, byteLength: data.length, target: 34963 }); end += pad + data.length;
  doc.accessors.push({ bufferView: doc.bufferViews.length - 1, componentType: acc.componentType, count: thin.length, type: 'SCALAR' }); p.indices = doc.accessors.length - 1;
  console.log(m.name, idx.length / 3, '->', thin.length / 3, 'triangles, error', error.toFixed(4));
}
const all = Buffer.concat(out); doc.buffers[0] = { byteLength: all.length, uri: 'data:application/octet-stream;base64,' + all.toString('base64') };
fs.writeFileSync(file, JSON.stringify(doc));
