import * as THREE from 'three';
import { MIDWAY } from '../world/grounds.js';
import { LANES, beside } from '../world/bustle.js';
import { GAZEBOS, RIDES, STATION, VANS } from '../world/new-fair.js';
import { canvas, noise, picture } from '../fx/title.js';
import { Castle } from './castle.js';
import { Ground, HUES, Kit, TAU, V, cone, riders } from './fair-parts.js';
import { dodgems, octopus, waltzer } from './flat-rides.js';

/**
 * What a modern Onion Fayre has that the old one had not: a ghost train in a castle (castle.js), a great wheel, chairs
 * on a tower, a tower that drops you, dodgems, a waltzer and an octopus (flat-rides.js), food vans and gazebos, all in lights; hundreds of balloons, half of them onions, the
 * Beast's head and the Forsaken's; and hats of the Beast. Where the rides stand is in world/new-fair.js; the people, the lanes
 * and the stalls are build/celebration.js. It has no light or camera of its own.
 */
/** The heads and the onion, one across and facing +z: `skin` takes the balloon's own colour, `trim` keeps its paint. */
export function shapes() {
  const [onion, leaf, beast, face, king, crown, round] = Array.from({ length: 7 }, () => new Kit(0.8));
  round.ball(0.5, 0, 0, 0, 0xffffff, 0.94, 1.08, 0.94, 18).add(...((c) => [c[0], 0xffffff, c[1]])(cone(0.06, 0.1, 0, -0.56, 0)));
  const side = [[0.02, -0.5], [0.2, -0.49], [0.4, -0.36], [0.52, -0.12], [0.5, 0.1], [0.36, 0.3], [0.17, 0.44], [0.085, 0.58], [0.05, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)); onion.add(new THREE.LatheGeometry(new THREE.SplineCurve(side).getPoints(16), 24), 0xffffff);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, at = ([x, y]) => V(Math.cos(a) * x * 1.004, y, Math.sin(a) * x * 1.004), pts = side.slice(1, -1).map((p) => at([p.x, p.y])); leaf.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.012, 3), 0x8a4a12); } for (let i = 0; i < 4; i++) { const a = i * 1.7; leaf.bar(V(0, 0.68, 0), V(Math.cos(a) * 0.16, 1 + 0.08 * i, Math.sin(a) * 0.16), 0.03, 0x2fae3c, 5); } for (let i = 0; i < 7; i++) leaf.bar(V(0, -0.48, 0), V(Math.cos(i) * 0.1, -0.62, Math.sin(i) * 0.1), 0.008, 0xf2e6c8, 3);
  // the Beast: a pig's long face with a man's eyes
  beast.ball(0.46, 0, 0.04, -0.05, 0xffffff, 0.94, 1.02, 0.95, 20).ball(0.27, 0, -0.12, 0.34, 0xffffff, 1, 0.86, 1.1).add(new THREE.CylinderGeometry(0.185, 0.2, 0.2, 18), 0xffd9dc, new THREE.Matrix4().makeRotationX(Math.PI / 2 + 0.12).setPosition(0, -0.11, 0.6)).ball(0.3, 0, -0.32, 0.12, 0xe8c8c8, 1, 0.5, 1); for (const e of [-1, 1]) { beast.add(...((c) => [c[0], 0xf0c4c8, c[1]])(cone(0.17, 0.42, e * 0.33, 0.48, -0.02, 0.3, -e * 0.6))); beast.ball(0.12, e * 0.19, 0.27, 0.3, 0xe4bcbc, 1.2, 0.45, 0.7); }
  for (const e of [-1, 1]) { face.ball(0.1, e * 0.19, 0.17, 0.35, 0xffffff, 1, 0.9, 0.7).ball(0.052, e * 0.18, 0.17, 0.415, 0x3f8fd0, 1, 1, 0.4).ball(0.026, e * 0.18, 0.17, 0.434, 0x050505, 1, 1, 0.4).ball(0.042, e * 0.07, -0.1, 0.7, 0x3a1014, 0.8, 1.2, 0.3).add(...((c) => [c[0], 0xfff6dc, c[1]])(cone(0.035, 0.17, e * 0.17, -0.27, 0.42, -0.3, e * 0.25))); } face.ball(0.14, 0, -0.36, 0.33, 0x5a1420, 1.35, 0.35, 0.5);
  // the Forsaken: a gaunt king with embers for eyes and a broken halo
  king.ball(0.42, 0, 0.08, 0, 0xffffff, 0.86, 1.08, 0.92, 20).ball(0.28, 0, -0.3, 0.06, 0xf0f0f0, 0.86, 1.1, 0.9); for (const e of [-1, 1]) king.ball(0.13, e * 0.23, -0.06, 0.26, 0xffffff, 1, 0.7, 0.7); king.add(...((c) => [c[0], 0xe0e0e0, c[1]])(cone(0.06, 0.24, 0, -0.03, 0.4, -0.25)));
  for (const e of [-1, 1]) crown.ball(0.115, e * 0.155, 0.06, 0.315, 0x0b0708, 1.1, 0.95, 0.6).ball(0.05, e * 0.155, 0.055, 0.385, 0xff5a10, 1, 1, 0.5); crown.ball(0.13, 0, -0.36, 0.27, 0x0b0708, 1, 1.15, 0.45); crown.add(new THREE.CylinderGeometry(0.385, 0.365, 0.12, 20, 1, true), 0xffc21a, new THREE.Matrix4().setPosition(0, 0.36, 0)); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; crown.add(...((c) => [c[0], 0xffc21a, c[1]])(cone(0.075, i % 3 ? 0.26 : 0.4, Math.sin(a) * 0.36, i % 3 ? 0.53 : 0.6, Math.cos(a) * 0.36, 0, 0, 5))); }
  crown.add(new THREE.TorusGeometry(0.62, 0.028, 6, 30, TAU * 0.78), 0xffe27a, new THREE.Matrix4().makeRotationZ(-0.2).setPosition(0, 0.2, -0.22));
  return { round: [round], onion: [onion, leaf], beast: [beast, face], king: [king, crown] };
}

