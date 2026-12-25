/** How people in a crowd get about: along a path, and round a maypole. Plain numbers only, so it can be tested without a picture. */
const TAU = Math.PI * 2;

/** The shorter way round from one heading to another. */
export const turn = (from, to) => { const d = (to - from) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };

/** Metres a maypole dancer covers in one beat; the dance step is made to this length. */
export const PER_BEAT = 0.5;

/**
 * Where dancer `i` of `count` is after `beat` beats, round a pole at 0, 0. With `weave`, every other dancer goes the other way
 * and they pass on alternate sides, as in the real dance; without it, all go round together.
 * `hand` is the side the pole is on: the hand that holds the ribbon.
 */
export function dancer(i, count, beat, { radius = 3, weave = true } = {}) {
  const back = weave && i % 2 === 1, pairs = count / 2, step = TAU / count, out = weave ? Math.min(0.42, radius * 0.16) : 0, k = Math.PI / step;
  const gone = beat * PER_BEAT / radius / Math.sqrt(1 + (out * k / radius) ** 2 / 2); // weaving in and out makes the way round longer
  const at = weave ? Math.floor(i / 2) * TAU / pairs + (back ? -gone : gone) : i * step + gone, dir = back ? -1 : 1;
  const wave = Math.cos(k * gone) * dir, r = radius + out * wave;
  // heading: along the ring, and a little in or out while passing
  const along = r * dir, across = -out * Math.sin(k * gone) * k * dir, s = Math.sin(at), c = Math.cos(at);
  return { x: r * s, z: r * c, face: Math.atan2(along * c + across * s, -along * s + across * c), hand: back ? 'r' : 'l' };
}

/** Someone on their way along [[x, z], ...]. `go(metres)` moves them on and gives { x, z, face, left }. */
export class Route {
  constructor(points, loop = false) {
    this.points = loop ? [...points, points[0]] : points; this.loop = loop; this.gone = 0; this.length = 0; this.legs = [];
    for (let i = 1; i < this.points.length; i++) { const [a, b] = [this.points[i - 1], this.points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-6) { this.legs.push({ a, b, from: this.length, l, face: Math.atan2(b[0] - a[0], b[1] - a[1]) }); this.length += l; } }
  }
  go(metres) {
    this.gone += metres; if (this.loop && this.length) this.gone %= this.length;
    const at = Math.min(this.gone, this.length), leg = this.legs.findLast((q) => q.from <= at) ?? this.legs[0]; if (!leg) return { x: this.points[0][0], z: this.points[0][1], face: null, left: 0 };
    const k = Math.min(1, (at - leg.from) / leg.l), next = this.legs[this.legs.indexOf(leg) + 1] ?? (this.loop ? this.legs[0] : null), near = Math.max(0, 1 - (leg.l - (at - leg.from)) / 0.7);
    return { x: leg.a[0] + (leg.b[0] - leg.a[0]) * k, z: leg.a[1] + (leg.b[1] - leg.a[1]) * k, face: leg.face + (next ? turn(leg.face, next.face) * near * 0.5 : 0), left: this.length - at };
  }
}
