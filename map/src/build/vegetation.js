import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { weatherise } from '../fx/materials.js';
import { CHURCHYARD } from '../world/layout.js';
import { inPoly } from '../world/town.js';
import { inside, pathDistance } from './church.js';

function canvas(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function leafPath(g, s) { // five-lobed ivy leaf
  g.beginPath(); g.moveTo(0, s * 0.5);
  for (const [x, y, cx, cy] of [[-0.5, 0.18, -0.2, 0.42], [-0.32, -0.02, -0.4, 0.05], [-0.42, -0.3, -0.42, -0.12], [-0.14, -0.22, -0.24, -0.24], [0, -0.55, -0.08, -0.4], [0.14, -0.22, 0.08, -0.4], [0.42, -0.3, 0.24, -0.24], [0.32, -0.02, 0.42, -0.12], [0.5, 0.18, 0.4, 0.05], [0, 0.5, 0.2, 0.42]]) g.quadraticCurveTo(cx * s, cy * s, x * s, y * s);
  g.closePath();
}

/** Ivy climbing the given wall areas, thicker towards the ground. */
let ivyLook;
export function ivy(regions, scale = 1) {
  const r = rng(77);
  const look = (ivyLook ??= leafy( canvas(256, (g, S) => {
    for (let i = 0; i < 15; i++) {
      g.save(); g.translate(r.range(0.16, 0.84) * S, r.range(0.16, 0.84) * S); g.rotate(r() * 6.3);
      const s = r.range(0.2, 0.33) * S, k = r.range(0.5, 1); leafPath(g, s);
      g.fillStyle = `rgb(${38 * k + 14},${62 * k + 14},${26 * k + 8})`; g.fill();
      g.strokeStyle = `rgba(150,170,110,.45)`; g.lineWidth = 1.4;
      for (const a of [0, 0.75, -0.75, 1.6, -1.6]) { g.beginPath(); g.moveTo(0, s * 0.4); g.lineTo(Math.sin(a) * s * 0.42, s * 0.1 - Math.cos(a) * s * 0.52); g.stroke(); }
      g.restore();
    }
  }), 0.92));
  const list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (const v of regions) {
    const t = rng(v.seed), from = v.from ?? 0, stems = Math.max(2, Math.round(v.w * 0.75)), tall = Array.from({ length: stems }, () => ({ x: t() * v.w, h: from + (v.h - from) * Math.min(1, v.amount * t.range(0.45, 1.5)), s: t.range(0.35, 1.0), bend: t.range(-0.5, 0.5) }));
    const n = Math.round(v.w * (v.h - from) * v.amount * 38 * scale);
    for (let i = 0; i < n; i++) {
      const k = tall[Math.floor(t() * stems)], u = 1 - Math.pow(t(), 0.75), y = from + (k.h - from) * u;
      const x = k.x + k.bend * u * 1.5 + (t() + t() - 1) * k.s * (1.5 - u * 0.9);
      if (x < -0.1 || x > v.w + 0.1) continue;
      if (v.open.some((o) => x > o.x0 + 0.08 && x < o.x1 - 0.08 && y > o.y0 + 0.05 && y < o.y1 - 0.05) && t() < 0.93) continue;
      const over = v.z > 0.2 && y < 2.8;
      p.set(x, y, (over ? 0.03 : v.z) + 0.05 + t() * 0.13); s.setScalar(t.range(0.2, 0.42));
      m.compose(p, q.setFromEuler(e.set(t.range(-0.75, 0.1), t.range(-0.6, 0.6), t() * 6.3)), s).premultiply(v.m);
      list.push(m.clone(), c.setHSL(0.27 + t() * 0.06, 0.25, t.range(0.2, 0.5)).clone());
    }
  }
  return list.length ? instances(new THREE.PlaneGeometry(1, 1), look, list) : null;
}

const leafy = (map, roughness, upright) => weatherise(new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness }), { key: upright ? 'blade' : 'leaf', porous: 0.3 },
  // grass is lit from above whichever side of the blade you see
  upright && ((s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }));

function instances(geo, mat, list) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length / 2);
  for (let i = 0; i < list.length; i += 2) { mesh.setMatrixAt(i / 2, list[i]); mesh.setColorAt(i / 2, list[i + 1]); }
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.own = 'instances'; mesh.computeBoundingSphere();
  return mesh;
}

