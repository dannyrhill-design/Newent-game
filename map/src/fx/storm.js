import * as THREE from 'three';
import { FULL, NEEDED } from '../collection.js';

/** How the sky answers what you collect: a far rumble at the fifth, a great clap at the tenth, and at the last of them all a storm. */
export const answer = (n, all) => (n === all ? 'storm' : n === FULL ? 'clap' : n === NEEDED ? 'rumble' : null);

/** The storm: when each strike comes, in seconds, how bright, and which way it is (turned from where you look). Never two within half a second, so that nobody is made ill by the flashing. */
export const STRIKES = [[0.15, 1, 0.1], [1.35, 0.6, -0.75], [2.5, 0.85, 0.5], [3.7, 0.55, -0.35], [4.9, 1, 0.02], [6.4, 0.45, 0.8]];
export const LONG = 9;
/** How bright the sky is `t` seconds into it, 0 to 1. Each strike leaps up and dies away; there is no flicker in it. */
export const flash = (t) => STRIKES.reduce((k, [at, b]) => Math.max(k, t < at ? 0 : b * Math.min(1, (t - at) / 0.05) * Math.exp(-(t - at) * 5.5)), 0);

/** Thunder and lightning, for the one moment of the game that has any. */
export class Storm {
  constructor(scene, sound) {
    this.sound = sound; this.t = Infinity; this.k = 0; this.struck = 0;
    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.bolt.visible = false; this.bolt.frustumCulled = false; this.bolt.renderOrder = 20; scene.add(this.bolt);
  }

  /** `calm`: the player has asked for no flashing: then it is only heard. */
  begin(kind, calm = false) { if (!kind) return; if (kind !== 'storm') return this.sound.thunder(kind); this.t = 0; this.struck = 0; this.calm = calm; this.sound.thunder('storm', STRIKES); }
  stop() { this.t = Infinity; this.k = 0; this.bolt.visible = false; }

  update(dt, camera, yaw, ground) {
    if (this.t > LONG) { this.k = 0; this.bolt.visible = false; return; }
    this.t += dt; const s = STRIKES[this.struck]; if (s && this.t >= s[0]) { this.struck++; if (!this.calm) this.strike(camera.position, yaw + s[2], ground); }
    this.k = this.calm ? 0 : flash(this.t); this.bolt.visible = this.k > 0.04; this.bolt.material.opacity = Math.min(1, this.k * 1.6); this.bolt.material.color.setRGB(5, 5.6, 8);
  }

  /** One fork, from the cloud to the ground, off beyond the houses. */
  strike(eye, a, ground) {
    const far = 95, dx = -Math.sin(a), dz = -Math.cos(a), at = [eye.x + dx * far, eye.z + dz * far], top = eye.y + 85, low = ground(...at), pos = [];
    const run = (u, y, w, end, spread) => { while (y > end) { const v = u + (Math.random() - 0.5) * spread, z = y - 3 - Math.random() * 5; for (const [p, q] of [[u - w, y], [u + w, y], [v + w, z], [u - w, y], [v + w, z], [v - w, z]]) pos.push(at[0] - dz * p, q, at[1] + dx * p); if (w > 0.14 && Math.random() < 0.2) run(v, z, w * 0.45, Math.max(end, z - 12 - Math.random() * 22), spread * 1.7); u = v; y = z; } };
    run((Math.random() - 0.5) * 20, top, 0.3, low, 6); this.bolt.geometry.dispose(); this.bolt.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  }
}
