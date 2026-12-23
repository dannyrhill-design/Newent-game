/** Places in the middle of the named streets where a visit can begin. */
export function startingPlaces(terrain, physics) {
  const places = [];
  for (const r of terrain.roads) { if (!r.name) continue; for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l;
    for (let s = 5; s < l; s += 10) { const x = ax + dx * s, z = az + dz * s; if (terrain.beyond(x, z) < -20 && !physics.blocked(x, z, 0.7)) places.push({ x, z, dx, dz, street: r.name }); }
  } }
  return places;
}

/** Picks one at random, away from `avoid`, looking whichever way along the street shows more of it. */
export function pickStart(places, physics, terrain, random = Math.random, avoid = null) {
  let p = places[0]; for (let i = 0; i < 40; i++) { p = places[Math.floor(random() * places.length)]; if (!avoid || Math.hypot(p.x - avoid.x, p.z - avoid.z) > 40) break; }
  const eye = (x, z) => ({ x, y: terrain.height(x, z) + 1.66, z }), view = (k) => { let d = 5; while (d < 60 && physics.lineOfSight(eye(p.x, p.z), eye(p.x + p.dx * d * k, p.z + p.dz * d * k)) && terrain.beyond(p.x + p.dx * d * k, p.z + p.dz * d * k) < 0) d += 5; return d; };
  const k = view(1) >= view(-1) ? 1 : -1; return { x: p.x, z: p.z, yaw: Math.atan2(-p.dx * k, -p.dz * k), street: p.street };
}
