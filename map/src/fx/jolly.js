import * as THREE from 'three';
import { packed } from '../build/props.js';
import { noise } from './title.js';

/**
 * Once Newent is saved, what lived at the bottom of the lake is pleased to see people: a great orange arm stands up out of the water and waves at
 * whoever is looking, as somebody waves from a boat. The same arm as the one that gives you a fright in the game (fx/tentacle.js), in better spirits.
 */
const BONE = /^arm_(\d\d)$/, N = 30, V = (...a) => new THREE.Vector3(...a);

export class Jolly {
  /** `base`: of the site's files. `size`: 1 is some nine metres out of the water. `far`: the lighter copy will do. `late`: seconds out of step with the others. */
  constructor({ base, size = 1.9, far = false, calm = false, late = 0 }) {
    this.group = new THREE.Group(); this.group.name = 'jolly arm'; this.calm = calm; this.size = size; this.group.scale.set(size * 1.3, size, size * 1.3); this.late = late;
    this.loaded = packed(`${base}models/tentacle/`, `${far ? 'far' : 'near'}.json`).then(({ scene }) => {
      this.bones = Array(N).fill(null); scene.traverse((o) => { const m = BONE.exec(o.name); if (m) this.bones[+m[1]] = o; if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = true; const suckers = /Sucker/.test(o.material.name), old = o.material; o.material = new THREE.MeshPhongMaterial({ map: old.map, normalMap: old.normalMap, color: suckers ? 0xffc9a0 : 0xff5a1c, emissive: suckers ? 0x3a1a0c : 0x5a1400, shininess: 70, specular: 0x555555 }); o.material.color.multiplyScalar(suckers ? 1.3 : 2.2); });
      this.rest = this.bones.map((b) => b?.quaternion.clone()); this.group.add(scene); this.foam();
    }).catch((e) => console.warn('Nothing waves from the lake:', e));
  }

  /** Rings on the water round it, and a collar of foam. */
  foam() {
    const g = new THREE.RingGeometry(0.5, 4.2, 48, 1).rotateX(-Math.PI / 2); this.u = { uTime: { value: 0 }, uLight: { value: 1 } }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vP; uniform float uTime, uLight; void main(){ float r = length(vP), a = atan(vP.y, vP.x), w = .5 + .5 * sin(r * 7. - uTime * 3.2 + .5 * sin(a * 5. + uTime)), rim = smoothstep(1.25, .8, r + .1 * sin(a * 9. + uTime * 2.)); float k = max(rim * .85, .34 * pow(w, 5.)) * smoothstep(4.2, 1.6, r); gl_FragColor = vec4(vec3(.85, .95, 1.) * uLight, k); }' })); m.position.y = 0.04; this.group.add(m);
  }

  /** Where it stands in the water. */
  place(x, y, z) { this.group.position.set(x, y, z); return this; }

  /** `t`: seconds; `eye`: whoever it waves at; `light`: of the day, for the foam. */
  update(t, eye, light = 1) {
    if (!this.rest) return; t += this.late; const { group: g } = this, yaw = Math.atan2(eye.x - g.position.x, eye.z - g.position.z); g.rotation.y = yaw; const k = this.calm ? 0.55 : 1, beat = t * 3.4 * k, bob = Math.sin(t * 1.7 * k); g.children[0].position.y = 0.12 * bob; this.u.uTime.value = t; this.u.uLight.value = light;
    // the lower half leans and sways a little; the upper half swings from side to side like a hand, its tip a beat behind, and curls over towards you
    const q = new THREE.Quaternion(), e = new THREE.Euler(), big = 0.8 + 0.2 * Math.sin(t * 0.6); this.bones.forEach((b, i) => { if (!b) return; const u = i / (N - 1), hand = THREE.MathUtils.smoothstep(u, 0.34, 0.62), tip = THREE.MathUtils.smoothstep(u, 0.72, 1); e.set((0.012 + 0.05 * tip) * (1 + 0.3 * Math.sin(t * 1.1)) - 0.022 * (1 - hand) * (u > 0.1), 0.01 * Math.sin(t * 0.8 + i * 0.2), 0.03 * (1 - hand) * Math.sin(t * 0.9 + 0.6) * (u > 0.08) + hand * (1 - 0.35 * tip) * 0.115 * big * Math.sin(beat - u * 2.6) + tip * (0.17 + 0.09 * Math.sin(beat - 2.4))); b.quaternion.copy(this.rest[i]).multiply(q.setFromEuler(e)); });
  }
  dispose() { this.group.traverse((o) => { o.geometry?.dispose(); if (o.material) { for (const k of ['map', 'normalMap']) o.material[k]?.dispose(); o.material.dispose(); } }); this.group.removeFromParent(); }
}

/**
 * Places in the lake for a few of them, so that there is one to be seen from as much as can be of the way `way(t)`: [{ x, z }]. `lake`: world/lake.js;
 * `times`: the seconds that matter; `most`: how many at the most.
 */
export function afloat(lake, way, times, { most = 3, fov = 84, near = 15, far = 400, deep = 7, apart = 26 } = {}) {
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), views = times.map(way), spots = []; for (let i = 0; i < 900; i++) { const x = lake.x0 + (lake.x1 - lake.x0) * noise(i, 81), z = lake.z0 + (lake.z1 - lake.z0) * noise(i, 82); if (lake.signed(x, z) > -deep) continue;
    spots.push({ x, z, seen: views.map((q) => { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), off = Math.abs(wrap(Math.atan2(-dx, -dz) - q.yaw)), down = Math.abs(Math.atan2(lake.y + 8 - q.y, d) - q.pitch); return d > near && d < far && off < (fov * Math.PI) / 360 && down < 0.4 ? 0.6 + 14 / (d + 14) - off * 0.35 : 0; }), close: views.some((q) => Math.hypot(x - q.x, z - q.z) < 9 && q.y < lake.y + 24) }); }
  const out = [], had = times.map(() => 0); while (out.length < most) { let best = null; for (const s of spots) { if (s.close || out.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < apart)) continue; const gain = s.seen.reduce((a, v, k) => a + Math.max(0, v - had[k]), 0); if (!best || gain > best.gain) best = { ...s, gain }; } if (!best || (out.length && best.gain < 0.5)) break; out.push(best); best.seen.forEach((v, k) => { had[k] = Math.max(had[k], v); }); } return out;
}
