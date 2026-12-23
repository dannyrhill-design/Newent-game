/**
 * Shares a few real lights among every lamp, candle and orb in town. The nearest
 * get them, and each fades out before it loses its turn, so nothing blinks off.
 * A source is { x, y, z, colour, power, reach, halo, weight }, with `haze`
 * for the mist round it if that is another colour.
 */
export function share(sources, eye, lights, halos, colours) {
  for (const s of sources) s.rank = ((s.x - eye.x) ** 2 + (s.y - eye.y) ** 2 + (s.z - eye.z) ** 2) / (s.weight || 1);
  sources.sort((a, b) => a.rank - b.rank);
  const fade = (i, n) => { const next = sources[n]; return next ? Math.min(1, Math.max(0, (1 - sources[i].rank / next.rank) * 3.2)) : 1; };
  lights.forEach((l, i) => { const s = sources[i]; if (!s) { l.intensity = 0; return; } l.position.set(s.x, s.y, s.z); l.color.copy(s.colour); l.distance = s.reach; l.intensity = s.power * fade(i, lights.length); });
  const n = 6; for (let i = 0; i < n; i++) { const s = sources[i]; if (!s) { halos[i].set(0, -99, 0, 0); continue; } halos[i].set(s.x, s.y, s.z, s.halo * fade(i, n)); colours[i].copy(s.haze || s.colour).multiplyScalar(4.2); }
}
