import * as THREE from 'three';
import { Batch } from './batch.js';
import { bone, face, hides, hollow } from './creature.js';
import { spot } from '../world/journey.js';
import { LINE } from '../world/line.js';
import { PLACES } from '../world/journey.js';

/**
 * Who is waiting at Culver Street for the holder of the red token (world/journey.js): a conductor, much too tall, with a mild white
 * face, and beside him the station bell on a stand of bone. Both are made here, so there is nothing to fetch. In metres, with their
 * feet at 0, 0, 0, looking along +z.
 */
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, wrap = (a) => a - TAU * Math.round(a / TAU);
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), W = [1, 1, 1];
const SHOULDER = [0.215, 1.74, 0], NECK = 1.86;

export function stuffs(treat) {
  const all = hides(treat), std = (o) => treat(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }));
  return { ...all, coat: std({ color: 0x0d0d12, roughness: 0.62, side: THREE.DoubleSide }), piping: std({ color: 0x8c0f10, roughness: 0.55 }), brass: std({ color: 0xc39a48, roughness: 0.24, metalness: 0.95 }), glow: std({ color: 0x2a1406, emissive: 0xffa040, emissiveIntensity: 5 }) };
}
/** Cloth hung on a shape: rows of [height, half width, half depth, how far forward], folds deeper towards the hem. */
function hung(b, rows, mat = 'coat', n = 40) { b.sheet(mat, rows.map(([y, w, d, f = 0]) => range(0, TAU, n).map((a) => { const fold = 1 + 0.07 * smooth(1.1, 0.1, y) * Math.sin(a * 9 + y) + 0.012 * Math.sin(a * 5 + y * 6); return [Math.sin(a) * w * fold, y, Math.cos(a) * d * fold + f]; })), { round: true }); }

/** An arm hanging from its shoulder, `s` 1 for his left. The hand has too many joints. */
function arm(s, mats, holds) {
  const b = new Batch(), fine = new Batch(), o = new THREE.Group(), low = new THREE.Group(); b.pipe('coat', [[-s * 0.045, 0.05, 0], [-s * 0.03, 0.045, 0], [0, 0.015, 0], [s * 0.03, -0.05, 0], [s * 0.042, -0.14, 0], [s * 0.05, -0.28, -0.01], [s * 0.05, -0.43, 0]], (t) => [0.012, 0.05, 0.074, 0.079, 0.073, 0.063, 0.056][Math.round(t * 6)], W, 16); o.add(b.build(mats));
  const f = new Batch(); f.pipe('coat', [[0, 0.02, 0], [0, -0.12, 0.01], [0, -0.3, 0.02], [0, -0.42, 0.02]], (t) => 0.058 + 0.006 * Math.sin(t * 9), W, 14); f.pipe('piping', [[0, -0.36, 0.02], [0, -0.375, 0.02]], 0.068, W, 14); for (let i = 0; i < 3; i++) fine.pipe('brass', [[s * 0.055, -0.27 - i * 0.03, 0.02], [s * 0.066, -0.27 - i * 0.03, 0.02]], 0.009, W, 8);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.02, l = [0.17, 0.2, 0.19, 0.15][i]; bone(f, [[x * 0.6, -0.42, 0.02], [x, -0.5, 0.02], [x * 1.3, -0.5 - l * 0.5, 0.035], [x * 1.2, -0.5 - l, holds ? 0.0 : 0.02]], 0.014, 0.006, 3, [1.5, 1.4, 1.3], 7); } bone(f, [[-s * 0.025, -0.43, 0.03], [-s * 0.055, -0.5, 0.055], [-s * 0.045, -0.58, 0.07]], 0.014, 0.007, 2, [1.5, 1.4, 1.3], 7);
  low.add(f.build(mats), fine.build(mats, { castShadow: false })); low.position.set(s * 0.05, -0.44, 0); o.add(low); o.position.set(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]); o.rotation.order = low.rotation.order = 'YXZ'; return { o, low };
}

