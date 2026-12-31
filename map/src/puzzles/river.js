import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOP, clamp, drawn, ease } from './stage.js';
import { model } from './models.js';
import { Crossing, WHO } from './river-rules.js';
import { TUNING } from '../tuning.js';

const SHORE = 0.3, W = 0.76, D = 0.46, NAME = { wolf: 'The wolf', goat: 'The goat', cabbage: 'The cabbage' }; // half the river's width, half the tray's width and depth, metres
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 9) * 0.15;
const shore = (z, s) => SHORE + 0.028 * Math.sin(z * 9 + s * 1.7) + 0.02 * Math.sin(z * 21 + s * 4);
const round = (g) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g, 1e-4); }; // one shared corner where faces meet, so that light runs smoothly over them
/** Height of the little country above the table. */
const land = (x, z) => { const s = Math.sign(x) || 1, d = Math.abs(x) - shore(z, s) * (Math.abs(z) < 0.09 ? 1 : 1), k = ease(clamp((d + 0.045) / 0.085)); return -0.012 + k * (0.05 + 0.035 * ease(clamp((Math.abs(z) - 0.22) / 0.22)) * fbm(x * 6, z * 6 + 3) + 0.006 * fbm(x * 30, z * 30)); };

function country(stage) {
  const g = new THREE.PlaneGeometry(W * 2, D * 2, 230, 140).rotateX(-Math.PI / 2), p = g.attributes.position, col = [], c = new THREE.Color(), mud = new THREE.Color(0x4a3a26), sand = new THREE.Color(0x8a7650), grass = new THREE.Color(0x2f4a1c), pale = new THREE.Color(0x5f6e2c);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = land(x, z), n = fbm(x * 14, z * 14), path = Math.exp(-((z / 0.035) ** 2)) * clamp((0.62 - Math.abs(x)) * 12); p.setY(i, y); c.copy(mud).lerp(sand, clamp((y - 0.002) / 0.02)).lerp(grass, clamp((y - 0.03 + (n - 0.5) * 0.03) / 0.012)).lerp(pale, clamp((n - 0.52) * 3) * clamp((y - 0.035) * 60)).lerp(sand, path * 0.75).multiplyScalar(0.8 + 0.4 * hash(i, 3)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = m.castShadow = true; stage.group.add(m);
  // the tray it is built in
  const rim = stage.mahogany, bar = (x, z, w, d) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.085, d), rim); b.position.set(x, 0.03, z); b.castShadow = b.receiveShadow = true; stage.group.add(b); }; bar(0, -D - 0.012, W * 2 + 0.05, 0.026); bar(0, D + 0.012, W * 2 + 0.05, 0.026); bar(-W - 0.012, 0, 0.026, D * 2); bar(W + 0.012, 0, 0.026, D * 2);
  let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D(), tint = new THREE.Color(), clear = (x, z) => Math.abs(z) < 0.27 && Math.abs(x) < 0.62;
  const many = (geo, mat, n, place) => { const k = new THREE.InstancedMesh(geo, mat, n); let i = 0; for (let t = 0; t < n * 12 && i < n; t++) { const h = place(); if (!h) continue; o.position.set(h.x, h.y, h.z); o.rotation.set(h.tx || 0, h.turn ?? r() * 6.283, h.tz || 0); o.scale.set(h.s, h.s * (h.tall || 1), h.s); o.updateMatrix(); k.setMatrixAt(i, o.matrix); k.setColorAt(i, tint.setHSL(...h.c)); i++; } k.count = i; k.castShadow = k.receiveShadow = true; stage.group.add(k); return k; };
  const blade = new THREE.BufferGeometry(), bp = [], bn = []; for (let i = 0; i < 7; i++) { const a = i * 0.9, l = 0.35 + 0.25 * ((i * 37) % 10) / 10, dx = Math.cos(a), dz = Math.sin(a), b = 0.09; bp.push(-dz * b, 0, dx * b, dz * b, 0, -dx * b, dx * l, 1 - l * 0.4, dz * l); for (let k = 0; k < 3; k++) bn.push(dx * 0.3, 0.95, dz * 0.3); } blade.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3));
  const leaf = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), low = stage.detail.shadow === 0;
  leaf.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; // thin things are lit alike on both sides
  many(blade, leaf, low ? 1400 : 4200, () => { const x = (r() * 2 - 1) * (W - 0.02), z = (r() * 2 - 1) * (D - 0.02), y = land(x, z); if (y < 0.033 || Math.abs(z) < 0.045 + r() * 0.03 && Math.abs(x) < 0.64) return null; return { x, y: y - 0.001, z, s: clear(x, z) ? 0.006 + r() * 0.006 : 0.011 + r() * 0.012, c: [0.2 + r() * 0.08, 0.42 + r() * 0.2, 0.08 + r() * 0.09] }; });
  many(new THREE.CylinderGeometry(0.018, 0.03, 1, 5).translate(0, 0.5, 0), leaf, 260, () => { const s = r() < 0.5 ? -1 : 1, z = (r() * 2 - 1) * (D - 0.02); if (Math.abs(z) < 0.14) return null; const x = s * (shore(z, s) - 0.012 - r() * 0.03); return { x, y: -0.01, z, s: 0.05, tall: 1.1 + r() * 0.9, tx: (r() - 0.5) * 0.25, tz: (r() - 0.5) * 0.25, c: [0.17 + r() * 0.06, 0.4, 0.2 + r() * 0.1] }; });
  const stone = round(new THREE.IcosahedronGeometry(1, 3)), sp = stone.attributes.position; for (let i = 0; i < sp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(sp, i), k = 0.78 + 0.42 * noise(v.x * 1.7 + 8, v.y * 1.7 + v.z * 1.3 + 8); sp.setXYZ(i, v.x * k, v.y * k * 0.7, v.z * k); } stone.computeVertexNormals();
  many(stone, new THREE.MeshStandardMaterial({ roughness: 0.8 }), 150, () => { const s = r() < 0.5 ? -1 : 1, z = (r() * 2 - 1) * (D - 0.03), x = s * (shore(z, s) - 0.02 + r() * 0.05); if (Math.abs(z) < 0.07) return null; return { x, y: land(x, z), z, s: 0.004 + r() ** 3 * 0.02, c: [0.1, 0.06, 0.24 + r() * 0.2] }; });
  // trees like those on a model railway: a twisted trunk and clouds of foliage
  const bark = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 }), puff = round(new THREE.IcosahedronGeometry(1, 5)), pp = puff.attributes.position; for (let i = 0; i < pp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pp, i), k = 0.72 + 0.35 * fbm(v.x * 3 + 9, v.y * 3 + v.z * 2.3 + 9) + 0.16 * hash(Math.round(v.x * 40), Math.round(v.y * 40 + v.z * 77)); pp.setXYZ(i, v.x * k, v.y * k, v.z * k); } puff.computeVertexNormals();
  const trees = [[-0.68, -0.38, 1.25], [-0.5, -0.4, 0.95], [-0.7, 0.36, 0.85], [0.5, -0.4, 1.1], [0.69, -0.36, 1.3], [0.7, 0.37, 0.8], [-0.7, -0.2, 0.8], [0.71, -0.17, 0.75]], puffs = [];
  for (const [x, z, s] of trees) { const y = land(x, z), t = new THREE.Mesh(new THREE.CylinderGeometry(0.004 * s, 0.009 * s, 0.09 * s, 9), bark); t.position.set(x, y + 0.04 * s, z); t.rotation.z = (r() - 0.5) * 0.25; t.castShadow = true; stage.group.add(t); for (let i = 0; i < 7; i++) { const a = i * 2.4, d = i ? 0.028 * s : 0; puffs.push({ x: x + Math.cos(a) * d, y: y + (0.095 + 0.012 * (i % 3) + (i ? 0 : 0.03)) * s, z: z + Math.sin(a) * d, s: (0.027 + 0.012 * r()) * s, c: [0.23 + r() * 0.06, 0.42, 0.09 + r() * 0.06] }); } }
  const petal = new THREE.BufferGeometry(); petal.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, 0.55, 0.12, 0, -0.55, 0.12, 0, 0, 0, 1], 3)); petal.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0.3, 0.95, 0, -0.3, 0.95, 0, 0, 1, 0], 3)); petal.setIndex([0, 2, 1, 1, 2, 3]); const clouds = [...puffs];
  many(puff, new THREE.MeshStandardMaterial({ roughness: 0.95 }), puffs.length, () => puffs.pop() || null);
  many(petal, leaf, low ? 1500 : 5200, () => { const h = clouds[Math.floor(r() * clouds.length)], v = Math.min(1, r() * 2 - 0.8), a = r() * 6.283, w = Math.sqrt(Math.max(0, 1 - v * v)), k = h.s * (0.86 + r() * 0.24); return { x: h.x + Math.cos(a) * w * k, y: h.y + v * k, z: h.z + Math.sin(a) * w * k, s: 0.0035 + r() * 0.0035, tx: (r() - 0.5) * 1.5, tz: (r() - 0.5) * 1.5, c: [h.c[0] - 0.02 + r() * 0.05, 0.45, h.c[2] * (0.8 + r() * 1.1)] }; });
  // a landing stage on each side, with a lantern
  const plank = new THREE.MeshStandardMaterial({ map: stage.mahogany.map, color: 0xd8b890, roughness: 0.8 }), lamps = []; for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.0125, 0.005, 0.1 + 0.006 * hash(i, s + 3)), plank); b.position.set(s * (SHORE - 0.052 + i * 0.0142), 0.044 + 0.001 * hash(i, 9), 0.0); b.rotation.y = (hash(i, 5) - 0.5) * 0.05; b.castShadow = b.receiveShadow = true; stage.group.add(b); }
    for (const z of [-0.05, 0.05]) for (const x of [-0.045, 0.055]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.005, 0.085, 9), plank); b.position.set(s * (SHORE + x), 0.015, z); b.castShadow = true; stage.group.add(b); }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.14, 9), plank); post.position.set(s * (SHORE + 0.06), 0.1, -0.075); post.castShadow = true; const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.016, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 0.8) })); glow.position.set(s * (SHORE + 0.06), 0.178, -0.075); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.01, 12), new THREE.MeshStandardMaterial({ color: 0x2a2420, metalness: 0.7, roughness: 0.5 })); cap.position.set(s * (SHORE + 0.06), 0.191, -0.075); const l = new THREE.PointLight(0xffa040, 0.05, 0.7, 1.6); l.position.copy(glow.position); lamps.push(l); stage.group.add(post, glow, cap, l);
  }
  return lamps;
}

