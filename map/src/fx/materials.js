import * as THREE from 'three';

/** Uniforms shared by every surface so weather changes reach the whole town at once. */
export const weather = {
  uTime: { value: 0 }, uWet: { value: 0.35 }, uSnow: { value: 0 },
  uCover: { value: null }, uCoverInfo: { value: new THREE.Vector3(80, 40, 60) }, uCoverAt: { value: new THREE.Vector2() },
};

const COMMON = /* glsl */`
uniform float uTime, uWet, uSnow; uniform sampler2D uCover; uniform vec3 uCoverInfo; uniform vec2 uCoverAt;
varying vec3 vWPos;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float coverY(vec2 xz){ xz -= uCoverAt; return uCoverInfo.y - texture2D(uCover, vec2(xz.x, -xz.y) / uCoverInfo.x * .5 + .5).r * uCoverInfo.z; }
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

function patch(material, { ground = false, porous = 0.5, snow = 1, key = '' } = {}, extra) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, weather);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp_ = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp_ = instanceMatrix * wp_;
        #endif
        vWPos = (modelMatrix * wp_).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= .16 + .84 * open_;
        reflectedLight.indirectSpecular *= .06 + .94 * open_ * open_;`);
    if (!ground) s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 gN_ = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
        float open_ = skyOpen(vWPos + gN_ * .35, 1.6);
        float wet_ = uWet * open_ * ${porous.toFixed(2)};
        float grime_ = vnoise(vWPos.xz * .55 + vWPos.y * .31) * .6 + vnoise(vec2(vWPos.x + vWPos.z, vWPos.y * .25) * 2.3) * .4;
        diffuseColor.rgb *= mix(.62, 1.08, grime_) * mix(1., .52, wet_);
        float lies_ = ${snow.toFixed(2)} * smoothstep(.3, .75, gN_.y) * smoothstep(.3, .8, open_) * settled(vWPos.xz, .15);
        diffuseColor.rgb = mix(diffuseColor.rgb, SNOW, lies_ * .92);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - lies_;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, roughnessFactor * .42 + .04, wet_ * (.55 + .45 * abs(gN_.y))); roughnessFactor = mix(roughnessFactor, .92, lies_);');
    extra?.(s);
  };
  material.customProgramCacheKey = () => `newent-${ground}-${porous}-${snow}-${key}`;
  return material;
}
export { patch as weatherise };

