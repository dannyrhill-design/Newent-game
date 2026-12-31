import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MIDDLE as CENTRE, OUTLINE, past } from '../world/area.js';
import { Finale } from './finale.js';
import { DAY_SKY, noon } from './sky.js';
import { FILM, stages } from '../world/film.js';

const S = 0.0165, TALL = 1.5; // how much smaller the model is than the town; its heights are drawn up a little
const GLASS = 5.2, MIDDLE = 2.0, FLOOR = Math.sqrt(GLASS * GLASS - MIDDLE * MIDDLE) - 0.02;
const [CX, CZ] = CENTRE, SUN = new THREE.Vector3(-0.60, 0.70, 0.38).normalize();
export const HIGH = 55, BACK = 14; // metres above and behind the player where the view crosses from the model to the town
const FLIGHT = 4.8; // with the landing in main.js, as long as the announcement

export const noise = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export function canvas(w, h, draw) { const c = document.createElement('canvas'), k = canvas.finer, g = c.getContext('2d'); c.width = w * k; c.height = h * k; if (k !== 1) g.scale(k, k); draw(g); return c; }
canvas.finer = 1; // more than that only for tools/export-train.html
export function picture(c, more = {}) { return Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }, more); }

/** Triangles with colours and pictures on them, gathered into one piece. */
export class Heap {
  constructor() { this.pos = []; this.uv = []; this.col = []; }
  tri(a, b, c, uv, tint) { this.pos.push(...a, ...b, ...c); this.uv.push(...uv); for (let i = 0; i < 3; i++) this.col.push(...tint); }
  quad(a, b, c, d, u, v, tint) { this.tri(a, b, c, [0, 0, u, 0, u, v], tint); this.tri(a, c, d, [0, 0, u, v, 0, v], tint); }
  mesh(material) { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', this.pos, 3], ['uv', this.uv, 2], ['color', this.col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.computeVertexNormals(); const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m; }
}

/** Lines of `glsl` put in front of one of three's own includes. */
const into = (text, include, glsl) => { const at = `#include <${include}>`; if (!text.includes(at)) throw new Error(`No ${include} in the shader`); return text.replace(at, `${glsl}\n${at}`); };

/** Where a place in the model is, and how soon the ruin, or the dark, reaches it. */
const FRONT = /* glsl */`
  varying vec3 vT_; uniform float uRot, uGlobe;
  float r1_(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float r2_(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(r1_(i), r1_(i+vec3(1,0,0)), f.x), mix(r1_(i+vec3(0,1,0)), r1_(i+vec3(1,1,0)), f.x), f.y), mix(mix(r1_(i+vec3(0,0,1)), r1_(i+vec3(1,0,1)), f.x), mix(r1_(i+vec3(0,1,1)), r1_(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float rot_(){ return uRot * 1.62 - .02 - (1.05 * max(0., 1. - length(vT_.xz) / ${FLOOR.toFixed(3)}) + .34 * r2_(vT_ * 1.7) + .15 * r2_(vT_ * 9.) + .06 * r2_(vT_ * 46.)); } // above nought once it is ruined, from the glass inwards
  float gone_(){ float r = length(vT_.xz); return r < ${FLOOR.toFixed(3)} ? -1. : uGlobe * 1.5 - .02 - (1. - pow(clamp((r - ${FLOOR.toFixed(3)}) / 72., 0., 1.), .28)) - .3 * r2_(vT_ * .8) - .1 * r2_(vT_ * 7.); }`; // the country round about, from the horizon inwards

/**
 * What you see before the game begins: the whole town as a model, with two looks in it. One is Newent in full sunlight,
 * with fields to the horizon; the other is the ruin in the snow, in a globe that stands in a dark room. `look` sets how far
 * it is from one to the other, and `play` runs the film that goes all the way (its times are in world/film.js).
 * Going out flies the view through the glass and down towards where you will be standing.
 */
export class Title {
  /**
   * `buildings`: { pts: four corners with the front first, y, eaves, ridge, wall, roof }; `trees`: { x, z, h, fir };
   * `lamps`: { x, z }; `home`: { x, z, yaw }. `ruin`, `sun`: which of the two looks to build, and `low`: for phones, everything lighter.
   * Any number can be made, one after another.
   */
  constructor({ terrain, buildings, trees, lamps, home, mats, renderer, ruin = true, sun = true, low = false }) {
    this.on = true; this.t = -1; this.home = home; this.fade = 0; this.film = null; this.aside = 1; this.back = 1; this.low = low;
    this.u = { uRot: { value: 1 }, uGlobe: { value: 1 }, uSky: { value: 0 }, uPetals: { value: 0 }, uDim: { value: 1 } };
    const s = (this.scene = new THREE.Scene()); s.background = new THREE.Color(0.0016, 0.0019, 0.0028); s.fog = new THREE.FogExp2(0x9fb9d4, 0);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.03, 130);
    const env = new THREE.PMREMGenerator(renderer); this.env = env.fromScene(new RoomEnvironment(), 0.04); env.dispose(); s.environment = this.env.texture;
    this.level = (x, z) => { const r = Math.hypot(x - CX, z - CZ) * S; return terrain.height(x, z) * mix(1, 0, smooth(4.4, FLOOR, r)); };
    this.at = (x, y, z) => new THREE.Vector3((x - CX) * S, y * TALL * S, (z - CZ) * S);
    this.lights(); s.add((this.inside = new THREE.Group())); this.room(mats);
    /** What belongs to the ruined town, what belongs to the sunny one, and the glass. */
    s.add((this.ruined = new THREE.Group()), (this.sunny = new THREE.Group())); this.panes = [];
    if (ruin) { this.ground(terrain, lamps); this.town(buildings); this.woods(terrain, trees); this.sparks(terrain, lamps); this.turning(this.ruined, false); } if (sun) this.morning({ terrain, buildings, trees, renderer }); this.halves = { ruin, sun };
    this.glass(); this.snow(); this.look(ruin ? 1 : 0, 1);
  }

