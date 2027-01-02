import * as THREE from 'three';
import { TIMES, drone, gone, speed } from '../world/journey.js';
import { TIMES as FAIR } from '../world/new-fair.js';
import { HALT } from '../world/haunts.js';
import { NewFairFinale } from './new-fair.js';

/**
 * The ending on the last train, from the moment the light goes in the carriage. It is a film made beforehand, `FILM`, with its own
 * sound; while there is none, or if it won't play, this shows what it can by itself: the train seen from the air as it goes
 * round the town and down into the tunnel, the dark, and then the doors of a ghost train at a great modern fair (new-fair.js).
 * It is made like `Finale`, so that main.js can treat the endings alike.
 */
export const FILM = 'train-journey';
const clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, shift = (o, by) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v + by]));
/** Of the whole scene: the fair's own times, and when the doors burst open. */
export const MARKS = { ...shift(FAIR, TIMES.emerge), emerge: TIMES.emerge };

export class LastTrain {
  /** `town`: as for `BirdRide`. `reels`: src/reels.js. */
  constructor({ town, reels, low = false, calm = false, ...rest }) {
    Object.assign(this, { town, reels, low, calm, rest, on: false, t: 0, white: 0, day: 0, veil: 1, times: MARKS, beat: null, camera: town.camera, scene: town.scene, filmed: false, onShell: null, onBurst: null, onEmerge: null, flyers: {}, going: { speed: 0, s: 0, on: false } }); this.eye = town.camera.clone(); this.eye.layers.set(0);
    this.lamp = { x: 0, y: -50, z: 9999, power: 0, reach: 30, colour: new THREE.Color(0.72, 0.9, 1), weight: 9, halo: 0 }; this.loaded = this.build();
  }

  async build() { if (await this.reels?.wait(FILM, 9000)) { this.filmed = true; return; } await this.make(); }
  async make() { await new Promise((r) => setTimeout(r)); const { town, low, calm } = this, s = (this.sky = new NewFairFinale({ ...this.rest, terrain: town.terrain, renderer: town.renderer, low, calm })); s.onShell = (...a) => this.onShell?.(...a); s.onBurst = (...a) => this.onBurst?.(...a); s.flyers.onDart = (...a) => this.flyers.onDart?.(...a); s.update(0, this.eye.aspect, 720); await s.loaded; await town.renderer.compileAsync(s.scene, s.camera); }

  begin(volume = 1, muted = false) {
    this.on = true; this.t = 0; this.veil = 1; this.white = 0;
    if (this.filmed) { const v = this.reels.run(FILM, { volume, muted }, (whole) => { if (whole) { this.t = this.times.press + 0.01; this.done = true; } else this.instead(); }), long = v.duration || 120; this.times = { ...MARKS, words: long + 0.005, press: long + 0.01 }; return; }
    this.start();
  }
  start() { const q = drone(0); this.town.ride(q.x, q.z, 0, true); this.town.show(HALT); this.fresh = true; }
  /** The film has broken off: the scene by itself, from its beginning. */
  async instead() { this.filmed = false; this.times = MARKS; this.waiting = true; await this.make(); this.waiting = false; this.t = 0; this.start(); this.onInstead?.(); }

  /** Out of the tunnel and in the fair. */
  get flying() { return !!this.sky && !this.filmed && this.t >= TIMES.emerge; }
  /** The time the music goes by, in seconds since the doors burst open. No other ending has a `since`: they go by `t`. */
  get since() { return this.t - TIMES.emerge; }

  update(dt, aspect, height) {
    if (!this.on || this.waiting) return; if (this.filmed) { this.veil = 1; this.t = this.done ? this.t + dt : Math.min(this.reels.t, this.times.words - 0.001); return; } const t = (this.t += dt);
    if (this.flying) { if (!this.up) { this.up = true; this.going = { speed: 0, s: 0, on: false }; this.end(); this.sky.begin(); this.sky.t = this.since - dt; this.onEmerge?.(); } this.sky.beat = this.beat; this.sky.update(dt, aspect, height); this.white = this.sky.white; this.day = this.sky.day; this.veil = 0; return; }
    const c = this.camera, q = drone(t), { town } = this, hand = this.calm ? 0 : 0.0035; this.veil = Math.max(1 - smooth(0.2, 2.2, t), smooth(TIMES.tunnel - 0.6, TIMES.black, t)); this.going = { speed: t < TIMES.black ? speed(t) : 0, s: gone(t), on: t < TIMES.black };
    c.aspect = aspect; c.near = 0.05; c.fov = aspect < 1 ? 78 : 58; c.position.set(q.x, q.y, q.z); c.rotation.set(q.pitch + hand * Math.sin(t * 0.8), q.yaw + hand * Math.sin(t * 0.6 + 1), 0, 'YXZ'); c.updateProjectionMatrix(); c.updateMatrixWorld(); town.show(q.at, this.going.speed); town.ride(q.x, q.z, dt); Object.assign(this.lamp, { x: q.x, y: q.y + 1.2, z: q.z, power: q.y < 12 + 0 ? 6 : 14, halo: 0 }); town.tick(dt, 0, [this.lamp]);
  }

  end() { this.town.show(null); this.town.leave(); }
  get exposure() { return this.flying ? 1.55 : 4.4; }
  draw(post, clock) {
    const { value } = post.final.uniforms.uFade; if (this.fresh && this.sky) { this.fresh = false; post.final.uniforms.uFade.value = 1; this.sky.reflect(this.town.renderer); post.portrait(this.sky.scene, this.sky.camera, clock); post.final.uniforms.uFade.value = value; } // once in the dark, as in fx/bird-ride.js
    post.final.uniforms.uJoy.value = this.flying ? 1 : 0; if (this.flying) { this.sky.reflect(this.town.renderer); post.portrait(this.sky.scene, this.sky.camera, clock); } else post.render(this.town.scene, this.camera);
  }
  dispose() { if (this.on && !this.up && !this.filmed) this.end(); if (this.filmed && this.reels.running) { this.reels.over = null; this.reels.clear(); } this.on = false; this.sky?.dispose(); }
}
