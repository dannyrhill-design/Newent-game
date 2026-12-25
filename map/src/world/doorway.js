import { Way } from './way.js';

/**
 * The end-game doorway: with every puzzle solved and enough finds collected, a door comes up through a street of the town, a different
 * one each game, always where it can be walked up to and round. Through it is the Red Room. No drawing code in here.
 */
export const GATE = { half: 1.9, deep: 0.62, tall: 5.4, room: 0.9, far: 55, least: 45 }; // metres: half its width, half its thickness, how tall; what is left free beside it; how far off it comes up at most and at least, if there is such a place

/** Whether a door could stand at `p` across the way { dx, dz }: nothing in it or in front of it, level, and room to get by on at least one side. */
export function fits(p, physics, terrain) {
  const at = (side, fore) => [p.x - p.dz * side + p.dx * fore, p.z + p.dx * side + p.dz * fore], clear = (side, fore, r = 0.4) => !physics.blocked(...at(side, fore), r), y = terrain.height(p.x, p.z);
  for (const side of [-GATE.half, -1, 0, 1, GATE.half]) for (const fore of [-1.4, 0, 1.4, 3, 4.5]) { if (Math.abs(side) > 1 && fore > 3) continue; if (!clear(side, fore) || Math.abs(terrain.height(...at(side, fore)) - y) > 0.45) return false; }
  return [-1, 1].some((e) => [-1.5, 0, 1.5].every((fore) => clear(e * (GATE.half + GATE.room), fore)));
}

/** One place out of `places` ({ x, z, dx, dz, street }), never where `from` stands, and never in sight of the glass. Returns `at` for the way in, or null. */
export function pickDoorway(places, physics, terrain, from, random = Math.random) {
  const good = places.filter((p) => terrain.beyond(p.x, p.z) < -25 && Math.hypot(p.x - from.x, p.z - from.z) > GATE.least && fits(p, physics, terrain)); if (!good.length) return null;
  const p = good[Math.floor(random() * good.length)], view = (k) => { let d = 4; while (d < 40 && !physics.blocked(p.x + p.dx * d * k, p.z + p.dz * d * k, 0.6)) d += 4; return d; }, k = fits({ ...p, dx: -p.dx, dz: -p.dz }, physics, terrain) && view(-1) > view(1) ? -1 : 1;
  return { x: p.x, z: p.z, y: terrain.height(p.x, p.z), fx: p.dx * k, fz: p.dz * k, r: GATE.deep, porch: 1.15, half: 0.85, street: p.street };
}

/** As the big top, but flat: it is walked round, and its place is only chosen once it is wanted. */
export class Doorway extends Way {
  constructor(o) { super({ at: { x: 0, y: -99, z: 0, fx: 0, fz: 1, r: GATE.deep, porch: 1.15, half: 0.85 }, seen: GATE.far, rise: 9, wait: 5, ...o }); }
  reset() { super.reset(); this.placed = false; }
  /** `choose(player)` gives it somewhere to stand. */
  update(dt, player, free) {
    if (!this.placed && player && free && this.due()) { const at = this.choose?.(player); if (at) { this.at = at; this.placed = true; this.words = { near: `A door stands in ${at.street}. Go through it.`, far: `A door is coming up through ${at.street}. Follow the red mark on your map.` }; } }
    if (!this.placed) player = null; super.update(dt, player, free);
  }
  get calling() { return this.placed && super.calling; }
  push(p) {
    if (this.lift < 0.02 || this.inRoom) return; const [side, fore] = this.local(p), pad = 0.32, W = GATE.half + pad, D = GATE.deep + pad; if (Math.abs(side) > W || Math.abs(fore) > D) return;
    if (this.state === 'up' && fore > 0 && Math.abs(side) < this.at.half + pad) return; // in between the leaves
    const { x, z, fx, fz } = this.at, out = W - Math.abs(side) < D - Math.abs(fore), s = out ? Math.sign(side || 1) * W : side, f = out ? fore : Math.sign(fore || 1) * D; p.x = x + fz * s + fx * f; p.z = z - fx * s + fz * f;
  }
}
