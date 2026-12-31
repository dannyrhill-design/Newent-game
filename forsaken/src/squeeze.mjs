/**
 * Packs the shapes in a .glb with meshoptimizer (EXT_meshopt_compression), after putting its corners in the best order for
 * the graphics card. Positions stay ordinary metres. Pictures are left alone; movements are packed too.
 * node squeeze.mjs in.glb out.glb
 */
import fs from 'node:fs'; import { createRequire } from 'node:module'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const at_ = createRequire(path.join(import.meta.dirname, '../../map/package.json')), { MeshoptEncoder: E } = await import(pathToFileURL(at_.resolve('meshoptimizer/encoder')).href); await E.ready;
const file = fs.readFileSync(process.argv[2]), jl = file.readUInt32LE(12), doc = JSON.parse(file.subarray(20, 20 + jl)), bin = file.subarray(28 + jl);
const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const read = (i) => { const a = doc.accessors[i], v = doc.bufferViews[a.bufferView], A = T[a.componentType], n = N[a.type], size = A.BYTES_PER_ELEMENT, step = v.byteStride || n * size, out = new A(a.count * n); for (let k = 0; k < a.count; k++) { const o = (v.byteOffset || 0) + (a.byteOffset || 0) + k * step; new Uint8Array(out.buffer).set(bin.subarray(o, o + n * size), k * n * size); } return out; };
const parts = [], views = [], accessors = [], moved = new Map(); let at = 0, plain = 0;
const raw = (bytes) => { while (at % 4) { parts.push(Buffer.alloc(1)); at++; } parts.push(Buffer.from(bytes)); views.push({ buffer: 0, byteOffset: at, byteLength: bytes.length }); at += bytes.length; return views.length - 1; };
const pack = (bytes, count, stride, mode, filter) => { const small = E.encodeGltfBuffer(bytes, count, stride, mode); while (at % 4) { parts.push(Buffer.alloc(1)); at++; } views.push({ buffer: 1, byteOffset: plain, byteLength: count * stride, ...(mode === 'ATTRIBUTES' && { byteStride: stride }), extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: at, byteLength: small.length, byteStride: stride, count, mode, ...(filter && { filter }) } } }); plain += (count * stride + 3) & ~3; parts.push(Buffer.from(small)); at += small.length; return views.length - 1; };
const acc = (view, count, extra) => { accessors.push({ bufferView: view, count, ...extra }); return accessors.length - 1; };
const wide = (d, n, w) => { const o = new d.constructor(d.length / n * w); for (let i = 0; i < d.length / n; i++) for (let c = 0; c < n; c++) o[i * w + c] = d[i * n + c]; return o; }, bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
for (const m of doc.meshes) for (const p of m.primitives) {
  const count = doc.accessors[p.attributes.POSITION].count, idx = Uint32Array.from(read(p.indices)), [remap, used] = E.reorderMesh(idx, true, true), out = {};
  for (const [k, i] of Object.entries(p.attributes)) {
    const a = doc.accessors[i], n = N[a.type], d = read(i), q = new d.constructor(used * n); for (let v = 0; v < count; v++) if (remap[v] !== 0xffffffff) for (let c = 0; c < n; c++) q[remap[v] * n + c] = d[v * n + c]; const same = { componentType: a.componentType, type: a.type, ...(a.normalized && { normalized: true }) };
    if (k === 'POSITION') { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; q.forEach((x, j) => { lo[j % 3] = Math.min(lo[j % 3], x); hi[j % 3] = Math.max(hi[j % 3], x); }); if (a.componentType === 5126) { const step = 2 ** -Math.floor(Math.log2(16000 / Math.max(...hi.map((h, c) => h - lo[c])))); for (let j = 0; j < q.length; j++) q[j] = Math.round(q[j] / step) * step; out[k] = acc(pack(E.encodeFilterExp(q, used, 12, 15, 'SharedComponent'), used, 12, 'ATTRIBUTES', 'EXPONENTIAL'), used, { ...same, min: lo.map((x) => x - 2 * step), max: hi.map((x) => x + 2 * step) }); } else out[k] = acc(pack(bytes(wide(q, 3, 4)), used, 8, 'ATTRIBUTES'), used, { ...same, min: lo, max: hi }); }
    else if (k === 'NORMAL') { const f = new Float32Array(used * 4); for (let v = 0; v < used; v++) for (let c = 0; c < 3; c++) f[v * 4 + c] = q[v * 3 + c] / 127; out[k] = acc(pack(E.encodeFilterOct(f, used, 4, 8), used, 4, 'ATTRIBUTES', 'OCTAHEDRAL'), used, same); }
    else { const size = q.BYTES_PER_ELEMENT * n, w = size % 4 ? wide(q, n, n + (4 - size % 4) / q.BYTES_PER_ELEMENT) : q; out[k] = acc(pack(bytes(w), used, (size + 3) & ~3, 'ATTRIBUTES'), used, same); }
  }
  for (const tg of p.targets ?? []) for (const [k, i] of Object.entries(tg)) { // face shapes: only the corners that move are listed
    const a = doc.accessors[i], { sparse, ...rest } = a; if (!sparse) { accessors.push({ ...rest, count: used }); tg[k] = accessors.length - 1; continue; }
    const get = (q, A, n) => { const v = doc.bufferViews[q.bufferView], o = (v.byteOffset || 0) + (q.byteOffset || 0), out = new A(sparse.count * n); new Uint8Array(out.buffer).set(bin.subarray(o, o + out.byteLength)); return out; }, id = get(sparse.indices, T[sparse.indices.componentType], 1), val = get(sparse.values, T[a.componentType], 3);
    const list = [...id].map((v, j) => [remap[v], j]).filter(([v]) => v !== 0xffffffff).sort((x, y) => x[0] - y[0]), I = new T[sparse.indices.componentType](list.map(([v]) => v)), V = new T[a.componentType](list.flatMap(([, j]) => [...val.subarray(j * 3, j * 3 + 3)]));
    accessors.push({ ...rest, count: used, sparse: { count: list.length, indices: { bufferView: raw(bytes(I)), componentType: sparse.indices.componentType }, values: { bufferView: raw(bytes(V)) } } }); tg[k] = accessors.length - 1;
  }
  const big = used > 65535, I = big ? idx : Uint16Array.from(idx); p.attributes = out; p.indices = acc(pack(bytes(I), idx.length, big ? 4 : 2, 'TRIANGLES'), idx.length, { componentType: big ? 5125 : 5123, type: 'SCALAR' });
}
const keep = (i) => { if (!moved.has(i)) { const a = doc.accessors[i], n = N[a.type], d = read(i), size = d.BYTES_PER_ELEMENT * n, { bufferView, byteOffset, count, ...rest } = a; moved.set(i, size % 4 === 0 && count > 8 ? acc(pack(bytes(d), count, size, 'ATTRIBUTES'), count, rest) : acc(raw(bytes(d)), count, rest)); delete views.at(-1).byteStride; } return moved.get(i); };
for (const s of doc.skins ?? []) s.inverseBindMatrices = keep(s.inverseBindMatrices);
for (const a of doc.animations ?? []) for (const s of a.samplers) { s.input = keep(s.input); s.output = keep(s.output); }
for (const i of doc.images ?? []) { const v = doc.bufferViews[i.bufferView]; i.bufferView = raw(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); }
while (at % 4) { parts.push(Buffer.alloc(1)); at++; }
doc.accessors = accessors; doc.bufferViews = views; doc.buffers = [{ byteLength: at }, { byteLength: plain, extensions: { EXT_meshopt_compression: { fallback: true } } }]; const need = ['KHR_mesh_quantization', 'EXT_meshopt_compression']; doc.extensionsUsed = [...new Set([...(doc.extensionsUsed ?? []), ...need])]; doc.extensionsRequired = [...new Set([...(doc.extensionsRequired ?? []), ...need])];
let j = Buffer.from(JSON.stringify(doc)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + at, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); const b = Buffer.alloc(8); b.writeUInt32LE(at, 0); b.write('BIN\0', 4);
fs.writeFileSync(process.argv[3], Buffer.concat([h, j, b, ...parts])); console.log(path.basename(process.argv[3]), Math.round((28 + j.length + at) / 1024), 'KB');
