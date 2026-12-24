import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { packed } from './props.js';
import { weatherise } from '../fx/materials.js';
import { mirrored } from '../fx/water.js';
import { GROUNDS } from '../world/grounds.js';

const CLOSE = 24, SOON = 150, CELL = 22; // metres: when the full copies are shown, when a place is fetched, and how big a piece of it is drawn at once
const FILE = { fayre: 'fayre', mews: 'mews', butts: 'scarecrows', crofts: 'scarecrows', halt: 'halt' };
const ALIVE = /^(carousel|signal)$/; // drawn on their own, because parts of them move

/**
 * Draws the four places of world/grounds.js from their Blender models. Each model file holds
 * every object of one place, by name, with a light copy called `<name>-far`. Nothing is fetched
 * until somebody comes near. `life`: { carousel, owls, crows, train } from world/haunts.js.
 */
export class GroundsView {
  constructor(plan, life, base, { renderer, scene, camera, terrain, anisotropy = 4 }) {
    Object.assign(this, { plan, life, dir: `${base}models/places/`, renderer, scene, camera, terrain, anisotropy, files: {}, places: {}, still: [], moved: true });
    this.group = new THREE.Group(); scene.add(this.group);
    this.train = null; this.owls = []; this.crows = []; this.alive = []; this.t = 0;
  }

  /** One model file, unpacked once: its objects by name. */
  file(name) {
    return (this.files[name] ??= packed(this.dir, `${name}.json`).then(({ scene: body, animations }) => {
      body.updateMatrixWorld(true); const kit = { animations, of: new Map() };
      body.traverse((o) => { if (o.name) kit.of.set(o.name, o); if (!o.isMesh) return; for (const m of [o.material].flat()) this.weather(m); }); return kit;
    }));
  }

  weather(m) {
    if (m.userData.seen) return; m.userData.seen = true; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = this.anisotropy;
    if (m.alphaTest > 0 || m.transparent && m.map) { m.alphaTest = m.alphaTest || 0.45; m.transparent = false; } m.shadowSide = THREE.DoubleSide;
    if (!/lamp|eyes|window|fire|glow|ghost/i.test(m.name)) weatherise(m, { key: `place-${m.alphaTest > 0 ? 'cut' : 'solid'}`, porous: 0.5, snow: 0.75 });
  }

  place(i) { const m = new THREE.Matrix4().makeRotationY(Math.atan2(i.fx, i.fz)); if (i.stretch) m.scale(new THREE.Vector3(i.stretch, 1, 1)); return m.setPosition(i.x, i.y, i.z); }