/** Moving water: ripples in the surface itself, so that the lamps slide about on it. */
function water(stage) {
  const u = { uT: { value: 0 }, uBoat: { value: new THREE.Vector3() } }, m = new THREE.MeshStandardMaterial({ color: 0x0c2b2c, roughness: 0.07, metalness: 0.15, transparent: true, opacity: 0.88, envMapIntensity: 5 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = vec2(position.x, -position.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vAt; uniform float uT; uniform vec3 uBoat;
      float rip(vec2 p){ float h = 0., a = 1.; vec2 q = p * 46.; for (int i = 0; i < 5; i++) { q = mat2(.8, -.6, .6, .8) * q; h += a * sin(q.y + uT * (1.1 + .37 * float(i)) + 1.3 * sin(q.x * .8 + float(i) * 2.1)); q *= 1.62; a *= .56; } vec2 d = p - uBoat.xy; float r = length(d * vec2(.8, 1.7)); return h * .45 + uBoat.z * 1.5 * sin(r * 170. - uT * 9.) * exp(-r * 13.); }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ vec2 d = abs(vAt - uBoat.xy) / vec2(.142, .042); if (dot(d * d, vec2(1.)) < 1.) discard; } // the boat is dry inside')
      .replace('#include <normal_fragment_maps>', '{ vec2 e = vec2(.0012, 0.); float h0 = rip(vAt); vec3 n_ = normalize(vec3(-(rip(vAt + e) - h0) * .45, 1., -(rip(vAt + e.yx) - h0) * .45)); normal = normalize((viewMatrix * vec4(n_, 0.)).xyz); }'); };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(0.76, D * 2 - 0.004), m); o.rotation.x = -Math.PI / 2; o.position.y = 0.012; o.receiveShadow = true; stage.group.add(o); return u;
}

