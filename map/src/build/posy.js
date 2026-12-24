import * as THREE from 'three';
import { rng } from '../world/rng.js';

/**
 * The posies on the lobby tables: five kinds of flower, each worked out petal by petal, from
 * dead (life 0) to in full bloom (life 1). Nothing is stored: the shapes are drawn again for
 * each step between, so stems straighten, petals fill and open, and brown turns to colour.
 * Origin: the middle of the vase's mouth. Metres.
 */
const mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const add = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const DUST = [0.115, 0.068, 0.034], STRAW = [0.2, 0.135, 0.06], GREEN = [0.07, 0.2, 0.045], PALE = [0.16, 0.3, 0.08];

/** Sheets of points, drawn over again in the same order each time. */
class Sheets {
  constructor() { this.pos = []; this.col = []; this.uv = []; this.idx = []; this.n = 0; this.first = true; }
  /** (n + 1) by (m + 1) points; f(u, v) gives [place, colour], u and v from 0 to 1. */
  sheet(n, m, f) {
    const base = this.n; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const [p, c] = f(i / n, j / m), o = this.n * 3; for (let k = 0; k < 3; k++) { this.pos[o + k] = p[k]; this.col[o + k] = c[k]; }
      if (this.first) { this.uv.push(i / n, j / m); if (i && j) { const q = base + j * (n + 1) + i; this.idx.push(q - n - 2, q - n - 1, q, q - n - 2, q, q - 1); } } this.n++;
    }
  }
  /** A tapering rod through points. */
  rod(pts, r, colour, sides = 7) {
    let S = null; this.sheet(sides, pts.length - 1, (u, v) => { const j = Math.round(v * (pts.length - 1)), a = u * Math.PI * 2; if (u === 0) { const p = pts[Math.max(0, j - 1)], q = pts[Math.min(pts.length - 1, j + 1)], d = q.map((w, k) => w - p[k]), l = Math.hypot(...d) || 1, D = d.map((w) => w / l); S = cross(D, Math.abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); const k = Math.hypot(...S); S = S.map((w) => w / k); this.T = cross(D, S); } const R = r(v); return [add(add(pts[j], S, Math.cos(a) * R), this.T, Math.sin(a) * R), colour(v)]; });
  }
  /**
   * One petal or leaf. It grows from O; A is the flower's axis and R the way out from it. `lean(v)` is how far it leans
   * from the axis, `wide(v)` its half width; `cup` lifts the edges, `wave` ruffles them, and `crease` crumples all of it.
   */
  blade(O, A, R, { r0 = 0, y0 = 0, len, lean, wide, cup = 0, wave = 0, waves = 3, crease = 0, seed = 0, tip = null, colour, n = 6, m = 8 }) {
    const B = cross(A, R), spine = [[r0, y0]]; for (let j = 0; j < m; j++) { const t = lean((j + 0.5) / m), [r, y] = spine[j]; spine.push([r + (Math.sin(t) * len) / m, y + (Math.cos(t) * len) / m]); }
    this.sheet(n, m, (u, v) => {
      const j = Math.round(v * m), s = u * 2 - 1, w = wide(v), t = lean(v), long = tip ? tip(s) * v ** 6 * len : 0;
      const off = cup * s * s * w + wave * v * v * Math.sin(s * waves * 3.1 + seed * 7) + crease * v * (Math.sin(v * 17 + seed * 5 + s * 4) * 0.6 + Math.sin(s * 9 + seed * 11 + v * 6) * 0.4);
      const r = spine[j][0] - Math.cos(t) * off + Math.sin(t) * long, y = spine[j][1] + Math.sin(t) * off + Math.cos(t) * long; return [add(add(add(O, R, r), A, y), B, s * w), colour(s, v)];
    });
  }
}

