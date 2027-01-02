import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MIDWAY } from '../world/grounds.js';
import { CARS, LOOP, STATION, carAt, doors, rail } from '../world/new-fair.js';
import { canvas, noise, picture } from '../fx/title.js';
import { HUES, Kit, TAU, V, cone } from './fair-parts.js';

/**
 * The ghost train's castle, after Neuschwanstein (white stone, steep slate, a red gatehouse) and Hohenschwangau (the ochre wing with
 * its battlements), with a sheet ghost as big as a house coming up behind the gate. Finished on every side, for it is seen from the air.
 * The line runs out of its left arch, past the platform, round, and in again by the right one: `rail` in world/new-fair.js.
 * In here x runs into the castle, z to the right of whoever looks at it, y up; the middle of its front at the ground is 0, 0, 0.
 */
const W = STATION.wide, D = STATION.deep, { w: AW, h: AH } = STATION.arch, Z = LOOP.z, PI = Math.PI;

// --- stone, brick and slate: pictures two metres across, so that a wall's own measure in metres says how often they go round
const TILE = 2, grain = (c, n, a) => { for (let i = 0; i < n; i++) { c.fillStyle = noise(i, 91) > 0.5 ? `rgba(255,250,235,${a * noise(i, 92)})` : `rgba(40,30,20,${a * noise(i, 93)})`; c.fillRect(noise(i, 94) * 256, noise(i, 95) * 256, 2 + 5 * noise(i, 96), 2 + 3 * noise(i, 97)); } };
const courses = (c, rows, across, { base, vary, joint, gap = 2 }) => { c.fillStyle = joint; c.fillRect(0, 0, 256, 256); const h = 256 / rows; for (let r = 0; r < rows; r++) { const w = 256 / across, off = (r % 2) * w * 0.5; for (let i = -1; i <= across; i++) { const k = noise(((i + across) % across) + r * 31, r + 7), [a, b, d] = base.map((v) => Math.round(v * (1 + vary * (k - 0.5)))); c.fillStyle = `rgb(${a},${b},${d})`; c.fillRect(i * w + off + gap / 2, r * h + gap / 2, w - gap, h - gap); } } };
const PICTURES = {
  limestone: (c) => { courses(c, 6, 3, { base: [226, 219, 203], vary: 0.16, joint: '#b3aa98' }); grain(c, 500, 0.1); },
  ochre: (c) => { c.fillStyle = '#dfa94e'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { c.fillStyle = noise(i, 1) > 0.5 ? 'rgba(255,214,130,.10)' : 'rgba(150,92,30,.09)'; c.beginPath(); c.ellipse(noise(i, 2) * 256, noise(i, 3) * 256, 14 + 30 * noise(i, 4), 9 + 20 * noise(i, 5), 0, 0, 7); c.fill(); } grain(c, 700, 0.09); },
  brick: (c) => { courses(c, 24, 8, { base: [172, 78, 56], vary: 0.34, joint: '#c0a68e', gap: 1.4 }); grain(c, 260, 0.09); },
  sandstone: (c) => { courses(c, 5, 3, { base: [214, 184, 132], vary: 0.14, joint: '#a98d60' }); grain(c, 500, 0.1); },
  rock: (c) => { courses(c, 4, 3, { base: [134, 128, 118], vary: 0.34, joint: '#5d574e', gap: 4 }); grain(c, 900, 0.16); },
  slate: (c) => { c.fillStyle = '#39465a'; c.fillRect(0, 0, 256, 256); for (let r = 0; r < 12; r++) for (let i = -1; i < 9; i++) { const k = noise(((i + 8) % 8) + r * 17, 5), x = i * 32 + (r % 2) * 16, y = r * (256 / 12); c.fillStyle = `rgb(${78 + 36 * k},${96 + 36 * k},${124 + 38 * k})`; c.beginPath(); c.moveTo(x + 1, y); c.lineTo(x + 31, y); c.lineTo(x + 31, y + 14); c.quadraticCurveTo(x + 16, y + 25, x + 1, y + 14); c.fill(); } grain(c, 260, 0.07); },
  timber: (c) => { for (let i = 0; i < 8; i++) { const k = noise(i, 12); c.fillStyle = `rgb(${120 + 34 * k},${82 + 24 * k},${48 + 18 * k})`; c.fillRect(i * 32, 0, 31, 256); c.fillStyle = '#3b2413'; c.fillRect(i * 32 + 31, 0, 1, 256); } grain(c, 400, 0.1); },
};
const TINT = { limestone: 0.74, ochre: 0.55, brick: 0.62, sandstone: 0.56, rock: 0.6, slate: 0.7, timber: 0.6 };
const SHEEN = { slate: [46, 0x2a2f38] };

