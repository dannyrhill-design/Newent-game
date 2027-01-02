import * as THREE from 'three';
import { packed } from '../build/props.js';

/**
 * Your life has run out. You lie face down in the snow; the Forsaken's hand breaks out of the ground, closes round you and
 * pulls you under. `You are mine!` The body and its movement come from people/src/you.py, whose GRAB and GONE are these; the
 * hand from people/src/hand_out.py, and is moved from here, bone by bone. If you had the scarecrow's hat, it is on your head,
 * and it is all that stays behind, which you mind more than the rest of it.
 */
export const TAKEN = { burst: 2.6, reach: 4.5, grab: 5.2, gone: 8.4, words: 7.9, shut: 9.6, dark: 12.2, end: 13.4, free: 1.5 }; // seconds
/** With the hat there is one thing more to say, and time to say it: `My hat!`, from under the snow. */
export const HATTED = { ...TAKEN, hat: 11.5, dark: 13.3, end: 14.5 };
const HOLE = { x: 0, z: -1.45, r: 0.66 }, LONG = 1.2; // metres: where the ground breaks, and from the wrist to the end of the longest finger
const V = (...a) => new THREE.Vector3(...a), clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const basis = (f, n) => { const y = f.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); };
const NOISE = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); } float fbm(vec2 p){ return vn(p)*.5 + vn(p*2.1 + 7.)*.25 + vn(p*4.3 + 3.)*.125 + vn(p*9.1)*.0625; }';

export class Taken {
  constructor(renderer, base, { low = false, calm = false } = {}) { Object.assign(this, { renderer, base, low, calm, on: false, t: 0, times: TAKEN }); }

  /** Fetch the two models, and the hat if it is worn. Asked for when your life is getting low. */
  ready(hat = false) {
    if (hat && !this.hatAsked) this.hatAsked = packed(`${this.base}models/wear/`, 'hat.json').then((g) => { this.hatBody = g.scene; }).catch(() => {});
    return (this.asked ??= (async () => { const [you, hand] = await Promise.all(['you', 'forsaken-hand'].map((n) => packed(`${this.base}models/taken/`, `${n}.json`))); const pic = async (n, colour) => { const t = await new THREE.TextureLoader().loadAsync(`${this.base}tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; }; this.build(you, hand, await pic('forest_leaves_03_diff', true), await pic('forest_leaves_03_nor_gl')); await this.renderer.compileAsync(this.scene, this.camera); this.made = true; })().catch((e) => { this.asked = null; throw e; }));
  }

  build(you, hand, earth, bumps) {
    const s = (this.scene = new THREE.Scene()); s.background = new THREE.Color(0x0d131f); s.fog = new THREE.FogExp2(0x0d131f, 0.2); this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 40);
    s.add(new THREE.HemisphereLight(0x8fa6d8, 0x1a1210, 1.1)); const moon = new THREE.DirectionalLight(0xbfd0ff, 4.2); moon.position.set(-3.2, 4.6, -2.4); moon.castShadow = true; moon.shadow.mapSize.setScalar(this.low ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 0.5, far: 14 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.02; s.add(moon, moon.target); moon.target.position.set(0, 0, -0.6);
    this.fire = new THREE.PointLight(0xff3a12, 0, 6, 1.6); this.fire.position.set(HOLE.x, -0.7, HOLE.z); this.face = new THREE.PointLight(0xffc9a0, 3.2, 5, 2); this.face.position.set(1.4, 1.1, 1.5); s.add(this.fire, this.face);
    this.ground(earth, bumps); this.clods(); this.snow(); this.trees();
    this.you = you.scene; this.you.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } if (o.isBone && /^head$/i.test(o.name)) this.head = o; if (o.isBone && /^hips$/i.test(o.name)) this.hips = o; if (o.isSkinnedMesh) this.skin ??= o; }); s.add(this.you);
    this.mix = new THREE.AnimationMixer(this.you); this.act = this.mix.clipAction(you.animations.find((a) => a.name === 'loop')); this.act.play(); this.long = this.act.getClip().duration;
    this.limb(hand.scene); s.add(this.arm);
  }

  ground(map, normalMap) {
    const g = new THREE.PlaneGeometry(16, 16, this.low ? 200 : 320, this.low ? 200 : 320).rotateX(-Math.PI / 2), m = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.95 }); m.map.repeat.set(9, 9); m.normalMap.repeat.set(9, 9); this.open = { value: 0 }; this.torn = { value: 0 };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uOpen: this.open, uTorn: this.torn });
      const HEAD = `uniform float uOpen, uTorn; varying vec3 vAt; ${NOISE}\n const vec2 C = vec2(${HOLE.x.toFixed(2)}, ${HOLE.z.toFixed(2)});`;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}
        float edge(vec2 p){ vec2 q = p - C; float a = atan(q.y, q.x); return length(q) / (${HOLE.r.toFixed(2)} * (.86 + .34 * vn(vec2(cos(a), sin(a)) * 2.3 + 5.))); }
        float high(vec2 p){ float d = edge(p); return .05 * (fbm(p * 1.3) - .5) + uTorn * (.2 * exp(-pow((d - 1.18) / .26, 2.)) * (.45 + 1.1 * fbm(p * 7.)) + .09 * (1. - uOpen) * smoothstep(1.2, .2, d) * (.6 + fbm(p * 6.))) - uOpen * 2.6 * smoothstep(1.02, .78, d); }`)
        .replace('#include <beginnormal_vertex>', 'vec2 pp = position.xz; const float E = .03; vec3 objectNormal = normalize(vec3(high(pp - vec2(E, 0.)) - high(pp + vec2(E, 0.)), 2. * E, high(pp - vec2(0., E)) - high(pp + vec2(0., E))));').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += high(position.xz); vAt = transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <map_fragment>', `#include <map_fragment>
        float far = length(vAt.xz - C), dug = uTorn * smoothstep(1.5, .75, far + .5 * (fbm(vAt.xz * 5.) - .5)), white = smoothstep(.36, .56, fbm(vAt.xz * 2.2) + .12 * fbm(vAt.xz * 23.)) * (1. - dug);
        diffuseColor.rgb = mix(diffuseColor.rgb * .55, vec3(.05, .032, .022) * (.6 + 1.2 * fbm(vAt.xz * 19.)), dug); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .66, .74), white * .85); diffuseColor.rgb *= smoothstep(-1.5, .02, vAt.y) * .94 + .06;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .13, .02) * uOpen * smoothstep(-.3, -2.2, vAt.y) * (.5 + fbm(vAt.xz * 9.)) * 1.5;');
    };
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false; this.scene.add(mesh);
  }

