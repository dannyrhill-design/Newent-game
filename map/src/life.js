/**
 * The player's life, and what gives and takes it. The numbers of the rules are all in RULES.
 *
 *   time             takes 1 a minute out of doors. Inside a building, and in the puzzle rooms and the puzzles, it takes nothing (main.js says when)
 *   red onion        poison: walk into one and it takes 10
 *   green onion      walk into one and it gives 10; at full life it is left standing for later
 *   scarecrow        takes 1 a second while you are near one, however many are near
 *   bird of prey     takes 5 when one strikes you (called from main.js; how they dive is in world/raptors.js)
 *   the Beast        gives all of it back, every time you meet him (called from main.js)
 *
 * At nothing the game is over. Kept in the browser between visits. No drawing code in here.
 */
export const RULES = { most: 100, ebb: -1 / 60, red: -10, green: 10, beast: 100, scarecrow: -1, raptor: -5, near: 4, touch: 0.5 }; // `ebb` and `scarecrow` a second; `near` and `touch` in metres; scarecrows creep up to 1.75
/** How many onions of each kind are out at once: as many that help as that harm. */
export const OUT = { red: 48, green: 48 };
const KEY = 'newent-life';
const kept = { read() { try { const o = JSON.parse(localStorage.getItem(KEY)); return { life: o?.life, told: o?.told || [] }; } catch { return { told: [] }; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };

export class Life {
  /** `onChange(shown, by, cause)`: how much is left, how much it moved by, and why. `onGive(cause)`: something does you good, even if you were quite well. `onOver(cause)`: there is none left. `onTake(onion, kind)`: one was walked into. */
  constructor(store = kept) {
    this.store = store; const { life, told } = store.read(); this.now = life > 0 && life <= RULES.most ? life : RULES.most; this.told = new Set(told); this.over = this.drained = false; this.onChange = this.onOver = this.onGive = null;
  }

  /** The whole number to show: 1 until the very last of it has gone. */
  get shown() { return Math.max(0, Math.ceil(this.now - 1e-6)); }
  get full() { return this.now >= RULES.most; }

  /** Give (or, below nought, take) life. Returns how much it really changed. */
  add(n, cause) {
    if (this.over) return 0; if (n > 1) this.onGive?.(cause); const was = this.now, before = this.shown; this.now = Math.min(RULES.most, Math.max(0, was + n));
    if (this.now < 1e-6) { this.now = 0; this.over = true; }
    if (this.shown !== before) { this.keep(); this.onChange?.(this.shown, this.shown - before, cause); }
    if (this.over) this.onOver?.(cause); return this.now - was;
  }

  /** One moment out in the town: `pos` the player's feet, `scarecrows` a list of { x, z }, `onions` { red, green }, each as made by world/pickups.js. */
  update(dt, pos, scarecrows, onions) {
    if (this.over) return;
    for (const kind of ['red', 'green']) { const o = onions?.[kind].near(pos, RULES.touch); if (!o || (kind === 'green' && this.full)) continue; onions[kind].take(o); this.onTake?.(o, kind); this.add(RULES[kind], kind); if (this.over) return; }
    this.drained = scarecrows.some((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < RULES.near); if (this.drained) this.add(RULES.scarecrow * dt, 'scarecrow');
  }

  /** Time passing, which costs a little wherever it is not kept out. */
  ebb(dt) { this.add(RULES.ebb * dt, 'ebb'); }

  /** True the first time only: some things are explained once. */
  first(what) { if (this.told.has(what)) return false; this.told.add(what); this.keep(); return true; }

  keep() { this.store.write({ life: this.now, told: [...this.told] }); }
  reset() { this.now = RULES.most; this.over = this.drained = false; this.told.clear(); this.keep(); this.onChange?.(this.shown, 0, 'new'); }
}
