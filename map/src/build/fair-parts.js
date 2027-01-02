import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MIDWAY } from '../world/grounds.js';
import { canvas, picture } from '../fx/title.js';

/** What everything at the fairs of the endings is put together from: painted pieces, lamps that chase one another, and little people for rides that are never near. */
export const TAU = Math.PI * 2, V = (...a) => new THREE.Vector3(...a), HUES = [0xff2d55, 0xffc400, 0x18a0ff, 0x27d17c, 0xb23bff, 0xff7a00], UP = V(0, 1, 0);

/** Pieces with a colour each, put together into one. */
export class Kit {
  /** `tone`: how light the paint is; pure white would glare in this sun. */
  constructor(tone = 0.55) { this.all = []; this.tone = tone; }
  add(g, colour, place = new THREE.Matrix4()) { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(place); const c = new THREE.Color(colour).multiplyScalar(this.tone), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!/^(position|normal|color)$/.test(k)) g.deleteAttribute(k); this.all.push(g); return this; }
  box(w, h, d, x, y, z, colour, turn = 0) { return this.add(new THREE.BoxGeometry(w, h, d), colour, new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)); }
  /** A round bar between two places. */
  bar(a, b, r, colour, sides = 6) { const d = b.clone().sub(a), l = d.length(); return this.add(new THREE.CylinderGeometry(r, r, l, sides, 1), colour, new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1))); }
  ball(r, x, y, z, colour, sx = 1, sy = 1, sz = 1, n = 14) { return this.add(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), colour, new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z)); }
  get geometry() { return mergeGeometries(this.all); }
}
export const cone = (r, h, x, y, z, tilt = 0, roll = 0, n = 8) => { const g = new THREE.ConeGeometry(r, h, n); return [g, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, 0, roll)).setPosition(x, y, z)]; };

/** Lamps that chase one another: `aAt` is how far along its string each stands. */
export const LIGHTS = { vertexShader: 'attribute float aAt; attribute vec3 aHue; uniform float uScale, uTime; varying vec3 vC; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float k = .5 + .5 * sin(aAt * 6.2832 - uTime * 5.); vC = mix(aHue, vec3(1.), .25) * (.4 + 1.1 * k * k); gl_PointSize = clamp(uScale * .34 / max(1., -p.z), 1.6, 40.); }', fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vC * (1. + 1.5 * smoothstep(.6, 0., d)), smoothstep(1., .55, d)); }' };

/** A painted finish for all of it. */
export const gloss = () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x1c1c1c, side: THREE.DoubleSide });
/** `n` little people, one shape; their places are given with `setMatrixAt`. */
export function riders(n, parent, paint, hue = (i) => (i * 7 + 3) % 6) { const k = new Kit(); k.box(0.42, 0.55, 0.26, 0, 0.3, 0, 0xffffff).ball(0.14, 0, 0.74, 0, 0xe2a988).box(0.4, 0.16, 0.5, 0, 0.02, 0.2, 0x26344e).box(0.12, 0.5, 0.12, -0.28, 0.75, 0, 0xe2a988).box(0.12, 0.5, 0.12, 0.28, 0.75, 0, 0xe2a988); const m = new THREE.InstancedMesh(k.geometry, paint, n), c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(HUES[hue(i)])); m.frustumCulled = false; m.castShadow = true; parent.add(m); return m; }

/** Ground to build a fair on: places along the midway, painted pieces, signs, and strings of lamps that are all drawn as one. */
export class Ground {
  constructor({ height, low = false, calm = false }) { Object.assign(this, { height, low, calm }); this.group = new THREE.Group(); this.moving = []; this.strings = { p: [], at: [], hue: [] }; this.u = { uScale: { value: 600 }, uTime: { value: 0 } }; this.paint = gloss(); }

  /** A place of its own in the fair: x along the midway, z to its right, y up from the ground there. */
  spot(s, o, y, turn = 0) { const [x, z] = MIDWAY.at(s, o), g = new THREE.Group(); g.position.set(x, y ?? this.height(x, z), z); g.rotation.y = Math.atan2(-MIDWAY.dz, MIDWAY.dx) + turn; this.group.add(g); g.updateMatrixWorld(true); return g; }
  mesh(kit, parent, material = this.paint) { const m = new THREE.Mesh(kit.geometry ?? kit, material); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  /** A string of lamps through some places in `parent`. Those that move have a string to themselves. */
  string(parent, pts, hue, turns = 1, moves = false) {
    const to = moves ? { p: [], at: [], hue: [] } : this.strings, c = new THREE.Color(), v = V(); pts.forEach((p, i) => { v.copy(p); if (!moves) parent.localToWorld(v); to.p.push(v.x, v.y, v.z); to.at.push((i / pts.length) * turns); c.set(Array.isArray(hue) ? hue[i % hue.length] : hue); to.hue.push(c.r, c.g, c.b); }); if (moves) parent.add(this.points(to));
  }
  points({ p, at, hue }) { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', p, 3], ['aAt', at, 1], ['aHue', hue, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); const o = new THREE.Points(g, (this.glow ??= new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, ...LIGHTS }))); o.frustumCulled = false; return o; }
  lamps() { this.group.add((this.bulbs = this.points(this.strings))); }
  sign(w, h, draw, k = 64) { const map = picture(canvas(w * k, h * k, (g) => { g.scale(k, k); draw(g, w, h); })); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: 0xa4a4a4, transparent: true, side: THREE.DoubleSide })); }
  dispose() { this.group.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); }
}
