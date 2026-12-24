import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Synth } from '../arcade/synth.js';
import css from './puzzles.css?inline';

/** Linear light for each room's cloth, as in the lobby outside it. */
export const TINT = { library: [0.012, 0.23, 0.06], surgery: [0.17, 0.018, 0.36], club: [0.86, 0.52, 0.025], church: [0.56, 0.29, 0.055] };
const DETAIL = { low: { ratio: 0.8, shadow: 0, samples: false }, medium: { ratio: 1, shadow: 1024, samples: true }, high: { ratio: 1.5, shadow: 2048, samples: true }, ultra: { ratio: 2, shadow: 4096, samples: true } };
export const TOP = 0.76; // height of the table top, metres
const ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export { ease, clamp };

/** A curtain between two points on the floor, in deep uneven folds. */
function curtain(ax, az, bx, bz, height, material) {
  const long = Math.hypot(bx - ax, bz - az), n = Math.round(long * 44), m = 14, pos = [], col = [], index = [], ux = (bx - ax) / long, uz = (bz - az) / long;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const s = (i / n) * long, v = j / m, a = s * 17.5 + 1.1 * Math.sin(s * 2.3 + ax) + 0.12 * Math.sin(v * 5 + s), fold = Math.sin(a) * (0.055 + 0.035 * v) + 0.018 * Math.sin(a * 2.3 + v * 2), k = 0.32 + 0.68 * ((Math.sin(a) + 1) / 2) ** 1.3;
    pos.push(ax + ux * s - uz * fold, height * (1 - v), az + uz * s + ux * fold); col.push(k, k, k);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; index.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals();
  const o = new THREE.Mesh(g, material); o.receiveShadow = true; return o;
}

export function drawn(w, h, paint, { colour = true, repeat = null } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }

/** Dark polished wood, with the grain along x. */
export function wood(base = '#3b1d10', dark = '#1a0b06', repeat = null) {
  return drawn(1024, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 620; i++) { const y = r() * h, a = 2 + r() * 9, p = r() * 6; g.strokeStyle = r() < 0.7 ? dark : '#8a5230'; g.globalAlpha = 0.05 + r() * 0.13; g.lineWidth = 0.5 + r() * 2.2; g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + a * Math.sin(x / w * 6.2832 + p) + a * 0.4 * Math.sin(x / w * 18.85 + p * 2)); g.stroke(); }
  }, { repeat });
}

/**
 * What the four puzzles share: a room hung with curtains, a table, the walk up to it, the clock, the mouse and
 * the words on the screen. It has a renderer of its own, so it needs nothing from the town.
 * A puzzle sets view (where the camera ends up), and may have update(dt), down(ray, e), move(ray, e), up(ray, e), key(e), rest(paused) and close().
 */
