import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { figure, has } from './figures.js';
import { rng } from '../world/rng.js';
import { into, steps } from './layout.js';

/**
 * The souls who wander the rooms. Some have a question mark over their heads, and will tell you about one of the vials
 * you haven't found. They walk through furniture, but never out of their room.
 */
const PACE = 0.55, WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const NAMES = { banquet: 'The banquet', skulls: 'The chapel of skulls', goya: 'The room of black paintings', palms: 'The palm house', library: 'The library', sandpit: 'The sand pit', pool: 'The drowned hall' };
/** Which way, and how far, one room is from another. North is up on the map. */
export function way(plan, from, to) { const a = plan.rooms[from], b = plan.rooms[to], n = steps(plan, from)[to], w = WINDS[(Math.round((Math.atan2(b.x - a.x, a.z - b.z) / Math.PI) * 4) + 8) % 8]; return { wind: w, rooms: n }; }
/** What a soul in one room can say: the nearest vials first, and never one that you have. */
export function clue(plan, from, taken, r) { const far = steps(plan, from), left = Object.entries(plan.vials).filter(([, id]) => !taken.has(id) && id !== from).sort((a, b) => far[a[1]] - far[b[1]]); if (!left.length) return null; const [style, id] = left[Math.min(left.length - 1, r.chance(0.65) ? 0 : r.int(0, 2))], w = way(plan, from, id); return { style, id, voice: `soul-${style}-${r.int(1, 2)}`, says: `${NAMES[style]} lies to the ${w.wind}, ${w.rooms === 1 ? 'the next room' : `${w.rooms} rooms from here`}.` }; }

// until there are figures for them, a pale shape with a hem that trails away
const GHOST = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 } }, vertexShader: 'uniform float uTime; varying vec3 n, e; varying float h; void main() { vec3 p = position; h = p.y; float s = 1. - smoothstep(0., 1.3, p.y); p.x += sin(p.y * 5. + uTime * 1.6) * .07 * s; p.z += cos(p.y * 4. + uTime * 1.3) * .07 * s; vec4 c = modelViewMatrix * vec4(p, 1.); n = normalMatrix * normal; e = -c.xyz; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec3 n, e; varying float h; void main() { float f = pow(1. - abs(dot(normalize(n), normalize(e))), 1.7); gl_FragColor = vec4(vec3(.5, .72, .85) * (.05 + f * .8) * smoothstep(0., .7, h), 1.); }' });
let shape = null; const ghost = () => { shape ??= new THREE.LatheGeometry([[0.42, 0], [0.36, 0.4], [0.27, 0.9], [0.24, 1.2], [0.25, 1.36], [0.12, 1.5], [0.08, 1.54], [0.13, 1.6], [0.155, 1.72], [0.13, 1.85], [0.05, 1.92], [0, 1.93]].map((p) => new THREE.Vector2(...p)), 24); const m = new THREE.Mesh(shape, GHOST); m.renderOrder = 5; return m; };
/** See-through, but not through themselves: first their depth, then the light of them. */
const veils = new Map(); const veil = (m) => { if (!veils.has(m)) { const seen = m.clone(), deep = m.clone(); Object.assign(seen, { transparent: true, opacity: 0.66, depthWrite: false, emissive: new THREE.Color(0.035, 0.06, 0.08), emissiveMap: null, color: m.color.clone().multiplyScalar(0.7) }); deep.colorWrite = false; veils.set(m, { seen, deep }); } return veils.get(m); };
function haunt(model, name) {
  const body = clone(model.scene), drop = []; let size = 1; body.traverse((c) => { if (!c.isSkinnedMesh) return; if (c.name !== name) { drop.push(c); return; } const { seen, deep } = veil(c.material); size = c.userData.scale || 1; c.material = seen; c.renderOrder = 5; const d = new THREE.SkinnedMesh(c.geometry, deep); d.bind(c.skeleton, c.bindMatrix); d.renderOrder = 4; d.frustumCulled = c.frustumCulled = false; c.add(d); });
  for (const c of drop) c.removeFromParent(); body.scale.setScalar(size); return body;
}
let mark = null; const question = () => { if (!mark) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '700 104px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff9a3c'; x.shadowBlur = 16; x.fillStyle = '#ffe2a8'; for (let i = 0; i < 3; i++) x.fillText('?', 64, 68); mark = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.7, 1.5, 1.2) }); } const s = new THREE.Sprite(mark); s.scale.setScalar(0.42); s.renderOrder = 9; return s; };

