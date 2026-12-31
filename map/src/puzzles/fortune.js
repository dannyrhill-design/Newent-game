import { TUNING } from '../tuning.js';
import * as THREE from 'three';
import { TOP, drawn, ease } from './stage.js';
import { model } from './models.js';
import { draw } from './deal.js';
import { PARTS, mouth, stress } from './lips.js';
import { Voice } from './voice.js';

export const WIN = 5;
const BALL = /* glsl */`
  varying vec3 vN, vV, vP; uniform float uT, uStir; uniform vec3 uTint;
  float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ return n(p)*.5 + n(p*2.1)*.27 + n(p*4.3)*.15 + n(p*8.9)*.08; }
  void main(){
    vec3 v = normalize(vV), N = normalize(vN); float facing = max(dot(N, v), 0.), thick = 0.; vec3 d = refract(-v, N, .72), p = vP; // look into the glass a few steps at a time
    for (int i = 0; i < 9; i++) { p += d * .2; if (length(p) > 1.) break; float a = uT * .22 + length(p.xz) * 2.4 * uStir; vec3 q = vec3(p.x * cos(a) - p.z * sin(a), p.y - uT * .06, p.x * sin(a) + p.z * cos(a)); thick += max(0., fbm(q * 2.7 + 4.) - .43) * (1.05 - length(p)); }
    vec3 c = uTint * thick * 3.4 + vec3(.012, .014, .03); float rim = pow(1. - facing, 3.2); c += vec3(.55, .6, .85) * rim * .55;
    vec3 r = reflect(-v, N); c += vec3(1., .86, .62) * (pow(max(0., dot(r, normalize(vec3(.35, .8, .5)))), 190.) * 3. + pow(max(0., dot(r, normalize(vec3(-.6, .35, .7)))), 320.) * 1.6); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** The back of her cards, and the three bad ones. */
const card = (n) => drawn(256, 416, (g, w, h) => {
  g.fillStyle = '#efe2c2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5a20'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 2; g.strokeRect(21, 21, w - 42, h - 42); g.translate(w / 2, h / 2);
  if (n < 0) { g.fillStyle = '#2a0f45'; g.fillRect(-w / 2 + 24, -h / 2 + 24, w - 48, h - 48); g.strokeStyle = g.fillStyle = '#c9a04a'; for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(40, 0); g.lineTo(i % 2 ? 92 : 74, 0); g.lineWidth = 3; g.stroke(); } g.beginPath(); g.arc(0, 0, 34, 0.6, 5.7); g.arc(12, 0, 26, 5.4, 0.9, true); g.fill(); for (const [x, y] of [[-70, -140], [70, -140], [-70, 140], [70, 140]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 13, a = k * 0.6283 - 1.571; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } return; }
  g.fillStyle = '#241018'; g.textAlign = 'center'; g.font = '600 26px Georgia, serif'; g.fillText(['THE TOWER', 'THE CROW', 'THE END'][n], 0, 164);
  if (n === 0) { g.fillStyle = '#4b4650'; g.beginPath(); g.moveTo(-34, 120); g.lineTo(-26, -70); g.lineTo(-38, -96); g.lineTo(6, -84); g.lineTo(24, -104); g.lineTo(34, 120); g.fill(); g.fillStyle = '#e8a33a'; for (const y of [-40, 5, 50]) g.fillRect(-7, y, 14, 24); g.strokeStyle = '#b3261c'; g.lineWidth = 9; g.beginPath(); g.moveTo(84, -160); g.lineTo(38, -112); g.lineTo(56, -104); g.lineTo(4, -58); g.stroke(); }
  if (n === 1) { g.fillStyle = '#141018'; g.beginPath(); g.ellipse(4, -4, 34, 62, 0.45, 0, 7); g.fill(); g.beginPath(); g.arc(34, -74, 25, 0, 7); g.fill(); g.beginPath(); g.moveTo(54, -84); g.lineTo(96, -66); g.lineTo(53, -62); g.fill(); g.beginPath(); g.moveTo(-14, 40); g.lineTo(-58, 118); g.lineTo(-24, 104); g.lineTo(4, 54); g.fill(); g.strokeStyle = '#141018'; g.lineWidth = 6; g.beginPath(); g.moveTo(8, 50); g.lineTo(12, 104); g.moveTo(24, 44); g.lineTo(34, 104); g.stroke(); g.fillStyle = '#e0b040'; g.beginPath(); g.arc(40, -80, 5, 0, 7); g.fill(); g.strokeStyle = '#5a3a20'; g.lineWidth = 10; g.beginPath(); g.moveTo(-90, 112); g.lineTo(92, 106); g.stroke(); }
  if (n === 2) { g.fillStyle = '#d8cda8'; g.beginPath(); g.ellipse(0, -34, 56, 62, 0, 0, 7); g.fill(); g.fillRect(-32, 10, 64, 44); g.fillStyle = '#1a1014'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 23, -30, 16, 19, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, -8); g.lineTo(9, 14); g.lineTo(-9, 14); g.fill(); for (let i = -2; i <= 2; i++) g.fillRect(i * 12 - 1.5, 26, 3, 28); g.strokeStyle = '#1a1014'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, -34, 56, 62, 0, 0, 7); g.stroke(); }
});

export default async function fortune(stage) {
  stage.heading('The fortune teller', `Madame Vesper asks, you answer. ${WIN} right and the cards are kind. ${TUNING.fortuneWrong} wrong and they are not.`); stage.el.classList.add('fortune');
  stage.view = { at: [0, 1.34, 1.16], to: [0, 0.8, -0.5], fov: 45, wide: 0.95 }; const { scene } = stage, tint = new THREE.Color(0.42, 0.3, 1), aim = tint.clone();
  const { scene: body, animations } = await model(stage, 'fortune-teller'); body.position.set(0, 0, -0.62); scene.add(body); body.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; for (const k of ['map', 'normalMap']) if (o.material[k]) o.material[k].anisotropy = 8; o.material.envMapIntensity = 0.8; } });
  const mix = new THREE.AnimationMixer(body), act = Object.fromEntries(animations.map((a) => [a.name, mix.clipAction(a)])); for (const n of ['right', 'wrong']) { act[n].setLoop(THREE.LoopOnce); act[n].clampWhenFinished = true; } let doing = act.loop; doing.play(); const does = (n) => { const a = act[n]; if (a === doing) return; a.reset().play(); a.crossFadeFrom(doing, 0.35, false); doing = a; };
  // a round table under a fringed cloth
  const cloth = new THREE.MeshStandardMaterial({ roughness: 0.95, color: 0xffffff, map: drawn(1024, 1024, (g) => { g.fillStyle = '#2a0c3c'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); g.strokeStyle = '#a57a2a'; g.lineWidth = 5; for (const r of [300, 322, 470]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.fillStyle = '#a57a2a'; for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.translate(396, 0); g.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 9 : i % 2 ? 22 : 36, a = k * 0.3927; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); } }) });
  const RAD = 0.5, seg = 160, pos = [], uv = [], idx = []; const rings = [[0, 0], [0.6, 0], [0.94, 0], [0.985, 0.003], [1.0, 0.014], [1.01, 0.06], [1.03, 0.2], [1.05, 0.42], [1.07, 0.66]]; rings.forEach(([r, d], j) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, k = Math.max(0, d - 0.02) / 0.64, q = r * RAD * (1 + k * 0.1 * Math.sin(a * 19 + 0.6 * Math.sin(a * 5))); pos.push(Math.sin(a) * q, TOP - d, Math.cos(a) * q); const t = Math.min(0.94, r * 0.9 + d * 0.1) * 0.5; uv.push(0.5 + Math.sin(a) * t, 0.5 + Math.cos(a) * t); if (j && i < seg) { const o = j * (seg + 1) + i, p = o - seg - 1; idx.push(p, o, p + 1, p + 1, o, o + 1); } } });
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cg.setIndex(idx); cg.computeVertexNormals(); const drape = new THREE.Mesh(cg, cloth); drape.castShadow = drape.receiveShadow = true; scene.add(drape);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb98a3a, metalness: 1, roughness: 0.28, envMapIntensity: 4 }), lathe = (p, m, n = 40) => { const o = new THREE.Mesh(new THREE.LatheGeometry(p.map((v) => new THREE.Vector2(...v)), n), m); o.castShadow = o.receiveShadow = true; return o; };
  const chair = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.95, 0.07), new THREE.MeshStandardMaterial({ color: 0x3a0d18, roughness: 0.9 })); chair.position.set(0, 0.88, -0.93); chair.castShadow = true; const wing = wood(chair, brass); scene.add(chair, wing);
  const u = { uT: { value: 0 }, uStir: { value: 0.6 }, uTint: { value: tint } }, ball = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 48), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: BALL })); ball.scale.setScalar(0.082); ball.position.set(0, TOP + 0.125, -0.15); ball.castShadow = true;
  const stand = lathe([[0, 0], [0.066, 0], [0.07, 0.008], [0.05, 0.016], [0.034, 0.026], [0.038, 0.036], [0.054, 0.05], [0.057, 0.058], [0.05, 0.06], [0.03, 0.046], [0, 0.044]], brass); stand.position.set(0, TOP + 0.001, -0.15); const glow = new THREE.PointLight(0x8866ff, 0.35, 1.6, 1.7); glow.position.set(0, TOP + 0.2, -0.05); scene.add(ball, stand, glow);
  // five candles, one for each right answer
  const wax = new THREE.MeshPhysicalMaterial({ color: 0xe9dcc0, roughness: 0.5, sheen: 0.4 }), candles = Array.from({ length: WIN }, (_, i) => {
    const x = (i - 2) * 0.165, z = -0.035 + 0.05 * Math.cos((i - 2) * 1.1), h = 0.05 + 0.012 * ((i * 3) % 4), g = new THREE.Group(); g.position.set(x, TOP, z); const c = lathe([[0, 0.004], [0.012, 0.004], [0.0122, h - 0.004], [0.0105, h], [0.006, h - 0.003], [0, h - 0.004]], wax, 24), dish = lathe([[0, 0.001], [0.022, 0.001], [0.027, 0.006], [0.0255, 0.0065], [0.02, 0.003], [0, 0.003]], brass, 28), wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.011, 6), new THREE.MeshBasicMaterial({ color: 0x120d08 })); wick.position.y = h + 0.002;
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 14, 14).scale(1, 2.5, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.1, 0.9) })); flame.position.y = h + 0.018; flame.visible = false; g.add(c, dish, wick, flame); scene.add(g); return { flame, y: h + 0.018, g };
  }), lights = [-0.2, 0.2].map((x) => { const l = new THREE.PointLight(0xffa552, 0, 1.8, 1.6); l.position.set(x, TOP + 0.17, 0.3); scene.add(l); return l; });
  // three cards face down, turned for each wrong one
  const back = new THREE.MeshStandardMaterial({ map: card(-1), roughness: 0.55 }), edge = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.8 }), cards = [0, 1, 2].map((i) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.0012, 0.122), [edge, edge, new THREE.MeshStandardMaterial({ map: card(i), roughness: 0.55 }), back, edge, edge]); const x = (i - 1) * 0.1; o.position.set(x, TOP + 0.0015, 0.125); o.rotation.set(0, (i - 1) * -0.05, Math.PI); o.castShadow = o.receiveShadow = true; scene.add(o); return o; });
  stage.key.position.set(0.9, 3.3, 1.7); stage.key.target.position.set(0, 1.05, -0.4); stage.key.intensity = 26; stage.key.angle = 0.5;

  // her voice, and the face that goes with it
  const voice = new Voice(stage.base, stage.ctx, stage.out), faces = [], view = stage.view, far = new THREE.Vector3(...view.at), near = new THREE.Vector3(0, 1.3, 0.62), aimFar = new THREE.Vector3(...view.to), aimNear = new THREE.Vector3(0, 0.935, -0.5); let skull = null, was = false, talk = 0, lean = 0, blinkAt = 1.4;
  body.traverse((o) => { if (o.morphTargetDictionary) faces.push(o); if (o.isBone && o.name === 'head') skull = o; });
  const keep = { faces: faces.map((f) => [...f.morphTargetInfluences]), skull: skull.quaternion.clone() }; // the pose the movements gave, without what speech adds: three.js only writes what has changed
  const deal = () => { const d = draw(); d.line = voice.get(d.n, d.ask); return d; }; let coming = deal(); const replies = await voice.replies(); await coming.line;
  /** After the movements have been set for this frame: lips, brows, lids and nods while she speaks. */
  function speak(dt) {
    faces.forEach((f, i) => f.morphTargetInfluences.forEach((v, k) => { keep.faces[i][k] = v; })); keep.skull.copy(skull.quaternion); voice.update(dt); const { line, at } = voice, on = !!line; talk += ((on ? 1 : 0) - talk) * Math.min(1, dt * (on ? 14 : 8)); const now = stage.time; if (now > blinkAt + 0.3) blinkAt = now + 1.8 + 2.4 * Math.abs(Math.sin(now * 7.7));
    const m = on ? mouth(line.sounds, at) : null, asking = on && !!line.ask, hit = asking ? stress(line.beats, at) : 0, end = asking ? ease(Math.min(1, Math.max(0, (at - line.length + 1.1) / 0.6))) : 0, lid = doing === act.ask ? Math.max(0, 1 - Math.abs(now - blinkAt - 0.1) / 0.1) : 0;
    for (const f of faces) { const d = f.morphTargetDictionary, w = f.morphTargetInfluences, set = (n, v) => { if (d[n] !== undefined) w[d[n]] = v; }, get = (n) => w[d[n]] || 0; if (talk > 0.01) for (const n of PARTS) set(n, get(n) * (1 - talk) + (m ? m[n] : 0) * talk); set('browup', Math.min(1, get('browup') + 0.45 * hit + 0.55 * end)); set('worry', 0.3 * end); if (lid) set('blink', Math.max(get('blink'), Math.min(1, lid * 1.6))); }
    if (asking) { const k = stage.calm ? 0.4 : 1; skull.rotateX(k * (0.05 * hit - 0.05 * end)); skull.rotateZ(k * 0.05 * end); }
    if (was && !on && doing === act.ask) does('loop'); was = on;
    const to = on && !stage.calm ? (asking ? 1 : 0.35) : 0; // a little way back for an answer, to see her hands, the candles and the cards
    if (stage.live && Math.abs(to - lean) > 0.001) { lean += (to - lean) * Math.min(1, dt * 1.8); view.at = far.clone().lerp(near, lean).toArray(); view.to = aimFar.clone().lerp(aimNear, lean).toArray(); stage.look(1); }
  }

  let good = 0, bad = 0, q = null, open = false, asked = null; const show = () => stage.tally([['Right', `${good} of ${WIN}`], ['Wrong', `${bad} of ${TUNING.fortuneWrong}`, bad === TUNING.fortuneWrong - 1]]); show();
  /** Her answer, in place of the question: over the picture it would hide her face. */
  const reply = (name, words, tone) => { if (replies[name]) voice.say(replies[name]); if (words) { asked.textContent = words; asked.dataset.tone = tone; } };
  function next() {
    const mine = (q = coming); does('ask'); mine.line.then((line) => stage.later(0.45, () => { if (q === mine && open) { if (line) voice.say(line); else does('loop'); } }));
    aim.setRGB(0.42, 0.3, 1); stage.say(''); asked = document.createElement('p'); asked.className = 'asked'; asked.setAttribute('role', 'status'); asked.textContent = q.ask; stage.desk.replaceChildren(asked); q.buttons = q.answers.map((a, i) => stage.button(`${i + 1}. ${a}`, () => answer(i))); open = true; [392, 330, 440].forEach((f, i) => stage.note('bell', f, i * 0.12, 0.4, 0.08));
  }
  function answer(i) {
    if (!open) return; open = false; voice.stop(); coming = deal(); const ok = i === q.right; q.buttons.forEach((b, k) => { b.disabled = true; if (k === q.right) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    if (ok) { const c = candles[good++]; does('right'); aim.setRGB(0.25, 1, 0.45); stage.sfx('gem', 0.6); stage.tween(0.5, (k) => { c.flame.visible = true; c.flame.scale.setScalar(ease(k)); }); reply(`right${(good - 1) % 3 + 1}`, ['Yes. A candle for you.', 'You knew that one.', 'The mist agrees.', 'One more, and it is done.', 'Five candles. You have them all.'][good - 1], 'good'); }
    else { const c = cards[bad++]; does('wrong'); aim.setRGB(1, 0.12, 0.08); stage.sfx('thunder', 0.25); stage.tween(0.7, (k) => { const e = ease(k); c.rotation.z = Math.PI * (1 - e); c.position.y = TOP + 0.0015 + Math.sin(e * Math.PI) * 0.05; }); reply(`wrong${bad}`, `No. It was ${q.answers[q.right]}.`, 'bad'); }
    show(); stage.later(ok ? 2.8 : 3.5, () => { if (good === WIN) { stage.desk.replaceChildren(); stage.finish('won', 'Five right. The cards are kind to you.'); } else if (bad >= TUNING.fortuneWrong) { stage.desk.replaceChildren(); stage.finish('failed', `It was ${q.answers[q.right]}. ${TUNING.fortuneWrong} wrong. The cards send you away.`); } else next(); });
  }
  return {
    answer, get question() { return q; }, get open() { return open; }, get score() { return [good, bad]; },
    voice, begin() { next(); }, rest(on) { voice.rest(on); }, close() { voice.close(); }, key(e) { const n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (!n || e.repeat) return false; answer(n[1] - 1); return true; },
    update(dt) {
      faces.forEach((f, i) => keep.faces[i].forEach((v, k) => { f.morphTargetInfluences[k] = v; })); skull.quaternion.copy(keep.skull); mix.update(dt); speak(dt); if (doing !== act.loop && doing !== act.ask && doing.time >= doing.getClip().duration - 0.36) does('loop'); const t = stage.time; u.uT.value += dt * (stage.calm ? 0.35 : 1); u.uStir.value += ((open ? 0.6 : 1.5) - u.uStir.value) * dt; tint.lerp(aim, Math.min(1, dt * 3)); glow.color.copy(tint); glow.intensity = 0.4;
      candles.forEach((c, i) => { if (!c.flame.visible) return; const k = stage.calm ? 0 : Math.sin(t * 11 + i * 4) * Math.sin(t * 7.3 + i); c.flame.scale.y = 1 + 0.12 * k; c.flame.position.y = c.y + 0.001 * k; }); lights.forEach((l, i) => { l.intensity = 0.11 * good * (stage.calm ? 1 : 0.92 + 0.08 * Math.sin(t * 10 + i * 3) * Math.sin(t * 6.1)); });
    },
  };
}
/** A buttoned, rounded back to her chair. */
function wood(chair, brass) { const s = new THREE.Shape(), w = 0.33, h = 0.52; s.moveTo(-w, -h); s.lineTo(-w, h * 0.55); s.quadraticCurveTo(-w, h, 0, h * 1.12); s.quadraticCurveTo(w, h, w, h * 0.55); s.lineTo(w, -h); chair.geometry.dispose(); chair.geometry = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 5, curveSegments: 24 }); const n = [], o = new THREE.Object3D(); for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const x = (i - 2 + (j % 2) * 0.5) * 0.13, y = -0.36 + j * 0.13; if (Math.abs(x) < 0.29 && y < 0.46) n.push([x, y]); } const k = new THREE.InstancedMesh(new THREE.SphereGeometry(0.009, 12, 8), brass, n.length); n.forEach(([x, y], i) => { o.position.set(x, 0.88 + y, -0.858); o.updateMatrix(); k.setMatrixAt(i, o.matrix); }); return k; }
