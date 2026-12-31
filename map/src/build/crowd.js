import * as THREE from 'three';
import { packed } from './props.js';
import { rng } from '../world/rng.js';
import { Route, dancer, turn } from '../world/crowd.js';

/**
 * Happy townspeople, drawn by the hundred. Twenty people, each at two sizes, share one material; every movement is baked into
 * one picture of bone positions that the graphics card reads by itself, so a person costs next to nothing to move.
 * Made by people/src/crowd.py; how to use it is in people/README.md. It owns no rules: whoever adds people says what they do.
 */
const WIDE = 1024, FADE = 0.3;
const HEAD = /* glsl */`
  attribute vec3 aPose; attribute vec4 skinIndex, skinWeight; uniform highp sampler2D uMoves;
  mat4 bone(float frame, float b) { int i = int(frame * BONES + b + 0.5) * 3; ivec2 p = ivec2(i % ${WIDE}, i / ${WIDE}); vec4 r[3];
    for (int k = 0; k < 3; k++) { r[k] = texelFetch(uMoves, p, 0); p.x++; if (p.x == ${WIDE}) p = ivec2(0, p.y + 1); }
    return mat4(r[0].x, r[1].x, r[2].x, 0., r[0].y, r[1].y, r[2].y, 0., r[0].z, r[1].z, r[2].z, 0., r[0].w, r[1].w, r[2].w, 1.); }
  mat4 posed() { mat4 m = mat4(0.); float all = 0.; for (int k = 0; k < JOINTS; k++) { float w = skinWeight[k]; if (w <= 0.) continue; all += w; m += w * (bone(aPose.x, skinIndex[k]) * (1. - aPose.z) + bone(aPose.y, skinIndex[k]) * aPose.z); } return m / all; }`;
const BEGIN = 'vec3 transformed = (crowdPose * vec4(position / 8192., 1.)).xyz;';

/** One of the crowd. Change x, y, z and face freely; call set() for anything else. */
class Person {
  constructor(crowd, who, o, r) {
    this.crowd = crowd; this.who = who; this.size = o.size ?? 0.96 + r() * 0.08; this.x = this.y = this.z = this.face = 0; this.rate = o.rate ?? 1; this.matrix = null; this.visible = true;
    const pick = (list) => new THREE.Color(list[Math.floor(r() * list.length)]); this.top = o.top ? new THREE.Color(o.top) : pick(who.tops); this.low = o.low ? new THREE.Color(o.low) : pick(who.bottoms);
    this.start = o.start ?? r(); this.clip = null; this.time = 0; this.frame = [0, 0, 0]; this.fade = 1; this.old = 0; this.route = null; this.set(o);
  }
  set({ move, x, y, z, face, yaw, rate, start }) {
    if (x !== undefined) this.x = x; if (y !== undefined) this.y = y; if (z !== undefined) this.z = z; if ((face ?? yaw) !== undefined) this.face = face ?? yaw; if (rate !== undefined) this.rate = rate; if (start !== undefined) this.start = start;
    if (move !== undefined && move !== this.move) {
      const { clips } = this.who, clip = clips[move] ?? clips[move === 'skip' ? 'run' : move === 'maypole' ? 'maypole-l' : 'chat'] ?? Object.values(clips)[0];
      if (this.clip) { const [a, b, k] = this.frame; this.old = k < 0.5 ? a : b; this.fade = 0; }
      this.move = move; this.clip = clip; this.time = this.start * clip[2]; this.route = null;
    }
    return this;
  }
  /** Metres a second at which the feet of the present move don't slide; 0 if it stays in one place. */
  get speed() { return (this.who.speed[this.move] ?? 0) * this.size * this.rate; }
}

export class Crowd {
  /** file: 'crowd' for the townspeople of the endings, 'club' for the night out in Chamber 22. */
  static async load(base, { file = 'crowd', ...options } = {}) { const { scene, parser } = await packed(`${base}models/crowd/`, `${file}.json`), crowd = new Crowd(options); await crowd.unpack(scene, parser); return crowd; }

  /** max: how many people can be shown at once. near: metres within which the detailed copies are drawn. soften: white clothes are toned down, for bright sunshine. */
  constructor({ max = 200, shadows = true, near = 14, seed = 7, soften = false } = {}) { this.soften = soften; this.max = max; this.shadows = shadows; this.near = near; this.r = rng(seed); this.group = new THREE.Group(); this.group.name = 'crowd'; this.people = []; this.rings = []; this.beat = null; this.clock = 0; this.order = []; this.drawn = { near: 0, far: 0 }; }

