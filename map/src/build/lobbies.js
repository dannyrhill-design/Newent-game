import * as THREE from 'three';
import { LOBBY, MAZE, PUZZLES, TABLE } from '../world/lobbies.js';
import { DEPTH, ENTRY, GOAL, H as DEEP, HALF, W as WIDE, curtains, hall, middle } from '../world/maze.js';
import { ROOM_LAYER, MOST, lit } from '../fx/pub.js';
import { Batch, frameAt, TILE } from './batch.js';
import { GhostHand } from './hand.js';
import { Posy, petalMaterial } from './posy.js';
import { drape, turned } from './pubs.js';

/**
 * What the five lobbies and the curtain maze look like. There is only one lobby, moved to wherever you are and hung in that
 * puzzle's colour: curtains on every side, a door out, a door to the puzzle, and a square Victorian table
 * with a vase of dead flowers. `revive` brings them to life. x runs across, z = 0 is the wall with the way out and -z goes in.
 */
Object.assign(TILE, { chevron: 1, plaque: 1, cloth: 1, china: 1 });
const MAHOGANY = [0.17, 0.045, 0.022], EBONY = [0.05, 0.026, 0.018], BRASS = [0.86, 0.6, 0.26], VASE = 0.22, WHITE = [1, 1, 1], WARM = [1, 0.72, 0.42];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What the two doors say, in gold on black. */
const PLATES = ['Leave the lobby', 'Enter the puzzle'];
function plaques() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#0b0908'; g.fillRect(0, 0, 1024, 320); g.fillStyle = '#e8c06a'; g.font = '104px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; PLATES.forEach((t, i) => g.fillText(t, 512, 246 - i * 160, 960));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Cream and near black, in zigzags. */
export function chevrons() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const zig = Math.abs((x / 128) % 2 - 1), v = (((y / 256 + zig * 0.55) % 1) + 1) % 1, k = Math.min(1, Math.max(0, (0.25 - Math.abs(v - 0.5)) * 90 + 0.5)), o = (y * 256 + x) * 4, n = 1 - 0.07 * Math.random(); im.data[o] = (26 + 196 * k) * n; im.data[o + 1] = (17 + 184 * k) * n; im.data[o + 2] = (14 + 150 * k) * n; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export const paving = (b, x0, x1, z0, z1) => { const u = (x) => x / 0.95, v = (z) => -z / 0.62; b.quad('chevron', [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [[u(x0), v(z1)], [u(x1), v(z1)], [u(x1), v(z0)], [u(x0), v(z0)]]); };

/** A dark panelled door in the middle of the wall being drawn, with its name on a brass plate. */
function door(b, name) {
  const w = LOBBY.door, h = 2.24, z = 0.05;
  b.box('oak', 0, h / 2, z - 0.03, w, h, 0.06, null, EBONY); for (const e of [-1, 1]) { b.box('oak', e * (w / 2 + 0.05), h / 2, z + 0.03, 0.14, h + 0.06, 0.16, null, MAHOGANY); for (const [y, tall] of [[0.46, 0.62], [1.72, 0.78]]) { b.box('oak', e * w * 0.235, y, z + 0.006, w * 0.37, tall, 0.012, null, MAHOGANY); b.box('oak', e * w * 0.235, y, z + 0.016, w * 0.31, tall - 0.08, 0.016, null, [0.22, 0.06, 0.03]); } }
  b.box('oak', 0, h + 0.07, z + 0.05, w + 0.32, 0.16, 0.2, null, MAHOGANY); b.box('oak', 0, h + 0.17, z + 0.06, w + 0.42, 0.05, 0.25, null, MAHOGANY); b.box('brass', 0, 0.11, z + 0.004, w - 0.08, 0.16, 0.012, null, [0.6, 0.42, 0.18]);
  b.frame(b.m.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(w * 0.42, 1.02, z))); turned(b, 'brass', 0, 0, 0, [[0.034, 0], [0.034, 0.008], [0.013, 0.012], [0.013, 0.04], [0.03, 0.055], [0.034, 0.075], [0.022, 0.095], [0.001, 0.098]], 18, BRASS);
  return (local) => { b.frame(local); const high = 0.125, wide = 0.8, y = 1.2, v = PLATES.indexOf(name) / 2; b.box('brass', 0, y, z + 0.012, wide + 0.07, high + 0.05, 0.014, null, [0.5, 0.34, 0.14]); b.box('paint', 0, y, z + 0.016, wide + 0.04, high + 0.02, 0.014, null, [0.012, 0.009, 0.008]); b.quad('plaque', [-wide / 2, y - high / 2, z + 0.026], [wide / 2, y - high / 2, z + 0.026], [wide / 2, y + high / 2, z + 0.026], [-wide / 2, y + high / 2, z + 0.026], [[0, v], [1, v], [1, v + 0.5], [0, v + 0.5]], WHITE); };
}

