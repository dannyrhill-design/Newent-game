/**
 * Decides which trees of the living forest whisper, and when. No sound in here.
 *
 * Whispers come from trees near you, and more often from ones behind you. Now and
 * then a whisper is passed along: the next tree says the same thing a moment later.
 */
export const HEARING = 18; // metres from which a tree can be heard
const CLOSEST = 1.2, AT_ONCE = 2;

export class Whisperers {
  constructor(random = Math.random) { this.random = random; this.time = 0; this.next = 0.6; this.busy = []; this.passing = null; }

  /**
   * One frame. `ear` is { x, z }, `yaw` which way you face, `trees` every tree that can speak, `phrases` how many things there
   * are to say. Returns { tree, phrase, near } when a tree begins, otherwise null. `lasts` must then be told how long it takes.
   */
  update(dt, ear, yaw, trees, phrases) {
    this.time += dt; this.busy = this.busy.filter((b) => b.until > this.time);
    if ((this.next -= dt) > 0) return null;
    const r = this.random, hx = -Math.sin(yaw), hz = -Math.cos(yaw), heard = [];
    for (const tree of trees) {
      const dx = tree.x - ear.x, dz = tree.z - ear.z, d = Math.hypot(dx, dz); if (d > HEARING || d < CLOSEST || this.busy.some((b) => b.tree === tree)) continue;
      const behind = -(dx * hx + dz * hz) / d; heard.push({ tree, d, weight: (1 - d / (HEARING * 1.15)) * (1 + 0.8 * Math.max(0, behind)) });
    }
    if (!heard.length || this.busy.length >= AT_ONCE) { this.next = 0.5; if (!heard.length) this.passing = null; return null; }
    let pick = null;
    if (this.passing) { const { tree } = this.passing; pick = heard.reduce((a, b) => (Math.hypot(b.tree.x - tree.x, b.tree.z - tree.z) < Math.hypot(a.tree.x - tree.x, a.tree.z - tree.z) ? b : a)); }
    else { let k = r() * heard.reduce((s, h) => s + h.weight, 0); pick = heard.find((h) => (k -= h.weight) <= 0) || heard.at(-1); }
    const phrase = this.passing ? this.passing.phrase : Math.floor(r() * phrases), left = this.passing ? this.passing.left - 1 : r() < 0.3 ? 1 + Math.floor(r() * 3) : 0;
    this.passing = left > 0 ? { tree: pick.tree, phrase, left } : null;
    this.next = this.passing ? 2.3 + r() * 0.6 : (1.5 + r() * 4.5) * (1 + 2 / heard.length); // a thicker wood talks more
    this.busy.push({ tree: pick.tree, until: this.time + 2 });
    return { tree: pick.tree, phrase, near: 1 - pick.d / HEARING };
  }

  /** The last tree to begin will be speaking for this many seconds. */
  lasts(seconds) { this.busy.at(-1).until = this.time + seconds; }
}
