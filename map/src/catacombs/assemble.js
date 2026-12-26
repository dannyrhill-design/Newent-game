import * as THREE from 'three';
import { Kit, PROPS } from './kit.js';
import { STUFF } from './stuff.js';

/**
 * Turns what a Kit has been filled with into things to draw: one mesh for each stuff, one set of instances for each
 * thing there are many of. Shapes of those things are made once, shared by every room that has them, and thrown away
 * when none near by does.
 */
const size = (name) => STUFF[name]?.size ?? 1;
function geometry({ pos, nor, uv, col, idx, n }) {
  const g = new THREE.BufferGeometry(), N = new Int8Array(n * 4), C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(nor[i * 3 + k] * 127); C[i * 4 + k] = Math.min(255, Math.round(col[i * 3 + k] * 255)); } C[i * 4 + 3] = 255; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); g.computeBoundingSphere(); return g;
}
export const weigh = (g) => Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, g.index?.array.byteLength || 0);

/** Pictures that repeat are laid by the metre; paintings and the like (a stuff of size 1, or a picture) as they are given. */
const lay = (mesh, name) => { const s = size(name); if (s !== 1) for (let i = 0; i < mesh.uv.length; i++) mesh.uv[i] /= s; return mesh; };

/** A shape from a file: how many corners and how many numbers join them up, then the lists themselves. */
function unpack(b) {
  const long = new DataView(b).getUint32(0, true), { n, i } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, long))), g = new THREE.BufferGeometry(); let at = 4 + long; const take = (T, m) => { const a = new T(b, at, m); at += a.byteLength; return a; };
  g.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(take(Float32Array, n * 2), 2)); g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, n * 4), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(take(Uint16Array, i), 1)); g.computeBoundingSphere(); return g;
}
/** Fetch, and try again a few times if the line is poor. */
export async function again(url, read, tries = 4) { for (let k = 0; ; k++) try { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return await read(r); } catch (e) { if (k >= tries - 1) throw e; await new Promise((f) => setTimeout(f, 400 * 3 ** k)); } }

export class Shapes {
  /** `files`: name -> address, for the shapes that are read from files. */
  constructor(files = {}) { this.kept = new Map(); this.files = files; this.read = new Map(); }
  /** Fetch the shapes among `names` that come from files. They are small, and are kept. */
  fetch(names) { return Promise.all(names.map((n) => PROPS[n]?.model).filter(Boolean).map((n) => { if (!this.read.has(n)) this.read.set(n, again(this.files[n], (r) => r.arrayBuffer()).catch((e) => { this.read.delete(n); throw e; })); return this.read.get(n).then((b) => this.read.set(n, Object.assign(Promise.resolve(b), { bytes: b }))); })); }
  get(name) {
    let k = this.kept.get(name); if (k) return k; const file = PROPS[name].model; if (file) { k = { flames: [], solids: [], shades: [], parts: [{ stuff: PROPS[name].stuff, geometry: unpack(this.read.get(file).bytes) }] }; this.kept.set(name, k); return k; } const kit = new Kit(7); PROPS[name](kit);
    k = { flames: kit.flames, solids: kit.solids, shades: kit.shades, parts: [...kit.parts].map(([stuff, mesh]) => ({ stuff, geometry: geometry(lay(mesh, stuff)) })) }; if (kit.props.size) throw new Error(`${name} is made of other things there are many of`); this.kept.set(name, k); return k;
  }
  sweep(used) { for (const [n, k] of this.kept) if (!used.has(n)) { for (const p of k.parts) p.geometry.dispose(); this.kept.delete(n); } }
  get bytes() { let n = 0; for (const k of this.kept.values()) for (const p of k.parts) n += weigh(p.geometry); return n; }
}

