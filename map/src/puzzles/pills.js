import * as THREE from 'three';
import { TOP, clamp, drawn, ease } from './stage.js';
import { COUNT, WEIGHINGS, Weighing } from './pills-rules.js';
import { TUNING } from '../tuning.js';

const ARM = 0.27, HIGH = 0.43, DROP = 0.27, TILT = 0.17, PAN = 0.112, R = 0.0165, LONG = 0.036, BACK = -0.07; // the scale and the capsules, metres
const MARKS = ['', 'normal', 'heavy?', 'light?'];
const turned = (pts, mat, n = 48) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), mat); m.castShadow = m.receiveShadow = true; return m; };

/** An apothecary's balance: { beam, pans, set(angle) }. */
function balance(stage) {
  const brass = new THREE.MeshStandardMaterial({ color: 0xc99a45, metalness: 1, roughness: 0.24, envMapIntensity: 4.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x7a5a26, metalness: 1, roughness: 0.4, envMapIntensity: 3.5 }), g = new THREE.Group(), base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.17), stage.mahogany); g.position.z = BACK; base.position.y = 0.022; base.castShadow = base.receiveShadow = true; g.add(base);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const f = turned([[0, 0], [0.012, 0], [0.015, 0.005], [0.01, 0.01], [0, 0.01]], brass, 20); f.position.set(x * 0.155, 0, z * 0.062); g.add(f); }
  const post = turned([[0, 0.036], [0.05, 0.038], [0.052, 0.044], [0.036, 0.05], [0.024, 0.062], [0.014, 0.08], [0.018, 0.092], [0.011, 0.102], [0.0095, 0.2], [0.013, 0.215], [0.017, 0.225], [0.013, 0.235], [0.009, 0.25], [0.0085, HIGH - 0.05], [0.014, HIGH - 0.04], [0.02, HIGH - 0.03], [0.012, HIGH - 0.018], [0.006, HIGH - 0.008], [0, HIGH - 0.006]], brass); g.add(post);
  const beam = new THREE.Group(); beam.position.y = HIGH; g.add(beam); const shape = new THREE.Shape(); shape.moveTo(-ARM, 0.004); shape.quadraticCurveTo(-ARM * 0.45, 0.01, -0.03, 0.026); shape.quadraticCurveTo(0, 0.036, 0.03, 0.026); shape.quadraticCurveTo(ARM * 0.45, 0.01, ARM, 0.004); shape.lineTo(ARM, -0.004); shape.quadraticCurveTo(ARM * 0.45, -0.008, 0, -0.012); shape.quadraticCurveTo(-ARM * 0.45, -0.008, -ARM, -0.004);
  for (const s of [-1, 1]) { const h = new THREE.Path(); h.moveTo(s * 0.035, 0.0); h.quadraticCurveTo(s * 0.09, -0.003, s * 0.16, 0.0); h.quadraticCurveTo(s * 0.09, 0.012, s * 0.035, 0.016); shape.holes.push(h); }
  const bar = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.007, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 3, curveSegments: 24 }), brass); bar.position.z = -0.0035; bar.castShadow = true; const nut = turned([[0, 0.012], [0.006, 0.012], [0.011, 0.006], [0.011, -0.006], [0.006, -0.012], [0, -0.012]], brass, 28); nut.rotation.x = Math.PI / 2; const finial = turned([[0, 0.075], [0.004, 0.07], [0.008, 0.061], [0.004, 0.052], [0.006, 0.045], [0.003, 0.034], [0.003, 0.025]], brass, 20); const hand = new THREE.Mesh(new THREE.ConeGeometry(0.0035, 0.15, 10).rotateX(Math.PI), dark); hand.position.set(0, -0.086, 0.017); beam.add(bar, nut, finial, hand);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.052, 40, Math.PI * 1.2, Math.PI * 0.6), new THREE.MeshStandardMaterial({ map: drawn(256, 256, (q) => { q.fillStyle = '#efe4c8'; q.fillRect(0, 0, 256, 256); q.translate(128, 128); q.strokeStyle = '#2a1a0c'; for (let i = -6; i <= 6; i++) { const a = Math.PI / 2 + i * 0.11; q.lineWidth = i ? 3 : 6; q.beginPath(); q.moveTo(Math.cos(a) * (i % 3 ? 104 : 94), Math.sin(a) * (i % 3 ? 104 : 94)); q.lineTo(Math.cos(a) * 122, Math.sin(a) * 122); q.stroke(); } }), roughness: 0.6 })); dial.position.set(0, HIGH - 0.115, 0.0135); g.add(dial);
  const pans = [-1, 1].map((s) => {
    const p = new THREE.Group(), dish = turned([[0, 0.001], [PAN * 0.72, 0.001], [PAN * 0.93, 0.007], [PAN, 0.017], [PAN + 0.0035, 0.0185], [PAN + 0.003, 0.0205], [PAN - 0.002, 0.019], [PAN * 0.92, 0.0095], [PAN * 0.72, 0.0035], [0, 0.0035]].reverse(), brass, 72); p.add(dish); const hook = turned([[0, 0.006], [0.005, 0.004], [0.007, 0], [0.005, -0.004], [0, -0.006]], brass, 18); hook.position.y = DROP - 0.006; p.add(hook);
    for (let i = 0; i < 3; i++) { const a = i * 2.0944 + Math.PI / 2, from = new THREE.Vector3(Math.cos(a) * PAN, 0.02, -Math.sin(a) * PAN), to = new THREE.Vector3(0, DROP - 0.008, 0), n = 34, link = new THREE.TorusGeometry(0.0034, 0.0008, 6, 10), ch = new THREE.InstancedMesh(link, brass, n), o = new THREE.Object3D(), l = from.distanceTo(to); for (let k = 0; k < n; k++) { o.position.lerpVectors(from, to, (k + 0.5) / n); o.lookAt(to); o.rotateX(Math.PI / 2); o.rotateY(k % 2 ? 1.571 : 0); o.scale.set(0.8, (l / n) / 0.0058, 0.8); o.updateMatrix(); ch.setMatrixAt(k, o.matrix); } ch.castShadow = true; p.add(ch); }
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(PAN * 1.12, PAN * 1.12, 0.12, 20), new THREE.MeshBasicMaterial({ visible: false })); plate.position.y = 0.05; p.add(plate); p.userData.pick = s < 0 ? 'a' : 'b'; g.add(p); return p;
  });
  stage.group.add(g); const set = (a) => { beam.rotation.z = -a; [-1, 1].forEach((s, i) => { pans[i].position.set(s * ARM * Math.cos(a), HIGH - s * Math.sin(a) * ARM - DROP, 0); }); }; set(0); return { pans, set };
}

