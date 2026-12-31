import { rng } from '../world/rng.js';

/**
 * Where the rooms of the catacombs lie, and which leads to which: a round room in the middle and four rings about it,
 * eighty rooms in all. Laid out afresh from a number for each game. Every room has at least two ways out, and there is
 * no tunnel you could shut that would cut any room off, so there are no dead ends. No drawing code in here.
 *
 * A room stands with its `n` wall towards the middle and its `s` wall away from it. Its own metres are x along those
 * walls and z outwards, from the middle of its floor; `turn` is the angle that sets a three.js group the same way.
 */
export const STYLES = { // theme, least and most width and depth, height, and whether a vial is hidden in one of them
  banquet: { theme: 'louis', name: 'The Banquet of Louis XIV', w: [24, 34], d: [13, 18], h: 9, vial: true },
  ballroom: { theme: 'louis', name: 'The Ballroom', w: [20, 34], d: [15, 22], h: 10 },
  throne: { theme: 'louis', name: 'The Throne Room', w: [13, 18], d: [18, 23], h: 10 },
  skulls: { theme: 'church', name: 'The Chapel of Skulls', w: [13, 22], d: [13, 20], h: 7.5, vial: true },
  basilica: { theme: 'church', name: 'The Gilded Chapel', w: [15, 24], d: [17, 23], h: 13 },
  monastery: { theme: 'church', name: 'The Bleak Monastery', w: [13, 26], d: [10, 18], h: 6.5 },
  goya: { theme: 'art', name: 'The Black Paintings', w: [14, 22], d: [10, 15], h: 6, vial: true },
  cubist: { theme: 'art', name: 'The Cubist Room', w: [12, 20], d: [10, 16], h: 5.5 },
  surreal: { theme: 'art', name: 'The Dreaming Room', w: [13, 24], d: [12, 20], h: 7 },
  rockwell: { theme: 'art', name: 'The Main Street Room', w: [13, 22], d: [10, 15], h: 4.6 },
  orangery: { theme: 'glass', name: 'The Orangery', w: [20, 34], d: [10, 15], h: 7 },
  palms: { theme: 'glass', name: 'The Palm House', w: [18, 32], d: [15, 22], h: 12, vial: true },
  drawing: { theme: 'manor', name: 'The Drawing Room', w: [11, 17], d: [9, 13], h: 4.8 },
  games: { theme: 'manor', name: 'The Games Room', w: [12, 18], d: [9, 13], h: 4.6 },
  library: { theme: 'manor', name: 'The Library', w: [14, 22], d: [12, 17], h: 7.6, vial: true },
  bedroom: { theme: 'manor', name: 'The Bedchamber', w: [9.75, 14], d: [7, 11], h: 4.2 },
  softplay: { theme: 'play', name: 'The Soft Play', w: [16, 26], d: [13, 19], h: 7 },
  bouncy: { theme: 'play', name: 'The Bouncy Castle', w: [15, 22], d: [14, 20], h: 8 },
  playground: { theme: 'play', name: 'The Playground', w: [17, 30], d: [13, 20], h: 7.5 },
  sandpit: { theme: 'play', name: 'The Sand Pit', w: [15, 24], d: [13, 19], h: 6.5, vial: true },
  pool: { theme: 'water', name: 'The Drowned Hall', w: [18, 28], d: [16, 22], h: 11, vial: true },
  fountains: { theme: 'water', name: 'The Hall of Fountains', w: [18, 32], d: [13, 20], h: 8 },
  dancing: { theme: 'water', name: 'The Dancing Water', w: [22, 36], d: [15, 22], h: 9.5 },
  jets: { theme: 'water', name: 'The Leaping Jets', w: [19, 32], d: [13, 20], h: 8 },
};
export const THEMES = ['louis', 'church', 'art', 'glass', 'manor', 'play', 'water'];
export const VIALS = Object.keys(STYLES).filter((k) => STYLES[k].vial); // one hidden in each, seven in all

