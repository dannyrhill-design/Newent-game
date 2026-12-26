import * as THREE from 'three';
import { weatherise } from './materials.js';

/**
 * The paint inside St Mary's: brush strokes that creep along their own swirls, colours that drift, and walls that breathe.
 * The pictures are only fetched once you come near the church. With calm motion on, all of it holds still.
 */
const dream = { uDream: { value: 0 }, uGlow: { value: 1 }, uShade: { value: 1 }, uFloor: { value: 0 } };

/** Everything in the room sways by the same rule, so nothing comes apart. Used by the octopus too. */
export const BREATHE = /* glsl */`
vec3 breathe(vec3 p){ float k = smoothstep(1.6, 6., p.y - uFloor); return k * vec3(.075 * sin(uDream * .55 + p.y * .7 + p.z * .35), .045 * sin(uDream * .42 + p.x * .5 + p.z * .4), .075 * sin(uDream * .47 + p.y * .6 + p.x * .4)); }`;
const TURN = /* glsl */`
vec3 turnHue(vec3 c, float a){ const vec3 k = vec3(.57735); return max(vec3(0.), c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1. - cos(a))); }`;

/** size: metres that one unit of the picture's own coordinates covers, across and up; glow: how much light it gives of itself. */
function dreamy(o, { size = [1, 1], glow = 0.3, creep = 0.09, drift = 0.35, relief = 1, key }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, shadowSide: THREE.DoubleSide, ...o });
  return weatherise(m, { porous: 0.1, snow: 0, key: `chapel-${key}` }, (s) => {
    Object.assign(s.uniforms, dream);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uDream, uFloor;${BREATHE}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += breathe(transformed);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDream, uGlow, uShade; float lum_;${TURN}`)
      .replace('#include <map_fragment>', /* glsl */`
        const vec2 size_ = vec2(${size.map((v) => v.toFixed(3)).join(', ')}); vec2 m_ = vMapUv * size_;
        vec2 eddy_ = vec2(sin(m_.y * 1.9 + sin(m_.x * 1.3) * 1.4), cos(m_.x * 1.7 + sin(m_.y * 1.1 + 2.) * 1.5)) * ${creep.toFixed(3)} / size_;
        float a_ = fract(uDream * .05), b_ = fract(a_ + .5); // the same picture twice, each carried a little way and let go while the other shows
        vec4 paint_ = mix(texture2D(map, vMapUv + eddy_ * (a_ - .5)), texture2D(map, vMapUv + eddy_ * (b_ - .5)), abs(a_ * 2. - 1.));
        paint_.rgb = turnHue(paint_.rgb, ${drift.toFixed(2)} * sin(uDream * .16 + m_.x * .33 + m_.y * .27) );
        paint_.rgb *= uShade; diffuseColor *= paint_; lum_ = dot(paint_.rgb, vec3(.3, .59, .11));`)
      .replace('#include <normal_fragment_maps>', /* glsl */`
        { vec3 sx_ = dFdx(vViewPosition), sy_ = dFdy(vViewPosition), r1_ = cross(sy_, normal), r2_ = cross(normal, sx_); float d_ = dot(sx_, r1_); vec2 h_ = vec2(dFdx(lum_), dFdy(lum_)) * ${(0.02 * relief).toFixed(4)}; float near_ = 1. - smoothstep(2.5, 9., length(vViewPosition)); near_ *= smoothstep(.12, .55, abs(dot(normal, normalize(vViewPosition)))); normal = normalize(abs(d_) * normal + sign(d_) * near_ * (h_.x * r1_ + h_.y * r2_)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * uGlow * ${glow.toFixed(3)};`);
  });
}

export class ChapelPaint {
  constructor(base, floor, anisotropy = 4, onPicture = null) {
    this.onPicture = onPicture;
    this.base = base; dream.uFloor.value = floor; this.asked = false; this.anisotropy = anisotropy; this.maps = [];
    const blank = (c) => { const t = new THREE.DataTexture(new Uint8Array([...c, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    const M = (name, c, o, how) => { const m = dreamy({ map: blank(c), ...o }, how); this.maps.push([m, name]); return m; };
    this.mats = {
      fresco: M('walls', [70, 60, 120], { roughness: 0.55 }, { size: [22, 36], glow: 0.42, key: 'fresco' }),
      vault: M('vault', [60, 60, 130], {}, { size: [20, 24], glow: 0.5, key: 'vault' }),
      sky: M('sky', [30, 50, 130], { roughness: 0.7 }, { size: [5.2, 5.2], glow: 0.5, creep: 0.2, drift: 0.7, key: 'sky' }),
      marble: M('floor', [150, 110, 70], { roughness: 0.55 }, { size: [4.4, 4.4], glow: 0.1, creep: 0.07, drift: 0.9, relief: 0.12, key: 'marble' }),
      glasswork: M('sky', [40, 70, 150], { roughness: 0.15, side: THREE.DoubleSide }, { size: [1.8, 1.8], glow: 2.1, creep: 0.12, drift: 2.4, relief: 0.6, key: 'glasswork' }),
      daub: M('daub', [160, 160, 160], { side: THREE.DoubleSide }, { size: [1.2, 1.2], glow: 0.3, creep: 0.03, drift: 0.8, relief: 0.6, key: 'daub' }),
      gilt: M('daub', [160, 160, 160], { roughness: 0.3, metalness: 0.55, side: THREE.DoubleSide }, { size: [1.2, 1.2], glow: 0.3, creep: 0.03, drift: 0.25, relief: 0.4, key: 'gilt' }),
      flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.4) }),
    };
    this.mats.flame.onBeforeCompile = (s) => { Object.assign(s.uniforms, dream); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uDream, uFloor;${BREATHE}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += breathe(transformed);'); };
  }

  /** Fetch the pictures, once. */
  load() {
    if (this.asked) return; this.asked = true; const loader = new THREE.TextureLoader(), got = {};
    for (const [m, name] of this.maps) (got[name] ??= loader.loadAsync(`${this.base}tex/chapel/${name}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.anisotropy; this.onPicture?.(t); return t; })).then((t) => { m.map.dispose(); m.map = t; }, () => { this.asked = false; }); // the next step you take asks again
  }

  /** `near`: metres from the church. `sunny`: the saved town by day, when the light in here is many times stronger and the paint is made darker to match. */
  update(dt, near, calm, sunny = false) { if (near < 70) this.load(); if (!calm) dream.uDream.value += dt; dream.uGlow.value = sunny ? 1.6 : 1; dream.uShade.value = sunny ? 0.36 : 1; }
}
export { dream };
