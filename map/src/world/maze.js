/**
 * The Market House puzzle: a maze of curtains in the manner of the one at Hampton Court: a trapezium of lanes running
 * round one another, with the way in at the middle of the long side and a choice of left or right at once. It is a simple
 * one, my own drawing: three lanes round an open middle. The outermost runs right round, so left and right both get there,
 * right sooner; the next is stopped at one corner, which makes two blind ends; the innermost runs right round again.
 * Lanes only ever stop at a corner, against the side of another lane, never at a curtain hung across a straight one.
 *
 * It is worked out on a grid of squares, W across and H deep, y = 0 at the short far side. No drawing code in here.
 */
export const W = 11, H = 9, CELL = 2.2, NARROW = 0.22, TIME = 210; // metres a square; how much narrower the far side is; seconds allowed, the owner's choice; tools/walk_maze.mjs shows how many newcomers that lets through

const key = (x, y) => y * W + x, ring = (x, y) => Math.min(x, y, W - 1 - x, H - 1 - y), within = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const links = new Set(), pair = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`), join = (x, y, u, v) => links.add(pair(key(x, y), key(u, v))), part = (x, y, u, v) => links.delete(pair(key(x, y), key(u, v)));

export const ENTRY = [5, 8], GOAL = [5, 4];
export const hall = (x, y) => x >= 3 && x <= 7 && y >= 3 && y <= 5; // the open place in the middle

// three lanes, each running right round
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [u, v] of [[x + 1, y], [x, y + 1]]) {
  if (!within(u, v)) continue; const a = ring(x, y), b = ring(u, v);
  if ((a < 3 && a === b) || (hall(x, y) && hall(u, v))) join(x, y, u, v);
}
part(1, 6, 1, 7); // the one stop, at a corner of the middle lane
for (const c of [[10, 4, 9, 4], [4, 1, 4, 2], [2, 4, 3, 4]]) join(...c); // the ways through, from each lane to the next and into the middle

/** Can you walk straight from one square to its neighbour? */
export const open = (x, y, u, v) => links.has(pair(key(x, y), key(u, v)));

/** The squares you can walk to from this one. */
export const near = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([u, v]) => within(u, v) && open(x, y, u, v));
/** A place with a choice to make: where lanes meet, and the way in. */
export const junction = (x, y) => !hall(x, y) && (near(x, y).length > 2 || (x === ENTRY[0] && y === ENTRY[1]));

/** Metres from the middle of the maze: grid corners, or squares given as x + 0.5. z = 0 is the long near side, and -z goes in. */
export function at(gx, gy) { const z = -(H - gy) * CELL; return [(gx - W / 2) * CELL * (1 - NARROW * (1 - gy / H)), z]; }
export const middle = (x, y) => at(x + 0.5, y + 0.5);
/** Which square a spot in metres is in: the other way about from `middle`. */
export function square(x, z) { const gy = H + z / CELL, gx = x / (CELL * (1 - NARROW * (1 - gy / H))) + W / 2, q = [Math.floor(gx), Math.floor(gy)]; return within(...q) ? q : null; }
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
  while (todo.length) { const [x, y] = todo.shift(); for (const [u, v] of near(x, y)) if (!d.has(key(u, v))) { d.set(key(u, v), d.get(key(x, y)) + 1); todo.push([u, v]); } }
  return { of: (x, y) => d.get(key(x, y)), size: d.size };
}

const left = steps(GOAL), onward = (q) => near(...q).reduce((a, b) => (left.of(...b) < left.of(...a) ? b : a)), same = (a, b) => a[0] === b[0] && a[1] === b[1];

/** Which way to go from a spot at a junction, or a step short of one or past it: { x, z }, one metre long. Nothing anywhere else. */
export function wayOn(x, z) {
  const q = square(x, z); if (!q || hall(...q)) return null; const far = (c) => { const [u, v] = middle(...c); return Math.hypot(u - x, v - z); };
  const j = junction(...q) ? q : near(...q).filter((c) => junction(...c) && far(c) < CELL * 0.8).sort((a, b) => far(a) - far(b))[0]; if (!j) return null;
  let to = onward(j); if (same(to, q)) to = onward(q); const [u, v] = middle(...to), l = Math.hypot(u - x, v - z); return { x: (u - x) / l, z: (v - z) / l };
}
