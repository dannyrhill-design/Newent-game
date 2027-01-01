import * as THREE from 'three';
import { SAVED, either } from '../world/saved.js';
import { lend, most, picture } from '../build/pictures.js';

/**
 * A lamp too far off to reach, one that is out, and any light behind the surface add nothing, so the shader leaves them
 * out instead of working out nothing at length: the shadows and the shine are most of what a surface costs.
 */
{ const was = THREE.ShaderChunk.lights_fragment_begin, direct = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', faces = '\n#if defined( STANDARD ) && ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN )\ndirectLight.visible = directLight.visible && dot( geometryNormal, directLight.direction ) > 0.;\n#endif';
  THREE.ShaderChunk.lights_fragment_begin = ['Point', 'Directional'].reduce((s, kind) => { const info = `get${kind}LightInfo( ${kind.toLowerCase()}Light, ${kind === 'Point' ? 'geometryPosition, ' : ''}directLight );`, at = s.indexOf(info), to = s.indexOf(direct, at); if (at < 0 || to < 0) throw new Error('three.js has changed how it lights things: see fx/materials.js'); return s.slice(0, at) + info + faces + s.slice(at + info.length, to) + 'if ( directLight.visible ) ' + s.slice(to); }, was); }

/** Uniforms shared by every surface so weather changes reach the whole town at once. */
export const weather = {
  uTime: { value: 0 }, uWet: { value: SAVED ? 0 : 0.35 }, uSnow: { value: 0 },
  uThaw: { value: new THREE.Vector4(0, 0, 0, 7) }, // a ring of sunshine in the ruined town (fx/thaw.js): its middle x, z, how far it reaches, and how soft its edge is
  uCover: { value: null }, uCoverInfo: { value: new THREE.Vector3(80, 40, 60) }, uCoverAt: { value: new THREE.Vector2() },
};

const COMMON = /* glsl */`
uniform float uTime, uWet, uSnow; uniform vec4 uThaw; uniform sampler2D uCover; uniform vec3 uCoverInfo; uniform vec2 uCoverAt;
varying vec3 vWPos;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float coverY(vec2 xz){ xz -= uCoverAt; return uCoverInfo.y - texture2D(uCover, vec2(xz.x, -xz.y) / uCoverInfo.x * .5 + .5).r * uCoverInfo.z; }
// how far the sunshine has got here: 0 is the ruined town, 1 the saved one
float thawed(vec2 p){ return uThaw.z <= 0. ? 0. : smoothstep(0., uThaw.w, uThaw.z - distance(p, uThaw.xy) - vnoise(p * .45) * uThaw.w * .8); }
// how much open sky is above a point: soft under roofs and in alleys, 1 in the open
float skyOpen(vec3 p, float spread){
  if (max(abs(p.x - uCoverAt.x), abs(p.z - uCoverAt.y)) > uCoverInfo.x - 4.) return 1.;
  float s = 0., a = h21(p.xz * 91.7) * 6.283;
  for (int i = 0; i < 7; i++){ float r = spread * sqrt((float(i) + .5) / 7.); vec2 o = vec2(cos(a), sin(a)) * r; s += 1. - smoothstep(.25, .6 + r * 1.3, coverY(p.xz + o) - p.y); a += 2.4; }
  return s / 7.;
}
const vec3 SNOW = vec3(.60, .65, .74);
// a thin, broken covering: how much of it is snow here, with a nudge up or down for what lies beneath
float settled(vec2 p, float nudge){
  float n = vnoise(p * .9) * .30 + vnoise(p * 3.7 + 5.) * .34 + vnoise(p * 14. + 9.) * .36 + nudge, t = 1.05 - uSnow;
  return smoothstep(t - .10, t + .16, n);
}
`;

const patched = new Set(); let expected = false;
/**
 * Only the full ending turns the ruined town into the saved one, so only then do the shaders carry what it takes. Before
 * that they are quicker, and above all never say "nothing here after all" (`discard`): a graphics card that has to allow
 * for that must paint every wall behind every other wall. Call it before putting up anything that is there by sunshine.
 */
export function expectSunshine() { if (expected || SAVED) return; expected = true; for (const m of patched) m.needsUpdate = true; }