  /**
   * How it stands. `rot`: 0 for sunny and clean, 1 for snowy and ruined. `globe`: 0 for open country round the town, 1 for
   * the glass, the stand and the dark room.
   */
  look(rot, globe) {
    const { u, halves, sun, moon, sky, door, scene } = this; if (!halves.sun) rot = 1; if (!halves.ruin) rot = 0; this.rot = rot; this.globe = globe; u.uRot.value = rot; u.uGlobe.value = globe; u.uSky.value = 1 - smooth(0.05, 0.85, globe);
    const day = 1 - smooth(0, 0.8, rot), night = smooth(0.15, 1, rot); this.exposure = 1.55 * (4.4 / 1.55) ** rot; this.joy = 1 - rot; const even = 4.4 / this.exposure; // what is outside the glass looks the same however bright the town is
    const was = [this.ruined.visible, this.sunny.visible]; this.ruined.visible = rot > 0; this.sunny.visible = rot < 1; this.inside.visible = globe > 0; if (was[0] !== this.ruined.visible || was[1] !== this.sunny.visible) sun.shadow.needsUpdate = moon.shadow.needsUpdate = true;
    sun.intensity = 3.3 * day; sky.color.setRGB(0.62, 0.78, 1); sky.groundColor.setRGB(0.3, 0.36, 0.2); sky.intensity = 1.5 * day; moon.intensity = 0.62 * night; this.gloom.intensity = 0.1 * night; door.intensity = 85 * globe * mix(0.35 * even, 1, rot);
    scene.environmentIntensity = 0.05 * even * mix(0.6, 1, globe); scene.fog.density = 0.0235 * u.uSky.value; u.uDim.value = even * globe; this.lit = even * (1 - u.uSky.value) ** 2; for (const m of this.dull) { m.color.copy(m.userData.color).multiplyScalar(mix(0.05, 1, rot)); m.specularIntensity = mix(0.02, 1, rot ** 2); if (m.userData.coat) m.clearcoat = Math.max(0.01, m.userData.coat * rot ** 2); } // the sun does not reach the room
    this.lamplight = night; if (this.land) this.land.material.emissiveIntensity = 0.5 * night;
  }

