/**
 * The rules of the fruit machine: three reels of six pictures. A token buys three spins; between them
 * any reel can be held, and at the end there may be a nudge or two. Three alike on the middle line wins a
 * gold coin. All chance, about one go in three. No drawing code in here.
 */
export const KINDS = 6, STRIP = 14, SPINS = 3;
const NUDGES = 0.5; // how often a losing go ends with nudges
/** The pictures round each reel, by number; the first two are there three times. */
export const REELS = [[0, 3, 1, 5, 2, 0, 4, 1, 3, 5, 0, 2, 1, 4], [1, 4, 0, 2, 5, 1, 3, 0, 4, 1, 2, 0, 5, 3], [2, 0, 5, 1, 4, 3, 0, 1, 2, 5, 0, 4, 1, 3]];

export class Reels {
  constructor(random = Math.random) { this.random = random; this.at = [2, 4, 8]; this.held = [false, false, false]; this.spins = this.nudges = 0; }
  /** The picture on a reel: row 0 is the middle line, -1 the one above it, 1 below. */
  face(reel, row = 0) { return REELS[reel][(((this.at[reel] + row) % STRIP) + STRIP) % STRIP]; }
  get win() { return this.face(0) === this.face(1) && this.face(1) === this.face(2); }
  /** Reels that show the same picture as another. */
  get pair() { const f = [0, 1, 2].map((i) => this.face(i)); return f.map((v, i) => f.some((w, j) => j !== i && v === w)); }
  begin() { this.spins = SPINS; this.nudges = 0; this.held.fill(false); }
  hold(reel) { this.held[reel] = !this.held[reel]; if (this.held.every(Boolean)) this.held[reel] = false; return this.held[reel]; }
  /** Turn every reel that is not held. Returns where each will stop. */
  spin() { this.spins--; this.at = this.at.map((a, i) => (this.held[i] ? a : Math.floor(this.random() * STRIP))); this.held.fill(false); if (!this.spins && !this.win && this.random() < NUDGES) this.nudges = 1 + Math.floor(this.random() * 3); return this.at; }
  /** Move a reel down by one picture. */
  nudge(reel) { if (!this.nudges) return false; this.nudges--; this.at[reel] = (this.at[reel] + STRIP - 1) % STRIP; return true; }
}
