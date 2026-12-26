import * as THREE from 'three';
import { assemble, scrap } from './assemble.js';
import { build } from './rooms/index.js';
import { tunnel } from './rooms/tunnel.js';
import { stand } from './figures.js';

/** One room or tunnel, put up a step at a time and taken down again when it is far behind. */
export class Place {
  constructor(at, stuffs, shapes) { Object.assign(this, { at, stuffs, shapes }); this.id = at.id; this.theme = at.theme; this.group = null; this.ready = false; }
  /** From the place's own metres to the catacombs'. A tunnel's are the same as theirs. */
  toWorld(x, y, z) { const a = this.at; return a.tunnel || a.round ? { x, y, z } : { x: a.x + x * a.sin + z * a.cos, y, z: a.z - x * a.cos + z * a.sin }; }
  *raise(rooms) {
    const { kit, mood } = this.at.tunnel ? yield* tunnel(this.at, rooms) : yield* build(this.at); this.kit = kit; this.mood = mood; const files = this.shapes.fetch([...kit.props.keys(), ...kit.moving.flatMap((p) => [...p.kit.props.keys()])]); let here = false; files.then(() => { here = true; }, (e) => { this.failed = e; }); while (!here) { if (this.failed) throw this.failed; yield files; }
    const g = yield* assemble(kit, this.stuffs, this.shapes); this.used = g.userData.used; this.group = g; if (!this.at.tunnel && !this.at.round) { g.position.set(this.at.x, 0, this.at.z); g.rotation.y = this.at.turn; } g.updateMatrixWorld(true); this.lamps = kit.lamps.map((l) => ({ ...l, ...this.toWorld(l.x, l.y, l.z) })); this.parts = {};
    for (const p of kit.moving) { const sub = yield* assemble(p.kit, this.stuffs, this.shapes); for (const k of ['stuffs', 'shapes']) for (const n of sub.userData.used[k]) this.used[k].add(n); sub.position.set(p.x, p.y, p.z); sub.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'); sub.visible = !p.hide; g.add(sub); if (p.spin || p.sway || p.bob || p.waltz) sub.traverse((o) => { o.castShadow = false; }); /* the shadows stay where they were drawn */ this.parts[p.name] = sub; yield; }
    for (const s of kit.statues) { const him = stand(s); him.then((o) => { this.him = o; }, (e) => { this.failed = e; }); while (!this.him) { if (this.failed) throw this.failed; yield him; } g.add(this.him); yield; } g.updateMatrixWorld(true);
  }
  drop() { if (this.group) scrap(this.group); this.group = null; this.ready = false; }
}
