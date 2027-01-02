import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { packed } from '../build/props.js';
import { weatherise } from './materials.js';
import { mirrored } from './water.js';

const DROPS = 1100;

/** Draws what `deep` (see world/deep.js) brings up: the arms themselves, thrown water and rings on the lake. */
export class TentacleView {
  constructor(deep, water) {
    this.deep = deep; this.water = water; this.group = new THREE.Group(); this.spare = { near: [], far: [] }; this.live = new Map(); this.moon = 1;
    const g = new THREE.BufferGeometry(); this.at = new Float32Array(DROPS * 3).fill(-99); this.look = new Float32Array(DROPS * 2); this.v = new Float32Array(DROPS * 3); this.age = new Float32Array(DROPS).fill(9); this.life = new Float32Array(DROPS).fill(1); this.next = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3)); g.setAttribute('look', new THREE.BufferAttribute(this.look, 2));
    this.u = { uMoon: { value: 1 }, uScale: { value: 500 } };
    this.drops = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec2 look; varying float a; uniform float uScale; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); a = look.y; gl_Position = projectionMatrix * p; gl_PointSize = clamp(look.x * uScale / -p.z, 1., 90.); }', fragmentShader: 'varying float a; uniform float uMoon; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.16, .19, .24) * (.35 + .65 * uMoon), a * smoothstep(1., .15, d)); }' })); this.drops.frustumCulled = false; this.drops.visible = false; this.drops.renderOrder = 5; this.group.add(this.drops); mirrored(this.drops);
    deep.onStir = (a) => { this.sound?.stir(a); }; deep.onBreak = (a) => { this.burst(a.x, a.z, 260, 1.1 * a.size, 6.4, 0); water.ring(a.x, a.z, 0.8); this.sound?.surface(a); };
    deep.onGone = (a) => { this.burst(a.x, a.z, 110, 0.9, 3.4, 0); water.ring(a.x, a.z, 0.7); this.sound?.gone(a); };
    deep.onSlap = (a, x, z) => { for (let k = 0; k < 7; k++) this.burst(a.x + Math.sin(a.yaw) * (2.8 + k * 0.85) * a.size, a.z + Math.cos(a.yaw) * (2.8 + k * 0.85) * a.size, 62, 0.7, 6.2, a.yaw); for (const k of [3.4, 5.5, 7.6]) water.ring(a.x + Math.sin(a.yaw) * k, a.z + Math.cos(a.yaw) * k, 1.1); this.sound?.slap(a, x, z); };
  }

  async load(base, renderer, scene, camera) {
    for (const kind of ['near', 'far']) {
      const { scene: body, animations } = await packed(`${base}models/tentacle/`, `${kind}.json`); this.model ??= body; body.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; o.material.envMapIntensity = 2.6; o.material.color.multiplyScalar(0.62); o.material.roughness *= 0.72; weatherise(o.material, { key: 'arm', porous: 0.25, snow: 0 }); });
      for (let i = 0; i < (kind === 'near' ? 2 : 3); i++) { const o = i ? clone(body) : body, mix = new THREE.AnimationMixer(o), acts = Object.fromEntries(animations.map((c) => { const a = mix.clipAction(c); a.setLoop(c.name === 'sway' ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; return [c.name, a]; })); mirrored(o); o.visible = false; this.group.add(o); this.spare[kind].push({ o, mix, acts, kind }); }
    }
    this.group.traverse((o) => { if (o.isMesh) o.visible = true; }); await renderer.compileAsync(this.group, camera, scene); this.ready = true;
  }

  /** Throw `n` drops up from a ring of `wide` metres, at about `up` metres a second. */
  burst(x, z, n, wide, up) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * wide, k = this.next, mist = Math.random() < 0.16; this.next = (k + 1) % DROPS; const lift = up * (0.35 + Math.random() * 0.8) * (mist ? 0.5 : 1), out = (mist ? 0.5 : 1.5) * Math.random() * (0.4 + up * 0.14); this.at.set([x + Math.cos(a) * d, this.water.lake.y + 0.05, z + Math.sin(a) * d], k * 3); this.v.set([Math.cos(a) * out, lift, Math.sin(a) * out], k * 3); this.age[k] = 0; this.life[k] = mist ? 1.6 : 3; this.look[k * 2] = mist ? 0.7 + Math.random() * 0.8 : 0.02 + Math.random() * 0.045; this.look[k * 2 + 1] = mist ? 0.09 : 0.85; } }

  update(dt, eye, height, moon) {
    if (!this.ready) return; const { deep } = this, seen = new Set(deep.arms), y = this.water.lake.y;
    for (const [a, b] of this.live) if (!seen.has(a)) { b.mix.stopAllAction(); b.o.visible = false; this.spare[b.kind].push(b); this.live.delete(a); }
    for (const a of deep.arms) {
      if (a.step < 0) { if (Math.random() < dt * 5) { const k = Math.random() * 6.283, d = Math.random() * 1.3; this.water.ring(a.x + Math.cos(k) * d, a.z + Math.sin(k) * d, 0.1 + 0.12 * Math.random()); this.burst(a.x + Math.cos(k) * d, a.z + Math.sin(k) * d, 5, 0.15, 0.9); } continue; }
      let b = this.live.get(a); if (!b) { const kind = Math.hypot(eye.x - a.x, eye.z - a.z) < 44 ? 'near' : 'far'; b = this.spare[kind].pop() || this.spare[kind === 'near' ? 'far' : 'near'].pop(); if (!b) continue; this.live.set(a, b); b.now = null; b.step = -1; b.o.position.set(a.x, y, a.z); b.o.rotation.y = a.yaw; b.o.scale.setScalar(a.size); b.o.visible = true; }
      if (b.step !== a.step) { const next = b.acts[a.clip], old = b.now; b.step = a.step; if (next !== old) { next.reset().play(); if (old) old.crossFadeTo(next, 0.55, false); b.now = next; } }
      b.mix.update(dt * (a.rate || 1)); if (a.up && Math.random() < dt * 9) { const k = Math.random() * 6.283, d = 0.6 + Math.random() * 1.4, x = a.x + Math.cos(k) * d, z = a.z + Math.sin(k) * d; this.water.ring(x, z, 0.05 + 0.07 * Math.random()); this.drip(x, y + (1 + Math.random() * 5) * a.size, z); } // it streams with water
    }
    let any = false; for (let i = 0; i < DROPS; i++) { if (this.age[i] >= this.life[i]) continue; any = true; const o = i * 3, mist = this.life[i] < 2; this.age[i] += dt; this.v[o + 1] -= (mist ? 1.4 : 9.8) * dt; for (let k = 0; k < 3; k++) this.at[o + k] += this.v[o + k] * dt; if (mist) { this.look[i * 2] += dt * 0.9; this.look[i * 2 + 1] = 0.09 * (1 - this.age[i] / this.life[i]); } if (this.at[o + 1] < y || this.age[i] >= this.life[i]) { this.age[i] = 9; this.at[o + 1] = -99; } }
    this.drops.visible = any; if (any) { this.drops.geometry.attributes.position.needsUpdate = true; this.drops.geometry.attributes.look.needsUpdate = true; } this.u.uMoon.value = moon; this.u.uScale.value = height;
  }

  drip(x, y, z) { const k = this.next; this.next = (k + 1) % DROPS; this.at.set([x, y, z], k * 3); this.v.set([0, 0, 0], k * 3); this.age[k] = 0; this.life[k] = 3; this.look[k * 2] = 0.03; this.look[k * 2 + 1] = 0.8; }
}
