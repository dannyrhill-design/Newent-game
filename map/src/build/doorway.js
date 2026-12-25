import * as THREE from 'three';
import { Beacon } from '../fx/beacon.js';
import { weatherise } from '../fx/materials.js';
import { mirrored } from '../fx/water.js';
import { GATE } from '../world/doorway.js';
import { noise } from '../fx/title.js';
import { packed } from './props.js';

/** The end-game doorway in the street: the door of the lake, made small enough for a street, and the road it breaks on its way up. `way` is world/doorway.js. */
const SIZE = 0.66, STONES = 46, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class DoorwayView {
  constructor(way) {
    this.way = way; this.group = new THREE.Group(); this.group.name = 'doorway'; this.group.visible = false; this.beacon = new Beacon(); this.group.add(this.beacon.group); this.open = 0; this.shine = 0; this.last = 0;
    /** For the town's list of lights: the red behind the leaves. */
    this.fires = [{ x: 0, y: -50, z: 9999, power: 5, base: 5, tint: [1, 0.1, 0.06] }];
  }

  load(base, renderer, scene, camera) {
    return (this.asked ??= (async () => {
      const { scene: all } = await packed(`${base}models/ending/`, 'ending.json'), seen = new Set(); this.door = new THREE.Group(); this.kinds = {}; this.glow = [];
      for (const [k, name] of [['near', 'lake-door'], ['far', 'lake-door-far']]) {
        const o = all.getObjectByName(name); o.position.set(0, 0, 0); const leaves = { l: [], r: [] }; o.traverse((q) => { const e = /^leaf-([lr])(_\d+)?$/.exec(q.name); if (e) leaves[e[1]].push(q); if (!q.isMesh) return; q.castShadow = q.receiveShadow = true; const m = q.material; if (/weed/.test(m.name)) q.visible = false; /* it has never been in the lake */ if (seen.has(m)) return; seen.add(m);
          if (m.name === 'redglow') { m.emissiveIntensity = 2.4; this.red = m; } else if (/^(glow|heart)-/.test(m.name)) { m.emissiveIntensity = 0.7; this.glow.push(m); } else if (m.name === 'redcloth') { m.emissiveIntensity = 0.3; this.cloth = m; } else if (!/glass|lamp/.test(m.name)) weatherise(m, { key: 'doorway', porous: 0.5, snow: 0.5 }); });
        this.kinds[k] = { o, leaves }; this.door.add(o);
      }
      this.door.scale.setScalar(SIZE); this.group.add(this.door);
      const g = new THREE.DodecahedronGeometry(0.16, 0).scale(1.3, 0.6, 1), stones = (this.stones = new THREE.InstancedMesh(g, weatherise(new THREE.MeshStandardMaterial({ color: 0x33353a, roughness: 0.95, flatShading: true }), { key: 'doorway', porous: 0.5, snow: 0.6 }), STONES)); stones.castShadow = stones.receiveShadow = true; stones.frustumCulled = false; this.group.add(stones);
      mirrored(this.group); const was = this.group.visible; this.group.visible = true; await renderer.compileAsync(this.group, camera, scene); this.group.visible = was; this.ready = true;
    })().catch((e) => { console.warn('The door is stuck under the road:', e); setTimeout(() => { this.asked = null; }, 15000); }));
  }

  /** The road round its foot, heaved up and thrown aside. */
  heave(k) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); for (let i = 0; i < STONES; i++) { // more of them at the back and the sides, so that nobody trips going in
      const u = (i / STONES) * 2 - 1, back = i % 3 !== 0, side = back ? u * (GATE.half + 0.1) : Math.sign(u || 1) * (1.15 + 0.95 * Math.abs(u)), out = GATE.deep + 0.5 * noise(i, 3), big = 0.5 + 1.1 * noise(i, 5); p.set(side + 0.2 * noise(i, 6), -0.1 + 0.13 * k * big, (back ? -1 : 1) * out * (0.55 + 0.45 * k)); M.compose(p, q.setFromEuler(e.set(noise(i, 7) * 6 + k, noise(i, 8) * 6, noise(i, 9) * 6)), s.setScalar(big * smooth(0, 0.2, k))); this.stones.setMatrixAt(i, M); }
    this.stones.instanceMatrix.needsUpdate = true;
  }

  /** True if its shadow has to be drawn again. */
  update(dt, t, eye, far, height, calm) {
    const { lift, state, at } = this.way, d = Math.hypot(at.x - eye.x, at.z - eye.z), up = lift > 0 && this.ready, f = this.fires[0]; this.group.visible = !!up && d < far + 30; if (!up) { Object.assign(f, { y: -50, z: 9999 }); this.shine = this.open = this.last = 0; return false; }
    this.group.position.set(at.x, at.y, at.z); this.group.rotation.y = Math.atan2(at.fx, at.fz); this.shine += ((this.way.calling ? 1 : 0) - this.shine) * Math.min(1, dt * 0.8); this.beacon.update(t, this.shine * 0.8, 0, d, height);
    const shake = state === 'rising' && !calm ? 0.01 * Math.sin(t * 41) * (1 - lift) : 0; this.door.position.set(shake, -GATE.tall * (1 - lift) - 0.04, shake); this.heave(smooth(0, 0.5, lift)); const was = this.open; this.open += Math.max(-1, Math.min(1, ((state === 'up' && d < 14 ? 1 : 0) - this.open) * 9)) * Math.min(1, dt * 0.5); this.open = Math.min(1, Math.max(0, this.open));
    const close = d < 40, a = 1.85 * smooth(0, 1, this.open); for (const [k, { o, leaves }] of Object.entries(this.kinds)) { o.visible = (k === 'near') === close; for (const q of leaves.l) q.rotation.y = -a; for (const q of leaves.r) q.rotation.y = a; }
    const breath = 0.85 + 0.15 * Math.sin(t * 0.8); if (this.red) this.red.emissiveIntensity = 1.6 * (1 - 0.75 * this.open) * breath; if (this.cloth) this.cloth.emissiveIntensity = 0.12 + 0.2 * this.open * breath; for (const m of this.glow) m.emissiveIntensity = 0.62 + 0.14 * Math.sin(t * 0.6);
    Object.assign(f, { x: at.x + at.fx * 1.6, y: at.y + 1.8, z: at.z + at.fz * 1.6, base: lift * (1.8 + 3 * this.open) }); const moved = Math.abs(lift - this.last) > 0.03 || (lift !== this.last && lift === 1) || (was !== this.open && Math.abs(this.open - (this.shaded ?? -1)) > 0.12); if (moved) { this.last = lift; this.shaded = this.open; } return moved;
  }
}
