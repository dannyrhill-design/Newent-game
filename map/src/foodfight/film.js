import * as THREE from 'three';
import { Batch } from '../build/batch.js';
import { doner, kebab } from '../build/kebab.js';
import { Wound } from '../fx/wound.js';
import { INSIDE, KEBAB, STAND } from '../world/kebab.js';
import { AT, BEAT, CAST, FPS, FRAMES, LONG, picture } from './film-cut.js';
import { GUESTS, dances, makeGuest } from './film-people.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BackView, shows } from '../fx/back-view.js';
import { coarser } from './clay.js';
import { DJ, STAR } from './dj.js';
import { Forsaken } from './forsaken.js';
import { HALL, STARTS } from './hall.js';
import { Figure } from './people.js';
import { Room } from './room.js';
import { LIGHT, sharper } from './toon.js';

/**
 * Plays the film of the way into the Food Fight and writes down everything that moves, for Blender to draw (films/food-fight).
 * Not part of the game. People move fifteen times a second, as in a drawn film; the camera thirty.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, STEP = 2, dt = STEP / FPS, V = (...a) => new THREE.Vector3(...a);
Math.random = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const q = new URLSearchParams(location.search), FAST = q.has('fast'); sharper(FAST ? 1 : 3); coarser(FAST ? 1.3 : 0.62); Batch.finer = 2;
const film = (window.film = { AT, FRAMES, LONG, STEP, picture });

/* --- the shop --- */
const shop = new THREE.Group(), lamps = []; {
  const b = new Batch(), lamp = (x, y, z, c, power, reach, o = {}) => { lamps.push({ x, y, z, c, power, reach, ...o }); }; const site = { solid() {}, room() {}, local: new THREE.Matrix4() }; b.frame(site.local); film.key = kebab(b, site, KEBAB, lamp);
  const mats = new Proxy({}, { get: (_, k) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.userData.kind = `batch:${String(k)}`; return m; }, has: () => true }); const g = b.build(mats); g.name = 'shop'; for (const m of g.children) m.material.userData.kind ??= `batch:${m.name}`; shop.add(g);
  film.spits = [[-1.7, -0.11], [-0.55, 0.11]].map(([x], i) => { const d = doner(mats, 0.95, 3 + i * 4); d.position.set(x, 1.14, -KEBAB.d + 0.42); shop.add(d); return d; });
}
const wound = new Wound(shop, { x: 0, y: 0, z: 0 }, lamps, FAST ? { low: true } : {});
/* the game's own two people: the man behind the counter, and you from behind. Skin and bones: Blender bends them from the bones written down here */
const fine = new GLTFLoader(), man = await fine.loadAsync('/film-people/man.glb'), me = await fine.loadAsync('/film-people/you.glb'), // made by films/food-fight/people.py, handed over by record.cjs
  server = { root: man.scene, clip: new THREE.AnimationMixer(man.scene) }, you = { root: me.scene, back: Object.assign(Object.create(BackView.prototype), { at: STAND, camera: { position: V(99, 0, 0) }, body: me.scene }) };
