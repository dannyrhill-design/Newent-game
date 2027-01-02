import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.js';
import { lift, LIFT } from './build/lift.js';
import { lit, ROOM_LAYER } from './fx/pub.js';
import { shimmer } from './build/shimmer.js';
import { grave, lift as warning, ready as almost, sees as boom } from './catacombs/files/sound/voices.json';
import graveUrl from './catacombs/files/sound/grave.mp3?url';
import boomUrl from './catacombs/files/sound/sees.mp3?url';
import readyUrl from './catacombs/files/sound/ready.mp3?url';
import liftUrl from './catacombs/files/sound/lift.mp3?url';
import assistantUrl from './catacombs/files/characters/lift-assistant.glb?url';

/**
 * The way down to the catacombs, as far as this game goes. There is only a wall at the end of the Coffin Maker's until you have
 * the glass eye. Then a doorway shimmers there that nobody can touch, and somebody behind it says where to go; and once the grave has
 * been read, it stands there for good. So: the grave of the Vile One, the great doorway; the lift behind it, and its assistant; and the choice. The catacombs are a page of their own
 * (catacombs.html, src/catacombs/), so nothing of theirs is fetched until the lift opens.
 */
const LINES = { boom: { ...boom, url: boomUrl }, grave: { ...grave, url: graveUrl }, lift: { ...warning, url: liftUrl }, ready: { ...almost, url: readyUrl } }, BACK = 'newent-from-below', SILL = [0, 0.3692, -18.5], OPEN = 6;
export const VILE = 'vile-one', BELOW = 'doors-below'; // what is kept once you have read the stone, and once you have opened the doors
const IN = new THREE.Vector3();

/** A voice's words, a sentence at a time: [from, text]. */
export const sentences = ({ words }) => { const out = []; for (const [t, w] of words) { const last = out.at(-1); if (!last || /[.!?]$/.test(last[1])) out.push([t, w]); else last[1] += ` ${w}`; } return out; };

/** How you came back from below, if you have just done so: 'left', 'failure' or 'triumph'. Told once. */
export function fromBelow() { try { const how = sessionStorage.getItem(BACK); sessionStorage.removeItem(BACK); return how; } catch { return null; } }

export class WayBelow {
  /** `eye()`: has the player the glass eye? Without it the grave says nothing. `where()`: where the player stands. `hold(on)`: keep the player still, and give them the mouse. `leave`: go to the other page. */
  constructor({ actions, eye, where, physics, shops, sound, ui, mats, stone, hold, leave, renderer, scene, camera }) {
    Object.assign(this, { eye, where, physics, shops, sound, ui, mats, hold, leave, renderer, scene, camera, shop: shops.all.coffins, state: 'shut', k: 0, veil: 0, saying: null, takes: new Map(), actions });
    actions.add({ id: VILE, at: stone, size: 0.55, reach: 1.9, when: eye, does: 'Read the red gravestone', run: () => { this.wake(); } });
    actions.add({ id: 'vile-blank', at: stone, size: 0.55, reach: 1.9, when: () => !eye(), does: 'Look at the red gravestone', says: 'Red stone, and not a word on it. Or none that your eyes can see.' });
    const gates = this.shop.fit.more.find((a) => a.name === 'gates');
    actions.add({ id: 'shop-coffins-gates', at: () => shops.at('coffins', gates), size: gates.size, reach: 1.9, when: () => this.inside && this.known && this.state === 'shut', does: 'Open the great doors', run: () => this.open() });
  }