export class Stage {
  constructor(id, { host, ctx, out, base = '/', onEnd, calm = false, quality = 'high' }) {
    Object.assign(this, { id, host, base, ctx, out, onEnd, calm, time: 0, paused: false, shut: false, over: false, waits: [], tweens: [], walking: 0 }); const D = (this.detail = DETAIL[quality] || DETAIL.high);
    this.el = document.createElement('div'); this.el.className = 'puzzle'; this.el.innerHTML = `<style>${css}</style><canvas aria-hidden="true"></canvas><div class="veil"></div><header><h2></h2><p class="how"></p></header><div class="tally"></div><p class="say" role="status" aria-live="polite"></p><div class="desk"></div>`;
    this.canvas = this.el.querySelector('canvas'); this.desk = this.el.querySelector('.desk'); this.tallyEl = this.el.querySelector('.tally'); host.append(this.el); this.on = [];
    try {
      const r = (this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: D.samples, powerPreference: 'high-performance' })); r.shadowMap.enabled = D.shadow > 0; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
      this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x020203); this.camera = new THREE.PerspectiveCamera(42, 1, 0.03, 40); this.synth = new Synth(ctx, out);
      const pm = new THREE.PMREMGenerator(r), room = new RoomEnvironment(); this.env = pm.fromScene(room, 0.05); room.dispose?.(); pm.dispose(); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 0.16;
      this.group = new THREE.Group(); this.group.position.y = TOP; this.scene.add(this.group); this.room(TINT[id]);
      const key = (this.key = new THREE.SpotLight(0xffe2b8, 34, 9, 0.62, 0.55, 1.7)); key.position.set(0.5, 3.5, 0.75); key.target.position.set(0, TOP, 0); if (D.shadow) { key.castShadow = true; key.shadow.mapSize.set(D.shadow, D.shadow); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.camera.near = 1; key.shadow.camera.far = 6; key.shadow.radius = 3; } this.scene.add(key, key.target);
    } catch (e) { this.close(); throw e; }
    this.view = { at: [0, TOP + 1, 0.9], to: [0, TOP, 0], fov: 42 }; this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2(9, 9);
    const l = (t, n, f, o) => { t.addEventListener(n, f, o); this.on.push(() => t.removeEventListener(n, f, o)); };
    const point = (name) => (e) => { if (this.paused || this.over || !this.live || !this.game?.[name]) return; this.aim(e); this.game[name](this.ray, e); };
    l(this.canvas, 'pointerdown', (e) => { try { this.canvas.setPointerCapture(e.pointerId); } catch { /* the pointer has gone */ } point('down')(e); }); l(this.canvas, 'pointermove', point('move')); l(this.canvas, 'pointerup', point('up')); l(this.canvas, 'pointercancel', point('up'));
    l(window, 'keydown', (e) => { if (this.paused || this.over || !this.live || e.ctrlKey || e.altKey || e.metaKey || !this.game?.key) return; if (this.game.key(e)) { e.preventDefault(); e.stopPropagation(); } }, true); l(window, 'resize', () => this.resize());
    this.resize();
  }

  room(tint) {
    const S = 4.5, H = 4.7, cloth = new THREE.MeshStandardMaterial({ color: new THREE.Color(...tint), vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.5 });
    for (const [a, b, c, d] of [[-S, -S, S, -S], [-S, S, -S, -S], [S, -S, S, S], [S, S, -S, S]]) this.scene.add(curtain(a, b, c, d, H, cloth));
    const zig = drawn(512, 512, (g) => { g.fillStyle = '#9d937c'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#0d0b0b'; for (let k = -2; k < 6; k += 2) { g.beginPath(); for (let i = 0; i <= 4; i++) g.lineTo(i * 128, k * 64 + (i % 2) * 64); for (let i = 4; i >= 0; i--) g.lineTo(i * 128, k * 64 + 64 + (i % 2) * 64); g.fill(); } }, { repeat: [7, 7] });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ map: zig, roughness: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: 0x000000 })); top.rotation.x = Math.PI / 2; top.position.y = H; this.scene.add(top);
    const glow = new THREE.Color(...tint).lerp(new THREE.Color(1, 0.8, 0.55), 0.45); for (const [x, z] of [[-3.4, -3.4], [3.4, -3.4]]) { const p = new THREE.PointLight(glow, 9, 9, 1.6); p.position.set(x, 1.5, z); this.scene.add(p); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(...glow.toArray().map((v) => v * 3 + 0.8)) })); lamp.position.copy(p.position); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0x9a7630, metalness: 0.9, roughness: 0.3 })); pole.position.set(x, 0.7, z); const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.17, 0.06, 28), pole.material); foot.position.set(x, 0.03, z); this.scene.add(lamp, pole, foot); }
    this.scene.add(new THREE.HemisphereLight(0xffeedd, 0x443322, 0.12));
  }

  /** A square Victorian table with turned legs. half: half its width and depth. */
  table(hx = 0.8, hz = 0.62) {
    const map = wood(), mat = (this.mahogany = new THREE.MeshStandardMaterial({ map, roughness: 0.34, color: 0xffffff })), t = new THREE.Group(), box = (x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; t.add(m); };
    box(0, TOP - 0.02, 0, hx * 2, 0.04, hz * 2); box(0, TOP - 0.052, 0, hx * 2 - 0.05, 0.024, hz * 2 - 0.05); box(0, TOP - 0.12, 0, hx * 2 - 0.16, 0.11, hz * 2 - 0.16);
    const leg = new THREE.LatheGeometry([[0, 0], [0.022, 0], [0.032, 0.03], [0.022, 0.07], [0.028, 0.12], [0.036, 0.36], [0.026, 0.4], [0.042, 0.43], [0.026, 0.46], [0.04, 0.5], [0.044, 0.6], [0.044, 0.66], [0, 0.66]].map((p) => new THREE.Vector2(...p)), 24); for (const x of [-1, 1]) for (const z of [-1, 1]) { const m = new THREE.Mesh(leg, mat); m.position.set(x * (hx - 0.12), 0, z * (hz - 0.12)); m.castShadow = true; t.add(m); }
    this.scene.add(t); return t;
  }

  resize() { const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, this.detail.ratio < 1 ? this.detail.ratio : Math.max(1, this.detail.ratio))); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.look(this.walking); }
  /** The camera, k of the way from the door to the table. */
  look(k) {
    const { at, to, fov, wide = 1.45 } = this.view, e = ease(clamp(k)), a = new THREE.Vector3(0, 1.62, 3.7).lerp(new THREE.Vector3(...at), e), b = new THREE.Vector3(0, 0.95, 0).lerp(new THREE.Vector3(...to), ease(clamp(k * 1.25))), c = this.camera;
    c.fov = 50 + (fov - 50) * e; const need = wide / c.aspect; if (need > 1) c.fov = 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * (1 + (need - 1) * e)) * 180 / Math.PI; // stand back on a narrow screen
    c.position.copy(a); c.up.set(0, 1, 0); if (Math.hypot(a.x - b.x, a.z - b.z) < 0.02) c.up.set(0, 0, -1); c.lookAt(b); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  aim(e) { const b = this.canvas.getBoundingClientRect(); this.mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); this.ray.setFromCamera(this.mouse, this.camera); }
  /** The first of `things` under the mouse; each thing's userData.pick is what it stands for. */
  hit(ray, things) { const h = ray.intersectObjects(things, true)[0]; let o = h?.object; while (o && o.userData.pick === undefined) o = o.parent; return o ? o.userData.pick : null; }
  /** Where a point in the room is on the screen, in pixels. */
  where(v) { const p = v.clone().project(this.camera); return { x: (p.x + 1) / 2 * this.canvas.clientWidth, y: (1 - p.y) / 2 * this.canvas.clientHeight }; }

  heading(title, how) { this.el.querySelector('h2').textContent = title; this.el.querySelector('.how').textContent = how; }
  say(text, tone = '') { const p = this.el.querySelector('.say'); p.textContent = text; p.dataset.tone = tone; }
  /** The boxes at the top right: [[name, value, share left or null], ...]. */
  tally(list) { const key = JSON.stringify(list); if (key === this.tallied) return; this.tallied = key; this.tallyEl.replaceChildren(...list.map(([n, v, low]) => { const d = document.createElement('div'); if (low) d.className = 'low'; const s = document.createElement('span'), b = document.createElement('b'); s.textContent = n; b.textContent = v; d.append(s, b); return d; })); }
  button(label, act, cls = '', to = this.desk) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.addEventListener('click', () => { if (!this.paused && !this.over && this.live) act(b); }); to.append(b); return b; }
  sfx(name, v = 0.6) { this.synth.sfx(name, v); }
  note(kind, f, wait = 0, long = 0.3, vol = 0.16) { this.synth.note(kind, f, this.synth.now() + wait + 0.01, long, vol, this.synth.fx); }

  /** Do something after so many seconds of the puzzle's own clock. */
  later(s, f) { this.waits.push({ at: this.time + s, f }); }
  /** Call f(0 to 1) over s seconds, then `then`. */
  tween(s, f, then) { this.tweens.push({ from: this.time, s, f, then }); f(0); }

  start(game) {
    this.game = game; this.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial && m.envMapIntensity !== 1 && !m.envMap) { m.envMap = this.env.texture; m.envMapIntensity *= this.scene.environmentIntensity; } }); // so that brass and water can shine more than the rest
    this.last = 0; const loop = (now) => { if (this.shut) return; this.frame = requestAnimationFrame(loop); const dt = Math.min(0.1, (now - (this.last || now)) / 1000); this.last = now; if (!this.paused) this.step(dt); this.renderer.render(this.scene, this.camera); }; this.look(0); this.frame = requestAnimationFrame(loop); }
  step(dt) {
    this.time += dt; if (this.walking < 1) { this.walking = Math.min(1, this.walking + dt / (this.calm ? 0.5 : 2.6)); this.look(this.walking); if (this.walking >= 1) { this.live = true; this.el.classList.add('live'); this.game.begin?.(); } }
    for (const w of this.waits.filter((q) => q.at <= this.time)) { this.waits.splice(this.waits.indexOf(w), 1); w.f(); }
    for (const w of [...this.tweens]) { const k = clamp((this.time - w.from) / w.s); w.f(k); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.then?.(); } }
    this.game.update?.(dt); this.synth.tick();
  }

  /** The end: a moment to take it in, then everything goes and the lobby hears about it. */
  finish(result, words) {
    if (this.over) return; this.over = true; this.el.classList.remove('live'); this.say(words, result === 'won' ? 'good' : 'bad');
    if (result === 'won') [523, 659, 784, 1047, 1319].forEach((f, i) => this.note('bell', f, i * 0.13, 0.5, 0.2)); else [330, 311, 262, 196].forEach((f, i) => this.note('reed', f, i * 0.24, 0.3, 0.14));
    this.later(2.6, () => { this.el.classList.add('dark'); }); this.later(3.2, () => { const f = this.onEnd; this.close(); f?.(result); });
  }
  pause(on) { this.paused = !!on; this.el.inert = !!on; if (on) this.game?.lift?.(); this.game?.rest?.(!!on); }
  close() {
    if (this.shut) return; this.shut = true; cancelAnimationFrame(this.frame); for (const f of this.on) f(); this.game?.close?.(); this.synth?.close();
    this.scene?.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.isLight) o.shadow?.map?.dispose(); if (o.isSkinnedMesh) o.skeleton?.dispose(); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
    this.env?.dispose(); if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss(); } this.el.remove();
  }
}
