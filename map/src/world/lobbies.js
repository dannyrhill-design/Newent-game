import { CHURCH, MARKET_HOUSE, VENUES } from './layout.js';
import { DEPTH, ENTRY, GOAL, HALF, TIME, curtains, middle } from './maze.js';

/**
 * The five puzzles: where each lobby is entered, its colours and its flowers, and getting in and out.
 * Like the pubs' rooms, the lobbies stand far above the town, and stepping through a curtain takes
 * you there. All five are one room, hung in different cloth. No drawing code in here.
 *
 * hint: what the Beast says of it when he has no recording. tint: the cloth, as linear light for `drape`. glow: the light that escapes round the curtain.
 */
export const PUZZLES = [
  { id: 'market', place: 'The Market House', lobby: 'The Market House', flower: 'sunflower', flowers: 'sunflowers', puzzle: 'The curtain maze', hint: 'Try the Market House, and look for blue curtains.', tint: [0.02, 0.075, 0.5], glow: [0.25, 0.45, 1] },
  { id: 'library', place: 'Newent Library', lobby: 'The Green Lobby', flower: 'carnation', flowers: 'carnations', puzzle: 'The river crossing', hint: 'Go to the library. Walk past all the books, and find the green curtain.', tint: [0.012, 0.23, 0.06], glow: [0.3, 1, 0.45] },
  { id: 'surgery', place: 'Holts Health Centre', lobby: 'The Purple Lobby', flower: 'rose', flowers: 'roses', puzzle: 'The mislabelled antidote', hint: 'Visit the doctor. Go to the very last room, and look for purple.', tint: [0.17, 0.018, 0.36], glow: [0.7, 0.3, 1] },
  { id: 'club', place: 'The Circle Club', lobby: 'The Yellow Lobby', flower: 'tulip', flowers: 'tulips', puzzle: 'The fortune teller', hint: 'Go to the Circle Club, and look for yellow curtains at the back.', tint: [0.86, 0.52, 0.025], glow: [1, 0.8, 0.25] },
  { id: 'church', place: "St Mary's Church", lobby: 'The Gold Lobby', flower: 'daffodil', flowers: 'daffodils', puzzle: 'The broken picture', hint: 'Follow the tall spire to the church, and look behind the altar for gold.', tint: [0.56, 0.29, 0.055], glow: [1, 0.68, 0.3] },
];
export const LOBBY = { size: 9, h: 4.7, door: 1.3, up: 800, step: 20 }; // metres; how far up the first stands, and from one to the next
export const MAZE = { id: 'maze', name: 'The curtain maze', up: 920, h: 3.3, time: TIME };
export const TABLE = { size: 0.92, h: 0.78 }; // the table with the vase, in the middle

const wall = (p, y, x, z, nx, nz, half) => ({ x: p.x + p.dx * x - p.dz * z, z: p.z + p.dz * x + p.dx * z, y, nx: p.dx * nx - p.dz * nz, nz: p.dz * nx + p.dx * nz, half });

/**
 * Where you go in: a spot on a wall at floor height, and the way out of it. `club` is that house's plot; `floors` gives the
 * height of the floor in each building: { market, library, surgery, club, church }.
 */
export function entrances(club, floors) {
  const kind = (k) => VENUES.find((v) => v.kind === k);
  return {
    market: wall(MARKET_HOUSE, floors.market, -3.85, MARKET_HOUSE.width / 2 - 0.02, 0, 1, 0.5),
    library: wall(kind('library'), floors.library, 0.32, -5.3, 1, 0, 0.62),
    surgery: wall(kind('surgery'), floors.surgery, 6.15, -10.42, -1, 0, 0.56),
    club: wall(club, floors.club, 2.95, -7.15, 0, 1, 0.62),
    church: wall(CHURCH, floors.church, 34.42, -12.2, -1, 0, 0.75),
  };
}

const OUT = 0.26, IN = 0.5; // seconds to fade out, and back in

/**
 * Moves the player between the town, a lobby and the maze, with the screen dark meanwhile. `at` is the puzzle whose lobby or
 * maze you are in, `maze` whether it is the maze. `veil` is how dark the screen is, 0 to 1.
 */
export class Halls {
  constructor(ways) { this.ways = ways; this.at = null; this.maze = false; this.veil = 0; this.going = null; this.wait = 0; this.onSwap = null; }

  /** The middle of a room's near wall, in town metres. */
  origin(p, maze = false) { const w = this.ways[p.id]; return { x: w.x, y: maze ? MAZE.up : LOBBY.up + PUZZLES.indexOf(p) * LOBBY.step, z: w.z }; }

  /** The curtain, or the door, you are walking through right now, if any. */
  crossing(p) {
    if (this.maze) return null;
    if (this.at) { const o = this.origin(this.at); return p.z - o.z > -0.42 && Math.abs(p.x - o.x) < LOBBY.door / 2 ? 'out' : null; }
    return PUZZLES.find(({ id }) => { const w = this.ways[id], ax = p.x - w.x, az = p.z - w.z, far = ax * w.nx + az * w.nz, near = id === 'market' ? 0.02 : 0.52; return Math.abs(p.y - w.y) < 0.9 && far < near && far > -1.1 && Math.abs(-ax * w.nz + az * w.nx) < w.half; }) || null;
  }

