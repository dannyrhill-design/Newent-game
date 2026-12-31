import { ENDINGS } from './wins.js';

/**
 * Which of the endings have ever been seen here. This is kept apart from the game in hand, so that it is still known after
 * starting over: the front page can then say how many are left, and send you out to look for one of them with what you had. No drawing code in here.
 */
const KEY = 'newent-endings', kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };

/** What to send a player to look for after each ending, the most different first. */
export const AFTER = { lake: ['fair', 'birds', 'full', 'journey'], fair: ['lake', 'birds', 'full', 'journey'], birds: ['lake', 'full', 'fair', 'journey'], full: ['lake', 'fair', 'birds', 'journey'], journey: ['lake', 'fair', 'birds', 'full'] };

export class Seen {
  /** `just`: the ending of the game in hand, or ''. One seen before there was this list is put on it. */
  constructor(just = '', store = kept) { const o = store.read(); this.store = store; this.list = Array.isArray(o) ? ENDINGS.filter((e) => o.includes(e)) : []; if (just) this.add(just); }

  add(how) { if (!ENDINGS.includes(how) || this.list.includes(how)) return; this.list.push(how); this.store.write(this.list); }
  get left() { return ENDINGS.filter((e) => !this.list.includes(e)); }
  /** Which to look for after `just`, or '' if all have been seen. */
  next(just) { return (AFTER[just] || ENDINGS).find((e) => !this.list.includes(e)) || ''; }
}

const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five'];
/** What the front page says once an ending has been seen: { title, text, ask }. `ask`: whether there is anything left to search for. */
export function news(seen) {
  const n = seen.list.length, left = seen.left.length, all = ENDINGS.length; if (!left) return { title: `You have found all ${NUMBERS[all]} endings`, text: 'There is nothing left to find in Newent but Newent itself. Walk about in the sunshine as long as you like.', ask: false };
  return { title: `You have found ${NUMBERS[n]} of the ${NUMBERS[all]} endings`, text: `There ${left === 1 ? 'is one other' : `are ${NUMBERS[left]} others`} to find. Do you want to search for ${left === 1 ? 'it' : 'them'}? Newent then goes back into the dark. You keep the puzzles you have solved and everything you have collected, but not what you were wearing.`, ask: true };
}

/** The narrator's lines at the start of that game, from the scene `seek` in src/narration.json: what was done last time, then what to do now. */
export function advice(lines, { just, next }) {
  let at = 0.4; return [`did-${just}`, `try-${next}`].map((id) => lines.find((l) => l.id === id)).filter(Boolean).map((l) => { const o = { ...l, at }; at += l.long + 0.5; return o; });
}

/** Asked for on one opening of the page and heard on the next: { just, next }. */
export const SEEK = 'newent-seek';
export const isErrand = (o) => !!o && ENDINGS.includes(o.just) && ENDINGS.includes(o.next);
