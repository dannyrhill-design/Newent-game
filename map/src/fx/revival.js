import * as THREE from 'three';
import { Celebration } from '../build/celebration.js';
import { Crowd } from '../build/crowd.js';
import { NewFair } from '../build/new-fair.js';
import { CLEAR as FIELD } from '../world/new-fair.js';
import { LOBBY, PUZZLES, TABLE } from '../world/lobbies.js';
import { MIDWAY } from '../world/grounds.js';
import { along } from '../world/streets.js';
import { CRACKS, PLACES, SHOTS, TIMES, comers, cracked, life, pulled, shotAt, smooth, sunrise, view, white } from '../world/revival.js';
import { Flock } from './flock.js';
import { Flyers } from './flyers.js';
import { Jolly } from './jolly.js';
import { appears, expectSunshine, mark } from './materials.js';
import { Shards } from './shards.js';
import { Thaw } from './thaw.js';
import { Title, noise } from './title.js';

/**
 * The full ending (its times, places and cameras are in world/revival.js). It plays in the town itself, not in a scene of its own:
 * the lobbies, the two scarecrow fields, the fair and Church Street as you have walked them, with the sunshine spreading over them
 * (thaw.js). Then the whole town in its snow globe, and the glass breaking (shards.js).
 * It is made like `Finale`, so that main.js can treat the endings alike: `loaded`, `begin`, `update`, `t`, `white`, `times`.
 */
const V = (...a) => new THREE.Vector3(...a), mix = (a, b, t) => a + (b - a) * t;
const HATS = [0xd8342c, 0xf6f1e4, 0x2f6fd0, 0xf2c12e, 0x3f9a4a, 0xe070a8];
/** The globe's own measures, from title.js. */
const GLOBE = { radius: 5.2, y: 2, floor: 0.02, table: -2.3 };

export class Revival {
  /**
   * `town`: the parts of the running game this plays with: { scene, camera, renderer, terrain, post, weather, moon, ambient, heavens, grounds,
   * crows, halls, hallView, fires }, and what it asks of it: `stand(room)`, `go(x, z)` to have the town drawn round a place, `raise(add)` to put up the
   * mended Church Street, `tick(dt, dawn)` for everything that moves in the town by itself, and `globe()` for what the snow globe is made of.
   */
  constructor({ town, base, items, low = false, calm = false }) {
    expectSunshine(); this.eye = town.camera.clone(); this.eye.layers.set(0); // the shaders are made ready for the town, though the player is still in the red room
    Object.assign(this, { town, low, calm, on: false, t: 0, white: 1, day: 0, times: TIMES, shot: null, beat: null, camera: town.camera, scene: town.scene, onSound: null });
    this.thaw = new Thaw(town); this.flyers = new Flyers({ butterflies: low ? 16 : 40, birds: low ? 0 : 2, petals: low ? 80 : 260, calm }); this.flyers.group.visible = false; town.scene.add(this.flyers.group); this.flocks = []; this.said = new Set();
    this.party = new Celebration({ base, items, height: (x, z) => town.terrain.height(x, z), low, calm }); this.loaded = this.build(base).catch((e) => { console.warn('The full ending is not all there:', e); });
  }

  /** Everything it needs, a piece at a time, while the player looks round the red room. Whatever cannot be fetched is left out. */
  async build(base) {
    const { town } = this, rest = () => new Promise((r) => setTimeout(r)), kept = (p, what) => p.catch((e) => console.warn(`${what}:`, e));
    const fetched = [...['butts', 'crofts', 'fayre'].map((id) => town.grounds.build(id)), kept(this.party.load().then(() => { const g = this.party.group; g.traverse((o) => { for (const m of [o.material].flat()) if (m) appears(m); }); g.visible = false; town.scene.add(g); }), 'Nobody has come to the fair'), kept(Crowd.load(base, { max: this.low ? 48 : 116, shadows: true }).then((c) => { this.crowd = c; c.group.visible = false; town.scene.add(c.group); }), 'Nobody has come to town')];
    for (const _ of town.raise((o, when) => mark(o, when))) await rest();
    await rest(); this.globe(); await Promise.all(fetched); const fair = town.grounds.places.fayre; if (fair) { this.ruin = town.grounds.group.children.filter((o) => o.userData.place === 'fayre'); for (const o of this.ruin) mark(o, 1); }
    { const { lake } = town.terrain, half = this.model.day.scene; // the fair in its field, and somebody waving from the lake, both small enough to stand on a fingernail
      this.fair = new NewFair({ height: (x, z) => town.terrain.height(x, z), low: true, calm: this.calm, far: true }); half.add(this.fair.group); let best = null; for (let i = 0; i < 300; i++) { const x = mix(lake.x0, lake.x1, noise(i, 81)), z = mix(lake.z0, lake.z1, noise(i, 82)), k = lake.signed(x, z) + 0.06 * Math.hypot(x - 20, z + 190); if (!best || k < best.k) best = { x, z, k }; }
      this.arm = new Jolly({ base, far: true, size: 4.2, calm: this.calm }).place(best.x, lake.y, best.z); half.add(this.arm.group); await this.arm.loaded; }
    await town.renderer.compileAsync(this.model.scene, this.lens);
  }