export default async function river(stage) {
  stage.el.classList.add('river'); stage.heading('The river crossing', 'Take all three across to the right bank. The boat carries you and one other. Left alone together, the wolf eats the goat, and the goat eats the cabbage.');
  stage.table(0.86, 0.56); stage.view = { at: [0, TOP + 0.74, 1.0], to: [0, TOP - 0.03, -0.035], fov: 40, wide: 1.6 }; stage.key.intensity *= 0.55; const lamps = country(stage), wet = water(stage), rules = new Crossing(); let tries = TUNING.riverTries, busy = false, hover = null;
  const [wolf, goat, cabbage, man, face, hull] = await Promise.all(['wolf', 'goat', 'cabbage', 'ferryman', 'face', 'boat'].map((n) => model(stage, n))), K = 1.4;
  const boat = new THREE.Group(), rock = new THREE.Group(); boat.add(rock); hull.scene.rotation.y = Math.PI / 2; hull.scene.scale.setScalar(1.36); rock.add(hull.scene); stage.group.add(boat);
  const rower = new THREE.Group(); man.scene.scale.setScalar(1.2); rower.add(man.scene); face.scene.scale.setScalar(1.2); face.scene.position.set(0, 0.0908, 0.0098); rower.add(face.scene); for (const x of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0014, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 0.7) })); e.position.set(x * 0.003, 0.0923, 0.0154); rower.add(e); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.7 })); pole.position.set(0.0, 0.078, 0.029); pole.rotation.z = 0.24; pole.castShadow = true; rower.add(pole); rower.position.set(-0.084, 0.0165, 0); rower.rotation.y = Math.PI / 2; rock.add(rower);
  const tag = drawn(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 30, 64, 64, 62); a.addColorStop(0, 'rgba(255,214,140,0)'); a.addColorStop(0.72, 'rgba(255,214,140,.95)'); a.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); });
  const who = {}; for (const [n, g, s] of [['wolf', wolf, 1], ['goat', goat, 0.95], ['cabbage', cabbage, 1.25]]) {
    const o = new THREE.Group(); g.scene.scale.setScalar(K * s); o.add(g.scene); const box = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.14, 12), new THREE.MeshBasicMaterial({ visible: false })); box.position.y = 0.065; o.add(box); o.userData.pick = n; const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.19).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tag, transparent: true, depthWrite: false })); halo.position.y = 0.0075; halo.visible = false; o.add(halo); who[n] = { o, body: g.scene, halo, i: WHO.indexOf(n) }; stage.group.add(o);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.11, 0.13), new THREE.MeshBasicMaterial({ visible: false })); deck.position.y = 0.035; boat.add(deck); boat.userData.pick = 'boat';
  const dock = (s) => (s ? 1 : -1) * (SHORE - 0.2), spot = (n, s) => { const z = (who[n].i - 1) * 0.19 + 0.05, x = (s ? 1 : -1) * (SHORE + (who[n].i === 1 ? 0.27 : 0.18)); return new THREE.Vector3(x, land(x, z) + 0.001, z); }, seat = () => new THREE.Vector3(boat.position.x + 0.052, 0.021, 0);
  const place = () => { for (const n of WHO) { const { o, body } = who[n]; if (rules.aboard === n) { o.position.copy(seat()); o.rotation.y = Math.PI / 2; } else { o.position.copy(spot(n, rules.side[n])); o.rotation.y = rules.side[n] ? 0.35 - 0.35 * who[n].i : 0.5 - 0.1 * who[n].i; } o.scale.setScalar(1); o.visible = true; body.position.y = 0; } boat.position.set(dock(rules.boat), 0.004, 0); }; place();

  /** One hop from where it is to `to`. */
  const hop = (n, to, turn, then) => { const { o } = who[n], from = o.position.clone(), a = o.rotation.y; stage.sfx('jump', 0.3); stage.tween(0.5, (k) => { const e = ease(k); o.position.lerpVectors(from, to, e); o.position.y += Math.sin(k * Math.PI) * 0.075; o.rotation.y = a + (turn - a) * e; }, () => { stage.sfx('land', 0.4); then?.(); }); };
  const row = stage.button('Row across', () => cross(), 'main'), pick = {}; for (const n of WHO) pick[n] = stage.button('', () => board(n)); stage.desk.append(row);
  const show = () => { stage.tally([['Trips', rules.trips], ['Attempts left', tries, tries === 1]]); for (const n of WHO) { const on = rules.aboard === n; pick[n].textContent = on ? `Take ${n} out` : `Put ${n} in boat`; pick[n].setAttribute('aria-pressed', on); pick[n].disabled = busy || (!on && rules.side[n] !== rules.boat); } row.disabled = busy; };
  function board(n) {
    if (busy) return; const was = rules.aboard; if (!rules.board(n)) { stage.say(`${NAME[n]} is on the other bank.`); return; } busy = true; stage.say('');
    if (was && was !== n) hop(was, spot(was, rules.boat), rules.boat ? 0.35 : 0.5); const out = rules.aboard !== n; hop(n, out ? spot(n, rules.boat) : seat(), out ? (rules.boat ? 0.35 : 0.5) : Math.PI / 2, () => { busy = false; if (rules.won) { show(); stage.finish('won', `All three are over, in ${rules.trips} trips.`); } show(); }); show();
  }
  function cross() {
    if (busy) return; busy = true; stage.say(''); const from = boat.position.x, ate = rules.row(), to = dock(rules.boat), rider = rules.aboard; show(); stage.synth.rush(stage.synth.now() + 0.01, 1.7, 500, 260, 0.22, { q: 0.7, attack: 0.5 });
    stage.tween(1.9, (k) => { boat.position.x = from + (to - from) * ease(k); wet.uBoat.value.set(boat.position.x, 0, Math.sin(k * Math.PI)); rower.rotation.z = 0.09 * Math.sin(k * 18) * Math.sin(k * Math.PI); if (rider) { who[rider].o.position.copy(seat()); } }, () => { if (!ate) { busy = false; if (rules.won) stage.finish('won', `All three are over, in ${rules.trips} trips.`); show(); } });
    if (ate) stage.later(1.0, () => eat(...ate)); else if (rider && rules.boat && WHO.every((w) => rules.side[w])) stage.later(2, () => { if (!stage.over && rules.aboard === rider) board(rider); });
  }
  function eat(a, b) {
    const A = who[a], B = who[b], to = B.o.position.clone().lerp(A.o.position, 0.42), turn = Math.atan2(B.o.position.x - A.o.position.x, B.o.position.z - A.o.position.z); stage.sfx(a === 'wolf' ? 'growl' : 'eat', 0.6);
    hop(a, to, turn, () => { stage.sfx('hit', 0.4); stage.tween(0.45, (k) => { B.o.scale.setScalar(1 - ease(k) * 0.98); A.o.rotation.x = 0.5 * Math.sin(k * Math.PI * 3) * (1 - k); }, () => { B.o.visible = false; A.o.rotation.x = 0; }); });
    stage.later(1.4, () => { tries--; show(); if (!tries) { stage.finish('failed', `The ${a} ate the ${b}. That was your last attempt.`); return; } stage.say(`The ${a} ate the ${b}. Start again: ${tries} ${tries === 1 ? 'attempt' : 'attempts'} left.`, 'bad'); });
    stage.later(3.4, () => { if (stage.over) return; stage.el.classList.add('dark'); stage.later(0.6, () => { rules.reset(); place(); busy = false; show(); stage.el.classList.remove('dark'); }); });
  }
  show(); const things = [...WHO.map((n) => who[n].o), boat], set = (n) => { hover = n; stage.canvas.style.cursor = n ? 'pointer' : ''; };
  return {
    rules, board, cross, get busy() { return busy; }, get tries() { return tries; },
    begin() { stage.say('Pick a passenger to put it in the boat, then row across.'); },
    update(dt) { const t = stage.time; wet.uBoat.value.x = boat.position.x; wet.uT.value = stage.calm ? 0 : t; rock.rotation.x = stage.calm ? 0 : 0.028 * Math.sin(t * 1.3); rock.position.y = stage.calm ? 0 : 0.0012 * Math.sin(t * 1.7); lamps.forEach((l, i) => { l.intensity = 0.05 * (stage.calm ? 1 : 0.88 + 0.12 * Math.sin(t * 9 + i * 2) * Math.sin(t * 5.3)); }); for (const n of WHO) { const w = who[n], can = !busy && (rules.aboard === n || rules.side[n] === rules.boat); w.halo.visible = stage.live && can; w.halo.material.opacity = hover === n ? 1 : 0.32; if (!busy && rules.aboard !== n && n !== 'cabbage' && !stage.calm) w.body.position.y = 0.0009 * Math.max(0, Math.sin(t * 2.1 + w.i * 2)); } },
    move(ray) { set(busy ? null : stage.hit(ray, things)); }, down(ray) { const n = stage.hit(ray, things); if (n === 'boat') cross(); else if (n) board(n); },
  };
}
