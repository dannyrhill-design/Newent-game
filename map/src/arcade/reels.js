/**
 * The rules of the fruit machine: three reels of six pictures. A token buys three spins; between them any reel can be
 * held. Three alike on the middle line wins a gold coin, and exactly one go in `coinOdds` (tuning.js) does, however it is played: that is
 * settled when the token goes in, and the reels keep to it. Now and then a win comes as a nudge after the last spin,
 * which the machine gives by itself. Apart from all that, one go in `redOdds` drops a red token, whatever the reels say. No drawing code in here.
 */
import { TUNING } from '../tuning.js';
export const KINDS = 6, STRIP = 14, SPINS = 3;
const NUDGED = 0.5; // how often a win on the last spin comes as a nudge
/** The pictures round each reel, by number; the first two are there three times. */
export const REELS = [[0, 3, 1, 5, 2, 0, 4, 1, 3, 5, 0, 2, 1, 4], [1, 4, 0, 2, 5, 1, 3, 0, 4, 1, 2, 0, 5, 3], [2, 0, 5, 1, 4, 3, 0, 1, 2, 5, 0, 4, 1, 3]];
const round = (n) => ((n % STRIP) + STRIP) % STRIP;

export class Reels {
  constructor(random = Math.random) { this.random = random; this.at = [2, 4, 8]; this.held = [false, false, false]; this.spins = 0; this.wins = 0; this.due = null; }
  pick(n) { return Math.floor(this.random() * n); }
  /** The picture on a reel: row 0 is the middle line, -1 the one above it, 1 below. */
  face(reel, row = 0) { return REELS[reel][round(this.at[reel] + row)]; }
  get win() { return this.face(0) === this.face(1) && this.face(1) === this.face(2); }
  /** Reels that show the same picture as another. */
  get pair() { const f = [0, 1, 2].map((i) => this.face(i)); return f.map((v, i) => f.some((w, j) => j !== i && v === w)); }
  /** A token has gone in. `wins`: the spin that will win, 1 to SPINS, or 0 for none. */
  begin() { this.spins = SPINS; this.due = null; this.held.fill(false); this.wins = this.pick(TUNING.coinOdds) === 0 ? 1 + this.pick(SPINS) : 0; this.red = this.pick(TUNING.redOdds) === 0; }
  /** Reels held together always show the same picture: holding a different one lets the others go. */
  hold(reel) { const on = !this.held[reel]; if (on) this.held = this.held.map((h, i) => h && this.face(i) === this.face(reel)); this.held[reel] = on; if (this.held.every(Boolean)) this.held[reel] = false; return this.held[reel]; }
  /** Turn every reel that is not held. Returns where each will stop. `due` is then the reel that is about to be nudged, or null. */
  spin() {
    const free = [0, 1, 2].filter((i) => !this.held[i]), kept = this.held.indexOf(true); this.spins--;
    if (this.wins === SPINS - this.spins) {
      const kind = kept < 0 ? REELS[0][this.pick(STRIP)] : this.face(kept); for (const i of free) { const all = [...REELS[i].keys()].filter((n) => REELS[i][n] === kind); this.at[i] = all[this.pick(all.length)]; }
      if (!this.spins && this.random() < NUDGED) { this.due = free[this.pick(free.length)]; this.at[this.due] = round(this.at[this.due] + 1); if (this.win) this.due = null; }
    } else do for (const i of free) this.at[i] = this.pick(STRIP); while (this.win);
    this.at = [...this.at]; this.held.fill(false); return this.at;
  }
  /** Move the reel that is due down by one picture, which wins. Returns which it was. */
  nudge() { const i = this.due; this.due = null; if (i !== null) this.at[i] = round(this.at[i] - 1); return i; }
}
