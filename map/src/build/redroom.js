import * as THREE from 'three';
import { ROOM } from '../world/ending.js';
import { ROOM_LAYER, lit } from '../fx/pub.js';
import { Batch, frameAt } from './batch.js';
import { chevrons, paving, torch } from './lobbies.js';
import { drape, turned } from './pubs.js';
import { packed } from './props.js';

/**
 * The Red Room, behind the door in the lake: red curtains on every side, a floor in zigzags, two black chairs that nobody
 * sits in, a statue, and in the middle one light falling from above. The middle of the floor is 0, 0, 0 and +z is the way out.
 */
const RED = [0.5, 0.006, 0.008], BLACK = [0.016, 0.013, 0.013], S = ROOM.size, K = S / 2, H = ROOM.h, BEAM = 0xfff1d8, CHAIRS = [[-4.3, -1.4, 1.25], [4.3, -1.4, -1.25]];
export const POOL = 1.15; // metres from the middle to the edge of the light on the floor

/** What fills the air in the light: `Points` with a random `seed` each. */
const DUST = { vertexShader: /* glsl */`attribute vec4 seed; uniform float uTime, uSize, uLift; varying float vA;
  void main(){ float y = fract(seed.y - uTime * (.008 + .012 * seed.w) + uLift * seed.w), r = sqrt(seed.x) * mix(1.1, .12, y); float a = seed.z * 6.2832 + uTime * (.05 + .1 * seed.w);
    vec3 p = vec3(cos(a) * r + .05 * sin(uTime * .3 + seed.w * 20.), y * 6., sin(a) * r); vA = (.35 + .65 * sin(uTime * (.4 + seed.w) + seed.x * 50.)) * smoothstep(0., .06, y) * smoothstep(1., .9, y);
    vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(uSize * (.004 + .007 * seed.w * seed.w) * projectionMatrix[1][1] / -m.z, 1., 40.); }`, fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .93, .8) * 1.5 * max(vA, 0.) * exp(-d * d * 4.), 1.); }' };