  /** How much of the doorway there is: 'none', 'ghost' or 'real'. */
  get door() { return this.known ? 'real' : this.eye() ? 'ghost' : 'none'; }
  /** Show as much of it as there is, and let it stop you, and light the floor in front of it, only once it is really there. */
  show(dt) {
    const { shop } = this, { door } = this; if (!shop.ready) return; if (!this.parts) { this.parts = []; shop.group.traverse((o) => { if (o.isMesh && (/^(bronze|gates)$/.test(o.material.name) || /^gate-/.test(o.parent.name))) this.parts.push({ o, own: o.material }); }); const at = shop.fit.solids.findIndex(([x0, x1, z0]) => x0 < -2 && x1 > 2 && z0 < -18); this.block = this.stop = shop.solids[at]; this.red = shop.lamps.find((l) => l.pulse); { const x = shop.group.position.x, z = shop.group.position.z, P = (a, b, c, d) => new THREE.Plane(new THREE.Vector3(a, b, c), d), g = shop.group.getObjectByName('coffins'), slit = []; g?.traverse((o) => { if (o.isMesh && o.parent === g && o.material.name === 'glow') slit.push(o); }); this.renderer.localClippingEnabled = true; this.slits = slit.map((o) => { const own = o.material, shut = Object.assign(own.clone(), { name: 'glow', clippingPlanes: [P(0, 0, 1, -(z - 16.7)), P(1, 0, 0, -(x + 2.6)), P(-1, 0, 0, x - 2.6)], clipIntersection: true }); return { o, own, shut }; }); } /* the light that comes from under the doors */ this.burns = this.red?.power; }
    if (door !== this.shown) {
      this.shown = door; this.gleam ??= shimmer(); for (const p of this.parts) { if (p.o.material !== this.gleam) p.own = p.o.material; p.o.visible = door !== 'none'; p.o.material = door === 'ghost' ? this.gleam : p.own; p.o.castShadow = door === 'real'; }
      if (door === 'real') this.block ??= this.physics.addBox(this.stop); else if (this.block) { this.physics.removeBox(this.block); this.block = null; } for (const { o, own, shut } of this.slits) o.material = door === 'real' ? own : shut; if (this.red) this.red.power = door === 'real' ? this.burns : 0; if (this.shops.light.room === shop) { this.shops.light.place(); this.shops.light.key.shadow.needsUpdate = true; }
    }
    if (door !== 'ghost' || !this.inside) { this.hinted = false; return; }
    this.gleam.uniforms.uT.value += dt; const g = shop.group.position, p = this.physics && this.where(), d = Math.hypot(p.x - g.x, p.z - (g.z + SILL[2])); this.gleam.uniforms.uK.value = 0.24 + 0.4 * Math.max(0, Math.min(1, (11 - d) / 7));
    if (d < 6.5 && !this.hinted) { this.hinted = true; this.rumble(0.7, 3); this.say('ready'); }
  }

  get known() { return this.actions.done.has(VILE); }
  get inside() { return this.at?.() === 'coffins'; }

  rumble(loud = 1, long = 2.6) { const { sound } = this; if (sound.ctx) sound.close(() => sound.burst(sound.brown, 'lowpass', 140, 40, loud, long, 0, 0.5)); }

  /** Somebody can read it, and he knows: a voice from under the ground first, and then the warning. */
  async wake() { this.rumble(1.5, 4); if (await this.say('boom')) this.say('grave'); }

  /** Read a line aloud, with its words under the picture. Resolves when it is over, whether or not it could be heard: true if it got to its end. */
  async say(name, begun) {
    this.hush(); const line = LINES[name], mine = (this.saying = { lines: sentences(line), t: 0, long: line.length }), { ctx, cabinet } = this.sound, over = new Promise((f) => { mine.done = f; });
    if (ctx) {
      if (!this.takes.has(name)) this.takes.set(name, fetch(line.url).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch((e) => { this.takes.delete(name); console.warn(e); }));
      mine.waiting = true; const take = await this.takes.get(name); mine.waiting = false; if (this.saying !== mine) return over;
      if (take) { const s = ctx.createBufferSource(); s.buffer = take; s.connect(cabinet); s.start(); mine.source = s; this.sound.game(true, 0.22); }
    }
    begun?.();
    return over;
  }
  hush(whole = false) { const s = this.saying; if (!s) return; this.saying = null; try { s.source?.stop(); } catch { /* it is over */ } this.ui.caption(''); this.sound.game(false); s.done(whole); }

