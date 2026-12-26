import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const CLOSE = 15, SAT = 0.995, HIP = 0.165, LARGER = 1.25; // metres: when the full birds are shown; radians: how far a sitting bird's body tips up; hips above the perch, in lengths; how much larger than life they are, to be seen at night

/** A little of its own colour, so that a bird can be made out against the night. */
function plumage(m, anisotropy) {
  if (m.userData.seen) return; m.userData.seen = true; if (m.map) m.map.anisotropy = anisotropy; m.customProgramCacheKey = () => 'raptor';
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.8, 1., 1.25) * .11;'); };
}

/** One bird of a kind, in its three states: `full` for close to, `air` for far off and flying, `sat` for far off and perched. `p` has its parts by name. */
export function bird(kit, kind) {
  const o = new THREE.Group(), copy = (n) => { const c = clone(kit.of.get(`raptor-${kind}${n}`)); c.position.set(0, 0, 0); c.traverse((m) => { if (m.isMesh) m.castShadow = false; }); o.add(c); const p = {}; c.traverse((k) => { const id = k.name.replace(/_\d+$/, ''); p[id] ??= k; }); return { c, p }; };
  const full = copy(''), air = copy('-air'), sat = copy('-sat'); for (const v of [full, air]) for (const k of ['wing-l', 'wing-r', 'tip-l', 'tip-r']) if (v.p[k]) v.p[k].rotation.order = 'ZYX'; return { o, full, air, sat };
}

/** Its wings, for `q`: { flap, beat, claws, sweep, sit }. `whole`: the full bird, whose wings bend in the middle. */
export function wings(p, q, whole) {
  const f = q.flap * Math.sin(q.beat), up = 0.10 + 0.62 * f + 0.5 * q.claws * (1 - q.sweep), back = 0.72 * q.sweep + 0.9 * q.sit, tip = 0.05 + q.flap * (0.12 + 0.55 * Math.sin(q.beat - 0.9));
  for (const [k, s] of [['l', 1], ['r', -1]]) { p[`wing-${k}`].rotation.set(0, s * back * (whole ? 1 : 1.25), s * up); if (whole) p[`tip-${k}`].rotation.set(0, s * (1.15 * q.sweep + 1.1 * q.sit), s * (tip - 0.1)); }
}

/** Draws the birds of world/raptors.js from models/places/raptors.json. Returns what moves them: (eye, far, dt). */
export function drawRaptors(kit, birds, group, anisotropy) {
  for (const o of kit.of.values()) if (o.isMesh) for (const m of [o.material].flat()) plumage(m, anisotropy);
  const all = birds.list.map((q) => { const b = bird(kit, q.kind); b.o.matrixAutoUpdate = false; group.add(b.o); return { q, ...b }; });
  const size = new THREE.Vector3(LARGER, LARGER, LARGER), turn = new THREE.Euler(0, 0, 0, 'YXZ'), feathers = loose(group);
  birds.seen = true; birds.shed = (q) => feathers.burst(q);
  return (eye, far, dt) => {
    feathers.update(dt);
    for (const { q, o, full, air, sat } of all) {
      const d = Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z); o.visible = d < far + 25; if (!o.visible) continue;
      const near = d < CLOSE, seated = q.sit > 0.6; full.c.visible = near; air.c.visible = !near && !seated; sat.c.visible = !near && seated; const z = q.size, k = q.sit;
      o.matrix.makeRotationFromEuler(turn.set(-q.pitch * (1 - k), q.yaw, q.roll * (1 - k))).scale(size).setPosition(q.x, q.y, q.z); o.matrixWorldNeedsUpdate = true;
      if (near) {
        const p = full.p; p.body.position.y = (HIP + 0.055) * z * k; p.body.rotation.x = -SAT * k - 0.5 * q.claws * (1 - k) * (1 - q.sweep); p.head.rotation.set(SAT * 0.94 * k + 0.3 * q.claws * (1 - k), q.head, 0, 'XYZ'); p.tail.rotation.x = 0.14 * k - 0.35 * q.claws * (1 - k);
        p.legs.position.set(0, (HIP * k - 0.03 * (1 - k)) * z, 0); p.legs.rotation.x = (1 - k) * (1.45 - 2.3 * q.claws); p.folded.visible = seated; for (const w of ['wing-l', 'wing-r']) p[w].visible = !seated; if (!seated) wings(p, q, true);
      } else if (!seated) wings(air.p, q, false);
    }
  };
}

/** Feathers knocked loose when one strikes, drifting down. */
function loose(group) {
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(0.022, 0.05, 0.004, 0.13); shape.lineTo(-0.004, 0.13); shape.quadraticCurveTo(-0.022, 0.05, 0, 0); const g = new THREE.ShapeGeometry(shape, 5); g.center();
  const m = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x2a1e14, emissiveIntensity: 0.5 }), list = Array.from({ length: 12 }, (_, i) => { const o = new THREE.Mesh(g, m); o.visible = false; group.add(o); return { o, age: 9, i }; });
  return {
    burst(q) { for (const f of list) { f.age = 0; f.v = [(Math.random() - 0.5) * 2.4 + q.vel.x * 0.09, Math.random() * 1.6, (Math.random() - 0.5) * 2.4 + q.vel.z * 0.09]; f.o.position.set(q.x + q.vel.x * 0.05, q.y - 0.1, q.z + q.vel.z * 0.05); f.o.visible = true; } },
    update(dt) { for (const f of list) { if (!f.o.visible) continue; if ((f.age += dt) > 3.4) { f.o.visible = false; continue; } const v = f.v; v[0] *= 1 - dt * 1.8; v[2] *= 1 - dt * 1.8; v[1] = Math.max(-0.55, v[1] - dt * 3); const s = Math.sin(f.age * 3.4 + f.i); f.o.position.x += (v[0] + s * 0.35) * dt; f.o.position.y += v[1] * dt; f.o.position.z += (v[2] + Math.cos(f.age * 2.9 + f.i) * 0.35) * dt; f.o.rotation.set(1.2 + s * 0.7, f.i + f.age * 1.3, s); f.o.scale.setScalar(Math.min(1, (3.4 - f.age) * 2)); } },
  };
}
