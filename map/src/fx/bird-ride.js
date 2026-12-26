import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { eagle } from '../build/eagle.js';
import { bird, wings } from '../build/raptors.js';
import { Course, EAGLE, FLOCK, RIDE, SKY, STEP, TIMES, soar, wing } from '../world/birds.js';
import { Finale } from './finale.js';
import { noise } from './title.js';

/**
 * The ending at the birds of prey centre (its times, the way round and the flight are in world/birds.js). First the ride at the front of the
 * train, which plays in the town itself with the night still on it. Then, from the crash, the lake ending's scene seen from up
 * among the birds. It is made like `Finale`, so that main.js can treat the endings alike.
 */
const V = (...a) => new THREE.Vector3(...a), clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const AHEAD = 170, OFF = 64; // metres of rail to be seen before you; metres from its end at which the train leaves them
const SIZE = { eagle: 1.7, kite: 1.6, buzzard: 1.6, goshawk: 1.8, peregrine: 1.9, kestrel: 2 }; // how much larger than life

/** Rails of light, laid down before the train and gone again behind it. */
function track(course, calm) {
  const n = Math.floor((course.length - OFF) / STEP), P = [], S = [], idx = [], fwd = (p) => [-Math.sin(p.yaw), -Math.cos(p.yaw)];
  for (const side of [-0.72, 0.72]) { const base = P.length / 3; for (let i = 0; i <= n; i++) { const p = course.pts[i], [fx, fz] = fwd(p); for (const [w, h] of [[-0.055, 0], [-0.055, -0.14], [0.055, 0], [0.055, -0.14]]) { P.push(p.x - fz * (side + w), p.y + h, p.z + fx * (side + w)); S.push(i * STEP); } if (i < n) { const a = base + i * 4, b = a + 4; for (const [q, r] of [[0, 2], [1, 0], [2, 3]]) idx.push(a + q, a + r, b + q, a + r, b + r, b + q); } } }
  const rails = new THREE.BufferGeometry(); rails.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rails.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); rails.setIndex(idx);
  const u = { uS: { value: 0 }, uTime: { value: 0 }, uBlur: { value: 0 } }, mat = (tint, sleeper) => new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: `attribute float aS; uniform float uS, uTime; varying float vD, vS; void main(){ vS = aS; vD = aS - uS; vec4 p = ${sleeper ? 'instanceMatrix * ' : ''}vec4(position, 1.); float k = smoothstep(${(AHEAD * 0.35).toFixed(1)}, ${AHEAD.toFixed(1)}, vD); p.y -= k * k * ${sleeper ? '(9. + 5. * sin(aS * 2.4))' : '6.'}; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform float uTime, uBlur; varying float vD, vS; void main(){ float k = smoothstep(${AHEAD.toFixed(1)}, ${(AHEAD * 0.6).toFixed(1)}, vD) * smoothstep(-14., -3., vD) * smoothstep(14., 52., vS); if (k < .02) discard; ${sleeper ? `k *= 1. - ${calm ? '.9' : '.72'} * uBlur * smoothstep(60., 10., vD);` : 'k *= .8 + .2 * sin(vS * .12 - uTime * 3.);'} gl_FragColor = vec4(vec3(${tint}) * k, 1.); }` });
  const wood = new THREE.BoxGeometry(2.3, 0.1, 0.2), at = new Float32Array(n + 1), sleepers = new THREE.InstancedMesh(wood, mat('.05, .19, .17', true), n + 1), m = new THREE.Matrix4(); for (let i = 0; i <= n; i++) { const p = course.pts[i]; m.makeRotationY(p.yaw).setPosition(p.x, p.y - 0.19, p.z); sleepers.setMatrixAt(i, m); at[i] = i * STEP; } wood.setAttribute('aS', new THREE.InstancedBufferAttribute(at, 1));
  const group = new THREE.Group(); group.add(new THREE.Mesh(rails, mat('.22, .95, .85', false)), sleepers); for (const o of group.children) o.frustumCulled = false; return { group, u };
}

