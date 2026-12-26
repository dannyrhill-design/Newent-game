import { arc, hex, prop, spread } from '../kit.js';
import { HIGH, frame } from '../shell.js';

/** Things found in more than one kind of room. */
export const GOLD = [1, 1, 1], WAX = [1, 0.97, 0.88], FIRE = [1, 0.6, 0.28];

export function candle(k, x, y, z, h = 0.22, r = 0.011) { k.lathe('wax', x, y, z, [[r * 1.15, 0], [r, h * 0.4], [r, h - 0.004], [r * 0.6, h]], 7); k.rod('black', x, y + h, z, 0.0012, 0.012, { seg: 3, open: true }); k.flame(x, y + h + 0.012, z, 1); }
export function cup(k, stuff, x, y, z, s = 1, t) { k.lathe(stuff, x, y, z, [[0.012 * s, 0], [0.03 * s, 0.012 * s], [0.034 * s, 0.018 * s], [0.018 * s, 0.024 * s], [0.016 * s, 0.045 * s], [0.013 * s, 0.05 * s]], 10, { t }); }

/** A branched candlestick; `arms` round a middle one, `h` high. Set down with its foot at the origin. */
export function candelabrum(k, h, arms, reach, stuff = 'gilt', cand = 0.2) {
  const s = h / 0.6; k.lathe(stuff, 0, 0, 0, [[0, 0], [0.1 * s, 0], [0.1 * s, 0.012 * s], [0.07 * s, 0.03 * s], [0.035 * s, 0.045 * s], [0.018 * s, 0.09 * s], [0.03 * s, 0.13 * s], [0.032 * s, 0.16 * s], [0.013 * s, 0.2 * s], [0.012 * s, 0.32 * s], [0.026 * s, 0.36 * s], [0.012 * s, 0.4 * s], [0.012 * s, h]], 12);
  for (let i = 0; i < arms; i++) { const a = (i / arms) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), pt = (r, y) => [c * r, y, q * r]; k.tube(stuff, [pt(0.01, h * 0.62), pt(reach * 0.4, h * 0.56), pt(reach * 0.8, h * 0.6), pt(reach, h * 0.72), pt(reach, h * 0.8)], (u) => 0.008 * s * (1 - 0.3 * u), 6); k.tube(stuff, [pt(reach * 0.42, h * 0.57), pt(reach * 0.5, h * 0.66), pt(reach * 0.36, h * 0.69), pt(reach * 0.33, h * 0.64)], 0.004 * s, 5); cup(k, stuff, c * reach, h * 0.79, q * reach, 0.9 * s); candle(k, c * reach, h * 0.79 + 0.045 * s, q * reach, cand); }
  cup(k, stuff, 0, h - 0.02, 0, 1 * s); candle(k, 0, h + 0.03 * s, 0, cand * 1.1);
}
prop('candelabrum', (k) => candelabrum(k, 0.62, 5, 0.19));
prop('candlestick', (k) => { k.lathe('brass', 0, 0, 0, [[0, 0], [0.06, 0], [0.058, 0.01], [0.03, 0.025], [0.012, 0.05], [0.018, 0.08], [0.01, 0.11], [0.02, 0.17], [0.024, 0.175], [0.024, 0.19], [0, 0.19]], 12); candle(k, 0, 0.19, 0, 0.17); });
prop('torchere', (k) => { candelabrum(k, 1.95, 8, 0.36, 'gilt', 0.26); k.shade(0, 0, 0.5, 0.5, { k: 0.5 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.tube('gilt', [[0, 0.32, 0], [Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2], [Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3], [Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4]], 0.028, 7); } });
prop('ironstand', (k) => { k.rod('iron', 0, 0, 0, 0.014, 1.5, { seg: 7 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.tube('iron', [[0, 0.28, 0], [Math.cos(a) * 0.14, 0.2, Math.sin(a) * 0.14], [Math.cos(a) * 0.24, 0.01, Math.sin(a) * 0.24]], 0.012, 6); } k.lathe('iron', 0, 1.5, 0, [[0.02, 0], [0.13, 0.02], [0.14, 0.05], [0.12, 0.05], [0, 0.04]], 12); for (let i = 0; i < 7; i++) { const a = i * 0.898, r = i ? 0.085 : 0; candle(k, Math.cos(a) * r, 1.54, Math.sin(a) * r, 0.08 + ((i * 7) % 5) * 0.03, 0.018); } k.shade(0, 0, 0.3, 0.3, { k: 0.45 }); });
/** Candles that have been burning on the floor for a very long time. */
prop('candles', (k) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 * Math.sqrt(i) * 1.5, h = 0.05 + ((i * 5) % 7) * 0.03; k.lathe('wax', Math.cos(a) * r, 0, Math.sin(a) * r, [[0.045, 0], [0.034, 0.012], [0.026, 0.02], [0.024, h], [0.012, h + 0.004]], 8); k.flame(Math.cos(a) * r, h + 0.01, Math.sin(a) * r, 0.7); } k.shade(0, 0, 0.3, 0.3, { k: 0.4 }); });
prop('sconce', (k) => { k.lathe('gilt', 0, 0.02, 0.02, [[0, -0.2], [0.03, -0.18], [0.07, -0.05], [0.09, 0.08], [0.06, 0.2], [0.02, 0.28], [0, 0.3]], 10, { from: 0, to: Math.PI }); for (const s of [-1, 0, 1]) { const x = s * 0.17, z = 0.2 + (s ? 0 : 0.06); k.tube('gilt', [[0, -0.02, 0.05], [x * 0.5, -0.09, z * 0.7], [x, -0.05, z], [x, 0, z]], 0.009, 6); cup(k, 'gilt', x, -0.01, z, 1.1); candle(k, x, 0.04, z, 0.16); } });

