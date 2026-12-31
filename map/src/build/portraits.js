import * as THREE from 'three';
import { ROOM_LAYER, lit } from '../fx/pub.js';
import { neon } from './pubs.js';

/**
 * The large portrait behind each bar. The photographs are freely licensed and credited on the credits page; only
 * their crop and colouring were changed, never a face. The picture itself is fetched when you first go in.
 * x, y, z is the middle of the picture in the room; `a` the way it faces: 0 is +z, a quarter turn +x.
 */
const Q = Math.PI / 2, GILT = [0.95, 0.62, 0.2];
export const PORTRAITS = {
  roadhouse: [{ pic: 'roadhouse', who: 'David Lynch', x: 12.62, y: 3.92, z: -9, a: -Q, h: 2.4, edge: 'brass', tint: [0.75, 0.42, 0.14] }],
  tavern: [{ pic: 'tavern', who: 'Diane Abbott', x: 10.22, y: 2.78, z: -3.25, a: -Q, h: 1.62, edge: 'brass', tint: GILT, carved: true }],
  gastro: [{ pic: 'gastro', who: 'Danny Dyer', x: -12.08, y: 2.76, z: -7.7, a: Q, h: 1.6, edge: 'brass', tint: [0.7, 0.5, 0.24] }],
  glam: [
    { pic: 'glam', who: 'Prince', x: -14.5, y: 2.12, z: -17.5, a: Q, h: 1.86, edge: 'brass', tint: GILT, glow: [2.4, 0.3, 4.6] },
    { pic: 'glam-2', who: 'Prince', x: 14.5, y: 2.12, z: -17.5, a: -Q, h: 1.86, edge: 'brass', tint: GILT, glow: [4.6, 0.4, 3] },
  ],
};

/** Draws the frames into the room's own batch, in the present frame's room, and returns the pictures to go in them. */
export function hang(b, s, p, frameAt) {
  return (PORTRAITS[p.id] || []).map((o) => {
    const w = o.h * 0.75, t = o.h * 0.055, H = o.h; b.frame(s.local.clone().multiply(frameAt(o.x, o.y, o.z, Math.cos(o.a), -Math.sin(o.a))));
    b.box('paint', 0, 0, -0.035, w + t, H + t, 0.04, null, [0.02, 0.018, 0.016]);
    for (const e of [-1, 1]) { b.box(o.edge, e * (w / 2 + t / 2), 0, 0, t, H + t * 2, 0.09, null, o.tint); b.box(o.edge, 0, e * (H / 2 + t / 2), 0, w, t, 0.09, null, o.tint); b.box(o.edge, e * (w / 2 + t * 0.12), 0, 0.035, t * 0.24, H, 0.05, null, o.tint.map((v) => v * 1.3)); b.box(o.edge, 0, e * (H / 2 + t * 0.12), 0.035, w, t * 0.24, 0.05, null, o.tint.map((v) => v * 1.3)); }
    if (o.carved) for (const e of [-1, 1]) for (const q of [-1, 1]) for (let i = 0; i < 5; i++) b.box(o.edge, e * (w / 2 + t * 0.55 - (i > 2 ? (i - 2) * t : 0)), q * (H / 2 + t * 0.55 - (i < 3 ? i * t : 0)), 0.05, t * 0.8, t * 0.8, 0.05, [0, 0, 0.785 + i * 0.3], o.tint.map((v) => v * 1.15));
    if (o.glow) { const u = w / 2 + t * 1.35, v = H / 2 + t * 1.35; neon(b, [[-u, -v, 0], [u, -v, 0], [u, v, 0], [-u, v, 0], [-u, -v, 0]], o.glow, 0.022); }
    b.frame(s.local);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), lit(new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.55 }))); m.position.set(o.x + 0.012 * Math.sin(o.a), o.y, o.z + 0.012 * Math.cos(o.a)); m.rotation.y = o.a; m.name = 'portrait'; m.userData = o; m.layers.set(ROOM_LAYER); return m;
  });
}

/** Fetch the pictures of a room, once. */
export function unveil(room, base) {
  for (const m of room?.portraits || []) { if (m.asked) continue; m.asked = true; new THREE.TextureLoader().load(`${base}portrait/bars/${m.userData.pic}.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; Object.assign(m.material, { map: t, emissiveMap: t, emissiveIntensity: m.userData.pic === 'gastro' ? 0.12 : 0.3 }); m.material.color.set(0xffffff); m.material.emissive.set(0xffffff); m.material.needsUpdate = true; }, undefined, () => { m.asked = false; }); }
}
