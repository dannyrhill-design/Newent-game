import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MIDDLE as CENTRE, OUTLINE, past } from '../world/area.js';
import { SAVED, either } from '../world/saved.js';

const S = 0.0165, TALL = 1.5; // how much smaller the model is than the town; its heights are drawn up a little
const GLASS = 5.2, MIDDLE = 2.0, FLOOR = Math.sqrt(GLASS * GLASS - MIDDLE * MIDDLE) - 0.02;
const [CX, CZ] = CENTRE;
export const HIGH = 55, BACK = 14; // metres above and behind the player where the view crosses from the model to the town
const FLIGHT = 4.8; // with the landing in main.js, as long as the announcement

export const noise = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; }
export function picture(c, more = {}) { return Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }, more); }

/** Triangles with colours and pictures on them, gathered into one piece. */
export class Heap {
  constructor() { this.pos = []; this.uv = []; this.col = []; }
  tri(a, b, c, uv, tint) { this.pos.push(...a, ...b, ...c); this.uv.push(...uv); for (let i = 0; i < 3; i++) this.col.push(...tint); }
  quad(a, b, c, d, u, v, tint) { this.tri(a, b, c, [0, 0, u, 0, u, v], tint); this.tri(a, c, d, [0, 0, u, v, 0, v], tint); }
  mesh(material) { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', this.pos, 3], ['uv', this.uv, 2], ['color', this.col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.computeVertexNormals(); const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m; }
}

/**
 * What you see before the game begins: the whole town as a model in a snow globe, standing in a dark room.
 * Going out flies the view through the glass and down towards where you will be standing.
 */
export class Title {
  /**
   * `buildings`: { pts: four corners with the front first, y, eaves, ridge, wall, roof }; `trees`: { x, z, h, fir };
   * `lamps`: { x, z }; `home`: { x, z, yaw }.
   */
  constructor({ terrain, buildings, trees, lamps, home, mats, renderer }) {
    this.on = true; this.t = -1; this.home = home; this.fade = 0;
    const s = (this.scene = new THREE.Scene()); s.background = either(new THREE.Color(0.0016, 0.0019, 0.0028), new THREE.Color(0.20, 0.36, 0.52));
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.03, 120);
    const env = new THREE.PMREMGenerator(renderer); this.env = env.fromScene(new RoomEnvironment(), 0.04); env.dispose(); s.environment = this.env.texture; s.environmentIntensity = either(0.05, 0.35);
    this.level = (x, z) => { const r = Math.hypot(x - CX, z - CZ) * S; return terrain.height(x, z) * mix(1, 0, smooth(4.4, FLOOR, r)); };
    this.at = (x, y, z) => new THREE.Vector3((x - CX) * S, y * TALL * S, (z - CZ) * S);
    this.lights(); this.room(mats); this.ground(terrain, lamps); this.town(buildings); this.woods(terrain, trees); this.sparks(terrain, lamps); this.glass(); this.snow();
  }