  lights() {
    const shade = (l) => { l.castShadow = true; const n = this.low ? 2048 : 4096; l.shadow.mapSize.set(n, n); Object.assign(l.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 }); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; return l; };
    const moon = (this.moon = shade(new THREE.DirectionalLight(0xa9c1ff, 0.62))), sun = (this.sun = shade(new THREE.DirectionalLight(0xfff0d6, 0))); moon.position.set(6, 9, -5); sun.position.copy(SUN).multiplyScalar(12);
    const door = (this.door = new THREE.SpotLight(0xffa25a, 85, 0, 0.6, 0.9, 1.8)); door.position.set(-13, 7, 7); door.target.position.set(0, 0, 0);
    this.scene.add(moon, moon.target, sun, sun.target, door, door.target, (this.gloom = new THREE.HemisphereLight(0x6f86b4, 0x2a1a10, 0.10)), (this.sky = new THREE.HemisphereLight(0xbcd8ff, 0x6b5a3a, 0)));
  }

  /** The same town on a fine morning: the ground, houses and trees of the last scene, made small, with the country round it and the sky. */
  morning({ terrain, buildings, trees, renderer }) {
    const g = this.sunny, day = Object.assign(Object.create(Finale.prototype), { low: this.low, calm: true, terrain, renderer, scene: new THREE.Group(), sky: { ...noon(), uSun: { value: SUN.clone() } } });
    day.low = true; day.ground([]); day.town(buildings); day.water(); day.low = this.low; day.woods(trees); this.day = day; // from this far off the lighter ground is as good
    const m = day.scene; m.scale.set(S, S * TALL, S); m.position.set(-CX * S, 0, -CZ * S); g.add(m); this.turning(g, true);
    const w = day.lake.material; w.uniforms = { ...w.uniforms, ...this.u }; w.vertexShader = `varying vec3 vW, vT_; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vW = vec3(position.x, ${terrain.lake.y.toFixed(3)}, position.z); vT_ = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
    const eye = `(cameraPosition * vec3(${(1 / S).toFixed(4)}, ${(1 / (S * TALL)).toFixed(4)}, ${(1 / S).toFixed(4)}) + vec3(${CX.toFixed(1)}, 0., ${CZ.toFixed(1)}))`; w.fragmentShader = w.fragmentShader.replace(/cameraPosition/g, eye).replace('pow(d * .00042, 2.)', 'pow(d * .00042, 2.) * uSky').replace('varying vec3 vW;', `varying vec3 vW; uniform float uSky; ${FRONT}`).replace('void main(){', 'void main(){ if (rot_() > 0.) discard;'); w.needsUpdate = true;
    const dome = (this.dome = new THREE.Mesh(new THREE.SphereGeometry(118, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { ...day.sky, uSky: this.u.uSky }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `${DAY_SKY} varying vec3 vD; uniform float uSky; void main(){ gl_FragColor = vec4(sky_(normalize(vD), 0.), uSky); }` }))); dome.renderOrder = -30; dome.frustumCulled = false; g.add(dome);
  }

  /** Give every material in a half the front that passes over it: `sunny` things go as it comes, the others appear, with a line of frost between. */
  turning(half, sunny) {
    let n = 0; half.traverse((o) => { const m = o.material; if (!m?.isMeshLambertMaterial && !m?.isMeshStandardMaterial) return; if (m.userData.turned) return; m.userData.turned = true; const before = m.onBeforeCompile, key = `title-${sunny ? 'sun' : 'ruin'}-${n++}`; m.customProgramCacheKey = () => key;
      m.onBeforeCompile = (s, r) => {
        before?.call(m, s, r); Object.assign(s.uniforms, this.u); s.vertexShader = `varying vec3 vT_; uniform float uGlobe;\n${s.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
          { vec4 w_ = vec4(transformed, 1.); float foot_ = 0.;
          #ifdef USE_INSTANCING
            w_ = instanceMatrix * w_; foot_ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).y;
          #endif
          w_ = modelMatrix * w_;
          ${sunny ? `
          #ifndef USE_INSTANCING
            foot_ = w_.y;
          #endif
          w_.y -= foot_ * uGlobe * smoothstep(4.4, ${FLOOR.toFixed(3)}, length(w_.xz)); // the ground comes level at the rim, for the glass to stand on` : ''}
          vT_ = w_.xyz; mvPosition = viewMatrix * w_; gl_Position = projectionMatrix * mvPosition; }`);
        s.fragmentShader = into(`${FRONT}\n${s.fragmentShader}`.replace('void main() {', `void main() { float turn_ = rot_(); if (${sunny ? 'turn_ > 0. || gone_() > 0.' : 'turn_ <= 0. && uRot < 1.'}) discard;`), 'opaque_fragment', `outgoingLight += (vec3(.45, .72, 1.) * smoothstep(${sunny ? '-.045, 0.' : '.07, 0.'}, turn_) * step(.001, uRot) * step(uRot, .999)${sunny ? ' + vec3(1., .62, .25) * smoothstep(-.05, 0., gone_()) * step(.001, uGlobe) * .8' : ''}) * .55;`);
      }; m.needsUpdate = true; });
  }

  /** The table, the stand, and the lights of a room that is far too big, out of focus. */
  room(mats) {
    const s = this.inside, grain = (t, u, v) => Object.assign(t.clone(), { repeat: new THREE.Vector2(u, v), needsUpdate: true });
    const table = new THREE.Mesh(new THREE.CircleGeometry(34, 64).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: grain(mats.darkwood.map, 9, 9), normalMap: grain(mats.darkwood.normalMap, 9, 9), normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.5, color: 0x7a4f34 })); table.position.y = -2.3; table.receiveShadow = true; s.add(table);
    const turned = [[4.98, 0.10], [5.1, 0.02], [5.12, -0.12], [5.02, -0.2], [4.9, -0.26], [4.92, -0.5], [5.05, -0.95], [5.35, -1.35], [5.75, -1.6], [5.9, -1.72], [5.92, -1.95], [5.8, -2.1], [5.95, -2.18], [5.95, -2.3]].map(([x, y]) => new THREE.Vector2(x, y));
    const stand = new THREE.Mesh(new THREE.LatheGeometry(turned, 160), new THREE.MeshPhysicalMaterial({ map: grain(mats.darkwood.map, 14, 1), roughness: 0.38, color: 0xb5683c, envMapIntensity: 3, clearcoat: 0.7, clearcoatRoughness: 0.25, side: THREE.DoubleSide })); stand.castShadow = stand.receiveShadow = true;
    const brass = new THREE.MeshStandardMaterial({ color: 0xc79a4b, metalness: 1, roughness: 0.32, envMapIntensity: 9 }), ring = new THREE.Mesh(new THREE.TorusGeometry(4.97, 0.055, 12, 200).rotateX(Math.PI / 2), brass); ring.position.y = 0.1; s.add(stand, ring); this.dull = [table.material, stand.material]; for (const m of this.dull) { m.userData.color = m.color.clone(); m.userData.coat = m.clearcoat; }
    const face = canvas(1024, 256, (g) => { const k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, '#d6ab5c'); k.addColorStop(0.5, '#b3873d'); k.addColorStop(1, '#8a6228'); g.fillStyle = k; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#4a3110'; g.lineWidth = 5; g.strokeRect(20, 20, 984, 216); g.fillStyle = '#2b1b07'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '128px Palatino, "Palatino Linotype", Georgia, serif'; g.letterSpacing = '34px'; g.fillText('NEWENT', 529, 136); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20, 14, 4, ${0.10 * noise(i, 3)})`; g.fillRect(noise(i) * 1024, noise(i, 1) * 256, 1 + 40 * noise(i, 2), 1); } });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.3, 0.62, 40, 1, true, -0.25, 0.5), new THREE.MeshStandardMaterial({ map: picture(face), metalness: 0.75, roughness: 0.4, envMapIntensity: 6, emissive: 0xffffff, emissiveMap: picture(face), emissiveIntensity: 0.012 })); plate.position.y = -0.82; s.add(plate);
    const blur = picture(canvas(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of [[0, 0.8], [0.7, 0.75], [0.86, 0.4], [1, 0]]) k.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }));
    const pane = picture(canvas(128, 192, (g) => { const k = canvas.finer; Object.assign(g, { shadowColor: '#fff', shadowBlur: 24 * k, shadowOffsetX: 300 * k, fillStyle: '#fff' }); g.fillRect(-270, 30, 68, 132); /* only its shadow is seen: Safari can't blur a canvas in any other way */ }));
    const lamp = (map, x, y, z, w, h, c, k) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(c[0] * k, c[1] * k, c[2] * k) })); o.position.set(x, y, z); o.scale.set(w, h, 1); o.renderOrder = -20; s.add(o); return o; };
    this.panels = [lamp(pane, -15, 5.5, -34, 13, 22, [1, 0.5, 0.17], 0.05), lamp(pane, 23, 9, -36, 9, 14, [0.34, 0.5, 0.9], 0.05), lamp(pane, 31, 9, -34, 9, 14, [0.34, 0.5, 0.9], 0.04)]; for (const o of this.panels) o.userData.color = o.material.color.clone();
    this.fairy = Array.from({ length: 13 }, (_, i) => { const u = i / 12; const o = lamp(blur, -9 + 30 * u, 11 - 9 * u * (1 - u) + noise(i) * 0.7, -30, 1.5, 1.5, [1, 1, 1], 1); o.userData = i % 2 ? [0.9, 0.62, 0.2] : [0.95, 0.24, 0.1]; return o; });
  }

  /** The snowy floor of the globe, with the streets, the lake and the light of the lamps painted on. */
  ground(terrain, lamps) {
    const N = 2048, W = (2 * FLOOR) / S, k = N / W, X = (x) => (x - CX + W / 2) * k, Z = (z) => (z - CZ + W / 2) * k, { data } = terrain, WIDE = { secondary: 8.5, tertiary: 7.5, residential: 6.5, unclassified: 6, service: 4 };
    const trace = (g, pts, close) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); if (close) g.closePath(); };
    const paint = canvas(N, N, (g) => {
      g.fillStyle = '#c9d3e2'; g.fillRect(0, 0, N, N); g.lineJoin = g.lineCap = 'round';
      for (let i = 0; i < 9000; i++) { const r = 2 + 16 * noise(i, 2) ** 2; g.fillStyle = noise(i, 3) > 0.45 ? `rgba(233, 240, 250, ${0.25 * noise(i, 4)})` : `rgba(74, 82, 66, ${0.22 * noise(i, 4)})`; g.beginPath(); g.ellipse(noise(i) * N, noise(i, 1) * N, r, r * 0.6, noise(i, 5) * 3, 0, 7); g.fill(); }
      for (const a of data.areas) if (/park|cemetery|grave|wood|grass|pitch|recreation/.test(a.cls)) { trace(g, a.pts, true); g.fillStyle = 'rgba(96, 112, 88, .28)'; g.fill(); }
      g.strokeStyle = '#33424e'; g.lineWidth = 2.6 * k; for (const p of data.streams) { trace(g, p); g.stroke(); }
      for (const [extra, c] of [[4.2, '#aeb6c2'], [0, '#59606b'], [-5, 'rgba(150, 160, 174, .5)']]) for (const r of data.roads) { const w = WIDE[r.cls]; if (!w || w + extra < 1) continue; trace(g, r.pts); g.strokeStyle = c; g.lineWidth = (w + extra) * k; g.stroke(); }
      g.strokeStyle = 'rgba(112, 108, 100, .75)'; g.lineWidth = 1.5 * k; for (const p of data.paths) { trace(g, p); g.stroke(); }
      for (const l of data.lakes) { trace(g, l.pts, true); g.fillStyle = '#1b2830'; g.strokeStyle = '#6d6a5c'; g.lineWidth = 3 * k; g.stroke(); g.fill(); }
    });
    const glow = canvas(N / 2, N / 2, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, N / 2, N / 2); g.globalCompositeOperation = 'lighter'; g.scale(0.5, 0.5); for (const l of lamps) { const x = X(l.x), z = Z(l.z), r = 17 * k, c = g.createRadialGradient(x, z, 0, x, z, r); c.addColorStop(0, 'rgba(255, 158, 74, .9)'); c.addColorStop(0.3, 'rgba(255, 140, 60, .32)'); c.addColorStop(1, 'rgba(255, 130, 50, 0)'); g.fillStyle = c; g.fillRect(x - r, z - r, 2 * r, 2 * r); } });
    const rings = 150, turns = 300, pos = [], uv = [], index = [], lake = terrain.lake;
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= turns; j++) { const r = (FLOOR * i) / rings, a = (j / turns) * Math.PI * 2, px = Math.cos(a) * r, pz = Math.sin(a) * r, x = px / S + CX, z = pz / S + CZ; pos.push(px, this.level(x, z) * TALL * S, pz); uv.push(px / (2 * FLOOR) + 0.5, 0.5 - pz / (2 * FLOOR)); }
    for (let i = 0; i < rings; i++) for (let j = 0; j < turns; j++) { const a = i * (turns + 1) + j, b = a + turns + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
    const land = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: picture(paint), roughness: 0.85, emissive: 0xffffff, emissiveMap: picture(glow), emissiveIntensity: 0.5 })); land.receiveShadow = true; this.ruined.add((this.land = land));
    if (lake) { const shape = new THREE.Shape(lake.pts.map(([x, z]) => new THREE.Vector2((x - CX) * S, -(z - CZ) * S))), water = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0c1a20, roughness: 0.16, metalness: 0.1, envMapIntensity: 5 })); water.position.y = lake.y * TALL * S + 0.004; water.receiveShadow = true; this.ruined.add(water); }
  }

  town(buildings) {
    const wall = canvas(128, 128, (g) => { g.fillStyle = '#e8e4da'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(40, 34, 26, ${0.16 * noise(i, 9)})`; g.fillRect(noise(i, 7) * 128, noise(i, 8) * 128, 9, 2); } g.fillStyle = '#d9d8d2'; g.fillRect(40, 30, 48, 62); g.fillStyle = '#10151b'; g.fillRect(45, 35, 17, 24); g.fillRect(66, 35, 17, 24); g.fillRect(45, 63, 17, 24); g.fillRect(66, 63, 17, 24); g.fillStyle = '#f3f6fb'; g.fillRect(36, 92, 56, 5); });
    const roof = canvas(256, 256, (g) => { g.fillStyle = '#e4ebf5'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { const y = Math.floor(noise(i, 11) * 32) * 8; g.fillStyle = `rgba(82, 58, 50, ${0.12 + 0.4 * noise(i, 12)})`; g.fillRect(noise(i, 13) * 256, y, 8 + 34 * noise(i, 14) ** 2, 7); } });
    const repeat = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }, walls = new Heap(), roofs = new Heap(), at = (p, y) => this.at(p[0], y, p[1]).toArray();
    for (const b of buildings) {
      const [p, q, r, t] = b.pts, long = Math.hypot(q[0] - p[0], q[1] - p[1]), deep = Math.hypot(t[0] - p[0], t[1] - p[1]), y0 = b.y - 2, e = b.y + b.eaves, top = e + b.ridge, u = Math.max(1, Math.round(long / 3)), v = (e - y0) / 2.75, side = Math.max(1, Math.round(deep / 4)), c = b.wall;
      if (Math.hypot(p[0] - CX, p[1] - CZ) * S > FLOOR - 0.1) continue;
      for (const [a, d, n] of [[q, p, u], [t, r, u], [p, t, side], [r, q, side]]) walls.quad(at(a, y0), at(d, y0), at(d, e), at(a, e), n, v, c);
      const mid = (a, d, k = 0.5) => [mix(a[0], d[0], k), mix(a[1], d[1], k)], over = 0.35, ends = over / long;
      if (b.ridge > 0) {
        const m0 = mid(p, t), m1 = mid(q, r), k = b.roof; walls.tri(at(p, e), at(t, e), at(m0, top), [0.02, 0.02, 0.2, 0.02, 0.1, 0.1], c); walls.tri(at(r, e), at(q, e), at(m1, top), [0.02, 0.02, 0.2, 0.02, 0.1, 0.1], c);
        const out = (a, d, z) => mid(mid(a, d, -ends), mid(z[0], z[1], -ends), 0), M0 = mid(m0, m1, -ends), M1 = mid(m0, m1, 1 + ends), P = out(p, q, [t, r]), Q = mid(p, q, 1 + ends), R = mid(t, r, 1 + ends), T = mid(t, r, -ends), low = e - 0.15, n = long / 7, w = deep / 9;
        roofs.quad(at(Q, low), at(P, low), at(M0, top), at(M1, top), n, w, k); roofs.quad(at(T, low), at(R, low), at(M1, top), at(M0, top), n, w, k);
      } else if (b.ridge < 0) { const m = mid(mid(p, q), mid(t, r)), peak = e - b.ridge; for (const [a, d] of [[q, p], [t, r], [p, t], [r, q]]) roofs.tri(at(a, e), at(d, e), at(m, peak), [0, 0, 0.5, 0, 0.25, 1], b.roof); } // a spire
      else roofs.quad(at(q, e), at(p, e), at(t, e), at(r, e), long / 7, deep / 7, b.roof);
    }
    this.ruined.add(walls.mesh(new THREE.MeshStandardMaterial({ map: picture(wall, repeat), vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })), roofs.mesh(new THREE.MeshStandardMaterial({ map: picture(roof, repeat), vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })));
  }

  woods(terrain, trees) {
    const bare = picture(canvas(256, 256, (g) => { g.lineCap = 'round'; const limb = (x, y, a, l, w, n) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.strokeStyle = n > 3 ? '#5d5148' : n % 2 ? '#a4a9b4' : '#d5ddea'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (n) for (let i = 0; i < 3; i++) limb(X, Y, a + (i - 1) * 0.52 + (noise(X, Y + i) - 0.5) * 0.5, l * (0.66 + 0.2 * noise(Y, i)), Math.max(1.6, w * 0.62), n - 1); }; limb(128, 254, -Math.PI / 2, 62, 11, 5); }));
    const all = trees.slice(); for (let i = 0; all.length < 5200 && i < 5200; i++) { const a = noise(i, 21) * Math.PI * 2, r = Math.sqrt(mix(0.55, 1, noise(i, 22))) * (FLOOR - 0.09), x = (Math.cos(a) * r) / S + CX, z = (Math.sin(a) * r) / S + CZ; if (past(x, z) > 3) all.push({ x, z, h: 5 + 7 * noise(i, 23), fir: noise(i, 24) > 0.62 }); } // woods between the last houses and the glass
    const cross = new Heap(), white = [1, 1, 1]; for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) { const c = Math.cos(a) * 0.5, d = Math.sin(a) * 0.5; cross.quad([-c, 0, -d], [c, 0, d], [c, 1, d], [-c, 1, -d], 1, 1, white); }
    const leafless = cross.mesh(new THREE.MeshStandardMaterial({ map: bare, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1 })).geometry, m = leafless.attributes.normal; for (let i = 0; i < m.count; i++) m.setXYZ(i, 0, 1, 0);
    const spire = new Heap(); for (const [y, r, h] of [[0.1, 0.24, 0.5], [0.36, 0.18, 0.4], [0.6, 0.11, 0.4]]) for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.2832, b = ((i + 1) / 7) * 6.2832, c = i % 3 ? [0.10, 0.15, 0.13] : [0.42, 0.5, 0.56]; spire.tri([Math.cos(b) * r, y, Math.sin(b) * r], [Math.cos(a) * r, y, Math.sin(a) * r], [0, y + h, 0], [0, 0, 0, 0, 0, 0], c); }
    const fir = spire.mesh(null).geometry, M = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const [geometry, material, list] of [[leafless, new THREE.MeshStandardMaterial({ map: bare, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1, emissive: 0x9fb2d4, emissiveMap: bare, emissiveIntensity: 0.05 }), all.filter((t) => !t.fir)], [fir, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), all.filter((t) => t.fir)]]) {
      const o = new THREE.InstancedMesh(geometry, material, list.length); list.forEach((t, i) => o.setMatrixAt(i, M.compose(this.at(t.x, this.level(t.x, t.z) - 0.2, t.z), turn.setFromAxisAngle(up, noise(t.x, t.z) * 6), new THREE.Vector3(t.h * S * 1.05, t.h * S * 1.25, t.h * S * 1.05)))); o.castShadow = true; o.frustumCulled = false; this.ruined.add(o);
    }
  }

  /** Points of light: the street lamps, and the orbs at the lake. */
  sparks(terrain, lamps) {
    const pos = [], col = [], seed = []; for (const l of lamps) { pos.push(...this.at(l.x, this.level(l.x, l.z) + 4, l.z).toArray()); col.push(1, 0.55, 0.22); seed.push(noise(l.x, l.z)); }
    const { lake } = terrain; if (lake) for (let i = 0; i < 46; i++) { const x = mix(lake.x0 - 14, lake.x1 + 14, noise(i, 31)), z = mix(lake.z0 - 14, lake.z1 + 14, noise(i, 32)); pos.push(...this.at(x, lake.y + 2 + 3 * noise(i, 33), z).toArray()); col.push(...[[0.2, 1, 0.3], [1, 0.42, 0.1], [0.75, 1, 0.5]][i % 3]); seed.push(-1 - noise(i, 34)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
    this.dots = { uTime: { value: 0 }, uScale: { value: 800 }, uOn: { value: 1 } };
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.dots, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float seed; attribute vec3 color; varying vec3 vC; uniform float uTime, uScale, uOn;
      void main(){ vec3 p = position; float k = 1.; if (seed < 0.) { p += .05 * vec3(sin(uTime * .5 + seed * 40.), .5 * sin(uTime * .8 + seed * 70.), cos(uTime * .43 + seed * 55.)); k = .6 + .4 * sin(uTime * 1.3 + seed * 90.); }
      vec4 v = viewMatrix * vec4(p, 1.); float s = uScale * .075 / -v.z; gl_PointSize = clamp(s, 2.5, 90.); vC = color * k * 1.5 * uOn * min(1., s * s / 6.25); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vC * (pow(1. - d, 3.) + .9 * smoothstep(.30, .12, d)), 1.); }' })); o.frustumCulled = false; o.renderOrder = 2; this.ruined.add(o);
  }

  glass() {
    const g = new THREE.SphereGeometry(GLASS, 128, 96);     for (const [side, back, order] of [[THREE.BackSide, 1, 1], [THREE.FrontSide, 0, 8]]) {
      const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uBack: { value: back }, uGlobe: this.u.uGlobe, uDim: this.u.uDim }, side, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vP, vN; void main(){ vN = normal; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: `
        varying vec3 vP, vN; uniform float uBack, uGlobe, uDim;
        // a window or a doorway, seen bent in the glass: how far a direction falls inside a rectangle
        float box(vec3 d, vec3 c, float w, float h, float soft){ vec3 f = normalize(c), r = normalize(cross(vec3(0., 1., 0.), f)), u = cross(f, r); float z = dot(d, f); if (z <= 0.) return 0.; vec2 q = vec2(dot(d, r), dot(d, u)) / z; float bars = smoothstep(.0, soft * .6, abs(q.x)) * smoothstep(0., soft * .6, abs(q.y)); return bars * smoothstep(w, w - soft, abs(q.x)) * smoothstep(h, h - soft, abs(q.y)); }
        void main(){ if (vP.y < .02) discard; float a_ = atan(vP.z, vP.x), up_ = smoothstep(.12, .9, uGlobe) * 7.9 - vP.y - .32 * sin(a_ * 5.) * sin(a_ * 3. + 1.) * step(uGlobe, .999); if (up_ < 0.) discard; vec3 V = normalize(vP - cameraPosition), N = normalize(vN); if (uBack > .5) N = -N; float c = clamp(-dot(V, N), 0., 1.), f = .04 + .96 * pow(1. - c, 4.2); vec3 r = reflect(V, N);
          vec3 col = vec3(.30, .38, .55) * .020 * f + vec3(1., .55, .22) * .11 * f * smoothstep(.2, 1., dot(r, normalize(vec3(-.9, .25, .35))));
          col += vec3(.55, .70, 1.) * (box(r, vec3(.72, .85, .55), .30, .44, .09) * .085 + .3 * box(r, vec3(-.35, .5, -.9), .2, .3, .1) * .05) * (1. - uBack * .55);
          col += vec3(1., .58, .25) * box(r, vec3(-1., .35, .55), .16, .42, .10) * .10 * (1. - uBack * .4);
          col += vec3(.7, .8, 1.) * pow(max(dot(r, normalize(vec3(.35, .9, .25))), 0.), 500.) * .5;
          float seam_ = exp(-up_ * 7.) + .25 * exp(-up_ * 1.6); col = col * uDim + step(uGlobe, .999) * seam_ * vec3(1., .80, .48) * 1.5;
          gl_FragColor = vec4(col * smoothstep(.4, 1.6, distance(vP, cameraPosition)), 1.); }` })); o.position.y = MIDDLE; o.renderOrder = order; this.inside.add(o); this.panes.push(o);
    }
  }

  snow() {
    const n = 5200, seed = Float32Array.from({ length: n * 4 }, Math.random), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
    this.flakes = { uTime: { value: 0 }, uScale: { value: 800 }, uRot: this.u.uRot, uPetals: this.u.uPetals };
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.flakes, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 seed; varying float vK; uniform float uTime, uScale, uRot, uPetals;
      void main(){ float t = uTime, r = sqrt(seed.x) * ${GLASS.toFixed(1)}, y = mod(seed.y * 7.4 - t * (.10 + .16 * seed.w), 7.4), a = seed.z * 6.2832 + t * (.05 + .10 * seed.w) * (1.2 - .1 * r); // sinking, and slowly carried round
        vec3 p = vec3(cos(a) * r, y, sin(a) * r) + .13 * vec3(sin(t * .7 + seed.x * 40.), .4 * sin(t * .9 + seed.y * 50.), cos(t * .6 + seed.w * 40.)); float inside = smoothstep(${(GLASS - 0.05).toFixed(2)}, ${(GLASS - 0.3).toFixed(2)}, length(p - vec3(0., ${MIDDLE.toFixed(1)}, 0.))) * smoothstep(.05, .2, p.y) * max(step(seed.w * seed.y, uRot * 2.2 - .02) * smoothstep(0., .12, uRot), uPetals * step(seed.y, .28));
        vec4 v = viewMatrix * vec4(p, 1.); float s = uScale * (.012 + .022 * seed.w * seed.w) / -v.z; gl_PointSize = clamp(s, 1.5, 26.); vK = inside * min(1., s * s / 2.2) * (.55 + .45 * sin(t * (2. + 3. * seed.x) + seed.z * 60.)) * smoothstep(.12, .5, -v.z); gl_Position = inside > 0. ? projectionMatrix * v : vec4(2., 2., 2., 1.); }`,
      fragmentShader: `varying float vK; uniform float uPetals; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(.62, .74, .95) * .17, vec3(1., .52, .68) * .9, uPetals) * vK * smoothstep(1., .35, d), 1.); }` })); o.frustumCulled = false; o.renderOrder = 5; this.scene.add(o);
  }

  /** Show how it came to be like this. `still`: without moving the view, for people who would rather it did not. */
  play(still = false) { this.film = { t: 0, still }; this.pose(0); }

  /** Straight to the end of it. */
  finish() { if (!this.film) return; this.film = null; this.back = this.aside = 1; this.look(1, 1); }

  pose(t) { const q = stages(t); this.look(q.rot, q.globe); this.back = this.film.still ? 1 : q.back; this.aside = q.menu; }

  /** Set off for the town. `still`: only fade across, for people who would rather not fly. */
  enter(still = false) { if (this.t < 0) { this.t = 0; this.still = still; } }

  /** `fov` and `height`: the game's own view, to arrive with, and how many pixels tall the picture is. True once the town should take over. */
  update(dt, time, aspect, fov, height) {
    if (this.film) { const t = (this.film.t += dt); if (t >= FILM.menu) this.finish(); else this.pose(t); }
    const c = this.camera, h = this.home, wide = aspect > 1.15, gone = this.t >= 0 ? (this.t += dt) / (this.still ? 0.8 : FLIGHT) : 0, k = this.still ? 0 : Math.min(1, gone), go = k * k * (3 - 2 * k) * mix(0.55, 1, k);
    // standing back far enough to see all of it, swaying a little as if leaning to look
    const lens = 30, need = Math.max(5.5, wide ? 6.4 / (aspect * 0.62) : 6.1 / aspect), far = Math.min(60, need / Math.tan((lens * Math.PI) / 360)), a = 0.10 + 0.42 * Math.sin(time * 0.075), lift = 0.30 + 0.05 * Math.sin(time * 0.05);
    const from = new THREE.Vector3(Math.sin(a) * Math.cos(lift), Math.sin(lift), Math.cos(a) * Math.cos(lift)).multiplyScalar(far), middle = new THREE.Vector3(0, 1.95, 0); from.y += 1.95;
    if (this.back < 1) { // close over the roofs first, coming round the town and drawing back
      const q = 1 - this.back, w = this.film?.t || 0, b = a - 1.15 * q + 0.05 * w * q, h = mix(lift, 0.20, q), d = mix(far, Math.min(far, wide ? 7.6 : 9.5), q); from.set(Math.sin(b) * Math.cos(h) * d, Math.sin(h) * d + mix(1.95, 0.35, q), Math.cos(b) * Math.cos(h) * d); middle.y = mix(1.95, 0.35, q); }
    const foot = this.at(h.x, 0, h.z); foot.y = this.level(h.x, h.z) * TALL * S; const to = new THREE.Vector3(Math.sin(h.yaw) * BACK * S, HIGH * S, Math.cos(h.yaw) * BACK * S).add(foot), over = from.clone().lerp(to, 0.62); over.y = Math.max(over.y, 4.2);
    c.position.copy(from).multiplyScalar((1 - go) ** 2).addScaledVector(over, 2 * go * (1 - go)).addScaledVector(to, go * go);
    const aim = middle.lerp(foot, smooth(0, 0.75, go)), ahead = new THREE.Vector3(-Math.sin(h.yaw), 0, -Math.cos(h.yaw)); c.up.set(0, 1, 0).lerp(ahead, smooth(0.1, 1, go) * 0.999).normalize(); const open = lens + 16 * (1 - this.back); c.fov = mix(open, fov, smooth(0.25, 1, go)); c.aspect = aspect; c.near = mix(0.5, 0.02, smooth(0, 0.6, go));
    const shift = wide ? 0.17 * this.aside * (1 - smooth(0, 0.5, go)) : 0; if (shift) c.setViewOffset(aspect, 1, -shift * aspect, 0, aspect, 1); else c.clearViewOffset(); c.updateProjectionMatrix(); c.lookAt(aim); c.updateMatrixWorld();
    this.flakes.uTime.value = time + 5 * go * go; this.flakes.uScale.value = height / (2 * Math.tan((c.fov * Math.PI) / 360)); if (this.dots) { this.dots.uTime.value = time; this.dots.uScale.value = this.flakes.uScale.value; this.dots.uOn.value = this.lamplight; } if (this.day) { this.day.sway.value = this.day.sky.uTime.value = time; this.dome.position.copy(c.position).setY(0); }
    this.fairy.forEach((o, i) => { const u = o.userData, q = 0.05 * (0.7 + 0.3 * Math.sin(time * 0.8 + i * 2.4)); o.material.color.setRGB(u[0] * q, u[1] * q, u[2] * q).multiplyScalar(this.lit); }); for (const o of this.panels) o.material.color.copy(o.userData.color).multiplyScalar(this.lit);
    this.fade = smooth(this.still ? 0.2 : 0.9, 1, gone); return gone >= 1;
  }

  dispose() { this.on = false; this.film = null; this.scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const t of [m.map, m.emissiveMap, m.normalMap]) t?.dispose(); m.dispose(); } o.shadow?.dispose(); }); this.env.dispose(); }
}

