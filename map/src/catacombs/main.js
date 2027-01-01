import * as THREE from 'three';
import { Actions } from '../actions.js';
import { Player } from '../player.js';
import { Doings, stir } from './doings.js';
import { Films } from './films.js';
import { MODELS, PICTURES } from './images.js';
import { Keeper } from './keeper.js';
import { lay, steps } from './layout.js';
import { Chart, Seen } from './plan.js';
import { PLINTHS } from './rooms/hub.js';
import { Kit } from './kit.js';
import { Counter } from '../counter.js';
import { TUNING, inWords, tuneFrom } from '../tuning.js';
import { ALONE, clock, forget, goHome, keepSettings, load, save, settings, stepsOut } from './save.js';
import { bindScreen } from './screen.js';
import { Shapes, assemble } from './assemble.js';
import { Solid } from './solid.js';
import { Souls } from './souls.js';
import { Sound, voices } from './sound.js';
import { Stuffs } from './stuff.js';
import { View } from './view.js';

/** The second game: eighty rooms, seven vials, one hour. A page of its own, so that nothing of the town is in memory with it. */
const LATE = 300, FLOORS = { water: 'wet', play: 'soft', manor: 'wood', louis: '', church: '', art: 'wood', glass: '', hub: '', tunnel: '' }, AIR = { water: { water: 1 }, church: { fire: 0.4, wind: 0.5 }, louis: { fire: 0.25 }, manor: { fire: 0.6 }, hub: { fire: 0.7, wind: 0.3 }, tunnel: { fire: 0.4, wind: 0.8 }, glass: { wind: 0.5, water: 0.15 } };
const params = new URLSearchParams(location.search), TEST = params.has('test'), coarse = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches;

