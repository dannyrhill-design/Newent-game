import * as THREE from 'three';

/**
 * Light inside the pubs. It has nothing to do with the night outside: each room brings
 * its own lamps, up to 28, worked out in the surfaces themselves, plus one real spotlight
 * that throws shadows.
 */
export const ROOM_LAYER = 5, MOST = 28;
const u = { pkPos: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, pkCol: { value: Array.from({ length: MOST }, () => new THREE.Vector3()) }, pkDir: { value: Array.from({ length: MOST }, () => new THREE.Vector4(0, -1, 0, -2)) }, pkFill: { value: new THREE.Vector3() }, pkN: { value: 0 } };

/** A copy of a material, lit by the lamps of the pub it is in. */
export function lit(material, extra = {}) { const m = material.clone(); Object.assign(m, extra); m.shadowSide = THREE.DoubleSide; m.onBeforeCompile = lamplight; m.customProgramCacheKey = () => 'newent-pub'; return m; }
/** The same for a material that already has changes of its own to its shader, which it keeps: the crowd's. */
export function litToo(m) { const own = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s) => { own(s); lamplight(s); }; m.customProgramCacheKey = () => `${key}-pub`; m.needsUpdate = true; return m; }
function lamplight(s) {
  Object.assign(s.uniforms, u);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 pkPos[${MOST}], pkDir[${MOST}]; uniform vec3 pkCol[${MOST}], pkFill; uniform int pkN;`)
    .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
    for (int i = 0; i < ${MOST}; i++) { if (i >= pkN) break;
      vec3 l_ = (viewMatrix * vec4(pkPos[i].xyz, 1.)).xyz - geometryPosition; float d_ = length(l_), r_ = d_ / pkPos[i].w; if (r_ >= 1.) continue; l_ /= d_;
      float a_ = pow(1. - r_ * r_ * r_ * r_, 2.) / (d_ * d_ + .3); if (pkDir[i].w > -1.5) a_ *= smoothstep(pkDir[i].w, mix(pkDir[i].w, 1., .55), dot(-l_, (viewMatrix * vec4(pkDir[i].xyz, 0.)).xyz));
      if (a_ < 1e-5) continue; directLight.direction = l_; directLight.color = pkCol[i] * a_; directLight.visible = true;
      RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
    reflectedLight.indirectDiffuse += pkFill * material.diffuseColor * (.75 + .25 * dot(geometryNormal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz));`);
}

export const FLAMES = /* glsl */`
  varying vec2 vUv; varying float vSeed; uniform float uTime;
  float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ return n(p) * .5 + n(p * 2.1 + 7.) * .27 + n(p * 4.3 + 3.) * .15 + n(p * 8.7) * .08; }
  void main(){
    vec2 p = vUv; float t = uTime * 1.15 + vSeed * 9.; float x = p.x * 2. - 1.; x += (fbm(vec2(p.x * 2.4 + vSeed * 5., p.y * 1.7 - t)) - .5) * (.25 + p.y * .9);
    float tongues = fbm(vec2(p.x * 5. + vSeed * 11., p.y * 2.2 - t * 1.7)), top = (.35 + .85 * tongues) * (1. - pow(abs(x), 2.4) * .8);
    float k = smoothstep(top, top - .42, p.y) * smoothstep(1., .72, abs(x)) * smoothstep(0., .05, p.y); if (k < .01) discard;
    float heat = clamp(k * (1.25 - p.y * .9) - .15 * tongues, 0., 1.); vec3 c = mix(vec3(.55, .05, .005), vec3(2.6, .78, .09), smoothstep(.1, .6, heat)); c = mix(c, vec3(4.2, 2.5, .8), smoothstep(.62, .98, heat));
    gl_FragColor = vec4(c * k * .2, k);
  }`;