/** Bare winter trees, grown from a few seeds. Returns a function that makes the meshes for one patch of them. */
export function treeKit(terrain, barkMap) {
  const mat = weatherise(new THREE.MeshStandardMaterial({ map: barkMap.map, normalMap: barkMap.normalMap, color: 0x6a5f52, roughness: 0.95 }), { key: 'bark', porous: 0.9 });
  const grow = (light) => [3, 11, 23, 42].map((seed) => { // `light`: the same trees without their finest twigs, for a distance
    const r = rng(seed), pos = [], nor = [], uv = [], idx = [];
    const limb = (a, dir, len, r0, depth) => {
      const segs = [6, 4, 3, 2, 1][depth], sides = [9, 6, 4, 3, 3][depth];
      const drawn = !light || depth < 4; let p = a.clone(), d = dir.clone(), base = pos.length / 3;
      const r1 = r0 * (depth === 0 ? 0.55 : 0.4), kids = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs, rad = r0 + (r1 - r0) * t + (depth === 0 && i === 0 ? r0 * 0.5 : 0);
        const x = new THREE.Vector3(1, 0.3, 0.2).cross(d).normalize(), z = x.clone().cross(d).normalize();
        if (drawn) for (let s = 0; s <= sides; s++) { const g = (s / sides) * Math.PI * 2, n = x.clone().multiplyScalar(Math.cos(g)).addScaledVector(z, Math.sin(g)); pos.push(p.x + n.x * rad, p.y + n.y * rad, p.z + n.z * rad); nor.push(n.x, n.y, n.z); uv.push(s / sides, (t * len) / 1.2); }
        if (i < segs) {
          if (drawn) for (let s = 0; s < sides; s++) { const o = base + i * (sides + 1) + s; idx.push(o, o + sides + 1, o + 1, o + 1, o + sides + 1, o + sides + 2); }
          p.addScaledVector(d, len / segs); const k = 0.16 + depth * 0.05;
          d.add(new THREE.Vector3(r.range(-k, k), r.range(-0.02, depth > 1 ? 0.16 : 0.08), r.range(-k, k))).normalize();
          if (depth ? t > 0.1 : t > 0.45) kids.push([p.clone(), d.clone(), rad]);
        }
      }
      if (depth >= 4) return;
      for (const [q, dd, rad] of kids) for (let c = 0; c < (depth === 1 || depth === 3 ? 2 : 1 + (depth === 0)); c++) {
        if (r.chance(0.12)) continue;
        const nd = dd.clone().add(new THREE.Vector3(r.range(-1, 1), r.range(-0.1, 0.35), r.range(-1, 1)).multiplyScalar(1.15)).normalize();
        limb(q, nd, len * r.range(0.5, 0.78), rad * r.range(0.4, 0.62), depth + 1);
      }
      limb(p, d, len * 0.6, r1, depth + 1);
    };
    limb(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(r.range(-0.1, 0.1), 1, r.range(-0.1, 0.1)).normalize(), 3.6, 0.23, 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  });
  const full = grow(false), sparse = grow(true), white = new THREE.Color(1, 1, 1);
  return (spots, light = false) => {
    const variants = light ? sparse : full, lists = variants.map(() => []);
    for (const [x, z, s] of spots) {
      const r = rng(Math.floor(x * 31 + z * 977) >>> 0), y = terrain.height(x, z);
      lists[r.int(0, 3)].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.3, 0)), new THREE.Vector3(s, s, s)), white);
    }
    return lists.map((l, i) => l.length && instances(variants[i], mat, l)).filter(Boolean);
  };
}

