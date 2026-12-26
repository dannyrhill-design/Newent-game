import * as THREE from 'three';
import { rest } from './figures.js';
import { Place } from './place.js';
import { inside } from './solid.js';
import { HUNG } from './rooms/tunnel.js';

/**
 * Keeps up the room you are in, the tunnels out of it and the rooms they lead to, and takes down the rest. Work is done
 * a few thousandths of a second at a time, nearest first, and a door stays shut until what is behind it is ready. Only
 * the place you are in, and one whose door stands open, are ever drawn.
 */
const NEAR = 3.1, SWING = 1 / 0.75; // how near a door opens by itself, and how fast
const square = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;

export class Keeper {
  constructor({ plan, view, stuffs, shapes, solid }) { Object.assign(this, { plan, view, stuffs, shapes, solid }); this.places = new Map(); this.doors = new Map(); this.now = null; this.job = null; this.onRaise = this.onDrop = this.onEnter = this.onDoor = null; this.failed = 0; }
  at(id) { return this.plan.rooms[id] || this.plan.tunnels[id - this.plan.rooms.length]; }
  isReady(id) { return !!this.places.get(id)?.ready; }

  /** What should be up, the most needed first. */
  wanted(me) {
    const list = [], add = (id) => { if (!list.includes(id)) list.push(id); }, room = (id) => { add(id); for (const d of this.at(id).doors) add(this.plan.rooms.length + d.tunnel); }, by = (ids) => ids.sort((a, b) => square(this.at(a), me) - square(this.at(b), me));
    if (this.now.tunnel) { add(this.now.id); by([this.now.a, this.now.b]).forEach(room); } else { room(this.now.id); const d = this.now.doors.map((o) => ({ to: o.to, far: square(this.end(this.at(this.plan.rooms.length + o.tunnel), this.now.id), me) })).sort((a, b) => a.far - b.far); for (const o of d) room(o.to); }
    return list;
  }
  end(tunnel, room) { return tunnel.a === room ? tunnel.path[0] : tunnel.path.at(-1); }

  /** Put you in a place, for the start of a game. */
  begin(id) { this.now = this.at(id); }

  /** One frame of building, `ms` long at most. */
  work(ms, me) {
    const wants = this.wanted(me), t0 = performance.now(); if (!this.job) this.sweep(wants);
    if (!this.job) { const id = wants.find((i) => !this.places.has(i)); if (id === undefined || performance.now() < this.failed) return; const place = new Place(this.at(id), this.stuffs, this.shapes); this.places.set(id, place); this.job = { place, steps: this.prepare(place), wait: null }; }
    const { job } = this; if (job.wait) return;
    try { while (performance.now() - t0 < ms) { const { done, value } = job.steps.next(); if (done) { this.job = null; job.place.ready = true; this.solid.add(job.place); this.onRaise?.(job.place); this.dirty = true; return; } if (value === 'frame') return; if (value?.then) { job.wait = value; const go = () => { job.wait = null; }; value.then(go, go); return; } } } catch (e) { console.warn(e); this.job = null; this.failed = performance.now() + 4000; this.places.delete(job.place.id); job.place.drop(); }
  }
  *prepare(place) {
    yield* place.raise(this.plan.rooms); const { stuffs, view } = this, used = [...place.used.stuffs]; for (const n of used) stuffs.get(n); for (const n of used) while (stuffs.kept.get(n) && !stuffs.kept.get(n).drawn) { yield stuffs.draw(1); }
    yield Promise.all(used.map((n) => stuffs.kept.get(n)?.ready)); for (const n of used) { const k = stuffs.kept.get(n); for (const t of [k?.map, k?.also]) if (t?.image && !t.sent) { t.sent = true; view.renderer.initTexture(t); yield 'frame'; } }
    place.group.visible = true; view.scene.add(place.group); this.show(); if (!place.at.tunnel) { view.environment(place.theme, place.mood); yield 'frame'; } view.warm(place.group); this.show(); yield 'frame';
  }
  sweep(wants) {
    let gone = false; for (const [id, p] of this.places) if (!wants.includes(id) && p.ready) { this.onDrop?.(p); this.solid.remove(id); p.drop(); this.places.delete(id); this.doors.delete(`${id}-0`); this.doors.delete(`${id}-1`); gone = true; } if (!gone) return;
    const stuffs = new Set(this.keep?.stuffs), shapes = new Set(this.keep?.shapes), themes = new Set(), him = new Set(); for (const p of this.places.values()) { for (const n of p.used?.stuffs || []) stuffs.add(n); for (const n of p.used?.shapes || []) shapes.add(n); themes.add(p.theme); for (const s of p.kit?.statues || []) him.add(s.kind === 'pool' ? 'statue-pool' : 'statue'); } themes.add('tunnel'); this.stuffs.sweep(stuffs); this.shapes.sweep(shapes); this.view.sweep(themes); rest(him);
  }

