import * as THREE from 'three';
import { packed } from './props.js';
import { mirrored } from '../fx/water.js';
import { weatherise } from '../fx/materials.js';
import { DOOR, FERRY, RISE } from '../world/ending.js';
import { Beacon } from '../fx/beacon.js';

/**
 * What the ending looks like out on the lake: the door, the bell, the ferry and the Beast's pole (models/ending, made by
 * ending/src/ending.py), the water they throw about, and their lights. `ending` is world/ending.js.
 */
const FAR = { door: 46, bell: 16 }, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The pole while he pushes, as [part of the movement, upper hand ahead of him, and up, lean in degrees]. The same table as in beast/src/punt.py, which moves his hands to fit it. */
const PUSH = [[0, 0.56, 1.80, -7], [0.14, 0.50, 1.66, 2], [0.42, 0.13, 1.27, 27], [0.52, 0.20, 1.36, 24], [0.72, 0.47, 1.86, 6], [0.88, 0.58, 1.88, -7], [1, 0.56, 1.80, -7]], REST = [0.40, 1.62, 2], SIDE = -0.4;
const IN = 0.08, FREE = 0.56, BED = 1.72; // when the foot meets the bed of the lake and leaves it again; metres from the water down to where he sets it

/** Where the pole is, a part `f` of the way through a push: [ahead, up, lean in radians, metres from his upper hand to its foot]. */
export function poleAt(f) {
  f = ((f % 1) + 1) % 1; let i = 1; while (PUSH[i][0] < f) i++; const a = PUSH[i - 1], b = PUSH[i], k = (f - a[0]) / (b[0] - a[0]), [z, y, lean] = [1, 2, 3].map((o) => a[o] + (b[o] - a[o]) * k), r = (lean * Math.PI) / 180;
  const down = (y + FERRY.deck + BED) / Math.cos(r), lift = smooth(FREE - 0.06, 0.76, f) * (1 - smooth(0.9, 1 + IN, f)) + (f < IN ? 1 - smooth(-0.1, IN, f) : 0); return [z, y, r, Math.min(4.5, down) - 1.15 * lift];
}

export class EndingView {
  constructor(ending, water, drops, sounds) {
    Object.assign(this, { ending, water, drops, sounds }); this.group = new THREE.Group(); this.group.name = 'ending'; this.group.visible = false; this.beacon = new Beacon(); this.group.add(this.beacon.group); this.shine = 0; this.sail = 0; this.sinceRing = 0; this.sinceShade = 0; this.push = 0; const light = (tint, power) => ({ x: 0, y: -50, z: 9999, power, base: power, tint });
    /** For the town's list of lights: the red behind the door, the lamp at the bow, and a little gold by the bell; and enough of the lamp's light on his face. */
    this.fires = { door: light([1, 0.09, 0.06], 7), lamp: { ...light([1, 0.66, 0.32], 1.7), mist: 0.35 }, bell: { ...light([1, 0.74, 0.36], 1.5), mist: 0.4 }, him: { ...light([1, 0.7, 0.4], 0.9), mist: 0 } };
  }

  async load(base, renderer, scene, camera) {
    const { scene: all } = await packed(`${base}models/ending/`, 'ending.json'), get = (n) => { const o = all.getObjectByName(n); o.position.set(0, 0, 0); return o; }, { at } = this.ending, seen = new Set(); this.gold = [];
    all.traverse((o) => { if (!o.isMesh) return; const m = o.material; o.castShadow = !/glass|lamp|glow|heart/.test(m.name); o.receiveShadow = true; if (seen.has(m)) return; seen.add(m); if (m.map) m.map.anisotropy = 4;
      if (m.name === 'redglow') { m.emissiveIntensity = 2.6; this.red = m; } else if (/^glow-/.test(m.name)) { m.emissiveIntensity = 0.75; this.gold.push(m); } else if (/^heart-/.test(m.name)) m.emissiveIntensity = 0.5; else if (m.name === 'lamp') m.emissiveIntensity = 1.8; else if (m.name === 'redcloth') { m.emissiveIntensity = 0.35; this.cloth = m; } else if (m.name !== 'glass') weatherise(m, { key: `ending-${/weed/.test(m.name) ? 'weed' : 'wood'}`, porous: 0.5, snow: m.name === 'blackstone' ? 0.35 : 0.2 }); });
    const pair = (n) => { const near = get(n), far = get(`${n}-far`), o = new THREE.Group(); o.add(near, far); this.group.add(o); return { o, near, far, part: (p) => [near, far].map((k) => k.getObjectByName(p)).filter(Boolean) }; };
    this.door = pair('lake-door'); this.bell = pair('ferry-bell'); this.ferry = pair('ferry'); this.ferry.far.removeFromParent(); this.pole = get('ferry-pole'); this.group.add(this.pole); // three.js gives twins in one file a number, so the parts are looked for inside each
    this.left = this.named(this.door, 'leaf-l'); this.right = this.named(this.door, 'leaf-r'); this.swing = this.named(this.bell, 'bell'); this.tongue = this.named(this.bell, 'clapper'); this.lantern = this.named(this.ferry, 'lantern')[0];
    this.door.o.position.set(at.door.x, 0, at.door.z); this.door.o.rotation.y = at.door.yaw; this.door.o.scale.setScalar(DOOR.size); this.bell.o.position.set(at.bell.x, at.bell.y, at.bell.z); this.bell.o.rotation.y = at.bell.yaw;
    mirrored(this.group); this.beacon.group.position.set(at.bell.x + Math.sin(at.bell.yaw) * 0.55, at.bell.y, at.bell.z + Math.cos(at.bell.yaw) * 0.55); this.group.visible = true; await renderer.compileAsync(this.group, camera, scene); this.ready = true;
  }
  named(pair, name) { const out = []; pair.o.traverse((o) => { if (new RegExp(`^${name}(_\\d+)?$`).test(o.name) && !o.name.includes('ferry')) out.push(o); }); return out.filter((o) => !out.includes(o.parent)); }