/** `{ group, pose({ look, show, t }) }`. `look`: how far his head is turned; `show`: 0 to 1, his arm held out to the door on his right. */
export function conductor(mats) {
  const group = new THREE.Group(), b = new Batch(), fine = new Batch();
  hung(b, [[0.06, 0.27, 0.25], [0.3, 0.25, 0.225], [0.7, 0.21, 0.175], [1.02, 0.165, 0.13], [1.12, 0.158, 0.122], [1.3, 0.185, 0.135, 0.005], [1.52, 0.222, 0.142, 0.01], [1.68, 0.236, 0.125], [1.76, 0.2, 0.1], [1.815, 0.105, 0.085], [1.84, 0.07, 0.07]]); for (const s of [-1, 1]) { b.pipe('coat', [[s * 0.09, 0.22, 0], [s * 0.09, 0.05, 0.02]], 0.06, W, 10); b.pipe('gum', [[s * 0.09, 0.035, -0.05], [s * 0.09, 0.045, 0.08], [s * 0.095, 0.03, 0.2], [s * 0.1, 0.02, 0.27]], (t) => 0.052 - 0.03 * t, [0.05, 0.05, 0.06], 10); }
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const y = 1.12 + i * 0.1, z = 0.13 + 0.02 * Math.sin((y - 1.05) * 4.2); fine.pipe('brass', [[s * 0.062, y, z], [s * 0.064, y, z + 0.016]], (t) => 0.015 - 0.004 * t, W, 10); } b.box('piping', s * 0.2, 1.772, 0, 0.13, 0.014, 0.075, [0, 0, -s * 0.33]); b.pipe('piping', [[s * 0.03, 1.8, 0.085], [s * 0.085, 1.7, 0.128], [s * 0.05, 1.6, 0.153]], 0.008); }
  hung(b, [[1.105, 0.166, 0.13], [1.135, 0.168, 0.132], [1.165, 0.166, 0.13]], 'piping', 30); fine.box('brass', 0, 1.135, 0.137, 0.06, 0.05, 0.012); fine.pipe('brass', range(0, 1, 14).map((t) => [0.06 + 0.1 * t, 1.42 - 0.07 * Math.sin(t * Math.PI), 0.155 - 0.03 * t]), 0.005, W, 5); b.pipe('pale', [[0, 1.8, 0], [0, 1.88, 0.005], [0, 1.95, 0.01]], 0.052, [0.8, 0.78, 0.76], 12);
  group.add(b.build(mats), fine.build(mats, { castShadow: false }));
  // the head: a face with nothing on its mind, and a cap that has never been anywhere else
  const head = new THREE.Group(), h = new Batch(), k = 0.215, y0 = 0.17; h.sheet('pale', face(0.05, 34, 44, 1).map((r) => r.map(([x, y, z]) => [x * k * 0.98, y0 + y * k, 0.015 + z * k * 1.05])), { tint: hollow(0.02)(34, 44) }); h.sheet('pale', range(0, Math.PI, 14).map((v) => range(0, Math.PI, 18).map((u) => [Math.cos(u) * Math.sin(v) * 0.108, y0 - Math.cos(v) * 0.158, 0.02 - Math.sin(u) * Math.sin(v) * 0.115])).map((r) => r.reverse()), { tint: () => [0.7, 0.68, 0.66] });
  for (const s of [-1, 1]) h.pipe('eye', [[s * 0.039, y0 + 0.03, 0.072], [s * 0.039, y0 + 0.03, 0.082]], (t) => 0.0075 * (1 - t) + 0.002, W, 8); h.pipe('gum', range(-1, 1, 12).map((u) => [u * 0.05, y0 - 0.103 + 0.02 * u * u, 0.106 - 0.022 * u * u]), (t) => 0.0045 * Math.sin(Math.PI * t) + 0.0008, [0.5, 0.2, 0.2], 6);
  h.sheet('coat', [[0.245, 0.112, 0.02], [0.262, 0.116, 0.02], [0.3, 0.122, 0.018], [0.335, 0.158, 0.012], [0.352, 0.155, 0.01], [0.36, 0.1, 0.008], [0.362, 0.001, 0.008]].map(([y, r, z]) => range(0, TAU, 32).map((a) => [Math.sin(a) * r, y + 0.03 * smooth(0.3, 0.35, y) * Math.cos(a), z + Math.cos(a) * r * 1.08])), { round: true }); h.sheet('piping', [0.256, 0.292].map((y) => range(0, TAU, 32).map((a) => [Math.sin(a) * 0.124, y, 0.02 + Math.cos(a) * 0.132])), { round: true });
  h.sheet('coat', [0, 0.5, 1].map((v) => range(-1, 1, 14).map((u) => { const a = u * 1.05, r = 0.12 + 0.062 * v * Math.cos(u * 1.3); return [Math.sin(a) * r, 0.252 - 0.028 * v, 0.02 + Math.cos(a) * (r + 0.01)]; })).reverse(), { tint: () => [0.4, 0.4, 0.4] }); h.pipe('brass', [[0, 0.305, 0.152], [0, 0.305, 0.166]], (t) => 0.026 - 0.012 * t, W, 12); head.add(h.build(mats)); head.position.set(0, NECK, 0); head.rotation.order = 'YXZ'; group.add(head);
  // a lantern in his left hand; the other is for the door
  const right = arm(1, mats, true), left = arm(-1, mats, false); group.add(right.o, left.o); const l = new Batch(); l.pipe('brass', range(0, Math.PI, 12).map((a) => [Math.cos(a) * 0.05, -0.05 + Math.sin(a) * 0.05, 0]), 0.004); l.tube('steel', 0, -0.09, 0, 0.055, 0.02, 0.04, 12); l.tube('glow', 0, -0.2, 0, 0.032, 0.03, 0.1, 10); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; l.pipe('bone', [[Math.cos(a) * 0.045, -0.085, Math.sin(a) * 0.045], [Math.cos(a) * 0.062, -0.15, Math.sin(a) * 0.062], [Math.cos(a) * 0.045, -0.215, Math.sin(a) * 0.045]], 0.007, W, 6); } l.tube('steel', 0, -0.245, 0, 0.06, 0.055, 0.03, 12); const lantern = new THREE.Group(); lantern.add(l.build(mats)); lantern.position.set(0, -0.63, 0.02); right.low.add(lantern); group.traverse((o) => { o.receiveShadow = true; });
  return { group, head, lantern, pose({ look = 0, nod = 0, show = 0, t = 0 }) {
    const slow = Math.sin(t * 0.9); head.rotation.set(nod + 0.02 * slow, clamp(look, -1.5, 1.5), 0.05 * Math.sin(t * 0.31)); left.o.rotation.set(-0.02 - 0.25 * show, 0, -0.05 - 1.12 * show - 0.01 * slow); left.low.rotation.set(-0.12 - 0.1 * show, 0, -0.22 * show); right.o.rotation.set(-0.42, 0, 0.07 + 0.01 * slow); right.low.rotation.set(-0.95, 0, 0); lantern.rotation.set(1.37 + 0.05 * Math.sin(t * 1.3), 0, 0.04 * Math.sin(t * 1.1)); group.rotation.z = 0.006 * slow;
  } };
}

