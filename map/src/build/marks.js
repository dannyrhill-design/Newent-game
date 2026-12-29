import * as THREE from 'three';
import { ROOM_LAYER } from '../fx/pub.js';
import { KINDS } from '../world/clues.js';

/** The glowing question marks over the heads of people who have something to tell you. */
const sheet = () => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'); g.font = 'bold 128px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#fff'; g.fillStyle = 'rgba(255,255,255,.55)'; for (const b of [34, 18]) { g.shadowBlur = b; g.fillText('?', 64, 84); } g.shadowBlur = 6; g.fillStyle = '#fff'; g.fillText('?', 64, 84); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export class Marks {
  constructor(scene) { this.scene = scene; this.made = []; }
  /** `list`: [{ kind, at: {x, y, z} }], where each head is now. */
  update(list, T, dt) {
    if (list.length) this.map ??= sheet();
    while (this.made.length < list.length) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.layers.set(ROOM_LAYER); s.renderOrder = 6; s.userData.k = 0; this.scene.add(s); this.made.push(s); }
    this.made.forEach((s, i) => {
      const o = list[i]; s.visible = !!o; if (!o) { s.userData.k = 0; return; } const k = (s.userData.k = Math.min(1, s.userData.k + dt * 1.5)), glow = (1.9 + 0.5 * Math.sin(T * 2.4 + i * 2)) * k;
      s.material.color.setHex(KINDS[o.kind].colour).multiplyScalar(glow); s.position.set(o.at.x, o.at.y + 0.42 + 0.025 * Math.sin(T * 1.7 + i), o.at.z); s.scale.set(0.24 * k, 0.3 * k, 1);
    });
  }
}
