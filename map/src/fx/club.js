import * as THREE from 'three';
import { ROOM_LAYER, lit } from './pub.js';
import { rng } from '../world/rng.js';

/**
 * What makes the club in Chamber 22 move: the screens behind the stage, the mirrors behind the bars, glittering mesh,
 * paint and graffiti on the walls, the lamps that swing with the beat, and the ball. The room is in build/club.js.
 * With "Steady lights" on, the lamps drift slowly and nothing pulses.
 */
const HASH = 'float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }';
const COLOURS = [[0.62, 0.12, 1], [1, 0.12, 0.75], [0.45, 0.1, 1], [0.85, 0.4, 1], [0.24, 0.16, 1], [1, 0.62, 0.2]];

function canvas(w, h, draw) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/** Big, dripping, under-water shapes in purple, blue, yellow and red. Two walls, one above the other in the same picture. */
const mural = (g, w, h) => {
  const r = rng(22), H = h / 2, tones = ['#3b1a8f', '#6a1fb5', '#1d39c4', '#0f7fd6', '#f2c21b', '#d42a2f', '#e0338f', '#17b7b0'];
  for (const y0 of [0, H]) {
    g.save(); g.beginPath(); g.rect(0, y0, w, H); g.clip(); const sky = g.createLinearGradient(0, y0, w, y0 + H); sky.addColorStop(0, '#12083a'); sky.addColorStop(0.5, '#1c1577'); sky.addColorStop(1, '#360b57'); g.fillStyle = sky; g.fillRect(0, y0, w, H);
    for (let i = 0; i < 46; i++) { const c = r.pick(tones), x = r() * w, y = y0 + r() * H, R = 30 + r() ** 2 * 170; g.globalAlpha = 0.55 + 0.4 * r(); g.fillStyle = c; g.beginPath(); const n = 9, a0 = r() * 6; for (let k = 0; k <= n; k++) { const a = a0 + (k / n) * 6.283, q = R * (0.6 + 0.4 * Math.sin(a * 3 + i) + 0.16 * Math.sin(a * 5)), px = x + Math.cos(a) * q * 1.5, py = y + Math.sin(a) * q; k ? g.quadraticCurveTo(x + Math.cos(a - 0.35) * q * 1.9, y + Math.sin(a - 0.35) * q * 1.25, px, py) : g.moveTo(px, py); } g.fill(); for (let d = 0; d < 7; d++) { const dx = x + (r() - 0.5) * R * 2, l = 30 + r() * 190, t = 2 + r() * 5; g.fillRect(dx, y, t, l); g.beginPath(); g.arc(dx + t / 2, y + l, t * 0.9, 0, 6.3); g.fill(); } }
    for (let i = 0; i < 26; i++) { const x = r() * w, y = y0 + r() * H, s = 26 + r() * 60, f = r.chance(0.5) ? 1 : -1; g.globalAlpha = 0.92; g.fillStyle = r.pick(tones); g.beginPath(); g.moveTo(x - f * s, y); g.quadraticCurveTo(x, y - s * 0.7, x + f * s, y - s * 0.05); g.lineTo(x + f * s * 1.6, y - s * 0.5); g.lineTo(x + f * s * 1.45, y + s * 0.45); g.lineTo(x + f * s, y + s * 0.05); g.quadraticCurveTo(x, y + s * 0.6, x - f * s, y); g.fill(); g.strokeStyle = '#f7e9ff'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#fff7c9'; g.beginPath(); g.arc(x - f * s * 0.6, y - s * 0.08, s * 0.12, 0, 6.3); g.fill(); g.fillStyle = '#100620'; g.beginPath(); g.arc(x - f * s * 0.62, y - s * 0.08, s * 0.06, 0, 6.3); g.fill(); }
    g.globalAlpha = 0.8; for (let i = 0; i < 22; i++) { g.strokeStyle = r.pick(tones); g.lineWidth = 5 + r() * 12; g.lineCap = 'round'; g.beginPath(); let x = r() * w, y = y0 + H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { const nx = x + (r() - 0.5) * 90, ny = y - H * 0.13; g.quadraticCurveTo(x + (r() - 0.5) * 120, (y + ny) / 2, nx, ny); x = nx; y = ny; } g.stroke(); }
    g.globalAlpha = 0.5; g.strokeStyle = '#d9ecff'; g.lineWidth = 2; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(r() * w, y0 + r() * H, 3 + r() * 14, 0, 6.3); g.stroke(); } g.restore();
  }
};
/** Our own scribbles, layer over layer. No one's real tag. */
const graffiti = (g, w, h) => {
  const r = rng(1990), hues = ['#e8348c', '#8b3cf0', '#2f6bff', '#ffd21f', '#22c98b', '#ff5a2a', '#f4f1ff', '#19c8e8'], words = ['DANCE', 'NEWENT', 'ALL NIGHT', 'BROAD ST', 'FUNK', '22', 'PURPLE', 'GROOVE', 'ONIONS 4 EVER', 'LET GO', 'BEAST WOZ ERE', 'SPARKLE', 'TURN IT UP', 'MOTHMAN', 'MAY HILL', 'ENCORE', 'BASS', 'STAY LATE', 'DAFFODILS', 'GLITTER'];
  g.fillStyle = '#17151c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, R = 40 + r() * 170, k = g.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, r.pick(hues) + '66'); k.addColorStop(1, '#00000000'); g.fillStyle = k; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  for (let i = 0; i < 64; i++) { const big = i % 3 === 0, s = big ? 78 + r() * 88 : 24 + r() * 34, t = words[i % words.length], c = r.pick(hues); g.save(); g.translate(r() * w, r() * h); g.rotate((r() - 0.5) * 0.5); g.transform(1, 0, -0.2 + r() * 0.4, 1, 0, 0); g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `${big ? '900' : 'italic 700'} ${s}px ${big ? 'Impact, "Arial Black", sans-serif' : '"Comic Sans MS", "Segoe Script", cursive'}`; if (big) { g.strokeStyle = '#0c0a12'; g.lineWidth = s * 0.26; g.strokeText(t, s * 0.05, s * 0.05); g.strokeStyle = r.pick(hues); g.lineWidth = s * 0.13; g.strokeText(t, 0, 0); } g.fillStyle = c; g.fillText(t, 0, 0); if (big) { g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.fillRect(-s, -s * 0.62, s * 0.5, s * 0.05); g.globalAlpha = 1; } for (let d = 0; d < 4; d++) { g.fillStyle = c; g.fillRect((r() - 0.5) * s * t.length * 0.45, 0, 2.5, 20 + r() * 70); } g.restore(); }
};

