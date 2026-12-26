import * as THREE from 'three';
import { air, haze, wet } from './assemble.js';

/** The renderer, the light and the last touches to the picture. */
export const QUALITY = {
  low: { ratio: 0.8, samples: 0, lamps: 3, shadow: 1024, stuff: 512, bloom: 3, aniso: 2 },
  medium: { ratio: 1, samples: 4, lamps: 5, shadow: 1536, stuff: 512, bloom: 4, aniso: 4 },
  high: { ratio: 1.5, samples: 4, lamps: 6, shadow: 2048, stuff: 1024, bloom: 5, aniso: 8 },
  ultra: { ratio: 2, samples: 8, lamps: 8, shadow: 4096, stuff: 2048, bloom: 5, aniso: 16, still: true },
};
const PLAIN = { sky: [0.5, 0.45, 0.4], ground: [0.2, 0.17, 0.14], ambient: 0.5, fog: [0.02, 0.018, 0.016], haze: 0.012, exposure: 1, env: 0.5, key: null };

const FULL = 'varying vec2 v; void main() { v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: `varying vec2 v; ${fragmentShader}`, uniforms, depthTest: false, depthWrite: false });

export class View {
  constructor(canvas, level) {
    this.level = level; const Q = (this.Q = { ...QUALITY[level] }); const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }));
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false; r.debug.checkShaderErrors = import.meta.env?.DEV ?? false;
    Q.samples = Math.min(Q.samples, r.capabilities.maxSamples); Q.aniso = Math.min(Q.aniso, r.capabilities.getMaxAnisotropy()); this.scale = 1;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0, 0.01); this.camera = new THREE.PerspectiveCamera(70, 1, 0.06, 140);
    this.ambient = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.5); this.lamps = Array.from({ length: Q.lamps }, () => { const l = new THREE.PointLight(0xffffff, 0, 14, 1.6); l.at = null; l.k = 0; return l; });
    const key = (this.key = new THREE.SpotLight(0xffffff, 0, 60, 0.7, 0.6, 1.2)); key.castShadow = true; key.shadow.mapSize.set(Q.shadow, Q.shadow); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.camera.near = 0.5; key.shadow.camera.far = 60;
    this.scene.add(this.ambient, key, key.target, ...this.lamps); this.mood = PLAIN; this.dim = 1; this.exposure = 1; this.fade = 0; this.shake = 0; this.wash = new THREE.Vector4(0, 0, 0, 0); this.envs = new Map(); this.pm = new THREE.PMREMGenerator(r); this.clock = 0;
    const half = { type: THREE.HalfFloatType, depthBuffer: false }; this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.samples }); this.mips = Array.from({ length: Q.bloom }, () => new THREE.WebGLRenderTarget(4, 4, half));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.flat = new THREE.Scene(); this.flat.add(this.quad); this.eye = new THREE.Camera();
    this.down = pass('uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o) { vec3 c = min(texture2D(t, v + o * px).rgb, vec3(40.)); if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.75, 2.4, l) / (1. + l * .03); } return c; } void main() { gl_FragColor = vec4(s(vec2(0.)) * .25 + (s(vec2(1., 1.)) + s(vec2(-1., 1.)) + s(vec2(1., -1.)) + s(vec2(-1., -1.))) * .1875, 1.); }', { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = pass('uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(t, v + vec2(x, y) * px).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16., 1.); }', { t: { value: null }, px: { value: new THREE.Vector2() } }); Object.assign(this.up, { blending: THREE.AdditiveBlending, transparent: true });
    this.last = pass(`uniform sampler2D t, b; uniform float uExposure, uFade, uTime, uAspect; uniform vec4 uWash; float n(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 aces(vec3 c) { c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
      void main() { vec3 c = texture2D(t, v).rgb + texture2D(b, v).rgb * .055; vec2 q = (v - .5) * vec2(min(uAspect, 1.4), 1.); c *= uExposure * (1. - .62 * smoothstep(.25, .95, length(q))); c = aces(c); c = pow(c, vec3(1. / 2.2)); c = mix(c, uWash.rgb, uWash.a); c += (n(v * 700. + fract(uTime)) - .5) * .016; gl_FragColor = vec4(c * uFade, 1.); }`, { t: { value: null }, b: { value: null }, uExposure: { value: 1 }, uFade: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 }, uWash: { value: this.wash } });
    this.resize();
  }

  resize(w = innerWidth, h = innerHeight) {
    const r = Math.min(Math.max(globalThis.devicePixelRatio || 1, this.Q.still ? 1.5 : 0), this.Q.ratio) * this.scale, W = Math.max(8, Math.round(w * r)), H = Math.max(8, Math.round(h * r)); this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false); this.camera.aspect = w / h; this.camera.fov = w < h ? 84 : 70; this.camera.updateProjectionMatrix();
    this.target.setSize(W, H); let a = W, b = H; for (const m of this.mips) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); } this.last.uniforms.uAspect.value = w / h;
  }

  /** What there is to be reflected in a room: its own colours, with a few lamps. Kept for each kind of room. */
  environment(name, { sky, ground, lampTint = [1, 0.7, 0.4] }) {
    if (this.envs.has(name)) return this.envs.get(name).texture; const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, p.getY(i) / 20 + 0.5)), side = 0.45 + 0.55 * Math.abs(k * 2 - 1); for (let j = 0; j < 3; j++) c.push((ground[j] * (1 - k) + sky[j] * k) * side); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(...lampTint).multiplyScalar(9) }), b = new THREE.SphereGeometry(0.55, 8, 6); s.add(new THREE.Mesh(g, m)); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(b, lit), a = i * 2.4; o.position.set(Math.cos(a) * 7, 1 + (i % 4) * 1.5, Math.sin(a) * 7); s.add(o); }
    const t = this.pm.fromScene(s, 0.03, 0.1, 30, { size: 64 }); g.dispose(); b.dispose(); m.dispose(); lit.dispose(); this.envs.set(name, t); return t.texture;
  }
  sweep(names) { for (const [n, t] of this.envs) if (!names.has(n)) { t.dispose(); this.envs.delete(n); } }

  /** Which place gives the light: its colours and its lamps, in metres of the catacombs. */
  enter(place) { this.place = place; const m = (this.mood = { ...PLAIN, ...place.mood }); this.scene.environment = this.environment(place.theme, m); this.aim(m, place); this.fresh = true; }
  aim(m, place) {
    const k = m.key; if (k) { const a = place.toWorld(...k.from), b = place.toWorld(...k.to); this.key.position.set(a.x, a.y, a.z); this.key.target.position.set(b.x, b.y, b.z); this.key.target.updateMatrixWorld(); this.key.color.setRGB(...k.colour); this.key.angle = k.angle ?? 0.8; this.key.penumbra = k.soft ?? 0.7; this.key.distance = 70; this.key.shadow.camera.far = 70; this.key.power0 = k.power; } else this.key.power0 = 0;
    this.key.updateMatrixWorld(); this.shadows();
  }
  /** The shadows are drawn once, when something has changed, and not in every frame. */
  shadows() { this.renderer.shadowMap.needsUpdate = true; }

  /** Send a place's shapes to the graphics card before you see it, by drawing it once, very small, with nothing else there. */
  warm(group) { const r = this.renderer, away = this.scene.children.filter((o) => o.isGroup && o !== group && o.visible), auto = r.shadowMap.needsUpdate; this.speck ??= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.Q.samples }); for (const o of away) o.visible = false; const cull = []; group.traverse((o) => { if (o.isMesh) { cull.push([o, o.frustumCulled]); o.frustumCulled = false; } }); r.shadowMap.needsUpdate = false; r.setRenderTarget(this.speck); r.render(this.scene, this.camera); for (const [o, f] of cull) o.frustumCulled = f; for (const o of away) o.visible = true; r.shadowMap.needsUpdate = auto; }

  /** One frame: `lamps` are all those that may be lit, `dt` seconds later. */
  render(dt, lamps = this.place?.lamps || []) {
    const { camera, mood: m, key } = this; this.clock += dt; const t = this.clock, ease = this.fresh ? 1 : 1 - Math.exp(-dt * 5), eye = camera.position; this.fresh = false;
    const amb = this.ambient; amb.color.lerp(C.setRGB(...m.sky), ease); amb.groundColor.lerp(C.setRGB(...m.ground), ease); amb.intensity += (m.ambient * this.dim - amb.intensity) * ease; const f = this.scene.fog; f.color.lerp(C.setRGB(...m.fog), ease); f.density += (m.haze - f.density) * ease; haze.value = f.density; this.scene.environmentIntensity = (this.scene.environmentIntensity ?? 0) + (m.env * this.dim - (this.scene.environmentIntensity ?? 0)) * ease; this.exposure += (m.exposure - this.exposure) * ease; key.intensity = (key.power0 || 0) * this.dim * (m.key?.flicker && !this.calm ? 1 - m.key.flicker * wave(t, 3) : 1);
    // the nearest lamps get the real lights; one that loses its turn fades out before it goes
    for (const l of lamps) l.rank = Math.hypot(l.x - eye.x, (l.y - eye.y) * 0.5, l.z - eye.z) / Math.sqrt(l.power * l.reach + 1); const want = new Set([...lamps].sort((a, b) => a.rank - b.rank).slice(0, this.lamps.length));
    for (const l of this.lamps) { if (l.at && !want.has(l.at)) { l.k -= dt * 3.5; if (l.k <= 0 || !lamps.includes(l.at)) { l.at = null; l.k = 0; } } else if (l.at) { want.delete(l.at); l.k = Math.min(1, l.k + dt * 3.5); } }
    for (const l of this.lamps) { if (!l.at) { const n = want.values().next().value; if (n && !this.lamps.some((o) => o.at === n)) { want.delete(n); l.at = n; l.k = 0; } } const s = l.at; if (!s) { l.intensity = 0; continue; } if (dt > 0.5) l.k = 1; l.position.set(s.x, s.y, s.z); l.color.setRGB(...s.colour); l.distance = s.reach; l.intensity = s.power * l.k * this.dim * (s.flicker && !this.calm ? 1 - s.flicker * wave(t, s.x * 3 + s.z) : 1); }
    wet.uSky.value.setRGB(...m.sky).multiplyScalar(0.6 + m.ambient * 0.6); wet.uLamp.value.setRGB(...(m.key?.colour || [1, 0.7, 0.4])); air.uTime.value = t; air.uDim.value = this.dim; this.scene.background = f.color; this.draw();
  }
  draw() {
    const r = this.renderer, run = (m, to) => { this.quad.material = m; r.setRenderTarget(to); r.render(this.flat, this.eye); }; r.info.reset(); r.setRenderTarget(this.target); r.render(this.scene, this.camera);
    const auto = r.autoClear; r.autoClear = false; let from = this.target.texture, w = this.target.width, h = this.target.height; this.mips.forEach((m, i) => { const u = this.down.uniforms; u.t.value = from; u.px.value.set(1 / w, 1 / h); u.first.value = i ? 0 : 1; run(this.down, m); from = m.texture; w = m.width; h = m.height; });
    for (let i = this.mips.length - 1; i > 0; i--) { const u = this.up.uniforms, m = this.mips[i]; u.t.value = m.texture; u.px.value.set(1 / m.width, 1 / m.height); run(this.up, this.mips[i - 1]); }
    const u = this.last.uniforms; u.t.value = this.target.texture; u.b.value = this.mips[0].texture; u.uExposure.value = this.exposure * (this.bright ?? 1); u.uFade.value = this.fade; u.uTime.value = this.clock % 10; run(this.last, null); r.autoClear = auto;
  }
  dispose() { this.speck?.dispose(); for (const t of [this.target, ...this.mips, ...this.envs.values()]) t.dispose(); this.pm.dispose(); for (const m of [this.down, this.up, this.last]) m.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
const C = new THREE.Color(), wave = (t, s) => 0.5 + 0.28 * Math.sin(t * 9.1 + s) + 0.22 * Math.sin(t * 17.3 + s * 2.7);