server.clip.clipAction(man.animations.find((a) => a.name === 'loop') || man.animations[0]).play(); shop.add(server.root, you.root); server.root.position.set(INSIDE.man.x, 0, INSIDE.man.z); you.root.position.set(STAND.x, 0, STAND.z); you.root.rotation.y = Math.PI; shop.updateMatrixWorld(true); you.back.pose(you.root);
const morph = (body, name, k) => body.traverse((m) => { const i = m.morphTargetDictionary?.[name]; if (i !== undefined) m.morphTargetInfluences[i] = k; }), bones = {}; for (const r of [server, you]) { r.skins = []; r.root.traverse((o) => { if (o.isSkinnedMesh) r.skins.push(o); }); }
server.update = (T, { point, say, grin, lean }) => { server.clip.setTime(4.6 + 2.6 * (0.5 - 0.5 * Math.cos(T * 0.42))); shows(server.root, point, T); morph(server.root, 'open', say); morph(server.root, 'grin', 0.75 * grin); morph(server.root, 'smile', 0.25 * (1 - grin)); morph(server.root, 'browup', 0.35 * grin); const q = (T * 0.31) % 1; morph(server.root, 'blink', q < 0.045 ? Math.sin((q / 0.045) * Math.PI) : 0); };
you.update = (T, turn) => you.back.update(T, true, turn);
/* --- the hall --- */
const hall = new THREE.Group(), room = new Room('/'), dj = new DJ(), him = new Forsaken(), cast = Object.fromEntries(CAST.map((id) => [id, new Figure(id)])); hall.add(room.group, dj.group, him.group, ...Object.values(cast).map((c) => c.root));
// the balcony's own dancers are for the game: these are drawn to be seen from near by
room.group.children.filter((o) => o.material?.defines?.DANCE).forEach((o) => { o.removeFromParent(); }); room.beams.concat(room.lasers, room.logos).forEach((o) => { o.userData.kind = 'light'; });
coarser(FAST ? 2 : 1.15); const moulds = Array.from({ length: FAST ? 3 : GUESTS }, (_, i) => makeGuest(i));
const copy = (r) => { const from = [], to = []; r.root.traverse((o) => from.push(o)); const root = r.root.clone(true); root.traverse((o) => to.push(o)); const at = (o) => to[from.indexOf(o)], limb = (l) => ({ s: l.s, a: at(l.a), b: at(l.b), h: at(l.h) }), face = (o) => { const n = at(o); n.userData = { on: 0, look: (i) => { n.userData.on = i; } }; return n; }; return { root, hip: r.hip, body: at(r.body), spine: at(r.spine), head: at(r.head), arms: r.arms.map(limb), legs: r.legs.map(limb), eyes: r.eyes.map(face), mouth: face(r.mouth) }; };
const guests = []; { const { hx, hz, deep, balcony } = HALL, spots = []; for (let z = -hz + 1.2; z < hz - 1; z += 1.02) for (const s of [-1, 1]) spots.push([s * (hx - deep + 0.66), z, -s * Math.PI / 2]); for (let x = -hx + 2.2; x < hx - 2; x += 1.02) for (const s of [-1, 1]) if (s > 0 || Math.abs(x) > 2.5) spots.push([x, s * (hz - deep + 0.66), s > 0 ? Math.PI : 0]); spots.forEach(([x, z, yaw], i) => { const r = copy(moulds[(i * 7 + Math.floor(i / 10)) % moulds.length]); r.root.position.set(x + 0.1 * Math.sin(i * 7), balcony, z + 0.1 * Math.cos(i * 5)); r.root.rotation.y = yaw + 0.3 * Math.sin(i * 3); r.root.scale.setScalar(0.96 + 0.12 * Math.abs(Math.sin(i * 11))); hall.add(r.root); guests.push(r); }); }