/** In a shader: `a` in the ruined town, `b` in the saved one, and on the way from one to the other as the sunshine reaches it. */
export const turning = (a, b) => (SAVED ? b : `mix(${a}, ${b}, mend_)`);
/** A colour that differs between the two towns, for `std`: the second is worked in by the shader. */
const tone = (ruined, saved) => { const a = new THREE.Color(ruined), b = new THREE.Color(saved); return { color: SAVED ? b : a, fresh: [b.r / a.r, b.g / a.g, b.b / a.b] }; };

/**
 * `fresh`: what its colour is multiplied by in the saved town, if that is different; `gone`: true for what is swept away there; `budding`: for leaves that are only there.
 * A shape with an `aMend` of 1 is only there until the sunshine comes, and with 2 only afterwards.
 */
function patch(material, { ground = false, porous = 0.5, snow = 1, key = '', fresh = [1, 1, 1], gone = false, budding = false } = {}, extra) {
  patched.add(material); const uFresh = { value: new THREE.Vector3(...(SAVED ? [1, 1, 1] : fresh)) };
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, weather, { uFresh });
    if (expected) { s.vertexShader = `#define SUNSHINE\n${s.vertexShader}`; s.fragmentShader = `#define SUNSHINE\n${s.fragmentShader}`; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; attribute float aMend; varying float vMend;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp_ = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp_ = instanceMatrix * wp_;
        #endif
        vWPos = (modelMatrix * wp_).xyz; vMend = aMend;${SAVED ? ' if (aMend > .5 && aMend < 1.5) gl_Position = vec4(2., 2., 2., 1.); // cleared away' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFresh; varying float vMend;\n' + COMMON)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= ${turning('.16', '.55')} + ${turning('.84', '.45')} * open_;
        reflectedLight.indirectSpecular *= ${turning('.06', '.35')} + ${turning('.94', '.65')} * open_ * open_;`);
    if (!SAVED) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb + .05) * vec3(1., .72, .34) * 5. * mend_ * (1. - mend_) * step(mend_, .999);'); // the edge of the sunshine
    if (!ground) s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        ${SAVED ? '' : `
        #ifndef SUNSHINE
        const float mend_ = 0.;
        #else
        float mend_ = thawed(vWPos.xz); if (vMend > .5 && (vMend > 1.5) != (mend_ > .5)) discard; ${gone ? 'if (mend_ > .5) discard;' : ''}${budding ? 'if (h21(floor(vWPos.xz * 1.7) + floor(vWPos.y * 1.9) * 7.3) * .92 + .04 > mend_) discard;' : ''}
        #endif`}
        vec3 gN_ = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
        #if defined( USE_ALPHATEST ) && ! defined( ALPHA_TO_COVERAGE )
          if (diffuseColor.a < alphaTest) discard; // the gaps between leaves: most of a leafy view, and nothing below is wanted for them
        #endif
        float open_ = skyOpen(vWPos + gN_ * .35, 1.6);
        float wet_ = ${SAVED ? 'uWet' : 'mix(uWet, .9 * smoothstep(1., .5, mend_), mend_)'} * open_ * ${porous.toFixed(2)};
        float grime_ = vnoise(vWPos.xz * .55 + vWPos.y * .31) * .6 + vnoise(vec2(vWPos.x + vWPos.z, vWPos.y * .25) * 2.3) * .4;
        diffuseColor.rgb *= mix(${turning('.62', '1.0')}, ${turning('1.08', '1.14')}, grime_) * mix(1., .52, wet_)${SAVED ? '' : ' * mix(vec3(1.), uFresh, mend_)'};
        float lies_ = ${snow.toFixed(2)} * smoothstep(.3, .75, gN_.y) * smoothstep(.3, .8, open_) * settled(vWPos.xz, .15)${SAVED ? '' : ' * (1. - mend_)'};
        diffuseColor.rgb = mix(diffuseColor.rgb, SNOW, lies_ * .92);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - lies_;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, roughnessFactor * .42 + .04, wet_ * (.55 + .45 * abs(gN_.y))); roughnessFactor = mix(roughnessFactor, .92, lies_);');
    if (extra) extra(s);
  };
  material.customProgramCacheKey = () => `newent-${expected ? 'sunshine-' : ''}${ground}-${porous}-${snow}-${gone}-${budding}-${extra ? key : ''}`; // without `extra` the shader is the same whatever it is called, so it is built once
  return material;
}
export { patch as weatherise };

