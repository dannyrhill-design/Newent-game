import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { rng } from '../world/rng.js';
import { weatherise } from '../fx/materials.js';
import { CHURCHYARD } from '../world/layout.js';
import { inPoly } from '../world/town.js';
import { inside, pathDistance } from './church.js';
import { SETTS } from './ground.js';
import { SAVED, either } from '../world/saved.js';

export function canvas(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function leafPath(g, s) { // five-lobed ivy leaf
  g.beginPath(); g.moveTo(0, s * 0.5);
  for (const [x, y, cx, cy] of [[-0.5, 0.18, -0.2, 0.42], [-0.32, -0.02, -0.4, 0.05], [-0.42, -0.3, -0.42, -0.12], [-0.14, -0.22, -0.24, -0.24], [0, -0.55, -0.08, -0.4], [0.14, -0.22, 0.08, -0.4], [0.42, -0.3, 0.24, -0.24], [0.32, -0.02, 0.42, -0.12], [0.5, 0.18, 0.4, 0.05], [0, 0.5, 0.2, 0.42]]) g.quadraticCurveTo(cx * s, cy * s, x * s, y * s);
  g.closePath();
}

const LEAFIER = [2.2, 4.2, 1.5]; // dull leaves turned to green ones, as the sunshine reaches them
/** Ivy climbing the given wall areas, thicker towards the ground. */
let ivyLook;
export function ivyMat() {
  const r = rng(77);
  return (ivyLook ??= leafy( canvas(256, (g, S) => {
    for (let i = 0; i < 15; i++) {
      g.save(); g.translate(r.range(0.16, 0.84) * S, r.range(0.16, 0.84) * S); g.rotate(r() * 6.3);
      const s = r.range(0.2, 0.33) * S, k = r.range(0.5, 1); leafPath(g, s);
      g.fillStyle = SAVED ? `rgb(${62 * k + 20},${124 * k + 24},${36 * k + 8})` : `rgb(${38 * k + 14},${62 * k + 14},${26 * k + 8})`; g.fill();
      g.strokeStyle = `rgba(150,170,110,.45)`; g.lineWidth = 1.4;
      for (const a of [0, 0.75, -0.75, 1.6, -1.6]) { g.beginPath(); g.moveTo(0, s * 0.4); g.lineTo(Math.sin(a) * s * 0.42, s * 0.1 - Math.cos(a) * s * 0.52); g.stroke(); }
      g.restore();
    }
  }), 0.92, false, { fresh: LEAFIER }));
}

export function ivy(regions, scale = 1) {
  const look = ivyMat();
  const list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (const v of regions) {
    const t = rng(v.seed), from = v.from ?? 0, stems = Math.max(2, Math.round(v.w * 0.75)), tall = Array.from({ length: stems }, () => ({ x: t() * v.w, h: from + (v.h - from) * Math.min(1, v.amount * t.range(0.45, 1.5)), s: t.range(0.35, 1.0), bend: t.range(-0.5, 0.5) }));
    const n = Math.round(v.w * (v.h - from) * v.amount * 38 * scale);
    for (let i = 0; i < n; i++) {
      const k = tall[Math.floor(t() * stems)], u = 1 - Math.pow(t(), 0.75), y = from + (k.h - from) * u;
      const x = k.x + k.bend * u * 1.5 + (t() + t() - 1) * k.s * (1.5 - u * 0.9);
      if (x < -0.1 || x > v.w + 0.1) continue;
      if (v.open.some((o) => x > o.x0 + 0.08 && x < o.x1 - 0.08 && y > o.y0 + 0.05 && y < o.y1 - 0.05) && t() < 0.93) continue;
      const over = v.z > 0.2 && y < 2.8;
      p.set(x, y, (over ? 0.03 : v.z) + 0.05 + t() * 0.13); s.setScalar(t.range(0.2, 0.42));
      m.compose(p, q.setFromEuler(e.set(t.range(-0.75, 0.1), t.range(-0.6, 0.6), t() * 6.3)), s).premultiply(v.m);
      list.push(m.clone(), c.setHSL(0.27 + t() * 0.06, 0.25, t.range(0.2, 0.5)).clone());
    }
  }
  return list.length ? instances(new THREE.PlaneGeometry(1, 1), look, list) : null;
}

const leafy = (map, roughness, upright, more) => weatherise(new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness }), { key: upright ? 'blade' : 'leaf', porous: 0.3, ...more },
  // grass is lit from above whichever side of the blade you see
  (s) => { if (upright) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); sunlit(s); });