const M = new THREE.Matrix4(), P = new THREE.Vector3();
/** Each step draws nothing and takes a few thousandths of a second: a generator, so that a room can be put up while you walk. */
export function* assemble(kit, stuffs, shapes, { shadows = true } = {}) {
  const group = new THREE.Group(), used = { stuffs: new Set(), shapes: new Set() }, still = (o) => { o.matrixAutoUpdate = false; group.add(o); };
  for (const [name, mesh] of kit.parts) { if (!mesh.n) continue; const g = geometry(lay(mesh, name)), o = new THREE.Mesh(g, stuffs.get(name)); o.name = name; o.receiveShadow = shadows; o.castShadow = shadows && !/^(sky|lit)/.test(name); o.userData.own = true; used.stuffs.add(name); still(o); yield; }
  for (const [name, { at, tint }] of kit.props) {
    const shape = shapes.get(name), n = at.length / 16; used.shapes.add(name); yield;
    for (const p of shape.parts) {
      const o = new THREE.InstancedMesh(p.geometry, stuffs.get(p.stuff), n); o.instanceMatrix.array.set(at); if (tint.some((v) => v !== 1)) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(tint), 3); else o.instanceColor = plainTint(n);
      o.name = name; o.castShadow = o.receiveShadow = shadows; o.computeBoundingSphere(); used.stuffs.add(p.stuff); still(o);
    }
    for (let i = 0; i < n; i++) { M.fromArray(at, i * 16); const s = Math.hypot(at[i * 16], at[i * 16 + 1], at[i * 16 + 2]); for (const f of shape.flames) { P.set(f.x, f.y, f.z).applyMatrix4(M); kit.flames.push({ ...f, x: P.x, y: P.y, z: P.z, s: f.s * s }); } for (const q of shape.shades) { P.set(q.x, q.y, q.z).applyMatrix4(M); if (Math.abs(at[i * 16 + 5]) > 0.95 * s) kit.shades.push({ ...q, x: P.x, y: P.y, z: P.z, w: q.w * s, d: q.d * s, ry: q.ry + Math.atan2(at[i * 16 + 8], at[i * 16 + 10]) }); } }
    yield;
  }
  if (kit.shades.length) still(shades(kit.shades)); if (kit.flames.length) still(flames(kit.flames)); if (kit.glows.length) still(glows(kit.glows)); if (kit.waters.length) for (const o of pools(kit.waters)) still(o); if (kit.jets.length) still(jets(kit.jets));
  group.userData.used = used; return group;
}
const plainTint = (n) => new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); // so that all instances are drawn by the one program

export function scrap(group) { group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) o.geometry.dispose(); }); group.removeFromParent(); }

// --- what glows, burns and lies in shadow: three small programs, made once
const square = new THREE.PlaneGeometry(1, 1), lying = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export const air = { uTime: { value: 0 }, uDim: { value: 1 } };
const card = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...o });
const FOG = 'float fog = exp(-uFogK * uFogK * far * far);', fogged = { uFogK: { value: 0.01 } };
export const haze = fogged.uFogK;
const SHADE = card({ name: 'shade', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec3 aSize; varying vec2 p; varying vec3 s; void main() { p = position.xz; s = aSize; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 p; varying vec3 s; void main() { vec2 q = (.5 - abs(p)) * s.xy, e = smoothstep(vec2(0.), min(vec2(.5), s.xy * .5), q); gl_FragColor = vec4(0., 0., 0., e.x * e.y * s.z); }' });
const FLAME = card({ name: 'flame', blending: THREE.AdditiveBlending, uniforms: { ...air, ...fogged }, vertexShader: `attribute vec4 aAt; attribute vec3 aTint; uniform float uTime; varying vec2 p; varying vec3 t; varying float seed, far; void main() { p = position.xy; t = aTint; seed = fract(aAt.x * 7.13 + aAt.z * 3.71) * 40.; vec4 c = modelViewMatrix * vec4(aAt.xyz + vec3(0., .028 * aAt.w, 0.), 1.); far = -c.z; c.xy += position.xy * vec2(.06, .11) * aAt.w * (1. + .06 * sin(uTime * 11. + seed)); c.z += .02; gl_Position = projectionMatrix * c; }`, fragmentShader: `uniform float uTime, uDim, uFogK; varying vec2 p; varying vec3 t; varying float seed, far; void main() { float y = p.y + .5, w = p.x + .05 * y * y * sin(uTime * 7. + seed + y * 5.) * 2.; float body = smoothstep(.5, 0., abs(w) / (.62 * sqrt(max(y, .001)) * (1.02 - y) + .015)) * smoothstep(0., .08, y); vec3 c = mix(vec3(.25, .45, 1.) * .35, t * 5.5, smoothstep(.04, .3, y)); ${FOG} gl_FragColor = vec4(c * body * uDim * fog, 1.); }` });
const GLOW = card({ name: 'glow', blending: THREE.AdditiveBlending, uniforms: { ...air, ...fogged }, vertexShader: 'attribute vec4 aAt; attribute vec3 aTint; varying vec2 p; varying vec3 t; varying float far; void main() { p = position.xy * 2.; t = aTint; vec4 c = modelViewMatrix * vec4(aAt.xyz, 1.); far = -c.z; c.xy += position.xy * aAt.w; c.z += min(aAt.w * .3, far * .3); gl_Position = projectionMatrix * c; }', fragmentShader: `uniform float uDim, uFogK; varying vec2 p; varying vec3 t; varying float far; void main() { float d = max(0., 1. - length(p)); ${FOG} gl_FragColor = vec4(t * d * d * d * uDim * fog, 1.); }` });
function cards(shape, material, list, at, tint) {
  const g = new THREE.InstancedBufferGeometry(); g.index = shape.index; for (const k of ['position', 'uv']) g.setAttribute(k, shape.attributes[k]); g.instanceCount = list.length; g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(at)), 4)); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(tint)), 3));
  const c = new THREE.Box3(); for (const f of list) c.expandByPoint(P.set(f.x, f.y, f.z)); g.boundingSphere = c.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 2; const m = new THREE.Mesh(g, material); m.userData.own = true; return m;
}
const flames = (list) => { const m = cards(square, FLAME, list, (f) => [f.x, f.y, f.z, f.s], (f) => f.t); m.renderOrder = 6; m.name = 'flames'; return m; };
const glows = (list) => { const m = cards(square, GLOW, list, (f) => [f.x, f.y, f.z, f.s], (f) => f.t.map((v) => v * f.k)); m.renderOrder = 7; m.name = 'glows'; return m; };
function shades(list) {
  const g = lying.clone(), m = new THREE.InstancedMesh(g, SHADE, list.length), s = new Float32Array(list.length * 3); list.forEach((q, i) => { M.makeRotationY(q.ry).scale(P.set(q.w, 1, q.d)); M.setPosition(q.x, q.y, q.z); m.setMatrixAt(i, M); s.set([q.w, q.d, q.k], i * 3); }); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(s, 3)); m.computeBoundingSphere(); m.userData.own = true; m.renderOrder = 1; m.name = 'shades'; return m;
}

