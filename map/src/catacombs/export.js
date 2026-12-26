import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

/** For the ending films: a room as a .glb with ordinary materials. Used by the lab only; no part of the game. */
export async function toGlb(place, stuffs) {
  const made = new Map(), out = new THREE.Scene(), shapes = new Map(), M = new THREE.Matrix4(), C = new THREE.Color();
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); f(d.data); x.putImageData(d, 0, 0); return c; };
  const texture = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.userData.mimeType = 'image/jpeg'; return t; };
  const read = async (target, i, n) => { const b = new Uint8Array(n * n * 4); await stuffs.renderer.readRenderTargetPixelsAsync(target, 0, 0, n, n, b, undefined, i); return b; };
  const lean = (b) => (d) => { for (let i = 0; i < b.length; i += 4) { const x = b[i] / 127.5 - 1, y = b[i + 1] / 127.5 - 1; d[i] = b[i]; d[i + 1] = b[i + 1]; d[i + 2] = Math.sqrt(Math.max(0, 1 - x * x - y * y)) * 127.5 + 127.5; d[i + 3] = 255; } };
  const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255;
  async function plain(m) {
    if (made.has(m)) return made.get(m); const o = new THREE.MeshStandardMaterial({ name: m.name, vertexColors: !!m.vertexColors, side: m.side, roughness: m.roughness ?? 0.6, metalness: 0, transparent: m.transparent, opacity: m.opacity, color: m.color?.clone() }), k = stuffs.kept.get(m.name);
    if (k?.target) { const n = stuffs.size, a = await read(k.target, 0, n), b = await read(k.target, 1, n), hole = m.alphaTest > 0; o.map = texture(canvas(n, n, (d) => { for (let i = 0; i < a.length; i++) d[i] = i % 4 === 3 ? (hole ? a[i] : 255) : a[i]; }), true); if (hole) { delete o.map.userData.mimeType; o.alphaTest = 0.5; } o.normalMap = texture(canvas(n, n, lean(b))); o.metalnessMap = o.roughnessMap = texture(canvas(n, n, (d) => { for (let i = 0; i < b.length; i += 4) { d[i] = 255; d[i + 1] = b[i + 2]; d[i + 2] = b[i + 3]; d[i + 3] = 255; } })); o.metalness = 1; o.roughness = 1; }
    else if (k?.map) { const im = k.map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); o.map = texture(c, true); o.map.flipY = true; o.roughness = 0.65; }
    else if (m.userData.lit) { o.emissive.setScalar(1); o.emissiveIntensity = 1; o.color.setScalar(0); o.name = `lit:${m.name}`; }
    else if (m.metalness && m.normalMap === stuffs.metal) o.metalness = 1; made.set(m, o); return o;
  }
  const shape = (g, tint) => { const key = `${g.uuid}|${tint || ''}`; if (shapes.has(key)) return shapes.get(key); const o = new THREE.BufferGeometry(), n = g.attributes.position.count; o.setAttribute('position', g.attributes.position); const nor = new Float32Array(n * 3), col = new Float32Array(n * 3), N = g.attributes.normal, K = g.attributes.color; for (let i = 0; i < n; i++) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), l = Math.hypot(x, y, z) || 1; nor.set([x / l, y / l, z / l], i * 3); if (K) col.set([K.getX(i), K.getY(i), K.getZ(i)].map((v, j) => v * (tint ? tint[j] : 1)), i * 3); } o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (g.attributes.uv) o.setAttribute('uv', g.attributes.uv); if (K) o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setIndex(g.index); shapes.set(key, o); return o; };
  const list = []; place.group.updateMatrixWorld(true); const seen = (o) => { for (let p = o; p && p !== place.group.parent; p = p.parent) if (!p.visible) return false; return true; };
  place.group.traverse((o) => { if (o.isMesh && seen(o) && !o.userData.figure) list.push(o); });
  for (const o of list) {
    if (o.name === 'water') { const g = new THREE.BufferGeometry(), n = o.geometry.attributes.position.count; g.setAttribute('position', o.geometry.attributes.position); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(o.geometry.index); const w = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'water', color: 0x0c3a40, roughness: 0.05, transparent: true, opacity: 0.6 })); w.name = 'water'; w.applyMatrix4(o.matrixWorld); out.add(w); continue; }
    if (!stuffs.kept.has(o.material.name) || !o.geometry.attributes.normal) continue; const m = await plain(o.material);
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); let t = null; if (o.instanceColor) { o.getColorAt(i, C); t = [C.r, C.g, C.b].map((v) => +v.toFixed(2)); if (t.every((v) => v === 1)) t = null; } const e = new THREE.Mesh(shape(o.geometry, t), m); e.name = o.name; e.applyMatrix4(M); out.add(e); }
    else { const e = new THREE.Mesh(shape(o.geometry), m); e.name = o.name || o.material.name; e.applyMatrix4(o.matrixWorld); out.add(e); }
  }
  const glb = await new GLTFExporter().parseAsync(out, { binary: true, maxTextureSize: 2048 }), k = place.kit, r = place.at, n3 = (v) => +v.toFixed(3), at = (p) => ({ x: n3(p.x), y: n3(p.y), z: n3(p.z) });
  return { glb, about: { style: r.style, w: n3(r.w), d: n3(r.d), h: r.h, doors: r.doors.map((d) => ({ x: n3(d.x), z: n3(d.z), wide: 2, high: 2.9 })), statue: k.statues[0] && { ...at(k.statues[0]), ry: n3(k.statues[0].ry), model: k.statues[0].kind === 'pool' ? 'statue-pool.glb' : 'statue.glb' }, vial: k.vial && at(k.vial), lamps: k.lamps.map((l) => ({ ...at(l), colour: l.colour, power: l.power, reach: l.reach })), flames: k.flames.map((f) => ({ ...at(f), size: n3(f.s) })), sky: place.mood.sky, key: place.mood.key } };
}
