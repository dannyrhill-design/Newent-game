/**
 * The film before the game: Newent as it was, in full sunlight with open country round it; then the glass closes over it;
 * then the snow and the ruin come in from the edge. Only the times and the shape of it are here. What is seen is in
 * fx/title.js, and the music that keeps to the same times in fx/show-music.js. No drawing code in here.
 */

/** Seconds: the sunlit town, the globe beginning to appear, the snow and the decay beginning, and the menu. */
export const FILM = { day: 0, globe: 7, decay: 12.5, menu: 20 };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * How things stand `t` seconds in.
 *   globe   0 open country, 1 the finished snow globe in its dark room
 *   rot     0 sunny and clean, 1 snowy and ruined
 *   back    0 the view close over the roofs, 1 standing back far enough to see all of it
 *   menu    how far the view has moved aside to leave room for the menu
 */
export function stages(t) {
  const { globe, decay, menu } = FILM;
  return { globe: smooth(globe, decay - 0.5, t), rot: smooth(decay, menu - 0.6, t), back: smooth(globe - 3.5, decay - 0.5, t), menu: smooth(menu - 2.4, menu + 0.2, t) };
}
