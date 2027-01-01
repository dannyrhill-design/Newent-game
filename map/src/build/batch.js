import * as THREE from 'three';

/** Metres covered by one repeat of each texture. */
export const TILE = {
  brick: 2.5, whitebrick: 2.1, plaster: 2.4, stone: 2.6, clay: 1.65, slate: 3.6, wood: 1.15, darkwood: 1.15,
  door: 1.5, concrete: 3, paving: 2.6, setts: 2.2, metal: 2, iron: 1, red: 1, glass: 1, void: 1, sign: 1, lead: 2, pale: 1.4, stain: 1.8, thatch: 0.8, sheet: 2, ember: 1, flame: 1, moonglass: 1.8, plates: 1, water: 1, sky: 5.2, glasswork: 1.8,
};

const v = () => new THREE.Vector3();
const A = v(), B = v(), C = v(), D = v(), N = v(), T = v();

/** More points on the same smooth surface, `k` times as many each way. */
function finer(rows, k, round) {
  const cr = (a, b, c, d, t) => b.map((_, q) => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q])))), line = (l, n, loop) => { const m = l.length, at = (i) => (loop ? l[(i + m - 1) % (m - 1)] : l[Math.min(m - 1, Math.max(0, i))]), out = []; for (let i = 0; i < m - 1; i++) for (let s = 0; s < n; s++) out.push(cr(at(i - 1), l[i], l[i + 1], at(i + 2), s / n)); out.push(l[m - 1]); return out; };
  const fi = rows[0].length > 2 ? k : 1, fj = rows.length > 2 ? k : 1, wide = rows.map((r) => line(r, fi, round)), cols = wide[0].map((_, i) => line(wide.map((r) => r[i]), fj, false)); return { fi, fj, rows: cols[0].map((_, j) => cols.map((c) => c[j])) };
}
const between = (f, i, j, n, m) => { const a = Math.min(n - 2, Math.floor(i)), b = Math.min(m - 2, Math.floor(j)), u = i - a, v = j - b, [p, q, r, s] = [f(a, b), f(a + 1, b), f(a, b + 1), f(a + 1, b + 1)]; return p.map((_, k) => (p[k] * (1 - u) + q[k] * u) * (1 - v) + (r[k] * (1 - u) + s[k] * u) * v); };

/**
 * Collects boxes and quads by material and turns them into a few big meshes.
 * Shapes are given in a local frame set with `frame()`.
 */
export class Batch {
  /** How many times finer than the game needs smooth sheets and pipes are made: only for tools/export-train.html, which makes models for the films. */
  static finer = 1;

  constructor() { this.parts = new Map(); this.m = new THREE.Matrix4(); this.tint = [1, 1, 1]; this.seed = 1; this.doors = []; }

