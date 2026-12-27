import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { redToken } from '../build/red-token.js';

/**
 * A close look at something odd that has just come into the player's hands: the red token (build/red-token.js), out of the dark,
 * turning so that both sides are seen. What the narrator says over it is the scene `token` in src/narration.json. The town
 * waits until `end`. Nothing in the game takes the token yet: it is there for an ending still to come.
 */
export const TURN = { up: 1.5, words: 1.7, over: 6.2, home: 9, free: 2.2 }; // seconds: it has risen; the narrator speaks; it turns over; it is back; and from when a press goes on
const clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How it is held `t` seconds in: { y, turn, tip, near }. */
export function held(t, calm = false) {
  const up = 1 - (1 - clamp(t / TURN.up)) ** 3, spin = calm ? 0 : -(1 - up) * Math.PI * 4;
  return { y: -2.6 * (1 - up) + 0.025 * Math.sin(t * 1.1) * up, turn: spin + 0.34 * Math.sin((t - 1.5) * 0.8) * up + Math.PI * 2 * smooth(TURN.over, TURN.home, t), tip: 0.13 * Math.sin(t * 0.63) * up, near: smooth(1.5, 5.5, t) * (1 - smooth(TURN.over - 0.5, TURN.over + 0.8, t)) };
}

export class Keepsake {
  constructor(renderer, base, { low = false, calm = false } = {}) { Object.assign(this, { renderer, base, low, calm, on: false, t: 0 }); }

  /** Fetch its pictures, and do the work that takes a moment. */
  ready() { return (this.asked ??= (async () => { const loader = new THREE.TextureLoader(), all = {}; await Promise.all(['front', 'back'].flatMap((s) => ['colour', 'normal', 'stuff'].map(async (k) => { const t = (all[`${s}-${k}`] = await loader.loadAsync(`${this.base}models/token/${s}-${k}.webp`)); t.anisotropy = 8; }))); this.build((n) => all[n]); await this.renderer.compileAsync(this.scene, this.camera); })().catch((e) => { this.asked = null; throw e; })); }

  build(pictures) {
    const s = (this.scene = new THREE.Scene()), room = new THREE.PMREMGenerator(this.renderer); s.background = new THREE.Color(0x030102); this.env = room.fromScene(new RoomEnvironment(), 0.03); room.dispose(); s.environment = this.env.texture; s.environmentIntensity = 0.32;
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30); this.token = redToken(pictures, this.low ? 0.6 : 1); s.add(this.token.group);
    const light = (c, power, x, y, z) => { const l = new THREE.PointLight(c, power, 0, 2); l.position.set(x, y, z); s.add(l); return l; }; this.key = light(0xffe6cc, 26, -2.4, 2.4, 2.6); light(0xff2a12, 34, 2.8, -1.6, -1.2); light(0x5a86ff, 12, 2.6, 2.2, 1.4);
    const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5, -3 + Math.random() * 4.5], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xff7a5a, size: 0.014, transparent: true, opacity: 0.5, depthWrite: false })); s.add(this.dust);
  }

  begin() { this.t = 0; this.on = true; }
  get free() { return this.t > TURN.free; }
  end() { if (!this.on) return; this.on = false; this.token.dispose(); this.env.dispose(); this.dust.geometry.dispose(); this.dust.material.dispose(); this.scene = this.asked = null; this.onEnd?.(); }

  update(dt, aspect) {
    this.t += dt; const { t, camera: c } = this, q = held(t, this.calm), wide = Math.min(1, aspect / 1.15); this.token.group.position.y = q.y; this.token.group.rotation.set(q.tip, q.turn, 0, 'YXZ'); this.token.wake.value = 0.1 + 0.22 * smooth(1.2, 3, t) * (0.8 + 0.2 * Math.sin(t * 2.3));
    c.aspect = aspect; c.position.set(0, 0, (5.4 - 0.75 * q.near) / wide); c.lookAt(0, -0.2, 0); c.updateProjectionMatrix(); this.key.position.set(-2.4 + 1.5 * Math.sin(t * 0.7), 2.2, 2.6 + 0.5 * Math.cos(t * 0.7)); this.dust.rotation.y = t * 0.02; this.dust.position.y = (t * 0.03) % 1;
  }
}

/** A music box, a little out of tune, that has played this waltz too often. `sound`: the game's. */
export function waltz({ ctx, cabinet }) {
  if (!ctx) return; const at = ctx.currentTime + 0.35, out = ctx.createGain(); out.gain.value = 0.11; out.connect(cabinet);
  [[0, 76], [0.42, 79], [0.62, 78], [0.84, 79], [1.26, 72], [1.68, 71], [2.1, 75], [2.31, 74], [2.52, 75], [2.94, 69], [3.6, 68], [4.5, 57]].forEach(([w, n], i) => { for (const [k, v, long] of [[1, 1, 1.5], [2.01, 0.35, 0.8], [4.13, 0.16, 0.3]]) { const o = ctx.createOscillator(), g = ctx.createGain(), t = at + w * (1 + i * 0.012); o.frequency.value = 440 * 2 ** ((n - 69 + (i % 3) * 0.12) / 12) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.05); } });
  setTimeout(() => out.disconnect(), 9000);
}
