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

/**
 * The front page's own way of asking, for browsers and apps that drop what comes after the # in an address: `tryNext` leaves a
 * word for the next time the page opens, and it is taken away as it is read, so that the time after that is the real game again.
 */
const TRY = 'newent-try';
export const tryNext = (as) => { try { as ? localStorage.setItem(TRY, as) : localStorage.removeItem(TRY); } catch { /* the address will have to do */ } };
export const takeTry = (store) => { try { const t = store.getItem(TRY); store.removeItem(TRY); return t === 'ending' || t === 'saved' ? t : ''; } catch { return ''; } };

/** What the browser has kept, or null. */
export const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

const page = typeof location === 'undefined' ? null : location; // the tests have none: they see the town as it was
/** 'ending' or 'saved' while a part of the game is only being tried, when nothing is kept, and '' in the real one. */
export const TRYING = page ? takeTry(globalThis.localStorage) || asked(page) : '';
export const SAVED = !!page && isSaved(TRYING ? { hash: `#${TRYING}` } : page, kept());

/** Something gone wrong with `p` chance in the ruined town, and never in the saved one. The same numbers are drawn either way. */
export const worn = (r, p) => r.chance(p) && !SAVED;

/** One thing for the ruined town, another for the saved one. */
export const either = (ruined, saved) => (SAVED ? saved : ruined);