/** Sunshine coming through leaves, so that no tree is black from underneath. Nothing by moonlight. */
export function sunlit(s) { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.30, .30, .24)${SAVED ? '' : ' * mend_'};`); }

export function instances(geo, mat, list) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length / 2);
  for (let i = 0; i < list.length; i += 2) { mesh.setMatrixAt(i / 2, list[i]); mesh.setColorAt(i / 2, list[i + 1]); }
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.own = 'instances'; mesh.matrixAutoUpdate = false; mesh.computeBoundingSphere();
  return mesh;
}

/** Bare winter trees, grown from a few seeds. Returns a function that makes the meshes for one patch of them. */
export function treeKit(terrain, barkMap, renderer) {
  const mat = weatherise(new THREE.MeshStandardMaterial({ map: barkMap.map, normalMap: barkMap.normalMap, normalScale: new THREE.Vector2(1.3, 1.3), color: SAVED ? 0xd0c0a8 : 0x9a9084, roughness: 0.95 }), { key: 'bark', porous: 0.9, fresh: [1.9, 1.85, 1.65] });
  const grow = (light) => [3, 11, 23, 42, 57, 71].map((seed, kind) => { // `light`: the same trees without their finest twigs, for a distance
    const r = rng(seed), pos = [], nor = [], uv = [], idx = [], tips = [];
    const limb = (a, dir, len, r0, depth) => {
      const segs = [6, 4, 3, 2, 1][depth], sides = [9, 6, 4, 3, 3][depth];
      const drawn = !light || depth < 4; let p = a.clone(), d = dir.clone(), base = pos.length / 3;
      const r1 = r0 * (depth === 0 ? 0.55 : 0.4), kids = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs, rad = r0 + (r1 - r0) * t + (depth === 0 && i === 0 ? r0 * 0.7 : 0);
        const x = new THREE.Vector3(1, 0.3, 0.2).cross(d).normalize(), z = x.clone().cross(d).normalize();
        if (drawn) for (let s = 0; s <= sides; s++) { const g = (s / sides) * Math.PI * 2, n = x.clone().multiplyScalar(Math.cos(g)).addScaledVector(z, Math.sin(g)); pos.push(p.x + n.x * rad, p.y + n.y * rad, p.z + n.z * rad); nor.push(n.x, n.y, n.z); uv.push(s / sides, (t * len) / 1.2); }
        if (i < segs) {
          if (drawn) for (let s = 0; s < sides; s++) { const o = base + i * (sides + 1) + s; idx.push(o, o + sides + 1, o + 1, o + 1, o + sides + 1, o + sides + 2); }
          p.addScaledVector(d, len / segs); const k = 0.16 + depth * 0.05;
          d.add(new THREE.Vector3(r.range(-k, k), r.range(-0.02, depth > 1 ? 0.16 : 0.08), r.range(-k, k))).normalize();
          if (depth ? t > 0.1 : t > 0.45) kids.push([p.clone(), d.clone(), rad]);
        }
      }
      if (depth >= 2) tips.push(p.clone());
      if (depth >= 4) return;
      for (const [q, dd, rad] of kids) for (let c = 0; c < (depth === 1 || depth === 3 ? 2 : 1 + (depth === 0)); c++) {
        if (r.chance(0.12)) continue;
        const nd = dd.clone().add(new THREE.Vector3(r.range(-1, 1), r.range(-0.1, 0.35), r.range(-1, 1)).multiplyScalar(1.15)).normalize();
        limb(q, nd, len * r.range(0.5, 0.78), rad * r.range(0.4, 0.62), depth + 1);
      }
      limb(p, d, len * 0.6, r1, depth + 1);
    };
    if (kind < 4) limb(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(r.range(-0.1, 0.1), 1, r.range(-0.1, 0.1)).normalize(), 3.6, 0.23, 0);
    else for (let i = 0; i < 4; i++) { const a = i * 1.57 + r.range(-0.5, 0.5), k = r.range(0.12, 0.42); limb(new THREE.Vector3(Math.cos(a) * 0.17, -0.25, Math.sin(a) * 0.17), new THREE.Vector3(Math.cos(a) * k, 1, Math.sin(a) * k).normalize(), r.range(3.6, 5.2), r.range(0.1, 0.17), 1); } // an alder: several stems from one stool
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.userData.crown = () => (g.userData.made ??= crown(tips, kind, light));
    return g;
  });
  const full = grow(false), sparse = grow(true), white = new THREE.Color(1, 1, 1), cards = renderer && portraits(renderer, sparse);
  /** `tier`: 0 for trees close by, 1 without their finest twigs, 2 as pictures on crossed cards for a distance. */
  const make = (spots, tier = 0, only) => {
    const variants = tier === 2 && cards ? cards.shapes : tier ? sparse : full, lists = variants.map(() => []);
    for (const [x, z, s, o] of spots) {
      const r = rng(Math.floor(x * 31 + z * 977) >>> 0), y = terrain.height(x, z), pick = r.int(0, 3), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.3, 0));
      if (o) q.premultiply(tilt(o));
      lists[o?.kind === 'alder' ? 4 + (pick % 2) : pick].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)), white);
    }
    const wood = only ? [] : lists.map((l, i) => l.length && instances(variants[i], tier === 2 && cards ? cards.material : mat, l));
    if ((SAVED || only) && !(tier === 2 && cards)) lists.forEach((l, i) => l.length && wood.push(instances(variants[i].userData.crown(), foliage(), l))); return wood.filter(Boolean);
  };
  /** Only the leaves of these trees, which come out as the sunshine reaches them. */
  make.leaves = (spots) => make(spots, 1, true); return make;
}

/** A sprig of leaves on a card, pale so that each tree can colour its own; shared by every tree in the saved town. */
let sprig;
export const foliage = () => (sprig ??= (() => {
  const r = rng(19), map = canvas(256, (g, S) => { for (let i = 0; i < 64; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.4 * S, k = r.range(0.62, 1), l = r.range(24, 38); g.save(); g.translate(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d); g.rotate(r() * 6.283); g.fillStyle = `rgb(${255 * k},${255 * k},${255 * k})`; g.beginPath(); g.moveTo(0, -l / 2); g.quadraticCurveTo(l * 0.42, 0, 0, l / 2); g.quadraticCurveTo(-l * 0.42, 0, 0, -l / 2); g.fill(); g.restore(); } });
  const m = leafy(map, 0.8, true, { budding: true }); m.vertexColors = true; return m;
})());

const CROWNS = [[0.26, 0.42, 0.07], [0.20, 0.36, 0.06], [0.92, 0.50, 0.62], [0.34, 0.46, 0.08], [0.24, 0.40, 0.09], [0.30, 0.44, 0.10]]; // the third is a cherry, in blossom
/** The leaves of one tree: cards round the ends of its branches, lit as if the crown were one round thing. */
export function crown(tips, kind, light) {
  const r = rng(400 + kind), P = [], N = [], U = [], C = [], n = light ? 230 : 620, mid = tips.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(tips.length), size = light ? 1.5 : 1.0;
  for (let i = 0; i < n; i++) {
    const t = tips[Math.floor(r() * tips.length)], c = new THREE.Vector3(t.x + r.range(-0.35, 0.35), t.y + r.range(-0.3, 0.35), t.z + r.range(-0.35, 0.35)), out = c.clone().sub(mid), far = Math.min(1, out.length() / 4.5), k = (0.5 + 0.5 * far) * r.range(0.8, 1.2);
    const a = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize(), b = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).cross(a).normalize(), s = size * r.range(0.75, 1.2) / 2; out.y += 1.6; out.normalize();
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(c.x + (a.x * u + b.x * v) * s, c.y + (a.y * u + b.y * v) * s, c.z + (a.z * u + b.z * v) * s); N.push(out.x, out.y, out.z); U.push((u + 1) / 2, (v + 1) / 2); C.push(...CROWNS[kind].map((q) => q * k)); }
  }
  const g = new THREE.BufferGeometry(); for (const [name, d, w] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(d, w)); return g;
}

/** Pictures of each tree from two sides, and crossed cards to put them on: a wood of these costs next to nothing. */
function portraits(renderer, shapes) {
  const W = 512, H = 640, target = new THREE.WebGLRenderTarget(W * shapes.length, H * 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4, samples: 4 }), scene = new THREE.Scene(), half = 6, tall = 15;
  const mesh = new THREE.Mesh(shapes[0], new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 vN, vP; void main(){ vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vN, vP; void main(){ vec3 n = normalize(vN); gl_FragColor = vec4(mix(vec3(.085, .066, .048) * (.65 + .35 * n.x) * (.75 + .25 * sin(vP.y * 23.)), vec3(.34, .37, .43), .62 * smoothstep(.35, .85, n.y)), 1.); }' })), eye = new THREE.OrthographicCamera(-half, half, tall, 0, 0.1, 60); scene.add(mesh); mesh.frustumCulled = false;
  const bark = mesh.material, leaves = SAVED ? new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: foliage().map } }, vertexShader: 'attribute vec3 color; varying vec3 vC, vN; varying vec2 vU; void main(){ vC = color; vN = normal; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; varying vec3 vC, vN; varying vec2 vU; void main(){ vec4 t = texture2D(map, vU); if (t.a < .4) discard; gl_FragColor = vec4(t.rgb * vC * (.62 + .38 * normalize(vN).y), 1.); }' }) : null;
  const auto = renderer.autoClear, colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(); renderer.setRenderTarget(target); renderer.setClearColor(0x15110d, 0); renderer.clear(); renderer.autoClear = false;
  const cells = shapes.map((g, i) => [0, 1].map((side) => { mesh.geometry = g; eye.position.set(side ? 30 : 0, 0, side ? 0 : 30); eye.lookAt(0, 0, 0); eye.updateMatrixWorld(true); target.viewport.set(i * W, side * H, W, H); target.scissor.copy(target.viewport); target.scissorTest = true; renderer.setRenderTarget(target); renderer.render(scene, eye); if (SAVED) { mesh.geometry = g.userData.crown(); mesh.material = leaves; renderer.render(scene, eye); mesh.material = bark; } return [i / shapes.length, side / 2]; }));
  // only the finished picture is kept: what it was painted on, to have smooth edges, takes eight times the room
  const kept = new THREE.WebGLRenderTarget(target.width, target.height, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4, depthBuffer: false }), copy = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: target.texture } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 vU; void main(){ gl_FragColor = textureLod(t, vU, 0.); }' }));
  renderer.setRenderTarget(kept); copy.render(renderer); copy.material.dispose(); copy.dispose(); target.dispose();
  renderer.setRenderTarget(null); renderer.autoClear = auto; renderer.setClearColor(colour, alpha); mesh.material.dispose();
  const geo = cells.map((sides) => { const p = [], u = [], n = []; sides.forEach(([u0, v0], side) => { for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(side ? 0 : a * half, b * tall, side ? -a * half : 0); u.push(u0 + (a + 1) / 2 / shapes.length, v0 + b / 2); n.push(0, 1, 0); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; });
  const material = weatherise(new THREE.MeshStandardMaterial({ map: kept.texture, alphaTest: 0.22, side: THREE.DoubleSide, roughness: 1 }), { key: 'treecard', porous: 0, snow: 0 }, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <alphatest_fragment>', 'diffuseColor.rgb /= max(diffuseColor.a, .2);\n#include <alphatest_fragment>'); });
  return { shapes: geo, material };
}

/** Leaning over by `lx`, `lz` radians. */
export const tilt = ({ lx, lz }) => { const a = Math.hypot(lx, lz); return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(lz / (a || 1), 0, -lx / (a || 1)), a); };

/** Yews and cypresses, dark cones of drooping sprays, and hedges cut from the same stuff. */
export function evergreenKit(terrain) {
  const r = rng(61), map = canvas(512, (g, S) => {
    for (let i = 0; i < 34; i++) { // sprays hanging down, each from its own height
      const x = (0.5 + (r() + r() - 1) * 0.36) * S, from = r.range(0.03, 0.42) * S, l = r.range(0.35, 0.9) * (S * 0.94 - from), bend = r.range(-0.2, 0.2) * S;
      for (let k = 0; k < 24; k++) { const t = k / 24, px = x + bend * t * t, py = from + t * l, w = (1 - t * 0.7) * 44, q = r.range(0.6, 1.2); g.strokeStyle = SAVED ? `rgb(${66 * q},${98 * q},${54 * q})` : `rgb(${34 * q},${50 * q},${34 * q})`; g.lineWidth = 3.4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * w, py + w * 0.8); g.stroke(); } }
    }
  });
  const pos = [], nor = [], uv = [], n = 420;
  for (let i = 0; i < n; i++) {
    const t = Math.pow(r(), 0.8), a = r() * 6.283, rad = 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.12 + t * 0.88)), 0.7) * r.range(0.72, 1), c = Math.cos(a), s = Math.sin(a), y = 0.05 + t * 0.95, w = 0.21 * (1.25 - t * 0.85), h = 0.17 * (1.15 - t * 0.35), roll = r.range(-0.7, 0.7), turn = r.range(-0.5, 0.5);
    const ux = -Math.sin(a + turn), uz = Math.cos(a + turn), P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [c * (rad + v * 0.06) + ux * (u + v * roll) * w, y - v * h + u * roll * h * 0.5, s * (rad + v * 0.06) + uz * (u + v * roll) * w]);
    for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(...P[k]); nor.push(c * 0.85, 0.5, s * 0.85); uv.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 0 : 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mat = leafy(map, 0.95, false, { fresh: LEAFIER }), white = new THREE.Color(1, 1, 1);
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), place = (x, y, z, a, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(0, a, 0)), new THREE.Vector3(sx, sy, sz));
  // a hedge panel: sprays over the faces and top of a 1 m block
  const hp = [], hn = [], hu = [];
  for (let i = 0; i < 90; i++) {
    const top = i < 22, s = i % 2 ? 1 : -1, x = r.range(-0.55, 0.55), y = top ? r.range(0.9, 1.04) : r.range(0.12, 1), z = top ? r.range(-0.4, 0.4) : s * r.range(0.3, 0.46), w = 0.17, h = 0.24, lean = top ? 0.16 : 0.05, turn = r.range(-0.7, 0.7), roll = r.range(-0.9, 0.9), cr = Math.cos(roll), sr = Math.sin(roll);
    const P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => { const a = u * w, d = -v * h, p = a * cr - d * sr, q = a * sr + d * cr; return [x + Math.cos(turn) * p, y + q + 0.06, z + Math.sin(turn) * p + s * v * lean]; });
    for (const k of [0, 2, 1, 0, 3, 2]) { hp.push(...P[k]); hn.push(0, top ? 0.9 : 0.4, top ? 0.3 * s : 0.9 * s); hu.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 0 : 1); }
  }
  const hedge = new THREE.BufferGeometry(); hedge.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hedge.setAttribute('normal', new THREE.Float32BufferAttribute(hn, 3)); hedge.setAttribute('uv', new THREE.Float32BufferAttribute(hu, 2));
  const core = new THREE.BoxGeometry(1.02, 0.92, 0.56).translate(0, 0.44, 0), dark = weatherise(new THREE.MeshStandardMaterial({ color: either(0x0b100a, 0x1a3414), roughness: 1 }), { key: 'core', fresh: [3, 10, 3] });
  return {
    trees: (spots) => { const l = []; for (const [x, z, h, w] of spots) l.push(place(x, terrain.height(x, z) - 0.2, z, (x * 7 + z * 3) % 6.3, w, h, w), white); return l.length ? [instances(geo, mat, l)] : []; },
    hedges: (spots) => { const l = []; for (const q of spots) { const t = rng(q.seed); l.push(place(q.x, q.y - 0.1, q.z, -Math.atan2(q.dz, q.dx) + t.range(-0.05, 0.05), q.w * t.range(1, 1.08), q.h * t.range(0.9, 1.12), t.range(0.9, 1.3)), new THREE.Color().setHSL(0.3, 0.1, t.range(0.45, 0.85))); } return l.length ? [instances(hedge, mat, l), instances(core, dark, l)] : []; },
  };
}

const PETAL = [0x9c9c98, 0xb88a24, 0xe07c9e, 0x8a7ce0, 0x9c9c98, 0xe0583e];
/** Small flowers on a card, white where the petals are so that each patch can have its own colour. */
export function posies() {
  const r = rng(83), map = canvas(256, (g, S) => { for (let i = 0; i < 15; i++) { const x = r.range(0.12, 0.88) * S, y = r.range(0.08, 0.6) * S, k = r.range(12, 19); g.strokeStyle = '#4c7a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, (y + S) / 2, S / 2 + (x - S / 2) * 0.7, S); g.stroke(); g.fillStyle = '#5a8c30'; g.beginPath(); g.ellipse(x + 8, (y + S) / 2, 5, 26, 0.4, 0, 6.3); g.fill(); g.fillStyle = '#fff'; for (let p = 0; p < 6; p++) { const a = p * 1.047 + i; g.beginPath(); g.ellipse(x + Math.cos(a) * k * 0.6, y + Math.sin(a) * k * 0.6, k * 0.62, k * 0.4, a, 0, 6.3); g.fill(); } g.fillStyle = '#e8b21c'; g.beginPath(); g.arc(x, y, k * 0.36, 0, 6.3); g.fill(); } });
  return leafy(map, 0.9, true);
}

/** Fallen leaves in drifts and dead grass pushing through the edges of the paving, one 32 m patch at a time. */
export function litterKit(terrain, physics, scale) {
  let r;
  r = rng(31); const m = new THREE.Matrix4(), c = new THREE.Color(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), P = 32;
  const leaf = canvas(64, (g, S) => { g.translate(S / 2, S / 2); g.fillStyle = '#9a7a50'; leafPath(g, S * 0.95); g.fill(); g.strokeStyle = 'rgba(50,30,10,.6)'; g.beginPath(); g.moveTo(0, S * 0.45); g.lineTo(0, -S * 0.45); g.stroke(); });
  const geo = new THREE.PlaneGeometry(1, 1, 2, 2); geo.rotateX(-Math.PI / 2);
  const gp = geo.attributes.position; for (let i = 0; i < gp.count; i++) gp.setY(i, (gp.getX(i) ** 2 + gp.getZ(i) ** 2) * 0.55); geo.computeVertexNormals();
  const blades = canvas(256, (g, S) => { g.lineCap = 'round'; for (let i = 0; i < 15; i++) { const x = (0.5 + (r() + r() - 1) * 0.13) * S, k = r.range(0.4, 1.15), top = Math.pow(r(), 1.5) * 0.62 * S + 0.03 * S, to = Math.min(S * 0.97, Math.max(S * 0.03, x + (r() + r() - 1) * (S - top) * 0.62)), w = r.range(3.4, 6.2), droop = r.chance(0.3) ? r.range(8, 34) : 0; g.fillStyle = SAVED ? `rgb(${104 * k},${150 * k},${50 * k})` : `rgb(${124 * k},${114 * k},${68 * k})`; g.beginPath(); g.moveTo(x - w, S); g.quadraticCurveTo(x - w * 0.6, (S + top) / 2 - 12, to, top + droop); g.quadraticCurveTo(x + w * 0.8, (S + top) / 2 - 6, x + w, S); g.fill(); } });
  const tuft = new THREE.BufferGeometry(), TP = [], U = [], N = [];
  for (const a of [0, 1.05, 2.1]) { const x = Math.cos(a) / 2, z = Math.sin(a) / 2; for (const [k, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { TP.push(x * k, y, z * k); U.push((k + 1) / 2, y); N.push(0, 1, 0); } }
  tuft.setAttribute('position', new THREE.Float32BufferAttribute(TP, 3)); tuft.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const leafMat = leafy(leaf, 0.7, false, { gone: true }), tuftMat = leafy(blades, 0.9, true, { fresh: [0.95, 2.3, 0.7] }), hue = () => c.setHSL(r.range(0.12, 0.2), 0.25, either(r.range(0.35, 0.75), r.range(0.65, 0.95))).clone();
  const posy = SAVED ? posies() : null;
  /** Steps through the patch whose corner is (i, j) * 32 m, a little at a time; ends with its [leaves, tufts]. */
  return function* (i, j) {
    r = rng((i * 7919 + j * 104729 + 31) >>> 0); const leaves = [], tufts = [], cut = [], own = r; let n; // `cut`: 1 for the weeds in the paving, which the sunshine clears away
    const grass = (x, z, k) => { m.compose(v.set(x, terrain.height(x, z) - 0.02, z), q.setFromEuler(e.set(0, r() * 6.3, 0)), s.set(k, k * r.range(0.9, 1.6), k)); const c = hue(); if (SAVED && swept(x, z)) return; if (!terrain.decked?.(x, z)) tufts.push(m.clone(), c), !SAVED && cut.push(swept(x, z) ? 1 : 0); };
    /** One tussock with smaller ones round it, so nothing grows in polka dots. */
    const tussock = (x, z, k) => { if (terrain.paved?.(x, z)) return; if (SAVED) k *= 0.45; grass(x, z, k); for (let n = r.int(1, 5); n > 0; n--) { const a = r() * 6.3, d = k * r.range(0.25, 0.8), u = x + Math.cos(a) * d, w = z + Math.sin(a) * d; if (terrain.roadEdge(u, w) > 0.3 && !(terrain.trailLines?.distance(u, w) < 0.1)) grass(u, w, k * r.range(0.35, 0.8)); } };
    const swept = (x, z) => terrain.roadEdge(x, z) < 3.5 || terrain.paved?.(x, z) || inPoly(SETTS, x, z); // no weeds in the paving once the town is saved
    const water = (x, z) => terrain.streamLines.distance(x, z) < 1 || terrain.data.lakes.some((l) => Math.abs(l.pts[0][0] - x) < 400 && inPoly(l.pts, x, z));
    for (n = 0; n < 900 * scale; n++) {
      if (n % 150 === 149) { yield; r = own; }
      const x = (i + r()) * P, z = (j + r()) * P, ed = terrain.roadEdge(x, z);
      if ((Math.abs(ed) > 0.5 && r.chance(0.6)) || physics.blocked(x, z) || (terrain.trailLines?.distance(x, z) < 0.1 && r.chance(0.8))) continue;
      if (posy) { // no fallen leaves in the saved town: wild flowers in the grass, in drifts
        if (swept(x, z) || terrain.decked?.(x, z) || terrain.pathLines.distance(x, z) < 0.6 || terrain.trailLines?.distance(x, z) < 0.5 || water(x, z) || Math.sin(x * 0.31 + 2 * Math.sin(z * 0.17)) + Math.sin(z * 0.27) < 0.2) continue;
        const k = r.range(0.16, 0.34); m.compose(v.set(x, terrain.height(x, z) - 0.01, z), q.setFromEuler(e.set(0, r() * 6.3, 0)), s.set(k * 1.4, k, k * 1.4)); leaves.push(m.clone(), c.set(PETAL[Math.floor(Math.abs(Math.sin(x * 0.23) + Math.sin(z * 0.19 + 1)) * 2.9 + r() * 1.6) % PETAL.length]).clone()); continue;
      }
      m.compose(v.set(x, terrain.height(x, z) + 0.012, z), q.setFromEuler(e.set(r.range(-0.4, 0.4), r() * 6.3, r.range(-0.4, 0.4))), s.setScalar(r.range(0.05, 0.12)));
      leaves.push(m.clone(), c.setHSL(r.range(0.05, 0.1), 0.4, r.range(0.3, 0.75)).clone());
    }
    const wild = terrain.roadEdge((i + 0.5) * P, (j + 0.5) * P) > 14 ? 1.7 : 1.15;
    for (n = 0; n < 900 * wild * scale; n++) {
      if (n % 150 === 149) { yield; r = own; }
      const x = (i + r()) * P, z = (j + r()) * P, ed = terrain.roadEdge(x, z), yard = inside(CHURCHYARD.bounds, x, z);
      if (yard) { if (pathDistance(x, z) > 1.1 && !physics.blocked(x, z)) grass(x, z, r.range(0.2, 0.7)); } else if (r.chance(0.6)) { if (Math.abs(ed) < 0.2) grass(x, z, r.range(0.08, 0.25)); else if (ed > 3.6 && terrain.pathLines.distance(x, z) > 0.2 && !(terrain.trailLines?.distance(x, z) < 0.12) && !physics.blocked(x, z) && !water(x, z)) tussock(x, z, r.range(0.2, 0.45 + 0.4 * r())); }
    }
    yield; r = own;
    const seen = new Set();
    for (let a = 4; a < P; a += 8) for (let d = 4; d < P; d += 8) for (const b of physics.near(i * P + a, j * P + d).boxes) if (b.hx > 0.8 && !seen.has(b) && !b.seeThrough && Math.floor(b.x / P) === i && Math.floor(b.z / P) === j) { seen.add(b); for (let k = 0; k < b.hx * 4; k++) { const u = r.range(-b.hx, b.hx), w = (b.hz + r.range(0.02, 0.25)) * (r.chance(0.7) ? 1 : -1), x = b.x + b.dx * u - b.dz * w, z = b.z + b.dz * u + b.dx * w; if (terrain.roadEdge(x, z) > 0 && !physics.blocked(x, z)) grass(x, z, r.range(0.12, 0.4)); } }
    return [posy ? [tuft, posy, leaves] : [geo, leafMat, leaves], [tuft, tuftMat, tufts]].map(([g, mat, l]) => { if (!l.length) return null; const own = l === tufts && !SAVED; if (own) { g = g.clone(); g.setAttribute('aMend', new THREE.InstancedBufferAttribute(Float32Array.from(cut), 1)); } const o = instances(g, mat, l); if (own) o.addEventListener('dispose', () => g.dispose()); o.castShadow = false; return o; });
  };
}