/** A hanging light of cut glass: `rings` of [radius, height, candles]. Its top is at the origin. */
export function chandelier(k, rings, drop) {
  k.tube('gilt', [[0, 0, 0], [0, -drop, 0]], 0.012, 6); k.lathe('gilt', 0, -0.06, 0, [[0.02, 0], [0.12, 0.03], [0.14, 0.06]], 14); const y0 = -drop;
  k.lathe('gilt', 0, y0 - 1.05, 0, [[0, 0], [0.03, 0.02], [0.05, 0.07], [0.02, 0.12], [0.05, 0.2], [0.12, 0.27], [0.13, 0.32], [0.05, 0.4], [0.03, 0.6], [0.07, 0.7], [0.08, 0.76], [0.03, 0.84], [0.025, 1.05]], 14);
  const gem = (x, y, z, s) => k.lathe('crystal', x, y - s * 1.6, z, [[0, 0], [s * 0.5, s * 1], [0, s * 1.6]], 5);
  for (const [r, h, n] of rings) {
    const y = y0 - 1.05 + h; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), p = (R, Y) => [c * R, y + Y, q * R]; k.tube('gilt', [p(0.05, 0.05), p(r * 0.35, -0.1), p(r * 0.75, -0.13), p(r, -0.02), p(r, 0.05)], 0.011, 6); cup(k, 'gilt', c * r, y + 0.04, q * r, 1.5); candle(k, c * r, y + 0.11, q * r, 0.15, 0.012); gem(c * r, y + 0.03, q * r, 0.07);
      const b = ((i + 1) / n) * Math.PI * 2, m = Math.max(3, Math.round((r * Math.PI * 2) / n / 0.07)); for (let j = 1; j < m; j++) { const u = j / m, e = a + (b - a) * u, sag = -0.16 * Math.sin(Math.PI * u); gem(Math.cos(e) * r, y + 0.05 + sag, Math.sin(e) * r, 0.035); } }
    const up = Math.round(r * 12); for (let i = 0; i < up; i++) { const a = (i / up) * Math.PI * 2; for (let j = 1; j < 7; j++) { const u = j / 7, R = r * (1 - u) * 0.86 + 0.06, Y = y + 0.05 + (0.62 - h * 0.35) * u ** 1.6; gem(Math.cos(a) * R, Y, Math.sin(a) * R, 0.028); } }
  }
}
prop('chandelier', (k) => chandelier(k, [[0.95, 0.3, 12], [0.55, 0.62, 8]], 1.4));
prop('smallchandelier', (k) => chandelier(k, [[0.55, 0.34, 8]], 0.7));
prop('lantern', (k) => { k.tube('iron', [[0, 0, 0], [0, -0.7, 0]], 0.008, 5); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box('iron', x * 0.12, -1.2, z * 0.12, 0.018, 0.42, 0.018); k.box('iron', 0, -1.22, 0, 0.28, 0.03, 0.28); k.lathe('iron', 0, -0.78, 0, [[0.2, 0], [0.16, 0.04], [0.05, 0.1], [0, 0.12]], 4, { from: Math.PI / 4, to: Math.PI * 2.25 }); k.lathe('wax', 0, -1.19, 0, [[0.04, 0], [0.035, 0.16], [0.02, 0.165]], 8); k.flame(0, -1.02, 0, 1.3); });

