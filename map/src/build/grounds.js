import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { packed } from './props.js';
import { turning, weatherise } from '../fx/materials.js';
import { mirrored } from '../fx/water.js';
import { GROUNDS } from '../world/grounds.js';
import { LINE, under } from '../world/line.js';
import { CIRCLE } from '../world/arrange.js';
import { CANDLE, TRAIN } from '../world/haunts.js';
import { drawRaptors } from './raptors.js';
import { SAVED, either } from '../world/saved.js';
import { mend } from './mended.js';
import { creature } from './creature.js';

/** Scrubbed and painted: the old colours brought back up, for the saved town. */
const fresh = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 c = pow(max(diffuseColor.rgb, 0.), vec3(.62)); float l = dot(c, vec3(.3, .59, .11)); diffuseColor.rgb = MIXED; }'.replace('MIXED', turning('diffuseColor.rgb', 'clamp(mix(vec3(l), c, 1.35) * 1.05, 0., 1.)'))); };

const CLOSE = 24, SOON = 150, CELL = 22; // metres: when the full copies are shown, when a place is fetched, and how big a piece of it is drawn at once
const FILE = { fayre: either('fayre', 'fair'), // `fair` is the same place put right, by the same names
  mews: 'mews', butts: 'scarecrows', crofts: 'scarecrows', halt: 'halt' };
const POSES = { hung: 'cross', stepping: 'stand', pointing: 'reach', reaching: 'reach', crouched: 'stoop', turned: 'peer' }, ALIVE = /^(carousel|halt-signal|crow)$/; // drawn on their own, because parts of them move

/** Turn a mirrored piece the right way out again, and leave out what stands higher than `cut`. */
function tidy(g, i) {
  if (!i.mirror && !i.cut) return; const p = g.attributes.position, was = g.index ? g.index.array : Array.from({ length: p.count }, (_, k) => k), idx = [];
  for (let k = 0; k < was.length; k += 3) { const [a, b, c] = [was[k], was[k + 1], was[k + 2]]; if (i.cut && Math.max(p.getY(a), p.getY(b), p.getY(c)) > i.y + i.cut) continue; i.mirror ? idx.push(a, c, b) : idx.push(a, b, c); }
  g.setIndex(idx);
}

/**
 * Draws the four places of world/grounds.js from their Blender models. Each model file holds
 * every object of one place, by name, with a light copy called `<name>-far`. Nothing is fetched
 * until somebody comes near. `life`: { carousel, owls, crows, train } from world/haunts.js, and { raptors } from world/raptors.js.
 */
export class GroundsView {
  constructor(plan, life, base, { renderer, scene, camera, terrain, anisotropy = 4 }) { this.terrain = terrain;
    Object.assign(this, { plan, life, dir: `${base}models/places/`, renderer, scene, camera, terrain, anisotropy, files: {}, places: {}, still: [], moved: true });
    this.group = new THREE.Group(); scene.add(this.group);
    this.train = null; this.owls = []; this.crows = []; this.alive = []; this.walkers = []; this.t = 0;
  }

  /** One model file, unpacked once: its objects by name. */
  file(name) {
    return (this.files[name] ??= packed(this.dir, `${name}.json`).then(({ scene: body, animations }) => {
      body.updateMatrixWorld(true); const kit = { animations, of: new Map() };
      body.traverse((o) => { if (o.name) kit.of.set(o.name, o); if (!o.isMesh) return; for (const m of [o.material].flat()) if (name !== 'raptors') this.weather(m, name === 'scarecrows' ? 0.11 : 0, name !== 'fair'); }); if (name !== 'fair') mend(kit); return kit;
    }));
  }

