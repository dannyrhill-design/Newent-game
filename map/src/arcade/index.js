import { run, drawing } from './machine.js';
import { Waiting } from './waiting.js';

/** The game in each pub's machine, by the pub's id. */
const GAMES = { roadhouse: (s, o) => new Waiting('MOONSKIN', '#b48cff', o), tavern: (s, o) => new Waiting('BLADES OF MAY HILL', '#ffb04a', o), gastro: (s, o) => new Waiting('COASTLINE FEVER', '#5fe0d8', o) };
export const TITLES = { roadhouse: 'Moonskin', tavern: 'Blades of May Hill', gastro: 'Coastline Fever' };

/** Play the machine in a pub. onExit is called once, on Escape or close(). */
export const openArcade = (id, options) => run((synth) => GAMES[id](synth), options);

/** The moving picture on a machine nobody is playing. */
export function attract(id) {
  const [canvas, g] = drawing(); let game = null, last = 0;
  return { canvas, draw(t) { game ??= GAMES[id](null, { attract: true }); game.demo(Math.min(0.25, Math.max(0, t - last))); last = t; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; game.draw(g); } };
}