/** Panelled double doors, one leaf 1 m wide, hung at x = 0 and reaching to x = 1; faces +z and -z alike. */
export function leaf(k, stuff, { t, trim = stuff, tt = t, panels = [[0.25, 0.9], [1.05, 1.95], [2.1, 2.7]], bars = false } = {}) {
  k.box(stuff, 0.5, 0, 0, 1, HIGH, 0.07, { t, c: 0.006 }); if (bars) return; for (const s of [1, -1]) for (const [a, b] of panels) k.at({ x: 0.5, z: 0.035 * s, ry: s > 0 ? 0 : Math.PI }, () => { frame(k, trim, 0, a, 0.62, b - a, [[0.07, 0], [0.06, 0.02], [0.02, 0.012], [0, 0]], { t: tt, foot: true }); k.box(stuff, 0, a + 0.09, 0.004, 0.44, b - a - 0.18, 0.02, { t, c: 0.008 }); });
  for (const s of [1, -1]) k.lathe(trim === 'gilt' ? 'gilt' : 'brass', 0.92, 1.05, 0.045 * s, [[0, -0.03], [0.028, 0], [0, 0.03]], 10);
}
prop('leaf-louis', (k) => leaf(k, 'paint', { t: hex(0xe9e2cf), trim: 'gilt', tt: [1, 1, 1] }));
prop('leaf-manor', (k) => leaf(k, 'mahogany'));
prop('leaf-glass', (k) => { for (const [x, w] of [[0.05, 0.1], [0.95, 0.1]]) k.box('paint', x, 0, 0, w, HIGH, 0.06, { t: hex(0xdfe8dd), c: 0.005 }); for (const y of [0, 0.9, 1.5, 2.1, HIGH - 0.1]) k.box('paint', 0.5, y, 0, 0.82, y ? 0.09 : 0.5, 0.05, { t: hex(0xdfe8dd) }); k.box('paint', 0.5, 0.5, 0, 0.04, 2.4, 0.03, { t: hex(0xdfe8dd) }); k.box('pane', 0.5, 0.5, 0, 0.8, 2.3, 0.01); });
prop('leaf-play', (k) => { k.box('plastic', 0.5, 0, 0, 1, HIGH, 0.08, { t: hex(0x2f6fd6), c: 0.02 }); for (const s of [1, -1]) { for (const [x, y, c] of [[0.3, 0.6, 0xf2c230], [0.68, 1.1, 0xe2453c], [0.35, 1.7, 0x49b85a], [0.7, 2.3, 0xf08a2c]]) k.at({ x, y, z: 0.04 * s, rx: (s * Math.PI) / 2 }, () => k.rod('plastic', 0, 0, 0, 0.13, 0.015, { seg: 20, t: hex(c) })); k.box('plastic', 0.92, 0.95, 0.06 * s, 0.05, 0.35, 0.05, { t: hex(0xf2c230), c: 0.015 }); } });
for (const [name, stuff] of [['leaf-church', 'oak'], ['leaf-hub', 'oak'], ['leaf-art', 'black'], ['leaf-water', 'brass']]) prop(name, (k) => { // boards and iron
  const plain = stuff === 'oak'; if (!plain) return leaf(k, stuff, { trim: stuff === 'black' ? 'brass' : 'gilt', t: stuff === 'black' ? [1, 1, 1] : hex(0x9fd0c4) }); for (let i = 0; i < 5; i++) k.box('oak', 0.1 + i * 0.2, 0, 0, 0.196, HIGH, 0.07, { c: 0.008, t: [0.62, 0.6, 0.58] });
  for (const s of [1, -1]) { for (const y of [0.35, 1.45, 2.5]) { k.box('iron', 0.46, y, 0.045 * s, 0.92, 0.09, 0.016, { c: 0.004 }); for (let i = 0; i < 6; i++) k.lathe('iron', 0.08 + i * 0.16, y + 0.045, 0.053 * s, [[0.018, -0.01], [0.012, 0.008], [0, 0.012]], 6); } k.at({ x: 0.86, y: 1.1, z: 0.07 * s }, () => k.tube('iron', arc(14, 0.09, 0, Math.PI * 2).slice(0, 14).map(([x, y]) => [x, y, 0]), 0.012, 6, { closed: true })); }
});