  /** Go dark, do `then` (which may take its time), and come back. */
  go(player, then) { if (this.going) return; this.going = then; player.held = true; player.vel.set(0, 0, 0); }

  toLobby(player, p, atTable = false) { const o = this.origin(p), yaw = atTable ? 0 : player.yaw - Math.atan2(this.ways[p.id].nx, this.ways[p.id].nz); this.at = p; this.maze = false; player.place(o.x, o.z - (atTable ? LOBBY.size / 2 - 1.75 : 1.25), yaw, atTable ? -0.32 : player.pitch, o.y + 1); this.onSwap?.(); }
  toMaze(player, p) { const o = this.origin(p, true), [x, z] = middle(...ENTRY); this.at = p; this.maze = true; player.place(o.x + x, o.z + z, 0, 0, o.y + 1); this.onSwap?.(); }
  /** Back through the curtain, still walking the way you were. */
  toTown(player) { const p = this.at, w = this.ways[p.id]; this.at = null; this.maze = false; const d = p.id === 'market' ? 0.7 : 0.95; player.place(w.x + w.nx * d, w.z + w.nz * d, player.yaw + Math.atan2(w.nx, w.nz), player.pitch, w.y + 0.2); this.onSwap?.(); }
  /** Anywhere else: whoever calls this says where. */
  leave() { this.at = null; this.maze = false; this.onSwap?.(); }

  /** Has the middle of the maze been reached? */
  home(pos) { if (!this.maze) return false; const o = this.origin(this.at, true), [x, z] = middle(...GOAL); return Math.hypot(pos.x - o.x - x, pos.z - o.z - z) < 1.7; }

  reset() { this.at = this.going = null; this.maze = false; this.veil = 0; this.busy = false; }

  update(dt, player) {
    if (this.busy) return;
    if (this.going) {
      this.veil = Math.min(1, this.veil + dt / OUT); if (this.veil < 1) return; const then = this.going; this.going = null; player.held = false;
      const after = then(); if (after?.then) { this.busy = true; after.finally(() => { this.busy = false; }); } return;
    }
    if (this.veil > 0) this.veil = Math.max(0, this.veil - dt / IN); if (player.held) return;
    const q = this.crossing(player.pos); if (q) this.go(player, () => (q === 'out' ? this.toTown(player) : this.toLobby(player, q)));
  }
}

/** Files the floors and walls of the five lobbies and the maze. */
export function hallSolids(physics, halls) {
  const box = (o, x0, x1, z0, z1, y0, y1, more) => physics.addBox({ x: o.x + (x0 + x1) / 2, z: o.z + (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0: o.y + y0, y1: o.y + y1, pocket: true, ...more }), S = LOBBY.size, h = S / 2, thick = 0.24;
  for (const p of PUZZLES) {
    const o = halls.origin(p), t = TABLE.size / 2;
    for (const e of [-1, 1]) box(o, e < 0 ? -h - 1 : h - thick, e < 0 ? -h + thick : h + 1, -S - 1, 1, -2, 6); box(o, -h, h, -S - 1, -S + thick, -2, 6); box(o, -h, -LOBBY.door / 2, -thick, 1, -2, 6); box(o, LOBBY.door / 2, h, -thick, 1, -2, 6); box(o, -1, 1, 0.1, 1, -2, 6);
    box(o, -t, t, -h - t, -h + t, -1, TABLE.h, { seeThrough: true }); for (const e of [-1, 1]) box(o, e * (h - 0.75) - 0.18, e * (h - 0.75) + 0.18, -S + 0.57, -S + 0.93, -1, 1.7, { seeThrough: true });
    physics.addFloor({ x: o.x, z: o.z - h, hx: h, hz: h + 1, y0: o.y, pocket: true }); physics.addRoom({ name: p.lobby, puzzle: p.id, x: o.x, z: o.z - h, dx: 1, dz: 0, hx: h, hz: h + 1, y0: o.y - 0.3, y1: o.y + LOBBY.h, pocket: true });
  }
  const o = halls.origin(PUZZLES[0], true), [gx, gz] = middle(...GOAL);
  for (const [[ax, az], [bx, bz]] of curtains()) { const l = Math.hypot(bx - ax, bz - az); physics.addBox({ x: o.x + (ax + bx) / 2, z: o.z + (az + bz) / 2, dx: (bx - ax) / l, dz: (bz - az) / l, hx: l / 2 + 0.1, hz: 0.14, y0: o.y - 1, y1: o.y + 5, pocket: true }); }
  box(o, gx - 0.3, gx + 0.3, gz - 0.3, gz + 0.3, -1, 1, { seeThrough: true });
  physics.addFloor({ x: o.x, z: o.z - DEPTH / 2, hx: HALF + 1, hz: DEPTH / 2 + 1, y0: o.y, pocket: true }); physics.addRoom({ name: MAZE.name, puzzle: 'market', x: o.x, z: o.z - DEPTH / 2, dx: 1, dz: 0, hx: HALF + 1, hz: DEPTH / 2 + 1, y0: o.y - 0.3, y1: o.y + 5, pocket: true });
}