  lights() {
    if (SAVED) { this.sunshine(); return; }
    const moon = new THREE.DirectionalLight(0xa9c1ff, 0.62); moon.position.set(6, 9, -5); moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 }); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.012; moon.shadow.autoUpdate = false; moon.shadow.needsUpdate = true;
    const door = new THREE.SpotLight(0xffa25a, 85, 0, 0.6, 0.9, 1.8); door.position.set(-13, 7, 7); door.target.position.set(0, 0, 0);
    this.scene.add(moon, moon.target, door, door.target, new THREE.HemisphereLight(0x6f86b4, 0x2a1a10, 0.10));
  }

  /** A bright morning, once Newent is saved. */
  sunshine() { const sun = new THREE.DirectionalLight(0xfff0d6, 3.3); sun.position.set(6, 9, 5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; this.scene.add(sun, sun.target, new THREE.HemisphereLight(0xbcd8ff, 0x6b5a3a, 1.5)); }

  /** The table, the stand, and the lights of a room that is far too big, out of focus. */
  room(mats) {
    const s = this.scene, grain = (t, u, v) => Object.assign(t.clone(), { repeat: new THREE.Vector2(u, v), needsUpdate: true });
    const table = new THREE.Mesh(new THREE.CircleGeometry(34, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grain(mats.darkwood.map, 9, 9), normalMap: grain(mats.darkwood.normalMap, 9, 9), normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.5, color: 0x7a4f34 })); table.position.y = -2.3; table.receiveShadow = true; s.add(table);
    const turned = [[4.98, 0.10], [5.1, 0.02], [5.12, -0.12], [5.02, -0.2], [4.9, -0.26], [4.92, -0.5], [5.05, -0.95], [5.35, -1.35], [5.75, -1.6], [5.9, -1.72], [5.92, -1.95], [5.8, -2.1], [5.95, -2.18], [5.95, -2.3]].map(([x, y]) => new THREE.Vector2(x, y));
    const stand = new THREE.Mesh(new THREE.LatheGeometry(turned, 160), new THREE.MeshPhysicalMaterial({ map: grain(mats.darkwood.map, 14, 1), roughness: 0.38, color: 0xb5683c, envMapIntensity: 3, clearcoat: 0.7, clearcoatRoughness: 0.25, side: THREE.DoubleSide })); stand.castShadow = stand.receiveShadow = true;
    const brass = new THREE.MeshStandardMaterial({ color: 0xc79a4b, metalness: 1, roughness: 0.32, envMapIntensity: 9 }), ring = new THREE.Mesh(new THREE.TorusGeometry(4.97, 0.055, 12, 200).rotateX(Math.PI / 2), brass); ring.position.y = 0.1; s.add(stand, ring);
    const face = canvas(1024, 256, (g) => { const k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, '#d6ab5c'); k.addColorStop(0.5, '#b3873d'); k.addColorStop(1, '#8a6228'); g.fillStyle = k; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#4a3110'; g.lineWidth = 5; g.strokeRect(20, 20, 984, 216); g.fillStyle = '#2b1b07'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '128px Palatino, "Palatino Linotype", Georgia, serif'; g.letterSpacing = '34px'; g.fillText('NEWENT', 529, 136); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20, 14, 4, ${0.10 * noise(i, 3)})`; g.fillRect(noise(i) * 1024, noise(i, 1) * 256, 1 + 40 * noise(i, 2), 1); } });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.3, 0.62, 40, 1, true, -0.25, 0.5), new THREE.MeshStandardMaterial({ map: picture(face), metalness: 0.75, roughness: 0.4, envMapIntensity: 6, emissive: 0xffffff, emissiveMap: picture(face), emissiveIntensity: 0.012 })); plate.position.y = -0.82; s.add(plate);
    const blur = picture(canvas(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of [[0, 0.8], [0.7, 0.75], [0.86, 0.4], [1, 0]]) k.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }));
    const pane = picture(canvas(128, 192, (g) => { g.filter = 'blur(11px)'; g.fillStyle = '#fff'; g.fillRect(30, 30, 68, 132); }));
    const lamp = (map, x, y, z, w, h, c, k) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(c[0] * k, c[1] * k, c[2] * k) })); o.position.set(x, y, z); o.scale.set(w, h, 1); o.renderOrder = -20; s.add(o); return o; };
    this.fairy = []; if (SAVED) return; // no lights in a dark room by day
    lamp(pane, -15, 5.5, -34, 13, 22, [1, 0.5, 0.17], 0.05); lamp(pane, 23, 9, -36, 9, 14, [0.34, 0.5, 0.9], 0.05); lamp(pane, 31, 9, -34, 9, 14, [0.34, 0.5, 0.9], 0.04);
    this.fairy = Array.from({ length: 13 }, (_, i) => { const u = i / 12; const o = lamp(blur, -9 + 30 * u, 11 - 9 * u * (1 - u) + noise(i) * 0.7, -30, 1.5, 1.5, [1, 1, 1], 1); o.userData = i % 2 ? [0.9, 0.62, 0.2] : [0.95, 0.24, 0.1]; return o; });
  }

  /** The snowy floor of the globe, with the streets, the lake and the light of the lamps painted on. */
  ground(terrain, lamps) {
    const N = 2048, W = (2 * FLOOR) / S, k = N / W, X = (x) => (x - CX + W / 2) * k, Z = (z) => (z - CZ + W / 2) * k, { data } = terrain, WIDE = { secondary: 8.5, tertiary: 7.5, residential: 6.5, unclassified: 6, service: 4 };
    const trace = (g, pts, close) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); if (close) g.closePath(); };
    const paint = canvas(N, N, (g) => {
      g.fillStyle = either('#c9d3e2', '#6f9a3c'); g.fillRect(0, 0, N, N); g.lineJoin = g.lineCap = 'round';
      for (let i = 0; i < 9000; i++) { const r = 2 + 16 * noise(i, 2) ** 2; g.fillStyle = SAVED ? (noise(i, 3) > 0.45 ? `rgba(150, 186, 84, ${0.35 * noise(i, 4)})` : `rgba(62, 112, 44, ${0.35 * noise(i, 4)})`) : noise(i, 3) > 0.45 ? `rgba(233, 240, 250, ${0.25 * noise(i, 4)})` : `rgba(74, 82, 66, ${0.22 * noise(i, 4)})`; g.beginPath(); g.ellipse(noise(i) * N, noise(i, 1) * N, r, r * 0.6, noise(i, 5) * 3, 0, 7); g.fill(); }
      for (const a of data.areas) if (/park|cemetery|grave|wood|grass|pitch|recreation/.test(a.cls)) { trace(g, a.pts, true); g.fillStyle = 'rgba(96, 112, 88, .28)'; g.fill(); }
      g.strokeStyle = '#33424e'; g.lineWidth = 2.6 * k; for (const p of data.streams) { trace(g, p); g.stroke(); }
      for (const [extra, c] of [[4.2, '#aeb6c2'], [0, '#59606b'], [-5, 'rgba(150, 160, 174, .5)']]) for (const r of data.roads) { const w = WIDE[r.cls]; if (!w || w + extra < 1) continue; trace(g, r.pts); g.strokeStyle = c; g.lineWidth = (w + extra) * k; g.stroke(); }
      g.strokeStyle = 'rgba(112, 108, 100, .75)'; g.lineWidth = 1.5 * k; for (const p of data.paths) { trace(g, p); g.stroke(); }
      for (const l of data.lakes) { trace(g, l.pts, true); g.fillStyle = either('#1b2830', '#4c8ea4'); g.strokeStyle = '#6d6a5c'; g.lineWidth = 3 * k; g.stroke(); g.fill(); }
    });
    const glow = canvas(N / 2, N / 2, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, N / 2, N / 2); g.globalCompositeOperation = 'lighter'; g.scale(0.5, 0.5); for (const l of lamps) { const x = X(l.x), z = Z(l.z), r = 17 * k, c = g.createRadialGradient(x, z, 0, x, z, r); c.addColorStop(0, 'rgba(255, 158, 74, .9)'); c.addColorStop(0.3, 'rgba(255, 140, 60, .32)'); c.addColorStop(1, 'rgba(255, 130, 50, 0)'); g.fillStyle = c; g.fillRect(x - r, z - r, 2 * r, 2 * r); } });
    const rings = 150, turns = 300, pos = [], uv = [], index = [], lake = terrain.lake;
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= turns; j++) { const r = (FLOOR * i) / rings, a = (j / turns) * Math.PI * 2, px = Math.cos(a) * r, pz = Math.sin(a) * r, x = px / S + CX, z = pz / S + CZ; pos.push(px, this.level(x, z) * TALL * S, pz); uv.push(px / (2 * FLOOR) + 0.5, 0.5 - pz / (2 * FLOOR)); }
    for (let i = 0; i < rings; i++) for (let j = 0; j < turns; j++) { const a = i * (turns + 1) + j, b = a + turns + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
    const land = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: picture(paint), roughness: 0.85, emissive: 0xffffff, emissiveMap: picture(glow), emissiveIntensity: either(0.5, 0) })); land.receiveShadow = true; this.scene.add(land);
    if (lake) { const shape = new THREE.Shape(lake.pts.map(([x, z]) => new THREE.Vector2((x - CX) * S, -(z - CZ) * S))), water = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: either(0x0c1a20, 0x2f7f96), roughness: 0.16, metalness: 0.1, envMapIntensity: either(5, 1.5) })); water.position.y = lake.y * TALL * S + 0.004; water.receiveShadow = true; this.scene.add(water); }
  }

  town(buildings) {
    const wall = canvas(128, 128, (g) => { g.fillStyle = '#e8e4da'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(40, 34, 26, ${0.16 * noise(i, 9)})`; g.fillRect(noise(i, 7) * 128, noise(i, 8) * 128, 9, 2); } g.fillStyle = '#d9d8d2'; g.fillRect(40, 30, 48, 62); g.fillStyle = '#10151b'; g.fillRect(45, 35, 17, 24); g.fillRect(66, 35, 17, 24); g.fillRect(45, 63, 17, 24); g.fillRect(66, 63, 17, 24); g.fillStyle = '#f3f6fb'; g.fillRect(36, 92, 56, 5); });
    const roof = canvas(256, 256, (g) => { g.fillStyle = either('#e4ebf5', '#e8dcd2'); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { const y = Math.floor(noise(i, 11) * 32) * 8; g.fillStyle = `rgba(82, 58, 50, ${0.12 + 0.4 * noise(i, 12)})`; g.fillRect(noise(i, 13) * 256, y, 8 + 34 * noise(i, 14) ** 2, 7); } });
    const repeat = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }, walls = new Heap(), roofs = new Heap(), at = (p, y) => this.at(p[0], y, p[1]).toArray();
    for (const b of buildings) {
      const [p, q, r, t] = b.pts, long = Math.hypot(q[0] - p[0], q[1] - p[1]), deep = Math.hypot(t[0] - p[0], t[1] - p[1]), y0 = b.y - 2, e = b.y + b.eaves, top = e + b.ridge, u = Math.max(1, Math.round(long / 3)), v = (e - y0) / 2.75, side = Math.max(1, Math.round(deep / 4)), c = b.wall;
      if (Math.hypot(p[0] - CX, p[1] - CZ) * S > FLOOR - 0.1) continue;
      for (const [a, d, n] of [[q, p, u], [t, r, u], [p, t, side], [r, q, side]]) walls.quad(at(a, y0), at(d, y0), at(d, e), at(a, e), n, v, c);
      const mid = (a, d, k = 0.5) => [mix(a[0], d[0], k), mix(a[1], d[1], k)], over = 0.35, ends = over / long;
      if (b.ridge > 0) {
        const m0 = mid(p, t), m1 = mid(q, r), k = b.roof; walls.tri(at(p, e), at(t, e), at(m0, top), [0.02, 0.02, 0.2, 0.02, 0.1, 0.1], c); walls.tri(at(r, e), at(q, e), at(m1, top), [0.02, 0.02, 0.2, 0.02, 0.1, 0.1], c);
        const out = (a, d, z) => mid(mid(a, d, -ends), mid(z[0], z[1], -ends), 0), M0 = mid(m0, m1, -ends), M1 = mid(m0, m1, 1 + ends), P = out(p, q, [t, r]), Q = mid(p, q, 1 + ends), R = mid(t, r, 1 + ends), T = mid(t, r, -ends), low = e - 0.15, n = long / 7, w = deep / 9;
        roofs.quad(at(Q, low), at(P, low), at(M0, top), at(M1, top), n, w, k); roofs.quad(at(T, low), at(R, low), at(M1, top), at(M0, top), n, w, k);
      } else if (b.ridge < 0) { const m = mid(mid(p, q), mid(t, r)), peak = e - b.ridge; for (const [a, d] of [[q, p], [t, r], [p, t], [r, q]]) roofs.tri(at(a, e), at(d, e), at(m, peak), [0, 0, 0.5, 0, 0.25, 1], b.roof); } // a spire
      else roofs.quad(at(q, e), at(p, e), at(t, e), at(r, e), long / 7, deep / 7, b.roof);
    }
    this.scene.add(walls.mesh(new THREE.MeshStandardMaterial({ map: picture(wall, repeat), vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })), roofs.mesh(new THREE.MeshStandardMaterial({ map: picture(roof, repeat), vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })));
  }

  woods(terrain, trees) {
    const bare = picture(canvas(256, 256, (g) => { g.lineCap = 'round'; const limb = (x, y, a, l, w, n) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.strokeStyle = n > 3 ? '#5d5148' : n % 2 ? '#a4a9b4' : '#d5ddea'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (n) for (let i = 0; i < 3; i++) limb(X, Y, a + (i - 1) * 0.52 + (noise(X, Y + i) - 0.5) * 0.5, l * (0.66 + 0.2 * noise(Y, i)), Math.max(1.6, w * 0.62), n - 1); }; limb(128, 254, -Math.PI / 2, 62, 11, 5); if (SAVED) { g.fillStyle = '#a8a8a8'; g.beginPath(); g.ellipse(128, 96, 100, 80, 0, 0, 6.3); g.fill(); } if (SAVED) for (let i = 0; i < 520; i++) { const a = noise(i, 41) * 6.283, d = Math.sqrt(noise(i, 42)), k = 0.6 + 0.4 * noise(i, 43); g.fillStyle = `rgb(${255 * k},${255 * k},${255 * k})`; g.beginPath(); g.ellipse(128 + Math.cos(a) * d * 108, 96 + Math.sin(a) * d * 86, 9, 6, a, 0, 6.3); g.fill(); } }));
    const all = trees.slice(); for (let i = 0; all.length < 5200 && i < 5200; i++) { const a = noise(i, 21) * Math.PI * 2, r = Math.sqrt(mix(0.55, 1, noise(i, 22))) * (FLOOR - 0.09), x = (Math.cos(a) * r) / S + CX, z = (Math.sin(a) * r) / S + CZ; if (past(x, z) > 3) all.push({ x, z, h: 5 + 7 * noise(i, 23), fir: noise(i, 24) > 0.62 }); } // woods between the last houses and the glass
    const cross = new Heap(), white = [1, 1, 1]; for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) { const c = Math.cos(a) * 0.5, d = Math.sin(a) * 0.5; cross.quad([-c, 0, -d], [c, 0, d], [c, 1, d], [-c, 1, -d], 1, 1, white); }
    const leafless = cross.mesh(new THREE.MeshStandardMaterial({ map: bare, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1 })).geometry, m = leafless.attributes.normal; for (let i = 0; i < m.count; i++) m.setXYZ(i, 0, 1, 0);
    const spire = new Heap(); for (const [y, r, h] of [[0.1, 0.24, 0.5], [0.36, 0.18, 0.4], [0.6, 0.11, 0.4]]) for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.2832, b = ((i + 1) / 7) * 6.2832, c = i % 3 ? either([0.10, 0.15, 0.13], [0.07, 0.19, 0.07]) : either([0.42, 0.5, 0.56], [0.12, 0.27, 0.10]); spire.tri([Math.cos(b) * r, y, Math.sin(b) * r], [Math.cos(a) * r, y, Math.sin(a) * r], [0, y + h, 0], [0, 0, 0, 0, 0, 0], c); }
    const fir = spire.mesh(null).geometry, M = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const [geometry, material, list] of [[leafless, new THREE.MeshStandardMaterial({ map: bare, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1, emissive: 0x9fb2d4, emissiveMap: bare, emissiveIntensity: either(0.05, 0) }), all.filter((t) => !t.fir)], [fir, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), all.filter((t) => t.fir)]]) {
      const o = new THREE.InstancedMesh(geometry, material, list.length); list.forEach((t, i) => o.setMatrixAt(i, M.compose(this.at(t.x, this.level(t.x, t.z) - 0.2, t.z), turn.setFromAxisAngle(up, noise(t.x, t.z) * 6), new THREE.Vector3(t.h * S * 1.05, t.h * S * 1.25, t.h * S * 1.05)))); if (SAVED && geometry === leafless) list.forEach((t, i) => o.setColorAt(i, new THREE.Color(...(noise(t.x, t.z + 9) < 0.2 ? [1.1, 0.62, 0.76] : [0.30 + 0.16 * noise(t.z, t.x), 0.55, 0.13])))); o.castShadow = true; o.frustumCulled = false; this.scene.add(o);
    }
  }

  /** Points of light: the street lamps, and the orbs at the lake. */
  sparks(terrain, lamps) {
    const pos = [], col = [], seed = []; if (!SAVED) for (const l of lamps) { pos.push(...this.at(l.x, this.level(l.x, l.z) + 4, l.z).toArray()); col.push(1, 0.55, 0.22); seed.push(noise(l.x, l.z)); }
    const { lake } = terrain; if (lake && !SAVED) for (let i = 0; i < 46; i++) { const x = mix(lake.x0 - 14, lake.x1 + 14, noise(i, 31)), z = mix(lake.z0 - 14, lake.z1 + 14, noise(i, 32)); pos.push(...this.at(x, lake.y + 2 + 3 * noise(i, 33), z).toArray()); col.push(...[[0.2, 1, 0.3], [1, 0.42, 0.1], [0.75, 1, 0.5]][i % 3]); seed.push(-1 - noise(i, 34)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
    this.dots = { uTime: { value: 0 }, uScale: { value: 800 } };
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.dots, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float seed; attribute vec3 color; varying vec3 vC; uniform float uTime, uScale;
      void main(){ vec3 p = position; float k = 1.; if (seed < 0.) { p += .05 * vec3(sin(uTime * .5 + seed * 40.), .5 * sin(uTime * .8 + seed * 70.), cos(uTime * .43 + seed * 55.)); k = .6 + .4 * sin(uTime * 1.3 + seed * 90.); }
      vec4 v = viewMatrix * vec4(p, 1.); float s = uScale * .075 / -v.z; gl_PointSize = clamp(s, 2.5, 90.); vC = color * k * 1.5 * min(1., s * s / 6.25); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vC * (pow(1. - d, 3.) + .9 * smoothstep(.30, .12, d)), 1.); }' })); o.frustumCulled = false; o.renderOrder = 2; this.scene.add(o);
  }

  glass() {
    const g = new THREE.SphereGeometry(GLASS, 128, 96); this.pane = { uBack: { value: 0 } };
    for (const [side, back, order] of [[THREE.BackSide, 1, 1], [THREE.FrontSide, 0, 8]]) {
      const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uBack: { value: back } }, side, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vP, vN; void main(){ vN = normal; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: `
        varying vec3 vP, vN; uniform float uBack;
        // a window or a doorway, seen bent in the glass: how far a direction falls inside a rectangle
        float box(vec3 d, vec3 c, float w, float h, float soft){ vec3 f = normalize(c), r = normalize(cross(vec3(0., 1., 0.), f)), u = cross(f, r); float z = dot(d, f); if (z <= 0.) return 0.; vec2 q = vec2(dot(d, r), dot(d, u)) / z; float bars = smoothstep(.0, soft * .6, abs(q.x)) * smoothstep(0., soft * .6, abs(q.y)); return bars * smoothstep(w, w - soft, abs(q.x)) * smoothstep(h, h - soft, abs(q.y)); }
        void main(){ if (vP.y < .02) discard; vec3 V = normalize(vP - cameraPosition), N = normalize(vN); if (uBack > .5) N = -N; float c = clamp(-dot(V, N), 0., 1.), f = .04 + .96 * pow(1. - c, 4.2); vec3 r = reflect(V, N);
          vec3 col = vec3(.30, .38, .55) * .020 * f + vec3(1., .55, .22) * .11 * f * smoothstep(.2, 1., dot(r, normalize(vec3(-.9, .25, .35))));
          col += vec3(.55, .70, 1.) * (box(r, vec3(.72, .85, .55), .30, .44, .09) * .085 + .3 * box(r, vec3(-.35, .5, -.9), .2, .3, .1) * .05) * (1. - uBack * .55);
          col += vec3(1., .58, .25) * box(r, vec3(-1., .35, .55), .16, .42, .10) * .10 * (1. - uBack * .4);
          col += vec3(.7, .8, 1.) * pow(max(dot(r, normalize(vec3(.35, .9, .25))), 0.), 500.) * .5;
          gl_FragColor = vec4(col * smoothstep(.4, 1.6, distance(vP, cameraPosition)), 1.); }` })); o.position.y = MIDDLE; o.renderOrder = order; this.scene.add(o);
    }
  }

  snow() {
    const n = either(5200, 1500), seed = Float32Array.from({ length: n * 4 }, Math.random), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
    this.flakes = { uTime: { value: 0 }, uScale: this.dots.uScale };
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.flakes, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 seed; varying float vK; uniform float uTime, uScale;
      void main(){ float t = uTime, r = sqrt(seed.x) * ${GLASS.toFixed(1)}, y = mod(seed.y * 7.4 - t * (.10 + .16 * seed.w), 7.4), a = seed.z * 6.2832 + t * (.05 + .10 * seed.w) * (1.2 - .1 * r); // sinking, and slowly carried round
        vec3 p = vec3(cos(a) * r, y, sin(a) * r) + .13 * vec3(sin(t * .7 + seed.x * 40.), .4 * sin(t * .9 + seed.y * 50.), cos(t * .6 + seed.w * 40.)); float inside = smoothstep(${(GLASS - 0.05).toFixed(2)}, ${(GLASS - 0.3).toFixed(2)}, length(p - vec3(0., ${MIDDLE.toFixed(1)}, 0.))) * smoothstep(.05, .2, p.y);
        vec4 v = viewMatrix * vec4(p, 1.); float s = uScale * (.012 + .022 * seed.w * seed.w) / -v.z; gl_PointSize = clamp(s, 1.5, 26.); vK = inside * min(1., s * s / 2.2) * (.55 + .45 * sin(t * (2. + 3. * seed.x) + seed.z * 60.)) * smoothstep(.12, .5, -v.z); gl_Position = inside > 0. ? projectionMatrix * v : vec4(2., 2., 2., 1.); }`,
      fragmentShader: `varying float vK; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(${either('vec3(.62, .74, .95) * .17', 'vec3(1., .52, .68) * .9')} * vK * smoothstep(1., .35, d), 1.); }` })); o.frustumCulled = false; o.renderOrder = 5; this.scene.add(o);
  }

  /** Set off for the town. `still`: only fade across, for people who would rather not fly. */
  enter(still = false) { if (this.t < 0) { this.t = 0; this.still = still; } }

  /** `fov` and `height`: the game's own view, to arrive with, and how many pixels tall the picture is. True once the town should take over. */
  update(dt, time, aspect, fov, height) {
    const c = this.camera, h = this.home, wide = aspect > 1.15, gone = this.t >= 0 ? (this.t += dt) / (this.still ? 0.8 : FLIGHT) : 0, k = this.still ? 0 : Math.min(1, gone), go = k * k * (3 - 2 * k) * mix(0.55, 1, k);
    // standing back far enough to see all of it, swaying a little as if leaning to look
    const lens = 30, need = Math.max(5.5, wide ? 6.4 / (aspect * 0.62) : 6.1 / aspect), far = Math.min(60, need / Math.tan((lens * Math.PI) / 360)), a = 0.10 + 0.42 * Math.sin(time * 0.075), lift = 0.30 + 0.05 * Math.sin(time * 0.05);
    const from = new THREE.Vector3(Math.sin(a) * Math.cos(lift), Math.sin(lift), Math.cos(a) * Math.cos(lift)).multiplyScalar(far), middle = new THREE.Vector3(0, 1.95, 0); from.y += 1.95;
    const foot = this.at(h.x, 0, h.z); foot.y = this.level(h.x, h.z) * TALL * S; const to = new THREE.Vector3(Math.sin(h.yaw) * BACK * S, HIGH * S, Math.cos(h.yaw) * BACK * S).add(foot), over = from.clone().lerp(to, 0.62); over.y = Math.max(over.y, 4.2);
    c.position.copy(from).multiplyScalar((1 - go) ** 2).addScaledVector(over, 2 * go * (1 - go)).addScaledVector(to, go * go);
    const aim = middle.lerp(foot, smooth(0, 0.75, go)), ahead = new THREE.Vector3(-Math.sin(h.yaw), 0, -Math.cos(h.yaw)); c.up.set(0, 1, 0).lerp(ahead, smooth(0.1, 1, go) * 0.999).normalize(); c.fov = mix(lens, fov, smooth(0.25, 1, go)); c.aspect = aspect; c.near = mix(0.5, 0.02, smooth(0, 0.6, go));
    const shift = wide ? 0.17 * (1 - smooth(0, 0.5, go)) : 0; if (shift) c.setViewOffset(aspect, 1, -shift * aspect, 0, aspect, 1); else c.clearViewOffset(); c.updateProjectionMatrix(); c.lookAt(aim); c.updateMatrixWorld();
    this.flakes.uTime.value = time + 5 * go * go; this.dots.uTime.value = time; this.dots.uScale.value = height / (2 * Math.tan((c.fov * Math.PI) / 360));
    this.fairy.forEach((o, i) => { const u = o.userData, q = 0.05 * (0.7 + 0.3 * Math.sin(time * 0.8 + i * 2.4)); o.material.color.setRGB(u[0] * q, u[1] * q, u[2] * q); });
    this.fade = smooth(this.still ? 0.2 : 0.9, 1, gone); return gone >= 1;
  }

  /** It is only needed once. */
  dispose() { this.on = false; this.scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const t of [m.map, m.emissiveMap, m.normalMap]) t?.dispose(); m.dispose(); } o.shadow?.dispose(); }); this.env.dispose(); }
}

