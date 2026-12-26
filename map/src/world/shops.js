import { XS, ZS, PLOT, open, toWorld } from './shambles.js';

/**
 * The shops of the Shambles. Each has a real door on a lane; the room behind it stands
 * high above the town, like the pubs' (see pockets.js), and is a little bigger than its house, or a great deal.
 * `cell` is a square of the plot that the house covers, `side` the wall its door is in, and
 * `lane` the column or row of the open lane that the door gives onto. In the room, x runs
 * across, z = 0 is the wall with the way out and -z goes in. What fills each room, and what
 * is solid in it, is made in shops/ and kept in shopfits.json. No drawing code in here.
 */
const shop = (id, sign, name, cell, side, lane, [w, d, h], door, tint) => ({ id, sign, name, cell, side, lane, w, d, h, door: { x: door, w: 1.1 }, tint });
export const SHOPS = [
  shop('books', 'TOADSTOOLS BOOKSHOP', 'Toadstools Bookshop', [6, 2], 's', 7, [8, 9.5, 4.4], -1.6, [0.75, 1, 0.45]),
  shop('clocks', 'CLOCK MENDER', 'The Clock Mender', [10, 0], 'n', 9, [7.6, 8.5, 4], 1.4, [1, 0.72, 0.34]),
  shop('butcher', 'BUTCHER', 'The Butcher', [10, 2], 'w', 1, [7.6, 8.5, 3.4], 1.5, [1, 0.2, 0.12]),
  shop('apothecary', 'APOTHECARY', 'The Apothecary', [6, 4], 's', 5, [7.6, 8.5, 3.8], 0, [0.35, 1, 0.55]),
  shop('coffins', 'COFFIN MAKER', 'The Coffin Maker', [8, 4], 'n', 7, [14, 18.5, 11.5], 0, [0.9, 0.75, 0.5]), // far bigger than its house: the great doorway stands at its end
  shop('eyes', 'GLASS EYES', 'Glass Eyes', [10, 6], 's', 9, [7, 8, 3.6], 0, [0.5, 0.75, 1]),
  shop('games', 'MUSEUM OF BOARD GAMES', 'The Museum of Board Games', [4, 4], 'n', 3, [9, 9.5, 4], 0, [1, 0.8, 0.5]),
  shop('birds', 'BIRD STUFFER', 'The Bird Stuffer', [2, 3], 'e', 3, [7.6, 8.5, 3.8], -1.4, [1, 0.62, 0.3]),
  shop('tallow', 'TALLOW CHANDLER', 'The Tallow Chandler', [4, 6], 'w', 7, [7.6, 8.5, 3.6], 1.5, [1, 0.6, 0.22]),
  shop('mourning', 'MOURNING WEAR', 'Mourning Wear', [0, 6], 'e', 5, [8, 8.5, 3.8], 0, [0.62, 0.5, 1]),
  shop('gifts', 'CRAFTS AND GIFTS', 'Crafts and Gifts', [0, 2], 'e', 1, [7.6, 8.5, 3.8], -1.4, [0.55, 0.85, 1]),
  shop('boots', 'CORDWAINER', 'The Cordwainer', [4, 0], 'n', 3, [7.6, 8.5, 3.5], 1.5, [1, 0.7, 0.4]),
];
SHOPS.forEach((s, i) => { s.up = 420 + i * 20; });

export const DOOR = { w: 1.04, tall: 2.08, deep: 0.75 }; // the doorway cut into the house
const ALONG = { s: (R, a) => a - R.x0, n: (R, a) => R.x1 - a, e: (R, a) => R.z1 - a, w: (R, a) => a - R.z0 }; // as in build/furnish.js
const OUT = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };

/** Give each shop its house: h.shop, with the doorway in metres along the wall and in the plot. */
export function openShops(houses) {
  for (const s of SHOPS) {
    const [a, b] = s.cell, h = houses.find((q) => a >= q.a0 && a <= q.a1 && b >= q.b0 && b <= q.b1); if (!h) throw new Error(`No house for ${s.name}`);
    const flat = s.side === 's' || s.side === 'n', k = s.lane, over = flat ? open(k, s.side === 's' ? h.b0 - 1 : h.b1 + 1) : open(s.side === 'e' ? h.a1 + 1 : h.a0 - 1, k); if (!over || !h.lane[s.side]) throw new Error(`${s.name} opens onto a wall`);
    const R = h.R, [lo, hi] = flat ? [Math.max(XS[k], R.x0), Math.min(XS[k + 1], R.x1)] : [Math.max(ZS[k + 1], R.z0), Math.min(ZS[k], R.z1)], at = (lo + hi) / 2, mid = ALONG[s.side](R, at), len = flat ? R.x1 - R.x0 : R.z1 - R.z0;
    if (mid - DOOR.w / 2 < 0.2 || mid + DOOR.w / 2 > len - 0.2) throw new Error(`${s.name} has no room for a door`);
    // how far along the wall the open lane goes, either side of the door
    const free = (n) => (flat ? open(n, s.side === 's' ? h.b0 - 1 : h.b1 + 1) : open(s.side === 'e' ? h.a1 + 1 : h.a0 - 1, n)); let n0 = k, n1 = k; while (free(n0 - 1)) n0--; while (free(n1 + 1)) n1++; const span = (flat ? [XS[n0], XS[n1 + 1]] : [ZS[n0], ZS[n1 + 1]]).map((q) => Math.max(0, Math.min(len, ALONG[s.side](R, q)))).sort((p, q) => p - q);
    const u = flat ? at : s.side === 'e' ? R.x1 : R.x0, v = flat ? (s.side === 's' ? R.z1 : R.z0) : at, [nu, nv] = OUT[s.side]; h.shop = { ...s, mid, span, u, v, nu, nv };
  }
  return houses;
}

/** The solid parts of a house, in the plot, with its shop's doorway left out. */
export function solidsOf({ R, shop: s }) {
  if (!s) return [R]; const g = DOOR.w / 2, D = DOOR.deep;
  if (s.nv) { const [z0, z1] = s.nv > 0 ? [R.z1 - D, R.z1] : [R.z0, R.z0 + D]; return [s.nv > 0 ? { ...R, z1: z0 } : { ...R, z0: z1 }, { x0: R.x0, x1: s.u - g, z0, z1 }, { x0: s.u + g, x1: R.x1, z0, z1 }]; }
  const [x0, x1] = s.nu > 0 ? [R.x1 - D, R.x1] : [R.x0, R.x0 + D]; return [s.nu > 0 ? { ...R, x1: x0 } : { ...R, x0: x1 }, { x0, x1, z0: R.z0, z1: s.v - g }, { x0, x1, z0: s.v + g, z1: R.z1 }];
}

/** Each shop's street door in town metres, as pockets.js wants them: its middle, the way out of it, and half its width. */
export function shopDoors(houses) {
  const out = {}; for (const h of houses) if (h.shop) { const { id, u, v, nu, nv } = h.shop, [x, z] = toWorld(u, v); out[id] = { x, z, y: h.y, nx: PLOT.dx * nu - PLOT.dz * nv, nz: PLOT.dz * nu + PLOT.dx * nv, half: DOOR.w / 2 }; } return out;
}
