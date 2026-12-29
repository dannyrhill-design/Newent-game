import * as THREE from 'three';
import { packed } from './props.js';
import { lit, ROOM_LAYER } from '../fx/pub.js';

/** Where the eye and the boots are hidden, in their shops' own metres: { shop, at, turn, look: where to aim }. */
export const HIDDEN = {
  eye: { shop: 'eyes', at: [0, 0.96, -7.6], turn: 0, aim: 0.05 },
  boots: { shop: 'boots', at: [3.35, 0, -7.7], turn: -0.7, aim: 0.18 },
};
/** The hat on the scarecrow's head: above and behind the head's joint, and which of them wears it. */
export const WEARER = { look: 3, joint: 'head-4', up: 0.222, back: -0.016 };
const UPWARDS = new THREE.Matrix4().makeTranslation(0, 0.062, 0).multiply(new THREE.Matrix4().makeRotationX(-0.55)).multiply(new THREE.Matrix4().makeTranslation(0, -0.062, 0)); // the eye looks up at you from its shelf
const GLOW = new THREE.Color(0.1, 1, 0.42), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();

/** Draws the three things that can be worn, for as long as they are still where they were hidden. */
export class WearView {
  /** `wearer`: the scarecrow with the hat, or null; `fire`: one of the town's lights, for the hat's glow to fall on what is round it. */
  constructor({ wear, shops, wearer, fire, scene, base, weather }) {
    Object.assign(this, { wear, shops, scarecrow: wearer, fire, scene, weather, dir: `${base}models/wear/`, made: {} });
  }

  /** The hat, as a thing to look at. */
  get hatAt() { const { x, y, z } = this.scarecrow; const h = this.made.hat; return h?.visible ? { x: h.position.x, y: h.position.y, z: h.position.z } : { x, y: y + 1.7, z }; }

  fetch(name, use) { return (this.made[`${name}-asked`] ??= packed(this.dir, `${name}.json`).then(({ scene: body }) => { this.made[name] = body; use(body); }).catch((e) => console.warn(`No ${name}:`, e))); }

  /** `inside`: the shop you are in, if any; `eye`: where you are. */
  update(t, inside, eye, calm) {
    for (const [name, { shop, at, turn }] of Object.entries(HIDDEN)) {
      if (inside === shop) this.fetch(name, (body) => { body.traverse((o) => { o.layers.set(ROOM_LAYER); if (o.isMesh) { o.material = lit(o.material); o.castShadow = o.receiveShadow = true; } if (o.name === 'eye_1') o.applyMatrix4(UPWARDS); }); body.position.set(...at); body.rotation.y = turn; this.shops.all[shop].group.add(body); if (this.shops.light.key?.shadow) this.shops.light.key.shadow.needsUpdate = true; });
      const body = this.made[name]; if (body) body.visible = !this.wear[name];
    }
    if (!this.scarecrow) return; const { x, y, z } = this.scarecrow, d = Math.hypot(x - eye.x, z - eye.z), on = d < 90 && !this.wear.hat; if (on) this.fetch('hat', (body) => { this.felt = []; body.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; this.weather(o.material); o.material.emissive = GLOW.clone(); o.material.emissiveIntensity = 0; this.felt.push(o.material); }); this.scene.add(body); });
    const hat = this.made.hat, bone = on && (this.bone ??= this.scarecrow.body?.getObjectByName(WEARER.joint)); if (hat) { hat.visible = !!bone; if (bone) { bone.updateWorldMatrix(true, false); bone.matrixWorld.decompose(v, q, s); hat.quaternion.copy(q); hat.position.set(0, WEARER.up, WEARER.back).applyQuaternion(q).add(v); } }
    const k = on && this.wear.eye ? (calm ? 0.8 : 0.8 + 0.2 * Math.sin(t * 2.1)) : 0; for (const m of this.felt || []) m.emissiveIntensity = 0.1 * k;
    Object.assign(this.fire, { off: !k, x, y: y + 2.1, z });
  }
}