/** Where a stem goes and which way its flower looks. `turn` is which way it leans; `nod` how the head is set on it. */
function stem(g, { turn, lean, len, droop, nod, thick = 0.0032, k, seed, down = 0.07 }) {
  const h = [Math.cos(turn), 0, Math.sin(turn)], N = 12, pts = [], dead = 1 - k; let p = [h[0] * 0.018, -down, h[2] * 0.018], t = lean; pts.push(p);
  for (let i = 0; i < N; i++) { const v = (i + 0.5) / N; t = lean * (0.35 + 0.9 * v) + dead * droop * ease((v - 0.38) / 0.55) + 0.05 * Math.sin(v * 5 + seed); p = add(add(p, h, (Math.sin(t) * len) / N), [0, 1, 0], (Math.cos(t) * len) / N); pts.push(p); }
  g.rod(pts, (v) => mix(thick * 0.62, thick, k) * (1.15 - 0.3 * v), (v) => blend(blend(STRAW, DUST, v), blend(PALE, GREEN, v), k));
  const a = t + nod, A = add(h.map((q) => q * Math.sin(a)), [0, 1, 0], Math.cos(a)), S = cross(h, [0, 1, 0]); return { O: p, A, S, T: cross(A, S), pts, h };
}
const round = (f, a) => add(f.S.map((q) => q * Math.cos(a)), f.T, Math.sin(a));
/** Each petal wakes in its own time. */
const own = (k, wait) => ease(k * 1.45 - wait * 0.45);
const oval = (w, full = 0.55, base = 0.25) => (v) => w * (base + (1 - base) * Math.sin(Math.PI * Math.min(1, v / (full * 2)) ) ** 0.8) * (v > full ? Math.sqrt(Math.max(0, 1 - ((v - full) / (1 - full)) ** 2.4)) : 1);

const leaf = (g, f, at, turn, r, k, { len, wide, lean = [0.7, 1.5], hang = 2.7, tint = GREEN, fold = 0.25 }) => { const j = Math.round(at * 12), O = f.pts[j], R = [Math.cos(turn), 0, Math.sin(turn)], s = r() * 9; g.blade(O, [0, 1, 0], R, { len: len * mix(0.75, 1, k), lean: (v) => mix(lean[0] + (hang - lean[0]) * ease(v * 1.6), mix(lean[0], lean[1], v), k), wide: (v) => oval(wide, 0.38, 0.12)(v) * mix(0.45, 1, k), cup: fold * mix(2.4, 1, k), crease: 0.007 * (1 - k), seed: s, colour: (q, v) => blend(blend(DUST, STRAW, 0.4 + 0.4 * Math.sin(v * 9 + s)), blend(tint, tint.map((c) => c * 1.7), Math.exp(-Math.abs(q) * 14) * 0.7 + 0.2 * v), k), m: 9 }); };

