import * as THREE from 'three';
import { packed } from './props.js';
import { lit, ROOM_LAYER } from '../fx/pub.js';
import { SHOPS } from '../world/shops.js';

const GLOW = 9, TURN = 0.5; // how bright a flame is, and how fast a dress turns, in radians a second
const v = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), spun = new THREE.Matrix4();
const AXIS = { x: new THREE.Vector3(1, 0, 0), y: up, z: new THREE.Vector3(0, 0, 1) }, spin = (s, a) => s.o.quaternion.copy(s.still).multiply(q.setFromAxisAngle(AXIS[s.axis], a));
const wrap = (a) => a - 6.28318 * Math.round(a / 6.28318);

const CLEAR = { dome: 0.06, jar: 0.22, black: 0.45 }; // glass that takes the light of the lamps itself would hide what is in it
/** One set of materials for all the shops: the same oak is in most of them, and is only kept once. */
const kept = new Map();
export function shopMaterial(own) {
  if (kept.has(own.name)) return kept.get(own.name); let m;
  if (own.name === 'glow') m = new THREE.MeshBasicMaterial({ name: 'glow', vertexColors: true, color: new THREE.Color().setScalar(GLOW), side: THREE.DoubleSide });
  else { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (own[k]) own[k].anisotropy = 4; if (own.alphaTest > 0) own.transparent = false; if (own.transparent) own.depthWrite = false; if (CLEAR[own.name]) own.color.multiplyScalar(CLEAR[own.name]); m = lit(own); m.name = own.name; }
  kept.set(own.name, m); return m;
}

/** The parts of a shop that move, by what its model says of them: `swing`, `turn`, `watch` (one eye, put in many places) and `face` (turns to you behind your back). */
export class Movers {
  constructor(body) {
    this.stirred = 0; this.extra = 0; this.what = ''; this.swings = []; this.turns = []; this.faces = []; this.eyes = []; this.opens = {};
    body.updateMatrixWorld(true);
    body.traverse((o) => { const u = o.userData; if (u.swing) this.swings.push({ o, still: o.quaternion.clone(), ...u.swing }); if (u.turn) this.turns.push({ o, still: o.quaternion.clone(), ...u.turn }); if (u.face) this.faces.push({ o, at: 2 * Math.atan2(o.quaternion.y, o.quaternion.w) }); if (u.open) this.opens[u.open.name] = { o, ...u.open, still: o.quaternion.clone(), k: 0, want: 0 }; });
    const eyes = []; body.traverse((o) => { if (o.userData.watch) eyes.push(o); });
    for (const eye of eyes) { // one drawing of an eye, set in every socket
      const list = eye.userData.watch, set = { list, at: list.map(([x, y, z]) => new THREE.Vector3(x, y, z)), sets: [] }; this.eyes.push(set); const parts = []; eye.traverse((o) => { if (o.isMesh) parts.push(o); });
      for (const p of parts) { const s = new THREE.InstancedMesh(p.geometry, p.material, list.length); s.frustumCulled = false; s.receiveShadow = true; s.layers.mask = p.layers.mask; body.add(s); set.sets.push(s); p.visible = false; }
      list.forEach((e, i) => { spun.compose(set.at[i], q.setFromAxisAngle(up, e[4]), v.setScalar(e[3])); set.sets.forEach((s) => s.setMatrixAt(i, spun)); });
    }
  }

  /** Swing something open, or shut again. */
  toggle(name) { const o = this.opens[name]; if (o) o.want = o.want ? 0 : 1; return !!o?.want; }

  /** Give what hangs ('swing') or turns ('turn') a push, which wears off. */
  stir(what) { this.what = what; this.stirred = 1; }

