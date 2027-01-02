import * as THREE from 'three';
import { ball, bone, join, melt, paint, skin } from '../foodfight/clay.js';
import { MIDWAY } from '../world/grounds.js';
import { TREAD } from '../world/bustle.js';
import { noise } from '../fx/title.js';
import { TAU } from './fair-parts.js';

/**
 * Friendly llamas in all their finery: woven blankets with fringes, bells, pompoms and tassels on their ears. They walk in strings
 * behind whoever leads them, or stand about to be made a fuss of. Each looks along +z; the ground is at 0 and the ears at 1.85 m.
 */
const HIP = 0.86, NECK = [0, 1.06, 0.44], WOOL = ['#f2e8d6', '#b98450', '#6b442c', '#dcc7a2', '#efe9df', '#8f8a84', '#3b2d28', '#d9a56c'];
const GEAR = [['#d6186f', '#ffcf1f', '#12a5a0', '#fff3dc', '#5b2bb5'], ['#e0301e', '#ff9d1c', '#1f9d4d', '#fff3dc', '#1a4fc0'], ['#1c5fd6', '#ff5fa2', '#ffd83a', '#fff3dc', '#e0301e']];
/** Curls all over a smooth shape. */
const curly = (f, a = 0.014, k = 30) => { const g = (x, y, z) => f(x, y, z) - a * (Math.sin(x * k + 1.3 * Math.sin(y * k * 0.7)) * Math.sin(y * k * 0.9 + z * 7) * Math.sin(z * k + 1.1 * Math.sin(x * k * 0.6)) + 0.5 * Math.sin(y * k * 2.1 + x * 9) * Math.sin(z * k * 1.9)); g.box = f.box.map((v, i) => v + (i < 3 ? -a * 2 : a * 2)); return g; };
const shade = (lo, hi, y0, y1) => (x, y) => { const k = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), v = Math.round(255 * (lo + (hi - lo) * k)); return `rgb(${v},${v},${v})`; };
const orb = (x, y, z, r, c) => paint(new THREE.SphereGeometry(r, 9, 7).translate(x, y, z), c);
/** A ball of wool ends. */
const pom = (x, y, z, r, c) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.28 * (noise(Math.round(p.getX(i) * 900), Math.round(p.getY(i) * 900 + p.getZ(i) * 313)) - 0.5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return paint(g.translate(x, y, z), c); };
const tassel = (x, y, z, l, c, top = '#ffcf1f') => [orb(x, y, z, 0.02, top), paint(new THREE.ConeGeometry(0.026, l, 7).translate(x, y - l / 2, z), c)];

