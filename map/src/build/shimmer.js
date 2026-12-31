import * as THREE from 'three';

/** The great doorway as somebody sees it who can only half see it: the same shapes, made of nothing but a slow, cold gleam along their edges. */
export function shimmer() {
  return new THREE.ShaderMaterial({
    name: 'shimmer', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 } },
    vertexShader: 'varying vec3 vN, vV, vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 v = viewMatrix * w; vV = -v.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float uT, uK; varying vec3 vN, vV, vW;
      float wave(vec3 p) { return sin(p.x * 1.7 + sin(p.y * 1.1 + uT * .7) * 1.6 + uT * .5) * sin(p.y * 1.3 - uT * .9 + sin(p.x * 2.1) * .8); }
      void main() { float rim = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2), w = .5 + .5 * wave(vW), band = pow(.5 + .5 * sin(vW.y * 2.2 - uT * 1.4 + vW.x * .6), 14.);
        vec3 c = mix(vec3(.12, .5, .62), vec3(.42, .34, .9), w) * (rim * (.35 + .9 * w) + .03) + vec3(.55, .9, 1.) * band * rim * 1.4; gl_FragColor = vec4(c * uK, 1.); }`,
  });
}
