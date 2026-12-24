/**
 * The five puzzles. This file is where the puzzles meet the rest of the game: what opens them,
 * the lobby you come from and what follows are the game's work, and a puzzle only has to be played.
 *
 * What the game does (shell.js): you go through the lobby's second door, the screen darkens, and you
 * stand in a curtained room with a table in the middle. The view glides down to look at the table top,
 * and then the puzzle opens. Q, or Escape, asks "Leave the puzzle?"; saying yes shuts the puzzle and puts the player
 * somewhere at random in town. A loss does the same. A win goes back to the lobby, where the flowers come alive.
 *
 * What a puzzle is: a module in this folder whose default export is
 *
 *   export default function open(ctx) { ...; return { update(dt, time), pause(on), close() } }   // may be async: the screen stays dark until it is ready
 *
 * ctx.group     a THREE.Group to put things in. Its middle is the middle of the table top; x is right, y up, z towards the player; metres.
 *               With `table: false` below there is no table, and the middle is on the floor.
 * ctx.add(o)    adds an object to the group so that it is seen and lit in here (use this, not group.add: rooms have a layer of their own)
 * ctx.lit(m)    a copy of a MeshStandardMaterial that the room's lamps shine on. MeshBasicMaterial needs nothing.
 * ctx.mats      ready materials: drape, brass, oak, gloss, paint, velvet, neon (glows) and the town's own
 * ctx.lamp(l)   one more lamp: { x, y, z, colour: [r, g, b], power, reach } in the group's metres; change l.power whenever you like
 * ctx.camera    the player's own camera. The game leaves it alone while the puzzle is open, so move it if you wish.
 * ctx.look(from, at, seconds)   glide the camera: two [x, y, z] in the group's metres
 * ctx.pick(event, objects)      which of these is under the mouse or finger: a THREE hit, or null
 * ctx.el        an empty element over the whole screen, above the picture, for buttons and words. The mouse is free. It has the class `puzzle` and the puzzle's id.
 * ctx.status(o) the line at the top of the screen, the same in every puzzle: ctx.status({ Attempts: '3 of 5', Time: '1:07' })
 * ctx.sound     the game's Sound (fx/audio.js). In here play things as ctx.sound.close(() => ctx.sound.burst(...)).
 * ctx.touch, ctx.calm   a touch screen; and the player asked for steady lights
 * ctx.win()     solved. ctx.lose(why): out of attempts or time, and `why` is one short sentence for the player. Call one of them, once.
 *
 * update(dt, time)  every frame while it is being played, never while paused. pause(true) when the game asks about leaving or stops: hold
 *               any clock you keep outside update. close() is always called at the end: take off window listeners and timers. The group and `el` are emptied for you.
 * Attempts, points and clocks belong to the puzzle. Keys: listen on window; Q, Escape, M, C and P never reach you.
 */
export const GAMES = {
  library: { load: () => import('./river.js'), title: 'The river crossing' },
  surgery: { load: () => import('./pills.js'), title: 'The mislabelled antidote' },
  club: { load: () => import('./fortune.js'), title: 'The fortune teller' },
  church: { load: () => import('./picture.js'), title: 'The broken picture' },
};
