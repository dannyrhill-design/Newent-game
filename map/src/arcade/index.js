import { run, drawing } from './machine.js';
import { Waiting } from './waiting.js';
import { Moonskin } from './moonskin.js';
import { Blades } from './blades.js';

/** The game in each pub's machine, by the pub's id. */
const GAMES = { roadhouse: (s) => new Moonskin(s), tavern: (s) => new Blades(s), gastro: () => new Waiting('COASTLINE FEVER', '#5fe0d8') };
export const TITLES = { roadhouse: 'Moonskin', tavern: 'Blades of May Hill', gastro: 'Coastline Fever' };

/** Play the machine in a pub. onExit is called once, on Escape or close(). */
export const openArcade = (id, options) => run((synth) => GAMES[id](synth), options);

/** The moving picture on a machine nobody is playing. */
export function attract(id) {
  const [canvas, g] = drawing(); let game = null, last = 0;
  return { canvas, draw(t) { game ??= GAMES[id](null); game.demo(Math.min(0.25, Math.max(0, t - last))); last = t; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; game.draw(g); } };
}
