import * as THREE from 'three';
import { ROOM_LAYER, lit } from '../fx/pub.js';

const MOST = 120, TAU = Math.PI * 2, { sin, cos, random } = Math, within = (a, b) => a + random() * (b - a);

/** What can fly about: the picture on each piece (a cell of the sheet), its colours, its width in metres, and whether it shines by itself. */
const RUST = ['#b4541c', '#d68a24', '#8c3b17', '#7d7a2a', '#c9a13a'], PALE = ['#efe6d2', '#e4d6b8', '#f6f0e2'], PARTY = ['#ff3d8b', '#ffd23d', '#38d6ff', '#8b5cff', '#5dff8f'];
export const KINDS = {
  leaves: ['leaf', RUST, 0.075], feathers: ['feather', ['#d9cdb6', '#8b7355', '#f2ead9'], 0.1], 'crow feathers': ['feather', ['#15151c', '#22222e'], 0.12], pages: ['page', PALE, 0.13], cards: ['card', ['#ffffff'], 0.085], letters: ['letters', ['#ffd98a', '#ffb45a'], 0.08, 'glow'], numbers: ['numbers', ['#e9c66a', '#f4e2b0'], 0.09],
  petals: ['petal', ['#e9b7c0', '#f5e6e6', '#c9677c'], 0.045], 'dark petals': ['petal', ['#35122f', '#5a1a48', '#1c0c1c'], 0.05], moths: ['moth', ['#9c8a6c', '#6d5d48', '#c8b894'], 0.075, 'flap'], 'white moths': ['moth', ['#f4efe4', '#d9d5cc'], 0.085, 'flap'], shavings: ['curl', ['#d9ad6c', '#c4924e'], 0.07], straw: ['strip', ['#c9a350', '#a5813a'], 0.09], ribbons: ['strip', ['#0b0a0e', '#1d1424'], 0.2], threads: ['strip', PARTY, 0.1],
  sausages: ['sausage', ['#a4452f', '#8a3423'], 0.12], eyes: ['eye', ['#ffffff'], 0.055], dice: ['die', ['#f3ead6', '#e8d9b4'], 0.045], counters: ['disc', PARTY, 0.035], coins: ['disc', ['#d9a441', '#b8792a'], 0.035], mats: ['mat', ['#e4d6b8', '#a33a2a', '#2e5a44'], 0.09], cogs: ['cog', ['#d6a441', '#b98a3a', '#8f9399'], 0.035], nails: ['strip', ['#a9adb2'], 0.03], crumbs: ['disc', ['#c98f4a', '#e3bd84'], 0.012], foam: ['ring', ['#fff6e0'], 0.03], tears: ['ring', ['#a8d8ff'], 0.03], jet: ['cog', ['#15131c'], 0.03], pepper: ['disc', ['#1c1712', '#4a3f33'], 0.008], confetti: ['mat', PARTY, 0.03], snow: ['soft', ['#dfeaff'], 0.025],
  powder: ['soft', ['#c9bda4', '#a99c84'], 0.16, 'cloud'], smoke: ['soft', ['#8d8a90', '#6b6970'], 0.22, 'cloud'], steam: ['soft', ['#c9c6c0'], 0.2, 'cloud'],
  bubbles: ['ring', ['#7fe3c8', '#8fb8ff', '#d79bff'], 0.045, 'glow'], 'gold bubbles': ['ring', ['#ffd27a', '#ffb347'], 0.035, 'glow'], 'neon bubbles': ['ring', PARTY, 0.05, 'glow'], sparks: ['soft', ['#ffb347', '#ff7a2a', '#ffe08a'], 0.022, 'glow'], embers: ['soft', ['#ff8a3a', '#ffc46a'], 0.035, 'glow'], spores: ['soft', ['#7dff5a', '#c6ff7a'], 0.04, 'glow'], notes: ['notes', PARTY, 0.12, 'glow'], stars: ['star', ['#ffe08a', '#fff4c8'], 0.06, 'glow'], glitter: ['star', PARTY, 0.03, 'glow'],
};
const CELLS = ['leaf', 'feather', 'page', 'card', 'letters', 'numbers', 'petal', 'moth', 'curl', 'strip', 'sausage', 'eye', 'die', 'disc', 'mat', 'cog', 'ring', 'soft', 'notes', 'star'], MANY = { card: 4, letters: 4, numbers: 4, notes: 2 }; // some have several pictures side by side in their cell
const TILE = 128, ROW = 8, ROWS = 4;