/** The front of the engine as you see it from on top of it: the round of the boiler, the lamp, the handrails and the beam with its buffers. 0, 0, 0 is on the rails under you, and -z is ahead. */
function nose() {
  const group = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: 0x1f4a45, roughness: 0.42, metalness: 0.6, emissive: 0x0b2a28, emissiveIntensity: 0.10 }), brass = new THREE.MeshStandardMaterial({ color: 0x8d7a48, roughness: 0.32, metalness: 0.9 }), red = new THREE.MeshStandardMaterial({ color: 0x4a0f0c, roughness: 0.55, metalness: 0.3 }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.9, 0.9) });
  const add = (list, m) => { const g = mergeGeometries(list.map((q) => { const o = q.index ? q.toNonIndexed() : q; o.deleteAttribute('uv'); return o; })), o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); }, at = (g, x, y, z) => g.translate(x, y, z), pole = (r, l, x, y, z, turn = 'x') => at(turn === 'x' ? new THREE.CylinderGeometry(r, r, l, 14).rotateX(Math.PI / 2) : new THREE.CylinderGeometry(r, r, l, 14).rotateZ(Math.PI / 2), x, y, z), R = 0.6, Y = 1.12;
  const bolts = []; for (let i = 0; i < 26; i++) for (const z of [-1.35, -2.42]) { const a = (i / 26) * 6.283; bolts.push(at(new THREE.SphereGeometry(0.018, 6, 5), Math.sin(a) * (R + 0.012), Y + Math.cos(a) * (R + 0.012), z)); }
  add([at(new THREE.CylinderGeometry(R, R, 3.1, 40).rotateX(Math.PI / 2), 0, Y, -0.95), at(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.1, 40).rotateX(Math.PI / 2), 0, Y, -1.35), at(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.14, 40).rotateX(Math.PI / 2), 0, Y, -2.44), at(new THREE.BoxGeometry(2.3, 0.05, 2.6), 0, 0.92, -1.9), ...bolts, at(new THREE.BoxGeometry(0.22, 0.26, 0.2), 0, Y + R + 0.13, -2.2), at(new THREE.CylinderGeometry(0.02, 0.10, 0.12, 12), 0, Y + R + 0.32, -2.2)], iron);
  add([...[-1, 1].flatMap((s) => [pole(0.022, 2.5, s * 0.72, Y + 0.52, -1.2), ...[-0.2, -1.2, -2.3].map((z) => pole(0.016, 0.16, s * 0.65, Y + 0.50, z, 'z'))]), at(new THREE.TorusGeometry(0.115, 0.018, 8, 20), 0, Y + R + 0.14, -2.31)], brass);
  add([at(new THREE.BoxGeometry(2.5, 0.42, 0.14), 0, 0.8, -3.15), ...[-1, 1].flatMap((s) => [pole(0.09, 0.5, s * 0.87, 0.84, -3.42), pole(0.24, 0.05, s * 0.87, 0.84, -3.68)])], red); add([at(new THREE.CircleGeometry(0.1, 20).rotateY(Math.PI), 0, Y + R + 0.14, -2.33), at(new THREE.BoxGeometry(0.05, 0.03, 0.02), 0, Y + R + 0.2, -2.09)], glow);
  // steam: up from the valves on both sides, and back past you
  const N = 90, seed = []; for (let i = 0; i < N; i++) seed.push(noise(i, 1), noise(i, 2), noise(i, 3), i % 2 ? 1 : -1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
  const u = { uAge: { value: 0 }, uFast: { value: 0 }, uScale: { value: 800 }, uK: { value: 1 } }, steam = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 seed; uniform float uAge, uFast, uScale; varying float vA; void main(){ float a = fract(seed.x + uAge * (.5 + .5 * seed.y)); vec3 p = vec3(seed.w * (1.15 + a * (1.4 + 1.6 * seed.z) + .25 * sin(uAge * 4. + seed.x * 40.)), 1.0 + a * (.5 + 1.5 * seed.y) * (1.2 - .5 * uFast), -3.2 + a * (1.6 + 9. * uFast)); vec4 v = modelViewMatrix * vec4(p, 1.); vA = smoothstep(0., .1, a) * (1. - a) * smoothstep(.5, 1.6, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = min(420., uScale * (.35 + 1.7 * a) / max(.4, -v.z)); }', fragmentShader: 'uniform float uK; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.15, .185, .19), uK * vA * .42 * exp(-d * d * 3.) * step(d, 1.)); }' }));
  steam.frustumCulled = false; group.add(steam); return { group, u };
}