/** Leaded coloured glass, drawn small: diamonds in dull jewel colours, a few panes gone. */
function stainedGlass() {
  const S = 512, c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d'), n = 12, k = S / n;
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#050505'; g.fillRect(0, 0, S, S);
  for (let j = 0; j < n * 2; j++) for (let i = 0; i < n; i++) {
    const x = (i + (j % 2) / 2) * k, y = (j * k) / 2, hue = [355, 218, 42, 205, 135, 30][Math.floor(r() * 6)], gone = r() < 0.09;
    g.fillStyle = gone ? '#000' : `hsl(${hue + r() * 14},${40 + r() * 30}%,${20 + r() * 26}%)`;
    for (const dx of [0, S]) { g.beginPath(); g.moveTo(x - dx + k / 2, y + 2); g.lineTo(x - dx + k - 2, y + k / 2); g.lineTo(x - dx + k / 2, y + k - 2); g.lineTo(x - dx + 2, y + k / 2); g.closePath(); g.fill(); }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  return { map, emissiveMap: map };
}

export async function loadMaterials(base, onStep, anisotropy) {
  const loader = new THREE.TextureLoader();
  const tex = async (name, srgb) => {
    const t = await loader.loadAsync(`${base}tex/${name}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    onStep(); return t;
  };
  const set = async (name) => { const [map, normalMap, arm] = await Promise.all([tex(name + '_diff', true), tex(name + '_nor_gl'), tex(name + '_arm')]); return { map, normalMap, roughnessMap: arm, aoMap: arm }; };
  const names = { brick: 'red_bricks_04', whitebrick: 'whitewashed_brick', plaster: 'beige_wall_002', concrete: 'concrete_wall_006', stone: 'stone_brick_wall_001', clay: 'clay_roof_tiles_03', slate: 'grey_roof_01', wood: 'old_planks_02', door: 'medieval_wood' };
  const sets = Object.fromEntries(await Promise.all(Object.entries(names).map(async ([k, n]) => [k, await set(n)])));
  // walls are single sheets: both faces must cast shadows or the moon shines through the rooms
  const std = (o, p) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide, ...o }), p);
  const m = {
    brick: std({ ...sets.brick, color: 0xb0a49c }), whitebrick: std({ ...sets.whitebrick, color: 0xb9b4aa }),
    plaster: std({ ...sets.plaster, color: 0xd8d2c4, normalScale: new THREE.Vector2(1.6, 1.6) }), concrete: std({ ...sets.concrete, color: 0xffffff }),
    stone: std({ ...sets.stone, color: 0xd8cfbf }), clay: std({ ...sets.clay, color: 0x9a7d70, side: THREE.DoubleSide }), slate: std({ ...sets.slate, color: 0xb8bcc6, side: THREE.DoubleSide }),
    wood: std({ ...sets.wood, color: 0xc8c0b4 }), darkwood: std({ ...sets.wood, color: 0xd8c8b4, normalScale: new THREE.Vector2(1.7, 1.7) }), door: std({ ...sets.door, color: 0xc0b8ac }),
    pale: std({ map: sets.plaster.map, normalMap: sets.wood.normalMap, roughness: 0.72, color: 0xb8b4a8 }),
    metal: std({ roughness: 0.5, metalness: 0.65, color: 0x7d7a74 }), iron: std({ roughness: 0.55, metalness: 0.7, color: 0x24262a }),
    red: std({ roughness: 0.42, metalness: 0.1, color: 0x7a120e, normalMap: sets.plaster.normalMap }),
    lead: std({ roughness: 0.6, metalness: 0.4, color: 0x5a5e66 }),
    glass: std({ roughness: 0.14, metalness: 0, color: 0x0b0f14, envMapIntensity: 2.2, normalMap: sets.plaster.normalMap, normalScale: new THREE.Vector2(0.12, 0.12), side: THREE.DoubleSide }, { porous: 0.2, snow: 0.5, key: 'glass' }),
    leaded: std({ roughness: 0.22, color: 0x26302e, transparent: true, opacity: 0.62, envMapIntensity: 2, side: THREE.DoubleSide, depthWrite: false }, { porous: 0.2, snow: 0.5, key: 'glass' }),
    lines: std({ map: sets.concrete.map, color: 0xffe27a, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    stain: std({ ...stainedGlass(), roughness: 0.3, color: 0x6a6a6a, emissive: 0xffffff, emissiveIntensity: 0.05, side: THREE.DoubleSide }, { porous: 0.2, snow: 0.5, key: 'glass' }),
    thatch: std({ map: sets.wood.map, normalMap: sets.wood.normalMap, normalScale: new THREE.Vector2(2, 2), color: 0x9a8a68, roughness: 1, side: THREE.DoubleSide }),
    sheet: std({ map: sets.plaster.map, normalMap: sets.plaster.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.55, metalness: 0.25, color: 0xb0b0ac, side: THREE.DoubleSide }),
    ember: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.15, 0.045) }),
    water: std({ roughness: 0.05, metalness: 0, color: 0x05080a, envMapIntensity: 1.6, normalMap: sets.plaster.normalMap, normalScale: new THREE.Vector2(0.22, 0.22) }, { porous: 0.2, snow: 0, key: 'glass' }),
    // south windows of the church: moonlight passes through
    moonglass: std({ ...stainedGlass(), roughness: 0.3, color: 0x8a8a8a, emissive: 0xffffff, emissiveIntensity: 0.1, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }, { porous: 0.2, snow: 0.5, key: 'glass' }),
    flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.4) }),
    void: new THREE.MeshBasicMaterial({ color: 0x010102, side: THREE.DoubleSide }),
    opal: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 0.6, vertexColors: true }),
  };
  m.ground = await groundMaterial(loader, base, onStep, anisotropy);
  return m;
}

async function groundMaterial(loader, base, onStep, anisotropy) {
  const layers = ['asphalt_02', 'floor_pattern_02', 'concrete_pavement', 'forest_leaves_03'], S = 1024;
  const cnv = Object.assign(document.createElement('canvas'), { width: S, height: S }), ctx = cnv.getContext('2d', { willReadFrequently: true });
  const array = async (suffix, srgb) => {
    const data = new Uint8Array(S * S * 4 * layers.length);
    const imgs = await Promise.all(layers.map((n) => new THREE.ImageLoader().loadAsync(`${base}tex/${n}_${suffix}.webp`)));
    imgs.forEach((im, i) => { ctx.setTransform(1, 0, 0, -1, 0, S); ctx.drawImage(im, 0, 0, S, S); data.set(ctx.getImageData(0, 0, S, S).data, i * S * S * 4); onStep(); });
    const t = new THREE.DataArrayTexture(data, S, S, layers.length);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = anisotropy; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return t;
  };
  const [diff, nor, arm] = await Promise.all([array('diff', true), array('nor_gl'), array('arm')]);
  const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
  mat.userData.u = { gDiff: { value: diff }, gNor: { value: nor }, gArm: { value: arm }, gMask: { value: null }, gSize: { value: 260 }, gAt: { value: new THREE.Vector2() } };
  return patch(mat, { ground: true }, (s) => {
    Object.assign(s.uniforms, mat.userData.u);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', /* glsl */`
      if (vKeep < 0.) discard;
      vec2 xz_ = vWPos.xz;
      vec2 wob_ = (vec2(vnoise(xz_ * 2.7), vnoise(xz_ * 2.7 + 40.)) - .5) * .5;
      vec2 mu_ = vec2(xz_.x - gAt.x + wob_.x * .5, -(xz_.y - gAt.y + wob_.y * .5)) / gSize + .5; vec3 mk_ = texture2D(gMask, mu_).rgb;
      vec4 w_ = vec4(mk_, clamp(1. - mk_.r - mk_.g - mk_.b, 0., 1.));
      float litter_ = smoothstep(.62, .82, vnoise(xz_ * .42 + 3.) * .7 + vnoise(xz_ * 2.1) * .3);
      float gravel_ = smoothstep(.16, .42, min(mk_.r, mk_.g)); w_ = mix(w_, vec4(1., 0., 0., 0.), gravel_);
      w_ = mix(w_, vec4(0., 0., 0., 1.), litter_ * (.85 - .72 * gravel_)); w_ /= dot(w_, vec4(1.));
      vec2 u_[4]; u_[0] = xz_ / 3.4; u_[1] = xz_ / 2.3; u_[2] = xz_ / 2.6; u_[3] = xz_ / 2.4;
      vec3 col_ = vec3(0.), nm_ = vec3(0.), arm_ = vec3(0.);
      for (int i = 0; i < 4; i++){ vec3 q = vec3(u_[i].x, -u_[i].y, float(i)); col_ += texture(gDiff, q).rgb * w_[i]; nm_ += (texture(gNor, q).xyz * 2. - 1.) * w_[i]; arm_ += texture(gArm, q).rgb * w_[i]; }
      float big_ = vnoise(xz_ * .13) * .5 + vnoise(xz_ * .7) * .5;
      col_ *= mix(.5, .95, big_) * mix(vec3(1.), vec3(.72, .84, .62), w_.z * smoothstep(.55, .9, vnoise(xz_ * 1.3 + 9.)));
      col_ *= mix(vec3(1.), vec3(2.7, 2.35, 1.8), gravel_ * w_.x);
      float open_ = skyOpen(vWPos + vec3(0., .15, 0.), 2.6);
      float wet_ = uWet * smoothstep(.1, .7, open_);
      float pud_ = smoothstep(.60, .70, vnoise(xz_ * .36 + 11.) * .62 + vnoise(xz_ * 1.4) * .24 + (1. - arm_.r) * .2 + w_.x * .07 - .22 * w_.w) * smoothstep(.25, .9, wet_);
      col_ *= mix(1., .5, wet_); col_ *= mix(1., .45, pud_);
      float lies_ = smoothstep(.3, .85, open_) * settled(xz_, .15 * w_.w + .10 * w_.z - .10 * w_.x - .12 * gravel_ + .22 * (1. - arm_.r)) * (1. - .9 * pud_);
      col_ = mix(col_, SNOW * (.9 + .1 * vnoise(xz_ * 23.)), lies_ * .92);
      diffuseColor.rgb = col_;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(arm_.g, arm_.g * .5 + .03, wet_), .035, pud_); roughnessFactor = mix(roughnessFactor, .92, lies_);')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        vec3 wn_ = inverseTransformDirection(normal, viewMatrix);
        wn_ = normalize(wn_ + vec3(nm_.x, 0., -nm_.y) * mix(1., .04, pud_) * (1. - .55 * lies_));
        normal = normalize((viewMatrix * vec4(wn_, 0.)).xyz);`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= arm_.r;\n#include <aomap_fragment>')
      .replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray gDiff, gNor, gArm; uniform sampler2D gMask; uniform float gSize; uniform vec2 gAt; varying float vKeep;');
    s.vertexShader = 'attribute float keep; varying float vKeep;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKeep = keep;');
  });
}