  // --- the parts

  /** The town in its globe as it is once it is free, with everybody out in it, and the glass in pieces round it. */
  globe() {
    const { town, low } = this, all = town.globe(), m = (this.model = new Title({ ...all, trees: all.trees.filter((t) => FIELD.every((c) => Math.hypot(t.x - c.x, t.z - c.z) > c.r)), home: { x: 0, z: 0, yaw: 0 }, renderer: town.renderer, ruin: false, low })); this.lens = new THREE.PerspectiveCamera(30, 1, 0.02, 120); m.on = false; m.u.uPetals.value = 1; for (const o of m.panels) o.visible = false; /* the lit windows of the room are far off and blurred: behind the glass one is only a box */
    this.shards = new Shards({ ...GLOBE, blow: V(0.35, 0.55, 0.8), calm: this.calm }); m.scene.add(this.shards.mesh);
    const n = low ? 260 : 900, at = [], col = [], c = new THREE.Color(); this.folk = Array.from({ length: n }, (_, i) => { const k = noise(i, 401), off = (noise(i, 402) - 0.5) * 7; if (i % 3 === 0) { const [x, z] = MIDWAY.at(-4 + 90 * k, off * 3); return { x, z, dx: MIDWAY.on[0], dz: MIDWAY.on[1], w: noise(i, 403) }; } const [street, long] = i % 3 === 1 ? ['church', 215] : noise(i, 405) > 0.4 ? ['broad', 170] : ['high', 185], p = along(street, 4 + k * long); return { x: p.x - p.dz * off, z: p.z + p.dx * off, dx: p.dx, dz: p.dz, w: noise(i, 403) }; });
    for (let i = 0; i < n; i++) { at.push(0, 0, 0); c.set(HATS[i % HATS.length]); col.push(c.r, c.g, c.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); this.dots = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.042, vertexColors: true })); this.dots.frustumCulled = false; m.scene.add(this.dots);
    this.free = Array.from({ length: low ? 3 : 6 }, (_, i) => { const a = i * 1.047 + 0.4, f = new Flock({ x: Math.cos(a) * 2.2, y: 0.6, z: Math.sin(a) * 2.2 }, { x: Math.cos(a), z: Math.sin(a) }, low ? 40 : 90, 1.6); m.scene.add(f.group); return f; });
  }

  /** Have the town drawn round the place of the `n`th shot, while something else is still on the screen. */
  go(n) { const next = SHOTS.slice(n).find((s) => PLACES[s.place]); if (!next || next.place === this.at) return; this.at = next.place; const [x, z] = PLACES[next.place].sun; this.town.go(x, z); }

  // --- the show

  begin() { this.on = true; this.t = 0; this.white = 1; this.at = null; this.go(0); }

  /** Changes of scene. All of it happens while the screen is white. */
  cut(s) {
    const { town } = this, was = this.shot; this.shot = s; this.thaw.clear(); this.flyers.group.visible = false; if (was?.kind === 'fair') this.party.group.visible = false;
    if (this.crowd) { this.crowd.group.visible = false; this.crowd.clear(); this.coming = []; }
    if (s.kind === 'flower') { const p = PUZZLES[s.place]; this.room = town.hallView.enter(p, false, { alive: false, open: true }); this.o = town.halls.origin(p); town.stand(this.room); this.drawn = 0; this.bloomed = town.hallView.bloom; return; }
    if (was?.kind === 'flower' || !was) town.stand(null);
    if (s.kind === 'globe') return; this.go(SHOTS.indexOf(s)); town.settle(...PLACES[s.place].sun, PLACES[s.place].high); this.flyers.mid = null;
    if (s.kind === 'field') this.muster(s.place); else { this.coming = comers(s.place, this.low); if (this.crowd) this.crowd.group.visible = true; } if (s.kind === 'fair') this.party.group.visible = true;
  }

  /** The scarecrows of a field, back on their poles, each with its flock. */
  muster(field) {
    const { burst, aim, sun } = PLACES[field], [x, , z] = aim[0]; this.straw = this.town.crows.list.filter((q) => q.field === field && Math.hypot(q.x - x, q.z - z) < 45).sort((a, b) => Math.hypot(b.x - x, b.z - z) - Math.hypot(a.x - x, a.z - z)).map((q, i) => {
      this.town.crows.back(q); q.gone = false; const f = new Flock(q, { x: Math.sin(i * 2.4) * 0.8, z: 0.6 }, this.low ? 46 : 130, 1.25); this.town.scene.add(f.group); this.flocks.push(f); return { q, f, at: burst.from + i * burst.step }; }); this.thaw.spread(...sun, 0);
  }

  /** `aspect`: of the picture, `height`: how many pixels tall it is. */
  update(dt, aspect, height) {
    if (!this.on) return; const { town } = this, t = (this.t += dt), s = shotAt(t), c = this.camera; if (s !== this.shot) this.cut(s); const at = t - s.from, k = Math.min(1, at / (s.to - s.from)); this.white = white(t); this.day = s.kind === 'flower' ? 0 : 1;
    this.sounds(t, s, at); if (s.kind === 'globe') { this.whole(dt, t, aspect, height); return; }
    c.aspect = aspect; c.near = 0.08;
    if (s.kind === 'flower') { this.flower(dt, s, at, k, height); return; }
    const v = view(s.place, this.calm ? k * 0.5 : k, aspect < 0.8), y = town.terrain.height(v.x, v.z), ty = town.terrain.height(v.tx, v.tz), { dawn, far } = sunrise(s.place, at), scale = height / (2 * Math.tan((c.fov * Math.PI) / 360));
    c.fov = (PLACES[s.place].fov || 60) + (aspect < 1 ? 18 : 0); c.position.set(v.x, y + v.y, v.z); c.up.set(0, 1, 0); c.lookAt(v.tx, ty + v.ty, v.tz); c.updateProjectionMatrix(); c.updateMatrixWorld();
    town.tick(dt, dawn); this.thaw.light(dawn, town.moonlight(), PLACES[s.place].fill); this.thaw.spread(...PLACES[s.place].sun, far); this.day = dawn; const sun = V().copy(town.moon.position).sub(town.moon.target.position).normalize();
    if (s.kind === 'field') for (const o of this.straw) { const age = at - o.at; o.q.gone = age > 0.12; o.f.update(age, sun, 0.4 + 0.6 * dawn); }
    if (this.crowd && s.kind !== 'field') { while (this.coming.length && this.coming.some((p) => p.at < at)) this.enter(this.coming.splice(this.coming.findIndex((p) => p.at < at), 1)[0]); this.crowd.beat = this.beat; this.crowd.update(dt, c); }
    if (s.kind === 'fair') { this.party.beat = this.beat; this.party.update(at, dt, c); this.party.bustle.bulbs.visible = at > 3.2; }
    this.flyers.group.visible = dawn > 0.6 && s.kind !== 'field'; if (this.flyers.group.visible) this.flyers.update(60 + t, dt, c, scale, { day: 1, glow: 0, night: 0, sun: town.moon });
    if ((this.shade = (this.shade || 0) + dt) > (this.low ? 0.2 : 0.045)) { this.shade = 0; town.moon.shadow.needsUpdate = true; }
  }

  /** Somebody comes: out of a door, or in at the gate. */
  enter({ move, from: [x, z], path, then }) {
    const height = (a, b) => this.town.terrain.height(a, b), face = Math.atan2(path[0][0] - x, path[0][1] - z); this.crowd.walk(this.crowd.add({ who: move === 'skip' ? 'child' : ['woman', 'man'], move, x, z, y: height(x, z), face }), path, { height, then, gait: move });
  }

  /** A posy on its table, from dead to in bloom, with the curtains of its own room behind it. */
  flower(dt, s, at, k, height) {
    const { town, o, camera: c } = this, h = life(at), u = town.hallView.motes.material.uniforms, a = (this.calm ? 0.12 : 0.34) * (k - 0.5) * (s.place % 2 ? -1 : 1), far = mix(1.75, 1.2, smooth(0, 1, k)), y = o.y + TABLE.h + 0.42, z = o.z - LOBBY.size / 2;
    c.fov = c.aspect < 1 ? 52 : 40; c.position.set(o.x + Math.sin(a) * far, y + mix(0.42, 0.2, k), z + Math.cos(a) * far); c.up.set(0, 1, 0); c.lookAt(o.x, y - 0.03, z); c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (h !== this.drawn && (h === 1 || (this.wait = (this.wait || 0) + dt) > (this.low ? 0.06 : 0.03))) { this.wait = 0; this.drawn = h; town.hallView.posy(PUZZLES[s.place].flower).set(h); town.hallView.light.key.shadow.needsUpdate = true; }
    town.inside(dt); u.uRise.value = smooth(0, 0.5, at); u.uBurst.value = smooth(2.1, 3, at); this.bloomed.power = 0.7 * smooth(0.1, 1, at) + 1.4 * Math.exp(-(((at - 2.2) / 0.35) ** 2)); this.thaw.dawn = 0; 
  }

  /** The globe: from close over the roofs, back until all of it is there, and then the glass. */
  whole(dt, t, aspect, height) {
    const m = this.model, c = this.lens, k = pulled(t), age = t - TIMES.shatter, wide = aspect > 1.15, close = smooth(0.8, 11, age), far = Math.min(60, Math.max(5.5, wide ? 6.0 / (aspect * 0.62) : 6.1 / aspect) / Math.tan(Math.PI / 12)) * (1 - (wide ? 0.45 : 0.7) * close); m.update(0, t, aspect, 30, height); this.fair?.update(t, 1 / 60, height * 0.02); this.arm?.update(t, { x: 20, z: 400 });
    const a = 0.5 - 0.3 * k + (this.calm ? 0.004 : 0.012) * (t - TIMES.globe), lift = mix(0.62, 0.3, k) + 0.1 * close, d = Math.exp(mix(Math.log(2.1), Math.log(far), k)), aim = m.at(30, 0, -60).lerp(V(0, 1.75 - 0.7 * close, 0), smooth(0, 0.8, k));
    c.fov = 30; c.aspect = aspect; c.near = 0.05; c.clearViewOffset(); c.position.set(Math.sin(a) * Math.cos(lift), Math.sin(lift), Math.cos(a) * Math.cos(lift)).multiplyScalar(d).add(aim); c.up.set(0, 1, 0); c.lookAt(aim); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const p = this.dots.geometry.attributes.position; this.folk.forEach((f, i) => { const go = 2.5 * Math.sin(t * (0.25 + 0.3 * f.w) + f.w * 40), x = f.x + f.dx * go, z = f.z + f.dz * go, q = m.at(x, m.level(x, z), z); p.setXYZ(i, q.x, q.y + 0.018 + 0.008 * Math.abs(Math.sin(t * 5 + f.w * 30)), q.z); }); p.needsUpdate = true;
    this.shards.update(cracked(t), age); for (const o of m.panes) o.visible = age < 0; const sun = V(6, 9, 5).normalize(); this.free.forEach((f, i) => f.update((age - 0.15 - i * 0.5) * 0.62, sun)); m.look(0, 1 - smooth(0.2, 6, age)); m.dome.position.copy(c.position).setY(0);
  }

  /** Whatever is heard once: `onSound(name, ...)`, one of ShowSounds' own. */
  sounds(t, s, at) {
    const once = (id, when, ...what) => { if (t >= when && t < when + 1 && !this.said.has(id)) { this.said.add(id); this.onSound?.(...what); } }; if (s.kind === 'flower') once(`f${s.place}`, s.from + 0.4, 'flower', s.place, (s.place - 2) * 0.2);
    if (s.kind === 'field') { once(`b${s.place}`, s.from + 0.7, 'bloom', 0); this.straw.forEach((o, i) => once(`w${s.place}${i}`, s.from + o.at, 'wings', Math.max(-1, Math.min(1, (o.q.x - PLACES[s.place].sun[0]) / 12)))); }
    if (s.kind === 'fair' || s.kind === 'street') { once(`b${s.place}`, s.from + 0.7, 'bloom', 0); once(`c${s.place}`, s.from + 5, 'cheer', 0.3); once(`d${s.place}`, s.from + 9.5, 'cheer', -0.3); }
    if (s.kind === 'globe') { CRACKS.forEach((when, i) => once(`k${i}`, when, 'crack', [0.3, 0.1, -0.1][i])); once('go', TIMES.shatter, 'shatter'); }
    const open = PLACES[s.place] && s.kind !== 'flower'; this.level = { thaw: open ? Math.max(0, smooth(0.8, 2.5, at) - 0.7 * smooth(5, 9, at)) : 0, crowd: s.kind === 'fair' || s.kind === 'street' ? smooth(2.5, 7, at) : s.kind === 'globe' ? 0.35 * (1 - smooth(60, 66, t)) + 0.5 * smooth(72.6, 76, t) : 0 };
  }

  /** What the picture is multiplied by. */
  get exposure() { return this.shot?.kind === 'globe' ? this.model.exposure : this.thaw.exposure; }
  /** The picture. */
  draw(post, clock) { if (this.shot?.kind === 'globe') { post.final.uniforms.uJoy.value = 1; post.portrait(this.model.scene, this.lens, clock); } else post.render(this.town.scene, this.camera); }

  dispose() {
    this.on = false; this.thaw.clear(); this.town.stand(null); for (const f of this.flocks) f.dispose(); for (const o of this.town.crows.list) o.gone = false; for (const g of [this.flyers.group, this.party.group, this.crowd?.group]) g?.removeFromParent(); this.party.dispose(); this.fair?.dispose(); this.arm?.dispose(); this.model?.dispose();
  }
}
