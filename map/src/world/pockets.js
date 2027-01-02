import { VENUES } from './layout.js';

/**
 * The three pubs, and the club in Chamber 22, are bigger inside than out. Each has its real door in the street; the
 * room behind it stands far above the town where nothing can see it, and stepping over
 * the threshold takes you there. No drawing code in here.
 */
export const POCKETS = [
  { id: 'roadhouse', name: 'The George Hotel', w: 26, d: 21, h: 6.6, up: 300, door: { x: 4.5, w: 1.7 } },
  { id: 'tavern', name: 'The Black Dog', w: 21, d: 16, h: 6.2, up: 340, door: { x: -5.5, w: 1.3 } },
  { id: 'gastro', name: 'The Red Lion', w: 25, d: 15, h: 3.7, up: 380, door: { x: 0, w: 1.6 } },
  { id: 'glam', name: 'Chamber 22', w: 30, d: 30, h: 8.4, up: 740, door: { x: 0, w: 1.9 } },
];

/** Each pub's street door: its middle, the way out of it, and half its width. `george` is that house's plot. */
export function streetDoors(george) {
  const place = (p, x, z, nx, nz, half) => ({ x: p.x + p.dx * x - p.dz * z, z: p.z + p.dz * x + p.dx * z, nx: p.dx * nx - p.dz * nz, nz: p.dz * nx + p.dx * nz, half });
  const kind = (k) => VENUES.find((v) => v.kind === k), U = george.w / 4;
  return { roadhouse: place(george, U * 2.5 - 1.35, -3.225, 1, 0, 0.5), tavern: place(kind('dog'), 12.87, 0, 0, 1, 0.5), gastro: place(kind('lion'), 12.7, 0, 0, 1, 0.5), glam: place(kind('chamber'), 5.75, 0, 0, 1, 0.6) };
}

const WALK = 0.26, WAKE = 0.5; // seconds to fade out, and back in

/** Watches the doors and carries you through them. `veil` is how dark the screen is, 0 to 1. */
export class Doors {
  /** `places`: the rooms behind the doors, as in POCKETS; `doors`: where each one's door is in the street. */
  constructor(doors, terrain, places = POCKETS) {
    this.list = places.map((p) => { const o = doors[p.id]; return { ...p, out: o, y: p.up, x: o.x, z: o.z }; });
    this.terrain = terrain; this.inside = null; this.veil = 0; this.going = null; this.onSwap = null;
    this.ready = () => true; // can you step into this room? false: hold on a moment; null: its door will not open
  }

  /** Back in the street, with nothing going on. */
  reset() { this.inside = this.going = null; this.veil = 0; }

  /** The door you are stepping through right now, if any. */
  crossing(p) {
    const q = this.inside;
    if (q) return p.z - q.z > -0.4 && Math.abs(p.x - q.x - q.door.x) < q.door.w / 2 + 0.2 ? q : null;
    return this.list.find(({ out }) => { const ax = p.x - out.x, az = p.z - out.z, far = ax * out.nx + az * out.nz; return !out.shut?.() && p.y < 100 && far < 0.02 && far > -1.1 && Math.abs(-ax * out.nz + az * out.nx) < out.half + 0.1; });
  }

  update(dt, player) {
    if (this.going) {
      this.veil = Math.min(1, this.veil + dt / WALK); if (this.veil < 1) return;
      const open = this.inside ? true : this.ready(this.going); if (open === false) return;
      if (open === null) { const { out } = this.going; this.going = null; player.held = false; player.place(out.x + out.nx * 0.75, out.z + out.nz * 0.75, player.yaw, player.pitch); return; }
      const q = this.going, { out } = q, inward = Math.atan2(out.nx, out.nz); this.going = null; player.held = false;
      if (this.inside) { this.inside = null; player.place(out.x + out.nx * 0.75, out.z + out.nz * 0.75, player.yaw + inward, player.pitch); } // back into the street, still walking the way you were
      else { this.inside = q; player.place(q.x + q.door.x, q.z - 1.3, player.yaw - inward, player.pitch, q.y + 1); }
      this.onSwap?.(this.inside); return;
    }
    if (this.veil > 0) this.veil = Math.max(0, this.veil - dt / WAKE);
    const q = this.crossing(player.pos); if (q && !player.held) { this.going = q; player.held = true; }
  }
}