  /** Everything that keeps still, joined into a few pieces for each patch of ground. */
  settle(kit, items, far) {
    const cells = new Map(), inverse = new THREE.Matrix4(), root = new THREE.Matrix4();
    for (const i of items) {
      const node = kit.of.get(i.model + (far ? '-far' : '')) || kit.of.get(i.model); if (!node) { if (!far) console.warn(`There is no model called ${i.model}`); continue; }
      const key = `${Math.floor(i.x / CELL)},${Math.floor(i.z / CELL)}`; let c = cells.get(key); if (!c) cells.set(key, (c = { parts: new Map(), x: 0, z: 0, n: 0 })); c.x += i.x; c.z += i.z; c.n++;
      inverse.copy(node.matrixWorld).invert(); root.copy(this.place(i));
      node.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld).premultiply(root)), m = o.material; for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv|color|tangent)$/.test(k)) g.deleteAttribute(k); g.morphAttributes = {}; const sort = `${m.uuid}|${Object.keys(g.attributes).sort()}|${!!g.index}`; if (!c.parts.has(sort)) c.parts.set(sort, { m, list: [] }); c.parts.get(sort).list.push(g); });
    }
    return [...cells.values()].map((c) => { const o = new THREE.Group(); for (const { m, list } of c.parts.values()) { const g = list.length > 1 ? mergeGeometries(list) : list[0]; const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; o.add(mesh); } return { o, x: c.x / c.n, z: c.z / c.n, far }; });
  }

  /** An object that has moving parts: a full and a light copy of it, with those parts by name. */
  living(kit, name, i) {
    const o = new THREE.Group(); o.matrixAutoUpdate = false; o.matrix.copy(this.place(i)); const out = { o, x: i.x, z: i.z };
    for (const [k, suffix] of [['near', ''], ['light', '-far']]) { const node = kit.of.get(name + suffix); if (!node) continue; const c = clone(node); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (m.isSkinnedMesh) m.frustumCulled = false; } }); o.add(c); out[k] = { o: c, part: (n) => { let hit = null; c.traverse((q) => { if (!hit && q.name.replace(/_\d+$/, '') === n) hit = q; }); return hit; } }; }
    return out;
  }

  async build(id) {
    if (this.places[id]) return this.places[id].ready; const at = GROUNDS[id].at, here = (this.places[id] = { at, still: [] });
    return (here.ready = (async () => {
      const kit = await this.file(FILE[id]), items = this.plan.items.filter((i) => i.ground === id).map((i) => ({ ...i, model: this.called(i, kit) })), o = new THREE.Group(); this.group.add(o);
      for (const far of [true, false]) for (const c of this.settle(kit, items.filter((i) => !ALIVE.test(i.name) && i.model), far)) { here.still.push(c); o.add(c.o); }
      await this.populate(id, kit, items, o); mirrored(o); o.traverse((q) => { if (q.isMesh) q.visible = true; }); await this.renderer.compileAsync(o, this.camera, this.scene); this.moved = true;
    })().catch((e) => console.warn(`${GROUNDS[id].name} could not be fetched:`, e)));
  }

  /** The model for an item: some have been given another name in Blender. */
  called(i, kit) { return kit.of.has(i.name) ? i.name : null; }

  /** The things that move, once the rest of a place is standing. */
  async populate(id, kit, items, o) {
    if (id === 'mews') for (const q of this.life.owls.list) this.owl(o, kit, q);
    if (id === 'fayre') for (const i of items.filter((q) => q.name === 'carousel')) {
      const c = this.living(kit, 'carousel', i), mounts = (v) => { const list = []; v.part('turn').traverse((m) => { if (/^mount/.test(m.name)) list.push({ m, y: m.position.y }); }); return list; };
      this.show(o, c, (v) => { v.turn ??= v.part('turn'); v.mounts ??= mounts(v); v.turn.rotation.y = -this.life.carousel.angle; v.mounts.forEach((r, n) => { r.m.position.y = r.y + this.life.carousel.ride(n); }); }); // the rides face clockwise
    }
  }

  /** An owl on its perch: only its head and eyelids move. */
  owl(o, kit, q) {
    const c = this.living(kit, `owl-${q.kind}`, { x: q.x, y: q.y, z: q.z, fx: Math.sin(q.yaw), fz: Math.cos(q.yaw) });
    this.show(o, c, (v) => { v.head ??= v.part('head'); v.lids ??= [v.part('lid-l'), v.part('lid-r')]; v.head.rotation.set(q.tilt * -0.8, q.head, 0, 'YXZ'); for (const l of v.lids) if (l) l.rotation.x = q.lids * 1.25; });
  }

  /** Put a living thing in the world; `pose(copy)` sets whichever copy is in sight. */
  show(o, c, pose) { o.add(c.o); this.alive.push({ ...c, pose }); }

  update(dt, eye, far) {
    this.t += dt;
    for (const [id, g] of Object.entries(GROUNDS)) { const d = Math.hypot(g.at[0] - eye.x, g.at[1] - eye.z); if (d < SOON) this.build(id); }
    for (const p of Object.values(this.places)) for (const c of p.still) { const d = Math.hypot(c.x - eye.x, c.z - eye.z), on = d < far + CELL && (d < CLOSE) !== c.far; if (c.o.visible !== on) { c.o.visible = on; this.moved = true; } }
    for (const a of this.alive) {
      const d = Math.hypot(a.x - eye.x, a.z - eye.z), on = d < far + 10, near = a.near && (d < (a.close || CLOSE) || !a.light); if (a.near && a.near.o.visible !== (on && near)) { a.near.o.visible = on && near; this.moved = true; } if (a.light && a.light.o.visible !== (on && !near)) { a.light.o.visible = on && !near; this.moved = true; }
      if (on) a.pose(near ? a.near : a.light, dt, d);
    }
  }
}
