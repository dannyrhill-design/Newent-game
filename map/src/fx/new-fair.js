import { NewFair } from '../build/new-fair.js';
import { MIDWAY } from '../world/grounds.js';
import { CLEAR, STATION, TIMES, flight } from '../world/new-fair.js';
import { FairFinale } from './fair-finale.js';

/**
 * The end of the Train Journey while there is no film of it: the great modern Onion Fayre (its times and the way you go are in
 * world/new-fair.js, its rides in build/new-fair.js), on the same ground and under the same sky as the old fair's last scene.
 */
/** What belongs to the old fair, and would stand in the way of the new one or make it look like that. */
const OLD = /^(helter-skelter|marquee|show-wagon|big-wheel|swing-boats|maypole|fayre-arch|ticket-booth|contest-table|straw-bale)/;

export class NewFairFinale extends FairFinale {
  constructor({ items, ...o }) {
    super({ ...o, items: items.filter((i) => !OLD.test(i.name)), clear: CLEAR, times: TIMES, modern: true }); const { low, calm } = this; this.rides = new NewFair({ height: (x, z) => this.height(x, z), low, calm }); this.scene.add(this.rides.group);
    this.loaded = this.loaded.then(() => { if (this.party.crowd) { this.staff(); this.rides.give(this.party.crowd); } });
  }

  way(t) { return flight(t, this.level, this.calm); }

  /** Whoever helps you off the ride, and those waiting for theirs. */
  staff() {
    const { crowd } = this.party, put = (s, o, face, move, more) => { const [x, z] = MIDWAY.at(s, o); crowd.add({ x, z, y: this.level + 0.62, face, move, ...more }); }, ON = Math.atan2(MIDWAY.dx, MIDWAY.dz); put(STATION.stop - 1.6, STATION.o + 2.3, ON - 0.9, 'wave', { who: 'man', top: 0x7a1fd0, low: 0x15151c });
    for (let i = 0; i < 9; i++) put(STATION.stop - 5 + i * 1.5, STATION.o + 4.1 + (i % 2) * 0.8, ON + Math.PI / 2 + (i % 3) * 0.4 + 1.2, ['cheer', 'chat', 'clap', 'wave'][i % 4]);
  }

  update(dt, aspect, height) { super.update(dt, aspect, height); this.rides.update(this.t, dt, height); }
  dispose() { this.rides.dispose(); super.dispose(); }
}
