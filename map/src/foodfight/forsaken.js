import * as THREE from 'three';
import { ball, bone, box, join, melt, orb, paint, rod, skin, turned } from './clay.js';
import { cel } from './toon.js';
import { THRONE } from './hall.js';
import { G, bones, bright, faced, glossy, hand, looks, plain, put, reach } from './people.js';

/**
 * The Forsaken, as a cartoon would have him: on the throne at the end of the hall, having the time of his life. He claps with
 * the music, and whenever somebody is hit he throws himself back and laughs. He takes no side, and food only makes him laugh more.
 */
const TAU = Math.PI * 2, HIDE = '#8f74c8', DEEP = '#54398a', EMBER = '#ff9a2a', ROBE = '#a3123c', GOLD = '#ffc531', HORN = '#2a1a3c', BIG = 1.4, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Where a shape's front is, at x and y. */
const front = (f, x, y) => { for (let z = 0.7; z > -0.3; z -= 0.006) if (f(x, y, z) < 0) return z; return 0; };
/** Cracks with fire in them, along the front of a shape. */
const cracks = (f, lines, w) => join(...lines.map((l) => rod(l.flatMap(([x, y], i) => { const n = l[i + 1]; return n ? [0, 0.5].map((t) => { const a = x + (n[0] - x) * t, b = y + (n[1] - y) * t; return [a, b, front(f, a, b) + 0.002]; }) : [[x, y, front(f, x, y) + 0.002]]; }), (t) => w * (0.35 + 0.65 * Math.sin(Math.PI * clamp(t, 0.08, 0.92))), EMBER, 26, 5)));

