import { Shapes } from './assemble.js';
import { MODELS, PICTURES } from './images.js';
import { STYLES, lay } from './layout.js';
import { Place } from './place.js';
import { Stuffs } from './stuff.js';
import { View } from './view.js';

/** For working on the rooms: `/catacombs-lab.html?style=banquet&n=0&q=high`, under `npm run dev` only. `lab.see(x, y, z, yaw, pitch)` looks from somewhere in the room. */
const q = new URLSearchParams(location.search), view = new View(document.querySelector('canvas'), q.get('q') || 'medium'), stuffs = new Stuffs(view.renderer, { size: view.Q.stuff, aniso: view.Q.aniso, images: PICTURES }), shapes = new Shapes(MODELS);
view.fade = 1; view.camera.rotation.order = 'YXZ'; let place;
async function show(style, n = 0, seed = 3) {
  if (place) place.drop(); const plan = lay(seed), list = plan.rooms.filter((r) => r.style === style).sort((a, b) => (b.vial ? 1 : 0) - (a.vial ? 1 : 0)); if (!list.length) list.push({ ...plan.rooms[9], ...STYLES[style], style }); const room = { ...list[n % list.length], x: 0, z: 0, turn: 0, sin: 1, cos: 0 }; if (style === 'tunnel') Object.assign(room, plan.tunnels[n]); room.x = 0; room.z = 0;
  place = new Place(room, stuffs, shapes); const t = performance.now(); for (const wait of place.raise(plan.rooms)) if (wait) await wait; const built = performance.now() - t; await stuffs.ready([...place.used.stuffs]); view.scene.add(place.group); view.enter(place); stuffs.sweep(place.used.stuffs); shapes.sweep(place.used.shapes); see(0, 1.66, room.d * 0.42 || 0, 0, -0.05); return { w: room.w, d: room.d, doors: room.doors.map((d) => [d.side, d.at]), built, calls: view.renderer.info.render.calls, triangles: view.renderer.info.render.triangles, vial: place.kit.vial, statue: place.kit.statues[0], stuffs: stuffs.bytes >> 20, shapes: shapes.bytes >> 20 };
}
const see = (x, y, z, yaw = 0, pitch = 0) => { view.camera.position.set(x, y, z); view.camera.rotation.set(pitch, yaw, 0); view.render(1); view.renderer.getContext().finish(); };
const film = async () => { const { toGlb } = await import('./export.js'), { glb, about } = await toGlb(place, stuffs), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([glb])); a.download = `${place.at.style}.glb`; a.click(); return about; };
window.lab = { film, show, see, view, stuffs, get place() { return place; } }; show(q.get('style') || 'banquet', +q.get('n') || 0).then((o) => { window.lab.info = o; document.body.dataset.ready = 1; });
