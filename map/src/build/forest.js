import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { crown, foliage, instances } from './vegetation.js';
import { weather, weatherise } from '../fx/materials.js';
import { CYCLE, FACES, FAR, NEAR } from '../world/forest.js';
import { SAVED, either } from '../world/saved.js';

/**
 * Trees with faces in their trunks. Each trunk is a skin of points pushed in and out to
 * make brow, sockets, nose and mouth. The same skin is worked out twice more, with the
 * mouth wide open and with a scowl, and the picture blends between the three. The eyes
 * follow whoever is looking.
 */
const TILT = 1.95; // height of the middle of the face, in metres
/** brow, sockets, nose length, mouth width, how far a corner turns down, how lopsided, how open at rest */
const LOOKS = [
  { brow: 0.15, inner: 0.3, eye: 0.115, apart: 0.21, nose: 0.17, long: 0.36, mouth: 0.29, turn: 0.9, skew: 0.02, rest: 0.05, wide: 1 }, // the scowler
  { brow: 0.1, inner: -0.18, eye: 0.13, apart: 0.2, nose: 0.12, long: 0.3, mouth: 0.21, turn: 0.2, skew: 0, rest: 0.13, wide: 1.45 }, // the wailer
  { brow: 0.17, inner: 0.4, eye: 0.095, apart: 0.18, nose: 0.22, long: 0.46, mouth: 0.34, turn: -0.9, skew: 0.05, rest: 0.04, wide: 0.85 }, // the grinner
  { brow: 0.13, inner: 0.12, eye: 0.12, apart: 0.23, nose: 0.2, long: 0.42, mouth: 0.26, turn: 1.4, skew: -0.09, rest: 0.03, wide: 1.1 }, // the old one
  { brow: 0.14, inner: 0.34, eye: 0.14, apart: 0.22, nose: 0.1, long: 0.24, mouth: 0.36, turn: 0.1, skew: 0.03, rest: 0.1, wide: 1.6 }, // the howler
];
const bell = (x, w) => Math.exp(-(x * x) / (w * w)), step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far the bark stands out at (u, v) metres across and up from the middle of the face. Also how deep in shadow it is. */
function sculpt(L, u, v, open, scowl) {
  const q = u + L.skew * Math.sin(v * 5), a = Math.abs(q), side = Math.sign(q); let d = 0, deep = 0;
  const lift = side * L.skew * 0.8, browAt = 0.33 + L.inner * (a - 0.16) + lift - 0.055 * scowl * bell(a - 0.08, 0.16) + 0.05 * (1 - scowl) * open; // eyebrows
  d += (L.brow + 0.05 * scowl) * bell(v - browAt, 0.062) * step(0.5, 0.36, a) * (0.75 + 0.25 * step(0, 0.08, a)); d += 0.05 * bell(v - browAt - 0.12, 0.05) * step(0.42, 0.2, a);
  for (let i = 0; i < 3; i++) d -= (0.018 + 0.016 * scowl) * bell(v - browAt - 0.17 - i * 0.075 - 0.02 * Math.sin(q * 11 + i), 0.016) * step(0.36, 0.2, a); // furrows
  d -= 0.035 * scowl * (bell(a - 0.035, 0.014) * bell(v - 0.36, 0.09)); // two lines between the brows
  const ex = a - L.apart, ey = v - 0.17 - lift * 0.6, eye = bell(Math.hypot(ex * (1 - 0.15 * scowl), ey * (1.15 + 0.45 * scowl)), L.eye); d -= 0.19 * eye; deep = Math.max(deep, eye * 0.95); // sockets
  d += 0.045 * bell(ey + 0.15 + ex * 0.25, 0.035) * bell(ex, 0.13); // bags beneath
  d += 0.075 * bell(a - 0.34, 0.1) * bell(v - 0.0 - 0.03 * open, 0.11); // cheekbones
  d -= 0.055 * bell(a - 0.34, 0.09) * bell(v + 0.24, 0.12); // hollow cheeks
  const top = 0.24, tip = top - L.long, down = Math.min(1, Math.max(0, (top - v) / L.long)), wide = 0.045 + 0.055 * down * down; // nose
  d += L.nose * (0.45 + 0.55 * down) * bell(q + 0.03 * Math.sin(v * 9) * L.skew * 10, wide) * step(tip - 0.045, tip + 0.02, v) * step(top + 0.1, top - 0.04, v); d += 0.05 * bell(a - 0.085, 0.04) * bell(v - tip - 0.04, 0.05); const nostril = bell(a - 0.045, 0.024) * bell(v - tip + 0.012, 0.024); d -= 0.08 * nostril; deep = Math.max(deep, nostril);
  const my = tip - 0.16 - 0.10 * open * L.wide, gap = L.rest * 0.5 + (0.17 * L.wide) * open, W = L.mouth * (1 - 0.2 * open + 0.1 * scowl), curve = my - L.turn * 0.42 * q * q + 0.10 * L.skew * q * 10, hang = gap * Math.sqrt(Math.max(0, 1 - (q / W) ** 2)), jag = 0.016 * Math.sin(q * 61) + 0.012 * Math.sin(q * 113 + 1), e = Math.abs(v - curve) - hang - jag, inM = step(0.03, -0.035, e) * step(W + 0.03, W - 0.03, a); // mouth
  d -= (0.11 + 0.2 * open) * inM; deep = Math.max(deep, inM); d += 0.065 * bell(e - 0.045, 0.038) * step(W + 0.12, W - 0.03, a) * (1 - inM); // lips
  d -= 0.05 * bell(a - (0.13 + (tip + 0.08 - v) * 0.62 + 0.03 * open), 0.02) * step(tip + 0.12, tip, v) * step(my - gap - 0.12, my, v); // folds from nose to mouth
  d += 0.1 * bell(q, 0.13) * bell(v - (my - gap - 0.17), 0.08); d += 0.035 * scowl * bell(a - W - 0.05, 0.05) * bell(v - my, 0.09);
  return [d, deep];
}