const beatAt = (t) => { if (t < AT.drop) return 0.35 * Math.max(0, Math.sin((t - AT.through) * 6.5)) ** 4; const k = ((t - AT.drop) / BEAT) % 1; return Math.exp(-k * 3.6); };
const speech = (t, from, long, seed) => (t < from || t > from + long ? 0 : clamp(0.5 + 0.5 * Math.sin(t * 23 + seed) * Math.sin(t * 9.7 + seed * 2) + 0.15));
let last = -1, aged = 0; const fighter = (id) => ({ x: STARTS[id][0], z: STARTS[id][1], yaw: STARTS[id][2], went: 0, speed: 5, hands: [], down: 0, safe: 0 }), fighters = Object.fromEntries(CAST.map((id) => [id, fighter(id)]));
/** Everybody where they are at step `j`. Steps come one after another. */
film.step = (j) => {
  const t = (j * STEP) / FPS, p = picture(Math.min(LONG, t + 0.001)); film.t = t; film.set = p.set; shop.visible = p.set === 'shop'; hall.visible = !shop.visible; const T = t + 3;
  if (p.set === 'shop') {
    const say = Math.max(speech(t, AT.no + 0.25, 1.1, 1), speech(t, AT.no + 1.6, 1.35, 2), speech(t, AT.wall, 2, 3), speech(t, AT.wall + 2.3, 2.2, 5), speech(t, AT.go, 1.5, 4)), red = t > AT.opened; server.update(T, { point: ease(AT.point, AT.point + 0.75, t) * (1 - ease(AT.turn + 3, AT.turn + 4, t)) + ease(AT.go - 0.5, AT.go + 0.2, t), say, grin: ease(4.5, 4.8, t) * (1 - ease(5.3, 5.6, t)) + ease(AT.go + 1.5, AT.go + 1.8, t) });
    you.update(T, ease(10.45, 11.3, t)); film.spits.forEach((d, i) => { d.rotation.y = t * (0.7 + 0.1 * i); });
    const cut = t < AT.pierce ? 0 : t < AT.cut ? 0.004 + 0.045 * ease(AT.pierce + 0.15, AT.cut, t) : 0.05 + 0.95 * clamp((t - AT.cut) / (AT.cutEnd - AT.cut)) + 0.045 * Math.sin(t * 5) * Math.sin(Math.PI * clamp((t - AT.cut) / (AT.cutEnd - AT.cut))) ** 2; film.bend = ease(AT.bend, AT.through, t); wound.update(t > AT.pierce ? dt : 0, T, { cut: t < AT.pierce ? 0 : Math.max(0.001, cut), gape: clamp((t - AT.open) / (AT.opened - AT.open)), bend: film.bend, poured: t < AT.flood ? 0 : t - AT.flood }, V(...p.at));
    you.root.visible = t < AT.walk && !['contender', 'hungry', 'flood', 'opening', 'bare', 'blade', 'cutting'].includes(p.shot);
  } else {
    const h = t - AT.through, beat = beatAt(t), club = ease(AT.drop - 0.1, AT.drop + 0.35, t) + (t < AT.drop ? 0.3 * ease(AT.dj - 0.15, AT.dj + 0.1, t) : 0), cheer = t < AT.crowd ? 0.35 : t < AT.dj ? 0.75 : t < AT.drop ? 0.45 : 1; room.follow = p.shot === 'hall' || p.shot === 'four' ? null : STAR; film.club = clamp(club); film.beat = beat; room.update(dt, T, film.club, beat, cheer); dj.update(dt, T, beat, t > AT.drop && t < AT.decks + 0.1);
    dj.him.update(0, T, beat, false, t < AT.drop ? 'decks' : t < AT.decks ? 'up' : t < AT.hero ? (t > AT.face + 2 * BEAT ? 'point' : 'decks') : 'up'); if (t > AT.lord && !film.amused) { film.amused = true; him.amuse(3); } him.update(dt, T, beat, cheer); guests.forEach((g, i) => dances(g, T, beat, cheer, i)); for (const id of CAST) { cast[id].update(dt, T, fighters[id], beat, 'taunt'); cast[id].root.visible = true; }
  }
  (shop.visible ? shop : hall).updateMatrixWorld(true); last = j;
};

