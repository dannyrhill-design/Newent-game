import { STREETS } from './streets.js';
import { GROUNDS } from './grounds.js';

/**
 * Which part of Newent you are in, as a blend. No sound in here: it only answers
 * "how much of each mood is there at this spot", in shares that add up to 1.
 * The edges are wide and soft, so walking from one part to the next takes the
 * music with it gradually.
 */
export const MOOD_NAMES = ['square', 'church', 'lake', 'homes', 'railway', 'fields', 'fayre', 'birds', 'scarecrows', 'club', 'redroom', 'george', 'blackdog', 'redlion', 'glam', 'day'];

/** Places with a mood of their own: x, z, metres of it at full strength, and metres to where it is gone. */
export const PLACES = [['fayre', 'fayre', 22, 75], ['birds', 'mews', 18, 60], ['scarecrows', 'butts', 20, 70], ['scarecrows', 'crofts', 20, 70], ['railway', 'halt', 20, 50]].filter(([, g]) => GROUNDS[g]).map(([mood, g, full, none]) => [mood, ...GROUNDS[g].at, full, none]);

/** Rooms set the mood by themselves. A room that isn't listed keeps the mood of the street outside. */
export const ROOM_MOODS = { "St Mary's Church": 'church', 'The Circle Club': 'club', 'The Market House': 'square', 'Chamber 22': 'glam', 'Newent Library': 'church', 'The Black Dog': 'blackdog', 'The Red Lion': 'redlion', 'The George Hotel': 'george', 'Holts Health Centre': 'church', 'The Green Lobby': 'church', 'The Purple Lobby': 'church', 'The Yellow Lobby': 'club', 'The Gold Lobby': 'church', 'The curtain maze': 'club', 'The Red Room': 'redroom' };

/** The same place once Newent is saved: every lonely outdoor mood gives way to the bright one. The lake, the church and the rooms keep their own. */
export function sunny(shares) { const out = { ...shares }; for (const n of ['square', 'homes', 'railway', 'fields', 'fayre', 'birds', 'scarecrows']) { out.day += out[n]; out[n] = 0; } return out; }

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const near = (full, none, d) => 1 - smooth(full, none, d);
const CELL = 40, REACH = 120;

const inside = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[i], [bx, bz] = pts[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };

/** Metres from a point to a polyline. */
function distance(pts, x, z) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
/** The same for an area, 0 anywhere inside it. */
const toArea = (pts, x, z) => (inside(pts, x, z) ? 0 : distance([...pts, pts[0]], x, z));

export class Moods {
  /** `data` is world.json. */
  constructor(data) {
    this.lake = data.lakes.reduce((a, b) => (b.pts.length > a.pts.length ? b : a)).pts;
    this.graves = data.areas.filter((a) => /^(cemetery|grave_yard)$/.test(a.cls)).map((a) => a.pts);
    this.rail = data.rail; this.streets = Object.values(STREETS); this.cells = new Map();
    for (const [x, z] of data.buildings) { const k = this.key(x, z); this.cells.has(k) ? this.cells.get(k).push([x, z]) : this.cells.set(k, [[x, z]]); }
  }

  key(x, z) { return Math.floor(x / CELL) * 4096 + Math.floor(z / CELL); }

  /** Roughly how many buildings stand round a point, nearer ones counting for more. */
  built(x, z) {
    let n = 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const [bx, bz] of this.cells.get(this.key(x + i * CELL, z + j * CELL)) || []) n += near(0, REACH, Math.hypot(bx - x, bz - z));
    return n;
  }

  /** Shares of each mood at a spot, adding up to 1. `room` is the name of the room you are in, if any. */
  at(x, z, room) {
    const out = Object.fromEntries(MOOD_NAMES.map((n) => [n, 0]));
    if (ROOM_MOODS[room]) { out[ROOM_MOODS[room]] = 1; return out; }
    // the strongest places take their share first, and what is left goes on down the list
    let left = 1; const take = (name, k) => { out[name] += left * k; left *= 1 - k; };
    for (const [name, px, pz, full, none] of PLACES) take(name, near(full, none, Math.hypot(x - px, z - pz)));
    take('lake', near(25, 100, toArea(this.lake, x, z)));
    take('church', near(2, 45, Math.min(...this.graves.map((g) => toArea(g, x, z)))));
    take('square', near(25, 95, Math.min(...this.streets.map((s) => distance(s, x, z)))));
    take('railway', near(15, 80, Math.min(...this.rail.map((r) => distance(r, x, z)))));
    take('homes', smooth(0.8, 11, this.built(x, z)));
    out.fields += left;
    return out;
  }
}