/** Leaded coloured glass, drawn small: diamonds in dull jewel colours, a few panes gone. */
function stainedGlass() {
  const S = 512, c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d'), n = 12, k = S / n;
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#050505'; g.fillRect(0, 0, S, S);
  for (let j = 0; j < n * 2; j++) for (let i = 0; i < n; i++) {
    const x = (i + (j % 2) / 2) * k, y = (j * k) / 2, hue = [355, 218, 42, 205, 135, 30][Math.floor(r() * 6)], gone = r() < 0.09 && !SAVED;
    g.fillStyle = gone ? '#000' : `hsl(${hue + r() * 14},${40 + r() * 30}%,${20 + r() * 26}%)`;
    for (const dx of [0, S]) { g.beginPath(); g.moveTo(x - dx + k / 2, y + 2); g.lineTo(x - dx + k - 2, y + k / 2); g.lineTo(x - dx + k / 2, y + k - 2); g.lineTo(x - dx + 2, y + k / 2); g.closePath(); g.fill(); }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  return { map, emissiveMap: map };
}

const file = async (url) => { const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`); return res.blob(); };

export async function loadMaterials(base, onStep, anisotropy) {
  const loader = new THREE.TextureLoader();
  const tex = async (name, srgb) => {
    const at = `${base}tex/${name}.webp`, small = most(srgb) < Infinity; // a phone gets smaller ones
    const t = small ? await picture(await file(at), { colour: !!srgb, imageOrientation: 'flipY' }) : await loader.loadAsync(at); if (small) t.flipY = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    onStep(); return t;
  };
  const set = async (name) => { const [map, normalMap, arm] = await Promise.all([tex(name + '_diff', true), tex(name + '_nor_gl'), tex(name + '_arm')]); return { map, normalMap, roughnessMap: arm, aoMap: arm }; };
  const names = { brick: 'red_bricks_04', whitebrick: 'whitewashed_brick', plaster: 'beige_wall_002', concrete: 'concrete_wall_006', stone: 'stone_brick_wall_001', clay: 'clay_roof_tiles_03', slate: 'grey_roof_01', wood: 'old_planks_02', door: 'medieval_wood' };
  const sets = Object.fromEntries(await Promise.all(Object.entries(names).map(async ([k, n]) => [k, await set(n)])));
  // walls are single sheets: both faces must cast shadows or the moon shines through the rooms
  const std = ({ fresh, ...o }, p) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide, ...o }), { ...p, fresh });
  const m = {
    brick: std({ ...sets.brick, ...tone(0xb0a49c, 0xe0d0c4) }), whitebrick: std({ ...sets.whitebrick, ...tone(0xb9b4aa, 0xf4f0e8) }),
    plaster: std({ ...sets.plaster, ...tone(0xd8d2c4, 0xfffaf0), normalScale: new THREE.Vector2(1.6, 1.6) }), concrete: std({ ...sets.concrete, color: 0xffffff }),
    stone: std({ ...sets.stone, ...tone(0xd8cfbf, new THREE.Color(1.9, 1.75, 1.5)) }), clay: std({ ...sets.clay, ...tone(0x9a7d70, 0xc89a86), side: THREE.DoubleSide }), slate: std({ ...sets.slate, color: 0xb8bcc6, side: THREE.DoubleSide }),
    wood: std({ ...sets.wood, color: 0xc8c0b4 }), darkwood: std({ ...sets.wood, ...tone(0xd8c8b4, new THREE.Color(1.35, 1.2, 1.05)), normalScale: new THREE.Vector2(1.7, 1.7) }), door: std({ ...sets.door, color: 0xc0b8ac }),
    pale: std({ map: sets.plaster.map, normalMap: sets.wood.normalMap, roughness: 0.72, ...tone(0xb8b4a8, 0xe6e2d8) }),
    brass: std({ roughness: 0.3, metalness: 0.75, color: 0xffffff }), paint: std({ roughness: 0.5, color: 0xffffff }), gloss: std({ roughness: 0.18, color: 0xffffff }), neon: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    metal: std({ roughness: 0.5, metalness: 0.65, color: 0x7d7a74 }), iron: std({ roughness: 0.55, metalness: 0.7, color: 0x24262a }),
    red: std({ roughness: 0.42, metalness: 0.1, ...tone(0x7a120e, 0xb81a12), normalMap: sets.plaster.normalMap }),
    smooth: std({ roughness: 0.62, metalness: 0, color: 0xa29e94 }), // leather, lino, cloth, anything with no grain to it
    lead: std({ roughness: 0.6, metalness: 0.4, color: 0x5a5e66 }),
    glass: std({ roughness: 0.14, metalness: 0, ...tone(0x0b0f14, 0x1c2830), envMapIntensity: 2.2, normalMap: sets.plaster.normalMap, normalScale: new THREE.Vector2(0.12, 0.12), side: THREE.DoubleSide }, { porous: 0.2, snow: 0.5, key: 'glass' }),
    leaded: std({ roughness: 0.22, color: 0x26302e, transparent: true, opacity: 0.62, envMapIntensity: 2, side: THREE.DoubleSide, depthWrite: false }, { porous: 0.2, snow: 0.5, key: 'glass' }),
    lines: std({ map: sets.concrete.map, color: 0xffe27a, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    stain: std({ ...stainedGlass(), roughness: 0.3, color: 0x6a6a6a, emissive: 0xffffff, emissiveIntensity: 0.05, side: THREE.DoubleSide }, { porous: 0.2, snow: 0.5, key: 'glass' }),
    thatch: std({ map: sets.wood.map, normalMap: sets.wood.normalMap, normalScale: new THREE.Vector2(2, 2), color: 0x9a8a68, roughness: 1, side: THREE.DoubleSide }),
    sheet: std({ map: sets.plaster.map, normalMap: sets.plaster.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.55, metalness: 0.25, color: 0xb0b0ac, side: THREE.DoubleSide }),
    ember: new THREE.MeshBasicMaterial({ color: either(new THREE.Color(0.32, 0.15, 0.045), new THREE.Color(0.1, 0.09, 0.08)) }),
    water: std({ roughness: 0.05, metalness: 0, ...tone(0x05080a, 0x1c4048), envMapIntensity: 1.6, normalMap: sets.plaster.normalMap, normalScale: new THREE.Vector2(0.22, 0.22) }, { porous: 0.2, snow: 0, key: 'glass' }),
    // south windows of the church: moonlight passes through
    moonglass: std({ ...stainedGlass(), roughness: 0.3, color: 0x8a8a8a, emissive: 0xffffff, emissiveIntensity: 0.1, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }, { porous: 0.2, snow: 0.5, key: 'glass' }),
    flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.4) }),
    void: new THREE.MeshBasicMaterial({ color: either(0x010102, 0x16181c), side: THREE.DoubleSide }),
    opal: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 0.6, vertexColors: true }),
  };
  m.bark = bark();
  m.ground = await groundMaterial(loader, base, onStep, anisotropy);
  return m;
}

/** Furrowed bark with moss and lichen on it, worked out rather than photographed. Repeats every 1.2 m up the trunk. */
function bark() {
  const W = 256, H = 512, h = new Float32Array(W * H), lattice = (sx, sy, seed) => { const v = new Float32Array(sx * sy); let a = seed; for (let i = 0; i < v.length; i++) { a = (a * 16807) % 2147483647; v[i] = a / 2147483647; } return (x, y) => { const u = x * sx, w = y * sy, i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), at = (p, q) => v[((q + sy) % sy) * sx + ((p + sx) % sx)]; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }; };
  const bend = lattice(6, 5, 11), ridge = lattice(22, 7, 23), fine = lattice(60, 40, 37), crack = lattice(12, 34, 41), moss = lattice(7, 9, 53), spot = lattice(40, 60, 67);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = y / H, u = (x / W + (bend(x / W, v) - 0.5) * 0.13 + 1) % 1, r = 1 - Math.abs(ridge(u, v) * 2 - 1); h[y * W + x] = Math.pow(r, 0.7) * 0.75 + fine(u, v) * 0.2 - 0.3 * Math.max(0, 1 - Math.abs(crack(u, v) - 0.5) * 14); }
  const col = new Uint8Array(W * H * 4), nor = new Uint8Array(W * H * 4), at = (x, y) => h[((y + H) % H) * W + ((x + W) % W)];
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    const k = 0.32 + 0.9 * at(x, y), m = Math.min(1, Math.max(0, (moss(x / W, y / H) - 0.52) * 5)) * Math.min(1, 0.35 + at(x, y)), l = Math.max(0, spot(x / W, y / H) - 0.8) * 4 * at(x, y), c = [128 * k, 110 * k, 90 * k], g = [66, 82, 36], w = [168, 176, 150];
    for (let i = 0; i < 3; i++) col[o + i] = Math.min(255, Math.max(0, (c[i] * (1 - m * 0.75) + g[i] * k * m * 0.95) * (1 - l) + w[i] * l)); col[o + 3] = 255;
    const nx = (at(x - 1, y) - at(x + 1, y)) * 3.2, ny = (at(x, y - 1) - at(x, y + 1)) * 3.2, q = 1 / Math.hypot(nx, ny, 1); nor[o] = 127.5 + 127.5 * nx * q; nor[o + 1] = 127.5 + 127.5 * ny * q; nor[o + 2] = 127.5 + 127.5 * q; nor[o + 3] = 255;
  }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: tex(col, true), normalMap: tex(nor) };
}

async function groundMaterial(loader, base, onStep, anisotropy) {
  const layers = ['asphalt_02', 'floor_pattern_02', 'concrete_pavement', 'forest_leaves_03'];
  const array = async (suffix, srgb) => {
    const S = Math.min(1024, most(srgb)), make = async (told) => {
      const ctx = Object.assign(document.createElement('canvas'), { width: S, height: S }).getContext('2d', { willReadFrequently: true }), data = new Uint8Array(S * S * 4 * layers.length); ctx.imageSmoothingQuality = 'high'; ctx.setTransform(1, 0, 0, -1, 0, S);
      const imgs = await Promise.all(layers.map((n) => new THREE.ImageLoader().loadAsync(`${base}tex/${n}_${suffix}.webp`))); imgs.forEach((im, i) => { ctx.clearRect(0, 0, S, S); ctx.drawImage(im, 0, 0, S, S); data.set(ctx.getImageData(0, 0, S, S).data, i * S * S * 4); told?.(); });
      return { data, width: S, height: S, depth: layers.length };
    }, { data } = await make(onStep), t = lend(new THREE.DataArrayTexture(data, S, S, layers.length), make);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = anisotropy; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return t;
  };
  const [diff, nor, arm] = await Promise.all([array('diff', true), array('nor_gl'), array('arm')]);
  const u = { gDiff: { value: diff }, gNor: { value: nor }, gArm: { value: arm }, gMask: { value: null }, gSize: { value: 260 }, gAt: { value: new THREE.Vector2() }, gLake: { value: null }, gLakeAt: { value: new THREE.Vector4() }, gLakeY: { value: -999 } };
  /** `cut`: for the few triangles that are trimmed at the kerb. */
  const make = (cut) => { const mat = new THREE.MeshStandardMaterial({ roughness: 1 }); mat.userData.u = u; return patch(mat, { ground: true, key: cut ? 'cut' : 'whole' }, (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', /* glsl */`
${cut ? '      if (vKeep < 0.) discard;' : ''}
      vec2 xz_ = vWPos.xz;
      vec2 wob_ = (vec2(vnoise(xz_ * 2.7), vnoise(xz_ * 2.7 + 40.)) - .5) * .5;
      vec2 mu_ = vec2(xz_.x - gAt.x + wob_.x * .5, -(xz_.y - gAt.y + wob_.y * .5)) / gSize + .5; vec3 mk_ = texture2D(gMask, mu_).rgb;
      vec4 w_ = vec4(mk_, clamp(1. - mk_.r - mk_.g - mk_.b, 0., 1.));
      ${SAVED ? '' : '\n#ifdef SUNSHINE\nfloat mend_ = thawed(xz_);\n#else\nconst float mend_ = 0.;\n#endif'}
      float litter_ = ${SAVED ? '0.' : 'smoothstep(.62, .82, vnoise(xz_ * .42 + 3.) * .7 + vnoise(xz_ * 2.1) * .3) * (1. - mend_)'};
      float gravel_ = smoothstep(.16, .42, min(mk_.r, mk_.g)); w_ = mix(w_, vec4(1., 0., 0., 0.), gravel_);
      w_ = mix(w_, vec4(0., 0., 0., 1.), litter_ * (.85 - .72 * gravel_)); w_ /= dot(w_, vec4(1.));
      vec2 u_[4]; u_[0] = xz_ / 3.4; u_[1] = xz_ / 2.3; u_[2] = xz_ / 2.6; u_[3] = xz_ / 2.4;
      vec3 col_ = vec3(0.), nm_ = vec3(0.), arm_ = vec3(0.);
      for (int i = 0; i < 4; i++){ vec3 q = vec3(u_[i].x, -u_[i].y, float(i)); col_ += texture(gDiff, q).rgb * w_[i]; nm_ += (texture(gNor, q).xyz * 2. - 1.) * w_[i]; arm_ += texture(gArm, q).rgb * w_[i]; }
      float big_ = vnoise(xz_ * .13) * .5 + vnoise(xz_ * .7) * .5;
${SAVED ? '' : `
      vec3 old_ = col_ * mix(.5, .95, big_) * mix(vec3(1.), vec3(.72, .84, .62), w_.z * smoothstep(.55, .9, vnoise(xz_ * 1.3 + 9.)));
      if (mend_ > 0.)`}
      // swept streets, and mown grass with daisies where the dead leaves were
      { float blade = vnoise(xz_ * vec2(31., 23.)) * .5 + vnoise(xz_ * 71.) * .5, lush = vnoise(xz_ * .21) * .6 + vnoise(xz_ * 1.7) * .4; vec3 lawn = mix(vec3(.062, .135, .024), vec3(.155, .245, .050), lush) * (.62 + .76 * blade);
        vec2 c = floor(xz_ * 7.), o = fract(xz_ * 7.) - .5; float pick = h21(c + 5.); o -= (vec2(h21(c + 11.), h21(c + 17.)) - .5) * .7; float patch_ = smoothstep(.56, .74, vnoise(xz_ * .33 + 60.)); lawn = mix(lawn, mix(vec3(.75, .74, .68), vec3(.78, .56, .04), step(.012, pick)), step(pick, .05 * patch_) * smoothstep(.17, .10, length(o)));
        vec3 leaf = texture(gDiff, vec3(u_[3].x, -u_[3].y, 3.)).rgb; { vec2 r = u_[0]; vec3 q = vec3(r.x, -r.y, 0.); col_ += w_.x * (textureLod(gDiff, q, 6.).rgb * (.86 + .28 * vnoise(xz_ * 37.)) - texture(gDiff, q).rgb); nm_.xy *= 1. - .75 * w_.x; } // new tarmac, with no cracks in it
        col_ = (col_ - leaf * w_.w) * vec3(1.18, 1.16, 1.12) * mix(.9, 1.08, big_) + lawn * w_.w; nm_.xy *= 1. - .6 * w_.w; }
      ${SAVED ? '' : 'col_ = mix(old_, col_, mend_);'}
      col_ *= mix(vec3(1.), ${turning('vec3(2.7, 2.35, 1.8)', 'vec3(3.4, 2.95, 2.2)')}, gravel_ * w_.x);
      // round the lake: wet mud, silt under the shallows, and a tide line of rotting leaves
      vec2 lk_ = (xz_ - gLakeAt.xy) * gLakeAt.zw; float shore_ = 9.; if (lk_.x > 0. && lk_.y > 0. && lk_.x < 1. && lk_.y < 1.) shore_ = texture2D(gLake, lk_).r * 16. - 8.;
      shore_ += (vnoise(xz_ * 1.1) - .5) * 1.1 + (vnoise(xz_ * 5.) - .5) * .4; float mud_ = (1. - smoothstep(.5, 1.9, shore_)) * (1. - gravel_) * (1. - w_.x), under_ = smoothstep(.02, -.12, vWPos.y - gLakeY) * mud_;
      float silt_ = vnoise(xz_ * 7.) * .5 + vnoise(xz_ * 19.) * .5;
      col_ = mix(col_, mix(${turning('vec3(.036, .027, .017)', 'vec3(.16, .13, .085)')}, ${turning('vec3(.072, .055, .034)', 'vec3(.27, .22, .14)')}, silt_) * (.75 + .5 * dot(col_, vec3(2.))), mud_ * (.94 - .6 * smoothstep(.62, .8, silt_) * step(-.3, shore_)));
      col_ = mix(col_, vec3(.030, .036, .016) * (.6 + .8 * silt_), under_ * .7); nm_.xy *= 1. - .35 * mud_; nm_.xy += (vec2(vnoise(xz_ * 9. + .7), vnoise(xz_ * 9. + 31.)) - .5) * .5 * mud_;
      float open_ = skyOpen(vWPos + vec3(0., .15, 0.), 2.6);
      float wet_ = max(${SAVED ? 'uWet' : 'mix(uWet, .95 * smoothstep(1., .4, mend_), mend_)'} * smoothstep(.1, .7, open_), mud_ * (1. - .45 * smoothstep(.4, 1.7, shore_)));
      float pud_ = smoothstep(.60, .70, vnoise(xz_ * .36 + 11.) * .62 + vnoise(xz_ * 1.4) * .24 + (1. - arm_.r) * .2 + w_.x * .07 - .22 * w_.w) * smoothstep(.25, .9, wet_);
      col_ *= mix(1., .5, wet_); col_ *= mix(1., .45, pud_);
      float lies_ = smoothstep(.3, .85, open_) * settled(xz_, .15 * w_.w + .10 * w_.z - .10 * w_.x - .12 * gravel_ + .22 * (1. - arm_.r)) * (1. - .9 * pud_) * (1. - smoothstep(1.4, .3, shore_))${SAVED ? '' : ' * (1. - mend_)'};
      col_ = mix(col_, SNOW * (.9 + .1 * vnoise(xz_ * 23.)), lies_ * .92);
      diffuseColor.rgb = col_;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(arm_.g, arm_.g * .5 + .03, wet_), .035, pud_); roughnessFactor = mix(roughnessFactor, .92, lies_);')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        vec3 wn_ = inverseTransformDirection(normal, viewMatrix);
        wn_ = normalize(wn_ + vec3(nm_.x, 0., -nm_.y) * mix(1., .04, pud_) * (1. - .55 * lies_));
        normal = normalize((viewMatrix * vec4(wn_, 0.)).xyz);`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= arm_.r;\n#include <aomap_fragment>')
      .replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray gDiff, gNor, gArm; uniform sampler2D gMask; uniform float gSize; uniform vec2 gAt; uniform sampler2D gLake; uniform vec4 gLakeAt; uniform float gLakeY; varying float vKeep;');
    s.vertexShader = 'attribute float keep; varying float vKeep;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKeep = keep;');
  }); };
  const mat = make(false); mat.userData.cut = make(true); return mat;
}

/** Say when a thing is there in the full ending, by the sunshine: `when` 1 until it comes, 2 only from then on. The shapes are not copied. */
export function mark(object, when) {
  object.traverse((o) => { if (!o.geometry?.attributes.position) return; const was = o.geometry, g = o.isInstancedMesh || o.isSkinnedMesh || o.userData.own ? was : Object.assign(new THREE.BufferGeometry(), { index: was.index, attributes: { ...was.attributes }, groups: was.groups, boundingSphere: was.boundingSphere, boundingBox: was.boundingBox }); g.setAttribute('aMend', new THREE.BufferAttribute(new Float32Array(was.attributes.position.count).fill(when), 1)); o.geometry = g; }); return object;
}

/** For a material that knows nothing of the weather: only there once the sunshine has reached it. */
export function appears(m) {
  if (m.userData.appears) return m; m.userData.appears = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-appears`; m.onBeforeCompile = function (s, r) {
    was.call(this, s, r); s.uniforms.uThaw = weather.uThaw; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vThaw_;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q_ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq_ = instanceMatrix * q_;\n#endif\nvThaw_ = (modelMatrix * q_).xz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vThaw_; uniform vec4 uThaw;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uThaw.z - distance(vThaw_, uThaw.xy) < uThaw.w * .9) discard;');
  }; m.needsUpdate = true; return m;
}