  /** `him`: the Beast's view (fx/beast.js), whose hands the pole follows. Returns true when the moon's shadows should be drawn again. */
  update(dt, eye, him, calm, height = 720) {
    if (!this.ready) return false; const e = this.ending, { door, bell } = e.at, T = e.time, y = e.lake.y, fires = this.fires, hide = (f) => Object.assign(f, { y: -50, z: 9999 }); let shade = false;
    const away = Math.hypot(eye.x - door.x, eye.z - door.z), up = e.lift > 0; this.group.visible = up || !!e.boat;
    this.door.o.visible = up; if (up) {
      const shake = e.state === 'rising' && !calm ? 0.012 * Math.sin(T * 41) * (1 - e.lift) : 0; this.door.o.position.set(door.x + shake, y - (1 - e.lift) * DOOR.tall, door.z + shake); const close = away < FAR.door; this.door.near.visible = close; this.door.far.visible = !close;
      const a = 1.85 * smooth(0, 1, e.open); this.left.forEach((o) => { o.rotation.y = -a; }); this.right.forEach((o) => { o.rotation.y = a; }); const breath = 0.85 + 0.15 * Math.sin(T * 0.8); this.red.emissiveIntensity = 1.6 * (1 - 0.75 * e.open) * breath; this.cloth.emissiveIntensity = 0.12 + 0.2 * e.open * breath; for (const m of this.gold) m.emissiveIntensity = 0.62 + 0.14 * Math.sin(T * 0.6);
      Object.assign(fires.door, { x: door.x + Math.sin(door.yaw) * 2.2, y: y + 2.2, z: door.z + Math.cos(door.yaw) * 2.2 }); fires.door.base = e.lift * (2.6 + 3.6 * e.open);
      if (e.state === 'rising') this.pour(dt, door, y);
    } else hide(fires.door);
    if (this.wasUp !== e.up || this.wasOpen !== e.ajar) { this.wasUp = e.up; this.wasOpen = e.ajar; shade = true; } if (e.state === 'rising' && (this.sinceShade += dt) > 0.7) { this.sinceShade = 0; shade = true; }
    this.bell.o.visible = e.show > 0; if (e.show > 0) {
      const near = Math.hypot(eye.x - bell.x, eye.z - bell.z) < FAR.bell; this.bell.near.visible = near; this.bell.far.visible = !near; this.bell.o.position.y = bell.y - 2.75 * (1 - e.show); const own = e.rung < e.tolled + 0.01, r = own ? e.rung : e.tolled, k = Math.exp(-r / 2.6) * (own ? 1 : 0.6), s = 0.62 * k * Math.sin(r * 5.2) + 0.02 * Math.sin(T * 0.9), c = -0.5 * k * Math.sin(r * 5.2 - 0.9); this.swing.forEach((o) => { o.rotation.x = s; }); this.tongue.forEach((o) => { o.rotation.x = c; });
      Object.assign(fires.bell, { x: bell.x + Math.sin(bell.yaw) * 0.6, y: bell.y + 2.3 * e.show, z: bell.z + Math.cos(bell.yaw) * 0.6 }); this.shine += ((e.calling ? 1 : 0) * e.show - this.shine) * Math.min(1, dt * 1.2); this.beacon.update(T, this.shine, calm ? 0 : k, Math.hypot(eye.x - bell.x, eye.z - bell.z), height); fires.bell.base = (1.3 + 2.2 * this.shine) * e.show + 5 * Math.exp(-(((e.show - 0.8) / 0.25) ** 2)) * (e.state === 'rising' ? 1 : 0) + 2 * k;
    } else { hide(fires.bell); this.shine = 0; this.beacon.update(T, 0, 0, 0, height); }
    const b = e.boat; this.ferry.o.visible = this.pole.visible = !!b; if (!b) { hide(fires.lamp); hide(fires.him); this.sail = 0; return shade; }
    this.ferry.o.position.set(b.x, b.y, b.z); this.ferry.o.rotation.set(0, b.yaw, b.roll, 'YXZ'); const sway = 0.05 * Math.sin(T * 1.7) + 0.03 * Math.sin(T * 2.9); if (this.lantern) this.lantern.rotation.set(sway * (b.moving ? 1 : 0.4), 0, sway * 0.7); const l = e.seat(0.6, 3.33, 1.4); Object.assign(fires.lamp, { x: l.x, y: l.y, z: l.z }); const f = e.seat(0.35, -0.7, 1.9); Object.assign(fires.him, { x: f.x, y: f.y, z: f.z });
    this.hold(dt, him, b); if (b.speed > 0.25 && (this.sinceRing += dt * b.speed) > 1.1) { this.sinceRing = 0; const s = e.seat(0, -FERRY.bow, 0); this.water.ring(s.x, s.z, 0.1 + 0.05 * b.speed); } return shade;
  }

