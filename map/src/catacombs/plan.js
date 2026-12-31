import { HUB, into, out } from './layout.js';
import { inside } from './solid.js';
import { WIDE } from './rooms/tunnel.js';

/**
 * The map, and how much of it you have seen. You see what is within a few metres, and never through a wall: each room
 * and tunnel keeps the squares of its own floor you have been near. No drawing code in here except `Chart` below.
 */
export const CELL = 2, SIGHT = 7;
export class Seen {
  /** `kept`: what `save()` gave before. */
  constructor(plan, kept = {}) { this.plan = plan; this.of = new Map(Object.entries(kept).map(([id, list]) => [+id, new Set(list)])); this.rooms = new Set([...this.of.keys()].filter((id) => id < plan.rooms.length)); this.fresh = []; }
  /** You are at x, z in a place. True if that showed you anything new. */
  look(at, x, z) {
    let set = this.of.get(at.id), any = false; if (!set) { this.of.set(at.id, (set = new Set())); if (!at.tunnel) this.rooms.add(at.id); } const p = at.tunnel || at.round ? { x, z } : into(at, x, z), n = Math.ceil(SIGHT / CELL), cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { if (Math.hypot(i, j) * CELL > SIGHT) continue; const key = `${cx + i},${cz + j}`; if (set.has(key)) continue; const q = [(cx + i + 0.5) * CELL, (cz + j + 0.5) * CELL], w = at.tunnel || at.round ? { x: q[0], z: q[1] } : out(at, ...q); if (at.tunnel ? !nearPath(at.path, w, WIDE / 2 + CELL * 0.7) : !inside(at, w.x, w.z, CELL * 0.7)) continue; set.add(key); this.fresh.push([at, w]); any = true; }
    return any;
  }
  /** Every square seen so far, as [place, middle]. */
  *all() { for (const [id, set] of this.of) { const at = this.plan.rooms[id] || this.plan.tunnels[id - this.plan.rooms.length]; for (const key of set) { const [i, j] = key.split(',').map(Number), q = [(i + 0.5) * CELL, (j + 0.5) * CELL]; yield [at, at.tunnel || at.round ? { x: q[0], z: q[1] } : out(at, ...q)]; } } }
  save() { return Object.fromEntries([...this.of].map(([id, set]) => [id, [...set]])); }
}
export function nearPath(path, p, by) { for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) <= by) return true; } return false; }

const TINT = { hub: '#a58a62', louis: '#c9a24c', church: '#9b93a3', art: '#b56b57', glass: '#7fa365', manor: '#a87b4e', play: '#c78fb0', water: '#5fa0ae' };
export class Chart {
  constructor(plan, seen, canvas) { Object.assign(this, { plan, seen, canvas }); this.size = 1536; this.k = this.size / (plan.radius * 2 + 8); this.sheet = document.createElement('canvas'); this.sheet.width = this.sheet.height = this.size; this.pen = this.sheet.getContext('2d'); this.pen.translate(this.size / 2, this.size / 2); this.pen.scale(this.k, this.k); for (const c of seen.all()) this.show(...c); }
  outline(c, at, by = 0) { c.beginPath(); if (at.round) c.arc(at.x, at.z, HUB.r + by, 0, 7); else if (at.tunnel) { const [a, , , d] = at.path; c.moveTo(a.x, a.z); for (const p of at.path.slice(1, -1)) c.lineTo(p.x, p.z); c.lineTo(d.x, d.z); } else { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j], n) => { const p = out(at, i * (at.w / 2 + by), j * (at.d / 2 + by)); c[n ? 'lineTo' : 'moveTo'](p.x, p.z); }); c.closePath(); } }
  /** Uncovers one square: the piece of the plan that lies in it, and no more. */
  show(at, w) {
    const c = this.pen; c.save(); c.beginPath(); c.arc(w.x, w.z, CELL * 0.95, 0, 7); c.clip();
    if (at.tunnel) { this.outline(c, at); c.strokeStyle = 'rgba(214,200,172,.8)'; c.lineWidth = WIDE + 0.7; c.stroke(); c.strokeStyle = '#4b4238'; c.lineWidth = WIDE - 0.3; c.stroke(); }
    else { this.outline(c, at); c.fillStyle = '#17130f'; c.fill(); c.globalAlpha = 0.62; c.fillStyle = TINT[at.theme]; c.fill(); c.globalAlpha = 1; c.strokeStyle = '#e6dfcd'; c.lineWidth = 0.9; c.stroke(); c.lineWidth = 1.5; c.strokeStyle = '#4b4238'; for (const d of at.doors) { const t = at.round ? [-d.nz, d.nx] : [d.nz ? 1 : 0, d.nx ? 1 : 0], a = out(at, d.x - t[0], d.z - t[1]), b = out(at, d.x + t[0], d.z + t[1]); c.beginPath(); c.moveTo(a.x, a.z); c.lineTo(b.x, b.z); c.stroke(); } }
    c.restore();
  }
  /** Draws the part round `me` {x, z, yaw}, or all of it. `taken`: the rooms whose vial you have; `t` in seconds. */
  draw(me, big, taken, t = 0) {
    for (const f of this.seen.fresh) this.show(...f); this.seen.fresh.length = 0; const { canvas } = this, r = Math.min(2, devicePixelRatio || 1), n = Math.round(canvas.clientWidth * r); if (!n) return; if (canvas.width !== n) canvas.width = canvas.height = n;
    const c = canvas.getContext('2d'), across = big ? this.plan.radius * 2 + 8 : 64, s = n / across, x = big ? 0 : me.x, z = big ? 0 : me.z; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.fillStyle = 'rgba(8,6,6,.62)'; c.beginPath(); c.arc(n / 2, n / 2, n / 2, 0, 7); c.fill(); c.save(); c.clip(); c.translate(n / 2, n / 2); c.scale(s, s); c.translate(-x, -z); const half = this.size / 2 / this.k; c.drawImage(this.sheet, -half, -half, half * 2, half * 2);
    for (const id of Object.values(this.plan.vials)) { if (!this.seen.rooms.has(id)) continue; const at = this.plan.rooms[id], got = taken.has(id); this.outline(c, at); c.fillStyle = got ? 'rgba(70,190,90,.55)' : `rgba(214,30,24,${0.5 + 0.14 * Math.sin(t * 3)})`; c.fill(); c.strokeStyle = got ? '#8df0a0' : '#ff6a58'; c.lineWidth = big ? 1.4 : 0.8; c.stroke(); }
    c.translate(me.x, me.z); c.rotate(-me.yaw); const q = (big ? 13 : 8) * r / s; c.beginPath(); c.moveTo(0, -q * 0.62); c.lineTo(q * 0.4, q * 0.42); c.lineTo(0, q * 0.2); c.lineTo(-q * 0.4, q * 0.42); c.closePath(); c.fillStyle = '#fff6dd'; c.strokeStyle = '#1a0c08'; c.lineWidth = 1.6 * r / s; c.stroke(); c.fill(); c.restore();
  }
}
