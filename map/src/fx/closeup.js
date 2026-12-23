import * as THREE from 'three';
import { packed } from '../build/props.js';

const PALE = [[0.12, 1, 0.2], [1, 0.36, 0.05], [0.78, 1, 0.46]];

/** The Beast's face, filling the screen: a small stage of its own, with the lake's lights out of focus behind him. */
export class CloseUp {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40); this.time = 0; const s = this.scene; s.background = new THREE.Color(0.012, 0.018, 0.028);
    s.add(new THREE.HemisphereLight(0x7f97c4, 0x1c2420, 0.7)); const spot = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); s.add(l); return l; };
    this.key = spot(0xffd9ae, 1.5, -1.4, 0.7, 2.2); spot(0x9db9ff, 2.6, 1.6, 1.8, -1.4); this.green = spot(0x59ff7a, 0.55, 2.2, -0.6, 1.1);
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of [[0, 0.75], [0.7, 0.85], [0.86, 0.6], [1, 0]]) k.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = k; g.fillRect(0, 0, 128, 128); const map = new THREE.CanvasTexture(c);
    this.lights = Array.from({ length: 16 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), h = (n) => { const v = Math.sin(i * 12.99 + n * 78.23) * 43758.5; return v - Math.floor(v); }; o.scale.setScalar(0.16 + 0.34 * h(1)); o.userData = { x: (h(2) - 0.5) * 5.4, y: (h(3) - 0.5) * 2.4 - 0.1, z: -2.6 - 2 * h(4), s: h(5) * 6.28, c: PALE[i % 3], k: 0.05 + 0.09 * h(6) }; s.add(o); return o; });
  }

  /** `eye(body)`: a point between his eyes, and how tall his face is. */
  async load(base, renderer, environment) {
    const { scene: body, animations } = await packed(`${base}${CloseUp.DIR}`, CloseUp.FILE); this.body = body; this.scene.environment = environment; this.scene.environmentIntensity = 0.5;
    body.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); this.scene.add(body); this.mix = new THREE.AnimationMixer(body); this.act = this.mix.clipAction(animations.find((a) => a.name === CloseUp.CLIP)); this.act.setLoop(THREE.LoopOnce); this.act.clampWhenFinished = true; this.act.play(); this.length = this.act.getClip().duration;
    this.mix.setTime(0); body.updateMatrixWorld(true); this.focus = body.getObjectByName('eyeL').getWorldPosition(new THREE.Vector3()).add(body.getObjectByName('eyeR').getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
    await renderer.compileAsync(this.scene, this.camera); this.ready = true;
  }

  /** `t`: seconds into the performance. */
  update(t, aspect, time) {
    this.mix.setTime(Math.min(t, this.length - 1e-3)); const c = this.camera, f = this.focus, lean = t / this.length, far = 1.55 - 0.13 * lean;
    c.aspect = aspect; c.fov = aspect < 1 ? 44 : 32; c.updateProjectionMatrix(); c.position.set(f.x + 0.10 * Math.sin(time * 0.5), f.y + 0.02 + 0.012 * Math.sin(time * 0.8), f.z + far); c.lookAt(f.x, f.y - 0.07, f.z); c.updateMatrixWorld();
    for (const o of this.lights) { const u = o.userData; o.position.set(f.x + u.x + 0.2 * Math.sin(time * 0.31 + u.s), f.y + u.y + 0.14 * Math.sin(time * 0.43 + u.s * 2), f.z + u.z); const k = u.k * (0.6 + 0.4 * Math.sin(time * 1.3 + u.s * 3)); o.material.color.setRGB(u.c[0] * k, u.c[1] * k, u.c[2] * k); }
  }
}
Object.assign(CloseUp, { DIR: 'models/beast/', FILE: 'beast.json', CLIP: 'idle_stand' });