export const ROOMS = 80, HUB = { r: 11, h: 9 };
const RINGS = [{ n: 7, r: 37, w: 22 }, { n: 15, r: 75, w: 32 }, { n: 24, r: 113, w: 38 }, { n: 33, r: 151, w: 38 }];
const BAND = 24, GAP = 8.5; // the deepest a room may be, and the least there is between two side by side, so that a tunnel's two doors are never open at once
export const CLEAR = 5; // no vial is within this many rooms of the first one, by the shortest way
export const DOOR = 2; // how wide a doorway is
const CORNER = 1.9, APART = 4.2; // from the middle of a doorway to a corner, and to the next doorway in the same wall
const TAU = Math.PI * 2, turnOf = (a) => Math.atan2(Math.cos(a), Math.sin(a));

/** From a room's own metres to the catacombs', and back. */
export const out = (r, x, z) => ({ x: r.x + x * r.sin + z * r.cos, z: r.z - x * r.cos + z * r.sin });
export const into = (r, x, z) => { const dx = x - r.x, dz = z - r.z; return { x: dx * r.sin - dz * r.cos, z: dx * r.cos + dz * r.sin }; };
const NORMAL = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };

/** Which style each of the 79 outer rooms has: at least three of each, and no two of a theme side by side if it can be helped. */
function styles(r) {
  const names = Object.keys(STYLES), bag = [...names, ...names, ...names]; while (bag.length < ROOMS - 1) { const n = r.pick(names); if (bag.filter((b) => b === n).length < 4) bag.push(n); }
  for (let i = bag.length; i-- > 1;) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  // the innermost ring is too tight for the widest rooms
  for (let i = 0; i < RINGS[0].n; i++) if (STYLES[bag[i]].w[0] > 18) { const j = bag.findIndex((b, k) => k >= RINGS[0].n && STYLES[b].w[0] <= 15); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  const theme = (k) => STYLES[bag[k]].theme; let from = 0;
  for (const { n } of RINGS) {
    for (let pass = 0; pass < 4; pass++) for (let i = 0; i < n; i++) { const a = from + i, b = from + ((i + 1) % n); if (theme(a) !== theme(b)) continue; for (let t = 0; t < 30; t++) { const c = from + r.int(0, n - 1), side = (k, d) => from + ((k - from + d + n) % n); if (c === a || c === b) continue; if (theme(c) !== theme(a) && theme(b) !== theme(side(c, 1)) && theme(b) !== theme(side(c, -1)) && theme(c) !== theme(side(b, 1))) { [bag[b], bag[c]] = [bag[c], bag[b]]; break; } } }
    from += n;
  }
  return bag;
}

/** Sets one ring of rooms round the middle, narrowing them until they fit with room for the tunnels. */
function ring({ n, r: far, w: most }, names, r) {
  const rooms = names.map((style) => { const s = STYLES[style]; return { style, theme: s.theme, h: s.h, w: r.range(s.w[0], Math.min(most, s.w[1])), d: Math.min(BAND, r.range(...s.d)) }; });
  for (const o of rooms) o.far = far + r.range(-1, 1) * (BAND - o.d) * 0.35;
  const half = (o) => Math.atan2(o.w / 2 + GAP / 2, o.far - o.d / 2); let free = 0;
  for (let k = 0; k < 40; k++) { free = TAU - rooms.reduce((s, o) => s + 2 * half(o), 0); if (free >= 0) break; for (const o of rooms) o.w = Math.max(Math.min(STYLES[o.style].w[0], o.w), o.w * 0.97); }
  if (free < 0) return null;
  const share = rooms.map(() => 0.4 + r()), all = share.reduce((a, b) => a + b); let a = r() * TAU;
  rooms.forEach((o, i) => { a += half(o); o.a = a; a += half(o) + (free * share[i]) / all; }); return rooms;
}

/** The stretch of angles a wall can have a doorway in, seen from the middle. */
const reach = (o) => { const d = Math.atan2(o.w / 2 - CORNER, o.far + o.d / 2), e = Math.atan2(o.w / 2 - CORNER, o.far - o.d / 2); return Math.min(d, e); };
const near = (a) => a - TAU * Math.round(a / TAU);

/** Every tunnel there could be, as [room, room, where]. */
function choices(rings) {
  const all = [];
  for (const [k, list] of rings.entries()) {
    list.forEach((a, i) => { // side by side: at the same distance from the middle if both walls allow it
      const b = list[(i + 1) % list.length], lo = Math.max(a.far - a.d / 2, b.far - b.d / 2) + CORNER, hi = Math.min(a.far + a.d / 2, b.far + b.d / 2) - CORNER, mid = (lo + hi) / 2, at = (o) => Math.max(-o.d / 2 + CORNER, Math.min(o.d / 2 - CORNER, mid - o.far));
      all.push({ kind: 'side', a, b, da: { side: 'w', at: at(a) }, db: { side: 'e', at: at(b) } });
    });
    if (!k) { for (const o of list) all.push({ kind: 'hub', b: o, angle: o.a }); continue; }
    for (const inner of rings[k - 1]) for (const outer of list) { // one behind the other
      const gap = near(outer.a - inner.a), ri = reach(inner), ro = reach(outer), lo = Math.max(-ri, gap - ro), hi = Math.min(ri, gap + ro); if (hi - lo < 0.012) continue;
      const mid = inner.a + (lo + hi) / 2, x = (o, z) => -Math.tan(near(mid - o.a)) * z; all.push({ kind: 'out', a: inner, b: outer, da: { side: 's', at: x(inner, inner.far + inner.d / 2) }, db: { side: 'n', at: x(outer, outer.far - outer.d / 2) } });
    }
  }
  return all;
}

/** Tunnels which, shut, would cut some room off. */
export function bridges(n, links) {
  const next = Array.from({ length: n }, () => []); links.forEach(([a, b], i) => { next[a].push([b, i]); next[b].push([a, i]); });
  const seen = new Array(n).fill(-1), low = new Array(n).fill(0), found = []; let t = 0;
  const walk = (u, by) => { seen[u] = low[u] = t++; for (const [v, i] of next[u]) { if (i === by) continue; if (seen[v] < 0) { walk(v, i); low[u] = Math.min(low[u], low[v]); if (low[v] > seen[u]) found.push(i); } else low[u] = Math.min(low[u], seen[v]); } };
  walk(0, -1); return { found, whole: t === n };
}

function attempt(seed) {
  const r = rng(seed), bag = styles(r), hub = { id: 0, style: 'hub', theme: 'hub', name: 'The Round Room', w: HUB.r * 2, d: HUB.r * 2, h: HUB.h, x: 0, z: 0, a: Math.PI / 2, far: 0, round: true }; let from = 0;
  const rings = []; for (const g of RINGS) { const made = ring(g, bag.slice(from, from + g.n), r); if (!made) return null; rings.push(made); from += g.n; }
  const rooms = [hub, ...rings.flat()];
  rooms.forEach((o, i) => { o.id = i; if (i) { o.name = STYLES[o.style].name; o.x = Math.cos(o.a) * o.far; o.z = Math.sin(o.a) * o.far; o.ring = rings.findIndex((g) => g.includes(o)) + 1; } else o.ring = 0; o.cos = Math.cos(o.a); o.sin = Math.sin(o.a); o.turn = turnOf(o.a); o.doors = []; o.seed = 1 + Math.floor(r() * 1e9); });
  // keep every tunnel to begin with, then shut as many as can be spared
  let links = choices(rings); for (let i = links.length; i-- > 1;) { const j = Math.floor(r() * (i + 1)); [links[i], links[j]] = [links[j], links[i]]; }
  const ends = (l) => [l.kind === 'hub' ? 0 : l.a.id, l.b.id], count = (id) => links.filter((l) => ends(l).includes(id)).length;
  const crowded = (l) => l.kind === 'out' && links.some((m) => m !== l && m.kind === 'out' && ((m.a === l.a && Math.abs(m.da.at - l.da.at) < APART) || (m.b === l.b && Math.abs(m.db.at - l.db.at) < APART)));
  const spare = (l) => { if (ends(l).some((id) => count(id) <= 2)) return false; const left = links.filter((m) => m !== l), b = bridges(ROOMS, left.map(ends)); if (!b.whole || b.found.length) return false; links = left; return true; };
  for (const l of [...links]) if (crowded(l) && !spare(l)) return null; // two doorways on top of one another
  const want = Math.round(ROOMS * 1.36); for (const l of [...links]) { if (links.length <= want) break; const [a, b] = ends(l); if (l.kind === 'hub' && count(0) <= 5) continue; if (count(a) + count(b) > 5 || r.chance(0.35)) spare(l); }

  const tunnels = links.map((l, id) => {
    const put = (o, d) => { const [nx, nz] = NORMAL[d.side], x = nx ? (nx * o.w) / 2 : d.at, z = nz ? (nz * o.d) / 2 : d.at; return { ...d, x, z, nx, nz, tunnel: id }; };
    let da, db; if (l.kind === 'hub') { const x = Math.cos(l.angle), z = Math.sin(l.angle), q = into(hub, x * HUB.r, z * HUB.r), m = { x: q.x / HUB.r, z: q.z / HUB.r }; da = { side: 'round', at: 0, x: q.x, z: q.z, nx: m.x, nz: m.z, tunnel: id }; db = put(l.b, { side: 'n', at: 0 }); } else { da = put(l.a, l.da); db = put(l.b, l.db); }
    const a = l.kind === 'hub' ? hub : l.a, b = l.b; da.to = b.id; db.to = a.id; a.doors.push(da); b.doors.push(db); const world = (o, d, by) => out(o, d.x + d.nx * by, d.z + d.nz * by);
    const path = [world(a, da, 0), world(a, da, 2.2), world(b, db, 2.2), world(b, db, 0)]; return { id: ROOMS + id, tunnel: true, a: a.id, b: b.id, doors: [da, db], path, length: path.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - path[i].x, p.z - path[i].z), 0) };
  });
  if (tunnels.some((t) => t.length < 7.4)) return null;
  // a vial in one room of each kind, none within CLEAR rooms of the start, and as far from one another as they will go
  const away = steps({ rooms }, 0), vials = {}; const order = [...VIALS]; for (let i = order.length; i-- > 1;) { const j = r.int(0, i); [order[i], order[j]] = [order[j], order[i]]; } for (const style of order) { const able = rooms.filter((o) => o.style === style && away[o.id] > CLEAR), far = (o) => Math.min(300, ...Object.values(vials).map((v) => Math.hypot(v.x - o.x, v.z - o.z))) * r.range(0.75, 1); if (!able.length) return null; vials[style] = able.sort((p, q) => far(q) - far(p))[0]; } for (const o of Object.values(vials)) o.vial = true;
  const radius = Math.max(...rooms.slice(1).map((o) => Math.hypot(o.far + o.d / 2, o.w / 2)));
  return { seed, rooms, tunnels, radius, vials: Object.fromEntries(Object.entries(vials).map(([k, o]) => [k, o.id])) };
}

/** Do two rooms, or a room and a tunnel, stand in one another? `wide`: how much to leave round them. */
export const corners = (o, by = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => out(o, x * (o.w / 2 + by), z * (o.d / 2 + by)));
export function overlap(p, q) {
  for (const poly of [p, q]) for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], nx = b.z - a.z, nz = a.x - b.x, side = (list) => { const s = list.map((c) => c.x * nx + c.z * nz); return [Math.min(...s), Math.max(...s)]; }, [a0, a1] = side(p), [b0, b1] = side(q); if (a1 <= b0 || b1 <= a0) return false; }
  return true;
}

/** The whole of the catacombs for a number. Always the same for the same one. */
export function lay(seed) { for (let k = 0; k < 400; k++) { const made = attempt((seed + k * 7919) >>> 0); if (made) return Object.assign(made, { seed }); } throw new Error('No way was found to lay out the catacombs'); }

/** How many tunnels it takes from one room to every other. */
export function steps(plan, from) { const far = new Array(plan.rooms.length).fill(Infinity), queue = [from]; far[from] = 0; for (const id of queue) for (const d of plan.rooms[id].doors) if (far[d.to] === Infinity) { far[d.to] = far[id] + 1; queue.push(d.to); } return far; }
