import * as THREE from 'three';
import { MIDDLE, past } from '../world/area.js';
import { TIMES, Show, flight, light, smooth } from '../world/finale.js';
import { Fireworks } from './fireworks.js';
import { Flyers } from './flyers.js';
import { Heap, canvas, noise, picture } from './title.js';

/**
 * The last scene (its times are in world/finale.js): the lake and the whole town as they would be on a fine spring day,
 * seen from the air. It is a scene of its own, at full size, so nothing of the night is in it: green ground with the
 * streets on it, every house, trees in leaf and in blossom, the lake with the sky in it, and fields to the horizon.
 */
const [CX, CZ] = MIDDLE, NEAR = 290, mix = (a, b, t) => a + (b - a) * t, V = (...a) => new THREE.Vector3(...a);
const SUN = V(-0.52, 0.62, -0.42).normalize(), LOW = V(-0.93, 0.05, 0.28).normalize(); // where the sun is by day, and where it goes down

const SKY = /* glsl */`
  uniform float uTime, uDay, uGlow, uNight; uniform vec3 uSun, uFlash;
  float h_(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h_(i), h_(i+vec2(1,0)), f.x), mix(h_(i+vec2(0,1)), h_(i+vec2(1,1)), f.x), f.y); }
  float fbm_(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n_(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
  vec3 sky_(vec3 d, float stars){ float y = max(d.y, 0.), m = max(dot(d, uSun), 0.), w = max(dot(normalize(d.xz + 1e-4), normalize(uSun.xz)), 0.);
    vec3 c = uDay * mix(vec3(.42, .60, .80), vec3(.055, .19, .53), pow(y, .5)) + uGlow * (mix(vec3(.62, .22, .11), vec3(.10, .08, .20), smoothstep(0., .45, y)) * (.35 + .65 * w) + vec3(.9, .34, .08) * pow(w, 3.) * exp(-y * 7.) * .8) + uNight * mix(vec3(.018, .026, .060), vec3(.004, .007, .024), pow(y, .5));
    c += (vec3(1., .93, .78) * uDay + vec3(1., .5, .2) * uGlow) * (pow(m, 900.) * 6. + pow(m, 40.) * .16);
    if (d.y > .015) { vec2 p = d.xz / (d.y + .12) * .9 + vec2(uTime * .006, uTime * .002); float f = fbm_(p + .5 * fbm_(p * 1.7)), k = smoothstep(.50, .74, f) * smoothstep(.015, .16, d.y), under = smoothstep(.55, .95, f);
      vec3 cloud = uDay * mix(vec3(.96, .95, .92), vec3(.60, .66, .74), under * .7) + uGlow * mix(vec3(.95, .42, .26), vec3(.34, .18, .28), under) * (.4 + .6 * w) + uNight * vec3(.014, .018, .034) + uFlash * .035; c = mix(c, cloud, k * .85);
      if (stars > 0.) { vec2 st = d.xz / (d.y + .4) * 95.; float s = h_(floor(st)); c += uNight * stars * step(.982, s) * smoothstep(.2, 0., length(fract(st) - .5)) * (.5 + .5 * sin(uTime * 2. + s * 900.)) * .5 * (1. - k); } }
    return c + uFlash * .008 * (1. - y); }`;

/** The colour of a field a long way off, and the hedges round it. */
const FIELDS = /* glsl */`
  float f1_(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float v1_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(f1_(i), f1_(i+vec2(1,0)), f.x), mix(f1_(i+vec2(0,1)), f1_(i+vec2(1,1)), f.x), f.y); }
  vec3 fields_(vec2 w){ vec2 q = w / 118. + .35 * vec2(v1_(w / 210.), v1_(w / 210. + 9.)), i = floor(q), f = fract(q), best = vec2(9.), id = i;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(a, b), o = g + .5 + .36 * (vec2(f1_(i + g), f1_(i + g + 31.)) - .5) * 2. - f; float d = max(abs(o.x), abs(o.y)) * .7 + length(o) * .3; if (d < best.x) { best.y = best.x; best.x = d; id = i + g; } else best.y = min(best.y, d); }
    float k = f1_(id + 5.), turn = f1_(id + 77.) * 3.14, row = .5 + .5 * sin(dot(w, vec2(cos(turn), sin(turn))) * 1.1); vec3 c = k < .44 ? vec3(.085, .17, .035) : k < .66 ? vec3(.12, .20, .045) : k < .76 ? vec3(.40, .36, .035) : k < .88 ? vec3(.17, .115, .06) : vec3(.20, .22, .07);
    c *= .86 + .28 * v1_(w / 9.) + .07 * (row - .5); return mix(vec3(.030, .062, .018) * (.7 + .8 * v1_(w / 3.)), c, smoothstep(.02, .075, best.y - best.x)); }`;

