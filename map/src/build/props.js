import * as THREE from 'three';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { frameAt, still } from './batch.js';
import { WALLS } from '../world/layout.js';
import { onLine } from '../world/line.js';
import { rng } from '../world/rng.js';
import { weatherise } from '../fx/materials.js';
import { SAVED, either } from '../world/saved.js';
import { most, picture, shrunk } from './pictures.js';

/** Faded painted lettering, packed into one texture. */
export function signAtlas(names, key = 'sign', rowH = 96) {
  const W = 1024, f = rowH / 96, tall = names.length * rowH, c = document.createElement('canvas');
  c.width = W; c.height = tall;
  const g = c.getContext('2d', { willReadFrequently: true }), map = new Map(), r = rng(5);
  names.forEach((n, i) => {
    const y = i * rowH, plate = key === 'plates' || /(STREET|SQUARE|LANE)$/.test(n);
    if (plate) { g.fillStyle = '#d9d6c8'; g.fillRect(0, y, W, rowH - 4); g.strokeStyle = '#111'; g.lineWidth = 5; }
    g.font = plate ? `bold ${62 * f}px Georgia, serif` : `700 ${72 * f}px Georgia, "Times New Roman", serif`;
    g.textBaseline = 'middle'; g.textAlign = 'center';
    const w = Math.min(W - 20, g.measureText(n).width + (plate ? 60 : 24) * f);
    if (plate) { g.clearRect(w, y, W, rowH); g.strokeRect(5, y + 5, w - 10, rowH - 14); g.fillStyle = '#16150f'; } else g.fillStyle = r.pick(either(['#d8c48a', '#e4dcc6', '#c9b27a'], ['#ffe9a8', '#fffaf0', '#ffdf8a']));
    g.fillText(n, w / 2, y + rowH / 2 - 2, w - 16);
    map.set(n, { w, h: rowH - 4, uv: [[0, 1 - (y + rowH - 4) / tall], [w / W, 1 - (y + rowH - 4) / tall], [w / W, 1 - y / tall], [0, 1 - y / tall]] });
  });
  // flaking paint
  const im = g.getImageData(0, 0, W, names.length * rowH), d = im.data;
  const n1 = new Float32Array(130 * 260).map(() => r());
  for (let y = 0; y < im.height; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4; if (!d[o + 3]) continue;
    const a = n1[((y >> 3) % 260) * 130 + (x >> 3)] * 0.6 + n1[((y >> 1) % 250) * 130 + ((x >> 1) % 130)] * 0.4;
    if (SAVED) continue; if (a > 0.68) d[o + 3] = 0; else { const k = 0.65 + a * 0.4; d[o] *= k; d[o + 1] *= k; d[o + 2] *= k; }
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(most(true) < Infinity ? shrunk(c, 0.7) : c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  map.material = weatherise(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, roughness: 0.8, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }), { key: 'sign' });
  return map;
}