export class NewFair extends Ground {
  /** `height(x, z)`: of the ground. `low`: for phones; `calm`: slower rides; `only`: some of the rides by name, and nothing else; `far`: as seen from the air over another part of the town, without the castle and with little people. */
  constructor({ height, low = false, calm = false, only = null, far = false }) {
    super({ height, low, calm }); this.group.name = 'new fair'; this.only = only; if (!only && !far) { this.castle = new Castle({ fair: this }); this.home = this.castle.group; } const has = (n) => !only || only.includes(n);
    if (has('wheel')) this.wheel(); if (has('flyer')) this.flyer(); if (has('drop') && !far) this.drop(); this.flat(has); if (!only) { this.arch(); this.vans(); } if (far) this.folk(); this.lamps();
  }

  /** Little people all over the grass, for when nobody will see them from near. */
  folk() {
    const N = this.low ? 130 : 380, m = riders(N, this.group, this.paint), M = new THREE.Matrix4(), list = Array.from({ length: N }, (_, i) => ({ s: -8 + 86 * noise(i, 41), o: 68 * (noise(i, 43) - 0.5), at: noise(i, 42), off: 3 * (noise(i, 46) - 0.5), lane: LANES.modern[i % 7 % 4], v: i % 3 ? 0 : 0.7 + 0.5 * noise(i, 44), e: noise(i, 45) < 0.5 ? -1 : 1 })), k = new THREE.Vector3(1, 1.15, 1);
    this.moving.push((dt, t) => { list.forEach((p, i) => { const n = p.lane.length - 1, u = (((p.at * n + p.e * p.v * t) % n) + n) % n, j = Math.floor(u), [s, o] = p.v ? beside(p.lane, j, p.off).map((v, c) => v + (beside(p.lane, j + 1, p.off)[c] - v) * (u - j)) : [p.s, p.o], [x, z] = MIDWAY.at(s, o), [sx, sz] = p.v ? MIDWAY.at(...p.lane[j]) : [0, 0], [tx, tz] = p.v ? MIDWAY.at(...p.lane[j + 1]) : [0, 0]; M.makeRotationY(p.v ? Math.atan2(tx - sx, tz - sz) + (p.e < 0 ? Math.PI : 0) : i).scale(k).setPosition(x, this.height(x, z) + 0.75 + (p.v ? 0 : 0.05 * Math.abs(Math.sin(t * 4 + i))), z); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; });
  }

  // --- the great rides

  wheel() {
    const { s, o, r, hub } = RIDES.wheel, g = this.spot(s, o, undefined, RIDES.wheel.turn), k = new Kit(), legs = new Kit(), turn = new THREE.Group(), N = 24, at = (a, q, z) => V(Math.cos(a) * q, Math.sin(a) * q, z); turn.position.y = hub; g.add(turn);
    for (const z of [-0.9, 0.9]) { k.add(new THREE.TorusGeometry(r, 0.13, 6, 96), 0xffffff, new THREE.Matrix4().setPosition(0, 0, z)).add(new THREE.TorusGeometry(r - 1.6, 0.08, 6, 96), 0xe4ecf6, new THREE.Matrix4().setPosition(0, 0, z)); for (let i = 0; i < N; i++) { const a = (i / N) * TAU; k.bar(at(a, 0.6, z * 0.6), at(a, r, z), 0.045, 0xf4f8ff, 4).bar(at(a, r, z), at(a + TAU / N / 2, r - 1.6, z), 0.04, 0xf4f8ff, 4).bar(at(a + TAU / N / 2, r - 1.6, z), at(a + TAU / N, r, z), 0.04, 0xf4f8ff, 4); } for (const e of [-1, 1]) legs.bar(V(0, hub, z * 1.9), V(e * 8.5, -0.5, z * 3.6), 0.34, 0xf4f8ff, 10); }
    for (let i = 0; i < N; i++) k.bar(at((i / N) * TAU, r, -0.9), at((i / N) * TAU, r, 0.9), 0.07, 0xffffff, 5); k.add(new THREE.CylinderGeometry(1.1, 1.1, 3.6, 20).rotateX(Math.PI / 2), 0xdfe7f2); legs.box(20, 0.7, 9, 0, 0.35, 0, 0xdfe5ee); this.mesh(k, turn); this.mesh(legs, g);
    for (const z of [-1.1, 1.1]) { this.string(turn, Array.from({ length: 150 }, (_, i) => at((i / 150) * TAU, r + 0.05, z)), HUES, 12, true); for (let i = 0; i < 12; i++) this.string(turn, Array.from({ length: 16 }, (_, j) => at((i / 12) * TAU, 2 + j * 1, z)), HUES[i % 6], 2, true); }
    const pod = new Kit(); pod.ball(0.85, 0, -1.35, 0, 0xffffff, 1, 0.75, 1.05).add(new THREE.CylinderGeometry(0.93, 0.93, 0.5, 18), 0x243447, new THREE.Matrix4().setPosition(0, -1.05, 0)).ball(0.9, 0, -0.78, 0, 0xffffff, 1, 0.4, 1.05); const pods = new THREE.InstancedMesh(pod.geometry, this.paint, N), c = new THREE.Color(), M = new THREE.Matrix4(); for (let i = 0; i < N; i++) pods.setColorAt(i, c.set(HUES[i % 6])); pods.castShadow = true; pods.frustumCulled = false; g.add(pods);
    let a = 0; this.moving.push((dt) => { a += dt * (this.calm ? 0.05 : 0.1); turn.rotation.z = a; for (let i = 0; i < N; i++) { const q = a + (i / N) * TAU; pods.setMatrixAt(i, M.makeTranslation(Math.cos(q) * r, hub + Math.sin(q) * r, 0)); } pods.instanceMatrix.needsUpdate = true; });
  }

  flyer() {
    const { s, o, high, r } = RIDES.flyer, g = this.spot(s, o), k = new Kit(), top = new THREE.Group(), hat = new Kit(), N = 24; for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) k.bar(V(x, 0, z), V(x, high, z), 0.12, 0xffffff); for (let y = 0; y < high; y += 1.6) for (const [a, b] of [[[-0.8, -0.8], [0.8, 0.8]], [[0.8, -0.8], [-0.8, 0.8]]]) { k.bar(V(a[0], y, a[1]), V(b[0], y + 1.6, a[1]), 0.05, 0xffffff, 4).bar(V(a[0], y, b[1]), V(b[0], y + 1.6, b[1]), 0.05, 0xffffff, 4); }
    k.add(new THREE.CylinderGeometry(6, 6.6, 0.7, 40), 0x18a0ff, new THREE.Matrix4().setPosition(0, 0.35, 0)); this.mesh(k, g); hat.add(new THREE.CylinderGeometry(1.4, r * 0.62, 1.5, 32, 1, true), 0xff2d55).add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.7, 32, 1, true), 0xffc400, new THREE.Matrix4().setPosition(0, -1.1, 0)).ball(1.4, 0, 1.4, 0, 0xffc400, 1, 1.3, 1); this.mesh(hat, top); g.add(top);
    this.string(top, Array.from({ length: 60 }, (_, i) => V(Math.cos((i / 60) * TAU) * r * 0.63, -1.1, Math.sin((i / 60) * TAU) * r * 0.63)), HUES, 6, true); for (const [x, z] of [[-0.95, -0.95], [0.95, 0.95]]) this.string(g, Array.from({ length: 60 }, (_, i) => V(x, 1 + (i / 60) * (high - 2), z)), HUES, 6);
    const seats = riders(N, g, this.paint), rope = new THREE.BufferGeometry(); rope.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); const ropes = new THREE.LineSegments(rope, new THREE.LineBasicMaterial({ color: 0xe8edf5 })); ropes.frustumCulled = false; g.add(ropes); const M = new THREE.Matrix4(), E = new THREE.Euler(); let a = 0;
    this.moving.push((dt, t) => { a += dt * (this.calm ? 0.35 : 0.75); const y = high - 5 - 6 * (0.5 + 0.5 * Math.cos(t * 0.16)); top.position.y = y; top.rotation.y = -a; for (let i = 0; i < N; i++) { const q = a + (i / N) * TAU, R = r + 1.6 + (i % 2) * 1.2, c = Math.cos(q), z = Math.sin(q), h = y - 7.4; rope.attributes.position.setXYZ(i * 2, c * r * 0.62, y - 1.4, z * r * 0.62); rope.attributes.position.setXYZ(i * 2 + 1, c * R, h + 0.9, z * R); seats.setMatrixAt(i, M.makeRotationFromEuler(E.set(0, -q + Math.PI, 0.32, 'YXZ')).setPosition(c * R, h, z * R)); } rope.attributes.position.needsUpdate = seats.instanceMatrix.needsUpdate = true; });
  }

  /** Three that keep to the ground: build/flat-rides.js. */
  flat(has) { for (const [name, make] of [['dodgems', dodgems], ['waltzer', waltzer], ['octopus', octopus]]) { if (!has(name)) continue; const { s, o, turn = 0 } = RIDES[name], g = this.spot(s, o, undefined, turn); g.name = name; this.moving.push(make(g, { paint: this.paint, calm: this.calm, string: (...a) => this.string(...a), sign: (...a) => this.sign(...a) })); } }

  drop() {
    const { s, o, high, turn } = RIDES.drop, g = this.spot(s, o, undefined, turn), k = new Kit(), cab = new THREE.Group(), ring = new Kit(), N = 16; k.box(1.7, high, 1.7, 0, high / 2, 0, 0x2b2f55).add(...((c) => [c[0], 0xff2d55, c[1]])(cone(2, 3.2, 0, high + 1.6, 0, 0, 0, 4))).box(8, 0.8, 8, 0, 0.4, 0, 0xffc400); this.mesh(k, g); ring.box(4.4, 1.1, 4.4, 0, 0, 0, 0xff2d55).box(5, 0.2, 5, 0, -0.5, 0, 0xffffff); this.mesh(ring, cab); g.add(cab);
    for (const [x, z] of [[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]]) this.string(g, Array.from({ length: 80 }, (_, i) => V(x, 1 + (i / 80) * (high - 1), z)), HUES, 5); const who = riders(N, cab, this.paint), M = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const f = Math.floor(i / 4), a = (f * Math.PI) / 2, e = (i % 4) * 1.05 - 1.57; who.setMatrixAt(i, M.makeRotationY(a).setPosition(Math.sin(a) * 2.45 + Math.cos(a) * e, -0.3, Math.cos(a) * 2.45 - Math.sin(a) * e)); }
    this.moving.push((dt, t) => { const q = (t + 6) % 15, up = q < 8 ? (q / 8) ** 1.2 : q < 10 ? 1 : Math.max(0, 1 - ((q - 10) / (this.calm ? 3 : 1.7)) ** 2); cab.position.y = 2 + up * (high - 5); });
  }

  /** The way in, blown up like a castle, and vans and gazebos wherever there is room. */
  arch() {
    const { s, o, turn } = RIDES.arch, g = this.spot(s, o, undefined, turn), k = new Kit(), c = new THREE.CatmullRomCurve3([V(0, -0.5, -5.6), V(0, 4.5, -5.6), V(0, 7.3, -3.4), V(0, 7.9, 0), V(0, 7.3, 3.4), V(0, 4.5, 5.6), V(0, -0.5, 5.6)]); for (let i = 0; i < 14; i++) k.add(new THREE.TubeGeometry(new THREE.LineCurve3(c.getPoint(i / 14), c.getPoint((i + 1.02) / 14)), 1, 0.72, 14), HUES[i % 6]); this.mesh(k, g);
    for (const e of [-1, 1]) { const b = this.sign(8.6, 1.5, (d, w, h) => { d.fillStyle = '#12123a'; d.beginPath(); d.roundRect(0, 0, w, h, 0.3); d.fill(); d.fillStyle = '#ffd400'; d.font = '900 0.86px "Arial Black", Impact, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText('NEWENT ONION FAYRE', w / 2, h / 2 + 0.03, w - 0.5); }); b.material.side = THREE.FrontSide; b.position.set(e * 0.8, 5.7, 0); b.rotation.y = (e * Math.PI) / 2; g.add(b); }
  }
  vans() {
    const WORDS = ['ONION RINGS', 'ONION BHAJIS', 'HOT DOGS', 'CANDY FLOSS', 'BEAST BURGERS', 'ICES', 'BEAST HATS', 'BALLOONS'];
    VANS.forEach(([s, o, turn], i) => { const g = this.spot(s, o, undefined, turn), k = new Kit(), col = HUES[i % 6], f = 1; k.box(4.6, 2.1, 2, 0, 1.45, 0, col).box(4.7, 0.14, 2.1, 0, 2.56, 0, 0xffffff).box(3.4, 0.95, 0.06, 0, 1.75, f * 1.0, 0x241a1c).box(3.4, 0.08, 0.5, 0, 1.22, f * 1.2, 0xffffff); for (const x of [-1.5, 1.5]) k.add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14).rotateX(Math.PI / 2), 0x16161a, new THREE.Matrix4().setPosition(x, 0.34, f * 0.9)); for (let j = 0; j < 8; j++) k.add(new THREE.BoxGeometry(0.43, 0.05, 1.2), j % 2 ? 0xffffff : col, new THREE.Matrix4().makeRotationX(f * 0.32).setPosition(-1.5 + j * 0.43, 2.35, f * 1.5)); this.mesh(k, g);
      const b = this.sign(4.2, 0.8, (d, w, h) => { d.fillStyle = '#12123a'; d.beginPath(); d.roundRect(0, 0, w, h, 0.2); d.fill(); d.fillStyle = '#ffffff'; d.font = '900 0.5px "Arial Black", Impact, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText(WORDS[i], w / 2, h / 2, w - 0.3); }); b.material.side = THREE.FrontSide; b.position.set(0, 3.05, 0.95); g.add(b); const back = new THREE.Mesh(b.geometry, b.material); back.position.set(0, 3.05, 0.9); back.rotation.y = Math.PI; g.add(back); this.string(g, Array.from({ length: 16 }, (_, j) => V(-2.3 + j * 0.306, 2.62, f * 1.05)), HUES, 3); });
    const tent = new Kit(); tent.add(new THREE.ConeGeometry(2.5, 1.5, 4, 1, true).rotateY(Math.PI / 4), 0xffffff, new THREE.Matrix4().setPosition(0, 3.2, 0)); for (const x of [-1.7, 1.7]) for (const z of [-1.7, 1.7]) tent.bar(V(x, 0, z), V(x, 2.5, z), 0.05, 0xdddddd); const spots = GAZEBOS, many = new THREE.InstancedMesh(tent.geometry, this.paint, spots.length), M = new THREE.Matrix4(), c = new THREE.Color(); spots.forEach(([s, o, turn], i) => { const [x, z] = MIDWAY.at(s, o); many.setMatrixAt(i, M.makeRotationY(turn - 0.13).setPosition(x, this.height(x, z), z)); many.setColorAt(i, c.set(HUES[(i * 5) % 6])); }); many.castShadow = many.receiveShadow = true; many.frustumCulled = false; this.group.add(many);
  }

  // --- balloons and hats

  /** `crowd`: everybody at the fair (build/crowd.js). Some carry a balloon, and some have the Beast on their heads. */
  give(crowd) {
    const kinds = shapes(), free = crowd.people.filter((p) => !/^(sit|ride|slide|serve|throw)$/.test(p.move)), list = []; let n = 0; this.crowd = crowd; const next = () => { const i = n++, kind = i % 2 ? 'round' : ['onion', 'beast', 'king'][(i / 2) % 3]; return { kind, hue: kind === 'onion' ? [0xe9a227, 0xc9283f, 0xf4ead2, 0xd9771b][i % 4] : kind === 'beast' ? [0xf28aa0, 0x9a5a3c, 0xff6fb0, 0xc98a5a][i % 4] : kind === 'king' ? [0xcfd6de, 0x9fe07a, 0xb79be8][i % 3] : HUES[Math.floor(noise(i, 9) * 6)], w: noise(i, 11) }; };
    free.forEach((p, i) => { if (p.who.kind === 'child' || i % 3 === 0) list.push({ ...next(), p, up: 1 + 0.5 * noise(i, 12), size: 0.5 }); });
    for (const [s, o] of [[57.5, 3.6], [40.6, -1.6], [8.4, 2.6], [66.4, -5.6]]) { const [x, z] = MIDWAY.at(s, o), y = this.height(x, z), who = crowd.add({ move: 'wave', x, y, z, face: noise(s) * 6 }); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.32 * Math.sqrt(i); list.push({ ...next(), tie: V(x + 0.3, y + 1.2, z), at: V(x + 0.3 + Math.cos(a) * r, y + 3.6 - r * 0.6 + 0.35 * noise(i, 14), z + Math.sin(a) * r), size: 0.55, seller: who }); } }
    for (let i = 0; i < 34; i++) { const [x, z] = MIDWAY.at(-8 + 88 * noise(i, 15), 50 * (noise(i, 16) - 0.45)); list.push({ ...next(), loose: V(x, this.height(x, z), z), speed: 0.9 + 0.7 * noise(i, 17), start: 60 * noise(i, 18), size: 0.8 }); }
    const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 110, specular: 0x666666, emissive: 0x0c0c0c }), make = (kit, count, colours) => { const m = new THREE.InstancedMesh(kit.geometry, shiny, count), c = new THREE.Color(); colours?.forEach((h, i) => m.setColorAt(i, c.set(h))); m.frustumCulled = false; m.castShadow = true; this.group.add(m); return m; };
    this.sets = Object.entries(kinds).map(([kind, [skin, trim]]) => { const of = list.filter((b) => b.kind === kind); return { of, parts: [make(skin, of.length, of.map((b) => b.hue)), ...(trim ? [make(trim, of.length)] : [])] }; });
    this.lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf6f6f6, transparent: true, opacity: 0.55 })); this.tied = list.filter((b) => !b.loose); this.lines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.tied.length * 6), 3)); this.lines.frustumCulled = false; this.group.add(this.lines);
    this.hatted = crowd.people.filter((p, i) => p.who.head && !/^slide$/.test(p.move) && noise(i, 21) < 0.42).slice(0, this.low ? 40 : 110); const fur = [0x7a4a34, 0x5c3a2c, 0xd98a94, 0x8f5a40]; this.hats = [make(kinds.beast[0], this.hatted.length, this.hatted.map((_, i) => fur[i % 4])), make(kinds.beast[1], this.hatted.length)];
  }

  carry(t) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = V(), hand = V(), k = V(), wind = this.calm ? 0.4 : 1;
    for (const { of, parts } of this.sets) of.forEach((b, i) => {
      if (b.p) { this.crowd.hand(b.p, 'l', hand); at.copy(hand); at.y += b.up + 0.35; at.x += 0.13 * wind * Math.sin(t * 1.1 + b.w * 40); at.z += 0.13 * wind * Math.cos(t * 0.9 + b.w * 30); (b.from ??= V()).copy(hand); (b.to ??= V()).copy(at); }
      else if (b.at) { at.copy(b.at); at.x += 0.08 * wind * Math.sin(t * 1.2 + b.w * 40); b.from = b.tie; (b.to ??= V()).copy(at); } else { const up = ((t + b.start) * b.speed) % 70; at.copy(b.loose); at.y += 2 + up; at.x += up * 0.22 + Math.sin(t * 0.5 + b.w * 9); at.z += Math.cos(t * 0.4 + b.w * 7); }
      M.compose(at, q.setFromEuler(e.set(0.08 * Math.sin(t + b.w * 20), b.w * 40 + t * (b.w - 0.5) * 0.5, 0.1 * Math.sin(t * 1.3 + b.w * 50))), k.setScalar(b.size)); for (const m of parts) m.setMatrixAt(i, M);
    });
    for (const { parts } of this.sets) for (const m of parts) m.instanceMatrix.needsUpdate = true; const p = this.lines.geometry.attributes.position; this.tied.forEach((b, i) => { p.setXYZ(i * 2, b.from.x, b.from.y, b.from.z); p.setXYZ(i * 2 + 1, b.to.x, b.to.y - 0.5 * b.size, b.to.z); }); p.needsUpdate = true;
    const S = new THREE.Matrix4(); this.hatted.forEach((h, i) => { const tall = h.who.height; this.crowd.head(h, M, tall * 0.088, tall * 0.004).multiply(S.makeScale(tall * 0.158, tall * 0.13, tall * 0.15)); for (const m of this.hats) m.setMatrixAt(i, M); }); for (const m of this.hats) m.instanceMatrix.needsUpdate = true;
  }

  /** `t`: seconds since you came through the doors; `height`: of the picture, in pixels. */
  update(t, dt, height) {
    this.u.uTime.value = t; this.u.uScale.value = height; for (const f of this.moving) f(dt, t); this.castle?.update(t, dt, this.crowd); if (this.crowd) this.carry(t);
  }
}