/** Where each picture is on the sheet, as [column, row], several for some. */
const SHEET = (() => { const out = {}; let n = 0; for (const c of CELLS) out[c] = Array.from({ length: MANY[c] || 1 }, () => [n % ROW, Math.floor(n++ / ROW)]); return out; })();

function sheet() {
  const c = document.createElement('canvas'); c.width = TILE * ROW; c.height = TILE * ROWS; const g = c.getContext('2d'), W = '#fff', G = '#8a8a8a';
  const blob = (pts, fill = W) => { g.beginPath(); pts.forEach(([x, y, a, b], i) => (i ? g.quadraticCurveTo(a, b, x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); }, text = (s, size, fill = W, font = 'Georgia, serif') => { g.fillStyle = fill; g.font = `bold ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 4); }, round = (r, fill, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); }, box = (w, h, fill, r = 6) => { g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.fillStyle = fill; g.fill(); };
  const line = (pts, w, stroke = W) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = stroke; g.lineCap = 'round'; g.stroke(); };
  const draw = {
    leaf: () => { blob([[0, -56], [0, 50, 58, 0], [0, -56, -58, 0]]); line([[0, -48], [0, 60]], 3, G); for (const y of [-20, 0, 20]) for (const e of [-1, 1]) line([[0, y + 10], [e * 20, y - 6]], 2, G); },
    feather: () => { blob([[0, -60], [0, 46, 34, -4], [0, -60, -34, -4]]); line([[0, -56], [0, 62]], 4, G); for (let i = 0; i < 5; i++) line([[(i % 2 ? 8 : -8), -20 + i * 14], [(i % 2 ? 24 : -24), -34 + i * 14]], 2, '#666'); }, page: () => { box(92, 118, W, 2); for (let i = 0; i < 9; i++) line([[-34, -44 + i * 11], [i % 4 === 3 ? 6 : 34, -44 + i * 11]], 3, '#77706a'); },
    card: (i) => { box(84, 118, W); const red = i % 2; text('♠♥♣♦'[i], 64, red ? '#c0182a' : '#14141c', 'serif'); g.font = 'bold 22px Georgia'; g.fillText('A7KQ'[i], -28, -42); }, letters: (i) => text('Neqz'[i], 112), numbers: (i) => text(['XII', 'IV', 'IX', '7'][i], i === 3 ? 100 : 58),
    petal: () => blob([[0, -54], [0, 54, 60, 30], [0, -54, -60, 30]]), moth: () => { for (const e of [-1, 1]) { blob([[0, 0], [e * 58, -40, e * 14, -52], [e * 34, 12, e * 62, 4], [0, 0, e * 12, 12]]); blob([[0, 6], [e * 34, 46, e * 40, 14], [0, 18, e * 8, 44]], '#d0d0d0'); round(7, G, e * 38, -16); } line([[0, -14], [0, 26]], 9, '#555'); },
    curl: () => { g.beginPath(); for (let a = 0; a < 11; a += 0.2) g.lineTo(cos(a) * (12 + a * 4), sin(a) * (12 + a * 4)); g.lineWidth = 13; g.strokeStyle = W; g.stroke(); }, strip: () => { g.beginPath(); for (let x = -58; x <= 58; x += 4) g.lineTo(x, sin(x * 0.07) * 9); g.lineWidth = 9; g.strokeStyle = W; g.stroke(); }, sausage: () => { g.beginPath(); g.arc(0, -64, 80, 0.8, 2.34); g.lineWidth = 32; g.lineCap = 'round'; g.strokeStyle = W; g.stroke(); g.beginPath(); g.arc(0, -70, 80, 0.95, 2.2); g.lineWidth = 5; g.strokeStyle = '#fff8'; g.stroke(); },
    eye: () => { round(58, '#f4efe6'); round(27, '#3d7a4c'); round(13, '#060606'); round(6, '#fff', -9, -10); }, die: () => { box(104, 104, W, 16); for (const [x, y] of [[-28, -28], [28, -28], [0, 0], [-28, 28], [28, 28]]) round(10, '#1a1414', x, y); }, disc: () => { round(58, W); round(42, '#d8d8d8'); round(36, W); }, mat: () => { box(108, 108, W, 14); g.lineWidth = 5; g.strokeStyle = '#999'; g.strokeRect(-40, -40, 80, 80); }, cog: () => { for (let i = 0; i < 10; i++) { g.save(); g.rotate((i * TAU) / 10); g.fillStyle = W; g.fillRect(-9, -60, 18, 26); g.restore(); } round(44, W); g.globalCompositeOperation = 'destination-out'; round(16, W); g.globalCompositeOperation = 'source-over'; },
    ring: () => { round(56, '#ffffff30'); g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.lineWidth = 7; g.strokeStyle = W; g.stroke(); round(9, W, -20, -22); }, soft: () => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 62); r.addColorStop(0, '#ffffffff'); r.addColorStop(0.35, '#ffffff99'); r.addColorStop(1, '#ffffff00'); round(62, r); }, notes: (i) => text('♪♫'[i], 104, W, 'serif'), star: () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - TAU / 4, r = i % 2 ? 20 : 60; g.lineTo(cos(a) * r, sin(a) * r); } g.fillStyle = W; g.fill(); },
  };
  for (const [name, cells] of Object.entries(SHEET)) cells.forEach(([x, y], i) => { g.save(); g.translate((x + 0.5) * TILE, (y + 0.5) * TILE); draw[name](i); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const q = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color();

/** How pieces move. `p` is a piece, with its start `p.x0..`, and `a` its age in seconds; `r` is a number of its own between 0 and 1. */
const HOW = {
  swirl: { life: [4.5, 7], start: (p) => { p.r = 0.12 + 0.95 * random() ** 1.6; p.w = within(1.2, 2.3); p.up = within(-0.05, 0.75); }, move: (p, a) => { const k = Math.min(1, a / 1.2), f = p.a + a * p.w; p.x = p.x0 + (cos(f) * p.r + p.ox) * k; p.z = p.z0 + (sin(f) * p.r + p.oz) * k; p.y = p.y0 + sin(Math.min(1, a / p.life * 1.15) * Math.PI) * p.up + sin(f * 2.3) * 0.08; } },
  orbit: { life: [6, 9], start: (p) => { p.r = within(0.2, 0.8); p.w = within(0.8, 2.2) * (random() < 0.5 ? -1 : 1); p.up = within(-0.1, 0.6); }, move: (p, a) => { const k = Math.min(1, a / 1.5), f = p.a + a * p.w; p.x = p.x0 + (cos(f) * p.r + p.ox + sin(a * 1.7 + p.s * 9) * 0.18) * k; p.z = p.z0 + (sin(f * 0.9) * p.r + p.oz) * k; p.y = p.y0 + (p.up + sin(a * 2.3 + p.s * 20) * 0.16) * k; } },
  rise: { life: [2.4, 4.5], late: 1.2, start: (p) => { p.w = within(0.25, 0.6); }, move: (p, a) => { p.x = p.x0 + (p.sx * 0.12) + sin(a * 2.6 + p.s * 12) * 0.07 * (1 + a * 0.4); p.z = p.z0 + (p.sz * 0.12) + cos(a * 2.2 + p.s * 17) * 0.07 * (1 + a * 0.4); p.y = p.y0 + a * p.w; } },
  fall: { life: [3.5, 5.5], late: 1.5, start: (p) => { p.w = within(0.3, 0.55); }, move: (p, a, floor) => { p.x = p.x0 + p.sx * 0.6 + sin(a * 2.4 + p.s * 12) * 0.12; p.z = p.z0 + p.sz * 0.6 + cos(a * 2 + p.s * 15) * 0.12; p.y = Math.max(floor + 0.015, p.y0 - a * p.w); p.down = p.y <= floor + 0.02; } },
  burst: { life: [2.8, 4.5], start: (p) => { p.v = within(0.6, 1.9); p.up = within(0.8, 2.4); }, move: (p, a, floor, heavy) => { const d = (1 - Math.exp(-a * 1.6)) / 1.6, g = heavy ? 3.4 : 1.4; p.x = p.x0 + (p.sx * p.v + p.ox) * d; p.z = p.z0 + (p.sz * p.v + p.oz) * d; p.y = Math.max(floor + 0.015, p.y0 + p.up * d - (g * a * a) / 2 / (1 + a * 0.5)); p.down = p.y <= floor + 0.02; } },
  juggle: { life: [3.6, 3.6], start: (p) => { p.r = within(0.08, 0.3); p.w = within(0.55, 0.75); }, move: (p, a) => { const n = a / p.w + p.s, k = n % 1; p.x = p.x0 + cos(p.a + Math.floor(n) * 2.4) * p.r * (k * 2 - 1) + p.ox * 0.4; p.z = p.z0 + sin(p.a + Math.floor(n) * 2.4) * p.r * (k * 2 - 1) + p.oz * 0.4; p.y = p.y0 + 4 * k * (1 - k) * (0.35 + p.s * 0.3); } },
};
const NUMBER = { swirl: 45, orbit: 22, rise: 34, fall: 46, burst: 50, juggle: 14 };

/** 'crow feathers fall 30' as { kind, how, n }. */
export function readFx(text) { const w = text.split(' '), n = /^\d+$/.test(w.at(-1)) ? +w.pop() : 0, how = w.pop(), kind = w.join(' '); if (!KINDS[kind] || !HOW[how]) throw new Error(`No such thing in the air: ${text}`); return { kind, how, n: Math.min(MOST, n || (KINDS[kind][3] === 'cloud' ? 16 : NUMBER[how])) }; }

/** The leaves, sparks and feathers that fly up when something in a shop or a pub is touched. */
export class TouchView {
  constructor(scene, { renderer, camera } = {}) { Object.assign(this, { scene, renderer, camera }); this.group = new THREE.Group(); this.group.name = 'touches'; scene.add(this.group); this.free = []; this.on = []; }

  /** Made the first time you step into such a room. */
  ready() {
    if (this.map) return; this.map = sheet(); const plane = new THREE.PlaneGeometry(1, 1), cut = (mat) => { const own = mat.onBeforeCompile, key = mat.customProgramCacheKey(); mat.onBeforeCompile = (sh, r) => { own?.call(mat, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCell; varying float vFade;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (vec2(uv.x, uv.y) + vec2(aCell.x, ${ROWS - 1}. - aCell.y)) / vec2(${ROW}., ${ROWS}.); vFade = aCell.z;`); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;'); }; mat.customProgramCacheKey = () => `${key}-touch`; return mat; };
    const map = this.map; this.mats = {
      solid: cut(lit(new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 }))),
      cloud: cut(lit(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1 }))),
      glow: cut(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: new THREE.Color().setScalar(2.4) })),
    };
    for (let i = 0; i < 3; i++) { const g = plane.clone(), cell = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); cell.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aCell', cell); const o = new THREE.InstancedMesh(g, this.mats.solid, MOST); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); o.frustumCulled = false; o.visible = false; o.layers.set(ROOM_LAYER); this.group.add(o); this.free.push({ o, cell, bits: [] }); }
  }

  /** `at`: where from, in town metres; `eye`: where you are, so that it comes out towards you; `floor`: how high the floor is there. */
  begin(fx, at, eye, floor) {
    this.ready(); const { kind, how, n } = readFx(fx), [pic, colours, size, way] = KINDS[kind], set = this.free.shift() || this.on.shift(), cells = SHEET[pic], h = HOW[how], dx = eye.x - at.x, dz = eye.z - at.z, d = Math.hypot(dx, dz) || 1;
    Object.assign(set, { h, floor, age: 0, way, heavy: size < 0.05 && way !== 'glow' }); set.o.material = this.mats[way === 'glow' || way === 'cloud' ? way : 'solid']; set.o.renderOrder = way === 'glow' || way === 'cloud' ? 4 : 0;
    set.bits = Array.from({ length: n }, (_, i) => { const a = random() * TAU, r = Math.sqrt(random()), p = { x0: at.x, y0: at.y, z0: at.z, a, s: random(), sx: cos(a) * r, sz: sin(a) * r, ox: (dx / d) * Math.min(0.55, d * 0.45), oz: (dz / d) * Math.min(0.55, d * 0.45), size: size * within(0.75, 1.25), life: within(...h.life), wait: random() * (h.late || 0.35), spin: within(-3, 3), tilt: random() * TAU }; h.start(p); tint.set(colours[i % colours.length]); set.o.setColorAt(i, tint); const [cx, cy] = cells[i % cells.length]; set.cell.setXYZ(i, cx, cy, 1); return p; });
    set.o.count = n; set.o.visible = true; set.o.instanceColor.needsUpdate = true; this.on.push(set); this.update(0, eye);
  }

  /** All gone, when you leave the room. */
  clear() { for (const set of this.on.splice(0)) { set.o.visible = false; this.free.push(set); } }

  update(dt, eye) {
    for (const set of [...this.on]) {
      set.age += dt; let left = 0; set.bits.forEach((p, i) => {
        const a = set.age - p.wait, k = a < 0 ? 0 : Math.min(1, a / 0.35) * Math.min(1, Math.max(0, (p.life - a) / 0.8)); if (a < p.life) left++; if (k <= 0) { m.makeScale(0, 0, 0); set.o.setMatrixAt(i, m); return; }
        set.h.move(p, a, set.floor, set.heavy); const cloud = set.way === 'cloud', flat = set.way === 'glow' || cloud, face = Math.atan2(eye.x - p.x, eye.z - p.z);
        if (p.down) e.set(-Math.PI / 2, 0, p.tilt, 'YXZ'); else if (flat) e.set(0, face, cloud ? p.tilt + a * p.spin * 0.1 : sin(a * 2 + p.tilt) * 0.3, 'YXZ'); else if (set.way === 'flap') e.set(-0.7, p.tilt + a * p.spin * 0.6, sin(a * 3) * 0.4, 'YXZ'); else e.set(p.tilt + a * p.spin, face + p.tilt + a * p.spin * 0.7, a * p.spin * 0.5, 'YXZ');
        const w = p.size * (cloud ? 0.6 + a * 0.9 : k), beat = set.way === 'flap' ? 0.25 + 0.75 * Math.abs(sin(a * 17 + p.s * 9)) : 1; m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e), s.set(w * beat, w, w)); set.o.setMatrixAt(i, m); set.cell.setZ(i, cloud ? k * 0.3 : flat ? k : 1);
      });
      set.o.instanceMatrix.needsUpdate = true; set.cell.needsUpdate = true; if (!left) { set.o.visible = false; this.on.splice(this.on.indexOf(set), 1); this.free.push(set); }
    }
  }
}