/* --- writing it down --- */
const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const kindOf = (o) => { const m = o.material; if (o.userData.kind) return o.userData.kind; if (m.userData.kind) return m.userData.kind; const key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : ''; if (o === wound.screen) return 'static'; if (o === wound.grease) return 'grease'; if (o === wound.blade) return 'blade'; if (/newent-raw/.test(key)) return `flesh:${key.match(/raw-([\d.]+)/)[1]}`; if (/wall-skin/.test(key)) return 'skin'; if (/newent-eyes/.test(key)) return 'eyes'; if (m.uniforms?.uColour) return m.defines.MAP ? 'map' : 'cel'; return m.vertexColors ? 'wet' : 'plain'; };
const things = (film.things = []), geos = new Map(), maps = new Map(), pick = (tex) => { if (!maps.has(tex.source.uuid)) { maps.set(tex.source.uuid, film.maps.length); film.maps.push(tex); } return maps.get(tex.source.uuid); }; film.geos = []; film.maps = []; const deform = new Set();
for (const [set, g] of [['shop', shop], ['hall', hall]]) g.traverse((o) => {
  if (!o.isMesh) return; const m = o.material, kind = kindOf(o); if (!geos.has(o.geometry.uuid)) { geos.set(o.geometry.uuid, film.geos.length); film.geos.push(o.geometry); }
  const t = { o, set, kind, geo: geos.get(o.geometry.uuid), inst: o.isInstancedMesh ? o.count : 0, two: m.side === THREE.DoubleSide, colour: m.uniforms?.uColour ? m.uniforms.uColour.value.toArray() : m.color ? m.color.toArray() : [1, 1, 1], glow: m.uniforms?.uGlow?.value ?? 0, shine: m.uniforms?.uShine?.value ?? 0, map: -1, who: '' }; const tex = m.uniforms?.tMap?.value; if (tex?.image?.width) { t.map = pick(tex); t.repeat = tex.repeat.toArray(); if (m.uniforms.uA) t.inks = [m.uniforms.uA.value.toArray(), m.uniforms.uB.value.toArray(), m.uniforms.uK.value]; }
  for (let a = o; a; a = a.parent) { if (a === you.root) t.who = 'you'; if (a === server.root) t.who = 'server'; if (a === dj.group) t.who ||= 'dj'; if (a === him.group) t.who = 'lord'; for (const id of CAST) if (a === cast[id].root) t.who = id; } if (room.balls.some((q) => q === o.parent)) t.who = 'ball'; if (o.isSkinnedMesh) { t.kind = 'skinned'; t.skin = o.name || o.parent.name; t.maps = {}; for (const k of ['map', 'normalMap', 'roughnessMap']) { const x = m[k]; if (x) t.maps[k] = pick(x); } Object.assign(t, { alpha: m.alphaTest, clear: m.transparent, rough: m.roughness, metal: m.metalness, bump: m.normalScale?.x ?? 1 }); } if (o.userData.look) t.face = true; if (o === dj.smoke[0] || o === dj.smoke[1]) t.kind = 'smoke';
  if ([wound.halves[0].mesh, wound.halves[1].mesh, wound.slurry, wound.grease, wound.screen].includes(o)) { t.deform = true; deform.add(t); } things.push(t);
});
film.list = () => things.map(({ o, ...t }) => t);
film.lamps = lamps.map(({ x, y, z, c, power, reach, way, tv, fire }) => ({ x, y, z, c, power, reach, way: way || 0, tv: !!tv, fire: !!fire }));
film.geo = (i) => { const g = film.geos[i], a = g.attributes, uv = a.uv ? Float32Array.from(a.uv.array) : null, face = things.find((t) => t.geo === i && t.face); if (uv && face) { const on = face.o.userData.on || 0; for (let k = 0; k < uv.length; k += 2) uv[k] -= on / 4; } const out = { n: a.position.count, pos: b64(Float32Array.from(a.position.array)), idx: g.index ? b64(Uint32Array.from(g.index.array)) : null, nor: a.normal ? b64(Float32Array.from(a.normal.array)) : null, col: a.color ? b64(Float32Array.from(a.color.array)) : null, uv: uv ? b64(uv) : null }; const sk = things.find((t) => t.geo === i && t.o.isSkinnedMesh)?.o; if (sk) { const all = (q, c) => { const f = new Float32Array(q.count * c); for (let v = 0; v < q.count; v++) for (let k = 0; k < c; k++) f[v * c + k] = q.getComponent(v, k); return f; }, M = a.position; Object.assign(out, { pos: b64(all(a.position, 3)), nor: b64(all(a.normal, 3)), uv: b64(all(a.uv, 2)), col: null, joint: b64(all(a.skinIndex, 4)), weight: b64(all(a.skinWeight, 4)), bind: b64(Float32Array.from(sk.bindMatrix.elements)), morphs: (g.morphAttributes.position || []).map((q) => b64(all(q, 3))), names: Object.keys(sk.morphTargetDictionary || {}) }); }
  for (const k of ['aAt', 'aVein', 'aIris']) if (a[k]) out[k] = b64(Float32Array.from(a[k].array)); return out; };