/** The sky after the crash: the town on a fine evening as in the lake's ending, with the eagle standing in it and its birds all round you. */
export class Flight extends Finale {
  constructor({ kit, trees, ...o }) {
    super({ ...o, trees: trees.filter((t) => Math.hypot(t.x - EAGLE.x, t.z - EAGLE.z) > 9), from: EAGLE, times: SKY }); this.floor = this.height(EAGLE.x, EAGLE.z);
    this.roost = eagle({ anisotropy: this.low ? 2 : 8 }); this.roost.group.position.set(EAGLE.x, this.floor, EAGLE.z); this.roost.group.rotation.y = Math.atan2(EAGLE.fx, EAGLE.fz); this.scene.add(this.roost.group);
    this.hearth = new THREE.PointLight(0xffa04a, 0, 70, 2); this.hearth.position.set(EAGLE.x - 5, this.floor + 17, EAGLE.z - 13); this.scene.add(this.hearth); // so that it can be made out from above when it is dark
    this.birds = kit ? FLOCK.map(([kind], i) => { const b = bird(kit, kind), size = kit.of.get(`raptor-${kind}`); b.sat.c.visible = false; b.o.scale.setScalar(SIZE[kind]); b.o.rotation.order = 'YXZ'; this.scene.add(b.o); return { ...b, i, kind, size, q: { flap: 0.5, beat: i * 2, claws: 0, sweep: 0, sit: 0 }, yaw: 0, roll: 0, glide: noise(i, 5) * 6 }; }) : []; this.feathers();
  }

  way(t) { const q = soar(t, this.calm); return { ...q, y: this.floor + q.y }; }

  /** Shaken out of the building as you come up through it. */
  feathers() {
    const g = new THREE.PlaneGeometry(0.16, 0.62, 2, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + 0.31) / 0.62, w = Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.1)) ** 0.7; p.setX(i, p.getX(i) * w); p.setZ(i, 0.1 * (k - 0.5) ** 2 + 0.03 * Math.abs(p.getX(i)) * 8); } g.computeVertexNormals();
    this.down = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), this.low ? 60 : 150); const c = new THREE.Color(); for (let i = 0; i < this.down.count; i++) this.down.setColorAt(i, c.set(['#7a4a22', '#c79a4a', '#4a2f1b', '#e6cf9a'][i % 4])); this.down.frustumCulled = false; this.scene.add(this.down);
  }

  update(dt, aspect, height) {
    super.update(dt, aspect, height); const { t } = this, c = this.camera, hide = t < 3; this.roost.group.visible = !hide; { const k = smooth(SKY.dusk + 3, SKY.dark, t); this.roost.glow(0.35 + 3.6 * k); this.hearth.intensity = 420 * k; }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); this.down.visible = t < 16; if (this.down.visible) for (let i = 0; i < this.down.count; i++) { const a = noise(i, 1) * 6.283, born = 0.6 * noise(i, 2), u = Math.max(0, t - born), r = 2 + (5 + 16 * noise(i, 3)) * (1 - Math.exp(-u * 0.9)), y = 14 + (12 + 34 * noise(i, 4)) * (1 - Math.exp(-u * 0.7)) - Math.max(0, u - 2) * (0.7 + noise(i, 5)), sway = Math.sin(u * 2.2 + i); M.compose(V(EAGLE.x + Math.sin(a) * r + sway * 0.5, this.floor + y, EAGLE.z + Math.cos(a) * r), Q.setFromEuler(E.set(1.2 + sway * 0.8, a + u * 1.4, sway)), V(1, 1, 1).multiplyScalar(0.7 + 0.8 * noise(i, 6))); this.down.setMatrixAt(i, M); } this.down.instanceMatrix.needsUpdate = true;
    for (const b of this.birds) {
      const p = wing(b.i, t), a = wing(b.i, t - 0.12), z = wing(b.i, t + 0.12), vx = (z.x - a.x) / 0.24, vy = (z.y - a.y) / 0.24, vz = (z.z - a.z) / 0.24, flat = Math.hypot(vx, vz), n = wing(b.i, t + 0.5), m = wing(b.i, t + 0.26), turn = flat > 0.5 ? wrap(Math.atan2(n.x - m.x, n.z - m.z) - Math.atan2(vx, vz)) : 0; b.o.position.set(p.x, this.floor + p.y, p.z); if (flat > 0.5) b.yaw += wrap(Math.atan2(vx, vz) - b.yaw) * Math.min(1, dt * 6 || 1); b.roll += (Math.max(-0.7, Math.min(0.7, -turn * 1.6)) - b.roll) * Math.min(1, dt * 3);
      const big = b.kind === 'eagle' || b.kind === 'kite' || b.kind === 'buzzard', work = clamp(0.35 + vy * 0.16 + 0.9 * Math.sin(t * 0.45 + b.glide)); b.q.flap += ((t < 6 ? 0.9 : work) * (big ? 0.75 : 0.9) - b.q.flap) * Math.min(1, dt * 2); b.q.beat += dt * (big ? 7.5 : 12); b.q.sweep = b.kind === 'peregrine' ? 0.15 : 0; b.o.rotation.set(-Math.atan2(vy, Math.max(4, flat)) * 0.8, b.yaw, b.roll);
      const near = b.o.position.distanceTo(c.position) < 26; b.full.c.visible = near; b.air.c.visible = !near; if (near) { b.full.p.folded.visible = false; b.full.p.legs.rotation.x = 1.45; b.full.p.head.rotation.set(0.05 * Math.sin(t + b.i), 0.35 * Math.sin(t * 0.7 + b.i * 2), 0, 'XYZ'); wings(b.full.p, b.q, true); } else wings(b.air.p, b.q, false);
    }
  }

  /** The birds are the town's own, and are only lent. */
  dispose() { for (const b of this.birds) b.o.removeFromParent(); super.dispose(); }
}

