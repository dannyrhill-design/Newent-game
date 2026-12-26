import * as THREE from 'three';

/**
 * The altar of St Mary's: a sea octopus the size of a room, blown up like a bouncy castle, sitting over the curtain that leads
 * to the Gold Lobby. Shapes only, in the church's own frame (x east, y up, +z south); its skin, its breathing and its eyes are in
 * fx/octopus.js. Each point also says how it may move: `aSway` which way and how far, `aBody` how far along its arm (0 on the
 * body), which arm, how far round, and whether it is skin (0), sucker (1) or valve (2).
 */
export const LAIR = { x: 34.42, z: -12.2, floor: 0.72 };
const C = [33.35, 5.5, -12.2]; // the middle of its body
const V = (a) => new THREE.Vector3(...a), smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * The eight arms: points they pass through, as steps from (LAIR.x, floor, LAIR.z), with -x out into the room and z to its left
 * and right. r: how thick at the root. face: which way the suckers look where the arm is straight. sway: how the tip moves.
 */
export const ARMS = [1, -1].flatMap((s) => [
  // down beside the curtain, out along the floor, the tip rolled up on itself
  { r: 0.46, at: [[-1.2, 3.9, 0.9 * s], [-1.35, 2.7, 1.62 * s], [-1.05, 1.3, 1.85 * s], [-1.15, 0.45, 1.95 * s], [-1.9, 0.3, 2.1 * s], [-2.75, 0.27, 2.45 * s], [-3.1, 0.5, 2.75 * s], [-2.95, 0.95, 2.85 * s], [-2.55, 1.05, 2.85 * s], [-2.4, 0.78, 2.8 * s], [-2.6, 0.62, 2.78 * s]], face: [0, 0.4, -s], sway: [0.02, 0.05, 0.04] },
  // reaching out over the rail towards you, beckoning
  { r: 0.44, at: [[-1.4, 4.1, 0.8 * s], [-2.1, 3.9, 1.7 * s], [-2.9, 3.2, 2.5 * s], [-3.7, 2.75, 2.85 * s], [-4.4, 2.85, 2.8 * s], [-4.85, 3.3, 2.6 * s], [-4.8, 3.75, 2.45 * s], [-4.45, 3.85, 2.42 * s], [-4.3, 3.55, 2.45 * s], [-4.5, 3.42, 2.48 * s]], face: [-0.3, -1, 0], sway: [0.2, 0.3, 0.3] },
  // along the side wall, holding on
  { r: 0.44, at: [[-1.0, 4.3, 1.2 * s], [-0.8, 4.5, 2.5 * s], [-1.0, 3.6, 3.7 * s], [-1.6, 2.8, 4.35 * s], [-2.6, 2.6, 4.5 * s], [-3.6, 3.2, 4.5 * s], [-4.2, 4.1, 4.4 * s], [-4.0, 4.8, 4.35 * s], [-3.5, 4.75, 4.3 * s], [-3.45, 4.4, 4.3 * s], [-3.7, 4.32, 4.3 * s]], face: [0, 0, s], sway: [0.1, 0.14, 0.02] },
  // up and over, along the vault
  { r: 0.42, at: [[-0.7, 5.0, 1.1 * s], [-0.7, 5.9, 2.3 * s], [-1.2, 6.5, 2.9 * s], [-2.2, 7.1, 2.55 * s], [-3.4, 7.55, 1.95 * s], [-4.5, 7.3, 1.55 * s], [-5.1, 6.6, 1.35 * s], [-4.95, 5.95, 1.25 * s], [-4.5, 5.9, 1.2 * s], [-4.4, 6.25, 1.2 * s], [-4.62, 6.4, 1.2 * s]], face: [-0.5, -1, 0], sway: [0.18, 0.26, 0.2] },
]);