/** The bell: it hangs at eye level from a crook of vertebrae, with a red cord. */
export function stationBell(mats) {
  const group = new THREE.Group(), b = new Batch(); b.pipe('bone', range(0, 1, 60).map((t) => { const a = clamp((t - 0.72) / 0.28) * Math.PI; return a ? [0, 1.98 + Math.sin(a) * 0.19, 0.19 - Math.cos(a) * 0.19] : [0.02 * Math.sin(t * 9), t * 2.75, 0]; }), (t) => (0.058 - 0.024 * t) * (0.7 + 0.45 * Math.abs(Math.sin(t * 30 * Math.PI)) ** 0.7), [1.1, 1.05, 1], 12); b.tube('bone', 0, 0, 0, 0.24, 0.1, 0.06, 18); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; bone(b, [[Math.cos(a) * 0.05, 0.3, Math.sin(a) * 0.05], [Math.cos(a) * 0.17, 0.16, Math.sin(a) * 0.17], [Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3]], 0.03, 0.012, 2); } group.add(b.build(mats));
  const swing = new THREE.Group(), c = new Batch(), shape = [[0.001, -0.06], [0.05, -0.065], [0.085, -0.09], [0.1, -0.15], [0.112, -0.22], [0.138, -0.28], [0.175, -0.315], [0.178, -0.327], [0.165, -0.325], [0.125, -0.27], [0.1, -0.2], [0.085, -0.12], [0.001, -0.09]]; c.sheet('brass', shape.map(([r, y]) => range(0, TAU, 40).map((a) => [Math.sin(a) * r, y, Math.cos(a) * r])).reverse(), { round: true }); c.pipe('brass', range(0, TAU, 14).map((a) => [Math.cos(a) * 0.028, -0.035 + Math.sin(a) * 0.028, 0]), 0.009); c.pipe('steel', [[0, -0.1, 0], [0, -0.3, 0], [0, -0.335, 0], [0, -0.37, 0]], (t) => (t > 0.6 ? 0.026 : 0.008), W, 10);
  c.pipe('piping', range(0, 1, 20).map((t) => [0.012 * Math.sin(t * 8), -0.36 - 0.42 * t, 0]), 0.009, W, 7); c.pipe('piping', [[0, -0.77, 0], [0, -0.79, 0], [0, -0.86, 0], [0, -0.9, 0]], (t) => 0.012 + 0.018 * Math.sin(t * 2.8), W, 9); swing.add(c.build(mats)); swing.position.set(0, 1.98, 0.38); group.add(swing); return { group, swing };
}