  async unpack(scene, parser) {
    const info = scene.userData.people ? scene : scene.getObjectByName('crowd'), { bones, parents, people } = info.userData, n = bones.length, data = await Promise.all(people.map((p) => parser.getDependency('accessor', p.moves)));
    const frames = data.reduce((a, d) => a + d.array.length / (3 + 3 * n), 0), high = Math.ceil(frames * n * 3 / WIDE), out = new Uint16Array(WIDE * high * 4), half = THREE.DataUtils.toHalfFloat, S = 1 / 32767; let base = 0;
    const top = bones.indexOf('head'), wrist = { L: bones.indexOf('wrist.L'), R: bones.indexOf('wrist.R') }, R = new Float32Array(n * 9), T = new Float32Array(n * 3);
    this.who = people.map((p, k) => {
      const a = data[k].array, wide = 3 + 3 * n, count = a.length / wide, { rest } = p, palms = new Float32Array(count * 6), head = new Float32Array(count * 12);
      for (let f = 0; f < count; f++) {
        const o = f * wide;
        for (let b = 0; b < n; b++) {
          const x = a[o + 3 + b * 3] * S, y = a[o + 4 + b * 3] * S, z = a[o + 5 + b * 3] * S, w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)), i = b * 9, t = b * 3, q = parents[b];
          R[i] = 1 - 2 * (y * y + z * z); R[i + 1] = 2 * (x * y - z * w); R[i + 2] = 2 * (x * z + y * w); R[i + 3] = 2 * (x * y + z * w); R[i + 4] = 1 - 2 * (x * x + z * z); R[i + 5] = 2 * (y * z - x * w); R[i + 6] = 2 * (x * z - y * w); R[i + 7] = 2 * (y * z + x * w); R[i + 8] = 1 - 2 * (x * x + y * y);
          for (let c = 0; c < 3; c++) { if (q < 0) { T[t + c] = a[o + c] / 8192; continue; } const j = q * 9 + c * 3; T[t + c] = T[q * 3 + c] + R[j] * (rest[t] - rest[q * 3]) + R[j + 1] * (rest[t + 1] - rest[q * 3 + 1]) + R[j + 2] * (rest[t + 2] - rest[q * 3 + 2]); }
          let g = ((base + f) * n + b) * 12;
          for (let c = 0; c < 3; c++) { const j = i + c * 3; out[g++] = half(R[j]); out[g++] = half(R[j + 1]); out[g++] = half(R[j + 2]); out[g++] = half(T[t + c] - R[j] * rest[t] - R[j + 1] * rest[t + 1] - R[j + 2] * rest[t + 2]); }
        }
        for (let c = 0; c < 3; c++) { head.set(R.subarray(top * 9 + c * 3, top * 9 + c * 3 + 3), f * 12 + c * 4); head[f * 12 + c * 4 + 3] = T[top * 3 + c]; }
        ['L', 'R'].forEach((side, h) => { const b = wrist[side], q = p.palm[side]; for (let c = 0; c < 3; c++) { const j = b * 9 + c * 3; palms[f * 6 + h * 3 + c] = T[b * 3 + c] + R[j] * q[0] + R[j + 1] * q[1] + R[j + 2] * q[2]; } });
      }
      const who = { ...p, index: k, base, palms, head: top < 0 ? null : head, clips: Object.fromEntries(Object.entries(p.clips).map(([m, [from, ...rest]]) => [m, [from + base, ...rest]])) }; base += count; return who;
    });
    const moves = new THREE.DataTexture(out, WIDE, high, THREE.RGBAFormat, THREE.HalfFloatType); moves.needsUpdate = true; this.moves = moves;
    const made = {}; info.traverse((o) => { if (o.isMesh) made[o.name] = o; });
    const first = made[`${people[0].name}-near`].material, { map, aoMap: dye } = first; map.anisotropy = 4; this.materials = [];
    /** joints: how many bones each corner listens to; two are enough far away. */
    const kit = (joints) => {
      const defines = { BONES: n.toFixed(1), JOINTS: joints }, uniforms = { uMoves: { value: moves }, uDye: { value: dye } };
      const seen = new THREE.MeshStandardMaterial({ map, roughness: 0.86, alphaTest: joints > 2 ? 0.4 : 0.28, side: THREE.DoubleSide }), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.4, side: THREE.DoubleSide });
      for (const m of [seen, depth]) { Object.assign(m.defines ??= {}, defines); m.customProgramCacheKey = () => `crowd-${joints}-${m.type}-${this.soften}`; }
      seen.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}\n attribute vec3 aTop, aLow; varying vec3 vTop, vLow;`).replace('#include <beginnormal_vertex>', 'mat4 crowdPose = posed(); vTop = aTop; vLow = aLow; vec3 objectNormal = mat3(crowdPose) * normal;').replace('#include <begin_vertex>', BEGIN);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform sampler2D uDye; varying vec3 vTop, vLow;').replace('#include <map_fragment>', '#include <map_fragment>\n vec3 dye = texture2D(uDye, vMapUv).rgb; diffuseColor.rgb *= mix(vec3(1.), vTop, dye.r) * mix(vec3(1.), vLow, dye.g);' + (this.soften ? ' diffuseColor.rgb *= mix(1., .4, smoothstep(.22, .95, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))));' : ''));
      };
      depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <begin_vertex>', `mat4 crowdPose = posed(); ${BEGIN}`); };
      this.materials.push(seen); return { seen, depth };
    };
    const kits = { near: kit(4), far: kit(2) };
    for (const who of this.who) who.lods = ['near', 'far'].map((size) => {
      const geometry = made[`${who.name}-${size}`].geometry, m = new THREE.InstancedMesh(geometry, kits[size].seen, 1); m.name = `${who.name}-${size}`; m.customDepthMaterial = kits[size].depth; m.frustumCulled = false; m.castShadow = this.shadows; m.receiveShadow = this.shadows; m.count = 0; m.visible = false; this.group.add(m); return m;
    });
  }

  /** Makes room for n copies of someone. */
  room(who, n) {
    if ((who.room ?? 0) >= n) return; const cap = Math.min(this.max, Math.max(n, 4, (who.room ?? 0) * 2)); who.room = cap;
    for (const m of who.lods) { m.dispose(); m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16).setUsage(THREE.DynamicDrawUsage); for (const name of ['aPose', 'aTop', 'aLow']) m.geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage)); }
  }

  /** who: a name ('man-3'), a kind ('man', 'woman', 'child'), a list of either, or nothing for whoever has been used least. */
  choose(who) {
    const list = [who].flat(), fits = who === undefined ? this.who : this.who.filter((p) => list.includes(p.name) || list.includes(p.kind)), n = (p) => p.used ?? 0, least = Math.min(...(fits.length ? fits : this.who).map(n)), free = (fits.length ? fits : this.who).filter((p) => n(p) === least);
    return free[Math.floor(this.r() * free.length)];
  }

  /** { who, move, x, y, z, face (or yaw), start (0 to 1, how far into the move), rate, size, top, low, seed } -> a person, or null when the crowd is full. */
  add(o = {}) {
    if (this.people.length >= this.max) return null; const who = this.choose(o.who); who.used = (who.used ?? 0) + 1; this.room(who, who.used);
    const p = new Person(this, who, { move: 'chat', ...o }, o.seed === undefined ? this.r : rng(o.seed)); this.people.push(p); return p;
  }
  fill(list) { return list.map((o) => this.add(o)); }
  remove(p) { const i = this.people.indexOf(p); if (i >= 0) { this.people.splice(i, 1); p.who.used--; } }
  clear() { for (const p of this.people) p.who.used = 0; this.people.length = 0; this.rings.length = 0; }
  speed(who, move = 'walk') { return this.choose(who).speed[move] ?? 0; }

  /** Sends someone along [[x, z], ...] and then sets them to `then`. gait: walk, run, or skip for children. height gives the ground. */
  walk(p, points, { height, then = 'chat', gait = 'walk', loop = false, done, face } = {}) { p.set({ move: gait }); p.route = Object.assign(new Route(points, loop), { height, then, done, end: face }); this.stride(p, 0, true); return p; }
  stride(p, dt, now) {
    const { route } = p, at = route.go(p.speed * dt); p.x = at.x; p.z = at.z; if (route.height) p.y = route.height(p.x, p.z); if (at.face !== null) p.face += turn(p.face, at.face) * (now ? 1 : Math.min(1, dt * 7));
    if (!route.loop && at.left <= 0) { p.route = null; p.set({ move: route.then, face: route.end }); route.done?.(p); }
  }

  /** Dancers round a maypole, in step with `beat`. They hold a ribbon in the hand nearest the pole: see hand(). Gives a list of the dancers; its x, y and z can be changed. */
  maypole({ x = 0, y = 0, z = 0, count = 12, radius = 3, weave = true, who, seed } = {}) {
    const order = who ?? ['woman-1', 'child-1', 'woman-8', 'child-2', 'woman-2', 'child-3', 'man-1', 'child-4', 'woman-6', 'man-3', 'woman-3', 'man-6'], ring = Object.assign([], { x, y, z, radius, weave });
    for (let i = 0; i < count; i++) { const p = this.add({ who: Array.isArray(order) ? order[i % order.length] : order, move: weave && i % 2 ? 'maypole-r' : 'maypole-l', start: 0, seed: seed === undefined ? undefined : seed + i }); if (p) { p.ring = ring; ring.push(p); } }
    this.rings.push(ring); return ring;
  }

  /** Where the middle of someone's hand is now, for ribbons. side: 'l' or 'r'; left out, the one holding the maypole ribbon. */
  hand(p, side, out = new THREE.Vector3()) {
    const h = (side ?? (p.move === 'maypole-r' ? 'r' : 'l')) === 'l' ? 0 : 3, { palms, base } = p.who, [a, b, k] = p.frame, at = (f, c) => palms[(f - base) * 6 + h + c]; out.set(0, 0, 0);
    out.set(...[0, 1, 2].map((c) => at(a, c) * (1 - k) + at(b, c) * k)); return out.applyMatrix4(this.place(p, M));
  }
  /** Where something worn on the head goes, `up` and `fore` metres from where the head turns on the neck: a matrix, +z the way the face looks. */
  head(p, out, up = 0, fore = 0) { const { head: h, base } = p.who, [a, b, k] = p.frame, o = (Math.round(k < 0.5 ? a : b) - base) * 12; H.set(...h.subarray(o, o + 12), 0, 0, 0, 1); return this.place(p, out).multiply(H).multiply(M2.makeTranslation(0, up, fore)); }
  place(p, m) { if (p.matrix) return m.copy(p.matrix).scale(V.setScalar(p.size)); const s = Math.sin(p.face) * p.size, c = Math.cos(p.face) * p.size; return m.set(c, 0, s, p.x, 0, p.size, 0, p.y, -s, 0, c, p.z, 0, 0, 0, 1); }

  /** Moves everybody on by dt seconds and gets them ready to draw. Set `beat` first if there is music: two beats to a bar. */
  update(dt, camera) {
    this.clock += dt; const beat = this.beat ?? this.clock * 2;
    for (const ring of this.rings) ring.forEach((p, i) => { const at = dancer(i, ring.length, beat, ring); p.x = ring.x + at.x; p.y = ring.y; p.z = ring.z + at.z; p.face = at.face; });
    for (const p of this.people) {
      if (p.route) this.stride(p, dt);
      const [from, count, seconds, beats] = p.clip; let u;
      if (p.ring) u = beat / beats; else if (this.beat !== null && beats > 2) u = beat / beats + Math.floor(p.start * beats / 2) * 2 / beats; else { p.time += dt * p.rate; u = p.time / seconds; }
      const f = (u - Math.floor(u)) * count, a = Math.floor(f) % count;
      if (p.fade < 1) { p.fade = Math.min(1, p.fade + dt / FADE); const k = p.fade; p.frame = [p.old, from + Math.round(f) % count, k * k * (3 - 2 * k)]; } else p.frame = [from + a, from + (a + 1) % count, f - a];
    }
    this.draw(camera);
  }
  draw(camera) {
    for (const who of this.who) who.lods[0].count = who.lods[1].count = 0; this.drawn.near = this.drawn.far = 0;
    if (camera) { camera.updateMatrixWorld(); this.group.updateMatrixWorld(); PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.group.matrixWorld); FR.setFromProjectionMatrix(PM); EYE.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(PM.copy(this.group.matrixWorld).invert()); }
    for (const p of this.people) {
      if (!p.visible) continue; this.place(p, M); BALL.center.set(M.elements[12], M.elements[13] + 0.9, M.elements[14]); BALL.radius = this.shadows ? 4 : 1.4; if (camera && !FR.intersectsSphere(BALL)) continue;
      const far = camera && EYE.distanceTo(BALL.center) > this.near ? 1 : 0, m = p.who.lods[far], i = m.count++, { aPose, aTop, aLow } = m.geometry.attributes; this.drawn[far ? 'far' : 'near']++;
      M.toArray(m.instanceMatrix.array, i * 16); aPose.setXYZ(i, ...p.frame); p.top.toArray(aTop.array, i * 3); p.low.toArray(aLow.array, i * 3);
    }
    for (const who of this.who) for (const m of who.lods) { m.visible = m.count > 0; if (!m.count) continue; const { aPose, aTop, aLow } = m.geometry.attributes; for (const a of [m.instanceMatrix, aPose, aTop, aLow]) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; } }
  }
  dispose() { this.moves.dispose(); for (const m of this.materials) { m.map?.dispose(); m.dispose(); } for (const who of this.who) for (const m of who.lods) { m.geometry.dispose(); m.dispose(); } this.group.removeFromParent(); }
}
const M = new THREE.Matrix4(), H = new THREE.Matrix4(), M2 = new THREE.Matrix4(), PM = new THREE.Matrix4(), V = new THREE.Vector3(), EYE = new THREE.Vector3(), FR = new THREE.Frustum(), BALL = new THREE.Sphere();