  /** The two doors of a tunnel: how far open each is, from 0 to 1. */
  door(tunnel, i) { const key = `${tunnel.id}-${i}`; let d = this.doors.get(key); if (!d) { const p = i ? tunnel.path.at(-1) : tunnel.path[0], q = i ? tunnel.path.at(-2) : tunnel.path[1], l = Math.hypot(q.x - p.x, q.z - p.z), n = { x: (q.x - p.x) / l, z: (q.z - p.z) / l }; this.doors.set(key, (d = { tunnel, i, open: 0, was: 0, x: p.x + n.x * HUNG, z: p.z + n.z * HUNG, nx: n.x, nz: n.z, half: 1, room: i ? tunnel.b : tunnel.a, solid: { x: p.x + n.x * HUNG, z: p.z + n.z * HUNG, c: n.z, s: n.x, hx: 1, hz: 0.06, y0: -1, y1: 4 } })); } return d; }
  /** The doors you could come to from here. */
  near() { const n = this.now; return n.tunnel ? [this.door(n, 0), this.door(n, 1)] : n.doors.map((d) => { const t = this.at(this.plan.rooms.length + d.tunnel); return this.door(t, t.a === n.id ? 0 : 1); }); }

  update(dt, me) {
    const { plan } = this, was = this.now; // which place are you in?
    if (!this.now.tunnel) { if (!inside(this.now, me.x, me.z, HUNG)) { const d = this.near().sort((a, b) => square(a, me) - square(b, me))[0]; if (d) this.now = d.tunnel; } } else for (const id of [this.now.a, this.now.b]) if (inside(plan.rooms[id], me.x, me.z, 0)) this.now = plan.rooms[id];
    const shut = []; let moved = false; this.waiting = false;
    for (const d of new Set([...this.near(), ...[...this.doors.values()].filter((o) => o.open > 0)])) {
      const mine = d.tunnel === this.now || d.room === this.now.id, close = mine && square(d, me) < NEAR ** 2, next = this.now.tunnel ? d.room : d.tunnel.id, can = this.isReady(next) && this.isReady(d.tunnel.id); if (close && !can) this.waiting = true; const to = close && can ? 1 : 0;
      if (d.open !== to) { if (to && !d.open) this.onDoor?.(d, true); d.open = Math.max(0, Math.min(1, d.open + Math.sign(to - d.open) * dt * SWING)); if (!to && !d.open) this.onDoor?.(d, false); moved = true; const p = this.places.get(d.tunnel.id); if (p?.parts) { const a = 1.5 * (d.open * d.open * (3 - 2 * d.open)); for (const [n, s] of [['left', -1], ['right', 1]]) { const g = p.parts[`${n}-${d.i}`]; if (g) g.rotation.y = (g.userData.ry ??= g.rotation.y) + s * a; } } }
      if (d.open < 0.5) shut.push(d.solid);
    }
    this.solid.shut = shut; if (was !== this.now) { this.onEnter?.(this.now, was); this.dirty = true; } if (moved || this.dirty) { this.dirty = false; this.show(); }
    // whose light is it? A tunnel's own, but for the end where a door stands open
    let lit = this.now; if (lit.tunnel) { const d = [this.door(lit, 0), this.door(lit, 1)].filter((o) => o.open > 0.02).sort((a, b) => square(a, me) - square(b, me))[0]; if (d) lit = plan.rooms[d.room]; } const place = this.places.get(lit.id); if (place?.ready && this.view.place !== place) { this.view.enter(place); this.view.fresh = false; }
    return { lamps: this.lamps };
  }
  /** Draw only what can be seen from here. */
  show() {
    const lamps = []; const open = (id) => id === this.now.id || (this.now.tunnel ? [0, 1].some((i) => { const d = this.door(this.now, i); return d.room === id && d.open > 0; }) : this.near().some((d) => d.tunnel.id === id && d.open > 0));
    for (const [id, p] of this.places) { if (!p.group) continue; const o = open(id), tunnel = p.at.tunnel, end = tunnel && !o ? (p.at.a === this.now.id ? 0 : p.at.b === this.now.id ? 1 : -1) : -1; p.group.visible = o || end >= 0; p.seen = o; if (tunnel) for (const c of p.group.children) c.visible = o || (end >= 0 && [`end-${end}`, `left-${end}`, `right-${end}`].some((n) => p.parts[n] === c)); if (o && p.lamps) lamps.push(...p.lamps); }
    this.lamps = lamps;
  }
}