const KINDS = {
  sunflower: { stems: 5, lean: 0.46, len: [0.27, 0.22], thick: 0.005, draw(g, r, k, spec) {
    const f = stem(g, { ...spec, droop: 2.35, nod: mix(0.75, 0.62, k) + (spec.first ? 0.3 : 0) }), { O, A } = f, R0 = 0.04, dome = mix(0.006, 0.014, k);
    for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, s = r(); g.blade(O, A, round(f, a), { r0: 0.012, y0: -0.008, len: 0.05, lean: (v) => mix(1.9 - v * 1.6, 1.75 - 0.5 * v, k), wide: oval(0.011, 0.35, 0.4), cup: 0.3, crease: 0.005 * (1 - k), seed: s, colour: (q, v) => blend(DUST, blend(GREEN, PALE, v), k), n: 4, m: 6 }); }
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 19; i++) { const a = ((i + ring * 0.5) / 19) * 6.283 + r.range(-0.05, 0.05), s = r(), q = own(k, s), L = r.range(0.058, 0.071) * mix(0.7, 1, q), up = ring ? 0.16 : 0; g.blade(O, A, round(f, a), { r0: R0 * 0.93, y0: ring * 0.003, len: L, lean: (v) => mix(0.55 + 2.4 * v * s + 0.5 * v, 1.42 - up + 0.28 * Math.sin(v * 3 + s * 5) * v, q), wide: (v) => oval(0.0125, 0.45, 0.45)(v) * mix(0.5, 1, q), cup: mix(1.1, 0.35, q), crease: 0.007 * (1 - q), seed: s, colour: (e, v) => blend(blend([0.26, 0.15, 0.035], DUST, v), blend([0.9, 0.3, 0.004], [1, 0.62 + 0.08 * s, 0.012], ease(v * 1.7)), q), m: 9 }); }
    g.sheet(119, 20, (u, v) => { const a = u * 6.283, w = v ** 0.8, sp = Math.cos(21 * a + 46 * Math.sqrt(w)) * Math.cos(34 * a - 46 * Math.sqrt(w)), bump = Math.max(0, sp) * mix(0.0012, 0.0024, k) * (0.4 + 0.6 * w), c = ease((w - 0.35) / 0.3); return [add(add(O, round(f, a), R0 * w), A, 0.004 + dome * (1 - w * w) - (1 - ease((w - 0.05) / 0.3)) * 0.004 + bump), blend(blend([0.035, 0.022, 0.014], [0.09, 0.055, 0.03], Math.max(0, sp)), blend(blend([0.05, 0.055, 0.012], [0.22, 0.2, 0.03], Math.max(0, sp)), blend([0.05, 0.018, 0.006], [0.42, 0.17, 0.02], Math.max(0, sp)), c), k)]; });
    for (const [at, t] of [[0.62, 1.1], [0.45, -1.5]]) leaf(g, f, at, spec.turn + t, r, k, { len: 0.1, wide: 0.036, lean: [0.8, 1.7] });
  } },
  carnation: { stems: 12, lean: 0.5, len: [0.2, 0.15], colours: [[[0.86, 0.09, 0.17], [1, 0.42, 0.5]], [[0.95, 0.9, 0.84], [1, 0.97, 0.93]], [[0.55, 0.01, 0.03], [0.72, 0.03, 0.05]], [[1, 0.36, 0.2], [1, 0.62, 0.42]], [[0.95, 0.72, 0.76], [0.75, 0.03, 0.14]], [[0.62, 0.14, 0.5], [0.86, 0.5, 0.8]], [[1, 0.78, 0.28], [1, 0.9, 0.6]]], draw(g, r, k, spec) {
    const f = stem(g, { ...spec, droop: 2.2, nod: 0.12, thick: 0.0026 }), { O, A } = f, [base, edge] = this.colours[spec.i % 7];
    g.sheet(12, 6, (u, v) => [add(add(O, round(f, u * 6.283), mix(0.0045, 0.0085, ease(v * 1.5)) * mix(0.8, 1, k)), A, v * 0.028), blend(DUST, blend(GREEN, [0.12, 0.27, 0.12], v), k)]);
    for (let i = 0; i < 40; i++) { const c = i / 39, a = i * 2.39996, s = r(), q = own(k, s * 0.7 + 0.3 * (1 - c)), open = mix(0.12, 1.5, c ** 0.8) + r.range(-0.12, 0.12); g.blade(O, A, round(f, a), { r0: 0.002 + 0.004 * c, y0: 0.022, len: mix(0.026, 0.034, c) * mix(0.72, 1, q), lean: (v) => mix(0.1 + open * 0.35 * v, open * ease(v * 1.5) + 0.35 * v * v, q), wide: (v) => mix(0.002, 0.0185, ease(v * 1.15)) * mix(0.45, 1, q), cup: mix(0.5, 0.12, q), wave: mix(0.0015, 0.0042, q), waves: 2.6 + s, crease: 0.004 * (1 - q), seed: s, tip: (e) => 0.09 * Math.abs(Math.sin(e * 13 + s * 6)) - 0.2 * e * e, colour: (e, v) => blend(blend(DUST, STRAW, s), blend(base.map((w) => w * (0.45 + 0.5 * c)), edge, ease((v - 0.55) / 0.45)), q), n: 12, m: 6 }); }
    for (const [at, t] of [[0.66, 0.6], [0.66, 3.7], [0.42, 2.2]]) leaf(g, f, at, spec.turn + t, r, k, { len: 0.07, wide: 0.0042, lean: [0.35, 1.9], tint: [0.12, 0.25, 0.13], fold: 0.5 });
  } },
  rose: { stems: 10, lean: 0.52, len: [0.19, 0.14], draw(g, r, k, spec) {
    const f = stem(g, { ...spec, droop: 2.45, nod: 0.22, thick: 0.0035 }), { O, A } = f, dark = [0.3, 0.004, 0.014], red = [0.72, 0.012, 0.035];
    for (let i = 0; i < 5; i++) { const s = r(); g.blade(O, A, round(f, i * 1.2566), { r0: 0.004, y0: -0.002, len: 0.03, lean: (v) => mix(1.2 + v, 1.45 + 0.9 * v, k), wide: oval(0.0065, 0.25, 0.5), cup: 0.4, crease: 0.003 * (1 - k), seed: s, colour: (q, v) => blend(DUST, blend(GREEN, PALE, v), k), n: 4, m: 6 }); }
    const N = 27; for (let i = 0; i < N; i++) { const c = i / (N - 1), a = i * 2.39996 + r.range(-0.15, 0.15), s = r(), q = own(k, s * 0.5 + 0.5 * (1 - c)), L = mix(0.03, 0.041, c ** 0.7) * mix(0.8, 1, q), out = mix(0.1, 1.28, c ** 1.7), curl = mix(0.05, 1.05, c), W = mix(0.011, 0.027, c ** 0.7);
      g.blade(O, A, round(f, a), { r0: 0.002 + 0.006 * c, y0: mix(0.006, 0, c), len: L, lean: (v) => mix(0.5 - 0.7 * v + 0.35 * c + s * 0.4 * v, 0.62 * (1 - v) * (0.55 + c * 0.7) + out * v + curl * ease((v - 0.66) / 0.34), q), wide: (v) => W * (0.35 + 0.65 * Math.sin(Math.min(1, v * 1.35) * 1.571)) * (v > 0.7 ? Math.sqrt(Math.max(0, 1 - ((v - 0.7) / 0.34) ** 2.5)) : 1) * mix(0.62, 1, q), cup: mix(1.1, mix(0.95, 0.42, c), q), wave: mix(0.001, 0.0016 * c, q), crease: 0.0045 * (1 - q), seed: s, colour: (e, v) => blend(blend([0.07, 0.015, 0.012], DUST, s), blend(dark, red, ease(v * 1.2) * (0.45 + 0.55 * c) + 0.12 * e * e), q), n: 8, m: 10 }); }
    for (const [at, t] of [[0.7, 0.9], [0.55, -2], [0.42, 2.6]]) for (const [o, z] of [[0, 1], [0.75, 0.8], [-0.75, 0.8]]) leaf(g, f, at, spec.turn + t + o, r, k, { len: 0.05 * z, wide: 0.0135 * z, lean: [1, 1.6], tint: [0.035, 0.13, 0.035] });
  } },
  tulip: { stems: 11, lean: 0.46, len: [0.23, 0.17], colours: [[[0.95, 0.5, 0.02], [0.8, 0.02, 0.02]], [[0.9, 0.3, 0.5], [1, 0.72, 0.8]], [[1, 0.68, 0.03], [1, 0.82, 0.12]], [[0.2, 0.015, 0.2], [0.4, 0.06, 0.4]], [[0.96, 0.94, 0.82], [1, 0.98, 0.94]], [[0.75, 0.02, 0.03], [0.95, 0.08, 0.05]], [[1, 0.36, 0.1], [1, 0.62, 0.2]]], draw(g, r, k, spec) {
    const f = stem(g, { ...spec, droop: 2.1, nod: 0.08, thick: 0.0042 }), { O, A } = f, [base, edge] = this.colours[spec.i % 7];
    for (let i = 0; i < 6; i++) { const inner = i % 2, a = i * 1.0472, s = r(), q = own(k, s), wild = r.range(1.1, 2.3); g.blade(O, A, round(f, a), { r0: 0.003 + (inner ? 0 : 0.002), len: 0.064 * mix(0.8, 1, q), lean: (v) => mix(0.7 + wild * v * v * 1.5, 1.28 * Math.exp(-v * 5.2) + 0.05 + 0.2 * ease((v - 0.72) / 0.28) + (inner ? -0.04 : 0.03), q), wide: (v) => oval(0.0215, 0.5, 0.42)(v) * mix(0.55, 1, q), cup: mix(0.9, 0.62, q), wave: mix(0.004, 0.0008, q), crease: 0.007 * (1 - q), seed: s, tip: (e) => 0.05 * (1 - Math.abs(e)), colour: (e, v) => blend(blend(DUST, STRAW, s), blend(blend([0.6, 0.6, 0.15], base, ease(v * 3.5)), edge, clamp(Math.abs(e) ** 2 * 0.8 + 0.5 * ease((v - 0.6) / 0.4))), q), n: 10, m: 14 }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.5; g.blade(O, A, round(f, a), { r0: 0.002, y0: 0.004, len: 0.02, lean: () => 0.25, wide: () => 0.0014, colour: () => blend(DUST, [0.05, 0.02, 0.05], k), n: 2, m: 3 }); }
    for (const [at, t, L] of [[0.2, 0.7, 0.19], [0.2, -2.1, 0.16]]) leaf(g, f, at, spec.turn + t, r, k, { len: L, wide: 0.0155, lean: [0.15, 1.05], hang: 2.9, tint: [0.09, 0.22, 0.1], fold: 0.7 });
  } },
  daffodil: { stems: 12, lean: 0.48, len: [0.22, 0.16], draw(g, r, k, spec) {
    const f = stem(g, { ...spec, droop: 1.75, nod: 1.15, thick: 0.0034 }), { O, A } = f, y = [1, 0.7, 0.02], deep = [1, 0.4, 0.004], white = spec.i % 3 === 2, back = add(O, A, 0.012);
    g.rod([add(O, A, -0.012), add(O, A, -0.002), back], (v) => 0.0042 - 0.0016 * v, () => blend(DUST, PALE, k)); // the green swelling behind the flower
    for (let i = 0; i < 6; i++) { const s = r(), q = own(k, s), a = i * 1.0472 + r.range(-0.06, 0.06); g.blade(back, A, round(f, a), { r0: 0.003, y0: i % 2 ? 0.001 : 0, len: 0.041 * mix(0.75, 1, q), lean: (v) => mix(0.9 - 1.5 * v + s * 1.6 * v, 1.5 + 0.2 * Math.sin(v * 3 + s * 6) * v, q), wide: (v) => oval(0.0155, 0.42, 0.45)(v) * mix(0.4, 1, q), cup: mix(1, 0.16, q), wave: 0.0014, crease: 0.005 * (1 - q), seed: s, tip: (e) => 0.07 * (1 - Math.abs(e)), colour: (e, v) => blend(blend(STRAW, DUST, s), white ? blend([0.95, 0.9, 0.55], [1, 0.97, 0.86], v) : blend([0.9, 0.55, 0.01], y, ease(v * 2)), q), n: 8, m: 9 }); }
    g.sheet(48, 10, (u, v) => { const a = u * 6.283, q = own(k, 0.6), fl = ease((v - 0.72) / 0.28), R = mix(0.0045 * (1 - 0.4 * v), mix(0.0062, 0.0112, ease(v * 1.2)) + 0.0065 * fl, q), ruf = Math.sin(a * 12 + 2 * Math.sin(a * 3)) * fl; return [add(add(back, round(f, a), R + ruf * 0.0012 * q + (1 - q) * 0.001 * Math.sin(a * 5 + v * 9)), A, v * mix(0.018, 0.031, q) + ruf * 0.0016 * q), blend(DUST, blend([0.85, 0.36, 0.004], deep, v), q)]; });
    for (let i = 0; i < 6; i++) g.blade(back, A, round(f, i * 1.0472), { r0: 0.0015, len: 0.02, lean: () => 0.06, wide: () => 0.0009, colour: () => blend(DUST, [1, 0.66, 0.05], k), n: 2, m: 3 });
    for (const [t, L] of [[0.8, 0.21], [-1.9, 0.17]]) leaf(g, f, 0.12, spec.turn + t, r, k, { len: L, wide: 0.0055, lean: [0.12, 0.8], hang: 2.8, tint: [0.06, 0.2, 0.06], fold: 0.35 });
  } },
};
const FALLEN = { sunflower: [0.06, 0.011], carnation: [0.026, 0.012], rose: [0.034, 0.019], tulip: [0.056, 0.02], daffodil: [0.038, 0.013] };

