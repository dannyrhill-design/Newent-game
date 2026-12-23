import * as THREE from 'three';
import { ORB } from '../world/orbs.js';

const GLOW = new THREE.Color(0.78, 1, 0.46), HOT = new THREE.Color(1, 1, 0.8);
const TINT = { green: new THREE.Color(0.12, 1, 0.2), orange: new THREE.Color(1, 0.36, 0.05) }; // over the water, and brighter
const STRONG = 3.6;

const halo = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [t, a] of [[0, 1], [0.18, 0.5], [0.45, 0.14], [0.75, 0.03], [1, 0]]) k.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

/** Draws the orbs: a bright bead, a soft halo facing you, and a pool of light on the ground or water below. */
export class OrbLights {
  constructor(orbs, terrain, surface) {
    this.orbs = orbs; this.surface = surface; this.group = new THREE.Group(); const n = orbs.list.length, map = halo();
    const add = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; this.group.add(m); return m; };
    this.bead = add(new THREE.SphereGeometry(ORB, 12, 8), new THREE.MeshBasicMaterial());
    const soft = { map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.halo = add(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial(soft)); this.pool = add(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...soft, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.halo.renderOrder = this.pool.renderOrder = 6; this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0); this.n = new THREE.Vector3(); this.flat = new THREE.Quaternion();
    this.sources = orbs.list.map((o) => ({ x: 0, y: 0, z: 0, colour: TINT[o.colour] || GLOW, power: 0, reach: 13, halo: 0, weight: o.colour ? 1 : 0.5 }));
  }

  update(camera) {
    const { m, c, v, s } = this;
    this.orbs.list.forEach((o, i) => {
      const hue = TINT[o.colour] || GLOW, B = o.colour ? STRONG : 1, k = o.lit ? o.glow : 0, f = o.flare, away = Math.hypot(o.x - camera.position.x, o.z - camera.position.z), easy = o.colour ? Math.min(1, 0.1 + Math.pow(away / 17, 1.25)) : 1, far = o.colour ? 1.5 + Math.min(2.2, away / 28) : 1, size = (o.colour ? 1.35 + Math.min(0.9, away / 60) : 1) * (o.lit ? 0.75 + 0.35 * k : f * 1.7), g = this.orbs.under(o), e = 0.6, h = Math.max(0.1, o.y - g);
      m.compose(v.set(o.x, o.y, o.z), this.flat, s.setScalar(size)); this.bead.setMatrixAt(i, m); this.bead.setColorAt(i, c.copy(hue).lerp(HOT, o.colour ? 0.12 : 0.5).multiplyScalar(B * (1.4 + 5.5 * k + 14 * f)));
      m.compose(v, camera.quaternion, s.setScalar((0.6 + 0.7 * k + f * 1.8) * far)); this.halo.setMatrixAt(i, m); this.halo.setColorAt(i, c.copy(hue).multiplyScalar(easy * B * (0.55 * k + 0.5 * f)));
      if (o.sx !== o.gx || o.sz !== o.gz) { o.sx = o.gx; o.sz = o.gz; this.n.set(this.surface(o.x - e, o.z) - this.surface(o.x + e, o.z), 2 * e, this.surface(o.x, o.z - e) - this.surface(o.x, o.z + e)); if (Math.abs(this.n.x) > 0.7 || Math.abs(this.n.z) > 0.7) this.n.set(0, 1, 0); o.tilt = (o.tilt || new THREE.Quaternion()).setFromUnitVectors(this.up, this.n.normalize()); }
      m.compose(v.set(o.x, g + 0.03, o.z), o.tilt, s.setScalar(0.5 + h * 0.4)); this.pool.setMatrixAt(i, m); this.pool.setColorAt(i, c.copy(hue).multiplyScalar((0.13 * B * B * (k + f)) / (0.5 + h * h * 0.5)));
      Object.assign(this.sources[i], { x: o.x, y: o.y, z: o.z, power: (0.45 + 0.55 * easy) * B * (4.6 * k + 9 * f), halo: easy * easy * B * (0.19 * k + 0.4 * f) });
    });
    for (const o of [this.bead, this.halo, this.pool]) { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }
  }
}
