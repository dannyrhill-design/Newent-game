/**
 * What can be done in the rooms: pictures that swing, sand that falls, bottles that break, and the seven vials. A room
 * says what there is in `kit.acts`; this does it, and remembers it, so that a room you come back to is as you left it.
 */
const ease = (t) => t * t * (3 - 2 * t);
export class Doings {
  /** `done`: room -> the acts done there, as saved. */
  constructor({ actions, done = {}, onVial, say, sound, shadows, free, hop }) { Object.assign(this, { actions, onVial, say, sound, shadows, free, hop }); this.done = new Map(Object.entries(done).map(([id, list]) => [+id, new Set(list)])); this.turns = []; }
  save() { return Object.fromEntries([...this.done].map(([id, set]) => [id, [...set]])); }
  has(room, act) { return !!this.done.get(room)?.has(act); }
  opened(place, a) { return !a.after || place.kit.acts.some((b) => b.then === a.id && this.has(place.id, b.id)); }

  /** A room has been put up: leave it as it was, and offer what is still to do. */
  raise(place) {
    const { acts } = place.kit; for (const a of acts) if (this.has(place.id, a.id)) this.change(place, a, true);
    for (const a of acts) { const at = place.toWorld(a.x, a.y, a.z); let busy = false; this.actions.add({ id: `${place.id}:${a.id}`, at, does: a.does, reach: a.reach, size: a.size ?? 0.3, when: () => place.seen && !busy && !this.has(place.id, a.id) && this.opened(place, a), run: () => {
      if (a.vial) this.sound('vial'); else if (a.sound) this.sound(a.sound); if (a.says) this.say(a.says); if (a.hop) return this.hop(a.hop); this.change(place, a, false); if (a.back) { busy = true; setTimeout(() => { busy = false; }, ((a.time ?? 1) * 2 + 1.4) * 1000); return; }
      if (a.vial || a.then || a.part || a.parts || a.hide || a.show) { if (!this.done.has(place.id)) this.done.set(place.id, new Set()); this.done.get(place.id).add(a.id); } if (a.vial) this.onVial(place);
    } }); }
  }
  drop(place) { for (const a of place.kit?.acts || []) this.actions.remove(`${place.id}:${a.id}`); this.turns = this.turns.filter((t) => t.place !== place); }

  change(place, a, at_once) {
    for (const [name, to] of a.parts || (a.part ? [[a.part, a.to]] : [])) { const o = place.parts[name]; if (!o) continue; o.userData.rest ??= { ry: o.rotation.y, rx: o.rotation.x }; const from = o.userData.rest, goal = { ry: from.ry + (to.ry || 0), rx: to.rx ?? from.rx }; if (at_once) { if (!a.back) { o.rotation.y = goal.ry; o.rotation.x = goal.rx; } } else this.turns.push({ place, o, from: { ry: o.rotation.y, rx: o.rotation.x }, goal, rest: a.back ? from : null, t: 0, long: a.time ?? 1 }); }
    for (const n of a.hide || []) if (place.parts[n]) place.parts[n].visible = false; for (const n of a.show || []) if (place.parts[n]) place.parts[n].visible = true; if (a.vial && place.parts.vial) place.parts.vial.visible = false; if (a.frees) this.free(place.id, a.frees); if (!at_once) this.shadows();
  }
  update(dt) {
    for (const t of this.turns) { t.t += dt; const k = ease(Math.min(1, t.t / t.long)); t.o.rotation.y = t.from.ry + (t.goal.ry - t.from.ry) * k; t.o.rotation.x = t.from.rx + (t.goal.rx - t.from.rx) * k; if (t.t >= t.long) { if (t.rest && t.t < t.long + 1.4) continue; t.over = true; if (t.rest) this.turns.push({ ...t, from: t.goal, goal: t.rest, rest: null, t: 0, over: false }); } }
    if (this.turns.length) { this.shadows(); this.turns = this.turns.filter((t) => !t.over); }
  }
}

/** What never stands still: swings, seesaws, ducks, the dancers. */
export function stir(place, t, calm = false) {
  for (const p of place.kit.moving) {
    const o = place.parts[p.name]; if (!o) continue; if (p.sway) { const { axis, by, every, from = 0 } = p.sway; o.rotation[axis] = (axis === 'x' ? p.rx || 0 : p.rz || 0) + by * (calm ? 0.5 : 1) * Math.sin((t / every) * Math.PI * 2 + from); }
    if (p.spin) o.rotation.y = p.ry + p.spin * t; if (p.bob) o.position.y = p.y + p.bob[0] * Math.sin((t * Math.PI * 2) / p.bob[1] + p.bob[2]); if (p.waltz) { const [w, d, turns, from] = p.waltz, a = (from + (t * turns) / 3) * Math.PI * 2; o.position.set(Math.cos(a) * w, 0.03 + 0.03 * Math.sin(t * 2.1 + from * 9), Math.sin(a) * d); }
  }
}
