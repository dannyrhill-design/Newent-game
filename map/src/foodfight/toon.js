import * as THREE from 'three';

/**
 * How the Food Fight is drawn: flat colour in two or three steps like a painted cel, with ink lines put round
 * everything afterwards. Every surface knows about the club too: its darkness, its four roaming lights and the
 * specks from the mirror balls.
 */
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const LIGHT = { uTime: { value: 0 }, uClub: { value: 0 }, uBeat: { value: 0 }, uSpin: { value: 0 }, uBall: { value: v3(0, 7.6, 0) }, uAim: { value: [0, 1, 2, 3].map(() => v3()) }, uHue: { value: [0, 1, 2, 3].map(() => v3(1, 1, 1)) }, uFrom: { value: [0, 1, 2, 3].map(() => v3(0, 9, 0)) }, uTint: { value: v3(1, 1, 1) } };
const VERT = /* glsl */`
  attribute vec3 color; varying vec3 vN, vW, vC; varying vec2 vUv; uniform vec3 uColour;
  #ifdef DANCE
  attribute vec4 aWho; uniform float uTime, uBeat, uCheer;
  #endif
  void main(){ vec4 p = vec4(position, 1.); vec3 n = normal; vUv = uv; vC = uColour;
  #ifdef COLOURED
    vC *= color;
  #endif
  #ifdef DANCE
    { float t = uTime * (5.4 + aWho.y * 1.2) + aWho.x * 6.28, up = smoothstep(.75, 1.35, p.y), sway = sin(t * .5) * .10 * p.y; p.x += sway + up * sin(t) * .05; p.y += abs(sin(t * .5)) * (.05 + .16 * uCheer) * (.3 + p.y * .4); float arm = smoothstep(.2, .34, abs(position.x)); p.y += arm * (uCheer * (.62 + .2 * sin(t * 2.)) + .12 * sin(t + sign(position.x) * 1.2)); p.x -= sign(position.x) * arm * uCheer * .1; }
  #endif
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC *= instanceColor;
  #endif
    vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
  uniform float uTime, uClub, uBeat, uSpin, uGlow, uShine; uniform vec3 uBall, uAim[4], uHue[4], uFrom[4], uTint; varying vec3 vN, vW, vC; varying vec2 vUv;
  #ifdef MAP
  uniform sampler2D tMap;
  #endif
  float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  void main(){
    vec3 c = vC, N = normalize(vN), E = normalize(cameraPosition - vW); float a = 1.; if (!gl_FrontFacing) N = -N;
  #ifdef MAP
    vec4 t = texture2D(tMap, vUv); c *= t.rgb; a = t.a; if (a < .35) discard;
  #endif
    float l = dot(N, normalize(vec3(.35, .9, .45))) * .5 + .5, band = smoothstep(.40, .43, l) * .30 + smoothstep(.70, .73, l) * .14 + .56, shine = uShine * smoothstep(.93, .95, dot(N, normalize(normalize(vec3(.35, .9, .45)) + E))), rim = smoothstep(.70, .76, 1. - max(0., dot(N, E)));
    vec3 day = c * mix(vec3(.80, .70, .98), vec3(1.03, 1., .95), (band - .5) * 2.) * band * .9 * uTint + shine * vec3(.9) + rim * c * .22;
    vec3 night = c * vec3(.10, .085, .22) * (.55 + .9 * band) + rim * c * vec3(.25, .12, .55);
    for (int i = 0; i < 4; i++) { vec3 to = vW - uFrom[i]; float d = length(to); vec3 q = to / d, ax = normalize(uAim[i] - uFrom[i]); float k = smoothstep(.965, .972, dot(q, ax)) + .16 * smoothstep(.86, .9, dot(q, ax)), f = dot(N, -q) * .5 + .5; night += c * uHue[i] * k * (smoothstep(.45, .5, f) * .8 + .2) * (.75 + .5 * uBeat); }
    { vec3 q = normalize(vW - uBall); float ph = atan(q.z, q.x) + uSpin, th = acos(clamp(q.y, -1., 1.)); vec2 g = vec2(ph / 6.2832 * 34., th / 3.1416 * 17.), id = floor(g); id.x = mod(id.x, 34.); vec2 u = fract(g) - .5 + (vec2(h1(id), h1(id + 7.)) - .5) * .35; float dot_ = smoothstep(.17, .11, length(u * vec2(max(.25, sin(th)), 1.))) * step(.35, h1(id + 3.)) * step(0., dot(N, -q)) * step(length(q), 2.); vec3 hue = .5 + .5 * cos(6.2832 * (h1(id + 11.) + vec3(0., .33, .67))); night += dot_ * mix(vec3(1.), hue, .55) * (.25 + .75 * c) * .85; }
    gl_FragColor = vec4(mix(day, night, uClub) + c * uGlow, a);
  }`;
/** A painted surface. `glow`: light of its own. `shine`: a hard highlight. `map`: a picture. `dance`: the crowd. */
export function cel({ colour = '#fff', coloured = true, glow = 0, shine = 0, map = null, dance = false, side = THREE.FrontSide, uniforms = {} } = {}) {
  const defines = {}; if (coloured && !map) defines.COLOURED = 1; if (map) defines.MAP = 1; if (dance) defines.DANCE = 1; const c = new THREE.Color(colour);
  return new THREE.ShaderMaterial({ defines, vertexShader: VERT.replace('attribute vec3 color;', coloured && !map ? 'attribute vec3 color;' : ''), fragmentShader: FRAG, side, uniforms: { ...LIGHT, uColour: { value: v3(c.r, c.g, c.b) }, uGlow: { value: glow }, uShine: { value: shine }, tMap: { value: map }, uCheer: { value: 0 }, ...uniforms } });
}
/** Every picture painted larger, for a film seen close to (film.js). */
let sharp = 1; export const sharper = (k) => { sharp = k; };
/** A canvas to paint on. */
export function painted(w, h, draw, { repeat = null } = {}) { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = w * sharp; c.height = h * sharp; q.scale(sharp, sharp); draw(q, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }
