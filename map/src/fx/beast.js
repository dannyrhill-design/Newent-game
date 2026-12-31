import * as THREE from 'three';
import { packed } from '../build/props.js';
import { weatherise } from './materials.js';

/** The Beast's body: fetched after the town is up, then moved to follow `beast` (see world/beast.js). */
export class BeastView {
  constructor(beast) { this.beast = beast; this.group = new THREE.Group(); this.group.visible = false; this.acts = {}; this.now = ''; this.look = { y: 0, p: 0 }; this.meshes = []; }

  async load(base, renderer, scene, camera) {
    const { scene: body, animations } = await packed(`${base}models/beast/`, 'beast.json'); this.body = body; this.clips = animations;
    body.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.receiveShadow = true; this.meshes.push(o); if (o.material.map) o.material.map.anisotropy = 4; if (!/Eyes/.test(o.material.name)) weatherise(o.material, { key: 'beast', porous: 0.5, snow: 0.3 }); });
    body.updateMatrixWorld(true); const q = () => new THREE.Quaternion(), bone = (n) => body.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n));
    this.head = bone('head'); this.eyes = [bone('eye.L'), bone('eye.R')]; this.headRest = this.head.getWorldQuaternion(q()).invert(); this.eyeRest = this.eyes.map((e) => e.getWorldQuaternion(q()));
    this.mix = new THREE.AnimationMixer(body); const clip = (re) => animations.find((a) => re.test(a.name));
    for (const [id, re] of [['idle', /^idle_stand$/], ['walk', /^walk_upright$/], ['wave', /^wave_stand$/], ['walkwave', /^walk_wave$/], ['punt', /^punt$/], ['ferry', /^ferry_stand$/], ['ask', /^ferry_ask$/]]) { const c = clip(re); if (!c) continue; const a = (this.acts[id] = this.mix.clipAction(c)); if (id === 'wave' || id === 'ask') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } if (id === 'wave') this.beast.waveFor = c.duration - 0.3; }
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 4, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.75)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64);
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.shade.position.y = 0.03;
    this.group.add(body, this.shade); this.play('idle', 0); await renderer.compileAsync(this.group, camera, scene); this.ready = true;
  }

  play(id, fade = 0.45) { const a = this.acts[id] || this.acts.idle; if (this.now === id) return; const old = this.acts[this.now] || (this.now && this.acts.idle); this.now = id; if (old === a) return; a.reset().play(); if (/walk/.test(id) && old && old !== this.acts.idle && old !== this.acts.wave) a.time = old.time % 1.3; if (old) old.crossFadeTo(a, fade, false); }

  /** `solid`: whether he should cast shadows in this frame. The moon's are drawn once and kept, so he is left out of them. */
  update(dt, eye, reach, solid) {
    if (!this.ready) return; const { beast, body, group } = this, p = beast.pos, away = Math.hypot(eye.x - p.x, eye.z - p.z); group.visible = away < reach && beast.about; if (!group.visible) return;
    group.position.set(p.x, p.y, p.z); group.rotation.y = beast.yaw; for (const m of this.meshes) m.castShadow = solid;
    this.play(beast.doing === 'turn' ? 'idle' : beast.doing === 'walk' && beast.hail > 0 ? 'walkwave' : beast.doing); this.mix.update(dt); group.updateMatrixWorld(true);
    // his eyes follow you while you are in front of him
    const P = this.P ??= new THREE.Vector3(), d = this.d ??= new THREE.Vector3(), hw = this.hw ??= new THREE.Quaternion(), turn = this.t ??= new THREE.Quaternion(), e = this.e ??= new THREE.Euler(0, 0, 0, 'YXZ'), q = this.q ??= new THREE.Quaternion(), rest = this.gq ??= new THREE.Quaternion();
    this.head.getWorldPosition(P); this.head.getWorldQuaternion(hw); turn.copy(hw).multiply(this.headRest); d.copy(eye).sub(P).applyQuaternion(q.copy(turn).invert());
    let yaw = Math.atan2(d.x, d.z), pitch = -Math.atan2(d.y - 0.1, Math.hypot(d.x, d.z)); const see = Math.abs(yaw) < 1.4, k = 1 - Math.exp(-dt * 9); yaw = see ? THREE.MathUtils.clamp(yaw, -0.5, 0.5) : 0; pitch = see ? THREE.MathUtils.clamp(pitch, -0.3, 0.3) : 0; this.look.y += (yaw - this.look.y) * k; this.look.p += (pitch - this.look.p) * k;
    rest.copy(hw).invert(); this.eyes.forEach((b, i) => { b.quaternion.copy(rest).multiply(turn).multiply(q.setFromEuler(e.set(this.look.p, this.look.y, 0))).multiply(this.eyeRest[i]); }); void body;
  }
}
