import * as THREE from 'three';
import { packed } from '../build/props.js';
import { figure } from '../catacombs/figures.js';
import { FLAMES } from './pub.js';
import { TAKEN, Taken } from './taken.js';

/**
 * You have looked at yourself in the glass at the edge of the world for a whole minute, and somebody has come to stand behind you.
 * He rises out of the snow in the reflection, a shimmer first; then his hand is on your own shoulder, and the ground opens in flames.
 * The camera is your eyes, at (0, 1.62, 0) and looking along -z. The glass is at z = GLASS_AT, and what stands behind it is the
 * reflection. The ground, the lumps and the trees are borrowed from `Taken`, as is the hand and the way it is posed.
 */
export const BEHIND = { rise: 1.6, solid: 5.2, lean: 6.4, grab: 7.9, words: 8.5, open: 10.1, fall: 10.7, dark: 12.6, end: 13.6, free: 1.5 };
export const STARE = 60; // seconds without moving, looking or touching a key
const GLASS_AT = -0.62, EYE = 1.62, SIZE = 1.45, V = (...a) => new THREE.Vector3(...a), clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const NOISE = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); } float fbm(vec2 p){ return vn(p)*.5 + vn(p*2.1 + 7.)*.25 + vn(p*4.3 + 3.)*.125 + vn(p*9.1)*.0625; }';

export class Behind {
  constructor(renderer, base, { low = false, calm = false } = {}) { Object.assign(this, { renderer, base, low, calm, on: false, t: 0, times: BEHIND }); }