export class BirdRide {
  /**
   * `town`: the running game, as `stage` in main.js gives it: { scene, camera, renderer, terrain }, `ride(x, z, dt, now)` to have the town
   * drawn round a moving place, `tick(dt, dawn, more)` for all that moves in it by itself, and `leave()`. `view`: the eagle in the town. `birds()`: a promise of the birds' models.
   */
  constructor({ town, view, birds, low = false, calm = false, ...rest }) {
    Object.assign(this, { town, view, low, calm, rest, on: false, t: 0, white: 0, day: 0, veil: 1, times: TIMES, beat: null, camera: town.camera, scene: town.scene, onShell: null, onBurst: null, onCrash: null, flyers: {}, going: { speed: 0, s: 0, on: false } }); this.eye = town.camera.clone(); this.eye.layers.set(0);
    const { terrain } = town, height = (x, z) => terrain.height(x, z), things = [...rest.trees.map((t) => ({ x: t.x, z: t.z, r: t.h * 0.32, top: height(t.x, t.z) + (t.tall || t.h) + 0.6 })), ...rest.buildings.map((b) => { const x = b.pts.reduce((s, p) => s + p[0], 0) / 4, z = b.pts.reduce((s, p) => s + p[1], 0) / 4; return { x, z, r: Math.hypot(b.pts[0][0] - x, b.pts[0][1] - z), top: b.y + b.eaves + Math.abs(b.ridge) + 1.2 }; })];
    this.course = new Course({ height, things }); this.track = track(this.course, calm); this.nose = nose(); for (const g of [this.track.group, this.nose.group]) { g.visible = false; town.scene.add(g); } this.lamp = { x: 0, y: -50, z: 9999, power: 0, reach: 34, colour: new THREE.Color(0.72, 0.9, 1), weight: 9, halo: 0 }; const foot = height(EAGLE.x, EAGLE.z); this.door = { x: EAGLE.x + EAGLE.fx * 11, y: foot + 9, z: EAGLE.z + EAGLE.fz * 11, power: 0, reach: 44, colour: new THREE.Color(1, 0.55, 0.2), weight: 900, halo: 0 }; // the train's lamp, and the glow of the eagle's windows as you come at it
    this.loaded = this.build(birds);
  }

  async build(birds) {
    const kit = await birds().catch((e) => { console.warn('The birds have flown:', e); return null; }); await new Promise((r) => setTimeout(r)); const { town, low, calm } = this, s = (this.sky = new Flight({ ...this.rest, terrain: town.terrain, renderer: town.renderer, kit, low, calm }));
    s.onShell = (...a) => this.onShell?.(...a); s.onBurst = (...a) => this.onBurst?.(...a); s.flyers.onDart = (...a) => this.flyers.onDart?.(...a); s.update(0, this.eye.aspect, 720); await town.renderer.compileAsync(s.scene, s.camera);
    for (const g of [this.track.group, this.nose.group]) g.visible = true; await town.renderer.compileAsync(town.scene, this.eye); for (const g of [this.track.group, this.nose.group]) g.visible = this.on;
  }