export function octopus({ rough = false } = {}) {
  const g = { pos: [], nor: [], sway: [], body: [], idx: [] };
  /** rows[j][i] with a function for how each point moves; closed round. */
  const sheet = (rows, how, flip = false) => {
    const base = g.pos.length / 3, n = rows[0].length, m = rows.length, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = (i, j) => rows[Math.min(m - 1, Math.max(0, j))][i < 0 ? n - 2 : i > n - 1 ? 1 : i];
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const p = rows[j][i], h = how(i, j); a.subVectors(at(i + 1, j), at(i - 1, j)); b.subVectors(at(i, j + 1), at(i, j - 1)); c.crossVectors(a, b); if (flip) c.negate(); if (c.lengthSq() < 1e-14) c.copy(h.out || p).normalize(); else c.normalize();
      g.pos.push(p.x, p.y, p.z); g.nor.push(c.x, c.y, c.z); g.sway.push(...h.sway); g.body.push(...h.body);
      if (i && j) { const q = base + j * n + i, t = flip ? [q - n - 1, q, q - n, q - n - 1, q - 1, q] : [q - n - 1, q - n, q, q - n - 1, q, q - 1]; g.idx.push(...t); }
    }
  };
  // the body: a great soft bag, leaning, with a waist where the arms begin
  const nu = rough ? 40 : 72, nv = rough ? 30 : 54, still = [0, 0, 0], bag = [];
  for (let j = 0; j <= nv; j++) {
    const t = j / nv, a = t * Math.PI, row = []; // from the bottom to the top
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu) * Math.PI * 2, front = -Math.cos(u), side = Math.sin(u), up = -Math.cos(a), R = Math.sin(a) ** 0.8 * (1.0 + 0.5 * smooth(-0.15, 0.55, up) - 0.2 * Math.exp(-(((up - 0.1) / 0.16) ** 2))) * (1 + 0.025 * Math.sin(up * 9 + side * 2) + 0.03 * Math.sin(u * 3 + up * 3));
      let x = C[0] + front * R * 0.98 - 0.75 * smooth(0.2, 1, up), y = C[1] + up * (up > 0 ? 2.35 : 1.45) - 0.28 * smooth(0.35, 1, up), z = C[2] + side * R * 1.22 + 0.5 * smooth(0.2, 1, up);
      x = Math.min(x, 34.7); row.push(new THREE.Vector3(x, y, z));
    }
    bag.push(row);
  }
  const crown = (() => { const q = bag[nv - 4], m = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 0; i < nu; i++) m.addScaledVector(q[i], 1 / nu); for (let i = 0; i < nu; i++) n.add(q[i].clone().sub(m).cross(q[i + 1].clone().sub(m))); return n.dot(bag[nv][0].clone().sub(V(C))) < 0 ? n.negate().normalize() : n.normalize(); })(); // which way its very top faces: forwards, as it leans
  sheet(bag, (i, j) => ({ sway: still, body: [(0.0019 * j) / nv, 8, i / nu, 0], out: j ? crown : new THREE.Vector3(0, -1, 0) }), true);
  // the hood over the curtain, like the mouth of a tent at a fair
  { const n = rough ? 26 : 44, k = rough ? 12 : 20, rows = [], path = []; for (let j = 0; j <= n; j++) { const t = j / n, a = Math.PI * t; path.push(new THREE.Vector3(LAIR.x - 0.62 - 0.16 * Math.sin(a), LAIR.floor + 2.05 + 1.25 * Math.sin(a) ** 0.8 - 2 * smooth(0.13, 0, Math.min(t, 1 - t)), LAIR.z - 1.3 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7)); } tube(path, () => 0.33, k, (rowsOut) => sheet(rowsOut, (i, j) => ({ sway: still, body: [0.04, 9, i / k, 0] }))); void rows; }
  // the arms, and two rows of suckers down each
  ARMS.forEach((arm, id) => {
    const n = rough ? 60 : 110, k = rough ? 12 : 20, curve = new THREE.CatmullRomCurve3(arm.at.map(([x, y, z]) => new THREE.Vector3(LAIR.x + x, LAIR.floor + y, LAIR.z + z)), false, 'centripetal'), P = curve.getSpacedPoints(n), long = curve.getLength(), radius = (t) => arm.r * (0.1 + 0.9 * (1 - t) ** 1.05) * (1 + 0.05 * Math.cos(t * n * 0.9)), face = V(arm.face).normalize();
    const go = (t) => { const w = t ** 1.7, q = arm.sway; return [q[0] * w, q[1] * w, q[2] * w]; };
    const frames = tube(P, radius, k, (rows) => sheet(rows, (i, j) => ({ sway: go(j / n), body: [Math.max(0.001, j / n), id, i / k, 0] })), face);
    let s = 0.55; const step = () => 0.12 + 0.5 * radius(s / long); let side = 1;
    while (s < long * 0.985) {
      const t = s / long, f = Math.min(n - 1, Math.floor(t * n)), q = frames[f], r = radius(t), size = r * 0.36, at = q.p.clone().lerp(frames[f + 1].p, t * n - f), a = side * 0.52, out = q.down.clone().multiplyScalar(Math.cos(a)).addScaledVector(q.across, Math.sin(a)), foot = at.addScaledVector(out, r * 0.93), u = q.along, v = out.clone().cross(u), rows = [], m = rough ? 8 : 12;
      for (const [d, h] of [[1.02, -0.2], [0.84, 0.1], [1.04, 0.3], [1.02, 0.42], [0.84, 0.46], [0.6, 0.28], [0.3, 0.1], [0.02, 0.06]]) rows.push(Array.from({ length: m + 1 }, (_, i) => { const e = (i / m) * Math.PI * 2; return foot.clone().addScaledVector(u, Math.cos(e) * d * size).addScaledVector(v, Math.sin(e) * d * size).addScaledVector(out, h * size); }));
      sheet(rows, (i, j) => ({ sway: go(t), body: [t, id, j / 7, 1], out })); side = -side; s += step() * 0.62;
    }
  });
  // the valve it was blown up by, high on its forehead, with the stopper in, and a round patch on the crown where the seams meet
  const turned = (o, out, profile) => { const u = new THREE.Vector3(0, 0, 1).cross(out).normalize(), v = out.clone().cross(u); sheet(profile.map(([d, h]) => Array.from({ length: 19 }, (_, i) => { const e = (i / 18) * Math.PI * 2; return o.clone().addScaledVector(u, Math.cos(e) * d).addScaledVector(v, Math.sin(e) * d).addScaledVector(out, h); })), (i, k) => ({ sway: still, body: [0, 8, k / 8, 2], out })); };
  { const i = 0, k = Math.round(nv * 0.8), out = bag[k][1].clone().sub(bag[k][nu - 1]).cross(bag[k + 1][i].clone().sub(bag[k - 1][i])).normalize(); if (out.x > 0) out.negate(); turned(bag[k][i], out, [[0.3, -0.12], [0.28, 0.03], [0.17, 0.05], [0.085, 0.06], [0.08, 0.17], [0.11, 0.18], [0.115, 0.235], [0.1, 0.25], [0.001, 0.25]]); }
  turned(bag[nv][0], crown, [[0.24, -0.1], [0.21, 0.05], [0.1, 0.085], [0.001, 0.09]]);
  const geo = new THREE.BufferGeometry(); for (const [name, key, size] of [['position', 'pos', 3], ['normal', 'nor', 3], ['aSway', 'sway', 3], ['aBody', 'body', 4]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(g[key], size)); geo.setIndex(g.idx); return geo;
}