  /** Fetch him, asked for when you have stood at the glass for a while. */
  ready() {
    return (this.asked ??= (async () => {
      const pic = async (n, colour) => { const t = await new THREE.TextureLoader().loadAsync(`${this.base}tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
      const [him, you, hand, earth, bumps] = await Promise.all([figure('statue'), packed(`${this.base}models/taken/`, 'you.json'), packed(`${this.base}models/taken/`, 'forsaken-hand.json'), pic('forest_leaves_03_diff', true), pic('forest_leaves_03_nor_gl')]);
      this.build(him.scene, you.scene, hand.scene, earth, bumps); await this.renderer.compileAsync(this.scene, this.camera); this.made = true;
    })().catch((e) => { this.asked = null; throw e; }));
  }

  build(him, you, hand, earth, bumps) {
    const all = new THREE.Scene(), inner = new THREE.Group(); all.background = new THREE.Color(0x0b111c); all.fog = new THREE.FogExp2(0x0d1420, 0.16); this.camera = new THREE.PerspectiveCamera(58, 1, 0.04, 40);
    all.add(new THREE.HemisphereLight(0x8fa6d8, 0x1a1210, 0.9)); const moon = new THREE.DirectionalLight(0xbfd0ff, 3.4); moon.position.set(-2.6, 4.2, 1.4); moon.target.position.set(0, 1, -1.6); moon.castShadow = true; moon.shadow.mapSize.setScalar(this.low ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 12 }); moon.shadow.normalBias = 0.02; all.add(moon, moon.target);
    this.fire = new THREE.PointLight(0xff4a14, 0, 9, 1.4); this.fire.position.set(0, -0.3, GLASS_AT); this.under = new THREE.PointLight(0xff5a20, 0, 6, 1.8); this.under.position.set(0.5, 0.5, -1.35); all.add(this.fire, this.under);
    // the ground that opens under your feet, half of it on each side of the glass
    this.scene = inner; Taken.prototype.ground.call(this, earth, bumps); Taken.prototype.clods.call(this); Taken.prototype.snow.call(this); Taken.prototype.trees.call(this); inner.scale.setScalar(SIZE); inner.position.set(0, 0, GLASS_AT + 1.45 * SIZE); this.scene = all; all.add(inner);
    // you, as the glass has you
    this.you = { group: new THREE.Group() }; this.you.group.add(you); you.rotation.y = Math.PI; this.you.group.rotation.y = Math.PI; this.you.group.position.set(0, 0, 2 * GLASS_AT); all.add(this.you.group);
    const b = (this.limbs = {}); you.traverse((o) => { if (o.isBone) b[o.name.replace(/[.]/g, '')] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
    all.updateMatrixWorld(true); const hang = (n, a) => { const o = b[n], q = o.parent.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.premultiply(q.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a)).multiply(q)); }, side = Math.sign(b.wristL.getWorldPosition(V()).x); hang('upperarm01L', -side * 0.5); hang('upperarm01R', side * 0.5); // arms at your sides
    { const f = this.flakes.geometry.attributes.position; for (let i = 0; i < f.count; i++) if (Math.hypot(f.getX(i), f.getZ(i) + 1.02) < 0.9) f.setX(i, f.getX(i) + (f.getX(i) < 0 ? -1.1 : 1.1)); }
    this.him(him); Taken.prototype.limb.call(this, hand); this.arm.scale.multiplyScalar(0.33); hand.traverse((o) => { if (!o.isMesh) return; const was = o.material.onBeforeCompile; o.material.onBeforeCompile = (s) => { was(s); s.fragmentShader = s.fragmentShader.replace('.035 * gr', '.006 * gr'); }; }); all.add(this.arm); this.flames(); this.glass();
  }

  /** The Forsaken: his statue's shape, with the stone taken off it. `uK` 0 is nothing, 1 a shimmer, 2 all there. */
  him(model) {
    this.u = { uT: { value: 0 }, uK: { value: 0 }, uHeat: { value: 0 } }; this.tall = new THREE.Group(); let mesh; model.traverse((o) => { if (o.isMesh && o.name === 'statue') mesh = o; }); model.updateWorldMatrix(true, true);
    const HEAD = `uniform float uT, uK, uHeat; varying vec3 vRest; ${NOISE} float tri(vec3 p){ return (fbm(p.xy) + fbm(p.yz + 11.) + fbm(p.zx + 23.)) / 2.8; } float crack(vec3 p){ return 1. - smoothstep(.0, .03, abs(tri(p) - .5)); }`;
    const m = new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.72, normalMap: mesh.material.normalMap, normalScale: mesh.material.normalScale, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; uniform float uT, uK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = (modelMatrix * vec4(position, 1.)).xyz; { float loose = 1. - smoothstep(1., 2., uK); transformed.x += loose * .05 * sin(vRest.y * 7. + uT * 3.1); transformed.z += loose * .04 * sin(vRest.y * 11. - uT * 2.3); }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <map_fragment>', '#include <map_fragment>\n float there = smoothstep(1., 2., uK), eat = tri(vRest * 5. + vec3(0., -uT * .25, 0.)); if (eat > there * 1.25 - .1) discard; diffuseColor.rgb *= .5 + 1.1 * tri(vRest * 40.);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float ck = crack(vRest * 9.), rimmed = smoothstep(there * 1.25 - .19, there * 1.25 - .1, eat) * (1. - there); totalEmissiveRadiance += vec3(1., .17, .02) * ck * ck * uHeat * smoothstep(.45, .65, tri(vRest * 4.)) * 2.4 + vec3(.35, .75, 1.) * rimmed * 1.6; float r_ = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.); totalEmissiveRadiance += r_ * (vec3(.05, .07, .11) + vec3(.5, .09, .01) * uHeat); }');
    };
    const ghost = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'uniform float uT; varying vec3 vN, vV, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.x += .05 * sin(w.y * 6. + uT * 2.6) + .025 * sin(w.y * 17. - uT * 4.); vW = w.xyz; vec4 v = viewMatrix * w; vV = -v.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * v; }',
      fragmentShader: `uniform float uT, uK; varying vec3 vN, vV, vW; ${NOISE} void main(){ float rim = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.7), w = fbm(vec2(vW.x * 3. + uT * .3, vW.y * 2.2 - uT * .8)), band = pow(.5 + .5 * sin(vW.y * 5. - uT * 2.7 + w * 4.), 10.); vec3 c = mix(vec3(.16, .42, .6), vec3(.5, .4, .95), w) * rim * (.25 + 1.3 * w) + vec3(.6, .85, 1.) * band * rim * .9; float k = smoothstep(0., .8, uK) * (1. - smoothstep(1.2, 2., uK)); gl_FragColor = vec4(c * k * .75, 1.); }` });
    for (const mat of [m, ghost]) { const o = new THREE.Mesh(mesh.geometry, mat); o.applyMatrix4(mesh.matrixWorld); o.frustumCulled = false; o.castShadow = mat === m; o.receiveShadow = mat === m; o.name = mat === m ? 'body' : 'ghost'; this.tall.add(o); if (mat === ghost) this.ghost = o; else this.solid = o; }
    
    this.tall.scale.x = -1; this.scene.add(this.tall); // a mirror's own left and right
  }

  flames() {
    const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), n = this.low ? 22 : 40; this.tongues = new THREE.Group(); const vary = (seed) => { const h = g.clone(); h.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(seed), 3)); return h; };
    this.heat = { value: 0 }; const mat = new THREE.ShaderMaterial({ uniforms: { uTime: this.heat }, vertexShader: 'varying vec2 vUv; varying float vSeed; void main(){ vUv = uv; vSeed = color.r; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FLAMES, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (i % 3) * 0.05, R = 0.84 + (i % 4) * 0.12, m = new THREE.Mesh(vary((i * 0.618) % 1), mat); m.position.set(Math.sin(a) * R, -1, GLASS_AT + Math.cos(a) * R); m.rotation.y = a + ((i * 7) % 5) * 0.12 - 0.24; m.userData.high = 1.75 + ((i * 13) % 10) * 0.11; m.renderOrder = 4; this.tongues.add(m); } this.scene.add(this.tongues);
  }

  /** The pane itself: frost, old smears, and the fog of your breath. */
  glass() {
    this.pane = { uT: this.u.uT, uBreath: { value: 0 }, uHeat: this.u.uHeat, uUp: { value: 0 } }; const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.ShaderMaterial({ uniforms: this.pane, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT, uBreath, uHeat; varying vec2 vP; ${NOISE} void main(){ float f = fbm(vP * vec2(5., 3.4) + fbm(vP * 2.) * 4.), frost = smoothstep(1.25, .1, vP.y + .7 * (f - .5)) * smoothstep(.3, .62, f + .2), smear = smoothstep(.62, .8, fbm(vP * vec2(1.1, 7.) + 4.)) * .10; float b = uBreath * exp(-dot((vP - vec2(.02, 1.5)) * vec2(3.4, 4.6), (vP - vec2(.02, 1.5)) * vec2(3.4, 4.6))) * (.6 + .5 * fbm(vP * 9.)); float a = clamp(.10 + frost * .55 * (1. - .8 * uHeat) + smear + b * .5, 0., .8);
        vec3 c = mix(vec3(.10, .14, .20), vec3(.50, .57, .68), clamp(frost + b, 0., 1.)); c = mix(c, vec3(1., .35, .1), uHeat * .35); gl_FragColor = vec4(c * .55, a); }` })); m.position.set(0, 1.5, GLASS_AT); m.renderOrder = 3; this.scene.add(m);
  }

  begin() { this.t = 0; this.on = true; this.update(0, this.aspect ?? 1.7); }
  get free() { return this.t > BEHIND.free; }
  get fade() { return Math.max(1 - smooth(0, 0.7, this.t), smooth(BEHIND.dark - 0.5, BEHIND.dark + 0.5, this.t)); }
  end() { if (!this.on) return; this.on = false; this.onEnd?.(); }

  update(dt, aspect) {
    const was = this.t; this.t += dt; this.aspect = aspect; const { t } = this, K = BEHIND; for (const [k, at] of Object.entries(K)) if (was < at && t >= at) this.onMoment?.(k);
    this.u.uT.value = this.heat.value = t; const come = smooth(K.rise, K.solid - 0.6, t), hard = smooth(K.solid - 1.2, K.lean, t), lean = smooth(K.lean, K.grab, t), sink = smooth(K.fall, K.dark + 0.4, t), down = 3.1 * sink * sink;
    this.u.uK.value = come + hard; this.u.uHeat.value = 0.55 * smooth(K.solid, K.grab, t) + 0.6 * smooth(K.open, K.fall, t); this.solid.visible = hard > 0; this.ghost.visible = come > 0 && hard < 1;
    this.pane.uBreath.value = (0.5 + 0.5 * Math.sin(t * 1.7)) * (1 - smooth(K.solid - 0.4, K.solid, t)) * 0.9; // you stop breathing
    // he comes up out of the snow behind you, and bends over
    this.tall.position.set(-0.2 + 0.02 * Math.sin(t * 0.8), -3.5 + 3.1 * come - down * 0.6, 2 * GLASS_AT - 1.55 + 0.42 * lean); this.tall.rotation.x = 0.1 * lean; this.you.group.position.y = -down;
    this.you.group.rotation.set(0.05 * Math.sin(t * 9) * smooth(K.grab, K.grab + 0.2, t) * (1 - sink), Math.PI, 0.09 * smooth(K.grab, K.grab + 0.25, t));
    this.open.value = smooth(K.open, K.open + 0.7, t); this.torn.value = smooth(K.open - 0.4, K.open + 0.3, t); Taken.prototype.throwUp.call(this, t - K.open + TAKEN.burst);
    const lick = smooth(K.open + 0.1, K.fall + 0.5, t); this.tongues.visible = lick > 0; for (const m of this.tongues.children) m.scale.set(0.75, Math.max(0.001, m.userData.high * lick * (1 + 0.7 * sink)), 1); this.fire.intensity = lick * (22 + 6 * Math.sin(t * 13) * Math.sin(t * 7.1)); this.under.intensity = smooth(K.solid, K.lean, t) * 1.6 * (1 + 0.3 * Math.sin(t * 6.1));
    // his real hand: over your right shoulder from behind, and it closes
    const over = smooth(K.lean + 0.5, K.grab, t); this.arm.visible = over > 0 && t < K.dark; if (this.arm.visible) { const y = EYE - down; this.pose(V(0.34, y - 0.02 + 0.2 * (1 - over), 0.32 - 0.34 * over), V(-0.12, -0.42 * over + 0.1, -1).normalize(), V(-0.25, -1, 0.35).normalize(), V(0.62, y + 0.35, 1.3), 0.12 + 0.5 * smooth(K.grab - 0.15, K.grab + 0.25, t), t); }
    // your eyes: on the glass, then on the hand, then going under with it
    const c = this.camera, glance = smooth(K.grab + 0.15, K.grab + 0.75, t) * (1 - smooth(K.open - 0.5, K.open + 0.3, t)), drop = smooth(K.open, K.fall + 0.3, t), look = V(0, 1.5, -2.2).lerp(V(0.34, 1.18, -0.75), glance).lerp(V(0, 0.75, -1.25), drop * (1 - sink)); look.y += sink * (1.6 - down * 0.35); this.breath = Math.sin(t * 1.7) * 0.006;
    const jolt = this.calm ? 0 : 0.05 * Math.exp(-5 * Math.max(0, t - K.grab)) * (t > K.grab) + 0.02 * smooth(K.open - 0.3, K.open, t) * (1 - sink); c.position.set(jolt * Math.sin(t * 61), EYE + this.breath - down - 0.07 * smooth(K.grab, K.grab + 0.12, t) + jolt * Math.sin(t * 73 + 1), 0.05 * smooth(K.grab, K.grab + 0.2, t)); c.up.set(0.16 * sink, 1, 0); c.lookAt(look); c.fov = 58 * Math.max(1, Math.min(1.35, 1.3 / aspect)); c.aspect = aspect; c.updateProjectionMatrix();
    const f = this.flakes.geometry.attributes.position; for (let i = 0; i < f.count; i++) { let y = f.getY(i) - dt * (0.3 + (i % 7) * 0.03); if (y < 0) y += 4; f.setY(i, y); } f.needsUpdate = true;
  }
}
Behind.prototype.pose = Taken.prototype.pose;

export const BEHIND_SOUNDS = {
  rise: (a) => { a.slide('sine', 41, 58, 0.35, 5, 0, 0, 0.8); for (let i = 0; i < 14; i++) a.burst(a.white, 'bandpass', 2600 + i * 130, 900, 0.05, 0.3, Math.random() - 0.5, 0.12, i * 0.24); },
  solid: (a) => { a.slide('sawtooth', 52, 44, 0.08, 2.4, 0, 0, 0.5); a.burst(a.brown, 'lowpass', 260, 60, 0.8, 1.4, 0, 0.3); },
  grab: (a) => { a.burst(a.brown, 'lowpass', 480, 40, 1.9, 0.5); a.slide('sine', 70, 30, 0.6, 1.2, 0, 0, 0.01); for (let i = 0; i < 7; i++) a.burst(a.white, 'bandpass', 1900 - i * 120, 700, 0.14, 0.04, 0.3, 0.002, i * 0.045); },
  open: (a) => { for (const d of [0, 0.12, 0.3]) a.burst(a.brown, 'lowpass', 520, 50, 1.5, 1.1, 0, 0.005, d); for (let i = 0; i < 40; i++) a.burst(a.white, 'bandpass', 500 + Math.random() * 900, 300, 0.16, 0.2, Math.random() - 0.5, 0.05, 0.2 + i * 0.07); },
  fall: (a) => { a.slide('sine', 62, 22, 0.6, 2.6, 0, 0, 0.05); for (let i = 0; i < 26; i++) a.burst(a.brown, 'lowpass', 600, 90, 0.5, 0.25, Math.random() - 0.5, 0.02, i * 0.06); },
};