/** Square, mahogany, on four turned legs, with brass feet. */
function table(b, x, z) {
  const s = TABLE.size, h = TABLE.h, leg = s / 2 - 0.09;
  b.box('oak', x, h - 0.016, z, s, 0.032, s, null, [0.3, 0.095, 0.05]); b.box('gloss', x, h - 0.042, z, s - 0.035, 0.022, s - 0.035, null, EBONY); b.box('gloss', x, h - 0.06, z, s - 0.07, 0.018, s - 0.07, null, MAHOGANY);
  for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { b.box('oak', x + dx * leg, h - 0.13, z + dz * leg, dx ? 0.03 : 2 * leg, 0.13, dz ? 0.03 : 2 * leg, null, MAHOGANY); const f = leg + 0.017; b.box('gloss', x + dx * f, h - 0.13, z + dz * f, dx ? 0.008 : 1.4 * leg, 0.075, dz ? 0.008 : 1.4 * leg, null, [0.24, 0.07, 0.035]); b.box('gloss', x + dx * leg, h - 0.198, z + dz * leg, dx ? 0.042 : 2 * leg, 0.012, dz ? 0.042 : 2 * leg, null, EBONY); }
  for (const e of [-1, 1]) for (const f of [-1, 1]) { const X = x + e * leg, Z = z + f * leg; b.box('gloss', X, h - 0.13, Z, 0.085, 0.14, 0.085, null, MAHOGANY); turned(b, 'brass', X, 0, Z, [[0.012, 0], [0.024, 0.008], [0.026, 0.024], [0.02, 0.04], [0.024, 0.05], [0.024, 0.07]], 14, BRASS); turned(b, 'gloss', X, 0.07, Z, [[0.022, 0], [0.026, 0.05], [0.041, 0.24], [0.045, 0.33], [0.036, 0.39], [0.024, 0.405], [0.043, 0.425], [0.043, 0.44], [0.024, 0.455], [0.03, 0.49], [0.043, 0.512]], 18, MAHOGANY); }
  // a lace mat
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, q = (r, t) => [x + Math.cos(t) * r, h + 0.0015, z - Math.sin(t) * r], d = 6.2832 / 28; b.quad('velvet', q(0.045, a), q(0.15, a), q(0.15, a + d), q(0.045, a + d), undefined, [0.62, 0.58, 0.48]); b.tri('velvet', q(0.148, a), q(0.172, a + d / 2), q(0.148, a + d), [0.62, 0.58, 0.48]); }
}

/** White china, with bands of the lobby's own colour. */
const vase = (b, x, y, z) => { turned(b, 'china', x, y, z, [[0.036, 0], [0.043, 0.004], [0.04, 0.014], [0.034, 0.022], [0.04, 0.036], [0.054, 0.062], [0.062, 0.09], [0.0605, 0.116], [0.05, 0.142], [0.036, 0.166], [0.0285, 0.186], [0.029, 0.202], [0.036, 0.216], [0.039, VASE], [0.0345, VASE], [0.025, 0.19]], 34, [0.86, 0.84, 0.78]); for (const [r, h, t] of [[0.0625, 0.09, 0.0025], [0.0612, 0.108, 0.0012], [0.0395, VASE - 0.002, 0.0016], [0.0415, 0.008, 0.002]]) turned(b, 'cloth', x, y + h - t, z, [[r - 0.002, 0], [r + 0.0006, t * 0.5], [r + 0.0006, t * 1.5], [r - 0.002, t * 2]], 34, WHITE); };

