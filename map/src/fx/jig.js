import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { either } from '../world/saved.js';
import { BEAT } from './jig-tune.js';

const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, hash = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const LAKE = -0.42; // metres: how far the water is under the boards

/** The lake at night, or on a fine day once Newent is saved: what is seen along a direction. The water asks it the same question for what it reflects. */
const SKY = /* glsl */`
uniform float uT; uniform vec3 uLow, uHigh, uWood, uMist, uMoonCol; uniform vec3 uMoon; uniform float uStars;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .5 + vn(p * 2.03 + 7.) * .25 + vn(p * 4.1 + 3.) * .125 + vn(p * 8.3) * .0625; }
float wood(float a, float y, float k, float tall){ float crown = tall * (.55 + .75 * fbm(vec2(a * k, k))) + .022 * vn(vec2(a * k * 9., y * 60.)) + .010 * vn(vec2(a * k * 31., y * 150.)); return smoothstep(.004, -.004, y - crown); }
vec3 sky(vec3 d){
  float a = atan(d.x, -d.z), y = d.y, m = max(dot(d, uMoon), 0.);
  vec3 c = mix(uLow, uHigh, pow(clamp(y * 1.6, 0., 1.), .55));
  float cloud = smoothstep(.42, .75, fbm(vec2(a * 2.2 + uT * .006, y * 7.)));
  c += uMoonCol * (smoothstep(.99935, .9996, m) * (.75 + .25 * vn(d.xy * 90.)) * 1.5 + pow(m, 900.) * .22 + pow(m, 40.) * .06 * (1. + cloud));
  c = mix(c, uLow * 1.5 + uMoonCol * .22 * pow(m, 12.), cloud * .45);
  vec2 s = vec2(a * 70., y * 70.); float st = h1(floor(s)); c += uStars * step(.975, st) * smoothstep(.34, .05, length(fract(s) - .5)) * (.5 + .5 * sin(uT * 2. + st * 400.)) * smoothstep(.1, .3, y) * (1. - cloud);
  float back = wood(a + 2., y, 3.1, .105), front = wood(a, y, 5.3, .066);
  c = mix(c, mix(uWood, uMist, .62), back); c = mix(c, mix(uMist, c, smoothstep(.0, .075, y + .02 * fbm(vec2(a * 6. - uT * .03, 2.)))), .6); c = mix(c, mix(uWood, uMist, .18), front);
  return mix(c, uMist, .75 * smoothstep(.040, .0, y - .016 * fbm(vec2(a * 9. + uT * .04, 5.))));
}`;

/**
 * The Beast's dance, for when he is asked how he is: himself, full length, at the end of a jetty on his own lake, with the wood
 * across the water, and an arm of the thing in the lake that comes up to see, and joins in. The dance is the movement `jig` in
 * models/beast (beast/src/jig.py makes it) and the tune is in jig-tune.js. `beast-jig` is the name of the film of it, if there is one.
 */
