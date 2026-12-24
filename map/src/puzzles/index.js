import { Stage } from './stage.js';

/** The puzzles, by the id of the lobby each opens from. The curtain maze is walked, so it is with the lobbies. */
const GAMES = { library: () => import('./river.js'), surgery: () => import('./pills.js'), club: () => import('./fortune.js'), church: () => import('./picture.js') };

/**
 * Open a puzzle over the page. host: an element filling the window. ctx, out: a running AudioContext and where to play into.
 * base: the folder the game is served from. calm: steady lights, little movement. quality: 'low' to 'ultra'.
 * onEnd('won' | 'failed') is called once, when everything has been taken down again.
 * pause(true) stops the clock, the mouse and the keys; close() takes everything down without calling onEnd.
 * If it cannot open it takes everything down and then throws.
 */
export async function openPuzzle(id, options) {
  if (!GAMES[id]) throw new Error(`There is no puzzle called ${id}`);
  const { default: make } = await GAMES[id](), stage = new Stage(id, options);
  try { const game = await make(stage); stage.start(game); return { pause: (on) => stage.pause(on), close: () => stage.close(), stage, game }; } catch (e) { stage.close(); throw e; }
}
