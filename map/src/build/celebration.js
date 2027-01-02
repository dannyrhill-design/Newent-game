import * as THREE from 'three';
import { Carousel } from '../world/haunts.js';
import { GREEN, MIDWAY } from '../world/grounds.js';
import { noise } from '../fx/title.js';
import { Crowd } from './crowd.js';
import { LANES, beside, cleared, offLane, open as clearOf } from '../world/bustle.js';
import { Bustle } from './bustle.js';
import { copy, fairKit, part } from './fair.js';

/**
 * The Onion Fayre as it is once the town is free of the curse: everything mended and bright, the rides going round with people on them,
 * somebody at every stall, and a maypole on the green with dancers round it. It stands where the ruined one does, in town metres, and
 * has no light, camera or story of its own, so any scene can show it: `add` its `group`, then `update` it every frame.
 */
const CLOSE = 30, TAU = Math.PI * 2, RIBBONS = 12, TIE = { r: 0.62, y: 5.14 }, RING = 3, HUES = [0xd8342c, 0xf6f1e4, 0x2f6fd0, 0xf2c12e, 0x3f9a4a, 0xe070a8];
const BRIGHT = [0xe03a4e, 0x2f7fd6, 0xf0b429, 0x35b06f, 0x8a4fd0, 0xf07a2a, 0xe86aa6, 0x24324f, 0xf2efe6, 0x22a7a7]; // what a crowd wears now
/** Two rides of its own that the ruined fayre has lost, in metres along the midway and to its left. */
export const MORE = [['big-wheel', 55, 22.5, [52, 12]], ['swing-boats', 57, -15.5, [53, -8]]];
/** The ground those stand on, { x, z, r }, and all that must be free of trees. */
export const WORN = MORE.map(([, s, o]) => { const [x, z] = MIDWAY.at(s, o); return { x, z, r: 8 }; }), CLEAR = [...WORN, ...cleared('old'), ...[[88, 15], [70, 34]].map(([s, o]) => { const [x, z] = MIDWAY.at(s, o); return { x, z, r: 11 }; })];
/** Where the bulbs of a mesh are, each a little ball of its own in it. */
const bulbsOf = (m) => { const p = m.geometry.attributes.position, v = new THREE.Vector3(), at = new Map(); m.updateMatrix(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); const k = [v.x, v.y, v.z].map((c) => Math.round(c / 0.14)).join(), b = at.get(k); if (b) { b.add(v); b.n++; } else { at.set(k, v.clone()); at.get(k).n = 1; } } return [...at.values()].flatMap((b) => b.divideScalar(b.n).toArray()); };
/** The slide round the helter-skelter, as its model is built (areas/src/fayre.py): how far round and down somebody is, `u` of the way. */
const slide = (u) => { const a = 1.2 - u * 2.35 * TAU, y = 7.35 - u * 6.85, r = 1.72 - (0.6 * y) / 7.7 + 0.4; return { x: Math.cos(a) * r, y, z: -Math.sin(a) * r, face: Math.atan2(Math.sin(a), Math.cos(a)) }; };

export class Celebration {
  /** `items`: what `planGrounds` says stands at the fayre. `height(x, z)`: of the ground. `low`: for phones, fewer people and lighter copies; `calm`: gentler rides; `free(x, z)`: false where nobody may stand in the way of the view; `modern`: without the maypole and the old rides, and with many more people. */
  constructor({ base, items, height, low = false, calm = false, modern = false, free = () => true }) {
    const kind = (this.kind = modern ? 'modern' : 'old'); Object.assign(this, { base, height, low, calm, modern, free: (x, z) => free(x, z) && clearOf(kind, ...MIDWAY.take(x, z)) }); this.lit = 0; this.items = items.filter((i) => i.ground === 'fayre'); this.group = new THREE.Group(); this.group.name = 'celebration'; this.things = []; this.riders = []; this.beat = null; this.sway = new THREE.Vector3();
    this.bustle = new Bustle({ kind, height, low, calm }); this.group.add(this.bustle.group); const look = ([x, z], to) => { const [X, Z] = MIDWAY.at(...to), l = Math.hypot(X - x, Z - z); return [(X - x) / l, (Z - z) / l]; }; for (const [name, s, o, to] of this.bustle.at.stalls) { const [x, z] = MIDWAY.at(s, o), f = look([x, z], to); this.items.push({ name, x, z, y: height(x, z), fx: f[0], fz: f[1], hx: 1.6, hz: 1.05 }); }
    if (!modern) { for (const [name, s, o, to] of MORE) { const [x, z] = MIDWAY.at(s, o), f = look([x, z], to); this.items.push({ name, x, z, y: height(x, z), fx: f[0], fz: f[1] }); } this.items.push({ name: 'maypole', x: GREEN.x, z: GREEN.z, y: height(GREEN.x, GREEN.z), fx: GREEN.fx, fz: GREEN.fz }); }
  }

