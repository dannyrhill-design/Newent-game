import * as THREE from 'three';
import { orb } from './clay.js';
import { cel, painted } from './toon.js';
import { HALL } from './hall.js';
import { SPLASH, foods } from './food.js';

/** What becomes of thrown food: a splash on whatever it met, drops flying off, and a comic's burst with a word in it. */
const TAU = Math.PI * 2, WORDS = ['SPLAT!', 'SPLOSH!', 'WALLOP!', 'SPLURT!', 'FLUMP!'], LIFE = 14, UP = new THREE.Vector3(0, 0, 1);
const blob = (n) => painted(256, 256, (c) => { c.translate(128, 128); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU, r = 62 + 24 * Math.sin(a * 5 + n) + 20 * Math.sin(a * 8 + n * 3) * Math.sin(a * 3 + n); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); for (let i = 0; i < 9; i++) { const a = i * 0.7 + n, r = 96 + 16 * Math.sin(i * 5 + n); c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 6 + (i % 3) * 5, 5 + (i % 3) * 3, a, 0, TAU); c.fill(); } c.fillStyle = 'rgba(200,190,210,1)'; c.beginPath(); c.ellipse(10, 22, 34, 20, 0.3, 0, TAU); c.fill(); });
const star = (word, hue) => painted(512, 340, (c) => { c.translate(256, 170); const shape = (k) => { c.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, r = i % 2 ? 0.66 : 0.92 + 0.1 * Math.sin(i * 3); c.lineTo(Math.cos(a) * 248 * r * k, Math.sin(a) * 164 * r * k); } c.closePath(); }; shape(1); c.fillStyle = '#1a0d22'; c.fill(); shape(0.94); c.fillStyle = hue; c.fill(); shape(0.74); c.fillStyle = '#fffbe0'; c.fill(); c.rotate(-0.1); c.font = '900 italic 82px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.lineJoin = 'round'; c.strokeStyle = '#1a0d22'; c.strokeText(word, 0, 4, 330); c.fillStyle = '#ff2f5a'; c.fillText(word, 0, 4, 330); });

export class Mess {
  constructor(low = false) {
    this.group = new THREE.Group(); const maps = [1, 2.6, 4.4].map(blob), plane = new THREE.PlaneGeometry(1, 1); this.marks = Array.from({ length: low ? 16 : 36 }, (_, i) => { const m = new THREE.Mesh(plane, cel({ map: maps[i % 3], shine: 0.6 })); m.visible = false; m.userData.t = 1e9; this.group.add(m); return m; }); this.at = 0;
    this.drops = new THREE.InstancedMesh(orb(0, 0, 0, 0.05, '#fff'), cel({ shine: 1 }), low ? 60 : 160); this.drops.frustumCulled = false; this.bits = Array.from({ length: this.drops.count }, () => ({ t: 9 })); const O = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < this.drops.count; i++) { this.drops.setMatrixAt(i, O); this.drops.setColorAt(i, new THREE.Color('#fff')); } this.group.add(this.drops); this.bit = 0;
    this.stars = WORDS.map((w, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: star(w, ['#ffd21e', '#40d8ff', '#ff8a1e', '#7dff5a', '#ff7ac0'][i]), transparent: true, depthTest: true, depthWrite: false })); s.visible = false; s.userData.t = 9; this.group.add(s); return s; }); this.word = 0;
    // the food itself: on its way, and waiting
    this.shapes = foods(); this.paint = cel({ shine: 0.7, glow: 0.1, side: THREE.DoubleSide }); this.air = []; this.scale = new THREE.Vector3(); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3();
  }
  item(food) { return new THREE.Mesh(this.shapes[food], this.paint); }
  /** `p`: what was thrown, where it is now. `soft`: it met a person. */
  splash(p, soft = false) {
    const colour = SPLASH[p.food], hx = HALL.hx, hz = HALL.hz, n = this.v; if (!soft) { const m = this.marks[this.at++ % this.marks.length]; let fixed = true, s = (0.8 + Math.random() * 0.5) * (p.big ? 2 : 1); if (p.y < 0.06) { n.set(0, 1, 0); m.position.set(p.x, 0.014 + (this.at % 9) * 0.0012, p.z); } else if (Math.abs(p.x) > hx - 0.05) { n.set(-Math.sign(p.x), 0, 0); m.position.set(Math.sign(p.x) * (hx - 0.03 - (this.at % 9) * 0.002), p.y, p.z); } else if (Math.abs(p.z) > hz - 0.05) { n.set(0, 0, -Math.sign(p.z)); m.position.set(p.x, p.y, Math.sign(p.z) * (hz - 0.03 - (this.at % 9) * 0.002)); } else { n.set(-p.vx, 0, -p.vz).normalize(); m.position.set(p.x + n.x * 0.09, p.y, p.z + n.z * 0.09); fixed = false; s = 0.5; } m.quaternion.setFromUnitVectors(UP, n); if (n.y > 0.5) m.rotateZ(Math.random() * TAU); const c = new THREE.Color(colour); m.material.uniforms.uColour.value.set(c.r, c.g, c.b); m.scale.set(s, s, s); Object.assign(m.userData, { t: 0, s, wall: n.y < 0.5, life: fixed ? LIFE : 2.6 }); m.visible = true; }
    const C = new THREE.Color(colour); for (let i = 0; i < (soft ? 20 : 11); i++) { const b = this.bits[this.bit % this.bits.length], a = Math.random() * TAU, v = 1.2 + Math.random() * 3; Object.assign(b, { t: 0, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v - p.vx * 0.05, vy: 1 + Math.random() * 3.5, vz: Math.sin(a) * v - p.vz * 0.05, s: 0.5 + Math.random() * 1.1 }); this.drops.setColorAt(this.bit++ % this.bits.length, C); } this.drops.instanceColor.needsUpdate = true;
  }
  burst(x, y, z) { const s = this.stars[this.word++ % this.stars.length]; s.position.set(x, y, z); s.userData.t = 0; s.userData.tip = (Math.random() - 0.5) * 0.5; }
  update(dt, flying) {
    for (const m of this.marks) { if (!m.visible) continue; const u = m.userData; u.t += dt; const k = Math.min(1, u.t * 9), end = Math.min(1, (u.life - u.t) * 1.4); if (end <= 0) { m.visible = false; continue; } const run = u.wall ? 1 + Math.min(0.55, u.t * 0.06) : 1; m.scale.set(u.s * k * end, u.s * k * end * run, 1); if (u.wall && u.t < 8) m.position.y -= dt * 0.03; }
    this.bits.forEach((b, i) => { if (b.t > 1.6) return; b.t += dt; b.vy -= 11 * dt; b.x += b.vx * dt; b.y = Math.max(0.02, b.y + b.vy * dt); b.z += b.vz * dt; if (b.y < 0.03) b.vx = b.vz = 0; const s = b.t > 1.6 ? 0 : b.s * Math.min(1, (1.6 - b.t) * 3); this.drops.setMatrixAt(i, this.m.compose(this.v.set(b.x, b.y, b.z), this.q.identity(), this.scale.set(s, s * (b.y < 0.03 ? 0.4 : 1), s))); }); this.drops.instanceMatrix.needsUpdate = true;
    for (const s of this.stars) { const u = s.userData; s.visible = u.t < 0.8; if (!s.visible) continue; u.t += dt; const k = Math.min(1, u.t * 10) * (1 + 0.25 * Math.exp(-u.t * 12)) * Math.min(1, (0.8 - u.t) * 6); s.scale.set(Math.max(0.01, 1.9 * k), Math.max(0.01, 1.26 * k), 1); s.material.rotation = u.tip; }
    for (const a of [...this.air]) if (a.p.done || !flying.includes(a.p)) { this.group.remove(a.mesh); this.air.splice(this.air.indexOf(a), 1); } for (const p of flying) { let a = this.air.find((q) => q.p === p); if (!a) { a = { p, mesh: this.item(p.food), spin: 5 + Math.random() * 7 }; a.mesh.scale.setScalar(p.big ? 3.4 : 1.25); this.group.add(a.mesh); this.air.push(a); } a.mesh.position.set(p.x, p.y - 0.1, p.z); a.mesh.rotation.set(p.t * a.spin, p.t * 4, 0); }
  }
  clear() { for (const m of this.marks) m.visible = false; }
  dispose() { this.group.traverse((o) => { if (o.isMesh || o.isSprite) { o.material.uniforms?.tMap?.value?.dispose?.(); o.material.map?.dispose(); o.material.dispose(); } }); }
}
