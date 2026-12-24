import * as THREE from 'three';
import { mirrored } from './water.js';

/**
 * The light that says "over here": a soft golden column standing in the air above the ferry bell, a glow round the bell, and
 * sparks drifting up. It shows over the tops of the trees from right across the lake, and is only as bright as `update` is told.
 */
export const TALL = 34; // metres
export class Beacon {
  constructor() {
    this.group = new THREE.Group(); this.group.name = 'beacon'; const u = (this.u = { uTime: { value: 0 }, uPower: { value: 0 }, uFar: { value: 0 }, uFull: { value: 1 } });
    const soft = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }, g = new THREE.CylinderGeometry(1, 0.55, TALL, 28, 24, true); g.translate(0, TALL / 2, 0);
    this.column = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...soft, side: THREE.DoubleSide, uniforms: u,
      // far off it is drawn wider, or it would be thinner than a dot on a small screen
      vertexShader: 'uniform float uFar; varying float vUp, vEdge; varying vec3 vP; void main(){ vUp = uv.y; vec3 p = position; p.xz *= 1.25 + uFar * 1.75; vP = p; vec4 e = modelViewMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * normal), d = normalize(e.xyz); d.y = 0.; vec3 m = n; m.y = 0.; vEdge = abs(dot(normalize(m), normalize(d))); gl_Position = projectionMatrix * e; }',
      fragmentShader: 'uniform float uTime, uPower, uFar; varying float vUp, vEdge; varying vec3 vP; void main(){ float a = pow(vEdge, 3.2) * pow(1. - vUp, 1.3) * smoothstep(.02, .16, vUp), w = .82 + .18 * sin(vP.y * .9 - uTime * 2.2 + sin(vP.y * .31)); gl_FragColor = vec4(vec3(1., .5, .12) * a * w * uPower * (.32 + .65 * uFar), 1.); }' }));
    const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,205,1)'); r.addColorStop(0.18, 'rgba(255,200,110,.55)'); r.addColorStop(0.5, 'rgba(255,160,60,.13)'); r.addColorStop(1, 'rgba(255,140,40,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ ...soft, map })); this.halo.position.y = 2.1;
    const n = 46, at = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i * 2.39996, d = 0.25 + 0.75 * ((i * 0.618) % 1); at.set([Math.cos(a) * d, (i * 0.7548) % 1, Math.sin(a) * d], i * 3); } const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(at, 3)); s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 0), 9);
    this.sparks = new THREE.Points(s, new THREE.ShaderMaterial({ ...soft, uniforms: { ...u, map: { value: map }, uSize: (this.size = { value: 400 }) },
      vertexShader: 'uniform float uTime, uSize; varying float vA; void main(){ float h = fract(position.y + uTime * .045); vec3 p = vec3(position.x + .25 * sin(uTime * .7 + position.y * 40.), .8 + h * 10., position.z + .25 * cos(uTime * .6 + position.y * 31.)); vA = smoothstep(0., .1, h) * (1. - h); vec4 e = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * e; gl_PointSize = uSize * .09 / -e.z; }',
      fragmentShader: 'uniform sampler2D map; uniform float uPower; varying float vA; void main(){ gl_FragColor = vec4(texture2D(map, gl_PointCoord).rgb * texture2D(map, gl_PointCoord).a * vA * uPower * 1.5, 1.); }' }));
    this.group.add(this.column, this.halo, this.sparks); mirrored(this.group); this.group.visible = false;
  }

  /** `power` 0 to 1; `ring` 0 to 1 just after the bell sounds, when it all swells a little. `far`: metres from whoever is looking. */
  update(time, power, ring, far, height) {
    this.group.visible = power > 0.005; if (!this.group.visible) return; const { u } = this, away = Math.min(1, Math.max(0, (far - 12) / 70)), swell = power * (1 + 0.6 * ring);
    u.uTime.value = time; u.uPower.value = swell; u.uFar.value = away; this.size.value = height; this.halo.scale.setScalar((1.9 + 3.6 * away) * (1 + 0.35 * ring)); this.halo.material.opacity = Math.min(1, (0.2 + 0.75 * away) * swell);
  }
}
