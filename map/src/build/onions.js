import * as THREE from 'three';
import { packed } from './props.js';
import { weatherise } from '../fx/materials.js';
import { mirrored } from '../fx/water.js';

const SEEN = 75, CLOSE = 14, GONE = 0.45, BITS = 36; // metres to where they show, and to where the full copy does; seconds one takes to go
const MODELS = { red: ['red-1', 'red-2', 'red-3'], green: ['green-1', 'green-2'] };
const POOL = { red: { size: 1.7, inner: 'rgb(150,14,8)', outer: 'rgb(62,5,3)' }, green: { size: 2, inner: 'rgb(50,170,40)', outer: 'rgb(18,72,14)' } }; // metres across, and its colours
const SKIN = { red: [[0.42, 0.04, 0.12], [0.30, 0.10, 0.07], [0.9, 0.1, 0.06]], green: [[0.10, 0.34, 0.06], [0.05, 0.2, 0.05], [0.7, 0.75, 0.55]] };

/** Draws the onions of the life rules from their Blender models: `kinds` is { red, green }, each a Pickups list. */
export class OnionsView {
  constructor(kinds, base, { renderer, scene, camera, anisotropy = 4 }) {
    Object.assign(this, { kinds, dir: `${base}models/onions/`, renderer, scene, camera }); this.shown = new Map(); this.going = []; this.glow = { red: [], green: [] }; this.t = 0; this.kit = null;
    this.group = new THREE.Group(); this.group.name = 'onions'; scene.add(this.group);
    this.anisotropy = anisotropy;
    // the light one throws on the ground, red from a split one and green from a good one: painted, so that it costs no lamp
    this.pool = Object.fromEntries(Object.entries(POOL).map(([kind, { size, inner, outer }]) => {
      const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d'), f = x.createRadialGradient(64, 64, 6, 64, 64, 64); f.addColorStop(0, inner); f.addColorStop(0.35, outer); f.addColorStop(1, 'rgb(0,0,0)'); x.fillStyle = f; x.fillRect(0, 0, 128, 128); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 })); pool.position.y = 0.045; return [kind, pool];
    }));
    // scraps of skin that fly when one bursts
    const g = new THREE.PlaneGeometry(0.035, 0.05, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -9 * p.getX(i) ** 2 - 5 * p.getY(i) ** 2); g.computeVertexNormals();
    this.bits = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), BITS); this.bits.frustumCulled = false; this.bits.visible = false; this.scraps = Array.from({ length: BITS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), age: 9 })); this.bits.setColorAt(0, new THREE.Color()); this.next = 0; scene.add(this.bits);
  }

  /** Fetch the models: called once the front page is up, so that they don't hold it back. */
  begin() { return (this.ready ??= this.load(this.anisotropy).catch((e) => console.warn('No onions this year:', e))); }

  async load(anisotropy) {
    const kit = new Map();
    await Promise.all(Object.entries(MODELS).flatMap(([kind, names]) => names.flatMap((n) => ['', '-far'].map(async (s) => {
      const { scene: body } = await packed(this.dir, `${n}${s}.json`);
      body.traverse((o) => { if (!o.isMesh) return; o.castShadow = !s; o.receiveShadow = true; const m = o.material; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = anisotropy; weatherise(m, { key: 'onion', porous: 0.25, snow: o.name.startsWith('red') ? 0 : 0.25 }); this.glow[kind].push(m); });
      mirrored(body); kit.set(n + s, body);
    }))));
    const all = new THREE.Group(); for (const b of kit.values()) all.add(b.clone()); await this.renderer.compileAsync(all, this.camera, this.scene); this.kit = kit;
  }

  make(o, kind) {
    const names = MODELS[kind], n = names[Math.floor(o.seed * 997) % names.length], g = new THREE.Group(), far = this.kit.get(`${n}-far`).clone(), near = this.kit.get(n).clone(); g.position.set(o.x, o.y - 0.01, o.z); g.rotation.y = (o.seed * 57) % 6.283; g.scale.setScalar((kind === 'red' ? 1.2 : 1.5) + ((o.seed * 31) % 1) * 0.3); g.add(far, near); g.add(this.pool[kind].clone()); this.group.add(g);
    return { g, far, near, kind, size: g.scale.x };
  }

  /** One has just been walked into. */
  burst(o, kind) {
    const k = kind + o.id, e = this.shown.get(k); if (e) { this.shown.delete(k); this.going.push({ ...e, t: 0 }); }
    const c = new THREE.Color(); this.bits.visible = true;
    for (let i = 0; i < BITS / 2; i++) { const k = this.next++ % BITS, s = this.scraps[k], a = Math.random() * 6.283, v = 0.7 + Math.random() * 1.9; s.age = 0; s.floor = o.y + 0.02; s.p.set(o.x + Math.cos(a) * 0.1, o.y + 0.12 + Math.random() * 0.2, o.z + Math.sin(a) * 0.1); s.v.set(Math.cos(a) * v, 1.4 + Math.random() * 2.2, Math.sin(a) * v); s.r.set(Math.random() * 6, Math.random() * 6, 0); s.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 8); this.bits.setColorAt(k, c.setRGB(...SKIN[kind][Math.floor(Math.random() * 3)])); }
    this.bits.instanceColor.needsUpdate = true;
  }

  update(dt, eye, steady = false) {
    this.t += dt; if (!this.kit) return; const beat = steady ? 1 : 0.8 + 0.35 * Math.sin(this.t * 2.6) ** 4 + 0.15 * Math.sin(this.t * 7.3) * Math.sin(this.t * 3.1); for (const m of this.glow.red) m.emissiveIntensity = 0.7 * beat; this.pool.red.material.opacity = 0.42 * beat; const breath = steady ? 1 : 0.9 + 0.1 * Math.sin(this.t * 1.3); for (const m of this.glow.green) m.emissiveIntensity = 1.5 * breath; this.pool.green.material.opacity = 0.6 * breath;
    const live = new Set();
    for (const kind of ['red', 'green']) for (const o of this.kinds[kind].items) {
      const d = Math.hypot(o.x - eye.x, o.z - eye.z); if (d > SEEN || Math.abs(o.y - eye.y) > 40) continue; const k = kind + o.id; live.add(k); let e = this.shown.get(k); if (e && (e.g.position.x !== o.x || e.g.position.z !== o.z)) { this.group.remove(e.g); e = null; } if (!e) this.shown.set(k, (e = this.make(o, kind)));
      e.near.visible = d < CLOSE; e.far.visible = !e.near.visible;
    }
    for (const [id, e] of this.shown) if (!live.has(id)) { this.group.remove(e.g); this.shown.delete(id); }
    for (const e of this.going) { e.t += dt / GONE; const k = Math.min(1, e.t); e.g.scale.setScalar(e.size * Math.max(1e-3, (1 + 1.1 * k) * (1 - k ** 3))); if (e.kind === 'green') e.g.position.y += dt * 1.6; if (k === 1) this.group.remove(e.g); } this.going = this.going.filter((e) => e.t < 1);
    if (!this.bits.visible) return; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(); let any = false;
    this.scraps.forEach((s, i) => { s.age += dt; const on = s.age < 2.2; any ||= on; if (on && s.p.y > s.floor) { s.v.y -= 6.5 * dt; s.v.multiplyScalar(1 - 1.5 * dt); s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; } this.bits.setMatrixAt(i, m.compose(s.p, q.setFromEuler(s.r), one.setScalar(on ? Math.min(1, (2.2 - s.age) * 2) : 0))); });
    this.bits.instanceMatrix.needsUpdate = true; this.bits.visible = any;
  }
}