/** A picture in a carved frame, w by h, hung with its middle at x, y on a wall's frame. `crop`: the part of the picture shown, [u0, v0, u1, v1]. */
export function painting(k, name, x, y, w, h, { stuff = 'gilt', wide = 0.11, t, crop = [0, 0, 1, 1], tilt = 0.035 } = {}) {
  k.at({ x, y: y - h / 2, z: 0.02, rx: tilt }, () => {
    k.quad(name.includes(':') ? name : `picture:${name}`, [-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02], { uv: [[crop[0], crop[1]], [crop[2], crop[1]], [crop[2], crop[3]], [crop[0], crop[3]]] });
    const q = wide / 0.11; frame(k, stuff, 0, 0, w, h, [[0.13, 0], [0.13, 0.03], [0.11, 0.055], [0.085, 0.05], [0.07, 0.07], [0.045, 0.07], [0.03, 0.035], [0.012, 0.03], [0, 0.015]].map(([a, b]) => [a * q, b * q]), { foot: true, t });
    if (stuff === 'gilt') for (const [cx, cy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const X = cx * (w / 2 + 0.065 * q), Y = cy ? h + 0.065 * q : -0.065 * q; for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.ball('gilt', X + Math.cos(a) * 0.045 * q, Y + Math.sin(a) * 0.045 * q, 0.065 * q, 0.028 * q, { rz: 0.018 * q, seg: 6 }); } k.ball('gilt', X, Y, 0.075 * q, 0.022 * q, { seg: 6 }); }
  });
}

/** Cloth hanging from a rail in folds, from x0 to x1; `pull`: how far it is drawn in at its tie, 0 to 1, and to which side. */
export function curtain(k, stuff, x0, x1, top, bottom, { t, folds = 7, deep = 0.09, z = 0.12, pull = 0, side = -1, tie = 0.4 } = {}) {
  const w = x1 - x0, h = top - bottom, hold = bottom + h * tie; k.sheet(stuff, folds * 6, 14, (u, v) => { const y = top - v * h, near = 1 - Math.min(1, Math.abs(y - hold) / (h * 0.55)), g = pull * (1 - (1 - near) ** 2), c = side < 0 ? x0 : x1, x = x0 + u * w, a = u * folds * Math.PI * 2; return [x + (c - x) * g * 0.72, y, z + deep * Math.sin(a) * (0.55 + 0.45 * v) * (1 - g * 0.35) + 0.02 * Math.sin(a * 2.3 + v * 3)]; }, { t, back: true, uv: (u, v) => [u * w * 1.6, v * h] });
}
/** A swag of cloth between two points of a wall. */
export function swag(k, stuff, x0, x1, y, drop, { t, z = 0.14, fringe } = {}) {
  const w = x1 - x0; k.sheet(stuff, 14, 8, (u, v) => { const s = Math.sin(Math.PI * u), e = 1 - (1 - s) ** 1.6; return [x0 + u * w, y - v * drop * (0.18 + 0.82 * e) - 0.02 * Math.sin(v * 24) * e, z + 0.07 * Math.sin(v * Math.PI) * e + 0.022 * Math.sin(v * 20) * e]; }, { t, back: true, uv: (u, v) => [u * w, v * drop] });
  if (fringe) k.tube(fringe, Array.from({ length: 13 }, (_, i) => { const u = i / 12, e = 1 - (1 - Math.sin(Math.PI * u)) ** 1.6; return [x0 + u * w, y - drop * (0.18 + 0.82 * e) - 0.01, z + 0.02 * e]; }), 0.018, 5);
}

