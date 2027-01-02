import * as THREE from 'three';
import { packed, scrap } from './props.js';
import { weatherise } from '../fx/materials.js';
import { mirrored } from '../fx/water.js';

const SEEN = 85, SOON = 42, CLOSE = 24, LEFT = 30; // metres: when the plain copy is fetched, when the full one is, and when it is shown; LEFT is how much further off it is thrown away again

/**
 * The hidden finds round the town (see FINDS in world/lakeside.js). Each is an object of
 * its own, named after its id, and nothing is fetched until somebody comes near it.
 */
export class Finds {
  constructor(list, base, { renderer, scene, camera, anisotropy = 4 }) {
    Object.assign(this, { dir: `${base}models/finds/`, renderer, scene, camera, anisotropy });
    this.list = list.filter((f) => f.model).map((f) => {
      const o = new THREE.Group(); o.name = f.id; o.userData.find = f; o.position.set(f.x, f.y - 0.04, f.z); o.rotation.y = Math.atan2(f.dx, f.dz); scene.add(o); return { f, o, far: null, near: null, asked: {} };
    });
  }

  async fetch(e, kind) {
    if (e.asked[kind]) return; const mine = (e.asked[kind] = {});
    try {
      const { scene: body } = await packed(this.dir, `${e.f.model}${kind === 'far' ? '-far' : ''}.json`);
      body.traverse((q) => { if (!q.isMesh) return; q.castShadow = q.receiveShadow = true; const m = q.material; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = this.anisotropy; if (m.map && /leaves/.test(m.name)) { m.alphaTest = 0.4; m.transparent = false; m.side = THREE.DoubleSide; } if (m.name !== 'water') weatherise(m, { key: `find-${/leaves/.test(m.name) ? 'leaf' : 'stone'}`, porous: 0.55, snow: 0.7 }); });
      mirrored(body); await this.renderer.compileAsync(body, this.camera, this.scene); if (e.asked[kind] !== mine) { scrap(body); return; } e[kind] = body; body.visible = false; e.o.add(body);
    } catch (err) { console.warn(`${e.f.name} could not be fetched:`, err); }
  }

  drop(e, kind) { if (!e.asked[kind]) return; e.asked[kind] = null; if (e[kind]) { e[kind].removeFromParent(); scrap(e[kind]); e[kind] = null; } }

  /** Is it there to be seen yet? */
  has(id) { const e = this.list.find((q) => q.f.id === id); return !!(e && (e.far || e.near)); }

  update(eye) {
    for (const e of this.list) {
      const d = Math.hypot(e.f.x - eye.x, e.f.z - eye.z); if (d < SEEN) this.fetch(e, 'far'); if (d < SOON) this.fetch(e, 'near'); if (d > SEEN + LEFT) this.drop(e, 'far'); if (d > SOON + LEFT) this.drop(e, 'near');
      const close = e.near && (d < CLOSE || !e.far); if (e.near) e.near.visible = close && d < SEEN + 10; if (e.far) e.far.visible = !close && d < SEEN + 10;
    }
  }

  /** For tests: fetch everything near a point and wait for it. */
  async ready(eye) { await Promise.all(this.list.filter((e) => Math.hypot(e.f.x - eye.x, e.f.z - eye.z) < SOON).flatMap((e) => [this.fetch(e, 'far'), this.fetch(e, 'near')])); this.update(eye); }
}
