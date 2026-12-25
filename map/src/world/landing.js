/**
 * Where a jump to a place on the map comes down: the nearest open ground you could have walked to, so never in a
 * wall, in the lake or in a yard with no way out. No drawing code in here.
 */
const CELL = 0.5, NEAR = 7, FAR = 90, MOST = 60000; // metres; how far off a road or path may be and still be better than the bushes beside it; how far from the spot asked for it looks; how many cells one yard may have before it counts as open country

const TALL = { thicket: 1.8, bush: 1.5, bramble: 0.9 }; // how wide a plant as high as your eyes is, in metres to a side

export class Landing {
  constructor({ terrain, physics, town }) { Object.assign(this, { terrain, physics, town, out: new Map() }); }

  /** Can somebody stand here, on the ground itself? */
  free(x, z, pad = 0.35) { const { terrain, physics } = this; return terrain.beyond(x, z) < -1.5 && !physics.blocked(x, z, pad) && !(terrain.lake?.near(x, z, 2) && terrain.lake.edge(x, z) < 0.4) && Math.abs(physics.ground(x, z) - terrain.height(x, z)) < 0.3; }

  /** Is there a way from here to a road or a path? What it learns of a cell it keeps. */
  leads(x, z) {
    const { out, terrain } = this, key = (i, j) => i * 65536 + j, i0 = Math.round(x / CELL), j0 = Math.round(z / CELL), known = out.get(key(i0, j0)); if (known !== undefined) return known;
    const seen = new Set([key(i0, j0)]), line = [[i0, j0]]; let way = false;
    for (let n = 0; n < line.length && !way; n++) {
      const [i, j] = line[n]; if (n > MOST || out.get(key(i, j)) || terrain.roadEdge(i * CELL, j * CELL) < 0 || terrain.pathLines.distance(i * CELL, j * CELL) < 0) { way = true; break; }
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = key(a, b); if (!seen.has(k) && this.free(a * CELL, b * CELL, 0.3)) { seen.add(k); line.push([a, b]); } }
    }
    for (const k of seen) out.set(k, way); return way;
  }

  /** Nothing growing here that you would find yourself looking out of. */
  clear(x, z) {
    const at = (u, v) => `${Math.floor(u / 8)},${Math.floor(v / 8)}`;
    if (!this.plants) { this.plants = new Map(); const put = (u, v, r) => { const k = at(u, v); this.plants.has(k) ? this.plants.get(k).push([u, v, r]) : this.plants.set(k, [[u, v, r]]); };
      for (const { plants } of this.town.flora?.values() || []) for (const [kind, wide] of Object.entries(TALL)) for (const [u, v, s] of plants[kind] || []) put(u, v, wide * s);
      for (const c of this.town.chunks.values()) { for (const [u, v, s] of c.trees || []) put(u, v, 0.9 * s); for (const [u, v, , w] of c.evergreens || []) put(u, v, w / 2 + 0.4); for (const { x: u, z: v, s } of c.special || []) put(u, v, 2 * s); } }
    for (const i of [-8, 0, 8]) for (const j of [-8, 0, 8]) if (this.plants.get(at(x + i, z + j))?.some(([u, v, r]) => Math.hypot(u - x, v - z) < r)) return false; return true;
  }

  /** On a road, a path or a trail? */
  onWay(x, z) { const { roadLines, pathLines, trailLines } = this.terrain; return roadLines.distance(x, z) < -0.4 || pathLines.distance(x, z) < 0 || trailLines?.distance(x, z) < -0.3; }

  /** Where you come down for (x, z), as { x, y, z }: on a road or path if there is one close by, or else the nearest open ground. null if there is none. */
  near(x, z) { return this.search(x, z, NEAR, (i, j) => this.onWay(i, j) && this.clear(i, j)) || this.search(x, z, FAR, (i, j) => this.clear(i, j)) || this.search(x, z, FAR); }

  search(x, z, far, fits = () => true) {
    const finds = this.town.finds || [];
    for (let r = 0; r < far; r += 0.75) for (let n = Math.max(1, Math.ceil((r * 6.283) / 1.2)), k = 0; k < n; k++) {
      const a = (k / n) * 6.283, i = Math.round((x + Math.cos(a) * r) / CELL) * CELL, j = Math.round((z + Math.sin(a) * r) / CELL) * CELL;
      if (fits(i, j) && this.free(i, j) && !finds.some((f) => Math.hypot(f.x - i, f.z - j) < f.r) && this.leads(i, j)) return { x: i, y: this.physics.ground(i, j), z: j };
    }
    return null;
  }

  /** The way to face there: wherever you can see furthest. */
  facing({ x, y, z }) {
    const { physics, terrain } = this; let best = 0, most = -1;
    for (let k = 0; k < 16; k++) { const yaw = (k / 16) * 6.283, dx = -Math.sin(yaw), dz = -Math.cos(yaw); let d = 0; while (d < 60) { const u = x + dx * (d + 5), v = z + dz * (d + 5); if (terrain.beyond(u, v) > 0 || !physics.lineOfSight({ x, y: y + 1.66, z }, { x: u, y: terrain.height(u, v) + 1.66, z: v })) break; d += 5; } if (d > most) { most = d; best = yaw; } }
    return best;
  }
}
