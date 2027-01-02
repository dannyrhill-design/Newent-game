import * as THREE from 'three';
import './style.css';
import { Physics } from '../world/physics.js';
import { bone, coarser, join, melt, rod, skin, turned } from './clay.js';
import { SPLASH } from './food.js';
import { DJ, STAR } from './dj.js';
import { Forsaken } from './forsaken.js';
import { COUNT, CROWN, DOOM, FINAL, LINES, hail, scene } from './doom.js';
import { FLAT, HALL, STARTS, THRONE } from './hall.js';
import { Ink } from './ink.js';
import { Board, LOOKS } from './board.js';
import { Mess } from './mess.js';
import { Figure } from './people.js';
import { Clip, REPLAY, Recorder, caption, direct, pace, when } from './replay.js';
import { Room } from './room.js';
import { FIGHTERS, Match, RULES, TOUCH } from './rules.js';
import { OUCH, SAYS } from './says.js';
import { HallSounds } from './sounds.js';
import { cel } from './toon.js';
import { CHANGES, LORD, TWISTS } from './twists.js';
import { WELCOME, look } from './welcome.js';

/**
 * The Food Fight, through the door in Newent Kebab House: a place, a picture and sounds of its own, with the same
 * legs and the same controls as in the town. rules.js decides everything; this shows it, and moves you.
 */
