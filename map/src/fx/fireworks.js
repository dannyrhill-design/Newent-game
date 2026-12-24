import * as THREE from 'three';
import { KINDS, RISING } from '../world/finale.js';

/** Fireworks, worked out on the graphics card: each shell is one cloud of points that remembers where every spark has been for the last part of a second, and so draws its trail. */
const LIFE = { peony: 2.7, willow: 5.2, ring: 2.6, palm: 3.4, crackle: 3.2, flower: 3 }, LOOK = { // speed, drag, weight, seconds of trail
  peony: [92, 1.75, 5, 0.26], willow: [66, 1.2, 6, 0.8], ring: [84, 1.8, 4, 0.16], palm: [74, 1.35, 9, 0.8], crackle: [82, 1.8, 5, 0.2], flower: [88, 1.8, 4.5, 0.3] };

const VERT = /* glsl */`attribute vec3 dir; attribute vec4 seed; uniform float uT, uScale, uLife, uKind, uBig, uRise; uniform vec3 uAt, uA, uB; uniform vec4 uLook; varying vec4 vC;
  void main(){ float k = pow(seed.z, 1.25), age = uT - k * uLook.w; vec3 p = uAt; float s = 1.; vC = vec4(0.);
    if (uT < 0.) { float lag = seed.x * .5, u = (uT + ${RISING.toFixed(1)} - lag) / ${RISING.toFixed(1)}; if (seed.w < .16 && u > 0.) { p.y -= uRise * pow(1. - u, 1.7); p.x += (seed.y - .5) * 3.5 * lag; p.z += (k - .5) * 3.5 * lag; vC = vec4(vec3(1., .72, .35) * (1.6 - 2.9 * lag), 1.); s = .55; } }
    else if (age > 0.) {
      float v = uLook.x * uBig * mix(.88, 1.06, seed.x), run = v * (1. - exp(-uLook.y * age)) / uLook.y; p += dir * run; p.y -= uLook.z * age * age * .5; float f = age / uLife, fade = 1. - smoothstep(.45, 1., f * mix(.85, 1.2, seed.y));
      vec3 c = mix(uA, uB, uKind == 5. ? step(.5, seed.w) : smoothstep(.1, .75, f + (seed.w - .5) * .5)); c = mix(c, vec3(1.), .6 * exp(-age * 9.)); float b = fade * (1. - k * .8) * mix(.22, 1., smoothstep(0., .4, age));
      if (uKind == 4. && f > .38) { b *= step(.62, fract(seed.y * 37. + uT * (5. + 6. * seed.x))) * 2.2; c = mix(c, vec3(1., .95, .8), .7); } if (uKind == 1. || uKind == 3.) b *= .75 + .25 * sin(uT * 22. + seed.y * 90.);
      vC = vec4(c * b, 1.); s = mix(1.25, .65, k); }
    vec4 m = viewMatrix * vec4(p, 1.); gl_Position = vC.a > 0. ? projectionMatrix * m : vec4(2., 2., 2., 1.); float px = uScale * s * 1.35 / -m.z; gl_PointSize = clamp(px, 1.6, 42.); vC.rgb *= vC.rgb; vC.rgb *= 1.7 * min(1., px * px / 4.); }`;
const FRAG = 'varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC.rgb * (exp(-d * d * 4.) - .018), 1.); }';