  begin() { this.on = true; this.t = 0; this.white = 0; this.veil = 1; for (const g of [this.track.group, this.nose.group]) g.visible = true; this.view.always = true; const p = this.course.at(0); this.town.ride(p.x, p.z, 0, true); this.fresh = true; }

  /** The train has been left for the air. */
  get flying() { return this.t >= RIDE && !!this.sky; }

  update(dt, aspect, height) {
    if (!this.on) return; const t = (this.t += dt);
    if (this.flying) { if (!this.up) { this.up = true; this.going = { speed: 0, s: 0, on: false }; this.end(); this.sky.begin(); this.sky.t = t - RIDE - dt; this.onCrash?.(); } this.sky.update(dt, aspect, height); this.white = this.sky.white; this.day = this.sky.day; this.veil = 0; return; }
    const { town, course, nose: n, track: k } = this, c = this.camera, q = course.ride(t, this.calm), p = course.at(q.s), rush = clamp(q.speed / 60), left = course.length - q.s, loose = this.calm ? 0 : smooth(OFF + 4, OFF - 12, left); this.veil = 1 - smooth(0.2, 1.8, t); this.white = this.calm ? smooth(RIDE - 0.7, RIDE, t) : smooth(RIDE - 0.09, RIDE, t);
    const jolt = loose * 0.10 * Math.sin(t * 41) * Math.sin(t * 29), base = aspect < 1 ? 82 : 68, a = course.at(Math.max(0, q.s - 2)), b = course.at(Math.min(course.length, q.s + 2));
    c.aspect = aspect; c.near = 0.08; c.fov = Math.min(100, base * q.fov); c.position.set(q.x, q.y + jolt, q.z); c.rotation.set(q.pitch, q.yaw, q.roll + loose * 0.05 * Math.sin(t * 33), 'YXZ'); c.updateProjectionMatrix(); c.updateMatrixWorld();
    n.group.position.set(p.x, p.y + jolt * 0.6, p.z); n.group.rotation.set(Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), p.yaw, this.calm ? 0 : q.roll * 0.8, 'YXZ'); this.steamed = (this.steamed || 0) + dt * (0.5 + 1.6 * rush); Object.assign(n.u.uAge, { value: this.steamed }); n.u.uFast.value = rush; n.u.uScale.value = height / (2 * Math.tan((c.fov * Math.PI) / 360)); n.u.uK.value = 1 - 0.45 * rush;
    k.u.uS.value = q.s; k.u.uTime.value = t; k.u.uBlur.value = smooth(0.25, 0.7, rush); const f = course.at(Math.min(course.length, q.s + 12)); Object.assign(this.lamp, { x: f.x, y: f.y + 2.4, z: f.z, power: 60 * smooth(0, 2, t), halo: 0 });
    this.view.blaze = 2 * smooth(420, 260, left) + 5 * smooth(260, 20, left); town.ride(p.x, p.z, dt); Object.assign(this.door, { power: 260 * smooth(300, 90, left) }); town.tick(dt, 0, left < 300 ? [this.lamp, this.door] : [this.lamp]); this.going = { speed: q.speed, s: q.s, on: true };
  }

  /** The town as it was. */
  end() { for (const g of [this.track.group, this.nose.group]) g.visible = false; this.view.always = false; this.view.blaze = 0; this.town.leave(); }

  get exposure() { return this.flying ? 1.55 : 4.4; }
  draw(post, clock) {
    const { value } = post.final.uniforms.uFade; if (this.fresh && this.sky) { this.fresh = false; post.final.uniforms.uFade.value = 1; this.sky.reflect(this.town.renderer); post.portrait(this.sky.scene, this.sky.camera, clock); post.final.uniforms.uFade.value = value; } // once in the dark, so that nothing has to be made ready at the crash
    post.final.uniforms.uJoy.value = this.flying ? 1 : 0; if (this.flying) { this.sky.reflect(this.town.renderer); post.portrait(this.sky.scene, this.sky.camera, clock); } else post.render(this.town.scene, this.camera);
  }

  dispose() { if (this.on && !this.up) this.end(); this.on = false; for (const g of [this.track.group, this.nose.group]) { g.removeFromParent(); g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); } this.sky?.dispose(); }
}
