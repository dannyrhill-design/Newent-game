import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EAGLE } from '../world/birds.js';
import { canvas, noise, picture } from '../fx/title.js';
import { mirrored } from '../fx/water.js';

/**
 * The building at the birds of prey centre: an eagle with its wings outstretched, standing on a round tower. Its feathers are
 * plates of old bronze and painted oak laid over one another like tiles, each one placed on its own, and there are rooms behind
 * the windows in its breast. All of it is worked out here, so there is nothing to fetch. It is made looking along +z, in metres.
 */
const V = (...a) => new THREE.Vector3(...a), mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const DRUM = 3.7, RIM = 4.5; // the tower: how high, and how wide

/** The body, from the tower to the neck: height, half its width, half its depth, and how far forward its middle is. */
const BODY = [[3.3, 2.3, 2.1, -0.5], [5, 3.4, 3, -0.35], [7.5, 4.15, 3.55, -0.1], [10, 4.3, 3.6, 0.1], [12.5, 3.85, 3.25, 0.35], [14.6, 3, 2.6, 0.7], [16.4, 2.15, 2.05, 1.05], [18, 1.75, 1.8, 1.3]];
const girth = (y) => { let i = 1; while (i < BODY.length - 1 && BODY[i][0] < y) i++; const a = BODY[i - 1], b = BODY[i], t = smooth(0, 1, (y - a[0]) / (b[0] - a[0])) * 0.5 + clamp((y - a[0]) / (b[0] - a[0])) * 0.5; return [1, 2, 3].map((k) => mix(a[k], b[k], t)); };
/** A spot on it, `a` round from the front, and the way out from there. */
const skin = (y, a, out = 0) => { const [w, d, f] = girth(y), p = V(Math.sin(a) * w, y, f + Math.cos(a) * d), n = V(Math.sin(a) / w, 0, Math.cos(a) / d).normalize(), [w2, d2, f2] = girth(y + 0.2); n.y = -((w2 - w) * Math.abs(n.x) + (d2 - d + (f2 - f) * Math.sign(n.z || 1)) * Math.abs(n.z)) / 0.2; n.normalize(); return { p: p.addScaledVector(n, out), n }; };

/** The windows in its breast, each [height, way round from the front, width, height of it]. */
const WINDOWS = [[6.1, 0, 0.9, 1.5], [6.1, 0.42, 0.7, 1.2], [6.1, -0.42, 0.7, 1.2], [8.9, 0.24, 0.85, 1.6], [8.9, -0.24, 0.85, 1.6], [8.9, 0.72, 0.7, 1.3], [8.9, -0.72, 0.7, 1.3], [11.8, 0, 1, 1.9], [11.8, 0.46, 0.7, 1.4], [11.8, -0.46, 0.7, 1.4], [7.5, 1.35, 0.7, 1.3], [7.5, -1.35, 0.7, 1.3], [10.4, 1.3, 0.7, 1.3], [10.4, -1.3, 0.7, 1.3], [7.4, 2.5, 0.7, 1.3], [7.4, -2.5, 0.7, 1.3], [10.6, 2.75, 0.7, 1.3], [10.6, -2.75, 0.7, 1.3]];