/** K6 telephone kiosk: a listed one stands outside the Market House. */
export function kiosk(b, x, y, z, a, physics) {
  const S = 0.92, H = 2.1;
  b.frame(frameAt(x, y, z, Math.cos(a), Math.sin(a)));
  b.box('concrete', 0, 0.02, 0, S + 0.06, 0.12, S + 0.06, null, [0.6, 0.6, 0.6]);
  for (const u of [-1, 1]) for (const w of [-1, 1]) b.box('red', u * (S / 2 - 0.05), H / 2 + 0.06, w * (S / 2 - 0.05), 0.1, H, 0.1);
  for (let s = 0; s < 4; s++) {
    b.frame(frameAt(x, y, z, Math.cos(a + (s * Math.PI) / 2), Math.sin(a + (s * Math.PI) / 2)));
    const f = S / 2 - 0.05, back = s === 2;
    b.box('red', 0, 0.2, f, S - 0.18, 0.28, 0.05); b.box('red', 0, H, f, S - 0.18, 0.12, 0.06);
    if (back) { b.box('red', 0, 1.1, f, S - 0.18, 1.8, 0.04); } else {
      for (const u of [-0.24, 0.24]) b.box('red', u, 1.15, f, 0.022, 1.65, 0.035);
      for (let i = 0; i <= 8; i++) b.box('red', 0, 0.34 + i * 0.2, f, S - 0.18, 0.022, 0.035);
      for (let i = 0; i < 8; i++) if (SAVED || (i * 5 + s) % 6) b.quad('glass', [-0.24, 0.34 + i * 0.2, f], [0.24, 0.34 + i * 0.2, f], [0.24, 0.54 + i * 0.2, f], [-0.24, 0.54 + i * 0.2, f]);
    }
    b.box('red', 0, H + 0.2, f + 0.02, S, 0.28, 0.08); b.box('opal', 0, H + 0.2, f + 0.066, 0.62, 0.13, 0.012);
    b.quad('red', [-S / 2, H + 0.34, S / 2], [S / 2, H + 0.34, S / 2], [0.12, H + 0.56, 0.12], [-0.12, H + 0.56, 0.12]);
  }
  b.box('red', 0, H + 0.55, 0, 0.26, 0.03, 0.26);
  b.box('iron', 0, 1.25, -0.3, 0.36, 0.7, 0.14); // the telephone
  b.beam('iron', [0.12, 1.15, -0.2], [0.2, 0.5, 0.05], 0.02); b.box('iron', 0.2, 0.45, 0.05, 0.06, 0.2, 0.05, [0.2, 0, 0.3]);
  physics.addBox({ x, z, hx: 0.5, hz: 0.5, y0: y - 1, y1: y + 2.6, seeThrough: true });
}

/** Wrought-iron seat that rings the tree in the square. */
export function ringSeat(b, x, y, z, physics) {
  b.frame(frameAt(x, y, z, 1, 0));
  const n = 16;
  for (let i = 0; i < n; i++) {
    if (i === 5 && !SAVED) continue;
    const a = (i / n) * Math.PI * 2, c = ((i + 1) / n) * Math.PI * 2, p = (t, r, h) => [Math.cos(t) * r, h, Math.sin(t) * r];
    for (const r of [0.62, 0.72, 0.82, 0.92]) b.beam('iron', p(a, r, 0.45), p(c, r, 0.45), 0.035, 0.012);
    for (const h of [0.62, 0.78, 0.92]) b.beam('iron', p(a, 0.56, h), p(c, 0.56, h), 0.018, 0.018);
    if (i % 2 === 0) { b.beam('iron', p(a, 0.56, 0), p(a, 0.56, 0.94), 0.025); b.beam('iron', p(a, 0.92, 0), p(a, 0.92, 0.45), 0.025); b.beam('iron', p(a, 0.56, 0.44), p(a, 0.94, 0.44), 0.02); }
  }
  physics.addBox({ x, z, hx: 0.8, hz: 0.8, y0: y - 1, y1: y + 0.95, seeThrough: true });
}

export function boundaryWalls(b, terrain, physics) {
  const r = rng(12);
  for (const w of WALLS) for (let i = 1; i < w.pts.length; i++) {
    const [ax, az] = w.pts[i - 1], [bx, bz] = w.pts[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, n = Math.ceil(len / 1.6);
    // a wall stops short of any road, path or railway it would cross, and no stub is left standing between two gaps
    const stands = Array.from({ length: n }, (_, k) => [0, 0.25, 0.5, 0.75, 1].every((f) => { const u = ((k + f) * len) / n; const x = ax + dx * u, z = az + dz * u; return terrain.offWays(x, z) && !onLine(x, z); }));
    for (let k = 0, from = 0; k <= n; k++) if (!stands[k]) { if (k - from < 3 && k - from < n) stands.fill(false, from, k); from = k + 1; }
    for (let k = 0; k < n; k++) {
      const bumps = [r(), r(), r()]; if (!stands[k]) continue;
      const u = ((k + 0.5) * len) / n, x = ax + dx * u, z = az + dz * u, y = terrain.height(x, z), collapsed = !SAVED && w.gap && Math.abs(k / n - w.gap) < 0.05;
      const h = collapsed ? 0.4 + bumps[0] * 0.4 : w.h + bumps[1] * 0.08 - 0.05;
      b.frame(frameAt(x, y, z, dx, dz));
      b.box('brick', 0, h / 2 - 0.5, 0, len / n + 0.01, h + 1, 0.24, null, [0.8, 0.78, 0.76]);
      if (!collapsed) b.box('concrete', 0, h + 0.04, 0, len / n + 0.02, 0.08, 0.34, [0, 0, bumps[2] * 0.04 - 0.02], [0.75, 0.75, 0.73]);
      physics.addBox({ x, z, dx, dz, hx: len / n / 2, hz: 0.14, y0: y - 2, y1: y + h });
    }
  }
}

/** Bytes from base64. The browser's own way where it has one: these files are megabytes long, and unpacked while you walk. */
export function bytes(text) { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text); const s = atob(text), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }

