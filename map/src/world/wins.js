import { EVERY, FULL, NEEDED } from '../collection.js';

/**
 * Which way Newent is saved. There are five endings, and a game has one of them: once it has been seen, nothing more
 * opens until the player starts over.
 *
 *   'lake'   all five puzzles solved, and fewer than ten finds: the door in the lake (world/ending.js)
 *   'fair'   five finds or more collected, and puzzles left to do: the big top at the Onion Fayre (world/bigtop.js)
 *   'birds'  ten finds collected, and puzzles left to do: the eagle at the birds of prey centre, and the train (world/birds.js)
 *   'journey' every one of the eleven finds and a red token from a fruit machine, whatever has become of the puzzles: the conductor at Culver Street, and the last train (world/journey.js). It goes before all the others
 *   'full'   all five puzzles solved and ten finds collected: a door that comes up through a street, in place of the other two (world/doorway.js)
 *
 * A player who goes on looking after an ending keeps what was solved and found, and has it all already: then the endings
 * they have seen (`past`) are passed over, and the next that is open comes instead.
 *
 * It can change while the player is out: with the door up in the lake and the tenth find collected, 'lake' becomes 'full'.
 * An ending already under way is seen through, whatever is found or solved meanwhile. No drawing code in here.
 */
export const ENDINGS = ['lake', 'fair', 'full', 'birds', 'journey'];

/** The endings that have been built. While one has not, the player is given the best that has, so nobody is left without. */
export const READY = { lake: true, fair: true, full: true, birds: true, journey: true };

/** `puzzles`: whether all are solved; `finds`: how many have been collected; `reds`: how many red tokens are in the purse; `ended`: whether this game has had its ending; `past`: the endings that no longer count. Returns the ending that is open, or ''. */
export function winning({ puzzles, finds, reds = 0, ended = false, past = [] }, ready = READY) {
  if (ended) return '';
  return [reds > 0 && finds >= EVERY && 'journey', puzzles && finds >= FULL && 'full', puzzles && 'lake', finds >= FULL && 'birds', finds >= NEEDED && 'fair'].find((e) => e && ready[e] && !past.includes(e)) || '';
}