/** A tall brass lamp with a bowl of light on top. */
export function torch(b, x, z) { turned(b, 'brass', x, 0, z, [[0.16, 0], [0.165, 0.015], [0.13, 0.035], [0.05, 0.055], [0.022, 0.09], [0.018, 0.5], [0.028, 0.53], [0.018, 0.56], [0.016, 1.4], [0.03, 1.44], [0.05, 1.47], [0.13, 1.52], [0.2, 1.6], [0.205, 1.61]], 24, BRASS); turned(b, 'neon', x, 1.55, z, [[0.17, 0.045], [0.12, 0.07], [0.001, 0.08]], 20, [9, 5.4, 2.4]); }

const MOTES = { vertexShader: /* glsl */`attribute vec4 seed; uniform float uTime, uRise, uBurst, uSize; varying float vA;
  void main(){ float t = fract(seed.x + uTime * (.09 + .1 * seed.z)), a = seed.y * 6.2832 + t * (3. + 4. * seed.w) + uTime * .4, r = .03 + (.10 + .26 * seed.z) * pow(sin(3.1416 * min(1., t * .8 + .08)), .8) + uBurst * (.25 + .9 * seed.w);
    vec3 p = vec3(cos(a) * r, -.18 + t * (.75 + .5 * seed.w) + uBurst * (seed.z - .3) * .9, sin(a) * r); vA = uRise * sin(3.1416 * t) * step(seed.w, uRise * 1.02) * (1. - uBurst * uBurst) * (.6 + .4 * sin(uTime * (3. + 5. * seed.z) + seed.x * 40.));
    vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = uSize * (.006 + .012 * seed.z * seed.z) * projectionMatrix[1][1] / -m.z; }`, fragmentShader: /* glsl */`uniform vec3 uTint; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2., k = exp(-d * d * 5.) * smoothstep(1., .7, d); if (k * vA < .004) discard; gl_FragColor = vec4((uTint * 2.2 + vec3(1.6, 1.4, 1.) * exp(-d * d * 22.)) * k * vA * .8, 1.); }` };

const LENGTH = 8.5; // seconds from dead to alive, and a moment to look

