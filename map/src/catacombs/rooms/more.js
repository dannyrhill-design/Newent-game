import { hex } from '../kit.js';
import { SIDES } from '../shell.js';
import { GAY, PETALS, SILK, art, beach, church, glass, louis, manor, play, water } from './things.js';

/**
 * What every room is filled up with once its own things stand: groups of furniture on the open floor (`floor`, one to so
 * many square metres), pieces against the walls (`wall`, one to so many metres of wall), small things along the skirting
 * (`nook`), litter on the floor (`bits`, so many to 100 square metres) and what hangs from above (`hang`).
 *
 * Nothing may close a way through: groups on the floor keep a walk's width from everything, pieces against a wall keep
 * it from whatever stands free, and only small things you can walk over are put closer.
 */
const WALK = 0.8, leaves = [0x6a7f3a, 0x8f7a35, 0x4a6f35].map((h) => hex(h)), autumn = [0xc8641c, 0xd99a24, 0xa83a1c].map((h) => hex(h)), rose = [0xb51e34, 0xe9d3c8, 0xd98a94].map((h) => hex(h)), white = [[1, 1, 1]];
const L = louis, C = church, A = art, G = glass, M = manor, P = play, B = beach, W = water;
const RECIPES = {
  banquet: { floor: [32, L.salon, L.tower, L.statue, L.bower, L.music], wall: [4.5, L.feast, L.sofa, L.feast, L.gifts, L.screen], nook: [16, 'flowerpot', 'candles', 'goblet', 'bottle'], bits: [['petalfall', 45, rose], ['goblet', 3], ['mask', 2], ['card', 6]], garland: 5.9 },
  ballroom: { floor: [24, L.tower, L.statue, L.salon, L.bower], wall: [4, L.sofa, L.screen, L.feast, L.gifts], nook: [18, 'flowerpot', 'candles', 'mask', 'goblet'], bits: [['card', 5], ['goblet', 2], ['plumes', 2]], garland: 6.4 },
  throne: { floor: [26, L.treasure, L.statue, L.treasure, L.salon, L.bower], wall: [4, L.gifts, L.treasure, L.sofa, L.screen], nook: [18, 'candles', 'goblet', 'flowerpot'], bits: [['coin', 60], ['petalfall', 25, rose], ['goblet', 3]], garland: 6.3 },
  skulls: { floor: [19, C.tomb, C.pillar, C.coffin, C.stone, C.coffin], wall: [3.2, C.coffin, C.bonestack, C.stone, C.bonestack], nook: [26, 'candles', 'skullfar', 'jar', 'candles', 'femur'], bits: [['straw', 30], ['coin', 14], ['skullfar', 5]] },
  basilica: { floor: [22, C.banner, C.font, C.lectern, C.banner, L.statue], wall: [3.6, C.shrine, C.confessional, C.shrine, C.scrolls, C.trunk], nook: [30, 'candles', 'flowerpot', 'candles', 'jar'], bits: [['petalfall', 40, rose], ['paper1', 7]] },
  monastery: { floor: [17, C.desk, C.hearth, C.stores, C.desk, C.lectern], wall: [2.8, C.scrolls, C.herbs, C.woodpile, C.stores, C.wash, C.trunk], nook: [24, 'candles', 'sack', 'jar', 'crate', 'candles'], bits: [['straw', 60], ['paper1', 10], ['bread', 2]] },
  goya: { floor: [15, A.still, A.painter, A.bench, A.steps, A.painter], wall: [2.5, A.stacked, A.jars, A.crates, A.stacked, C.trunk], nook: [26, 'paintpot', 'bottle', 'candles', 'paintpot', 'crate', 'brushes'], bits: [['paper1', 22], ['rag', 4], ['paintpot', 5]] },
  cubist: { floor: [15, A.totem, A.cafe, A.cubes, A.totem], wall: [2.5, A.figure, A.guitar, A.figure, A.cubes], nook: [20, 'facet', 'bottle', 'planes'], bits: [['facet', 24]], hang: [9, 'planes', 4] },
  surreal: { floor: [19, A.melted, A.apple, A.doorway, A.bigcup, A.lips, A.tub, A.ladder, A.highchair, A.candleman], wall: [4, A.melted, A.candleman, A.tub, A.highchair], nook: [22, 'apple', 'pawn', 'teacup', 'shell'], bits: [['shell', 12], ['card', 10], ['apple', 4], ['starfish', 5]], hang: [12, 'chair', 4.8] },
  rockwell: { floor: [21, A.checkers, A.train, A.bicycle, A.sled, A.school, A.gum], wall: [2.9, A.goods, A.phone, A.fruit, A.mailbox, A.goods, A.bicycle, A.gum], nook: [22, 'bottle', 'crate', 'apple', 'beachball', 'shoes'], bits: [['fallen', 34, autumn], ['paper1', 6], ['ball', 4, GAY]], hang: [14, 'balloon', 3.75, GAY] },
  orangery: { floor: [17, G.cluster, G.tea, G.birdbath, G.cage, G.sundial, L.statue], wall: [3, G.tiers, G.trellis, G.potting, G.cluster], nook: [34, 'fernpot', 'flowerpot', 'can', 'fernpot'], bits: [['fallen', 40, leaves], ['petalfall', 30, PETALS]], hang: [10, 'basket', 3.7] },
  palms: { floor: [19, G.cluster, G.potting, G.birdbath, G.cage, G.barrow, G.tea], wall: [3, G.tiers, G.trellis, G.potting, G.cluster], nook: [34, 'fernpot', 'flowerpot', 'fernpot', 'can'], bits: [['fallen', 60, leaves], ['petalfall', 25, PETALS]] },
  drawing: { floor: [16, M.reading, M.chess, M.domes, M.stand, M.trolley, M.cards], wall: [2.4, M.cabinet, M.gramophone, M.screen, M.dresser, M.sofa, M.armour], nook: [16, 'books', 'flowerpot', 'fernpot', 'urn'], bits: [['card', 8], ['paper1', 6], ['petalfall', 14, rose]] },
  games: { floor: [16, M.cards, M.chess, M.trolley, M.globe, M.reading, M.trunk], wall: [2.4, M.armour, M.cabinet, M.sofa, M.gramophone, M.dresser, M.trunk], nook: [16, 'books', 'bottle', 'fernpot', 'urn'], bits: [['card', 26], ['counter', 14, SILK], ['ivory', 4, GAY]] },
  library: { floor: [18, M.writing, M.reading, M.books, M.telescope, M.globe, M.stand, M.domes], wall: [3.2, M.books, M.trunk, M.books, M.stand], nook: [40, 'books'], bits: [['paper1', 16], ['book', 6, SILK]] },
  bedroom: { floor: [15, M.toys, M.reading, M.trunk, M.writing, M.stand], wall: [2.4, M.vanity, M.dollhouse, M.screen, M.cabinet, M.dresser, M.trunk], nook: [16, 'books', 'shoes', 'flowerpot', 'teddy'], bits: [['petalfall', 16, rose], ['paper1', 6], ['card', 5]] },
  softplay: { floor: [16, P.blocks, P.rings, P.drawing, P.helter, P.bin, P.drums, P.tent], wall: [3, P.shelf, P.mats, P.lockers, P.board, P.theatre], nook: [22, 'block', 'teddy', 'beachball', 'block'], bits: [['ball', 40, GAY], ['block', 7, GAY]], hang: [9, 'balloon', 5.95, GAY] },
  bouncy: { floor: [15, P.rings, P.tent, P.bin, P.helter, P.trike, P.drawing, P.blocks], wall: [3, P.mats, P.shelf, P.theatre, P.lockers], nook: [22, 'beachball', 'teddy', 'block'], bits: [['ball', 40, GAY], ['block', 5, GAY]], hang: [8, 'balloon', 6.65, GAY] },
  playground: { floor: [17, P.trike, P.tent, P.helter, P.drawing, P.drums, P.hopscotch, P.bin, P.blocks], wall: [3, P.shelf, P.lockers, P.theatre, P.board, P.mats], nook: [22, 'teddy', 'beachball', 'block', 'bucket'], bits: [['ball', 26, GAY], ['fallen', 26, autumn], ['block', 5, GAY]], hang: [9, 'balloon', 6.45, GAY] },
  sandpit: { sand: [10, B.castle, B.towel, B.boat, B.mould, B.hoard, B.mould, B.castle], floor: [16, P.bin, P.trike, P.rings], wall: [2.8, P.shelf, P.lockers, P.board, P.mats, P.theatre], nook: [24, 'bucket', 'beachball', 'shoes', 'bucket'], bits: [['shell', 34], ['starfish', 14], ['bucket', 3, GAY], ['spade', 4, GAY], ['ball', 8, GAY]], hang: [9, 'balloon', 5.45, GAY] },
  pool: { floor: [9, W.loungers, W.green, W.jars, W.brazier], wall: [2.6, W.lounger, W.towels, W.jars, W.cabin, W.seat, W.green], nook: [30, 'fernpot', 'floatlight', 'roll', 'shoes'], bits: [['petalfall', 14, PETALS]], float: ['pad', 'floatlight', 'pad', 'lily', 'beachball'] },
  fountains: { floor: [15, W.green, W.brazier, W.figure, W.loungers, W.jars], wall: [2.9, W.seat, W.jars, W.towels, W.green, W.lounger], nook: [30, 'fernpot', 'floatlight', 'flowerpot', 'amphora'], bits: [['petalfall', 40, PETALS], ['fallen', 12, leaves]] },
  dancing: { floor: [9, W.brazier, W.green, W.loungers, W.figure], wall: [2.6, W.seat, W.lounger, W.green, W.jars, W.towels, W.cabin], nook: [34, 'floatlight', 'fernpot', 'floatlight', 'roll'], bits: [['petalfall', 14, PETALS]], float: ['floatlight', 'pad', 'floatlight', 'lily'] },
  jets: { floor: [13, W.brazier, W.green, W.figure, W.jars, W.loungers], wall: [2.7, W.towels, W.seat, W.cabin, W.jars, W.lounger, W.green], nook: [30, 'fernpot', 'floatlight', 'roll', 'amphora'], bits: [['petalfall', 26, PETALS], ['roll', 2]] },
};
const TINTED = { flowerpot: PETALS, bottle: [0x2c5c38, 0x7a2a18, 0x3a2a18].map((h) => hex(h)), block: GAY, bucket: GAY, facet: [0xc4402c, 0xe0a93a, 0x2f5f8f, 0x3f7a55, 0xe6dcc4].map((h) => hex(h)), roll: [[0.95, 0.93, 0.88], hex(0x7fb0b8), hex(0xd8a890)], shoes: [0x3a2418, 0x7a3a28, 0x2c3a5a].map((h) => hex(h)), pad: [0x4f8a42, 0x6f9a45].map((h) => hex(h)), lily: PETALS, paintpot: [0x3a2a20, 0x8a1410, 0xb09060].map((h) => hex(h)), apple: [0xa82a1c, 0x7f9a35].map((h) => hex(h)), jar: SILK };
const SIZE = { teacup: 1.4, pawn: 0.45, floatlight: 1.2, lily: 1.2, apple: 1.4, skullfar: 1, urn: 0.6 }, FLAT = { mask: { rx: -1.45, y: 0.02 }, femur: { rx: 1.57, y: 0.03 }, planes: { y: 0.24, s: 0.7 }, facet: { rx: -Math.PI / 2, y: 0.004 }, book: { rx: -Math.PI / 2, y: 0.022, sx: 0.19, sy: 0.25, sz: 0.04 }, goblet: { rx: 1.45, y: 0.04 }, plumes: { rx: 1.4, y: 0.05 } };

