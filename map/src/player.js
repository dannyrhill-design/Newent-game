import * as THREE from 'three';
import { Stick } from './stick.js';

const EYE = 1.66, SPEED = 5.6, STRIDE = 1.45; // metres a second: always the same pace

/** First-person controls: keyboard and mouse, or on a touch screen a joystick to walk and a finger anywhere else to look. */
export class Player {
  constructor(camera, physics, dom) {
    this.camera = camera; this.physics = physics; this.dom = dom;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0;
    this.keys = new Set(); this.stick = new Stick(document.body); this.walked = 0; this.eye = 0; this.seat = null; this.enabled = false; this.held = false; /* stood still while something else has the screen */ this.sensitivity = 1; this.flip = false; this.swap = false; /* touch: turn against the drag; joystick on the right */ this.onStep = null;
    this.touch = matchMedia('(pointer: coarse)').matches;
    addEventListener('keydown', (e) => { if (e.target.closest?.('input,select')) return; this.keys.add(e.code); if (this.enabled && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    addEventListener('mousemove', (e) => { const locked = document.pointerLockElement === dom, drag = !locked && !this.touch && e.buttons & 1; if ((locked || drag) && Math.abs(e.movementX) < 400) this.look(e.movementX * 0.0021, e.movementY * 0.0021); });
    this.thumbs();
  }

  look(dx, dy) { if (!this.enabled || this.held) return; this.yaw -= dx * this.sensitivity; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy * this.sensitivity)); }

  thumbs() {
    const eyes = new Map(), { stick } = this; let thumb = null; // the fingers that look, and the one that walks
    const lift = (id) => { eyes.delete(id); if (id === thumb) { thumb = null; stick.release(); } };
    this.dom.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      if (thumb === null && (this.swap ? innerWidth - e.clientX : e.clientX) < innerWidth * 0.45 && e.clientY > innerHeight * 0.4) { thumb = e.pointerId; stick.press(e.clientX, e.clientY); } else eyes.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    addEventListener('pointermove', (e) => { if (e.pointerId === thumb) return stick.move(e.clientX, e.clientY); const t = eyes.get(e.pointerId); if (!t) return; const k = this.flip ? -0.0052 : 0.0052; this.look((e.clientX - t.x) * k, (e.clientY - t.y) * k); t.x = e.clientX; t.y = e.clientY; });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => lift(e.pointerId));
    addEventListener('blur', () => { eyes.clear(); lift(thumb); }); this.dom.addEventListener('contextmenu', (e) => { if (this.touch) e.preventDefault(); });
  }

  place(x, z, yaw, pitch = 0, y = Infinity) { this.pos.set(x, this.physics.ground(x, z, y), z); this.yaw = yaw; this.pitch = pitch; this.vel.set(0, 0, 0); this.eye = this.pos.y; this.sync(0); }

  /** Carried along: `seat()` says where the floor under you is, { x, y, z }, and how far you were `turned` since the last frame. You can look about, but not walk. null to stand on your own feet again. */
  ride(seat) { this.seat = seat; this.vel.set(0, 0, 0); if (seat) this.speed = 0; }

  update(dt) {
    if (this.seat) { const s = this.seat(); this.pos.set(s.x, s.y, s.z); this.eye = s.y; this.yaw += s.turned || 0; return this.sync(dt); }
    const k = this.keys, free = this.enabled && !this.held, has = (...c) => c.some((q) => k.has(q));
    let f = free ? has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') + this.stick.y : 0, s = free ? has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + this.stick.x : 0;
    const n = Math.hypot(f, s); if (n > 0.15) { f /= n; s /= n; } else f = s = 0;
    const v = SPEED, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), ease = 1 - Math.exp(-dt * 10);
    this.vel.x += ((-sn * f + cs * s) * v - this.vel.x) * ease; this.vel.z += ((-cs * f - sn * s) * v - this.vel.z) * ease;
    const steps = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.12)), x0 = this.pos.x, z0 = this.pos.z;
    for (let i = 0; i < steps; i++) {
      this.pos.x += (this.vel.x * dt) / steps; this.pos.z += (this.vel.z * dt) / steps; this.physics.resolve(this.pos);
      const g = this.physics.ground(this.pos.x, this.pos.z, this.pos.y);
      if (g >= this.pos.y - 0.4) { this.pos.y = g; this.vel.y = 0; } else { this.vel.y -= (9.8 * dt) / steps; this.pos.y = Math.max(g, this.pos.y + (this.vel.y * dt) / steps); }
    }
    this.speed = Math.hypot(this.pos.x - x0, this.pos.z - z0) / Math.max(dt, 1e-4);
    const before = Math.floor(this.walked / STRIDE); if (this.speed > 0.3) this.walked += this.speed * dt;
    if (Math.floor(this.walked / STRIDE) !== before) this.onStep?.();
    this.sync(dt);
  }

  sync(dt) {
    this.eye += (this.pos.y - this.eye) * (dt ? 1 - Math.exp(-dt * 13) : 1);
    const b = (this.walked / STRIDE) * Math.PI, k = Math.min(1, (this.speed || 0) / SPEED);
    this.camera.position.set(this.pos.x + Math.cos(this.yaw) * Math.cos(b) * 0.012 * k, this.eye + EYE + Math.abs(Math.sin(b)) * 0.028 * k, this.pos.z - Math.sin(this.yaw) * Math.cos(b) * 0.012 * k);
    this.camera.rotation.set(this.pitch, this.yaw, Math.cos(b) * 0.0016 * k, 'YXZ');
  }
}
