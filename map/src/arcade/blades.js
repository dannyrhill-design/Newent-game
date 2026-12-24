/**
 * BLADES OF MAY HILL. The Barrow King is awake. Three go up the hill: a smith, a reeve and a hob.
 * x runs along the level, z towards you across the ground, y up; all in dots.
 */
import { says } from './buttons.js';
import { W, H, picture, sprite, flat, text } from './machine.js';
import { Cabinet, Bits, clamp, lerp, rnd, pickOne, disc, jag, strip, sky } from './cabinet.js';
import * as songs from './songs.js';
import FRAMES from './art/blades.js';
import sheetUrl from './art/blades.webp';
import titleUrl from './art/title-blades.webp';
import a1 from './art/hill1a.webp'; import c1 from './art/hill1c.webp'; import a2 from './art/hill2a.webp'; import b2 from './art/hill2b.webp'; import c2 from './art/hill2c.webp'; import a3 from './art/hill3a.webp';

const BACK = 186, DEEP = 92; // the far edge of the ground on the screen, and how wide the ground is
const HEROES = {
  smith: { name: 'EDDA', job: 'THE SMITH', hp: 12, sp: 80, reach: 56, dmg: 1.2, magic: 'fire', h: 80, bars: [5, 3, 3] }, reeve: { name: 'OSRIC', job: 'THE REEVE', hp: 11, sp: 88, reach: 68, dmg: 1, magic: 'storm', h: 92, bars: [4, 4, 4] }, hob: { name: 'TIB', job: 'THE HOB', hp: 10, sp: 108, reach: 50, dmg: 0.9, magic: 'leaf', h: 60, bars: [3, 5, 5] },
};
const ORDER = ['smith', 'reeve', 'hob'];
const FOES = {
  raider: { hp: 5, sp: 48, reach: 50, dmg: 1, h: 82, w: 13, pts: 200 }, reaver: { hp: 6, sp: 62, reach: 48, dmg: 1, h: 80, w: 13, pts: 300 }, bones: { hp: 6, sp: 44, reach: 50, dmg: 1, h: 80, w: 12, pts: 300 }, knight: { hp: 13, sp: 42, reach: 62, dmg: 2, h: 96, w: 16, pts: 1000, guard: 0.3 },
  ogre: { hp: 36, sp: 46, reach: 74, dmg: 2, h: 112, w: 24, pts: 5000, big: true, name: 'GRUB THE OGRE' }, king: { hp: 62, sp: 56, reach: 84, dmg: 2, h: 122, w: 24, pts: 15000, big: true, guard: 0.2, name: 'THE BARROW KING' },
};
const LETTER = { r: 'raider', e: 'reaver', s: 'bones', n: 'knight', o: 'ogre', K: 'king' };
/** who: 'r>0 e<1' is a raider from the right at once, a reaver from the left after a second; ^ is up out of the ground. */
const LEVELS = [
  { name: 'THE VILLAGE', card: ['THE BARROW KING IS AWAKE UNDER MAY HILL.', 'HIS RAIDERS HAVE COME DOWN', 'FOR THE HARVEST AND THE GOLD.'], song: songs.village, sky: [[70, 40, 110], [190, 80, 110], [250, 150, 90], [255, 214, 140]], sun: [270, 96, 26], layers: [[c1, 207, 0.2, 196], [a1, 258, 1, BACK]], flee: true,
    waves: [{ at: 60, who: 'r>0 r>.8' }, { at: 420, who: 'r>0 e<1 r>1.6', bird: 'flask' }, { at: 820, who: 'e>0 e>.6 r<1.4', brock: true }, { at: 1240, who: 'r>0 r<.4 e>1.6 e<2', bird: 'pie' }, { at: 1660, who: 'o>0 r<1 e>4 r<8', boss: true, bird: 'flask' }], end: 1980 },
  { name: 'MAY HILL', card: ['UP THROUGH THE PINES', 'TO THE STONES THAT WALK', 'WHEN NOBODY LOOKS.'], song: songs.mayHill, sky: [[40, 60, 120], [120, 110, 150], [236, 150, 110], [255, 206, 130]], sun: [120, 88, 20], layers: [[c2, 190, 0.15, 196], [b2, 223, 0.45, 196], [a2, 258, 1, BACK]],
    waves: [{ at: 60, who: 'r>0 e>.6 r<1' }, { at: 420, who: 's^0 s^.5 s^1', bird: 'flask' }, { at: 820, who: 'e>0 e<.4 e>1.6 r>2', brock: true }, { at: 1240, who: 'n>0 r<1 r>2', bird: 'pie' }, { at: 1660, who: 's^0 s^.3 e>1 e<1.4 r>3', bird: 'flask' }, { at: 2060, who: 'n>0 n<.8 r>6', boss: true, bird: 'flask' }], end: 2380 },
  { name: 'THE BARROW', card: ['UNDER THE HILL THE FIRES ARE LIT', 'AND THE KING COUNTS HIS GOLD.', 'IT IS NOT HIS GOLD.'], song: songs.barrow, sky: [[8, 10, 20], [20, 26, 40]], layers: [[a3, 258, 1, BACK]], torches: true,
    waves: [{ at: 60, who: 's^0 s^.4 r>1' }, { at: 420, who: 'n>0 s^.8 s^1.4', bird: 'flask' }, { at: 820, who: 'e>0 e<.3 e>1.6 e<2 r>3', brock: true }, { at: 1240, who: 'n>0 n>1.4 s^2.5', bird: 'pie' }, { at: 1660, who: 's^0 s^.2 s^.4 s^1.6 n<3', bird: 'flask' }, { at: 2080, who: 'K>0 s^5 s^5.6', boss: true, bird: 'flask' }], end: 2400 },
];
const PICS = new Map(LEVELS.flatMap((l) => l.layers.map(([u]) => [u, picture(u)]))), sheet = picture(sheetUrl);
/** Blows: how long, when they land, how much further they reach, the harm, and whether they knock over. */
const BLOWS = { slash: { dur: 0.29, on: 0.1, off: 0.18, r: 0, dmg: 1 }, slash2: { dur: 0.31, on: 0.1, off: 0.19, r: 2, dmg: 1.2 }, heavy: { dur: 0.5, on: 0.22, off: 0.32, r: 8, dmg: 2.4, fell: true }, ram: { dur: 0.42, on: 0.04, off: 0.36, r: -10, dmg: 2.2, fell: true }, jslash: { dur: 2, on: 0.02, off: 2, r: -6, dmg: 2.4, fell: true }, bite: { dur: 0.4, on: 0.1, off: 0.28, r: 14, dmg: 2.4, fell: true } };