/** Skins a path with rings; gives each ring's place and which way its suckers look. Turned along with the path, and inwards wherever it curls. */
function tube(P, radius, k, give, face = new THREE.Vector3(0, -1, 0)) {
  const n = P.length - 1, frames = P.map((p, j) => ({ p, along: P[Math.min(n, j + 1)].clone().sub(P[Math.max(0, j - 1)]).normalize() })), bent = frames.map((_, j) => { const a = frames[Math.max(0, j - 2)], b = frames[Math.min(n, j + 2)], d = b.p.distanceTo(a.p) || 1; return b.along.clone().sub(a.along).divideScalar(d); });
  let last = null; const rows = frames.map((f, j) => {
    const want = face.clone().multiplyScalar(0.55).addScaledVector(bent[j], 1); if (last) want.normalize().addScaledVector(last, 2.2); want.addScaledVector(f.along, -want.dot(f.along)).normalize(); f.down = want; last = want.clone(); f.across = f.along.clone().cross(want); const r = radius(j / n), tip = j === n ? 0.05 : 1;
    return Array.from({ length: k + 1 }, (_, i) => { const a = (i / k) * Math.PI * 2, flat = Math.cos(a) > 0 ? 0.94 : 1; return f.p.clone().addScaledVector(want, Math.cos(a) * r * tip * flat).addScaledVector(f.across, Math.sin(a) * r * tip); }); // i = 0 is the middle of the underside
  }); give(rows); return frames;
}

/** Where its eyes sit and which way each looks when it looks at nothing. */
export const EYES = [1, -1].map((s) => ({ at: [C[0] - 0.98, C[1] + 0.3, C[2] + s * 1.16], out: [-0.8, 0.05, s * 0.6], r: 0.45 }));
/** What you bump into: the two arms that come down beside the curtain. [x0, x1, z0, z1] */
export const SOLID = [1, -1].map((s) => [LAIR.x - 3.35, LAIR.x + 0.2, ...[LAIR.z + 1.45 * s, LAIR.z + 3.05 * s].sort((a, b) => a - b)]);