/** Fine veins from foot to tip, laid over every petal and leaf. */
let veins = null;
function veined() {
  if (veins) return veins; const c = document.createElement('canvas'), g = c.getContext('2d'), r = rng(77); c.width = 128; c.height = 256; g.fillStyle = '#ececec'; g.fillRect(0, 0, 128, 256); g.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const x = r() * 128, w = r(); g.strokeStyle = r.chance(0.5) ? `rgba(255,255,255,${0.1 + 0.3 * w})` : `rgba(120,110,110,${0.05 + 0.2 * w})`; g.lineWidth = 0.6 + r() * 1.3; g.beginPath(); g.moveTo(64 + (x - 64) * 0.5, 256); g.bezierCurveTo(x, 180, x, 80, 64 + (x - 64) * 1.15, 0); g.stroke(); }
  return (veins = Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }));
}
export const petalMaterial = () => { const map = veined(); return new THREE.MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: 0.6, side: THREE.DoubleSide, roughness: 0.62 }); };

export class Posy {
  /** `drop`: how far below the vase's mouth the table is, for fallen petals. */
  constructor(kind, material, { life = 0, drop = 0.2, seed = 11 } = {}) {
    this.kind = kind; this.seed = seed; this.drop = drop; this.sheets = new Sheets(); this.geometry = new THREE.BufferGeometry(); this.mesh = new THREE.Mesh(this.geometry, material); this.mesh.name = 'posy'; this.mesh.castShadow = this.mesh.receiveShadow = true; this.life = -1; this.set(life);
  }

