import * as THREE from 'three';

/**
 * What makes the inside of St Mary's a soft, bendy Sistine Chapel: where each painting goes, and the bend that everything
 * standing in it is put through. The paintings are made by chapel/ in the repository, their moving colours are in fx/chapel.js.
 *
 * All in the church's own frame (see church.js): x runs east, y up from the lowest ground, +z south.
 */
export const FLOOR = 0.72;
/** Where each wall is in `walls.webp`: how many metres it is wide and high, and which part of the sheet it takes, from the top. */
const ROWS = 3296, SHEET = { w: [0, 972, 22.4, 10.6], n: [972, 676, 19.8, 7.4], s: [1648, 676, 19.8, 7.4], e: [2324, 972, 22.4, 10.6] };
export const VAULT = { x0: 0.6, x1: 20.4, z0: -23, z1: -0.6, spring: 7.3, rise: 3.05 };
export const NIGHTS = [{ x0: 21.12, x1: 34.8, z0: -17.2, z1: -7.3, spring: 5.5, rise: 4.05 }, { x0: 21.12, x1: 30.4, z0: -6.1, z1: -0.6, spring: 4.7, rise: 2.65 }]; // over the chancel and the chapel
export const CHANCEL_ARCH = { w: 9.1, h: 6.6 };

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far a point is pushed out of true. Nothing at your feet, where the walls you bump into are straight, and more and more further up. */
export function bend(x, y, z) {
  const up = smooth(FLOOR + 1.45, FLOOR + 5.2, y), low = Math.min(1.1, Math.max(0, y - FLOOR));
  const porch = 1 - smooth(-2.9, -1.75, z) * smooth(3.4, 4.6, x) * (1 - smooth(12, 13.4, x)), way = 1 - smooth(33, 33.9, x) * (1 - smooth(4.4, 5.6, y)), k = up * porch * way * (x < 20.4 ? 1 : 0.7);
  const east = x < 20.4 ? 1 : 1 - Math.exp(-(((x - 21.16) / 0.8) ** 2)) * smooth(20.4, 21.1, x), shared = x < 20.8 ? 1 : 1 - 0.85 * Math.exp(-(((z + 6.7) / 1.1) ** 2)); // the old stone walls between nave, chancel and chapel must stay hidden
  const lean = x < 20.8 ? [-0.62 * ((x - 10.5) / 9.9) ** 3, -0.7 * ((z + 11.8) / 11.2) ** 3] : z < -6.6 ? [-0.3 * smooth(30, 35, x), -0.5 * ((z + 12.25) / 5) ** 3] : [0, -0.32 * ((z + 3.35) / 2.75) ** 3];
  const puff = (1 - porch) * smooth(FLOOR + 3.6, FLOOR + 5.4, y) * smooth(-1.3, -1.6, z); // the tower's face in the nave can only swell inwards
  return [
    k * (0.56 * Math.sin(y * 0.66 + z * 0.41 + 1) + 0.2 * Math.sin(y * 1.35 - z * 0.83) + lean[0]) * east + low * 0.06 * Math.sin(z * 1.9 + x * 0.7),
    -smooth(6.4, 9, y) * porch * (0.17 + 0.17 * Math.sin(x * 0.62 + 0.6) * Math.sin(z * 0.52 + 1)) + k * 0.1 * Math.sin(x * 0.9 + z * 1.1) + low * 0.1 * Math.sin(z * 1.55 + x * 2.3) * porch,
    k * (0.56 * Math.sin(y * 0.62 + x * 0.47) + 0.2 * Math.sin(y * 1.2 + x * 0.9 + 2) + lean[1]) * shared + low * 0.05 * Math.sin(x * 1.7) * porch - puff * (0.3 + 0.28 * Math.sin(y * 1.5 + x * 0.5)),
  ];
}

const HUES = [[1, 0.2, 0.42], [1, 0.45, 0.08], [1, 0.8, 0.12], [0.2, 0.85, 0.4], [0.05, 0.62, 0.9], [0.32, 0.25, 1], [0.8, 0.18, 0.95]];
const hue = (t) => { const i = ((t % 7) + 7) % 7, a = HUES[Math.floor(i)], b = HUES[(Math.floor(i) + 1) % 7], f = i % 1; return a.map((v, k) => v + (b[k] - v) * f); };
const KEPT = new Set(['fresco', 'vault', 'sky', 'marble', 'glasswork', 'daub', 'gilt', 'flame']);

