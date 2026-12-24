import * as THREE from 'three';
import { packed } from './props.js';
import { lit, ROOM_LAYER } from '../fx/pub.js';
import { MACHINES, SIZE } from '../world/machines.js';

const AWAKE = 9, CLOSE = 7, BEAT = 0.1; // metres within which the picture on the screen moves, and the full model shows; seconds between its frames

/** The arcade machines, standing in the corners of the pubs with their pictures running. */
export class Machines {
  /** `attract(id)` gives the moving picture for a screen; `taverns` are the rooms and `list` where they are. */
  constructor(taverns, list, physics, attract, base, { renderer, scene, camera, light }) {
    Object.assign(this, { dir: `${base}models/arcade/`, physics, attract, renderer, scene, camera, light }); this.all = {};
    for (const d of list) {
      const m = MACHINES[d.id]; if (!m) continue; const s = Math.sin(m.face), c = Math.cos(m.face), o = new THREE.Group(); o.name = `arcade-${d.id}`; o.position.set(d.x + m.x, d.y, d.z + m.z); o.rotation.y = m.face; taverns[d.id].group.add(o);
      const at = (out, up) => ({ x: o.position.x + s * out, y: d.y + up, z: o.position.z + c * out });
      const lamp = { ...at(1, 1.35), colour: [0.45, 0.7, 1], power: 0.55, reach: 3.2 }; taverns[d.id].lamps.push(lamp);
      this.all[d.id] = { id: d.id, o, screen: at(SIZE.d * 0.55, SIZE.screen), stand: at(SIZE.d + 0.55, 0), face: m.face, next: 0, box: { ...at(SIZE.d / 2, 0), dx: c, dz: -s, hx: SIZE.w / 2, hz: SIZE.d / 2, y0: d.y, y1: d.y + SIZE.h, pocket: true, seeThrough: true } };
    }
  }

  async load(m) {
    const picture = this.attract(m.id), glass = Object.assign(new THREE.CanvasTexture(picture.canvas), { colorSpace: THREE.SRGBColorSpace, flipY: false }); picture.draw(0); glass.needsUpdate = true; Object.assign(m, { picture, glass });
    for (const kind of ['far', 'near']) {
      const { scene: body } = await packed(this.dir, `arcade-${m.id}${kind === 'far' ? '-far' : ''}.json`);
      body.traverse((p) => {
        if (!p.isMesh) return; p.castShadow = p.receiveShadow = true; const name = `${p.name} ${p.parent?.name} ${p.material.name}`;
        if (/screen/i.test(name)) { p.material = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(1.5, 1.5, 1.5) }); p.castShadow = false; }
        else if (/marquee/i.test(name)) { p.material = new THREE.MeshBasicMaterial({ map: p.material.emissiveMap || p.material.map, color: new THREE.Color(1.5, 1.4, 1.25) }); p.castShadow = false; } else { for (const k of ['map', 'normalMap', 'roughnessMap']) if (p.material[k]) p.material[k].anisotropy = 4; p.material = lit(p.material); }
      });
      body.traverse((p) => p.layers.set(ROOM_LAYER)); body.visible = false; m.o.add(body); await this.renderer.compileAsync(body, this.camera, this.scene); m[kind] = body;
    }
    this.physics.addBox(m.box); this.light.key.shadow.needsUpdate = true;
  }

  /** `room`: the id of the pub you are in, or null. */
  update(time, room, eye) {
    const m = this.all[room]; if (!m) return; m.asked ??= this.load(m).catch((e) => console.warn(`No arcade machine at ${room}:`, e));
    const d = Math.hypot(eye.x - m.o.position.x, eye.z - m.o.position.z), near = m.near && (d < CLOSE || !m.far); if (m.near) m.near.visible = near; if (m.far) m.far.visible = !near;
    if (m.picture && d < AWAKE && time >= m.next) { m.next = time + BEAT; m.picture.draw(time); m.glass.needsUpdate = true; }
  }
}
