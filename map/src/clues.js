import { CLUES, KINDS, ODDS, SPEAKERS } from './world/clues.js';
import { TALKERS } from './world/clubbers.js';

/**
 * Who has something to tell you. Each time you come in, nobody to three of the people there have a glowing question mark over
 * them, no two of the same colour. One clue a visit: then the marks go out until you have been outside, and until COOL seconds
 * have passed, here or anywhere else. No drawing code in here.
 */
export const COOL = 120, MOST = 3, CHANCE = [0.1, 0.3, 0.35, 0.25]; // CHANCE: of nobody, one, two and three
export const speakers = { ...SPEAKERS, glam: TALKERS };
const KEY = 'newent-clues', kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, write(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* private browsing */ } } };

export class Clues {
  /** `past(about)`: is this subject done with, so that nobody need speak of it? `beast()`: has the Beast been found, without whom no puzzle opens? */
  constructor({ past, beast, random = Math.random, store = kept }) { Object.assign(this, { past, beast, random, store }); this.told = store.read(); this.left = 0; this.venue = null; this.chosen = []; this.given = false; }

  /** What can still be said here of one kind. Lines not yet heard come first. */
  lines(venue, kind) {
    let all = CLUES.filter((c) => c.venue === venue && c.kind === kind && !this.past(c.about)); if (kind === 'green' && !this.beast()) all = all.filter((c) => c.about === 'beast');
    const fresh = all.filter((c) => !this.told.includes(c.id)); return fresh.length ? fresh : all;
  }
  pick(list, weight = () => 1) { let r = this.random() * list.reduce((s, o) => s + weight(o), 0); return list.find((o) => (r -= weight(o)) < 0) ?? list.at(-1); }

  /** You come in: who has a mark this time. */
  enter(venue) {
    this.venue = ODDS[venue] ? venue : null; this.given = false; this.chosen = []; if (!this.venue) return;
    const many = this.pick([0, 1, 2, 3], (n) => CHANCE[n]), who = Object.keys(speakers[venue]), kinds = Object.keys(KINDS).filter((k) => this.lines(venue, k).length);
    while (this.chosen.length < Math.min(many, MOST) && who.length && kinds.length) { const kind = this.pick(kinds, (k) => ODDS[venue][k]), id = this.pick(who); kinds.splice(kinds.indexOf(kind), 1); who.splice(who.indexOf(id), 1); this.chosen.push({ id, kind }); }
  }
  leave() { this.venue = null; this.chosen = []; }

  /** The people with a mark over them now: [{ id, kind }]. */
  get marks() { return this.given || this.left > 0 ? [] : this.chosen; }
  mark(id) { return this.marks.find((m) => m.id === String(id)); }

  /** You ask one of them. Returns the clue, with the voice it is said in: { id, says, voice: 'w' or 'm', rate }. */
  ask(id) {
    const m = this.mark(id); if (!m) return null; const c = this.pick(this.lines(this.venue, m.kind)); if (!c) return null;
    this.given = true; this.left = COOL; if (!this.told.includes(c.id)) this.told.push(c.id); this.store.write(this.told); const [voice, rate] = speakers[this.venue][id]; return { ...c, voice, rate };
  }
  update(dt) { this.left = Math.max(0, this.left - dt); }
  forget() { this.told = []; this.store.write([]); this.left = 0; }
}