export class Jig {
  constructor() { this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 90); }

  /** `him`: the Beast of the town (fx/beast.js), already here. `portrait`: his close-up, whose lights are borrowed. `deep`: a promise of the tentacle's model. */
  async load(him, portrait, renderer, deep) {
    const s = (this.scene = new THREE.Scene()), day = either(0, 1); s.environment = portrait.scene.environment; s.environmentIntensity = either(0.24, 0.55);
    this.u = { uT: { value: 0 }, uMoon: { value: new THREE.Vector3(-0.30, 0.135, -1).normalize() }, uStars: { value: day ? 0 : 0.5 }, uLow: { value: either(new THREE.Color(0.020, 0.034, 0.052), new THREE.Color(0.52, 0.66, 0.74)) }, uHigh: { value: either(new THREE.Color(0.0028, 0.0058, 0.013), new THREE.Color(0.12, 0.28, 0.52)) }, uWood: { value: either(new THREE.Color(0.0012, 0.0024, 0.0026), new THREE.Color(0.045, 0.085, 0.03)) }, uMist: { value: either(new THREE.Color(0.018, 0.031, 0.044), new THREE.Color(0.38, 0.48, 0.5)) }, uMoonCol: { value: either(new THREE.Color(0.34, 0.42, 0.52), new THREE.Color(1, 0.86, 0.6)) }, uFlesh: { value: either(new THREE.Color(0.085, 0.036, 0.034), new THREE.Color(0.30, 0.12, 0.10)) }, uArm: { value: new THREE.Vector4(0, 0, 0, 0) }, uArm2: { value: new THREE.Vector4(0, 0, 0, 0) } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vD; ${SKY} void main(){ vec3 d = normalize(vD); d.y = abs(d.y); gl_FragColor = vec4(sky(d), 1.); }` })); dome.frustumCulled = false; dome.renderOrder = -1; s.add(dome); this.dome = dome;
    const water = new THREE.Mesh(new THREE.CircleGeometry(69, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec3 vP; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec3 vP; uniform vec4 uArm, uArm2; uniform vec3 uFlesh; ${SKY}
      vec2 lap(vec2 p){ float e = .05; float a = fbm(p), b = fbm(p + vec2(e, 0.)), c = fbm(p + vec2(0., e)); return vec2(a - b, a - c) / e; }
      vec2 rings(vec4 r){ vec2 q = vP.xz - r.xy; float d = length(q); return q / max(d, .01) * sin(d * 7. - uT * 8.) * r.z * exp(-d * .55) * smoothstep(.1, .5, d); }
      float stand(vec4 r, vec2 w){ vec2 to = normalize(cameraPosition.xz - r.xy), q = vP.xz - r.xy; float along = dot(q, to), off = abs(dot(q, vec2(-to.y, to.x)) + w.x * 2.5); return clamp(r.w, 0., 1.) * smoothstep(.34 * (1. - along * .16) + .1, .05, off) * smoothstep(-.3, .1, along) * smoothstep(4.2, .4, along); } // the arm, standing on its head in the water
      void main(){ vec3 v = normalize(vP - cameraPosition); float far = length(vP - cameraPosition), calm = 1. / (1. + far * .055);
        vec2 n = (lap(vec2(vP.x * .8, vP.z * 1.7) + vec2(uT * .10, uT * .22)) * .085 + lap(vP.xz * 3.1 - uT * .3) * .035) * calm + (rings(uArm) + rings(uArm2)) * .16;
        vec3 N = normalize(vec3(n.x, 1., n.y)), r = reflect(v, N); r.y = abs(r.y) + .004; float f = .05 + .95 * pow(1. - max(dot(-v, N), 0.), 4.);
        vec2 w = n * 6.; vec3 c = mix(uWood * 1.6 + uLow * .12, sky(normalize(r)), clamp(f * 1.15 + .10, 0., 1.)); c = mix(c, uFlesh, .75 * (stand(uArm, w) + stand(uArm2, w) * .6)); c = mix(c, uMist, smoothstep(18., 66., far) * .8); gl_FragColor = vec4(c, 1.); }` })); water.position.y = LAKE; s.add(water);

    const plain = new Map(), own = (body, k = 1) => { body.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (!plain.has(o.material)) { const m = new THREE.MeshStandardMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(m, o.material); m.envMapIntensity *= k; plain.set(o.material, m); } o.material = plain.get(o.material); }); return body; }; // without the town's snow and mist
    const body = own(SkeletonUtils.clone(him.body)); s.add(body); this.mix = new THREE.AnimationMixer(body); this.act = this.mix.clipAction(him.clips.find((a) => a.name === 'jig')); this.act.setLoop(THREE.LoopOnce); this.act.clampWhenFinished = true; this.act.play(); this.length = this.act.getClip().duration;
    const spot = (x, y, z, c, i, shadow) => { const l = new THREE.SpotLight(c, i, 0, 0.6, 0.7); l.position.set(x, y, z); l.target.position.set(0, 1, 0); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.02; l.shadow.camera.near = 1; l.shadow.camera.far = 14; } s.add(l, l.target); };
    spot(-2.6, 5.2, 4.6, 0xffdcb0, 135, true); spot(3.6, 2.6, 3.8, 0xb9ccff, 36); spot(-2.6, 4.6, -4.4, 0xb4c8f4, 150); spot(3.2, 3.4, -3, 0xa8ff90, 34);
    this.jetty(s); this.reeds(s);
    this.lights = Array.from({ length: 30 }, (_, i) => { const h = (n) => hash(i * 12.99 + n * 78.23), near = i < 7, o = new THREE.Sprite(portrait.lights[i % 16].material.clone()), far = 3 + 20 * h(4) ** 1.5; o.scale.setScalar(near ? 0.13 : 0.16 + 0.22 * h(1)); o.userData = { near, a: h(2) * 6.28, y: near ? 0.5 + 1.7 * h(3) : LAKE + 0.25 + 2.6 * h(3), x: (h(2) - 0.5) * (5 + far), z: -far, s: h(5) * 6.28, c: portrait.lights[i % 16].userData.c, k: near ? 0.9 : 0.45 + 0.4 * h(6) }; s.add(o); return o; });
    const arm = await Promise.resolve(deep).catch(() => null); this.arms = []; if (arm) for (const [x, z, size, late, side] of [[2.2, -7.2, 0.56, 0, -1], [-4.2, -12.5, 0.5, 3.2, 1]]) { const o = own(SkeletonUtils.clone(arm)); o.visible = true; const bones = []; o.traverse((q) => { if (q.isMesh) { q.visible = true; q.material.envMapIntensity = 1.5; } if (q.isBone && /^arm_\d/.test(q.name)) bones.push(q); }); bones.sort((a, b) => a.name.localeCompare(b.name)); o.scale.setScalar(size); s.add(o); this.arms.push({ o, bones, rest: bones.map((b) => b.quaternion.clone()), x, z, size, late, side }); }
    { const l = new THREE.SpotLight(0xaec6ff, 420, 0, 0.5, 0.8); l.position.set(-5, 7, -1.5); l.target.position.set(1.6, 1.6, -7.5); s.add(l, l.target); const k = new THREE.SpotLight(0xffc890, 160, 0, 0.5, 0.9); k.position.set(5.5, 2.5, -1); k.target.position.set(1.8, 1.8, -7.5); s.add(k, k.target); }
    this.update(0, 1); await renderer.compileAsync(s, this.camera); this.ready = true;
  }

  /** Old boards, each a little different, on posts that go down into the lake. */
  jetty(s) {
    const c = Object.assign(document.createElement('canvas'), { width: 512, height: 128 }), g = c.getContext('2d'); g.fillStyle = '#54473a'; g.fillRect(0, 0, 512, 128); for (let k = 0; k < 420; k++) { const y = hash(k) * 128, x = hash(k + 900) * 512, w = 60 + 260 * hash(k + 50); g.fillStyle = hash(k + 7) < 0.6 ? `rgba(24,18,12,${0.10 + 0.2 * hash(k + 3)})` : `rgba(190,172,146,${0.05 + 0.1 * hash(k + 4)})`; g.fillRect(x, y, w, 0.6 + 1.6 * hash(k + 11)); g.fillRect(x - 512, y, w, 1); } for (let k = 0; k < 5; k++) { const x = hash(k + 70) * 512, y = 20 + hash(k + 80) * 88; for (let r = 9; r > 0; r -= 2) { g.strokeStyle = `rgba(20,13,8,${0.5 - r * 0.03})`; g.beginPath(); g.ellipse(x, y, r * 2, r, 0, 0, 7); g.stroke(); } }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = THREE.RepeatWrapping; const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.62, bumpMap: map, bumpScale: 0.25 }), n = 46, plank = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.055, 0.205), wood, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color();
    for (let i = 0; i < n; i++) { const z = -2.35 + i * 0.222; m.compose(new THREE.Vector3((hash(i) - 0.5) * 0.10, -0.0275 - 0.006 * hash(i + 30), z), q.setFromEuler(e.set((hash(i + 5) - 0.5) * 0.02, (hash(i + 9) - 0.5) * 0.018, (hash(i + 12) - 0.5) * 0.012)), new THREE.Vector3(3.7 + 0.16 * hash(i + 21), 1, 1)); plank.setMatrixAt(i, m); plank.setColorAt(i, tint.setScalar(0.34 + 0.3 * hash(i + 40))); }
    plank.receiveShadow = plank.castShadow = true; plank.frustumCulled = false; s.add(plank); const dark = new THREE.MeshStandardMaterial({ color: 0x3d342b, roughness: 0.85 }), post = new THREE.CylinderGeometry(0.095, 0.115, 2.4, 12);
    for (const x of [-1.78, 1.78]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 10.4), dark); beam.position.set(x * 0.9, -0.14, 2.7); s.add(beam); for (const z of [-2.3, 0.6, 3.6]) { const p = new THREE.Mesh(post, dark); p.position.set(x * 1.03, z < 0 ? -0.55 : -0.7, z); p.rotation.set(0.03 * x, 0, 0.02 * z); p.castShadow = true; s.add(p); } }
  }

  /** Reeds on both sides, moving with the air. */
  reeds(s) {
    const n = 190, p = [], t = [], a = []; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, x = side * (2.5 + 4.6 * hash(i + 3) ** 1.3), z = -1.2 - 4.8 * hash(i + 60) + 1.2 * hash(i + 90), h = 0.9 + 1.25 * hash(i + 200), w = 0.016 + 0.016 * hash(i + 300), lean = (hash(i + 400) - 0.5) * 0.5, N = 5; for (let k = 0; k < N; k++) { const y0 = k / N, y1 = (k + 1) / N, X = (y) => x + lean * y * y, W = (y) => w * (1 - y * 0.94); for (const [dx, y] of [[-1, y0], [1, y0], [1, y1], [-1, y0], [1, y1], [-1, y1]]) { p.push(X(y) + dx * W(y), LAKE - 0.1 + y * h, z); t.push(y); a.push(hash(i) * 6.28); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tall', new THREE.Float32BufferAttribute(t, 1)); g.setAttribute('ph', new THREE.Float32BufferAttribute(a, 1)); const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...this.u, uReed: { value: either(new THREE.Color(0.035, 0.045, 0.03), new THREE.Color(0.2, 0.3, 0.08)) } }, vertexShader: 'attribute float tall, ph; uniform float uT; varying float vY; void main(){ vec3 p = position; p.x += tall * tall * (.05 * sin(uT * 1.3 + ph) + .05 * sin(uT * .6 + p.x)); vY = tall; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'uniform vec3 uReed, uMist; varying float vY; void main(){ gl_FragColor = vec4(mix(uMist * .5, uReed * (.35 + vY), .35 + .65 * vY), 1.); }' })); o.frustumCulled = false; s.add(o);
  }

  /** The arm in the lake: it comes up to look, and by the running man it has the idea. It goes down with him in the break, shoots up when the drums come back, and turns when he does. */
  swing(a, t, aspect) {
    const b = t / BEAT - a.late, up = ease(1.5, 6, b) * (1 - 0.42 * ease(24.2, 27.5, t / BEAT) * (1 - ease(27.6, 28.3, t / BEAT)) + 0.12 * ease(27.6, 28.4, t / BEAT) * (1 - ease(35.8, 37.5, t / BEAT))), keen = 0.45 + 0.55 * ease(5, 9, b), narrow = clamp(aspect / 1.5), q = (this.q ??= new THREE.Quaternion()), e = (this.e ??= new THREE.Euler()), N = a.bones.length, beat = Math.sin(Math.PI * (t / BEAT - 0.35)), sweep = ease(30.9, 33.4, t / BEAT) * Math.PI * 2 * a.side;
    a.o.visible = up > 0.01; a.o.position.set(a.x * (0.42 + 0.58 * narrow), LAKE - 7.2 * a.size * (1 - up) + 0.10 * a.size * Math.cos(2 * Math.PI * (t / BEAT - 0.1)), a.z); a.o.rotation.y = a.side * 0.5 + sweep + 0.2 * beat;
    for (let i = 0; i < N; i++) { const k = i / (N - 1), wave = Math.sin(Math.PI * (t / BEAT) - i * 0.34 - 0.4), z = (0.020 + 0.115 * k ** 1.1) * wave * keen + 0.030 * beat * (1 - k) * keen, x = (0.012 + 0.05 * k) * Math.sin(Math.PI * 0.5 * (t / BEAT) - i * 0.27) + 0.17 * Math.max(0, k - 0.62) / 0.38 * (0.9 + 0.5 * Math.sin(Math.PI * t / BEAT - 2.2)); a.bones[i].quaternion.copy(a.rest[i]).multiply(q.setFromEuler(e.set(x, 0, z * a.side))); }
    return [a.o.position.x, a.z, up * (1 - up * 0.35), up];
  }

  /** `t`: seconds into the dance. */
  update(t, aspect) {
    this.act.time = Math.min(t, this.length - 1e-3); this.mix.update(0); this.u.uT.value = t; const c = this.camera, k = clamp(t / this.length), beats = t / BEAT, leap = ease(27.4, 28.6, beats) * (1 - ease(35.6, 38, beats)), low = ease(24.2, 27.5, beats) * (1 - ease(27.5, 28.4, beats)), far = (5.3 + 0.55 * leap - 0.55 * low) * Math.max(1, 0.78 / aspect), a = 0.30 * Math.sin(k * 5.2 - 0.6); c.aspect = aspect; c.position.set(Math.sin(a) * far, 1.5 + 0.22 * Math.sin(k * 3), Math.cos(a) * far); c.lookAt(0, 1.24 + 0.16 * leap - 0.08 * low, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (this.arms) this.arms.forEach((q, i) => this.u[i ? 'uArm2' : 'uArm'].value.set(...this.swing(q, t, aspect)));
    for (const o of this.lights) { const u = o.userData, beat = 0.75 + 0.25 * Math.cos((t * Math.PI * 2) / BEAT); if (u.near) { const w = u.a + t * 1.5; o.position.set(Math.cos(w) * 1.35, u.y + 0.2 * Math.sin(t * 2.4 + u.s), Math.sin(w) * 1.35); } else o.position.set(u.x + 0.3 * Math.sin(t * 0.7 + u.a), u.y + 0.22 * Math.sin(t + u.s), u.z); const v = u.k * (u.near ? beat : 0.7 + 0.3 * Math.sin(t * 1.4 + u.s)); o.material.color.setRGB(u.c[0] * v, u.c[1] * v, u.c[2] * v); }
  }
}
