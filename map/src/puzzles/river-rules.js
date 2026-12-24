/** The wolf, the goat and the cabbage: who is where, and what goes wrong. No drawing in here. */
export const WHO = ['wolf', 'goat', 'cabbage'], TRIES = 5;
const EATS = [['wolf', 'goat'], ['goat', 'cabbage']];
export class Crossing {
  constructor() { this.reset(); }
  reset() { this.side = Object.fromEntries(WHO.map((w) => [w, 0])); this.boat = 0; this.aboard = null; this.trips = 0; }
  /** Into the boat, or out of it again. False if they are on the other bank or the boat is full. */
  board(who) { if (this.aboard === who) { this.aboard = null; return true; } if (this.side[who] !== this.boat) return false; this.aboard = who; return true; }
  /** Row over. Returns [eater, eaten] if two were left who should not have been. */
  row() { const left = this.boat, alone = WHO.filter((w) => this.side[w] === left && w !== this.aboard); this.boat = 1 - left; if (this.aboard) this.side[this.aboard] = this.boat; this.trips++; return EATS.find((p) => p.every((w) => alone.includes(w))) || null; }
  get won() { return WHO.every((w) => this.side[w] === 1) && !this.aboard && this.boat === 1; }
}