  /** Make the lift, once; the assistant comes when the file is here. */
  async ready() {
    return (this.made ??= (async () => {
      const { group, gate, hand } = lift(this.mats), { shop, renderer, scene, camera } = this; Object.assign(this, { group, gate, hand }); group.position.set(...SILL); group.visible = false;
      const eye = camera.clone(); eye.layers.set(ROOM_LAYER); const put = (o) => o.traverse((m) => { m.layers.set(ROOM_LAYER); });
      const come = fetch(assistantUrl).then((r) => { if (!r.ok) throw new Error(`The assistant: ${r.status}`); return r.arrayBuffer(); }).then((b) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b, '')).then(({ scene: body, animations }) => {
        const seen = new Map(); body.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; if (!seen.has(o.material)) seen.set(o.material, lit(o.material)); o.material = seen.get(o.material); }); const { x, z, turn } = LIFT.stands; body.position.set(x, 0, z); body.rotation.y = turn; this.mixer = new THREE.AnimationMixer(body); this.moves = Object.fromEntries(animations.map((a) => [a.name, this.mixer.clipAction(a)])); for (const once of ['talk', 'bow']) if (this.moves[once]) Object.assign(this.moves[once], { loop: THREE.LoopOnce, clampWhenFinished: true }); this.moves.idle?.play(); group.add(body); put(body);
      }).catch((e) => { console.warn(e); });
      put(group); this.cut(shop.group); shop.group.add(group); shop.group.updateMatrixWorld(true); for (const l of LIFT.lamps) { const lamp = { ...l, x: shop.group.position.x + SILL[0] + l.x, y: shop.up + SILL[1] + l.y, z: shop.group.position.z + SILL[2] + l.z, power: 0, full: l.power }; (this.lamps ??= []).push(lamp); shop.lamps.push(lamp); } if (this.shops.light.room === shop) this.shops.light.place();
      await come; group.visible = true; await renderer.compileAsync(shop.group, eye, scene).catch(() => {}); group.visible = this.k > 0;
    })());
  }

  /** The end wall runs on behind the doors. Leave out of the picture whatever part of it fills the doorway. */
  cut(room) {
    const { x, y, z } = room.position, half = LIFT.w / 2, low = y + SILL[1], P = (a, b, c, d) => new THREE.Plane(new THREE.Vector3(a, b, c), d);
    // a point is left out where it lies behind every one of these
    const planes = [P(1, 0, 0, -(x + half)), P(-1, 0, 0, x - half), P(0, 1, 0, -(low + LIFT.tall)), P(0, -1, 0, low), P(0, 0, 1, -(z + SILL[2] + 0.12))]; this.renderer.localClippingEnabled = true;
    const skip = new Set(); room.traverse((o) => { if (/^gate-/.test(o.name)) o.traverse((c) => skip.add(c)); });
    const cut = new Map(); room.traverse((o) => { if (!o.isMesh || skip.has(o) || o.isInstancedMesh) return; o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.min.z > SILL[2] + 0.12) return; if (!cut.has(o.material)) { const m = o.material.clone(); Object.assign(m, { clippingPlanes: planes, clipIntersection: true, onBeforeCompile: o.material.onBeforeCompile, customProgramCacheKey: o.material.customProgramCacheKey }); cut.set(o.material, m); } o.material = cut.get(o.material); });
  }

  /** The light that falls on the doors would be far too much for what is behind them. */
  dim() { const { key } = this.shop; this.bright ??= key.power; key.power = this.bright * (1 - 0.9 * Math.min(1, this.k * 1.6)); }

  swing() { for (const g of ['gate-left', 'gate-right']) this.shop.movers.toggle(g); this.rumble(1.6, 5.5); if (this.sound.ctx) this.sound.close(() => { this.sound.creak(-0.3); setTimeout(() => this.sound.ctx && this.sound.close(() => this.sound.creak(0.3)), 1700); }); }

  async open() {
    if (this.state !== 'shut') return; this.actions.done.add(BELOW); this.actions.keep(); this.state = 'waiting'; this.hold(true, false); await this.ready(); this.ahead(); if (this.state !== 'waiting') return; this.state = 'opening'; this.t = 0; this.group.visible = true; this.swing();
  }

  /** The start of the other page, so that it is there when you arrive. Browsers keep it for a while. */
  ahead() { if (this.asked) return; this.asked = true; const l = document.createElement('link'); l.rel = 'prefetch'; l.href = this.address; document.head.append(l); }
  get address() { return new URL('catacombs.html', location.href.split(/[?#]/)[0]).href; }

  move(name) { const to = this.moves?.[name]; if (!to || to === this.moving) return; const from = this.moving || this.moves.idle; to.reset().play(); if (from && from !== to) to.crossFadeFrom(from, 0.3); this.moving = to; }

  async speak() {
    this.state = 'speaking'; this.move('bow'); await this.pause(3.2); if (this.state !== 'speaking') return; await this.say('lift', () => this.move('talk')); // her lips are made to this recording
    if (this.state !== 'speaking') return; this.move('idle'); this.state = 'asking'; this.hold(true, true);
    this.ui.ask('Going down?', 'Below, you serve The Forsaken. There is no way back to Newent Above until it is finished.', 'Continue Below', 'Stay Above', (yes) => { if (this.state !== 'asking') return; if (yes) try { sessionStorage.setItem('newent-going-down', '1'); } catch { /* then there is a front page in between */ } yes ? this.down() : this.stay(); });
  }
  pause(s) { return new Promise((f) => { this.wait = { s, f }; }); }

  stay() { this.state = 'shutting'; this.t = 0; this.hold(false); this.swing(); this.ui.note('The doors close. The lift will wait.'); }

  down() { this.state = 'down'; this.t = this.sunk = 0; this.from = null; this.move('bow'); this.rumble(1.8, 3.5); this.hold(true, false); }

  /** Whatever it was doing, stop: the town is starting again. */
  reset() { this.hush(); this.wait = null; if (this.state === 'asking') this.ui.ask(null); this.state = 'shut'; this.k = this.veil = this.sunk = 0; this.from = null; if (this.group) this.group.position.y = SILL[1]; for (const g of ['gate-left', 'gate-right']) { const o = this.shop.movers?.opens[g]; if (o) { o.want = 0; o.k = 0.001; } } if (this.group) this.group.visible = false; for (const l of this.lamps || []) l.power = 0; this.dim(); }

  update(dt) {
    this.show(dt); const s = this.saying; if (s && !s.waiting) { s.t += dt; if (s.t > s.long + 0.4) this.hush(true); else this.ui.caption(s.lines.findLast(([t]) => t <= s.t + 0.05)?.[1] ?? ''); }
    if (this.wait && (this.wait.s -= dt) <= 0) { const { f } = this.wait; this.wait = null; f(); }
    if (this.known && this.inside && this.shop.ready && !this.made) this.ready(); // it is found and you are in the room: have everything there before the doors are touched
    if (this.state === 'shut' || !this.group) return; this.mixer?.update(dt); this.t += dt; const leaf = this.shop.movers.opens['gate-left'];
    if (leaf.k !== leaf.want) this.shops.light.key.shadow.needsUpdate = true; this.k = leaf.k; this.dim(); for (const l of this.lamps) l.power = l.full * Math.min(1, this.k * 2.5) * (1 - this.veil);
    if (this.state === 'opening') { this.gate(Math.max(0, Math.min(1, (this.t - OPEN + 1.5) / 1.8))); if (this.t > OPEN + 0.5) this.speak(); }
    if (this.state === 'shutting') { this.gate(Math.max(0, 1 - this.t / 1.6)); if (leaf.k === 0) { this.state = 'shut'; this.group.visible = false; } }
    if (this.state === 'down') { // in, about face, the gate, and away
      this.gate(Math.max(0, Math.min(1, 1 - (this.t - 2.6) / 1.4))); const k = Math.max(0, Math.min(1, (this.t - 4) / 2.6)); this.sunk = 1.6 * k * k; this.group.position.y = SILL[1] - this.sunk; this.hand.rotation.z = 1.35 - 2.7 * k; this.veil = Math.max(0, k * 1.6 - 0.6); if (k === 1) { this.state = 'gone'; this.leave(this.address); }
    }
  }

  /** The eye is carried into the lift, and turned to face the doors. Call it after the player has set the camera. */
  carry(camera) {
    if (this.state !== 'down' && this.state !== 'gone') return; const ease = (q) => { const v = Math.max(0, Math.min(1, q)); return v * v * (3 - 2 * v); }, { x, z } = this.shop.group.position, go = ease(this.t / 2), turn = ease((this.t - 0.9) / 1.7), from = (this.from ??= { at: camera.position.clone(), yaw: Math.atan2(-camera.matrix.elements[8], -camera.matrix.elements[10]) });
    const yaw = from.yaw + (0 - from.yaw) * turn; camera.position.lerpVectors(from.at, IN.set(x + 0.35, this.shop.up + SILL[1] + 1.62, z + SILL[2] - 2.1), go); camera.position.y -= this.sunk; camera.rotation.set(-0.03, Math.PI + yaw, 0, 'YXZ'); // yaw is which way it looks, so 0 is out through the doors
  }
}
