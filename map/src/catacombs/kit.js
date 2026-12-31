import { Matrix3, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three';
import { rng } from '../world/rng.js';

/**
 * Puts a room together out of simple shapes: boxes, turned pieces, mouldings, tubes, cloth. Everything of one stuff ends
 * up in one mesh, and things there are many of (`put`) are made once and drawn as instances. It only fills lists of
 * numbers, so rooms can be built and checked without a screen; `assemble.js` turns them into what the graphics card wants.
 *
 * Metres, y up; heights are given at the bottom of a thing. Stuffs are named in stuff.js; t is a tint, [r, g, b].
 */
class Mesh {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.n = 0; }
}
const WHITE = [1, 1, 1], V = new Vector3(), N = new Vector3(), A = new Vector3(), B = new Vector3(), C = new Vector3(), M = new Matrix4(), Q = new Matrix4(), NM = new Matrix3();
export const PROPS = {}; // things there are many of: name -> how it is made
export const prop = (name, make) => { PROPS[name] = make; };
/** A thing whose shape is read from a file, files/models/<name>.bin, and is all of one stuff. */
export const model = (name, stuff) => { PROPS[name] = Object.assign(() => {}, { model: name, stuff }); };

export class Kit {
  constructor(seed = 1) {
    this.r = rng(seed); this.parts = new Map(); this.props = new Map(); this.m = new Matrix4(); this.flip = false;
    this.lamps = []; this.flames = []; this.solids = []; this.pits = []; this.floors = []; this.waters = []; this.jets = []; this.acts = []; this.glows = []; this.moving = []; this.statues = []; this.shades = [];
  }

  // --- where things go
  /** Everything `f` makes is moved and turned: { x, y, z, ry, rx, rz, s, sx, sy, sz }. */
  at({ x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, sx = s, sy = s, sz = s }, f) {
    const was = this.m, flip = this.flip; M.makeRotationY(ry); if (rx) M.multiply(Q.makeRotationX(rx)); if (rz) M.multiply(Q.makeRotationZ(rz)); M.setPosition(x, y, z); if (sx !== 1 || sy !== 1 || sz !== 1) M.multiply(Q.makeScale(sx, sy, sz));
    this.m = was.clone().multiply(M); if (sx * sy * sz < 0) this.flip = !flip; const got = f(this); this.m = was; this.flip = flip; return got;
  }
  /** A point here, in the room's own metres. */
  here(x, y, z) { V.set(x, y, z).applyMatrix4(this.m); return { x: V.x, y: V.y, z: V.z }; }
  turned() { const e = this.m.elements; return Math.atan2(e[8], e[10]); }

  mesh(stuff) { let p = this.parts.get(stuff); if (!p) this.parts.set(stuff, (p = new Mesh())); return p; }
  /** One corner; the normal may be any length. `k`: how much light reaches it, 0 to 1. */
  v(p, x, y, z, nx, ny, nz, u, w, t = WHITE, k = 1) {
    V.set(x, y, z).applyMatrix4(this.m); N.set(nx, ny, nz).transformDirection(this.m); p.pos.push(V.x, V.y, V.z); p.nor.push(N.x, N.y, N.z); p.uv.push(u, w); p.col.push(t[0] * k, t[1] * k, t[2] * k); return p.n++;
  }
  tri(p, a, b, c) { if (this.flip) p.idx.push(a, c, b); else p.idx.push(a, b, c); }
  four(p, a, b, c, d) { this.tri(p, a, b, c); this.tri(p, a, c, d); }

