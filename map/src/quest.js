/**
 * How far the player has got with the five puzzles: whether the Beast has opened them, and which are solved.
 * Kept in the browser between visits. "Start over" and Game Over call forget(). No drawing code in here.
 *
 *   quest.onAll   called once, when the fifth is solved. Nothing listens yet: the ending goes here.
 */
const KEY = 'newent-puzzles', kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };

export class Quest {
  constructor(ids, store = kept) { this.ids = ids; this.store = store; const o = store.read(); this.open = o?.open === true; this.solved = new Set(Array.isArray(o?.solved) ? o.solved.filter((i) => ids.includes(i)) : []); this.told = null; this.onChange = this.onAll = null; }

  /** The Beast has been spoken to. True the first time. */
  begin() { if (this.open) return false; this.open = true; this.keep(); return true; }

  /** True if it had not been solved before. */
  solve(id) { if (this.solved.has(id) || !this.ids.includes(id)) return false; this.solved.add(id); this.keep(); if (this.all) this.onAll?.(); return true; }

  get left() { return this.ids.filter((i) => !this.solved.has(i)); }
  get all() { return !this.left.length; }

  /** What the Beast talks about when you meet him now: 'open' the first time, then the id of a puzzle still to do, never the same twice running if there is a choice, and 'done' when there are none. */
  topic(random = Math.random) { if (!this.open) return 'open'; if (this.all) return 'done'; const some = this.left.filter((i) => i !== this.told), from = some.length ? some : this.left; return (this.told = from[Math.floor(random() * from.length)]); }

  keep() { this.store.write({ open: this.open, solved: [...this.solved] }); this.onChange?.(this); }
  forget() { this.open = false; this.solved.clear(); this.told = null; this.keep(); }
}