/** Flashes a second. Never three or more. */
export const STROBE = 1.1;
const FOUR = ['horse', 'lips', 'event', 'blob'], some = (n) => 1 + Math.floor(Math.random() * n), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class FoodFight {
  /** `freeze(on)` stops the game while a question is asked. `onEnd('won' | 'lost' | 'quit', seconds)`: it is over, and you are to be put outside. */
  constructor({ player, post, sound, ui, base, freeze, low = false, onEnd }) { Object.assign(this, { player, post, sound, ui, base, freeze, low, onEnd }); this.on = false; this.made = false; this.aim = { ...LORD, z: LORD.z + 1.5, vx: 0, vz: 0, tall: 3.3, wide: 1.5 }; }

  /** Made while the door is still growing, so that you walk straight in. */
  prepare() {
    if (this.made) return; this.made = true; coarser(this.low ? 1.45 : 1); this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0a0612'); this.camera = new THREE.PerspectiveCamera(68, 1, 0.1, 80); this.scene.add(this.camera); this.ink = new Ink(this.post); this.room = new Room(this.base, { low: this.low }); this.cast = Object.fromEntries(FOUR.map((id) => { const f = new Figure(id); this.scene.add(f.root); return [id, f]; })); this.mess = new Mess(this.low); this.lord = new Forsaken(); this.dj = new DJ(); this.scene.add(this.room.group, this.mess.group, this.lord.group, this.dj.group);
    // your own arm: a dark coat and a white glove, as in every old cartoon
    const arm = (this.arm = new THREE.Group()); arm.add(new THREE.Mesh(join(rod([[0.05, -0.34, 0.42], [0.02, -0.2, 0.18], [0, -0.1, 0.02]], 0.062, '#2a2f45', 8, 9), turned([[0.066, 0], [0.078, 0.03], [0.066, 0.06]], '#fff', 14).rotateX(-0.6).translate(0, -0.115, 0.045), skin(melt([bone([0, -0.07, 0], [0, -0.045, -0.06], 0.05, 0.052), bone([-0.045, -0.04, -0.05], [-0.085, 0.015, -0.06], 0.02, 0.018), bone([0.03, -0.035, -0.1], [0.045, 0.03, -0.12], 0.02, 0.017), bone([0, -0.035, -0.11], [0, 0.03, -0.14], 0.02, 0.017), bone([0.05, -0.04, -0.07], [0.08, 0.02, -0.08], 0.019, 0.016)], 0.03), 0.011, '#fff')), cel({ shine: 0.2 }))); arm.position.set(0.3, -0.24, -0.52); this.camera.add(arm); this.held = null;
    this.post.renderer.compileAsync(this.scene, this.camera).catch(() => {});
  }

  begin() {
    this.prepare(); const { player } = this; this.on = true; this.t = 0; this.club = 0; this.beat = 0; this.cheer = 0.3; this.asking = false; this.hurt = 0; this.flash = 1; this.fade = 0; this.tossed = 1; this.lie = 0;
    this.kept = { camera: player.camera, physics: player.physics, guide: player.guide.physics, ways: player.guide.doorways, step: player.onStep, seat: player.seat, grip: player.grip, pace: player.pace }; const physics = (this.physics = new Physics(FLAT)); player.camera = this.camera; player.physics = physics; player.guide.physics = physics; player.guide.doorways = () => []; player.onStep = () => this.sounds.puff('lowpass', 420, 120, 0.12, 0.07);
    this.sounds = new HallSounds(this.sound, this.base); this.sound.game(true, 0); this.sound.rest(true); this.ouch = {}; this.sounds.load([...Object.keys(SAYS), 'crowd']); this.manic = this.red = 0; this.spoken = -1; this.pressed = false; this.crown = null; this.beats = -1; this.welcoming = true; this.replay = null; this.recorder = new Recorder(); this.shot = ''; this.snow = 1; this.rush = 0; this.announced = this.played = false; this.skips = -9; document.body.classList.add('foodfight');
    this.board = new Board({ name: this.ui.settings?.name?.trim() || 'Jeff', touch: player.touch, onThrow: () => { if (!this.welcoming) this.toss(); }, onLeave: () => this.quit() });
    this.food = []; this.match = new Match(physics, { pace: player.touch ? TOUCH.pace : 1, on: (what, o) => { if (!this.welcoming) this.heard(what, o); } }); this.board.box.classList.add('welcome'); this.food = this.match.tables.map((t) => { const g = new THREE.Group(); g.position.set(t.x, t.high + 0.03, t.z); const u = t.kind === 'cake' ? 0.62 : 0; if (t.hz > t.hx) { g.position.z += u; g.position.x -= Math.sign(t.x) * 0.2; } else { g.position.x += u; g.position.z -= Math.sign(t.z) * 0.2; } this.scene.add(g); return { t, g, food: null, k: 0 }; });
    this.keys = (e) => { if (!this.on || !player.enabled || this.asking || e.repeat || e.target.closest?.('input,select,button')) return; if (this.welcoming || this.replay) { if (/^(Space|Enter)$/.test(e.code)) { e.preventDefault(); this.hurry(); } return; } if (e.code === 'Space') { e.preventDefault(); this.toss(); } if (e.code === 'KeyQ') this.quit(); }; this.press = (e) => { if (this.welcoming || this.replay) return this.hurry(); if (e.pointerType === 'touch' || e.button || (!document.pointerLockElement && !this.drag)) return; this.toss(); }; addEventListener('keydown', this.keys); player.dom.addEventListener('pointerdown', this.press); this.start(); player.held = true;
  }
  start() { const [x, z, yaw] = STARTS.you; this.player.place(x, z, yaw); this.player.held = false; this.player.keys.clear(); }
  /** Before the first round: the camera goes round the hall, and the MC welcomes the DJ, whose record starts as his name is called (welcome.js). */
  welcome(dt) {
    const { sounds: s, board: b, camera, match: m } = this, T = this.t, v = look(T, (id) => m.get(id).tall), calm = this.ui.settings?.calm; camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? Math.min(88, v.fov * 1.42) : v.fov; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); camera.position.set(...v.at); camera.lookAt(...v.to); camera.rotateZ(calm ? 0 : v.tilt); camera.updateMatrixWorld(); this.rush = calm ? 0 : v.rush; this.snow = Math.max(0, 1 - T / 0.7) * (calm ? 0.4 : 1);
    const key = v.who || v.shot; if (key !== this.shot) { this.shot = key; if (v.who) { s.whoosh({ k: 1, pan: 0 }); b.shout(LOOKS[v.who][1].toUpperCase(), '', WELCOME.each - 0.08); } if (v.shot === 'lord') { s.whoosh({ k: 1, pan: 0 }); b.shout('THE FORSAKEN', '', 1.1); this.laughed = 0; this.amused(true); } if (v.shot === 'dj') { s.whoosh({ k: 1.2, pan: 0 }); b.shout('DJ T-REX!!', '', 2.3); this.cheer = 1; } if (v.shot === 'down') s.whoosh({ k: 1.2, pan: 0 }); }
    if (!this.announced && T >= WELCOME.says) { this.announced = true; s.say('welcome', { k: 1.25 }); } if (!this.played && T >= WELCOME.music) { this.played = true; s.play(); s.horn(); this.flash = calm ? 0.1 : 0.45; }
    if (T >= WELCOME.end) this.ready();
  }
  /** One press may be a mistake; the second skips the rest. */
  hurry() { if (this.t - this.skips < 3) return this.replay ? this.end(this.replay.how) : this.ready(); this.skips = this.t; this.ui.note(this.player.touch ? 'Tap again to skip' : 'Press again to skip', 2.5); }
  ready() { if (!this.welcoming) return; this.welcoming = false; this.rush = this.snow = 0; this.board.box.classList.remove('welcome'); this.sounds.hush(); if (!this.played) { this.played = true; this.sounds.play(); } this.heard('round', 1); this.shout('THE FOOD FIGHT', 'Most hits wins the round, and three rounds win. Now and then, hit the Forsaken.', 5); }
  /** Sudden death by itself, for the owner's page: the last seconds of the fifth round, and then all that follows, with a last round of twelve seconds. Call it each moment; true once the winner has been seen. */
  finale() {
    const m = this.match; if (!this.on) { if (this.shown) return true; this.shown = 1; this.begin(); const q = this.match; this.welcoming = false; this.rush = this.snow = 0; this.board.box.classList.remove('welcome'); this.played = true; this.sounds.hush(); this.sounds.play(); this.sounds.stand(); q.round = RULES.rounds; q.left = 2; q.get('horse').wins = 2; q.get('event').wins = 1; q.you.wins = 1; return false; }
    if (m.phase === 'play' && !m.sudden && this.shown === 1 && m.left < RULES.round - 3 && (this.sounds.takes['forsaken-trex'] || this.t > 12)) { this.shown = 2; m.you.score = Math.max(...m.all.map((f) => f.score)) + 1; m.left = 0.01; }
    if (m.phase === 'play' && m.sudden && this.shown === 2 && m.left < RULES.round - 12) { this.shown = 3; if (!m.leader) m.get('horse').score = Math.max(...m.all.map((f) => f.score)) + 1; m.left = 0.01; }
    return m.phase === 'over' || (m.phase === 'end' && m.left < 1.5);
  }
  shout(...a) { this.board?.shout(...a); }
  quit() { if (this.asking || this.match.phase === 'over') return; this.asking = true; this.sounds.pause(); this.freeze(true); this.ui.ask('Leave the Food Fight?', 'It can only be ordered once, so there is no coming back.', 'Leave', 'Keep fighting', (yes) => { this.asking = false; this.freeze(false); if (yes) this.end('quit'); else this.sounds.play(); }); }

  toss() {
    if (!this.on || this.asking || !this.player.enabled) return; const d = this.camera.getWorldDirection(new THREE.Vector3()), eye = this.camera.position, you = this.match.you;
    // a thumb is not a mouse: on a touch screen near enough is good enough
    if (this.player.touch) { let best = null, least = 0.17; for (const f of [...this.match.all, ...(this.match.twisted ? [] : [this.aim])]) { if (f === you || f.down || Math.hypot(f.x - you.x, f.z - you.z) > you.range || !this.match.sees(you, f)) continue; const a = Math.abs(wrap(Math.atan2(you.x - f.x, you.z - f.z) - this.player.yaw)); if (a < least) { least = a; best = f; } } if (best) { const t = Math.hypot(best.x - eye.x, best.z - eye.z) / this.match.fast; d.set(best.x + best.vx * t * 0.8 - eye.x, best.tall * 0.6 - eye.y, best.z + best.vz * t * 0.8 - eye.z).normalize(); } }
    you.yaw = this.player.yaw; if (this.match.shoot(eye, d)) this.tossed = 0;
  }

  /** The Forsaken, on his throne, finds it funny: `big` when it is worth throwing his head back for. */
  amused(big = false) { if (!this.on || (!big && this.t < (this.laughed || 0))) return; const long = this.sounds.say(big ? 'forsaken-laugh-3' : `forsaken-laugh-${some(2)}`, this.near(big ? 0.5 : 0.35), 0.15) || (big ? 3 : 1.6); this.laughed = this.t + long + 3.5; this.lord.amuse(long + 0.15); }
  /** Something to say about being hit, and not the same thing again until the rest have been said. */
  moan(id) { const l = this.ouch[id]?.length ? this.ouch[id] : (this.ouch[id] = [...OUCH[id]].sort(() => Math.random() - 0.5)); return l.pop(); }
  near(least) { const c = this.camera, d = c.getWorldDirection(new THREE.Vector3()), at = this.sounds.from(THRONE, { x: c.position.x, z: c.position.z, yaw: Math.atan2(-d.x, -d.z) }); return { k: Math.max(least, at.k), pan: at.pan }; }

  /** Something has happened. */
  heard(what, o) {
    if (!this.board) return; const { sounds: s, board: b } = this, you = { x: this.player.pos.x, z: this.player.pos.z, yaw: this.player.yaw }, from = (p) => s.from(p, you), m = this.match, name = (f) => (f.id === 'you' ? 'You' : f.name);
    if (what === 'round') { this.start(); this.mess.clear(); this.camera.up.set(0, 1, 0); this.said = false; this.laughed = 0; b.twist(); b.box.classList.remove('doom'); this.rush = 0; if (o >= RULES.rounds) s.stand(); if (!m?.sudden) { s.say(`round-${o}`, {}, 1.2); s.horn(); b.shout(`ROUND ${o}`, o > 1 ? 'Hit the Forsaken, and the rules change' : 'Run to a table for food, then let fly', 3.6); } }
    if (what === 'fight') { s.say('fight'); b.shout('FOOD FIGHT!', '', 1.4); this.flash = 0.7; this.cheer = 1; }
    if (what === 'take') { if (o.who === m.you) s.take(); }
    if (what === 'empty') s.empty(); if (what === 'throw') { s.whoosh(o.by === m.you ? { k: 1.1, pan: 0 } : from(o.by)); const f = this.cast[o.by.id]; if (f) f.toss = 0; }
    if (what === 'boing') s.boing(from(o)); if (what === 'golden') { s.say('golden'); s.horn(); b.shout('NEXT HIT WINS!', 'Nobody is in front', 3); }
    if (what === 'lord') { this.mess.splash(o, true); this.mess.burst(LORD.x + 0.9, 3.6, LORD.z + 1.6); s.splat(this.near(0.6), true); this.cheer = 1; this.laughed = 0; if (m.twisted) this.amused(true); }
    if (what === 'twist') { const t = TWISTS[o]; s.turn(); s.say('twist', {}, 0.35); setTimeout(() => this.amused(true), 1900); b.shout(t.name, t.what, 4.2); b.twist(t.name.replace('!', '')); this.since = this.t; this.flash = 0.4; } if (what === 'settled') b.twist();
    if (what === 'gone' && o.who === m.you) { s.poof(); b.shout('', `Too slow. The ${o.food} has gone`, 1.5); }
    if (what === 'splat') { this.mess.splash(o); s.splat(from(o)); }
    if (what === 'blocked') { this.mess.splash(o.p, true); this.mess.splash({ ...o.p, food: 'jelly' }, true); this.mess.burst(o.p.x, o.p.y + 0.2, o.p.z); s.clash(from(o.p)); this.cheer = 0.9; this.amused(); }
    if (what === 'hit') { const { who, by, p, worth } = o, at = from(who); if (who !== m.you) this.mess.splash(p, true); s.splat(who === m.you ? { k: 1.4, pan: 0 } : at, true); this.cheer = Math.min(1, this.cheer + 0.5);
      if (who === m.you) { this.hurt = 1; b.splat(SPLASH[p.food]); b.shout('', `${name(by)} got you with a ${p.food}!`, 1.8); s.fall({ k: 1, pan: 0 }); } else { this.mess.burst(who.x, who.tall * 0.75, who.z); s.fall(at); /* they say nothing aloud: it is in the bubble */ this.cast[who.id].talk = 1.4; b.says(who.id, this.moan(who.id), 2.1); } if (by === m.you) { b.hit(); s.point(); if (p.to) b.shout('', 'And off the back of it, another point!', 1.6); else if (worth > 1) b.shout('', 'Three points!', 1.6); } this.amused(); }
    if (what === 'time' && m.phase === 'end' && m.sudden) { for (const q of Object.values(b.bubbles)) q.t = 0; b.twist(); s.roar(); s.ready(); this.cheer = 1; this.flash = 0.6; this.player.held = true; this.hurt = 0; this.said = true; this.angle = 0; this.crown = o; b.shout('TIME!', '', CROWN - 0.4); this.recorder?.close(); return; }
    if (what === 'crown') what = 'time'; // and now who it was
    if (what === 'time') { for (const q of Object.values(b.bubbles)) q.t = 0; const w = o; b.twist(); s.horn(); if (m.phase === 'end' && !m.sudden) s.ready(); this.cheer = 1; if (!m.doom) setTimeout(() => this.amused(true), m.phase === 'end' ? 3400 : 1500); this.player.held = true; this.hurt = 0; const done = m.phase === 'end'; if (done) s.say(w.id === 'you' ? 'you-win' : `${w.id}-win`, {}, 0.8); else s.say(w ? 'time' : 'draw'); b.shout(done ? (w.id === 'you' ? 'YOU WIN THE FOOD FIGHT!' : `${w.name.toUpperCase()} WINS!`) : w ? (w.id === 'you' ? 'YOUR ROUND!' : `${w.name.toUpperCase()} TAKES IT!`) : 'A DRAW!', done ? (m.sudden ? 'Sudden death: the last round takes everything' : 'Three rounds') : w ? `${w.score} points` : 'Nobody gets that one', done ? 8 : 4); this.angle = Math.random() * 6; if (done && w.id !== 'you') { this.cast[w.id].talk = 2.6; b.says(w.id, `${w.id}-win`, 3.4); } this.said = done; }
    if (what === 'over') this.recall(o.id === 'you' ? 'won' : 'lost');
    if (!this.recorder) return; if (what === 'round') { this.recorder.reset(); this.recorder.round = o; } if (what === 'hit') this.recorder.event('hit', o); if (what === 'blocked') this.recorder.event('blocked', { p: o.p, who: m.get('blob') }); if (what === 'lord') this.recorder.event('lord', { p: o }); if (what === 'time') this.recorder.close();
  }

  /** It is won: the best shots again, if there are any, and then out. */
  recall(how) {
    const clips = this.recorder.best().map((k) => new Clip(k)); if (!clips.length) return this.end(how); const views = direct(clips, { clear: (a, b) => this.physics.lineOfSight(a, b), solid: (x, y, z) => this.match.solid(x, y, z) }); this.self ??= new Figure('you'); this.scene.add(this.self.root); this.stars = { ...this.cast, you: this.self }; for (const f of Object.values(this.stars)) { f.toss = 1; f.talk = 0; }
    const names = Object.fromEntries(this.match.all.map((f) => [f.id, f.id === 'you' ? 'You' : f.name])); this.replay = { how, clips, views, names, i: -1, t: 0 }; this.skips = -9; this.lie = this.hurt = this.fade = 0; this.player.held = true; this.arm.visible = false; this.board.replay(true); this.mess.clear(); this.sounds.cue();
  }
  /** Shows what was written down, one clip after another. */
  again(dt) {
    const R = this.replay, { camera, mess, sounds: s, board: b } = this; if (R.i < 0 || (R.t += dt) >= REPLAY.long) { if (++R.i >= R.clips.length) return this.end(R.how); R.t = 0; R.met = false; const c = R.clips[R.i]; mess.clear(); s.whoosh({ k: 1, pan: 0 }); this.flash = 0.35; b.shout('', caption(c, R.names), REPLAY.long - 0.2); }
    const c = R.clips[R.i], t = when(R.t), slow = dt * pace(R.t), look = R.views[R.i].look(t), tall = camera.aspect < 1; c.read(t);
    for (const p of c.thrown) { const f = this.stars[p.by]; if (f) f.toss = 0; }
    if (!R.met && t >= 0) { R.met = true; if (!R.i) s.drop(); const at = { x: c.x, y: c.y, z: c.z, food: c.food, vx: 0, vz: 0 }; mess.splash(at, true); mess.splash(at, true); mess.burst(c.x, Math.min(3.4, (c.get(c.who)?.tall ?? 3.2) * 0.8), c.z); if (c.what === 'blocked') s.clash({ k: 1, pan: 0 }); else s.splat({ k: 1.3, pan: 0 }, true); this.cheer = 1; if (R.i === R.clips.length - 1) this.amused(true); }
    for (const f of c.all) { const g = this.stars[f.id]; g.update(slow, this.t, f, this.beat, '', this.match.pace); this.holds(g, f); }
    mess.update(slow, c.air); camera.aspect = innerWidth / innerHeight; camera.fov = tall ? Math.min(92, look.fov * 1.45) : look.fov; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); camera.position.set(look.at.x, look.at.y, look.at.z); camera.lookAt(look.to.x, look.to.y, look.to.z); camera.updateMatrixWorld();
  }
  /** What is in somebody's hand. */
  holds(g, f) { for (const [i, h] of g.hold.entries()) { const want = i === 1 ? f.hands[0] : null; if (h.userData.food !== want) { h.clear(); h.userData.food = want; if (want) { const q = this.mess.item(want); q.scale.setScalar(f.id === 'blob' ? 1.7 : 1.1); h.add(q); } } } }

  update(real) {
    const { player, match: m, sounds: s, board: b, camera } = this; if (!this.on) return; const live = player.enabled && !this.asking; if (this.played && live === s.track.paused) { if (live) s.play(); else s.pause(); } if (!live) { s.update(0, this.sound.musicVolume, { loud: 0 }); return; } const dt = Math.min(real, 0.05); this.t += dt; const T = this.t, you = m.you, watching = m.phase === 'break' || m.phase === 'end';
    if (this.replay) return this.recap(dt);
    if (this.welcoming) { player.held = true; for (const f of m.all) f.vx = f.vz = 0; this.welcome(dt); }
    else if (!watching) { const down = you.down > 0; player.held = false; player.pace = (this.kept.pace ?? 1) * (player.touch ? TOUCH.legs : 1) * (m.twist === 'sugar' ? CHANGES.sugar : 1); player.grip = m.twist === 'slippery' ? CHANGES.grip : undefined; if (down || m.phase === 'intro') { player.keys.clear(); const { x, z } = player.pos; player.update(dt); player.pos.x = x; player.pos.z = z; player.sync(0); } else player.update(dt); you.x = player.pos.x; you.z = player.pos.z; you.yaw = player.yaw; you.vx = player.vel.x / m.pace; you.vz = player.vel.z / m.pace; /* as the slower four reckon it */ const x = you.x, z = you.z; m.update(dt); if (m.phase === 'play') this.recorder.note(dt, m); if (m.phase === 'over' || !this.on) return; if (you.x !== x || you.z !== z) { player.pos.x = you.x; player.pos.z = you.z; } }
    else { m.update(dt); if (!this.on || this.replay) return; }
    if (!this.welcoming) { camera.aspect = innerWidth / innerHeight; camera.fov = watching ? 52 : camera.aspect < 1 ? 84 : 68; camera.updateProjectionMatrix(); }
    // hit: over backwards, and the ceiling for two seconds
    this.lie += ((you.down > 0 && !watching ? 1 : 0) - this.lie) * Math.min(1, dt * (you.down > 0 ? 9 : 6)); if (this.lie > 0.004 && !watching) { camera.position.y -= 1.28 * this.lie; camera.rotation.x += (1.15 - camera.rotation.x) * 0.9 * this.lie; camera.rotation.z += 0.3 * this.lie; } this.hurt = Math.max(0, this.hurt - dt * 0.9);
    // between rounds: whoever is in front, being unbearable about it
    const since = m.doom ? DOOM.end - m.left : RULES.pause - m.left, late = m.phase === 'break' && since > (m.doom ? DOOM.taunt : 4.2); if (this.crown && m.left <= RULES.end) { const w = this.crown; this.crown = null; this.said = false; this.heard('crown', w); } if (this.crown) this.film(hail(m.left - RULES.end)); const doomed = m.doom && since >= DOOM.enough; if (doomed) this.interrupt(since);
    const star = watching && !doomed && !this.crown ? m.champion || m.ahead : null; if (star) { this.angle += dt * 0.35; const f = this.cast[star.id]; if (star.id === 'you') { const a = this.angle; camera.position.set(Math.sin(a) * 6, 4.2, Math.cos(a) * 11); camera.lookAt(-Math.sin(a) * 6, 5.4, -Math.cos(a) * 12); } else { star.x = 0; star.z = -13.2; star.yaw = Math.PI; const h = star.tall, d = 1.9 + h * 1.02, a = Math.sin(this.angle) * 0.5; camera.position.set(Math.sin(a) * d, h * 0.62, star.z + Math.cos(a) * d); camera.lookAt(0, h * 0.98, star.z); if (!this.said && late) { this.said = true; const id = `${star.id}-taunt`, long = s.say(id) || 2; f.talk = long; b.says(star.id, id, long + 1.2); b.shout('', `${star.name} is in front, with ${star.wins} round${star.wins === 1 ? '' : 's'} won`, 6); } }
      if (star.id === 'you' && !this.said && late) { this.said = true; s.say('you-lead'); b.shout('', `You are in front, with ${star.wins} round${star.wins === 1 ? '' : 's'} won`, 6); } if (m.phase === 'break' && !m.doom && Math.ceil(m.left) <= 3 && Math.ceil(m.left) !== this.tick) { this.tick = Math.ceil(m.left); s.tick(false); } }
    if (m.phase === 'play' && m.left <= 10 && m.left > 0 && Math.ceil(m.left) !== this.tick) { this.tick = Math.ceil(m.left); s.tick(m.left <= 1); }
    if (m.sudden && m.phase === 'intro') { const c = s.clock; if (c !== null && c < FINAL.drop && Math.abs(FINAL.drop - c - m.left) > 0.06) m.left = Math.max(0.001, FINAL.drop - c); /* the round begins on the drop, whatever the pictures are doing */ const n = Math.ceil(m.left); if (n !== this.tick && n > 0 && n <= COUNT) { this.tick = n; b.count(n); s.tick(n === 1); } }
    const wild = (m.doom && this.pressed) || (m.sudden && m.phase !== 'end' && !this.crown), heat = m.doom && since >= DOOM.enough && !this.pressed; this.manic += ((wild ? 1 : 0) - this.manic) * Math.min(1, dt * (wild ? 6 : 2)); this.red += ((heat ? 1 : 0) - this.red) * Math.min(1, dt * 9); const mad = this.mad();
    const dark = m.doom || m.sudden ? 1 : this.welcoming ? (T > WELCOME.music ? 1 : 0.25) : m.phase === 'play' || m.phase === 'end' || (m.phase === 'intro' && (m.left < 3.2 || m.round === 1)) ? 1 : watching ? 0.72 : 0; this.club += (dark - this.club) * Math.min(1, dt * 2.2); this.cheer = Math.max(watching ? 0.75 : 0.22, this.cheer - dt * 0.45); this.flash = Math.max(0, this.flash - dt * 1.6);
    s.update(dt, this.sound.musicVolume, { loud: watching && !m.doom ? 0.65 : 1, open: dark > 0.5 }); this.beat = s.beat; const calm = this.ui.settings?.calm; this.room.follow = this.welcoming && this.shot === 'dj' ? STAR : null; this.room.update(dt, calm ? T * 0.35 : T, this.club, calm ? 0.4 : this.beat, mad); this.dj.push(doomed ? since - DOOM.press : null, doomed ? (this.pressed ? 1 : since * 2 % 1 < 0.55 ? 1 : 0) : m.sudden ? 0.4 + 0.6 * this.beat : 0); this.dj.update(dt, T, calm ? 0.4 : this.beat, (this.welcoming && T > WELCOME.music - 0.3) || (doomed && since > DOOM.back + 0.1)); if (this.lord.update(dt, T, this.beat, this.cheer)) s.clap(this.near(0.12));
    for (const f of m.all) { const g = this.cast[f.id]; if (!g) continue; g.update(dt, T, f, this.beat, this.crown || doomed ? '' : watching ? (f === star ? 'taunt' : 'sad') : this.welcoming && this.shot === f.id ? 'taunt' : '', m.phase === 'play' ? m.pace : 1); if (star && f !== star) g.root.visible = star.id === 'you' && !f.down; this.holds(g, f); }
    for (const q of this.food) { if (q.food !== q.t.food) { q.food = q.t.food; q.g.clear(); q.k = 0; if (q.food) q.g.add(this.mess.item(q.food)); } q.k = Math.min(1, q.k + dt * 4); q.g.scale.setScalar(1.55 * q.k * (1 + 0.3 * Math.sin(q.k * Math.PI)) + 0.001); q.g.children[0] && (q.g.children[0].position.y = 0.05 + 0.04 * Math.abs(Math.sin(T * 4 + q.t.id)), q.g.children[0].rotation.y = T * 1.2 + q.t.id); }
    this.mess.update(dt, m.flying);
    // your hand
    this.tossed = Math.min(1, this.tossed + dt * 3.2); this.arm.visible = !watching && !this.welcoming && this.lie < 0.3; const food = you.hands[0]; if (this.held !== food) { this.held = food; if (this.inHand) this.arm.remove(this.inHand); this.inHand = food ? this.mess.item(food) : null; if (this.inHand) { this.inHand.scale.setScalar(0.72); this.inHand.position.set(0, 0.012, -0.07); this.arm.add(this.inHand); } } const w = Math.sin(this.tossed * Math.PI), step = Math.sin((player.walked / 1.45) * Math.PI) * Math.min(1, (player.speed || 0) / 5); this.arm.position.set(0.3 - 0.16 * w, -0.25 + 0.2 * w + 0.012 * step - (food || this.tossed < 1 ? 0 : 0.09), -0.52 - 0.28 * w); this.arm.rotation.set(-0.9 * w, 0.1, 0.05 * step); if (this.inHand) this.inHand.visible = this.tossed > 0.6;
    camera.updateMatrixWorld(); const V = new THREE.Vector3(); b.scores(m.all, m.leader); b.time(m.phase === 'play' ? m.left : m.phase === 'break' ? m.left : RULES.round); b.hand(watching ? [] : you.hands); b.hot(m.twist === 'hot' && you.warm > CHANGES.hot - 2.2); b.box.classList.toggle('watch', watching); b.box.classList.toggle('done', m.phase === 'end'); { const d = camera.getWorldDirection(V); let on = false; if (m.phase === 'play' && you.hands.length) for (const f of [...m.all, ...(m.twisted ? [] : [this.aim])]) { if (f === you || f.down) continue; const h = m.cross(camera.position, d, f, 0.1); if (h !== null && h < you.range && m.sees(you, f)) on = true; } b.mark(on); }
    b.update(dt, doomed || this.crown ? () => null : (id) => { const f = m.get(id); if (!this.cast[id]) return null; V.set(f.x, f.down > 0 ? 1.5 : f.tall + 0.5, f.z).project(camera); if (V.z > 1 || Math.abs(V.x) > 1.1 || Math.abs(V.y) > 1.2) return null; const d = Math.hypot(f.x - camera.position.x, f.z - camera.position.z); return { x: (V.x * 0.5 + 0.5) * innerWidth, y: Math.max(watching ? 205 : 150, (0.5 - V.y * 0.5) * innerHeight), k: Math.max(0.6, Math.min(1.15, 6 / d)) }; }, m.phase === 'play' && !you.down);
  }
  /** The camera is somewhere else than in your head. */
  film(v) { const { camera } = this, calm = this.ui.settings?.calm; camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? Math.min(88, v.fov * 1.42) : v.fov; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); camera.position.set(...v.at); camera.lookAt(...v.to); if (!calm) camera.rotateZ(v.tilt || 0); camera.updateMatrixWorld(); this.rush = calm ? 0 : v.rush || 0; }
  /** The Forsaken has had enough, `t` seconds after the fifth round: doom.js. */
  interrupt(t) {
    const { sounds: s, board: b } = this, calm = this.ui.settings?.calm;
    if (this.spoken < 0) { this.spoken = 0; this.shot = ''; s.cut(); for (const q of Object.values(b.bubbles)) q.t = 0; for (const g of Object.values(this.cast)) g.root.visible = true; b.box.classList.add('doom'); this.cheer = 0; }
    while (this.spoken < LINES.length && t >= LINES[this.spoken].at) { const l = LINES[this.spoken++], long = s.say(l.id, { k: 1.15 }) || 2, next = LINES[this.spoken]?.at ?? DOOM.desk; this.lord.speak(long - 0.8, !!l.small); b.shout(l.big || '', l.small || '', next - l.at - 0.05); }
    const v = scene(t, this.dj.place.toArray()); this.film(v); if (v.shot !== this.shot) { this.shot = v.shot; if (!v.shot.startsWith('lord')) s.whoosh({ k: 1, pan: 0 }); }
    if (t >= DOOM.press && !this.pressed) { this.pressed = true; s.press(); this.lord.calm(); this.cheer = 1; this.flash = calm ? 0.05 : 0.16; }
  }
  /** The lights of the last round, in step with its record. Everything flashes at once only on every other beat, and with Steady lights on not at all. */
  mad() {
    const calm = this.ui.settings?.calm, c = this.sounds.clock, count = Math.max(0, ((c ?? this.t) - FINAL.drop) / FINAL.beat + 40); if (this.manic > 0.3 && !calm && this.match.phase === 'play' && this.match.twist !== 'strobe') { const n = Math.floor(count / 2); if (n !== this.beats) { this.beats = n; this.flash = Math.max(this.flash, 0.3); } }
    return { manic: this.manic * (calm ? 0.35 : 1), count: calm ? Math.floor(count / 8) + 0.9 : count, red: this.red };
  }
  /** The hall goes on as ever round what is being shown again. */
  recap(dt) {
    const calm = this.ui.settings?.calm, { sounds: s, board: b } = this; this.again(dt); if (!this.on) return; this.club += (1 - this.club) * Math.min(1, dt * 2.2); this.cheer = Math.max(0.3, this.cheer - dt * 0.45); this.flash = Math.max(0, this.flash - dt * 1.6); this.rush = calm || pace(this.replay.t) === 1 ? 0 : 0.35;
    this.manic = Math.max(0, this.manic - dt); this.dj.push(null); s.update(dt, this.sound.musicVolume, { loud: 1, open: true }); this.beat = s.beat; this.room.update(dt, calm ? this.t * 0.35 : this.t, this.club, calm ? 0.4 : this.beat); this.dj.update(dt, this.t, calm ? 0.4 : this.beat, false); if (this.lord.update(dt, this.t, this.beat, this.cheer)) s.clap(this.near(0.12)); b.update(dt, () => null, false);
  }
  /** The Forsaken's strobe. It is slow, about once a second, because quick flashes make some people ill; with Steady lights on it is only dim. */
  strobe() { if (this.match?.twist !== 'strobe') return 1; const t = this.t - this.since; return this.ui.settings?.calm ? 0.55 : 0.06 + 1.1 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2 * STROBE)) ** 3; }
  draw() { const o = this.ink.out.uniforms; o.uDim.value = this.strobe(); o.uHurt.value = this.ui.settings?.calm ? 0 : this.hurt; o.uFlash.value = this.flash * (this.ui.settings?.calm ? 0.1 : 0.8); o.uFade.value = this.fade; o.uRush.value = this.rush; o.uSnow.value = this.snow; this.ink.render(this.scene, this.camera, this.t, this.club); }

  end(how) {
    if (!this.on) return; this.on = false; const { player, kept } = this; removeEventListener('keydown', this.keys); player.dom.removeEventListener('pointerdown', this.press); player.camera = kept.camera; player.physics = kept.physics; player.guide.physics = kept.guide; player.guide.doorways = kept.ways; player.onStep = kept.step; player.pace = kept.pace; player.grip = kept.grip; player.held = false; player.keys.clear(); player.vel.set(0, 0, 0); this.sounds.stop(); this.sound.rest(false); this.sound.game(false); this.board.dispose(); this.board = null; document.body.classList.remove('foodfight'); this.room.dispose(); this.mess.dispose(); this.ink.dispose(); this.scene.traverse((o) => { o.geometry?.dispose?.(); }); this.replay = this.recorder = this.self = this.stars = this.scene = this.room = this.cast = this.mess = this.ink = this.match = this.physics = null; this.made = false; this.held = undefined; this.inHand = null; this.onEnd?.(how, this.t);
  }
}
