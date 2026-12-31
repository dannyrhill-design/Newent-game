/** The game you are in the middle of, kept in the browser; and the settings, which are the town's own. */
const KEY = 'newent-catacombs', SHARED = 'newent';
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing */ } };
/** `v` goes up whenever the same number would lay the rooms out another way: a game kept from before could not be gone on with. */
export const load = () => { const g = get(KEY); return g && g.v === 2 && Number.isInteger(g.seed) && g.left > 0 ? g : null; };
export const save = (g) => put(KEY, { v: 2, ...g });
export const forget = () => { try { localStorage.removeItem(KEY); } catch { /* private browsing */ } };
export function settings(coarse, still) { const s = { quality: coarse ? 'low' : 'medium', calm: still, volume: 0.8, music: 0.7, sensitivity: 1, brightness: 1, flip: false, swap: false, steer: true, ...get(SHARED) }; if (!/^(low|medium|high|ultra)$/.test(s.quality)) s.quality = 'medium'; return s; }
export const keepSettings = (s) => put(SHARED, { ...get(SHARED), ...s });
import { after } from '../world/scenes.js';
/** `?show=triumph` or `?show=failure`: one of the endings by itself, for the page endings.html. Nothing is kept or counted then. */
export const ALONE = typeof location === 'undefined' ? '' : (/^(triumph|failure)$/.exec(new URLSearchParams(location.search).get('show')) || [''])[0];
/** True once, when you have just stepped out of the lift: there is no front page to press anything on then. */
export const DOWN = 'newent-going-down';
export const stepsOut = () => { try { const o = sessionStorage.getItem(DOWN); sessionStorage.removeItem(DOWN); return !!o; } catch { return false; } };
/** Told to the town, so that it puts you down outside the Coffin Maker and shows no opening. */
export const goHome = (how) => { if (ALONE) { location.href = new URL(after(location), location.href).href; return; } try { sessionStorage.setItem('newent-from-below', how); } catch { /* private browsing */ } location.href = new URL('./', location.href).href; };
export const clock = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