/** Yews and cypresses, dark cones of drooping sprays, and hedges cut from the same stuff. */
export function evergreenKit(terrain) {
  const r = rng(61), map = canvas(256, (g, S) => {
    for (let i = 0; i < 26; i++) { // sprays hanging from the top edge
      const x = r.range(0.15, 0.85) * S, l = r.range(0.45, 0.95) * S, bend = r.range(-0.2, 0.2) * S;
      for (let k = 0; k < 24; k++) { const t = k / 24, px = x + bend * t * t, py = t * l, w = (1 - t * 0.7) * 24, q = r.range(0.6, 1.2); g.strokeStyle = `rgb(${34 * q},${50 * q},${34 * q})`; g.lineWidth = 2.4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * w, py + w * 0.8); g.stroke(); } }
    }
  });
  const pos = [], nor = [], uv = [], n = 420;
  for (let i = 0; i < n; i++) {
    const t = Math.pow(r(), 0.8), a = r() * 6.283, rad = 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.12 + t * 0.88)), 0.7) * r.range(0.72, 1), c = Math.cos(a), s = Math.sin(a), y = 0.05 + t * 0.95, w = 0.2 * (1.2 - t * 0.6), h = 0.15, turn = r.range(-0.5, 0.5);
    const ux = -Math.sin(a + turn), uz = Math.cos(a + turn), P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [c * (rad + v * 0.06) + ux * u * w, y - v * h, s * (rad + v * 0.06) + uz * u * w]);
    for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(...P[k]); nor.push(c * 0.85, 0.5, s * 0.85); uv.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 0 : 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mat = leafy(map, 0.95), white = new THREE.Color(1, 1, 1);
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), place = (x, y, z, a, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(0, a, 0)), new THREE.Vector3(sx, sy, sz));
  // a hedge panel: sprays over the faces and top of a 1 m block
  const hp = [], hn = [], hu = [];
  for (let i = 0; i < 90; i++) {
    const top = i < 22, s = i % 2 ? 1 : -1, x = r.range(-0.55, 0.55), y = top ? r.range(0.9, 1.04) : r.range(0.12, 1), z = top ? r.range(-0.4, 0.4) : s * r.range(0.3, 0.46), w = 0.17, h = 0.24, lean = top ? 0.16 : 0.05, turn = r.range(-0.7, 0.7), roll = r.range(-0.9, 0.9), cr = Math.cos(roll), sr = Math.sin(roll);
    const P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => { const a = u * w, d = -v * h, p = a * cr - d * sr, q = a * sr + d * cr; return [x + Math.cos(turn) * p, y + q + 0.06, z + Math.sin(turn) * p + s * v * lean]; });
    for (const k of [0, 2, 1, 0, 3, 2]) { hp.push(...P[k]); hn.push(0, top ? 0.9 : 0.4, top ? 0.3 * s : 0.9 * s); hu.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 0 : 1); }
  }
  const hedge = new THREE.BufferGeometry(); hedge.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hedge.setAttribute('normal', new THREE.Float32BufferAttribute(hn, 3)); hedge.setAttribute('uv', new THREE.Float32BufferAttribute(hu, 2));
  const core = new THREE.BoxGeometry(1.02, 0.92, 0.56).translate(0, 0.44, 0), dark = weatherise(new THREE.MeshStandardMaterial({ color: 0x0b100a, roughness: 1 }), { key: 'core' });
  return {
    trees: (spots) => { const l = []; for (const [x, z, h, w] of spots) l.push(place(x, terrain.height(x, z) - 0.2, z, (x * 7 + z * 3) % 6.3, w, h, w), white); return l.length ? [instances(geo, mat, l)] : []; },
    hedges: (spots) => { const l = []; for (const q of spots) { const t = rng(q.seed); l.push(place(q.x, q.y - 0.1, q.z, -Math.atan2(q.dz, q.dx) + t.range(-0.05, 0.05), q.w * t.range(1, 1.08), q.h * t.range(0.9, 1.12), t.range(0.9, 1.3)), new THREE.Color().setHSL(0.3, 0.1, t.range(0.45, 0.85))); } return l.length ? [instances(hedge, mat, l), instances(core, dark, l)] : []; },
  };
}

