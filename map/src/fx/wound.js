import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { BLADE, INSIDE, KEBAB } from '../world/kebab.js';
import { ROOM_LAYER, litToo } from './pub.js';

/**
 * The right-hand wall of the Kebab House, which turns out to be skin. A blade comes through from the far side and cuts it
 * from three quarters of the way up down to the floor; the cut goes raw, veins push out under the paint, and then it tears: ragged flaps
 * roll back over the wall with their rotten insides outwards, broken laths and sinew stand in the hole, and everything
 * that was backed up behind it falls into the shop. Behind it is five metres of tunnel, made of flesh, with eyes on
 * stalks that have no lids and watch you, and at its end a dead channel that gives when you push.
 *
 * Everything is in the wall's own frame: x along it, y up, z out into the room, with 0 in the middle of the way.
 */
const { half: HALF, high: HIGH, deep: DEEP, z: AT } = INSIDE.way, TALL = KEBAB.h, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How far the skin goes on either side: to the corner by the window, and to the counter. */
const SIDES = [{ s: -1, far: INSIDE.counter.z + 0.05 - AT }, { s: 1, far: -AT }], BEIGE = [0.6, 0.48, 0.32];
/** The arch of the tunnel: `u` 0 to 1 from the floor on the left, over the top, to the floor on the right; `k` grows it. */
const arch = (u, k = 1) => { const a = Math.PI * (1 - u), c = Math.cos(a), s = Math.sin(a), n = 0.7; return [Math.sign(c) * Math.abs(c) ** n * HALF * k, Math.abs(s) ** n * HIGH * k]; };

const NOISE = /* glsl */`
  float fh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float fn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(fh(i), fh(i+vec3(1,0,0)), f.x), mix(fh(i+vec3(0,1,0)), fh(i+vec3(1,1,0)), f.x), f.y), mix(mix(fh(i+vec3(0,0,1)), fh(i+vec3(1,0,1)), f.x), mix(fh(i+vec3(0,1,1)), fh(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float vein(vec3 p){ p += .55 * vec3(fn(p * 1.7), fn(p * 1.7 + 9.), fn(p * 1.7 + 21.)); return pow(1. - abs(2. * fn(p) - 1.), 9.); }
  vec3 raw(vec3 q, out float high){ float big = fn(q * 3.1), mid = fn(q * 9.), small = fn(q * 34.), v1 = vein(q * 3.6), v2 = vein(q * 8.5 + 4.), fat = smoothstep(.56, .8, fn(q * 6. + 17.)), rot = smoothstep(.5, .78, fn(q * 2.3 + 51.)), grain = fn(q * vec3(60., 9., 60.));
    vec3 c = mix(vec3(.3, .025, .022), vec3(.6, .13, .1), big * .6 + mid * .5); c = mix(c, vec3(.74, .55, .3), fat * .6); c = mix(c, vec3(.13, .15, .06), rot * .62); c = mix(c, vec3(.045, .03, .03), rot * smoothstep(.55, .8, mid) * .85); c = mix(c, vec3(.13, .02, .09), v1 * .85); c = mix(c, vec3(.4, .01, .02), v2 * .5);
    high = .5 * big + .3 * mid + .08 * small + .1 * grain + .45 * v1 + .2 * v2; return c * (.68 + .3 * small + .25 * grain); }`;
/** Bumps from a height worked out in the picture itself: needs `high_`. */
const BUMPS = (k) => /* glsl */`#include <normal_fragment_maps>
  { vec3 sx_ = dFdx(-vViewPosition), sy_ = dFdy(-vViewPosition), r1_ = cross(sy_, normal), r2_ = cross(normal, sx_); float det_ = dot(sx_, r1_) * faceDirection, near_ = 1. - smoothstep(2., 9., length(vViewPosition)); vec3 g_ = sign(det_) * (dFdx(high_) * r1_ + dFdy(high_) * r2_) * ${k} * near_; vec3 n_ = abs(det_) * normal - g_; if (dot(n_, n_) > 1e-20) normal = normalize(n_); }`;