export class ConductorView {
  constructor(journey) { this.journey = journey; this.group = new THREE.Group(); this.group.visible = false; this.look = this.show = 0; this.fires = [{ x: 0, y: -50, z: 9999, power: 1.2, tint: [1, 0.6, 0.25] }, { x: 0, y: -50, z: 9999, power: 1.5, tint: [1, 0.42, 0.2] }]; }

  /** Made when they are first wanted. */
  load(renderer, scene, camera, treat = (m) => m) {
    return (this.asked ??= (async () => { const mats = stuffs(treat); this.man = conductor(mats); this.bell = stationBell(mats); const [ix, iz] = LINE.turn(-1, 0, PLACES.conductor.z); this.yaw = Math.atan2(ix, iz); for (const [o, n] of [[this.man.group, 'conductor'], [this.bell.group, 'bell']]) { const s = spot(n); o.position.set(s.x, s.y, s.z); o.rotation.y = this.yaw; this.group.add(o); } this.man.pose({}); this.group.visible = true; await renderer.compileAsync(this.group, camera, scene); this.group.visible = false; this.ready = true; })().catch((e) => console.warn('Nobody has come to the station:', e)));
  }

  /** Where the mouth of the bell is. */
  get mouth() { const s = spot('bell'), [ix, iz] = LINE.turn(-1, 0, PLACES.bell.z); return { x: s.x + ix * 0.38, y: s.y + 1.66, z: s.z + iz * 0.38 }; }

  /** `hidden`: the train is not to be seen with them, as in the scene after this. */
  update(dt, t, eye, far, calm) {
    const { journey: q } = this, at = spot('conductor'), on = this.ready && q.up && Math.hypot(at.x - eye.x, at.z - eye.z) < Math.min(far, 90); this.group.visible = on; const [lamp, cabin] = this.fires; if (!on) { for (const f of this.fires) Object.assign(f, { y: -50, z: 9999 }); return; }
    const { man, bell } = this, to = wrap(Math.atan2(eye.x - at.x, eye.z - at.z) - this.yaw), down = q.state === 'called' ? 1.35 : clamp(to, -1.45, 1.45), k = 1 - Math.exp(-dt * 2.4); this.look += (down - this.look) * k; this.show += ((/stopped|open|boarding/.test(q.state) && q.t < 99 ? 1 : 0) * (q.state === 'boarding' && q.t > 4 ? 0.25 : 1) - this.show) * (1 - Math.exp(-dt * 1.9));
    man.pose({ look: this.look, nod: clamp(-(eye.y - at.y - 2) * 0.12, -0.1, 0.18), show: this.show, t }); bell.swing.rotation.x = (calm ? 0.15 : 0.55) * q.swing * Math.sin(t * 5.2); man.group.updateMatrixWorld(true); const p = man.lantern.getWorldPosition(new THREE.Vector3()); Object.assign(lamp, { x: p.x, y: p.y - 0.1, z: p.z });
    const [X, Z] = LINE.put(0, PLACES.door.z); Object.assign(cabin, q.door > 0.05 || q.aboard ? { x: X, y: at.y + 1.7, z: Z } : { y: -50, z: 9999 });
  }
}