/**
 * Puts everything in `b` through the bend: big faces are cut into small ones first, so that they curve. Neighbours share the
 * cuts along a common edge, because an edge is halved by its own length alone. Wood, iron and stone become plain brush strokes
 * in bright colours, so the whole room draws in eight goes. `roof(x, z)` is how high anything may go: the corners of the end walls
 * are cut off there, behind the vault.
 */
export function soften(b, local, roof, longest = 0.62) {
  const back = local.clone().invert(), out = new Map(), n = new THREE.Vector3(), p = new THREE.Vector3(), normals = new THREE.Matrix3().setFromMatrix4(local), inverse = new THREE.Matrix3().setFromMatrix4(back), J = new THREE.Matrix3(), limit = longest * longest;
  for (const [key, part] of b.parts) {
    const to = KEPT.has(key) ? key : /metal|brass/.test(key) ? 'gilt' : 'daub', q = out.get(to) || out.set(to, { pos: [], nor: [], uv: [], col: [], idx: [] }).get(to), V = [];
    for (let i = 0; i < part.pos.length / 3; i++) {
      p.fromArray(part.pos, i * 3).applyMatrix4(back); n.fromArray(part.nor, i * 3).applyMatrix3(inverse); let c = [part.col[i * 3], part.col[i * 3 + 1], part.col[i * 3 + 2]];
      if (to === 'daub' && key !== 'daub') { const light = 0.75 + 0.5 * Math.min(1, (c[0] + c[1] + c[2]) / 3), h = hue(p.x * 0.95 + p.z * 0.16 + p.y * 0.55 + (key === 'darkwood' ? 0 : 3)); c = h.map((v) => (v * 0.95 + 0.1) * light); }
      V.push([p.x, p.y, p.z, n.x, n.y, n.z, part.uv[i * 2], part.uv[i * 2 + 1], ...c]);
    }
    const at = new Map(), put = (i) => {
      let k = at.get(i); if (k !== undefined) return k; const v = V[i], [x, y, z] = v, d = bend(x, y, z), e = 0.05, [a, c, f] = [bend(x + e, y, z), bend(x, y + e, z), bend(x, y, z + e)];
      J.set(1 + (a[0] - d[0]) / e, (c[0] - d[0]) / e, (f[0] - d[0]) / e, (a[1] - d[1]) / e, 1 + (c[1] - d[1]) / e, (f[1] - d[1]) / e, (a[2] - d[2]) / e, (c[2] - d[2]) / e, 1 + (f[2] - d[2]) / e).invert().transpose();
      n.set(v[3], v[4], v[5]).applyMatrix3(J).normalize().applyMatrix3(normals); p.set(x + d[0], y + d[1], z + d[2]); if (p.y > 4) { const top = roof(p.x, p.z); if (top > 4 && p.y > top) p.y = top; } p.applyMatrix4(local);
      k = q.pos.length / 3; q.pos.push(p.x, p.y, p.z); q.nor.push(n.x, n.y, n.z); q.uv.push(v[6], v[7]); q.col.push(v[8], v[9], v[10]); at.set(i, k); return k;
    };
    const halves = new Map(), half = (i, j) => { const k = i < j ? `${i},${j}` : `${j},${i}`; let m = halves.get(k); if (m === undefined) { m = V.length; V.push(V[i].map((v, c) => (v + V[j][c]) / 2)); halves.set(k, m); } return m; };
    const long = (i, j) => { const a = V[i], c = V[j]; return (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2 > limit; };
    const todo = []; for (let i = 0; i < part.idx.length; i += 3) todo.push([part.idx[i], part.idx[i + 1], part.idx[i + 2]]);
    while (todo.length) {
      const [i, j, k] = todo.pop(), a = long(i, j), c = long(j, k), d = long(k, i), cuts = a + c + d;
      if (!cuts) q.idx.push(put(i), put(j), put(k));
      else if (cuts === 3) { const x = half(i, j), y = half(j, k), z = half(k, i); todo.push([i, x, z], [x, j, y], [z, y, k], [x, y, z]); }
      else if (cuts === 1) { const [u, v, w] = a ? [i, j, k] : c ? [j, k, i] : [k, i, j], m = half(u, v); todo.push([u, m, w], [m, v, w]); }
      else { const [u, v, w] = !a ? [k, i, j] : !c ? [i, j, k] : [j, k, i], x = half(u, v), y = half(u, w); todo.push([u, x, y], [x, v, w], [x, w, y]); }
    }
  }
  b.parts = out;
}

/** Gives whatever `draw` adds to `mat` its place in the big sheet of paintings. The wall's own frame has x from its left end and y as in the church. */
export function painted(b, side, draw) {
  const from = b.parts.get('fresco')?.uv.length || 0; draw(); const uv = b.parts.get('fresco').uv, [top, rows, w, h] = SHEET[side];
  for (let i = from; i < uv.length; i += 2) { const u = uv[i] / w, v = Math.min(1, Math.max(0, (uv[i + 1] - FLOOR) / h)); uv[i] = 0.002 + 0.996 * u; uv[i + 1] = 1 - (top + 2 + (rows - 4) * (1 - v)) / ROWS; }
}

/** The big painted vault, and the starry ones over the chancel and the chapel: soft pointed barrels, kept under the real roof. */
export function vaults(b) {
  const barrel = (h, mat, nx, nz, shape, uv) => {
    const mid = (h.z0 + h.z1) / 2, half = (h.z1 - h.z0) / 2, z = (j) => mid - half * Math.cos((j / nz) * Math.PI), rows = []; let run = 0; const arc = [0];
    for (let j = 0; j <= nz; j++) { const y = h.spring + h.rise * shape((z(j) - mid) / half); rows.push(Array.from({ length: nx + 1 }, (_, i) => [h.x0 + ((h.x1 - h.x0) * i) / nx, y, z(j)])); if (j) { const q = rows[j - 1][0]; run += Math.hypot(y - q[1], z(j) - q[2]); arc.push(run); } }
    b.sheet(mat, rows, { tint: () => [1, 1, 1], uv: (i, j) => uv(i / nx, arc[j] / run, h.x0 + ((h.x1 - h.x0) * i) / nx, arc[j]) });
  };
  barrel(VAULT, 'vault', 44, 56, (t) => Math.sqrt(Math.max(0, 1 - t * t)) * 0.72 + 0.28 * (1 - Math.abs(t) ** 1.6), (u, v) => [u, v]); // the picture has north at the bottom, and v = 0 is the bottom
  for (const h of NIGHTS) barrel(h, 'sky', 28, 30, (t) => 1 - Math.abs(t) ** 1.5, (u, v, x, s) => [x / 5.2, s / 5.2]);
}

/** A fat twisted column, half sunk in the wall. In a wall's frame. */
export function twist(b, x, y0, y1, r = 0.27, turns = 2.2, start = 0) {
  const n = 18, m = 46, rows = []; for (let j = 0; j <= m; j++) { const t = j / m, y = y0 + (y1 - y0) * t, end = Math.min(1, 6 * Math.min(t, 1 - t)), flare = 1 + 0.45 * (1 - end) ** 2; rows.push(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, k = r * flare * (1 + 0.2 * end * Math.cos(2 * (a - t * turns * Math.PI * 2 - start))); return [x + Math.cos(a) * k, y, 0.1 - Math.sin(a) * k]; }).reverse()); }
  b.sheet('daub', rows, { round: true, uv: (i, j) => [(i / n) * 1.5, (j / m) * (y1 - y0) / 1.2], tint: (i, j) => { const a = (1 - i / n) * Math.PI * 2, c = Math.cos(2 * (a - (j / m) * turns * Math.PI * 2 - start)); return hue((c > 0 ? 2.1 : 5.1) + start + (j / m) * 1.6).map((v) => v * (0.62 + 0.4 * Math.abs(c))); } });
}
/** A soft gilded roll along the top of a wall. */
export function roll(b, x0, x1, y, r = 0.17) { const n = Math.ceil((x1 - x0) / 0.4); b.pipe('gilt', Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y, 0.06]), (t) => r * (1 + 0.2 * Math.sin(t * n * 1.3)), [1, 0.72, 0.2], 9); }
