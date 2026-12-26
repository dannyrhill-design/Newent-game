import * as THREE from 'three';

/**
 * A ghost's hand with one long finger held out: it points the way in the curtain maze. The hand is worked out from the bones
 * up, as capsules melted together, and then wrapped in a skin, so there is no model to fetch. It points along +z, back of the hand up.
 */
const bone = (a, b, ra, rb = ra) => ({ a, b, ra, rb });
/** A finger from its knuckle on, thickest at the joints. */
const finger = (r, ...p) => p.slice(1).map((q, i) => bone(p[i], q, r * (1.06 - 0.13 * i), r * (0.97 - 0.13 * i)));
const KNUCKLES = [[0.028, 0.005, 0], [0.008, 0.008, 0.003], [-0.012, 0.006, -0.004], [-0.031, 0.001, -0.014]];
const BONES = [
  ...KNUCKLES.map((k, i) => bone([k[0] * 0.5, 0, -0.088], k, 0.0125, [0.0115, 0.0115, 0.011, 0.0095][i])),
  bone([0.02, -0.01, -0.07], [0.02, -0.009, -0.02], 0.012), bone([-0.016, -0.012, -0.07], [-0.02, -0.01, -0.025], 0.012), // the palm
  bone([0.011, 0, -0.088], [0.013, 0.001, -0.24], 0.0145, 0.019), bone([-0.011, 0, -0.088], [-0.014, 0, -0.24], 0.0135, 0.018), // the wrist
  ...finger(0.0094, KNUCKLES[0], [0.029, 0.0125, 0.053], [0.029, 0.0115, 0.09], [0.028, 0.006, 0.12]), bone([0.028, 0.0085, 0.117], [0.0278, 0.004, 0.136], 0.0046, 0.0012), // the long one, and its nail
  ...finger(0.0094, KNUCKLES[1], [0.009, -0.003, 0.046], [0.009, -0.034, 0.042], [0.009, -0.04, 0.016]),
  ...finger(0.009, KNUCKLES[2], [-0.011, -0.006, 0.037], [-0.01, -0.035, 0.032], [-0.008, -0.04, 0.008]),
  ...finger(0.0078, KNUCKLES[3], [-0.03, -0.009, 0.019], [-0.027, -0.034, 0.015], [-0.024, -0.037, -0.005]),
  bone([0.018, -0.008, -0.075], [0.044, -0.017, -0.034], 0.0125, 0.0115), bone([0.044, -0.017, -0.034], [0.042, -0.033, 0.006], 0.0098, 0.0088), bone([0.042, -0.033, 0.006], [0.021, -0.045, 0.031], 0.0088, 0.0066), // the thumb, folded over
].map((q) => { const d = q.b.map((v, i) => v - q.a[i]); return { ...q, d, l: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 }; });
const MELT = 0.0052;

/** How far a spot is outside the hand, in metres; less than nothing inside it. */
function outside(x, y, z) {
  let s = 1; for (const { a, d, l, ra, rb } of BONES) {
    const px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.min(1, Math.max(0, (px * d[0] + py * d[1] + pz * d[2]) / l)), e = Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - ra - (rb - ra) * t;
    const k = Math.max(0, 1 - Math.abs(s - e) / MELT); s = Math.min(s, e) - k * k * MELT * 0.25;
  }
  return s;
}

/** The skin: one point in every little cube the surface passes through, joined up with its neighbours. */
export function handShape(step = 0.0031) {
  const lo = [-0.052, -0.06, -0.235], n = [0.12, 0.092, 0.38].map((v) => Math.ceil(v / step)), [nx, ny, nz] = n, at = (i, j, k) => (k * ny + j) * nx + i, field = new Float32Array(nx * ny * nz), spot = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], idx = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0, skip = 0, f = 0; i < nx; i++) { if (skip > 0) skip--; else { f = outside(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step); skip = Math.floor((Math.abs(f) - 0.004) / step) - 1; } field[at(i, j, k)] = f; } // far from the surface there is nothing to find
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (Math.abs(field[at(i, j, k)]) > step * 2) continue; let m = 0; const p = [0, 0, 0]; for (let axis = 0; axis < 3; axis++) for (let c = 0; c < 4; c++) {
      const o = [0, 0, 0]; o[(axis + 1) % 3] = c & 1; o[(axis + 2) % 3] = c >> 1; const f = field[at(i + o[0], j + o[1], k + o[2])], to = [...o]; to[axis] = 1; const g = field[at(i + to[0], j + to[1], k + to[2])];
      if (f < 0 !== g < 0) { o[axis] = f / (f - g); for (let e = 0; e < 3; e++) p[e] += o[e]; m++; }
    }
    if (!m) continue; spot[at(i, j, k)] = pos.length / 3; const [x, y, z] = [i, j, k].map((v, e) => lo[e] + (v + p[e] / m) * step), h = 0.0008; pos.push(x, y, z);
    const g = [outside(x + h, y, z) - outside(x - h, y, z), outside(x, y + h, z) - outside(x, y - h, z), outside(x, y, z + h) - outside(x, y, z - h)], l = Math.hypot(...g) || 1; nor.push(...g.map((v) => v / l));
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) if (Math.abs(field[at(i, j, k)]) < step * 2) for (let axis = 0; axis < 3; axis++) {
    const o = [0, 0, 0]; o[axis] = 1; const f = field[at(i, j, k)] < 0, g = field[at(i + o[0], j + o[1], k + o[2])] < 0; if (f === g) continue;
    const u = [0, 0, 0], v = [0, 0, 0]; u[(axis + 1) % 3] = 1; v[(axis + 2) % 3] = 1; const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => spot[at(i - u[0] * s - v[0] * t, j - u[1] * s - v[1] * t, k - u[2] * s - v[2] * t)]);
    f ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); s.setIndex(idx); return s;
}

