/**
 * Whether Newent has been saved. Once "You saved Newent" has been read, the town is a different place: bright
 * sunshine in place of the night, and everything clean and mended in place of the ruin. A town is built one way or
 * the other as the page opens, so finishing the last scene, and starting over, open the page afresh.
 * No drawing code in here.
 *
 * Neither the saved town nor the endings can be reached without playing for them. Only while the game is being worked on, under
 * `npm run dev`, do `?ending`, `?fair`, `?birds`, `?full`, `?journey` and `?saved` open them; the built game takes no notice of any.
 */
export const KEY = 'newent-puzzles'; // where quest.js keeps how far the player has got

export const TRIALS = ['ending', 'fair', 'birds', 'full', 'journey', 'saved'];
/** What the page's address asks to be shown: one of TRIALS or nothing. `dev`: whether anybody may ask. */
export const asked = ({ search = '' } = {}, dev = false) => (dev && TRIALS.find((k) => new URLSearchParams(search).has(k))) || '';

/** True if the town should be the saved one: what is being tried, what has been kept, and the window's name. */
export const isSaved = (trying, kept, name = '') => trying === 'saved' || (trying === '' && (kept?.saved === true || name === NAME));

/** Where a browser will keep nothing, the window itself remembers that the last scene has been seen, until it is closed or the game is started over. */
export const NAME = 'newent-saved';
export const carry = (yes) => { if (yes) window.name = NAME; else if (window.name === NAME) window.name = ''; };

/** What the browser has kept, or null. */
export const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

const page = typeof location === 'undefined' ? null : location; // the tests have none: they see the town as it was
/** One of TRIALS while a part of the game is only being tried, when nothing is kept, and '' in the real one. */
export const TRYING = page ? asked(page, import.meta.env?.DEV === true) : '';
export let SAVED = !!page && isSaved(TRYING, kept(), globalThis.name);

/** Something gone wrong with `p` chance in the ruined town, and never in the saved one. The same numbers are drawn either way. */
export const worn = (r, p) => r.chance(p) && !SAVED;

/**
 * Makes something as it is in the saved town, whatever state the town is in: for the full ending, where the ruined town mends
 * before your eyes (fx/thaw.js). Only for what is made there and then: `f` must not wait for anything.
 */
export function mended(f) { const was = SAVED; SAVED = true; try { return f(); } finally { SAVED = was; } }

/** One thing for the ruined town, another for the saved one. */
export const either = (ruined, saved) => (SAVED ? saved : ruined);