/** A trunk with one of the faces, `rows` by `cols` points, and the limbs above it. */
function grow(kind, cols, rows, fine, far = false) {
  const L = LOOKS[kind], r = rng(900 + kind * 17), TALL = 4.4, ph = [r() * 6, r() * 6, r() * 6, r() * 6], bend = [r.range(-0.16, 0.16), r.range(-0.12, 0.05)], roots = 5 + (kind % 3), pos = [], uv = [], col = [], open = [], frown = [], idx = [];
  const centre = (y) => [bend[0] * Math.sin(y * 0.9 + ph[0]) , bend[1] * Math.sin(y * 0.8 + ph[1])], c0 = centre(TILT);
  const point = (th, y, o, s) => { // th 0 looks along +z
    const flare = Math.exp(-Math.max(0, y) / 0.34), root = (0.5 + 0.5 * Math.cos(th * roots + ph[2])) ** 1.6, face = step(0.95, 1.25, y) * step(3.25, 2.75, y) * step(1.75, 1.15, Math.abs(th));
    let R = 0.56 - 0.045 * y + flare * (0.2 + 0.75 * root) + 0.12 * step(3.4, 4.4, y); const twist = th + y * 0.35 * (1 - face);
    R += (0.05 * Math.sin(twist * 4 + ph[0]) + 0.032 * Math.sin(twist * 9 + ph[1] + Math.sin(y * 2.1)) + 0.02 * Math.sin(twist * 17 + y * 1.3)) * (1 - 0.72 * face) + 0.014 * Math.sin(twist * 31 + Math.sin(y * 3) * 2) + 0.03 * Math.sin(y * 5 + twist * 2 + ph[3]) * (1 - face);
    let deep = 0; if (face > 0) { const f = sculpt(L, Math.sin(th * 0.86) * 0.62, (y - TILT) * 0.94, o, s); R += f[0] * face * 1.12; deep = f[1] * face; }
    const c = centre(y); return [Math.sin(th) * R + c[0], y, Math.cos(th) * R + c[1], deep];
  };
  // more points where the face is
  const ang = Array.from({ length: cols + 1 }, (_, i) => { const t = (i / cols) * 2 - 1; return Math.sign(t) * Math.PI * (0.42 * Math.abs(t) + 0.58 * Math.abs(t) ** 3.2); }), high = Array.from({ length: rows + 1 }, (_, j) => { const t = j / rows; return t < 0.12 ? -0.5 + (t / 0.12) * 1.5 : t < 0.88 ? 1 + ((t - 0.12) / 0.76) * 2.05 : 3.05 + ((t - 0.88) / 0.12) * (TALL - 3.05); });
  for (const y of high) for (const th of ang) { const a = point(th, y, 0, 0), b = point(th, y, 1, 0.25), c = point(th, y, 0, 1), k = 1 - 0.93 * a[3]; pos.push(a[0], a[1], a[2]); open.push(b[0] - a[0], b[1] - a[1], b[2] - a[2], b[3] - a[3]); frown.push(c[0] - a[0], c[1] - a[1], c[2] - a[2], c[3] - a[3]); uv.push((th / 6.2832 + 0.5) * 3, y / 1.2); col.push(k, k, k); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const o = j * (cols + 1) + i; idx.push(o, o + 1, o + cols + 2, o, o + cols + 2, o + cols + 1); }
  const normals = (P) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal.array; for (let j = 0; j <= rows; j++) { const a = j * (cols + 1) * 3, b = a + cols * 3; for (let k = 0; k < 3; k++) n[a + k] = n[b + k] = (n[a + k] + n[b + k]) / 2; } return Array.from(n); };
  const moved = (D) => pos.map((v, i) => v + D[Math.floor(i / 3) * 4 + (i % 3)]), nor = normals(pos), openN = normals(moved(open)).map((v, i) => v - nor[i]), frownN = normals(moved(frown)).map((v, i) => v - nor[i]), eye = new Array(pos.length).fill(0);
  const still = (n) => { for (let i = 0; i < n; i++) { open.push(0, 0, 0, 0); frown.push(0, 0, 0, 0); openN.push(0, 0, 0); frownN.push(0, 0, 0); eye.push(0, 0, 0); } };

  // the eyes themselves, set deep. `eye` carries the way each point faces out of its ball.
  for (const s of [-1, 1]) { const th = Math.asin(Math.min(0.99, (s * L.apart) / 0.62)) / 0.86, y = TILT + (0.17 + s * L.skew * 0.5) / 0.94, c = centre(y), R = 0.56 - 0.045 * y - 0.085, cx = Math.sin(th) * R + c[0], cz = Math.cos(th) * R + c[1], n = fine ? 12 : 6, rad = 0.062, base = pos.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const p = (i / n - 0.5) * Math.PI, q = (j / n - 0.5) * Math.PI, v = [Math.sin(p) * Math.cos(q), Math.sin(q), Math.cos(p) * Math.cos(q)]; pos.push(cx + v[0] * rad, y + v[1] * rad, cz + v[2] * rad); nor.push(...v); uv.push(0, 0); col.push(1, 1, 1); open.push(0, 0, 0, 0); frown.push(0, -0.008, 0, 0); openN.push(0, 0, 0); frownN.push(0, 0, 0); eye.push(...v); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = base + j * (n + 1) + i; idx.push(o, o + 1, o + n + 2, o, o + n + 2, o + n + 1); } }
  // splintered teeth, top and bottom; the lower ones drop with the jaw
  if (fine) { const tip = 0.24 - L.long; for (const low of [0, 1]) for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9 * 2 - 1, u = t * L.mouth * 0.74, th = Math.asin(u / 0.62) / 0.86, at = (o) => { const my = tip - 0.16 - 0.1 * o * L.wide, gap = L.rest * 0.5 + 0.17 * L.wide * o, W = L.mouth * (1 - 0.2 * o); return my - L.turn * 0.42 * u * u + (low ? -1 : 1) * gap * Math.sqrt(Math.max(0, 1 - (u / W) ** 2)); }, y = TILT + at(0) / 0.94, dy = (at(1) - at(0)) / 0.94, c = centre(y), R = 0.56 - 0.045 * y - 0.02, len = r.range(0.05, 0.13) * (low ? 1 : -1), w = r.range(0.016, 0.028), px = Math.sin(th), pz = Math.cos(th), base = pos.length / 3;
    const P = [[-w, 0, 0], [w, 0, 0], [0, 0, -0.05], [r.range(-0.012, 0.012), len, 0.008]]; for (const [a, h, o] of P) { pos.push(px * (R + o) + pz * a + c[0], y + h - Math.sign(len) * 0.03, pz * (R + o) - px * a + c[1]); nor.push(px, 0.1, pz); uv.push(a * 3, h * 2); const g = h ? 1.25 : 0.4; col.push(g, g * 0.95, g * 0.82); open.push(0, dy, -0.02, 0); frown.push(0, 0, 0, 0); openN.push(0, 0, 0); frownN.push(0, 0, 0); eye.push(0, 0, 0); }
    idx.push(base, base + 1, base + 3, base + 1, base + 2, base + 3, base + 2, base, base + 3, base + 1, base, base + 3); } }

  // limbs: the crown, and two that reach forward like arms
  const limb = (a, dir, len, r0, depth, droop = 0) => {
    const segs = [6, 5, 3, 2][depth], sides = fine ? [9, 6, 4, 3][depth] : [5, 4, 3, 3][depth], base = pos.length / 3, p = a.clone(), d = dir.clone().normalize(), kids = [];
    for (let i = 0; i <= segs; i++) { const t = i / segs, rad = r0 * (1 - 0.62 * t), x = new THREE.Vector3(1, 0.3, 0.2).cross(d).normalize(), z = x.clone().cross(d).normalize(); for (let s = 0; s <= sides; s++) { const g = (s / sides) * 6.2832, n = x.clone().multiplyScalar(Math.cos(g)).addScaledVector(z, Math.sin(g)), k = rad * (1 + 0.16 * Math.sin(g * 3 + t * 5)); pos.push(p.x + n.x * k, p.y + n.y * k, p.z + n.z * k); nor.push(n.x, n.y, n.z); uv.push(s / sides, (t * len) / 1.2); col.push(0.9, 0.9, 0.9); } still(sides + 1);
      if (i < segs) { for (let s = 0; s < sides; s++) { const o = base + i * (sides + 1) + s; idx.push(o, o + sides + 1, o + 1, o + 1, o + sides + 1, o + sides + 2); } p.addScaledVector(d, len / segs); const k = 0.34; d.add(new THREE.Vector3(r.range(-k, k), r.range(-0.12, 0.2) - droop, r.range(-k, k))).normalize(); if (t > 0.1) kids.push([p.clone(), d.clone(), rad * 0.8]); } }
    if (depth >= (fine ? 3 : far ? 1 : 2)) return; for (const [q, dd, rad] of kids) for (let c = 0; c < (depth ? 1 : 2); c++) if (!r.chance(0.18)) limb(q, dd.clone().add(new THREE.Vector3(r.range(-1, 1), r.range(-0.3, 0.6), r.range(-1, 1))), len * r.range(0.42, 0.68), rad * 0.62, depth + 1, droop * 0.5);
  };
  const top = centre(4.2); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + r.range(-0.4, 0.4); limb(new THREE.Vector3(top[0] + Math.cos(a) * 0.12, 4, top[1] + Math.sin(a) * 0.12), new THREE.Vector3(Math.cos(a) * 0.8, 1, Math.sin(a) * 0.8), r.range(3, 4.4), 0.3, 0); }
  for (const s of [-1, 1]) limb(new THREE.Vector3(s * 0.42 + c0[0], 3.2, 0.05), new THREE.Vector3(s * 0.9, 0.35, 0.65), r.range(2.1, 2.7), 0.17, 1, 0.05);
  const g = new THREE.BufferGeometry(), put = (n, v, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, k)); put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2); put('color', col, 3); put('aOpen', open, 4); put('aFrown', frown, 4); put('aOpenN', openN, 3); put('aFrownN', frownN, 3); put('aEye', eye, 3); g.setIndex(idx); return g;
}

