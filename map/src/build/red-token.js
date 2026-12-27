import * as THREE from 'three';

/**
 * The red token with the ghost of a clown on it, for the close-up when a fruit machine gives one (fx/keepsake.js). A coin of radius 1
 * struck out of nothing but code: `front` and `back` say how high each spot of a side stands, what colour it is, how much of
 * a metal it is and how far it glows by itself. x to the right and y up, both from -1 to 1.
 */
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const RED = [0.42, 0.008, 0.014], DEEP = [0.1, 0.002, 0.006], BONE = [0.78, 0.8, 0.76], INK = [0.006, 0.004, 0.006], HAIR = [0.85, 0.05, 0.015], NOSE = [0.9, 0.01, 0.02], TOOTH = [0.86, 0.74, 0.46], GOLD = [0.75, 0.42, 0.1];
/** The height of a rounded thing, `d` from its outline (less than 0 inside), which reaches `h` once it is `r` in. */
const swell = (d, r, h) => (d >= 0 ? 0 : h * Math.sqrt(1 - (1 - Math.min(1, -d / r)) ** 2));

/** What goes round the edge of both sides: a rim, and a ring of beads inside it. */
function border(x, y, r, s) {
  const a = Math.atan2(y, x), n = 60, q = ((a / TAU) * n + n) % 1, bx = (q - 0.5) * (TAU / n) * 0.905, bead = Math.hypot(bx, r - 0.905) - 0.036;
  s.h += 0.045 * smooth(0.945, 0.965, r) * (1 - 0.7 * smooth(0.985, 1, r)) + 0.022 * smooth(0.012, 0, Math.abs(r - 0.852)); if (bead < 0) { s.h += swell(bead, 0.036, 0.032); s.c = GOLD; } if (r > 0.95 || Math.abs(r - 0.852) < 0.008) s.c = [0.55, 0.015, 0.02];
}