async function start() {
  await window.newest?.settled();
  const straight = stepsOut() && !ALONE; document.body.classList.toggle('straight', straight);
  const counter = new Counter({ on: !TEST && !ALONE }); await Promise.race([tuneFrom(counter), new Promise((f) => setTimeout(f, 1500))]); let set = settings(coarse, still); if (params.has('q')) set.quality = params.get('q'); counter.allow(set.count !== false); const screen = bindScreen(set), kept = ALONE || (TEST && !params.has('keep')) ? null : load(), game = kept || { seed: params.has('seed') ? +params.get('seed') : 1 + Math.floor(Math.random() * 1e9), left: TUNING.belowSeconds, vials: [], done: {}, seen: {}, at: null };
  screen.progress(0.05); const plan = lay(game.seed), taken = new Set(game.vials), seen = new Seen(plan, game.seen), films = new Films(import.meta.env.BASE_URL), sound = new Sound(set);
  const canvas = document.querySelector('#view'); let view; try { view = new View(canvas, set.quality); } catch { return screen.fail('This needs WebGL 2, which this browser has switched off or does not have.'); }
  const stuffs = new Stuffs(view.renderer, { size: view.Q.stuff, aniso: view.Q.aniso, images: PICTURES }), shapes = new Shapes(MODELS), solid = new Solid(), player = new Player(view.camera, solid, canvas), actions = new Actions(() => true, { read: () => ({ has: [], done: [] }), write() {} });
  view.camera.rotation.order = 'YXZ'; const keeper = new Keeper({ plan, view, stuffs, shapes, solid }); keeper.keep = { stuffs: ['bright', 'crystal', 'gilt'], shapes: ['vial', 'vialglass', 'skull'] }; player.guide.doorways = () => keeper.near(); let left = game.left, over = false, time = 0, hop = 0, up = 0, chartedAt = 0, big = false, last = 0, lookAt = 0, savedAt = 0;
  const souls = new Souls({ plan, actions, taken, sigh: (p) => { if (!sound.saying) sound.say(`soul-idle-${1 + Math.floor(Math.random() * 4)}`, { at: pan(p), quiet: true }); }, tell: (c, done) => { screen.act(''); sound.say(c.voice, { caption: (t) => { if (t) screen.caption(t); } }).then(() => { done(); screen.caption(c.says); setTimeout(() => { if (!sound.saying) screen.caption(''); }, 7000); }); } });
  const pan = (p) => { const dx = p.x - player.pos.x, dz = p.z - player.pos.z, l = Math.hypot(dx, dz) || 1; return (dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / l; };
  const doings = new Doings({ actions, done: game.done, say: (t) => screen.note(t), sound: (n) => sound.make(n), shadows: () => view.shadows(), free: (room, id) => solid.free(room, id), hop: (v) => { if (!hop) { up = v; hop = 0.001; sound.make('boing'); } }, onVial: (place) => { taken.add(place.id); screen.vials(taken.size, true); const n = 7 - taken.size; screen.note(n ? `A vial of blood. ${n === 1 ? 'One is' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][n]} are`} still hidden.` : 'The seventh vial.', 6); keep(); if (taken.size === 6) films.prepare('triumph', how()); if (!n) setTimeout(() => ending('triumph'), 2600); } });
  const how = () => ({ quality: set.quality, coarse, volume: set.volume });

  // what you have found stands on the plinths in the round room
  const shown = new Set(); async function fill(place) { const names = Object.entries(plan.vials).filter(([, id]) => taken.has(id)).map(([s]) => s); if (names.length <= shown.size && place.filled) return; if (place.filled) { place.filled.removeFromParent(); } shown.clear(); const k = new Kit(1); names.forEach((s, i) => { shown.add(s); const p = PLINTHS[i]; k.put('vial', p.x, 1.115, p.z, { s: 1.7, ry: p.a }); k.glow(p.x, 1.3, p.z, 1.3, [1, 0.06, 0.03], 0.55); }); if (!names.length) return; const it = assemble(k, stuffs, shapes); let r; do r = it.next(); while (!r.done); await stuffs.ready([...r.value.userData.used.stuffs]); if (place.group) { place.filled = r.value; place.group.add(r.value); } }
  keeper.onRaise = (p) => { doings.raise(p); souls.raise(p).catch((e) => console.warn(e)); if (p.id === 0) fill(p); }; keeper.onDrop = (p) => { doings.drop(p); souls.drop(p); };
  keeper.onDoor = (d, open) => sound.make(open ? 'door' : 'shut');
  keeper.onEnter = (at) => { const room = !at.tunnel; screen.place(room ? at.name : ''); if (room && !seen.rooms.has(at.id) && at.vial) { screen.note('He is here, in stone. Look where He points.', 6); } sound.mood(AIR[at.theme || 'tunnel'] || {}); if (room && at.id === 0 && keeper.places.get(0)) fill(keeper.places.get(0)); if (room) keep(); };
  player.onStep = () => { const at = keeper.now; sound.step(at.tunnel ? '' : player.pos.y < -0.2 ? 'wet' : at.style === 'sandpit' ? 'sand' : FLOORS[at.theme]); };

  function keep() { if (ALONE || (TEST && !params.has('keep'))) return; if (over) return; const at = keeper.now.tunnel ? keeper.now.a : keeper.now.id; save({ seed: game.seed, left, vials: [...taken], done: doings.save(), seen: seen.save(), at }); savedAt = time; }
  const apply = (s) => { player.sensitivity = s.sensitivity; player.steer = s.steer; player.flip = s.flip; player.swap = s.swap; document.body.classList.toggle('swap', s.swap); view.bright = s.brightness; view.calm = s.calm; sound.setVolume(s.volume, s.music); }; apply(set);
  screen.on({
    enter: () => { counter.begin('entered', game.seed); sound.start(); sound.mood(AIR[keeper.now.theme || 'tunnel'] || {}); player.enabled = true; if (ALONE) return void ending(ALONE); if (!coarse) canvas.requestPointerLock?.()?.catch?.(() => {}); }, leave: () => { player.enabled = false; player.keys.clear(); sound.hush(true); keep(); if (document.pointerLockElement) document.exitPointerLock(); }, act: () => { if (big) return screen.map(false); actions.press(); }, map: (b) => { big = b; chartedAt = 0; },
    settings: (s, changed) => { set = s; keepSettings(s); apply(s); if (changed === 'quality') { keep(); const u = new URL(location.href); u.searchParams.delete('q'); location.replace(u.href); } }, again: () => { if (!ALONE) forget(); over = true; location.reload(); }, home: async () => { keep(); await Promise.race([spent('left'), new Promise((f) => setTimeout(f, 700))]); goHome('left'); },
  });
  // come straight out of the lift, nothing has been pressed on this page yet: the first key or press gives it its sound and the mouse
  const wake = () => { if (!screen.is('playing')) return; sound.start(); sound.ctx?.resume?.(); }; addEventListener('keydown', wake); addEventListener('pointerdown', wake); canvas.addEventListener('pointerdown', () => { if (screen.is('playing') && !coarse && !over && !document.pointerLockElement) canvas.requestPointerLock?.()?.catch?.(() => {}); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && screen.is('playing') && !coarse && !over) { if (big) screen.map(false); screen.pause(); } }); document.addEventListener('visibilitychange', () => { if (document.hidden && screen.is('playing')) screen.pause(); }); addEventListener('pagehide', keep); addEventListener('resize', () => { view.resize(); chartedAt = 0; });
  canvas.addEventListener('webglcontextlost', (e) => { if (over) return; e.preventDefault(); keep(); location.reload(); });

  /** Tell the count how long this has been, since the last time it was told. */
  let toldAt = left; const spent = (how) => { const s = toldAt - left; toldAt = left; return counter.below(how, s); };

  // --- the end, either way
  async function ending(name) {
    if (over) return; over = true; if (!ALONE) forget(); spent(name); if (name === 'triumph') counter.end('completed'); player.enabled = false; screen.act(''); screen.caption(''); if (big) screen.map(false); const film = films.prepare(name, how()); if (name === 'failure') { sound.make('quake'); quake = 3.4; } sound.end(3); fading = name === 'failure' ? 3.6 : 2.4; await new Promise((f) => setTimeout(f, fading * 1000 + 100)); await film; if (document.pointerLockElement) document.exitPointerLock();
    running = false; for (const p of keeper.places.values()) { souls.drop(p); doings.drop(p); p.drop?.(); } keeper.places.clear(); stuffs.dispose(); shapes.sweep(new Set()); view.dispose(); canvas.remove(); // the film has the memory to itself
    const host = screen.film(); setTimeout(() => films.skip && screen.skippable(() => films.skip?.()), 6000); await films.show(name, host, how()); sound.dispose(); screen.close(() => goHome(name));
  }
  let quake = 0, fading = 0, running = true, faded = 0;

  // --- begin
  const first = kept?.at != null && kept.at < plan.rooms.length ? kept.at : 0; keeper.begin(first); { const at = plan.rooms[first], d = at.doors[0]; if (first === 0) player.pos.set(0, 0, 3); else { const p = { x: at.x + d.nx, z: at.z }; player.pos.set(p.x, 0, p.z); const w = keeper.near()[0]; player.pos.set(w.x - w.nx * 2.4, 0, w.z - w.nz * 2.4); } }
  screen.vials(taken.size); screen.clock(clock(left), left < LATE); const before = performance.now(); const need = () => keeper.wanted(player.pos).slice(0, 1 + plan.rooms[first].doors.length); while (!need().every((id) => keeper.isReady(id))) { keeper.work(30, player.pos); screen.progress(0.1 + 0.9 * (need().filter((id) => keeper.isReady(id)).length / need().length)); if (performance.now() - before > 60000) throw new Error('It takes too long to load'); await new Promise((f) => setTimeout(f)); }
  if (first === 0) { const d = keeper.near()[0], yaw = Math.atan2(-(d.x - 0), -(d.z - 0)); player.place(-Math.sin(yaw + Math.PI) * 6.6, -Math.cos(yaw + Math.PI) * 6.6, yaw, -0.03); } else { const w = keeper.near()[0], at = plan.rooms[first]; player.place(w.x - w.nx * 2.2, w.z - w.nz * 2.2, Math.atan2(-(at.x - w.x), -(at.z - w.z)), -0.03); }
  keeper.places.get(first).seen = true; keeper.update(0, player.pos); view.fade = 0; screen.place(plan.rooms[first].name); screen.ready(!!kept, ALONE && 'Show the ending'); if (straight) setTimeout(() => { screen.go(); screen.note(kept ? 'You serve Him still. The hour goes on.' : `You serve Him now. Seven vials of blood lie hidden in eighty rooms. Find them within ${game.left === 3600 ? 'the hour' : inWords(game.left)}, and He will rise.`, 9); }, 60); const chart = new Chart(plan, seen, screen.canvas());

  const pace = { sum: 0, n: 0 }; // a picture the machine can't keep up with is drawn smaller
  function frame(now, dt = Math.min(0.1, Math.max(0, now - last) / 1000 || 0)) {
    if (!running) return; if (!TEST || !params.has('stop')) requestAnimationFrame(frame); last = now; const playing = screen.is('playing') && !over, real = dt; dt = Math.min(dt, 0.05); time += dt;
    if (playing) { left -= real; if (left <= 0) { left = 0; screen.clock('0:00', true); return void ending('failure'); } if (Math.floor(left) !== Math.floor(left + real)) { screen.clock(clock(left), left < LATE); if (left < LATE && left + real >= LATE) { films.prepare('failure', how()); screen.note('Five minutes are left.', 6); sound.make('late'); } } if (time - savedAt > 20) keep(); }
    if (hop) { hop += dt; } player.held = over; player.update(dt); if (hop) { const h = up * hop - 4.9 * hop * hop; if (h <= 0) { hop = 0; } else view.camera.position.y += h * 0.8; }
    const { lamps } = keeper.update(dt, player.pos); keeper.work(keeper.waiting ? 14 : playing ? 4 : 10, player.pos); doings.update(dt); if (!(view.calm && !playing)) for (const p of keeper.places.values()) if (p.seen) stir(p, time, view.calm); souls.update(dt, time, player.pos); sound.update();
    if (playing && now - lookAt > 90) { lookAt = now; player.near = !!actions.look({ x: view.camera.position.x, y: view.camera.position.y, z: view.camera.position.z, yaw: player.yaw, pitch: player.pitch, easy: coarse }); screen.act(actions.now ? actions.label : ''); seen.look(keeper.now, player.pos.x, player.pos.z); }
    if (now - chartedAt > (big ? 120 : 66)) { chartedAt = now; if (playing) chart.draw({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }, big, taken, time); }
    if (over && quake > 0) { quake -= dt; const k = view.calm ? 0.01 : 0.07 * Math.min(1, quake); view.camera.position.x += (Math.random() - 0.5) * k; view.camera.position.y += (Math.random() - 0.5) * k; view.camera.rotation.z += (Math.random() - 0.5) * k * 0.4; for (const p of keeper.places.values()) if (p.seen && p.him) { p.him.rotation.z = (3.4 - quake) ** 2 * 0.05; p.him.position.y -= dt * 0.12; } if (keeper.waiting !== null) view.shadows(); }
    if (over) faded += dt; view.fade = over ? Math.max(0, 1 - faded / fading) : Math.min(1, view.fade + dt * 0.9); view.render(dt, lamps);
    if (playing && real > 0) { pace.sum += real; if (++pace.n === 50) { const ms = (pace.sum / 50) * 1000, k = ms > 24 ? Math.max(0.55, view.scale * 0.88) : ms < 14 && view.scale < 1 ? Math.min(1, view.scale * 1.07) : view.scale; if (Math.abs(k - view.scale) > 0.02) { view.scale = k; view.resize(); } pace.sum = pace.n = 0; screen.fps(`${Math.round(1000 / ms)} pictures a second`); } }
  }
  if (TEST) window.below = { game, plan, keeper, player, view, solid, actions, doings, souls, sound, taken, seen, screen, stuffs, shapes, films, voices, steps, chart, ending, frame, set left(v) { left = v; }, get left() { return left; }, go: (id) => { keeper.begin(id); const w = keeper.near()[0]; player.place(w.x - w.nx * 2.4, w.z - w.nz * 2.4, Math.atan2(w.nx, w.nz) + 0, 0); } };
  last = performance.now(); requestAnimationFrame(frame);
}
start().catch((e) => { console.error(e); document.body.dataset.state = 'failed'; document.querySelector('#status').textContent = 'The catacombs failed to load. Reload the page to try again.'; });
