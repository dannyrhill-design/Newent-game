import * as THREE from 'three';
import { TOP, ease } from './stage.js';
import { Pieces, SIZE } from './picture-rules.js';
import { TUNING } from '../tuning.js';

const SIDE = 0.84; // of the whole picture, metres
export const clock = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

export default async function picture(stage) {
  const n = SIZE, cell = SIDE / n, url = `${stage.base}models/puzzles/beast-flowers.webp`; stage.heading('The broken picture', 'Pick two pieces and they change places. Put the Beast back together before the time runs out.'); stage.el.classList.add('picture');
  const map = await new THREE.TextureLoader().loadAsync(url); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  stage.table(0.72, 0.62); stage.view = { at: [0, TOP + 1.32, 0.001], to: [0, TOP, 0], fov: 45, wide: 1.06 }; stage.key.position.set(0.9, 3.6, 0.9); stage.key.intensity = 44;
  // a gilt frame, mitred at the corners
  const gilt = new THREE.MeshStandardMaterial({ color: 0xc8963c, metalness: 0.95, roughness: 0.32, envMapIntensity: 4 }), prof = [[0, 0.012], [0.006, 0.02], [0.012, 0.018], [0.02, 0.028], [0.034, 0.036], [0.046, 0.034], [0.052, 0.024], [0.058, 0.026], [0.062, 0]], half = SIDE / 2 + 0.002, fp = [], fi = [];
  for (let s = 0; s < 4; s++) { const base = fp.length / 3, c = Math.cos(s * Math.PI / 2), d = Math.sin(s * Math.PI / 2); for (const e of [-1, 1]) for (const [o, y] of prof) { const x = e * (half + o), z = half + o; fp.push(x * c + z * d, y, -x * d + z * c); } for (let i = 0; i < prof.length - 1; i++) { const a = base + i, b = a + prof.length; fi.push(a, a + 1, b, b, a + 1, b + 1); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi); const flat = fg.toNonIndexed(); flat.computeVertexNormals(); fg.dispose(); gilt.side = THREE.DoubleSide; const frame = new THREE.Mesh(flat, gilt); frame.castShadow = frame.receiveShadow = true; stage.group.add(frame);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(SIDE, 0.006, SIDE), new THREE.MeshStandardMaterial({ color: 0x0c0908, roughness: 1 })); bed.position.y = 0.003; bed.receiveShadow = true; stage.group.add(bed);
  const front = new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: 0.6 }), edge = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.8 }), rules = new Pieces(), spot = (i, v = new THREE.Vector3()) => v.set(((i % n) + 0.5) * cell - SIDE / 2, 0.01, (Math.floor(i / n) + 0.5) * cell - SIDE / 2);
  const tiles = rules.at.map((_, i) => { const g = new THREE.BoxGeometry(cell, 0.008, cell), uv = g.attributes.uv, x = i % n, y = Math.floor(i / n); for (let k = 8; k < 12; k++) uv.setXY(k, (x + uv.getX(k)) / n, 1 - (y + 1 - uv.getY(k)) / n); const o = new THREE.Mesh(g, [edge, edge, front, edge, edge, edge]); o.castShadow = o.receiveShadow = true; o.position.copy(spot(i)); o.userData = { from: o.position.clone(), to: o.position.clone(), k: 1, lift: 0, size: 1 }; stage.group.add(o); return o; });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform vec4 c; void main(){ vec2 d = abs(v - .5) * 2.; float e = max(d.x, d.y); gl_FragColor = vec4(c.rgb, c.a * smoothstep(.92, .95, e)); }', uniforms: { c: { value: new THREE.Vector4(1, 0.78, 0.3, 1) } } })), dim = ring.clone(); dim.material = ring.material.clone(); dim.material.uniforms.c.value.set(1, 1, 1, 0.6); for (const r of [ring, dim]) { r.scale.setScalar(cell); r.position.y = 0.03; r.renderOrder = 9; r.visible = false; stage.group.add(r); }
  const copy = document.createElement('figure'); copy.className = 'copy'; const img = new Image(); img.src = url; img.alt = 'The finished picture'; copy.append(img); stage.el.append(copy);
  let left = TUNING.pictureSeconds, playing = false, first = null, beat = 0; const send = (t, i, wait = 0) => { const d = tiles[t].userData; d.from.copy(tiles[t].position); d.from.y = 0.01; spot(i, d.to); d.k = -wait; };
  const show = () => stage.tally([['Time left', clock(left), left < 30], ['In place', `${playing ? rules.done : 0} of ${n * n}`]]); show();
  const settle = () => rules.at.forEach((t, i) => { tiles[t].userData.size = playing && !rules.right(i) ? 0.977 : 1; });
  const place = (ray) => { const h = ray.intersectObject(bed)[0]; if (!h) return null; const x = Math.floor((h.point.x + SIDE / 2) / cell), y = Math.floor((h.point.z + SIDE / 2) / cell); return x < 0 || y < 0 || x >= n || y >= n ? null : y * n + x; };
  function choose(i) {
    if (!playing || i === null) return; if (first === null) { first = i; ring.visible = true; spot(i, ring.position).setY(0.03); tiles[rules.at[i]].userData.lift = 1; stage.sfx('pick', 0.45); return; }
    const a = first; first = null; ring.visible = false; tiles[rules.at[a]].userData.lift = 0; if (a === i) return; const was = rules.done; rules.swap(a, i); send(rules.at[a], a); send(rules.at[i], i); settle(); if (rules.done > was) stage.note('bell', 880 + 16 * rules.done, 0.1, 0.12, 0.12); else stage.sfx('land', 0.35); show();
    if (rules.won) { playing = false; tiles.forEach((t) => { t.userData.size = 1; }); stage.finish('won', `Whole again, with ${clock(left)} to spare.`); }
  }
  return {
    rules, choose, get left() { return left; }, set left(v) { left = v; }, get playing() { return playing; },
    begin() { stage.say('Take a good look.'); stage.later(1.6, () => { stage.say(''); rules.mix(); rules.at.forEach((t, i) => send(t, i, ((i * 37) % 100) / 100 * 1.6)); stage.sfx('leaf', 0.5); stage.later(1.5, () => { playing = true; settle(); show(); }); }); },
    lift() { dim.visible = false; },
    update(dt) {
      if (playing) { left -= dt; if (left <= 0) { left = 0; playing = false; ring.visible = dim.visible = false; stage.finish('failed', `Out of time, with ${rules.done} of ${n * n} in place.`); } else if (left < 10 && Math.ceil(left) !== beat) { beat = Math.ceil(left); stage.sfx('beep', 0.25); } show(); }
      for (const t of tiles) { const d = t.userData; if (d.k < 1) { d.k = Math.min(1, d.k + dt / (playing || stage.over ? 0.22 : 0.8)); const e = ease(Math.max(0, d.k)); t.position.lerpVectors(d.from, d.to, e); t.position.y = 0.01 + Math.sin(e * Math.PI) * 0.03; } else t.position.y += (0.01 + d.lift * 0.014 - t.position.y) * Math.min(1, dt * 18); const s = t.scale.x + (d.size - t.scale.x) * Math.min(1, dt * 9); t.scale.set(s, 1, s); }
    },
    move(ray, e) { const i = playing && e.pointerType !== 'touch' ? place(ray) : null; dim.visible = i !== null && i !== first; if (i !== null) spot(i, dim.position).setY(0.03); stage.canvas.style.cursor = i !== null ? 'pointer' : ''; }, down(ray) { choose(place(ray)); },
  };
}
