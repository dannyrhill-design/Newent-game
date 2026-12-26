import * as THREE from 'three';
import { ROOM_LAYER } from './pub.js';

/**
 * What teleporting looks like. The tokens paid come out in front of you as a wheel, faster and closer, while gold dust winds
 * up round you and the town is wrung like a cloth; where they meet a hole opens, and you fall through a tunnel of light; then it opens on the new place, with you
 * coming down into it and a ring of dust running out over the ground. The wringing and the tunnel are drawn over the
 * picture by the last step in post.js (`uWarp`, `uTunnel`, `uTrip`).
 */
export const TIMES = { out: 1.5, through: 1.3, land: 1.5 }; // seconds; `through` lasts longer if the new place is not built yet
const DUST = 420, MOST = 16; // specks; coins shown, however high the price
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far each part of it has got, `t` seconds into `part`: warp and tunnel from 0 to 1, lift in metres, wide as a factor. */
export function shape(part, t) {
  if (part === 'out') { const k = Math.min(1, t / TIMES.out); return { k, warp: k ** 1.7, tunnel: smooth(0.66, 1, k), lift: 0.5 * k ** 3, wide: 1 + 0.3 * k ** 3 }; }
  if (part === 'through') return { k: Math.min(1, t / TIMES.through), warp: 1, tunnel: 1, lift: 0, wide: 1.3 };
  const k = Math.min(1, t / TIMES.land), left = (1 - k) ** 2.4; return { k, warp: left, tunnel: 1 - smooth(0, 0.5, k), lift: 3.4 * left, wide: 1 + 0.3 * left };
}

