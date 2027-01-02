/**
 * Things you can do. Look at something close by and the screen says what the space bar
 * will do; press it and it happens. The rules and the story are built out of these:
 *
 *   actions.add({ id: 'boots', at: { x, y, z }, does: 'Put on the boots', gives: 'boots', once: true, says: 'They fit.' });
 *   actions.add({ id: 'marsh-gate', at, does: 'Open the gate', needs: 'boots', refuses: 'Not in these shoes.', run: () => gate.open() });
 *
 * at       a point in the town, or a function that returns one for things that move, or null while it is not there
 * does     what it says beside the key, or a function that returns it; nothing to say means nothing to do
 * size     how big the thing is, in metres from its middle (0.4); reach: how near you must be to its edge (1.9)
 * when     a test that must pass before the action is offered at all
 * needs    one or more things you must have first; without them it is offered, but answers with `refuses`
 * gives, takes   things you have, or no longer have, afterwards
 * says     a line shown when it is done; run(action) does the work; once: it can only be done one time
 * kept: false   for something that changes nothing, so that nobody remembers it was done
 *
 * What you have and what is done are kept in the browser between visits, and `forget()`
 * clears them. No drawing code in here.
 */
const KEY = 'newent-doings', list = (v) => (v === undefined ? [] : [v].flat()), value = (v) => (typeof v === 'function' ? v() : v);

const kept = { read() { try { const o = JSON.parse(localStorage.getItem(KEY)); return { has: list(o?.has), done: list(o?.done) }; } catch { return { has: [], done: [] }; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };

export class Actions {
  /** `clear(a, b)`: can one point be seen from the other? */
  constructor(clear = () => true, store = kept) {
    this.clear = clear; this.store = store; this.all = new Map(); this.now = null;
    this.onSay = this.onChange = null; const { has, done } = store.read(); this.has = new Set(has); this.done = new Set(done);
  }

  add(a) { if (!a.id || this.all.has(a.id)) throw new Error(`An action needs an id of its own: ${a.id}`); this.all.set(a.id, a); return a; }
  remove(id) { this.all.delete(id); if (this.now?.id === id) this.look(null); }

  /** Is this on offer at the moment, whether or not you are near it? */
  open(a) { return !(a.once && this.done.has(a.id)) && (!a.when || a.when()); }

  /** What somebody at `eye` {x, y, z, yaw, pitch} is looking at, near enough to touch. The one nearest the middle of the view wins. `easy`: on a touch screen, facing it is enough, whether or not you look up or down at it. */
  look(eye) {
    let best = null, least = Infinity;
    if (eye) {
      for (const a of this.all.values()) {
        const at = value(a.at), size = a.size ?? 0.4; if (!at) continue; const dx = at.x - eye.x, dy = at.y - eye.y, dz = at.z - eye.z, d = Math.hypot(dx, dy, dz) || 1e-6; if (d - size > (a.reach ?? 1.9)) continue;
        const up = eye.easy ? Math.max(eye.pitch - 0.6, Math.min(eye.pitch + 0.6, Math.asin(dy / d))) : eye.pitch, c = Math.cos(up), f = [-Math.sin(eye.yaw) * c, Math.sin(up), -Math.cos(eye.yaw) * c];
        const off = Math.acos(Math.min(1, Math.max(-1, (dx * f[0] + dy * f[1] + dz * f[2]) / d))), wide = Math.atan2(size, d) + (eye.easy ? 0.22 : 0.1); if (off > wide || off / wide >= least) continue;
        if (!this.open(a) || !value(a.does)) continue; const k = Math.max(0, d - size) / d; if (!this.clear(eye, { x: eye.x + dx * k, y: eye.y + dy * k, z: eye.z + dz * k })) continue; best = a; least = off / wide;
      }
    }
    const says = best ? value(best.does) : ''; if (best !== this.now || says !== this.label) { this.now = best; this.label = says; this.onChange?.(best, says); } return best;
  }

  /** The space bar. Returns the action if it was done. */
  press() {
    const a = this.now; if (!a || !this.open(a)) return null;
    if (list(a.needs).some((n) => !this.has.has(n))) { this.onSay?.(value(a.refuses) || 'Not yet. Something is missing.'); return null; }
    for (const n of list(a.takes)) this.has.delete(n); for (const n of list(a.gives)) this.has.add(n); if (a.kept !== false) { this.done.add(a.id); this.keep(); }
    if (a.says) this.onSay?.(value(a.says)); a.run?.(a); return a;
  }

  keep() { this.store.write({ has: [...this.has], done: [...this.done] }); }
  /** Lose some things, so that they can be found again. */
  drop(ids) { for (const i of ids) { this.has.delete(i); this.done.delete(i); } this.keep(); this.look(null); }
  forget() { this.has.clear(); this.done.clear(); this.keep(); this.look(null); }
}