/** One feather, hanging down from its root, one metre wide and one long, its face to +z. */
function blade() {
  const pos = [], uv = [], idx = [], n = 7, half = [0.24, 0.42, 0.49, 0.5, 0.47, 0.36, 0.2, 0]; for (let i = 0; i <= n; i++) { const t = i / n; for (const s of [-1, 0, 1]) { const x = half[i] * s; pos.push(x, -t, (s ? -0.09 : 0.03) + 0.10 * t * t); uv.push(0.5 + x, 1 - t); } if (i < n) { const a = i * 3; for (const k of [0, 1]) idx.push(a + k, a + 3 + k, a + 1 + k, a + 1 + k, a + 3 + k, a + 4 + k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** A round pipe through `pts`, as thick at each as `r` says. */
function pipe(pts, r, sides = 9) {
  const pos = [], idx = [], n = pts.length; let u = V(1, 0, 0); for (let i = 0; i < n; i++) { const d = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); u = u.clone().addScaledVector(d, -u.dot(d)); if (u.lengthSq() < 1e-4) u = V(0, 0, 1).addScaledVector(d, -d.z); u.normalize(); const w = d.clone().cross(u); for (let j = 0; j < sides; j++) { const a = (j / sides) * Math.PI * 2, p = pts[i].clone().addScaledVector(u, Math.cos(a) * r[i]).addScaledVector(w, Math.sin(a) * r[i]); pos.push(p.x, p.y, p.z); if (i < n - 1) { const A = i * sides + j, B = i * sides + ((j + 1) % sides); idx.push(A, B, A + sides, B, B + sides, A + sides); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const arc = (a, b, c, n = 9) => new THREE.QuadraticBezierCurve3(a, b, c).getPoints(n), taper = (a, b, n = 10, e = 1) => Array.from({ length: n }, (_, i) => mix(a, b, (i / (n - 1)) ** e)), moved = (g, x, y, z) => g.translate(x, y, z), join = (list) => mergeGeometries(list.map((g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!/^(position|normal|uv)$/.test(k)) o.deleteAttribute(k); return o; }));

const PLUME = () => picture(canvas(128, 256, (g) => { // a shaft down the middle and barbs off it, with worn edges
  g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, 128, 256); for (let y = -60; y < 256; y += 3) for (const s of [-1, 1]) { const v = noise(y + 70, s + 2); g.strokeStyle = v > 0.5 ? `rgba(255, 246, 224, ${0.5 * v})` : `rgba(40, 28, 18, ${0.55 * (1 - v)})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(64, y); g.lineTo(64 + s * 66, y + 46); g.stroke(); }
  for (const [x, a] of [[0, 0], [128, 1]]) { const c = g.createLinearGradient(x, 0, x + (a ? -30 : 30), 0); c.addColorStop(0, 'rgba(20, 13, 8, .7)'); c.addColorStop(1, 'rgba(20, 13, 8, 0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 256); } const c = g.createLinearGradient(0, 0, 0, 256); c.addColorStop(0, 'rgba(15, 10, 6, .75)'); c.addColorStop(0.45, 'rgba(15, 10, 6, 0)'); c.addColorStop(0.9, 'rgba(255, 236, 190, .12)'); c.addColorStop(1, 'rgba(255, 236, 190, .4)'); g.fillStyle = c; g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#f0e4c6'; g.fillRect(62, 0, 4, 250); g.fillStyle = 'rgba(30, 20, 12, .6)'; g.fillRect(66, 0, 2, 250); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(70, 120, 104, ${0.24 * noise(i, 5)})`; g.beginPath(); g.ellipse(noise(i, 1) * 128, noise(i, 2) * 200, 4 + 9 * noise(i, 3), 6 + 20 * noise(i, 4), 0, 0, 7); g.fill(); } // verdigris running down
}));
const STONE = () => picture(canvas(512, 256, (g) => {
  g.fillStyle = '#8d8778'; g.fillRect(0, 0, 512, 256); for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) { const x = c * 64 - (r % 2) * 32, v = 92 + 62 * noise(c + 1, r + 3); g.fillStyle = `rgb(${v}, ${v * 0.95}, ${v * 0.84})`; g.fillRect(x + 2, r * 32 + 2, 61, 29); g.fillStyle = 'rgba(255, 250, 230, .16)'; g.fillRect(x + 2, r * 32 + 2, 61, 3); g.fillStyle = 'rgba(0, 0, 0, .28)'; g.fillRect(x + 2, r * 32 + 27, 61, 4); }
  for (let i = 0; i < 900; i++) { g.fillStyle = noise(i, 6) > 0.5 ? `rgba(30, 28, 22, ${0.35 * noise(i, 4)})` : `rgba(92, 110, 62, ${0.35 * noise(i, 5)})`; g.beginPath(); g.arc(noise(i, 1) * 512, 256 * noise(i, 2) ** 0.7, 1 + 4 * noise(i, 3), 0, 7); g.fill(); }
}), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });

/** Where every feather goes: [x, y, z, matrix columns...] as a matrix and a colour. */
function plumage(put) {
  const BROWN = [[0.30, 0.17, 0.075], [0.23, 0.125, 0.055], [0.37, 0.22, 0.10], [0.26, 0.155, 0.08]], DARK = [[0.13, 0.085, 0.055], [0.17, 0.105, 0.06], [0.10, 0.07, 0.05]], GOLD = [[0.62, 0.42, 0.17], [0.72, 0.52, 0.24], [0.55, 0.35, 0.13]], tint = (list, k, v = 1) => list[Math.floor(noise(k, 11) * 0.999 * list.length)].map((c) => c * v * (0.8 + 0.4 * noise(k, 12)));
  let k = 0;
  for (let y = 3.9, row = 0; y < 18.6; y += mix(0.56, 0.4, y / 18), row++) { // the body, from the feet up, each row over the one below
    const [w, d] = girth(y), size = mix(1.0, 0.6, smooth(6, 17, y)), n = Math.round((Math.PI * (w + d)) / (size * 0.62)); for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) / 2) / n) * Math.PI * 2, b = Math.atan2(Math.sin(a), Math.cos(a)); k++; if (WINDOWS.some(([wy, wa, ww, wh]) => { const off = Math.abs(Math.atan2(Math.sin(b - wa), Math.cos(b - wa))) * Math.min(w, d); return off < ww / 2 + size * 0.36 && y > wy - 0.35 && y < wy + wh + size * 1.25 + 0.1; })) continue;
      const { p, n: out } = skin(Math.min(17.9, y), b, 0.05), down = V(0, -1, 0).addScaledVector(out, out.y).normalize(); if (y > 17.9) p.y = y; down.addScaledVector(out, 0.17).normalize(); const neck = smooth(12.5, 16, y); put(p, down, out, size * (1 + 0.15 * noise(k, 1)), size * 1.75, neck > noise(k, 2) ? tint(GOLD, k, 0.9) : tint(BROWN, k));
    }
  }
  for (const s of [-1, 1]) { // the wings: the bones, then a fan of long feathers at the end of each, a row along the arm, and shorter ones over their roots
    const bone = new THREE.CatmullRomCurve3([V(s * 2.4, 14.3, 0.3), V(s * 5.2, 16.7, -0.5), V(s * 9, 18.4, -0.4), V(s * 13.2, 19.6, 0.3), V(s * 15.2, 19.1, 0.7)]), front = (u, lean = 0) => V(s * 0.10, 0.12 + lean, 1).normalize();
    const fan = (u, q) => { const a = mix(0.12, 1.42, smooth(0.62, 1, u) * 0.62 + q * 0.38 * smooth(0.8, 1, u)); return V(s * Math.sin(a), -Math.cos(a), -0.06 - 0.10 * Math.sin(u * 5)).normalize(); };
    for (let i = 0; i < 11; i++) { const q = i / 10, p = bone.getPoint(mix(0.8, 1, q)), a = mix(0.42, 1.50, q ** 0.9); k++; put(p.add(V(0, 0, -0.10 - i * 0.035)), V(s * Math.sin(a), -Math.cos(a), -0.05).normalize(), front(1), 1.55 - 0.35 * q, mix(9.6, 7.4, q ** 2.2), tint(DARK, k)); }
    for (let i = 0; i < 17; i++) { const u = mix(0.04, 0.82, i / 16), p = bone.getPoint(u); k++; put(p.add(V(0, 0, -0.12 - (i % 2) * 0.05)), fan(u, 0), front(u), 1.5, mix(6.4, 8.6, i / 16) * (0.96 + 0.08 * noise(k, 3)), i % 3 ? tint(DARK, k, 1.15) : tint(BROWN, k, 0.8)); }
    for (const [n, long, wide, out, list, v] of [[24, 4.7, 1.15, 0.02, BROWN, 0.85], [30, 3.2, 0.92, 0.14, BROWN, 1.05], [38, 2.1, 0.74, 0.26, BROWN, 1.3], [46, 1.2, 0.6, 0.38, GOLD, 0.75]]) for (const side of [1, -1]) for (let i = 0; i < n; i++) {
      const u = i / (n - 1), p = bone.getPoint(u); k++; const o = front(u); if (side < 0) o.z *= -1; const f = fan(u, u); if (side < 0) f.z *= -1; put(p.add(V(0, 0.10, side * out)), f.addScaledVector(o, 0.05).normalize(), o, wide, long * (0.92 + 0.16 * noise(k, 4)), tint(list, k, v)); }
  }
  for (let i = 0; i < 9; i++) { const q = (i / 8) * 2 - 1; k++; put(V(q * 1.5, 6.6 - Math.abs(q) * 0.3, -2.9 - 0.08 * (i % 2)), V(q * 0.42, -0.86, -0.42).normalize(), V(0, 0.42, -0.9).normalize(), 1.5, 6.6 - Math.abs(q), i % 2 ? tint(DARK, k, 1.2) : tint(BROWN, k, 0.8)); } // the tail
  for (const s of [-1, 1]) for (let r = 0; r < 6; r++) for (let i = 0; i < 13; i++) { const a = ((i + (r % 2) / 2) / 13) * 6.283, w = mix(0.62, 1.15, r / 5); k++; put(V(s * 1.75 + Math.sin(a) * w, 4.35 + r * 0.42, 1.75 + Math.cos(a) * w * 0.9), V(Math.sin(a) * 0.12, -1, Math.cos(a) * 0.12).normalize(), V(Math.sin(a), 0.1, Math.cos(a)).normalize(), 0.62, 1.1, tint(GOLD, k, 0.62)); } // breeches
  const H = V(0, 19.3, 1.75); for (let r = 0; r < 12; r++) { const t = r / 12, ph = mix(2.35, 0.12, t), ring = Math.max(5, Math.round(30 * Math.sin(ph))); for (let i = 0; i < ring; i++) { // the head, swept back from the beak
    const th = ((i + (r % 2) / 2) / ring) * 6.283, n = V(Math.sin(ph) * Math.sin(th), Math.sin(ph) * Math.cos(th), -Math.cos(ph)); if (n.z > 0.72 || (n.z > 0.15 && n.y > -0.25 && n.y < 0.4 && Math.abs(n.x) > 0.45)) continue; k++; const back = V(0, -0.35, -1).addScaledVector(n, -V(0, -0.35, -1).dot(n)); if (back.lengthSq() < 0.02) back.set(0, -1, -0.2); put(H.clone().add(V(n.x * 1.5, n.y * 1.5, n.z * 1.85)), back.normalize().addScaledVector(n, 0.12).normalize(), n, 0.56, 1.05, tint(GOLD, k, 1.12)); } }
}