// --- water: a sheet with ripples running over it, light that dances on the bottom, and drops that fly and fall by themselves
export const wet = { uSky: { value: new THREE.Color(0.5, 0.6, 0.6) }, uLamp: { value: new THREE.Color(1, 0.8, 0.5) } }; // what there is to be mirrored
const RIPPLE = 'float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + 1.), f.x), f.y); }';
const SPREAD = 'varying vec3 w; varying float far; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; vec4 c = viewMatrix * p; far = -c.z; gl_Position = projectionMatrix * c; }';
const WATER = card({ name: 'water', uniforms: { ...air, ...fogged, ...wet, uDeep: { value: new THREE.Color() } }, vertexShader: SPREAD.replace('varying vec3 w;', 'attribute vec3 color; varying vec3 w, deep;').replace('w = p.xyz;', 'w = p.xyz; deep = color;'), fragmentShader: `uniform float uTime, uDim, uFogK; uniform vec3 uSky, uLamp; varying vec3 w, deep; varying float far; ${RIPPLE}
  float wave(vec2 p) { return nn(p * 2.1 + uTime * vec2(.55, .3)) * .5 + nn(p * 4.7 - uTime * vec2(.4, .7)) * .27 + nn(p * 10.3 + uTime * vec2(-.9, .6)) * .13; }
  void main() { vec2 p = w.xz; float e = .05, h = wave(p); vec3 n = normalize(vec3((h - wave(p + vec2(e, 0.))) * 1.1, e * 4., (h - wave(p + vec2(0., e))) * 1.1)), v = normalize(cameraPosition - w); float f = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.); vec3 r = reflect(-v, n); float up = max(r.y, 0.), spark = pow(max(0., nn(r.xz * 9. / (r.y + .35)) - .62) * 2.6, 3.); vec3 c = mix(deep, uSky * (.22 + .5 * up), f) + uLamp * spark * (.25 + f) * 1.5; ${FOG} gl_FragColor = vec4(c * uDim * fog, mix(.52, .94, f)); }` });
