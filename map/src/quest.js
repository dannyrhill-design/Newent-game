import { KEY } from './world/saved.js';
import { ENDINGS } from './world/wins.js';

/**
 * How far the player has got with the five puzzles: whether the Beast has opened them, and which are solved.
 * Kept in the browser between visits. "Start over" and Game Over call forget(). No drawing code in here.
 *
 *   quest.saved   whether the last scene has been seen to its end: the town is clean and sunny from then on (see world/saved.js).
 *   quest.ended   which of the three endings that was, or '' (see world/wins.js). A game saved before there were three had the lake's.
 *   quest.risen   whether the door has come up out of the lake since the fifth was solved (see world/ending.js).
 */
const kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };

export class Quest {
  constructor(ids, store = kept) { this.ids = ids; this.store = store; const o = store.read(); this.open = o?.open === true; this.solved = new Set(Array.isArray(o?.solved) ? o.solved.filter((i) => ids.includes(i)) : []); this.risen = o?.risen === true; this.saved = o?.saved === true; this.ended = this.saved ? (ENDINGS.includes(o.ended) ? o.ended : 'lake') : ''; this.told = null; this.onChange = null; }

  /** The Beast has been spoken to. True the first time. */
  begin() { if (this.open) return false; this.open = true; this.keep(); return true; }

  /** True if it had not been solved before. */
  solve(id) { if (this.solved.has(id) || !this.ids.includes(id)) return false; this.solved.add(id); this.keep(); return true; }

  /** The door is up, and stays up. */
  rise() { if (!this.risen) { this.risen = true; this.keep(); } }

  /** Newent is saved, and stays saved. `how`: the ending it was. */
  save(how = 'lake') { if (!this.saved) { this.saved = true; this.ended = how; this.keep(); } }

  get left() { return this.ids.filter((i) => !this.solved.has(i)); }
  get all() { return !this.left.length; }

  /** What the Beast talks about when you meet him now: 'open' the first time, then the id of a puzzle still to do, never the same twice running if there is a choice, and 'done' when there are none. */
  topic(random = Math.random) { if (!this.open) return 'open'; if (this.all) return 'done'; const some = this.left.filter((i) => i !== this.told), from = some.length ? some : this.left; return (this.told = from[Math.floor(random() * from.length)]); }

  keep() { this.store.write({ open: this.open, solved: [...this.solved], risen: this.risen, saved: this.saved, ended: this.ended }); this.onChange?.(this); }
  forget() { this.open = false; this.solved.clear(); this.risen = this.saved = false; this.ended = ''; this.told = null; this.keep(); }
}