export class Souls {
  constructor({ plan, actions, taken, tell, sigh }) { Object.assign(this, { plan, actions, taken, tell, sigh }); this.of = new Map(); this.told = new Set(); this.said = 0; }
  /** Who is in a room is settled by the room's own number, so it is always the same people. */
  async raise(place) {
    const { at } = place; if (at.tunnel || at.round) return; const r = rng(at.seed ^ 0x50), n = r.int(1, at.w * at.d > 330 ? 4 : 3), list = []; this.of.set(place.id, list); const model = has('souls') ? await figure('souls').catch(() => null) : null; if (this.of.get(place.id) !== list || !place.group) return;
    for (let i = 0; i < n; i++) {
      const o = new THREE.Group(), s = { place, o, i, asks: i === 0 && r.chance(0.72), r: rng(at.seed + i * 77), x: 0, z: 0, yaw: r() * 6, wait: 0, talk: 0 }; [s.x, s.z] = this.spot(s); [s.tx, s.tz] = this.spot(s); let body;
      if (model) { const all = model.scene.children.flatMap((c) => (/^soul-/.test(c.name) ? [c] : c.children.filter((q) => /^soul-/.test(q.name)))), pick = all[(at.id * 5 + i * 3) % all.length].name; body = haunt(model, pick); s.mixer = new THREE.AnimationMixer(body); s.clips = Object.fromEntries(model.animations.map((c) => [c.name, s.mixer.clipAction(c)])); s.clip = null; } else body = ghost();
      if (!model) body.scale.setScalar(r.range(0.92, 1.06)); o.add(body); if (s.asks) { s.mark = question(); s.mark.position.y = 2.25; o.add(s.mark); this.actions.add({ id: `soul:${at.id}:${i}`, at: () => (s.asks ? place.toWorld(s.x, 1.4, s.z) : null), does: 'Listen to the soul', reach: 2.6, size: 0.5, when: () => place.seen && !s.talk, run: () => this.speak(s) }); } o.position.set(s.x, 0, s.z); place.group.add(o); list.push(s);
    }
  }
  drop(place) { for (const s of this.of.get(place.id) || []) { this.actions.remove(`soul:${place.id}:${s.i}`); s.mixer?.stopAllAction(); s.o.traverse((c) => { if (c.isSkinnedMesh) c.skeleton.dispose(); }); s.o.removeFromParent(); } this.of.delete(place.id); }
  spot(s) { const { w, d } = s.place.at; return [s.r.range(-1, 1) * (w / 2 - 1.3), s.r.range(-1, 1) * (d / 2 - 1.3)]; }
  speak(s) { const c = clue(this.plan, s.place.id, this.taken, s.r); if (!c) return; s.talk = 1e9; this.told.add(s.place.id); this.tell(c, () => { s.talk = 1.2; }); }
  play(s, name) { if (!s.clips || s.clip === name || !s.clips[name]) return; s.clips[s.clip]?.fadeOut(0.4); s.clips[name].reset().fadeIn(0.4).play(); s.clip = name; }

  update(dt, t, me) {
    GHOST.uniforms.uTime.value = t; for (const list of this.of.values()) for (const s of list) {
      if (!s.place.seen) continue; const p = s.place.at, m = into(p, me.x, me.z), near = Math.hypot(m.x - s.x, m.z - s.z); let want = s.yaw; if (s.talk) s.talk = Math.max(0, s.talk - dt); const stop = s.talk || (s.asks && near < 3.4);
      if (stop) { want = Math.atan2(m.x - s.x, m.z - s.z); this.play(s, s.talk ? 'talk' : 'idle'); } else if (s.wait > 0) { s.wait -= dt; this.play(s, 'idle'); } else { const dx = s.tx - s.x, dz = s.tz - s.z, l = Math.hypot(dx, dz); if (l < 0.3) { [s.tx, s.tz] = this.spot(s); s.wait = s.r.range(0, 5); } else { want = Math.atan2(dx, dz); const f = Math.max(0, Math.cos(want - s.yaw)); s.x += Math.sin(s.yaw) * PACE * f * dt; s.z += Math.cos(s.yaw) * PACE * f * dt; } this.play(s, 'drift'); }
      s.yaw += Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw)) * (1 - Math.exp(-dt * 2.2)); s.o.position.set(s.x, 0.04 + 0.05 * Math.sin(t * 1.1 + s.i * 2), s.z); s.o.rotation.y = s.yaw; if (s.mark) s.mark.position.y = 2.25 + 0.05 * Math.sin(t * 2.3); s.mixer?.update(dt);
      if (!s.asks && near < 2.6 && t - this.said > 14) { this.said = t; this.sigh(place(s)); }
    }
  }
}
const place = (s) => s.place.toWorld(s.x, 1.5, s.z);