const body = (o) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.26, side: THREE.DoubleSide, ...o });
/** Wet flesh, and it is alive. Vertex colours tint it. */
function flesh(time, { live = 1, wet = 0.24 } = {}) {
  const m = body({ roughness: wet }); m.customProgramCacheKey = () => `newent-raw-${live}`;
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vOwn;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vOwn = position; { float beat_ = pow(max(0., sin(uTime * 4.1)), 6.) + .6 * pow(max(0., sin(uTime * 4.1 - .9)), 6.); transformed += objectNormal * ${live.toFixed(2)} * (.022 * sin(uTime * 1.3 + position.y * 2.4 + position.x * 1.7 - position.z * 2.6) + .012 * beat_ * (.6 + .4 * sin(position.x * 9. + position.y * 7.))); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; varying vec3 vOwn;\n${NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\n float high_; diffuseColor.rgb *= raw(vOwn, high_);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + .22 * fn(vOwn * 21.) - .1, .08, 1.);').replace('#include <normal_fragment_maps>', BUMPS('.055'));
  };
  return litToo(m);
}
/** The wall: dry beige paint, until it isn't. `aAt`: metres from the cut and up the wall; `aVein`: how near a vein and how far along it. */
function skin(time, u) {
  const m = body({ roughness: 0.75, clearcoat: 1, clearcoatRoughness: 0.2 }); m.customProgramCacheKey = () => 'newent-wall-skin';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: time, ...u }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aAt, aVein; varying vec2 vAt, vVein;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = aAt; vVein = aVein;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime, uTip, uLive, uReach, uGape; varying vec2 vAt, vVein;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q_ = vec3(vAt, 2.); float high_, inside_ = gl_FrontFacing ? 0. : 1., d_ = abs(vAt.x), cut_ = smoothstep(-.1, .06, vAt.y - uTip) * smoothstep(${(BLADE.from + 0.12).toFixed(2)}, ${(BLADE.from - 0.02).toFixed(2)}, vAt.y), away_ = length(vec2(d_, max(0., uTip - vAt.y) + max(0., vAt.y - ${BLADE.from.toFixed(2)}))), live_ = smoothstep(uLive, uLive * .45, away_ + .35 * (fn(q_ * 2.4) - .5)) * step(.001, uLive);
      float vein_ = smoothstep(1., .15, vVein.x) * smoothstep(0., .25, uReach - vVein.y), wet_;
      { float m1_ = fn(q_ * 4.), m2_ = fn(q_ * 15.), fine_ = fn(q_ * 90.); vec3 paint_ = diffuseColor.rgb * (.95 + .1 * fn(q_ * 1.7)) * (.97 + .06 * fine_);
        vec3 skin_ = mix(vec3(.62, .36, .25), vec3(.5, .2, .15), m1_ * .7 + .3 * m2_); skin_ = mix(skin_, vec3(.66, .5, .3), smoothstep(.55, .85, fn(q_ * 3. + 8.)) * .6); float rot_ = smoothstep(.56, .8, fn(q_ * 2.1 + 30.)); skin_ = mix(skin_, vec3(.2, .2, .09), rot_ * .6); skin_ = mix(skin_, vec3(.3, .05, .16), smoothstep(.5, .75, fn(q_ * 5. + 60.)) * .45); skin_ *= .86 + .22 * fine_;
        float sore_ = cut_ * exp(-d_ / (.1 + .22 * uGape)) ; skin_ = mix(skin_, vec3(.62, .03, .025) * (.7 + .5 * m2_), clamp(sore_ * 1.25, 0., 1.)); float scab_ = cut_ * smoothstep(.1, .0, d_ - .05 * m1_); skin_ = mix(skin_, vec3(.26, .008, .01), scab_ * .8);
        skin_ = mix(skin_, mix(vec3(.16, .03, .17), vec3(.08, .1, .05), smoothstep(.35, .7, m1_)), vein_ * .78);
        float run_ = cut_ * smoothstep(.62, .8, fn(vec3(vAt.x * 26., vAt.y * 1.1, 5.))) * smoothstep(.5, .05, d_); skin_ = mix(skin_, vec3(.22, .01, .01), run_);
        diffuseColor.rgb = mix(paint_, skin_, live_); wet_ = live_ * clamp(.35 + sore_ + run_ + .4 * vein_, 0., 1.); high_ = live_ * (.25 * m1_ + .22 * m2_ + .1 * fine_ + .5 * vein_ + .3 * sore_ * m2_);
        if (inside_ > .5) { float h_; diffuseColor.rgb = raw(vec3(vAt.x * 1.2, vAt.y, 1.), h_) * 1.05; high_ = h_; wet_ = 1.; } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.78, .2 + .2 * fn(q_ * 21.), wet_);').replace('#include <normal_fragment_maps>', BUMPS('.045')).replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= wet_;');
  };
  return litToo(m);
}
/** An old television with nothing on. It is a skin, too: it gives where you push it. */
const channel = (time, u, calm) => new THREE.ShaderMaterial({ uniforms: { uTime: time, ...u }, side: THREE.DoubleSide, vertexShader: 'uniform float uBend, uTime; varying vec2 vUv; varying float vPush; void main(){ vUv = uv; vec2 d = position.xy - vec2(0., .5); float r = dot(d, d); vPush = uBend * exp(-r / .42); vec3 p = position; p.z -= .95 * vPush + uBend * .05 * sin(sqrt(r) * 17. - uTime * 9.) * exp(-r); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: `uniform float uTime, uOn, uBend; varying vec2 vUv; varying float vPush; ${NOISE}
  void main(){ vec2 p = vUv * 2. - 1.; float t = floor(uTime * ${calm ? '5.' : '24.'}), roll = fract(vUv.y + uTime * .19), bow = p.x * p.x * .05; vec2 g = vec2((vUv.x + .04 * step(.94, fn(vec3(vUv.y * 11., t, 2.)))) * 230., (vUv.y + bow) * 190.);
    float snow = fh(vec3(floor(g), mod(t, 97.))), coarse = fh(vec3(floor(g * vec2(.33, .5)), mod(t, 89.) + 9.)), line = .8 + .2 * sin((vUv.y + bow) * 1190.), bar = smoothstep(.0, .05, roll) * smoothstep(.16, .08, roll);
    float v = ${calm ? '.38 + .25 * snow' : 'mix(.05, 1., smoothstep(.3, .95, snow * .7 + coarse * .4))'} + .22 * bar; vec3 c = vec3(.72, .86, 1.06) * v * line; c *= 1. - .8 * smoothstep(.02, .3, vPush) * smoothstep(.95, .45, vPush); c += vec3(.2, .34, .6) * smoothstep(.5, 1., vPush) * .5; gl_FragColor = vec4(c * .62 * uOn, 1.); }` });

const grid = (n, m, at, tint) => { const pos = [], col = [], idx = [], uv = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { pos.push(...at(i / n, j / m)); col.push(...(tint ? tint(i / n, j / m) : [1, 1, 1])); uv.push(i / n, j / m); if (i && j) { const q = j * (n + 1) + i, w = n + 1; idx.push(q - w - 1, q - w, q, q - w - 1, q, q - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
/** A lump, never the same twice: `f(direction)` is how far out it goes. */
const lump = (f, tint, n = 12, m = 9) => grid(n, m, (u, v) => { const a = (u % 1) * TAU, b = v * Math.PI, d = [Math.sin(b) * Math.cos(a), -Math.cos(b), -Math.sin(b) * Math.sin(a)], k = f(d); return d.map((q) => q * k); }, () => tint);
/** A pipe along `line(t)`, as thick as `r(t)`. */
const pipe = (line, r, tint, n = 9, m = 22) => { const pts = Array.from({ length: m + 1 }, (_, j) => new THREE.Vector3(...line(j / m))), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0.13, 0.31, 0.94); return grid(n, m, (u, v) => { const j = Math.round(v * m); t.subVectors(pts[Math.min(m, j + 1)], pts[Math.max(0, j - 1)]).normalize(); a.crossVectors(t, up).normalize(); b.crossVectors(t, a); const k = r(v), w = u * TAU, p = pts[j]; return [p.x + (a.x * Math.cos(w) + b.x * Math.sin(w)) * k, p.y + (a.y * Math.cos(w) + b.y * Math.sin(w)) * k, p.z + (a.z * Math.cos(w) + b.z * Math.sin(w)) * k]; }, (u, v) => (typeof tint === 'function' ? tint(v) : tint)); };

/** What falls out of it: shape, colour, how many, and how big. */
const STUFF = [
  { n: 40, size: [0.06, 0.15], make: () => lump((d) => 1 + 0.32 * Math.sin(d[0] * 5 + 1) * Math.sin(d[1] * 6) + 0.18 * Math.sin(d[2] * 11), [1.05, 0.72, 0.6]), meat: true }, // chunks
  { n: 16, size: [0.12, 0.2], make: () => pipe((t) => [Math.sin(t * 9) * 0.55, (t - 0.5) * 1.2, Math.cos(t * 7) * 0.5], (t) => 0.2 * (0.25 + 0.75 * Math.abs(Math.sin(t * 15.7)) ** 0.5), (v) => [1.25, 0.9 + 0.2 * Math.sin(v * 31), 0.85]), meat: true }, // links of something
  { n: 18, size: [0.05, 0.1], wet: 0.12, make: () => lump((d) => 1 + 0.22 * Math.sin(d[0] * 7) * Math.sin(d[2] * 6 + 1), [0.74, 0.58, 0.34]) }, // fat
  { n: 12, size: [0.09, 0.16], wet: 0.3, make: () => pipe((t) => [(t - 0.5) * 2, 0.12 * Math.sin(t * 3), 0], (t) => 0.13 + 0.16 * Math.abs(t * 2 - 1) ** 5 * (1 + 0.5 * Math.sin(t * 40)), (v) => (Math.abs(v - 0.5) > 0.4 ? [0.5, 0.2, 0.14] : [0.66, 0.58, 0.42]), 9, 18) }, // bones
];

export class Wound {
  /** `room`: the shop's group; `at`: where its floor is, in town metres; `lamps`: the shop's, three of which belong to this. */
  constructor(room, at, lamps, { calm = false, low = false } = {}) {
    const r = (this.r = rng(1983)), time = (this.time = { value: 0 }); this.calm = calm; this.u = { uTip: { value: 9 }, uLive: { value: 0 }, uReach: { value: -1 }, uGape: { value: 0 } }; this.end = { uOn: { value: 0 }, uBend: { value: 0 } }; this.mine = lamps.filter((l) => l.way); this.others = lamps.filter((l) => !l.way).map((l) => ({ l, power: l.power }));
    const g = (this.group = new THREE.Group()); g.position.set(at.x + KEBAB.w / 2, at.y, at.z + AT); g.rotation.y = -Math.PI / 2; room.add(g); this.hidden = new THREE.Group(); g.add(this.hidden); const meat = (this.meat = flesh(time, { wet: 0.34 })), add = (geo, m, o = this.hidden) => { const q = new THREE.Mesh(geo, m); o.add(q); return q; };
    this.gristle = litToo(body({ roughness: 0.3, side: THREE.FrontSide })); this.wall(skin(time, this.u), low); this.mouth(add, meat); this.tunnel(add, meat, low); this.eyes(low); this.spill(meat, low);
    // the blade, which is all you ever see of whoever holds it
    this.blade = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, -0.07], [0.012, 0.05], [-0.02, 0.05], [-0.026, -0.01]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateY(Math.PI / 2), litToo(new THREE.MeshStandardMaterial({ color: 0xe8eef4, metalness: 0.9, roughness: 0.18, side: THREE.DoubleSide }))); { const e = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.09, 0.05], [-0.09, -0.02], [0.03, -0.045], [0.085, -0.012], [0.03, 0.02]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.004, bevelEnabled: false }); e.rotateY(-Math.PI / 2); this.blade.geometry = e; } g.add(this.blade);
    g.traverse((o) => { o.layers.set(ROOM_LAYER); if (o.isMesh) { o.receiveShadow = true; o.castShadow = false; } }); this.onSplat = null; this.reset();
  }

  /** The skin, in two halves that meet where it will be cut. */
  wall(m, low) {
    const r = this.r, M = low ? 72 : 104, N = low ? 34 : 50, EDGE = 3, jag = (x) => Math.abs(((x % 1) + 1) % 1 - 0.5) * 2 - 0.5, line = (y) => 0.17 * jag(y * 0.83 + 0.1) + 0.1 * jag(y * 2.3) + 0.03 * jag(y * 7.1), tri = (x) => 0.5 + 0.5 * Math.sin(x * TAU); this.line = line; this.M = M; this.N = N + EDGE;
    // what hangs out of it when it is open: no two flaps alike, and nothing like an even edge
    const env = (y) => ease(HIGH + 0.06, HIGH - 0.34, y) ** 0.7;
    // veins creep out under the skin from the cut, and fork
    const veins = []; for (let i = 0; i < 30; i++) { let x = 0, y = BLADE.from * (0.03 + 0.97 * ((i + r()) / 30)); const s = i % 2 ? 1 : -1; x = line(y); const grow = (px, py, a, len, w, from, fork) => { const p = [[px, py, from, w]], n = Math.ceil(len / 0.07); for (let j = 1; j <= n; j++) { a += r.range(-0.45, 0.45); px += Math.cos(a) * 0.07; py += Math.sin(a) * 0.07; p.push([px, py, from + j * 0.07, w * (1 - (0.75 * j) / n)]); if (fork && j > 3 && r.chance(0.2)) grow(px, py, a + r.pick([-0.8, 0.8]), len * (1 - j / n) * 0.8, w * 0.6, from + j * 0.07, fork - 1); } veins.push(p); }; grow(x, y, (s > 0 ? 0 : Math.PI) + r.range(-0.7, 0.7), r.range(0.8, 1.75), r.range(0.028, 0.05), 0, 2); }
    const near = (x, y) => { let best = 9, along = 0; for (const p of veins) for (let j = 1; j < p.length; j++) { const [ax, ay, al, aw] = p[j - 1], [bx, by, bl, bw] = p[j]; if (Math.min(Math.abs(x - ax), Math.abs(y - ay)) > 0.3) continue; const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(x - ax - dx * t, y - ay - dy * t) / (aw + (bw - aw) * t); if (d < best) { best = d; along = al + (bl - al) * t; } } return [Math.min(3, best), along]; };
    this.halves = SIDES.map(({ s, far }, k) => {
      const W = this.N + 1, rows = [], at = [], veined = [], col = [], idx = [], phase = k ? 0.37 : 0.9;
      for (let j = 0; j <= M; j++) { const y = (j / M) * TALL, cut = y < BLADE.from + 0.01, rag = cut ? 0.03 * Math.sin(y * 19 + k * 2) + 0.02 * Math.sin(y * 47 + k) + 0.02 * r() : 0, wide = cut ? env(y) * (HALF * (0.68 + 0.25 * tri(y * (k ? 0.72 : 0.94) + phase) + 0.07 * tri(y * (k ? 1.9 : 1.6) + phase * 2)) + 0.018 * Math.sin(y * 17 + k)) : 0;
        rows.push({ y, c: line(y), wide: Math.max(0, wide), rag, R: 0.085 + 0.055 * tri(y * 1.7 + phase) + 0.012 * Math.sin(y * 29), turn: 2.45 + 0.75 * tri(y * (k ? 0.72 : 0.94) + phase + 0.2), late: 0.1 + 0.3 * Math.abs(y / BLADE.from - 0.62) + 0.1 * tri(y * 1.1 + phase), sag: 0.12 + 0.3 * tri(y * (k ? 0.72 : 0.94) + phase) });
        for (let i = 0; i < W; i++) { const t = Math.max(0, i - EDGE) / N, a = t ** 1.55 * (s > 0 ? far : -far) , x = line(y) * (1 - t) + s * a; at.push(s * a, y); veined.push(...near(x, y)); col.push(...BEIGE); if (i && j) { const q = j * W + i; const A = q - W - 1, B = q - W, C = q, D = q - 1; idx.push(...(s > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C])); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at.length * 1.5), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2)); g.setAttribute('aVein', new THREE.Float32BufferAttribute(veined, 2)); g.setIndex(idx); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.group.add(mesh); return { s, rows, mesh, at, veined, EDGE };
    });
  }
  /** The skin at this moment. `tip`: how high the blade is; `gape`: how far it has torn; `T`: for its breathing. */
  shape(T, tip, gape, live, reach) {
    const W = this.N + 1, calm = this.calm ? 0.4 : 1, tx = this.line(tip), cutting = tip < BLADE.from && gape <= 0 ? 1 : 0;
    for (const { s, rows, mesh, at, veined, EDGE } of this.halves) {
      const P = mesh.geometry.attributes.position; let q = 0;
      for (const o of rows) {
        const { y } = o, since = clamp((Math.min(y, BLADE.from) - tip) / 0.55), on = y <= BLADE.from + 0.01 && tip < y, slit = on ? 0.045 * Math.sqrt(since) * ease(BLADE.from + 0.02, BLADE.from - 0.2, y) * (1 + 0.25 * Math.sin(T * 3 + y * 5) * calm) : 0, g = on ? ease(0, 1, clamp((gape * 1.5 - o.late) / 0.9)) * (1 + 0.05 * Math.sin(gape * 24 + y * 3) * (1 - gape)) : 0, p = slit + Math.max(0, o.wide - slit) * g, rag = o.rag * (on ? Math.min(1, since + g) : 0), R = o.R * (0.35 + 0.65 * g), most = 0.55 + (o.turn - 0.55) * g, flutter = 0.02 * Math.sin(T * 2.1 + y * 4 + s) * g * calm;
        for (let i = 0; i < W; i++, q++) {
          const a0 = Math.abs(at[q * 2]), a = Math.max(0, a0 + rag * Math.max(0, 1 - a0 / 0.4)) * (1 - 0.1 * g * Math.max(0, 1 - a0)), flap = Math.max(0, p - a), th = Math.min(most, flap / R), rest = flap - th * R, sn = Math.sin(th), cs = Math.cos(th), X = o.c * Math.max(0, 1 - a0 / (s > 0 ? SIDES[1].far : -SIDES[0].far)) + s * (flap > 0 ? p : a);
          let x = X - s * (R * sn + rest * cs), z = R * (1 - cs) + rest * sn + flutter * flap * 2, yy = y - (flap * flap * o.sag * 0.9 + 0.02 * flap) * g;
          // under it: the veins, its breathing, the blade pushing it out into the room
          const vd = veined[q * 2], grown = ease(0, 0.3, reach - veined[q * 2 + 1]), alive = clamp(live * 1.1 - a0), swell = (vd < 1 ? (1 - vd * vd) ** 2 * 0.036 * grown * (1 + 0.3 * Math.sin(T * 5 - veined[q * 2 + 1] * 7) * calm) : 0) + alive * (0.016 * Math.sin(T * 1.6 + y * 2.7 + a0 * 3) + 0.012 * Math.sin(y * 9 + a0 * 13) + 0.02) * calm; let out = swell; if (cutting) { const dx = x - tx, dy = y - tip, d2 = dx * dx + dy * dy; out += 0.085 * Math.exp(-d2 / 0.012) + 0.06 * Math.exp(-d2 / 0.16) + 0.012 * Math.sin(Math.atan2(dy, dx) * 13) * Math.exp(-d2 / 0.1) * Math.min(1, d2 * 60); }
          if (on) out += (0.016 * Math.exp(-a / 0.05) + 0.012 * Math.exp(-a / 0.25)) * (0.4 + Math.abs(Math.sin(y * 21 + s))) * since * (1 - 0.6 * g); if (i < EDGE) out -= (0.035 * (EDGE - i)) / EDGE * (on ? Math.min(1, since * 2) : 0);
          x += s * sn * out; z += cs * out; yy = Math.max(0.004 + (flap > 0 ? 0.02 : 0), yy); P.setXYZ(q, x, yy, 0.012 + Math.max(z, flap > 0 ? -0.05 : 0)); } }
      P.needsUpdate = true; mesh.geometry.computeVertexNormals();
    }
    // where nothing is cut the two halves are one
    const [A, B] = this.halves.map((h) => h.mesh.geometry.attributes.normal); for (let j = 0; j <= this.M; j++) { const y = (j / this.M) * TALL; if (y > tip && y < BLADE.from) continue; const q = j * W + 3, x = A.getX(q) + B.getX(q), v = A.getY(q) + B.getY(q), z = A.getZ(q) + B.getZ(q), l = Math.hypot(x, v, z) || 1; for (const n of [A, B]) for (let i = 0; i <= 3; i++) n.setXYZ(j * W + i, x / l, v / l, z / l); }
  }

  /** What stands in the hole: broken laths, rolls of meat, and sinews that hold the two sides together until they can't. */
  mouth(add_, meat) {
    const inner = (this.inner = new THREE.Group()), add = (g, m) => add_(g, m, inner), r = this.r, wood = litToo(new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.85 })); for (let y = 0.3; y < HIGH - 0.25; y += r.range(0.13, 0.24)) for (const s of [-1, 1]) { if (r.chance(0.3)) continue; const edge = (HALF + 0.12) * Math.min(1, (HIGH + 0.15 - y) * 2), long = r.range(0.16, 0.42), g = new THREE.BoxGeometry(long, 0.035, 0.012, 5, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getX(i) * -s) / long + 0.5; if (k > 0.7) p.setXY(i, p.getX(i) + s * r() * 0.07, p.getY(i) * (1.05 - k) * 2.2); } g.computeVertexNormals(); const q = add(g, wood); q.position.set(s * (edge - long / 2), y, -0.07 + r() * 0.04); q.rotation.set(0, s * r.range(-0.5, 0.15), r.range(-0.2, 0.2)); }
    for (let i = 0; i < 15; i++) { const u = 0.03 + (i / 14) * 0.94, [x, y] = arch(u, 1.06), [x1, y1] = arch(Math.min(1, u + 0.05), 1.06), w = r.range(0.07, 0.14); add(pipe((t) => [x + (x1 - x) * (t - 0.5) * 3.2 + 0.05 * Math.sin(t * 9 + i), Math.max(0, y + (y1 - y) * (t - 0.5) * 3.2 + 0.05 * Math.cos(t * 7 + i)), -0.17 + 0.05 * Math.sin(t * 5 + i * 2)], (t) => w * Math.sin(Math.PI * clamp(t, 0.04, 0.96)) ** 0.5, [1, 0.85, 0.8], 10, 18), meat); }
    this.strings = Array.from({ length: 22 }, () => ({ y: r.range(0.35, 2.05), tilt: r.range(-0.3, 0.3), z: r.range(-0.12, 0.06), thick: r.range(0.006, 0.019), snaps: r.range(0.3, 0.95), sag: r.range(0.02, 0.16), end: r.chance(0.5) ? 1 : -1, gone: 0 })); this.sinew = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7, 1), litToo(new THREE.MeshPhysicalMaterial({ color: 0xc98a72, roughness: 0.12, clearcoat: 1 })), this.strings.length * 7); this.sinew.frustumCulled = false; inner.add(this.sinew); this.hidden.add(inner);
  }

  tunnel(add, meat, low) {
    const size = (v) => 1.1 - 0.17 * v; this.size = size; const ribs = (v) => Math.abs(Math.sin(v * 31 + 0.7 * Math.sin(v * 9))) ** 0.55;
    add(grid(low ? 48 : 72, low ? 80 : 130, (u, v) => { const k = size(v) + 0.075 * (1 - ribs(v)) * (v > 0.02 ? 1 : 0) + 0.035 * Math.sin(u * 23 + v * 17) + 0.02 * Math.sin(u * 51 - v * 40), [x, y] = arch(u, k); return [x + 0.1 * Math.sin(v * 5), y, -0.06 - v * DEEP]; }, (u, v) => { const k = 0.5 + 0.45 * ribs(v); return [k * 1.05, k * 0.85, k * 0.8]; }), meat);
    add(grid(26, 90, (u, v) => { const x = (u * 2 - 1) * HALF * 1.08 * size(v); return [x + 0.1 * Math.sin(v * 5), 0.015 + 0.05 * (1 - ribs(v * 1.3 + 0.2)) + 0.03 * Math.sin(u * 17 + v * 30) + 0.16 * Math.abs(u * 2 - 1) ** 5, -0.06 - v * DEEP]; }, () => [0.75, 0.6, 0.55]), meat);
    { const hang = new THREE.InstancedMesh(lump((d) => (d[1] < 0 ? 1 + 0.5 * -d[1] : 1), [0.5, 0.1, 0.08], 9, 8), this.gristle, 30), M4 = new THREE.Matrix4(), r = this.r; for (let i = 0; i < 30; i++) { const u = r.range(0.26, 0.74), v = r.range(0.03, 0.9), [x, y] = arch(u, size(v)), h = r.range(0.05, 0.15); hang.setMatrixAt(i, M4.compose(new THREE.Vector3(x, y - h * 0.5, -v * DEEP), new THREE.Quaternion(), new THREE.Vector3(h * 0.26, h, h * 0.26))); } this.hidden.add(hang); }
    this.screen = add(new THREE.PlaneGeometry(2.3, 2.5, 46, 46), channel(this.time, this.end, this.calm)); this.screen.position.set(0.1 * Math.sin(5), 1.05, -DEEP - 0.1);
  }

  /** Eyes without lids, each on a stalk of its own. */
  eyes(low) {
    const r = this.r, n = low ? 44 : 64, IRIS = [[0.1, 0.25, 0.5], [0.16, 0.34, 0.2], [0.22, 0.11, 0.03], [0.3, 0.3, 0.26], [0.34, 0.2, 0.05]]; this.looks = []; for (let i = 0; i < n; i++) { const v = 0.07 + 0.85 * ((i * 0.618034) % 1), side = i % 2, u = i % 5 === 0 ? r.range(0.34, 0.66) : side ? r.range(0.06, 0.34) : r.range(0.66, 0.94), [x, y] = arch(u, this.size(v)), top = u > 0.3 && u < 0.7, long = top ? r.range(0.05, 0.14) : r.range(0.08, 0.27), to = new THREE.Vector3(-x, 1.25 - y, r.range(-0.5, 0.6)).normalize(); this.looks.push({ root: new THREE.Vector3(x + 0.1 * Math.sin(v * 5), Math.max(0.1, y), -v * DEEP).addScaledVector(to, -0.05), to, long: long + 0.05, size: r.range(0.042, 0.082), phase: r() * 9, quick: r.range(3, 9), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r.range(-1, 1)), iris: r.pick(IRIS) }); }
    const ball = new THREE.SphereGeometry(1, low ? 18 : 26, low ? 12 : 18).rotateX(Math.PI / 2), m = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }), time = this.time; ball.setAttribute('aIris', new THREE.InstancedBufferAttribute(new Float32Array(this.looks.flatMap((o) => o.iris)), 3)); m.customProgramCacheKey = () => 'newent-eyes';
    m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aIris; varying vec3 vOwn, vIris;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOwn = position; vIris = aIris; transformed.z += .09 * smoothstep(.86, 1., position.z);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; varying vec3 vOwn, vIris;\n${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 o_ = normalize(vOwn); float a_ = acos(clamp(o_.z, -1., 1.)), ray_ = fn(vec3(atan(o_.y, o_.x) * 9., a_ * 3., vIris.x * 50.)), red_ = vein(o_ * 3.3 + vIris * 40.) * smoothstep(.55, 1.3, a_) + .8 * vein(o_ * 7. + vIris * 90.) * smoothstep(.7, 1.6, a_); vec3 c_ = mix(vec3(.82, .77, .66), vec3(.72, .5, .36), smoothstep(.8, 2.2, a_)); c_ = mix(c_, vec3(.5, .015, .015), clamp(red_, 0., 1.) * .85); c_ = mix(c_, vec3(.34, .04, .03), smoothstep(1.7, 2.5, a_));
        float pupil_ = .19 + .035 * sin(uTime * 1.7 + vIris.y * 60.); vec3 i_ = vIris * (.45 + 1.1 * ray_) + .1 * smoothstep(.34, .22, a_); i_ *= smoothstep(.54, .46, a_) * .85 + .15; c_ = mix(i_, c_, smoothstep(.5, .55, a_)); c_ = mix(vec3(.004), c_, smoothstep(pupil_, pupil_ + .03, a_)); diffuseColor.rgb = c_; }`); };
    this.balls = new THREE.InstancedMesh(ball, litToo(m), n); this.balls.frustumCulled = false; this.hidden.add(this.balls);
    this.stalks = new THREE.InstancedMesh(pipe((t) => [0.16 * Math.sin(t * Math.PI), t, 0.06 * Math.sin(t * 6.3)], (t) => 0.34 - 0.2 * Math.sin(Math.min(1, t * 1.15) * 2.2) ** 0.7, (v) => [0.5 + 0.12 * Math.sin(v * 40), 0.1 + 0.1 * v, 0.08 + 0.07 * v], 9, 14), this.gristle, n); this.stalks.frustumCulled = false; this.hidden.add(this.stalks);
  }
  /** They all look at `eye`, in the wall's own frame, each in its own time. */
  watch(dt, T, eye) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(0, 0, 1), w = this.calm ? 0.3 : 1;
    this.looks.forEach((o, i) => { p.copy(o.root).addScaledVector(o.to, o.long); p.x += w * 0.022 * Math.sin(T * 1.3 + o.phase); p.y += w * 0.02 * Math.sin(T * 1.7 + o.phase * 2); const near = Math.max(0, 1 - p.distanceTo(eye) / 1.5); p.addScaledVector(d.subVectors(eye, p).normalize(), 0.05 * near); d.subVectors(p, o.root); const l = d.length(); m.compose(o.root, q.setFromUnitVectors(up, d.divideScalar(l)), s.set(o.size * 1.5, l, o.size * 1.5)); this.stalks.setMatrixAt(i, m); d.subVectors(eye, p).normalize(); const jit = w * 0.05; d.x += jit * Math.sin(Math.floor(T * 2.3 + o.phase) * 7.1); d.y += jit * Math.sin(Math.floor(T * 1.9 + o.phase) * 5.3); o.q.slerp(q.setFromUnitVectors(fwd, d.normalize()), Math.min(1, dt * o.quick)); this.balls.setMatrixAt(i, m.compose(p, o.q, s.setScalar(o.size))); }); this.balls.instanceMatrix.needsUpdate = this.stalks.instanceMatrix.needsUpdate = true;
  }

  /** What was backed up behind it. */
  spill(meat, low) {
    const r = this.r; this.bits = []; this.kinds = STUFF.map((k) => { const mesh = new THREE.InstancedMesh(k.make(), k.meat ? meat : litToo(body({ roughness: k.wet, clearcoat: 1 })), k.n); mesh.frustumCulled = false; for (let q = 0; q < k.n; q++) this.bits.push({ mesh, q, size: r.range(...k.size), x: r.range(-0.6, 0.6), y: r.range(0.25, 1.95), go: r() ** 1.6 * 3.2, vx: r.range(-0.55, 0.55), vy: r.range(-0.2, 1.1), vz: r.range(0.7, 2.6), a: [r() * TAU, r() * TAU, r() * TAU], w: [r.range(-6, 6), r.range(-3, 3), r.range(-6, 6)], flat: r.range(0.45, 0.7) }); this.group.add(mesh); return mesh; });
    this.slurry = new THREE.Mesh(grid(low ? 32 : 44, low ? 50 : 70, () => [0, 0, 0], (u, v) => { const k = 0.8 + 0.25 * Math.sin(u * 23 + v * 31) * Math.sin(v * 17); return [k, k * 0.82, k * 0.62]; }), flesh(this.time, { live: 0.35, wet: 0.1 })); this.SN = low ? 32 : 44; this.SM = low ? 50 : 70; this.grease = new THREE.Mesh(this.slurry.geometry.clone(), litToo(new THREE.MeshPhysicalMaterial({ color: 0x8a5a25, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }))); this.grease.renderOrder = 2; for (const m of [this.slurry, this.grease]) { m.frustumCulled = false; this.group.add(m); }
    this.lumps = Array.from({ length: 40 }, () => ({ u: r.range(-0.85, 0.85), late: r() ** 1.3 * 0.9, size: r.range(0.08, 0.22), a: [r() * TAU, r() * TAU, r() * TAU], roll: r.range(3, 7), side: r.range(-1, 1) })); this.meatballs = new THREE.InstancedMesh(lump((d) => 1 + 0.38 * Math.sin(d[0] * 4 + 2) * Math.sin(d[1] * 5) + 0.2 * Math.sin(d[2] * 9 + d[0] * 4), [1, 0.7, 0.62], 16, 12), meat, this.lumps.length); this.meatballs.frustumCulled = false; this.group.add(this.meatballs);
  }
  /** The flood, `t` seconds after it broke: how far out it has got, and its height and half width anywhere. */
  flood(t) {
    const reach = 0.05 + 3 * (1 - Math.exp(-t * 0.85)) * Math.min(1, t * 2), full = 1.75 * Math.min(1, t * 3 + 0.3) * Math.exp(-Math.max(0, t - 0.4) * 0.85), left = 0.035 + 0.06 * Math.exp(-t * 0.3);
    return { reach, high: (z) => { const k = clamp(z / reach), end = Math.sqrt(Math.max(0, 1 - k ** 5)); return z < 0 ? full * (1 + 0.15 * z) + left : (full * Math.exp(-z * (1.6 + 0.3 * t)) + 0.13 * Math.exp(-t * 0.25) * k + left) * end; }, half: (z) => (z < 0 ? HALF * 0.95 : HALF * 0.9 + 0.75 * (1 - Math.exp(-z * 0.9)) * Math.min(1, t * 0.5)) * (z > 0 ? Math.sqrt(Math.max(0.02, 1 - clamp(z / reach) ** 7)) : 1) };
  }
  pour(dt, t) {
    const on = t > 0; for (const m of [this.slurry, this.grease, this.meatballs, ...this.kinds]) m.visible = on; if (!on) return; const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
    if (t < 9) { const f = this.flood(t), { SN, SM } = this, w = this.calm ? 0.3 : 1, S = this.slurry.geometry.attributes.position, G = this.grease.geometry.attributes.position; let q = 0;
      for (let j = 0; j <= SM; j++) { const v = j / SM, z = v < 0.22 ? -1.5 + (v / 0.22) * 1.5 : f.reach * ((v - 0.22) / 0.78) ** 0.9, h = f.high(z), half = f.half(z); for (let i = 0; i <= SN; i++, q++) { const u = (i / SN) * 2 - 1, e1 = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** (z < 0 ? 9 : 3.2))), ooze = 1 + w * (0.13 * Math.sin(u * 7 + z * 5 - t * 2.6) + 0.1 * Math.sin(u * 13 - z * 9 + t * 1.7) + 0.05 * Math.sin(u * 29 + z * 21 - t * 3)), x = u * half * (1 + 0.09 * Math.sin(z * 4.3 + (u > 0 ? 1 : 4)) + 0.05 * Math.sin(z * 9.7 + u)), y = Math.max(0.004, Math.min(z < 0.12 ? HIGH * 0.95 * Math.max(0, 1 - Math.min(1, Math.abs(x) / HALF) ** 2.7) ** 0.37 : 9, h * e1 * ooze)); S.setXYZ(q, x, y, z); G.setXYZ(q, x * 1.03, y + (0.012 + 0.03 * e1) * (h > 0.02 ? 1 : 0), z * 1.02 + 0.02); } }
      S.needsUpdate = G.needsUpdate = true; this.slurry.geometry.computeVertexNormals(); this.grease.geometry.computeVertexNormals();
      this.lumps.forEach((o, i) => { const go = Math.max(0, t - o.late * 2.6), far = -0.9 + (f.reach + 0.75) * (1 - Math.exp(-go * 0.8)) * (0.45 + 0.55 * (1 - o.late * 0.6)), z = Math.min(far, f.reach - o.size * 0.4), y = Math.max(o.size * 0.3, f.high(z) * (0.9 - 0.25 * Math.abs(o.side)) + o.size * 0.12), roll = o.roll * (1 - Math.exp(-go * 0.8)); m4.compose(p.set(o.u * f.half(z) * 0.92, y, z), q4.setFromEuler(e.set(o.a[0] + roll, o.a[1], o.a[2] + roll * o.side * 0.4)), s.set(o.size, o.size * 0.85, o.size)); this.meatballs.setMatrixAt(i, m4); }); this.meatballs.instanceMatrix.needsUpdate = true; }
    for (const b of this.bits) { const a = t - b.go; let k = b.size, flat = 1, turn = 0; if (a < 0) k = 0; else { const low_ = 0.04 + b.size * 0.35, fly = (b.vy + Math.sqrt(b.vy * b.vy + 2 * 8 * Math.max(0, b.y - low_))) / 8, u = Math.min(a, fly), slide = a > fly ? (1 - Math.exp(-3.2 * (a - fly))) * 0.2 : 0; if (a > fly && !b.down) { b.down = true; this.onSplat?.(b.size); } flat = a > fly ? 1 - (1 - b.flat) * (1 - Math.exp(-7 * (a - fly))) + 0.1 * Math.exp(-3 * (a - fly)) * Math.sin(a * 24) : 1; turn = u; p.set(b.x + b.vx * (u + slide), Math.max(low_ * flat, b.y + b.vy * u - 4 * u * u), -0.25 + b.vz * (u + slide)); }
      q4.setFromEuler(e.set(b.a[0] + b.w[0] * turn, b.a[1] + b.w[1] * turn, b.a[2] + b.w[2] * turn)); m4.compose(p, q4, s.setScalar(k)); if (flat < 0.999) { const x = p.x, y = p.y, z = p.z; m4.premultiply(new THREE.Matrix4().makeTranslation(-x, -y, -z)).premultiply(new THREE.Matrix4().makeScale(1.15, flat, 1.15)).premultiply(new THREE.Matrix4().makeTranslation(x, y, z)); } b.mesh.setMatrixAt(b.q, m4); } for (const o of this.kinds) o.instanceMatrix.needsUpdate = true;
  }

  sinews(dt, T, gape) {
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); let n = 0; const [L, R] = this.halves, side = (h, y) => { const o = h.rows[Math.round((clamp(y, 0, TALL) / TALL) * this.M)], g = ease(0, 1, clamp((gape * 1.5 - o.late) / 0.9)); return o.c + h.s * (o.wide * g + 0.02); };
    for (const o of this.strings) { const a = [side(L, o.y), o.y, o.z], b = [side(R, o.y + o.tilt), o.y + o.tilt, o.z]; if (gape > o.snaps) o.gone = Math.min(1, o.gone + dt * 2.4); const len = Math.hypot(b[0] - a[0], b[1] - a[1]), th = o.thick * (o.gone ? 1 : 1.5 / (1 + len)), at = (t) => { if (o.gone) { const [f, far] = o.end > 0 ? [b, a] : [a, b], hang = 0.16 + 0.3 * o.sag * 4, k = 1 - ease(0, 1, o.gone); return [f[0] + (far[0] - f[0]) * t * k * 0.8 + 0.02 * Math.sin(T * 3 + o.y * 9) * t, f[1] - t * hang * (1 - k), f[2] + 0.03]; } return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - o.sag * 4 * t * (1 - t) * len * 0.6, a[2]]; };
      for (let i = 0; i < 7; i++) { const f = at(i / 7), t = at((i + 1) / 7); d.set(t[0] - f[0], t[1] - f[1], t[2] - f[2]); const l = d.length() || 1e-4, w = ease(0.04, 0.25, gape) * th * (o.gone ? 0.5 : 1); m.compose(p.set((f[0] + t[0]) / 2, (f[1] + t[1]) / 2, (f[2] + t[2]) / 2), q.setFromUnitVectors(up, d.divideScalar(l)), s.set(w, l * 1.05, w)); this.sinew.setMatrixAt(n++, m); } } this.sinew.instanceMatrix.needsUpdate = true;
  }

  /** `cut`, `gape`, `bend`: from the shop's rules, 0 to 1. `poured`: seconds since the flood broke. `eye`: where you look from, in town metres. */
  update(dt, T, { cut, gape, bend, poured }, eye) {
    const on = cut > 0; for (const l of this.mine) l.power = 0; if (!on) { if (!this.still) this.reset(); return; } this.still = false; this.time.value = this.calm ? T * 0.35 : T;
    const tip = cut >= 1 ? -0.2 : BLADE.from + (BLADE.to - BLADE.from) * cut, { u } = this, aged = (this.aged += dt); u.uTip.value = tip; u.uLive.value = 0.3 + 1.9 * ease(0, 5.5, aged) + gape; u.uReach.value = aged * 0.34 - 0.1 + gape * 0.9; u.uGape.value = gape; this.hidden.visible = gape > 0 || cut > 0.1; this.inner.visible = gape > 0.07;
    this.blade.visible = cut < 1; const saw = 0.03 * Math.sin(T * 9) * (this.calm ? 0.3 : 1); this.blade.position.set(this.line(tip), tip - 0.02, 0.06 + 0.03 * Math.min(1, cut * 14) + saw * 0.5); this.blade.rotation.set(0.15 + saw, 0, 0);
    this.shape(T, tip, gape, u.uLive.value, u.uReach.value); this.sinews(dt, T, gape); this.pour(dt, poured); this.watch(dt, T, this.group.worldToLocal(new THREE.Vector3(eye.x, eye.y, eye.z)));
    const flick = this.calm ? 0.95 : 0.88 + 0.08 * Math.sin(T * 31) * Math.sin(T * 17.3) + 0.04 * Math.sin(T * 71); this.end.uOn.value = ease(0.15, 0.7, gape) * flick; this.end.uBend.value = bend; const dark = (this.calm ? 0.35 : 0.45 + 0.1 * Math.sign(Math.sin(T * 13) + Math.sin(T * 5.7) - 1.2)) * ease(0, 0.3, cut); for (const { l, power } of this.others) l.power = power * (1 - dark);
    for (const l of this.mine) l.power = l.way * ease(0.05, 0.6, gape) * (l.tv ? flick : 1);
  }

  reset() { this.still = true; this.aged = 0; for (const o of this.strings) o.gone = 0; for (const b of this.bits) b.down = false; this.u.uTip.value = 9; this.u.uLive.value = 0; this.u.uReach.value = -1; this.u.uGape.value = 0; this.end.uBend.value = 0; this.hidden.visible = false; this.blade.visible = false; this.pour(0, 0); this.shape(0, 9, 0, 0, -1); for (const { l, power } of this.others) l.power = power; for (const l of this.mine) l.power = 0; }
}

