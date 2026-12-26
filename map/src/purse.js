/**
 * Game tokens and gold coins: how many the player has, kept in the browser between visits
 * and emptied by "Start over". `jumps` is how often the player has teleported, which is what makes the next one dearer. A rule in the story can take a coin with
 * `purse.spend('coins')`, or ask for one with `when: () => purse.coins > 0`.
 */
const KEY = 'newent-purse', whole = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
const kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };

export class Purse {
  constructor(store = kept) { this.store = store; const o = store.read(); this.tokens = whole(o?.tokens); this.coins = whole(o?.coins); this.jumps = whole(o?.jumps); this.onChange = null; }
  /** kind: 'tokens' or 'coins'. */
  add(kind, n = 1) { this[kind] += n; this.keep(); }
  /** Pays, if there is enough. */
  spend(kind, n = 1) { if (this[kind] < n) return false; this[kind] -= n; this.keep(); return true; }
  keep() { this.store.write({ tokens: this.tokens, coins: this.coins, jumps: this.jumps }); this.onChange?.(this); }
  forget() { this.tokens = this.coins = this.jumps = 0; this.keep(); }
}