export class Warp {
  /** `coin`: a mesh to borrow the token's shape and face from; `u`: the uniforms of post.js's last step. */
  constructor(coin, u) {
    this.u = u; this.part = null; this.t = 0; this.veil = 0; this.lift = 0; this.wide = 1; this.group = new THREE.Group(); this.group.visible = false; this.group.name = 'warp'; this.o = new THREE.Object3D();
    const face = coin.material.clone(); face.emissiveIntensity = 0.75; this.coins = new THREE.InstancedMesh(coin.geometry, face, MOST); this.coins.count = 0; face.depthTest = false; this.here = new THREE.Group(); this.front = new THREE.Group();
    const seed = new Float32Array(DUST * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
    this.d = { uK: { value: 0 }, uLand: { value: 0 }, uHigh: { value: 700 } }; const look = { uniforms: this.d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ ...look, vertexShader: /* glsl */`
      attribute vec4 seed; uniform float uK, uLand, uHigh; varying float vA; varying vec3 vC;
      void main(){
        float a = seed.x * 6.2832, r, y;
        if (uLand < .5) { float up = fract(seed.z + uK * (.7 + seed.w)); a += uK * uK * 13. + up * 3.; r = mix(2.7, .55, uK * uK) * (.75 + .5 * seed.y); y = up * 3.1 - .1; vA = smoothstep(0., .25, uK) * smoothstep(0., .12, up) * smoothstep(1., .7, up); }
        else { float go = 1. - pow(1. - uK, 3.); a += go * 1.4; r = .5 + go * (2. + 5. * seed.y); y = .08 + seed.z * seed.z * 2.6 * sin(3.1416 * min(1., uK * .8 + .2)); vA = pow(1. - uK, 1.5); }
        vC = mix(vec3(1., .55, .14), vec3(.75, .85, 1.), step(.8, seed.w)); vec4 v = modelViewMatrix * vec4(cos(a) * r, y, sin(a) * r, 1.);
        vA *= smoothstep(.15, .6, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uHigh * (.012 + .03 * seed.y * seed.y) / max(.2, -v.z), 1.5, uHigh * .05);
      }`, fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float s = max(0., 1. - d); gl_FragColor = vec4(vC * (s * s * 1.6 + pow(s, 8.) * 5.) * vA, 1.); }' }));
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...look, side: THREE.DoubleSide, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz / 7.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: /* glsl */`
      varying vec2 vP; uniform float uK, uLand;
      void main(){ float r = length(vP), a = atan(vP.y, vP.x), at = uLand > .5 ? 1. - pow(1. - uK, 2.4) : mix(.42, .1, uK * uK), w = uLand > .5 ? .05 + .1 * uK : .02;
        float b = exp(-pow((r - at * .9) / w, 2.)), runes = uLand > .5 ? 1. : .55 + .45 * step(.35, fract(a / 6.2832 * 24. + uK * 5.)); // broken like the rim of a coin while it gathers
        gl_FragColor = vec4(vec3(1., .58, .16) * b * runes * (uLand > .5 ? pow(1. - uK, 1.3) * 1.6 : smoothstep(0., .3, uK) * 1.8), 1.); }` }));
    this.front.add(this.coins); this.here.add(this.dust, this.ring); this.group.add(this.front, this.here); this.coins.renderOrder = 15; this.group.traverse((m) => { m.frustumCulled = false; m.castShadow = false; m.layers.enable(ROOM_LAYER); }); this.dust.renderOrder = this.ring.renderOrder = 21;
  }

  get on() { return !!this.part; }

  /** `price`: how many coins; `gentle`: only a slow fade, for whoever is troubled by movement; `move()`: puts the player down in the new place, unseen; `land()`: told when it opens; `done()`: when it is over. */
  begin({ price, gentle, move, land, done }) { Object.assign(this, { part: 'out', t: 0, price: Math.min(MOST, price), gentle, move, land, done, there: false }); this.group.visible = !gentle; }

  stop() { this.part = null; this.group.visible = false; this.veil = this.lift = 0; this.wide = 1; this.u.uWarp.value = this.u.uTunnel.value = 0; }

  /** `pos`: where the player stands; `tall`: the picture's height in pixels. */
  update(dt, pos, camera, tall) {
    if (!this.on) return; this.t += dt; const { u, d } = this;
    if (this.part === 'out' && this.t >= TIMES.out) { this.part = 'through'; this.t = 0; const mine = this.move; Promise.resolve(mine()).finally(() => { if (this.move === mine) this.there = true; }); }
    else if (this.part === 'through' && this.there && this.t >= TIMES.through) { this.part = 'in'; this.t = 0; this.land?.(); }
    else if (this.part === 'in' && this.t >= TIMES.land) { const { done } = this; this.stop(); return done?.(); }
    const s = shape(this.part, this.t); u.uTrip.value += dt * (0.25 + 0.75 * s.warp);
    if (this.gentle) { this.veil = this.part === 'out' ? s.k : this.part === 'through' ? 1 : 1 - s.k; return; }
    u.uWarp.value = s.warp; u.uTunnel.value = s.tunnel; u.uSink.value = this.part === 'out' ? 1 : 0; this.lift = s.lift; this.wide = s.wide; this.group.visible = this.part !== 'through'; this.here.position.copy(pos); this.ring.position.y = 0.06;
    d.uK.value = s.k; d.uLand.value = this.part === 'in' ? 1 : 0; d.uHigh.value = tall;
    const n = (this.coins.count = this.part === 'out' ? this.price : 0), { o } = this, k = s.k, away = 2.1, room = Math.min(1, camera.aspect) * Math.tan((camera.fov * Math.PI) / 360) * away * 0.72; if (!n) return;
    this.front.quaternion.copy(camera.quaternion); this.front.position.set(0, s.lift, -away).applyQuaternion(camera.quaternion).add(camera.position);
    for (let i = 0; i < n; i++) { const come = smooth(0, 0.22, k - (i / n) * 0.16), a = (i / n) * 6.2832 + 1.4 * this.t + 11 * k ** 3, r = room * (1.5 - 0.5 * come) * (1 - smooth(0.4, 0.9, k)); o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); o.rotation.y = this.t * 6 + i * 0.9; o.scale.setScalar(Math.max(0.001, come * (1 - smooth(0.55, 0.92, k)) * (n > 9 ? 0.75 : 1) * Math.min(1, camera.aspect + 0.3))); o.updateMatrix(); this.coins.setMatrixAt(i, o.matrix); }
    this.coins.instanceMatrix.needsUpdate = true;
  }
}
