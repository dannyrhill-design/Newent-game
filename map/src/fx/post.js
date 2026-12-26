import * as THREE from 'three';
import { SAVED } from '../world/saved.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** Tileable 3D noise that shapes the drifting mist. */
function mistNoise() {
  const S = 32, r = Array.from({ length: S ** 3 }, () => Math.random()), d = new Uint8Array(S ** 3), at = (x, y, z, p) => r[((z % p) * S + (y % p)) * S + (x % p)];
  const oct = (x, y, z, p) => { const k = p / S, i = [x * k, y * k, z * k], f = i.map(Math.floor), t = i.map((v, n) => { const q = v - f[n]; return q * q * (3 - 2 * q); }); let s = 0; for (let c = 0; c < 8; c++) { const o = [c & 1, (c >> 1) & 1, c >> 2]; s += at(f[0] + o[0], f[1] + o[1], f[2] + o[2], p) * o.reduce((w, b, n) => w * (b ? t[n] : 1 - t[n]), 1); } return s; };
  for (let z = 0, o = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) d[o++] = 255 * (oct(x, y, z, 4) * 0.55 + oct(x, y, z, 8) * 0.3 + oct(x, y, z, 16) * 0.15);
  const t = new THREE.Data3DTexture(d, S, S, S); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/** Depth of the streets round you seen from one direction. Redrawn only as you move on. */
export class DepthView {
  constructor(size) {
    this.target = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
    this.texture = this.target.depthTexture; this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter;
    this.flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  }

  draw(renderer, scene, camera) {
    const old = scene.overrideMaterial, shadows = renderer.shadowMap.autoUpdate; scene.overrideMaterial = this.flat; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    scene.overrideMaterial = old; renderer.shadowMap.autoUpdate = shadows;
  }
}

export class Post {
  constructor(renderer, terrainTex, terrain) {
    this.renderer = renderer;
    this.u = {
      tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uTime: { value: 0 }, uFrame: { value: 0 },
      tNoise: { value: mistNoise() }, tTerrain: { value: terrainTex }, uTerrain: { value: new THREE.Vector3(terrain.cx, terrain.cz, terrain.half) }, tMoon: { value: null }, uMoonVP: { value: new THREE.Matrix4() }, uMoonDir: { value: new THREE.Vector3() },
      uMoon: { value: 1 }, uMist: { value: 1 }, uLamp: { value: [] }, uLampCol: { value: [] },
      uDawn: { value: 0 }, uFar: { value: 165 }, uHaze: { value: new THREE.Color() },
    };
    this.fog = new THREE.ShaderMaterial({ uniforms: this.u, defines: SAVED ? { STEPS: 28, FINE: 1 } : { STEPS: 28 }, vertexShader: VERT, depthTest: false, depthWrite: false, fragmentShader: /* glsl */`
      precision highp sampler3D; varying vec2 vUv;
      uniform sampler2D tDepth, tTerrain, tMoon; uniform sampler3D tNoise; uniform mat4 uInvVP, uMoonVP; uniform vec3 uEye, uMoonDir, uTerrain;
      uniform float uTime, uFrame, uMoon, uMist, uFar, uDawn; uniform vec3 uHaze; uniform vec4 uLamp[8]; uniform vec3 uLampCol[8];
      float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main(){
        float z = texture2D(tDepth, vUv).r; vec4 w = uInvVP * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec3 rd = w.xyz / w.w - uEye; float dist = length(rd); rd /= dist;
        // uDawn: how far the night has turned to day (fx/thaw.js)
        vec3 q_ = uEye + rd * dist; float far_ = z < 1. ? max(1. - exp(-pow(dist * .0024, 2.)), smoothstep(uFar * .55, uFar * .94, dist) * (1. - smoothstep(16., 32., q_.y - texture2D(tTerrain, (q_.xz - uTerrain.xy) / uTerrain.z * .5 + .5).r))) : 0.; vec4 fine_ = vec4(far_ * uHaze * (1. + .5 * pow(max(dot(rd, uMoonDir), 0.), 8.)), 1. - far_);
        if (uDawn >= 1.) { gl_FragColor = fine_; return; }
        #ifdef FINE // no mist on a summer's day: only the blue of distance, deepening to hide where the town ends. uMist 0 is a room high above it
        vec3 q = uEye + rd * dist; float far = z < 1. && uMist > 0. ? max(1. - exp(-pow(dist * .0024, 2.)), smoothstep(uFar * .55, uFar * .94, dist) * (1. - smoothstep(16., 32., q.y - texture2D(tTerrain, (q.xz - uTerrain.xy) / uTerrain.z * .5 + .5).r))) : 0.;
        gl_FragColor = vec4(far * uHaze * (1. + .5 * pow(max(dot(rd, uMoonDir), 0.), 8.)), 1. - far); return;
        #endif
        float tm = min(dist, 95.), T = 1., jit = ign(gl_FragCoord.xy + 5.588238 * mod(uFrame, 32.)), prev = 0.; vec3 S = vec3(0.);
        float mu = dot(rd, uMoonDir), g = .62, phase = .055 + .11 * (1. - g*g) / pow(1. + g*g - 2.*g*mu, 1.5);
        vec3 wind = vec3(uTime * .011, uTime * .0035, uTime * .006); float mean = 0.;
        for (int i = 0; i < STEPS; i++){
          float t = tm * pow((float(i) + jit) / float(STEPS), 1.7), dt = t - prev; prev = t; vec3 p = uEye + rd * t;
          vec2 tg = texture2D(tTerrain, (p.xz - uTerrain.xy) / uTerrain.z * .5 + .5).rg; float gy = tg.r, h = p.y - gy;
          float n = texture(tNoise, p * vec3(.035, .07, .035) + wind).r, n2 = texture(tNoise, p * vec3(.13, .26, .13) - wind * 2.7).r;
          float low = exp(-max(h, 0.) / 1.5) * smoothstep(.36, .72, n * .72 + n2 * .28) * clamp(exp(-gy * .12), .5, 1.35);
          float d = (.0085 + .15 * low + .022 * exp(-max(h, 0.) / 7.) * n) * uMist + smoothstep(-26., 0., tg.g) * .006 * exp(-max(h, 0.) / 14.);
          vec4 q = uMoonVP * vec4(p, 1.); q.xyz = q.xyz * .5 + .5; float lit = max(step(q.z - .0015, texture2D(tMoon, q.xy).r), step(.5, max(abs(q.x - .5), abs(q.y - .5))));
          vec3 L = vec3(.60, .74, 1.) * uMoon * (phase * lit + .012);
          float a = 1. - exp(-d * dt); S += T * a * L; T *= 1. - a; mean += d * dt;
        }
        mean /= max(tm, .1);
        // halos round the lamps, worked out exactly so they never look grainy
        for (int i = 0; i < 8; i++){ if (uLamp[i].w <= 0.) continue; vec3 c = uLamp[i].xyz - uEye; float b = dot(c, rd), hh = sqrt(max(dot(c, c) - b*b, .012)); float I = (atan((min(dist, 95.) - b) / hh) + atan(b / hh)) / hh; S += uLampCol[i] * uLamp[i].w * I * (.0035 + mean * .11) * mix(1., T, .6); }
        // the town is only built so far: before that, let it sink into the colour of the night behind it
        if (z < 1.) { vec3 p = uEye + rd * dist; float k = smoothstep(uFar * .5, uFar * .93, dist) * (1. - smoothstep(16., 32., p.y - texture2D(tTerrain, (p.xz - uTerrain.xy) / uTerrain.z * .5 + .5).r)), m = max(mu, 0.);
          vec3 night = mix(vec3(.020, .028, .045), vec3(.003, .005, .012), pow(max(rd.y, 0.), .45)) + vec3(.55, .6, .68) * (pow(m, 260.) * .55 + pow(m, 28.) * .045) * .7; S += T * k * night; T *= 1. - k; }
        gl_FragColor = mix(vec4(S, T), fine_, uDawn);
      }` });
    // the mist is worked out at half size and is grainy. `tidy` averages nearby samples, but only from surfaces at a similar
    // distance, still at half size; `blend` then lays it over the full picture, choosing in the same way among the nearest four
    const NEARBY = `
      varying vec2 vUv; uniform sampler2D tScene, tFog, tDepth; uniform vec2 uPx, uNF;
      float lin(vec2 u){ float z = texture2D(tDepth, u).r * 2. - 1.; return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - z * (uNF.y - uNF.x)); }
      vec4 wide(vec2 at){ vec4 f = vec4(0.); float k = 0., d = lin(at); vec2 base = (floor(at / uPx) + .5) * uPx;
        for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++){ vec2 u = base + vec2(x, y) * uPx; float w = exp(-abs(lin(u) - d) / (.04 * d + .02)) * exp(-dot(vec2(x, y), vec2(x, y)) * .22) + 1e-4; f += texture2D(tFog, u) * w; k += w; }
        return f / k; }`;
    const near = { tScene: { value: null }, tFog: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2(0.08, 900) } };
    this.tidy = new THREE.ShaderMaterial({ uniforms: { ...near, tFog: { value: null } }, vertexShader: VERT, depthTest: false, depthWrite: false, fragmentShader: `${NEARBY} void main(){ gl_FragColor = wide(vUv); }` });
    this.blend = new THREE.ShaderMaterial({ uniforms: near, vertexShader: VERT, depthTest: false, depthWrite: false, fragmentShader: `${NEARBY}
      void main(){
        vec2 p = vUv / uPx - .5, i = floor(p), t = p - i; vec4 f = vec4(0.); float k = 0., d = lin(vUv);
        for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++){ vec2 u = (i + vec2(x, y) + .5) * uPx; float w = (x == 0 ? 1. - t.x : t.x) * (y == 0 ? 1. - t.y : t.y) * exp(-abs(lin(u) - d) / (.04 * d + .02)); f += texture2D(tFog, u) * w; k += w; }
        if (k > .02) f /= k; else f = wide(vUv); // a twig that fell between all four: look further
        gl_FragColor = vec4(min(texture2D(tScene, vUv).rgb, vec3(40.)) * f.a + f.rgb, 1.);
      }` });
    this.final = new THREE.ShaderMaterial({ uniforms: { tColor: { value: null }, uTime: { value: 0 }, uExposure: { value: 2.1 }, uFade: { value: 0 }, uDread: { value: 0 }, uJoy: { value: 0 }, uWhite: { value: 0 }, uWarp: { value: 0 }, uTunnel: { value: 0 }, uTrip: { value: 0 }, uSink: { value: 0 }, uWide: { value: 1 } }, vertexShader: VERT, depthTest: false, depthWrite: false, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tColor; uniform float uTime, uExposure, uFade, uDread, uJoy, uWhite; // uJoy: the last scene's clear, bright colours in place of the night's grey ones
      vec3 aces(vec3 v){ v = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777) * v; vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * (a / b), 0., 1.); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      // teleporting (warp.js): the town wrung round its middle by uWarp, and a tunnel of light that spreads from the middle as uTunnel goes to 1 (uSink 1), and later opens on the new place from the middle as it goes back (uSink 0)
      uniform float uWarp, uTunnel, uTrip, uWide, uSink;
      vec3 tunnel(vec2 p){
        float r = length(p) + .001, a = atan(p.y, p.x), l = log(r), far = smoothstep(.015, .2, r);
        float b1 = .5 + .5 * sin(5. * a + 6. * l - uTrip * 9.), b2 = .5 + .5 * sin(-3. * a + 9. * l - uTrip * 13. + 1.6 * sin(2. * a + uTrip * 2.));
        vec2 g = vec2(a / 6.2832 * 60., l * 3.5 - uTrip * 9.), id = floor(g), f = fract(g) - .5; id.x = mod(id.x, 60.); float s = step(.8, h(id)) * smoothstep(.22, 0., abs(f.x)) * smoothstep(.5, 0., abs(f.y));
        vec3 v = vec3(.010, .016, .05) + vec3(1., .5, .1) * (pow(b1, 5.) * .5 + pow(b2, 8.) * .4) + vec3(.12, .25, .8) * pow(1. - b1, 3.) * .28 + vec3(1., .88, .66) * s * .9;
        return v * far * smoothstep(1.5, .35, r) + vec3(1., .78, .45) * (exp(-r * 11.) * 1.2 + exp(-r * 3.) * .12);
      }
      void main(){
        vec2 c = vUv - .5, uv = vUv, q = c * vec2(uWide, 1.); float r = dot(c, c), ab = (.0016 + .006 * uDread + .05 * uWarp) * r, qr = length(q);
        if (uWarp > 0.) { float t = uWarp * 3.4 * exp(-qr * 2.4), cs = cos(t), sn = sin(t); uv = clamp(mat2(cs, sn, -sn, cs) * q * (1. - .35 * uWarp * exp(-qr * 2.)) / vec2(uWide, 1.) + .5, .001, .999); }
        vec3 col = vec3(texture2D(tColor, uv + c * ab * 4.).r, texture2D(tColor, uv).g, texture2D(tColor, uv - c * ab * 4.).b) * uExposure;
        col *= 1. - r * (1.05 * (1. - .7 * uJoy) + uDread); col = aces(col); float l = dot(col, vec3(.2126, .7152, .0722));
        col = mix(vec3(l), col, .84 + .2 * uJoy - .4 * uDread); col = max(mix(col, col * vec3(.93, 1.0, 1.07), smoothstep(.35, .0, l) * (1. - uJoy)), 0.);
        if (uWarp > 0.) col = mix(col, l * vec3(1.5, .95, .45), .55 * uWarp) + vec3(.9, .45, .1) * uWarp * .12 * smoothstep(.1, .9, qr);
        if (uTunnel > 0.) { float e = mix(-.4, 1.3, abs(uTunnel - 1. + uSink)), m = abs(uSink - smoothstep(e, e + .3, qr + .035 * sin(5. * atan(q.y, q.x) + uTrip * 8.))); col = mix(col, tunnel(q), m) + vec3(1., .62, .2) * m * (1. - m) * 2.2; }
        col = mix(col, vec3(.060, .072, .088), uFade); col = mix(col, vec3(1., .985, .95), uWhite); col = pow(col, vec3(1. / 2.2)); col += (h(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .028 * (1. - .6 * uJoy);
        gl_FragColor = vec4(col, 1.);
      }` });
    this.quad = new FullScreenQuad();
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.7, 0.75);
  }

  configure({ steps, samples }) { this.fog.defines.STEPS = steps; this.fog.needsUpdate = true; this.samples = samples; }

  setSize(w, h) {
    for (const t of [this.scene, this.half, this.fine, this.mix]) t?.dispose();
    const o = { type: THREE.HalfFloatType };
    this.scene = new THREE.WebGLRenderTarget(w, h, { ...o, samples: this.samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    this.half = new THREE.WebGLRenderTarget(hw, hh, { ...o, depthBuffer: false }); this.fine = new THREE.WebGLRenderTarget(hw, hh, { ...o, depthBuffer: false }); this.mix = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
    this.blend.uniforms.uPx.value.set(1 / hw, 1 / hh); this.bloom.setSize(w, h); this.final.uniforms.uWide.value = w / h;
  }

  pass(material, target) { this.quad.material = material; this.renderer.setRenderTarget(target); this.quad.render(this.renderer); }

  /** A scene with no town and no mist in it, given the same finish. */
  portrait(scene, camera, time) {
    const R = this.renderer, b = this.blend.uniforms; this.clear ??= Object.assign(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1), { needsUpdate: true });
    R.setRenderTarget(this.scene); R.clear(); R.render(scene, camera); b.tDepth.value = this.scene.depthTexture; b.tScene.value = this.scene.texture; b.tFog.value = this.clear; this.pass(this.blend, this.mix);
    this.bloom.render(R, null, this.mix, 0, false); this.final.uniforms.tColor.value = this.mix.texture; this.final.uniforms.uTime.value = time; this.pass(this.final, null);
  }

  render(scene, camera) {
    const R = this.renderer, u = this.u;
    R.setRenderTarget(this.scene); R.clear(); R.render(scene, camera);
    u.tDepth.value = this.scene.depthTexture; u.uEye.value.copy(camera.position); u.uInvVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uFrame.value++;
    this.pass(this.fog, this.half);
    this.blend.uniforms.tDepth.value = this.scene.depthTexture; this.blend.uniforms.tScene.value = this.scene.texture; this.tidy.uniforms.tFog.value = this.half.texture; this.pass(this.tidy, this.fine); this.blend.uniforms.tFog.value = this.fine.texture; this.pass(this.blend, this.mix);
    this.bloom.render(R, null, this.mix, 0, false);
    this.final.uniforms.tColor.value = this.mix.texture; this.final.uniforms.uTime.value = u.uTime.value; this.pass(this.final, null);
  }
}