const eyes = () => looks(256, 256, (c, k) => {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#1a0a1c'; if (k === 'shut') { c.lineWidth = 24; c.beginPath(); c.moveTo(34, 158); c.quadraticCurveTo(128, 62, 222, 158); c.stroke(); return; } // laughing too hard to see
  c.beginPath(); c.moveTo(18, 88); c.quadraticCurveTo(140, 60, 240, 168); c.quadraticCurveTo(110, 226, 18, 88); c.closePath(); const g = c.createRadialGradient(120, 140, 8, 120, 140, 120); g.addColorStop(0, '#fff9c0'); g.addColorStop(0.5, '#ffd21e'); g.addColorStop(1, '#ff5a1e'); c.fillStyle = g; c.fill(); c.save(); c.clip(); c.fillStyle = '#2a0510'; c.beginPath(); c.ellipse(126, 138, 15, 62, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(98, 112, 14, 0, TAU); c.fill(); c.restore(); c.lineWidth = 16; c.stroke(); c.lineWidth = 26; c.beginPath(); c.moveTo(14, 84); c.quadraticCurveTo(140, 56, 244, 168); c.stroke();
});
/** open: a wide grin. shut: roaring with laughter. smug: half way there. */
const mouths = () => looks(512, 320, (c, k) => {
  const deep = { open: 74, shut: 268, hurt: 150, smug: 186 }[k], path = () => { c.beginPath(); c.moveTo(24, 26); c.quadraticCurveTo(256, 78, 488, 26); c.bezierCurveTo(470, 26 + deep * 0.9, 340, 30 + deep, 256, 30 + deep); c.bezierCurveTo(172, 30 + deep, 42, 26 + deep * 0.9, 24, 26); c.closePath(); };
  path(); c.fillStyle = '#4a0618'; c.fill(); c.save(); c.clip(); if (k !== 'open') { c.fillStyle = '#ff5a7a'; c.beginPath(); c.ellipse(256, 46 + deep, 130, deep * 0.36, 0, 0, TAU); c.fill(); } c.fillStyle = '#fffbe4'; c.strokeStyle = '#1a0a1c'; c.lineWidth = 5; const tooth = (x, y, h) => { c.beginPath(); c.moveTo(x - 29, y); c.lineTo(x + 29, y); c.lineTo(x, y + h); c.closePath(); c.fill(); c.stroke(); };
  for (let i = 0; i < 9; i++) tooth(24 + i * 58, 30, k === 'open' ? 62 : 84 - Math.abs(i - 4) * 5 + (i === 2 || i === 6 ? 26 : 0)); if (k !== 'open') for (let i = 0; i < 6; i++) tooth(110 + i * 58, 40 + deep - Math.abs(i - 2.5) * 8, -44); c.restore(); path(); c.lineJoin = 'round'; c.lineWidth = 13; c.strokeStyle = '#1a0a1c'; c.stroke();
});

function made() {
  const r = bones({ hip: 0, waist: 0.12, chest: 0.5, neck: 0.18, wide: 0.36, arm: [0.42, 0.38], leg: [0.56, 0.5], apart: 0.19 });
  const trunk = melt([ball(0, 0.36, 0, 0.32, 0.27, 0.2), ball(0, 0.06, 0, 0.22, 0.24, 0.17), ball(0.36, 0.48, 0, 0.14), ball(-0.36, 0.48, 0, 0.14), ball(0.14, 0.4, 0.13, 0.15, 0.1, 0.09), ball(-0.14, 0.4, 0.13, 0.15, 0.1, 0.09), bone([0, 0.5, 0], [0, 0.72, 0.02], 0.12, 0.095)], 0.09), tone = (x, y) => (Math.sin(x * 17 + 2) * Math.sin(y * 13) > 0.55 ? DEEP : HIDE);
  put(r.spine, skin(trunk, 0.032, tone)); put(r.spine, cracks(trunk, [[[0, 0.46], [0.03, 0.38], [-0.03, 0.3], [0.02, 0.2], [-0.02, 0.1], [0.03, 0.0]], [[0.03, 0.38], [0.12, 0.42], [0.17, 0.36], [0.26, 0.4]], [[-0.03, 0.3], [-0.11, 0.33], [-0.18, 0.28], [-0.25, 0.36]], [[0.02, 0.2], [0.09, 0.16], [0.14, 0.2]], [[-0.02, 0.1], [-0.09, 0.13], [-0.14, 0.07]]], 0.013), cel({ glow: 1.5 }));
  // a mantle on his shoulders, held by a row of small gold hands
  put(r.spine, skin(melt([ball(0.27, 0.57, -0.05, 0.24, 0.085, 0.2), ball(-0.27, 0.57, -0.05, 0.24, 0.085, 0.2), ball(0, 0.62, -0.12, 0.26, 0.12, 0.14)], 0.08), 0.032, ROBE), glossy); put(r.spine, join(...[-1, 1].flatMap((s) => [0.14, 0.23, 0.32, 0.41].map((x, i) => rod([[s * x, 0.56 - i * 0.008, 0.14 - i * 0.024], [s * (x + 0.012), 0.49 - i * 0.012, 0.19 - i * 0.026], [s * (x + 0.005), 0.41 - i * 0.012, 0.185 - i * 0.03]], (t) => 0.026 * (1 - t * 0.7), GOLD, 8, 6)))), bright);
  // the robe over his lap, and the feet that come out of it
  put(r.body, join(skin(melt([ball(0, 0.0, 0.02, 0.29, 0.17, 0.22), bone([0.15, 0, 0.05], [0.2, 0.02, 0.54], 0.17, 0.15), bone([-0.15, 0, 0.05], [-0.2, 0.02, 0.54], 0.17, 0.15), bone([0, -0.02, 0.1], [0, -0.03, 0.5], 0.13, 0.12), bone([0.21, 0, 0.56], [0.25, -0.42, 0.58], 0.15, 0.2), bone([-0.21, 0, 0.56], [-0.25, -0.42, 0.58], 0.15, 0.2), bone([0, -0.05, 0.54], [0, -0.42, 0.6], 0.13, 0.17)], 0.09), 0.036, (x, y) => (y < -0.5 ? GOLD : ROBE)), turned([[0.235, 0.1], [0.25, 0.14], [0.235, 0.18]], GOLD, 24)), glossy);
  put(r.body, join(...[-1, 1].map((s) => skin(melt([bone([s * 0.26, -0.55, 0.6], [s * 0.28, -0.58, 0.84], 0.08, 0.07), ...[-1, 0, 1].map((i) => bone([s * 0.28 + i * 0.05, -0.59, 0.84], [s * 0.28 + i * 0.075, -0.61, 0.96], 0.034, 0.01))], 0.04), 0.022, HIDE))));
  // a long face, a chin like a trowel, and a crown of thorns that grew there
  const f = melt([ball(0, 0.24, 0, 0.175, 0.2, 0.185), ball(0, 0.1, 0.04, 0.145, 0.15, 0.13), ball(0.1, 0.16, 0.08, 0.075, 0.05, 0.06), ball(-0.1, 0.16, 0.08, 0.075, 0.05, 0.06), bone([0, 0.0, 0.08], [0, -0.17, 0.15], 0.085, 0.022)], 0.07); put(r.head, skin(f, 0.02, (x, y) => (y > 0.17 && y < 0.29 && Math.abs(x) > 0.02 && Math.abs(x) < 0.14 ? DEEP : HIDE)));
  put(r.head, join(rod([[0, 0.25, 0.17], [0, 0.18, 0.25], [0, 0.12, 0.235]], (t) => 0.018 + 0.02 * t, HIDE, 10), ...[-1, 1].map((s) => rod([[s * 0.17, 0.18, 0], [s * 0.26, 0.27, -0.04], [s * 0.33, 0.36, -0.08]], (t) => 0.045 * (1 - t) + 0.004, HIDE, 10)))); put(r.head, cracks(f, [[[0.02, 0.42], [0.05, 0.36], [0.02, 0.32], [0.07, 0.28]], [[-0.1, 0.38], [-0.07, 0.33], [-0.1, 0.29]], [[0.11, 0.13], [0.09, 0.08], [0.1, 0.03]]], 0.009), cel({ glow: 1.5 }));
  const thorn = (a, b, w) => rod([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.01, (a[2] + b[2]) / 2], b], (t) => w * (1 - t) + 0.003, GOLD, 6, 6); put(r.head, join(rod(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [Math.cos(a) * 0.178, 0.335 + 0.012 * Math.sin(a * 5), Math.sin(a) * 0.185]; }), 0.024, GOLD, 40), ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * TAU + 0.3, h = 0.17 + 0.09 * Math.abs(Math.sin(i * 2.3)); return thorn([Math.cos(a) * 0.178, 0.34, Math.sin(a) * 0.185], [Math.cos(a) * 0.25, 0.34 + h, Math.sin(a) * 0.26], 0.03); })), bright);
  // the two great thorned horns that nearly meet over him
  put(r.head, join(...[-1, 1].flatMap((s) => { const p = [[0.12, 0.12, -0.12], [0.36, 0.1, -0.16], [0.56, 0.34, -0.16], [0.56, 0.68, -0.14], [0.36, 0.95, -0.1], [0.16, 1.02, -0.06]].map(([x, y, z]) => [s * x, y, z]), curve = new THREE.CatmullRomCurve3(p.map((q) => V(...q))); return [rod(p, (t) => 0.062 * (1 - t) ** 0.7 + 0.006, (x, y) => (y > 0.86 ? EMBER : HORN), 34, 8), ...[0.3, 0.42, 0.54, 0.66, 0.78].map((t, i) => { const q = curve.getPoint(t), d = V(q.x, q.y - 0.5, 0).normalize().multiplyScalar(i % 2 ? -0.11 : 0.15); return rod([q.toArray(), [q.x + d.x * 0.5, q.y + d.y * 0.5, q.z + 0.02], [q.x + d.x, q.y + d.y + 0.03, q.z + 0.03]], (k) => 0.028 * (1 - k) + 0.003, HORN, 6, 6); })]; })), glossy);
  const E = eyes(); r.eyes = [faced(r.head, f, E, 0.082, 0.225, 0.13, 0.13, { flip: true }), faced(r.head, f, E, -0.082, 0.225, 0.13, 0.13)]; r.mouth = faced(r.head, f, mouths(), 0, 0.025, 0.25, 0.156);
  put(r.head, join(...[-1, 1].map((s) => rod([[s * 0.02, 0.265, 0.19], [s * 0.09, 0.32, 0.17], [s * 0.18, 0.345, 0.09]], (t) => 0.02 * (1 - t * 0.6), HORN, 8))));
  for (const [i, s] of [[0, -1], [1, 1]]) { const A = r.arms[i]; put(A.a, skin(melt([bone([0, 0.0, 0], [0, -0.42, 0], 0.115, 0.078), ball(0, -0.17, 0.035, 0.095, 0.13, 0.09)], 0.05), 0.028, HIDE)); put(A.b, skin(melt([bone([0, 0, 0], [0, -0.36, 0], 0.08, 0.055), ball(0, -0.1, 0, 0.088, 0.12, 0.085)], 0.05), 0.026, HIDE)); put(A.b, turned([[0.062, -0.36], [0.088, -0.33], [0.084, -0.22], [0.09, -0.2]], GOLD, 18), bright); put(A.h, hand(HIDE, s, 1.75)); put(A.h, join(...[-1.5, -0.5, 0.5, 1.5].map((q) => rod([[q * 0.042, -0.23, 0.02], [q * 0.044, -0.29, 0.03]], (t) => 0.018 * (1 - t) + 0.002, HORN, 3, 5)))); }
  return r;
}