/** `{ group, glow(k), tick }`: the building at full height with its foot at 0, and `glow` for how brightly its eyes and windows burn. `treat(material, what)` may prepare each material for the place it stands in. */
export function eagle({ treat = (m) => m, anisotropy = 4 } = {}) {
  const group = new THREE.Group(), std = (o, what) => treat(new THREE.MeshStandardMaterial(o), what), add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const plume = PLUME(), stone = STONE(); plume.anisotropy = stone.anisotropy = anisotropy; group.name = 'eagle';
  const M = [], C = [], m = new THREE.Matrix4(), c = new THREE.Color(); plumage((p, down, out, wide, long, tint) => { const y = down.clone().negate(), z = out.clone().addScaledVector(y, -out.dot(y)).normalize(), x = y.clone().cross(z); m.makeBasis(x.multiplyScalar(wide), y.multiplyScalar(long), z.multiplyScalar(wide)).setPosition(p); M.push(m.clone()); C.push(c.setRGB(...tint).clone()); });
  const feathers = new THREE.InstancedMesh(blade(), std({ map: plume, color: 0xffffff, roughness: 0.52, metalness: 0.3, side: THREE.DoubleSide }, 'plate'), M.length); M.forEach((q, i) => { feathers.setMatrixAt(i, q); feathers.setColorAt(i, C[i]); }); feathers.castShadow = feathers.receiveShadow = true; feathers.frustumCulled = false; feathers.userData.own = 'instances'; group.add(feathers);
  // what is under them
  const under = [], shell = new THREE.CylinderGeometry(1, 1, 1, 36, 30, true), at = shell.attributes.position; for (let i = 0; i < at.count; i++) { const y = mix(3.2, 18.2, at.getY(i) + 0.5), a = Math.atan2(at.getX(i), at.getZ(i)), { p } = skin(y, a, -0.06); at.setXYZ(i, p.x, p.y, p.z); } shell.computeVertexNormals(); under.push(shell, moved(new THREE.SphereGeometry(1.46, 24, 18).scale(1, 1, 1.24), 0, 19.3, 1.75));
  for (const s of [-1, 1]) under.push(pipe(new THREE.CatmullRomCurve3([V(s * 1.4, 13.3, 0.5), V(s * 5.2, 16.6, -0.45), V(s * 9, 18.3, -0.35), V(s * 13.2, 19.5, 0.3), V(s * 15.4, 19.1, 0.7)]).getPoints(26), taper(1.05, 0.22, 27)), pipe([V(s * 1.75, 6.8, 1.3), V(s * 1.75, 5.4, 1.75), V(s * 1.75, 4.2, 1.85)], [1.2, 0.9, 0.46]));
  add(join(under), std({ color: 0x2a1c12, roughness: 0.85 }, 'oak'));
  // the beak, the brows and the claws
  const horn = [pipe(arc(V(0, 19.55, 3.2), V(0, 20.1, 5.6), V(0, 17.75, 5.05), 12), [0.72, 0.74, 0.74, 0.71, 0.67, 0.61, 0.54, 0.46, 0.38, 0.29, 0.2, 0.1, 0.01], 14), pipe(arc(V(0, 18.85, 3.0), V(0, 18.6, 4.1), V(0, 18.55, 4.45), 6), [0.5, 0.48, 0.43, 0.35, 0.25, 0.14, 0.02], 12)], black = [];
  for (const s of [-1, 1]) for (const [a, long, big] of [[-0.42, 2.1, 1], [0.02, 2.35, 1.1], [0.46, 2.1, 1], [2.9, 1.3, 0.9]]) { const x = s * 1.75, d = V(Math.sin(a * s), 0, Math.cos(a * s)), o = V(x, 4.05, 1.85), e = o.clone().addScaledVector(d, long); horn.push(pipe(arc(o, o.clone().addScaledVector(d, long * 0.6).add(V(0, 0.55, 0)), e.clone().add(V(0, -0.12, 0)), 8), [0.4, 0.4, 0.36, 0.37, 0.31, 0.32, 0.27, 0.27, 0.2].map((r) => r * big), 9)); black.push(pipe(arc(e.clone().add(V(0, -0.05, 0)).addScaledVector(d, -0.12), e.clone().addScaledVector(d, 0.75).add(V(0, 0.18, 0)), e.clone().addScaledVector(d, 0.62).add(V(0, -1.05, 0)), 8), taper(0.23 * big, 0.01, 9, 1.2), 8)); }
  add(join(horn), std({ color: 0xb0812f, roughness: 0.38, metalness: 0.45 }, 'horn')); for (const s of [-1, 1]) black.push(pipe(arc(V(s * 0.6, 19.72, 3.5), V(s * 1.45, 20.0, 3.2), V(s * 1.66, 20.0, 1.5), 8), taper(0.3, 0.14, 9), 8)); add(join(black), std({ color: 0x15110e, roughness: 0.3, metalness: 0.4 }, 'claw'));
  const eyes = std({ color: 0x120700, emissive: 0xff6a08, emissiveIntensity: 1.2, roughness: 0.15 }, 'glow'), pupil = std({ color: 0x050302, roughness: 0.1 }, 'claw'); add(join([-1, 1].map((s) => moved(new THREE.SphereGeometry(0.36, 20, 14), s * 1.15, 19.62, 2.78))), eyes).castShadow = false; add(join([-1, 1].map((s) => moved(new THREE.SphereGeometry(0.17, 14, 10), s * 1.36, 19.62, 2.99))), pupil);
  // the tower, its steps and its doors, and the windows with their frames
  const wall = std({ map: stone, roughness: 0.92, color: 0xffffff }, 'stone'), around = (g, u, v) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * u, t.getY(i) * v); return g; }; const ring = (r0, r1, y0, y1, n = 40) => around(moved(new THREE.CylinderGeometry(r1, r0, y1 - y0, n), 0, (y0 + y1) / 2, 0), 4, Math.max(0.25, (y1 - y0) / 2));
  const works = [ring(RIM + 0.4, RIM + 0.4, -1.5, 0.35), ring(RIM - 0.1, RIM - 0.35, 0.3, DRUM - 0.5), ring(RIM - 0.2, RIM + 0.12, DRUM - 0.55, DRUM - 0.3), ring(RIM + 0.12, RIM + 0.12, DRUM - 0.3, DRUM)]; for (let i = 0; i < 10; i++) { const a = (i + 0.5) * 0.6283; works.push(moved(new THREE.BoxGeometry(0.55, DRUM - 0.4, 0.5).rotateY(a), Math.sin(a) * (RIM - 0.12), DRUM / 2, Math.cos(a) * (RIM - 0.12))); }
  const lights = [], doors = [], arch = (w, h, grow = 0) => { const s = new THREE.Shape(), r = w / 2 + grow; s.moveTo(-r, -grow); s.lineTo(r, -grow); s.lineTo(r, h - w / 2); s.absarc(0, h - w / 2, r, 0, Math.PI); s.lineTo(-r, -grow); return s; }, frame = (w, h, thick, deep) => { const s = arch(w, h, thick); s.holes.push(arch(w, h)); return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 10 }); }, small = (g) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 0.25, t.getY(i) * 0.25); return g; };
  for (const [y, a, w, h] of WINDOWS) { const { p, n } = skin(y + h / 2, a, 0.02), q = new THREE.Matrix4().lookAt(n, V(), V(0, 1, 0)).setPosition(p), set = (g, z) => g.translate(0, -h / 2, z).applyMatrix4(q); works.push(small(set(frame(w, h, 0.13, 0.34), -0.12))); lights.push(set(new THREE.ShapeGeometry(arch(w, h), 8), 0.04)); for (const x of [-w / 6, w / 6]) doors.push(set(new THREE.BoxGeometry(0.045, h * 0.93, 0.06).translate(x, h * 0.465, 0), 0.07)); for (const e of [0.33, 0.6]) doors.push(set(new THREE.BoxGeometry(w, 0.045, 0.06).translate(0, h * e, 0), 0.07)); }
  works.push(small(moved(frame(1.9, 2.75, 0.3, 0.8), 0, 0.35, RIM - 0.55))); for (const s of [-1, 1]) { doors.push(moved(new THREE.BoxGeometry(0.93, 2.6, 0.14), s * 0.475, 1.65, RIM - 0.12)); for (let i = 0; i < 4; i++) doors.push(moved(new THREE.BoxGeometry(0.8, 0.09, 0.1), s * 0.475, 0.75 + i * 0.55, RIM - 0.02)); } for (let i = 0; i < 2; i++) works.push(small(moved(new THREE.BoxGeometry(3 - i * 0.5, 0.2, 1), 0, 0.02 + i * 0.18, RIM + 0.55 - i * 0.35)));
  add(join(works), wall); add(join(doors), std({ color: 0x3a2415, roughness: 0.6, metalness: 0.35 }, 'oak')); const panes = std({ color: 0x1a0d04, emissive: 0xff9a35, emissiveIntensity: 1, roughness: 0.4, side: THREE.DoubleSide }, 'glow'); add(join(lights), panes).castShadow = false;
  return { group, feathers, glow: (k) => { eyes.emissiveIntensity = 1.2 * k; panes.emissiveIntensity = 0.5 * k; } };
}

