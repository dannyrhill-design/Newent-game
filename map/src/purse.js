/**
 * Game tokens, gold coins and red tokens (`reds`: the ones with the ghost of a clown, which nothing takes yet): how many the player has, kept in the browser between visits
 * and emptied by "Start over". `jumps` is how often the player has teleported, which is what makes the next one dearer. A rule in the story can take a coin with
 * `purse.spend('coins')`, or ask for one with `when: () => purse.coins > 0`.
 */
const KEY = 'newent-purse', whole = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
const kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };

export class Purse {
  constructor(store = kept) { this.store = store; const o = store.read(); this.tokens = whole(o?.tokens); this.coins = whole(o?.coins); this.reds = whole(o?.reds); this.jumps = whole(o?.jumps); this.onChange = null; }
  /** kind: 'tokens', 'coins' or 'reds'. */
  add(kind, n = 1) { this[kind] += n; this.keep(); }
  /** Pays, if there is enough. */
  spend(kind, n = 1) { if (this[kind] < n) return false; this[kind] -= n; this.keep(); return true; }
  keep() { this.store.write({ tokens: this.tokens, coins: this.coins, reds: this.reds, jumps: this.jumps }); this.onChange?.(this); }
  forget() { this.tokens = this.coins = this.reds = this.jumps = 0; this.keep(); }
}
