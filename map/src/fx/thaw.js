import * as THREE from 'three';

/**
 * The curse lifting from the town while you watch, for the full ending. Two things are turned together: `dawn`, 0 to 1,
 * takes the light from the moonlit night to the sunshine of the saved town, with the sun where the moon was; and the ring
 * of sunshine (`uThaw` in materials.js) spreads over the ground from one spot, and whatever it passes over is mended.
 */
const NIGHT = { light: new THREE.Color(0xa9c1ff), power: 2.3, sky: new THREE.Color(0x5d7199), earth: new THREE.Color(0x1c1a17), fill: 0.9, seen: 0.9, exposure: 4.4 };
const DAY = { light: new THREE.Color(0xfff0d6), power: 3.4, sky: new THREE.Color(0xa9cbff), earth: new THREE.Color(0x6b6a4a), fill: 3.6, seen: 1, exposure: 1.9 }; // the saved town's own, but for a little more light in the shade: what it reflects here is still the night
const mix = (a, b, t) => a + (b - a) * t, turn = (a, b, t) => a * (b / a) ** t; // light is felt as a ratio

export class Thaw {
  constructor({ weather, moon, ambient, heavens, post, scene }) { Object.assign(this, { weather, moon, ambient, heavens, post, scene }); this.dawn = 0; }

  /** Where the sunshine is, and how far it has got: `far` in metres, 0 for none. */
  spread(x, z, far, soft = 7) { this.weather.uThaw.value.set(x, z, far, soft); }

  /** `k`: how far the night has turned to day; `moonlight`: how bright the night's own moon is just now; `fill`: how much more light than usual there is in the shade by day. */
  light(k, moonlight = 1, fill = 1) {
    this.dawn = k; const { moon, ambient, heavens, post, scene } = this;
    moon.color.copy(NIGHT.light).lerp(DAY.light, k); moon.intensity = turn(NIGHT.power * Math.max(0.1, moonlight), DAY.power, k);
    ambient.color.copy(NIGHT.sky).lerp(DAY.sky, k); ambient.groundColor.copy(NIGHT.earth).lerp(DAY.earth, k); ambient.intensity = turn(NIGHT.fill, DAY.fill * fill, k);
    scene.environmentIntensity = mix(NIGHT.seen, DAY.seen, k); heavens.u.uDawn.value = post.u.uDawn.value = k; post.final.uniforms.uJoy.value = k;
  }

  /** What the picture is multiplied by, so that the eye keeps up with the light. */
  get exposure() { return turn(NIGHT.exposure, DAY.exposure, this.dawn); }

  /** Back to the ruined town at night. */
  clear() { this.spread(0, 0, 0); this.light(0); }
}
