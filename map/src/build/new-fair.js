import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MIDWAY } from '../world/grounds.js';
import { COASTER, RIDES, STATION, car, doors } from '../world/new-fair.js';
import { canvas, noise, picture } from '../fx/title.js';

/**
 * What a modern Onion Fayre has that the old one had not: a ghost train with its station, a great wheel, a roller coaster, chairs
 * on a tower, a tower that drops you, food vans and gazebos, all in lights; hundreds of balloons, half of them onions, the
 * Beast's head and the Forsaken's; and hats of the Beast. Where the rides stand is in world/new-fair.js; the people, the lanes
 * and the stalls are build/celebration.js. It has no light or camera of its own.
 */
const TAU = Math.PI * 2, V = (...a) => new THREE.Vector3(...a), HUES = [0xff2d55, 0xffc400, 0x18a0ff, 0x27d17c, 0xb23bff, 0xff7a00], UP = V(0, 1, 0);

/** Pieces with a colour each, put together into one. */
class Kit {
  /** `tone`: how light the paint is; pure white would glare in this sun. */
  constructor(tone = 0.55) { this.all = []; this.tone = tone; }
  add(g, colour, place = new THREE.Matrix4()) { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(place); const c = new THREE.Color(colour).multiplyScalar(this.tone), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!/^(position|normal|color)$/.test(k)) g.deleteAttribute(k); this.all.push(g); return this; }
  box(w, h, d, x, y, z, colour, turn = 0) { return this.add(new THREE.BoxGeometry(w, h, d), colour, new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)); }
  /** A round bar between two places. */
  bar(a, b, r, colour, sides = 6) { const d = b.clone().sub(a), l = d.length(); return this.add(new THREE.CylinderGeometry(r, r, l, sides, 1), colour, new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1))); }
  ball(r, x, y, z, colour, sx = 1, sy = 1, sz = 1, n = 14) { return this.add(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), colour, new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z)); }
  get geometry() { return mergeGeometries(this.all); }
}
const cone = (r, h, x, y, z, tilt = 0, roll = 0, n = 8) => { const g = new THREE.ConeGeometry(r, h, n); return [g, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, 0, roll)).setPosition(x, y, z)]; };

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

/** Lamps that chase one another: `aAt` is how far along its string each stands. */
const LIGHTS = { vertexShader: 'attribute float aAt; attribute vec3 aHue; uniform float uScale, uTime; varying vec3 vC; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float k = .5 + .5 * sin(aAt * 6.2832 - uTime * 5.); vC = mix(aHue, vec3(1.), .25) * (.4 + 1.1 * k * k); gl_PointSize = clamp(uScale * .34 / max(1., -p.z), 1.6, 40.); }', fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vC * (1. + 1.5 * smoothstep(.6, 0., d)), smoothstep(1., .55, d)); }' };