/** Earth thrown up round it on the way. */
function dust() {
  const N = 260, g = new THREE.BufferGeometry(), seed = []; for (let i = 0; i < N; i++) seed.push(noise(i, 71), noise(i, 72), noise(i, 73), noise(i, 74)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
  const u = { uT: { value: 0 }, uK: { value: 0 }, uScale: { value: 800 } }, o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec4 seed; uniform float uT, uScale; varying float vA; void main(){ float age = fract(uT * (.16 + .1 * seed.z) + seed.x), a = seed.y * 6.283, r = 4.6 + 5.5 * age * (.4 + seed.w); vec4 v = viewMatrix * modelMatrix * vec4(cos(a) * r, 3.6 * age * (1.6 - age) * (.3 + seed.w), sin(a) * r, 1.); vA = smoothstep(0., .12, age) * (1. - age); gl_Position = projectionMatrix * v; gl_PointSize = min(260., uScale * (1.2 + 3.2 * age) / -v.z); }`, fragmentShader: 'uniform float uK; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.050, .052, .055), uK * vA * .34 * exp(-d * d * 3.5) * step(d, 1.)); }' })); o.frustumCulled = false; o.visible = false; return { o, u };
}

/** It in the town, at whatever height `roost` (world/birds.js) says it has reached. */
export class EagleView {
  constructor(roost, terrain) {
    this.roost = roost; this.y = terrain.height(EAGLE.x, EAGLE.z); this.group = new THREE.Group(); this.group.name = 'roost'; this.group.visible = false; this.group.position.set(EAGLE.x, this.y, EAGLE.z); this.group.rotation.y = Math.atan2(EAGLE.fx, EAGLE.fz); this.last = 0; this.always = false; this.blaze = 0;
    this.fires = [[5.4, 7.5, 9], [6.2, 1.4, 5]].map(([out, up, power]) => ({ x: EAGLE.x + EAGLE.fx * out, y: -50, z: 9999, power, base: power, tint: [1, 0.55, 0.2], up: this.y + up, at: EAGLE.z + EAGLE.fz * out }));
  }

  /** Made only once this ending is open. `treat`: see `eagle`. */
  load(renderer, scene, camera, treat, anisotropy) {
    return (this.asked ??= (async () => { this.model = eagle({ treat, anisotropy }); this.dust = dust(); this.group.add(this.model.group, this.dust.o); this.model.group.updateMatrixWorld(true); mirrored(this.model.group); const was = this.group.visible; this.group.visible = this.dust.o.visible = true; await renderer.compileAsync(this.group, camera, scene); this.group.visible = was; this.ready = true; })().catch((e) => console.warn('The eagle has not come up:', e)));
  }

  /** True if its shadow has to be drawn again. */
  update(dt, t, eye, far, height, calm) {
    const { lift, state } = this.roost, up = this.ready && lift > 0, d = Math.hypot(EAGLE.x - eye.x, EAGLE.z - eye.z); this.group.visible = up && (this.always || d < far + 40); for (const f of this.fires) Object.assign(f, up && lift > 0.8 ? { y: f.up, z: f.at } : { y: -50, z: 9999 }); if (!up) { this.last = 0; return false; }
    const shake = state === 'rising' && !calm ? 0.05 * (1 - lift) : 0; this.model.group.position.set(shake * Math.sin(t * 43), -(EAGLE.tall + 0.6) * (1 - lift), shake * Math.sin(t * 37)); this.model.group.updateMatrixWorld(true); this.model.glow(smooth(0.45, 1, lift) * (0.86 + 0.14 * Math.sin(t * 0.9)) + this.blaze);
    this.dust.o.visible = state === 'rising' || state === 'sinking'; Object.assign(this.dust.u.uT, { value: t }); this.dust.u.uK.value = smooth(0, 0.06, lift) * (1 - smooth(0.88, 1, lift)); this.dust.u.uScale.value = height / 1.35; const moved = Math.abs(lift - this.last) > 0.012 || (lift !== this.last && lift === 1); if (moved) this.last = lift; return moved && d < 90;
  }
}
