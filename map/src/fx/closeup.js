import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { packed } from '../build/props.js';
import { either } from '../world/saved.js';

const LIGHT = 0.47; // the town's exposure is higher than the one his lights were set for
const PALE = [[0.12, 1, 0.2], [1, 0.36, 0.05], [0.78, 1, 0.46]];

/** The Beast's face, filling the screen: a small stage of its own, with the lake's lights out of focus behind him. */
export class CloseUp {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(22, 1, 0.05, 20); const s = this.scene; s.background = either(new THREE.Color(0.0022, 0.0036, 0.006), new THREE.Color(0.07, 0.14, 0.17)); // by day, the lake in the sun
    const spot = (x, y, z, c, i, shadow) => { const l = new THREE.SpotLight(c, i * LIGHT, 0, 0.5, 0.8); l.position.set(x, y, z); l.target.position.set(0, 1.88, 0.1); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.004; l.shadow.camera.near = 0.5; l.shadow.camera.far = 6; } s.add(l, l.target); };
    spot(-1.1, 2.75, 2.3, 0xffe6cb, 52, true); spot(1.6, 1.6, 2, 0xc9d8ff, 14); spot(1.7, 2.7, -1.5, 0x9db8f0, 26); spot(-1.8, 2.4, -1.3, 0x9db8f0, 14);
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of [[0, 0.8], [0.55, 0.75], [0.8, 0.45], [1, 0]]) k.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = k; g.fillRect(0, 0, 128, 128); const map = new THREE.CanvasTexture(c);
    this.lights = Array.from({ length: 16 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), h = (n) => { const v = Math.sin(i * 12.99 + n * 78.23) * 43758.5; return v - Math.floor(v); }; o.scale.setScalar(0.10 + 0.24 * h(1)); o.userData = { x: (h(2) - 0.5) * 5.4, y: (h(3) - 0.5) * 2.4 - 0.1, z: -2.6 - 2 * h(4), s: h(5) * 6.28, c: PALE[i % 3], k: 0.05 + 0.09 * h(6) }; s.add(o); return o; });
  }

  async load(base, renderer) {
    const { scene: body, animations } = await packed(`${base}models/beast-face/`, 'beast.json'), room = new THREE.PMREMGenerator(renderer); this.scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture; room.dispose(); this.scene.environmentIntensity = 0.28 * LIGHT;
    body.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; if (m.map) m.map.anisotropy = 8; if (m.alphaTest) m.alphaToCoverage = true; for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) renderer.initTexture(t); });
    this.scene.add(body); this.mix = new THREE.AnimationMixer(body); this.clips = new Map(animations.map((a) => [a.name, a])); this.say('say_open');
    await renderer.compileAsync(this.scene, this.camera); this.ready = true;
  }

  /** Which speech he is to act: the name of a clip, from `SPEECHES`, or 'face_idle' to wait. `soft`: from the look he has now, without a jump. */
  say(clip, soft = false) {
    const act = this.mix.clipAction(this.clips.get(clip)), old = soft && act !== this.act ? this.act : null; this.mix.stopAllAction(); this.act = act; act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; act.reset().play(); this.length = act.getClip().duration; this.idle = clip === 'face_idle';
    this.old = old; if (old) { const t = old.time; old.reset().play(); old.time = t; this.mixed = 0; }
  }

  /** `t`: seconds into the performance, which goes round and round while he waits. `room`: he moves over, to leave room for the questions beside him, or under him on an upright screen. His eyes are aimed at this one camera position. */
  update(t, aspect, time, room = false) {
    this.act.time = this.idle ? t % this.length : Math.min(t, this.length - 1e-3); if (this.old) { this.mixed += Math.min(Math.abs(time - (this.was ?? time)), 0.1) / 0.3; const k = Math.min(1, this.mixed); this.act.setEffectiveWeight(k); this.old.setEffectiveWeight(1 - k); if (k === 1) { this.old.stop(); this.old = null; } } this.aside = Math.min(1, Math.max(0, (this.aside || 0) + (room ? 1 : -1) * Math.min(Math.abs(time - (this.was ?? time)), 0.1) / 0.6)); this.was = time; this.mix.update(0); const c = this.camera; c.aspect = aspect; c.fov = aspect < 0.8 ? (2 * Math.atan((Math.tan((22 * Math.PI) / 360) * 0.8) / aspect) * 180) / Math.PI : 22; c.updateProjectionMatrix(); const over = this.aside * this.aside * (3 - 2 * this.aside); if (over) { c.projectionMatrix.elements[aspect > 1 ? 8 : 9] += over * (aspect > 1 ? 0.4 : -0.34); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); } c.position.set(0, 1.88, 1.62); c.lookAt(0, 1.865, 0.1); c.updateMatrixWorld();
    for (const o of this.lights) { const u = o.userData; o.position.set(u.x + 0.2 * Math.sin(time * 0.31 + u.s), 1.95 + u.y + 0.14 * Math.sin(time * 0.43 + u.s * 2), u.z); const k = u.k * (0.6 + 0.4 * Math.sin(time * 1.3 + u.s * 3)); o.material.color.setRGB(u.c[0] * k, u.c[1] * k, u.c[2] * k); }
  }
}
