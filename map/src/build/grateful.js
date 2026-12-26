import * as THREE from 'three';
import { Crowd } from './crowd.js';
import { Grateful, RULES, posts } from '../world/grateful.js';

/** The grateful people in the streets of the saved town: fetched after the town is up, and drawn only near the player. What they do is in world/grateful.js. */
const SCALE = { low: { most: 40, reach: 50, near: 7, thin: 2 }, medium: { most: 90, reach: 65, near: 11, thin: 1 }, high: { most: 120, reach: 75, near: 14, thin: 1 }, ultra: { most: 160, reach: 90, near: 18, thin: 1 } };
const SHADE = 1.5; // metres of shadow on the ground

export class GratefulView {
  /** `sun`: which way it stands. `label`: the element that shows what is being said. `level`: the picture quality. */
  constructor({ base, terrain, physics, trails, renderer, scene, camera, sound, sun, label, level }) {
    Object.assign(this, { base, terrain, physics, trails, renderer, scene, camera, sound, label, scale: SCALE[level] || SCALE.medium }); this.group = new THREE.Group(); this.group.name = 'grateful'; this.shown = new Map(); this.until = 0; this.clock = 0; this.lean = Math.atan2(-sun.x, -sun.z);
  }

  load() { return (this.asked ??= this.fetch().catch((e) => { console.warn('Nobody came out to say thank you:', e); })); }

  async fetch() {
    const { terrain, physics, scale, sound } = this, url = `${this.base}sounds/thanks.json`;
    const [crowd, lines] = await Promise.all([Crowd.load(this.base, { max: scale.most, near: scale.near, shadows: false, soften: true }), fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); }).catch((e) => { console.warn('They are lost for words:', e); return []; })]);
    for (const who of crowd.who) for (const m of who.lods) m.receiveShadow = true; // in the shade of a house they are in the shade; their own shadow is the soft one below, because the town's are not drawn afresh every frame
    this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(0., 0., 0., .5 * smoothstep(1., .25, d)); }' }), scale.most);
    this.shade.renderOrder = 1; this.shade.frustumCulled = false; this.shade.count = 0; this.group.add(crowd.group, this.shade);
    const list = posts({ terrain, physics, trails: this.trails }).filter((_, i) => i % scale.thin === 0), eye = (o) => ({ x: o.x, y: this.floor(o.x, o.z) + 1.5, z: o.z });
    const folk = new Grateful(list, { most: scale.most, reach: scale.reach, lines, sees: (a, b) => physics.lineOfSight(eye(a), eye(b)), free: (x, z) => !physics.blocked(x, z, 0.3) });
    folk.onCome = (f) => { const p = crowd.add({ who: f.who, move: f.move, seed: 500 + f.post.i, x: f.x, z: f.z, face: f.face }); if (p) this.shown.set(f, p); }; folk.onGo = (f) => { const p = this.shown.get(f); if (p) crowd.remove(p); this.shown.delete(f); if (this.speaker === f) this.hush(); };
    folk.onThanks = (f, line) => this.say(f, line);
    await this.renderer.compileAsync(this.group, this.camera, this.scene); this.scene.add(this.group); this.crowd = crowd; this.folk = folk;
  }

  /** The ground, kerbs and steps included, but no floor overhead. */
  floor(x, z) { return this.physics.ground(x, z, this.terrain.height(x, z) + 0.1); }

  say(f, line) {
    this.hush(); this.speaker = f; this.until = this.clock + (line.long ?? 1.5) + 1.3; this.label.textContent = line.says; this.label.hidden = false;
    const { sound } = this, c = sound.ctx; if (!c || !line.data) return; const { k, pan } = sound.from(f.x, f.z);
    (line.take ??= c.decodeAudioData(Uint8Array.from(atob(line.data), (q) => q.charCodeAt(0)).buffer)).then((take) => { if (this.speaker !== f) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = take; s.playbackRate.value = 0.95 + (f.post.i % 11) * 0.01; g.gain.value = 0.35 + 0.95 * k; p.pan.value = pan; s.connect(g).connect(p).connect(sound.out); s.start(); this.voice = s; }).catch((e) => console.warn('A voice failed:', e));
  }
  hush() { try { this.voice?.stop(); } catch { /* it had not begun */ } this.voice = this.speaker = null; this.label.hidden = true; }

  /** `pos`: the player's feet; `out`: whether the player is out in the town; `talk`: whether this is a moment to be spoken to. */
  update(dt, pos, out, talk) {
    this.clock += dt; this.group.visible = out && !!this.folk; if (!this.group.visible) { if (this.speaker) this.hush(); return; }
    const { folk, crowd, shade } = this; folk.update(dt, pos, talk); let n = 0;
    for (const [f, p] of this.shown) {
      const y = this.floorOf(f); p.set({ move: f.move, x: f.x, y, z: f.z, face: f.face }); if (f.move === 'walk') { p.rate = 1; p.rate = RULES.pace / (p.speed || RULES.pace); } else p.rate = 1;
      S.makeRotationY(this.lean).scale(V.set(0.62, 1, SHADE)).setPosition(f.x + Math.sin(this.lean) * SHADE * 0.36, y + 0.02, f.z + Math.cos(this.lean) * SHADE * 0.36); shade.setMatrixAt(n++, S);
    }
    shade.count = n; shade.instanceMatrix.needsUpdate = true; crowd.update(dt, this.camera); this.place(talk);
  }
  /** Worked out again only when somebody has moved. */
  floorOf(f) { if (f.gx !== f.x || f.gz !== f.z) { f.gx = f.x; f.gz = f.z; f.y = this.floor(f.x, f.z); } return f.y; }

  /** The words, over the head of whoever says them. */
  place(talk) {
    const f = this.speaker; if (!f) return; if (this.clock > this.until || !talk) return this.hush();
    V.set(f.x, f.y + (f.kind === 'child' ? 1.5 : 2.05), f.z).project(this.camera); const seen = V.z < 1 && Math.abs(V.x) < 1.1 && Math.abs(V.y) < 1.2; this.label.style.visibility = seen ? '' : 'hidden'; if (!seen) return;
    const w = this.label.offsetWidth / 2 + 8, x = Math.min(innerWidth - w, Math.max(w, (V.x + 1) * 0.5 * innerWidth)), y = Math.min(innerHeight * 0.6, Math.max(60, (1 - V.y) * 0.5 * innerHeight)); this.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
}
const S = new THREE.Matrix4(), V = new THREE.Vector3();