  weather(m, lift = 0, scrub = true) {
    if (m.userData.seen) return; m.userData.seen = true; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = this.anisotropy;
    if (m.alphaTest > 0 || m.transparent && m.map) { m.alphaTest = m.alphaTest || 0.45; m.transparent = false; } m.shadowSide = THREE.DoubleSide;
    if (!/lamp|eyes|window|fire|glow|ghost/i.test(m.name)) weatherise(m, { key: `place-${m.alphaTest > 0 ? 'cut' : 'solid'}${scrub ? '-scrubbed' : ''}`, porous: 0.5, snow: 0.75 }, scrub && fresh);
    if (lift) { // a little of its own colour, so that a face can be made out against the moon
      const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${key}-lift`;
      m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.9, 1., 1.15) * ${lift.toFixed(3)};`); };
    }
  }

  /** The train is not quite here: a cold light along its edges, and it is not there in the tunnel. */
  haunted(m) {
    if (m.userData.seen) return; m.userData.seen = true; if (m.map) m.map.anisotropy = this.anisotropy; m.customProgramCacheKey = () => 'ghost-train';
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <clipping_planes_fragment>', `float a_ = atan(vAt.x - ${CIRCLE.x.toFixed(1)}, vAt.z - ${CIRCLE.z.toFixed(1)}), z_ = -a_ * ${(LINE.long / (Math.PI * 2)).toFixed(3)}; if (z_ < 0.) z_ += ${LINE.long.toFixed(3)}; float in_ = max(${(LINE.tunnel[0] + 1).toFixed(1)} - z_, z_ - ${(LINE.tunnel[1] - 1).toFixed(1)}); if (in_ < 0.) discard;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float rim_ = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.); totalEmissiveRadiance += vec3(.16, .27, .27) * (rim_ * .16 + .012) + vec3(.4, 1.1, .95) * exp(-in_ * 1.6); }`);
    };
  }

  place(i) { const m = new THREE.Matrix4().makeRotationY(Math.atan2(i.fx, i.fz)); if (i.stretch || i.mirror) m.scale(new THREE.Vector3(i.stretch || -1, 1, 1)); return m.setPosition(i.x, i.y, i.z); }

  /** Everything that keeps still, joined into a few pieces for each patch of ground. */
  settle(kit, items, far) {
    const cells = new Map(), inverse = new THREE.Matrix4(), root = new THREE.Matrix4();
    for (const i of items) {
      const node = kit.of.get(i.model + (far ? '-far' : '')) || kit.of.get(i.model); if (!node) { if (!far) console.warn(`There is no model called ${i.model}`); continue; }
      const key = `${Math.floor(i.x / CELL)},${Math.floor(i.z / CELL)}`; let c = cells.get(key); if (!c) cells.set(key, (c = { parts: new Map(), x: 0, z: 0, n: 0 })); c.x += i.x; c.z += i.z; c.n++;
      inverse.copy(node.matrixWorld).invert(); root.copy(this.place(i));
      node.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld).premultiply(root)), m = o.material; for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv|color|tangent)$/.test(k)) g.deleteAttribute(k); g.morphAttributes = {}; tidy(g, i); const sort = `${m.uuid}|${Object.keys(g.attributes).sort()}|${!!g.index}`; if (!c.parts.has(sort)) c.parts.set(sort, { m, list: [] }); c.parts.get(sort).list.push(g); });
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
      const kit = await this.file(FILE[id]), items = this.plan.items.filter((i) => i.ground === id).map((i) => ({ ...i, model: this.called(i, kit) })), o = new THREE.Group(); o.userData.place = id; this.group.add(o);
      for (const far of [true, false]) for (const c of this.settle(kit, items.filter((i) => !ALIVE.test(i.name) && i.model), far)) { here.still.push(c); o.add(c.o); }
      await this.populate(id, kit, items, o); mirrored(o); o.traverse((q) => { if (q.isMesh) q.visible = true; }); await this.renderer.compileAsync(o, this.camera, this.scene); this.moved = true;
    })().catch((e) => console.warn(`${GROUNDS[id].name} could not be fetched:`, e)));
  }

  /** The model for an item: some have been given another name in Blender. */
  called(i, kit) { return kit.of.has(i.name) ? i.name : null; }

  /** The things that move, once the rest of a place is standing. */
  async populate(id, kit, items, o) {
    if (id === 'halt') for (const i of items.filter((q) => q.name === 'halt-signal')) this.show(o, this.living(kit, 'halt-signal', i), (v) => { (v.arm ??= v.part('arm')).rotation.z = 0.8 * this.life.train.arm; });
    if (FILE[id] === 'scarecrows') { for (const i of items) if (i.name === 'scarecrow-pole') this.candle(i, o); for (const q of this.life.crows.list) if (q.field === id) this.scarecrow(kit, q, o); for (const c of this.life.birds.list) if (c.item.ground === id) this.crow(kit, c, o); }
    if (id === 'mews') { for (const q of this.life.owls.list) this.owl(o, kit, q); if (this.life.raptors) await this.file('raptors').then((k) => { this.walkers.push(drawRaptors(k, this.life.raptors, o, this.anisotropy)); }).catch((e) => console.warn('The birds of prey have flown:', e)); }
    if (id === 'fayre') for (const i of items.filter((q) => q.name === 'carousel')) {
      const c = this.living(kit, 'carousel', i), mounts = (v) => { const list = []; v.part('turn').traverse((m) => { if (/^mount/.test(m.name)) list.push({ m, y: m.position.y }); }); return list; };
      this.show(o, c, (v) => { v.turn ??= v.part('turn'); v.mounts ??= mounts(v); v.turn.rotation.y = -this.life.carousel.angle; v.mounts.forEach((r, n) => { r.m.position.y = r.y + this.life.carousel.ride(n); }); }); // the rides face clockwise
    }
  }

  /** The engine and its two carriages (creature.js). Returns what moves them. */
  couple(place) {
    const o = new THREE.Group(); place.add(o); const turned = new THREE.Matrix4(), beast = creature({ treat: (m) => { this.haunted(m); return m; } }), { cars } = beast; let age = 0; for (const c of cars) { c.o.matrixAutoUpdate = false; o.add(c.o); }
    // steam, thrown up in time with the wheels
    const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(255,255,255,.85)'); f.addColorStop(0.45, 'rgba(255,255,255,.35)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const steam = Array.from({ length: 34 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0x7fa39c, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; o.add(s); return { s, age: 9 }; }); let beat = 0, next = 0;
    return (dt, eye, far) => {
      const t = this.life.train, on = t.running; age += dt; beast.move(t.at, age); beast.door(t.door || 0); for (const c of cars) {
        const z = LINE.wrap(t.at - c.back), [X, Z] = LINE.put(0, z), d = Math.hypot(X - eye.x, Z - eye.z); c.o.visible = on && d < far + 20 && !under(z, 14); c.fine.visible = d < 45; if (!c.o.visible) continue;
        const [dx, dz] = LINE.way(z); c.o.matrix.makeRotationY(Math.atan2(dx, dz)).multiply(turned.makeRotationX(-Math.atan2(t.y(z + 4) - t.y(z - 4), 8))).multiply(turned.makeRotationZ(Math.sin(z * 0.9 + c.back) * 0.008)).setPosition(X, t.y(z), Z); c.o.matrixWorldNeedsUpdate = true;
      }
      if (on && !under(t.at, -4) && (beat += Math.max(3, t.speed) * dt) > 1.1) { beat = 0; const p = steam[next++ % steam.length], [X, Z] = LINE.put((next % 3 - 1) * 0.06, t.at - 6); p.age = 0; p.s.position.set(X, t.y(t.at) + 3.75, Z); p.s.material.rotation = next * 2.4; }
      for (const p of steam) { if (p.age > 4.5) { p.s.visible = false; continue; } p.age += dt; const k = Math.min(1, p.age / 4.5); p.s.position.y += dt * 2.2 * (1 - k * 0.7); p.s.position.x += dt * 0.35; p.s.scale.setScalar(0.7 + 3.6 * Math.sqrt(k)); p.s.material.opacity = 0.34 * Math.min(1, p.age * 6) * (1 - k) ** 1.6; p.s.visible = on; }
    };
  }

  /** The tin candle lantern somebody has left burning in front of each pole. */
  candle(i, o) {
    this.jar ??= (() => {
      const tin = new THREE.MeshStandardMaterial({ color: 0x3a3029, roughness: 0.6, metalness: 0.75 }), wax = new THREE.MeshStandardMaterial({ color: 0xd8c79a, roughness: 0.6, emissive: 0xff7a22, emissiveIntensity: 0.7 }), flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.2, 1.2) });
      const lathe = (l) => new THREE.LatheGeometry(l.map(([x, y]) => new THREE.Vector2(x, y)), 24), g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
      add(lathe([[0, 0], [0.085, 0], [0.09, 0.012], [0.082, 0.03], [0, 0.034]]), tin); add(lathe([[0.088, 0.225], [0.095, 0.232], [0.088, 0.242], [0.05, 0.285], [0.03, 0.29], [0.03, 0.31], [0.036, 0.315], [0, 0.33]]), tin);
      for (let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.2, 6), tin, Math.sin(k * 1.0472) * 0.078, 0.128, Math.cos(k * 1.0472) * 0.078); for (const y of [0.09, 0.165]) add(new THREE.TorusGeometry(0.079, 0.0025, 6, 28), tin, 0, y).rotation.x = Math.PI / 2;
      add(new THREE.TorusGeometry(0.055, 0.004, 6, 24, Math.PI), tin, 0, 0.3); add(lathe([[0, 0.03], [0.028, 0.03], [0.029, 0.1], [0.022, 0.108], [0, 0.104]]), wax); add(lathe([[0, 0.108], [0.007, 0.118], [0.0085, 0.128], [0.005, 0.146], [0, 0.162]]), flame); return g;
    })();
    const j = this.jar.clone(), { x, z } = CANDLE(i); j.position.set(x, this.terrain.height(x, z) - 0.01, z); j.rotation.set(0.05, x * 9, -0.07); o.add(j); this.walkers.push((eye) => { j.visible = Math.hypot(x - eye.x, z - eye.z) < 45; });
  }

  /** A scarecrow: a body of straw on bones, held in one pose. It is only ever put into another while nobody sees it. */
  scarecrow(kit, q, o) {
    const look = q.look + 1, body = clone(kit.of.get(`scarecrow-${look}`)), mix = new THREE.AnimationMixer(body), near = [], light = []; body.matrixAutoUpdate = false; o.add(body); q.body = body;
    body.traverse((m) => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; let p = m; while (p && !/-(near|far)/.test(p.name)) p = p.parent; (/-far/.test(p?.name) ? light : near).push(m); }); let held = '';
    this.walkers.push((eye, far) => {
      const d = Math.hypot(q.x - eye.x, q.z - eye.z), on = d < far + 5 && !q.gone, close = d < CLOSE; body.visible = on; if (!on) return; for (const m of near) m.visible = close; for (const m of light) m.visible = !close;
      if (held !== q.pose) { held = q.pose; mix.stopAllAction(); const clip = kit.animations.find((a) => a.name === `${POSES[held]}-${look}`); if (clip) { mix.clipAction(clip).play(); mix.setTime((q.home.x * 7.3) % (clip.duration || 1)); } this.moved = true; }
      if (body.userData.x !== q.x || body.userData.z !== q.z || body.userData.a !== q.yaw) { Object.assign(body.userData, { x: q.x, z: q.z, a: q.yaw }); body.matrix.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z); body.matrixWorldNeedsUpdate = true; this.moved = true; }
    });
  }

  crow(kit, c, o) {
    const body = clone(kit.of.get('crow')), mix = new THREE.AnimationMixer(body), [sit, fly] = ['loop', 'fly'].map((n) => mix.clipAction(kit.animations.find((a) => a.name === n))); body.matrixAutoUpdate = false; o.add(body); body.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); sit.play(); mix.setTime(c.phase * sit.getClip().duration); let up = false;
    this.walkers.push((eye, far, dt) => { body.visible = Math.hypot(c.x - eye.x, c.z - eye.z) < far * 0.7 && c.up < 9; if (!body.visible) return; if (up !== !!c.up) { up = !!c.up; (up ? fly : sit).reset().play().crossFadeFrom(up ? sit : fly, 0.15); } mix.update(dt); body.matrix.makeRotationY(c.yaw).setPosition(c.x, c.y, c.z); body.matrixWorldNeedsUpdate = true; });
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
    if (GROUNDS.halt && Math.hypot(eye.x - CIRCLE.x, eye.z - CIRCLE.z) > CIRCLE.r - 10 - SOON) { this.build('halt'); if (!this.engine) { const o = new THREE.Group(), go = this.couple(o); this.group.add(o); this.engine = () => {}; this.renderer.compileAsync(o, this.camera, this.scene).then(() => { this.engine = go; }); } }
    for (const p of Object.values(this.places)) for (const c of p.still) { const d = Math.hypot(c.x - eye.x, c.z - eye.z), on = d < far + CELL && (d < CLOSE) !== c.far; if (c.o.visible !== on) { c.o.visible = on; this.moved = true; } }
    this.engine?.(dt, eye, far); for (const w of this.walkers) w(eye, far, dt);
    for (const a of this.alive) {
      const d = Math.hypot(a.x - eye.x, a.z - eye.z), on = d < far + 10, near = a.near && (d < (a.close || CLOSE) || !a.light); if (a.near && a.near.o.visible !== (on && near)) { a.near.o.visible = on && near; this.moved = true; } if (a.light && a.light.o.visible !== (on && !near)) { a.light.o.visible = on && !near; this.moved = true; }
      if (on) a.pose(near ? a.near : a.light, dt, d);
    }
  }
}
