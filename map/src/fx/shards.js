import * as THREE from 'three';
import { rng } from '../world/rng.js';

/**
 * The glass of the snow globe, in pieces. It is cut into flat pieces round the place it is struck, small ones there and
 * large ones far off, by giving every point of the ball to the nearest of a few hundred seeds. Before it breaks only the
 * edges show, as cracks running out from the blow; then every piece flies, turns and falls.
 */
export function pieces(n = 240, seed = 5) {
  const r = rng(seed), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], seeds = [];
  // `z` is the way to the blow; the angle from it grows as the square of an even number, so the seeds crowd round it
  for (let i = 0; i < n; i++) { const k = (i + r.range(0.1, 0.9)) / n, a = i * 2.39996 + r.range(-0.5, 0.5), th = Math.acos(1 - 2 * k ** 1.55), s = Math.sin(th); seeds.push([Math.cos(a) * s, Math.sin(a) * s, Math.cos(th)]); }
  return seeds.map((c) => {
    const u = unit(cross(Math.abs(c[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], c)), v = cross(c, u); let poly = [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]];
    for (const q of seeds) { // keep the part of the flat piece that is nearer to this seed than to `q`
      const w = [c[0] - q[0], c[1] - q[1], c[2] - q[2]]; if (q === c || dot(w, w) > 2.2) continue; const A = dot(w, u), B = dot(w, v), C = dot(w, c), side = ([x, y]) => A * x + B * y + C, next = [];
      poly.forEach((p, i) => { const e = poly[(i + 1) % poly.length], a = side(p), b = side(e); if (a >= 0) next.push(p); if (a >= 0 !== b >= 0) { const t = a / (a - b); next.push([p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t]); } }); poly = next; if (poly.length < 3) break;
    }
    return { middle: c, corners: poly.map(([x, y]) => unit([0, 1, 2].map((i) => c[i] + u[i] * x + v[i] * y))) };
  }).filter((p) => p.corners.length > 2);
}

export class Shards {
  /** `radius` and `y`: of the glass; `floor`: where it meets its stand; `blow`: the direction it is struck from; `table`: the height the pieces come to rest at. */
  constructor({ radius, y, floor, blow, table, calm = false }) {
    const pos = [], mid = [], rim = [], way = [], turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), blow.clone().normalize()), r = rng(9), at = (v) => new THREE.Vector3(...v).applyQuaternion(turn).multiplyScalar(radius);
    for (const p of pieces()) { const c = at(p.middle); if (c.y + y < floor) continue; const s = [r.range(0, 1), r.range(0, 1), r.range(0, 1), Math.acos(Math.min(1, p.middle[2])) / Math.PI], corners = p.corners.map(at); corners.forEach((a, i) => { for (const [q, e] of [[c, 0], [a, 1], [corners[(i + 1) % corners.length], 1]]) { pos.push(q.x, q.y, q.z); mid.push(c.x, c.y, c.z); rim.push(e); way.push(...s); } }); }
    const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['mid', mid, 3], ['rim', rim, 1], ['way', way, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
    this.u = { uAge: { value: -1 }, uCrack: { value: 0 }, uDay: { value: 1 }, uCalm: { value: calm ? 0.6 : 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`
      attribute vec3 mid; attribute float rim; attribute vec4 way; varying vec3 vN, vP; varying float vRim, vFar, vOut; uniform float uAge, uCalm;
      vec3 spun(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
      void main(){ float t = max(0., uAge - way.w * .10); vec3 out_ = normalize(mid), k = normalize(way.xyz - .5), p = position - mid, n = out_; float a = t * (1.2 + 5. * way.x) * uCalm;
        p = spun(p, k, a); n = spun(n, k, a); vec3 c = mid + (out_ + (way.yzx - .5) * .7) * (1. - exp(-t * 1.1)) * (2.2 + 4.2 * way.y) * (1.25 - way.w) + vec3(0., (1.2 + 1.6 * way.z) * t - 2.3 * t * t, 0.);
        c.y = max(c.y, ${(table - y + 0.03).toFixed(2)}); p += c; p.y += ${y.toFixed(2)}; vP = p; vN = n; vRim = rim; vFar = way.w; vOut = uAge; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: /* glsl */`
      varying vec3 vN, vP; varying float vRim, vFar, vOut; uniform float uCrack, uDay;
      void main(){ vec3 V = normalize(vP - cameraPosition), N = normalize(vN); if (dot(V, N) > 0.) N = -N; float w = fwidth(vRim), line = smoothstep(1. - 1.15 * w - .004, 1. - .1 * w, vRim), f = .04 + .96 * pow(1. - abs(dot(V, N)), 4.); vec3 R = reflect(V, N);
        float shown = smoothstep(vFar, vFar + .04, pow(uCrack, 1.7) * 1.08), flash = pow(max(dot(R, normalize(vec3(.5, .75, .42))), 0.), 40.);
        if (vOut <= 0.) { gl_FragColor = vec4(vec3(.8, .9, 1.) * line * shown * (.2 + .35 * uDay), 1.); return; }
        float gone = 1. - smoothstep(4.2, 6.5, vOut); gl_FragColor = vec4((vec3(.75, .88, 1.) * (line * .55 + f * .4 + .03) + vec3(1., .95, .8) * flash * 2.6) * gone, 1.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.visible = false;
  }
  /** `crack`: how far the cracks have run, 0 to 1; `age`: seconds since it broke, less than nothing before. */
  update(crack, age) { this.mesh.visible = crack > 0 && age < 7; this.u.uCrack.value = crack; this.u.uAge.value = age; }
}
