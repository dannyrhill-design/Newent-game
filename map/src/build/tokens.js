import * as THREE from 'three';

const R = 0.17, THICK = 0.024, HIGH = 0.62, NEAR = 26; // metres; and how near one has to be to light the ground
const GLOW = new THREE.Color(1, 0.66, 0.2), HAZE = new THREE.Color(0.5, 0.3, 0.08);

/** The face of a token: a brass disc with a joystick on it, and which parts of that stand up. */
function face() {
  const draw = (kind) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), up = kind === 'bump'; c.width = c.height = 256; const flat = up ? '#777' : '#a8741c', high = up ? '#fff' : '#ffd878', low = up ? '#222' : '#6a430c';
    g.fillStyle = high; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.fillStyle = low; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill(); g.fillStyle = flat; g.beginPath(); g.arc(0, 0, 103, 0, 7); g.fill();
    g.fillStyle = high; for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * 6.2832); g.beginPath(); g.arc(0, -91, 5, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = high; g.beginPath(); g.arc(0, -36, 25, 0, 7); g.fill(); g.fillRect(-7, -20, 14, 56); g.beginPath(); g.roundRect(-54, 26, 108, 34, 9); g.fill(); g.fillStyle = low; for (const x of [-34, 34]) { g.beginPath(); g.arc(x, 43, 8, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (!up) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  return { map: draw('colour'), bump: draw('bump') };
}

/** The game tokens lying about the town: they hang just off the ground, turning, with a small light of their own. */
export class Tokens {
  /** `pickups`: see world/pickups.js. */
  constructor(pickups) {
    this.pickups = pickups; const { map, bump } = face();
    const h = THICK / 2, shape = [[0, -h], [R * 0.95, -h], [R, -h * 0.5], [R, h * 0.5], [R * 0.95, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), geo = new THREE.LatheGeometry(shape, 40).toNonIndexed(), p = geo.attributes.position, uv = geo.attributes.uv; geo.computeVertexNormals();
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getX(i) / R) * 0.5, 0.5 + (p.getZ(i) / R) * 0.5 * (p.getY(i) > 0 ? -1 : 1)); geo.rotateX(Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.5, metalness: 0.55, roughness: 0.32, emissive: 0xffc060, emissiveMap: map, emissiveIntensity: 0.15 }), pickups.count); this.mesh.name = 'tokens'; this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.sources = []; this.spare = Array.from({ length: 3 }, () => ({ colour: GLOW, haze: HAZE, reach: 5, weight: 0.6 })); this.o = new THREE.Object3D();
  }

  update(time, eye, far) {
    const o = this.o, close = []; let n = 0;
    for (const i of this.pickups.items) { const d = Math.hypot(i.x - eye.x, i.z - eye.z); if (d > far) continue; o.position.set(i.x, i.y + HIGH + 0.07 * Math.sin(time * 1.7 + i.seed), i.z); o.rotation.y = time * 1.5 + i.seed; o.updateMatrix(); this.mesh.setMatrixAt(n++, o.matrix); if (d < NEAR) close.push([d, i, o.position.y]); }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
    close.sort((a, b) => a[0] - b[0]); this.sources = close.slice(0, 3).map(([d, i, y], k) => Object.assign(this.spare[k], { x: i.x, y: y + 0.34, z: i.z, power: 0.6 * Math.min(1, (NEAR - d) / 6), halo: 0.05 * Math.min(1, (NEAR - d) / 6) }));
  }
}