/** What stands in the room, as upright boxes: what the room's own maker took, and everything you can't walk through. */
function obstacles(k, room) {
  const { w, d } = room, wall = (o) => Math.min(w / 2 - Math.abs(o.x) - o.w / 2, d / 2 - Math.abs(o.z) - o.d / 2) < 0.4, all = k.places.taken.map((o, i) => ({ ...o, door: i < room.doors.length }));
  for (const s of k.solids) if (s.y0 < 1.8 && s.y1 > 0.1) all.push(s.r ? { x: s.x, z: s.z, w: s.r * 2, d: s.r * 2 } : { x: s.x, z: s.z, w: 2 * (Math.abs(s.c) * s.hx + Math.abs(s.s) * s.hz), d: 2 * (Math.abs(s.s) * s.hx + Math.abs(s.c) * s.hz) });
  for (const p of k.pits) all.push({ x: p.x, z: p.z, w: (p.r || p.hx) * 2, d: (p.r || p.hz) * 2, pit: true }); for (const o of all) o.wall = !o.pit && wall(o);
  for (const a of k.acts) all.push({ x: a.x, z: a.z, w: 1.6, d: 1.6 }); return all;
}
const apart = (o, x, z, w, d, pad) => Math.abs(o.x - x) >= (o.w + w) / 2 + pad || Math.abs(o.z - z) >= (o.d + d) / 2 + pad;