export class Finale {
  /**
   * `buildings`: as for the snow globe, from `miniature`; `trees`: { x, z, h, fir }; `lamps`: { x, z }; `from`: the middle of the lake.
   * `low`: for phones, everything lighter; `calm`: gentler, for people who asked for steady lights or less movement.
   */
  constructor({ terrain, buildings, trees, lamps, from, low = false, calm = false, renderer }) {
    Object.assign(this, { low, calm, terrain, renderer }); this.on = false; this.t = 0; this.white = 1; this.onShell = null; this.onBurst = null; const { lake } = terrain, s = (this.scene = new THREE.Scene());
    const middle = [0, 1].map((k) => buildings.reduce((a, b) => a + b.pts[0][k], 0) / buildings.length); this.course = { from, town: { x: middle[0], z: middle[1] }, y: lake.y }; this.camera = new THREE.PerspectiveCamera(68, 1, 0.25, 5200);
    this.sky = { uTime: { value: 0 }, uDay: { value: 1 }, uGlow: { value: 0 }, uNight: { value: 0 }, uSun: { value: SUN.clone() }, uFlash: { value: new THREE.Color(0, 0, 0) } }; this.lights();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4600, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.sky, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `${SKY} varying vec3 vD; void main(){ gl_FragColor = vec4(sky_(normalize(vD), 1.), 1.); }` })); dome.renderOrder = -10; dome.frustumCulled = false; s.add((this.dome = dome));
    s.fog = new THREE.FogExp2(0x9fb9d4, 0.00042); this.ground(lamps); this.town(buildings); this.woods(trees); this.water(); this.sparks(lamps);
    this.flyers = new Flyers({ butterflies: low ? 70 : 170, birds: low ? 5 : 11, petals: low ? 900 : 3200, calm }); s.add(this.flyers.group);
    this.fire = new Fireworks({ sparks: low ? 130 : 300, trail: low ? 8 : 16, most: low ? 14 : 26 }); s.add(this.fire.group); this.show = new Show(buildings.map((b) => ({ x: b.pts[0][0], z: b.pts[0][1] })), { calm }); this.pending = [];
  }

  lights() {
    const sun = (this.sun = new THREE.DirectionalLight(0xfff0d6, 3)); sun.position.copy(SUN).multiplyScalar(700).add(V(CX, 0, CZ)); sun.target.position.set(CX, 0, CZ); sun.castShadow = true; const size = this.low ? 2048 : 4096; sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -290, right: 290, top: 290, bottom: -290, near: 200, far: 1200 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
    this.fill = new THREE.HemisphereLight(0xa9cbff, 0x5d6b3a, 1.1); this.burst = [0, 1].map(() => new THREE.PointLight(0xffffff, 0, 420, 1)); this.scene.add(sun, sun.target, this.fill, ...this.burst);
  }

  /** Height of the ground: the survey as far as it goes, then low hills, with one bigger one to the south-east where May Hill is. */
  height(x, z) {
    const { terrain: t } = this, r = Math.hypot(x - CX, z - CZ), hills = () => 26 * Math.sin(x * 0.0021 + 1) * Math.sin(z * 0.0017 + 2) + 16 * Math.sin(x * 0.0051 + z * 0.0033) + 205 * Math.exp(-(((x - CX - 1500) / 620) ** 2 + ((z - CZ - 1900) / 520) ** 2)) + smooth(1800, 4200, r) * 60;
    if (r < 420) return t.height(x, z); const k = smooth(420, 780, r); return (k < 1 ? t.height(x, z) * (1 - k) : 0) + hills() * k;
  }

  ground(lamps) {
    const N = this.low ? 2048 : 4096, W = NEAR * 2, k = N / W, X = (x) => (x - CX + NEAR) * k, Z = (z) => (z - CZ + NEAR) * k, { data } = this.terrain, WIDE = { secondary: 8.5, tertiary: 7.5, residential: 6.5, unclassified: 6, service: 4 };
    const trace = (g, pts, close) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); if (close) g.closePath(); }, shown = (c) => `rgb(${c.map((v) => Math.round(255 * v ** (1 / 2.2))).join(',')})`;
    const paint = canvas(N, N, (g) => {
      g.fillStyle = shown([0.10, 0.19, 0.045]); g.fillRect(0, 0, N, N); g.lineJoin = g.lineCap = 'round';
      for (let i = 0; i < 15000; i++) { const r = k * (0.5 + 5 * noise(i, 2) ** 2); g.fillStyle = noise(i, 3) > 0.5 ? `rgba(158, 186, 84, ${0.22 * noise(i, 4)})` : `rgba(56, 92, 34, ${0.28 * noise(i, 4)})`; g.beginPath(); g.ellipse(noise(i) * N, noise(i, 1) * N, r, r * 0.6, noise(i, 5) * 3, 0, 7); g.fill(); }
      for (const a of data.areas) if (/park|grass|pitch|recreation|cemetery|grave/.test(a.cls)) { trace(g, a.pts, true); g.save(); g.clip(); g.fillStyle = 'rgba(140, 180, 74, .35)'; g.fill(); g.fillStyle = 'rgba(190, 216, 110, .16)'; for (let y = 0; y < N; y += 5 * k) g.fillRect(0, y, N, 2.5 * k); g.restore(); }
      for (let c = 0; c < 420; c++) { const x = noise(c, 41) * N, y = noise(c, 42) * N, hue = ['255, 222, 60', '255, 250, 240', '240, 130, 190', '150, 130, 240'][Math.floor(noise(c, 43) * 4)]; for (let i = 0; i < 60; i++) { const a = noise(c, i) * 6.28, r = 4.5 * k * noise(i, c) ** 0.7; g.fillStyle = `rgba(${hue}, ${0.5 + 0.4 * noise(i, 7)})`; g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(1, 0.2 * k), Math.max(1, 0.2 * k)); } } // flowers in the grass
      for (const [extra, c] of [[4.4, '#c3b8a4'], [0, '#6f7074']]) for (const r of data.roads) { const w = WIDE[r.cls]; if (!w) continue; trace(g, r.pts); g.strokeStyle = c; g.lineWidth = (w + extra) * k; g.stroke(); }
      g.setLineDash([2.4 * k, 4 * k]); g.lineCap = 'butt'; for (const r of data.roads) if (/secondary|tertiary/.test(r.cls)) { trace(g, r.pts); g.strokeStyle = 'rgba(245, 243, 235, .8)'; g.lineWidth = 0.16 * k; g.stroke(); } g.setLineDash([]); g.lineCap = 'round';
      g.strokeStyle = '#cdbb94'; g.lineWidth = 1.7 * k; for (const p of data.paths) { trace(g, p); g.stroke(); }
      for (const l of data.lakes) { trace(g, l.pts, true); g.strokeStyle = '#a3956a'; g.lineWidth = 3.4 * k; g.stroke(); g.fillStyle = '#4d5a3c'; g.fill(); }
      g.globalCompositeOperation = 'destination-out'; const edge = g.createRadialGradient(N / 2, N / 2, N * 0.44, N / 2, N / 2, N * 0.498); edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = edge; g.fillRect(0, 0, N, N);
    });
    const glow = canvas(1024, 1024, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter'; const q = 1024 / N; for (const l of lamps) { const x = X(l.x) * q, y = Z(l.z) * q, r = 15 * k * q, c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, 'rgba(255, 170, 84, .8)'); c.addColorStop(0.35, 'rgba(255, 150, 66, .26)'); c.addColorStop(1, 'rgba(255, 140, 50, 0)'); g.fillStyle = c; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
    const m = (this.land = new THREE.MeshLambertMaterial({ map: picture(paint, { anisotropy: Math.min(16, this.renderer.capabilities.getMaxAnisotropy()) }), emissive: 0xffffff, emissiveMap: picture(glow), emissiveIntensity: 0 })); m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW_;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW_ = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vW_; ${FIELDS}`).replace('#include <map_fragment>', 'vec4 t_ = texture2D(map, vMapUv); float in_ = step(0., vMapUv.x) * step(vMapUv.x, 1.) * step(0., vMapUv.y) * step(vMapUv.y, 1.) * t_.a; diffuseColor.rgb = mix(fields_(vW_), t_.rgb / max(t_.a, .2), smoothstep(.1, .9, in_)); diffuseColor.rgb *= .84 + .32 * v1_(vW_ * 1.7) * .6 + .13 * v1_(vW_ * .21); diffuseColor.a = 1.;');
    };
    const pos = [], uv = [], idx = [], put = (x, z, drop = 0) => { pos.push(x, this.height(x, z) - drop, z); uv.push((x - CX + NEAR) / W, 1 - (z - CZ + NEAR) / W); }, grid = (n, turns, at) => { const base = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= turns; j++) at(i, j); for (let i = 0; i < n; i++) for (let j = 0; j < turns; j++) { const a = base + i * (turns + 1) + j, b = a + turns + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } };
    const n = this.low ? 170 : 260; grid(n, n, (j, i) => put(CX - NEAR + (i / n) * W, CZ - NEAR + (j / n) * W)); // the near ground, evenly
    grid(56, 150, (i, j) => { const r = 262 * (4700 / 262) ** (i / 56), a = (j / 150) * Math.PI * 2; put(CX + Math.cos(a) * r, CZ + Math.sin(a) * r, i < 6 ? 1.2 : 0.2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const nor = g.attributes.normal; for (let i = 0; i < nor.count; i++) if (nor.getY(i) < 0) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i)); for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]].map((q) => q * 3), up = (pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]); if (up < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; } g.setIndex(idx);
    const land = new THREE.Mesh(g, m); land.receiveShadow = true; land.frustumCulled = false; this.scene.add(land);
  }

  town(buildings) {
    const bay = (g, x, y, lit) => { g.fillStyle = '#efece4'; g.fillRect(x + 36, y + 26, 56, 72); g.fillStyle = lit ? '#ffd48a' : '#1c2833'; for (const [a, b] of [[41, 31], [66, 31], [41, 63], [66, 63]]) g.fillRect(x + a, y + b, 21, 29); if (!lit) { g.fillStyle = 'rgba(150, 190, 225, .5)'; for (const [a, b] of [[41, 31], [66, 31]]) { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + a + 16, y + b); g.lineTo(x + a, y + b + 24); g.fill(); } } g.fillStyle = '#d8d2c4'; g.fillRect(x + 30, y + 98, 68, 7); };
    const wall = canvas(512, 256, (g) => { g.fillStyle = '#f1ede3'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 3400; i++) { g.fillStyle = `rgba(60, 40, 26, ${0.10 * noise(i, 9)})`; g.fillRect(Math.floor(noise(i, 7) * 52) * 10, Math.floor(noise(i, 8) * 51) * 5, 9, 4); } for (let i = 0; i < 8; i++) bay(g, (i % 4) * 128, i < 4 ? 0 : 128, false); });
    const shine = canvas(512, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 8; i++) if (![2, 5, 7].includes(i)) { g.save(); g.beginPath(); g.rect((i % 4) * 128 + 41, (i < 4 ? 0 : 128) + 31, 46, 61); g.clip(); const c = g.createRadialGradient((i % 4) * 128 + 64, (i < 4 ? 0 : 128) + 55, 4, (i % 4) * 128 + 64, (i < 4 ? 0 : 128) + 62, 44); c.addColorStop(0, '#ffe0a0'); c.addColorStop(1, '#c86f22'); g.fillStyle = c; g.fillRect((i % 4) * 128, i < 4 ? 0 : 128, 128, 128); g.restore(); g.fillStyle = '#000'; g.fillRect((i % 4) * 128 + 62, i < 4 ? 0 : 128, 4, 128); g.fillRect((i % 4) * 128, (i < 4 ? 0 : 128) + 60, 128, 3); } });
    const tiles = canvas(256, 256, (g) => { g.fillStyle = '#e9e4de'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 32; y++) for (let x = 0; x < 22; x++) { g.fillStyle = `rgba(${noise(x, y) > 0.5 ? '40, 26, 20' : '255, 240, 224'}, ${0.24 * noise(y, x)})`; g.fillRect(x * 12 + (y % 2) * 6, y * 8, 11, 7); g.fillStyle = 'rgba(30, 20, 16, .4)'; g.fillRect(x * 12, y * 8 + 7, 12, 1); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120, 140, 70, ${0.12 * noise(i, 3)})`; g.beginPath(); g.arc(noise(i) * 256, noise(i, 1) * 256, 14 * noise(i, 2), 0, 7); g.fill(); } });
    const repeat = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }, walls = new Heap(), roofs = new Heap(), plain = new Heap(), at = (p, y) => [p[0], y, p[1]], CLAY = [0.55, 0.23, 0.13], SLATE = [0.27, 0.30, 0.36];
    buildings.forEach((b, i) => {
      const [p, q, r, t] = b.pts, long = Math.hypot(q[0] - p[0], q[1] - p[1]), deep = Math.hypot(t[0] - p[0], t[1] - p[1]), y0 = b.y - 2, e = b.y + b.eaves, top = e + b.ridge, u = Math.max(1, Math.round(long / 3)) / 4, v = b.eaves / 2.75 / 2, low = -2 / 5.5, side = Math.max(1, Math.round(deep / 3.6)) / 4, tone = 0.86 + 0.3 * noise(i, 51), c = b.wall.map((w) => Math.min(1, w ** 1.25 * 1.12 * tone)), off = Math.floor(noise(i, 52) * 4) / 4, k = (b.roof[0] > b.roof[2] ? CLAY : SLATE).map((w) => w * (0.8 + 0.45 * noise(i, 53)));
      for (const [a, d, n] of [[q, p, u], [t, r, u], [p, t, side], [r, q, side]]) { const A = at(a, y0), B = at(d, y0), C = at(d, e), D = at(a, e); walls.tri(A, B, C, [off, low, off + n, low, off + n, v], c); walls.tri(A, C, D, [off, low, off + n, v, off, v], c); }
      const mid = (a, d, w = 0.5) => [mix(a[0], d[0], w), mix(a[1], d[1], w)], over = 0.35, ends = over / long, blank = [0.01, 0.01, 0.05, 0.01, 0.03, 0.05];
      if (b.ridge > 0) {
        const m0 = mid(p, t), m1 = mid(q, r); walls.tri(at(p, e), at(t, e), at(m0, top), blank, c); walls.tri(at(r, e), at(q, e), at(m1, top), blank, c); const M0 = mid(m0, m1, -ends), M1 = mid(m0, m1, 1 + ends), P = mid(p, q, -ends), Q = mid(p, q, 1 + ends), R = mid(t, r, 1 + ends), T = mid(t, r, -ends), eave = e - 0.15, n = long / 5, w = Math.hypot(deep / 2, b.ridge) / 4.5;
        roofs.quad(at(Q, eave), at(P, eave), at(M0, top), at(M1, top), n, w, k); roofs.quad(at(T, eave), at(R, eave), at(M1, top), at(M0, top), n, w, k);
        if (b.eaves < 9) for (const f of long > 7 ? [0.08, 0.92] : [0.1]) { const o = mid(m0, m1, f), dx = ((q[0] - p[0]) / long) * 0.42, dz = ((q[1] - p[1]) / long) * 0.42, C = [[o[0] - dx + dz, o[1] - dz - dx], [o[0] + dx + dz, o[1] + dz - dx], [o[0] + dx - dz, o[1] + dz + dx], [o[0] - dx - dz, o[1] - dz + dx]], hi = top + 1.15; for (let j = 0; j < 4; j++) plain.quad(at(C[(j + 1) % 4], top - 1), at(C[j], top - 1), at(C[j], hi), at(C[(j + 1) % 4], hi), 1, 1, [0.36, 0.17, 0.11]); plain.quad(at(C[0], hi), at(C[3], hi), at(C[2], hi), at(C[1], hi), 1, 1, [0.12, 0.1, 0.09]); }
      } else if (b.ridge < 0) { const m = mid(mid(p, q), mid(t, r)), peak = e - b.ridge; for (const [a, d] of [[q, p], [t, r], [p, t], [r, q]]) roofs.tri(at(a, e), at(d, e), at(m, peak), [0, 0, 1, 0, 0.5, 4], [0.42, 0.4, 0.36]); }
      else roofs.quad(at(q, e), at(p, e), at(t, e), at(r, e), long / 7, deep / 7, SLATE);
    });
    this.windows = new THREE.MeshLambertMaterial({ map: picture(wall, repeat), vertexColors: true, emissive: 0xffffff, emissiveMap: picture(shine, repeat), emissiveIntensity: 0, side: THREE.DoubleSide });
    this.scene.add(walls.mesh(this.windows), roofs.mesh(new THREE.MeshLambertMaterial({ map: picture(tiles, repeat), vertexColors: true, side: THREE.DoubleSide })), plain.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  /** Trees in leaf, and round the lake mostly in blossom: a trunk with limbs, and a crown of little pictures of leaves. */
  woods(trees) {
    const leaf = picture(canvas(256, 256, (g) => { for (let i = 0; i < 620; i++) { const a = noise(i) * 6.283, r = 112 * Math.sqrt(noise(i, 1)) * (0.8 + 0.2 * Math.sin(a * 5)), w = 120 + 135 * noise(i, 2) * (0.55 + 0.45 * (i / 620)); g.fillStyle = `rgb(${w}, ${w}, ${w})`; g.beginPath(); g.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 4.5 + 5 * noise(i, 3), 3 + 3 * noise(i, 4), noise(i, 5) * 6, 0, 7); g.fill(); } }));
    const crown = (n) => { const h = new Heap(), nor = []; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), shell = 0.62 + 0.38 * noise(i, 61), d = V(Math.cos(a) * q, y, Math.sin(a) * q), c = d.clone().multiply(V(0.40, 0.33, 0.40)).multiplyScalar(shell).add(V(0, 0.63, 0)), s = (n > 40 ? 0.125 : 0.2) * (0.8 + 0.5 * noise(i, 62)), u = V(noise(i, 63) - 0.5, noise(i, 64) - 0.5, noise(i, 65) - 0.5).normalize(), w = u.clone().cross(d).normalize().multiplyScalar(s), z = w.clone().cross(d.clone().lerp(u, 0.5)).normalize().multiplyScalar(s), P = (e, f) => c.clone().addScaledVector(w, e).addScaledVector(z, f).toArray(); h.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), 1, 1, [1, 1, 1].map((v) => v * (0.62 + 0.42 * (y * 0.5 + 0.5)) * (0.7 + 0.3 * shell))); for (let k = 0; k < 6; k++) nor.push(d.x * 0.8, d.y * 0.8 + 0.35, d.z * 0.8); } const m = h.mesh(null).geometry; m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return m; };
    const stem = (() => { const h = new Heap(), limb = (a, b, r0, r1) => { const d = b.clone().sub(a).normalize(), u = V(d.y, -d.x, 0.1).cross(d).normalize(), w = u.clone().cross(d); for (let i = 0; i < 5; i++) { const p = (j, r, o) => o.clone().addScaledVector(u, Math.cos(j * 1.2566) * r).addScaledVector(w, Math.sin(j * 1.2566) * r).toArray(); h.quad(p(i, r0, a), p(i + 1, r0, a), p(i + 1, r1, b), p(i, r1, b), 1, 1, [0.15, 0.105, 0.075]); } }; limb(V(0, -0.04, 0), V(0.01, 0.42, 0), 0.028, 0.02); for (let i = 0; i < 5; i++) { const a = i * 2.4; limb(V(0.01, 0.3 + i * 0.028, 0), V(Math.cos(a) * 0.22, 0.58 + i * 0.035, Math.sin(a) * 0.22), 0.013, 0.005); } return h.mesh(null).geometry; })();
    const cone = (() => { const h = new Heap(); for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const y = 0.1 + j * 0.125, r = 0.24 * (1 - j / 7.4), a = ((i + (j % 2) * 0.5) / 9) * 6.2832, b = a + 0.75, m = (a + b) / 2, s = 0.75 + 0.5 * noise(i, j); h.tri([Math.cos(b) * r, y - 0.05 * s, Math.sin(b) * r], [Math.cos(a) * r, y - 0.05 * s, Math.sin(a) * r], [Math.cos(m) * 0.012, y + 0.2, Math.sin(m) * 0.012], [0, 0, 0, 0, 0, 0], [0.032 * s, 0.075 * s, 0.03 * s]); } return h.mesh(null).geometry; })();
    const { lake } = this.terrain, all = trees.filter((t) => past(t.x, t.z) < 6 && lake.signed(t.x, t.z) > 0.6), far = []; for (let i = 0; i < (this.low ? 1300 : 4200); i++) { const a = noise(i, 71) * 6.283, r = 262 + 1500 * noise(i, 72) ** 2.1, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (noise(Math.round(x / 60), Math.round(z / 60)) > 0.45 || noise(i, 75) > 0.86) far.push({ x, z, h: 7 + 9 * noise(i, 73), fir: noise(i, 74) > 0.86, far: true }); }
    const bushes = []; for (let i = 0; i < lake.pts.length; i++) { const [ax, az] = lake.pts[i], [bx, bz] = lake.pts[(i + 1) % lake.pts.length], l = Math.hypot(bx - ax, bz - az); for (let s = 0; s < l; s += 2.6) { const j = i * 50 + s, x = mix(ax, bx, s / l) + (noise(j, 81) - 0.5) * 6, z = mix(az, bz, s / l) + (noise(j, 82) - 0.5) * 6; if (lake.signed(x, z) > 1 && noise(j, 83) > 0.35) bushes.push({ x, z, h: 1.5 + 2.4 * noise(j, 84), bush: true }); } }
    const M = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = V(0, 1, 0), c = new THREE.Color(), GREEN = [[0.20, 0.38, 0.07], [0.30, 0.46, 0.10], [0.16, 0.32, 0.08], [0.40, 0.50, 0.12]], PINK = [[0.92, 0.42, 0.55], [0.95, 0.60, 0.69], [0.90, 0.32, 0.50], [0.96, 0.87, 0.88]], pick = (list, k) => list[Math.floor(k * list.length)];
    const leaves = new THREE.MeshLambertMaterial({ map: leaf, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }); this.sway = { value: 0 }; leaves.onBeforeCompile = (s) => { s.uniforms.uSway = this.sway; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSway;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float a_ = instanceMatrix[3].x + instanceMatrix[3].z; transformed.x += .012 * position.y * sin(uSway * 1.3 + a_ + position.y * 5.); transformed.z += .010 * position.y * sin(uSway * 1.7 + a_ * 1.3 + position.x * 7.); }'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    const put = (geometry, material, list, tint, shadow = true) => { if (!list.length) return; const o = new THREE.InstancedMesh(geometry, material, list.length); list.forEach((t, i) => { const w = t.bush ? 1.7 : 0.86 + 0.3 * noise(t.x, 3); o.setMatrixAt(i, M.compose(V(t.x, this.height(t.x, t.z) - (t.bush ? t.h * 0.34 : 0.15), t.z), turn.setFromAxisAngle(up, noise(t.x, t.z) * 6.283), V(t.h * w, t.h, t.h * w))); if (tint) o.setColorAt(i, c.setRGB(...tint(t))); }); o.castShadow = shadow; o.receiveShadow = shadow; o.frustumCulled = false; this.scene.add(o); return o; };
    const colour = (t) => { const k = noise(t.x, t.z + 5), wet = t.far ? 99 : lake.signed(t.x, t.z), v = 0.82 + 0.36 * noise(t.z, t.x); return pick(noise(t.z, t.x + 2) < (t.bush ? 0.3 : wet < 16 ? 0.6 : t.far ? 0.03 : 0.2) ? PINK : GREEN, k).map((q) => q * v); }, broad = all.filter((t) => !t.fir), close = this.low ? [] : broad.filter((t) => lake.signed(t.x, t.z) < 15), rest = this.low ? broad : broad.filter((t) => lake.signed(t.x, t.z) >= 15);
    put(crown(96), leaves, close, colour); put(crown(30), leaves, [...rest, ...bushes], colour); put(crown(16), leaves, far.filter((t) => !t.fir), colour, false); put(stem, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), broad); put(cone, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), [...all, ...far].filter((t) => t.fir));
  }

  /** The lake: the sky and the banks upside down in it, and ripples that catch the light. */
  water() {
    const { lake } = this.terrain, shape = new THREE.Shape(lake.pts.map(([x, z], i) => { const [ax, az] = lake.pts[(i + lake.pts.length - 1) % lake.pts.length], [bx, bz] = lake.pts[(i + 1) % lake.pts.length], q = Math.hypot(bx - ax, bz - az), n = [(bz - az) / q, -(bx - ax) / q], s = lake.signed(x + n[0] * 0.5, z + n[1] * 0.5) > 0 ? 1 : -1; return new THREE.Vector2(x + n[0] * 1.9 * s, -(z + n[1] * 1.9 * s)); }));
    this.mirror = this.low ? null : new THREE.WebGLRenderTarget(1024, 640, { type: THREE.HalfFloatType }); this.eye = new THREE.PerspectiveCamera(); this.wet = { ...this.sky, tMirror: { value: this.mirror?.texture || null }, uMirrorVP: { value: new THREE.Matrix4() }, uLight: { value: new THREE.Color(1, 1, 1) } };
    const m = new THREE.ShaderMaterial({ uniforms: this.wet, defines: this.low ? {} : { MIRROR: 1 }, vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }', fragmentShader: `${SKY} varying vec3 vW; uniform vec3 uLight; uniform sampler2D tMirror; uniform mat4 uMirrorVP;
      vec2 wave_(vec2 q){ float e = .05; vec2 s = vec2(0.); vec2 a = q * .8 + uTime * vec2(.30, .22), b = q * 2.3 - uTime * vec2(.42, -.36), c = q * 6. + uTime * vec2(.7, .5); s += (vec2(n_(a + vec2(e, 0.)), n_(a + vec2(0., e))) - n_(a)) / e * .035; s += (vec2(n_(b + vec2(e, 0.)), n_(b + vec2(0., e))) - n_(b)) / e * .024; s += (vec2(n_(c + vec2(e, 0.)), n_(c + vec2(0., e))) - n_(c)) / e * .012; return s; }
      void main(){ vec3 V = cameraPosition - vW; float d = length(V); V /= d; vec2 s = wave_(vW.xz) * (.35 + .65 / (1. + d * .012)); vec3 N = normalize(vec3(-s.x, 1., -s.y)); float f = .03 + .97 * pow(1. - clamp(dot(N, V), 0., 1.), 5.); vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 r = sky_(normalize(R), 0.);
        #ifdef MIRROR
        vec4 p = uMirrorVP * vec4(vW, 1.); r = min(texture2D(tMirror, clamp(p.xy / p.w * .5 + .5 + s * vec2(.55, .85), .002, .998)).rgb, vec3(6.));
        #endif
        vec3 body = mix(vec3(.018, .062, .055), vec3(.03, .085, .06), n_(vW.xz * .06)) * uLight; float spark = pow(max(dot(normalize(R), uSun), 0.), 420.) * 9. * (uDay + uGlow * .7); gl_FragColor = vec4(mix(body, r, clamp(f + .06, 0., 1.)) + vec3(1., .9, .7) * spark, 1.); float k = 1. - exp(-pow(d * .00042, 2.)); gl_FragColor.rgb = mix(gl_FragColor.rgb, sky_(normalize(vec3(-V.x, .02, -V.z)), 0.), k); }` });
    const o = (this.lake = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), m)); o.position.y = lake.y; o.frustumCulled = false; this.scene.add(o);
  }

  /** The street lamps coming on. */
  sparks(lamps) { const pos = lamps.flatMap((l) => [l.x, this.height(l.x, l.z) + 4.2, l.z]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.lit = { uOn: { value: 0 }, uScale: { value: 800 } }; const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.lit, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uScale; varying float vK; void main(){ vec4 v = viewMatrix * vec4(position, 1.); float s = uScale * 2.4 / -v.z; gl_PointSize = clamp(s, 3., 60.); vK = min(1., s * s / 9.); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float uOn; varying float vK; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vec3(1., .62, .28) * uOn * vK * (pow(1. - d, 3.) * .9 + 1.6 * smoothstep(.25, .05, d)), 1.); }' })); o.frustumCulled = false; this.scene.add(o); }

  /** Begin. */
  begin() { this.on = true; this.t = 0; this.white = 1; }

  /** `height`: of the picture, in pixels. */
  update(dt, aspect, height) {
    const t = (this.t += dt), c = this.camera, q = flight(t, this.course, this.calm), { day, glow, night } = light(t), u = this.sky, F = this.fire.flash; this.white = this.t < TIMES.white ? 1 - smooth(0.25, TIMES.white, t) : 0; this.night = night; this.day = day;
    c.fov = aspect < 1 ? 84 : 66; c.aspect = aspect; c.position.set(q.x, q.y, q.z); c.rotation.set(q.pitch, q.yaw, this.calm ? 0 : 0.012 * Math.sin(t * 0.31), 'YXZ'); c.updateProjectionMatrix(); c.updateMatrixWorld(); const scale = height / (2 * Math.tan((c.fov * Math.PI) / 360)); this.dome.position.set(q.x, 0, q.z);
    for (const s of this.show.update(t, c.position)) { if (!this.fire.send(s)) continue; const dx = s.x - q.x, dz = s.z - q.z, d = Math.hypot(dx, dz, s.y - q.y), pan = (dx * Math.cos(q.yaw) - dz * Math.sin(q.yaw)) / (Math.hypot(dx, dz) || 1); this.onShell?.(s, Math.max(0.1, s.at - t), d, pan); this.pending.push({ s, d, pan }); }
    this.pending = this.pending.filter((p) => { if (t < p.s.at) return true; this.onBurst?.(p.s, p.d, p.pan); return false; });
    this.fire.update(t, scale); const k = this.calm ? 0.35 : 1, soft = Math.min(1, dt * (this.calm ? 1.5 : 4)); (this.lamp ??= new THREE.Color(0, 0, 0)).lerp(F.multiplyScalar(0.8 / Math.max(0.8, F.r, F.g, F.b)), soft); // however many go off together, the town is only lit so much
    u.uTime.value = t; u.uDay.value = day; u.uGlow.value = glow; u.uNight.value = night; u.uFlash.value.copy(this.lamp).multiplyScalar(k); u.uSun.value.copy(SUN).lerp(LOW, smooth(TIMES.dusk - 12, TIMES.dark - 3, t)).normalize(); this.sway.value = t;
    this.sun.color.setRGB(1, mix(0.92, 0.5, glow), mix(0.78, 0.22, glow)); this.sun.intensity = 3.4 * day * (1 - 0.3 * glow) + 0.85 * glow; this.fill.color.setRGB(mix(0.62, 1, glow * 0.5), mix(0.78, 0.6, glow * 0.6), mix(1, 0.7, glow * 0.5)); this.fill.intensity = 1.5 * day + 0.4 * glow + 0.34 * night;
    this.burst.forEach((l, i) => { l.position.copy(this.fire.where); l.position.y += i * 20; l.color.copy(this.lamp); l.intensity = i ? 0 : 130 * k * night; }); this.fill.groundColor.setRGB(0.3, 0.36, 0.2);
    this.windows.emissiveIntensity = 0.75 * smooth(TIMES.dusk + 3, TIMES.dark - 1, t); this.land.emissiveIntensity = 0.34 * night; this.lit.uOn.value = smooth(TIMES.dusk + 4, TIMES.dark - 2, t); this.lit.uScale.value = scale;
    this.scene.fog.color.setRGB(0.42 * day + 0.42 * glow + 0.015 * night, 0.57 * day + 0.2 * glow + 0.022 * night, 0.74 * day + 0.16 * glow + 0.05 * night); this.wet.uLight.value.setRGB(day + 0.5 * glow + 0.05, day + 0.3 * glow + 0.05, day + 0.3 * glow + 0.08); this.flyers.update(t, dt, c, scale, { day, glow, night, sun: this.sun });
  }

  /** The lake's reflection, before the picture itself. */
  reflect(renderer) {
    if (!this.mirror || ((this.odd = !this.odd) && this.t > 1)) return; const l = this.terrain.lake, e = this.eye, c = this.camera, dir = c.getWorldDirection(V()), up = V(0, 1, 0).applyQuaternion(c.quaternion); e.position.copy(c.position); e.position.y = 2 * l.y - c.position.y; dir.y *= -1; up.y *= -1; e.up.copy(up); e.lookAt(e.position.clone().add(dir)); e.projectionMatrix.copy(c.projectionMatrix); e.updateMatrixWorld(true);
    const plane = new THREE.Plane(V(0, 1, 0), -(l.y - 0.05)).applyMatrix4(e.matrixWorldInverse), p = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), P = e.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(p.x) + P[8]) / P[0], (Math.sign(p.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); this.wet.uMirrorVP.value.multiplyMatrices(e.projectionMatrix, e.matrixWorldInverse); p.multiplyScalar(2 / p.dot(q)); P[2] = p.x; P[6] = p.y; P[10] = p.z + 1; P[14] = p.w; e.projectionMatrixInverse.copy(e.projectionMatrix).invert();
    this.lake.visible = this.flyers.group.visible = false; renderer.setRenderTarget(this.mirror); renderer.clear(); renderer.render(this.scene, e); renderer.setRenderTarget(null); this.lake.visible = this.flyers.group.visible = true;
  }

  dispose() { this.on = false; this.scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } o.shadow?.dispose(); }); this.fire.dispose(); this.mirror?.dispose(); }
}
