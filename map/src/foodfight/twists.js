import { THRONE } from './hall.js';

/**
 * What the Forsaken does when food hits him: once a round, one of these, picked out of a hat and not seen again until all
 * have been. Each lasts until the round is over, but for those with a time of their own (`long`, seconds). What they do is
 * in rules.js; the announcer says `says`. No drawing code in here.
 */
export const TWISTS = {
  bounce: { name: 'RICOCHET!', what: 'A hit bounces on to whoever is nearest: two points in one' },
  heavy: { name: 'HEAVY FOOD!', what: 'Everything you throw flies at half the speed' },
  hot: { name: 'HOT FOOD!', what: 'Throw it within five seconds, or it vanishes' },
  strobe: { name: 'STROBE!', what: 'Ten seconds of it. Good luck', long: 10 },
  giant: { name: 'GIANT FOOD!', what: 'Three times the size, and much harder to miss with' },
  slippery: { name: 'CUSTARD FLOOR!', what: 'Nobody can stop, and nobody can turn' },
  sugar: { name: 'SUGAR RUSH!', what: 'Everybody runs half as fast again' },
  lord: { name: 'THE FORSAKEN JOINS IN!', what: 'He throws at everybody, and he never runs out' },
  bounty: { name: 'GET THE LEADER!', what: 'Hitting whoever is in front is worth three points' },
  rubber: { name: 'RUBBER FOOD!', what: 'It bounces off the walls, the floor and the furniture' },
};
/** What they change, in numbers. */
export const CHANGES = { heavy: 0.5, hot: 5, giant: 0.38, grip: 1.3, sugar: 1.5, bounty: 3, bounces: 3, spring: 0.82, every: [1.5, 2.8] };
/** The Forsaken, as something to throw at, and as one who throws. He has no score. */
export const LORD = { id: 'lord', name: 'The Forsaken', x: THRONE.x, z: THRONE.z, tall: 4, wide: 1.75, range: 40, off: 0.04, lead: 0.8, score: 0, down: 0 };
/** Whether something at (x, y, z) has met him. */
export const atLord = ({ x, y, z }) => y > 0.2 && y < LORD.tall && Math.hypot(x - LORD.x, z - LORD.z) < LORD.wide;