/** A cloth over a table w by d and h high, hanging `drop` down in folds. */
export function tablecloth(k, w, d, h, drop, { t = hex(0xf2ece0), stuff = 'linen' } = {}) {
  k.quad(stuff, [-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], { t }); const line = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
  for (let i = 0; i < 4; i++) { const a = line[i], b = line[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ox = (a[1] - b[1]) / l, oz = (b[0] - a[0]) / l, n = Math.max(8, Math.round(l * 9)); k.sheet(stuff, n, 3, (u, v) => { const f = v * (0.05 + 0.035 * Math.sin(u * l * 11 + i) * Math.min(1, u * 8, 8 - u * 8) + 0.02 * Math.sin(u * l * 27)); return [a[0] + (b[0] - a[0]) * u + ox * f, h - drop * v, a[1] + (b[1] - a[1]) * u + oz * f]; }, { t, back: true, uv: (u, v) => [u * l, v * drop] }); }
}

/** A fluted column with a leafy capital; r at the foot, h in all. */
export function column(k, x, z, r, h, { stuff = 'marble', gold = 'gilt', t, y = 0, seg = 24, plinth = true, flutes = 16, solid = true, leaves = 8 } = {}) {
  const cap = r * 2.3, base = plinth ? r * 1.5 : 0; k.at({ x, y, z }, () => {
    if (plinth) k.box(stuff, 0, 0, 0, r * 3, base * 0.8, r * 3, { t, c: 0.01 }); k.lathe(gold, 0, base * 0.8, 0, [[r * 1.42, 0], [r * 1.45, r * 0.12], [r * 1.36, r * 0.25], [r * 1.15, r * 0.32], [r * 1.14, r * 0.42], [r * 1.26, r * 0.52], [r * 1.2, r * 0.62], [r * 1.02, r * 0.66]], seg);
    const y0 = base * 0.8 + r * 0.66, y1 = h - cap; k.lathe(stuff, 0, y0, 0, [[r, 0], [r, (y1 - y0) * 0.35], [r * 0.86, y1 - y0]], flutes ? flutes * 3 : seg, { t, flutes, deep: 0.08 });
    k.lathe(gold, 0, y1, 0, [[r * 0.88, 0], [r * 0.98, r * 0.06], [r * 0.88, r * 0.14], [r * 0.84, r * 0.5], [r * 0.95, cap * 0.7], [r * 1.25, cap * 0.86]], seg); k.box(gold, 0, h - cap * 0.14, 0, r * 2.9, cap * 0.14, r * 2.9, { c: r * 0.05 });
    for (const [row, up, n] of [[0, 0.12, leaves], [1, 0.42, leaves]]) for (let i = 0; i < n; i++) { const a = ((i + row / 2) / n) * Math.PI * 2; k.at({ y: y1 + cap * up, ry: -a }, () => k.sheet(gold, 2, 5, (u, v) => { const s = (u - 0.5) * r * 0.62 * Math.sin(Math.PI * Math.min(0.95, v * 0.75 + 0.25)); const out = r * (0.9 + 0.06 * v + 0.42 * v ** 4) - Math.abs(u - 0.5) * r * 0.12; return [out, cap * 0.46 * (v - 0.35 * Math.max(0, v - 0.8) * 5 * 0.6), s]; }, { back: false, both: true })); }
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; k.at({ ry: -a, y: h - cap * 0.2 }, () => k.tube(gold, Array.from({ length: 12 }, (_, j) => { const g = j * 0.55, q = r * 0.3 * (1 - j / 14); return [r * 1.42 + Math.sin(g) * q - r * 0.15, Math.cos(g) * q - r * 0.16, 0]; }), r * 0.06, 5)); }
  }); if (solid) { k.post(x, z, r * 1.35, h, { y }); k.shade(x, z, r * 3, r * 3, { k: 0.6, y, soft: 0.3 }); }
}