/** The beam itself, brightest where you look through most of it. */
const CONE = { vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -m.xyz; vY = uv.y; gl_Position = projectionMatrix * m; }', fragmentShader: /* glsl */`
  varying vec3 vN, vV; varying float vY; uniform float uTime, uPower; void main(){ float f = abs(dot(normalize(vN), normalize(vV))), k = pow(f, 2.2) * mix(.12, 1., pow(vY, 1.6)) * smoothstep(0., .12, vY + .03) * smoothstep(.2, 1.6, length(vV)); k *= .94 + .06 * sin(uTime * .7 + vY * 5.); gl_FragColor = vec4(vec3(1., .93, .8) * k * .34 * uPower, 1.); }` };

export class RedRoom {
  /** `mats`: the pubs' materials. `at`: the door, whose place in the town it shares, far above. */
  constructor(mats, at) {
    const std = (o) => lit(new THREE.MeshStandardMaterial({ vertexColors: true, ...o })), own = { ...mats, chevron: std({ map: chevrons(), roughness: 0.24 }), leather: std({ roughness: 0.38 }) }, b = new Batch(), hang = { fold: 0.42, deep: 0.17, fine: 13, rows: 30 }, g = ROOM.gap; this.at = at;
    paving(b, -K, K, -K, K); b.quad('void', [-K, H, -K], [K, H, -K], [K, H, K], [-K, H, K]);
    [[0, K, -1, 0], [0, -K, 1, 0], [K, 0, 0, 1], [-K, 0, 0, -1]].forEach(([x, z, dx, dz], i) => {
      b.frame(frameAt(x, 0, z, dx, dz)); b.quad('void', [-K, 0, 0], [K, 0, 0], [K, H, 0], [-K, H, 0]);
      if (i) return drape(b, -K, K, 0, H, 0.28, RED, { ...hang, seed: i * 5 + 1 });
      for (const e of [-1, 1]) { drape(b, e < 0 ? -K : g, e < 0 ? -g : K, 0, H, 0.28, RED, { ...hang, seed: 3 + e }); drape(b, e < 0 ? -g - 0.1 : 0.02, e < 0 ? -0.02 : g + 0.1, 0, H, 0.3, RED, { ...hang, seed: 9 + e, tie: e, tieAt: 1.5 }); }
    });
    b.frame(new THREE.Matrix4()); for (const e of [-1, 1]) torch(b, e * (K - 1.1), -K + 1.1);
    for (const [x, z, yaw] of CHAIRS) { b.frame(frameAt(x, 0, z, Math.cos(yaw), -Math.sin(yaw))); this.chair(b); }
    b.frame(new THREE.Matrix4()); turned(b, 'iron', 0, H - 0.42, 0, [[0.3, 0], [0.31, 0.03], [0.27, 0.26], [0.14, 0.4], [0.05, 0.42]], 28, BLACK); turned(b, 'neon', 0, H - 0.4, 0, [[0.27, 0.02], [0.12, 0.02], [0.001, 0.021]], 28, [14, 12.6, 10]);
    turned(b, 'gloss', 0, 0, -K + 2.1, [[0.52, 0], [0.52, 0.08], [0.46, 0.11], [0.46, 0.5], [0.5, 0.54], [0.5, 0.6], [0.001, 0.6]], 36, BLACK);
    this.group = b.build(own); this.group.position.set(at.x, ROOM.up, at.z); this.u = { uTime: { value: 0 }, uSize: { value: 800 }, uPower: { value: 1 }, uLift: { value: 0 } }; const add = { uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const tall = H - 0.4, cone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, POOL, tall, 64, 1, true), new THREE.ShaderMaterial({ ...CONE, ...add, side: THREE.DoubleSide })); cone.position.y = tall / 2; cone.renderOrder = 4; this.cone = cone;
    const n = 420, dust = new THREE.BufferGeometry(), seed = new Float32Array(n * 4).map(() => Math.random()); dust.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); dust.setAttribute('seed', new THREE.BufferAttribute(seed, 4)); const motes = new THREE.Points(dust, new THREE.ShaderMaterial({ ...DUST, ...add })); motes.frustumCulled = false; motes.renderOrder = 5; this.group.add(cone, motes);
    const lamp = (x, y, z, colour, power, reach, more) => ({ x: at.x + x, y: ROOM.up + y, z: at.z + z, colour, power, reach, ...more }), wash = [[-K + 1.6, -3.6], [-K + 1.6, 3.4], [K - 1.6, -3.6], [K - 1.6, 3.4], [-3.7, K - 1.6], [3.7, K - 1.6], [0, -K + 1.5], [-4.4, -K + 1.6], [4.4, -K + 1.6]].map(([x, z]) => lamp(x, 4.1, z, [1, 0.52, 0.42], 8.5, 7));
    this.room = { group: this.group, fill: [0.05, 0.022, 0.022], haze: 0.34, key: { at: [at.x, ROOM.up + H - 0.45, at.z], to: [at.x, ROOM.up, at.z], angle: Math.atan(POOL / (H - 0.4)) * 1.08, colour: new THREE.Color(BEAM).toArray(), power: 120, reach: 12 }, lamps: [lamp(0, 0.35, 0, [1, 0.93, 0.82], 2.6, 7), ...[-1, 1].map((e) => lamp(e * (K - 1.1), 1.95, -K + 1.1, [1, 0.72, 0.42], 4.2, 8, { halo: 0.2 })), ...wash, lamp(0, 3.6, -K + 4, [1, 0.86, 0.74], 7, 5)] };
    this.group.traverse((o) => { o.layers.set(ROOM_LAYER); if (/^(neon|void)$/.test(o.name) || o === cone || o === motes) o.castShadow = false; }); this.group.visible = false;
  }

  /** Low, square and black, facing +z. */
  chair(b) { const L = 'leather', c = BLACK; b.box(L, 0, 0.2, 0, 0.86, 0.22, 0.8, null, c); b.box(L, 0, 0.37, 0.05, 0.6, 0.16, 0.72, null, c.map((v) => v * 1.4)); b.box(L, 0, 0.6, -0.34, 0.86, 0.62, 0.18, [-0.12, 0, 0], c); for (const e of [-1, 1]) { b.box(L, e * 0.38, 0.42, 0.02, 0.17, 0.34, 0.8, null, c); b.beam(L, [e * 0.38, 0.6, -0.36], [e * 0.38, 0.6, 0.41], 0.18, 0.07, c); for (const z of [-0.3, 0.3]) b.box('iron', e * 0.36, 0.05, z, 0.05, 0.1, 0.05, null, BLACK); } }

  /** The statue, one of the lake's, comes on its own. */
  async load(base, renderer, scene, camera) { const { scene: body } = await packed(`${base}models/finds/`, 'venus-far.json'); body.traverse((o) => { if (!o.isMesh) return; o.material = lit(o.material); o.material.color.setRGB(1.25, 1.2, 1.15); o.castShadow = true; o.layers.set(ROOM_LAYER); }); const box = new THREE.Box3().setFromObject(body); body.scale.setScalar(2.05 / (box.max.y - box.min.y)); box.setFromObject(body); body.position.set(-(box.min.x + box.max.x) / 2, 0.6 - box.min.y, -K + 2.1 - (box.min.z + box.max.z) / 2); this.group.add(body); }

  update(t, tall, calm) { this.u.uTime.value = calm ? t * 0.4 : t; this.u.uSize.value = tall; }
}
/** What to walk round in there, as [x, z, half its width, height]. */
export const STANDS = [...CHAIRS.map(([x, z]) => [x, z, 0.46, 0.7]), [0, -K + 2.1, 0.5, 2.6], ...[-1, 1].map((e) => [e * (K - 1.1), -K + 1.1, 0.16, 1.7])];
