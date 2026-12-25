import { run, drawing, fetchPictures } from './machine.js';
import { Moonskin } from './moonskin.js';
import { Blades } from './blades.js';
import { Coastline } from './coastline.js';
import { Fruit } from './fruit.js';

/** The game in each pub's machine, by the pub's id. */
const GAMES = { roadhouse: (s) => new Moonskin(s), tavern: (s) => new Blades(s), gastro: (s) => new Coastline(s) };
export const TITLES = { roadhouse: 'Moonskin', tavern: 'Blades of May Hill', gastro: 'Coastline Fever' };

/** The fruit machine beside it. */
export const FRUIT = { roadhouse: 'Midnight Reels', tavern: 'Harvest Gold', gastro: 'Lemon Twist' };
const make = (id, fruit, s) => (fruit ? new Fruit(s, id) : GAMES[id](s));

/**
 * Play a machine in a pub: the arcade game, or with `fruit` the fruit machine. onExit is called once, on Escape or
 * close(). `slot` is where tokens go in: { left(): how many there are, pay(): use one, true if there was one, prize(): a gold coin }.
 */
export const openArcade = (id, { fruit = false, ...options }) => (fetchPictures(), run((synth) => make(id, fruit, synth), options));

/** The moving picture on a machine nobody is playing. */
export function attract(id, fruit = false) {
  fetchPictures(); const [canvas, g] = drawing(); let game = null, last = 0;
  return { canvas, draw(t) { game ??= make(id, fruit, null); game.demo(Math.min(0.25, Math.max(0, t - last))); last = t; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; game.draw(g); } };
}