/** A potted plant's fronds: `n` arching leaves. */
export function fronds(k, n, long, { t = hex(0x6f9a45), y = 0, wide = 0.05, up = 1, seed = 1, droop = 1, stuff = 'leaf', cuts = 0 } = {}) {
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + seed, e = up * (0.55 + 0.75 * (1 - i / n)), l = long * (0.75 + ((i * 37) % 11) / 28), k1 = 0.72 + ((i * 13) % 7) / 24; k.at({ y, ry: a }, () => { const path = (v) => { const q = e - v * 1.75 * droop; return [l * (Math.sin(e) * 0 + v * Math.cos(e * 0.72)) * 0.9, l * (v * Math.sin(e) - v * v * 0.62 * droop), q]; }; k.sheet(stuff, 2, cuts || 7, (u, v) => { const [x, h] = path(v), w = wide * Math.sin(Math.PI * Math.min(1, v * 0.88 + 0.1)) ** 0.7; return [x, h + Math.abs(u - 0.5) * w * 0.7, (u - 0.5) * 2 * w]; }, { t: t.map((c) => c * k1) }); }); }
}
prop('pot', (k) => { k.lathe('terracotta', 0, 0, 0, [[0, 0], [0.2, 0], [0.27, 0.38], [0.31, 0.39], [0.32, 0.48], [0.28, 0.48], [0.27, 0.42]], 16); k.at({ y: 0.42, rx: 0 }, () => k.lathe('soil', 0, 0, 0, [[0.28, 0], [0, 0.03]], 12)); k.shade(0, 0, 0.42, 0.42, { k: 0.6 }); });

/** A row of books on a shelf, from x0 to x1, standing on y with their backs to +z. Each book is one `book`, stretched. */
const cover = (k, bands) => { k.box('leather', 0, 0, 0, 1, 1, 1, { top: true }); for (const [stuff, y, h, w] of bands) k.quad(stuff, [-w / 2, y, 0.515], [w / 2, y, 0.515], [w / 2, y + h, 0.515], [-w / 2, y + h, 0.515]); };
prop('book', (k) => cover(k, [['gilt', 0.12, 0.014, 1], ['gilt', 0.2, 0.014, 1], ['gilt', 0.72, 0.014, 1], ['gilt', 0.86, 0.014, 1]])); prop('book2', (k) => cover(k, [['gilt', 0.68, 0.12, 0.7], ['gilt', 0.1, 0.02, 1], ['gilt', 0.34, 0.012, 1]]));
const SPINES = [0x5a1f1a, 0x3b2314, 0x27351f, 0x1d2a44, 0x6b4a22, 0x46241c, 0x2d2018, 0x7a6236, 0x401523, 0x20303a].map((h) => hex(h, 1.25));
export function books(k, r, x0, x1, y, high, { deep = 0.2, z = 0, full = 0.94 } = {}) { for (let x = x0; x < x1 - 0.02;) { if (r.chance(1 - full)) { x += r.range(0.04, 0.16); continue; } const run = r.int(1, 6), h = high * r.range(0.68, 0.96), w = r.range(0.022, 0.055), t = r.pick(SPINES), kind = r.chance(0.5) ? 'book' : 'book2', d = deep * r.range(0.75, 1); for (let i = 0; i < run && x + w < x1; i++) { const last = i === run - 1 && r.chance(0.14); k.put(kind, x + w / 2 + (last ? h * 0.07 : 0), y, z + (deep - d) / 2, { sx: w, sy: h, sz: d, t, rz: last ? -0.13 : 0 }); x += w + 0.001 + (last ? h * 0.15 : 0); } } }

