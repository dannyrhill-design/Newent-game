/**
 * What you can ask the Beast once the puzzles are open, and which of his lines (world/speeches.js) answers it. One question each
 * time you find him: then he is gone for AWAY seconds, and comes back somewhere else by the lake. No drawing code in here.
 */
export const AWAY = 30;

export const QUESTIONS = [
  { id: 'puzzle', asks: 'Where is a puzzle?' },
  { id: 'find', asks: 'Where is a collectable?' },
  { id: 'hidden', asks: 'Are there hidden things?' },
  { id: 'mood', asks: 'How are you?' },
];

/** The way he shows you to a collectable, in seconds: the map open, and how long the green marker is on it altogether. */
export const SHOWN = { map: 5, marker: 20 };

export class Answers {
  /** `quest` and `collection` as in the game; `hidden`: for each hidden thing he hints at, a test of whether it has been found. */
  constructor({ quest, collection, hidden, random = Math.random }) { Object.assign(this, { quest, collection, hidden, random }); this.told = {}; }

  /** One of these, but not the one he gave last time if there is another. */
  one(kind, list) { const some = list.filter((i) => i !== this.told[kind]), from = some.length ? some : list; return (this.told[kind] = from[Math.floor(this.random() * from.length)]); }

  /** { line, find, dances }: the name of the line, the collectable to show on the map, and whether he dances after it. */
  to(id) {
    if (id === 'puzzle') return { line: this.quest.all ? 'done' : `where-${this.one(id, this.quest.left)}` };
    if (id === 'find') { const { left } = this.collection; if (!left.length) return { line: 'find-all' }; const name = this.one(id, left.map((f) => f.id)); return { line: `find-${name}`, find: left.find((f) => f.id === name) }; }
    if (id === 'hidden') { const left = Object.keys(this.hidden).filter((k) => !this.hidden[k]()); return { line: `hidden-${left.length ? this.one(id, left) : 'none'}` }; }
    return { line: 'how-are-you', dances: true };
  }
}
