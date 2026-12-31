import * as THREE from 'three';
import { SAVED } from '../world/saved.js';

/** Where the light comes from: the moon, low in the south behind the Market House as you arrive, or the sun, high in the south-west, once Newent is saved. */
export const MOON_DIR = new THREE.Vector3(...(SAVED ? [-0.50, 0.70, 0.52] : [-0.30, 0.52, 0.80])).normalize();

/** A summer sky, for the saved town and for the last scene, where it turns to evening and to night: `sky_(direction, stars)`. */
const DAY = /* glsl */`
  uniform float uDay, uGlow, uNight; uniform vec3 uSun, uFlash;
  float h_(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h_(i), h_(i+vec2(1,0)), f.x), mix(h_(i+vec2(0,1)), h_(i+vec2(1,1)), f.x), f.y); }
  float fbm_(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n_(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
  vec3 sky_(vec3 d, float stars){ float y = max(d.y, 0.), m = max(dot(d, uSun), 0.), w = max(dot(normalize(d.xz + 1e-4), normalize(uSun.xz)), 0.);
    vec3 c = uDay * mix(vec3(.42, .60, .80), vec3(.055, .19, .53), pow(y, .5)) + uGlow * (mix(vec3(.62, .22, .11), vec3(.10, .08, .20), smoothstep(0., .45, y)) * (.35 + .65 * w) + vec3(.9, .34, .08) * pow(w, 3.) * exp(-y * 7.) * .8) + uNight * mix(vec3(.018, .026, .060), vec3(.004, .007, .024), pow(y, .5));
    c += (vec3(1., .93, .78) * uDay + vec3(1., .5, .2) * uGlow) * (pow(m, 900.) * 6. + pow(m, 40.) * .16);
    if (d.y > .015) { vec2 p = d.xz / (d.y + .12) * .9 + vec2(uTime * .006, uTime * .002); float f = fbm_(p + .5 * fbm_(p * 1.7)), k = smoothstep(.50, .74, f) * smoothstep(.015, .16, d.y), under = smoothstep(.55, .95, f);
      vec3 cloud = uDay * mix(vec3(.96, .95, .92), vec3(.60, .66, .74), under * .7) + uGlow * mix(vec3(.95, .42, .26), vec3(.34, .18, .28), under) * (.4 + .6 * w) + uNight * vec3(.014, .018, .034) + uFlash * .035; c = mix(c, cloud, k * .85);
      if (stars > 0.) { vec2 st = d.xz / (d.y + .4) * 95.; float s = h_(floor(st)); c += uNight * stars * step(.982, s) * smoothstep(.2, 0., length(fract(st) - .5)) * (.5 + .5 * sin(uTime * 2. + s * 900.)) * .5 * (1. - k); } }
    return c + uFlash * .008 * (1. - y); }`;
export const DAY_SKY = `uniform float uTime; ${DAY}`;


/** Night sky: moon, stars, and cloud that drifts across. `uDawn` brings the day, with the sun where the moon was. */
export function sky() {
  if (SAVED) return day();
  const u = { ...noon(), uMoon: { value: MOON_DIR }, uCloud: { value: 0.5 }, uDawn: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      uniform float uTime, uCloud, uDawn; uniform vec3 uMoon; varying vec3 vD; ${DAY}
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(vD); float m = max(dot(d, uMoon), 0.), y = max(d.y, 0.);
        vec3 c = mix(vec3(.020, .028, .045), vec3(.003, .005, .012), pow(y, .45));
        vec2 st = d.xz / (abs(d.y) + .4) * 90.; float s = h(floor(st)); vec2 so = fract(st) - .5;
        c += step(.985, s) * smoothstep(.16, 0., length(so)) * (.5 + .5 * sin(uTime * 2. + s * 900.)) * .22 * smoothstep(.05, .4, d.y);
        float ang = acos(min(m, 1.)), disc = smoothstep(.0178, .0168, ang);
        float mare = fbm(d.xy * 55.); vec3 moon = vec3(1., .96, .86) * disc * (.55 + .75 * mare) * 7.;
        vec2 p = d.xz / (d.y + .18) * 1.15 + vec2(uTime * .012, uTime * .005);
        float f = fbm(p + fbm(p * 1.7 + 4.) * .7), cl = smoothstep(.62 - uCloud * .42, .92 - uCloud * .3, f) * smoothstep(-.02, .12, d.y);
        float edge = 1. - smoothstep(.0, .55, abs(cl - .35));
        vec3 lit = vec3(.010, .014, .022) + vec3(.45, .52, .62) * (pow(m, 60.) * .45 + pow(m, 9.) * .055) * (.35 + edge);
        c = mix(c + moon, lit * (.6 + f), cl * .93);
        c += vec3(.55, .6, .68) * (pow(m, 260.) * .55 + pow(m, 28.) * .045) * (1. - cl * .6);
        if (uDawn > 0.) c = mix(c, sky_(d, 0.), uDawn);
        c += uFlash * (.18 + .5 * cl * f);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), mat);
  mesh.frustumCulled = false; mesh.renderOrder = 10; /* last of the solid things, so only where there is nothing in front of it */
  return { mesh, u };
}

/** What `DAY_SKY` needs to know, at noon. */
export const noon = () => ({ uTime: { value: 0 }, uDay: { value: 1 }, uGlow: { value: 0 }, uNight: { value: 0 }, uSun: { value: MOON_DIR }, uFlash: { value: new THREE.Color(0, 0, 0) } });

/** The same dome, with the sun in it. */
function day() {
  const u = { ...noon(), uCloud: { value: 0 } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `${DAY_SKY} varying vec3 vD; void main(){ gl_FragColor = vec4(sky_(normalize(vD), 0.), 1.); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 10; /* last of the solid things, so only where there is nothing in front of it */ return { mesh, u };
}