export class NewFair {
  /** `height(x, z)`: of the ground. `low`: for phones; `calm`: slower rides. */
  constructor({ height, low = false, calm = false }) {
    Object.assign(this, { height, low, calm }); this.group = new THREE.Group(); this.group.name = 'new fair'; this.moving = []; this.strings = { p: [], at: [], hue: [] }; this.u = { uScale: { value: 600 }, uTime: { value: 0 } };
    this.paint = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x1c1c1c, side: THREE.DoubleSide }); this.base = height(...MIDWAY.at(STATION.s, 0));
    this.station(); this.wheel(); this.flyer(); this.drop(); this.coaster(); this.arch(); this.vans(); this.lamps();
  }

  /** A place of its own in the fair: x along the midway, z to its right, y up from the ground there. */
  spot(s, o, y) { const [x, z] = MIDWAY.at(s, o), g = new THREE.Group(); g.position.set(x, y ?? this.height(x, z), z); g.rotation.y = Math.atan2(-MIDWAY.dz, MIDWAY.dx); this.group.add(g); g.updateMatrixWorld(true); return g; }
  mesh(kit, parent, material = this.paint) { const m = new THREE.Mesh(kit.geometry ?? kit, material); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  /** A string of lamps through some places in `parent`. Those that move have a string to themselves. */
  string(parent, pts, hue, turns = 1, moves = false) {
    const to = moves ? { p: [], at: [], hue: [] } : this.strings, c = new THREE.Color(), v = V(); pts.forEach((p, i) => { v.copy(p); if (!moves) parent.localToWorld(v); to.p.push(v.x, v.y, v.z); to.at.push((i / pts.length) * turns); c.set(Array.isArray(hue) ? hue[i % hue.length] : hue); to.hue.push(c.r, c.g, c.b); }); if (moves) parent.add(this.points(to));
  }
  points({ p, at, hue }) { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', p, 3], ['aAt', at, 1], ['aHue', hue, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); const o = new THREE.Points(g, (this.glow ??= new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, ...LIGHTS }))); o.frustumCulled = false; return o; }
  lamps() { this.group.add(this.points(this.strings)); }
  sign(w, h, draw, k = 64) { const map = picture(canvas(w * k, h * k, (g) => { g.scale(k, k); draw(g, w, h); })); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: 0xa4a4a4, transparent: true, side: THREE.DoubleSide })); }

  // --- the ghost train

  station() {
    const { wide: W, deep: D, high: H, o } = STATION, g = this.spot(STATION.s, 0, this.base), k = new Kit(), dark = new Kit(), z0 = -o, DOOR = { w: 2.6, h: 3.3 }; this.home = g;
    // x runs away from you into the building; its front is at x = 0
    const front = this.sign(W, H + 2.5, (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2a0b52'); sky.addColorStop(0.55, '#5b1a8c'); sky.addColorStop(1, '#13203f'); c.beginPath(); c.moveTo(0, h); c.lineTo(0, 3.4); for (let i = 0; i < 9; i++) { const a = (i / 9) * w, b = w / 9, up = [0.9, 2, 1, 2.6, 0.2, 2.6, 1, 2, 0.9][i]; c.lineTo(a + b * 0.1, 3.4 - up * 0.4); c.lineTo(a + b * 0.5, 3 - up); c.lineTo(a + b * 0.9, 3.4 - up * 0.4); } c.lineTo(w, 3.4); c.lineTo(w, h); c.fillStyle = sky; c.fill(); c.save(); c.clip();
      c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(w * 0.84, 4.5, 1.15, 0, 7); c.fill(); c.fillStyle = '#1a0733'; for (let i = 0; i < 9; i++) { const x = noise(i, 3) * w, y = 3.4 + noise(i, 4) * 3, s = 0.35 + 0.4 * noise(i, 5); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s, y - s, x - 2 * s, y); c.quadraticCurveTo(x - s, y - 0.2 * s, x, y + 0.5 * s); c.quadraticCurveTo(x + s, y - 0.2 * s, x + 2 * s, y); c.quadraticCurveTo(x + s, y - s, x, y); c.fill(); }
      for (const [x, y, s] of [[1.9, h - 3.6, 1.15], [w - 1.8, h - 3.4, 1.25], [w * 0.5, h - 2.3, 0.95]]) { c.fillStyle = '#e9fff6'; c.beginPath(); c.moveTo(x - s, y + 2 * s); c.quadraticCurveTo(x - s, y - s, x, y - s); c.quadraticCurveTo(x + s, y - s, x + s, y + 2 * s); for (let i = 0; i < 4; i++) c.quadraticCurveTo(x + s - (i + 0.25) * s * 0.5, y + 1.5 * s, x + s - (i + 1) * s * 0.5, y + 2 * s); c.fill(); c.fillStyle = '#12061f'; for (const e of [-1, 1]) { c.beginPath(); c.ellipse(x + e * 0.36 * s, y - 0.1 * s, 0.17 * s, 0.27 * s, 0, 0, 7); c.fill(); } c.beginPath(); c.ellipse(x, y + 0.55 * s, 0.22 * s, 0.34 * s, 0, 0, 7); c.fill(); }
      c.restore(); c.globalCompositeOperation = 'destination-out'; for (const z of [o, -o]) c.fillRect(w / 2 - z - DOOR.w / 2, h - DOOR.h - 0.25, DOOR.w, DOOR.h + 0.25); c.globalCompositeOperation = 'source-over';
      for (const z of [o, -o]) { c.strokeStyle = z > 0 ? '#39ff9a' : '#ff3d81'; c.lineWidth = 0.22; c.strokeRect(w / 2 - z - DOOR.w / 2, h - DOOR.h - 0.25, DOOR.w, DOOR.h + 0.4); }
    }); front.position.set(-0.05, (H + 2.5) / 2, 0); front.rotation.y = -Math.PI / 2; front.castShadow = true; g.add(front);
    for (const z of [-W / 2, W / 2]) k.box(D, H - 1, 0.3, D / 2, (H - 1) / 2, z, 0x35105f); k.box(0.3, H - 1, W, D, (H - 1) / 2, 0, 0x35105f).box(D, 0.3, W, D / 2, H - 1, 0, 0x20093d);
    dark.box(D, 0.1, W, D / 2, 0.3, 0, 0x020103).box(D - 0.4, 0.1, W - 0.4, D / 2, H - 1.4, 0, 0x020103).box(0.1, H - 1, W - 0.4, D - 0.3, (H - 1) / 2, 0, 0x020103); for (const z of [0, -4, 4.2]) dark.box(D, H - 1, 0.1, D / 2, (H - 1) / 2, z, 0x020103); g.add(new THREE.Mesh(dark.geometry, new THREE.MeshBasicMaterial({ color: 0x050308 })));
    // the platform, its canopy and the rails
    k.box(17, 0.62, 5.4, -9.4, 0.31, z0 - 4.2, 0x3b3f55).box(17, 0.06, 0.4, -9.4, 0.65, z0 - 1.75, 0xffd400).box(17, 0.06, 10, -9.2, 0.02, 0, 0x4a3a2c); for (const x of [-3, -8, -13, -17]) k.bar(V(x, 0.6, z0 - 6.5), V(x, 4.1, z0 - 6.5), 0.09, 0xe8e8f0, 10); k.box(15.6, 0.16, 3.2, -9.9, 4.15, z0 - 5.2, 0x7a1fd0).box(15.6, 0.5, 0.12, -9.9, 4.05, z0 - 3.6, 0xff2d81);
    for (const z of [z0, -z0]) { for (const e of [-0.45, 0.45]) k.bar(V(D - 1, 0.42, z + e), V(-18.6, 0.42, z + e), 0.045, 0xd4d8e0); for (let x = 7; x > -18.5; x -= 0.9) k.box(0.22, 0.1, 1.3, x, 0.32, z, 0x5a3e28); } this.mesh(k, g);
    const name = this.sign(12.4, 2.5, (c, w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 900 1.62px Impact, "Arial Black", sans-serif'; c.lineJoin = 'round'; c.strokeStyle = '#12061f'; c.lineWidth = 0.55; c.strokeText('GHOST TRAIN', w / 2, h / 2, w - 0.8); c.strokeStyle = '#39ff9a'; c.lineWidth = 0.26; c.strokeText('GHOST TRAIN', w / 2, h / 2, w - 0.8); c.fillStyle = '#f4fff9'; c.fillText('GHOST TRAIN', w / 2, h / 2, w - 0.8); }); name.position.set(-0.5, 5.9, 0); name.rotation.set(0, -Math.PI / 2, 0); g.add(name);
    const line = (a, b, n) => Array.from({ length: n }, (_, i) => a.clone().lerp(b, i / n)); this.string(g, line(V(-0.35, 4.55, -W / 2), V(-0.35, 4.55, W / 2), 60), HUES, 10); this.string(g, line(V(-2.2, 3.75, z0 - 3.5), V(-17.6, 3.75, z0 - 3.5), 50), [0x39ff9a, 0xff3d81], 8);
    // the doors that you come through, and your car, with one behind it at the platform
    this.leaves = [-1, 1].map((e) => { const h = new THREE.Group(), leaf = this.sign(DOOR.w / 2, DOOR.h, (c, w, q) => { c.fillStyle = '#7d1230'; c.fillRect(0, 0, w, q); c.strokeStyle = '#ffcf40'; c.lineWidth = 0.08; c.strokeRect(0.08, 0.08, w - 0.16, q - 0.16); c.fillStyle = '#f6f2e2'; c.beginPath(); c.arc(e > 0 ? 0 : w, 1.3, 0.62, 0, 7); c.fill(); c.fillRect(e > 0 ? 0 : w - 0.34, 1.6, 0.34, 0.62); c.fillStyle = '#12061f'; c.beginPath(); c.arc(e > 0 ? 0.26 : w - 0.26, 1.28, 0.17, 0, 7); c.fill(); }); h.position.set(0, 0.35, z0 + (e * DOOR.w) / 2); leaf.position.set(0, DOOR.h / 2, (-e * DOOR.w) / 4); leaf.rotation.y = -Math.PI / 2; h.add(leaf); g.add(h); return { h, e }; });
    const cart = () => { const c = new Kit(), RED = 0xc4123c; c.box(2.3, 0.16, 1.25, 1.1, 0.62, 0, 0x15151c).box(0.14, 0.75, 1.25, 2.2, 1.05, 0, RED).box(1.9, 0.5, 0.08, 1.2, 0.95, -0.6, RED).box(1.9, 0.5, 0.08, 1.2, 0.95, 0.6, RED).box(0.5, 0.12, 1.1, 1.75, 0.98, 0, 0x201018).ball(0.62, 0.05, 0.86, 0, RED, 0.9, 0.55, 1).ball(0.27, -0.42, 1.1, 0, 0xf6f2e2, 1, 0.95, 0.9).ball(0.15, -0.5, 0.92, 0, 0xf6f2e2, 1, 0.8, 1).bar(V(0.42, 1.42, -0.55), V(0.42, 1.42, 0.55), 0.03, 0xffd23f, 8).bar(V(0.42, 1.42, -0.55), V(0.42, 0.95, -0.6), 0.03, 0xffd23f, 8).bar(V(0.42, 1.42, 0.55), V(0.42, 0.95, 0.6), 0.03, 0xffd23f, 8); for (const e of [-1, 1]) c.ball(0.075, -0.64, 1.14, e * 0.1, 0x39ff9a); for (const x of [0.3, 1.9]) for (const z of [-0.45, 0.45]) c.add(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 14).rotateX(Math.PI / 2), 0x909098, new THREE.Matrix4().setPosition(x, 0.58, z)); return c; };
    this.car = this.mesh(cart(), g); this.car.position.z = z0; for (const x of [-13.6, -4, 1.6]) this.mesh(cart(), g).position.set(x, 0, -z0);
  }

  // --- the great rides

  wheel() {
    const { s, o, r, hub } = RIDES.wheel, g = this.spot(s, o), k = new Kit(), legs = new Kit(), turn = new THREE.Group(), N = 24, at = (a, q, z) => V(Math.cos(a) * q, Math.sin(a) * q, z); turn.position.y = hub; g.add(turn);
    for (const z of [-0.9, 0.9]) { k.add(new THREE.TorusGeometry(r, 0.13, 6, 96), 0xffffff, new THREE.Matrix4().setPosition(0, 0, z)).add(new THREE.TorusGeometry(r - 1.6, 0.08, 6, 96), 0xe4ecf6, new THREE.Matrix4().setPosition(0, 0, z)); for (let i = 0; i < N; i++) { const a = (i / N) * TAU; k.bar(at(a, 0.6, z * 0.6), at(a, r, z), 0.045, 0xf4f8ff, 4).bar(at(a, r, z), at(a + TAU / N / 2, r - 1.6, z), 0.04, 0xf4f8ff, 4).bar(at(a + TAU / N / 2, r - 1.6, z), at(a + TAU / N, r, z), 0.04, 0xf4f8ff, 4); } for (const e of [-1, 1]) legs.bar(V(0, hub, z * 1.9), V(e * 8.5, -0.5, z * 3.6), 0.34, 0xf4f8ff, 10); }
    for (let i = 0; i < N; i++) k.bar(at((i / N) * TAU, r, -0.9), at((i / N) * TAU, r, 0.9), 0.07, 0xffffff, 5); k.add(new THREE.CylinderGeometry(1.1, 1.1, 3.6, 20).rotateX(Math.PI / 2), 0xdfe7f2); legs.box(20, 0.7, 9, 0, 0.35, 0, 0xdfe5ee); this.mesh(k, turn); this.mesh(legs, g);
    for (const z of [-1.1, 1.1]) { this.string(turn, Array.from({ length: 150 }, (_, i) => at((i / 150) * TAU, r + 0.05, z)), HUES, 12, true); for (let i = 0; i < 12; i++) this.string(turn, Array.from({ length: 16 }, (_, j) => at((i / 12) * TAU, 2 + j * 1, z)), HUES[i % 6], 2, true); }
    const pod = new Kit(); pod.ball(0.85, 0, -1.35, 0, 0xffffff, 1, 0.75, 1.05).add(new THREE.CylinderGeometry(0.93, 0.93, 0.5, 18), 0x243447, new THREE.Matrix4().setPosition(0, -1.05, 0)).ball(0.9, 0, -0.78, 0, 0xffffff, 1, 0.4, 1.05); const pods = new THREE.InstancedMesh(pod.geometry, this.paint, N), c = new THREE.Color(), M = new THREE.Matrix4(); for (let i = 0; i < N; i++) pods.setColorAt(i, c.set(HUES[i % 6])); pods.castShadow = true; pods.frustumCulled = false; g.add(pods);
    let a = 0; this.moving.push((dt) => { a += dt * (this.calm ? 0.05 : 0.1); turn.rotation.z = a; for (let i = 0; i < N; i++) { const q = a + (i / N) * TAU; pods.setMatrixAt(i, M.makeTranslation(Math.cos(q) * r, hub + Math.sin(q) * r, 0)); } pods.instanceMatrix.needsUpdate = true; });
  }

  /** Little people for the rides that are never near: `n` of them, put where `where(i, M)` says. */
  riders(n, parent) { const k = new Kit(); k.box(0.42, 0.55, 0.26, 0, 0.3, 0, 0xffffff).ball(0.14, 0, 0.74, 0, 0xe2a988).box(0.4, 0.16, 0.5, 0, 0.02, 0.2, 0x26344e).box(0.12, 0.5, 0.12, -0.28, 0.75, 0, 0xe2a988).box(0.12, 0.5, 0.12, 0.28, 0.75, 0, 0xe2a988); const m = new THREE.InstancedMesh(k.geometry, this.paint, n), c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(HUES[Math.floor(noise(i, 7) * 6)])); m.frustumCulled = false; m.castShadow = true; parent.add(m); return m; }

  flyer() {
    const { s, o, high, r } = RIDES.flyer, g = this.spot(s, o), k = new Kit(), top = new THREE.Group(), hat = new Kit(), N = 24; for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) k.bar(V(x, 0, z), V(x, high, z), 0.12, 0xffffff); for (let y = 0; y < high; y += 1.6) for (const [a, b] of [[[-0.8, -0.8], [0.8, 0.8]], [[0.8, -0.8], [-0.8, 0.8]]]) { k.bar(V(a[0], y, a[1]), V(b[0], y + 1.6, a[1]), 0.05, 0xffffff, 4).bar(V(a[0], y, b[1]), V(b[0], y + 1.6, b[1]), 0.05, 0xffffff, 4); }
    k.add(new THREE.CylinderGeometry(6, 6.6, 0.7, 40), 0x18a0ff, new THREE.Matrix4().setPosition(0, 0.35, 0)); this.mesh(k, g); hat.add(new THREE.CylinderGeometry(1.4, r * 0.62, 1.5, 32, 1, true), 0xff2d55).add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.7, 32, 1, true), 0xffc400, new THREE.Matrix4().setPosition(0, -1.1, 0)).ball(1.4, 0, 1.4, 0, 0xffc400, 1, 1.3, 1); this.mesh(hat, top); g.add(top);
    this.string(top, Array.from({ length: 60 }, (_, i) => V(Math.cos((i / 60) * TAU) * r * 0.63, -1.1, Math.sin((i / 60) * TAU) * r * 0.63)), HUES, 6, true); for (const [x, z] of [[-0.95, -0.95], [0.95, 0.95]]) this.string(g, Array.from({ length: 60 }, (_, i) => V(x, 1 + (i / 60) * (high - 2), z)), HUES, 6);
    const seats = this.riders(N, g), rope = new THREE.BufferGeometry(); rope.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); const ropes = new THREE.LineSegments(rope, new THREE.LineBasicMaterial({ color: 0xe8edf5 })); ropes.frustumCulled = false; g.add(ropes); const M = new THREE.Matrix4(), E = new THREE.Euler(); let a = 0;
    this.moving.push((dt, t) => { a += dt * (this.calm ? 0.35 : 0.75); const y = high - 5 - 6 * (0.5 + 0.5 * Math.cos(t * 0.16)); top.position.y = y; top.rotation.y = -a; for (let i = 0; i < N; i++) { const q = a + (i / N) * TAU, R = r + 1.6 + (i % 2) * 1.2, c = Math.cos(q), z = Math.sin(q), h = y - 7.4; rope.attributes.position.setXYZ(i * 2, c * r * 0.62, y - 1.4, z * r * 0.62); rope.attributes.position.setXYZ(i * 2 + 1, c * R, h + 0.9, z * R); seats.setMatrixAt(i, M.makeRotationFromEuler(E.set(0, -q + Math.PI, 0.32, 'YXZ')).setPosition(c * R, h, z * R)); } rope.attributes.position.needsUpdate = seats.instanceMatrix.needsUpdate = true; });
  }

  drop() {
    const { s, o, high } = RIDES.drop, g = this.spot(s, o), k = new Kit(), cab = new THREE.Group(), ring = new Kit(), N = 16; k.box(1.7, high, 1.7, 0, high / 2, 0, 0x2b2f55).add(...((c) => [c[0], 0xff2d55, c[1]])(cone(2, 3.2, 0, high + 1.6, 0, 0, 0, 4))).box(8, 0.8, 8, 0, 0.4, 0, 0xffc400); this.mesh(k, g); ring.box(4.4, 1.1, 4.4, 0, 0, 0, 0xff2d55).box(5, 0.2, 5, 0, -0.5, 0, 0xffffff); this.mesh(ring, cab); g.add(cab);
    for (const [x, z] of [[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]]) this.string(g, Array.from({ length: 80 }, (_, i) => V(x, 1 + (i / 80) * (high - 1), z)), HUES, 5); const who = this.riders(N, cab), M = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const f = Math.floor(i / 4), a = (f * Math.PI) / 2, e = (i % 4) * 1.05 - 1.57; who.setMatrixAt(i, M.makeRotationY(a).setPosition(Math.sin(a) * 2.45 + Math.cos(a) * e, -0.3, Math.cos(a) * 2.45 - Math.sin(a) * e)); }
    this.moving.push((dt, t) => { const q = (t + 6) % 15, up = q < 8 ? (q / 8) ** 1.2 : q < 10 ? 1 : Math.max(0, 1 - ((q - 10) / (this.calm ? 3 : 1.7)) ** 2); cab.position.y = 2 + up * (high - 5); });
  }

  coaster() {
    const y = (x, z) => this.height(x, z), pts = COASTER.map(([s, o, h]) => { const [x, z] = MIDWAY.at(s, o); return V(x, y(x, z) + h, z); }), ups = COASTER.map(([, , , a, b, c]) => { const [dx, dz] = MIDWAY.on, [lx, lz] = MIDWAY.left; return V(dx * a + lx * b, c, dz * a + lz * b).normalize(); });
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'), n = this.low ? 420 : 760, L = pts.length, frame = (u, out = {}) => { const k = (((u % 1) + 1) % 1) * L, i = Math.floor(k) % L; out.p = curve.getPoint(k / L); out.t = curve.getTangent(k / L); out.up = ups[i].clone().lerp(ups[(i + 1) % L], k - Math.floor(k)).addScaledVector(out.t, 0); out.side = out.t.clone().cross(out.up).normalize(); out.up = out.side.clone().cross(out.t).normalize(); return out; };
    const f = Array.from({ length: n + 1 }, (_, i) => frame(i / n)), k = new Kit(); for (const [e, h, r, c] of [[-0.55, 0, 0.09, 0xff7a00], [0.55, 0, 0.09, 0xff7a00], [0, -0.55, 0.2, 0xffffff]]) { const P = [], I = [], S = 6; f.forEach((q, i) => { for (let j = 0; j < S; j++) { const a = (j / S) * TAU, v = q.p.clone().addScaledVector(q.side, e + Math.cos(a) * r).addScaledVector(q.up, h + Math.sin(a) * r); P.push(v.x, v.y, v.z); if (i < n) { const b = i * S + j, d = i * S + ((j + 1) % S); I.push(b, b + S, d, d, b + S, d + S); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); k.add(g, c); }
    f.forEach((q, i) => { if (i % 4 === 0) k.bar(q.p.clone().addScaledVector(q.side, -0.55), q.p.clone().addScaledVector(q.side, 0.55), 0.05, 0xffffff, 4); if (i % 16 === 0 && q.up.y > 0.7) { const a = q.p.clone().addScaledVector(q.up, -0.55), clear = f.every((e) => Math.hypot(e.p.x - a.x, e.p.z - a.z) > 1.4 || e.p.y > a.y - 1); if (clear) k.bar(a, V(a.x, y(a.x, a.z) - 0.5, a.z), 0.17, 0x18a0ff, 7); } }); this.mesh(k, this.group);
    this.string(this.group, f.filter((_, i) => i % 3 === 0).map((q) => q.p.clone().addScaledVector(q.up, -0.85)), HUES, 40);
    const shell = new Kit(); shell.box(1.2, 0.5, 1.7, 0, 0.35, 0, 0xffffff).box(1.1, 0.7, 0.16, 0, 0.8, -0.75, 0xffffff); const C = 7, cars = new THREE.InstancedMesh(shell.geometry, this.paint, C), who = this.riders(C * 2, this.group), M = new THREE.Matrix4(), c = new THREE.Color(), long = curve.getLength(), top = Math.max(...pts.map((p) => p.y)) + 3; for (let i = 0; i < C; i++) cars.setColorAt(i, c.set(i ? 0xb23bff : 0xffc400)); cars.castShadow = true; cars.frustumCulled = false; this.group.add(cars); let u = 0.12; const q = {};
    // the curve runs by its own measure, so the pace is taken from how long a step of it is here
    this.moving.push((dt) => { frame(u, q); const pace = Math.max(7, Math.sqrt(2 * 9.8 * Math.max(0, top - q.p.y))) * (this.calm ? 0.5 : 0.85), near = curve.getPoint((((u + 0.0005) % 1) + 1) % 1).distanceTo(q.p) / 0.0005 || long; u += (pace * dt) / near; for (let i = 0; i < C; i++) { frame(u - (i * 2.1) / near, q); M.makeBasis(q.side.clone().negate(), q.up, q.t).setPosition(q.p); cars.setMatrixAt(i, M); for (const e of [0, 1]) { const p = q.p.clone().addScaledVector(q.side, e ? 0.3 : -0.3).addScaledVector(q.up, 0.55); M.setPosition(p); who.setMatrixAt(i * 2 + e, M); } } cars.instanceMatrix.needsUpdate = who.instanceMatrix.needsUpdate = true; });
  }

  /** The way in, blown up like a castle, and vans and gazebos wherever there is room. */
  arch() {
    const { s, o } = RIDES.arch, g = this.spot(s, o), k = new Kit(), c = new THREE.CatmullRomCurve3([V(0, -0.5, -5.6), V(0, 4.5, -5.6), V(0, 7.3, -3.4), V(0, 7.9, 0), V(0, 7.3, 3.4), V(0, 4.5, 5.6), V(0, -0.5, 5.6)]); for (let i = 0; i < 14; i++) k.add(new THREE.TubeGeometry(new THREE.LineCurve3(c.getPoint(i / 14), c.getPoint((i + 1.02) / 14)), 1, 0.72, 14), HUES[i % 6]); this.mesh(k, g);
    for (const e of [-1, 1]) { const b = this.sign(8.6, 1.5, (d, w, h) => { d.fillStyle = '#12123a'; d.beginPath(); d.roundRect(0, 0, w, h, 0.3); d.fill(); d.fillStyle = '#ffd400'; d.font = '900 0.86px "Arial Black", Impact, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText('NEWENT ONION FAYRE', w / 2, h / 2 + 0.03, w - 0.5); }); b.material.side = THREE.FrontSide; b.position.set(e * 0.8, 5.7, 0); b.rotation.y = (e * Math.PI) / 2; g.add(b); }
  }
  vans() {
    const WORDS = ['ONION RINGS', 'ONION BHAJIS', 'HOT DOGS', 'CANDY FLOSS', 'BEAST BURGERS', 'ICES', 'BEAST HATS', 'BALLOONS'], at = [[14, 14, 0], [27, 13.5, 0], [44, 14.5, 0], [57, 13, 0], [12, -12, 1], [42, -14, 1], [55, -14, 1], [66, -13, 1]];
    at.forEach(([s, o, back], i) => { const g = this.spot(s, o), k = new Kit(), col = HUES[i % 6], f = back ? -1 : 1; k.box(4.6, 2.1, 2, 0, 1.45, 0, col).box(4.7, 0.14, 2.1, 0, 2.56, 0, 0xffffff).box(3.4, 0.95, 0.06, 0, 1.75, f * 1.0, 0x241a1c).box(3.4, 0.08, 0.5, 0, 1.22, f * 1.2, 0xffffff); for (const x of [-1.5, 1.5]) k.add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14).rotateX(Math.PI / 2), 0x16161a, new THREE.Matrix4().setPosition(x, 0.34, f * 0.9)); for (let j = 0; j < 8; j++) k.add(new THREE.BoxGeometry(0.43, 0.05, 1.2), j % 2 ? 0xffffff : col, new THREE.Matrix4().makeRotationX(f * 0.32).setPosition(-1.5 + j * 0.43, 2.35, f * 1.5)); this.mesh(k, g);
      const b = this.sign(4.2, 0.8, (d, w, h) => { d.fillStyle = '#12123a'; d.beginPath(); d.roundRect(0, 0, w, h, 0.2); d.fill(); d.fillStyle = '#ffffff'; d.font = '900 0.5px "Arial Black", Impact, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText(WORDS[i], w / 2, h / 2, w - 0.3); }); b.position.set(0, 3.05, f * 0.95); b.rotation.y = back ? Math.PI : 0; g.add(b); this.string(g, Array.from({ length: 16 }, (_, j) => V(-2.3 + j * 0.306, 2.62, f * 1.05)), HUES, 3); });
    const tent = new Kit(); tent.add(new THREE.ConeGeometry(2.5, 1.5, 4, 1, true).rotateY(Math.PI / 4), 0xffffff, new THREE.Matrix4().setPosition(0, 3.2, 0)); for (const x of [-1.7, 1.7]) for (const z of [-1.7, 1.7]) tent.bar(V(x, 0, z), V(x, 2.5, z), 0.05, 0xdddddd); const spots = [[-2, 12], [5, 17], [20, 19], [33, 21], [47, 21], [66, 20], [74, 14], [0, -12], [4, -20], [33, -24], [48, -21], [60, -20], [72, -14], [38, -31], [52, -30], [66, -27]], many = new THREE.InstancedMesh(tent.geometry, this.paint, spots.length), M = new THREE.Matrix4(), c = new THREE.Color(); spots.forEach(([s, o], i) => { const [x, z] = MIDWAY.at(s, o); many.setMatrixAt(i, M.makeRotationY(-0.13).setPosition(x, this.height(x, z), z)); many.setColorAt(i, c.set(HUES[(i * 5) % 6])); }); many.castShadow = many.receiveShadow = true; many.frustumCulled = false; this.group.add(many);
  }

  // --- balloons and hats

  /** `crowd`: everybody at the fair (build/crowd.js). Some carry a balloon, and some have the Beast on their heads. */
  give(crowd) {
    const kinds = shapes(), free = crowd.people.filter((p) => !/^(sit|ride|slide|serve|throw)$/.test(p.move)), list = []; let n = 0; this.crowd = crowd; const next = () => { const i = n++, kind = i % 2 ? 'round' : ['onion', 'beast', 'king'][(i / 2) % 3]; return { kind, hue: kind === 'onion' ? [0xe9a227, 0xc9283f, 0xf4ead2, 0xd9771b][i % 4] : kind === 'beast' ? [0xf28aa0, 0x9a5a3c, 0xff6fb0, 0xc98a5a][i % 4] : kind === 'king' ? [0xcfd6de, 0x9fe07a, 0xb79be8][i % 3] : HUES[Math.floor(noise(i, 9) * 6)], w: noise(i, 11) }; };
    free.forEach((p, i) => { if (p.who.kind === 'child' || i % 3 === 0) list.push({ ...next(), p, up: 1 + 0.5 * noise(i, 12), size: 0.5 }); });
    for (const [s, o] of [[63, 4.6], [48, -3.4], [22, 3.6], [68, -6.5]]) { const [x, z] = MIDWAY.at(s, o), y = this.height(x, z), who = crowd.add({ move: 'wave', x, y, z, face: noise(s) * 6 }); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.32 * Math.sqrt(i); list.push({ ...next(), tie: V(x + 0.3, y + 1.2, z), at: V(x + 0.3 + Math.cos(a) * r, y + 3.6 - r * 0.6 + 0.35 * noise(i, 14), z + Math.sin(a) * r), size: 0.55, seller: who }); } }
    for (let i = 0; i < 34; i++) { const [x, z] = MIDWAY.at(-8 + 88 * noise(i, 15), 50 * (noise(i, 16) - 0.45)); list.push({ ...next(), loose: V(x, this.height(x, z), z), speed: 0.9 + 0.7 * noise(i, 17), start: 60 * noise(i, 18), size: 0.8 }); }
    const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 110, specular: 0x666666, emissive: 0x0c0c0c }), make = (kit, count, colours) => { const m = new THREE.InstancedMesh(kit.geometry, shiny, count), c = new THREE.Color(); colours?.forEach((h, i) => m.setColorAt(i, c.set(h))); m.frustumCulled = false; m.castShadow = true; this.group.add(m); return m; };
    this.sets = Object.entries(kinds).map(([kind, [skin, trim]]) => { const of = list.filter((b) => b.kind === kind); return { of, parts: [make(skin, of.length, of.map((b) => b.hue)), ...(trim ? [make(trim, of.length)] : [])] }; });
    this.lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf6f6f6, transparent: true, opacity: 0.55 })); this.tied = list.filter((b) => !b.loose); this.lines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.tied.length * 6), 3)); this.lines.frustumCulled = false; this.group.add(this.lines);
    this.hatted = crowd.people.filter((p, i) => p.who.head && !/^slide$/.test(p.move) && noise(i, 21) < 0.42); const fur = [0x7a4a34, 0x5c3a2c, 0xd98a94, 0x8f5a40]; this.hats = [make(kinds.beast[0], this.hatted.length, this.hatted.map((_, i) => fur[i % 4])), make(kinds.beast[1], this.hatted.length)];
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
    this.u.uTime.value = t; this.u.uScale.value = height; for (const f of this.moving) f(dt, t); this.car.position.x = car(t) - STATION.s; const k = doors(t); for (const { h, e } of this.leaves) h.rotation.y = -e * 1.9 * k; if (this.crowd) this.carry(t);
  }
  dispose() { this.group.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); }
}