const BODY = melt([ball(0, 1.02, 0.02, 0.25, 0.265, 0.5), ball(0, 1.04, 0.32, 0.215, 0.25, 0.25), ball(0, 1.05, -0.36, 0.225, 0.24, 0.24), bone([0, 1.16, -0.52], [0, 1.0, -0.68], 0.075, 0.05), ...[-1, 1].flatMap((e) => [ball(e * 0.125, 0.86, 0.34, 0.1, 0.19, 0.12), ball(e * 0.13, 0.86, -0.36, 0.115, 0.2, 0.15)])], 0.12);
/** The top line and sides of the body, for a cloth to lie on: how far out it is, `a` round from the top, at `z`. */
const over = (a, z) => { let r = 0.6; for (let i = 0; i < 40; i++) { const d = BODY(Math.sin(a) * r, 1.02 + Math.cos(a) * r, z); if (d < 0.002) break; r -= d * 0.8; } return r; };
function blanket([base, one, two, pale, deep]) {
  const N = 46, L = 34, z0 = -0.47, z1 = 0.3, pos = [], col = [], idx = [], C = new THREE.Color(), out = []; for (let j = 0; j <= L; j++) for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1, v = j / L, z = z0 + (z1 - z0) * v, drop = Math.abs(u) * 1.02, a = Math.min(1.45, drop * 1.72) * Math.sign(u), r = over(a, z) + 0.022, hang = Math.max(0, drop * 1.72 - 1.45) * 0.27; pos.push(Math.sin(a) * r + Math.sign(u) * 0.01 * Math.sin(z * 30) * (hang > 0 ? 1 : 0), 1.02 + Math.cos(a) * r - hang, z);
    const q = Math.abs(u), zig = Math.abs(((v * 9) % 1) - 0.5) * 0.14, edge = v < 0.06 || v > 0.94 || q > 0.94; C.set(edge ? one : q > 0.84 ? two : q > 0.79 ? pale : q > 0.6 + zig - 0.07 && q < 0.68 + zig - 0.07 ? pale : q > 0.46 && q < 0.52 ? one : q > 0.41 && q < 0.44 ? deep : q < 0.06 ? two : q < 0.1 ? pale : q > 0.2 && q < 0.34 && (Math.abs(((v * 5) % 1) - 0.5) * 0.24 > Math.abs(q - 0.27)) ? one : base); col.push(C.r, C.g, C.b);
  }
  for (let j = 0; j < L; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; if (n.getY(Math.floor(L / 2) * (N + 1) + N / 2) < 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); out.push(g); const at = (i, j) => { const k = (j * (N + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; };
  for (const i of [0, N]) for (let j = 0; j <= L; j += 1) { const [x, y, z] = at(i, j); out.push(paint(new THREE.CylinderGeometry(0.006, 0.012, 0.1, 4).translate(x, y - 0.05, z), [one, two, pale, base][j % 4])); } for (const i of [0, N]) for (const j of [0, L]) { const [x, y, z] = at(i, j); out.push(pom(x, y - 0.03, z, 0.045, two)); }
  return out;
}
function neck(k) {
  const wool = melt([bone([0, -0.04, -0.04], [0, 0.47, 0.13], 0.15, 0.098), ball(0, 0.56, 0.15, 0.098, 0.105, 0.115), ball(0, 0.645, 0.1, 0.07, 0.055, 0.07)], 0.07), face = melt([ball(0, 0.555, 0.2, 0.078, 0.08, 0.1), bone([0, 0.545, 0.26], [0, 0.515, 0.36], 0.058, 0.048), ball(0, 0.5, 0.35, 0.05, 0.036, 0.045)], 0.05), skinned = skin(curly(wool, 0.011, 34), 0.023 * k, shade(0.74, 1, 0, 0.5)), out = [skinned, skin(face, 0.015 * Math.sqrt(k), (a, b, c) => (c > 0.37 ? '#8d7c70' : '#f4ece2'))];
  for (const e of [-1, 1]) { const ear = new THREE.ConeGeometry(0.032, 0.19, 9).scale(1, 1, 0.5).rotateZ(-e * 0.2).translate(e * 0.07, 0.735, 0.1); out.push(paint(ear, '#e8dccb')); } return join(out);
}
/** What does not take the wool's colour: eyes, nose, hooves, a smile. */
const features = () => join([-1, 1].flatMap((e) => [orb(e * 0.066, 0.585, 0.243, 0.0235, '#1a100c'), orb(e * 0.079, 0.593, 0.256, 0.0065, '#ffffff'), paint(new THREE.TorusGeometry(0.027, 0.0055, 5, 10, 2.5).rotateY(e * 1.15).translate(e * 0.069, 0.588, 0.243), '#20130d'), orb(e * 0.017, 0.535, 0.4, 0.0075, '#1d1210')]), paint(new THREE.TorusGeometry(0.036, 0.0055, 5, 14, Math.PI * 0.86).rotateZ(Math.PI * 1.07).rotateX(0.25).translate(0, 0.512, 0.395), '#3a1f1a'));
function finery([base, one, two, pale, deep]) {
  const band = (y, z, r, c, t = 0.011) => paint(new THREE.TorusGeometry(r, t, 6, 20).rotateX(Math.PI / 2 - 0.3).translate(0, y, z), c), out = [band(0.1, 0.005, 0.157, one, 0.02), band(0.135, 0.018, 0.151, base, 0.014), band(0.4, 0.112, 0.117, two, 0.013), paint(new THREE.TorusGeometry(0.066, 0.008, 5, 16).rotateX(0.2).translate(0, 0.53, 0.3), base), paint(new THREE.TorusGeometry(0.094, 0.008, 5, 18).rotateX(0.5).translate(0, 0.575, 0.185), base)];
  for (let i = 0; i < 9; i++) { const a = -1.2 + (i / 8) * 2.4; out.push(pom(Math.sin(a) * 0.165, 0.06 - 0.035 * Math.cos(a), 0.01 + Math.cos(a) * 0.165, 0.032, [one, two, base, pale, deep][i % 5])); } out.push(paint(new THREE.CylinderGeometry(0.018, 0.04, 0.065, 12).translate(0, -0.05, 0.2), '#e8b82e'), orb(0, -0.085, 0.2, 0.013, '#7a5210'));
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; out.push(pom(Math.sin(a) * 0.078, 0.69 + 0.022 * Math.cos(a), 0.15, 0.03, [two, one, base, one, two][i])); } for (const e of [-1, 1]) { out.push(...tassel(e * 0.092, 0.82, 0.1, 0.13, e > 0 ? one : base), pom(e * 0.09, 0.835, 0.1, 0.022, two), ...tassel(e * 0.098, 0.55, 0.19, 0.12, two, one)); } return out;
}
const LEG = (back, k) => { const f = melt([bone([0, 0, 0], [0, -0.34, back ? 0.03 : 0], 0.082, 0.052), bone([0, -0.34, back ? 0.03 : 0], [0, -0.79, back ? -0.03 : 0], 0.045, 0.033), ball(0, -0.37, back ? 0.03 : 0.005, 0.048, 0.05, 0.05)], 0.05); return skin(curly(f, 0.006, 40), 0.022 * k, shade(0.72, 0.95, -0.8, 0)); };
const HOOF = () => join([-1, 1].map((e) => paint(new THREE.SphereGeometry(0.035, 8, 6).scale(0.75, 0.9, 1.35).translate(e * 0.021, -0.828, 0.012), '#2b211d')), [0.02, 0.05].map((y, i) => paint(new THREE.TorusGeometry(0.046, 0.011, 5, 12).rotateX(Math.PI / 2).translate(0, -0.56 - y, 0), i ? '#ffcf1f' : '#d6186f')));

const kept = {}; /** `k`: how much coarser. */ const shapes = (k) => (kept[k] ??= { body: skin(curly(BODY), 0.034 * k, shade(0.62, 1, 0.68, 1.15)), neck: neck(k), features: features(), fore: LEG(false, k), hind: LEG(true, k), hoof: HOOF(), cloth: GEAR.map((g) => join(blanket(g))), finery: GEAR.map((g) => join(finery(g))) });

export class Llamas {
  /** `groups`: world/bustle.js's; `height(x, z)`: of the ground; `crowd`: where whoever leads them comes from. */
  constructor({ groups, still, height, crowd = null, low = false, calm = false }) {
    this.height = height; this.calm = calm; this.group = new THREE.Group(); this.group.name = 'llamas'; this.all = []; const S = shapes(low ? 1.7 : 1), P = new THREE.Vector3();
    groups.forEach(({ way, n }, g) => { const curve = new THREE.CatmullRomCurve3(way.map(([s, o]) => { const [x, z] = MIDWAY.at(s, o); return P.clone().set(x, 0, z); }), true, 'centripetal'), long = curve.getLength(); curve.arcLengthDivisions = 400; curve.updateArcLengths(); const from = long * (0.12 + 0.3 * g); for (let i = 0, N = low ? Math.ceil(n / 2) : n; i < N; i++) this.all.push({ curve, long, at: from - i * TREAD.gap, leader: i ? null : this.lead(crowd) }); }); still.forEach(([s, o, turn]) => { const [x, z] = MIDWAY.at(s, o); this.all.push({ x, z, face: Math.atan2(MIDWAY.dx, MIDWAY.dz) + turn }); });
    this.all.forEach((l, i) => Object.assign(l, { i, step: noise(i, 31), size: 0.93 + 0.16 * noise(i, 32), gear: i % 3 })); const N = this.all.length, wool = new THREE.MeshLambertMaterial({ vertexColors: true }), cloth = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), tone = new THREE.Color(), make = (g, n, m, tint) => { const o = new THREE.InstancedMesh(g, m, n); if (tint) for (let i = 0; i < n; i++) o.setColorAt(i, tone.set(WOOL[tint(i) % WOOL.length]).multiplyScalar(0.6)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.group.add(o); return o; }; cloth.color.setScalar(0.62); this.wool = wool;
    this.parts = { body: make(S.body, N, wool, (i) => i), neck: make(S.neck, N, wool, (i) => i), fore: make(S.fore, N * 2, wool, (i) => i >> 1), hind: make(S.hind, N * 2, wool, (i) => i >> 1), features: make(S.features, N, cloth), hoof: make(S.hoof, N * 4, cloth), cloth: S.cloth.map((g, k) => make(g, this.all.filter((l) => l.gear === k).length, cloth)), finery: S.finery.map((g, k) => make(g, this.all.filter((l) => l.gear === k).length, cloth)) };
  }
  lead(crowd) { return crowd?.add({ move: 'walk', x: 0, y: -50, z: 0, face: 0, top: '#c2185b', low: '#2a3350' }) ?? null; }

  /** `t`: seconds. */
  update(t) {
    const { parts } = this, q = new THREE.Vector3(), d = new THREE.Vector3(), M = new THREE.Matrix4(), B = new THREE.Matrix4(), L = new THREE.Matrix4(), T = new THREE.Matrix4(), E = new THREE.Euler(), n = [0, 0, 0];
    for (const l of this.all) {
      const { i, size } = l, walks = !!l.curve, gone = walks ? t * TREAD.pace : 0, phase = (gone / TREAD.stride + l.step) * TAU; let x = l.x, z = l.z, face = l.face;
      if (walks) { const at = (a) => ((((l.at + gone + a) / l.long) % 1) + 1) % 1; l.curve.getPointAt(at(0), q); l.curve.getPointAt(at(0.5), d); x = q.x; z = q.z; face = Math.atan2(d.x - x, d.z - z); if (l.leader) { l.curve.getPointAt(at(1.35), q); l.curve.getPointAt(at(1.8), d); l.leader.set({ x: q.x, z: q.z, y: this.height(q.x, q.z), face: Math.atan2(d.x - q.x, d.z - q.z) }); } }
      M.makeRotationY(face).scale(q.setScalar(size)).setPosition(x, this.height(x, z) - 0.005, z); B.copy(M).multiply(T.makeRotationZ(walks ? 0.02 * Math.sin(phase) : 0.01 * Math.sin(t * 0.9 + i)).setPosition(0, walks ? 0.014 * Math.cos(phase * 2) : 0, 0)); parts.body.setMatrixAt(i, B); const k = n[l.gear]++; parts.cloth[l.gear].setMatrixAt(k, B);
      E.set(walks ? 0.06 + 0.05 * Math.sin(phase * 2) : 0.12 * Math.max(0, Math.sin(t * 0.5 + i * 2)), 0.45 * Math.sin(t * 0.37 + i * 1.7) * Math.max(0, Math.sin(t * 0.21 + i)) + (walks ? 0 : 0.3 * Math.sin(t * 0.6 + i)), 0.05 * Math.sin(t * 0.8 + i), 'YXZ'); L.copy(B).multiply(T.makeRotationFromEuler(E).setPosition(...NECK)); parts.neck.setMatrixAt(i, L); parts.features.setMatrixAt(i, L); parts.finery[l.gear].setMatrixAt(k, L);
      for (let j = 0; j < 4; j++) { const back = j > 1, e = j % 2 ? 1 : -1, p = phase + [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5][j], a = walks ? 0.33 * Math.sin(p) : 0, lift = walks ? Math.max(0, Math.cos(p)) * 0.045 : 0; L.copy(M).multiply(T.makeRotationX(-a).setPosition(e * 0.135, HIP + lift, back ? -0.38 : 0.36)); parts[back ? 'hind' : 'fore'].setMatrixAt(i * 2 + (j % 2), L); parts.hoof.setMatrixAt(i * 4 + j, L); }
    }
    for (const m of Object.values(parts).flat()) m.instanceMatrix.needsUpdate = true;
  }
  dispose() { for (const m of Object.values(this.parts).flat()) m.dispose(); this.group.removeFromParent(); }
}
