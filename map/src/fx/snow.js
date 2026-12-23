import * as THREE from 'three';
import { weather } from './materials.js';

const LIGHTS = /* glsl */`
uniform vec4 uLamp[8]; uniform vec3 uLampCol[8]; uniform vec3 uTorchPos, uTorchDir; uniform float uTorch, uFlash, uMoon;
vec3 glow(vec3 p){
  vec3 c = vec3(.05, .062, .085) * (.45 + .55 * uMoon) + uFlash * vec3(.5, .6, .8);
  for (int i = 0; i < 8; i++){ vec3 d = p - uLamp[i].xyz; c += uLampCol[i] * uLamp[i].w * .55 / (1.2 + dot(d, d)); }
  vec3 t = p - uTorchPos; float l = length(t); c += vec3(1., .93, .8) * uTorch * smoothstep(.90, .97, dot(t / l, uTorchDir)) * 2.2 / (1. + l * l * .12);
  return c;
}`;
const COVER = 'uniform sampler2D uCover; uniform vec3 uCoverInfo; uniform vec2 uCoverAt; float coverY(vec2 xz){ xz -= uCoverAt; return uCoverInfo.y - texture2D(uCover, vec2(xz.x, -xz.y) / uCoverInfo.x * .5 + .5).r * uCoverInfo.z; }';

/**
 * Light snow: small flakes that sink slowly, each swaying and tumbling in its own way, and drift
 * together when the wind lifts. Two boxes of them follow the player, a dense one close by and a wide one
 * beyond it. Flakes stop at whatever is below them, so none fall indoors.
 */
export function snow(count) {
  const u = { ...weather, uAmount: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uPixel: { value: 0.002 }, uMoon: { value: 1 },
    uLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uLampCol: { value: Array.from({ length: 8 }, () => new THREE.Color()) },
    uTorchPos: { value: new THREE.Vector3() }, uTorchDir: { value: new THREE.Vector3(0, 0, 1) }, uTorch: { value: 0 }, uFlash: { value: 0 } };
  const g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(count * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = count;
  const flakes = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`
    attribute vec4 seed; varying vec3 vC; varying vec2 vP; varying float vSoft; uniform float uTime, uAmount, uPixel; uniform vec2 uDrift; uniform vec3 uEye; ${COVER} ${LIGHTS}
    float h(float n){ return fract(sin(n * 91.7) * 43758.5453); }
    void main(){
      float a = h(seed.x + 1.), b = h(seed.y + 2.), c = h(seed.z + 3.), wide = step(.45, c);
      vec3 box = mix(vec3(13., 8., 13.), vec3(38., 17., 38.), wide);
      float size = mix(.0026, .0072, a * a * a), sink = .55 + 60. * size + .3 * b; // big flakes fall a little faster
      vec3 p = seed.xyz * box; p.y -= uTime * sink; p.xz += uDrift * (.75 + .5 * b);
      float w = 1.1 + 1.7 * seed.w, s = 6.283 * a; // side to side, slower and wider for some
      p.x += (sin(uTime * w + s) + .4 * sin(uTime * w * 2.3 + s * 3.)) * (.05 + .16 * b); p.z += (cos(uTime * w * .83 + s * 2.) + .4 * sin(uTime * w * 1.9 + s)) * (.05 + .16 * a); p.y += .035 * sin(uTime * w * 2. + s);
      p = mod(p - uEye + box * .5, box) - box * .5 + uEye; p.y += mix(1., 4., wide);
      float dist = distance(p, uEye), least = dist * uPixel * .75, r = max(size, least), blur = .010 * smoothstep(1.7, .3, dist); // too near to be in focus
      float show = step(seed.w * .96 + .02, uAmount) * step(coverY(p.xz) + .02, p.y), spread = (size * size) / ((r + blur) * (r + blur));
      vec3 q = abs(p - uEye) / (box * .5); float edge = 1. - smoothstep(.75, 1., max(q.x, q.z));
      float flutter = .72 + .28 * sin(uTime * (3. + 4. * b) + s * 5.);
      vC = glow(p) * 5.2 * min(1., spread * 1.25) * flutter * edge * smoothstep(.12, .5, dist); vP = position.xy; vSoft = blur / (r + blur);
      vec4 v = viewMatrix * vec4(p, 1.); float t = s + uTime * (b - .5) * 2.; mat2 R = mat2(cos(t), sin(t), -sin(t), cos(t)); v.xy += R * (position.xy * vec2(1., .72 + .28 * a)) * (r + blur) * 1.5;
      gl_Position = projectionMatrix * v * show;
    }`, fragmentShader: `varying vec3 vC; varying vec2 vP; varying float vSoft;
    void main(){ float d = length(vP) * (1. + .14 * sin(atan(vP.y, vP.x) * 6.) * (1. - vSoft)); gl_FragColor = vec4(vC * (1. - smoothstep(mix(.25, .5, vSoft), 1., d)), 1.); }` }));
  flakes.frustumCulled = false; flakes.renderOrder = 20; const group = new THREE.Group(); group.add(flakes); let last = 0;
  /** `pixel`: how wide one pixel is, a metre away. */
  return { group, u, update(amount, time, pixel) {
    const dt = Math.min(0.1, Math.max(0, time - last)), gust = 0.5 + 0.5 * Math.sin(time * 0.23) * Math.sin(time * 0.071 + 2), way = 0.35 + 0.5 * Math.sin(time * 0.031); last = time;
    u.uDrift.value.x += Math.cos(way) * (0.12 + 0.75 * gust * gust) * dt; u.uDrift.value.y += Math.sin(way) * (0.12 + 0.75 * gust * gust) * dt;
    u.uAmount.value = amount; u.uPixel.value = pixel; flakes.visible = amount > 0.01;
  } };
}