  // --- shapes
  /** Four corners, anticlockwise as you look at it. `uv`: four pairs, or left out for metres. */
  quad(stuff, a, b, c, d, { t, uv, k } = {}) {
    const p = this.mesh(stuff); A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); const w = A.length(), h = B.length(); C.crossVectors(A, B); if (C.lengthSq() < 1e-12) C.crossVectors(A, B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])); const n = C.toArray(), q = uv || [[0, 0], [w, 0], [w, h], [0, h]], ks = k || [1, 1, 1, 1];
    const i = [a, b, c, d].map((e, j) => this.v(p, e[0], e[1], e[2], n[0], n[1], n[2], q[j][0], q[j][1], t, ks[j])); this.four(p, ...i);
  }

  /** A box standing at y, with its middle at x, z. `c`: how much is cut off its edges. `r`: turned about its own middle, [x, y, z]. */
  box(stuff, x, y, z, w, h, d, { t, c = 0, r, top, uv: us = 1 } = {}) {
    if (r) return this.at({ x, y: y + h / 2, z, rx: r[0], ry: r[1], rz: r[2] }, () => this.box(stuff, 0, -h / 2, 0, w, h, d, { t, c, top, uv: us }));
    const p = this.mesh(stuff), X = w / 2, Y = h / 2, Z = d / 2, cy = y + Y; c = Math.min(c, X * 0.8, Y * 0.8, Z * 0.8); const ox = x * 0.37 + z * 0.73 + y * 0.31;
    const face = (n, u, v, half, hu, hv) => { // u, v: the axes along the face; the grain of wood goes the long way
      const swap = hu > hv, a = hu - c, b = hv - c, put = (s, q) => { const e = [0, 1, 2].map((i) => n[i] * half + u[i] * a * s + v[i] * b * q), g = swap ? [q * b, s * a] : [s * a, q * b]; return this.v(p, x + e[0], cy + e[1], z + e[2], n[0], n[1], n[2], (g[0] + ox) * us, (g[1] + ox) * us, t); };
      const i = [put(-1, -1), put(1, -1), put(1, 1), put(-1, 1)]; this.four(p, ...i);
    };
    face([1, 0, 0], [0, 0, -1], [0, 1, 0], X, Z, Y); face([-1, 0, 0], [0, 0, 1], [0, 1, 0], X, Z, Y); face([0, 1, 0], [1, 0, 0], [0, 0, -1], Y, X, Z); if (!top) face([0, -1, 0], [1, 0, 0], [0, 0, 1], Y, X, Z); face([0, 0, 1], [1, 0, 0], [0, 1, 0], Z, X, Y); face([0, 0, -1], [-1, 0, 0], [0, 1, 0], Z, X, Y);
    if (c <= 0) return;
    const H = [X, Y, Z], O = [x, cy, z];
    for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; for (const si of [-1, 1]) for (const sj of [-1, 1]) { // the twelve edges
      const n = [0, 0, 0]; n[i] = si; n[j] = sj; const e = (s, on) => { const q = [0, 0, 0]; q[k] = s * (H[k] - c); q[i] = si * (H[i] - (on ? 0 : c)); q[j] = sj * (H[j] - (on ? c : 0)); return this.v(p, O[0] + q[0], O[1] + q[1], O[2] + q[2], n[0], n[1], n[2], on ? 0 : c, s * H[k], t); };
      const a = e(-1, 1), b = e(1, 1), f = e(1, 0), g = e(-1, 0); if (si * sj > 0) this.four(p, a, g, f, b); else this.four(p, a, b, f, g);
    } }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const n = [sx, sy, sz], e = (k) => this.v(p, ...[0, 1, 2].map((i) => O[i] + n[i] * (H[i] - (i === k ? 0 : c))), ...n, 0, 0, t), a = e(0), b = e(1), f = e(2); if (sx * sy * sz > 0) this.tri(p, a, b, f); else this.tri(p, a, f, b); }
  }

  /** Turned on a lathe: `line` is [radius, height] from the bottom up on the outside. Sharp corners stay sharp. `flutes`: grooves round it. */
  lathe(stuff, x, y, z, line, seg = 16, { t, from = 0, to = Math.PI * 2, flutes = 0, deep = 0.06, uv = 1 } = {}) {
    const p = this.mesh(stuff), n = line.length, dir = []; for (let i = 0; i < n - 1; i++) { const dr = line[i + 1][0] - line[i][0], dy = line[i + 1][1] - line[i][1], l = Math.hypot(dr, dy) || 1; dir.push([dy / l, -dr / l]); }
    let run = 0; const big = Math.max(...line.map((q) => q[0]));
    for (let i = 0; i < n - 1; i++) {
      const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]); if (l < 1e-6) continue; const soft = (j) => dir[j] && dir[i][0] * dir[j][0] + dir[i][1] * dir[j][1] > 0.75, mix = (j) => (soft(j) ? [dir[i][0] + dir[j][0], dir[i][1] + dir[j][1]] : dir[i]), na = mix(i - 1), nb = mix(i + 1), first = p.n;
      for (let s = 0; s <= seg; s++) { const a = from + ((to - from) * s) / seg, c = Math.cos(a), q = Math.sin(a), g = flutes ? 1 - deep * (0.5 - 0.5 * Math.cos(a * flutes)) : 1, u = a * big * uv; for (const [e, m, w] of [[line[i], na, run], [line[i + 1], nb, run + l]]) this.v(p, x + c * e[0] * g, y + e[1], z + q * e[0] * g, c * m[0], m[1], q * m[0], u, w * uv, t, flutes ? 0.6 + 0.4 * (g - 1 + deep) / deep : 1); }
      for (let s = 0; s < seg; s++) { const a = first + s * 2; this.four(p, a, a + 1, a + 3, a + 2); } run += l;
    }
  }
  ball(stuff, x, y, z, rx, { ry = rx, rz = rx, seg = 14, t, low = -1, high = 1 } = {}) { const m = Math.max(4, seg >> 1), line = Array.from({ length: m + 1 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / m, s = Math.max(low, Math.min(high, Math.sin(a))); return [Math.sqrt(1 - s * s), s]; }); this.at({ x, y, z, sx: rx, sy: ry, sz: rz }, () => this.lathe(stuff, 0, 0, 0, line, seg, { t, uv: rx })); }
  rod(stuff, x, y, z, r, h, { r2 = r, seg = 10, t, open } = {}) { this.lathe(stuff, x, y, z, open ? [[r, 0], [r2, h]] : [[0, 0], [r, 0], [r2, h], [0, h]], seg, { t }); }

  /** A bent rod through a list of points; `r` is a radius, or a function of how far along (0 to 1). */
  tube(stuff, pts, r = 0.02, seg = 8, { t, closed = false, uv = 1 } = {}) {
    const p = this.mesh(stuff), n = pts.length, first = p.n, U = new Vector3(), W = new Vector3(), T = new Vector3(); let run = 0; const get = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n + (closed ? 1 : 0); i++) {
      const a = get(i - 1), b = get(i + 1), c = get(i); T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!i) { U.set(Math.abs(T.y) > 0.9 ? 1 : 0, Math.abs(T.y) > 0.9 ? 0 : 1, 0); } U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U);
      const R = typeof r === 'function' ? r(i / (n - 1)) : r; if (i) { const q = get(i - 1); run += Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]); }
      for (let s = 0; s <= seg; s++) { const g = (s / seg) * Math.PI * 2, x = Math.cos(g), y = Math.sin(g), nx = U.x * x + W.x * y, ny = U.y * x + W.y * y, nz = U.z * x + W.z * y; this.v(p, c[0] + nx * R, c[1] + ny * R, c[2] + nz * R, nx, ny, nz, (g * R) * uv, run * uv, t); }
    }
    const rows = n + (closed ? 1 : 0); for (let i = 0; i < rows - 1; i++) for (let s = 0; s < seg; s++) { const a = first + i * (seg + 1) + s; this.four(p, a, a + 1, a + seg + 2, a + seg + 1); }
    if (!closed) for (const e of [0, 1]) { const c = pts[e ? n - 1 : 0], q = pts[e ? n - 2 : 1], d = [c[0] - q[0], c[1] - q[1], c[2] - q[2]], o = first + (e ? rows - 1 : 0) * (seg + 1), mid = this.v(p, ...c, ...d, 0, 0, t); for (let s = 0; s < seg; s++) if (e) this.tri(p, mid, o + s, o + s + 1); else this.tri(p, mid, o + s + 1, o + s); }
  }

  /** A moulding drawn along a line on the floor plan, [[x, z], ...], with mitred corners. `shape`: [out, up] points; out is to the left as you follow the line. */
  sweep(stuff, line, shape, { t, closed = false, y = 0, k } = {}) {
    const p = this.mesh(stuff), n = line.length, at = (i) => line[(i + n) % n], miter = []; const nrm = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
    for (let i = 0; i < n; i++) { const a = closed || i ? nrm(at(i - 1), at(i)) : null, b = closed || i < n - 1 ? nrm(at(i), at(i + 1)) : null; if (!a || !b) { miter.push(a || b); continue; } const s = 1 + a[0] * b[0] + a[1] * b[1]; miter.push([(a[0] + b[0]) / Math.max(0.3, s), (a[1] + b[1]) / Math.max(0.3, s)]); }
    let run = 0; for (let i = 0; i < n - (closed ? 0 : 1); i++) {
      const a = at(i), b = at(i + 1), ma = miter[i], mb = miter[(i + 1) % n], o = nrm(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]); let up = 0;
      for (let j = 0; j < shape.length - 1; j++) { const [p0, q0] = shape[j], [p1, q1] = shape[j + 1], h = Math.hypot(p1 - p0, q1 - q0); if (h < 1e-6) continue; const sx = (q1 - q0) / h, sy = -(p1 - p0) / h, nn = [o[0] * sx, sy, o[1] * sx], k0 = k?.[j] ?? 1, k1 = k?.[j + 1] ?? 1, e = (c, m, out, h2, u, w, s) => this.v(p, c[0] + m[0] * out, y + h2, c[1] + m[1] * out, ...nn, u, w, t, s); this.four(p, e(b, mb, p0, q0, up, run + l, k0), e(a, ma, p0, q0, up, run, k0), e(a, ma, p1, q1, up + h, run, k1), e(b, mb, p1, q1, up + h, run + l, k1)); up += h; }
      run += l;
    }
  }

  /** A bent sheet: `f(u, v)` gives the point for u and v from 0 to 1. `both`: seen from behind as well. */
  sheet(stuff, nu, nv, f, { t, uv, both = false, back = false, k } = {}) {
    for (const s of both ? [1, -1] : back ? [-1] : [1]) {
      const p = this.mesh(stuff), first = p.n, e = 1e-3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, w = j / nv, c = f(u, w), u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), w0 = Math.max(0, w - e), w1 = Math.min(1, w + e), a = f(u0, w), b = f(u1, w), d = f(u, w0), g = f(u, w1); A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(g[0] - d[0], g[1] - d[1], g[2] - d[2]); C.crossVectors(A, B); if (C.lengthSq() < 1e-16) C.set(0, 1, 0); const q = uv ? uv(u, w, c) : [u, w], tint = typeof t === 'function' ? t(u, w) : t; this.v(p, c[0], c[1], c[2], C.x * s, C.y * s, C.z * s, q[0], q[1], tint, k ? k(u, w) : 1); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = first + j * (nu + 1) + i, q = [a, a + 1, a + nu + 2, a + nu + 1]; if (s > 0) this.four(p, ...q); else this.four(p, q[0], q[3], q[2], q[1]); }
    }
  }

  /** A flat shape, [[x, y], ...] anticlockwise, given a thickness towards +z. `holes`: shapes cut out of it. */
  cut(stuff, pts, deep, { t, holes = [], z = 0, both = true, k = 1, rim = stuff } = {}) {
    const p = this.mesh(stuff), all = [pts, ...holes], flat = all.flat(), tris = ShapeUtils.triangulateShape(pts.map((q) => new Vector2(...q)), holes.map((h) => h.map((q) => new Vector2(...q))));
    for (const s of both ? [1, -1] : [1]) { const o = p.n; for (const [x, y] of flat) this.v(p, x, y, s > 0 ? z + deep : z, 0, 0, s, x, y, t); for (const [a, b, c] of tris) { const [q, e, g] = [flat[a], flat[b], flat[c]], ccw = (e[0] - q[0]) * (g[1] - q[1]) - (e[1] - q[1]) * (g[0] - q[0]) > 0; if (ccw === s > 0) this.tri(p, o + a, o + b, o + c); else this.tri(p, o + a, o + c, o + b); } }
    if (!deep) return; const e = this.mesh(rim);
    for (const [h, loop] of all.entries()) { const turn = ShapeUtils.area(loop.map((q) => new Vector2(...q))) > 0 === !h; let run = 0; loop.forEach((a, i) => { let b = loop[(i + 1) % loop.length], q = a; if (!turn) [q, b] = [b, q]; const l = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1, nx = (b[1] - q[1]) / l, ny = -(b[0] - q[0]) / l; this.four(e, this.v(e, q[0], q[1], z, nx, ny, 0, 0, run, t, k), this.v(e, b[0], b[1], z, nx, ny, 0, 0, run + l, t, k), this.v(e, b[0], b[1], z + deep, nx, ny, 0, deep, run + l, t, k), this.v(e, q[0], q[1], z + deep, nx, ny, 0, deep, run, t, k)); run += l; }); }
  }

  // --- things there are many of
  put(name, x, y, z, { ry = 0, rx = 0, rz = 0, s = 1, sx = s, sy = s, sz = s, t = WHITE, solid } = {}) {
    if (!PROPS[name]) throw new Error(`Nothing is called ${name}`); M.makeRotationY(ry); if (rx) M.multiply(Q.makeRotationX(rx)); if (rz) M.multiply(Q.makeRotationZ(rz)); M.setPosition(x, y, z); M.multiply(Q.makeScale(sx, sy, sz)); const m = this.m.clone().multiply(M);
    let list = this.props.get(name); if (!list) this.props.set(name, (list = { at: [], tint: [] })); list.at.push(...m.elements); list.tint.push(...t); if (solid) this.solid(x, z, solid[0], solid[1], solid[2] ?? 1, { ry }); return list.at.length / 16 - 1;
  }

  /** Things there are only a few of join the rest of the room, where nothing new has to be drawn for them: each kind saves a call or more. */
  settle({ few = 3, corners = 6000 } = {}) {
    for (const [name, { at, tint }] of [...this.props]) {
      const n = at.length / 16; if (n > few || PROPS[name].model) continue; const one = new Kit(7); PROPS[name](one); let size = 0; for (const [stuff, p] of one.parts) size += this.parts.has(stuff) ? p.n * n : Infinity; if (size > corners || one.props.size) continue; this.props.delete(name);
      for (let i = 0; i < n; i++) {
        M.fromArray(at, i * 16); const T = tint.slice(i * 3, i * 3 + 3), turn = NM.getNormalMatrix(M), flip = M.determinant() < 0, s = Math.hypot(at[i * 16], at[i * 16 + 1], at[i * 16 + 2]), ry = Math.atan2(at[i * 16 + 8], at[i * 16 + 10]);
        for (const [stuff, p] of one.parts) { const q = this.parts.get(stuff), from = q.n; for (let j = 0; j < p.n * 3; j += 3) { V.fromArray(p.pos, j).applyMatrix4(M); N.fromArray(p.nor, j).applyMatrix3(turn).normalize(); q.pos.push(V.x, V.y, V.z); q.nor.push(N.x, N.y, N.z); q.col.push(p.col[j] * T[0], p.col[j + 1] * T[1], p.col[j + 2] * T[2]); } for (const v of p.uv) q.uv.push(v); for (let j = 0; j < p.idx.length; j += 3) q.idx.push(from + p.idx[j], from + p.idx[flip ? j + 2 : j + 1], from + p.idx[flip ? j + 1 : j + 2]); q.n += p.n; }
        for (const f of one.flames) { V.set(f.x, f.y, f.z).applyMatrix4(M); this.flames.push({ ...f, x: V.x, y: V.y, z: V.z, s: f.s * s }); } if (Math.abs(at[i * 16 + 5]) > 0.95 * s) for (const q of one.shades) { V.set(q.x, q.y, q.z).applyMatrix4(M); this.shades.push({ ...q, x: V.x, y: V.y, z: V.z, w: q.w * s, d: q.d * s, ry: q.ry + ry }); }
      }
    }
  }

  // --- what is not only looked at
  /** Something you can't walk through: its middle and its size. `y`: from where up. */
  solid(x, z, w, d, h = 2, { ry = 0, y = 0, shade = 0 } = {}) { const p = this.here(x, y, z), a = this.turned() + ry; this.solids.push({ x: p.x, z: p.z, c: Math.cos(a), s: Math.sin(a), hx: w / 2, hz: d / 2, y0: p.y - 0.05, y1: p.y + h }); if (shade) this.shade(x, z, w, d, { ry, k: shade, y }); }
  /** A round thing you can't walk through. */
  post(x, z, r, h = 2, { y = 0 } = {}) { const p = this.here(x, y, z); this.solids.push({ x: p.x, z: p.z, r, y0: p.y - 0.05, y1: p.y + h }); }
  /** The dark there is under a thing that stands on the floor. */
  shade(x, z, w, d, { ry = 0, k = 0.6, y = 0, soft = 0.25 } = {}) { const p = this.here(x, y, z); this.shades.push({ x: p.x, y: p.y + 0.006, z: p.z, ry: this.turned() + ry, w: w + soft * 2, d: d + soft * 2, k }); }
  /** A lamp that lights the room, and how far it reaches. */
  lamp(x, y, z, colour = [1, 0.62, 0.3], power = 6, reach = 14, flicker = 0) { const p = this.here(x, y, z); this.lamps.push({ ...p, colour, power, reach, flicker }); }
  flame(x, y, z, s = 1, t = [1, 0.72, 0.36]) { const p = this.here(x, y, z); this.flames.push({ ...p, s, t }); }
  /** A soft glow in the air, for a lamp or a window. */
  glow(x, y, z, s, t, k = 1) { const p = this.here(x, y, z); this.glows.push({ ...p, s, t, k }); }
  /** Something to look at and use. */
  act(id, x, y, z, does, o = {}) { const p = this.here(x, y, z); this.acts.push({ id, ...p, does, ...o }); return p; }
  /** A surface to walk on, higher or lower than the floor. */
  floor(x, z, w, d, y, { ry = 0, y1 = y } = {}) { const p = this.here(x, 0, z), a = this.turned() + ry; this.floors.push({ x: p.x, z: p.z, c: Math.cos(a), s: Math.sin(a), hx: w / 2, hz: d / 2, y0: y, y1 }); }
  /** A hollow in the floor: a pool, a sand pit. */
  pit(x, z, w, d, y, { ry = 0, r } = {}) { const p = this.here(x, 0, z), a = this.turned() + ry; this.pits.push({ x: p.x, z: p.z, c: Math.cos(a), s: Math.sin(a), hx: w / 2, hz: d / 2, r, y }); }
  /** Still water: a round of radius r, or w by d, its top at y. `t` is the colour of its depths. */
  water({ x, z, y, ...o }) { const p = this.here(x, y, z); this.waters.push({ ...p, ry: this.turned(), ...o }); }
  /** Drops flung from a mouth: `up` and `out` are speeds, `turn` the way they go; `ring`: all round; `from`: that far from the middle. `beat`: [seconds, when, how long] of a jet that comes and goes. */
  jet(x, y, z, { up = 4, out = 0, turn = 0, n = 40, ring = 0, from = 0, floor = 0, size = 1, beat, t = [0.8, 0.92, 1], spread: wide = 0.05 } = {}) { const p = this.here(x, y, z), rise = p.y - y + floor; this.jets.push({ ...p, up, out, turn: this.turned() + turn, n, ring, from, floor: rise, size, beat, t, wide }); }
  /** Something that will move, or come and go: `f` builds it round its own hinge at x, y, z. `hide`: not there to begin with. */
  part(name, { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, hide = false } = {}, f) { const p = this.here(x, y, z), kit = new Kit(this.moving.length + 3); f(kit); this.moving.push({ name, ...p, ry: this.turned() + ry, rx, rz, hide, kit }); }
  /** Where a statue of the Forsaken stands, and what he points at. */
  statue(x, z, to, { y = 0, kind = 'statue' } = {}) { this.statues.push({ x, y, z, ry: Math.atan2(to.x - x, to.z - z), to, kind }); }
}

/** An even number of things along a length, none nearer than `step`: how far each is from the middle. */
export const spread = (long, step, ends = true) => { const n = Math.max(1, Math.floor(long / step)); return ends ? Array.from({ length: n + 1 }, (_, i) => -long / 2 + (i * long) / n) : Array.from({ length: n }, (_, i) => -long / 2 + ((i + 0.5) * long) / n); };
export const arc = (n, r, from = 0, to = Math.PI, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
export const hex = (h, k = 1) => [16, 8, 0].map((s) => (((h >> s) & 255) / 255) ** 2.2 * k);
export const shake = (t, r, by = 0.12) => { const k = 1 + r.range(-by, by); return t.map((v) => Math.min(1, v * k)); };
