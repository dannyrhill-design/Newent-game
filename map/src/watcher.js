import * as THREE from 'three';
import { weatherise } from './fx/materials.js';

function figure() {
  const g = new THREE.Group(), mat = weatherise(new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 1 }), { key: 'cloak', snow: 0 });
  const cloak = new THREE.LatheGeometry([[0.36, 0], [0.33, 0.3], [0.25, 0.9], [0.24, 1.25], [0.27, 1.42], [0.17, 1.54], [0.09, 1.6]].map(([x, y]) => new THREE.Vector2(x, y)), 22);
  const p = cloak.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.sin(a * 9) * (1 - p.getY(i) / 1.7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.74); } cloak.computeVertexNormals();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), mat); head.scale.set(0.86, 1.22, 1); head.position.set(0, 1.71, 0.03); head.rotation.z = 0.17;
  g.add(new THREE.Mesh(cloak, mat), head); g.visible = false; g.traverse((o) => { o.castShadow = false; }); return g;
}

/**
 * Things that are only there when you aren't quite looking: a figure at the hall
 * window for a few seconds when the moon comes out, and one in the mist that shifts position
 * whenever it is out of view and goes if you get close.
 */
export class Watcher {
  constructor(scene, physics, windowSpot) {
    this.physics = physics; this.window = figure(); this.window.position.copy(windowSpot); this.roamer = figure(); scene.add(this.window, this.roamer);
    this.wait = 28; this.seen = 0; this.frustum = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.shown = 0; this.rest = 40; this.onVanish = null;
  }

  inView(camera, p) { this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); return this.frustum.intersectsSphere(new THREE.Sphere(p.clone().setY(p.y + 1), 1.3)); }

  update(dt, camera, moon) {
    const r = this.roamer, eye = camera.position, w = this.window.position, off = Math.hypot(eye.x - w.x, eye.z - w.z);
    if (this.shown > 0) { this.shown -= dt; if (this.shown <= 0 || off < 6) { this.shown = 0; this.rest = 45 + Math.random() * 90; } }
    else if ((this.rest -= dt) <= 0 && moon > 0.6 && off > 6 && off < 70 && eye.y < w.y) this.shown = 2.5 + Math.random() * 4;
    this.window.visible = this.shown > 0;
    if (r.visible) {
      const d = Math.hypot(eye.x - r.position.x, eye.z - r.position.z), look = this.inView(camera, r.position); if (look) this.seen += dt;
      if (d < 9) { r.visible = false; this.wait = 30 + Math.random() * 40; this.onVanish?.(); } else if (!look && this.seen > 0.8) { r.visible = false; this.wait = 6 + Math.random() * 18; }
      r.rotation.y = Math.atan2(eye.x - r.position.x, eye.z - r.position.z);
    } else if ((this.wait -= dt) < 0) {
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * 6.283, d = 15 + Math.random() * 13, p = new THREE.Vector3(eye.x + Math.cos(a) * d, 0, eye.z + Math.sin(a) * d); p.y = this.physics.ground(p.x, p.z);
        if (this.physics.terrain.beyond(p.x, p.z) > -4 || this.physics.blocked(p.x, p.z) || this.inView(camera, p)) continue; const q = p.clone(); this.physics.resolve(q, 0.5); if (q.distanceTo(p) > 0.01 || !this.physics.lineOfSight({ x: eye.x, y: eye.y, z: eye.z }, { x: p.x, y: p.y + 1.6, z: p.z })) continue;
        r.position.copy(p); r.visible = true; this.seen = 0; break;
      }
      if (!r.visible) this.wait = 1.5;
    }
  }
}