  /** The earth that is thrown up, each lump on its own way. */
  clods() {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), k = 0.75 + 0.45 * Math.abs(Math.sin(v.x * 9.1 + v.y * 5.7 + v.z * 7.3)); p.setXYZ(i, v.x * k, v.y * k * 0.75, v.z * k); } g.computeVertexNormals();
    const n = this.low ? 90 : 220, r = Math.random; this.lumps = Array.from({ length: n }, () => { const a = r() * 6.283, out = 0.4 + r() ** 1.5 * 2.2; return { a, out, up: 1.6 + r() * 3.4, size: 0.014 + r() ** 3 * 0.06, turn: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), spin: 4 + r() * 12, late: r() * 0.35, from: 0.25 + r() * 0.35 }; });
    this.rocks = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x5a4434, roughness: 1 }), n); this.rocks.castShadow = this.rocks.receiveShadow = true; this.rocks.frustumCulled = false; this.scene.add(this.rocks);
  }
  throwUp(t) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = V(), k = V(); this.lumps.forEach((o, i) => { const s = t - TAKEN.burst - o.late, fly = o.up / 4.9; if (s < 0) { m.makeScale(0, 0, 0); } else { const u = Math.min(s, fly), d = o.from + o.out * u; at.set(HOLE.x + Math.sin(o.a) * d, o.up * u - 4.9 * u * u + o.size * 0.4, HOLE.z + Math.cos(o.a) * d); m.compose(at, q.setFromAxisAngle(o.turn, o.spin * u), k.setScalar(d < 0.62 && s > fly ? 0 : o.size)); } this.rocks.setMatrixAt(i, m); }); this.rocks.instanceMatrix.needsUpdate = true;
  }

  snow() { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 8, Math.random() * 4, (Math.random() - 0.5) * 8], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.flakes = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfdcff, size: 0.016, transparent: true, opacity: 0.7, depthWrite: false })); this.flakes.frustumCulled = false; this.scene.add(this.flakes); }

  /** Bare trees all round, against the last of the light. */
  trees() {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 512; const g = c.getContext('2d'); g.strokeStyle = '#04060a'; g.lineCap = 'round'; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const limb = (x, y, a, l, w) => { if (w < 0.7) return; const u = x + Math.sin(a) * l, v = y - Math.cos(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); for (let i = 0; i < 2 + (r() > 0.6); i++) limb(u, v, a + (r() - 0.5) * 1.5, l * (0.62 + r() * 0.25), w * 0.63); };
    for (let i = 0; i < 46; i++) { const k = 0.55 + r() * 0.75; limb(60 + r() * 3976, 512, (r() - 0.5) * 0.2, 92 * k, 15 * k); } g.fillStyle = '#04060a'; for (let x = 0; x < 4096; x += 7) g.fillRect(x, 482 + 14 * Math.sin(x * 0.0245) - r() * 12, 8, 60);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 3.4, 48, 1, true).translate(0, 1.55, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, fog: false, opacity: 0.85 })); this.scene.add(m);
    const glow = document.createElement('canvas'); glow.width = 4; glow.height = 128; const h = glow.getContext('2d'), k = h.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, '#0d131f'); k.addColorStop(0.55, '#1c2940'); k.addColorStop(1, '#344766'); h.fillStyle = k; h.fillRect(0, 0, 4, 128); const u = new THREE.CanvasTexture(glow); u.colorSpace = THREE.SRGBColorSpace; const sky = new THREE.Mesh(new THREE.CylinderGeometry(7.9, 7.9, 6, 48, 1, true).translate(0, 2.8, 0), new THREE.MeshBasicMaterial({ map: u, side: THREE.BackSide, fog: false })); sky.renderOrder = -1; this.scene.add(sky);
  }

  /** The hand: finds out how it lies at rest, so that it can be told where to point and how far to close. */
  limb(body) {
    const b = {}; body.updateMatrixWorld(true); body.traverse((o) => { if (o.isBone) b[o.name.replace(/[.R]/g, '')] = o; if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      const m = (o.material = new THREE.MeshStandardMaterial({ vertexColors: !!o.geometry.attributes.color, color: 0xffffff, roughness: 0.55 })); this.ember = { value: 0 };
      m.onBeforeCompile = (s) => { s.uniforms.uEmber = this.ember; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n uniform float uEmber; varying vec3 vRest; ${NOISE} float tri(vec3 p){ return (fbm(p.xy) + fbm(p.yz + 11.) + fbm(p.zx + 23.)) / 2.8; } float crack(vec3 p){ return 1. - smoothstep(.0, .022, abs(tri(p) - .5)); }`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float hh = tri(vRest * 330.) * .5 + tri(vRest * 90.) - .5 * crack(vRest * 46.); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dFdx(hh) * r1 + dFdy(hh) * r2); normal = normalize(abs(dt) * normal - .035 * gr); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float ck = crack(vRest * 46.); diffuseColor.rgb = max(diffuseColor.rgb * 1.6, vec3(.15, .12, .115)) * (.6 + .8 * tri(vRest * 130.)) * (1. - .6 * ck); totalEmissiveRadiance += vec3(1., .16, .02) * uEmber * ck * ck * smoothstep(.5, .68, tri(vRest * 17. + 3.)) * 1.1;'); }; });
    const pos = (o) => o.getWorldPosition(V()), rot = (o) => o.getWorldQuaternion(new THREE.Quaternion()), w = pos(b.wrist), f = pos(b['finger3-1']).sub(w).normalize(), ac = pos(b['finger2-1']).sub(pos(b['finger5-1'])).normalize(), n = V().crossVectors(f, ac).normalize(); if (n.dot(pos(b['finger3-3']).sub(pos(b['finger3-1'])).addScaledVector(f, -0.05)) < 0) n.negate();
    const reach = pos(b['finger3-3']).distanceTo(w) + 0.03; this.arm = new THREE.Group(); this.arm.add(body);
    const fore = w.clone().sub(pos(b.lowerarm01)).normalize(); this.bones = b; this.rest = { wrist: rot(b.wrist), fore: rot(b.lowerarm01), hand: basis(f, n).invert(), arm: basis(fore, n).invert(), root: rot(b.lowerarm01.parent).invert() };
    const across = ac.clone().negate(), size = LONG / reach; this.fingers = []; for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) { const o = b[`finger${i}-${j}`], next = b[`finger${i}-${j + 1}`]; if (!o) continue; const d = next ? pos(next).sub(pos(o)).normalize() : this.last, to = i === 1 ? n.clone().multiplyScalar(0.8).addScaledVector(across, 0.7) : n, axis = V().crossVectors(d, to).normalize().applyQuaternion(rot(o).invert()); this.last = d; this.fingers.push({ o, axis, i, j, was: o.quaternion.clone() }); }
    this.arm.scale.setScalar(size);
  }
  /** wrist at W, fingers along F, palm towards N, the arm coming from E; `close` 0 is stretched, 1 a grip. */
  pose(W, F, N, E, close, T) {
    const { bones: b, rest: r } = this, q = new THREE.Quaternion(), fore = V().subVectors(W, E); this.arm.position.set(0, 0, 0);
    for (const { o, axis, i, j, was } of this.fingers) { const lag = 0.09 * Math.sin(T * 5.1 + i * 1.9) * (1 - clamp(close)), k = close + lag, most = i === 1 ? [0.35, 0.7, 0.8][j - 1] : [1, 1.05, 0.75][j - 1]; o.quaternion.copy(was).multiply(q.setFromAxisAngle(axis, k * most - 0.12)); }
    b.lowerarm01.quaternion.copy(r.root).multiply(basis(fore, N).multiply(r.arm).multiply(r.fore)); this.arm.updateMatrixWorld(true);
    const up = b.wrist.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.wrist.quaternion.copy(up).multiply(basis(F, N).multiply(r.hand).multiply(r.wrist)); this.arm.updateMatrixWorld(true); const off = b.wrist.getWorldPosition(V()); this.arm.position.copy(W).sub(off); this.arm.updateMatrixWorld(true);
  }

  /** `hat`: you had it on. */
  begin(hat) { this.times = hat ? HATTED : TAKEN; this.t = 0; this.on = true; this.held = null; this.fell = null; this.hat = (hat && this.hatBody) || null; if (this.hat) { this.hat.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material.emissive) { o.material.emissive.setHex(0x3dff8a); o.material.emissiveIntensity = 0.022; } } }); this.scene.add(this.hat); } this.update(0, this.aspect ?? 1.7); }
  get free() { return this.t > TAKEN.free; }
  /** Black at the start and at the end. */
  get fade() { return Math.max(1 - smooth(0, 1.1, this.t), smooth(this.times.dark, this.times.end - 0.2, this.t)); }
  end() { if (!this.on) return; this.on = false; if (this.hat) this.scene.remove(this.hat); this.onEnd?.(); }

  update(dt, aspect) {
    const was = this.t; this.t += dt; this.aspect = aspect; const { t } = this, K = this.times; for (const [k, at] of Object.entries(K)) if (was < at && t >= at) this.onMoment?.(k);
    this.act.time = Math.min(t, this.long - 0.03); this.mix.update(0); this.you.updateMatrixWorld(true); this.you.visible = t < K.gone;
    this.open.value = smooth(K.burst, K.burst + 0.3, t) * (1 - smooth(K.shut - 0.9, K.shut, t)); this.torn.value = smooth(K.burst - 0.25, K.burst + 0.3, t); this.throwUp(t);
    this.fire.intensity = this.open.value * (16 + 5 * Math.sin(t * 13) * Math.sin(t * 7.1)); this.ember.value = 0.6 + 0.4 * Math.sin(t * 3.1);
    // the hand
    const up = smooth(K.burst, K.burst + 0.55, t), over = smooth(K.reach, K.grab, t), M = this.hips.matrixWorld, sway = Math.sin(t * 1.9) * 0.05 * up * (1 - over);
    const W = V(HOLE.x + sway, -2.3 + 2.95 * (1 - (1 - up) ** 2), HOLE.z), F = V(sway * 1.5, 1, 0.12), N = V(0.1, 0, 1), E = V(HOLE.x, -3.2, HOLE.z - 0.1);
    if (over > 0) { const w1 = V(0.02, 0.46, -0.62), f1 = V(0, -0.16, 1), n1 = V(0, -1, -0.16); W.lerp(w1, over); W.y += Math.sin(over * Math.PI) * 0.45; F.lerp(f1, over).normalize(); N.lerp(n1, over).normalize(); E.lerp(V(HOLE.x, -1.1, HOLE.z - 0.45), over); }
    if (t >= K.grab) { this.held ??= M.clone().invert(); const D = M.clone().multiply(this.held); W.applyMatrix4(D); F.transformDirection(D); N.transformDirection(D); E.y -= 2.4 * smooth(K.grab + 0.8, K.gone, t); E.z += 0.3 * smooth(K.grab + 0.8, K.gone, t); }
    this.arm.visible = t > K.burst && t < K.gone + 0.3; if (this.arm.visible) this.pose(W, F, N, E, t < K.reach ? 0.75 - 0.7 * smooth(K.burst + 0.2, K.burst + 0.9, t) + 0.25 * smooth(K.reach - 0.5, K.reach, t) : 0.3 + 0.62 * smooth(K.grab - 0.12, K.grab + 0.3, t), t);
    if (this.hat) { // on your head until you go down, and then on the ground
      const i = this.skin.skeleton.bones.indexOf(this.head), rest = V().setFromMatrixPosition(this.skin.skeleton.boneInverses[i].clone().invert()), on = this.head.matrixWorld.clone().multiply(this.skin.skeleton.boneInverses[i]).multiply(new THREE.Matrix4().makeTranslation(rest.x, rest.y + 0.165, rest.z + 0.02)), drop = clamp((t - K.grab - 1.7) / 0.7); this.hat.matrixAutoUpdate = false;
      if (drop > 0) { this.fell ??= on.clone(); const p = V(), q = new THREE.Quaternion(), s = V(); this.fell.decompose(p, q, s); p.lerp(V(0.42, 0.035, -0.28), drop); p.y += 0.35 * Math.sin(drop * Math.PI); q.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.9, -0.1)), drop); this.hat.matrix.compose(p, q, s); } else this.hat.matrix.copy(on); this.hat.matrixWorldNeedsUpdate = true;
    }
    const f = this.flakes.geometry.attributes.position; for (let i = 0; i < f.count; i++) { let y = f.getY(i) - dt * (0.32 + (i % 7) * 0.03); if (y < 0) y += 4; f.setY(i, y); f.setX(i, f.getX(i) + dt * 0.08 * Math.sin(t + i)); } f.needsUpdate = true;
    // the camera: close to your face, then back to see what is coming, and at the end down at the place
    const a = smooth(1.2, K.burst + 0.5, t), z = smooth(K.gone - 1, K.shut + 0.4, t), c = this.camera, narrow = Math.max(1, 1.25 / aspect), eye = V(1.25 + 0.1 * t * (1 - a), 0.34, 1.75).lerp(V(2.75, 0.95, 1.5), a).lerp(V(1.35, 1.25, 1.0), z), look = V(0.05, 0.16, 0.35).lerp(V(0, 0.72, -0.72), a).lerp(V(0, 0.42, -0.45), smooth(K.reach, K.grab, t)).lerp(V(0.1, 0, -0.95), z); eye.sub(look).multiplyScalar(narrow).add(look);
    const shake = this.calm ? 0 : 0.035 * (Math.exp(-3 * Math.max(0, t - K.burst)) * (t > K.burst - 0.6) * (t < K.burst ? 0.4 : 1) + 0.7 * Math.exp(-5 * Math.max(0, t - K.grab)) * (t > K.grab)); eye.x += shake * Math.sin(t * 71); eye.y += shake * Math.sin(t * 83 + 1); c.position.copy(eye); c.lookAt(look); c.aspect = aspect; c.updateProjectionMatrix();
  }
}

/** The noises of it, by the moment (TAKEN). `a`: the game's sound; they go out the way that is not shut indoors. */
export const TAKEN_SOUNDS = {
  burst: (a) => { for (const d of [0, 0.12, 0.3]) a.burst(a.brown, 'lowpass', 520, 50, 1.5, 1.1, 0, 0.005, d); for (let i = 0; i < 26; i++) a.burst(a.white, 'bandpass', 700 + Math.random() * 1500, 300, 0.12, 0.07, Math.random() - 0.5, 0.003, 0.1 + Math.random() ** 2 * 1.6); a.slide('sine', 62, 26, 0.6, 2.4, 0, 0, 0.02); },
  reach: (a) => { a.slide('sawtooth', 58, 41, 0.1, 1.2, 0, 0, 0.3); a.burst(a.white, 'bandpass', 300, 900, 0.16, 0.7, 0, 0.4); },
  grab: (a) => { a.burst(a.brown, 'lowpass', 380, 40, 1.7, 0.6); for (let i = 0; i < 7; i++) a.burst(a.white, 'bandpass', 1900 - i * 120, 700, 0.14, 0.04, 0, 0.002, i * 0.045); for (let i = 0; i < 40; i++) a.burst(a.brown, 'bandpass', 240 + Math.random() * 300, 130, 0.5, 0.16, Math.random() * 0.4 - 0.2, 0.03, 0.5 + i * 0.06 + Math.random() * 0.05); },
  gone: (a) => { for (let i = 0; i < 24; i++) a.burst(a.brown, 'lowpass', 500, 90, 0.5, 0.25, Math.random() - 0.5, 0.01, Math.random() * 1.2); a.slide('sine', 48, 24, 0.5, 3, 0, 0, 0.05); },
};