export function front(x, y) {
  const r = Math.hypot(x, y), s = { h: 0, c: RED, m: 0.85, g: 0 }; border(x, y, r, s);
  if (r < 0.845) { const k = Math.cos(Math.atan2(y - 0.05, x) * 16); s.h += 0.01 * smooth(-0.12, 0.12, k); s.c = k > 0 ? RED : DEEP; s.m = 0.8; }
  const put = (d, w, h, c, m = 0.12, g = 0, low = 0) => { if (d >= 0) return; const up = low + swell(d, w, h); if (up > s.h) Object.assign(s, { h: up, c, m, g }); };
  // the sheet: a round head, wider to the hem, which hangs in folds and does not reach the ground
  const hem = -0.6 + 0.055 * Math.cos(x * 27) - 0.12 * x * x, w = y > 0.12 ? Math.sqrt(Math.max(0, 0.36 ** 2 - (y - 0.12) ** 2)) : mix(0.36, 0.5, smooth(0.12, -0.62, y)), sheet = y > 0.12 ? Math.hypot(x, y - 0.12) - 0.36 : Math.max(Math.abs(x) - w, hem - y), folds = 0.016 * Math.cos(x * 27) * smooth(-0.22, -0.5, y);
  put(sheet, 0.26, 0.12, BONE, 0.08, 0.5); if (sheet < 0 && s.c === BONE) { s.h += folds; s.g = 0.35 + 0.4 * smooth(-0.1, -0.6, y); }
  // hair, in tufts on both sides, and a hat too small for him
  for (const [hx, hy, q] of [[0.43, 0.2, 0.125], [0.47, 0.04, 0.105], [0.37, 0.35, 0.105], [0.55, 0.16, 0.08], [0.5, 0.31, 0.075]]) { const d = Math.hypot(Math.abs(x) - hx, y - hy), curl = 0.009 * Math.sin(d * 95 + 4 * Math.atan2(y - hy, Math.abs(x) - hx)); put(d - q, q, 0.1 + curl, HAIR, 0.35); }
  { const t = clamp((y - 0.42) / 0.33), mid = 0.05 + 0.07 * t, half = 0.17 * (1 - t) + 0.006; if (y > 0.42 - 0.03 * Math.cos(x * 9) && y < 0.75) put(Math.abs(x - mid) - half, 0.16, 0.12, Math.sin(y * 62 + x * 12) > 0 ? INK : BONE, 0.2, 0, 0.03); put(Math.hypot(x - 0.12, y - 0.76) - 0.055, 0.055, 0.1, NOSE, 0.1, 0.1, 0.03); }
  // the ruff
  { const u = Math.abs(x), yy = -0.235 - 0.1 * Math.cos(x * 3.2) + 0.07, f = Math.abs(Math.sin(x * 21)); put(Math.max(Math.abs(y - yy) - (0.055 + 0.022 * f), u - 0.43), 0.06, 0.05 + 0.03 * f, f < 0.25 ? HAIR : BONE, 0.1, 0.25, 0.1); }
  if (s.c !== BONE && sheet > 0) return s;
  // the face: long empty eyes with a painted diamond through each, a nose, and far too many teeth
  const ex = Math.abs(x) - 0.14, eye = Math.hypot(ex / 0.074, (y - 0.17) / 0.105) - 1, mark = Math.abs(ex) / 0.03 + Math.abs(y - 0.17) / 0.215 - 1;
  if (mark < 0) { s.c = NOSE; s.g = 0; s.h -= 0.006; } if (eye < 0.18) { s.h -= 0.075 * smooth(0.18, -0.35, eye); if (eye < 0) { s.c = INK; s.g = 0; const p = Math.hypot(ex, y - 0.15); if (p < 0.017) { s.c = [1, 0.12, 0.04]; s.g = 3; } } }
  const top = -0.055 + 1.35 * x * x, low = -0.185 + 2.7 * x * x, lip = Math.max(y - top, low - y);
  if (Math.abs(x) < 0.31) { if (lip < 0.018 && lip > 0) { s.c = NOSE; s.g = 0; s.h += 0.012; } else if (lip <= 0) { const mid = (top + low) / 2 + 0.006 * Math.sin(x * 60), gap = Math.abs(((x / 0.043 + 50.5) % 1) - 0.5), fang = Math.min(1 - 2 * gap, Math.abs(y - mid) / 0.014); s.g = 0; if (fang > 0.24) { s.c = TOOTH; s.h -= 0.004 + 0.016 * smooth(0.6, 0.24, fang); } else { s.c = INK; s.h -= 0.03; } } }
  const nose = Math.hypot(x, y - 0.035) - 0.083; if (nose < 0) Object.assign(s, { h: s.h + swell(nose, 0.083, 0.095), c: NOSE, m: 0.05, g: 0.12 });
  return s;
}

/** The other side: a spiral, like the tent of a circus seen from above, or like water going down. */
export function back(x, y) {
  const r = Math.hypot(x, y), s = { h: 0, c: RED, m: 0.85, g: 0 }; border(x, y, r, s); if (r > 0.845) return s;
  const k = Math.cos(Math.atan2(y, x) * 5 + 9 * Math.log(r + 0.06)), pale = k > 0; s.h += 0.04 * smooth(-0.35, 0.35, k) * smooth(0.02, 0.12, r); s.c = pale ? BONE : DEEP; s.m = pale ? 0.1 : 0.8; s.g = pale ? 0.12 : 0;
  const hub = r - 0.1; if (hub < 0) Object.assign(s, { h: 0.03 + swell(hub, 0.1, 0.09), c: NOSE, m: 0.05, g: 0.1 }); return s;
}

