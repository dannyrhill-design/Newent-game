import { gape } from '../world/forest.js';

/** The voices of the trees: each groans as its mouth opens, if you are near enough to hear. */
export class Groans {
  constructor(trees, sound) { this.trees = trees.filter((t) => t.awake); this.sound = sound; this.open = new Map(); }

  update(t, eye) {
    for (const f of this.trees) {
      const d = Math.hypot(f.x - eye.x, f.z - eye.z); if (d > 24) { this.open.delete(f); continue; }
      const now = gape(t, f.phase, 0) > 0.08, was = this.open.get(f); this.open.set(f, now); if (now && was === false) this.sound.groan(f, d);
    }
  }
}
