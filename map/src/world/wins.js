/**
 * Which way Newent is saved. There are three endings, with a fourth to come, and a game has one of them: once it has been seen, nothing more
 * opens until the player starts over.
 *
 *   'lake'   all five puzzles solved, and not enough finds: the door in the lake (world/ending.js)
 *   'fair'   enough finds collected, and puzzles left to do: the big top at the Onion Fayre (world/bigtop.js)
 *   'full'   both: a door that comes up through a street, in place of the other two (world/doorway.js)
 *   'hoard'  ten finds collected, whatever the puzzles: still to be built. Until READY says it is, ten finds count as enough finds do
 *
 * It can change while the player is out: with the door up in the lake and a last find collected, 'lake' becomes 'full'.
 * An ending already under way is seen through, whatever is found or solved meanwhile. No drawing code in here.
 */
export const ENDINGS = ['lake', 'fair', 'full', 'hoard'];

/** The endings that have been built. While one has not, the player is given the best that has, so nobody is left without. */
export const READY = { lake: true, fair: true, full: true, hoard: false };

/** `puzzles`, `finds`: whether there are enough of each; `hoard`: whether there are ten finds; `ended`: whether this game has had its ending. Returns the ending that is open, or ''. */
export function winning({ puzzles, finds, hoard = false, ended = false }, ready = READY) {
  if (ended) return '';
  return [hoard && 'hoard', puzzles && finds && 'full', puzzles && 'lake', finds && 'fair'].find((e) => e && ready[e]) || '';
}