/** The rest of the way: from high over the player, down into their eyes. `k` runs 0 to 1. */
export function descend(camera, k) {
  const { x, y, z } = camera.position, yaw = camera.rotation.y, end = camera.rotation.x, left = (1 - k) ** 2.6; if (left <= 0) return;
  camera.position.set(x + Math.sin(yaw) * BACK * left, y + HIGH * left, z + Math.cos(yaw) * BACK * left); camera.rotation.set(mix(end, -Math.atan2(HIGH, BACK), Math.min(1, smooth(0, 0.55, left))), yaw, 0, 'YXZ');
}

const WALLS = { brick: [0.46, 0.24, 0.18], plaster: [0.74, 0.71, 0.63], whitebrick: [0.72, 0.70, 0.66], timber: [0.66, 0.62, 0.54], stone: [0.55, 0.52, 0.46], concrete: [0.5, 0.5, 0.5] };
const ROOFS = either({ clay: [0.95, 0.86, 0.82], slate: [0.82, 0.88, 1] }, { clay: [0.72, 0.30, 0.20], slate: [0.42, 0.47, 0.56] });

/** The town's buildings, simplified for the model. `corners(p)` gives the four corners of one, front first. */
export function miniature(built, corners, hall, church) {
  const list = [], add = (p, o = p) => { const deep = Math.min(p.w, p.depth), wall = (WALLS[o.wall] || WALLS[o.wallMat] || WALLS[o.mat] || WALLS.brick).map((c, i) => Math.min(1, c * (o.wall === 'plaster' && o.paint ? Math.min(1.1, o.paint[i]) : 1))); const flat = /works|block|hut|garage/.test(p.kind || ''); list.push({ pts: corners(p), y: p.y ?? 0, eaves: p.kind === 'chapel' ? 5.5 : flat ? p.height || (p.storeys ? 0.6 + 3.1 * p.storeys : 2.4) : 0.5 + 2.65 * (o.storeys || p.storeys || 2), ridge: flat ? 0.5 : Math.min(5.5, deep * 0.42), wall, roof: ROOFS[o.roof] || ROOFS[p.seed % 3 ? 'clay' : 'slate'] }); };
  for (const p of built) if (p.plots?.length) for (const q of p.plots) add(q); else add(p);
  list.push({ pts: hall.pts, y: hall.y, eaves: 5.6, ridge: 3.6, wall: WALLS.timber, roof: ROOFS.clay });
  const { at, y } = church, box = (x0, x1, z0, z1, eaves, ridge, turn) => { const q = [at(x0, z1), at(x1, z1), at(x1, z0), at(x0, z0)]; list.push({ pts: turn ? [q[1], q[2], q[3], q[0]] : q, y, eaves, ridge, wall: WALLS.stone, roof: ROOFS.slate }); };
  box(0, 21, -23.6, 0, 8.2, 6.2); box(20.6, 35.4, -17.8, -6.7, 5.6, 5.6); box(20.6, 31, -6.7, 0, 4.9, 4.1); box(4.55, 12.05, -1.45, 6.05, 18.6, 0); box(5.2, 11.4, -0.8, 5.4, 18.6, -27.4);
  return list;
}
