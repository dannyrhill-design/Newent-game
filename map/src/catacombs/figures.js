import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.js';
import { again } from './assemble.js';
import { FIGURES } from './images.js';

/** The people of the catacombs, read once from their files and then shared: his statues, the lift's assistant and the souls. */
const read = new Map();
export const figure = (name) => { if (!read.has(name)) read.set(name, again(FIGURES[name], (r) => r.arrayBuffer()).then((b) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b, '')).catch((e) => { read.delete(name); throw e; })); return read.get(name); };
export const has = (name) => !!FIGURES[name];

/** A statue of him, set down where a room wants it. The same shape and stone stand in every room that has one. */
export async function stand(s) {
  const name = s.kind === 'pool' ? 'statue-pool' : 'statue', { scene } = await figure(name), o = new THREE.Group(); scene.traverse((m) => { if (m.isMesh && m.name === 'statue') { const c = new THREE.Mesh(m.geometry, m.material); m.updateWorldMatrix(true, false); c.applyMatrix4(m.matrixWorld); c.castShadow = c.receiveShadow = true; c.userData.figure = true; c.name = 'forsaken'; o.add(c); } });
  o.position.set(s.x, s.y, s.z); o.rotation.y = s.ry; return o;
}
/** Give back what his statues take on the graphics card once none is near. */
export function rest(names) { for (const [name, p] of read) if (!names.has(name) && name.startsWith('statue')) { read.delete(name); p.then(({ scene }) => scene.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); for (const v of Object.values(m.material)) if (v?.isTexture) v.dispose(); m.material.dispose(); })); } }
