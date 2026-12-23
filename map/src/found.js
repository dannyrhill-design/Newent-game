/** The rooms this player has been inside, kept in the browser between visits. */
const KEY = 'newent-found';

export function foundBefore() { try { const f = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(f) ? f.filter((n) => typeof n === 'string') : []; } catch { return []; } }

export function keepFound(names) { try { localStorage.setItem(KEY, JSON.stringify([...names])); } catch { /* private browsing */ } }