/** A round green crown over the bare limbs, for the saved town. */
function leaves(light) { const r = rng(61), tips = []; for (let i = 0; i < 260; i++) { const a = r() * 6.283, v = r(), d = 1.1 + 2.6 * Math.sqrt(r()) * Math.sin(Math.PI * (0.15 + v * 0.75)); tips.push(new THREE.Vector3(Math.cos(a) * d, 4.9 + v * 3.9, Math.sin(a) * d)); } return crown(tips, 1, light); }

const spoken = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)); // trees whispering now: x, z, how far the mouth is open, how much the face has woken
/** Give the trees that are speaking their faces for this moment: [{ tree: { tree }, open, here }] from `Whispers.faces`. */
export function mutter(faces) { spoken.forEach((v, i) => { const f = faces[faces.length - 1 - i]; f ? v.set(f.tree.tree.x, f.tree.tree.z, f.open, f.here) : v.set(0, 0, 0, 0); }); }
export const watching = { value: new THREE.Vector3(0, 0, 0) }; // whoever the eyes follow

/** Returns a function that makes the meshes for one patch of living trees. `tier` 0 close by, 1 a little way off, 2 beyond. */
export function livingKit(barkMap) {
  const mat = weatherise(new THREE.MeshStandardMaterial({ map: barkMap.map, normalMap: barkMap.normalMap, normalScale: new THREE.Vector2(1.7, 1.7), color: SAVED ? 0xd8c4a4 : 0xa2917e, roughness: 0.93, vertexColors: true, side: THREE.DoubleSide }), { key: 'living', porous: 0.9, snow: 0.4 }, (s) => {
    s.uniforms.uSeer = watching; s.uniforms.uSaid = { value: spoken };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime; uniform vec3 uSeer; uniform vec4 uSaid[4]; attribute vec4 aOpen, aFrown; attribute vec3 aOpenN, aFrownN, aEye; attribute vec4 aLife; varying float vGape; varying vec3 vEye, vGaze; varying float vLid, vFrown; float up_;
      vec2 mood_(){ // how far the mouth is open, how hard it scowls
        ${either('', 'if (uTime >= 0.) { up_ = aLife.x; for (int i = 0; i < 4; i++) if (distance(uSaid[i].xy, instanceMatrix[3].xz) < .4) up_ = max(up_, uSaid[i].w); return vec2(.10 + .08 * sin(uTime * .5 + aLife.y * 30.), 0.); }') /* saved: a contented face */}
        float d = distance(uSeer.xz, instanceMatrix[3].xz), k = 1. - smoothstep(${NEAR.toFixed(1)}, ${FAR.toFixed(1)}, d), p = fract(uTime / ${CYCLE.toFixed(1)} + aLife.y);
        float o = smoothstep(0., .1, p) * (1. - smoothstep(.34, .56, p)) * (.3 + .7 * k); o *= 1. + .07 * sin(uTime * 27. + aLife.y * 9.);
        vec2 mood = mix(vec2(aLife.z, .55), vec2(o, clamp(.35 + .35 * sin(uTime * .7 + aLife.y * 30.) + .5 * k - .5 * o, 0., 1.)), aLife.x);
        vec2 w_ = vec2(0.); for (int i = 0; i < 4; i++) if (distance(uSaid[i].xy, instanceMatrix[3].xz) < .4 && uSaid[i].w > w_.y) w_ = uSaid[i].zw;
        up_ = max(aLife.x, w_.y); return mix(mood, vec2(w_.x, .15 + .6 * (1. - w_.x)), w_.y); }`) // a tree that speaks wakes up: its mouth makes the words, its brows rise and fall with them
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec2 md_ = mood_(); objectNormal = normalize(objectNormal + aOpenN * md_.x + aFrownN * md_.y);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += aOpen.xyz * md_.x + aFrown.xyz * md_.y; vFrown = md_.y; vGape = clamp(aOpen.w * md_.x + aFrown.w * md_.y, 0., 1.);
      vec3 to_ = uSeer - (instanceMatrix * vec4(transformed, 1.)).xyz; vGaze = normalize(transpose(mat3(instanceMatrix)) * to_); vGaze.z = max(vGaze.z, .55); vGaze = normalize(vGaze); vEye = aEye;
      float bl_ = fract(uTime / 5.3 + aLife.y * 3.); vLid = up_ * (1. - smoothstep(.0, .012, bl_) * (1. - smoothstep(.03, .05, bl_))) * (.35 + .65 * (1. - smoothstep(8., 26., length(to_))));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGape, vLid, vFrown; varying vec3 vEye, vGaze;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1. - .93 * vGape;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (dot(vEye, vEye) > .2) { float g_ = dot(normalize(vEye), normalize(vGaze)), slit_ = length((normalize(vEye) - normalize(vGaze)) * vec3(2.6, .85, 1.)), iris_ = smoothstep(.62, .80, g_); vec3 glow_ = mix(${either('vec3(.55, .16, .02), vec3(1.5, .72, .12)', 'vec3(2.6, 2.4, 2.1), vec3(.25, .75, .35)')}, iris_) * smoothstep(.16, .30, slit_); float top_ = mix(.62, .16, vFrown) - .22 * abs(vEye.x), open_e = smoothstep(top_ + .05, top_ - .02, vEye.y) * smoothstep(-.62, -.5, vEye.y); diffuseColor.rgb *= mix(.55, .05, open_e); totalEmissiveRadiance += glow_ * vLid * .40 * open_e; }
      else { vec3 low_ = normalize(vec3(-.45, -.55, .75)); float fill_ = max(dot(normal, low_), 0.); totalEmissiveRadiance += diffuseColor.rgb * vec3(.42, .62, .55) * fill_ * fill_ * .55 * (1. - smoothstep(9., 24., length(vViewPosition))) * (1. - lies_); }`);
  });
  const kinds = Array.from({ length: FACES }, (_, k) => k), tiers = [kinds.map((k) => grow(k, 92, 104, true)), kinds.map((k) => grow(k, 40, 44, false)), kinds.map((k) => grow(k, 20, 20, false, true))];
  const Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), crowns = SAVED ? [leaves(), leaves(true)] : null;
  const cap = new THREE.SphereGeometry(1, 10, 6, 0, 6.2832, 0, 1.6), stalk = new THREE.CylinderGeometry(0.25, 0.32, 1.4, 6).translate(0, -0.6, 0), toad = new THREE.MeshStandardMaterial({ color: either(0x9fd8b0, 0xff5a3c), emissive: 0x3dff8a, emissiveIntensity: either(0.5, 0), roughness: 0.6 });
  return (spots, tier) => {
    const out = kinds.map((k) => {
      const list = spots.filter((t) => t.face === k); if (!list.length) return null;
      const g = tiers[tier][k].clone(); g.setAttribute('aLife', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((t) => [t.awake ? 1 : 0, t.phase, t.ajar, 0])), 4));
      const m = new THREE.InstancedMesh(g, mat, list.length); list.forEach((t, i) => m.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y - 0.05, t.z), Q.setFromAxisAngle(up, t.yaw), new THREE.Vector3(t.s, t.s, t.s)))); m.castShadow = tier < 2; m.receiveShadow = true; m.computeBoundingSphere(); m.userData.own = 'instances'; m.addEventListener('dispose', () => g.dispose()); return m;
    }).filter(Boolean);
    if (SAVED && spots.length) { const l = []; for (const t of spots) l.push(new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y - 0.05, t.z), Q.setFromAxisAngle(up, t.yaw), new THREE.Vector3(t.s, t.s, t.s)), new THREE.Color().setScalar(0.85 + 0.3 * t.phase)); out.push(instances(crowns[tier ? 1 : 0], foliage(), l)); }
    if (tier < 2) { // toadstools that light a face from below
      const l = []; for (const t of spots) if (t.lit) { const r = rng(Math.floor(t.phase * 1e6)); for (let i = 0; i < 9; i++) { const a = t.yaw + r.range(-1.1, 1.1), d = t.s * r.range(0.95, 1.5), k = r.range(0.03, 0.075); l.push(new THREE.Matrix4().compose(new THREE.Vector3(t.x + Math.sin(a) * d, t.ground(t.x + Math.sin(a) * d, t.z + Math.cos(a) * d) + k * 1.2, t.z + Math.cos(a) * d), Q.set(0, 0, 0, 1), new THREE.Vector3(k, k * 0.8, k))); } }
      if (l.length) for (const g of [cap, stalk]) { const m = new THREE.InstancedMesh(g, toad, l.length); l.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.userData.own = 'instances'; out.push(m); }
    }
    return out;
  };
}
void weather;
