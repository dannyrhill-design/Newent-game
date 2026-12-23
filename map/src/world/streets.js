/**
 * The three main streets as centrelines, for stringing the hand-placed terraces along.
 * Points are metres from the Market House (x east, z south), from OpenStreetMap.
 */
export const STREETS = {
  church: [[1, -10], [8, -12], [48, -37], [54, -40], [87, -62], [94, -66], [112, -78], [127, -86], [140, -94], [161, -103], [182, -111], [186, -113], [199, -118], [204, -119], [216, -120]],
  broad: [[1, -10], [-6, -13], [-14, -18], [-30, -21], [-45, -25], [-59, -31], [-65, -36], [-68, -39], [-81, -55], [-92, -71], [-106, -99], [-116, -135], [-116, -137]],
  high: [[-116, -137], [-123, -169], [-126, -177], [-133, -193], [-153, -231], [-168, -255], [-193, -299], [-202, -316]],
};

const lengths = (pts) => { let s = 0; return pts.map((p, i) => (i ? (s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0)); };
const LEN = Object.fromEntries(Object.entries(STREETS).map(([k, p]) => [k, lengths(p)]));

/** Point and direction `s` metres along a street. The direction is eased round bends. */
export function along(street, s) {
  const pts = STREETS[street], len = LEN[street];
  const at = (q) => { let i = 1; while (i < pts.length - 1 && len[i] < q) i++; const t = (q - len[i - 1]) / (len[i] - len[i - 1]); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
  const [x, z] = at(s), a = at(s - 5), b = at(s + 5), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { x, z, dx: (b[0] - a[0]) / d, dz: (b[1] - a[1]) / d };
}

/** Point beside a street: side 1 is on the right as `s` grows, -1 on the left. */
export function beside(street, s, side, off) {
  const p = along(street, s);
  return [p.x - p.dz * side * off, p.z + p.dx * side * off];
}