  /** `eye`: where you are in the room's own metres, and `look` which way you face (x, z). */
  update(t, dt, eye, look) {
    this.stirred = Math.max(0, this.stirred - dt / 6); const push = this.stirred * this.stirred, sway = this.what === 'swing' ? push : 0; if (this.what === 'turn') this.extra += push * dt * 9; t += this.extra;
    for (const s of this.swings) spin(s, (s.amp + sway * Math.max(0.12, s.amp * 1.4)) * Math.sin((t / s.period) * 6.2832 + (s.at || 0)));
    for (const s of this.turns) spin(s, (s.step ? Math.floor(t) + Math.min(1, (t % 1) * 9) : t) * s.speed);
    for (const o of Object.values(this.opens)) { if (o.k === o.want) continue; o.k += Math.sign(o.want - o.k) * Math.min(Math.abs(o.want - o.k), dt / (o.time || 1.4)); const e = o.k * o.k * (3 - 2 * o.k); spin(o, o.angle * e); }
    if (!eye) return;
    for (const f of this.faces) { const dx = eye.x - f.o.position.x, dz = eye.z - f.o.position.z, d = Math.hypot(dx, dz) || 1; if ((-dx * look.x - dz * look.z) / d > 0.35) continue; const off = wrap(Math.atan2(dx, dz) - f.at); f.at += Math.sign(off) * Math.min(Math.abs(off), TURN * dt); f.o.rotation.set(0, f.at, 0); }
    for (const { list, at, sets } of this.eyes) { list.forEach((e, i) => { v.set(eye.x - e[0], eye.y - e[1], eye.z - e[2]); const flat = Math.hypot(v.x, v.z), yaw = e[4] + Math.max(-0.75, Math.min(0.75, wrap(Math.atan2(v.x, v.z) - e[4]))), pitch = Math.max(-0.6, Math.min(0.6, Math.atan2(v.y, flat))); q.setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ')); spun.compose(at[i], q, one.setScalar(e[3])); sets.forEach((s) => s.setMatrixAt(i, spun)); }); sets.forEach((s) => { s.instanceMatrix.needsUpdate = true; }); }
  }
}

/** Ready a shop's model for the light indoors. */
export function fitOut(body) {
  body.traverse((o) => { o.layers.set(ROOM_LAYER); if (!o.isMesh) return; const m = o.material; o.material = shopMaterial(m); const clear = /^(glow|web|jar|dome|liquid|veil)$/.test(m.name); o.castShadow = !clear; o.receiveShadow = !clear; if (/^(jar|dome)$/.test(m.name)) o.renderOrder = 2; });
  return new Movers(body);
}

/**
 * The rooms behind the doors of the Shambles. They are lit like the pubs (fx/pub.js) and reached
 * through the same `Doors`; each is one model, fetched when you come near its door.
 */
export class ShopRooms {
  /** `doors`: from shopDoors; `fits`: shopfits.json; `light`: the pubs' lamps. */
  constructor(doors, fits, physics, base, { renderer, scene, camera, light }) {
    Object.assign(this, { dir: `${base}models/shops/`, renderer, scene, camera, light, all: {} }); const apart = { pocket: true };
    for (const s of SHOPS) {
      const at = doors[s.id], fit = fits[s.id], X = (x) => at.x + x, Z = (z) => at.z + z, group = new THREE.Group(); group.name = `shop-${s.id}`; group.position.set(at.x, s.up, at.z); group.visible = false;
      const solid = (x0, x1, z0, z1, y0, y1) => physics.addBox({ x: X((x0 + x1) / 2), z: Z((z0 + z1) / 2), hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0: s.up + y0, y1: s.up + y1, seeThrough: y1 < 1.5, ...apart });
      const w = s.w / 2, { d, door } = s, a = door.x - door.w / 2, b = door.x + door.w / 2; solid(-w - 1, -w, -d - 1, 1, -2, 8); solid(w, w + 1, -d - 1, 1, -2, 8); solid(-w, w, -d - 1, -d, -2, 8); solid(-w, a, 0, 1, -2, 8); solid(b, w, 0, 1, -2, 8); solid(a - 0.5, b + 0.5, 1, 2, -2, 8);
      const solids = fit.solids.map(([x0, x1, z0, z1, h]) => solid(x0, x1, z0, z1, -1, h));
      const middle = { x: X(0), z: Z((1 - d) / 2), hx: w, hz: (d + 1) / 2 }; physics.addFloor({ ...middle, y0: s.up, ...apart }); physics.addRoom({ name: s.name, dx: 1, dz: 0, ...middle, y0: s.up - 1, y1: s.up + s.h + 2, ...apart });
      const put = ([x, y, z]) => [X(x), s.up + y, Z(z)]; this.all[s.id] = { ...s, group, fit, solids,  fill: fit.fill, haze: fit.haze, lamps: fit.lamps.map((l) => ({ ...l, x: X(l.x), y: s.up + l.y, z: Z(l.z), ...(l.to && { dir: v.set(l.to[0] - l.x, l.to[1] - l.y, l.to[2] - l.z).normalize().toArray() }) })), key: { ...fit.key, at: put(fit.key.at), to: put(fit.key.to) }, street: at };
    }
  }

  /** Fetch a shop, once. */
  load(id) {
    const s = this.all[id]; return (s.asked ??= packed(this.dir, `${id}.json`).then(async ({ scene: body }) => {
      s.movers = fitOut(body); s.group.add(body); s.group.updateMatrixWorld(true); const eye = this.camera.clone(); eye.layers.set(ROOM_LAYER); await this.renderer.compileAsync(body, eye, this.scene); s.ready = true; if (this.light.room === s) this.light.key.shadow.needsUpdate = true;
    }).catch((e) => { console.warn(`${s.name} could not be opened:`, e); s.asked = null; s.failed = (s.failed || 0) + 1; }));
  }

  /** What an action is about (the shop's main one, unless told of another), in town metres, or null while its shop is not there. */
  at(id, a = this.all[id].fit.act) { const s = this.all[id]; return s.ready && a ? { x: s.group.position.x + a.at[0], y: s.up + a.at[1], z: s.group.position.z + a.at[2] } : null; }

  /** Out in the lanes: have the shops you are nearest to ready before you reach their doors. */
  near(eye) { if (eye.y > 200) return; for (const s of Object.values(this.all)) if (!s.asked && !(s.failed > 3) && Math.hypot(s.street.x - eye.x, s.street.z - eye.z) < 13) { this.load(s.id); return; } }

  /** For `Doors`: may you go in? Holds you at a door whose room is still on its way, and gives up if it does not come. */
  ready(id) { const s = this.all[id]; if (!s || s.ready) return true; if (!s.asked) { if (s.tried) { s.tried = false; return null; } s.tried = true; this.load(id); } return false; }

  update(t, dt, id, eye, yaw) { const s = this.all[id]; if (s?.movers) s.movers.update(t, dt, { x: eye.x - s.group.position.x, y: eye.y - s.up, z: eye.z - s.group.position.z }, { x: -Math.sin(yaw), z: -Math.cos(yaw) }); }
}

/**
 * What the shops show to the lane: the doors, and what stands in their windows, all in one
 * file. `fronts` says where they go, from build/shambles.js; `weather` readies a material for
 * the snow and the damp. Returns one group for each shop, with nothing in it until `load`.
 */
export class ShopFronts {
  constructor(fronts, base, weather, { renderer, scene, camera }) {
    Object.assign(this, { fronts, dir: `${base}models/shops/`, weather, renderer, scene, camera, groups: {} });
    for (const f of fronts) { const g = (this.groups[f.shop.id] ??= new THREE.Group()); g.name = `front-${f.shop.id}`; if (f.kind === 'door') g.userData.at = v.setFromMatrixPosition(f.at).toArray(); }
  }

  /** Close enough to the Shambles to see them? */
  near(eye) { if (!this.asked && this.fronts.some((f) => Math.hypot(f.at.elements[12] - eye.x, f.at.elements[14] - eye.z) < 45)) this.load(); }

  load() {
    return (this.asked ??= packed(this.dir, 'doors.json').then(async ({ scene: body }) => {
      const kept = new Map(), ready = (m) => { if (!kept.has(m.name)) { let o = m; if (m.name === 'glow') o = new THREE.MeshBasicMaterial({ name: 'glow', vertexColors: true, color: new THREE.Color().setScalar(GLOW), side: THREE.DoubleSide }); else if (/^(jar|dome|liquid|veil)$/.test(m.name)) { o.depthWrite = false; if (CLEAR[m.name]) o.color.multiplyScalar(CLEAR[m.name]); } else this.weather(m); kept.set(m.name, o); } return kept.get(m.name); };
      body.traverse((o) => { if (!o.isMesh) return; const clear = /^(glow|jar|dome|liquid|veil)$/.test(o.material.name); o.material = ready(o.material); o.castShadow = !clear; o.receiveShadow = !clear; });
      for (const f of this.fronts) { const o = body.getObjectByName(`${f.kind}-${f.shop.id}`); if (!o) continue; o.removeFromParent(); const at = new THREE.Group(); at.applyMatrix4(f.at); at.add(o); this.groups[f.shop.id].add(at); }
      const all = new THREE.Group(); all.add(...Object.values(this.groups).map((g) => g.clone())); await this.renderer.compileAsync(all, this.camera, this.scene);
    }).catch((e) => console.warn('The shops have no doors:', e)));
  }
}
