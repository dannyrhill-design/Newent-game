import * as THREE from 'three';
import { packed, scrap } from './props.js';
import { ROOM_LAYER, lit } from '../fx/pub.js';
import { SPOTS } from '../world/regulars.js';

const CLOSE = 7.5, SOON = 11, AWAY = 45, GLANCE = 3.4, ASLEEP = /^(settle)$/; // metres: when the full figure is shown, when it is fetched, and when they look up at you; AWAY is seconds until a pub you have left is emptied
const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), wrap = (a) => a - 6.28318 * Math.round(a / 6.28318);

const cast = (body, mix) => { mix.stopAllAction(); mix.uncacheRoot(body); body.removeFromParent(); scrap(body); };

/**
 * The people in the pubs, one model each and no two alike. Each sits or stands at a place in
 * world/regulars.js and goes about its evening: one movement, repeated, begun at its own moment.
 * Nobody is fetched until you go into their pub.
 */
export class Patrons {
  /** `cast`: { roadhouse: [spot ids], ... }; `taverns`: the rooms, `doors.list`: where they are. */
  constructor(cast, taverns, list, base, { renderer, scene, camera, physics, light }) {
    Object.assign(this, { dir: `${base}models/people/`, renderer, scene, camera, light }); this.rooms = {}; this.full = new Set(); this.gone = {};
    for (const d of list) this.rooms[d.id] = (cast[d.id] || []).map((id, n) => {
      const s = SPOTS[d.id].find((o) => o.id === id), o = new THREE.Group(); o.name = `${d.id}-${id}`; o.position.set(d.x + s.x, d.y + s.y, d.z + s.z); o.rotation.y = s.face; taverns[d.id].group.add(o);
      if (s.kind === 'stand' || s.kind === 'stage') physics.addBox({ x: o.position.x, z: o.position.z, hx: 0.24, hz: 0.24, y0: o.position.y, y1: o.position.y + 1.7, pocket: true, seeThrough: true });
      return { id, s, o, n, asked: {}, look: 0, face: s.face, sleeps: ASLEEP.test(id) };
    });
  }

  async fetch(room, e, kind) {
    if (e.asked[kind]) return e.asked[kind]; const { asked } = e;
    return (e.asked[kind] = (async () => {
      try {
        const { scene: body, animations } = await packed(this.dir, `${room}-${e.id}${kind === 'far' ? '-far' : ''}.json`);
        body.traverse((m) => { if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = kind === 'far'; m.receiveShadow = true; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m.material[k]) m.material[k].anisotropy = 4; m.material = lit(m.material); });
        body.traverse((m) => m.layers.set(ROOM_LAYER));
        const mix = new THREE.AnimationMixer(body), loop = animations.find((a) => a.name === 'loop'), act = mix.clipAction(loop); act.play(); act.time = (loop.duration * ((e.n * 0.381966 + 0.17) % 1));
        let head = null; body.traverse((b) => { if (b.isBone && /^head$/i.test(b.name)) head = b; }); body.visible = false; e.o.add(body); await this.renderer.compileAsync(body, this.camera, this.scene); if (e.asked !== asked) { cast(body, mix); return; } e[kind] = { body, mix, act, head };
      } catch (err) { console.warn(`Nobody at ${room} ${e.id}:`, err); }
    })());
  }

  /** Everybody in one room: the light copies, so that nobody is missing for long. The full ones follow as you come near (`approach`). */
  async fill(room) {
    const all = this.rooms[room] || []; await Promise.all(all.map((e) => this.fetch(room, e, 'far'))); this.show(room, this.eye || { x: 0, y: 0, z: 0 }); this.light.key.shadow.needsUpdate = true;
  }

  /** The full copy of whoever is nearest and about to be seen close to, one at a time. */
  approach(room) {
    if (this.coming) return; let next = null; for (const e of this.rooms[room]) if (!e.asked.near && e.asked.far && e.d < SOON && (!next || e.d < next.d)) next = e; if (!next) return;
    this.coming = true; this.fetch(room, next, 'near').finally(() => { this.coming = false; });
  }

  /** You have been gone a while: everybody goes home, and is fetched again (mostly from the browser's own store) when you come back. */
  empty(room) { for (const e of this.rooms[room]) { for (const k of ['near', 'far']) if (e[k]) { cast(e[k].body, e[k].mix); e[k] = null; } e.on = null; e.look = 0; e.asked = {}; } }

  /** Where somebody's head is now, or null while they are not here. */
  head(room, id) { const e = this.rooms[room]?.find((o) => o.id === id), h = e?.on?.head; if (!h) return null; h.getWorldPosition(v); return { x: v.x, y: v.y + 0.1, z: v.z }; }

  /** Somebody's lips move while `k` (0 to 1) is more than nothing. */
  mouth(e, k) { e.on.body.traverse((m) => { const i = m.morphTargetDictionary?.open; if (i !== undefined) m.morphTargetInfluences[i] = k; }); }

  show(room, eye) { for (const e of this.rooms[room] || []) { e.d = Math.hypot(eye.x - e.o.position.x, eye.z - e.o.position.z); const close = e.near && (e.d < CLOSE + (e.on === e.near ? 1 : 0) || !e.far), on = close ? e.near : e.far; if (on && e.on && on !== e.on) on.act.time = e.on.act.time % on.act.getClip().duration; for (const k of [e.near, e.far]) if (k) k.body.visible = k === on; e.on = on; } }

  /** `room`: the id of the pub you are in, or null. */
  update(dt, room, eye) {
    this.eye = eye; for (const id of this.full) if (id === room) this.gone[id] = 0; else if ((this.gone[id] += dt) > AWAY) { this.full.delete(id); this.empty(id); }
    if (!room || !this.rooms[room]) return; if (!this.full.has(room)) { this.full.add(room); this.gone[room] = 0; this.fill(room); }
    this.show(room, eye); this.approach(room);
    for (const e of this.rooms[room]) {
      if (!e.on) continue; e.on.mix.update(dt); if (this.speaks?.id === e.id) this.mouth(e, this.speaks.k); if (!e.on.head || e.sleeps) continue;
      const off = wrap(Math.atan2(eye.x - e.o.position.x, eye.z - e.o.position.z) - e.face), want = e.d < GLANCE && Math.abs(off) < 1.5 ? Math.max(-0.75, Math.min(0.75, off * 0.8)) : 0; e.look += (want - e.look) * Math.min(1, dt * 2.6); if (Math.abs(e.look) < 0.004) continue;
      const h = e.on.head; h.parent.updateWorldMatrix(true, false); h.parent.matrixWorld.decompose(v, p, new THREE.Vector3()); h.quaternion.premultiply(q.setFromAxisAngle(up, e.look).multiply(p).premultiply(p.clone().invert())); h.updateMatrixWorld(true);
    }
  }
}