const DANCE = card({ name: 'dance', blending: THREE.AdditiveBlending, uniforms: { ...air, ...fogged, ...wet }, vertexShader: SPREAD, fragmentShader: `uniform float uTime, uDim, uFogK; uniform vec3 uLamp; varying vec3 w; varying float far; void main() { vec2 p = mod(w.xz * 2.6, 6.2831853) - 250., i = p; float c = 1.; for (int n = 0; n < 4; n++) { float t = uTime * .55 * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + t) / .005), p.y / (cos(i.y + t) / .005))); } c = 1.17 - pow(c / 4., 1.4); ${FOG} gl_FragColor = vec4(uLamp * pow(abs(c), 8.) * .5 * uDim * fog, 1.); }` });
const DROP = card({ name: 'drop', blending: THREE.AdditiveBlending, uniforms: { ...air, ...fogged, ...wet }, vertexShader: `attribute vec4 aAt, aGo, aBeat; attribute vec3 aTint; uniform float uTime; varying vec2 p; varying vec3 t; varying float far; float hh(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  void main() { p = position.xy * 2.; t = aTint; float s = aBeat.w, life = aGo.w, u = fract(uTime / life + s), born = floor(uTime / life + s), when = uTime - u * life, on = 1.; vec3 go = aGo.xyz; if (aBeat.x > 0.) { float q = fract((when + aBeat.y) / aBeat.x); on = smoothstep(0., .05, q) * (1. - smoothstep(aBeat.z - .05, aBeat.z, q)); go.y *= mix(.45, 1., on); on = step(.03, on); }
  vec3 j = (vec3(hh(s * 9. + born), hh(s * 17. + born), hh(s * 31. + born)) - .5); go += j * length(go) * .055; float a = u * life; vec3 at = aAt.xyz + go * a; at.y -= 4.9 * a * a; vec3 v = go; v.y -= 9.8 * a; vec4 c = modelViewMatrix * vec4(at, 1.), d = modelViewMatrix * vec4(v, 0.); far = -c.z; float l = length(d.xy) + 1e-3, big = aAt.w * (.7 + .8 * u) * on; vec2 along = d.xy / l; c.xy += along * position.y * big * (1. + l * .42) + vec2(along.y, -along.x) * position.x * big; gl_Position = projectionMatrix * c; }`, fragmentShader: `uniform float uDim, uFogK; uniform vec3 uSky, uLamp; varying vec2 p; varying vec3 t; varying float far; void main() { float d = max(0., 1. - dot(p, p)); ${FOG} gl_FragColor = vec4(t * (uSky * .55 + uLamp * .35) * d * d * 1.15 * uDim * fog, 1.); }` });
function pools(list) {
  const out = []; for (const [material, up, order] of [[DANCE, 0, 2], [WATER, 1, 3]]) { const pos = [], col = [], idx = []; for (const o of list) { if (!up && !o.deep) continue; const c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), y = up ? o.y : o.y - o.deep + 0.015, n = pos.length / 3, put = (x, z) => { pos.push(o.x + x * c + z * s, y, o.z - x * s + z * c); col.push(...(o.t || [0.03, 0.12, 0.13])); }; if (o.r) { put(0, 0); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; put(Math.cos(a) * o.r, Math.sin(a) * o.r); if (i) idx.push(n, n + i + 1, n + i); } } else { put(-o.w / 2, -o.d / 2); put(o.w / 2, -o.d / 2); put(o.w / 2, o.d / 2); put(-o.w / 2, o.d / 2); idx.push(n, n + 2, n + 1, n, n + 3, n + 2); } }
    if (!idx.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere(); const m = new THREE.Mesh(g, material); m.userData.own = true; m.renderOrder = order; m.name = material.name; out.push(m); } return out;
}
function jets(list) {
  const at = [], go = [], beat = [], tint = [], box = new THREE.Box3(); for (const j of list) { const long = (j.up + Math.sqrt(Math.max(0, j.up * j.up + 19.6 * Math.max(0.02, j.y - j.floor)))) / 9.8; for (let i = 0; i < j.n; i++) { const a = j.ring ? (i * 2.39996 * j.ring) % 6.2832 : j.turn, c = Math.sin(a), s = Math.cos(a); at.push(j.x + c * j.from, j.y, j.z + s * j.from, 0.055 * j.size); go.push(c * j.out, j.up, s * j.out, long); beat.push(...(j.beat || [0, 0, 1]), (i * 0.7548777 + 0.31 * Math.floor(i / 7)) % 1); tint.push(...j.t); } box.expandByPoint(P.set(j.x, j.y, j.z)); }
  const g = new THREE.InstancedBufferGeometry(); g.index = square.index; g.setAttribute('position', square.attributes.position); g.instanceCount = at.length / 4; for (const [n, a, k] of [['aAt', at, 4], ['aGo', go, 4], ['aBeat', beat, 4], ['aTint', tint, 3]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k)); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 9; const m = new THREE.Mesh(g, DROP); m.userData.own = true; m.renderOrder = 8; m.name = 'drops'; return m;
}