/** What it sounds like, for the sound in fx/audio.js. */
const wet = (s, n, long, v = 1, low = 1, side = 0.25) => { for (let i = 0; i < n; i++) { const d = Math.random() * long, f = (180 + Math.random() * 520) * low, pan = side - 0.15 + Math.random() * 0.3; s.burst(s.white, 'bandpass', f * 4.5, f * 1.4, 0.5 * v * (0.4 + Math.random()), 0.05 + Math.random() * 0.12, pan, 0.006, d); s.slide('sine', f * 0.55, f * (0.9 + Math.random()), 0.13 * v, 0.05 + Math.random() * 0.1, pan, d + 0.01, 0.008); } };
export const WOUND_SOUNDS = {
  cut: (s) => { s.slide('sine', 2900, 3400, 0.03, 0.5, 0.3, 0, 0.02); for (let i = 0; i < 24; i++) { const at = i * 0.2 + Math.random() * 0.06; s.burst(s.white, 'bandpass', 900 + Math.random() * 700, 2600 + Math.random() * 1500, 0.42, 0.19, 0.28, 0.07, at); s.slide('sawtooth', 130 + Math.random() * 40, 75, 0.035, 0.17, 0.28, at, 0.04); } wet(s, 46, 4.8, 0.75); s.slide('sine', 31, 62, 0.5, 5, 0, 0, 1.6); }, // a tear, a little at a time
  breath: (s) => { s.burst(s.white, 'bandpass', 380, 760, 0.5, 1.2, 0.2, 0.7); for (let i = 0; i < 8; i++) s.slide('sine', 58 + (i % 2) * 9, 41, 0.34, 0.16, 0.1, i * 0.16, 0.02); },
  open: (s) => { s.burst(s.white, 'bandpass', 420, 2600, 1, 1.7, 0.2, 0.5); s.burst(s.brown, 'lowpass', 700, 90, 1.7, 1.3, 0.2, 0.02); for (let i = 0; i < 9; i++) s.burst(s.white, 'bandpass', 1500 + i * 130, 500, 0.5, 0.12, 0.25, 0.004, 0.2 + i * 0.17 + Math.random() * 0.1); wet(s, 30, 2, 0.95); s.slide('sawtooth', 92, 38, 0.1, 1.9, 0.2, 0, 0.1); },
  flood: (s) => { s.burst(s.brown, 'lowpass', 900, 160, 2.2, 3.6, 0.1, 0.12); s.burst(s.white, 'bandpass', 260, 900, 0.8, 2.8, 0.1, 0.3); for (let i = 0; i < 26; i++) { const f = 70 + Math.random() * 150; s.slide('sine', f, f * (1.6 + Math.random()), 0.24, 0.1 + Math.random() * 0.16, Math.random() * 0.3, Math.random() * 4.2, 0.012); } wet(s, 36, 4.6, 0.95, 0.55, 0.1); }, // a blocked drain letting go
  opened: (s) => { s.burst(s.brown, 'lowpass', 260, 60, 1.6, 0.9, 0.1, 0.004); s.burst(s.white, 'highpass', 3000, 5200, 0.07, 8, 0, 2); wet(s, 14, 2.2, 0.5, 0.7, 0); },
  step: (s, k) => { const pan = k % 2 ? 0.14 : -0.14, f = 300 + Math.random() * 140; s.burst(s.brown, 'lowpass', 420, 80, 1.1, 0.14, pan, 0.004); s.burst(s.white, 'bandpass', f * 3, f, 0.62, 0.17, pan, 0.02, 0.03); s.slide('sine', f * 0.5, f * 1.5, 0.2, 0.13, pan, 0.26, 0.02); s.burst(s.white, 'bandpass', f * 1.4, f * 4, 0.34, 0.15, pan, 0.06, 0.27); }, // down into it, and out again
  bend: (s) => { s.slide('sine', 48, 23, 0.6, 2.6, 0, 0, 0.4); s.burst(s.white, 'bandpass', 900, 5200, 0.62, 2.5, 0, 2.1); for (let i = 0; i < 6; i++) s.slide('triangle', 210 - i * 14, 120, 0.05, 0.5, 0, i * 0.34, 0.1); }, // rubber, and rising static
  through: (s) => { s.burst(s.white, 'highpass', 700, 2600, 0.7, 0.55, 0, 0.005); s.slide('sine', 70, 300, 0.3, 0.16, 0, 0.02, 0.01); },
  splat: (s, size) => { const f = 900 - size * 4200; s.burst(s.white, 'lowpass', Math.max(300, f) * 3, 180, 0.45, 0.09, 0.2, 0.002); s.burst(s.brown, 'lowpass', 300, 70, 0.6, 0.12, 0.2, 0.002); s.slide('sine', 260, 95, 0.1, 0.09, 0.2, 0.01, 0.004); },
};