/** Fallen leaves in drifts and dead grass pushing through the edges of the paving, one 32 m patch at a time. */
export function litterKit(terrain, physics, scale) {
  let r;
  r = rng(31); const m = new THREE.Matrix4(), c = new THREE.Color(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), P = 32;
  const leaf = canvas(64, (g, S) => { g.translate(S / 2, S / 2); g.fillStyle = '#9a7a50'; leafPath(g, S * 0.95); g.fill(); g.strokeStyle = 'rgba(50,30,10,.6)'; g.beginPath(); g.moveTo(0, S * 0.45); g.lineTo(0, -S * 0.45); g.stroke(); });
  const geo = new THREE.PlaneGeometry(1, 1, 2, 2); geo.rotateX(-Math.PI / 2);
  const gp = geo.attributes.position; for (let i = 0; i < gp.count; i++) gp.setY(i, (gp.getX(i) ** 2 + gp.getZ(i) ** 2) * 0.55); geo.computeVertexNormals();
  const blades = canvas(128, (g, S) => { for (let i = 0; i < 44; i++) { const x = r.range(0.25, 0.75) * S, k = r.range(0.6, 1.1); g.strokeStyle = `rgb(${118 * k},${108 * k},${66 * k})`; g.lineWidth = r.range(1.4, 3); g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x + r.range(-10, 10), S * 0.5, x + r.range(-46, 46), r.range(0.04, 0.55) * S); g.stroke(); } });
  const tuft = new THREE.BufferGeometry(), TP = [], U = [], N = [];
  for (const a of [0, 1.05, 2.1]) { const x = Math.cos(a) / 2, z = Math.sin(a) / 2; for (const [k, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { TP.push(x * k, y, z * k); U.push((k + 1) / 2, y); N.push(0, 1, 0); } }
  tuft.setAttribute('position', new THREE.Float32BufferAttribute(TP, 3)); tuft.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const leafMat = leafy(leaf, 0.7), tuftMat = leafy(blades, 0.9, true), hue = () => c.setHSL(r.range(0.12, 0.2), 0.25, r.range(0.35, 0.75)).clone();
  /** Steps through the patch whose corner is (i, j) * 32 m, a little at a time; ends with its [leaves, tufts]. */
  return function* (i, j) {
    r = rng((i * 7919 + j * 104729 + 31) >>> 0); const leaves = [], tufts = [], own = r; let n;
    const grass = (x, z, k) => { m.compose(v.set(x, terrain.height(x, z) - 0.02, z), q.setFromEuler(e.set(0, r() * 6.3, 0)), s.set(k, k * r.range(0.7, 1.3), k)); tufts.push(m.clone(), hue()); };
    const water = (x, z) => terrain.streamLines.distance(x, z) < 1 || terrain.data.lakes.some((l) => Math.abs(l.pts[0][0] - x) < 400 && inPoly(l.pts, x, z));
    for (n = 0; n < 900 * scale; n++) {
      if (n % 150 === 149) { yield; r = own; }
      const x = (i + r()) * P, z = (j + r()) * P, ed = terrain.roadEdge(x, z);
      if ((Math.abs(ed) > 0.5 && r.chance(0.6)) || physics.blocked(x, z) || (terrain.trailLines?.distance(x, z) < 0.1 && r.chance(0.8))) continue;
      m.compose(v.set(x, terrain.height(x, z) + 0.012, z), q.setFromEuler(e.set(r.range(-0.4, 0.4), r() * 6.3, r.range(-0.4, 0.4))), s.setScalar(r.range(0.05, 0.12)));
      leaves.push(m.clone(), c.setHSL(r.range(0.05, 0.1), 0.4, r.range(0.3, 0.75)).clone());
    }
    const wild = terrain.roadEdge((i + 0.5) * P, (j + 0.5) * P) > 14 ? 1.7 : 1.15;
    for (n = 0; n < 1300 * wild * scale; n++) {
      if (n % 150 === 149) { yield; r = own; }
      const x = (i + r()) * P, z = (j + r()) * P, ed = terrain.roadEdge(x, z), yard = inside(CHURCHYARD.bounds, x, z);
      if (yard) { if (pathDistance(x, z) > 1.1 && !physics.blocked(x, z)) grass(x, z, r.range(0.2, 0.7)); } else if (r.chance(0.6)) { if (Math.abs(ed) < 0.2) grass(x, z, r.range(0.08, 0.25)); else if (ed > 3.6 && terrain.pathLines.distance(x, z) > 0.2 && !(terrain.trailLines?.distance(x, z) < 0.12) && !physics.blocked(x, z) && !water(x, z)) grass(x, z, r.range(0.2, 0.5 + 0.4 * r())); }
    }
    yield; r = own;
    const seen = new Set();
    for (let a = 4; a < P; a += 8) for (let d = 4; d < P; d += 8) for (const b of physics.near(i * P + a, j * P + d).boxes) if (b.hx > 0.8 && !seen.has(b) && !b.seeThrough && Math.floor(b.x / P) === i && Math.floor(b.z / P) === j) { seen.add(b); for (let k = 0; k < b.hx * 4; k++) { const u = r.range(-b.hx, b.hx), w = (b.hz + r.range(0.02, 0.25)) * (r.chance(0.7) ? 1 : -1), x = b.x + b.dx * u - b.dz * w, z = b.z + b.dz * u + b.dx * w; if (terrain.roadEdge(x, z) > 0) grass(x, z, r.range(0.12, 0.4)); } }
    return [[geo, leafMat, leaves], [tuft, tuftMat, tufts]].map(([g, mat, l]) => { if (!l.length) return null; const o = instances(g, mat, l); o.castShadow = false; return o; });
  };
}
