import * as THREE from 'three';
import { NewFair } from '../build/new-fair.js';
import { GUESTS, ROOM } from '../world/new-fair.js';
import { CLEAR, Celebration, WORN } from '../build/celebration.js';
import { LANES, offLane } from '../world/bustle.js';
import { TIMES, flight } from '../world/fair-finale.js';
import { GREEN, MIDWAY } from '../world/grounds.js';
import { MIDDLE } from '../world/area.js';
import { Finale } from './finale.js';
import { canvas, noise, picture } from './title.js';

/**
 * The last scene at the Onion Fayre (its times and the way you go are in world/fair-finale.js). The town, the sky, the lake and the
 * fireworks are the lake scene's; this adds the fair with everybody at it (build/celebration.js), and grass fine enough to stand on.
 */
const LAWN = { s0: -16, s1: 108, o0: -40, o1: 42, edge: 7 }, clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const [AX, AZ] = MIDWAY.at(0, 0), [DX, DZ] = MIDWAY.on, take = (x, z) => { const u = x - AX, v = z - AZ; return [u * DX + v * DZ, u * DZ - v * DX]; }; // from the town to metres along the midway and to its left
const inwards = (s, o) => Math.min(s - LAWN.s0, LAWN.s1 - s, o - LAWN.o0, LAWN.o1 - o); // metres from the edge of the lawn
const SPANS = [[0, 62], [27, 120], [35, 290]]; // seconds, and how far the sun's shadows reach from then on: fine ones while you are among people

export class FairFinale extends Finale {
  /** `times`: as in world/fair-finale.js; `clear`: more ground without trees; `modern`: see Celebration. */
  constructor({ trees, items, base, times = TIMES, clear = [], modern = false, ...o }) {
    super({ ...o, base, fair: false, from: { x: GREEN.x, z: GREEN.z }, trees: trees.filter((t) => [...CLEAR, ...ROOM, ...clear, { ...GREEN, r: 12 }].every((c) => Math.hypot(t.x - c.x, t.z - c.z) > c.r)), times }); this.kind = modern ? 'modern' : 'old'; this.level = this.height(GREEN.x, GREEN.z); this.fair = items.filter((i) => i.ground === 'fayre'); this.lawn();
    const { low, calm } = this, seen = []; for (let t = 0; t < 20; t += 0.4) { const q = this.way(t); if (q.y - this.level < 5) seen.push(q); } this.party = new Celebration({ base, items, height: (x, z) => this.height(x, z), low, calm, modern, free: (x, z) => seen.every((q) => Math.hypot(q.x - x, q.z - z) > 3.2) }); this.scene.add(this.party.group); if (!modern) { this.guests = new NewFair({ height: (x, z) => this.height(x, z), low, calm, only: GUESTS }); this.scene.add(this.guests.group); } this.loaded = this.party.load().catch((e) => console.warn('Nobody has come to the fair:', e)); this.span = 0; this.sinceShade = 9; this.beat = null; this.sun.shadow.normalBias = 0.05;
  }

  way(t) { return flight(t, this.level, this.calm); }
  under(x, z) { const [s, o] = take(x, z); return 0.5 * smooth(LAWN.edge - 2, LAWN.edge + 3, inwards(s, o)); }