/**
 * Rebuild a binary glTF from a packed model (see tools/pack_models.py). The
 * loader would fetch() the embedded data, which strict pages do not allow.
 */
async function glb(doc) {
  const [head, text] = doc.buffers[0].uri.split(','); let bin = bytes(text);
  if (/;deflate;/.test(head)) bin = new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); // squeezed when the site was built (vite.config.js)
  delete doc.buffers[0].uri;
  const json = new TextEncoder().encode(JSON.stringify(doc)), pad = (n) => (n + 3) & ~3, jl = pad(json.length), bl = pad(bin.length);
  const out = new Uint8Array(28 + jl + bl), v = new DataView(out.buffer);
  [0x46546c67, 2, out.length, jl, 0x4e4f534a].forEach((n, i) => v.setUint32(i * 4, n, true));
  out.fill(0x20, 20, 20 + jl); out.set(json, 20);
  v.setUint32(20 + jl, bl, true); v.setUint32(24 + jl, 0x004e4942, true); out.set(bin, 28 + jl);
  return out.buffer;
}

/** Pictures that travel inside the model file. */
const inside = (parser) => ({
  name: 'pictures-inside',
  async loadTexture(i) {
    const { json } = parser, t = json.textures[i], im = json.images[t.source]; if (!im?.webp) return parser.loadTexture(i); const w = json.samplers?.[t.sampler] || {}, wrap = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping };
    const colour = (json.materials || []).some((m) => m.pbrMetallicRoughness?.baseColorTexture?.index === i || m.emissiveTexture?.index === i), out = await picture(new Blob([bytes(im.webp)], { type: 'image/webp' }), { colour }); out.flipY = false; out.wrapS = wrap[w.wrapS] || THREE.RepeatWrapping; out.wrapT = wrap[w.wrapT] || THREE.RepeatWrapping; out.minFilter = THREE.LinearMipmapLinearFilter; parser.associations.set(out, { textures: i }); return out;
  },
});