/** The club's own surfaces, added to those of the pubs. */
export function clubMaterials(out, mats) {
  const time = out.time, beat = (out.beat = { value: 0 }), hit = (out.hit = { value: 0 }), std = (o) => lit(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, ...o }));
  out.maple = std({ map: mats.wood.map, normalMap: mats.wood.normalMap, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.24 });
  const paint = canvas(2048, 1024, mural), scrawl = canvas(1024, 1024, graffiti); out.mural = std({ map: paint, roughness: 0.75, emissive: 0xffffff, emissiveMap: paint, emissiveIntensity: 0.09 }); out.graffiti = std({ map: scrawl, roughness: 0.7, emissive: 0xffffff, emissiveMap: scrawl, emissiveIntensity: 0.05 });
  const shader = (fragmentShader, more = {}) => new THREE.ShaderMaterial({ uniforms: { uTime: time, uBeat: beat, uHit: hit }, vertexColors: true, vertexShader: 'varying vec2 vUv; varying vec3 vC, vP, vN; void main(){ vUv = uv; vC = color; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec2 vUv; varying vec3 vC, vP, vN; uniform float uTime, uBeat, uHit; ${HASH} ${fragmentShader}`, ...more });
  // twenty-four televisions: for eight beats one picture across all of them, then each its own, a little out of step
  out.video = shader(`
    vec3 ink(float k){ return .5 + .5 * cos(6.2832 * (k + vec3(.02, .42, .72))); }
    vec3 scene(vec2 p, float n, float t){ float r = length(p), a = atan(p.y, p.x);
      if (n < 1.) { float f = .55 + .3 * cos(a * 6. + t * .5) * cos(a * 3. - t * .3); float e = smoothstep(.05, .0, abs(r - f)) + smoothstep(f, f * .2, r) * .55; return mix(vec3(.12, .0, .25), mix(vec3(1., .2, .75), vec3(1., .8, .3), smoothstep(.5, .0, r)), e); }
      if (n < 2.) { float s = 0.; for (float i = 0.; i < 3.; i++) { vec2 q = p * vec2(5. + i * 3., 1.6) + vec2(i * 3.7, t * (.55 + .2 * i)); float c = h1(vec2(floor(q.x), i)); q.y += c * 7.; s += smoothstep(.12, .02, abs(fract(q.x) - .5)) * smoothstep(.0, .5, fract(q.y)) * step(fract(q.y), .55) * (.9 - .2 * i); } return vec3(.10, .02, .22) + s * vec3(.72, .32, 1.) + .25 * exp(-r * 2.5) * vec3(.9, .3, 1.); }
      if (n < 3.) { float w = sin(r * 16. - t * 4.); return mix(vec3(.05, .05, .35), vec3(.95, .15, .55), smoothstep(-.2, .5, w)) * exp(-r * .5) + vec3(1., .75, .2) * smoothstep(.16, .12, r); }
      float c = sin(p.x * 3. + t) + sin(p.y * 4. - t * 1.3) + sin((p.x + p.y) * 3. + t * .7); return pow(ink(c * .16 + t * .03), vec3(1.6)) * vec3(1., .5, 1.1); }
    void main(){ vec2 g = vec2(6., 4.), cell = floor(vC.xy * g), l = fract(vUv * g); float own = step(16., mod(uBeat, 24.)), seed = h1(cell + 3.), t = uBeat * .5;
      bool one = vC.b < .45 && vC.r == .5 && vC.g == .5; vec2 wide = (vUv - .5) * vec2(2.7, 1.45), small = (l - .5) * vec2(1.9, 1.45); if (one) { small = (vUv - .5) * vec2(2.4, 2.1); own = 1.; l = vUv; }
      float n = mod(floor(uBeat / 24.) + own * floor(seed * 4. + floor(uBeat / 4.)), 4.); vec3 c = scene(mix(wide, small, own), n, t + own * seed * 5.);
      vec2 q = l * 2. - 1.; float edge = smoothstep(1., .86, abs(q.x)) * smoothstep(1., .84, abs(q.y)), line = .8 + .2 * sin(l.y * 420.); c *= edge * line * (.92 + .08 * sin(uTime * 3. + l.y * 9.)) * (.86 + .22 * uHit);
      gl_FragColor = vec4(c * 1.55 + vec3(.012, .01, .02), 1.); }`);
  // no true reflections: the bottles, dark room and coloured lamps a mirror here would show, sliding as you move
  out.mirror = shader(`
    void main(){ vec3 V = normalize(vP - cameraPosition), r = reflect(V, normalize(vN)); float up = r.y * 2.2 + (vP.y - floor(vP.y / 100.) * 100.) * .02, along = dot(vP.xz + r.xz * 7., vec2(1., .37)); vec3 c = mix(vec3(.010, .004, .018), vec3(.028, .008, .042), smoothstep(-.6, .5, r.y));
      for (float i = 0.; i < 3.; i++) { float w = 1.3 + i * .9, k = floor(along / w + i * 7.3), f = fract(along / w + i * 7.3) - .5; float y = .55 + .7 * h1(vec2(k, i)) + .1 * i; float d = length(vec2(f * w, (r.y * 6. + .5 - y) * 1.1)); vec3 t = .5 + .5 * cos(6.2832 * (h1(vec2(k, i + 5.)) * .5 + vec3(.0, .45, .68))); c += t * (.030 / (d * d * 16. + .045)) * smoothstep(1.3, .2, d) * (.75 + .25 * uHit) * .55; }
      c += vec3(.3, .32, .4) * .10 * smoothstep(.02, .0, abs(fract(vP.x * .8 + vP.z * .8) - .5) - .004); gl_FragColor = vec4(c, 1.); }`);
  // mesh and sequins: thousands of tiny points that each catch the light from one direction only
  out.glitter = shader(`
    void main(){ vec2 q = vUv * vec2(26., 26.); vec2 id = floor(q), f = fract(q) - .5; float s = h1(id), t = h1(id + 17.3); vec3 V = normalize(cameraPosition - vP); float turn = sin(s * 40. + dot(V, vec3(17., 23., 19.)) * (1.5 + t) + uTime * (.5 + t)); float spark = pow(max(turn, 0.), 18.) * smoothstep(.42, .1, length(f)); float web = .035 + .05 * smoothstep(.38, .5, max(abs(f.x), abs(f.y)));
      vec3 c = mix(vec3(.75, .5, 1.), vec3(1., .85, .6), t) * vC; gl_FragColor = vec4(c * (web + spark * (1.5 + .8 * uHit)), 1.); }`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // purple rain: streaks of light falling, brightest on the beat, that never hide what is behind them
  out.rain = shader(`
    void main(){ float s = 0.; for (float i = 0.; i < 2.; i++) { vec2 q = vUv * vec2(46. + 30. * i, 2.2 + i); float k = h1(vec2(floor(q.x), vC.r * 9. + i)); q.y += uTime * (1.5 + k * 1.3) + k * 13.; float c = h1(vec2(floor(q.x), floor(q.y) + 3.)), y = fract(q.y), x = abs(fract(q.x) - .5); s += step(.45, c) * smoothstep(.09, .0, x) * smoothstep(.0, .02, y) * smoothstep(.34 + c * .2, .02, y) * (1. - .3 * i); }
      float edge = smoothstep(0., .05, vUv.x) * smoothstep(1., .95, vUv.x) * smoothstep(1., .9, vUv.y) * (.55 + .45 * smoothstep(0., .3, vUv.y)); gl_FragColor = vec4(vec3(.5, .13, 1.) * s * edge * vC.g * (.62 + .3 * uHit), 1.); }`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  return out;
}

/** Where a straight line from `o` along `d` first meets the club's floor, walls or galleries: { t, n } with n the way that surface faces. */
export function lands(o, d, { w, d: deep }, { balcony: G, over }) {
  let best = null; const hit = (t, n, ok) => { if (t > 0.05 && (!best || t < best.t) && ok(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t)) best = { t, n }; }, plane = (axis, at, n, ok) => { if (Math.abs(d[axis]) > 1e-6 && d[axis] * n[axis] < 0) hit((at - o[axis]) / d[axis], n, ok); };
  const up = (x, z) => Math.abs(x) > over.x || z > over.z;
  plane(1, 0, [0, 1, 0], () => true); plane(1, G, [0, 1, 0], (x, _, z) => up(x, z)); for (const e of [-1, 1]) { plane(0, e * w, [-e, 0, 0], () => true); plane(0, e * over.x, [-e, 0, 0], (_, y, z) => y > G - 0.6 && y < G + 0.05 && z < over.z); }
  plane(2, over.z, [0, 0, -1], (x, y) => y > G - 0.6 && y < G + 0.05 && Math.abs(x) < over.x); plane(2, 0, [0, 0, -1], () => true); plane(2, -deep + 1.2, [0, 0, 1], () => true); return best;
}

/** The moving lamps with their beams, the ball and its spots. */
export class ClubShow {
  /** `room` as made by build/pubs.js; `at`: where its own zero is in the town; `plan`: CLUB from build/club.js. */
  constructor(room, at, plan, mats, { spots = 150 } = {}) {
    this.room = room; this.mats = mats; this.plan = plan; this.show = room.show; this.beat = 0; this.turn = 0; this.lamps = this.show.heads.map((h) => ({ ...h, l: room.lamps[h.lamp], power: room.lamps[h.lamp].power }));
    const group = (this.group = new THREE.Group()); group.position.set(at.x, at.y, at.z); const beam = new THREE.CylinderGeometry(0.06, 1, 1, 28, 1, true).translate(0, -0.5, 0); // points down, one long
    this.beams = new THREE.InstancedMesh(beam, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying float vK; varying vec3 vC, vN, vV; void main(){ vK = -position.y; vC = instanceColor; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); vV = -p.xyz; vN = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vK; varying vec3 vC, vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vC * pow(f, 1.6) * (1. - vK) * (1. - vK) * .30, 1.); }' }), this.lamps.length);
    this.beams.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.lamps.length * 3), 3); this.beams.renderOrder = 4; this.beams.frustumCulled = false; group.add(this.beams);
    const ball = (this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 34, 22), new THREE.ShaderMaterial({ uniforms: { uTurn: { value: 0 } }, vertexShader: 'varying vec3 vL, vP; void main(){ vL = normalize(position); vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec3 vL, vP; uniform float uTurn; ${HASH} void main(){ float lat = asin(vL.y) / 3.1416 * 22., band = floor(lat), wide = max(4., floor(44. * cos((band + .5) / 22. * 3.1416))), lon = (atan(vL.z, vL.x) / 6.2832 + .5) * wide, id = floor(lon); vec2 f = vec2(fract(lon), fract(lat)); float a = (id + .5) / wide * 6.2832 - 3.1416 - uTurn, e = (band + .5) / 22. * 3.1416; vec3 n = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a)), V = normalize(vP - cameraPosition), r = reflect(V, n); float s = h1(floor(r.xz * 5. + r.y * 3.)); vec3 c = mix(vec3(.05, .04, .08), vec3(.5, .4, .65), smoothstep(-.4, .9, r.y)) + pow(s, 9.) * 3.2 * mix(vec3(1., .5, .9), vec3(.8, .9, 1.), h1(vec2(id, band))); c *= smoothstep(.0, .07, f.x) * smoothstep(1., .93, f.x) * smoothstep(0., .07, f.y) * smoothstep(1., .93, f.y); gl_FragColor = vec4(c, 1.); }` }))); ball.position.set(...this.show.ball); group.add(ball);
    const r = rng(7); this.rays = Array.from({ length: spots }, (_, i) => { const y = 0.35 - 1.3 * ((i + 0.5) / spots); return { y, k: Math.sqrt(Math.max(0, 1 - y * y)), a: i * 2.39996 + r() * 0.2, s: 0.7 + r() * 0.6 }; });
    this.spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uGain: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform float uGain; void main(){ vec2 q = abs(vUv - .5) * 2.; float k = smoothstep(1., .55, max(q.x, q.y)); gl_FragColor = vec4(vec3(.62, .55, .75) * k * uGain, 1.); }' }), spots); this.spots.frustumCulled = false; this.spots.renderOrder = 3; group.add(this.spots); group.traverse((o) => { o.layers.set(ROOM_LAYER); o.castShadow = o.receiveShadow = false; }); room.group.add(group);
  }

  /** `beat`: beats gone by, or null when there is no music to follow. `calm`: nothing pulses. */
  update(dt, beat, calm) {
    this.beat = beat ?? this.beat + dt * 1.9; const b = this.beat, bar = Math.floor(b / 4), k = b - Math.floor(b), punch = calm ? 0.5 : Math.exp(-k * 2.6); this.turn += dt * 0.22; this.mats.beat.value = calm ? b * 0.35 : b; this.mats.hit.value += (punch - this.mats.hit.value) * Math.min(1, dt * 18);
    const slow = calm ? 0.4 : 1; this.lamps.forEach((h, i) => {
      const { l } = h, phase = b * 0.19 * slow + i * 0.785, wide = 2.6 + 1.2 * Math.sin(b * 0.05 + i), tx = h.aim[0] + Math.sin(phase) * wide, tz = h.aim[1] + Math.cos(phase * 0.83) * wide * 0.8, c = COLOURS[(bar + (i % 4)) % COLOURS.length], was = (h.colour ??= [...c]), ease = Math.min(1, dt * 5); for (let n = 0; n < 3; n++) was[n] += (c[n] - was[n]) * ease;
      D.set(tx - h.at[0], -h.at[1], tz - h.at[2]); const far = D.length(); D.divideScalar(far); l.dir = D.toArray(); l.colour = was; const g = calm ? 0.75 : 0.5 + 0.5 * ((Math.floor(b) + i) % 2 ? 1 - punch * 0.6 : 0.4 + 0.6 * punch); l.power = h.power * g;
      Q.setFromUnitVectors(DOWN, D); M.compose(P.set(...h.at), Q, S.set(far * 0.21, far, far * 0.21)); this.beams.setMatrixAt(i, M); this.beams.instanceColor.setXYZ(i, was[0] * g, was[1] * g, was[2] * g);
    }); this.beams.instanceMatrix.needsUpdate = this.beams.instanceColor.needsUpdate = true;
    this.ball.material.uniforms.uTurn.value = -this.turn; this.spots.material.uniforms.uGain.value = calm ? 0.16 : 0.15 + 0.07 * punch; const o = this.show.ball; let n = 0;
    for (const q of this.rays) { const a = q.a + this.turn, d = [Math.cos(a) * q.k, q.y, Math.sin(a) * q.k], hit = lands(o, d, this.show, this.plan); if (!hit) continue; F.set(...hit.n); Q.setFromUnitVectors(FRONT, F); const size = (0.1 + hit.t * 0.016) * q.s; M.compose(P.set(o[0] + d[0] * hit.t, o[1] + d[1] * hit.t, o[2] + d[2] * hit.t).addScaledVector(F, 0.02), Q, S.set(size, size, 1)); this.spots.setMatrixAt(n++, M); }
    this.spots.count = n; this.spots.instanceMatrix.needsUpdate = true;
  }
}
const D = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3(), F = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), DOWN = new THREE.Vector3(0, -1, 0), FRONT = new THREE.Vector3(0, 0, 1);