  /** The light that the lamps throw on the grass round them. */
  pools() {
    const { s0, s1, o0, o1 } = LAWN, W = s1 - s0, H = o1 - o0, k = 4; return picture(canvas(W * k, H * k, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W * k, H * k); g.globalCompositeOperation = 'lighter'; const pool = (s, o, r, a) => { const c = g.createRadialGradient((s - s0) * k, (o - o0) * k, 0, (s - s0) * k, (o - o0) * k, r * k); c.addColorStop(0, `rgba(170, 122, 50, ${a})`); c.addColorStop(0.45, `rgba(130, 92, 36, ${a * 0.45})`); c.addColorStop(1, 'rgba(90, 60, 20, 0)'); g.fillStyle = c; g.fillRect(0, 0, W * k, H * k); };
      for (const i of this.fair) { const [s, o] = take(i.x, i.z), big = /carousel|helter|marquee/.test(i.name); if (big || /^(stall|fayre-lamp|ticket|show|fayre-arch)/.test(i.name)) pool(s, o, big ? 13 : 7, big ? 0.8 : 0.6); } for (const c of WORN) { const [s, o] = take(c.x, c.z); pool(s, o, 12, 0.8); } pool(GREEN.s, 0, 13, 0.9);
    }));
  }

  /** Mown grass with trodden ways winding through it, daisies and buttercups, and blades that stand up near where you are. */
  lawn() {
    const { s0, s1, o0, o1 } = LAWN, W = s1 - s0, H = o1 - o0, k = this.low ? 14 : 30, w = Math.round(W * k), h = Math.round(H * k), X = (s) => (s - s0) * k, Y = (o) => (o - o0) * k, shown = (c) => `rgb(${c.map((v) => Math.round(255 * v ** (1 / 2.2))).join(',')})`;
    const paint = canvas(w, h, (g) => {
      g.fillStyle = shown([0.105, 0.2, 0.045]); g.fillRect(0, 0, w, h); for (let s = s0; s < s1; s += 4) { g.fillStyle = 'rgba(200, 224, 120, .09)'; g.fillRect(X(s), 0, 2 * k, h); }
      for (let i = 0; i < 2600; i++) { const r = k * (0.3 + 2.6 * noise(i, 2) ** 2), light = noise(i, 3) > 0.5; g.fillStyle = light ? `rgba(166, 196, 88, ${0.2 * noise(i, 4)})` : `rgba(46, 84, 28, ${0.24 * noise(i, 4)})`; g.beginPath(); g.ellipse(noise(i) * w, noise(i, 1) * h, r, r * 0.6, noise(i, 5) * 3, 0, 7); g.fill(); }
      const worn = (s, o, r, a) => { const c = g.createRadialGradient(X(s), Y(o), 0, X(s), Y(o), r * k); c.addColorStop(0, `rgba(196, 170, 112, ${a})`); c.addColorStop(1, 'rgba(196, 170, 112, 0)'); g.fillStyle = c; g.fillRect(X(s - r), Y(o - r), 2 * r * k, 2 * r * k); }; // trodden straw-coloured by all those feet
      for (const line of LANES[this.kind]) line.forEach(([s, o], i) => { for (let j = 0; j < 3; j++) { const q = i * 3 + j + line.length * 50; worn(s + noise(q, 21) - 0.5, o + 1.4 * (noise(q, 22) + noise(q, 23) - 1), 0.9 + 1.2 * noise(q, 24), 0.26); } }); // and where people stand about
      for (let i = 0; i < 300; i++) { const line = LANES[this.kind][i % 4], [s, o] = line[Math.floor(noise(i, 26) * line.length)], a = noise(i, 27) * 6.3, r = 6 * noise(i, 28); worn(s + Math.cos(a) * r, o + Math.sin(a) * r, 0.6 + noise(i, 29), 0.13); } for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 2.6 + noise(i, 25); worn(GREEN.s + Math.cos(a) * r, Math.sin(a) * r, 0.9, 0.2); }
      const blades = this.low ? 60000 : 240000; for (let i = 0; i < blades; i++) { const x = noise(i, 31) * w, y = noise(i, 32) * h, v = noise(i, 33), a = noise(i, 34) * 6.3, l = k * (0.05 + 0.1 * noise(i, 35)); g.strokeStyle = v > 0.55 ? 'rgba(178, 208, 92, .3)' : v > 0.2 ? 'rgba(48, 92, 28, .34)' : 'rgba(110, 140, 50, .3)'; g.lineWidth = Math.max(0.7, k * 0.02); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      for (let i = 0; i < (this.low ? 2500 : 9000); i++) { const s = s0 + noise(i, 41) * W, o = o0 + noise(i, 42) * H; if (offLane(this.kind, s, o) < 2.4) continue; g.fillStyle = noise(i, 43) > 0.35 ? '#fbf8ee' : '#ffd92e'; g.beginPath(); g.arc(X(s), Y(o), Math.max(0.8, 0.032 * k), 0, 7); g.fill(); }
      g.globalCompositeOperation = 'destination-in'; const e = (LAWN.edge - 3) * k, fade = (x0, y0, x1, y1, a, b) => { const c = g.createLinearGradient(x0, y0, x1, y1); c.addColorStop(0, 'rgba(0,0,0,0)'); c.addColorStop(a, '#000'); c.addColorStop(b, '#000'); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(0, 0, w, h); }; fade(0, 0, w, 0, e / w, 1 - e / w); fade(0, 0, 0, h, e / h, 1 - e / h);
    });
    const nx = Math.round(W / 1.2), nz = Math.round(H / 1.2), pos = [], uv = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const s = s0 + (W * i) / nx, o = o0 + (H * j) / nz, [x, z] = MIDWAY.at(s, o); pos.push(x, this.height(x, z) + 0.05 * (1 - smooth(LAWN.edge, LAWN.edge + 3, inwards(s, o))), z); uv.push(i / nx, 1 - j / nz); if (i < nx && j < nz) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]])); g.computeVertexNormals(); }
    const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: picture(paint, { anisotropy: Math.min(16, this.renderer.capabilities.getMaxAnisotropy()) }), emissive: 0xffffff, emissiveMap: this.pools(), emissiveIntensity: 0, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); o.receiveShadow = true; o.frustumCulled = false; o.renderOrder = -5; this.scene.add(o); this.turf = o;
    // tufts, thickest on the green
    const n = this.low ? 2500 : 16000, tuft = new THREE.BufferGeometry(), tp = [], tc = [], tn = []; for (let b = 0; b < 5; b++) { const a = b * 1.3, dx = Math.cos(a), dz = Math.sin(a), lean = 0.05 * (0.4 + noise(b, 9)), hi = 0.09 + 0.05 * noise(b, 8), bx = dx * 0.025, bz = dz * 0.025; tp.push(bx - dz * 0.007, 0, bz + dx * 0.007, bx + dz * 0.007, 0, bz - dx * 0.007, bx + dx * lean, hi, bz + dz * lean); tc.push(0.05, 0.11, 0.02, 0.05, 0.11, 0.02, 0.24, 0.38, 0.09); tn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
    for (const [a, v] of [['position', tp], ['color', tc], ['normal', tn]]) tuft.setAttribute(a, new THREE.Float32BufferAttribute(v, 3)); const blades = new THREE.InstancedMesh(tuft, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); let c = 0;
    for (let i = 0; c < n && i < n * 4; i++) { const near = i % 3, s = near ? GREEN.s + 26 * (noise(i, 51) - 0.42) : -8 + 104 * noise(i, 51), oo = near ? 24 * (noise(i, 52) - 0.5) : 56 * (noise(i, 52) - 0.5), ring = Math.abs(Math.hypot(s - GREEN.s, oo) - 3) < 0.9; if (offLane(this.kind, s, oo) < 1.7 || (ring && noise(i, 53) < 0.8)) continue; const [x, z] = MIDWAY.at(s, oo), k = 0.7 + 0.8 * noise(i, 54); blades.setMatrixAt(c++, M.compose(new THREE.Vector3(x, this.height(x, z) - 0.01, z), q.setFromAxisAngle(up, noise(i, 55) * 6.28), new THREE.Vector3(k, k, k))); }
    blades.count = c; blades.receiveShadow = true; blades.frustumCulled = false; this.scene.add(blades); this.blades = blades;
  }

  update(dt, aspect, height) {
    super.update(dt, aspect, height); const { t, sun } = this, span = SPANS.findLast((s) => t >= s[0])[1]; const lit = smooth(this.times.dusk + 1, this.times.dark - 1, t); this.party.lit = lit; this.turf.material.emissiveIntensity = lit * 0.8; if (this.party.bulbs) this.party.bulbs.uniforms.uScale.value = height; this.party.beat = this.beat; this.party.update(t, dt, this.camera); this.guests?.update(t, dt, height); this.party.bustle.u.uScale.value = height; this.blades.visible = t < 40; this.sinceShade += dt;
    if (span !== this.span) { this.span = span; const wide = span === 290, x = wide ? MIDDLE[0] : MIDWAY.at(50, 0)[0], z = wide ? MIDDLE[1] : MIDWAY.at(50, 0)[1], away = sun.position.clone().sub(sun.target.position); sun.target.position.set(x, 0, z); sun.position.copy(sun.target.position).add(away); sun.target.updateMatrixWorld(); Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = wide ? 0.35 : 0.05; sun.shadow.bias = wide ? -0.0006 : -0.0001; this.sinceShade = 9; }
    if (this.sinceShade > (span === 290 ? 1 : span === 120 ? 0.1 : this.low ? 0.06 : 0) && this.day > 0.05) { this.sinceShade = 0; sun.shadow.needsUpdate = true; }
  }

  dispose() { this.party.dispose(); this.guests?.dispose(); super.dispose(); }
}