export const bust = (k, t = [1, 1, 1], stuff = 'marble') => { // on a plinth of its own, 1.75 m to the crown
  k.box(stuff, 0, 0, 0, 0.42, 0.1, 0.42, { t, c: 0.01 }); k.box(stuff, 0, 0.1, 0, 0.34, 0.92, 0.34, { t, c: 0.008 }); k.box(stuff, 0, 1.02, 0, 0.44, 0.07, 0.44, { t, c: 0.015 }); k.lathe(stuff, 0, 1.09, 0, [[0.1, 0], [0.09, 0.03], [0.05, 0.06], [0.06, 0.1]], 12, { t });
  k.sheet(stuff, 18, 8, (u, v) => { const a = u * Math.PI * 2, y = v, w = 0.23 * (1 - y ** 3 * 0.75), d = 0.125 * (1 - y ** 3 * 0.52); return [Math.sin(a) * w * (0.55 + 0.45 * Math.min(1, y * 3)), 1.16 + y * 0.23, Math.cos(a) * d * (0.5 + 0.5 * Math.min(1, y * 3))]; }, { t }); k.lathe(stuff, 0, 1.37, 0.005, [[0.066, 0], [0.058, 0.05], [0.06, 0.1]], 12, { t });
  k.sheet(stuff, 20, 14, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI - Math.PI / 2, c = Math.cos(b), f = Math.cos(a), y = Math.sin(b); let r = 1; const face = Math.max(0, f) ** 2; r += face * (0.13 * Math.exp(-(((y + 0.12) / 0.13) ** 2)) * Math.exp(-((Math.sin(a) / 0.16) ** 2)) - 0.09 * Math.exp(-(((y - 0.12) / 0.1) ** 2)) * Math.exp(-(((Math.abs(Math.sin(a)) - 0.4) / 0.2) ** 2)) + 0.04 * Math.exp(-(((y + 0.45) / 0.08) ** 2))) + (f < 0.35 && y > -0.35 ? 0.09 + 0.02 * Math.sin(a * 14 + y * 9) : 0) + (y > 0.55 ? 0.07 : 0); return [Math.sin(a) * c * 0.083 * r, 1.575 + y * 0.125, f * c * 0.1 * r + 0.008]; }, { t }); k.shade(0, 0, 0.42, 0.42, { k: 0.6 });
};
prop('bust', (k) => bust(k));
prop('urn', (k) => { k.lathe('marble', 0, 0, 0, [[0.16, 0], [0.16, 0.05], [0.06, 0.1], [0.05, 0.16], [0.12, 0.22], [0.24, 0.42], [0.27, 0.6], [0.2, 0.74], [0.19, 0.78], [0.28, 0.86], [0.27, 0.88], [0.18, 0.8]], 24, {}); k.lathe('gilt', 0, 0.55, 0, [[0.268, 0], [0.285, 0.02], [0.275, 0.05]], 24); for (const s of [-1, 1]) k.tube('gilt', [[s * 0.24, 0.45, 0], [s * 0.38, 0.56, 0], [s * 0.36, 0.74, 0], [s * 0.22, 0.76, 0]], 0.018, 7); k.shade(0, 0, 0.32, 0.32, { k: 0.5 }); });
/** A mound of cut flowers to stand in an urn or a vase, about 0.8 m across. */
prop('blooms', (k) => { for (let i = 0; i < 46; i++) { const a = i * 2.39996, y = 1 - (i / 46) * 1.05, r = Math.sqrt(Math.max(0, 1 - y * y)) * 0.36, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.05 + ((i * 7) % 5) * 0.009, c = [[1, 0.9, 0.86], [1, 0.56, 0.6], [0.95, 0.75, 0.45], [0.8, 0.15, 0.2], [0.75, 0.6, 0.9]][i % 5]; k.at({ x, y: 0.12 + y * 0.34, z, ry: a, rx: 0.9 * (1 - y) }, () => { for (let j = 0; j < 6; j++) { const b = j * 1.047; k.at({ ry: b }, () => k.sheet('petal', 1, 2, (u, v) => [s * v * 1.5, s * (0.2 + 0.7 * v - 0.8 * v * v), (u - 0.5) * s * 1.5 * Math.sin(0.5 + v * 2.2)], { t: c })); } k.ball('petal', 0, s * 0.35, 0, s * 0.34, { t: c.map((v) => v * 0.7), seg: 5 }); }); } fronds(k, 14, 0.5, { y: 0.02, wide: 0.04, t: hex(0x4d7434), droop: 0.8 }); });
export { spread };