  load() { return (this.asked ??= Promise.all([fairKit(this.base), Crowd.load(this.base, { max: this.modern ? (this.low ? 300 : 820) : this.low ? 270 : 680, shadows: true, soften: true })]).then(([of, crowd]) => { this.stand(of); this.crowd = crowd; this.group.add(crowd.group); this.gather(); this.wire(); this.ready = true; })); }

  // --- the fair
  stand(of) {
    const M = new THREE.Matrix4();
    for (const i of this.items) {
      const near = copy(of, i.name), far = copy(of, `${i.name}-far`); if (!near) { console.warn(`There is no ${i.name} at the fair`); continue; }
      const o = new THREE.Group(); M.makeRotationY(Math.atan2(i.fx, i.fz)); if (i.stretch) M.scale(new THREE.Vector3(i.stretch, 1, 1)); M.setPosition(i.x, i.y, i.z); o.matrixAutoUpdate = false; o.matrix.copy(M); const t = { i, o, near, far, name: i.name };
      for (const q of [near, far]) if (q) { o.add(q); q.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); } this.things.push(t); this.group.add(o);
    }
    this.group.updateMatrixWorld(true); const all = (n) => this.things.filter((t) => t.name === n), each = (t, f) => [t.near, t.far].filter(Boolean).map(f);
    this.rides = []; const c = all('carousel')[0]; if (c) {
      const ride = new Carousel(c.i), parts = each(c, (q) => { const turn = part(q, 'turn'), mounts = []; turn?.traverse((m) => { if (/^mount/.test(m.name)) mounts.push({ m, y: m.position.y }); }); return { turn, mounts }; }); ride.mood = 'on'; this.mounts = parts[0].mounts.map((p) => p.m);
      this.rides.push((dt) => { ride.angle += dt * (this.calm ? 0.35 : 0.62); for (const p of parts) { if (p.turn) p.turn.rotation.y = -ride.angle; p.mounts.forEach((e, n) => { e.m.position.y = e.y + ride.ride(n); }); } });
    }
    const w = all('big-wheel')[0]; if (w) { const parts = each(w, (q) => ({ turn: part(q, 'turn'), cars: Array.from({ length: 10 }, (_, k) => part(q, `car-${k + 1}`)).filter(Boolean) })); this.cars = parts[0].cars; let a = 0; this.rides.push((dt) => { a += dt * (this.calm ? 0.12 : 0.2); for (const p of parts) { if (p.turn) p.turn.rotation.z = a; for (const k of p.cars) k.rotation.z = -a; } }); }
    const s = all('swing-boats')[0]; if (s) { const parts = each(s, (q) => [1, 2, 3].map((k) => part(q, `boat-${k}`))); this.boats = parts[0].filter(Boolean); this.rides.push((_, t) => { for (const p of parts) p.forEach((b, k) => { if (b) b.rotation.x = (this.calm ? 0.25 : 0.55 - k * 0.08) * Math.sin(t * (1.9 - k * 0.12) + k * 1.7); }); }); }
    if (!this.modern) this.tie();
  }

  /** The bulbs on the stalls and rides, and the paint and people in the light of them, for `lit` (0 to 1) to turn up as it gets dark. */
  wire() {
    this.bulbs = new THREE.ShaderMaterial({ uniforms: { uOn: { value: 0 }, uScale: { value: 500 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uScale; varying float vFar; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; float s = 0.5 * uScale / max(1.0, -p.z); gl_PointSize = max(s, 3.0); vFar = min(1.0, s / 3.0 + 0.35); }',
      fragmentShader: 'uniform float uOn; varying float vFar; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, g = max(0.0, 1.0 - d); gl_FragColor = vec4(mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.86, 0.6), g * g) * (g * g * 1.6 + 2.5 * pow(g, 8.0)) * uOn * vFar, 1.0); }' });
    this.strings = []; const paint = new Set(), seen = (o) => o.traverse((m) => { if (m.isMesh) for (const q of [m.material].flat()) if (q.emissive) paint.add(q); }); for (const t of this.things) for (const q of [t.near, t.far]) if (q) seen(q); seen(this.crowd.group);
    for (const { near, far } of this.things) near.traverse((m) => { if (!m.isMesh || m.material.name !== 'lamp') return; const p = bulbsOf(m), host = m.parent === near || !far ? far || near : part(far, m.parent.name.replace(/_\d+$/, '')) || far, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.strings.push([host, new THREE.Points(g, this.bulbs)]); });
    for (const [host, o] of this.strings) { o.visible = false; o.frustumCulled = false; host.add(o); } this.paint = [...paint].filter((q) => q.name !== 'lamp').map((q) => { if (q.map && !q.emissiveMap) q.emissiveMap = q.map; q.emissive.setRGB(1, 0.66, 0.36); q.emissiveIntensity = 0; return q; });
  }

  /** A ribbon to each dancer. They are drawn afresh every frame, from the top of the pole to the hands. */
  tie() {
    const N = 9, g = new THREE.BufferGeometry(), n = RIBBONS * N * 2, col = new Float32Array(n * 3), idx = [], c = new THREE.Color(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.577), 3));
    for (let r = 0; r < RIBBONS; r++) { c.set(HUES[r % HUES.length]); for (let k = 0; k < N * 2; k++) c.toArray(col, (r * N * 2 + k) * 3); for (let k = 0; k < N - 1; k++) { const a = (r * N + k) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); this.ribbons = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.ribbons.frustumCulled = false; this.ribbons.castShadow = true; this.ribbons.visible = false; this.group.add(this.ribbons); this.pieces = N;
  }

  weave(t) {
    const p = this.ribbons.geometry.attributes.position, { x: X, z: Z } = GREEN, Y = this.height(X, Z), N = this.pieces; let v = 0;
    for (let r = 0; r < RIBBONS; r++) {
      const h = this.crowd.hand(this.ring[r]), a = Math.atan2(h.z - Z, h.x - X), x0 = X + Math.cos(a) * TIE.r, z0 = Z + Math.sin(a) * TIE.r, y0 = Y + TIE.y;
      for (let k = 0; k < N; k++) { const u = k / (N - 1), sag = 4 * u * (1 - u), flap = 0.09 * sag * Math.sin(t * 4.1 + r * 1.9 - u * 5), x = x0 + (h.x - x0) * u - Math.sin(a) * flap, z = z0 + (h.z - z0) * u + Math.cos(a) * flap, y = y0 + (h.y - y0) * u - 0.22 * sag, w = 0.035, q = r + u * 4 + t * 0.7; p.setXYZ(v++, x - Math.sin(a) * w * Math.cos(q), y - w * Math.sin(q), z + Math.cos(a) * w * Math.cos(q)); p.setXYZ(v++, x + Math.sin(a) * w * Math.cos(q), y + w * Math.sin(q), z - Math.cos(a) * w * Math.cos(q)); }
    }
    p.needsUpdate = true; this.ribbons.visible = true;
  }

  // --- the people
  /** Somebody at a place measured from an item: `side` to its left, `fore` in front of it, and `turn` from the way it faces. */
  by(i, side, fore, turn, move, more = {}) { const x = i.x + i.fz * side + i.fx * fore, z = i.z - i.fx * side + i.fz * fore; return this.crowd.add({ move, x, z, y: this.height(x, z), face: Math.atan2(i.fx, i.fz) + turn, ...more }); }

  gather() {
    const { crowd, low } = this, IN = Math.PI, of = (re) => this.items.filter((i) => re.test(i.name)), some = (n) => (low ? Math.ceil(n / 2) : n); let k = 0; const r = (a = 0, b = 1) => a + (b - a) * noise(++k, 311);
    if (!this.modern) this.ring = crowd.maypole({ x: GREEN.x, y: this.height(GREEN.x, GREEN.z), z: GREEN.z, count: RIBBONS, radius: RING });
    this.bustle.gather(crowd); this.throng(r);
    // round the dancers, leaving a gap on the side you see them from
    for (let i = 0, n = this.modern ? 0 : some(20); i < n; i++) { const a = 0.75 + (i / (n - 1)) * (TAU - 1.5), d = 5.6 + r(0, 1.6), s = GREEN.s + Math.cos(a) * d, o = Math.sin(a) * d, [x, z] = MIDWAY.at(s, o); if ((Math.abs(o) < 1.6 && s < GREEN.s) || !this.free(x, z)) continue; crowd.add({ move: ['clap', 'cheer', 'clap', 'dance', 'wave'][i % 5], x, z, y: this.height(x, z), face: Math.atan2(GREEN.x - x, GREEN.z - z) + r(-0.2, 0.2) }); }
    for (const i of of(/^stall-/)) { this.by(i, r(-0.6, 0.6), -0.35, 0, 'serve'); const toss = /hoopla/.test(i.name); for (const e of low ? [0] : [-0.8, 0.75]) this.by(i, e + r(-0.2, 0.2), toss ? 2.5 : 1.55, IN + r(-0.25, 0.25), toss ? 'throw' : 'browse'); }
    for (const i of of(/^contest-table$/)) this.by(i, r(-0.6, 0.6), 1, IN + r(-0.2, 0.2), 'browse'); for (const i of of(/^fayre-bench$/)) for (const e of [-0.55, 0.45]) this.by(i, e, 0, r(-0.15, 0.15), 'sit');
    for (const i of of(/^(onion-giant|marquee)$/)) for (let n = 0, m = some(4); n < m; n++) this.by(i, (n - (m - 1) / 2) * 0.95, i.hz + 1.3 + r(0, 0.5), IN + r(-0.3, 0.3), n % 2 ? 'awe' : 'chat');
    // knots of people talking on the grass, facing one another, wherever nothing else stands
    const open = (s, o) => { const [x, z] = MIDWAY.at(s, o); return this.free(x, z) && this.items.every((i) => i.name === 'bunting' || Math.hypot(i.x - x, i.z - z) > Math.max(i.hx || 0, i.hz || 0, /^(big|swing)/.test(i.name) ? 4 : 0) + 1.3); };
    for (const [s, o, n] of [[17, -5.4, 3], [14.6, -11, 3], [26.5, -5.4, 4], [37.5, 5.2, 3], [43, -4.9, 4], [19.4, -12.6, 3], [57, 5.2, 4], [44.4, 12.4, 3], [62, -12, 3], [35, 13.2, 4], [68, 9.4, 3], [5.6, 10.4, 3], [60, 17, 4], [71, -9.4, 3], [52, -4.2, 3], [20, 24, 4], [29, -23, 3], [5, -14.6, 3]].filter(([s, o]) => open(s, o)).slice(0, low ? 9 : 16)) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + s, d = 0.62 + r(0, 0.15), [x, z] = MIDWAY.at(s + Math.cos(a) * d, o + Math.sin(a) * d), [cx, cz] = MIDWAY.at(s, o); crowd.add({ move: i ? 'chat' : ['chat', 'dance', 'wave'][Math.floor(r(0, 3))], x, z, y: this.height(x, z), face: Math.atan2(cx - x, cz - z) }); }
    // along the winding ways, everybody to a side of their own, children skipping
    this.walkers = Array.from({ length: some(54) }, (_, i) => { const e = i % 2 ? 1 : -1, line = LANES[this.kind][[0, 1, 2, 0, 3, 1, 2, 0][(i >> 1) % 8]], w = { p: null, line, lane: e * (0.55 + 1.4 * r()), dir: e, move: i % 4 === 1 ? 'skip' : 'walk' }, s = Math.floor(2 + r() * (line.length - 4)), [x, z] = MIDWAY.at(...beside(line, s, w.lane)); w.p = crowd.add({ move: w.move, top: BRIGHT[i % BRIGHT.length], x, z, y: this.height(x, z), face: 0 }); w.wait = 0; if (w.p) this.stroll(w, s); return w; }).filter((w) => w.p);
    // on the rides: their places are given every frame
    const R = new THREE.Matrix4(), S = new THREE.Matrix4(), board = (node, more) => (node?.userData.seats || []).forEach(([x, y, z], i) => {
      if (low && i % 2) return; const astride = !more && y > 1, wheel = more === 'level', p = crowd.add({ move: astride ? 'ride' : 'sit', x: 0, y: -50, z: 0, face: 0 }), at = new THREE.Matrix4(); // `sit` is measured from the floor, 0.46 m under the seat
      at.makeRotationY(more === 'facing' && z > 0 ? IN : 0).setPosition(x, astride ? y : y - (wheel ? 0.27 : 0.46), wheel ? z - 0.15 : z); // face to face in a swing boat; on a cushion on the wheel, to see over the side
      if (p) this.riders.push(() => { node.updateWorldMatrix(true, false); R.multiplyMatrices(node.matrixWorld, at); S.makeScale(1 / V.setFromMatrixColumn(R, 0).length(), 1 / V.setFromMatrixColumn(R, 1).length(), 1 / V.setFromMatrixColumn(R, 2).length()); p.set({ matrix: (p.matrix || new THREE.Matrix4()).copy(R).multiply(S), x: R.elements[12], y: R.elements[13], z: R.elements[14] }); });
    }), V = new THREE.Vector3();
    (this.mounts || []).forEach((m, i) => { if (!low || i % 2) board(m); }); (this.cars || []).forEach((c, i) => { if (!low || i % 2) board(c, 'level'); }); (this.boats || []).forEach((b) => board(b, 'facing'));
    const tower = of(/^helter-skelter$/)[0]; if (tower) for (let i = 0; i < some(3); i++) { const p = crowd.add({ move: 'slide', x: 0, y: -50, z: 0, face: 0 }), yaw = Math.atan2(tower.fx, tower.fz); if (p) this.riders.push((t) => { const q = slide(Math.min(1, ((t / 9 + i / 3) % 1) * 1.08) ** 1.25), c = Math.cos(yaw), s = Math.sin(yaw); p.set({ x: tower.x + q.x * c + q.z * s, y: tower.y + q.y + 0.03, z: tower.z - q.x * s + q.z * c, face: q.face + yaw }); }); }
  }

  /** The rest of a great crowd: dancing before the rides, and in families all over the grass. */
  throng(r) {
    const { crowd, low } = this, open = (s, o) => this.free(...MIDWAY.at(s, o)) && this.items.every((i) => i.name === 'bunting' || Math.hypot(...MIDWAY.at(s, o).map((v, k) => v - [i.x, i.z][k])) > Math.max(i.hx || 0, i.hz || 0) + 0.7);
    for (let g = 0, n = (low ? 44 : 190) * (this.modern ? 1 : 0.95); g < n && crowd.people.length < crowd.max - (this.modern ? (low ? 150 : 290) : low ? 145 : 270); g++) { const s = -8 + (this.modern ? 84 : 88) * r(), o = (r() < 0.5 ? -1 : 1) * (this.modern ? 34 : 29) * r() ** 1.15, many = 2 + Math.floor(3 * r()), off = offLane(this.kind, s, o); if (off < 2.4 || (off > 9 && g % 3) || !open(s, o)) continue; for (let i = 0; i < many; i++) { const a = (i / many) * TAU + s, d = 0.55 + r(0, 0.25), [x, z] = MIDWAY.at(s + Math.cos(a) * d, o + Math.sin(a) * d), [cx, cz] = MIDWAY.at(s, o); crowd.add({ who: i === 1 ? 'child' : undefined, top: BRIGHT[Math.floor(r(0, BRIGHT.length))], move: ['chat', 'dance', 'wave', 'cheer', 'awe', 'clap'][Math.floor(r(0, 6))], x, z, y: this.height(x, z), face: Math.atan2(cx - x, cz - z) + r(-0.8, 0.8) }); } }
  }

  /** Walk on to the end of their way, then back. */
  stroll(w, from) { const { line } = w, last = line.length - 1, to = w.dir > 0 ? last - 1 - Math.floor(2 * noise(w.lane, 5)) : 1 + Math.floor(2 * noise(w.lane, 6)), n = Math.max(1, Math.round(Math.abs(to - from) / 2.5)), pts = Array.from({ length: n }, (_, i) => MIDWAY.at(...beside(line, Math.round(from + ((to - from) * (i + 1)) / n), w.lane + 0.15 * Math.sin(i * 0.9 + w.lane * 9) * (i < n - 1)))); w.at = to; this.crowd.walk(w.p, pts, { height: this.height, then: 'wave' }); let far = 0; for (let i = 1; i < n; i++) far += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); w.wait = (far + 2.5) / (w.move === 'skip' ? 1.6 : 1.1) + 3; }

  /** `t`: seconds; `camera`: whoever is looking, to choose which copies are drawn. Set `beat` first if there is music to dance to, and `lit` for how far the lamps are up. */
  update(t, dt, camera) {
    if (!this.ready) return; const eye = camera.position; for (const o of this.things) { const near = !o.far || (!this.low && Math.hypot(o.i.x - eye.x, o.i.z - eye.z, o.i.y - eye.y) < CLOSE); o.near.visible = near; if (o.far) o.far.visible = !near; }
    for (const f of this.rides) f(dt, t); for (const f of this.riders) f(t); for (const w of this.walkers) if ((w.wait -= dt) < 0) { w.dir *= -1; w.lane *= -1; this.stroll(w, w.at); }
    this.bustle.update(t, dt); this.crowd.beat = this.beat; this.crowd.update(dt, camera); if (this.ring) this.weave(t);
    if (this.lit !== this.was) { this.was = this.lit; this.bulbs.uniforms.uOn.value = this.lit; for (const [, o] of this.strings) o.visible = this.lit > 0; for (const q of this.paint) q.emissiveIntensity = 0.42 * this.lit; }
  }

  dispose() { this.bustle.dispose(); this.crowd?.dispose?.(); this.ribbons?.geometry.dispose(); this.ribbons?.material.dispose(); }
}