export default async function pills(stage) {
  stage.heading('The mislabelled antidote', 'Eleven capsules are right. One is too heavy or too light. Three weighings to find which, and which way. Press the numbers to keep notes.');
  stage.el.classList.add('pills'); stage.table(0.86, 0.6); stage.view = { at: [0, TOP + 0.95, 1.32], to: [0, TOP + 0.085, 0.075], fov: 39, wide: 1.4 }; stage.key.position.set(0.7, 3.4, 1.3);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.004, 0.86), new THREE.MeshStandardMaterial({ color: 0x1d2a24, roughness: 0.85 })); cloth.position.set(0, 0.002, 0.05); cloth.receiveShadow = true; stage.group.add(cloth);
  const scale = balance(stage), rules = new Weighing(), rack = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.02, 0.13), stage.mahogany); rack.position.set(0, 0.013, 0.33); rack.castShadow = rack.receiveShadow = true; stage.group.add(rack); const pad = new THREE.Mesh(new THREE.BoxGeometry(1.03, 0.003, 0.1), new THREE.MeshStandardMaterial({ color: 0x4a1022, roughness: 0.95 })); pad.position.set(0, 0.0238, 0.33); pad.receiveShadow = true; stage.group.add(pad); const rackHit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.22), new THREE.MeshBasicMaterial({ visible: false })); rackHit.position.copy(rack.position); rackHit.userData.pick = 'rack'; stage.group.add(rackHit);
  const shell = [new THREE.MeshPhysicalMaterial({ color: 0xe9ddc4, roughness: 0.22, clearcoat: 0.8, envMapIntensity: 1.5 }), new THREE.MeshPhysicalMaterial({ color: 0x8a1420, roughness: 0.18, clearcoat: 0.8, envMapIntensity: 1.5 })], dome = (r, l) => new THREE.LatheGeometry([...Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI / 2; return new THREE.Vector2(Math.max(0, r * Math.sin(a)), l - r * Math.cos(a) * -1 - r + 0); }).map((v, i) => new THREE.Vector2(r * Math.sin((i / 8) * Math.PI / 2), l - r + r * Math.cos((i / 8) * Math.PI / 2))), new THREE.Vector2(r, 0)].reverse(), 28), cream = dome(R, LONG), red = dome(R * 1.05, LONG);
  const caps = Array.from({ length: COUNT }, (_, i) => {
    const o = new THREE.Group(), body = new THREE.Group(), a = new THREE.Mesh(cream, shell[0]), b = new THREE.Mesh(red, shell[1]); b.rotation.z = Math.PI; b.position.y = 0.003; for (const m of [a, b]) m.castShadow = m.receiveShadow = true; body.add(a, b); body.rotation.x = Math.PI / 2; o.add(body);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: drawn(96, 96, (g) => { g.fillStyle = 'rgba(10,8,10,.78)'; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.fillStyle = '#fff6df'; g.font = '600 56px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 48, 51); }), depthTest: false })); label.scale.setScalar(0.036); label.renderOrder = 5; o.add(label);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.09), new THREE.MeshBasicMaterial({ visible: false })); body.add(h); h.rotation.x = Math.PI / 2; o.userData.pick = i; stage.group.add(o); return { o, body, label, i, at: null, slot: i, to: new THREE.Vector3(), turn: 0, goal: 0 };
  });
  let angle = 0, speed = 0, want = 0, tries = TUNING.pillsTries, state = 'load', picked = null, drag = null, answer = null; const marks = Array(COUNT).fill(0), pan = { a: [], b: [] };
  const home = (c) => c.to.set((c.i - 5.5) * 0.086, 0.024 + R, 0.33);
  /** Where each capsule should be now: in the rack, in a pan, or following the mouse. */
  const settle = (c) => { if (drag?.c === c && drag.far) { c.to.copy(drag.p); return; } if (!c.at) { home(c); c.goal = 0; if (picked === c.i) c.to.y += 0.035; return; } const n = pan[c.at].indexOf(c.i), p = scale.pans[c.at === 'a' ? 0 : 1].position; c.to.set(p.x + (n % 2 ? 0.037 : -0.037), p.y + 0.0045 + R, BACK + ((n >> 1) - 1) * 0.057); c.goal = Math.PI / 2; };
  const jump = (c) => { settle(c); c.o.position.copy(c.to); c.turn = c.goal; }; caps.forEach(jump);

  const go = stage.button('Weigh them', () => weigh(), 'main'), name = stage.button('Name the odd one', () => ask()), empty = stage.button('Empty the pans', () => { clearPans(); show(); }), heavy = stage.button('Too heavy', () => judge(1), 'main'), light = stage.button('Too light', () => judge(-1), 'main'), back = stage.button('Go back', () => { state = 'load'; answer = null; stage.say(''); show(); });
  const strip = document.createElement('div'); strip.className = 'chips'; stage.desk.prepend(strip); const chips = caps.map((c) => { const b = stage.button('', () => { if (state === 'name') choose(c.i); else { marks[c.i] = (marks[c.i] + 1) % 4; show(); } }, '', strip); return b; });
  const notes = document.createElement('ol'); notes.className = 'notes'; stage.el.append(notes);
  function show() {
    stage.tally([['Weighings left', rules.left, !rules.left], ['Attempts left', tries, tries === 1]]); const free = state === 'load'; for (const b of [go, name, empty]) b.hidden = !free; for (const b of [heavy, light]) { b.hidden = state !== 'name'; b.disabled = answer === null; } back.hidden = state !== 'name' || !rules.left; go.hidden ||= !rules.left; empty.hidden ||= !rules.left; go.disabled = !pan.a.length || pan.a.length !== pan.b.length; empty.disabled = !pan.a.length && !pan.b.length;
    chips.forEach((b, i) => { const m = marks[i]; b.innerHTML = `${i + 1}<small>${MARKS[m]}</small>`; b.dataset.mark = m; b.setAttribute('aria-label', state === 'name' ? `Capsule ${i + 1}` : `Your note on capsule ${i + 1}: ${MARKS[m] || 'none'}. Press to change it`); b.setAttribute('aria-pressed', state === 'name' && answer === i); });
    notes.replaceChildren(...rules.log.map(({ a, b, d }, i) => { const l = document.createElement('li'), t = document.createElement('b'), f = (q) => q.map((n) => n + 1).sort((x, y) => x - y).join(' '); t.textContent = `Weighing ${i + 1}: ${d ? `${d < 0 ? 'left' : 'right'} was heavier` : 'level'}`; l.append(t, `${f(a)}  against  ${f(b)}`); return l; }));
  }
  function take(c) { if (c.at) { pan[c.at].splice(pan[c.at].indexOf(c.i), 1); c.at = null; } }
  function put(c, side) { if (pan[side].length - (c.at === side ? 1 : 0) >= 6) { stage.say('Six in a pan is as many as it holds.'); return; } take(c); pan[side].push(c.i); c.at = side; stage.sfx('pick', 0.5); stage.note('bell', 1800 + 60 * pan[side].length, 0.12, 0.05, 0.05); }
  function clearPans() { for (const c of caps) take(c); picked = null; want = 0; }
  function touched() { if (want) want = 0; stage.say(''); show(); }
  function weigh() {
    if (state !== 'load') return; const d = rules.weigh(pan.a, pan.b); if (d === null) { stage.say(rules.left ? 'Put the same number in each pan.' : 'No weighings left. Name the odd one.'); return; } state = 'weigh'; picked = null; stage.say(''); show(); stage.note('bell', 1250, 0, 0.1, 0.1); speed = (d || 0.4) * 0.5 + 0.2; want = d * TILT; 
    stage.later(1.9, () => { state = 'load'; stage.say(d ? `The ${d < 0 ? 'left' : 'right'} pan is heavier.` : 'The pans are level.'); stage.note('bell', d ? 700 : 1050, 0, 0.3, 0.12); if (!rules.left) stage.later(1.6, () => { if (state === 'load' && !stage.over) ask(); }); show(); });
  }
  function ask() { if (state !== 'load') return; state = 'name'; answer = null; picked = null; stage.say('Which capsule is the wrong one? Pick it, then say which way.'); show(); }
  function choose(i) { answer = i; stage.sfx('pick', 0.5); stage.say(`Number ${i + 1}. Is it too heavy, or too light?`); show(); }
  function judge(way) {
    if (state !== 'name' || answer === null) return; const n = answer; state = 'told'; show(); if (rules.right(n, way)) { stage.finish('won', `Number ${n + 1} is too ${way > 0 ? 'heavy' : 'light'}. That is the one.`); return; }
    tries--; stage.sfx('ouch', 0.4); const truth = `It was number ${rules.odd + 1}, and it was too ${rules.way > 0 ? 'heavy' : 'light'}.`; show(); if (!tries) { stage.finish('failed', `${truth} That was your last attempt.`); return; }
    stage.say(`${truth} A fresh dozen is coming: ${tries} ${tries === 1 ? 'attempt' : 'attempts'} left.`, 'bad'); stage.later(4, () => { stage.el.classList.add('dark'); stage.later(0.6, () => { rules.reset(); clearPans(); marks.fill(0); answer = null; state = 'load'; stage.say(''); caps.forEach(jump); show(); stage.el.classList.remove('dark'); }); });
  }
  show(); const things = [...caps.map((c) => c.o)], lands = [...scale.pans, rackHit], plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), at = new THREE.Vector3();
  const over = (ray) => stage.hit(ray, lands);
  return {
    rules, pan, caps, put: (i, s) => { put(caps[i], s); touched(); }, weigh, ask, choose, judge, get state() { return state; }, get tries() { return tries; },
    begin() { stage.say('Drag capsules into the pans, or pick one and then a pan.'); },
    lift() { drag = null; },
    down(ray, e) { const i = stage.hit(ray, things); if (state === 'name') { if (i !== null) choose(i); return; } if (state !== 'load' || !rules.left) return; if (i !== null) { drag = { c: caps[i], x: e.clientX, y: e.clientY, p: caps[i].o.position.clone(), far: false }; return; } const l = over(ray); if (picked !== null && (l === 'a' || l === 'b')) { put(caps[picked], l); picked = null; touched(); } else if (picked !== null) { picked = null; } },
    move(ray, e) {
      if (drag && e.buttons) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.far = true; if (drag.far) { picked = null; plane.set(new THREE.Vector3(0, -0.35, -1).normalize(), 0); const l = over(ray), z = l === 'a' || l === 'b' ? BACK + 0.05 : 0.27; plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0.25, 1).normalize(), new THREE.Vector3(0, TOP + 0.12, z)); if (ray.ray.intersectPlane(plane, at)) { drag.p.set(clamp(at.x, -0.7, 0.7), clamp(at.y - TOP, 0.05, 0.5), clamp(at.z, -0.3, 0.45)); } } return; }
      const on = state === 'name' || (state === 'load' && rules.left) ? stage.hit(ray, things) : null, l = picked !== null ? over(ray) : null; stage.canvas.style.cursor = on !== null || l === 'a' || l === 'b' ? 'pointer' : '';
    },
    up(ray) {
      if (!drag) return; const { c, far } = drag; drag = null; if (state !== 'load') return; if (!far) { if (c.at) { take(c); stage.sfx('pick', 0.4); touched(); } else { picked = picked === c.i ? null : c.i; stage.sfx('pick', 0.4); if (picked !== null) stage.say('Now choose the left or the right pan.'); } return; }
      const l = over(ray); if (l === 'a' || l === 'b') put(c, l); else take(c); touched();
    },
    update(dt) {
      if (stage.calm) { angle += (want - angle) * Math.min(1, dt * 4); } else { speed += (-(angle - want) * 34 - speed * 3.1) * dt; angle += speed * dt; } scale.set(clamp(angle, -0.26, 0.26));
      for (const c of caps) { settle(c); const k = Math.min(1, dt * (drag?.c === c ? 26 : c.at && state === 'weigh' ? 60 : 11)); c.o.position.lerp(c.to, k); if (c.at && c.o.position.distanceTo(c.to) < 0.012) c.o.position.copy(c.to); c.turn += (c.goal - c.turn) * Math.min(1, dt * 10); c.o.rotation.y = c.turn; c.label.position.y = c.at ? 0.021 : 0.03; c.label.material.color.setScalar(state === 'name' && answer === c.i ? 1.6 : 1); c.label.scale.setScalar(state === 'name' && answer === c.i ? 0.05 : c.at ? 0.031 : 0.036); }
    },
  };
}
