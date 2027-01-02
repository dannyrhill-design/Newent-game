import * as THREE from 'three';
import { packed } from '../build/props.js';
import { ROOM_LAYER, lit } from './pub.js';

/** Two people seen at the counter of the Kebab House: you, from behind, which the game never shows otherwise; and the man, who can lift an arm and show you something. */
const find = (body, name) => { let b = null; const re = new RegExp(`^${name.replace('.', '\\.?')}$`, 'i'); body.traverse((o) => { if (o.isBone && re.test(o.name)) b = o; }); return b; };
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Quaternion(), I = new THREE.Quaternion();
/** Turn `bone` so that `next` lies in the direction `to` (in the world) from it, `k` of the way. What the movement itself asks for comes back by itself. */
function aim(bone, next, to, k) {
  const was = bone.userData.aimed; if (was && was.q.angleTo(bone.quaternion) < 1e-4) bone.quaternion.copy(was.from); const from = bone.quaternion.clone(); if (k > 0) { bone.updateWorldMatrix(true, true); bone.getWorldPosition(A); next.getWorldPosition(B).sub(A).normalize(); Q.setFromUnitVectors(B, A.copy(to).normalize()); Q.slerp(I, 1 - k); bone.parent.getWorldQuaternion(P); bone.quaternion.premultiply(P.clone().invert().multiply(Q).multiply(P)); bone.updateWorldMatrix(false, true); } bone.userData.aimed = { from, q: bone.quaternion.clone() };
}
const OUT = new THREE.Vector3(0.9, -0.12, 0.42), FAR = new THREE.Vector3(0.96, 0.1, 0.26), HAND = new THREE.Vector3(0.98, 0.02, 0.16);
/** His left arm goes out towards the wall on your right. `k`: 0 to 1. */
export function shows(body, k, T = 0) {
  if (!body) return; const b = (body.userData.arm ??= ['upperarm01.L', 'lowerarm01.L', 'wrist.L', 'finger3-2.L'].map((n) => find(body, n))); if (b.some((o) => !o)) return; const beckon = 0.1 * Math.sin(T * 2.6) * k; FAR.y = 0.1 + beckon; aim(b[0], b[1], OUT, k); aim(b[1], b[2], FAR, k); aim(b[2], b[3], HAND, k * 0.8);
}

export class BackView {
  constructor(room, at, base, { renderer, camera, scene }) { Object.assign(this, { room, at, base, renderer, camera, scene }); this.body = null; }
  /** Fetched while you are ordering. */
  ready() { return (this.asked ??= packed(`${this.base}models/taken/`, 'you.json').then(async ({ scene: b }) => { b.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.material = lit(m.material); m.receiveShadow = true; } m.layers.set(ROOM_LAYER); }); b.position.set(this.at.x, this.at.y, this.at.z); b.rotation.y = Math.PI; b.visible = false; this.room.add(b); this.pose(b); await this.renderer.compileAsync(b, this.camera, this.scene); this.body = b; }).catch((e) => { this.asked = null; console.warn('Nobody seen from behind:', e); })); }
  pose(b) { b.updateWorldMatrix(true, true); this.bones = Object.fromEntries(['spine03', 'head', 'neck01'].map((n) => [n, find(b, n)])); for (const [s, e] of [['L', -1], ['R', 1]]) { const f = (n) => find(b, `${n}.${s}`); aim(f('upperarm01'), f('lowerarm01'), new THREE.Vector3(e * 0.2, -1, -0.02), 1); aim(f('lowerarm01'), f('wrist'), new THREE.Vector3(e * 0.06, -1, -0.16), 1); aim(f('wrist'), f('finger3-2'), new THREE.Vector3(-e * 0.02, -1, -0.12), 1); } this.rest = Object.fromEntries(Object.entries(this.bones).map(([n, o]) => [n, o.quaternion.clone()])); }
  /** `turn`: how far your head has gone round to the right, 0 to 1. Hidden once the camera is nearly in it. */
  update(T, on, turn) { const b = this.body; if (!b) return; const c = this.camera.position; b.visible = on && Math.hypot(c.x - this.at.x, c.z - this.at.z) > 1.15; if (!b.visible) return; const bend = (n, x, y) => this.bones[n].quaternion.copy(this.rest[n]).multiply(Q.setFromEuler(new THREE.Euler(x, y, 0))); bend('spine03', 0.012 * Math.sin(T * 1.5), 0.02 * Math.sin(T * 0.6) - 0.22 * turn); bend('neck01', 0.01 * Math.sin(T * 1.1), -0.3 * turn); bend('head', 0.04 + 0.01 * Math.sin(T * 0.9), -0.6 * turn); }
}