/** Pieces of one castle sorted by what they are made of, each with its uv in metres. */
class Mason {
  constructor() { this.by = new Map(); }
  add(name, g, place) { g = g.index ? g.toNonIndexed() : g; if (place) g.applyMatrix4(place); for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv)$/.test(k)) g.deleteAttribute(k); this.by.has(name) ? this.by.get(name).push(g) : this.by.set(name, [g]); return this; }
  /** uv from where it stands: for anything with flat sides. */
  flat(name, g, place) { g = g.index ? g.toNonIndexed() : g; if (place) g.applyMatrix4(place); const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const [a, b, c] = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), x = p.getX(i), y = p.getY(i), z = p.getZ(i); uv.set(b > a && b > c ? [x, z] : a > c ? [z, y] : [x, y], i * 2); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return this.add(name, g); }
  box(name, x0, x1, y0, y1, z0, z1) { return this.flat(name, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.Matrix4().setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); }
  turned(name, r0, r1, h, x, y, z, n = 28, open = false) { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1, open), uv = g.attributes.uv, R = Math.max(r0, r1) * TAU, L = Math.hypot(h, r0 - r1); for (let i = 0; i < (n + 1) * 2; i++) uv.setXY(i, uv.getX(i) * R, uv.getY(i) * L); return this.add(name, g, new THREE.Matrix4().setPosition(x, y + h / 2, z)); }
  /** Four corners, counter-clockwise from outside. */
  quad(name, a, b, c, d) { const g = new THREE.BufferGeometry(), P = [a, b, c, a, c, d], u = b.clone().sub(a), l = u.length(), U = u.clone().normalize(), N = u.clone().cross(d.clone().sub(a)).normalize(), T = N.clone().cross(U), o = new THREE.Vector3(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => p.toArray()), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.flatMap(() => N.toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((p) => { o.copy(p).sub(a); return [o.dot(U), o.dot(T)]; }), 2)); return l > 0 ? this.add(name, g) : this; }
  geometry(name) { return mergeGeometries(this.by.get(name)); }
}

/** An outline with a round or pointed top, for windows and gates: z0..z1 across, from y0, `h` high to the crown. */
const arched = (s, x0, x1, y0, h, pointed = false) => { const r = (x1 - x0) / 2, m = (x0 + x1) / 2, spring = y0 + h - r * (pointed ? 1.25 : 1); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, spring); if (pointed) { s.quadraticCurveTo(x1, spring + r * 0.85, m, y0 + h); s.quadraticCurveTo(x0, spring + r * 0.85, x0, spring); } else s.absarc(m, spring, r, 0, PI, false); s.lineTo(x0, y0); return s; };
/** From a drawing in z and y to a wall facing you, its face at `x` and `d` thick behind that. */
const facing = (x, d) => new THREE.Matrix4().makeRotationY(-PI / 2).setPosition(x + d, 0, 0);

