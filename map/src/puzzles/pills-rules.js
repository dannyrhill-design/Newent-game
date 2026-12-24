/** Twelve capsules, one of them wrong, and three weighings. No drawing in here. */
export const COUNT = 12, WEIGHINGS = 3, TRIES = 5;
export class Weighing {
  constructor(random = Math.random) { this.random = random; this.reset(); }
  /** A fresh dozen: which is wrong, and which way (1 too heavy, -1 too light). */
  reset() { this.odd = Math.floor(this.random() * COUNT); this.way = this.random() < 0.5 ? 1 : -1; this.log = []; }
  get left() { return WEIGHINGS - this.log.length; }
  /** Weigh two lots of capsules. Returns -1 left goes down, 0 level, 1 right goes down; null if it can't be done. */
  weigh(a, b) { if (!this.left || !a.length || a.length !== b.length) return null; const w = (l) => (l.includes(this.odd) ? this.way : 0), d = Math.sign(w(b) - w(a)) || 0; this.log.push({ a: [...a], b: [...b], d }); return d; }
  right(n, way) { return n === this.odd && way === this.way; }
}
