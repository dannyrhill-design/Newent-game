import { RULES } from './life.js';

/**
 * The numbers of the game that its owner can change on the website without a new version: how long the maze gives you, how
 * many tries a puzzle allows, what an onion takes. The website's page (deploy/newent-count) keeps only what has been
 * changed; everything else is as it stands here. Whatever comes is held between the least and the most, so a slip of the
 * hand there can't leave a game that nobody can play. No drawing code in here.
 */
export const LIMITS = { // [as made, least, most, whole numbers only]
  mazeSeconds: [210, 30, 1800, true], pictureSeconds: [300, 30, 1800, true], riverTries: [5, 1, 50, true], pillsTries: [5, 1, 50, true], fortuneWrong: [3, 1, 20, true],
  coinOdds: [8, 1, 1000, true], redOdds: [100, 1, 10000, true], belowSeconds: [3600, 300, 14400, true],
  redOnion: [10, 0, 100], greenOnion: [10, 0, 100], raptor: [5, 0, 100], scarecrow: [1, 0, 100], ebb: [1, 0, 100],
};
export const TUNING = Object.fromEntries(Object.entries(LIMITS).map(([k, [v]]) => [k, v]));

/** Take what the website says. Anything that isn't a number, or isn't known here, is left alone. */
export function tune(settings) {
  for (const [k, [made, least, most, whole]] of Object.entries(LIMITS)) { const v = settings?.[k]; TUNING[k] = typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(least, whole ? Math.round(v) : v)) : made; }
  Object.assign(RULES, { red: -TUNING.redOnion, green: TUNING.greenOnion, raptor: -TUNING.raptor, scarecrow: -TUNING.scarecrow, ebb: -TUNING.ebb / 60 }); return TUNING;
}

const KEY = 'newent-tuning';
/** The last settings that came are used at once, and new ones as soon as they are here, so nothing waits for the network. */
export function tuneFrom(counter, store = globalThis.localStorage) {
  if (!counter.on) return Promise.resolve(TUNING); try { tune(JSON.parse(store.getItem(KEY))); } catch { /* none yet */ }
  return counter.settings().then((s) => { if (!s) return TUNING; try { store.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing */ } return tune(s); });
}
const FIGURES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** 210 is "three and a half minutes", 45 "45 seconds". */
export const inWords = (s) => { const m = Math.floor(s / 60), left = s - m * 60, n = FIGURES[m] ?? `${m}`; if (!m) return `${s} seconds`; if (!left) return `${n} ${m === 1 ? 'minute' : 'minutes'}`; if (left === 30) return `${n} and a half minutes`; return `${m}:${`${left}`.padStart(2, '0')} minutes`; };
