import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { INSIDE, KEBAB } from '../world/kebab.js';
import { ROOM_LAYER, litToo } from './pub.js';

/**
 * The door that comes out of the wall of the Kebab House: a taco of living flesh. It swells out of the tiles,
 * shut, breathing, stuffed to the rim; then the near side lets go and flops to the floor like a drawbridge, its
 * filling slides out after it, and behind is a wet throat with something flickering at the far end.
 *
 * Everything is in the wall's own frame: x along it, y up, z out into the room, with 0 in the middle of the way.
 */
const HALF = INSIDE.taco.half, HIGH = INSIDE.taco.high, DEEP = 3.4, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The arch: `u` 0 to 1 from the floor on the left, over the top, to the floor on the right; `k` grows it. */
const arch = (u, k = 1) => { const a = Math.PI * (1 - u), c = Math.cos(a), s = Math.sin(a), n = 0.74; return [Math.sign(c) * Math.abs(c) ** n * HALF * k, Math.abs(s) ** n * HIGH * k]; };

const NOISE = /* glsl */`
  float fh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float fn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(fh(i), fh(i+vec3(1,0,0)), f.x), mix(fh(i+vec3(0,1,0)), fh(i+vec3(1,1,0)), f.x), f.y), mix(mix(fh(i+vec3(0,0,1)), fh(i+vec3(1,0,1)), f.x), mix(fh(i+vec3(0,1,1)), fh(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float vein(vec3 p){ p += .55 * vec3(fn(p * 1.7), fn(p * 1.7 + 9.), fn(p * 1.7 + 21.)); return pow(1. - abs(2. * fn(p) - 1.), 9.); }`;