/** Draws a side as three pictures, `size` across: `colour`, `normal` (in the token's own space) and `stuff` (blue: metal; green: a third of the glow). Slow: tools/draw-token.html does it once, for public/models/token. */
export function draw(side, size, sub = 3) {
  const f = side === 'back' ? back : front, sign = side === 'back' ? -1 : 1, H = new Float32Array(size * size), out = ['colour', 'normal', 'stuff'].map(() => new Uint8ClampedArray(size * size * 4)), srgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let h = 0, m = 0, g = 0; const c = [0, 0, 0]; for (let a = 0; a < sub * sub; a++) { let x = ((i + ((a % sub) + 0.5) / sub) / size) * 2 - 1, y = 1 - ((j + (Math.floor(a / sub) + 0.5) / sub) / size) * 2; const r = Math.hypot(x, y); if (r > 0.999) { x *= 0.999 / r; y *= 0.999 / r; } const s = f(x, y); h += s.h; m += s.m; g += s.g; for (let k = 0; k < 3; k++) c[k] += s.c[k]; }
    const n = sub * sub, q = (j * size + i) * 4; H[j * size + i] = h / n; for (let k = 0; k < 3; k++) out[0][q + k] = srgb(c[k] / n); out[2][q + 2] = (255 * m) / n; out[2][q + 1] = (85 * g) / n; for (const o of out) o[q + 3] = 255;
  }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const at = (a, b) => H[Math.min(size - 1, Math.max(0, b)) * size + Math.min(size - 1, Math.max(0, a))], k = size / 4, nx = -(at(i + 1, j) - at(i - 1, j)) * k, ny = (at(i, j + 1) - at(i, j - 1)) * k, l = Math.hypot(nx, ny, 1), q = (j * size + i) * 4; out[1][q] = 127.5 + (127.5 * nx * sign) / l; out[1][q + 1] = 127.5 + (127.5 * ny) / l; out[1][q + 2] = 127.5 + (127.5 * sign) / l; }
  return { colour: out[0], normal: out[1], stuff: out[2] };
}

/** `pictures(name)`: a texture of public/models/token. `fine`: 1 for a close look, less for a phone. */
export function redToken(pictures, fine = 1) {
  const group = new THREE.Group(), THICK = 0.07, rings = Math.round(230 * fine), n = Math.round(512 * fine), wake = { value: 1 }, made = [];
  const side = (f, sign, name) => {
    const N = (rings + 1) * (n + 1), pos = new Float32Array(N * 3), uv = new Float32Array(N * 2), flat = new Float32Array(N * 3), index = new Uint32Array(rings * n * 6), e = 0.003; let v = 0, q = 0;
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= n; i++, v++) { const r = j / rings, a = ((i % n) / n) * TAU, x = r * Math.cos(a), y = r * Math.sin(a), k = Math.min(1, (0.999 - e) / Math.max(r, 1e-6)), h = (f(x * k + e, y * k).h + f(x * k - e, y * k + e).h + f(x * k - e, y * k - e).h) / 3; pos.set([x * sign, y, sign * (THICK + h)], v * 3); uv.set([x / 2 + 0.5, y / 2 + 0.5], v * 2); flat[v * 3 + 2] = sign; }
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; index.set([a, b, b + 1, a, b + 1, a + 1], q); q += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(flat, 3)); g.setIndex(new THREE.BufferAttribute(index, 1));
    const map = pictures(`${name}-colour`), stuff = pictures(`${name}-stuff`), m = new THREE.MeshPhysicalMaterial({ map, metalnessMap: stuff, metalness: 1, normalMap: pictures(`${name}-normal`), normalMapType: THREE.ObjectSpaceNormalMap, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.14 }); map.colorSpace = THREE.SRGBColorSpace;
    m.onBeforeCompile = (s) => { s.uniforms.uWake = wake; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWake;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * texture2D(metalnessMap, vMetalnessMapUv).g * 3. * uWake;'); };
    made.push(m, map, stuff, m.normalMap); group.add(new THREE.Mesh(g, m));
  };
  side(front, 1, 'front'); side(back, -1, 'back');
  { // the edge, with grooves all the way round
    const m = 1200, e = 0.012, rows = [-THICK - 0.02, -THICK, THICK, THICK + 0.02], pos = [], col = [], index = []; for (const [j, z] of rows.entries()) for (let i = 0; i <= m; i++) { const a = (i / m) * TAU, r = j % 3 ? 1.006 - (i % 6 < 3 ? e : 0) : 1; pos.push(r * Math.cos(a), r * Math.sin(a), z); col.push(...(i % 6 < 3 ? DEEP : [0.5, 0.012, 0.02])); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; index.push(a, a + 1, b + 1, a, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); const steel = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9, clearcoat: 0.6, clearcoatRoughness: 0.14 }); made.push(steel); group.add(new THREE.Mesh(g, steel));
  }
  return { group, wake, dispose() { group.traverse((o) => o.geometry?.dispose()); for (const m of made) m.dispose(); } };
}
