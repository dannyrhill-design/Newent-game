import { packed } from './props.js';

/** The fair as good as new, and the big top: every model in models/places/fair.json by its name, each with a light copy called `<name>-far`. Read once, and shared by whatever wants it. */
let asked = null;
export const fairKit = (base) => (asked ??= packed(`${base}models/places/`, 'fair.json').then(({ scene }) => {
  scene.updateMatrixWorld(true); const of = new Map(); scene.traverse((o) => { if (o.name) of.set(o.name, o); }); return of;
}).catch((e) => { asked = null; throw e; }));

/** A copy of one of them, standing at its own middle, or null. */
export function copy(of, name) { const o = of.get(name)?.clone(true); if (!o) return null; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); return o; }

/** The part of a copy that has this name; a copied file sometimes numbers them. */
export function part(o, name) { let hit = null; o.traverse((q) => { if (!hit && q !== o && q.name.replace(/_\d+$/, '') === name) hit = q; }); return hit; }
