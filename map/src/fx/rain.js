import * as THREE from 'three';
import { weather } from './materials.js';

const LIGHTS = /* glsl */`
uniform vec4 uLamp[8]; uniform vec3 uLampCol[8]; uniform vec3 uTorchPos, uTorchDir; uniform float uTorch, uFlash;
vec3 glow(vec3 p){
  vec3 c = vec3(.035, .045, .065) + uFlash * vec3(.5, .6, .8);
  for (int i = 0; i < 8; i++){ vec3 d = p - uLamp[i].xyz; c += uLampCol[i] * uLamp[i].w * .55 / (1.2 + dot(d, d)); }
  vec3 t = p - uTorchPos; float l = length(t); c += vec3(1., .93, .8) * uTorch * smoothstep(.90, .97, dot(t / l, uTorchDir)) * 2.2 / (1. + l * l * .12);
  return c;
}`;
const COVER = 'uniform sampler2D uCover; uniform vec3 uCoverInfo; uniform vec2 uCoverAt; float coverY(vec2 xz){ xz -= uCoverAt; return uCoverInfo.y - texture2D(uCover, vec2(xz.x, -xz.y) / uCoverInfo.x * .5 + .5).r * uCoverInfo.z; }';

/** Falling streaks, splashes where they land, and drips off the Market House eaves. */
export function rain(eaves, count) {
  const u = { ...weather, uAmount: { value: 0 }, uDrip: { value: 0 }, uWind: { value: new THREE.Vector2(0.9, 0.3) }, uEye: { value: new THREE.Vector3() },
    uLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uLampCol: { value: Array.from({ length: 8 }, () => new THREE.Color()) },
    uTorchPos: { value: new THREE.Vector3() }, uTorchDir: { value: new THREE.Vector3(0, 0, 1) }, uTorch: { value: 0 }, uFlash: { value: 0 } };
  const group = new THREE.Group();
  const make = (n, seed, vertexShader, fragmentShader) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    mesh.frustumCulled = false; mesh.renderOrder = 20; group.add(mesh); return mesh;
  };
  const random = (n) => { const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
  const streaks = make(count, random(count), /* glsl */`
    attribute vec4 seed; varying vec3 vC; varying vec2 vP; uniform float uTime, uAmount; uniform vec2 uWind; uniform vec3 uEye; ${COVER} ${LIGHTS}
    void main(){
      vec3 box = vec3(26., 15., 26.); float sp = 9. + seed.w * 3.;
      vec3 p = seed.xyz * box; p.y -= uTime * sp; p.xz += uWind * uTime;
      p = mod(p - uEye + box * .5, box) - box * .5 + uEye; p.y += 2.5;
      vec3 dir = normalize(vec3(uWind.x, -sp, uWind.y)), side = normalize(cross(dir, p - uEye));
      float dist = distance(p, uEye), len = .28 + .3 * seed.w;
      float ok = step(seed.x * .97 + .02, uAmount) * step(coverY(p.xz), p.y - .1);
      vec3 q = p + dir * position.y * len + side * position.x * max(.0016, dist * .00065);
      vC = glow(p) * (.35 + .5 * seed.y) * (1. - smoothstep(5., 15., dist)) * smoothstep(.2, 1.2, dist); vP = position.xy;
      gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.) * ok;
    }`, 'varying vec3 vC; varying vec2 vP; void main(){ gl_FragColor = vec4(vC * clamp(1. - abs(vP.x), 0., 1.) * sin(clamp(vP.y, 0., 1.) * 3.14), 1.); }');
  const ns = Math.round(count * 0.16);
  const splashes = make(ns, random(ns), /* glsl */`
    attribute vec4 seed; varying vec3 vC; varying vec2 vP; varying float vT; uniform float uTime, uAmount; uniform vec3 uEye; ${COVER} ${LIGHTS}
    float h(float n){ return fract(sin(n) * 43758.5453); }
    void main(){
      float t = uTime * (2.6 + seed.w) + seed.z * 10., k = floor(t); vT = fract(t);
      vec2 o = (vec2(h(k + seed.x * 91.), h(k * 1.7 + seed.y * 57.)) - .5) * 22.;
      vec3 p = vec3(uEye.x + o.x, 0., uEye.z + o.y); p.y = coverY(p.xz) + .015;
      float up = position.y * 2. - 1., r = .02 + vT * .06, ring = step(.35, seed.z);
      vec3 q = p + (ring > .5 ? vec3(position.x * r, 0., up * r) : vec3(0.)) ;
      if (ring < .5) { vec3 s = normalize(cross(vec3(0, 1, 0), p - uEye)); q += s * position.x * .035 * (.4 + vT) + vec3(0., position.y * .09 * sin(vT * 3.14), 0.); }
      vC = glow(p) * (1. - smoothstep(3., 12., distance(p, uEye))) * step(seed.w, uAmount) * (1. - vT); vP = vec2(position.x, up) * (ring > .5 ? 1. : -2.);
      gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
    }`, 'varying vec3 vC; varying vec2 vP; varying float vT; void main(){ float d = length(vP); float a = vP.x > 1.01 || vP.x < -1.01 || abs(vP.y) > 1.01 ? .22 * step(abs(vP.x), 1.6) : smoothstep(.55, .8, d) * (1. - smoothstep(.85, 1., d)); gl_FragColor = vec4(vC * a * 1.6, 1.); }');
  const ed = new Float32Array(eaves.length * 4 * 3);
  for (let k = 0, o = 0; k < 3; k++) for (const e of eaves) { ed[o++] = e.x; ed[o++] = e.y; ed[o++] = e.z; ed[o++] = Math.random(); }
  const drips = make(eaves.length * 3, ed, /* glsl */`
    attribute vec4 seed; varying vec3 vC; varying vec2 vP; uniform float uTime, uDrip; uniform vec3 uEye; ${LIGHTS}
    void main(){
      float t = fract(uTime * (.35 + seed.w * .3) + seed.w * 17.) * 1.6, fall = 4.9 * t * t;
      vec3 p = seed.xyz - vec3(0., fall, 0.), s = normalize(cross(vec3(0, 1, 0), p - uEye));
      vec3 q = p + s * position.x * .006 - vec3(0., position.y * (.02 + t * .16), 0.);
      vC = glow(p) * 1.6 * step(seed.w, uDrip) * step(fall, 5.3); vP = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
    }`, 'varying vec3 vC; varying vec2 vP; void main(){ gl_FragColor = vec4(vC * clamp(1. - abs(vP.x), 0., 1.), 1.); }');
  return { group, u, update(amount, wet) { u.uAmount.value = amount; u.uDrip.value = Math.min(1, wet * 1.1); streaks.visible = splashes.visible = amount > 0.01; drips.visible = wet > 0.25; } };
}
