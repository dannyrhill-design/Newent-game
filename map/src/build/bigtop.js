import * as THREE from 'three';
import { mirrored } from '../fx/water.js';
import { Beacon } from '../fx/beacon.js';
import { copy, fairKit, part } from './fair.js';

const CLOSE = 45, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The big top as it stands at night at the ruined fayre: `way` is world/way.js, which says how far up it is. */
export class BigTopView {
  constructor(way) {
    this.way = way; this.group = new THREE.Group(); this.group.name = 'big-top'; this.group.visible = false; this.beacon = new Beacon(); this.group.add(this.beacon.group); this.tent = new THREE.Group(); this.group.add(this.tent); this.shine = 0; this.apart = 0; this.last = -1;
    const { x, y, z, fx, fz } = way.at; this.group.position.set(x, y, z); this.group.rotation.y = Math.atan2(fx, fz);
    const light = (side, up, fore, tint, base) => ({ at: [x + fz * side + fx * fore, y + up, z - fx * side + fz * fore], x, y: -50, z: 9999, power: base, base, tint });
    /** For the town's list of lights: red from inside the way in, and warm bulbs either side of it. */
    this.fires = [light(0, 1.5, 8.6, [1, 0.1, 0.06], 5), light(-1.7, 2.7, 10.6, [1, 0.66, 0.3], 2.4), light(1.7, 2.7, 10.6, [1, 0.66, 0.3], 2.4)];
  }

  load(base, renderer, scene, camera, weather) {
    return (this.asked ??= (async () => {
      const of = await fairKit(base), own = new Map();
      for (const [k, name] of [['near', 'big-top'], ['far', 'big-top-far']]) {
        const o = copy(of, name); if (!o) continue; // paint of its own, because it stands out in the snow and the rest of the fair does not
        o.traverse((m) => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.material = own.get(m.material) || own.set(m.material, m.material.clone()).get(m.material); weather(m.material); }); this[k] = { o, curtains: [part(o, 'curtain-l'), part(o, 'curtain-r')], flag: part(o, 'flag') }; this.tent.add(o);
      }
      mirrored(this.group); const was = this.group.visible; this.group.visible = true; await renderer.compileAsync(this.group, camera, scene); this.group.visible = was; this.ready = true;
    })().catch((e) => { console.warn('The circus is late:', e); setTimeout(() => { this.asked = null; }, 15000); }));
  }

  /** True if its shadow has to be drawn again. */
  update(dt, t, eye, far, height) {
    const { lift, state, at } = this.way, d = Math.hypot(at.x - eye.x, at.z - eye.z), up = lift > 0; this.shine += ((this.way.calling && up ? 1 : 0) - this.shine) * Math.min(1, dt * 0.8); this.group.visible = up && d < far + 20; this.beacon.update(t, this.shine * 0.8, 0, d, height);
    this.fires.forEach((f, i) => { const on = smooth(0.8, 1, lift); [f.x, f.y, f.z] = on ? f.at : [at.x, -50, 9999]; f.base = [5, 2.4, 2.4][i] * on; }); if (!up) { this.last = 0; return false; }
    // hauled up: the poles first, then the cloth filling, with a shake in it until it stands
    const shake = (1 - smooth(0.9, 1, lift)) * 0.03 * Math.sin(t * 5.3); this.tent.scale.set(0.5 + 0.5 * smooth(0.1, 0.9, lift) + shake, Math.max(0.01, lift), 0.5 + 0.5 * smooth(0.1, 0.9, lift) - shake);
    this.apart += ((state === 'up' && d < at.porch + 7 ? 1 : 0) - this.apart) * Math.min(1, dt * 1.6);
    for (const k of ['near', 'far']) { const q = this[k]; if (!q) continue; q.o.visible = k === (d < CLOSE || !this.far ? 'near' : 'far'); q.curtains.forEach((c, i) => { if (!c) return; c.userData.x ??= c.position.x; c.position.x = c.userData.x + (i ? 1 : -1) * 0.62 * this.apart; }); if (q.flag) q.flag.rotation.y = 0.35 * Math.sin(t * 0.9) + 0.12 * Math.sin(t * 3.1); }
    const moved = Math.abs(lift - this.last) > 0.02 || (lift !== this.last && (lift === 1 || lift === 0)); if (moved) this.last = lift; return moved;
  }
}