  set(life) {
    if (life === this.life) return; this.life = life; const g = this.sheets, K = KINDS[this.kind], r = rng(this.seed); g.n = 0;
    for (let i = 0; i < K.stems; i++) { const first = i === 0, turn = ((i - 1) / (K.stems - 1)) * 6.283 + r.range(-0.2, 0.2), late = r(), k = ease(life * 1.3 - late * 0.3); K.draw(g, r, k, { i, first, turn, lean: first ? 0.07 : K.lean * (i % 3 === 1 && K.stems > 6 ? r.range(0.4, 0.55) : r.range(0.8, 1.12)), len: (first ? K.len[0] : mix(K.len[0], K.len[1], r())) + 0.07, thick: K.thick, seed: r() * 6, k }); }
    const [L, W] = FALLEN[this.kind], gone = 1 - ease(life * 2.2); for (let i = 0; i < 11; i++) { const a = r() * 6.283, d = r.range(0.09, 0.3), s = r(), t = r() * 6.283, z = Math.max(0.001, gone); g.blade([Math.cos(a) * d, -this.drop + 0.006 + (1 - gone) * 0.16, Math.sin(a) * d], [0, 1, 0], [Math.cos(t), 0, Math.sin(t)], { len: L * 0.8 * z, lean: (v) => 1.35 + 0.5 * v * s, wide: (v) => oval(W * 0.7 * z)(v), cup: 0.45, crease: 0.004 * z, seed: s, colour: () => blend(DUST, STRAW, s), n: 5, m: 5 }); }
    const G = this.geometry; if (g.first) { g.first = false; G.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); G.setIndex(g.idx); } else { G.attributes.position.array.set(g.pos); G.attributes.color.array.set(g.col); G.attributes.position.needsUpdate = G.attributes.color.needsUpdate = true; }
    G.computeVertexNormals(); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 0.7);
  }
}