export class HallsView {
  /** `mats`: the pubs' materials. `light`: their PubLight. */
  constructor(halls, mats, light) {
    this.halls = halls; this.light = light; this.posies = {}; this.playing = null; this.done = null; this.zoom = 0; this.time = 0;
    const cloth = (this.cloth = mats.drape.clone()); cloth.onBeforeCompile = mats.drape.onBeforeCompile; cloth.customProgramCacheKey = mats.drape.customProgramCacheKey;
    const std = (o) => lit(new THREE.MeshStandardMaterial({ vertexColors: true, ...o })), own = { ...mats, drape: cloth, cloth: (this.band = std({ roughness: 0.2 })), china: std({ roughness: 0.13, side: THREE.DoubleSide }), plaque: std({ map: plaques(), roughness: 0.45 }), chevron: std({ map: chevrons(), roughness: 0.32 }) }; this.petals = lit(petalMaterial());
    this.group = new THREE.Group(); this.lobby = this.drawLobby(own); this.maze = this.drawMaze(own); this.group.add(this.lobby, this.maze); this.lobby.visible = this.maze.visible = false;
    const n = 340, g = new THREE.BufferGeometry(), seed = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) seed[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
    this.motes = new THREE.Points(g, new THREE.ShaderMaterial({ ...MOTES, uniforms: { uTime: { value: 0 }, uRise: { value: 0 }, uBurst: { value: 0 }, uSize: { value: 1000 }, uTint: { value: new THREE.Color() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.motes.frustumCulled = false; this.motes.position.set(0, TABLE.h + VASE + 0.05, -LOBBY.size / 2); this.motes.renderOrder = 3; this.lobby.add(this.motes);
    this.group.traverse((o) => { o.layers.set(ROOM_LAYER); if (/^(neon|void)$/.test(o.name)) o.castShadow = false; });
  }

  drawLobby(mats) {
    const b = new Batch(), S = LOBBY.size, h = S / 2, H = LOBBY.h, w = LOBBY.door / 2 + 0.06, hang = { fold: 0.33, deep: 0.13 };
    paving(b, -h, h, -S, 0); b.quad('void', [-h, H, -S], [h, H, -S], [h, H, 0], [-h, H, 0]);
    [[0, 0, -1, 0, 'Leave the lobby'], [0, -S, 1, 0, 'Enter the puzzle'], [h, -h, 0, 1], [-h, -h, 0, -1]].forEach(([x, z, dx, dz, name], i) => {
      const local = frameAt(x, 0, z, dx, dz); b.frame(local); b.quad('void', [-h, 0, 0], [h, 0, 0], [h, H, 0], [-h, H, 0]);
      if (name) { for (const e of [-1, 1]) drape(b, e < 0 ? -h : w, e < 0 ? -w : h, 0, H, 0.22, WHITE, { ...hang, seed: i * 3 + e }); drape(b, -w - 0.12, w + 0.12, 2.42, H, 0.24, WHITE, { ...hang, seed: i + 7, rows: 16 }); door(b, name)(local); } else drape(b, -h, h, 0, H, 0.22, WHITE, { ...hang, seed: i * 5 + 1 });
    });
    b.frame(new THREE.Matrix4()); table(b, 0, -h); vase(b, 0, TABLE.h, -h); for (const e of [-1, 1]) torch(b, e * (h - 0.75), -S + 0.75); return b.build(mats);
  }

  drawMaze(mats) {
    const b = new Batch(), H = MAZE.h, [gx, gz] = middle(...GOAL); paving(b, -HALF, HALF, -DEPTH, 0); b.quad('void', [-HALF, H + 1.1, -DEPTH], [HALF, H + 1.1, -DEPTH], [HALF, H + 1.1, 0], [-HALF, H + 1.1, 0]);
    curtains().forEach(([[ax, az], [bx, bz]], i) => { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; b.frame(frameAt((ax + bx) / 2, 0, (az + bz) / 2, dx, dz)); drape(b, -l / 2 - 0.05, l / 2 + 0.05, 0, H, 0, WHITE, { fold: 0.36, deep: 0.1, seed: i * 1.7, fine: 9, rows: 9 }); b.beam('brass', [-l / 2, H, 0], [l / 2, H, 0], 0.035, 0.035, BRASS); });
    b.frame(new THREE.Matrix4()); this.bulbs = []; const lampAt = (x, y) => { const [X, Z] = middle(x, y); b.beam('iron', [X, H - 0.42, Z], [X, H + 1.1, Z], 0.012); turned(b, 'brass', X, H - 0.56, Z, [[0.16, 0], [0.13, 0.05], [0.05, 0.1], [0.02, 0.15]], 16, BRASS); turned(b, 'neon', X, H - 0.6, Z, [[0.001, 0], [0.045, 0.02], [0.05, 0.06], [0.02, 0.1]], 12, [8, 4.6, 2]); this.bulbs.push([X, H - 0.62, Z]); };
    lampAt(...ENTRY); for (let y = 1; y < DEEP; y += 2) for (let x = 1; x < WIDE; x += 2) if (!hall(x, y) || x !== GOAL[0]) lampAt(x, y);
    turned(b, 'china', gx, 0, gz, [[0.26, 0], [0.26, 0.05], [0.2, 0.08], [0.16, 0.12], [0.145, 0.6], [0.16, 0.66], [0.21, 0.7], [0.24, 0.74], [0.24, 0.78], [0.001, 0.78]], 32, [0.7, 0.67, 0.6]); vase(b, gx, 0.78, gz); return b.build(mats);
  }

  posy(kind) { return (this.posies[kind] ??= new Posy(kind, this.petals, { life: 0, drop: VASE })); }

  /** Hang the lobby or the maze for where the player now is, and return its lamps, ready for PubLight. */
  enter(p, maze, { alive = false, open = true } = {}) {
    const o = this.halls.origin(p, maze); this.p = p; this.inMaze = maze; this.stop(); this.lobby.visible = !maze; this.maze.visible = maze; (maze ? this.maze : this.lobby).position.set(o.x, o.y, o.z);
    this.cloth.color.setRGB(...p.tint); this.band.color.setRGB(...p.tint); const at = (x, y, z) => [o.x + x, o.y + y, o.z + z], lamp = (x, y, z, colour, power, reach, more) => ({ x: o.x + x, y: o.y + y, z: o.z + z, colour, power, reach, base: power, ...more }), h = LOBBY.size / 2, posy = this.posy(p.flower); for (const q of Object.values(this.posies)) q.mesh.removeFromParent(); posy.mesh.layers.set(ROOM_LAYER);
    if (maze) {
      if (!this.hand) { this.hand = new GhostHand(); this.hand.group.traverse((q) => q.layers.set(ROOM_LAYER)); this.group.add(this.hand.group); }
      const [x, z] = middle(...GOAL); posy.set(1); posy.mesh.position.set(x, 0.78 + VASE, z); this.maze.add(posy.mesh); this.all = this.bulbs.map((q) => lamp(...q, WARM, 5.2, 6.4, { halo: 0.1 })); this.goal = lamp(x, 1.9, z, [1, 0.78, 0.34], 2.4, 8, { halo: 0.16 });
      this.room = { group: this.group, lamps: [this.goal], fill: [0.05, 0.055, 0.085], haze: 0.55, key: { at: at(x, 4.2, z + 0.4), to: at(x, 1, z), angle: 0.7, colour: [1, 0.86, 0.5], power: 6, reach: 9 } }; this.pick(null); return this.room;
    }
    posy.set(alive ? 1 : 0); posy.mesh.position.set(0, TABLE.h + VASE, -h); this.lobby.add(posy.mesh); this.motes.material.uniforms.uTint.value.setRGB(...p.glow); this.bloom = lamp(0, 1.75, -h + 0.5, p.glow.map((v) => 0.5 + v / 2), 0, 6); this.bloom.base = 0;
    const wash = [[-2.6, -2.2], [2.6, -2.2], [-2.7, -5.4], [2.7, -5.4]].map(([x, z]) => lamp(x, 3.4, z, [1, 0.86, 0.7], 7, 7));
    this.room = { group: this.group, lamps: [...[-1, 1].map((e) => lamp(e * (h - 0.75), 1.9, -LOBBY.size + 0.75, WARM, 3.6, 7.5, { halo: 0.2 })), ...wash, lamp(0, 2.35, -LOBBY.size + 1, [1, 0.8, 0.5], open ? 3 : 0.7, 3.5), lamp(0, 2.35, -1, [1, 0.8, 0.5], 1.6, 3.5), this.bloom], fill: [0.07, 0.06, 0.06], haze: 0.3, key: { at: at(0.7, 4.5, -h + 0.9), to: at(0, 1, -h), angle: 0.42, colour: [1, 0.9, 0.74], power: 9, reach: 9 } }; return this.room;
  }

  /** In the maze only the nearest lamps are worked out: they come up as you near them, and the far ones go. */
  pick(eye) { const d = (l) => (eye ? Math.hypot(l.x - eye.x, l.z - eye.z) : 0), near = this.all.map((l) => [d(l), l]).sort((a, b) => a[0] - b[0]).slice(0, MOST - 1); for (const [k, l] of near) l.power = l.base * (1 - smooth(9, 11.5, k)); this.room.lamps = [this.goal, ...near.map(([, l]) => l)]; }

  /** Bring the flowers in this lobby to life; `then` is called when it is over. */
  revive(then) { this.playing = 0; this.drawn = -1; this.done = then; this.posy(this.p.flower).set(0); }
  /** The ghostly finger in the maze: which way it points and where you are looking, or null when there is none. */
  point(way, yaw, pitch) { this.hand?.point(way, yaw, pitch); }

  stop() { this.hand?.hide(); this.playing = null; this.done = null; this.zoom = 0; const u = this.motes.material.uniforms; u.uRise.value = u.uBurst.value = 0; }

  update(dt, eye, tall) {
    this.time += dt; const u = this.motes.material.uniforms; u.uTime.value = this.time; u.uSize.value = tall; if (!this.room) return;
    if (this.inMaze) { if (eye) this.hand.update(dt, eye); if ((this.sincePick = (this.sincePick || 0) + dt) > 0.12) { this.sincePick = 0; this.pick(eye); this.light.place(); } return; }
    if (this.playing === null) return; const t = (this.playing += dt), life = smooth(1.2, 6.2, t), over = smooth(6.4, 8.2, t), lift = smooth(0.2, 1.6, t);
    if (life !== this.drawn && (life === 1 || (this.sinceDrawn = (this.sinceDrawn || 0) + dt) > 0.03)) { this.drawn = life; this.sinceDrawn = 0; this.posy(this.p.flower).set(life); this.light.key.shadow.needsUpdate = true; }
    u.uRise.value = lift; u.uBurst.value = over; this.bloom.power = 0.5 * lift * (1 - 0.8 * over) + 0.9 * Math.exp(-(((t - 6.3) / 0.5) ** 2)); this.zoom = smooth(0, 2.4, t) * (1 - smooth(LENGTH - 1.3, LENGTH, t));
    for (const l of this.room.lamps) if (l !== this.bloom) l.power = l.base * (1 - 0.55 * smooth(0, 1.4, t) * (1 - smooth(5.6, 6.8, t)));
    if (t >= LENGTH) { const f = this.done; this.stop(); f?.(); }
  }
}
export { LENGTH as REVIVAL };

/** The curtains in the town that hide a way into a lobby, one group each, and the light that gets out round them. The Market House needs none: its own street door leads there. */
export function curtainWays(ways) {
  const own = { drape: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }), brass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.7 }), neon: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  return PUZZLES.filter((p) => p.id !== 'market').map((p) => {
    const w = ways[p.id], b = new Batch(), x = w.half + 0.14, H = p.id === 'church' ? 2.9 : 2.35, dim = p.glow.map((v) => v * 0.4), pale = /club|church/.test(p.id), deep = { club: [0.5, 0.35, 0.006], church: [0.3, 0.165, 0.016] }[p.id] || p.tint; b.frame(frameAt(w.x, w.y, w.z, w.nz, -w.nx));
    b.quad('neon', [-0.25, 0.02, 0.03], [0.25, 0.02, 0.03], [0.25, H - 0.1, 0.03], [-0.25, H - 0.1, 0.03], undefined, dim);
    for (const e of [-1, 1]) drape(b, e < 0 ? -x : 0.012, e < 0 ? -0.012 : x, 0, H, 0.16, deep, { fold: 0.24, deep: 0.1, seed: e + p.id.length, fine: 12, rows: 22 });
    b.beam('brass', [-x - 0.1, H + 0.02, 0.16], [x + 0.1, H + 0.02, 0.16], 0.04, 0.04, BRASS); for (const e of [-1, 1]) turned(b, 'brass', e * (x + 0.12), H - 0.03, 0.16, [[0.001, 0], [0.036, 0.02], [0.045, 0.05], [0.036, 0.08], [0.001, 0.1]], 14, BRASS);
    return { ...p, group: b.build(own, { castShadow: false }), x: w.x, z: w.z, light: { x: w.x + w.nx * 0.75, y: w.y + 1.1, z: w.z + w.nz * 0.75, power: pale ? 0.75 : 1.5, tint: pale ? [1, 0.8, 0.45] : p.glow, room: p.place } };
  });
}
