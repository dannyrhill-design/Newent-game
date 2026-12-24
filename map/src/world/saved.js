/**
 * Whether Newent has been saved. Once "You saved Newent" has been read, the town is a different place: bright
 * sunshine in place of the night, and everything clean and mended in place of the ruin. A town is built one way or
 * the other as the page opens, so finishing the last scene, and starting over, open the page afresh.
 * No drawing code in here.
 *
 * `?saved`, or `#saved` where a page's address can hold nothing else, shows the saved town without having earned it.
 */
export const KEY = 'newent-puzzles'; // where quest.js keeps how far the player has got

/** What the page's address asks to be shown: 'ending', 'saved' or nothing. */
export const asked = ({ search = '', hash = '' } = {}) => ['ending', 'saved'].find((k) => new URLSearchParams(search).has(k) || hash === `#${k}`) || '';

/** True if the town should be the saved one, for an address and for what has been kept. */
export const isSaved = (address, kept) => asked(address) === 'saved' || (asked(address) === '' && kept?.saved === true);

/** What the browser has kept, or null. */
export const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

const page = typeof location === 'undefined' ? null : location; // the tests have none: they see the town as it was
export const SAVED = !!page && isSaved(page, kept());

/** Something gone wrong with `p` chance in the ruined town, and never in the saved one. The same numbers are drawn either way. */
export const worn = (r, p) => r.chance(p) && !SAVED;

/** One thing for the ruined town, another for the saved one. */
export const either = (ruined, saved) => (SAVED ? saved : ruined);