  /** Leaves word that a street door hangs here, to be made in doors.js: x is the middle of its opening and y the sill. */
  door(kind, x, y, z, w, h) { this.doors.push({ kind, at: this.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), w, h }); }

  frame(m) { this.m.copy(m); return this; }

  part(mat) {
    let p = this.parts.get(mat);
    if (!p) this.parts.set(mat, (p = { pos: [], nor: [], uv: [], col: [], idx: [] }));
    return p;
  }

  jitter() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  /** Quad a,b,c,d anticlockwise from the front. uvs in metres, or worked out from position. */
  quad(mat, a, b, c, d, uvs, tint = this.tint) {
    const p = this.part(mat), base = p.pos.length / 3, s = 1 / (TILE[mat] || 1);
    A.fromArray(a); B.fromArray(b); C.fromArray(c); D.fromArray(d);
    N.subVectors(C, A).cross(T.subVectors(D, B)).normalize();
    if (!uvs) {
      const ax = Math.abs(N.x), ay = Math.abs(N.y), az = Math.abs(N.z);
      const f = ay > ax && ay > az ? (q) => [q[0], -q[2]] : ax > az ? (q) => [q[2] * -Math.sign(N.x), q[1]] : (q) => [q[0] * Math.sign(N.z), q[1]];
      uvs = [f(a), f(b), f(c), f(d)];
    }
    N.transformDirection(this.m);
    [A, B, C, D].forEach((q, i) => {
      q.applyMatrix4(this.m);
      p.pos.push(q.x, q.y, q.z); p.nor.push(N.x, N.y, N.z);
      p.uv.push(uvs[i][0] * s, uvs[i][1] * s); p.col.push(...tint);
    });
    p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  tri(mat, a, b, c, tint) { this.quad(mat, a, b, c, c, undefined, tint); }

  /**
   * Box centred at (x,y,z). Texture grain runs along the longest side.
   * rot = [rx, ry, rz] in the local frame.
   */
  box(mat, x, y, z, sx, sy, sz, rot, tint = this.tint, taper = 1) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const q = rot && new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    const P = (px, py, pz) => {
      const k = py > 0 ? taper : 1;
      const w = new THREE.Vector3(px * k, py, pz * k);
      if (q) w.applyQuaternion(q);
      return [w.x + x, w.y + y, w.z + z];
    };
    const o = this.jitter() * 7, o2 = this.jitter() * 7;
    const long = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2;
    const face = (a, b, c, d, du, dv, alongU) => {
      const uv = alongU ? [[o, o2], [o, o2 + du], [o + dv, o2 + du], [o + dv, o2]] : [[o, o2], [o + du, o2], [o + du, o2 + dv], [o, o2 + dv]];
      this.quad(mat, a, b, c, d, uv, tint);
    };
    face(P(-hx, -hy, hz), P(hx, -hy, hz), P(hx, hy, hz), P(-hx, hy, hz), sx, sy, long === 0);
    face(P(hx, -hy, -hz), P(-hx, -hy, -hz), P(-hx, hy, -hz), P(hx, hy, -hz), sx, sy, long === 0);
    face(P(hx, -hy, hz), P(hx, -hy, -hz), P(hx, hy, -hz), P(hx, hy, hz), sz, sy, long === 2);
    face(P(-hx, -hy, -hz), P(-hx, -hy, hz), P(-hx, hy, hz), P(-hx, hy, -hz), sz, sy, long === 2);
    face(P(-hx, hy, hz), P(hx, hy, hz), P(hx, hy, -hz), P(-hx, hy, -hz), sx, sz, long === 0);
    face(P(-hx, -hy, -hz), P(hx, -hy, -hz), P(hx, -hy, hz), P(-hx, -hy, hz), sx, sz, long === 0);
  }

  /** Square beam between two points. */
  beam(mat, a, b, w, d = w, tint = this.tint, roll = 0) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), dir = q.clone().sub(p), len = dir.length();
    const rot = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    if (roll) rot.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll));
    const e = new THREE.Euler().setFromQuaternion(rot), c = p.add(q).multiplyScalar(0.5);
    this.box(mat, c.x, c.y, c.z, w, len, d, [e.x, e.y, e.z], tint);
  }

  /** Round post, pipe or cone standing at (x,y,z) (its foot). */
  tube(mat, x, y, z, r0, r1, h, sides = 10, tint = this.tint) {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
      const p = (t, r, yy) => [x + Math.cos(t) * r, yy, z - Math.sin(t) * r];
      this.quad(mat, p(a, r0, y), p(b, r0, y), p(b, r1, y + h), p(a, r1, y + h), [[a * r0, 0], [b * r0, 0], [b * r0, h], [a * r0, h]], tint);
      if (sides >= 10) { const n = this.parts.get(mat).nor, at = n.length - 12; [a, b, b, a].forEach((t, k) => { N.set(Math.cos(t) * h, r0 - r1, -Math.sin(t) * h).normalize().transformDirection(this.m); n[at + k * 3] = N.x; n[at + k * 3 + 1] = N.y; n[at + k * 3 + 2] = N.z; }); } // round to the eye
      if (r1 > 0.01) this.quad(mat, p(a, r1, y + h), p(b, r1, y + h), [x, y + h, z], [x, y + h, z], undefined, tint);
    }
  }

  /**
   * A smooth sheet through rows of points: rows[j][i], i to the right and j upwards as seen from the front.
   * `tint(i, j)` colours each point. With `round` the last column meets the first, as on a pot.
   */
  sheet(mat, rows, { tint, uv, round = false } = {}) {
    if (Batch.finer > 1 && !this.fine) { const F = finer(rows, Batch.finer, round), g = (f) => f && ((i, j) => between(f, i / F.fi, j / F.fj, rows[0].length, rows.length)); this.fine = true; this.sheet(mat, F.rows, { tint: g(tint), uv: g(uv) || ((i, j) => [i / (F.rows[0].length - 1), j / (F.rows.length - 1)]), round }); this.fine = false; return; }
    const p = this.part(mat), base = p.pos.length / 3, n = rows[0].length, m = rows.length, last = n - 1, V = (i, j, o) => o.fromArray(rows[Math.min(m - 1, Math.max(0, j))][round ? (i < 0 ? i + last : i > last ? i - last : i) : Math.min(last, Math.max(0, i))]);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      N.subVectors(V(i + 1, j, A), V(i - 1, j, B)).cross(T.subVectors(V(i, j + 1, C), V(i, j - 1, D))); if (N.lengthSq() < 1e-14) N.set(0, j ? 1 : -1, 0); N.normalize().transformDirection(this.m); V(i, j, A).applyMatrix4(this.m);
      p.pos.push(A.x, A.y, A.z); p.nor.push(N.x, N.y, N.z); p.uv.push(...(uv ? uv(i, j) : [i / last, j / (m - 1)])); p.col.push(...(tint ? tint(i, j) : this.tint)); if (i && j) { const q = base + j * n + i; p.idx.push(q - n - 1, q - n, q, q - n - 1, q, q - 1); }
    }
  }

  /** A round, bending rod along points; `r` its radius, or a function of how far along it is (0 to 1). */
  pipe(mat, pts, r, tint = this.tint, sides = 7) {
    const P = pts.map((q) => new THREE.Vector3(...q)), side = new THREE.Vector3(), up = new THREE.Vector3(), rows = P.map((q, j) => {
      const d = P[Math.min(P.length - 1, j + 1)].clone().sub(P[Math.max(0, j - 1)]).normalize(); if (!j) side.set(Math.abs(d.x) < 0.8 ? 1 : 0, 0, Math.abs(d.x) < 0.8 ? 0 : 1); side.addScaledVector(d, -side.dot(d)).normalize(); up.crossVectors(side, d);
      const k = typeof r === 'function' ? r(j / (P.length - 1)) : r; return Array.from({ length: sides + 1 }, (_, i) => { const a = (i / sides) * Math.PI * 2; return q.clone().addScaledVector(side, Math.cos(a) * k).addScaledVector(up, Math.sin(a) * k).toArray(); });
    }); this.sheet(mat, rows, { tint: () => tint, round: true });
  }

  /** Flat wall in the z=const plane facing +z, with rectangular openings cut out. */
  wall(mat, x0, x1, y0, y1, z, openings, tint = this.tint) {
    const xs = [...new Set([x0, x1, ...openings.flatMap((o) => [o.x0, o.x1])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) {
      const l = xs[i - 1], r = xs[i], mid = (l + r) / 2;
      let y = y0;
      for (const o of openings.filter((q) => q.x0 < mid && q.x1 > mid).sort((a, b) => a.y0 - b.y0)) {
        if (o.y0 > y) this.quad(mat, [l, y, z], [r, y, z], [r, o.y0, z], [l, o.y0, z], undefined, tint);
        y = Math.max(y, o.y1);
      }
      if (y1 > y) this.quad(mat, [l, y, z], [r, y, z], [r, y1, z], [l, y1, z], undefined, tint);
    }
  }

  /** The sides of an opening, going back from z by `depth`. */
  reveal(mat, o, z, depth, tint = this.tint) {
    const b = z - depth, { x0, x1, y0, y1 } = o;
    this.quad(mat, [x0, y0, z], [x0, y0, b], [x0, y1, b], [x0, y1, z], undefined, tint);
    this.quad(mat, [x1, y0, b], [x1, y0, z], [x1, y1, z], [x1, y1, b], undefined, tint);
    this.quad(mat, [x0, y1, b], [x1, y1, b], [x1, y1, z], [x0, y1, z], undefined, tint);
    this.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y0, b], [x0, y0, b], undefined, tint);
  }

  /** Black room behind an opening, so broken windows show darkness from any angle. */
  darkness(o, z, depth) {
    const b = z - depth, { x0, x1, y0, y1 } = o, f = z - 0.13;
    this.quad('void', [x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b]);
    this.quad('void', [x0, y0, f], [x0, y0, b], [x0, y1, b], [x0, y1, f]);
    this.quad('void', [x1, y0, b], [x1, y0, f], [x1, y1, f], [x1, y1, b]);
    this.quad('void', [x0, y1, b], [x1, y1, b], [x1, y1, f], [x0, y1, f]);
    this.quad('void', [x0, y0, f], [x1, y0, f], [x1, y0, b], [x0, y0, b]);
  }

  /** Whatever `f` draws is only there until the sunshine comes, in the full ending (`aMend` in fx/materials.js). */
  passing(f) { const from = new Map([...this.parts].map(([k, p]) => [k, p.pos.length / 3])), out = f(); for (const [k, p] of this.parts) { const a = from.get(k) || 0, b = p.pos.length / 3; if (b > a) (p.passing ??= []).push([a, b]); } return out; }

  build(materials, { castShadow = true } = {}) {
    const group = new THREE.Group(); group.userData.built = true;
    for (const [key, p] of this.parts) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3));
      if (p.passing) { const a = new Float32Array(p.pos.length / 3); for (const [from, to] of p.passing) a.fill(1, from, to); g.setAttribute('aMend', new THREE.BufferAttribute(a, 1)); }
      g.setIndex(p.idx);
      if (!materials[key]) throw new Error(`No material called ${key}`);
      const mesh = new THREE.Mesh(g, materials[key]); mesh.userData.own = true; mesh.matrixAutoUpdate = false; // its shape is already where it belongs: move the group
      mesh.name = key;
      mesh.castShadow = castShadow && !/^(glass|moonglass|flame)$/.test(key);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

/** For things that will never move again: works out where they are once, instead of in every frame. */
export function still(object) { object.updateMatrixWorld(true); object.traverse((o) => { o.matrixAutoUpdate = false; }); return object; }

const GONE = new Float32Array(0), letGo = function () { this.array = GONE; };
/**
 * Lets go of our copy of a shape once the graphics card has it: only for shapes that are never read, changed or copied again
 * and are thrown away whole. `count` is kept, and where it lies is worked out first.
 */
export function handOver(object) {
  object.traverse((o) => { if (o.userData.own !== true || !o.geometry) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) if (a?.isBufferAttribute) a.onUpload(letGo); }); return object;
}

/** Matrix with local x along (dx,dz), y up, z = to the right-hand rule. */
export function frameAt(x, y, z, dx, dz) {
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(dx, 0, dz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-dz, 0, dx)).setPosition(x, y, z);
}