export class Castle {
  /** `fair`: build/new-fair.js, for its paint, signs and strings of lamps. */
  constructor({ fair }) {
    this.fair = fair; this.low = fair.low; this.calm = fair.calm; const g = (this.group = fair.spot(STATION.s, 0, fair.base)); g.name = 'castle'; this.mason = new Mason(); this.panes = { violet: [], green: [], amber: [] }; this.flags = [];
    this.gate(); this.wings(); this.keep(); this.inside(); for (const [name, colour] of [['violet', 0xa04dff], ['green', 0x35e07a], ['amber', 0xffb545]]) { const m = new THREE.Mesh(mergeGeometries(this.panes[name]), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(0.8) })); m.name = `glass-${name}`; g.add(m); }
    for (const name of this.mason.by.keys()) { const map = picture(canvas(256, 256, PICTURES[name]), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: this.low ? 2 : 8 }); map.repeat.set(1 / TILE, 1 / TILE); const [shininess, specular] = SHEEN[name] || [8, 0x0a0a0a], m = new THREE.Mesh(this.mason.geometry(name), new THREE.MeshPhongMaterial({ map, color: new THREE.Color().setScalar(TINT[name]), shininess, specular, side: THREE.DoubleSide })); m.name = name; m.castShadow = m.receiveShadow = true; g.add(m); }
    this.platform(); this.letters(); this.haunt(); this.cars();
  }

  // --- pieces

  /** A window in a wall that faces `way` (radians: 0 is the front): frame of sandstone, glass alight. */
  window(x, y, z, way = 0, w = 0.9, h = 2, hue = 'violet', pointed = true) {
    const M = new THREE.Matrix4().makeRotationY(-PI / 2 + way).setPosition(x, y, z), pane = new THREE.ShapeGeometry(arched(new THREE.Shape(), -w / 2, w / 2, 0, h, pointed), 6); pane.deleteAttribute('uv'); this.panes[hue].push(pane.toNonIndexed().applyMatrix4(new THREE.Matrix4().copy(M).multiply(new THREE.Matrix4().setPosition(0, 0, 0.06))));
    const rim = arched(new THREE.Shape(), -w / 2 - 0.16, w / 2 + 0.16, -0.16, h + 0.36, pointed); rim.holes.push(arched(new THREE.Path(), -w / 2, w / 2, 0, h, pointed)); this.mason.flat('sandstone', new THREE.ExtrudeGeometry(rim, { depth: 0.16, bevelEnabled: false, curveSegments: 6 }), M); this.mason.flat('sandstone', new THREE.BoxGeometry(0.07, h * 0.94, 0.1), new THREE.Matrix4().copy(M).multiply(new THREE.Matrix4().setPosition(0, h * 0.47, 0.08)));
  }
  /** Battlements along a wall top, from a to b. */
  battlements(name, ax, az, bx, bz, y, deep = 0.45) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(l / 1.25)), a = Math.atan2(-(bz - az), bx - ax), M = (k, h, w, up) => new THREE.Matrix4().makeRotationY(a).setPosition(ax + (bx - ax) * k, y + up, az + (bz - az) * k); for (let i = 0; i < n; i++) this.mason.flat(name, new THREE.BoxGeometry((l / n) * 0.58, 0.95, deep), M((i + 0.5) / n, 0, 0, 0.47)); this.mason.flat('sandstone', new THREE.BoxGeometry(l, 0.2, deep + 0.3), M(0.5, 0, 0, -0.12)); }
  /** A round tower: out at the top on corbels, with battlements or eaves, a steep cone, a gold ball and a flag. */
  tower(name, x, z, r, h, top, { y = 0, ring = true, hue = 'violet', lights = [0.35, 0.62, 0.86], ways = [-0.5, 0.5, PI, PI / 2, -PI / 2], flag = null } = {}) {
    const m = this.mason; m.turned(name, r, r, h - y, x, y, z); if (!y) m.turned('rock', r * 1.16, r * 1.02, 1.5, x, 0, z); let R = r; if (ring) { R = r * 1.2; m.turned('sandstone', r, R, 0.7, x, h - 0.1, z).turned(name, R, R, 1.5, x, h + 0.6, z).turned('sandstone', R + 0.08, R + 0.08, 0.18, x, h + 2.05, z); const n = Math.round(R * 4.5); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (noise(i, x) > 0.2) this.slot(x + Math.cos(a) * (R + 0.02), h + 1.05, z + Math.sin(a) * (R + 0.02), a); } h += 2.15; } const e = R + 0.35;
    m.turned('slate', e, 0.05, top, x, h, z, 30, true).turned('timber', e - 0.02, R, 0.1, x, h - 0.1, z); this.finial(x, h + top, z, flag); for (const k of lights) for (const a of ways) if (noise(k * 50 + a, z + x) > 0.28) this.window(x - Math.cos(a) * (r - 0.02), y + (h - y - 2.2) * k, z + Math.sin(a) * (r - 0.02), a, 0.55, 1.5, hue);
  }
  slot(x, y, z, a) { const g = new THREE.BoxGeometry(0.04, 0.55, 0.3).toNonIndexed(); g.deleteAttribute('uv'); this.panes.amber.push(g.applyMatrix4(new THREE.Matrix4().makeRotationY(-a).setPosition(x, y, z))); }
  finial(x, y, z, flag) { (this.gold ??= new Kit(0.7)).bar(V(x, y - 0.4, z), V(x, y + 1.3, z), 0.05, 0xf0b838, 6).ball(0.2, x, y + 0.1, z, 0xf0b838); if (flag) this.flags.push({ x, y: y + 1.05, z, hue: flag }); }
  /** A gabled house: x0..x1, z0..z1, its ridge along z, with stepped gables. */
  house(name, x0, x1, z0, z1, h, ridge) {
    const m = this.mason, mx = (x0 + x1) / 2, e = 0.5, d = (ridge - h) / ((x1 - x0) / 2); m.box(name, x0, x1, 0, h, z0, z1); const a = (x, y, z) => V(x, y, z), lo = h - e * d; m.quad('slate', a(x0 - e, lo, z0), a(x0 - e, lo, z1), a(mx, ridge, z1), a(mx, ridge, z0)).quad('slate', a(x1 + e, lo, z1), a(x1 + e, lo, z0), a(mx, ridge, z0), a(mx, ridge, z1)); m.box('sandstone', x0 - 0.12, x1 + 0.12, h - 0.35, h, z0 - 0.02, z1 + 0.02);
    const n = 7, w = (x1 - x0) / 2; for (const z of [z0, z1]) for (let i = 0; i < n; i++) { const k = (i + 1) / n, y1 = h + (ridge - h) * k + 0.55, half = w * (1 - i / n) + 0.1; m.box(name, mx - half, mx + half, h + (ridge - h) * (i / n) - 0.1, y1, z - 0.25, z + 0.25); m.box('sandstone', mx - half - 0.06, mx + half + 0.06, y1, y1 + 0.14, z - 0.34, z + 0.34); }
  }

  // --- the three parts of it

  /** The gatehouse, red, between two towers, with the two arches in it. */
  gate() {
    const m = this.mason, w = 10, h = STATION.high, s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(6.4, h); for (const [z, y] of [[6.4, h + 1.5], [4.4, h + 1.5], [4.4, h + 3], [2.2, h + 3], [2.2, h + 4.4], [-2.2, h + 4.4], [-2.2, h + 3], [-4.4, h + 3], [-4.4, h + 1.5], [-6.4, h + 1.5], [-6.4, h]]) s.lineTo(z, y); s.lineTo(-w, h); s.lineTo(-w, 0);
    for (const z of [-Z, Z]) s.holes.push(arched(new THREE.Path(), z - AW / 2, z + AW / 2, 0.01, AH + 0.3)); m.flat('brick', new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false, curveSegments: 14 }), facing(0, 1.2)); m.box('brick', 1.2, 5, 4.6, h - 0.1, -w, w); m.box('slate', 0.9, 5, h - 0.1, h + 0.1, -w, w);
    for (const [a, b, y] of [[6.4, w, h], [4.4, 6.4, h + 1.5], [2.2, 4.4, h + 3]]) for (const e of [-1, 1]) m.box('sandstone', -0.14, 1.34, y, y + 0.22, Math.min(e * a, e * b) - 0.05, Math.max(e * a, e * b) + 0.05); m.box('sandstone', -0.14, 1.34, h + 4.4, h + 4.64, -2.3, 2.3);
    for (const z of [-Z, Z]) { const r = arched(new THREE.Shape(), z - AW / 2 - 0.55, z + AW / 2 + 0.55, -0.1, AH + 0.95); r.holes.push(arched(new THREE.Path(), z - AW / 2, z + AW / 2, -0.05, AH + 0.36)); m.flat('sandstone', new THREE.ExtrudeGeometry(r, { depth: 0.5, bevelEnabled: false, curveSegments: 14 }), facing(-0.28, 0.5)); }
    m.box('sandstone', -0.16, 0, 5.2, 5.5, -w, w).box('sandstone', -0.16, 0, 9.5, 9.75, -w, w); this.battlements('brick', 0.3, -w, 0.3, -6.4, h + 0.2); this.battlements('brick', 0.3, 6.4, 0.3, w, h + 0.2); for (const z of [-7.9, -4.6, 4.6, 7.9]) this.window(0, 10, z, 0, 0.8, 1.6, 'green'); for (const z of [-1.1, 1.1]) this.window(0, 11.2, z, 0, 0.9, 2.4, 'violet'); this.window(0, 1.1, 0, 0, 1.1, 2.5, 'amber');
    for (const e of [-1, 1]) this.tower('brick', 0.6, e * (w + 0.4), 1.9, 14.5, 7.4, { hue: 'green', flag: e < 0 ? 0xff2d81 : 0x39d98a });
  }

  /** On the left white, on the right ochre with battlements and square corners. */
  wings() {
    const m = this.mason, H = W / 2; this.house('limestone', 1.6, 9.5, -H + 0.5, -9.5, 13, 19.5); for (const y of [2, 6, 9.8]) for (const z of [-14.2, -12.9]) this.window(1.6, y, z, 0, 0.8, 1.9, y > 9 ? 'green' : 'violet'); for (const y of [2, 6, 9.8]) for (const x of [3.6, 5.6, 7.6]) this.window(x, y, -H + 0.5, PI / 2, 0.8, 1.9, 'violet');
    this.tower('limestone', 1.8, -H + 0.6, 2.1, 19, 9.5, { flag: 0xb23bff });
    const h = 13; m.box('ochre', 1.4, 12.5, 0, h, 9.5, H - 0.3).box('slate', 1.6, 12.3, h, h + 0.12, 9.7, H - 0.5); for (const [a, b, c, d] of [[1.6, 9.7, 1.6, H - 0.5], [1.6, H - 0.5, 12.3, H - 0.5], [12.3, H - 0.5, 12.3, 9.7]]) this.battlements('ochre', a, b, c, d, h + 0.25); for (const y of [2, 5.8, 9.4]) { for (const z of [12.6, 14]) this.window(1.4, y, z, 0, 0.85, 1.8, y > 9 ? 'amber' : 'green', false); for (const x of [3.9, 6.4, 8.9]) this.window(x, y, H - 0.3, -PI / 2, 0.85, 1.8, 'amber', false); }
    for (const [x, z] of [[1.9, H - 0.6], [12, H - 0.6]]) { m.box('ochre', x - 1.5, x + 1.5, 0, 17, z - 1.5, z + 1.5).box('rock', x - 1.62, x + 1.62, 0, 1.3, z - 1.62, z + 1.62).box('sandstone', x - 1.7, x + 1.7, 16.6, 17, z - 1.7, z + 1.7).box('slate', x - 1.5, x + 1.5, 17, 17.1, z - 1.5, z + 1.5); for (const [a, b, c, d] of [[-1, -1, -1, 1], [-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1]]) this.battlements('ochre', x + a * 1.45, z + b * 1.45, x + c * 1.45, z + d * 1.45, 17.1, 0.4); this.window(x - 1.5, 13.6, z, 0, 0.8, 1.7, 'green', false); this.window(x, 13.6, z + 1.5, -PI / 2, 0.8, 1.7, 'green', false); this.finial(x, 17.5, z, x < 2 ? 0xffc400 : 0xff2d55); }
  }

  /** What rises behind: the great white hall and the towers that can be seen from the town. */
  keep() {
    const m = this.mason; this.house('limestone', 7.5, D, -11.5, 6, 20, 28.5); for (const y of [13.6, 16.8]) for (let i = 0; i < 6; i++) this.window(7.5, y, -9.9 + i * 2.75, 0, 0.9, 2.1, i % 2 ? 'violet' : 'amber'); for (const y of [2.4, 6.4, 10.4, 14.4]) for (let i = 0; i < 6; i++) this.window(D, y, -9.9 + i * 2.75, PI, 0.9, 2.1, (i + Math.round(y)) % 2 ? 'violet' : 'amber'); for (const y of [20.6, 23.4]) for (const z of [-11.76, 6.26]) this.window((7.5 + D) / 2, y, z, z < 0 ? PI / 2 : -PI / 2, 0.9, 1.8, 'green'); m.box('limestone', 12.4, D, 0, 11, 6, W / 2 - 0.3).box('slate', 12.3, D + 0.2, 11, 11.2, 6, W / 2 - 0.1); this.battlements('limestone', D - 0.2, 6, D - 0.2, W / 2 - 0.5, 11.3);
    for (let i = 0; i < 4; i++) { const z = -9 + i * 4, y = 21.4; m.box('limestone', 8, 10, y, y + 1.9, z - 0.7, z + 0.7); m.quad('slate', V(7.7, y + 1.7, z - 0.95), V(11.5, y + 1.7, z - 0.95), V(11.5, y + 3.3, z), V(7.7, y + 3.3, z)).quad('slate', V(11.5, y + 1.7, z + 0.95), V(7.7, y + 1.7, z + 0.95), V(7.7, y + 3.3, z), V(11.5, y + 3.3, z)); this.window(7.98, y + 0.2, z, 0, 0.6, 1.3, 'amber'); }
    // the great tower, and a slimmer one on top of it
    this.tower('limestone', 12.6, 8.4, 3, 27, 0.01, { hue: 'violet', lights: [0.42, 0.6, 0.78, 0.93] }); m.turned('slate', 3.9, 2, 1.6, 12.6, 29.1, 8.4, 30); this.tower('limestone', 12.6, 8.4, 1.75, 34, 8.6, { y: 30, hue: 'green', lights: [0.35], flag: 0xff7a00 }); this.tower('limestone', 15.6, 8.9, 1, 33, 6, { y: 20, ring: false, lights: [0.5, 0.85], flag: null });
    this.tower('limestone', 8, -11.6, 1.7, 25.5, 8.6, { hue: 'green', flag: 0x18a0ff }); this.tower('limestone', D - 0.6, -11.3, 2, 21, 7.6, { flag: 0xffc400 }); this.tower('limestone', D - 0.6, 15, 1.9, 15, 7, { hue: 'amber', flag: 0x27d17c }); m.box('rock', 1, D + 0.25, 0, 1.1, -W / 2 + 0.3, W / 2 - 0.1);
  }

  /** The dark that the line goes through, and the doors that you come out by. */
  inside() {
    const k = new Kit(1), c = 0x050308, g = this.group; for (const z of [-Z, Z]) { for (const e of [-1, 1]) k.box(14, 5, 0.1, 7.6, 2.5, z + e * (AW / 2 + 0.1), c); k.box(14, 0.1, AW + 0.3, 7.6, 4.45, z, c).box(14, 0.05, AW + 0.3, 7.6, 0.04, z, c); } k.box(0.1, 5, Z * 2 + AW + 0.4, 18.3, 2.5, 0, c).box(5, 0.1, Z * 2 + AW + 0.4, 16, 4.45, 0, c).box(5, 0.05, Z * 2 + AW + 0.4, 16, 0.05, 0, c); const dark = new THREE.Mesh(k.geometry, new THREE.MeshBasicMaterial({ color: 0x050308, side: THREE.DoubleSide })); dark.name = 'tunnel'; g.add(dark);
    const top = AH + 0.3, r = AW / 2; this.leaves = [-1, 1].map((e) => { const h = new THREE.Group(), map = picture(canvas(128, 256, (q) => { q.scale(128 / r, 256 / top); for (let i = 0; i < 5; i++) { q.fillStyle = ['#5b2a17', '#6a3219', '#52240f'][i % 3]; q.fillRect((i * r) / 5, 0, r / 5 - 0.02, top); } q.fillStyle = '#1d1712'; for (const y of [0.9, 2.1, 3.3]) q.fillRect(0, y, r, 0.16); q.fillStyle = '#e9fff2'; const x = e > 0 ? 0 : r; q.beginPath(); q.arc(x, 1.75, 0.6, 0, 7); q.fill(); q.fillRect(x - 0.34, 2.1, 0.68, 0.55); q.fillStyle = '#180a22'; q.beginPath(); q.ellipse(x - e * -0.24, 1.72, 0.15, 0.2, 0, 0, 7); q.fill(); })), leaf = new THREE.Mesh(new THREE.ShapeGeometry(((s) => { s.moveTo(0, 0); s.lineTo(r, 0); s.lineTo(r, top - r); s.absarc(0, top - r, r, 0, PI / 2, false); s.lineTo(0, 0); return s; })(new THREE.Shape()), 12), new THREE.MeshBasicMaterial({ map, color: 0x9a9a9a, side: THREE.DoubleSide })); { const p = leaf.geometry.attributes.position, uv = leaf.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, e > 0 ? p.getX(i) / r : 1 - p.getX(i) / r, p.getY(i) / top); } leaf.scale.x = e; leaf.rotation.y = -PI / 2; leaf.position.z = -e * r; h.position.set(0.55, 0.05, -Z + e * r); h.add(leaf); h.name = `door-${e < 0 ? 'left' : 'right'}`; g.add(h); return { h, e }; });
  }

  // --- in front of it

  platform() {
    const { fair } = this, g = this.group, k = new Kit(), z0 = -Z, rails = new Kit(0.7), long = LOOP.long; // steps up at the near end, a fence round the line, and a garden in the loop
    k.box(14.6, 0.62, 4.6, -9.2, 0.31, z0 - 3.7, 0x8c8273).box(14.6, 0.06, 0.4, -9.2, 0.65, z0 - 1.6, 0xffd400).box(1, 0.3, 4, -17, 0.15, z0 - 3.7, 0x8c8273); for (const x of [-4.6, -9.2, -13.8]) for (const z of [z0 - 5.7]) k.bar(V(x, 0.6, z), V(x, 3.9, z), 0.11, 0x6e4a2a, 10).bar(V(x, 3, z), V(x, 3.9, z + 1.1), 0.06, 0x6e4a2a, 6);
    for (let i = 0; i < 12; i++) k.add(new THREE.BoxGeometry(1.02, 0.09, 3), i % 2 ? 0xf3ead6 : 0x8d1f3a, new THREE.Matrix4().makeRotationX(0.2).setPosition(-14.85 + i * 1.03, 4.25, z0 - 4.6)); k.box(12.5, 0.3, 0.1, -9.2, 3.92, z0 - 3.1, 0xd7a43a);
    const at = (u, e, y) => { const q = rail(u), c = Math.cos(q.turn), s = Math.sin(q.turn); return V(q.x + s * e, y, q.z + c * e); }, n = 96; for (const e of [-0.45, 0.45]) for (let i = 0; i < n; i++) rails.bar(at((i / n) * long, e, LOOP.rail), at(((i + 1) / n) * long, e, LOOP.rail), 0.045, 0xd4d8e0, 6); for (let i = 0; i < long / 0.85; i++) { const q = rail(i * 0.85); rails.box(0.22, 0.1, 1.35, q.x, 0.33, q.z, 0x6b4a30, q.turn); }
    const bed = new THREE.Shape(); bed.absarc(-LOOP.out, 0, Z + 1.3, PI / 2, PI * 1.5, false); bed.lineTo(0, -Z - 1.3); bed.lineTo(0, Z + 1.3); const hole = new THREE.Path(); hole.absarc(-LOOP.out, 0, Z - 1.3, PI / 2, PI * 1.5, false); hole.lineTo(-0.2, -Z + 1.3); hole.lineTo(-0.2, Z - 1.3); bed.holes.push(hole); k.add(new THREE.ShapeGeometry(bed, 24).rotateX(PI / 2), 0x8a7a66, new THREE.Matrix4().setPosition(0, 0.07, 0));
    for (let u = LOOP.straight - 1; u < LOOP.straight * 2 + LOOP.bend - LOOP.back; u += 1.5) { const p = at(u, 1.75, 0), q = at(u + 1.5, 1.75, 0); k.bar(p, V(p.x, 1.05, p.z), 0.05, 0xf3ead6, 6).ball(0.09, p.x, 1.1, p.z, 0xd7a43a, 1, 1, 1, 8); for (const y of [0.45, 0.9]) k.bar(V(p.x, y, p.z), V(q.x, y, q.z), 0.03, 0xf3ead6, 5); }
    k.add(new THREE.CylinderGeometry(1, 1.06, 0.22, 36), 0x4a3220, new THREE.Matrix4().makeScale(5.6, 1, 2.9).setPosition(-8.9, 0.1, 0)); for (let i = 0; i < (this.low ? 260 : 900); i++) { const a = noise(i, 61) * TAU, r = Math.sqrt(noise(i, 62)), x = -8.9 + Math.cos(a) * r * 5.4, z = Math.sin(a) * r * 2.75, ring = Math.floor(r * 5); k.ball(0.07 + 0.045 * noise(i, 63), x, 0.27 + 0.12 * noise(i, 64), z, i % 3 ? [0xffd23f, 0xff5f8f, 0xffffff, 0xb26bff, 0xff7a2f][ring] : 0x3f9a4a, 1, 0.8, 1, 5); } for (let i = 0; i < 4; i++) { const x = -3 - i * 3.9; for (const z of [-2.9, 2.9]) k.ball(0.5, x, 0.55, z, 0x2f6e35, 1, 1.3, 1, 10).add(...((c) => [c[0], 0x2f6e35, c[1]])(cone(0.42, 1.5, x, 1.7, z, 0, 0, 18))); }
    for (const z of [-8.9, -7.9]) k.bar(V(-4.5, 0.62, z - 1.6), V(-4.5, 1.55, z - 1.6), 0.04, 0xd7a43a); const o = fair.mesh(k, g); o.name = 'platform'; const t = fair.mesh(rails, g); t.name = 'rails'; const gold = fair.mesh(this.gold, g); gold.name = 'finials';
    const line = (a, b, c) => Array.from({ length: c }, (_, i) => a.clone().lerp(b, i / c)), s = (...a) => fair.string(g, ...a); s(line(V(-15.3, 3.72, z0 - 3.05), V(-3.1, 3.72, z0 - 3.05), 36), [0xffc46a], 5); for (const y of [5.35, 9.62]) s(line(V(-0.3, y, -10), V(-0.3, y, 10), 50), HUES, 8); for (const z of [-Z, Z]) { const r = AW / 2 + 0.28, c = AH + 0.3 - AW / 2; s([...line(V(-0.42, 0.3, z - r), V(-0.42, c, z - r), 8), ...Array.from({ length: 16 }, (_, i) => V(-0.42, c + Math.sin((i / 15) * PI) * r, z - Math.cos((i / 15) * PI) * r)), ...line(V(-0.42, c, z + r), V(-0.42, 0.3, z + r), 8)], z < 0 ? [0x39ff9a, 0xffffff] : [0xff3d81, 0xffffff], 4); }
    for (const [x, y, z, r] of [[0.6, 16.45, -10.4, 2.7], [0.6, 16.45, 10.4, 2.7], [1.8, 20.95, -15.4, 2.95], [12.6, 28.95, 8.4, 3.75], [8, 27.45, -11.6, 2.45]]) s(Array.from({ length: 26 }, (_, i) => V(x + Math.cos((i / 26) * TAU) * r, y, z + Math.sin((i / 26) * TAU) * r)), [0xffc46a, 0xb26bff], 3);
  }

  /** GHOST TRAIN, in letters as tall as a man, on a ribbon across the gatehouse. */
  letters() {
    const m = this.fair.sign(17.4, 3.5, (c, w, h) => { const bend = (x) => 0.55 * (1 - ((2 * x) / w - 1) ** 2); c.beginPath(); c.moveTo(0.1, 1.15); for (let i = 0; i <= 40; i++) { const x = 0.1 + ((w - 0.2) * i) / 40; c.lineTo(x, 1 - bend(x)); } for (let i = 40; i >= 0; i--) { const x = 0.1 + ((w - 0.2) * i) / 40; c.lineTo(x, h - 0.25 - bend(x)); } c.closePath(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a1b9a'); g.addColorStop(1, '#2a0b52'); c.fillStyle = g; c.fill(); c.lineWidth = 0.14; c.strokeStyle = '#f3c14b'; c.stroke();
      const word = 'GHOST TRAIN', each = (w - 2.4) / word.length; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = '900 2.25px "Arial Black", Impact, sans-serif'; [...word].forEach((l, i) => { const x = 1.2 + each * (i + 0.5), y = h / 2 + 0.33 - bend(x) + 0.1 * Math.sin(i * 2.3); c.save(); c.translate(x, y); c.rotate(0.05 * Math.sin(i * 3.7)); const t = c.createLinearGradient(0, -1.1, 0, 1.1); t.addColorStop(0, '#fff6c8'); t.addColorStop(0.5, '#ffd23f'); t.addColorStop(1, '#ff5f2e'); c.lineWidth = 0.42; c.strokeStyle = '#14061f'; c.strokeText(l, 0, 0, each * 1.14); c.fillStyle = t; c.fillText(l, 0, 0, each * 1.14); c.restore(); }); }, 72); m.position.set(-0.62, 7.45, 0); m.rotation.set(0, -PI / 2, 0); m.name = 'lettering'; m.material.color.setScalar(0.95); m.castShadow = true; this.group.add(m);
  }

  /** The ghosts, one of them very big, and the bats. */
  haunt() {
    const sheet = (n = 28) => { const p = [[0.02, 1], [0.2, 0.985], [0.36, 0.92], [0.46, 0.78], [0.5, 0.6], [0.53, 0.35], [0.6, 0.1], [0.66, -0.15]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(18), n), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), k = Math.max(0, 0.65 - y), f = 1 + 0.16 * k * Math.sin(a * 9 + 0.6); q.setXYZ(i, x * f, y - 0.09 * k * (1 + Math.sin(a * 5)), z * f); } g.computeVertexNormals(); const c = new Kit(0.58); c.add(g, 0xe6fff2); for (const e of [-1, 1]) { c.ball(0.085, -0.455, 0.72, e * 0.17, 0x140a1e, 0.45, 1.35, 1, 12).ball(0.022, -0.49, 0.765, e * 0.15, 0xffffff); c.ball(0.16, -0.28, 0.42, e * 0.52, 0xe6fff2, 1.5, 0.62, 0.72, 12); } c.ball(0.1, -0.5, 0.5, 0, 0x4a1030, 0.4, 1.15, 0.95, 12).ball(0.055, -0.525, 0.455, 0, 0xff6f91, 0.4, 0.6, 1, 10); return c; };
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 20, specular: 0x1a2a24, emissive: 0x0c1c16, side: THREE.DoubleSide }), G = sheet().geometry, mk = (name, x, y, z, s, turn, rise, pace) => { const o = new THREE.Mesh(G, mat); o.name = name; o.castShadow = true; o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.y = turn; this.group.add(o); return { o, y, z, turn, rise, pace }; };
    this.ghosts = [mk('ghost-great', 3.6, 11.6, -0.2, 10.5, 0, 0.5, 0.45), mk('ghost-1', 0.4, 12.6, -8.3, 2, 0.3, 0.7, 1.1), mk('ghost-2', 0.4, 12.7, 8.2, 2, -0.3, 0.7, 0.9), mk('ghost-3', 1.3, 6.6, -13.5, 1.5, 0.2, 0.35, 1.3), mk('ghost-4', 1.1, 6.3, 13.3, 1.6, -0.2, 0.35, 1.2), mk('ghost-5', 11.4, 30.6, 5.2, 2.4, 0.5, 0.8, 0.8), mk('ghost-6', D + 0.3, 6, -2, 2, PI, 0.5, 1), mk('ghost-7', 6.8, 21.6, -3, 2.1, 0.1, 0.5, 1.15)]; this.ghosts[0].o.scale.x = 4.3;
    const wing = new THREE.BufferGeometry(), P = [], I = []; for (const e of [-1, 1]) { const o = P.length / 3; P.push(0, 0, 0.16, 0, 0, -0.14, e * 0.34, 0.02, 0.2, e * 0.42, 0, -0.06, e * 0.66, 0.01, 0.12, e * 0.74, -0.02, -0.12, e * 1, -0.04, 0.02); I.push(...[0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6].map((i) => i + o)); } wing.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wing.setIndex(I); wing.computeVertexNormals(); this.beat = { value: 0 };
    const skin = new THREE.MeshLambertMaterial({ color: 0x241a30, side: THREE.DoubleSide }); skin.onBeforeCompile = (s) => { s.uniforms.uBeat = this.beat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float f_ = sin(uBeat * 13. + instanceMatrix[3].y * 9.) * .75, a_ = abs(transformed.x); transformed.x *= cos(f_); transformed.y += a_ * sin(f_); }'); }; const N = (this.bats = new THREE.InstancedMesh(wing, skin, this.low ? 16 : 34)); N.name = 'bats'; N.frustumCulled = false; this.group.add(N);
    const cloth = new THREE.PlaneGeometry(1.9, 0.75, 10, 1).translate(0.98, 0, 0); { const p = cloth.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - 0.8 * (p.getX(i) / 1.93))); } this.banner = new THREE.InstancedMesh(cloth, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: 0x9a9a9a }), this.flags.length); this.banner.material.onBeforeCompile = (s) => { s.uniforms.uBeat = this.beat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += .16 * transformed.x * sin(transformed.x * 3.4 - uBeat * 7. + instanceMatrix[3].z);'); }; this.banner.name = 'flags'; this.banner.frustumCulled = false; const M = new THREE.Matrix4(), c = new THREE.Color(); this.flags.forEach((f, i) => { this.banner.setMatrixAt(i, M.makeRotationY(0.9 + 0.2 * noise(i, 5)).setPosition(f.x, f.y, f.z)); this.banner.setColorAt(i, c.set(f.hue)); }); this.group.add(this.banner);
  }

  cars() {
    const c = new Kit(), RED = 0xc4123c, GOLD = 0xffd23f; c.box(2.3, 0.16, 1.25, 1.1, 0.62, 0, 0x15151c).box(0.14, 0.85, 1.25, 2.2, 1.1, 0, RED).box(1.9, 0.5, 0.08, 1.2, 0.95, -0.6, RED).box(1.9, 0.5, 0.08, 1.2, 0.95, 0.6, RED).box(0.5, 0.12, 1.1, 1.75, 0.98, 0, 0x201018).ball(0.62, 0.05, 0.86, 0, RED, 0.9, 0.55, 1).ball(0.27, -0.42, 1.1, 0, 0xf6f2e2, 1, 0.95, 0.9).ball(0.15, -0.5, 0.92, 0, 0xf6f2e2, 1, 0.8, 1).bar(V(0.42, 1.42, -0.55), V(0.42, 1.42, 0.55), 0.03, GOLD, 8).bar(V(0.42, 1.42, -0.55), V(0.42, 0.95, -0.6), 0.03, GOLD, 8).bar(V(0.42, 1.42, 0.55), V(0.42, 0.95, 0.6), 0.03, GOLD, 8); for (const e of [-1, 1]) { c.ball(0.075, -0.64, 1.14, e * 0.1, 0x39ff9a).box(1.9, 0.05, 0.02, 1.2, 1.2, e * 0.65, GOLD).ball(0.3, 2.28, 1.55, e * 0.4, RED, 0.3, 1, 1, 10); } for (const x of [0.3, 1.9]) for (const z of [-0.45, 0.45]) c.add(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 14).rotateX(PI / 2), 0x909098, new THREE.Matrix4().setPosition(x, 0.58, z));
    this.trains = Array.from({ length: CARS.n }, (_, i) => { const m = this.fair.mesh(c, this.group); m.name = `car-${i + 1}`; m.rotation.order = 'YXZ'; return { i, m, who: null }; });
  }

  /** Two to a car, who get off on to the platform when it stands there, and make way for the next two. */
  ride(crowd) { for (const t of this.trains) t.who = [-1, 1].map((e) => { const p = crowd.add({ move: 'sit', top: HUES[(t.i * 2 + (e > 0)) % 6], x: 0, y: -50, z: 0, face: 0 }); return p && { p, e, at: p.matrix }; }).filter(Boolean); }

  update(t, dt, crowd) {
    const k = doors(t); for (const { h, e } of this.leaves) h.rotation.y = -e * 1.95 * k; this.beat.value = t * (this.calm ? 0.4 : 1); const M = new THREE.Matrix4(), S = new THREE.Matrix4(), v = V();
    for (const { i, m, who } of this.trains) {
      const { u, since } = carAt(i, t), q = rail(u); m.position.set(q.x, 0, q.z); m.rotation.set(0, q.turn, 0); if (!who) continue; m.updateWorldMatrix(true, false); const on = Math.atan2(MIDWAY.dx, MIDWAY.dz);
      for (const { p, e } of who) {
        if (!i && t < STATION.still + 2.4) { p.visible = false; continue; } p.visible = true; const off = since >= 0 && since < 2, back = since >= 2.5 && since < 4.6; if (since >= 2 && since < 2.5) { p.visible = false; continue; }
        if (off || back) { const a = off ? Math.min(1, since / 2) : 1 - (since - 2.5) / 2.1, far = off ? 3.2 : -2.2; v.set(1.7 + far * a, 0.62 + 0.16 * (1 - a), 0.35 * e - (1.1 + 1.6) * a + (e - 1) * 0.3 * a).applyMatrix4(m.matrixWorld); p.matrix = null; p.set({ move: 'walk', x: v.x, y: v.y, z: v.z, face: on + (off ? -PI / 2 - 0.7 : PI / 2 - 0.9) }); continue; }
        M.copy(m.matrixWorld).multiply(S.makeRotationY(-PI / 2).setPosition(1.72, 0.62, 0.3 * e)); p.set({ move: 'sit', matrix: null }); p.matrix = (p.matrix || new THREE.Matrix4()).copy(M); p.x = M.elements[12]; p.y = M.elements[13]; p.z = M.elements[14];
      }
    }
    for (const [i, g] of this.ghosts.entries()) { const s = Math.sin(t * g.pace + i * 1.9); g.o.position.y = g.y + g.rise * s; g.o.rotation.set(0.05 * Math.sin(t * g.pace * 1.7 + i), g.turn + 0.22 * Math.sin(t * g.pace * 0.8 + i), 0.07 * Math.sin(t * g.pace * 1.3 + i)); }
    for (let i = 0; i < this.bats.count; i++) { const w = noise(i, 71), a = t * (0.35 + 0.3 * w) * (i % 3 ? 1 : -1) * (this.calm ? 0.5 : 1) + w * 40, r = 5 + 9 * noise(i, 72), dir = i % 3 ? 1 : -1; M.makeRotationY(-a + (dir > 0 ? 0 : PI)).scale(v.setScalar(0.65 + 0.5 * w)).setPosition(9 + Math.cos(a) * r, 21 + 15 * noise(i, 73) + 1.3 * Math.sin(t * 1.3 + i), -1 + Math.sin(a) * r * 1.3); this.bats.setMatrixAt(i, M); } this.bats.instanceMatrix.needsUpdate = true;
  }
}
