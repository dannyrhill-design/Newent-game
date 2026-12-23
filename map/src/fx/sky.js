import * as THREE from 'three';

export const MOON_DIR = new THREE.Vector3(-0.30, 0.52, 0.80).normalize(); // low in the south, behind the Market House as you arrive

/** Night sky: moon, stars, and cloud that drifts across and lights up in a strike. */
export function sky() {
  const u = { uTime: { value: 0 }, uMoon: { value: MOON_DIR }, uFlash: { value: 0 }, uFlashDir: { value: new THREE.Vector3(1, 0.3, 0) }, uCloud: { value: 0.5 } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      uniform float uTime, uFlash, uCloud; uniform vec3 uMoon, uFlashDir; varying vec3 vD;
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
        float fd = max(dot(d, uFlashDir), 0.);
        c += uFlash * vec3(.62, .7, 1.) * (.06 + .95 * pow(fd, 6.)) * (.25 + f * 1.3) * smoothstep(-.1, .2, d.y + .1);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return { mesh, u };
}