export class Forsaken {
  constructor() {
    this.group = G(null, THRONE.x, 0.36, THRONE.z); this.group.scale.setScalar(BIG); this.r = made(); this.r.head.scale.setScalar(1.45); this.r.root.position.set(0, 0.6, -0.02); this.group.add(this.r.root); this.group.traverse((o) => { o.frustumCulled = false; });
    this.fun = 0; this.laugh = 0; this.cross = this.talk = this.angry = this.lift = 0; this.up = false; this.wait = 2.5; this.stroke = 9; this.idle = 0; this.was = 0; this.pose = this.r.arms.map(({ s }) => V(s * 0.3, 0.3, 0.45));
  }
  /** Something funny has happened. `long`: seconds. */
  /** He speaks, and is not amused. `up`: it is to the DJ, over his head. */
  speak(long, up = false) { this.talk = long; this.up = up; this.laugh = 0; this.cross = 1; }
  /** He is himself again. */
  calm() { this.cross = this.talk = 0; this.up = false; }
  amuse(long) { this.calm(); this.laugh = Math.max(this.laugh, long); }
  /** `T`: the clock. `beat`: 0 to 1, from the music. `cheer`: how loud the hall is. Returns true at the moment his hands meet. */
  update(dt, T, beat, cheer = 0.3) {
    const { r } = this, was = this.laugh; this.laugh = Math.max(0, this.laugh - dt); this.fun += ((this.laugh > 0 ? 1 : 0) - this.fun) * Math.min(1, dt * 7); if (was > 0 && !this.laugh) this.idle = 0.5; const F = this.fun, ha = Math.sin(T * 21);
    // a clap for each beat, or his own time when he can't hear one
    this.stroke += dt; this.idle -= dt; let met = false; if (this.stroke > 0.3 && ((beat > 0.55 && this.was <= 0.55) || this.idle < 0)) { this.stroke = 0; this.idle = 0.62; } this.was = beat; const before = this.shut ?? 0, t = this.stroke; this.shut = t < 0.07 ? t / 0.07 : t < 0.12 ? 1 : Math.max(0, 1 - (t - 0.12) / 0.2); if (this.shut === 1 && before < 1 && F < 0.5 && !this.cross) met = true; this.talk = Math.max(0, this.talk - dt); this.angry += ((this.cross ? 1 : 0) - this.angry) * Math.min(1, dt * 9); this.lift += ((this.up ? 1 : 0) - this.lift) * Math.min(1, dt * 7); const X = this.angry, U = this.lift, yell = this.talk > 0 ? 0.5 + 0.5 * Math.sin(T * 19) * Math.sin(T * 7.3 + 1) : 0; const gap = 0.045 + 0.2 * (1 - this.shut);
    r.body.position.y = 0.012 * F * ha; r.body.rotation.z = 0.05 * Math.sin(T * 1.7) * (1 - F); r.spine.rotation.set((0.16 + 0.05 * this.shut) * (1 - F) + F * (-0.2 + 0.05 * ha), 0.1 * Math.sin(T * 0.8) * (1 - F), 0.06 * F * Math.sin(T * 5)); r.head.rotation.set(-0.12 * (1 - F) + 0.07 * this.shut * (1 - F) - F * (0.18 + 0.07 * Math.sin(T * 21 + 1)), 0.32 * Math.sin(T * 0.55) * (1 - F), 0.13 * Math.sin(T * 2.6) * (1 - F) + 0.1 * F * Math.sin(T * 4.3)); if (X > 0.01) { r.spine.rotation.x += X * (0.2 - 0.26 * U + 0.05 * yell); r.head.rotation.x += X * (0.1 - 0.5 * U - 0.1 * yell); r.head.rotation.y *= 1 - X; r.head.rotation.z *= 1 - X; }
    for (const [i, A] of r.arms.entries()) { const { s } = A, slap = Math.max(0, Math.sin(T * 13)), to = V(s * gap, 0.36 + 0.03 * this.shut, 0.52).lerp(s < 0 ? V(-0.12, 0.1 + 0.012 * ha, 0.3) : V(0.6, 0.02 + 0.26 * slap, 0.32), F).lerp(s < 0 ? V(-0.56, 0.06 + 0.1 * yell, 0.34) : V(0.5, 0.42 + 0.06 * yell, 0.5).lerp(V(0.62, 1.1, 0.3), U), X); this.pose[i].lerp(to, Math.min(1, dt * 40)); reach(A, [0.42, 0.38], this.pose[i], V(0, 0.8, 0.6).lerp(s < 0 ? V(1, -0.1, 0) : V(0.1, 0.1 + slap * 0.5, 1), F).lerp(s < 0 ? V(0, 0.2, 1) : V(0, 0.6, 1).lerp(V(-0.1, 1, -0.25), U), X), V(-s, 0, 0.001).lerp(s < 0 ? V(0, 0, -1) : V(0, -1, 0), F).lerp(V(0, s < 0 ? -1 : 0, s < 0 ? 0.01 : 1), X)); }
    const say = this.laugh > 0; for (const e of r.eyes) e.userData.look(say ? 1 : 0); r.mouth.userData.look(X > 0.5 ? (this.talk > 0 ? (yell > 0.42 ? 2 : 3) : 0) : say ? (ha > -0.3 ? 1 : 3) : cheer > 0.7 || this.shut > 0.6 ? 3 : 0); return met;
  }
}
