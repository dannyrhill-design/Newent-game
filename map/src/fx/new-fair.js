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

/** The `i`th place in the queue for the ghost train, { s, o } and which way it goes on from there: it bends away over the grass. */
const queue = (i) => { let s = STATION.stop - 8.6, o = STATION.o + 3.6, a = 0; for (let k = 0; k < i; k++) { a = Math.min(1.25, a + (k > 2 ? 0.2 : 0)); s -= 0.85 * Math.cos(a); o += 0.85 * Math.sin(a); } return [s, o, a]; };

export class NewFairFinale extends FairFinale {
  constructor({ items, ...o }) {
    super({ ...o, items: items.filter((i) => !OLD.test(i.name)), clear: CLEAR, times: TIMES, modern: true }); const { low, calm } = this; this.rides = new NewFair({ height: (x, z) => this.height(x, z), low, calm }); this.scene.add(this.rides.group);
    this.loaded = this.loaded.then(() => { if (this.party.crowd) { this.staff(); this.rides.give(this.party.crowd); } });
  }

  way(t) { return flight(t, this.level, this.calm); }

  /** Those who ride the ghost train, whoever helps you off it, those waiting for their turn, and a good many who have come to look at the castle. */
  staff() {
    const { crowd } = this.party, { s: S, o: O, stop } = STATION, put = (s, o, up, face, move, more) => { const [x, z] = MIDWAY.at(s, o); return crowd.add({ x, z, y: up === null ? this.height(x, z) : this.level + up, face, move, ...more }); }, ON = Math.atan2(MIDWAY.dx, MIDWAY.dz), LEFT = ON + Math.PI / 2; this.rides.castle.ride(crowd);
    put(stop - 1.9, O + 2.2, 0.62, ON - 0.9, 'wave', { who: 'man', top: 0x7a1fd0, low: 0x15151c }); put(stop + 6.5, O + 2.3, 0.62, LEFT + Math.PI, 'wave', { who: 'woman', top: 0x7a1fd0, low: 0x15151c });
    for (let i = 0; i < 12; i++) put(stop + 3 + (i % 6) * 0.95, O + 3.5 + Math.floor(i / 6) * 1.1, 0.62, LEFT + Math.PI + (i % 3) * 0.4 - 0.4, ['cheer', 'chat', 'clap', 'wave'][i % 4]); for (let i = 0; i < (this.low ? 8 : 18); i++) { const [s, o, a] = queue(i); put(s, o, null, ON + a + 0.3 * Math.sin(i * 3.3) + (i % 5 === 2 ? 2.6 : 0), i % 5 === 2 ? 'chat' : ['awe', 'chat', 'cheer'][i % 3]); }
    for (let i = 0, n = this.low ? 12 : 34; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.1, r = 20 + 3.6 * ((i * 0.618) % 1), s = S - 3 - Math.cos(a) * r, o = -Math.sin(a) * r - 1.5; if (Math.abs(o) < 2.4) continue; const [x, z] = MIDWAY.at(s, o); if (this.party.free(x, z) && this.party.items.every((q) => Math.hypot(q.x - x, q.z - z) > 2)) put(s, o, null, ON + a * 0.5, ['awe', 'wave', 'cheer', 'clap', 'chat'][i % 5], i % 4 === 1 ? { who: 'child' } : {}); }
  }

  update(dt, aspect, height) { super.update(dt, aspect, height); this.rides.update(this.t, dt, height); }
  dispose() { this.rides.dispose(); super.dispose(); }
}
