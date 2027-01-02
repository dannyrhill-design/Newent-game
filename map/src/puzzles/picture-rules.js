/** A square picture in SIZE by SIZE pieces, all in the wrong places, to be put right in the time that tuning.js gives. No drawing in here. */
export const SIZE = 5;
export class Pieces {
  /** at[place] is the piece lying there. */
  constructor(size = SIZE, random = Math.random) { this.size = size; this.at = Array.from({ length: size * size }, (_, i) => i); this.swaps = 0; this.random = random; }
  /** Mix them so that no piece is where it belongs. */
  mix() { const a = this.at, n = a.length; for (let i = n - 1; i > 0; i--) { const j = Math.floor(this.random() * i); [a[i], a[j]] = [a[j], a[i]]; } return this; } // Sattolo: one long ring, so nothing stays put
  swap(i, j) { if (i === j) return; [this.at[i], this.at[j]] = [this.at[j], this.at[i]]; this.swaps++; }
  right(i) { return this.at[i] === i; }
  get done() { return this.at.filter((p, i) => p === i).length; }
  get won() { return this.done === this.at.length; }
}