/** Which way the sparks of one kind fly. */
function burst(kind, n) {
  const dir = [], put = (x, y, z) => dir.push([x, y, z]);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, a = i * 2.39996, y = 1 - 2 * u, r = Math.sqrt(1 - y * y), j = () => (Math.random() - 0.5) * 0.09;
    if (kind === 'ring') { const q = (i / n) * 6.2832 * (i % 3 ? 1 : 1), inner = i % 3 === 0 ? 0.22 : 1; if (inner < 1) put(Math.cos(a) * r * 0.45, y * 0.45, Math.sin(a) * r * 0.45); else put(Math.cos(q) + j() * 0.4, Math.sin(q) * 0.42 + j() * 0.4, Math.sin(q) * 0.9 + j() * 0.4); }
    else if (kind === 'palm') { const arm = i % 13, b = (arm / 13) * 6.2832, up = 0.2 + 0.55 * ((arm * 0.37) % 1), q = 0.35 + 0.65 * Math.random(); put(Math.cos(b) * 0.95 * q + j() * 0.5, up * q + j() * 0.5, Math.sin(b) * 0.95 * q + j() * 0.5); }
    else if (kind === 'flower') { const q = u * 6.2832, petal = 0.45 + 0.55 * Math.abs(Math.cos(q * 2.5)), eye = i % 5 === 0; eye ? put(j() * 2.6, j() * 2.6, j() * 2.6) : put(Math.cos(q) * petal + j() * 0.5, Math.sin(q) * petal + j() * 0.5, j() * 2); }
    else { const inner = kind === 'peony' && i % 4 === 0 ? 0.5 : 1; put((Math.cos(a) * r + j()) * inner, (y + j()) * inner, (Math.sin(a) * r + j()) * inner); }
  }
  return dir;
}

export class Fireworks {
  /** `sparks` in a shell, how many points draw the trail of each, and how many shells there can be at once. */
  constructor({ sparks = 260, most = 16, trail: TRAIL = 14 } = {}) {
    this.group = new THREE.Group(); this.scale = { value: 800 }; this.shapes = {}; this.flash = new THREE.Color(0, 0, 0); this.where = new THREE.Vector3(0, 100, 0);
    for (const kind of KINDS) { const dirs = burst(kind, sparks), n = sparks * TRAIL, d = new Float32Array(n * 3), s = new Float32Array(n * 4); dirs.forEach((v, i) => { const q = [Math.random(), Math.random(), Math.random()]; if (kind === 'flower') q[2] = i % 5 === 0 ? 0.9 : 0.1; for (let k = 0; k < TRAIL; k++) { d.set(v, (i * TRAIL + k) * 3); s.set([q[0], q[1], k / TRAIL, q[2]], (i * TRAIL + k) * 4); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d, 3)); g.setAttribute('dir', g.attributes.position); g.setAttribute('seed', new THREE.BufferAttribute(s, 4)); this.shapes[kind] = g; }
    const base = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.shells = Array.from({ length: most }, () => { const m = base.clone(); m.uniforms = { uT: { value: -9 }, uScale: this.scale, uLife: { value: 3 }, uKind: { value: 0 }, uBig: { value: 1 }, uRise: { value: 90 }, uAt: { value: new THREE.Vector3() }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uLook: { value: new THREE.Vector4() } }; const o = new THREE.Points(this.shapes.peony, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 6; this.group.add(o); return { o, u: m.uniforms, s: null }; });
  }

  send(s) {
    const q = this.shells.find((e) => !e.s); if (!q) return false; q.s = s; q.o.geometry = this.shapes[s.kind]; q.life = LIFE[s.kind]; const u = q.u; u.uAt.value.set(s.x, s.y, s.z); u.uA.value.set(...s.a); u.uB.value.set(...s.b); u.uLook.value.set(...LOOK[s.kind]); u.uBig.value = s.big * 0.95; u.uLife.value = q.life; u.uKind.value = KINDS.indexOf(s.kind); u.uRise.value = s.y + 2; return true;
  }

  /** `height`: of the picture, in pixels at one metre away. `flash` is then the light they throw on the town, and `where` the middle of it. */
  update(t, scale) {
    this.scale.value = scale; this.flash.setRGB(0, 0, 0); let most = 0; for (const q of this.shells) { if (!q.s) { q.o.visible = false; continue; } const age = t - q.s.at; if (age > q.life + 1) { q.s = null; q.o.visible = false; continue; } q.o.visible = age > -RISING; q.u.uT.value = age; if (age > 0) { const k = Math.min(1, age * 9) * Math.exp(-age * 1.5) * q.s.big; this.flash.r += q.s.a[0] * k; this.flash.g += q.s.a[1] * k; this.flash.b += q.s.a[2] * k; if (k > most) { most = k; this.where.set(q.s.x, q.s.y, q.s.z); } } }
  }
  dispose() { for (const g of Object.values(this.shapes)) g.dispose(); for (const q of this.shells) q.o.material.dispose(); }
}