export class Blades extends Cabinet {
  constructor(synth) { super(synth, { id: 'blades', title: picture(titleUrl), colour: '#ffc87a', first: 40000, help: says(['ARROWS MOVE   Z STRIKE   X JUMP', 'C MAGIC   TWICE TO RUN   ESC LEAVE'], ['PUSH TWICE TO RUN']), touch: { buttons: [['Strike', 'KeyZ'], ['Jump', 'KeyX'], ['Magic', 'KeyC']] }, tunes: { title: songs.bladesTitle, over: songs.over, name: songs.letters } }); this.bits = new Bits(); this.pick = 0; }
  begin(demo) { this.lives = 3; this.spent = 0; if (demo) { this.who = pickOne(ORDER); this.enter(Math.floor(rnd(3))); this.phase = 'walk'; this.p.pots = 5; this.wave = 1 + Math.floor(rnd(2)); this.cam = this.level.waves[this.wave].at - 40; this.p.x = this.cam + 130; } else { this.phase = 'choose'; this.pt = 0; this.clock = 0; this.foes = []; } }
  resume() { this.spent++; this.lives = 3; this.stand(); this.s.play(this.tune()); }
  get hero() { return HEROES[this.who]; }
  enter(n) {
    const old = this.p; this.no = n; this.level = LEVELS[n]; Object.assign(this, { cam: 0, wave: 0, queue: [], locked: false, foes: [], things: [], birds: [], folk: [], shots: [], brock: null, bits: new Bits(), freeze: 0, shake: 0, clock: 0, phase: 'card', pt: 0, flash: 0, goT: 9 });
    this.p = { x: 50, z: 50, y: 0, vx: 0, vz: 0, vy: 0, face: 1, st: 'free', t: 0, hp: this.hero.hp, inv: 1, pots: old?.pots || 0, step: 0, tap: 0, did: new Set() }; if (this.level.flee) for (let i = 0; i < 5; i++) this.folk.push({ x: 330 + i * 90 + rnd(40), z: 12 + ((i * 37) % 70), t: rnd(2) });
  }
  stand() { const p = this.p; Object.assign(p, { st: 'free', t: 0, hp: this.hero.hp, inv: 3, y: 0, vx: 0, vy: 0, pots: Math.max(p.pots, 2) }); this.flash = 0.25; for (const f of this.foes) this.harm(f, FOES[f.k].big ? 2 : 3, Math.sign(f.x - p.x) || 1, true); this.s.sfx('thunder'); }
  tune() { return this.locked && this.level.waves[this.wave]?.boss ? songs.duel : this.level.song; }
  // ------------------------------------------------------------------ each step
  step(dt, pad, s) {
    this.pt += dt; this.flash -= dt; this.shake = Math.max(0, this.shake - dt); const any = pad.hit.a || pad.hit.b || pad.hit.c || pad.hit.start;
    if (this.phase === 'choose') { this.clock += dt; s.play(songs.bladesTitle); if (pad.hit.left || pad.hit.right) { this.pick = (this.pick + (pad.hit.left ? 2 : 1)) % 3; s.sfx('pick'); } if (any && this.pt > 0.3) { this.who = ORDER[this.pick]; s.sfx('clang'); s.stop(); this.p = null; this.enter(0); } return; }
    if (this.phase === 'card') { if (this.pt > 4.2 || (any && this.pt > 0.6)) { this.phase = 'walk'; this.pt = 0; this.clock = 0; } return; }
    if (this.phase === 'magic') { this.magic(dt, s); return; } if (this.phase === 'camp') { this.camp(dt, pad, s); return; }
    s.play(this.tune()); if (this.freeze > 0) { this.freeze -= dt; for (const k in pad.hit) this.saved = { ...this.saved, [k]: true }; return; } if (this.saved) { pad = { down: pad.down, hit: { ...this.saved, ...pad.hit } }; this.saved = null; }
    this.clock += dt; this.bits.update(dt); this.move(dt, pad, s); if (this.phase === 'magic') return; this.scene(dt, s); for (const f of this.foes) this.think(f, dt, s); this.foes = this.foes.filter((f) => !f.gone); this.around(dt, s);
    if (this.phase === 'clear' && this.pt > 3.4) { if (this.no === LEVELS.length - 1) { s.play(songs.bladesEnd); this.won(); } else { this.phase = 'camp'; this.pt = 0; this.birds = []; this.p.x = this.cam + 100; this.p.inv = 0; this.foes = []; this.things = []; this.brock = null; this.p.ride = null; } }
  }
  move(dt, pad, s) {
    const p = this.p, me = this.hero, d = pad.down, h = pad.hit, dx = (d.right ? 1 : 0) - (d.left ? 1 : 0), dz = (d.down ? 1 : 0) - (d.up ? 1 : 0); p.t += dt; p.inv -= dt; p.tap -= dt; const left = this.cam + 20, right = this.cam + W - 20;
    const go = (st) => { p.st = st; p.t = 0; }, blow = (n) => { go(n); p.did = new Set(); p.next = false; p.landed = false; if (dx) p.face = dx; s.sfx(n === 'bite' ? 'growl' : 'swish'); };
    if (p.st === 'dead' || p.st === 'fall' || p.st === 'hurt') {
      p.vy -= 760 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y === 0) p.vx *= 0.88; p.x = clamp(p.x + p.vx * dt, left, right);
      if (p.st === 'dead') { if (p.t > 1.5) { if (--this.lives > 0) this.stand(); else this.lost(); } } else if (p.t > (p.st === 'fall' ? 1 : 0.3) && p.y === 0) go('free'); return;
    }
    const air = p.y > 0 || p.vy > 0;
    if (h.c && !air && p.pots > 0 && (p.st === 'free' || p.st === 'run')) { this.phase = 'magic'; this.pt = 0; this.power = p.pots >= 5 ? 3 : p.pots >= 3 ? 2 : 1; p.pots = 0; p.vx = 0; s.sfx(me.magic === 'fire' ? 'fire' : me.magic === 'storm' ? 'thunder' : 'leaf'); return; }
    const brock = this.brock; if (!p.ride && brock && !brock.off && !air && (h.a || h.b) && Math.abs(brock.x - p.x) < 34 && Math.abs(brock.z - p.z) < 16 && !this.foes.some((f) => !f.dying && Math.abs(f.x - p.x) < 50 && Math.abs(f.z - p.z) < 14)) { p.ride = brock; p.x = brock.x; p.z = brock.z; s.sfx('go'); this.bits.say('BROCK!', p.x, BACK + p.z - 90); go('free'); return; }
    if (p.st === 'free' || p.st === 'run') {
      for (const [k, q] of [['left', -1], ['right', 1]]) if (h[k]) { if (p.tap > 0 && p.side === q && !air && !p.ride) go('run'); p.tap = 0.26; p.side = q; }
      const v = p.ride ? 122 : p.st === 'run' ? me.sp * 1.9 : me.sp; if (p.st === 'run' && (dx !== p.side || air)) if (!air) go('free');
      if (!air) { p.vx = dx * v; p.vz = dz * v * 0.62; if (dx) p.face = dx; } else p.vz = dz * v * 0.4;
      if (h.b) { if (p.ride) { p.ride = null; p.vy = 210; p.vx = dx * 60; s.sfx('jump'); } else if (!air) { p.vy = 300; s.sfx('jump'); } } if (h.a) { if (p.ride) blow('bite'); else if (air) blow('jslash'); else blow(p.st === 'run' ? 'ram' : p.chain > 0 && p.t < 0.22 ? ['slash', 'slash2', 'heavy'][p.chain] : 'slash'); }
    } else if (BLOWS[p.st]) {
      const b = BLOWS[p.st]; if (h.a) p.next = true; if (p.st === 'ram') p.vx = p.face * me.sp * 2; else if (p.st === 'bite') p.vx = p.face * (p.t < 0.25 ? 150 : 0); else if (!air) { p.vx = p.st === 'heavy' && p.t < 0.25 ? p.face * 40 : 0; p.vz = 0; }
      if (p.t > b.dur) { const was = p.st; p.chain = p.landed ? { slash: 1, slash2: 2 }[was] || 0 : 0; if (p.next && p.chain) blow(['slash', 'slash2', 'heavy'][p.chain]); else if (p.next && was === 'slash') blow('slash'); else go('free'); }
    }
    if (air || p.vy) { p.vy -= 820 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; s.sfx('land', 0.4); if (p.st === 'jslash') { go('free'); this.bits.add(p.x + p.face * 30, BACK + p.z, 10, { c: ['#c8a878', '#8a6a4a'], v: 70 }); } } }
    p.x = clamp(p.x + p.vx * dt, left, right); p.z = clamp(p.z + p.vz * dt, 8, DEEP); p.step += (Math.hypot(p.vx, p.vz * 1.4) / 88) * dt; if (p.ride) { brock.x = p.x; brock.z = p.z - 0.5; brock.face = p.face; }
    const b = BLOWS[p.st]; if (b && p.t >= b.on && p.t <= b.off) for (const f of this.foes) { const k = FOES[f.k], far = (f.x - p.x) * p.face; if (f.dying || !f.seen && f.st !== 'fall' && Math.abs(f.x - this.cam - W / 2) > W / 2 - 4 || f.st === 'rise' || p.did.has(f) || far < -14 || far > me.reach + b.r + k.w || Math.abs(f.z - p.z) > (p.ride ? 20 : 15) || p.y > k.h) continue; p.did.add(f); p.landed = true; if (k.guard && f.st === 'walk' && f.face === -p.face && !b.fell && rnd() < k.guard) { s.sfx('clang'); this.bits.add(f.x - f.face * -14, BACK + f.z - 60, 8, { c: ['#fff', '#ffe27a'], v: 140, life: 0.25 }); f.next = Math.min(f.next, 0.1); p.landed = false; continue; } this.harm(f, b.dmg * me.dmg, p.face, b.fell); }
    for (const q of this.birds) if (b && p.t >= b.on && p.t <= b.off && !p.did.has(q) && Math.abs(q.x - p.x - p.face * 26) < 46 && Math.abs(q.z - p.z) < 26 && p.y < 60) { p.did.add(q); p.landed = true; q.left--; q.fast = 1.5; q.jolt = 0.3; s.sfx('hit'); this.bits.add(q.x, BACK + q.z - 40, 8, { c: ['#fff', '#222', '#4a6a9a'], v: 80 }); this.things.push({ k: q.k, x: q.x, z: q.z, y: 40, vy: 90, t: 0 }); this.score += 100; }
  }
  harm(f, dmg, dir, fell) {
    if (f.dying) return; const k = FOES[f.k], s = this.s; f.hp -= dmg; f.lit = 0.08; this.freeze = fell ? 0.07 : 0.045; f.took = (f.took || 0) + dmg; this.bits.add(f.x - dir * k.w * 0.5, BACK + f.z - f.y - k.h * 0.6, fell ? 11 : 7, { c: f.k === 'bones' ? ['#fff', '#e8e0c8', '#b8b098'] : ['#fff', '#ffd84a', '#ff5a3a'], v: 130, life: 0.32 }); this.score += 10;
    s.sfx(fell ? 'smack' : 'hit'); if (f.hp <= 0) { f.dying = true; f.st = 'fall'; f.t = 0; f.vx = dir * 120; f.vy = 170; this.score += k.pts; this.bits.say(k.pts, f.x, BACK + f.z - k.h - 8); s.sfx('die'); if (k.big) { this.shake = 0.8; this.freeze = 0.3; for (const o of this.foes) if (o !== f && !o.dying && k.name === FOES.king.name) this.harm(o, 99, 1, true); } return; }
    if (k.big && !(fell && f.took > 9)) return; // the big ones do not flinch until they go over f.took = k.big ? 0 : f.took; f.t = 0; if (fell) { f.st = 'fall'; f.vx = dir * 130; f.vy = 175; } else { f.st = 'hurt'; f.vx = dir * 26; } f.face = -dir;
  }
  ouch(dmg, dir, fell) {
    const p = this.p; if (p.inv > 0 || p.st === 'dead' || p.st === 'fall' || this.phase !== 'walk') return; p.hp = Math.max(0, p.hp - dmg); this.freeze = 0.06; this.shake = 0.12; this.s.sfx(p.hp ? 'ouch' : 'die'); this.bits.add(p.x, BACK + p.z - p.y - 50, 9, { c: ['#fff', '#ff5a4a'], v: 110 });
    p.hits = p.t < 1.2 && p.st === 'hurt' ? (p.hits || 0) + 1 : 1; const down = fell || p.hp <= 0 || p.y > 0 || p.ride || p.hits > 2; if (p.ride) { const b = p.ride; p.ride = null; if (--b.hearts <= 0) { b.off = true; b.face = -dir; this.bits.say('BYE, BROCK', b.x, BACK + b.z - 60); } b.sore = 0.5; }
    p.st = p.hp <= 0 ? 'dead' : down ? 'fall' : 'hurt'; p.t = 0; p.vx = dir * (down ? 120 : 30); p.vy = down ? 180 : 0; p.inv = down ? 1.9 : 0.34;
  }
  // ------------------------------------------------------------------ the scene
  scene(dt, s) {
    const l = this.level, w = l.waves[this.wave]; this.goT += dt; if (this.phase !== 'walk') return;
    if (!this.locked) { const to = w ? w.at : l.end; this.cam = Math.max(this.cam, Math.min(to, this.p.x - 170)); if (w && this.cam >= to) { this.locked = true; this.wt = 0; this.queue = w.who.split(' ').map((q) => ({ k: LETTER[q[0]], side: { '>': 1, '<': -1, '^': 0 }[q[1]], at: +q.slice(2) })); if (w.boss) { s.stop(); s.sfx('roar'); } if (w.bird) this.bird(w.bird); if (w.brock && !this.brock) this.brock = { x: this.cam + W + 40, z: 60, face: -1, hearts: 3, t: 0, to: this.cam + 250 }; } }
    else {
      this.wt += dt; const now = this.queue.filter((q) => q.at <= this.wt && this.foes.length < 4); for (const q of now) this.call(q.k, q.side); this.queue = this.queue.filter((q) => !now.includes(q));
      if (!this.queue.length && !this.foes.length) { this.locked = false; this.wave++; this.goT = 0; s.sfx('go'); this.p.hp = Math.min(this.hero.hp, this.p.hp + 2); if (w.boss) { this.phase = 'clear'; this.pt = 0; s.stop(); s.sfx('check'); this.score += this.p.hp * 200; } }
    }
  }
  call(k, side) { const d = FOES[k], f = { k, x: side > 0 ? this.cam + W + 26 : side < 0 ? this.cam - 26 : clamp(this.p.x + pickOne([-1, 1]) * rnd(70, 130), this.cam + 30, this.cam + W - 30), z: rnd(14, 88), y: 0, vx: 0, vy: 0, face: -side || 1, st: side ? 'walk' : 'rise', t: 0, a: rnd(5), hp: d.hp * (1 + this.no * 0.15), next: rnd(0.5, 1.4), slot: pickOne([-1, 1]) }; f.full = f.hp; this.foes.push(f); if (!side) this.bits.add(f.x, BACK + f.z, 16, { c: ['#8a7a5a', '#5a4a3a'], v: 80 }); }
  bird(k) { const d = pickOne([-1, 1]); this.birds.push({ k, x: d > 0 ? this.cam - 40 : this.cam + W + 40, z: rnd(20, 80), d, left: k === 'pie' ? 1 : 2, t: 0, laps: 0, fast: 1, jolt: 0 }); }
  /** Magpies, flasks, food, Brock and villagers. */
  around(dt, s) {
    const p = this.p;
    for (const q of this.birds) { q.t += dt; q.jolt -= dt; q.x += q.d * 82 * q.fast * dt * (q.jolt > 0 ? 0.3 : 1); q.z = clamp(q.z + Math.sin(q.t * 1.9) * 26 * dt, 12, 88); if ((q.x - this.cam - W / 2) * q.d > W / 2 + 46) { q.d = -q.d; if (++q.laps > 3 || q.left <= 0) q.gone = true; } } this.birds = this.birds.filter((q) => !q.gone);
    for (const o of this.things) { o.t += dt; if (o.y > 0 || o.vy > 0) { o.vy -= 420 * dt; o.y = Math.max(0, o.y + o.vy * dt); if (!o.y) o.vy = 0; } if (o.t > 0.4 && p.y < 24 && p.st !== 'dead' && Math.abs(o.x - p.x) < 24 && Math.abs(o.z - p.z) < 16) { o.gone = true; if (o.k === 'pie') { p.hp = Math.min(this.hero.hp, p.hp + 5); s.sfx('eat'); this.bits.say('PIE', p.x, BACK + p.z - 90, '#ffd0a0'); } else { p.pots = Math.min(6, p.pots + 1); s.sfx('coin'); } this.score += 200; } if (o.t > 14) o.gone = true; } this.things = this.things.filter((o) => !o.gone);
    const b = this.brock; if (b) { b.t += dt; b.sore = (b.sore || 0) - dt; if (b.off) { b.x += b.face * 150 * dt; if (Math.abs(b.x - this.cam - W / 2) > 280) this.brock = null; } else if (b.to !== undefined && p.ride !== b) { if (Math.abs(b.x - b.to) > 3) { b.x += Math.sign(b.to - b.x) * 70 * dt; b.face = Math.sign(b.to - b.x); } else delete b.to; } if (p.ride !== b && b.x < this.cam - 70) this.brock = null; }
    for (const v of this.folk) { v.t += dt; v.x -= 112 * dt; } this.folk = this.folk.filter((v) => v.x > this.cam - 40);
    for (const o of this.shots) { o.t += dt; o.x += o.vx * dt; if (rnd() < 0.7) this.bits.add(o.x, BACK + o.z, 2, { c: ['#7af0c8', '#fff', '#3a9a8a'], v: 40, up: 70 }); if (Math.abs(o.x - p.x) < 20 && Math.abs(o.z - p.z) < 16 && p.y < 22) this.ouch(2, Math.sign(o.vx), true); if (o.t > 2.2) o.gone = true; } this.shots = this.shots.filter((o) => !o.gone);
  }
  think(f, dt, s) {
    const k = FOES[f.k], p = this.p, dx = p.x - f.x, dz = p.z - f.z, to = Math.sign(dx) || 1; f.t += dt; f.a += dt; f.lit = (f.lit || 0) - dt; f.next -= dt;
    if (Math.abs(f.x - this.cam - W / 2) < W / 2 - 24) f.seen = true; if (f.seen && this.locked) f.x = clamp(f.x, this.cam + 18, this.cam + W - 18); // once in, nobody fights from off the screen
    if (f.st === 'fall') { f.vy -= 700 * dt; f.y = Math.max(0, f.y + f.vy * dt); f.x = clamp(f.x + f.vx * dt, this.cam - 30, this.cam + W + 30); if (f.y === 0) { f.vx *= 0.8; if (!f.thud) { f.thud = true; s.sfx('land', 0.7); } if (f.dying && f.t > (k.big ? 2 : 1.1)) { f.gone = true; this.bits.add(f.x, BACK + f.z - 8, 12, { c: ['#c8a878', '#8a6a4a', '#fff'], v: 60, g: -60 }); if (f.k !== 'bones' && rnd() < 0.12) this.things.push({ k: 'flask', x: f.x, z: f.z, y: 10, vy: 60, t: 0 }); } else if (!f.dying && f.t > 1.1) { f.st = 'walk'; f.t = 0; f.thud = false; f.next = rnd(0.3, 0.8); } } return; }
    if (f.st === 'rise') { if (f.t > 0.8) { f.st = 'walk'; f.t = 0; } return; } if (f.st === 'hurt') { f.x += f.vx * dt; if (f.t > 0.36) { f.st = 'walk'; f.t = 0; f.next = Math.max(f.next, 0.2); } return; }
    if (f.st === 'walk') {
      f.face = to; const eager = f.next < 0.3, want = k.reach - 6 + (eager ? 0 : 46), tx = p.x - f.slot * want * (1), gx = tx - f.x, gz = (eager ? 0 : Math.sin(f.a * 0.9) * 16) + dz; const busy = this.foes.filter((o) => o !== f && o.st === 'blow').length;
      const v = k.sp * (f.k === 'king' && f.hp < f.full / 2 ? 1.25 : 1); f.vx = Math.abs(gx) > 5 ? clamp(gx * 4, -v, v) : 0; f.vz = Math.abs(gz) > 3 ? clamp(gz * 4, -v * 0.55, v * 0.55) : 0; if (Math.abs(dx) < 22 && Math.abs(dz) < 12) f.vz += dz > 0 ? -40 : 40; f.x += f.vx * dt; f.z = clamp(f.z + f.vz * dt, 8, DEEP); if (f.a % 4 < dt) f.slot = f.x > p.x ? -1 : 1; if (Math.abs(p.x - f.slot * k.reach - this.cam - W / 2) > W / 2 - 24) f.slot = -f.slot;
      for (const o of this.foes) if (o !== f && !o.dying && Math.abs(o.x - f.x) < 24 && Math.abs(o.z - f.z) < 12) { f.z = clamp(f.z + (f.z >= o.z ? 1 : -1) * 24 * dt, 8, DEEP); f.x += (f.x >= o.x ? 1 : -1) * 14 * dt; }
      if (f.next <= 0 && busy < (this.no ? 2 : 1) && Math.abs(f.x - this.cam - W / 2) < W / 2 - 8 && p.st !== 'dead' && p.st !== 'fall') {
        if (Math.abs(dx) < k.reach + 4 && Math.abs(dz) < 13) { f.st = 'blow'; f.t = 0; f.did = false; f.move = k.big ? pickOne(['heavy', 'slash', 'heavy']) : rnd() < 0.25 ? 'heavy' : pickOne(['slash', 'slash2']); f.wind = f.move === 'heavy' ? 0.46 : 0.3; } else if (f.k === 'king' && Math.abs(dx) > 100 && rnd() < dt * 1.2) { f.st = 'blow'; f.t = 0; f.did = false; f.move = 'heavy'; f.wind = 0.5; f.quake = true; }
        else if ((f.k === 'ogre' || f.k === 'knight' || f.k === 'king') && Math.abs(dx) > 90 && Math.abs(dz) < 14 && rnd() < dt * 0.9) { f.st = 'charge'; f.t = 0; f.did = false; f.vx = to * 200; s.sfx('growl'); }
      }
    } else if (f.st === 'charge') { if (f.t > 0.4) { f.x += f.vx * dt; if (!f.did && Math.abs(f.x - p.x) < 36 && Math.abs(dz) < 15 && p.y < 40) { f.did = true; this.ouch(2, Math.sign(f.vx), true); } } if (f.t > 1.4 || Math.abs(f.x - this.cam - W / 2) > W / 2 - 6 && f.t > 0.6) { f.st = 'walk'; f.next = 1; } }
    else if (f.st === 'blow') { if (!f.did && f.t > f.wind) { f.did = true; s.sfx('swish'); if (f.quake) { this.shake = 0.35; s.sfx('smack'); s.sfx('fire', 0.6); for (const z of f.hp < f.full / 2 ? [-26, 0, 26] : [0]) this.shots.push({ x: f.x + f.face * 40, z: clamp(p.z + z, 8, DEEP), vx: f.face * 175, t: 0 }); } if (f.move === 'heavy' && k.big) { this.shake = 0.2; this.bits.add(f.x + f.face * 56, BACK + f.z, 14, { c: ['#c8a878', '#8a6a4a'], v: 100 }); } if (dx * f.face > -10 && Math.abs(dx) < k.reach + 12 && Math.abs(dz) < 15 && p.y < 44) this.ouch(f.move === 'heavy' ? k.dmg + 1 : k.dmg, f.face, f.move === 'heavy'); } if (f.t > f.wind + 0.32) { f.st = 'walk'; f.t = 0; f.quake = false; f.next = rnd(0.6, 1.5) / (1 + this.no * 0.18) * (k.big ? 0.8 : 1); f.slot = f.x > p.x ? -1 : 1; } }
  }
  magic(dt, s) {
    const long = 1 + this.power * 0.5; this.bits.update(dt); const n = Math.floor(this.pt / 0.42); if (n !== Math.floor((this.pt - dt) / 0.42) && this.pt < long) { s.sfx({ fire: 'fire', storm: 'thunder', leaf: 'leaf' }[this.hero.magic]); this.shake = 0.2; if (this.hero.magic === 'storm') this.bolts = [0, 1, 2, 3].slice(0, 1 + this.power).map(() => rnd(20, W - 20)); }
    if (this.pt > long) { for (const f of this.foes) if (f.x > this.cam - 10 && f.x < this.cam + W + 10) this.harm(f, [0, 3, 6.5, 12][this.power] * (this.hero.magic === 'fire' ? 1.15 : 1), Math.sign(f.x - this.p.x) || 1, true); this.phase = 'walk'; this.pt = 0; this.freeze = 0.1; this.p.st = 'free'; this.p.inv = 0.6; this.flash = 0.12; }
  }
  /** Between the stages: a fire, and magpies with other people's flasks. */
  camp(dt, pad, s) {
    s.play(songs.camp); this.clock += dt; this.bits.update(dt); const p = this.p; if (this.pt < dt * 1.5) { p.hp = Math.min(this.hero.hp, p.hp + 4); for (let i = 0; i < 3; i++) { this.bird('flask'); Object.assign(this.birds[i], { d: i % 2 ? 1 : -1, z: 24 + i * 24, x: this.cam + W / 2 + (i % 2 ? -1 : 1) * (260 + i * 50), left: 2 }); } }
    pad.hit.c = false; this.move(dt, pad, s); this.around(dt, s); if (this.pt > 13 || (this.pt > 3 && !this.birds.length && !this.things.length)) { s.stop(); const l = this.lives; this.enter(this.no + 1); this.lives = l; }
  }
  // ------------------------------------------------------------------ playing itself
  bot(dt) {
    this.wait = (this.wait || 0) - dt; const p = this.p, o = {}; if (this.phase === 'choose' || this.phase === 'card') return this.pt > 1 ? { a: this.pt % 0.4 < 0.2 } : {}; const me = this.hero, near = (l) => l.slice().sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.z - p.z) * 2 - Math.abs(b.x - p.x) - Math.abs(b.z - p.z) * 2)[0]; const toward = (x, z, gap = 3) => { if (x > p.x + gap) o.right = true; else if (x < p.x - gap) o.left = true; if (z > p.z + 4) o.down = true; else if (z < p.z - 4) o.up = true; };
    const foes = this.foes.filter((f) => !f.dying && f.st !== 'fall' && f.st !== 'rise'), t = near(foes), thing = near(this.things), bird = near(this.birds.filter((b) => b.left > 0 && Math.abs(b.x - this.cam - W / 2) < W / 2)); if (thing && (!t || Math.abs(t.x - p.x) > 70)) { toward(thing.x, thing.z); return o; }
    if (!t) { if (bird) { toward(bird.x + bird.d * 40, bird.z, 24); if (Math.abs(bird.x - p.x) < 60 && Math.abs(bird.z - p.z) < 20 && this.wait <= 0) { if (Math.sign(bird.x - p.x) !== p.face) { o[bird.x > p.x ? 'right' : 'left'] = true; } o.a = true; this.wait = 0.2; } } else if (!this.locked && this.phase === 'walk') o.right = true; return o; }
    if (p.pots >= 3 && (foes.length > 2 || FOES[t.k].big) && this.wait <= 0) { o.c = true; this.wait = 0.5; return o; }
    const brock = this.brock; if (brock && !p.ride && !brock.off && brock.to === undefined && Math.abs(t.x - p.x) > 70) { toward(brock.x, brock.z); if (Math.abs(brock.x - p.x) < 30 && Math.abs(brock.z - p.z) < 14 && this.wait <= 0) { o.a = true; this.wait = 0.2; } return o; }
    const dx = t.x - p.x, reach = me.reach + 4, away = Math.abs(dx) < 24; toward(t.x - Math.sign(dx) * (reach - 12), t.z, 6); if (Math.sign(dx) !== p.face) { o.left = dx < 0; o.right = dx > 0; } else if (away) { o.left = dx > 0; o.right = dx < 0; }
    if (this.shots.some((q) => Math.abs(q.x - p.x) < 50 && Math.abs(q.z - p.z) < 18) && this.wait <= 0) { o.b = true; this.wait = 0.4; return o; } if (Math.abs(dx) < reach + 6 && Math.abs(t.z - p.z) < 13 && this.wait <= 0) { o.a = true; this.wait = 0.15; } return o;
  }
  // ------------------------------------------------------------------ drawing
  ground(g, l, cam) {
    if (l.sky) sky(g, l.sky, 200); if (l.sun) { const [x, y, r] = l.sun; for (const [k, a] of [[2.2, 0.12], [1.6, 0.18], [1.25, 0.25]]) { g.globalAlpha = a; disc(g, x, y, r * k, '#fff0b0'); } g.globalAlpha = 1; disc(g, x, y, r, '#fff6d0'); }
    for (const [u, foot, k, y] of l.layers) strip(g, PICS.get(u), foot, cam * k, y);
    if (l.torches) for (let i = 0; i < 4; i++) { const x = ((250 + i * 300 - cam) % 1200 + 1200) % 1200; if (x > W + 40) continue; const f = Math.sin(this.clock * 17 + i * 3) + Math.sin(this.clock * 29 + i); g.globalAlpha = 0.12; disc(g, x, 60, 52 + f * 2, '#ffb04a'); disc(g, x, 60, 34 + f, '#ffb04a'); g.globalAlpha = 1; disc(g, x, 58, 6 + f * 0.7, '#ff7a1a'); disc(g, x + f * 0.5, 54, 4, '#ffc83a'); disc(g, x, 59, 2.5, '#fff6c8'); }
  }
  paint(g) {
    if (this.phase === 'choose') { this.choose(g); return; } if (this.phase === 'card') { this.back(g); const l = this.level; text(g, `${'I'.repeat(this.no + 1)}`, W / 2, 50, '#ffc87a', { to: 0.5, k: 2 }); text(g, l.name, W / 2, 78, '#fff', { to: 0.5, k: 2 }); l.card.forEach((w, i) => { if (this.pt > 0.4 + i * 0.5) text(g, w, W / 2, 126 + i * 18, '#ffe0b0', { to: 0.5 }); }); return; }
    const l = this.level, p = this.p, camp = this.phase === 'camp'; g.save(); g.translate(0, this.shake > 0 ? Math.round(rnd(-2, 2)) : 0); this.ground(g, l, this.cam); if (camp) { g.fillStyle = 'rgba(8,8,40,.66)'; g.fillRect(0, 0, W, H); this.fire(g, W / 2, BACK + 14); }
    if (this.phase === 'magic') { g.fillStyle = 'rgba(6,4,24,.45)'; g.fillRect(0, 0, W, H); }
    const all = [...this.foes.map((f) => [f.z, () => this.foe(g, f)]), ...this.things.map((o) => [o.z, () => this.thing(g, o)]), ...this.folk.map((v) => [v.z, () => { this.shade(g, v.x - this.cam, v.z, 0, 14); const m = FRAMES.villager.run; sprite(g, sheet, m[Math.floor(v.t * 12) % 6], v.x - this.cam, BACK + v.z, true); }]), ...this.birds.map((q) => [q.z, () => this.magpie(g, q)]), [p.z, () => this.me(g)]]; if (this.brock) all.push([this.brock.z - 0.2, () => this.badger(g)]);
    all.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f()); if (this.phase === 'magic') this.spell(g); this.bits.draw(g, this.cam); if (this.flash > 0) { g.fillStyle = `rgba(255,246,220,${Math.min(0.7, this.flash * 4)})`; g.fillRect(0, 0, W, H); } g.restore(); this.panel(g, camp);
  }
  shade(g, x, z, y, w) { const k = clamp(1 - y / 160, 0.4, 1) * w; g.fillStyle = 'rgba(20,6,20,.32)'; g.fillRect(Math.round(x - k), BACK + Math.round(z) - 1, Math.round(k * 2), 4); g.fillRect(Math.round(x - k * 0.7), BACK + Math.round(z) - 3, Math.round(k * 1.4), 8); }
  me(g) {
    const p = this.p, m = FRAMES[this.who], x = p.x - this.cam, y = BACK + p.z, at = (n, d) => m[n][Math.min(m[n].length - 1, Math.floor((p.t / d) * m[n].length))], cyc = (n, r, t = p.step) => m[n][Math.floor(t * r) % m[n].length]; if (p.inv > 0 && p.inv < 1 && p.st !== 'fall' && p.st !== 'hurt' && Math.floor(this.clock * 22) % 2) return; let f; const moving = Math.abs(p.vx) + Math.abs(p.vz) > 4;
    if (this.phase === 'magic') f = m.cast[this.pt < 0.25 ? 0 : 1]; else if (p.ride) { sprite(g, sheet, m.ride[p.st === 'bite' ? 1 : 0], x - p.face * 4, y - 24 - (moving ? Math.abs(Math.sin(p.step * 10)) * 2 : 0), p.face < 0); return; } else if (p.st === 'dead' || p.st === 'fall') f = p.y > 5 || p.t < 0.15 ? m.fall[Math.min(1, Math.floor(p.t / 0.18))] : m.fall[2]; else if (p.st === 'hurt') f = at('hurt', 0.3); else if (p.st === 'ram') f = at('kick', 0.42); else if (p.st === 'jslash') f = m.jslash[0]; else if (BLOWS[p.st]) f = at(p.st, BLOWS[p.st].dur); else if (p.y > 0) f = m.jump[p.vy > 0 ? 0 : 1]; else f = moving ? (p.st === 'run' ? cyc('run', 7) : cyc('walk', 11)) : cyc('idle', 5, this.clock);
    this.shade(g, x, p.z, p.y, 16); sprite(g, sheet, f, x, y - p.y, p.face < 0);
  }
  foe(g, f) {
    const m = FRAMES[f.k], k = FOES[f.k], x = f.x - this.cam, y = BACK + f.z, n = (a, i) => m[a][Math.min(m[a].length - 1, i)], cyc = (a, r) => m[a][Math.floor(f.a * r) % m[a].length]; let q; if (f.st === 'fall') q = f.y > 5 || f.t < 0.15 ? n('fall', Math.min(1, Math.floor(f.t / 0.18))) : n('fall', 2); else if (f.st === 'hurt') q = n('hurt', f.t < 0.2 ? 0 : 1); else if (f.st === 'rise') { q = n('hurt', 1); const up = clamp(f.t / 0.7, 0, 1); g.save(); g.beginPath(); g.rect(0, 0, W, y + 2); g.clip(); sprite(g, sheet, q, x, y + (1 - up) * 80, f.face < 0); g.restore(); return; }
    else if (f.st === 'blow') { const c = m[f.move].length; q = n(f.move, f.t < f.wind * 0.85 ? (c > 3 && f.t > f.wind * 0.45 ? 1 : 0) : f.t < f.wind + 0.13 ? c - 2 : c - 1); } else if (f.st === 'charge') q = f.t < 0.4 ? n('heavy', 0) : m.run ? cyc('run', 12) : cyc('walk', 16); else q = Math.abs(f.vx) + Math.abs(f.vz || 0) > 6 ? cyc('walk', 9) : cyc('idle', 5);
    if (f.dying && f.t > 0.8 && Math.floor(f.t * 20) % 2) return; this.shade(g, x, f.z, f.y, k.w * 1.2); sprite(g, sheet, q, x, y - f.y, f.face < 0); if (f.lit > 0 || (f.st === 'blow' && f.t < f.wind && f.move === 'heavy' && Math.floor(f.t * 16) % 3 === 0)) { g.globalAlpha = 0.5; sprite(g, flat(sheet, f.lit > 0 ? '#ffffff' : '#ff6a4a'), q, x, y - f.y, f.face < 0); g.globalAlpha = 1; }
  }
  badger(g) { const b = this.brock, p = this.p, m = FRAMES.badger, on = p.ride === b, moving = on ? Math.abs(p.vx) + Math.abs(p.vz) > 4 : b.off || b.to !== undefined; const q = b.sore > 0 && !b.off ? m.hurt[0] : on && p.st === 'bite' ? m.bite[p.t < 0.1 || p.t > 0.3 ? 0 : 1] : moving ? m.walk[Math.floor((on ? p.step * 11 : b.t * 12)) % 6] : m.idle[Math.floor(b.t * 3) % 2]; this.shade(g, b.x - this.cam, b.z, 0, 34); sprite(g, sheet, q, b.x - this.cam, BACK + b.z, b.face < 0); if (!on && !b.off && b.to === undefined && this.clock % 0.8 < 0.5) text(g, 'RIDE', b.x - this.cam, BACK + b.z - 70, '#ffe27a', { to: 0.5 }); }
  magpie(g, q) { const x = q.x - this.cam, y = BACK + q.z - 44 + Math.sin(q.t * 6) * 4; this.shade(g, x, q.z, 40, 12); if (q.left > 0) this.item(g, q.k, x, y + 14); sprite(g, sheet, FRAMES.magpie.fly[Math.floor(q.t * 13 * q.fast) % 4], x, y + 12, q.d < 0); }
  thing(g, o) { this.shade(g, o.x - this.cam, o.z, o.y, 8); if (o.t > 11 && Math.floor(o.t * 10) % 2) return; this.item(g, o.k, o.x - this.cam, BACK + o.z - o.y); }
  item(g, k, x, y) { x = Math.round(x); y = Math.round(y); if (k === 'pie') { g.fillStyle = '#3a1a0a'; g.fillRect(x - 11, y - 10, 22, 10); g.fillStyle = '#d8883a'; g.fillRect(x - 10, y - 9, 20, 5); g.fillStyle = '#ffc87a'; g.fillRect(x - 8, y - 9, 16, 2); g.fillStyle = '#b8c0d0'; g.fillRect(x - 8, y - 4, 16, 3); g.fillStyle = '#7a2a1a'; g.fillRect(x - 2, y - 8, 4, 2); return; } const b = Math.sin(this.clock * 9) > 0; g.fillStyle = '#1a0a1a'; g.fillRect(x - 3, y - 17, 6, 6); disc(g, x, y - 6, 7, '#1a0a1a'); g.fillStyle = '#c8a070'; g.fillRect(x - 2, y - 16, 4, 3); disc(g, x, y - 6, 6, '#8a2a1a'); disc(g, x, y - 5, 4, b ? '#ffb03a' : '#ff7a2a'); g.fillStyle = '#ffe8c0'; g.fillRect(x - 4, y - 9, 2, 3); }
  fire(g, x, y) { const t = this.clock; g.globalAlpha = 0.14; disc(g, x, y - 8, 90 + Math.sin(t * 11) * 4, '#ff9a3a'); disc(g, x, y - 8, 56, '#ffb04a'); g.globalAlpha = 1; g.fillStyle = '#3a2016'; g.fillRect(x - 18, y - 4, 36, 5); g.fillRect(x - 12, y - 8, 24, 4); for (let i = 0; i < 6; i++) { const q = (t * 1.6 + i / 6) % 1; disc(g, x + Math.sin(t * 7 + i * 2) * 5, y - 8 - q * 34, 9 * (1 - q) + 1, q < 0.3 ? '#fff0a0' : q < 0.6 ? '#ffb03a' : '#ff5a1a'); } }
  spell(g) {
    const t = this.pt, n = this.power, kind = this.hero.magic; if (kind === 'fire') { const c = [0, 6, 9, 13][n]; for (let i = 0; i < c; i++) { const x = ((i + 0.5) / c) * W + Math.sin(i * 9) * 10, w = clamp((t - i * 0.05) * 3, 0, 1) * clamp((1 + n * 0.5 - t) * 4, 0, 1); for (let j = 0; j < 16; j++) { const q = 1 - ((j / 16 + i * 0.3 + 40 - t * 2.2) % 1); disc(g, x + Math.sin(t * 9 + j + i) * 7, 268 - ((i * 29) % 50) - q * (90 + n * 45) * w, Math.sqrt(1 - q) * (13 + n * 2) * w, q < 0.25 ? '#fff4b0' : q < 0.55 ? '#ffb83a' : q < 0.8 ? '#ff6a1a' : '#a82a1a'); } } }
    else if (kind === 'storm') { for (const [i, x] of (this.bolts || [W / 2]).entries()) { const y = 206 + ((i * 31) % 70); if ((t * 7 + i * 0.3) % 1 < 0.7) { jag(g, x + rnd(-30, 30), -6, x, y, '#7aa8ff', 7 + n, 13); jag(g, x + rnd(-10, 10), -6, x, y, '#ffffff', 2 + (n > 2 ? 1 : 0), 10); disc(g, x, y, 12 + rnd(6), 'rgba(200,220,255,.6)'); } } }
    else for (let i = 0; i < 40 * n; i++) { const a = i * 2.4 + t * (3 + (i % 3)), r = ((i * 37) % 230) * clamp(t * 1.6, 0, 1), x = W / 2 + Math.cos(a) * r, y = 190 + Math.sin(a) * r * 0.42 - ((i * 13) % 80); g.fillStyle = ['#c8f06a', '#7ac83a', '#ffd84a', '#ffffff'][i % 4]; if ((i + Math.floor(t * 12)) % 2) { g.fillRect(x - 4, y, 9, 3); g.fillRect(x - 2, y - 2, 5, 7); } else { g.fillRect(x - 1, y - 5, 3, 10); g.fillRect(x - 3, y - 2, 7, 4); } }
  }
  panel(g, camp) {
    const p = this.p, me = this.hero, max = me.hp, big = this.foes.filter((f) => FOES[f.k].big || (f.k === 'knight' && this.level.waves[this.wave]?.boss)); text(g, me.name, 8, 6, '#ffc87a'); text(g, String(this.score).padStart(6, '0'), 64, 6, '#fff'); text(g, `TOP ${Math.max(this.best.top, this.score)}`, W - 8, 6, '#ffc87a', { to: 1 });
    g.fillStyle = '#1a0a12'; g.fillRect(7, 17, max * 8 + 2, 8); g.fillStyle = '#4a1a1a'; g.fillRect(8, 18, max * 8, 6); g.fillStyle = p.hp < 4 ? '#ff4a3a' : '#ffb03a'; g.fillRect(8, 18, p.hp * 8, 6); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(8, 18, p.hp * 8, 2); for (let i = 0; i < 6; i++) { disc(g, 14 + i * 13, 34, 5, '#1a0a12'); disc(g, 14 + i * 13, 34, 4, i < p.pots ? '#ff7a2a' : '#3a2430'); } text(g, `LIVES ${this.lives}`, W - 8, 18, '#fff', { to: 1 });
    if (big.length) { const hp = big.reduce((n, f) => n + Math.max(0, f.hp), 0), full = big.reduce((n, f) => n + f.full, 0); text(g, FOES[big[0].k].name || 'THE STONE KNIGHTS', W / 2, 262, '#ffd0b0', { to: 0.5 }); g.fillStyle = '#1a0a12'; g.fillRect(91, 273, 202, 8); g.fillStyle = '#5a1a1a'; g.fillRect(92, 274, 200, 6); g.fillStyle = '#ff5a3a'; g.fillRect(92, 274, (200 * hp) / full, 6); }
    if (camp) text(g, 'MAGPIES! GET THE FLASKS BACK', W / 2, 60, '#ffe0b0', { to: 0.5 }); if (this.phase === 'walk' && this.clock < 2.4) text(g, this.level.name, W / 2, 80, '#fff', { to: 0.5, k: 2 }); if (this.phase === 'clear') text(g, 'WELL FOUGHT', W / 2, 90, '#fff', { to: 0.5, k: 2 });
    if (!this.locked && this.phase === 'walk' && this.wave && this.goT < 4 && this.goT % 0.6 < 0.4) { text(g, 'GO', W - 44, 100, '#ffd84a', { to: 0.5, k: 2 }); text(g, '>', W - 16, 100, '#ffd84a', { to: 0.5, k: 2 }); } if (this.phase === 'walk' && this.no === 0 && p.pots > 0 && this.wave < 3 && this.clock % 1 < 0.6) text(g, 'C FOR MAGIC', 92, 30, '#ffe27a');
  }
  choose(g) {
    this.back(g); text(g, 'WHO GOES UP THE HILL?', W / 2, 18, '#fff', { to: 0.5 }); ORDER.forEach((k, i) => { const h = HEROES[k], x = 70 + i * 122, on = i === this.pick, m = FRAMES[k]; g.fillStyle = on ? 'rgba(255,176,74,.22)' : 'rgba(255,255,255,.05)'; g.fillRect(x - 54, 40, 108, 200); if (on) { g.strokeStyle = '#ffc87a'; g.lineWidth = 2; g.strokeRect(x - 53, 41, 106, 198); } const f = on ? [...m.slash, ...m.slash2, ...m.heavy, m.idle[0], m.idle[1], m.idle[2]][Math.floor(this.pt * 8) % 13] : m.idle[Math.floor(this.pt * 4) % 4]; if (!on) g.globalAlpha = 0.6; sprite(g, sheet, f, x - 8, 156); g.globalAlpha = 1; text(g, h.name, x, 166, on ? '#fff' : '#a89a8a', { to: 0.5 }); text(g, h.job, x, 178, '#ffc87a', { to: 0.5 }); ['MIGHT', 'SPEED', 'MAGIC'].forEach((n, j) => { text(g, n, x - 48, 196 + j * 14, '#c8b8a8', { edge: null }); for (let q = 0; q < 5; q++) { g.fillStyle = q < h.bars[j] ? '#ff9a3a' : '#3a2a2a'; g.fillRect(x + q * 9, 197 + j * 14, 7, 6); } }); }); if (this.clock % 1 < 0.6) text(g, 'LEFT RIGHT TO CHOOSE   Z TO GO', W / 2, 256, '#fff', { to: 0.5 });
  }
  ending(g, t) {
    this.ground(g, LEVELS[0], 40); g.fillStyle = 'rgba(40,10,40,.18)'; g.fillRect(0, 0, W, H); ORDER.forEach((k, i) => { const m = FRAMES[k], hero = k === this.who; sprite(g, sheet, hero && t % 4 < 1.4 ? m.cast[1] : m.idle[Math.floor(t * 4 + i) % 4], 120 + i * 70, BACK + 52 + (hero ? 14 : 0)); }); for (let i = 0; i < 4; i++) { const x = [30, 66, 318, 352][i]; sprite(g, sheet, FRAMES.villager.run[Math.floor(t * 9 + i) % 6], x, BACK + 40 + (i % 2) * 24 - Math.abs(Math.sin(t * 7 + i)) * 12, i > 1); }
    g.fillStyle = 'rgba(20,6,20,.55)'; g.fillRect(0, 26, W, 92); const rank = this.spent === 0 ? (this.score > 38000 ? 'S' : 'A') : 'BCDE'[Math.min(3, this.spent - 1)]; ['THE KING SLEEPS. THE GOLD GOES HOME.', 'THE VILLAGE EATS WELL TONIGHT.', `${this.hero.name} HAS THIRDS.`, `YOUR SCORE ${this.score}   RANK ${rank}`].forEach((w, i) => { if (t > 0.8 + i * 1) text(g, w, W / 2, 36 + i * 20, i === 3 ? '#ffe27a' : '#fff', { to: 0.5 }); });
  }
}
