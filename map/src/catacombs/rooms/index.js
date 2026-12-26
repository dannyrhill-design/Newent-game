import { Kit } from '../kit.js';
import * as art from './art.js';
import * as church from './church.js';
import * as glass from './glass.js';
import { hub } from './hub.js';
import * as louis from './louis.js';
import * as manor from './manor.js';
import * as play from './play.js';
import { dancing, fountains, jets, pool_ } from './water.js';

const MAKE = { ...louis, ...church, ...art, ...glass, ...manor, ...play, dancing, fountains, jets, pool: pool_, hub };
export const has = (style) => !!MAKE[style];
/** Puts up a room in steps. The last thing it gives is { kit, mood }. */
export function* build(room) { const kit = new Kit(room.seed), mood = yield* MAKE[room.style](kit, room, kit.r); return { kit, mood }; }