/** The town's materials, relit for indoors, and a few that only the pubs have. */
export function pubMaterials(mats) {
  const out = {}; for (const [k, m] of Object.entries(mats)) out[k] = m.isMeshStandardMaterial && k !== 'ground' && k !== 'bark' ? lit(m) : m;
  out.neon = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); // tints above 1 glow
  const std = (o) => lit(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }));
  out.velvet = std({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide }); out.brass = std({ color: 0xffffff, roughness: 0.27, metalness: 0.75 }); out.paint = std({ color: 0xffffff, roughness: 0.5 }); out.gloss = std({ color: 0xffffff, roughness: 0.16 });
  out.oak = std({ map: mats.wood.map, normalMap: mats.wood.normalMap, roughness: 0.62, color: 0xffffff });
  const time = (out.time = { value: 0 });
  // stage cloth: a pale edge to every fold, as velvet has, and a slow stir that grows towards the hem (uv.y is 0 at the rail, 1 on the floor)
  const cloth = (out.drape = std({ color: 0xffffff, roughness: 0.92, side: THREE.DoubleSide })), base = cloth.onBeforeCompile; cloth.customProgramCacheKey = () => 'newent-drape'; cloth.defines = { ...cloth.defines, USE_UV: '' };
  cloth.onBeforeCompile = (s) => {
    base(s); s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float hang_ = uv.y * (1. - .8 * smoothstep(.9, 1., uv.y)), at_ = position.x * 1.1 + position.z * 1.1; transformed += objectNormal * hang_ * (.030 * sin(at_ * .9 - uTime * .55 + uv.y * 2.) + .016 * sin(at_ * 2.3 + uTime * .83)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rim_ = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5); outgoingLight *= .82 + .75 * rim_;\n#include <opaque_fragment>');
  };
  out.fire = new THREE.ShaderMaterial({ uniforms: { uTime: time }, vertexShader: 'varying vec2 vUv; varying float vSeed; void main(){ vUv = uv; vSeed = color.r; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FLAMES, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  return out;
}

/** The lamps of whichever pub you are in. */
export class PubLight {
  constructor(scene, size) {
    const l = (this.key = new THREE.SpotLight(0xffffff, 0, 40, 1, 0.7, 1.6)); l.layers.set(ROOM_LAYER); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0015; l.shadow.normalBias = 0.03; l.shadow.camera.near = 0.3; l.shadow.autoUpdate = false; scene.add(l, l.target); this.room = null;
  }

  /** `room`: { lamps, key, fill } as made by build/pubs.js. */
  use(room) {
    this.room = room; if (!room) return; const { key, fill } = room; u.pkFill.value.set(...fill); this.place();
    const k = this.key; k.position.set(...key.at); k.target.position.set(...key.to); k.target.updateMatrixWorld(); k.updateMatrixWorld(); k.angle = key.angle; k.color.setRGB(...key.colour); k.distance = key.reach; k.shadow.needsUpdate = true;
  }

  /** Put the lamps where the room says they are. Call it again when a room changes which of its lamps are burning. */
  place() {
    const { lamps } = this.room; u.pkN.value = Math.min(MOST, lamps.length);
    lamps.slice(0, MOST).forEach((l, i) => { u.pkPos.value[i].set(l.x, l.y, l.z, l.reach); l.dir ? u.pkDir.value[i].set(...l.dir, l.cut) : u.pkDir.value[i].set(0, -1, 0, -2); });
  }

  /** All the lamps sink ('dim') or flare ('flare') for a moment. */
  wink(how) { this.how = how; this.since = null; }

  update(t, calm, haloAt, haloCol) {
    const r = this.room; if (!r) return; let w = 1; if (this.how) { this.since ??= t; const a = t - this.since, k = Math.min(1, a / 0.35) * Math.min(1, Math.max(0, (2.6 - a) / 1.2)); w = this.how === 'dim' ? 1 - 0.85 * k : 1 + (calm ? 0.25 : 0.45) * k; if (a > 2.6) this.how = null; }
    const fire = 0.8 + 0.2 * Math.sin(t * 9.3) * Math.sin(t * 5.7 + 1) + 0.1 * Math.sin(t * 17.1) + 0.07 * Math.sin(t * 29.3);
    r.lamps.slice(0, MOST).forEach((l, i) => { const k = w * l.power * (l.fire ? (calm ? 0.9 : fire) : l.pulse && !calm ? 0.72 + 0.28 * Math.sin(t * l.pulse + i * 1.7) : 1); u.pkCol.value[i].set(l.colour[0] * k, l.colour[1] * k, l.colour[2] * k); });
    this.key.intensity = w * r.key.power * (r.key.fire && !calm ? fire : 1);
    const h = r.lamps.filter((l) => l.halo); for (let i = 0; i < 8; i++) { const l = h[i]; if (!l) { haloAt[i].set(0, -99, 0, 0); continue; } haloAt[i].set(l.x, l.y, l.z, w * l.halo * (l.fire && !calm ? fire : 1)); haloCol[i].setRGB(...l.colour); }
  }
}
