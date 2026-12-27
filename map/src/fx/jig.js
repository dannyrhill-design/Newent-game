import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { either } from '../world/saved.js';

const clamp = (v) => Math.min(1, Math.max(0, v));

/**
 * The Beast's jig, for when he is asked how he is: himself, full length, on a small round of planks with the lake's lights behind
 * and about him. The dance is the movement `jig` in models/beast (beast/src/jig.py makes it) and the tune is in jig-tune.js.
 * `beast-jig` is the name of the film of it, if there is one.
 */
export class Jig {
  constructor() { this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40); }

  /** `him`: the Beast of the town (fx/beast.js), already here. `lights`: the soft lamps of his close-up, to be borrowed. */
  async load(him, portrait, renderer) {
    const s = (this.scene = new THREE.Scene()); s.background = either(new THREE.Color(0.0022, 0.0036, 0.006), new THREE.Color(0.07, 0.14, 0.17)); s.environment = portrait.scene.environment; s.environmentIntensity = 0.3;
    const body = SkeletonUtils.clone(him.body), plain = new Map(); body.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (!plain.has(o.material)) { const m = new THREE.MeshStandardMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(m, o.material); plain.set(o.material, m); } o.material = plain.get(o.material); }); s.add(body); // without the town's snow and mist
    this.mix = new THREE.AnimationMixer(body); this.act = this.mix.clipAction(him.clips.find((a) => a.name === 'jig')); this.act.setLoop(THREE.LoopOnce); this.act.clampWhenFinished = true; this.act.play(); this.length = this.act.getClip().duration;
    const spot = (x, y, z, c, i, shadow) => { const l = new THREE.SpotLight(c, i, 0, 0.6, 0.7); l.position.set(x, y, z); l.target.position.set(0, 1, 0); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.02; l.shadow.camera.near = 1; l.shadow.camera.far = 14; } s.add(l, l.target); };
    spot(-2.6, 5.2, 4.6, 0xffe2bd, 150, true); spot(3.6, 2.6, 3.8, 0xb9ccff, 38); spot(2.8, 4.4, -3.4, 0x9db8f0, 90); spot(-3.2, 3.4, -3, 0xa8ff90, 40);
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); for (let i = 0; i < 16; i++) { const v = 62 + ((i * 37) % 26); g.fillStyle = `rgb(${v + 14}, ${v + 2}, ${v - 12})`; g.fillRect(i * 32, 0, 32, 512); g.fillStyle = 'rgba(12, 9, 6, .8)'; g.fillRect(i * 32, 0, 3, 512); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${k % 2 ? '20,14,8' : '150,130,100'}, .10)`; g.fillRect(i * 32 + 4 + ((k * 53) % 26), (k * 197) % 512, 1.5, 60 + ((k * 71) % 160)); } }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.75 }), floor = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.16, 64), wood); floor.position.y = -0.08; floor.receiveShadow = true; s.add(floor);
    this.lights = Array.from({ length: 26 }, (_, i) => { const h = (n) => { const v = Math.sin(i * 12.99 + n * 78.23) * 43758.5; return v - Math.floor(v); }, near = i < 6, o = new THREE.Sprite(portrait.lights[i % 16].material.clone()); o.scale.setScalar(near ? 0.13 : 0.3 + 0.5 * h(1)); o.userData = { near, a: h(2) * 6.28, y: near ? 0.5 + 1.7 * h(3) : -0.4 + 4 * h(3), x: (h(2) - 0.5) * 11, z: -4 - 3 * h(4), s: h(5) * 6.28, c: portrait.lights[i % 16].userData.c, k: near ? 0.9 : 0.12 + 0.12 * h(6) }; s.add(o); return o; });
    this.update(0, 1); await renderer.compileAsync(s, this.camera); this.ready = true;
  }

  /** `t`: seconds into the dance. */
  update(t, aspect) {
    this.act.time = Math.min(t, this.length - 1e-3); this.mix.update(0); const c = this.camera, k = clamp(t / this.length), far = 5.4 * Math.max(1, 0.78 / aspect), a = 0.34 * Math.sin(k * 5.2 - 0.6); c.aspect = aspect; c.position.set(Math.sin(a) * far, 1.45 + 0.25 * Math.sin(k * 3), Math.cos(a) * far); c.lookAt(0, 1.2, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    for (const o of this.lights) { const u = o.userData, beat = 0.75 + 0.25 * Math.cos((t * Math.PI * 2) / 0.5); if (u.near) { const w = u.a + t * 1.5; o.position.set(Math.cos(w) * 1.25, u.y + 0.2 * Math.sin(t * 2.4 + u.s), Math.sin(w) * 1.25); } else o.position.set(u.x, u.y + 0.15 * Math.sin(t + u.s), u.z); const v = u.k * (u.near ? beat : 0.7 + 0.3 * Math.sin(t * 1.4 + u.s)); o.material.color.setRGB(u.c[0] * v, u.c[1] * v, u.c[2] * v); }
  }
}
