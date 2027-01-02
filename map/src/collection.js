/**
 * What the player has collected: the hidden finds round the town. Pressing space on one
 * adds it; the thing itself stays where it stands, for a puzzle to use later. A rule can
 * ask for one with `needs: 'find-david'` (see actions.js), which is also where it is all
 * kept between visits and forgotten by "Start over". No drawing code in here.
 */
const REACH = 2.6, CHEST = 1.3; // metres from its edge; how high up the smallest things can still be looked at, so nobody has to stare at the ground

/** How many open the ending at the Onion Fayre. Any of them will do. */
export const NEEDED = 5;

/** How many it takes, with every puzzle solved as well, to have done everything; and, without, for the ending at the birds of prey centre. */
export const FULL = 10;

/** Every one there is. With the red token, that is the ending on the last train. */
export const EVERY = 11;

/** How near you must be, in metres, before the map shows where one still to be found is; further with the glass eye (wearables.js). */
export const SEEN = 10;

/** "David", but "the bird bath". */
export const called = (f) => (f.proper ? f.name : `the ${f.name[0].toLowerCase()}${f.name.slice(1)}`);

/** How far its edge is from its middle, and whether you can walk in under it. */
const shape = (f) => { const q = f.solid; return q.posts ? { wide: Math.max(...q.posts.map(([x, z]) => Math.hypot(x, z))) + q.radius, open: true } : { wide: Math.max(0.35, Math.hypot(q.box[0], q.box[2]) / 2 + 0.05), open: false }; };

/** The part of a find that somebody at `eye` is looking at: any of it will do, from its foot to its top. */
export function lookedAt(f, eye) {
  const { wide, open } = shape(f), far = Math.hypot(f.x - eye.x, f.z - eye.z); if (far - wide > REACH) return null;
  const up = Math.tan(Math.max(-1.45, Math.min(1.45, eye.pitch)));
  if (open && far < wide) { const c = Math.cos(eye.pitch); return { x: eye.x - Math.sin(eye.yaw) * c, y: eye.y + Math.sin(eye.pitch), z: eye.z - Math.cos(eye.yaw) * c }; } // standing inside it
  const top = f.y + (f.tall || f.solid.height || f.solid.box[1]); return { x: f.x, y: Math.max(f.y + 0.2, Math.min(Math.max(top - 0.1, f.y + CHEST), eye.y + up * far)), z: f.z };
}

export class Collection {
  /** `eye()`: where the player is and looks; `there(id)`: is the find drawn yet?; `added(find, collection)` is told of each new one. */
  constructor(finds, actions, { eye, there = () => true, added = () => {} }) {
    this.finds = finds; this.actions = actions;
    for (const f of finds) actions.add({ id: `find-${f.id}`, at: () => lookedAt(f, eye()), size: shape(f).wide, reach: 12, when: () => there(f.id), does: `Collect ${called(f)}`, gives: `find-${f.id}`, once: true, run: () => added(f, this) });
  }

  has(id) { return this.actions.has.has(`find-${id}`); }
  get got() { return this.finds.filter((f) => this.has(f.id)); }
  get left() { return this.finds.filter((f) => !this.has(f.id)); }
  /** The ones still to be found that are close to `p` {x, z}: pale blue dots on the map. */
  near(p, far = SEEN) { return this.left.filter((f) => Math.hypot(f.x - p.x, f.z - p.z) <= far); }
  get size() { return this.got.length; }
}
