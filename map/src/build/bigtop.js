import * as THREE from 'three';
import { mirrored } from '../fx/water.js';
import { Beacon } from '../fx/beacon.js';
import { canvas, picture } from '../fx/title.js';
import { copy, fairKit, part } from './fair.js';

const CLOSE = 45, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What you see between the curtains before you go in: the red drapes, and the light coming down on the floor in front of them. */
const glimpse = () => picture(canvas(256, 296, (g) => {
  for (let x = 0; x < 256; x++) { const f = 0.5 + 0.5 * Math.sin(x * 0.19 + 1.4 * Math.sin(x * 0.043)), k = (0.22 + 0.78 * f ** 1.6) * (1 - 0.55 * Math.abs(x / 128 - 1) ** 2); g.fillStyle = `rgb(${190 * k + 14}, ${12 * k}, ${14 * k})`; g.fillRect(x, 0, 1, 296); }
  const down = g.createLinearGradient(0, 0, 0, 296); down.addColorStop(0, 'rgba(6, 0, 0, .9)'); down.addColorStop(0.4, 'rgba(6, 0, 0, .15)'); down.addColorStop(0.82, 'rgba(6, 0, 0, .35)'); g.fillStyle = down; g.fillRect(0, 0, 256, 296);
  g.fillStyle = '#140907'; g.fillRect(0, 232, 256, 64); g.fillStyle = '#8d6a55'; for (let r = 0; r < 5; r++) { const y0 = 234 + r * r * 2.6, y1 = y0 + 2 + r * 2.4, w = 13 + r * 6; for (let i = -12; i < 12; i++) { const x = 128 + i * w, up = i % 2 ? 0 : (y1 - y0) * 0.8, un = i % 2 ? (y1 - y0) * 0.8 : 0; g.beginPath(); g.moveTo(x, y0 + up); g.lineTo(x + w, y0 + un); g.lineTo(x + w, y1 + un); g.lineTo(x, y1 + up); g.fill(); } }
  g.globalCompositeOperation = 'lighter'; const beam = g.createLinearGradient(92, 0, 164, 0); beam.addColorStop(0, 'rgba(255, 240, 220, 0)'); beam.addColorStop(0.5, 'rgba(255, 240, 220, .5)'); beam.addColorStop(1, 'rgba(255, 240, 220, 0)'); g.fillStyle = beam; g.beginPath(); g.moveTo(116, 0); g.lineTo(140, 0); g.lineTo(164, 252); g.lineTo(92, 252); g.fill();
  const spot = g.createRadialGradient(128, 252, 0, 128, 252, 60); spot.addColorStop(0, 'rgba(255, 240, 220, .8)'); spot.addColorStop(1, 'rgba(255, 240, 220, 0)'); g.setTransform(1, 0, 0, 0.3, 0, 176); g.fillStyle = spot; g.fillRect(60, 180, 136, 140);
}));

/** The big top as it stands at night at the ruined fayre: `way` is world/way.js, which says how far up it is. */
export class BigTopView {
  constructor(way) {
    this.way = way; this.group = new THREE.Group(); this.group.name = 'big-top'; this.group.visible = false; this.beacon = new Beacon(); this.group.add(this.beacon.group); this.tent = new THREE.Group(); this.group.add(this.tent); this.shine = 0; this.apart = 0; this.last = -1;
    const { x, y, z, fx, fz } = way.at; this.group.position.set(x, y, z); this.group.rotation.y = Math.atan2(fx, fz);
    const light = (side, up, fore, tint, base) => ({ at: [x + fz * side + fx * fore, y + up, z - fx * side + fz * fore], x, y: -50, z: 9999, power: base, base, tint });
    /** For the town's list of lights: red from inside the way in, and warm bulbs either side of it. */
    this.fires = [light(0, 1.5, 8, [1, 0.1, 0.06], 5), light(-1.7, 2.7, 9.8, [1, 0.66, 0.3], 2.4), light(1.7, 2.7, 9.8, [1, 0.66, 0.3], 2.4)];
  }

  load(base, renderer, scene, camera, weather) {
    return (this.asked ??= (async () => {
      const of = await fairKit(base), own = new Map();
      for (const [k, name] of [['near', 'big-top'], ['far', 'big-top-far']]) {
        const o = copy(of, name); if (!o) continue; // paint of its own, because it stands out in the snow and the rest of the fair does not
        o.traverse((m) => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.material = own.get(m.material) || own.set(m.material, m.material.clone()).get(m.material); weather(m.material); if (m.material.name === 'glow') m.visible = false; }); this[k] = { o, curtains: [part(o, 'curtain-l'), part(o, 'curtain-r')], flag: part(o, 'flag') }; this.tent.add(o);
      }
      const [w, h] = [2.5, 2.9], room = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glimpse(), color: new THREE.Color(0.55, 0.55, 0.55) })); room.position.set(0, h / 2, 7.6); this.tent.add(room);
      mirrored(this.group); const was = this.group.visible; this.group.visible = true; await renderer.compileAsync(this.group, camera, scene); this.group.visible = was; this.ready = true;
    })().catch((e) => { console.warn('The circus is late:', e); setTimeout(() => { this.asked = null; }, 15000); }));
  }

  /** True if its shadow has to be drawn again. */
  update(dt, t, eye, far, height) {
    const { lift, state, at } = this.way, d = Math.hypot(at.x - eye.x, at.z - eye.z), up = lift > 0; this.shine += ((this.way.calling && up ? 1 : 0) - this.shine) * Math.min(1, dt * 0.8); this.group.visible = up && d < far + 20; this.beacon.update(t, this.shine * 0.8, 0, d, height);
    this.fires.forEach((f, i) => { const on = smooth(0.8, 1, lift); [f.x, f.y, f.z] = on ? f.at : [at.x, -50, 9999]; f.base = [5, 2.4, 2.4][i] * on; }); if (!up) { this.last = 0; return false; }
    // hauled up: the poles first, then the cloth filling, with a shake in it until it stands
    const shake = (1 - smooth(0.9, 1, lift)) * 0.03 * Math.sin(t * 5.3); this.tent.scale.set(0.5 + 0.5 * smooth(0.1, 0.9, lift) + shake, Math.max(0.01, lift), 0.5 + 0.5 * smooth(0.1, 0.9, lift) - shake);
    this.apart += ((state === 'up' && d < at.porch + 20 ? 1 : 0) - this.apart) * Math.min(1, dt * 1.6);
    for (const k of ['near', 'far']) { const q = this[k]; if (!q) continue; q.o.visible = k === (d < CLOSE || !this.far ? 'near' : 'far'); for (const c of q.curtains) if (c) c.scale.x = 1 - 0.74 * this.apart; /* they hang from their outer edges */ if (q.flag) q.flag.rotation.y = 0.35 * Math.sin(t * 0.9) + 0.12 * Math.sin(t * 3.1); }
    const moved = Math.abs(lift - this.last) > 0.02 || (lift !== this.last && (lift === 1 || lift === 0)); if (moved) this.last = lift; return moved;
  }
}
