import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Soft shapes for the drawn world of the Food Fight: balls and bones that melt into one another, turned into
 * smooth meshes as the hall is made. Nothing here is a file; the whole cast comes out of these few functions.
 */
export const ball = (x, y, z, rx, ry = rx, rz = rx) => { const f = (p, q, r) => { const a = (p - x) / rx, b = (q - y) / ry, c = (r - z) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1; }; f.box = [x - rx, y - ry, z - rz, x + rx, y + ry, z + rz]; return f; };
/** Thick at one end, thin at the other. */
export const bone = (a, b, ra, rb = ra, flat = 1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = (b[2] - a[2]) / flat, l = dx * dx + dy * dy + dz * dz || 1e-9, f = (x, y, z) => { const px = x - a[0], py = y - a[1], pz = (z - a[2]) / flat, t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l)); return (Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - ra - (rb - ra) * t) * Math.min(1, flat); }; const m = Math.max(ra, rb); f.box = [0, 1, 2].map((i) => Math.min(a[i], b[i]) - m).concat([0, 1, 2].map((i) => Math.max(a[i], b[i]) + m)); return f; };
/** Cut one shape out of the rest. */
export const less = (f) => { const g = (x, y, z) => f(x, y, z); g.less = true; g.box = null; return g; };
/** All of them as one, blended over `k` metres. */
export const melt = (list, k = 0.04) => { const f = (x, y, z) => { let d = 1e9; for (const s of list) { const e = s(x, y, z); if (s.less) { const h = Math.max(0, k * 0.5 - Math.abs(-e - d)) / (k * 0.5); d = Math.max(d, -e) + h * h * k * 0.125; } else { const h = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - h * h * k * 0.25; } } return d; }; f.box = list.filter((s) => s.box).reduce((b, s) => b.map((v, i) => (i < 3 ? Math.min(v, s.box[i]) : Math.max(v, s.box[i]))), [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); return f; };

/** Skin over a shape, with cells `h` metres across; larger ones all round for a phone (`coarser`). */
let rough = 1; export const coarser = (k) => { rough = k; };
export function skin(f, h = 0.03, colour = null) {
  h *= rough;
  const o = f.box.slice(0, 3).map((v) => v - h * 2.5), n = [0, 1, 2].map((i) => Math.ceil((f.box[i + 3] - o[i]) / h + 3)), [X, Y, Z] = n, v = new Float32Array(X * Y * Z), at = (i, j, k) => i + X * (j + Y * k);
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) v[at(i, j, k)] = f(o[0] + i * h, o[1] + j * h, o[2] + k * h);
  const id = new Int32Array(X * Y * Z).fill(-1), pos = [], idx = [];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0; const e = (a, b) => { const p = v[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))], q = v[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]; if (p < 0 === q < 0) return; const t = p / (p - q); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; };
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) e(a, b); if (!c) continue; id[at(i, j, k)] = pos.length / 3; pos.push(o[0] + (i + sx / c) * h, o[1] + (j + sy / c) * h, o[2] + (k + sz / c) * h);
  }
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const a = v[at(i, j, k)] < 0, put = (p, q, r, s) => (a ? idx.push(p, q, r, p, r, s) : idx.push(p, r, q, p, s, r)); if (a !== v[at(i + 1, j, k)] < 0) put(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]); if (a !== v[at(i, j + 1, k)] < 0) put(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)]); if (a !== v[at(i, j, k + 1)] < 0) put(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]); }
  const nor = new Float32Array(pos.length), e = h * 0.5; for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; nor.set([a / l, b / l, c / l], i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return colour === null ? g : paint(g, colour);
}
const C = new THREE.Color();
/** One colour all over, or `f(x, y, z)` giving one for each point. */
export function paint(g, colour) { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { C.set(typeof colour === 'function' ? colour(p.getX(i), p.getY(i), p.getZ(i)) : colour); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
/** Several into one: positions, normals and colours, and nothing else. */
export function join(...list) { return mergeGeometries(list.flat(9).filter(Boolean).map((g) => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!/^(position|normal|color)$/.test(k)) q.deleteAttribute(k); if (!q.attributes.color) paint(q, '#fff'); return q; })); }
export const box = (x, y, z, w, h, d, c, turn = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (turn) g.rotateY(turn); return paint(g.translate(x, y, z), c); };
/** Turned on a lathe: [radius, height] from the bottom. */
export const turned = (shape, c, n = 20, x = 0, y = 0, z = 0) => paint(new THREE.LatheGeometry(shape.map(([r, h]) => new THREE.Vector2(r, h)), n).translate(x, y, z), c);
export const orb = (x, y, z, r, c, ry = r, rz = r) => paint(new THREE.SphereGeometry(1, 14, 10).scale(r, ry, rz).translate(x, y, z), c);
/** A rod bent through points, whose thickness is `r(t)`. */
export const rod = (pts, r, c, n = 24, m = 7) => { const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, n, 1, m, false), p = g.attributes.position, k = typeof r === 'function' ? r : () => r; for (let j = 0; j <= n; j++) { const q = curve.getPointAt(j / n), w = k(j / n); for (let i = 0; i <= m; i++) { const a = j * (m + 1) + i; p.setXYZ(a, q.x + (p.getX(a) - q.x) * w, q.y + (p.getY(a) - q.y) * w, q.z + (p.getZ(a) - q.z) * w); } } return paint(g, c); };
/** A picture laid on a shape, seen from the front (+z): what the eyes and mouths are drawn on. */
export function decal(f, x, y, w, h, { out = 0.006, from = 1.5, n = 12, turn = 0 } = {}) { const g = new THREE.PlaneGeometry(w, h, n, n), p = g.attributes.position; const c = Math.cos(turn), s = Math.sin(turn), off = new Set(); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), px = x + a * c - b * s, py = y + a * s + b * c; let z = from, d = 1; for (let k = 0; k < 60 && z > -from; k++) { d = f(px, py, z); if (d < 0.0008) break; z -= d * 0.8; } if (d > 0.012) { z = 0; off.add(i); } p.setXYZ(i, px, py, z + out); } if (off.size) { const t = [...g.index.array], keep = []; for (let i = 0; i < t.length; i += 3) if (![0, 1, 2].some((k) => off.has(t[i + k]))) keep.push(t[i], t[i + 1], t[i + 2]); g.setIndex(keep); } /* nothing hangs over the edge */ g.computeVertexNormals(); return g; }
