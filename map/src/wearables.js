import { SEEN } from './collection.js';

/**
 * Things you wear, once you have found where they are hidden: a glass eye, a pair of boots and a scarecrow's hat. They
 * are kept with everything else you have (actions.js), and forgotten by "Start over". No drawing code in here.
 *
 *   the eye    the map shows finds from further off, with a ping as each appears; one hat glows; the red grave can be read
 *   the boots  a tenth quicker on your feet
 *   the hat    no bird of prey will dive at you. Only somebody with the eye can tell it from any other
 */
export const EYE = 'wear-eye', BOOTS = 'wear-boots', HAT = 'wear-hat';

/** How far off the eye sees a find, in metres, and how much quicker the boots are. */
export const FAR = 30, QUICK = 1.1;

export const WEAR = [
  { id: EYE, name: 'Glass eye', about: 'It sees further than yours: finds on your map from 30 metres, and one or two things that nobody else can.' },
  { id: BOOTS, name: 'Good boots', about: 'You are a tenth quicker on your feet.' },
  { id: HAT, name: 'Scarecrow’s hat', about: 'Birds of prey leave you alone.' },
];

export class Wearables {
  constructor(actions) { this.actions = actions; this.shown = null; }
  has(id) { return this.actions.has.has(id); }
  get eye() { return this.has(EYE); }
  get boots() { return this.has(BOOTS); }
  get hat() { return this.has(HAT); }
  get worn() { return WEAR.filter((w) => this.has(w.id)); }
  get sees() { return this.eye ? FAR : SEEN; }
  get pace() { return this.boots ? QUICK : 1; }

  /** Of the finds now on the map, is there one that was not there a moment ago? One that has gone only counts as new again once you have been well away from it. */
  fresh(near, all, p) {
    const first = !this.shown; this.shown ??= new Set(); let out = false; const on = new Set(near.map((f) => f.id));
    for (const f of all) { if (on.has(f.id)) { if (!this.shown.has(f.id)) { this.shown.add(f.id); out = true; } } else if (Math.hypot(f.x - p.x, f.z - p.z) > this.sees + 12) this.shown.delete(f.id); }
    return out && !first && this.eye;
  }
}
