import * as THREE from 'three';
import { packed } from './props.js';
import { lit, ROOM_LAYER } from '../fx/pub.js';
import { FRUITS, FRUIT_SIZE, MACHINES, SIZE as ARCADE } from '../world/machines.js';

const AWAKE = 9, CLOSE = 7, BEAT = 0.1; // metres within which the picture on the screen moves, and the full model shows; seconds between its frames

/** The arcade machines and the fruit machines beside them, standing in the pubs with their pictures running. */
export class Machines {
  /** `attract(id, fruit)` gives the moving picture for a screen; `taverns` are the rooms and `list` where they are. */
  constructor(taverns, list, physics, attract, base, { renderer, scene, camera, light }) {
    Object.assign(this, { dir: `${base}models/arcade/`, physics, attract, renderer, scene, camera, light }); this.all = {}; this.fruits = {};
    for (const d of list) for (const [kind, spots, SIZE, all] of [['arcade', MACHINES, ARCADE, this.all], ['fruit', FRUITS, FRUIT_SIZE, this.fruits]]) {
      const m = spots[d.id]; if (!m) continue; const s = Math.sin(m.face), c = Math.cos(m.face), o = new THREE.Group(); o.name = `${kind}-${d.id}`; o.position.set(d.x + m.x, d.y, d.z + m.z); o.rotation.y = m.face; taverns[d.id].group.add(o);
      const at = (out, up) => ({ x: o.position.x + s * out, y: d.y + up, z: o.position.z + c * out });
      if (kind === 'arcade') taverns[d.id].lamps.push({ ...at(1, 1.35), colour: [0.45, 0.7, 1], power: 0.55, reach: 3.2 }); // one lamp does for the pair: a room can only have so many
      all[d.id] = { id: d.id, kind, glow: m.glow, o, screen: at(SIZE.d * 0.55, SIZE.screen), stand: at(SIZE.d + 0.55, 0), face: m.face, next: 0, box: { ...at(SIZE.d / 2, 0), dx: c, dz: -s, hx: SIZE.w / 2, hz: SIZE.d / 2, y0: d.y, y1: d.y + SIZE.h, pocket: true, seeThrough: true } };
    }
  }

  async load(m) {
    const picture = this.attract(m.id, m.kind === 'fruit'), glass = Object.assign(new THREE.CanvasTexture(picture.canvas), { colorSpace: THREE.SRGBColorSpace, flipY: false }); picture.draw(0); glass.needsUpdate = true; Object.assign(m, { picture, glass });
    const { scene: body } = await packed(this.dir, `${m.kind}-${m.id}.json`);
    body.traverse((p) => {
      if (/^(arcade|fruit)(-far)?$/.test(p.name)) m[/far/.test(p.name) ? 'far' : 'near'] = p; if (!p.isMesh) return; p.castShadow = p.receiveShadow = true; const name = `${p.name} ${p.parent?.name}`, own = p.material;
      if (/screen/.test(name)) { p.material = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color().setScalar(0.95 * m.glow) }); p.castShadow = false; }
      else if (/marquee|glow|trim/.test(name)) { p.material = new THREE.MeshBasicMaterial({ map: own.emissiveMap || own.map, color: own.emissive.getHex() ? own.emissive.clone().multiplyScalar(1.4 * m.glow) : own.color.clone().multiplyScalar(m.glow) }); p.castShadow = false; }
      else { for (const k of ['map', 'normalMap', 'roughnessMap']) if (own[k]) own[k].anisotropy = 4; p.material = lit(own); }
    });
    body.traverse((p) => p.layers.set(ROOM_LAYER)); await this.renderer.compileAsync(body, this.camera, this.scene); m.near.visible = false; m.o.add(body);
    this.physics.addBox(m.box); this.light.key.shadow.needsUpdate = true;
  }

  /** `room`: the id of the pub you are in, or null. */
  update(time, room, eye) {
    for (const m of [this.all[room], this.fruits[room]]) if (m) this.show(m, time, room, eye);
  }

  show(m, time, room, eye) {
    m.asked ??= this.load(m).catch((e) => console.warn(`No ${m.kind} machine at ${room}:`, e));
    const d = Math.hypot(eye.x - m.o.position.x, eye.z - m.o.position.z), near = m.near && (d < CLOSE || !m.far); if (m.near) m.near.visible = near; if (m.far) m.far.visible = !near;
    if (m.picture && d < AWAKE && time >= m.next) { m.next = time + BEAT; m.picture.draw(time); m.glass.needsUpdate = true; }
  }
}