/** Wet flesh. `toast`: how much of it is baked shell. Vertex colours tint it. */
function flesh(time, { toast = 0, live = 1, wet = 0.24, side = THREE.DoubleSide } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: wet, clearcoat: 0.9, clearcoatRoughness: 0.16, side }); m.customProgramCacheKey = () => `newent-flesh-${toast}-${live}`;
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vOwn;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vOwn = position; { float beat_ = pow(max(0., sin(uTime * 4.1)), 6.) + .6 * pow(max(0., sin(uTime * 4.1 - .9)), 6.); float slow_ = sin(uTime * 1.3 + position.y * 2.4 + position.x * 1.7 - position.z * 2.6); transformed += objectNormal * ${live.toFixed(2)} * (.016 * slow_ + .011 * beat_ * (.6 + .4 * sin(position.x * 9. + position.y * 7.))); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; varying vec3 vOwn;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q_ = vOwn; float big_ = fn(q_ * 3.1), mid_ = fn(q_ * 9.), small_ = fn(q_ * 34.), v1_ = vein(q_ * 3.6), v2_ = vein(q_ * 8.5 + 4.), fat_ = smoothstep(.56, .8, fn(q_ * 6. + 17.)), high_;
      { vec3 meat_ = mix(vec3(.34, .035, .03), vec3(.62, .17, .13), big_ * .6 + mid_ * .5); meat_ = mix(meat_, vec3(.78, .55, .33), fat_ * .5); meat_ = mix(meat_, vec3(.15, .02, .09), v1_ * .85); meat_ = mix(meat_, vec3(.42, .01, .02), v2_ * .55); meat_ *= .72 + .5 * small_;
        vec3 shell_ = mix(vec3(.72, .42, .2), vec3(.8, .5, .34), mid_); shell_ = mix(shell_, vec3(.72, .22, .17), smoothstep(.35, .75, big_) * .65); shell_ = mix(shell_, vec3(.09, .035, .02), smoothstep(.62, .82, fn(q_ * 5.2 + 40.)) * .8); shell_ = mix(shell_, vec3(.3, .03, .11), v1_ * .8); shell_ = mix(shell_, vec3(.5, .05, .05), v2_ * .35); shell_ *= .7 + .5 * small_;
        diffuseColor.rgb *= mix(meat_, shell_, ${toast.toFixed(2)}); high_ = .55 * big_ + .3 * mid_ + .07 * small_ + .5 * v1_ + .22 * v2_; }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(roughness + ${(0.25 * toast).toFixed(2)} * (1. - v1_) + .25 * small_ - .1, .08, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx_ = dFdx(-vViewPosition), sy_ = dFdy(-vViewPosition), r1_ = cross(sy_, normal), r2_ = cross(normal, sx_); float det_ = dot(sx_, r1_) * faceDirection, near_ = 1. - smoothstep(2., 9., length(vViewPosition)); vec3 g_ = sign(det_) * (dFdx(high_) * r1_ + dFdy(high_) * r2_) * .055 * near_; vec3 n_ = abs(det_) * normal - g_; if (dot(n_, n_) > 1e-20) normal = normalize(n_); }`);
  };
  return litToo(m);
}
/** The light at the end: a skin with a dead channel under it. */
const channel = (time, on) => new THREE.ShaderMaterial({ uniforms: { uTime: time, uOn: on }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', side: THREE.DoubleSide, fragmentShader: `uniform float uTime, uOn; varying vec2 vUv; ${NOISE}
  void main(){ vec2 p = vUv * 2. - 1.; float t = floor(uTime * 24.), roll = fract(vUv.y - uTime * .23), bend = p.x * p.x * .08; vec2 g = vec2((vUv.x + .05 * sin(vUv.y * 21. + uTime * 9.) * step(.93, fn(vec3(vUv.y * 9., t, 2.)))) * 150., (vUv.y + bend) * 120.);
    float snow = fh(vec3(floor(g), t)), line = .72 + .28 * sin((vUv.y + bend) * 520.), bar = smoothstep(.0, .06, roll) * smoothstep(.2, .1, roll), v = vein(vec3(p * 3.1, uTime * .05)), edge = smoothstep(1.05, .35, length(p));
    vec3 c = mix(vec3(.12, .3, .62), vec3(.75, .95, 1.25), snow * .75 + bar * .5) * line; c = mix(c, vec3(.4, .02, .03), v * .8); gl_FragColor = vec4(c * edge * 2.2 * uOn, 1.); }` });

const grid = (n, m, at, tint, round) => { const pos = [], col = [], idx = [], uv = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { pos.push(...at(i / n, j / m)); col.push(...(tint ? tint(i / n, j / m) : [1, 1, 1])); uv.push(i / n, j / m); if (i && j) { const q = j * (n + 1) + i, w = n + 1; idx.push(q - w - 1, q - w, q, q - w - 1, q, q - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
/** A lump, never the same twice: `f(direction)` is how far out it goes. */
const lump = (r, f, tint, n = 12, m = 9) => grid(n, m, (u, v) => { const a = (u % 1) * TAU, b = v * Math.PI, d = [Math.sin(b) * Math.cos(a), -Math.cos(b), -Math.sin(b) * Math.sin(a)], k = f(d); return d.map((q) => q * k); }, () => tint);

/** What is in it: shape, colour, how many, and how big. */
const STUFF = [
  { n: 54, size: [0.06, 0.13], wet: 0.2, make: (r) => lump(r, (d) => 1 + 0.32 * Math.sin(d[0] * 5 + 1) * Math.sin(d[1] * 6) + 0.18 * Math.sin(d[2] * 11), [1.05, 0.72, 0.6]), meat: true }, // chunks
  { n: 26, size: [0.13, 0.24], wet: 0.34, make: () => grid(26, 5, (u, v) => { const a = (u - 0.5) * 2.4, w = v * v * 0.2; return [Math.sin(a) * (0.35 + v * 0.65), v * 0.8 * Math.cos(a * 0.7) + w * Math.sin(u * 31) * 0.5, w * Math.cos(u * 37) + 0.2 * Math.cos(a)]; }, (u, v) => [0.09 + 0.2 * v, 0.24 + 0.25 * v, 0.03 + 0.05 * v]) }, // leaves, frilled like gills
  { n: 22, size: [0.05, 0.085], wet: 0.06, make: (r) => lump(r, (d) => 1 + 0.1 * Math.sin(d[1] * 4 + d[0] * 3), [0.62, 0.03, 0.02]) }, // tomato, or something else with a skin on it
  { n: 16, size: [0.06, 0.11], wet: 0.12, make: () => { const g = new THREE.TorusGeometry(1, 0.13, 7, 26); g.scale(1, 1, 1.6); const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) c.set([0.62, 0.46, 0.6], i); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; } }, // rings
  { n: 20, size: [0.03, 0.055], wet: 0.1, make: (r) => lump(r, (d) => 1 - 0.5 * Math.max(0, d[1]) + 0.1 * d[0], [0.78, 0.7, 0.5], 9, 7) }, // corn, set like teeth
];

export class Taco {
  /** `room`: the shop's group; `at`: where its floor is, in town metres; `lamps`: the shop's, two of which belong to this. `plug`: the tiles over the way. */
  constructor(room, at, lamps, plug, { calm = false } = {}) {
    const r = rng(1983), time = (this.time = { value: 0 }), on = (this.on = { value: 0 }); this.calm = calm; this.plug = plug; this.lamps = lamps.filter((l) => l.taco); this.others = lamps.filter((l) => !l.taco).map((l) => ({ l, power: l.power })); this.group = new THREE.Group(); this.group.visible = false; this.group.position.set(at.x - KEBAB.w / 2, at.y, at.z + INSIDE.taco.z); this.group.rotation.y = Math.PI / 2; room.add(this.group, plug); plug.position.set(at.x, at.y, at.z);
    const meat = flesh(time), shell = flesh(time, { toast: 0.8, live: 0.8, wet: 0.36 }), swell = (this.swell = new THREE.Group()); this.group.add(swell);
    // the rim: swollen, uneven, grown into the tiles
    const PROF = [[-0.02, -0.5], [-0.1, -0.24], [-0.15, 0.0], [-0.1, 0.15], [0.02, 0.23], [0.13, 0.2], [0.22, 0.12], [0.3, 0.055], [0.42, 0.024], [0.6, 0.004]]; const prof = (v) => { const q = v * (PROF.length - 1), i = Math.min(PROF.length - 2, Math.floor(q)), t = q - i; return [0, 1].map((k) => PROF[i][k] * (1 - t) + PROF[i + 1][k] * t); };
    this.rim = new THREE.Mesh(grid(110, 30, (u, v) => { const [x, y] = arch(u), [x1, y1] = arch(Math.min(1, u + 0.004)), [x0, y0] = arch(Math.max(0, u - 0.004)), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, [o, z] = prof(v), bump = 0.05 * Math.sin(u * 47 + v * 5) + 0.035 * Math.sin(u * 97 + v * 9 + 2) + 0.05 * Math.sin(u * 19 + 1), out = o * (1 + (v > 0.6 ? 0.55 * Math.sin(u * 33) + 0.4 * Math.sin(u * 71 + 2) : 0)) + bump * 0.6 * (z > 0 ? 1 : 0.4), fat = z > 0.05 ? 1 + 5 * bump * z : 1; return [x + nx * out, Math.max(0, y + ny * out), z * fat + (v > 0.95 ? -0.01 : 0)]; }, (u, v) => { const k = 0.85 + 0.2 * Math.sin(u * 60); return v > 0.75 ? [k * 1.1, k * 0.85, k * 0.8] : [k, k, k]; }), meat); swell.add(this.rim);
    // cords that creep away over the wall
    { const all = []; for (let i = 0; i < 26; i++) { const u = 0.02 + (i / 25) * 0.96, [x, y] = arch(u, 1.14), a0 = Math.atan2(y - HIGH * 0.45, x), pts = []; let px = x, py = y, a = a0; const long = r.range(0.35, 1.25), n = 14; for (let j = 0; j <= n; j++) { pts.push([px, Math.max(0.012, py), 0.012 + 0.012 * Math.sin(j)]); a += r.range(-0.42, 0.42); px += Math.cos(a) * (long / n); py += Math.sin(a) * (long / n); } const w = r.range(0.018, 0.045); all.push(grid(7, n, (p, q) => { const j = Math.round(q * n), c = pts[j], d = pts[Math.min(n, j + 1)], e = pts[Math.max(0, j - 1)], l = Math.hypot(d[0] - e[0], d[1] - e[1]) || 1, k = w * (0.16 + 0.84 * (1 - q) ** 0.7) * (1 + 0.35 * Math.sin(j * 2.3 + i)), t = p * TAU; return [c[0] - ((d[1] - e[1]) / l) * Math.cos(t) * k, c[1] + ((d[0] - e[0]) / l) * Math.cos(t) * k, c[2] + Math.sin(t) * k]; }, () => (i % 3 ? [0.8, 0.5, 0.62] : [0.5, 0.35, 0.75])).toNonIndexed()); } for (const g of all) swell.add(new THREE.Mesh(g, meat)); }
    // the near side of the shell. Rows go up from the hinge, so that it can bend as it falls
    this.N = 34; this.M = 40; const fold = (u, v) => { const y = v * HIGH * 1.03, w = HALF * 1.05 * Math.max(0, 1 - Math.min(1, y / (HIGH * 1.03)) ** 2.85) ** 0.36, x = (u * 2 - 1) * w, q = 1 - Math.min(1, Math.abs(u * 2 - 1)) ** 2.6, bulge = 0.12 + (0.24 * q + 0.05 * Math.sin(x * 6 + y * 3) * q) * Math.sin(Math.min(1, v * 1.25 + 0.12) * Math.PI) ** 0.6; return [x, y, bulge + 0.02 * Math.sin(u * 40 + v * 13) * (1 - q)]; };
    this.rest = grid(this.N, this.M, fold); this.leaf = new THREE.Mesh(this.rest.clone(), shell); swell.add(this.leaf); this.lie = grid(this.N, this.M, (u, v) => { const [x, y, z] = fold(u, v); return [x, y, z - 0.05]; }, () => [0.95, 0.8, 0.75]); this.lining = new THREE.Mesh(this.lie.clone(), meat); swell.add(this.lining);
    // the throat, ribbed, and what is at the end of it
    this.throat = new THREE.Group(); const bore = grid(64, 60, (u, v) => { const k = 1.04 - 0.34 * v + 0.075 * Math.sin(v * 58) + 0.03 * Math.sin(u * 25 + v * 14), [x, y] = arch(u, k); return [x + 0.22 * Math.sin(v * 2.2), y * (1 - 0.06 * v) + 0.03 * v, -0.1 - v * DEEP]; }, (u, v) => { const k = 0.65 + 0.3 * Math.sin(v * 58 + 1.4); return [k, k * 0.85, k * 0.8]; }); this.throat.add(new THREE.Mesh(bore, meat)); this.throat.add(new THREE.Mesh(grid(24, 40, (u, v) => [(u * 2 - 1) * HALF * (1.06 - 0.3 * v), 0.012 + 0.03 * Math.sin(v * 58) + 0.02 * Math.sin(u * 17), 0.15 - v * (DEEP + 0.2)], (u, v) => [0.6, 0.5, 0.5]), meat)); const end = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.3), channel(time, on)); end.position.set(0.2, 0.95, -DEEP - 0.05); this.throat.add(end); swell.add(this.throat);
    { const hangers = new THREE.InstancedMesh(lump(r, (d) => (d[1] < 0 ? 1 + 0.5 * -d[1] : 1), [0.95, 0.75, 0.72], 9, 8), meat, 22), M4 = new THREE.Matrix4(); for (let i = 0; i < 22; i++) { const u = r.range(0.24, 0.76), z = -r.range(0.15, 1.9), [x, y] = arch(u, 0.98 + z * 0.1), h = r.range(0.07, 0.24); hangers.setMatrixAt(i, M4.compose(new THREE.Vector3(x, y - h * 0.7, z), new THREE.Quaternion(), new THREE.Vector3(h * 0.22, h, h * 0.22))); } this.throat.add(hangers); }
    // the filling: heaped behind the shell and squeezed out all round its rim
    this.bits = []; this.kinds = STUFF.map((k, i) => { const m = k.meat ? meat : litToo(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: k.wet, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide })), mesh = new THREE.InstancedMesh(k.make(r), m, k.n); mesh.frustumCulled = false; for (let q = 0; q < k.n; q++) { const edge = r.chance(0.78), u = edge ? r.range(0.05, 0.95) : r.range(0.2, 0.8), k2 = edge ? r.range(0.94, 1.045) : r.range(0.25, 0.85), [x, y] = arch(u, k2), size = r.range(...k.size); this.bits.push({ mesh, q, size, edge, x, y: Math.max(size, y), z: r.range(0.1, 0.27) - (edge ? 0 : 0.05), a: [r() * TAU, r() * TAU, r() * TAU], w: [r.range(-5, 5), r.range(-3, 3), r.range(-5, 5)], go: r.range(0.12, 0.95) - (y / HIGH) * 0.1, vx: r.range(-0.45, 0.45), vz: r.range(0.35, 1.7), t: -1, flat: r.range(0.35, 0.6), stays: edge && r.chance(0.18) }); } swell.add(mesh); return mesh; });
    // slime that joins the two sides until it can't
    this.strands = Array.from({ length: 26 }, () => { const u = r.range(0.14, 0.86); return { u, thick: r.range(0.006, 0.02), snaps: r.range(0.25, 0.85), sag: r.range(0.02, 0.12), gone: 0, off: r.range(-0.1, 0.1) }; }); this.slime = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7, 1), litToo(new THREE.MeshPhysicalMaterial({ color: 0xd8c08a, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.72 })), this.strands.length * 6); this.slime.frustumCulled = false; swell.add(this.slime);
    this.pool = new THREE.Mesh(grid(60, 8, (u, v) => { const a = u * TAU, k = v * (1 + 0.18 * Math.sin(a * 3 + 1) + 0.13 * Math.sin(a * 7) + 0.07 * Math.sin(a * 13)); return [Math.cos(a) * k * 1.12, 0.006 + 0.006 * (1 - v), 1.35 + Math.sin(a) * k * 1.35]; }, (u, v) => [0.26, 0.085, 0.035]), litToo(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.88, side: THREE.DoubleSide }))); this.group.add(this.pool);
    this.group.traverse((o) => { o.layers.set(ROOM_LAYER); if (o.isMesh) { o.receiveShadow = true; o.castShadow = false; } }); this.onSplat = null; this.place(0);
  }

  /** The shell when it has come `g` (0 to 1) of the way down. */
  bend(g) {
    const n = this.N + 1, H = HIGH * 1.03, ys = [0], zs = [0], as = [0]; for (let j = 1; j <= this.M; j++) { const v = j / this.M, a = ease(0, 1, clamp(g * 1.45 - v * 0.45)) * 1.5 + 0.22 * Math.sin(g * Math.PI) * Math.sin(v * 5 - g * 7) * v; as.push(a); ys.push(Math.max(0.03, ys[j - 1] + (Math.cos(a) * H) / this.M)); zs.push(zs[j - 1] + (Math.sin(a) * H) / this.M); }
    for (const [mesh, rest] of [[this.leaf, this.rest], [this.lining, this.lie]]) { const P = mesh.geometry.attributes.position, R = rest.attributes.position; for (let j = 0; j <= this.M; j++) for (let i = 0; i < n; i++) { const q = j * n + i, thick = R.getZ(q) * (1 - 0.55 * g), a = as[j]; P.setXYZ(q, R.getX(q) * (1 + 0.1 * g), Math.max(mesh === this.leaf ? 0.012 : 0.05 + 0.02 * Math.sin(i * 1.3 + j * 0.9), ys[j] - Math.sin(a) * thick), zs[j] + Math.cos(a) * thick + (g > 0 ? 0 : 0)); } P.needsUpdate = true; mesh.geometry.computeVertexNormals(); }
    this.tip = { y: ys, z: zs, a: as };
  }

  place(g) { this.bend(g); this.bent = g; }

  /** `grown`, `gape`: from the shop's rules, 0 to 1. */
  update(dt, T, grown, gape) {
    const show = grown > 0; this.group.visible = show; this.plug.visible = grown < 1; for (const l of this.lamps) l.power = 0; const dark = grown * (this.calm ? 0.55 : 0.5 + 0.16 * Math.sign(Math.sin(T * 13) + Math.sin(T * 5.7) - 1.1)); for (const { l, power } of this.others) l.power = power * (1 - dark); if (!show) return; this.time.value = this.calm ? T * 0.35 : T;
    const k = ease(0, 1, grown) * (1 + 0.09 * Math.sin(grown * 19) * (1 - grown)), slow = 0.02 + 0.98 * k; this.swell.scale.set(slow, slow * (0.92 + 0.08 * grown), 0.25 + 0.75 * k); this.swell.position.set(0, (1 - slow) * 0.95 * (1 - ease(0.6, 1, grown)), 0.012 * (1 - grown)); this.throat.visible = gape > 0;
    if (gape !== this.bent) this.place(gape); const flick = this.calm ? 0.9 : 0.75 + 0.25 * Math.sin(T * 31) * Math.sin(T * 17.3) + 0.12 * Math.sin(T * 71); this.on.value = gape * flick; this.lamps[0].power = 5.5 * ease(0.1, 0.8, gape) * flick; this.lamps[1].power = 2.4 * grown;
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), shake = gape > 0 ? 0 : grown >= 1 ? 1 : 0;
    for (const b of this.bits) {
      if (gape > b.go && b.t < 0 && !b.stays) { b.t = 0; Object.assign(b, { px: b.x, py: b.y, pz: b.z + 0.1, vy: 0.3 }); }
      let flat = 1; if (b.t >= 0) { b.t += dt; if (!b.down) { b.vy -= 7.5 * dt; b.px += b.vx * dt; b.py += b.vy * dt; b.pz += b.vz * dt; if (b.py < 0.05 + b.size * 0.3) { b.down = b.t; b.py = 0.05 + b.size * 0.3; this.onSplat?.(b.size); } } else { const a = Math.exp(-3.2 * (b.t - b.down)); b.px += b.vx * 0.7 * a * dt; b.pz += b.vz * 0.7 * a * dt; flat = 1 - (1 - b.flat) * (1 - Math.exp(-7 * (b.t - b.down))) + 0.1 * Math.exp(-3 * (b.t - b.down)) * Math.sin(b.t * 24); b.py = 0.045 + b.size * 0.42 * flat; } }
      const still = b.down ? b.down : Math.max(0, b.t), wob = shake * 0.006 * Math.sin(T * 9 + b.q); p.set(b.t >= 0 ? b.px : b.x + wob, b.t >= 0 ? b.py : b.y + wob, b.t >= 0 ? b.pz : b.z); q.setFromEuler(e.set(b.a[0] + b.w[0] * still, b.a[1] + b.w[1] * still, b.a[2] + b.w[2] * still)); s.setScalar(b.size); m.compose(p, q, s); if (flat < 0.999) { m.premultiply(new THREE.Matrix4().makeTranslation(0, -b.py, 0)).premultiply(new THREE.Matrix4().makeScale(1.18, flat, 1.18)).premultiply(new THREE.Matrix4().makeTranslation(p.x * -0.18, b.py, p.z * -0.18)); } b.mesh.setMatrixAt(b.q, m);
    } for (const o of this.kinds) o.instanceMatrix.needsUpdate = true;
    // each strand hangs from the rim to the same place on the falling shell, thinner as it stretches
    const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); let n = 0; for (const o of this.strands) { const [x, y] = arch(o.u, 0.97), v = clamp(y / (HIGH * 1.03)), j = Math.round(v * this.M), a = [x, y, 0.16], b = [x * 1.05 + o.off, this.tip.y[j] + 0.05, this.tip.z[j] + 0.1 * Math.cos(this.tip.a[j])]; if (gape > o.snaps) o.gone = Math.min(1, o.gone + dt * 2.2); const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), keep = o.gone ? 0.34 * (1 - o.gone * 0.45) : 1, th = (o.thick * 1.6) / (1 + len * 1.7);
      for (let i = 0; i < 6; i++) { const at = (t) => { const w = o.gone ? t * keep : t, low = o.gone ? 0 : o.sag * 4 * w * (1 - w) * len; return o.gone ? [a[0], a[1] - w * Math.min(1.1, len), a[2] + 0.02 * Math.sin(T * 3 + w * 4)] : [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * w - (c === 1 ? low : 0)); }, f = at(i / 6), t = at((i + 1) / 6); d.set(t[0] - f[0], t[1] - f[1], t[2] - f[2]); const l = d.length() || 1e-4; const wide = gape <= 0.001 ? 0 : th * (1 + 0.6 * Math.abs(i - 2.5) / 2.5) * (o.gone && i === 5 ? 1.7 : 1); m.compose(p.set((f[0] + t[0]) / 2, (f[1] + t[1]) / 2, (f[2] + t[2]) / 2), q.setFromUnitVectors(up, d.divideScalar(l)), s.set(wide, l * 1.04, wide)); this.slime.setMatrixAt(n++, m); } } this.slime.instanceMatrix.needsUpdate = true;
    const wetness = ease(0.3, 1, gape); this.pool.visible = wetness > 0; this.pool.scale.set(0.3 + 0.7 * wetness, 1, 0.3 + 0.7 * wetness);
  }

  reset() { for (const b of this.bits) { b.t = -1; b.down = 0; } for (const o of this.strands) o.gone = 0; this.place(0); this.group.visible = false; this.plug.visible = true; for (const l of this.lamps) l.power = 0; }
}

/** What it sounds like, for the sound in fx/audio.js. */
const wet = (s, n, long, v = 1, low = 1) => { for (let i = 0; i < n; i++) { const d = Math.random() * long, f = (180 + Math.random() * 520) * low, pan = -0.25 + Math.random() * 0.3; s.burst(s.white, 'bandpass', f * 4.5, f * 1.4, 0.5 * v * (0.4 + Math.random()), 0.05 + Math.random() * 0.12, pan, 0.006, d); s.slide('sine', f * 0.55, f * (0.9 + Math.random()), 0.13 * v, 0.05 + Math.random() * 0.1, pan, d + 0.01, 0.008); } };
export const TACO_SOUNDS = {
  swell: (s) => { s.slide('sine', 31, 58, 0.5, 3.4, 0, 0, 1.2); s.slide('sawtooth', 46, 71, 0.05, 3.2, -0.2, 0.2, 1.4); wet(s, 16, 3.2, 0.5, 0.8); for (let i = 0; i < 7; i++) s.burst(s.brown, 'lowpass', 300 + 90 * i, 120, 0.5, 0.5, -0.2, 0.15, i * 0.45); },
  shiver: (s) => { for (let i = 0; i < 9; i++) s.slide('triangle', 66 + (i % 2) * 7, 50, 0.13, 0.14, -0.2, i * 0.15, 0.02); s.burst(s.white, 'bandpass', 500, 260, 0.35, 1.3, -0.2, 0.5); }, // a long breath in
  split: (s) => { s.burst(s.white, 'bandpass', 420, 2600, 0.9, 1.5, -0.2, 0.5); s.burst(s.brown, 'lowpass', 700, 90, 1.6, 1.3, -0.2, 0.02); wet(s, 26, 1.6, 0.9); s.slide('sawtooth', 92, 38, 0.1, 1.8, -0.2, 0, 0.1); },
  spill: (s) => { wet(s, 46, 2.6, 1.05, 0.75); for (let i = 0; i < 6; i++) s.burst(s.white, 'bandpass', 700 + i * 120, 2300, 0.5, 0.42, -0.25, 0.3, 0.3 + i * 0.36); }, // slurping
  open: (s) => { s.burst(s.brown, 'lowpass', 260, 60, 2, 0.7, -0.2, 0.004); s.slide('sine', 96, 41, 0.55, 1.6, -0.2, 0.1, 0.1); wet(s, 14, 2.4, 0.6, 0.7); },
  splat: (s, size) => { const f = 900 - size * 4200; s.burst(s.white, 'lowpass', Math.max(300, f) * 3, 180, 0.45, 0.09, -0.25, 0.002); s.burst(s.brown, 'lowpass', 300, 70, 0.6, 0.12, -0.25, 0.002); s.slide('sine', 260, 95, 0.1, 0.09, -0.25, 0.01, 0.004); },
};
