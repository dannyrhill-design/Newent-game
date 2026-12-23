import * as THREE from 'three';

export const GLASS = 3; // the layer only the glass can see: the player has no body anywhere else

/** Rings of points joined into a skin. Each ring: { c: [x, y, z], rx, rz, colour }. */
function loft(out, rings, sides, part) {
  const base = out.pos.length / 3;
  rings.forEach(({ c, rx, rz = rx, colour, square = 0 }) => { for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * Math.PI * 2, s = Math.sin(a), k = Math.cos(a), q = 1 / (Math.abs(s) ** (2 + square) + Math.abs(k) ** (2 + square)) ** (1 / (2 + square));
    out.pos.push(c[0] + s * rx * q, c[1], c[2] + k * rz * q); out.colour.push(...colour); out.part.push(...part);
  } });
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < sides; i++) { const a = base + r * (sides + 1) + i, b = a + sides + 1; out.index.push(a, a + 1, b, a + 1, b + 1, b); }
}

/** Somebody in a long coat, a scarf and a woollen hat: you. Facing -z, feet at the origin. */
function body() {
  const out = { pos: [], colour: [], part: [], index: [] }, still = [0, 0], COAT = [0.05, 0.055, 0.07], WOOL = [0.17, 0.05, 0.045], HAT = [0.075, 0.07, 0.075], DARK = [0.02, 0.02, 0.022], SKIN = [0.5, 0.38, 0.31];
  const ring = (y, rx, rz, colour, z = 0, square = 0) => ({ c: [0, y, z], rx, rz, colour, square });
  loft(out, [ring(0.4, 0.2, 0.15, DARK), ring(0.4, 0.255, 0.195, COAT), ring(0.6, 0.235, 0.18, COAT), ring(0.85, 0.2, 0.155, COAT), ring(1.04, 0.172, 0.13, COAT), ring(1.2, 0.19, 0.137, COAT, 0, 0.4), ring(1.34, 0.215, 0.132, COAT, 0, 0.6), ring(1.42, 0.205, 0.115, COAT, 0.005, 0.6), ring(1.47, 0.14, 0.095, COAT, 0.01), ring(1.5, 0.07, 0.07, COAT, 0.01)], 28, still);
  loft(out, [ring(1.43, 0.085, 0.085, WOOL), ring(1.45, 0.122, 0.115, WOOL), ring(1.485, 0.13, 0.122, WOOL, -0.004), ring(1.52, 0.115, 0.11, WOOL, -0.006), ring(1.55, 0.082, 0.088, WOOL)], 24, still);
  loft(out, [[1.5, -0.105, 0.05], [1.38, -0.135, 0.052], [1.2, -0.15, 0.05], [1.05, -0.15, 0.046]].map(([y, z, w]) => ({ c: [0.055, y, z], rx: w, rz: 0.016, colour: WOOL })), 10, still); // the scarf's loose end
  const head = []; for (let i = 0; i <= 18; i++) { const t = (i / 18) * Math.PI, y = 1.65 - Math.cos(t) * 0.122, k = Math.sin(t) ** 0.8, jaw = y < 1.64 ? 1 - (1.64 - y) * 2.1 : 1; head.push({ c: [0, y, -0.006], rx: 0.0785 * k * jaw + 0.001, rz: 0.097 * k * (0.6 + 0.4 * jaw) + 0.001, colour: SKIN }); }
  const from = out.pos.length / 3; loft(out, head, 36, still);
  const near = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
  for (let i = from; i < out.pos.length / 3; i++) { // hollows for eyes, a nose, a mouth: nothing you could swear to
    const x = out.pos[i * 3], y = out.pos[i * 3 + 1], z = out.pos[i * 3 + 2]; if (z > -0.02) continue; const eyes = near(Math.abs(x), y, 0.033, 1.668, 0.017, 0.013), nose = near(x, y, 0, 1.642, 0.012, 0.022), mouth = near(x, y, 0, 1.598, 0.026, 0.006);
    out.pos[i * 3 + 2] += eyes * 0.014 - nose * 0.022; const k = 1 - 0.93 * eyes - 0.6 * mouth; for (let c = 0; c < 3; c++) out.colour[i * 3 + c] *= k;
  }
  loft(out, [[1.685, 0.09, 0.108], [1.7, 0.094, 0.112], [1.725, 0.092, 0.11], [1.73, 0.086, 0.104], [1.765, 0.078, 0.095], [1.79, 0.058, 0.07], [1.805, 0.03, 0.036], [1.808, 0.001, 0.001]].map(([y, a, b]) => ring(y, a, b, HAT, 0.002)), 26, still);
  for (const s of [-1, 1]) {
    // part: how far this limb swings, and the height it swings from
    loft(out, [[0.62, 0.085], [0.45, 0.07], [0.28, 0.062], [0.14, 0.058], [0.1, 0.055]].map(([y, w]) => ({ c: [s * 0.095, y, 0], rx: w, colour: DARK })), 14, [s, 0.85]);
    loft(out, [[0.13, 0.056, 0.06, 0.01], [0.09, 0.056, 0.1, -0.025], [0.05, 0.055, 0.135, -0.05], [0.015, 0.053, 0.14, -0.052], [0, 0.045, 0.13, -0.05]].map(([y, a, b, z]) => ({ c: [s * 0.097, y, z], rx: a, rz: b, colour: DARK })), 16, [s, 0.85]);
    loft(out, [[0.185, 1.415, 0, 0.05], [0.222, 1.36, 0, 0.066], [0.243, 1.2, 0.004, 0.06], [0.25, 1.08, -0.004, 0.054], [0.248, 0.95, -0.028, 0.049], [0.24, 0.85, -0.052, 0.05]].map(([x, y, z, w]) => ({ c: [s * x, y, z], rx: w, colour: COAT })), 14, [-s * 0.8, 1.38]);
    loft(out, [[0.86, 0.03, -0.05], [0.81, 0.04, -0.06], [0.75, 0.042, -0.068], [0.69, 0.03, -0.074], [0.66, 0.008, -0.076]].map(([y, w, z]) => ({ c: [s * 0.238, y, z], rx: w * 0.75, rz: w, colour: DARK })), 12, [-s * 0.8, 1.38]);
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', out.pos, 3], ['color', out.colour, 3], ['part', out.part, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(out.index); g.computeVertexNormals(); return g;
}

const WAYS = 6, EACH = 9; // stretched, rippling, melting, big-headed, wrung, and two of you; seconds given to each

/** Your reflection. It starts out nearly right. */
export class Figure {
  constructor() {
    this.group = new THREE.Group(); this.u = { uWay: { value: new Float32Array(WAYS) }, uT: { value: 0 }, uStep: { value: new THREE.Vector2() } }; this.clock = 0; this.yaw = null;
    const g = body(); this.twins = [-1, 1].map((side) => {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'reflected-self';
      m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.u, { uSide: { value: side } }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 part; uniform float uWay[${WAYS}], uT, uSide; uniform vec2 uStep;`).replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        { vec3 p = transformed; float y0 = p.y, up = smoothstep(.1, 1.2, y0), top = smoothstep(1.45, 1.6, y0);
          float sw = part.x * uStep.y * sin(uStep.x) * .55, dy = p.y - part.y; if (part.x != 0.) { p.z += dy * sin(sw); p.y = part.y + dy * cos(sw); }
          p.x += (sin(y0 * 5. - uT * .9) * .012 + sin(y0 * 11. + uT * .63) * .006) * up; // old glass, even at its best
          p.y *= 1. + .5 * uWay[0]; p.xz *= 1. - .34 * uWay[0]; if (part.y > 1.) p.y -= (1.4 - y0) * .75 * uWay[0];
          p.x += uWay[1] * (.17 * sin(y0 * 6.5 - uT * 1.1) + .05 * sin(y0 * 17. + uT * 1.7)) * up; p.y += uWay[1] * .05 * sin(p.x * 20. + uT);
          p.xz *= 1. + uWay[2] * 1.5 * exp(-y0 * 2.4); p.y -= uWay[2] * (.5 * y0 * (.55 + .45 * smoothstep(1.7, .6, y0)) + .09 * sin(p.x * 14. + uT * .5) * up);
          { vec3 h = p - vec3(0., 1.52, 0.); h *= 1. + 1.25 * uWay[3] * top; float a = uWay[3] * .8 * sin(uT * .31) * top, c = cos(a), s = sin(a); h.xy = mat2(c, s, -s, c) * h.xy; p = mix(p, h + vec3(0., 1.52, 0.), top); }
          { float a = uWay[4] * 2.7 * smoothstep(.15, 1.75, y0) * sin(uT * .23 + 1.), c = cos(a), s = sin(a); p.xz = mat2(c, s, -s, c) * p.xz; p.xz *= 1. - .35 * uWay[4] * exp(-pow((y0 - 1.05) * 3.2, 2.)); }
          p.x += uSide * uWay[5] * (.13 + .3 * smoothstep(.3, 1.7, y0) + .03 * sin(uT * .8 + y0 * 3. * uSide));
          transformed = p; }`); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); outgoingLight += diffuseColor.rgb * vec3(.13, .15, .19) + rim * vec3(.05, .065, .095); }
        #include <opaque_fragment>`); };
      const o = new THREE.Mesh(g, m); o.layers.set(GLASS); o.frustumCulled = false; this.group.add(o); return o;
    });
    this.group.traverse((o) => o.layers.set(GLASS)); this.group.name = 'reflection';
  }

  /** Begin again, for a new visit to the glass. */
  settle() { this.clock = 0; }

  update(dt, player) {
    this.clock += dt; const T = (this.u.uT.value += dt), way = this.u.uWay.value, k = Math.max(0, this.clock - 3) / EACH; way.fill(0);
    for (const n of [Math.floor(k), Math.floor(k) + 1]) { const at = k - n + 0.25, s = at > 0 && at < 1.5 ? Math.sin((at / 1.5) * Math.PI) ** 2 : 0; way[(n * 5) % WAYS] += s * 0.95; } // one way of being wrong runs into the next
    this.twins[0].visible = way[5] > 0.004; const g = this.group; g.position.copy(player.pos);
    if (this.yaw === null) this.yaw = player.yaw; this.yaw += Math.atan2(Math.sin(player.yaw - this.yaw), Math.cos(player.yaw - this.yaw)) * Math.min(1, dt * 2.4); g.rotation.y = this.yaw + 0.05 * Math.sin(T * 0.4); // a moment behind you
    const u = this.u.uStep.value; u.x = (player.walked / 1.45) * Math.PI; u.y += (Math.min(1, (player.speed || 0) / 3) - u.y) * Math.min(1, dt * 6);
  }
}