/** The rest of the way: from high over the player, down into their eyes. `k` runs 0 to 1. */
export function descend(camera, k) {
  const { x, y, z } = camera.position, yaw = camera.rotation.y, end = camera.rotation.x, left = (1 - k) ** 2.6; if (left <= 0) return;
  camera.position.set(x + Math.sin(yaw) * BACK * left, y + HIGH * left, z + Math.cos(yaw) * BACK * left); camera.rotation.set(mix(end, -Math.atan2(HIGH, BACK), Math.min(1, smooth(0, 0.55, left))), yaw, 0, 'YXZ');
}

const WALLS = { brick: [0.46, 0.24, 0.18], plaster: [0.74, 0.71, 0.63], whitebrick: [0.72, 0.70, 0.66], timber: [0.66, 0.62, 0.54], stone: [0.55, 0.52, 0.46], concrete: [0.5, 0.5, 0.5] };
const ROOFS = { clay: [0.95, 0.86, 0.82], slate: [0.82, 0.88, 1] };

/** The town's buildings, simplified for the model. `corners(p)` gives the four corners of one, front first. */
export function miniature(built, corners, hall, church) {
  const list = [], add = (p, o = p) => { const deep = Math.min(p.w, p.depth), wall = (WALLS[o.wall] || WALLS[o.wallMat] || WALLS[o.mat] || WALLS.brick).map((c, i) => Math.min(1, c * (o.wall === 'plaster' && o.paint ? Math.min(1.1, o.paint[i]) : 1))); const flat = /works|block|hut|garage/.test(p.kind || ''); list.push({ pts: corners(p), y: p.y ?? 0, eaves: p.kind === 'chapel' ? 5.5 : flat ? p.height || (p.storeys ? 0.6 + 3.1 * p.storeys : 2.4) : 0.5 + 2.65 * (o.storeys || p.storeys || 2), ridge: flat ? 0.5 : Math.min(5.5, deep * 0.42), wall, roof: ROOFS[o.roof] || ROOFS[p.seed % 3 ? 'clay' : 'slate'] }); };
  for (const p of built) if (p.plots?.length) for (const q of p.plots) add(q); else add(p);
  list.push({ pts: hall.pts, y: hall.y, eaves: 5.6, ridge: 3.6, wall: WALLS.timber, roof: ROOFS.clay });
  const { at, y } = church, box = (x0, x1, z0, z1, eaves, ridge, turn) => { const q = [at(x0, z1), at(x1, z1), at(x1, z0), at(x0, z0)]; list.push({ pts: turn ? [q[1], q[2], q[3], q[0]] : q, y, eaves, ridge, wall: WALLS.stone, roof: ROOFS.slate }); };
  box(0, 21, -23.6, 0, 8.2, 6.2); box(20.6, 35.4, -17.8, -6.7, 5.6, 5.6); box(20.6, 31, -6.7, 0, 4.9, 4.1); box(4.55, 12.05, -1.45, 6.05, 18.6, 0); box(5.2, 11.4, -0.8, 5.4, 18.6, -27.4);
  return list;
}