/** A vial of blood, a hand long, and how it is taken. It is a part of its own, so that it can go. */
prop('vial', (k) => { k.lathe('bright', 0, 0.012, 0, [[0, 0], [0.024, 0.004], [0.026, 0.02], [0.026, 0.09], [0, 0.09]], 14, { t: [0.75, 0.012, 0.008] }); k.lathe('crystal', 0, 0, 0, [[0, 0], [0.03, 0.002], [0.032, 0.02], [0.032, 0.12], [0.014, 0.145], [0.014, 0.17], [0.02, 0.175]], 14); k.lathe('gilt', 0, 0.165, 0, [[0.016, 0], [0.024, 0.006], [0.026, 0.02], [0.012, 0.03], [0.014, 0.045], [0, 0.055]], 10); });
/** The vial at x, y, z. `after`: shut away until another action has let it be seen. `glass`: some other thing stands for it. */
export function vial(k, x, y, z, { after = false, says = 'Take the vial of blood', s = 1, shape = 'vial', t, ry = 0, reach = 2.4 } = {}) { const p = k.act('vial', x, y + 0.08 * s, z, says, { vial: true, after, reach }); k.vial = p; k.part('vial', { x, y, z, hide: false }, (q) => { q.put(shape, 0, 0, 0, { s, t, ry }); q.glow(0, 0.1 * s, 0, 0.55 * s, [1, 0.05, 0.03], shape === 'skull' ? 0.12 : shape === 'vialglass' ? 0.3 : 0.5); }); return p; }
/** Find the Forsaken a place on his plinth from where he can point at the vial, and leave the way round him clear. */
export function forsaken(k, places, r, { near = 2.6, far = 7, size = 1.5 } = {}) {
  const v = k.vial, { w, d } = places.room; let best = null; for (let i = 0; i < 400; i++) { const a = r() * Math.PI * 2, l = near + (far - near) * (i / 400) * r.range(0.5, 1), x = v.x + Math.cos(a) * l, z = v.z + Math.sin(a) * l; if (Math.abs(x) > w / 2 - size / 2 - 0.35 || Math.abs(z) > d / 2 - size / 2 - 0.35 || !places.free(x, z, size, size, 0.75)) continue; best = { x, z }; break; }
  if (!best) for (let i = 0; i < 900; i++) { const x = r.range(-1, 1) * (w / 2 - size), z = r.range(-1, 1) * (d / 2 - size); if (places.free(x, z, size, size, 0.3)) { best = { x, z }; break; } } if (!best) throw new Error(`No room for the statue in ${places.room.style}`);
  places.take(best.x, best.z, size, size); plinth(k, best.x, best.z, v); return best;
}
export function plinth(k, x, z, v, { h = 0.45, R = 0.72 } = {}) { k.at({ x, z, ry: Math.atan2(v.x - x, v.z - z) }, () => { k.lathe('black', 0, 0, 0, [[R, 0], [R, 0.08], [R - 0.06, 0.12], [R - 0.08, h - 0.08], [R - 0.02, h - 0.05], [R - 0.02, h], [0, h]], 28, { t: [0.9, 0.86, 0.86] }); k.lathe('gilt', 0, h * 0.42, 0, [[R - 0.075, 0], [R - 0.055, 0.02], [R - 0.075, 0.04]], 28); k.post(0, 0, R, 3.5); k.shade(0, 0, R * 2, R * 2, { k: 0.8 }); k.lamp(0, 2.6, 1.6, [1, 0.32, 0.2], 5, 7, 0.1); }); k.statue(x, z, v, { y: h }); }