const VERTEX = /* glsl */`uniform float uTime; varying vec3 vN, vV, vP;
  void main(){ vP = position; float tail = smoothstep(-.06, -.23, position.z); vec3 p = position + tail * vec3(sin(uTime * 1.1 + position.z * 40.), .6 * sin(uTime * 1.4 + position.z * 33.), 0.) * .012;
    vec4 m = modelViewMatrix * vec4(p, 1.); vV = -m.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * m; gl_Position.z = mix(-gl_Position.w, gl_Position.z, .05); }`; // drawn in front of the curtains, however near they hang
const FRAGMENT = /* glsl */`uniform float uTime, uShow; varying vec3 vN, vV, vP;
  float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float mist(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  void main(){ vec3 n = normalize(vN); float rim = pow(1. - abs(dot(n, normalize(vV))), 1.7), sky = .5 + .5 * n.y, m = mist(vP * 42. + vec3(0., 0., uTime * .7)) * .65 + mist(vP * 95. - vec3(0., uTime * .4, 0.)) * .35;
    float tail = smoothstep(-.215, -.07, vP.z + (m - .5) * .09), here = smoothstep(0., .35, uShow * 1.35 - m), a = tail * here * (.36 + .3 * m + .45 * rim);
    if (a < .01) discard; gl_FragColor = vec4(vec3(.2, .36, .46) * (.08 + .75 * sky * sky) * (.7 + .6 * m) + vec3(.42, .66, .8) * rim, a); }`;

export class GhostHand {
  constructor() {
    this.group = new THREE.Group(); this.show = 0; this.time = 0; this.aim = null; this.warm = 3; this.u = { uTime: { value: 0 }, uShow: { value: 0 } };
    const shape = handShape(), o = { uniforms: this.u, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true }, first = new THREE.Mesh(shape, new THREE.ShaderMaterial({ ...o, colorWrite: false })), skin = new THREE.Mesh(shape, new THREE.ShaderMaterial({ ...o, depthWrite: false })); // the first only settles which finger is in front
    first.renderOrder = 8; skin.renderOrder = 9; for (const m of [first, skin]) { m.frustumCulled = m.castShadow = false; this.group.add(m); } this.group.visible = false; this.to = new THREE.Vector3(); this.way = new THREE.Vector3();
  }

  /** Point along `way`, { x, z }, where somebody looking `yaw` and `pitch` will see it; or null, to fade away. */
  point(way, yaw, pitch) { this.aim = way && { way, yaw, pitch }; }

  hide() { this.aim = null; this.show = 0; }

  update(dt, eye) {
    this.time += dt; const { aim, group } = this, fresh = !this.show; this.show = Math.min(1, Math.max(0, this.show + (aim ? dt / 1.1 : -dt / 0.45))); group.visible = this.show > 0 || this.warm-- > 0; /* drawn unseen for a moment on the way in, so that it does not stutter later */ if (!group.visible) return; this.u.uTime.value = this.time; this.u.uShow.value = this.show; if (!aim) return;
    group.scale.setScalar(innerWidth < innerHeight ? 1.15 : 1.6); // all of it on a phone held upright
    const { way, yaw, pitch } = aim, along = -Math.sin(yaw) * way.x - Math.cos(yaw) * way.z, p = pitch - 0.27 - 0.13 * Math.max(0, along) + 0.12 * Math.max(0, -along), c = Math.cos(p), t = this.time, nudge = 0.05 * Math.sin(t * 2.4) + 0.02 - 0.12 * (1 - this.show); this.way.set(way.x, 0, way.z);
    this.to.set(eye.x - Math.sin(yaw) * c * 0.8, eye.y + Math.sin(p) * 0.8 + 0.012 * Math.sin(t * 1.3), eye.z - Math.cos(yaw) * c * 0.8); if (fresh) this.near = this.to.clone(); else this.near.lerp(this.to, 1 - Math.exp(-dt * 7));
    group.position.copy(this.near).addScaledVector(this.way, nudge); this.to.copy(group.position).add(this.way); this.to.y += 0.04 + 0.5 * along; /* straight ahead or behind you it slopes, so that you see its length */ group.lookAt(this.to); group.updateMatrixWorld();
  }
}
