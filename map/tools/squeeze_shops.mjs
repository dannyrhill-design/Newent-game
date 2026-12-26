/**
 * Make the packed shops small enough for the web: joins flat neighbours where nobody could
 * tell (`FINE` metres), then packs the shapes with meshoptimizer. `packed` in
 * src/build/props.js opens them again.
 *
 * Usage: node tools/squeeze_shops.mjs public/models/shops   (after tools/pack_shops.py, once)
 */
import fs from 'node:fs'; import path from 'node:path';
import { MeshoptEncoder as E } from 'meshoptimizer/encoder'; import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';
await E.ready; await S.ready; const dir = process.argv[2], FINE = +(process.argv[3] || 0.002), HEAD = 'data:application/octet-stream;base64,';
const T = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, one = { 5120: 127, 5121: 255, 5123: 65535 };
let all = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const doc = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (doc.extensionsUsed?.includes('EXT_meshopt_compression')) continue;
  const bin = Buffer.from(doc.buffers[0].uri.split(',')[1], 'base64'), accessors = [], views = [], parts = []; let at = 0, plain = 0, before = 0, after = 0;
  const read = (i) => { const a = doc.accessors[i], v = doc.bufferViews[a.bufferView], A = T[a.componentType], n = N[a.type], step = v.byteStride || n * A.BYTES_PER_ELEMENT, from = (v.byteOffset || 0) + (a.byteOffset || 0), out = new Float64Array(a.count * n), d = new DataView(bin.buffer, bin.byteOffset + from), get = { 5120: 'getInt8', 5121: 'getUint8', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType], k = a.normalized ? one[a.componentType] : 1; for (let j = 0; j < a.count; j++) for (let c = 0; c < n; c++) out[j * n + c] = d[get](j * step + c * A.BYTES_PER_ELEMENT, true) / k; return { n, count: a.count, data: out }; };
  const put = (bytes, count, stride, mode, filter, extra) => { const small = E.encodeGltfBuffer(bytes, count, stride, mode); while (at % 4) { parts.push(Buffer.alloc(1)); at++; } views.push({ buffer: 1, byteOffset: plain, byteLength: count * stride, ...(mode === 'ATTRIBUTES' && { byteStride: stride }), extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: at, byteLength: small.length, byteStride: stride, count, mode, ...(filter && { filter }) } } }); plain += (count * stride + 3) & ~3; parts.push(Buffer.from(small)); at += small.length; accessors.push({ bufferView: views.length - 1, count, ...extra }); return accessors.length - 1; };
  for (const m of doc.meshes) for (const p of m.primitives) {
    const q = Object.fromEntries(Object.entries(p.attributes).map(([k, i]) => [k, read(i)])), n = q.POSITION.count; let idx = Uint32Array.from(read(p.indices).data); before += idx.length / 3;
    const M = doc.materials[p.material], plainly = !M.normalTexture && !M.pbrMetallicRoughness?.baseColorTexture; // no picture, so no need to know where it goes
    const fine = M.name === 'gates' ? 8192 : 1024; // the doorway is one large picture, so where it goes matters more
    const pos = Float32Array.from(q.POSITION.data), W = 8, side = new Float32Array(n * W); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { side[i * W + c] = q.NORMAL.data[i * 3 + c]; side[i * W + 3 + c] = q.COLOR_0.data[i * 4 + c]; } for (let c = 0; c < 2; c++) side[i * W + 6 + c] = plainly ? 0 : q.TEXCOORD_0.data[i * 2 + c]; }
    [idx] = S.simplifyWithAttributes(idx, pos, 3, side, W, [0.004, 0.004, 0.004, 0.012, 0.012, 0.012, 0.004, 0.004], null, 0, FINE, ['ErrorAbsolute']); if (!idx.length) idx = Uint32Array.from(read(p.indices).data); after += idx.length / 3;
    const [remap, used] = E.reorderMesh(idx, true, true); const pick = (d, k, to = k) => { const o = new Float32Array(used * to); for (let i = 0; i < n; i++) if (remap[i] !== 0xffffffff) for (let c = 0; c < k; c++) o[remap[i] * to + c] = d[i * k + c]; return o; };
    const P = pick(q.POSITION.data, 3), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i++) { const v = Math.round(P[i] * 2048) / 2048; P[i] = v; lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }
    const Nn = pick(q.NORMAL.data, 3, 4), U = pick(q.TEXCOORD_0.data, 2).map((v) => (plainly ? 0 : Math.round(v * fine) / fine)), C = pick(q.COLOR_0.data, 4), col = new Uint8Array(used * 4); for (let i = 0; i < C.length; i++) col[i] = i % 4 === 3 ? 255 : Math.round(C[i] * 127) * 2;
    p.attributes = { POSITION: put(E.encodeFilterExp(P, used, 12, 16, 'SharedComponent'), used, 12, 'ATTRIBUTES', 'EXPONENTIAL', { componentType: 5126, type: 'VEC3', min: lo.map((v) => v - 1e-3), max: hi.map((v) => v + 1e-3) }), NORMAL: put(E.encodeFilterOct(Nn, used, 4, 7), used, 4, 'ATTRIBUTES', 'OCTAHEDRAL', { componentType: 5120, type: 'VEC3', normalized: true }), TEXCOORD_0: put(E.encodeFilterExp(U, used, 8, 16, 'SharedComponent'), used, 8, 'ATTRIBUTES', 'EXPONENTIAL', { componentType: 5126, type: 'VEC2' }), COLOR_0: put(col, used, 4, 'ATTRIBUTES', null, { componentType: 5121, type: 'VEC4', normalized: true }) };
    const wide = used > 65535, I = wide ? idx : Uint16Array.from(idx); p.indices = put(new Uint8Array(I.buffer, I.byteOffset, I.byteLength), idx.length, wide ? 4 : 2, 'TRIANGLES', null, { componentType: wide ? 5125 : 5123, type: 'SCALAR' });
  }
  const buf = Buffer.concat(parts); doc.accessors = accessors; doc.bufferViews = views; doc.buffers = [{ byteLength: buf.length, uri: HEAD + buf.toString('base64') }, { byteLength: plain, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  doc.extensionsUsed = [...new Set([...(doc.extensionsUsed || []), 'KHR_mesh_quantization', 'EXT_meshopt_compression'])]; doc.extensionsRequired = ['EXT_meshopt_compression', 'KHR_mesh_quantization']; const text = JSON.stringify(doc); fs.writeFileSync(path.join(dir, f), text); all += text.length;
  console.log(f, Math.round(text.length / 1024), 'KB;', Math.round(before), 'triangles down to', Math.round(after));
}
console.log(Math.round(all / 1024), 'KB of shapes');