const get = async (url) => { const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`); return res.json(); };
const sheaves = {}; // files of pictures that several models share, tied together when the site was built (vite.config.js)
const sheaf = (url) => (sheaves[url] ??= get(url).catch((e) => { delete sheaves[url]; throw e; }));

/** A corner whose normal has been rounded away to nothing shines like a star, so it gets one that points up. */
export function upright(g) { const n = g.attributes.normal; if (n) for (let i = 0; i < n.count; i++) if (!n.getX(i) && !n.getY(i) && !n.getZ(i)) n.setXYZ(i, 0, 1, 0); return g; }

/** Fetch and unpack one model: its scene and any movements. */
export async function packed(dir, file) {
  const doc = await get(dir + file); if (doc.sheaf) { const all = await sheaf(dir + doc.sheaf); for (const im of doc.images || []) if (all[im.uri]) { im.webp = all[im.uri]; delete im.uri; } for (const t of doc.textures || []) { t.source ??= t.extensions?.EXT_texture_webp?.source; delete t.extensions; } delete doc.sheaf; }
  const got = await new GLTFLoader().register(inside).setMeshoptDecoder(MeshoptDecoder).parseAsync(await glb(doc), dir); got.scene.traverse((o) => { if (o.isMesh) upright(o.geometry); }); return got;
}

/** Throw a fetched model away: its shapes, bones and pictures. The materials are left to the browser, so that the card keeps the shaders, which are slow to build, for the next time. */
export function scrap(body) {
  body.traverse((o) => { o.geometry?.dispose(); o.skeleton?.dispose(); for (const m of [o.material].flat()) if (m) for (const t of Object.values(m)) if (t?.isTexture) t.dispose(); });
}

export async function models(base, onStep) {
  const out = {};
  await Promise.all(['street_lamp_01', 'covered_car', 'old_tyre', 'fern_02', 'dry_branches_medium_01'].map(async (n) => {
    const { scene } = await packed(`${base}models/${n}/`, `${n}_1k.json`);
    scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (!o.material.transparent) weatherise(o.material, { key: n }); } });
    out[n] = scene; onStep();
  }));
  return out;
}

/** An iron street lamp. Fills in the parts of `L` that flicker. */
export function ironLamp(m, L) {
  const r = rng(Math.floor(L.x * 13 + L.z * 7) >>> 0), o = m.street_lamp_01.clone(); let bulb, glass;
  o.position.set(L.x, L.y - 0.03, L.z); o.rotation.set(r.range(-0.02, 0.02), r() * 6, L.glow === 'dead' && !SAVED ? 0.09 : r.range(-0.02, 0.02));
  o.traverse((q) => { if (/bulb/.test(q.material?.name)) bulb = q; if (/glass/.test(q.material?.name)) { glass = q; q.castShadow = false; } });
  bulb.material = new THREE.MeshBasicMaterial({ color: SAVED ? 0x9a958a : 0x000000 }); bulb.castShadow = false;
  glass.material = glass.material.clone(); glass.material.emissive = new THREE.Color(SAVED ? 0x000000 : 0xffa04a);
  Object.assign(L, { bulb, glass }); return o;
}

const sheets = new Map(), SHEET = [[2.6, 3.4, 4.4], [4.2, 3.9, 3.2], [4.4, 2.3, 2.0], [2.7, 3.8, 2.7]];
/** Clean, bright car covers for the saved town, in four colours. */
const sheet = (was, i) => { const k = was.uuid + i; if (!sheets.has(k)) { const m = was.clone(); m.onBeforeCompile = was.onBeforeCompile; m.customProgramCacheKey = was.customProgramCacheKey; m.color.setRGB(...SHEET[i]); sheets.set(k, m); } return sheets.get(k); };
export function car(m, terrain, c) {
  const o = m.covered_car.clone(), dx = Math.sin(c.a), dz = Math.cos(c.a), f = terrain.height(c.x + dx * 1.3, c.z + dz * 1.3), k = terrain.height(c.x - dx * 1.3, c.z - dz * 1.3);
  o.position.set(c.x, (f + k) / 2 - 0.04, c.z); o.rotation.set(Math.atan2(k - f, 2.6), c.a, 0, 'YXZ'); if (SAVED) o.traverse((q) => { if (q.isMesh) q.material = sheet(q.material, (c.x * 7 + c.z * 3) & 3); }); return o;
}

/** Debris round the square and churchyard. `add(object, x, z, radius)` puts each piece in the scene. */
export function debris(add, m, terrain) {
  if (SAVED) return; // swept up
  const r = rng(404);
  const drop = (n, x, z, s, tilt = 0, up = 0) => { const o = m[n].clone(); o.position.set(x, terrain.height(x, z) + up, z); o.scale.setScalar(s); o.rotation.set(tilt, r() * 6, 0); add(still(o), x, z, -1); };
  drop('old_tyre', 12, -5.8, 1, Math.PI / 2, 0.09); drop('old_tyre', 11.6, -5.5, 1, Math.PI / 2 - 0.15, 0.24);
  for (const [x, z] of [[13.4, 0.4], [16.5, 1.2], [-9, 7.4], [9.4, 7.1], [-13.4, 4.8], [-8.6, -20], [21.6, 6], [19, -1], [90, -75.5], [84.6, -84], [97, -90], [76.5, -100], [73, -118], [110.5, -106.5], [121, -112], [105, -148], [91.6, -148], [-70.6, -19], [-101, -109], [-126, -152], [-157, -217], [-128, -222], [188, -108.5]]) drop('fern_02', x - 0.5, z - 0.5, r.range(0.7, 1.15));
  for (const [x, z] of [[7.6, 4.2], [14.2, -1.5], [-7.4, 6.4], [2, 9.4], [18, 6], [97, -79], [126, -104], [70, -124], [-131, -170], [-103, -112], [196, -110.5], [-184, -262]]) drop('dry_branches_medium_01', x, z, r.range(0.8, 1.4));
}
