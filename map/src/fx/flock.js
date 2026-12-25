import * as THREE from 'three';
import { wings } from './flyers.js';

/** Straw coming apart into butterflies: the shape of one scarecrow, and everything in it flying off. Used by the full ending. */
const OUT = /* glsl */`
  attribute vec4 seed; uniform float uAge; uniform vec3 uFrom, uTo;
  vec3 where_(float t){ // out of the sleeves, the coat and the hat, then up and away, each its own way round
    float h = seed.y * 1.75 + .2, arms = step(1.15, h) * step(h, 1.5) * step(.55, seed.w), a = seed.x * 6.2832, r = .1 + .16 * seed.z; vec3 side = normalize(vec3(uTo.z, 0., -uTo.x) + 1e-5), p = uFrom + vec3(cos(a) * r, h, sin(a) * r) + side * arms * (seed.z - .5) * 1.7;
    float go = max(0., t - seed.w * .55); vec3 d = normalize(vec3(cos(a), .55 + .9 * seed.z, sin(a)) + uTo * .7); p += d * (1.5 * (1. - exp(-2.6 * go)) + (.5 + .75 * seed.z) * go) + vec3(0., .16 * go * go * (.4 + seed.x), 0.);
    return p + vec3(sin(go * (2.1 + 2. * seed.z) + seed.x * 30.), .7 * sin(go * (2.9 + seed.w * 2.) + seed.y * 40.), cos(go * (1.9 + 2. * seed.x) + seed.w * 30.)) * .42 * (1. - exp(-1.4 * go)); }`;
const WING = { vertexShader: /* glsl */`${OUT} attribute float side; varying vec2 vUv; varying float vKind, vLit; uniform vec3 uSun; uniform float uSize;
  void main(){ vec3 p = where_(uAge), q = where_(uAge + .1) - p; float beat = uAge * (17. + 9. * seed.x) + seed.y * 50., flap = .2 + 1.05 * sin(beat), born = smoothstep(0., .22, uAge - seed.w * .5), size = (.075 + .055 * seed.x) * born * uSize;
    vec3 f = normalize(vec3(q.x, q.y * .5, q.z) + 1e-4), u = vec3(0., 1., 0.), r = normalize(cross(f, u)); u = cross(r, f); vec3 wing = r * side * cos(flap) + u * sin(flap), n = normalize(cross(wing, f) * side);
    vec3 at = p + wing * position.x * size * 1.3 + f * position.z * size * 1.3; vUv = uv; vKind = floor(fract(seed.w * 5.17 + seed.x) * 4.); vLit = .75 + .6 * abs(dot(n, uSun)) + .2 * n.y; gl_Position = born > 0. ? projectionMatrix * viewMatrix * vec4(at, 1.) : vec4(2., 2., 2., 1.); }`,
  fragmentShader: 'varying vec2 vUv; varying float vKind, vLit; uniform sampler2D tWings; uniform vec3 uLight; void main(){ vec4 c = texture2D(tWings, vec2((vKind + vUv.x) * .25, vUv.y)); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb * uLight * vLit, 1.); }' };
const STRAW = { vertexShader: /* glsl */`attribute vec4 seed; uniform float uAge; uniform vec3 uFrom; varying float vTone;
  void main(){ float a = seed.x * 6.2832, t = uAge, turn = t * (3. + 6. * seed.z) * exp(-t * .5) + seed.w * 6.; vec3 p = uFrom + vec3(cos(a) * .16, .3 + 1.5 * seed.y, sin(a) * .16) + vec3(cos(a), 0., sin(a)) * (.5 + 1.3 * seed.z) * (1. - exp(-2.2 * t)); p.y = max(uFrom.y + .02 + .03 * seed.w, p.y + (.9 + 1.2 * seed.w) * t - 2.1 * t * t);
    vec3 l = normalize(vec3(cos(turn), .5 * sin(turn * 1.3) * step(uFrom.y + .06, p.y), sin(turn))), w = normalize(cross(l, vec3(.2, 1., .1))); vTone = seed.y; vec3 at = p + l * position.x * (.08 + .13 * seed.z) + w * position.y * .006; gl_Position = t > 0. ? projectionMatrix * viewMatrix * vec4(at, 1.) : vec4(2., 2., 2., 1.); }`,
  fragmentShader: 'varying float vTone; uniform vec3 uLight; void main(){ gl_FragColor = vec4(mix(vec3(.42, .28, .09), vec3(.78, .60, .26), vTone) * uLight, 1.); }' };

const seeds = (n) => new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, Math.random), 4);
const wing = () => { const g = new THREE.BufferGeometry(), pos = [], uv = [], side = [], idx = []; for (const e of [-1, 1]) { const b = pos.length / 3; pos.push(0, 0, -0.55, 1, 0, -0.55, 1, 0, 0.55, 0, 0, 0.55); uv.push(0, 0, 1, 0, 1, 1, 0, 1); side.push(e, e, e, e); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1)); g.setIndex(idx); return g; };

export class Flock {
  /** `from`: the scarecrow's feet; `to`: which way most of them fly, { x, z }; `n`: how many. */
  constructor(from, to, n, size = 1) {
    this.group = new THREE.Group(); this.u = { uAge: { value: -1 }, uFrom: { value: new THREE.Vector3(from.x, from.y, from.z) }, uTo: { value: new THREE.Vector3(to.x, 0, to.z).normalize() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uLight: { value: new THREE.Color(1.1, 1.05, 0.95) }, uSize: { value: size }, tWings: { value: (Flock.wings ??= wings()) } };
    for (const [shape, shader, count] of [[wing(), WING, n], [new THREE.PlaneGeometry(1, 1), STRAW, Math.round(n * 0.8)]]) { const g = new THREE.InstancedBufferGeometry(); g.index = shape.index; Object.assign(g.attributes, shape.attributes); g.instanceCount = count; g.setAttribute('seed', seeds(count)); const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...shader, uniforms: this.u, side: THREE.DoubleSide })); o.frustumCulled = false; this.group.add(o); }
    this.group.visible = false;
  }
  /** `age`: seconds since it burst, less than nothing before. `bright`: how strongly the sun shines. */
  update(age, sun, bright = 1) { this.group.visible = age > 0; this.u.uAge.value = age; this.u.uSun.value.copy(sun); this.u.uLight.value.setRGB(0.9 * bright, 0.86 * bright, 0.78 * bright); }
  dispose() { this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.group.removeFromParent(); }
}