film.map = (i) => { const t = film.maps[i]; let c = t.image; if (!c.toDataURL) { c = document.createElement('canvas'); c.width = t.image.width; c.height = t.image.height; c.getContext('2d').drawImage(t.image, 0, 0); } return { flip: t.flipY, url: c.toDataURL('image/png'), repeat: t.repeat.toArray(), wrap: t.wrapS === THREE.RepeatWrapping }; };
film.instances = (i) => { const o = things[i].o; return { m: b64(Float32Array.from(o.instanceMatrix.array)), c: o.instanceColor ? b64(Float32Array.from(o.instanceColor.array)) : null }; };
const seen = (o) => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; }, MOVING = new Set([wound.sinew, wound.balls, wound.stalks, wound.meatballs, ...wound.kinds]);
/** Everything at this step: for each thing of the set on show its matrix, whether it is seen and its look; then the moving crowds of small things; then what bends. */
film.record = () => {
  const mine = things.filter((t) => t.set === film.set), n = mine.length, mat = new Float32Array(n * 12), state = new Uint8Array(n * 2); mine.forEach((t, i) => { const e = t.o.matrixWorld.elements; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) mat[i * 12 + c * 3 + r] = e[c * 4 + r]; state[i * 2] = seen(t.o) ? 1 : 0; state[i * 2 + 1] = t.o.userData.on || 0; });
  const inst = [], bent = []; if (film.set === 'shop') { for (const [i, t] of things.entries()) { if (MOVING.has(t.o) && seen(t.o)) inst.push([i, b64(Float32Array.from(t.o.instanceMatrix.array))]); if (t.deform && seen(t.o)) { let P = t.o.geometry.attributes.position.array; if (t.o === wound.screen) { const B = film.bend, Tm = film.t + 3; if (B <= 0) continue; P = Float32Array.from(P); for (let k = 0; k < P.length; k += 3) { const r = P[k] ** 2 + (P[k + 1] - 0.5) ** 2, push = B * Math.exp(-r / 0.42); P[k + 2] = -0.95 * push - 0 + B * 0.05 * Math.sin(Math.sqrt(r) * 17 - Tm * 9) * Math.exp(-r); } } const s = new Int16Array(P.length); for (let k = 0; k < P.length; k++) s[k] = Math.max(-32767, Math.min(32767, Math.round(P[k] * 4000))); bent.push([i, b64(s)]); } } }
  const M = new THREE.Matrix4(), skins = {}; if (film.set === 'shop') for (const [who, r] of [['server', server], ['you', you]]) { const sk = r.skins[0].skeleton, F = new Float32Array(sk.bones.length * 12); sk.bones.forEach((b, i) => { const e = M.multiplyMatrices(b.matrixWorld, sk.boneInverses[i]).elements; for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) F[i * 12 + c * 3 + k] = e[c * 4 + k]; }); const face = r.skins.find((o) => o.morphTargetInfluences?.length); skins[who] = [b64(F), face ? [...face.morphTargetInfluences] : []]; }
  const dyn = []; things.forEach((t, i) => { if (t.set !== film.set) return; const m = t.o.material, U = m.uniforms; if (t.kind === 'light') dyn.push([i, ...(U?.uHue ? U.uHue.value.toArray() : U?.uDraw ? [U.uDraw.value, 0, 0] : [m.opacity, 0, 0])]); else if (U?.uGlow && Math.abs(U.uGlow.value - t.glow) > 1e-4) dyn.push([i, U.uGlow.value]); });
  const u = wound.u; return { skins, dyn, set: film.set, t: film.t, mat: b64(mat), state: b64(state), inst, bent, wall: [u.uTip.value, u.uLive.value, u.uReach.value, u.uGape.value], tv: wound.end.uOn.value, bend: film.bend || 0, lamps: lamps.map((l) => l.power), club: film.club || 0, beat: film.beat || 0, ball: LIGHT.uBall.value.toArray(), spin: LIGHT.uSpin.value, from: LIGHT.uFrom.value.map((v) => v.toArray()), aim: LIGHT.uAim.value.map((v) => v.toArray()), hue: LIGHT.uHue.value.map((v) => v.toArray()) };
};
film.poke = (n) => { film.step(n); return film.record().t; };
await new Promise((ok) => { const wait = () => (room.logos.every((m) => m.material.uniforms.tMap.value.image?.width) ? ok() : setTimeout(wait, 100)); wait(); }); for (const m of room.logos) { const t = things.find((t) => t.o === m), U = m.material.uniforms; t.map = pick(U.tMap.value); t.repeat = [1, 1]; t.inks = [U.uA.value.toArray(), U.uB.value.toArray(), U.uK.value]; }
document.body.dataset.state = 'ready';
