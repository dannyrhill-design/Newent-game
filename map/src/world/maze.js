/**
 * The Market House puzzle: a maze of curtains after the one at Hampton Court. Like it, this is a
 * trapezium of lanes running round one another, with the way in at the middle of the long side, a
 * choice of left or right at once, blind ends on both sides, and a loop that brings the careless back to where
 * they were. The lanes are my own drawing in that manner, not a copy of the real plan.
 *
 * It is worked out on a grid of squares, W across and H deep, y = 0 at the short far side. No drawing code in here.
 */
export const W = 19, H = 11, CELL = 2, NARROW = 0.26, TIME = 210; // metres a square; how much narrower the far side is; seconds allowed, the owner's choice; tools/walk_maze.mjs shows how many newcomers that lets through

const key = (x, y) => y * W + x, ring = (x, y) => Math.min(x, y, W - 1 - x, H - 1 - y);
const links = new Set(), pair = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`), join = (x, y, u, v) => links.add(pair(key(x, y), key(u, v))), part = (x, y, u, v) => links.delete(pair(key(x, y), key(u, v)));

export const ENTRY = [9, 10], GOAL = [9, 5];
const HALL = (x, y) => x >= 7 && x <= 11 && y >= 4 && y <= 6; // the open place in the middle

// four lanes, each running right round
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [u, v] of [[x + 1, y], [x, y + 1]]) {
  if (u >= W || v >= H) continue; const a = ring(x, y), b = ring(u, v);
  if ((a < 4 && a === b) || (HALL(x, y) && HALL(u, v))) join(x, y, u, v);
}
// stops across the lanes
for (const c of [[9, 0, 10, 0], [9, 9, 10, 9], [6, 1, 7, 1], [2, 5, 2, 6], [16, 4, 16, 5], [9, 7, 10, 7]]) part(...c);
// ways through from one lane to the next: the short way is the first five
for (const c of [[0, 4, 1, 4], [5, 9, 5, 8], [13, 8, 13, 7], [15, 5, 14, 5], [12, 4, 11, 4], [18, 7, 17, 7], [12, 1, 12, 2], [4, 2, 4, 3], [3, 5, 4, 5]]) join(...c);
// the small folds either side of the middle
for (const c of [[14, 5, 14, 4], [14, 4, 13, 4], [13, 4, 12, 4], [14, 5, 14, 6], [14, 6, 13, 6], [13, 6, 12, 6], [12, 6, 12, 5], [12, 5, 13, 5], [4, 5, 4, 4], [4, 4, 5, 4], [5, 4, 6, 4], [6, 4, 6, 5], [6, 5, 5, 5], [4, 5, 4, 6], [4, 6, 5, 6], [5, 6, 6, 6]]) join(...c);

/** Can you walk straight from one square to its neighbour? */
export const open = (x, y, u, v) => links.has(pair(key(x, y), key(u, v)));

/** Metres from the middle of the maze: grid corners, or squares given as x + 0.5. z = 0 is the long near side, and -z goes in. */
export function at(gx, gy) { const z = -(H - gy) * CELL; return [(gx - W / 2) * CELL * (1 - NARROW * (1 - gy / H)), z]; }
export const middle = (x, y) => at(x + 0.5, y + 0.5);
export const DEPTH = H * CELL, HALF = (W * CELL) / 2;

/** The curtains, as straight runs between two corners: [[x, z], [x, z]] in metres. The way in is hung too, behind you. */
export function curtains() {
  const runs = [], line = (n, shut, put) => { let from = null; for (let i = 0; i <= n; i++) { const s = i < n && shut(i); if (s && from === null) from = i; if (!s && from !== null) { runs.push(put(from, i)); from = null; } } };
  for (let y = 0; y <= H; y++) line(W, (x) => y === 0 || y === H || !open(x, y - 1, x, y), (a, b) => [at(a, y), at(b, y)]);
  for (let x = 0; x <= W; x++) line(H, (y) => x === 0 || x === W || !open(x - 1, y, x, y), (a, b) => [at(x, a), at(x, b)]);
  return runs;
}

/** Steps from a square to every square that can be reached. */
export function steps(from = ENTRY) {
  const d = new Map([[key(...from), 0]]), todo = [from];
  while (todo.length) { const [x, y] = todo.shift(); for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (u >= 0 && v >= 0 && u < W && v < H && open(x, y, u, v) && !d.has(key(u, v))) { d.set(key(u, v), d.get(key(x, y)) + 1); todo.push([u, v]); } }
  return { of: (x, y) => d.get(key(x, y)), size: d.size };
}