  /** The pole in his right hand: on the bed while he leans on it, then drawn up hand over hand. */
  hold(dt, him, b) {
    const push = him?.acts?.punt, long = push?.getClip().duration || 4.4, f = push ? (push.time % long) / long : 0; this.sail += ((b.moving ? 1 : 0) - this.sail) * Math.min(1, dt * 4.5); const m = poleAt(f), r = [REST[0], REST[1], (REST[2] * Math.PI) / 180, REST[1] + FERRY.deck + BED], [z, y, lean, reach] = m.map((v, i) => r[i] + (v - r[i]) * this.sail);
    const e = this.ending, foot = e.seat(FERRY.him[0] + SIDE, FERRY.him[1] + z - Math.sin(lean) * reach, FERRY.deck + y - Math.cos(lean) * reach); this.pole.position.set(foot.x, foot.y, foot.z); this.pole.rotation.set(lean, b.yaw, 0, 'YXZ');
    if (b.moving) { const was = this.push, wet = e.seat(FERRY.him[0] + SIDE, FERRY.him[1] + z - Math.tan(lean) * (FERRY.deck + y), 0); if (was > 0.9 && f < 0.3) { this.sounds?.pole(wet, true); this.water.ring(wet.x, wet.z, 0.22); } if (was < FREE && f >= FREE && f < 0.8) { this.sounds?.pole(wet, false); this.water.ring(wet.x, wet.z, 0.16); } if (f > FREE && f < 0.95 && Math.random() < dt * 22) this.drops.drip(wet.x + Math.random() * 0.06, wet.y + 0.3 + Math.random(), wet.z + Math.random() * 0.06); this.push = f; }
  }

  /** Water falling off the door for as long as it rises, and the lake heaving round it. */
  pour(dt, door, y) {
    const e = this.ending, t = e.t / RISE, s = Math.sin(door.yaw), c = Math.cos(door.yaw), spot = () => { const u = (Math.random() - 0.5) * 7.4, v = (Math.random() - 0.5) * 3.2; return [door.x + c * u + s * v, door.z - s * u + c * v, 1 - (Math.abs(u) / 3.7) ** 2 * 0.35]; }; if (t < 1) for (let i = 0; i < Math.min(24, dt * 420); i++) { const [x, z, h] = spot(); this.drops.drip(x, y + Math.random() * DOOR.tall * e.lift * h, z); }
    if ((this.sinceRing += dt) > 0.32 && t < 1.05) { this.sinceRing = 0; const [x, z] = spot(); this.water.ring(x, z, 0.35 + 0.5 * Math.random()); this.drops.burst(x, z, 36, 0.5, 2.6, 0); } if (!this.broke && e.lift > 0.02) { this.broke = true; this.drops.burst(door.x, door.z, 240, 2.2, 5.6, 0); this.water.ring(door.x, door.z, 1); }
  }
  reset() { this.broke = false; this.sail = 0; }
}