export function* more(k, room) {
  const how = RECIPES[room.style]; if (!how) return; const { r } = k, { w, d } = room, area = w * d, there = obstacles(k, room), put = (x, z, W, D, wall) => there.push({ x, z, w: W, d: D, wall });
  // in the ballroom couples go round and round: nobody leaves a table in their way
  const round = room.style === 'ballroom' ? (x, z, q) => { const a = Math.min(w / 2 - 4.5, 11), b = d / 2 - 4.4, l = Math.hypot(x / a, z / b) || 0.01; return Math.abs(l - 1) * Math.hypot(x, z) / l < 1.25 + q; } : () => false;
  const bag = (list) => { let left = []; return () => { if (!left.length) left = [...list]; return left.splice(r.int(0, left.length - 1), 1)[0]; }; };
  const place = (o, x, z, ry, y = 0) => k.at({ x, y, z, ry }, () => o.f(k, r));

  if (how.sand) { const [per, ...list] = how.sand, next = bag(list), W = w - 4.8, D = d - 4.8; for (let i = 0, n = Math.round((W * D * 1.6) / per); i < n; i++) { const o = next(), q = Math.max(o.w, o.d); for (let j = 0; j < 40; j++) { const x = r.range(-1, 1) * (W - q) * 0.5, z = r.range(-1, 1) * (D - q) * 0.5; if (!there.every((e) => e.pit || apart(e, x, z, q, q, 0.5))) continue; place(o, x, z, r() * 6.3, k.ground(x, z)); put(x, z, q, q); break; } } yield; }

  { // against the walls
    const [per, ...list] = how.wall, next = bag(list), turn = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 };
    for (let i = 0, n = Math.round((3 * (w + d)) / per); i < n; i++) { const o = next(); for (let j = 0; j < 30; j++) {
      const s = r.pick(SIDES), long = s === 'n' || s === 's', run = (long ? w : d) / 2 - o.w / 2 - 0.3; if (run < 0) continue; const u = r.range(-run, run), v = ((long ? d : w) / 2 - o.d / 2 - 0.16) * (s === 'n' || s === 'w' ? -1 : 1), x = long ? u : v, z = long ? v : u, a = long ? o.w : o.d, b = long ? o.d : o.w;
      if (!there.every((e) => apart(e, x, z, a, b, e.door ? 0.1 : e.wall ? 0.1 : e.pit ? 0.75 : WALK))) continue; place(o, x, z, turn[s]); put(x, z, a, b, true); break;
    } if (i % 4 === 3) yield; }
  } yield;

  { // on the open floor
    const [per, ...list] = how.floor, next = bag(list);
    for (let i = 0, n = Math.round((area / per) * 2); i < n; i++) { const o = next(); for (let j = 0; j < 60; j++) { const q = r.chance(0.5), a = q ? o.d : o.w, b = q ? o.w : o.d, x = r.range(-1, 1) * (w / 2 - a / 2 - WALK), z = r.range(-1, 1) * (d / 2 - b / 2 - WALK); if (round(x, z, Math.max(a, b) / 2) || !there.every((e) => apart(e, x, z, a, b, e.pit ? 0.6 : e.door ? 0.3 : WALK))) continue; place(o, x, z, (q ? Math.PI / 2 : 0) + (r.chance(0.5) ? Math.PI : 0)); put(x, z, a, b); break; } if (i % 4 === 3) yield; }
  } yield;

  // small things: they stop nobody, but they don't stand in one another
  const clear = (x, z, q, pits) => there.every((e) => (pits && e.pit) || apart(e, x, z, q, q, 0.02)), tint = (name, list = TINTED[name]) => (list ? r.pick(list) : white[0]);
  { const [n, ...list] = how.nook; for (let i = 0, m = Math.round((n * (w + d)) / 36); i < m; i++) { const name = r.pick(list), many = r.int(1, 3); for (let j = 0; j < 8; j++) { const s = r.pick(SIDES), long = s === 'n' || s === 's', u = r.range(-0.5, 0.5) * ((long ? w : d) - 1), v = ((long ? d : w) / 2 - r.range(0.32, 0.5)) * (s === 'n' || s === 'w' ? -1 : 1); if (!clear(long ? u : v, long ? v : u, 0.45)) continue; for (let g = 0; g < many; g++) { const x = (long ? u : v) + g * r.range(0.2, 0.32) * (long ? 1 : 0), z = (long ? v : u) + g * r.range(0.2, 0.32) * (long ? 0 : 1); if (name === 'books') { for (let b = 0, h = r.int(2, 9); b < h; b++) k.put(r.chance(0.5) ? 'book' : 'book2', x, 0.022 + b * 0.044, z, { rx: -Math.PI / 2, ry: r.range(-0.3, 0.3), sx: 0.19, sy: 0.25, sz: 0.042, t: r.pick(SILK) }); } else k.put(name, x, FLAT[name]?.y || 0, z, { rx: FLAT[name]?.rx || 0, ry: r() * 6.3, s: (SIZE[name] || 1) * r.range(0.85, 1.2), t: tint(name) }); } break; } } }
  for (const [name, n, list] of how.bits) { const f = FLAT[name] || {}; for (let i = 0, m = Math.round((n * area) / 65); i < m; i++) { const x = r.range(-0.48, 0.48) * w, z = r.range(-0.48, 0.48) * d; if (clear(x, z, 0.12, !!how.sand)) k.put(name, x, (f.y ?? 0.005) + (how.sand && Math.abs(x) < w / 2 - 2.4 && Math.abs(z) < d / 2 - 2.4 ? k.ground(x, z) : 0), z, { rx: f.rx || 0, ry: r() * 6.3, sx: f.sx || (f.s || 1) * r.range(0.85, 1.25), sy: f.sy || f.s || 1, sz: f.sz || f.s || 1, t: tint(name, list) }); } } yield;

  // on the water
  if (how.float) for (const p of k.pits) for (let i = 0, m = Math.round(p.hx * p.hz * 0.5); i < m; i++) { const x = p.x + r.range(-0.92, 0.92) * p.hx, z = p.z + r.range(-0.92, 0.92) * p.hz, name = r.pick(how.float); if (!there.every((e) => e.pit || (e.w > p.hx * 1.8 && e.d > p.hz * 1.8) || apart(e, x, z, 0.5, 0.5, 0.05))) continue; k.put(name, x, -0.115, z, { ry: r() * 6.3, s: r.range(0.9, 1.4), t: tint(name) }); if (name === 'pad') for (let j = r.int(1, 3); j--;) k.put('pad', x + r.range(-0.6, 0.6), -0.118, z + r.range(-0.6, 0.6), { ry: r() * 6.3, s: r.range(0.6, 1.2), t: tint('pad') }); }

  // overhead
  if (how.garland) for (const s of SIDES) { const long = s === 'n' || s === 's', l = long ? w : d, n = Math.round(l / 1.9), at = { n: { z: -d / 2 }, s: { z: d / 2, ry: Math.PI }, e: { x: w / 2, ry: -Math.PI / 2 }, w: { x: -w / 2, ry: Math.PI / 2 } }[s]; k.at(at, () => { for (let i = 0; i < n; i++) { const x = (i + 0.5) * (l / n) - l / 2; k.put('garland', x, how.garland, 0.24, { sx: l / n, sy: 1.6 }); } }); }
  if (how.hang) { const [per, name, y, list] = how.hang; for (let i = 0, m = Math.round(area / per); i < m; i++) { const x = r.range(-0.46, 0.46) * w, z = r.range(-0.46, 0.46) * d; if (name === 'balloon') for (let j = r.int(1, 4); j--;) k.put(name, x + r.range(-0.3, 0.3), y - r.range(0, 0.1), z + r.range(-0.3, 0.3), { ry: r() * 6.3, s: r.range(0.9, 1.2), t: r.pick(list) }); else if (name === 'basket') { k.put('fernpot', x, y - 0.4, z, { s: 1.7, ry: r() * 6.3 }); for (let j = 0; j < 3; j++) k.tube('iron', [[x + Math.sin(j * 2.1) * 0.28, y + 0.1, z + Math.cos(j * 2.1) * 0.28], [x, y + 0.75, z]], 0.005, 3); k.tube('iron', [[x, y + 0.75, z], [x, 6.2, z]], 0.006, 3); } else k.put(name, x, y + r.range(-1, 0.6), z, { rx: r() * 6.3, ry: r() * 6.3, rz: r() * 6.3, s: r.range(0.8, 1.6), t: name === 'planes' ? tint('facet') : white[0] }); } }
}
