/**
 * MOONSKIN. The Moon Thief has stolen the moon. Hit the white hares, take their moonstones, and at the third
 * become a beast: a boar in the churchyard, an owl in the living wood, a stag under the lake.
 * x runs along the level, y is height above the ground; both in dots.
 */
import { says } from './buttons.js';
import { W, H, picture, sprite, flat, text } from './machine.js';
import { Cabinet, Bits, clamp, lerp, rnd, pickOne, disc, jag, strip, sky } from './cabinet.js';
import * as songs from './songs.js';
import FRAMES from './art/moonskin.js';
import sheetUrl from './art/moonskin.webp';
import titleUrl from './art/title-moonskin.webp';
import a1 from './art/moon1a.webp'; import b1 from './art/moon1b.webp'; import c1 from './art/moon1c.webp';
import a2 from './art/moon2a.webp'; import b2 from './art/moon2b.webp'; import c2 from './art/moon2c.webp';
import a3 from './art/moon3a.webp'; import b3 from './art/moon3b.webp'; import c3 from './art/moon3c.webp';

const GROUND = 262, HP = 8; // where feet stand on the screen; a full life
const SMOKE = ['#6a4aa8', '#9a7ae0', '#3a2a68', '#d8c8ff'], MOONY = ['#ffffff', '#cfe4ff', '#9ab8ff'], BLOOD = ['#ffffff', '#ffd84a', '#ff7a3a'];

/** Those who stand in the way. wind: how long they wait before a blow lands. */
const FOES = {
  mire: { hp: 2, sp: 34, w: 13, h: 74, reach: 40, wind: 0.36, dmg: 1, pts: 100 }, monk: { hp: 3, sp: 46, w: 13, h: 84, reach: 42, wind: 0.32, dmg: 1, pts: 200, throws: true }, brute: { hp: 6, sp: 32, w: 19, h: 88, reach: 50, wind: 0.42, dmg: 2, pts: 500, leaps: true },
  hound: { hp: 1, sp: 142, w: 24, h: 44, dmg: 1, pts: 150 }, bat: { hp: 1, sp: 80, w: 15, h: 30, up: 13, dmg: 1, pts: 120 }, hare: { hp: 1, sp: 138, w: 20, h: 36, dmg: 0, pts: 1000 },
  marsh: { hp: 44, w: 38, h: 122, dmg: 1, pts: 10000, boss: 'MOTHER OF THE MARSH' }, moth: { hp: 46, w: 32, h: 92, up: 38, dmg: 1, pts: 12000, boss: 'THE PALE QUEEN' }, thief: { hp: 62, sp: 60, w: 19, h: 122, dmg: 1, pts: 20000, boss: 'THE MOON THIEF' },
};
const LETTER = { m: 'mire', k: 'monk', b: 'brute', h: 'hound', v: 'bat' };
/** at: where the screen stops. who: 'm>0 h<1.2' is a mire from the right at once and a hound from the left after 1.2 s. stone: moonstones needed to pass. */
const LEVELS = [
  { name: 'THE CHURCHYARD', beast: 'boar', boss: 'marsh', song: songs.churchyard, sky: [[14, 8, 44], [44, 30, 104], [104, 70, 170], [178, 120, 190]], moon: [292, 64, 34], layers: [[c1, 200, 0.12, 212], [b1, 480, 0.4, 232], [a1, 272, 1, 250]], mist: '150,130,230',
    waves: [{ at: 90, who: 'm>0 m<1.6' }, { at: 430, who: 'm>0 m>.7 h>2.4', stone: 1 }, { at: 820, who: 'k>0 m<.8 h<2.6 h>3.4' }, { at: 1200, who: 'm>0 m<.2 k>1.8 h>3', stone: 2 }, { at: 1580, who: 'b>0 m<1.4 v>2.4' }, { at: 1960, who: 'k>0 k<.6 h>2 m>3', stone: 3 }, { at: 2320, who: 'm>0 m<0 m>.6 m<.8 h>1.4 h<1.8' }], end: 2720 },
  { name: 'THE LIVING WOOD', beast: 'owl', boss: 'moth', song: songs.livingWood, sky: [[4, 22, 34], [10, 52, 62], [24, 92, 88], [60, 140, 110]], moon: [90, 58, 22], layers: [[c2, 320, 0.15, 246], [b2, 330, 0.45, 252], [a2, 272, 1, 250]], mist: '90,220,170', flies: true,
    waves: [{ at: 90, who: 'v>0 v>.8 m<1.6' }, { at: 450, who: 'k>0 k<1 v>1.6', stone: 1 }, { at: 840, who: 'h>0 h>.6 h<1.5 b>2' }, { at: 1220, who: 'k>0 m<.4 m>.9 v>2 v<2.4', stone: 2 }, { at: 1600, who: 'b>0 b<1.8 h>3' }, { at: 1980, who: 'k>0 k<.4 k>2 v<2.6', stone: 3 }, { at: 2340, who: 'v>0 v>.4 v<.8 v>1.2 k>1.4 h<1.8 v<2.2' }], end: 2740 },
  { name: 'THE DROWNED TOWN', beast: 'stag', boss: 'thief', song: songs.drowned, sky: [[6, 10, 60], [14, 40, 130], [30, 90, 190], [80, 160, 220]], moon: null, layers: [[c3, 303, 0.15, 240], [b3, 268, 0.45, 250], [a3, 224, 1, 250]], mist: '130,190,255', bubbles: true,
    waves: [{ at: 90, who: 'k>0 k<.6 h>1.6' }, { at: 450, who: 'b>0 m<.6 m>1.2 v>2', stone: 1 }, { at: 840, who: 'k>0 h<.6 h>1 k<2 v>2.6' }, { at: 1220, who: 'b>0 b<1.4 k>2.6', stone: 2 }, { at: 1600, who: 'h>0 h<.5 h>1 h<1.5 k>2 k<2.4' }, { at: 1980, who: 'b>0 k<.5 b<2.2 v>2.8 v<3', stone: 3 }, { at: 2360, who: 'b>0 k<.2 k>.5 h<1.2 h>1.6 b<2.4 m>2.8' }], end: 2760 },
];
const PICS = new Map(LEVELS.flatMap((l) => l.layers.map(([u]) => [u, picture(u)]))), sheet = picture(sheetUrl);

/** The player's blows: how long, when they land, the reach along and up, the harm, and the frames. */
const BLOWS = {
  punch: { dur: 0.25, on: 0.07, off: 0.15, x: 52, y0: 34, y1: 74, dmg: 1 }, punch2: { dur: 0.28, on: 0.08, off: 0.17, x: 56, y0: 34, y1: 76, dmg: 1.3 }, kick: { dur: 0.38, on: 0.12, off: 0.23, x: 60, y0: 4, y1: 66, dmg: 1.6, big: true },
  cpunch: { dur: 0.26, on: 0.07, off: 0.16, x: 50, y0: 4, y1: 40, dmg: 1 }, jkick: { dur: 0.5, on: 0.02, off: 0.5, x: 50, y0: -14, y1: 48, dmg: 1.6, big: true }, charge: { dur: 0.44, on: 0.03, off: 0.42, x: 52, y0: 0, y1: 92, dmg: 3, big: true }, dive: { dur: 0.42, on: 0.04, off: 0.4, x: 52, y0: 4, y1: 100, dmg: 3, big: true },
};

export class Moonskin extends Cabinet {
  constructor(synth) {
    super(synth, { id: 'moonskin', title: picture(titleUrl), colour: '#c8a8ff', first: 60000, help: says(['ARROWS MOVE   Z PUNCH', 'X KICK   C JUMP   ESC LEAVE'], []), touch: { buttons: [['Punch', 'KeyZ'], ['Kick', 'KeyX'], ['Jump', 'KeyC']] }, tunes: { title: songs.moonTitle, over: songs.over, name: songs.letters } });
    this.bits = new Bits();
  }
  begin(demo) { this.lives = 3; this.enter(demo ? Math.floor(rnd(3)) : 0); if (demo) { this.p.stones = 2; this.wave = 3; this.cam = this.level.waves[3].at - 60; this.p.x = this.cam + 120; } }
  /** Play on from where the last life was lost. */
  resume() { this.lives = 3; this.stand(); this.s.play(this.tune()); }
  enter(n) {
    this.no = n; this.level = LEVELS[n]; this.cam = 0; this.wave = 0; this.queue = []; this.locked = false; this.foes = []; this.shots = []; this.gems = []; this.bits = new Bits(); this.freeze = 0; this.shake = 0; this.clock = 0; this.hareIn = 0; this.phase = 'walk'; this.pt = 0; this.flash = 0; this.zaps = [];
    this.p = { x: 60, y: 0, vx: 0, vy: 0, face: 1, st: 'free', t: 0, hp: HP, inv: 2, stones: 0, beast: null, wait: 0, step: 0 };
  }
  stand() { const p = this.p; Object.assign(p, { st: 'free', t: 0, hp: HP, inv: 3, y: p.beast === 'owl' ? 60 : 0, vx: 0, vy: 0 }); this.flash = 0.25; for (const f of this.foes) if (!FOES[f.k].boss && f.k !== 'hare') this.harm(f, 9, 1, true); this.shots = []; this.s.sfx('thunder'); }
  tune() { return this.phase === 'boss' ? songs.boss : this.p.beast ? songs.beast : this.level.song; }
  // ------------------------------------------------------------------ each step
  step(dt, pad, s) {
    this.pt += dt; this.flash -= dt; this.shake = Math.max(0, this.shake - dt);
    if (this.phase === 'shift') { this.shift(dt, s); return; } if (this.phase === 'clear') { this.clear(dt, s); return; }
    if (this.phase === 'walk') s.play(this.p.beast ? songs.beast : this.level.song);
    if (this.freeze > 0) { this.freeze -= dt; for (const k in pad.hit) this.saved = { ...this.saved, [k]: true }; return; }
    if (this.saved) { pad = { down: pad.down, hit: { ...this.saved, ...pad.hit } }; this.saved = null; } // a button pressed as a blow lands still counts
    this.clock += dt; this.bits.update(dt); this.move(dt, pad, s); this.scene(dt, s);
    for (const f of this.foes) this.think(f, dt, s); this.foes = this.foes.filter((f) => !f.gone); this.fly(dt, s); for (const z of this.zaps) z.t -= dt; this.zaps = this.zaps.filter((z) => z.t > 0);
    for (const m of this.gems) { m.t += dt; const p = this.p; if (m.t > 0.7) { m.x += Math.sign(p.x - m.x) * Math.min(Math.abs(p.x - m.x), 150 * dt); m.y += (p.y + 40 - m.y) * dt * 3; } else m.y += 40 * dt; if (m.t > 0.5 && Math.abs(m.x - p.x) < 20 && Math.abs(m.y - p.y - 40) < 45 && p.st !== 'dead') { m.gone = true; this.stone(s); } } this.gems = this.gems.filter((m) => !m.gone);
  }
  /** The player. */
  move(dt, pad, s) {
    const p = this.p, d = pad.down, h = pad.hit, dir = (d.right ? 1 : 0) - (d.left ? 1 : 0), owl = p.beast === 'owl'; p.t += dt; p.inv -= dt; p.wait -= dt;
    const left = this.cam + 18, right = this.cam + W - 18, big = !!p.beast, speed = big ? 118 : 88;
    const blow = (n) => { p.st = n; p.t = 0; p.did = new Set(); p.shot = false; if (dir) p.face = dir; s.sfx('swish'); };
    const again = () => { p.st = 'free'; p.t = 0; };
    if (p.st === 'dead') { p.vy -= 700 * dt; p.x += p.vx * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y === 0) p.vx = 0; if (p.t > 1.5) { if (--this.lives > 0) this.stand(); else this.lost(); } return; }
    if (p.st === 'fall' || p.st === 'hurt') { p.vy -= 700 * dt; p.y += p.vy * dt; const floor = owl ? 20 : 0; if (p.y <= floor) { p.y = floor; p.vy = 0; if (p.st === 'fall') p.vx *= 0.8; } p.x = clamp(p.x + p.vx * dt, left, right); if (p.t > (p.st === 'fall' ? 0.95 : 0.3) && (p.y <= floor || owl)) again(); return; }
    if (p.st === 'power') { if (p.t > 0.75) again(); return; }
    if (owl) {
      const up = (d.up || d.c ? 1 : 0) - (d.down ? 1 : 0);
      if (p.st === 'free' || p.st === 'dart') { p.x += dir * 140 * dt; p.y += up * 125 * dt; if (dir && p.st === 'free') p.face = dir; if (h.a && (p.st === 'free' || p.t > 0.16)) { p.st = 'dart'; p.t = 0; s.sfx('dart'); this.shots.push({ k: 'dart', mine: true, x: p.x + p.face * 26, y: p.y + 62, vx: p.face * 330, vy: 0, dmg: 1, r: 7, life: 1.1 }); } else if (h.b && p.wait <= 0) { blow('dive'); p.wait = 0.75; p.inv = Math.max(p.inv, 0.45); } else if (p.st === 'dart' && p.t > 0.24) again(); }
      else if (p.st === 'dive') { p.x += p.face * 330 * dt; p.y += (up * 150 - 20) * dt; if (p.t > BLOWS.dive.dur) again(); }
      p.y = clamp(p.y, 0, 146);
    } else {
      const air = p.y > 0 || p.vy > 0;
      if (p.st === 'free' || p.st === 'crouch') {
        p.st = !air && d.down ? 'crouch' : 'free';
        if (h.c || (h.up && !air)) { if (!air) { p.vy = big ? 345 : 315; p.vx = dir * speed * 1.1; s.sfx('jump'); p.st = 'free'; } }
        if (h.a && air || h.b && air) blow('jkick');
        else if (h.a && p.st === 'crouch') blow('cpunch');
        else if (h.a) { if (p.beast === 'stag') { blow('bolt'); } else blow(p.combo > 0 ? 'punch2' : 'punch'); p.combo = p.combo > 0 ? 0 : 0.5; }
        else if (h.b) { if (p.beast === 'boar') { if (p.wait <= 0) { blow('charge'); p.wait = 0.9; p.inv = Math.max(p.inv, 0.5); s.sfx('growl'); } } else if (p.beast === 'stag') { if (p.wait <= 0) { blow('storm'); p.wait = 1.7; } } else blow('kick'); }
      }
      if (p.combo > 0 && p.st === 'free') p.combo -= dt;
      if (p.st === 'free') { if (!air) { p.vx = dir * speed; if (dir) p.face = dir; } else if (dir) p.vx = clamp(p.vx + dir * 380 * dt, -speed * 1.15, speed * 1.15); } else if (p.st === 'charge') p.vx = p.face * 310; else if (!air) p.vx = 0;
      if (p.st === 'bolt') { if (p.t > 0.11 && !p.shot) { p.shot = true; s.sfx('bolt'); this.zap(p.x + p.face * 26, p.y + 64, p.face, 1.5); } if (p.t > 0.27) again(); }
      if (p.st === 'storm') { if (p.t > 0.25 && !p.shot) { p.shot = true; s.sfx('thunder'); this.flash = 0.12; this.shake = 0.3; for (const o of [50, 105, 160]) { const x = p.x + p.face * o; this.zaps.push({ x0: x + rnd(-20, 20), y0: -10, x1: x, y1: GROUND, t: 0.24 }); this.bits.add(x, GROUND, 8, { c: MOONY, v: 120 }); for (const f of this.foes) if (Math.abs(f.x - x) < 30 + FOES[f.k].w) this.harm(f, 2.2, p.face, true); } } if (p.t > 0.55) again(); }
      const b = BLOWS[p.st]; if (b && p.t > b.dur) again();
      p.x += p.vx * dt; if (air) { p.vy -= 860 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; s.sfx('land', 0.5); if (p.st === 'jkick') again(); } }
    }
    p.x = clamp(p.x, left, right); p.step += (owl ? 1 : Math.abs(p.vx) / 88) * dt;
    const b = BLOWS[p.st]; if (b && p.t >= b.on && p.t <= b.off) for (const f of this.foes) { if (p.did.has(f) || !this.hits(p.x - p.face * 8, p.x + p.face * b.x * (big ? 1.12 : 1), p.y + b.y0, p.y + b.y1 * (big ? 1.2 : 1), f)) continue; p.did.add(f); this.harm(f, b.dmg * (big ? 1.5 : 1 + p.stones * 0.35), p.face, b.big); }
  }
  /** Is a foe within this box? */
  hits(x0, x1, y0, y1, f) { const k = FOES[f.k], u = f.y + (k.up || 0); return !f.dying && !f.hidden && f.x + k.w > Math.min(x0, x1) && f.x - k.w < Math.max(x0, x1) && u + k.h > y0 && u < y1; }
  /** Lightning from the antlers: everything in its way at once. */
  zap(x, y, face, dmg) { let end = x + face * 230; const row = this.foes.filter((f) => this.hits(x, end, y - 26, y + 12, f)); for (const f of row) { this.harm(f, dmg, face, dmg > 1.6); if (FOES[f.k].boss) end = f.x; } this.zaps.push({ x0: x - this.cam, y0: GROUND - y, x1: end - this.cam, y1: GROUND - y + rnd(-6, 6), t: 0.12 }); }
  harm(f, dmg, dir, big) {
    if (f.dying) return; const k = FOES[f.k], s = this.s; f.hp -= dmg; f.lit = 0.09; this.freeze = big ? 0.055 : 0.035; const u = f.y + (k.up || 0) + k.h * 0.6; this.bits.add(f.x - dir * k.w * 0.6, GROUND - u, big ? 10 : 6, { c: BLOOD, v: 130, up: 20, life: 0.3 });
    if (f.hp > 0) { s.sfx(big ? 'smack' : 'hit'); if (!k.boss) { f.st = 'hurt'; f.t = 0; f.vx = dir * (big ? 150 : 70); } return; }
    f.dying = true; f.st = 'fall'; f.t = 0; f.vx = dir * 150; f.vy = 170; this.score += k.pts * (this.p.beast ? 2 : 1); this.bits.say(k.pts * (this.p.beast ? 2 : 1), f.x, GROUND - u - 20); s.sfx(k.boss ? 'smack' : 'die');
    if (f.k === 'hare') { s.sfx('gem'); this.gems.push({ x: f.x, y: 20, t: 0 }); this.bits.add(f.x, GROUND - 20, 30, { c: MOONY, v: 150 }); f.gone = true; }
    if (k.boss) { this.shake = 1.6; this.shots = []; for (const o of this.foes) if (o !== f && !o.dying) this.harm(o, 99, 1, true); }
  }
  /** The player is hit. */
  ouch(dmg, dir) { const p = this.p; if (p.inv > 0 || p.st === 'dead' || p.st === 'fall' || p.st === 'power') return false; p.hp -= dmg; const down = dmg > 1 || p.y > 4 && p.beast !== 'owl'; p.st = p.hp <= 0 ? 'dead' : down ? 'fall' : 'hurt'; p.t = 0; p.inv = down ? 1.8 : 1.1; p.vx = dir * (down ? 130 : 60); p.vy = p.st === 'hurt' ? 0 : 190; if (p.hp <= 0) p.hp = 0; this.freeze = 0.06; this.shake = 0.15; this.s.sfx(p.hp ? 'ouch' : 'die'); this.bits.add(p.x, GROUND - p.y - 50, 10, { c: ['#fff', '#ff5a6a', '#c8a8ff'], v: 120 }); return true; }
  stone(s) { const p = this.p; p.stones++; this.score += 500; if (p.stones >= 3) { this.phase = 'shift'; this.pt = 0; s.stop(); s.sfx('change'); return; } s.sfx('change'); p.st = 'power'; p.t = 0; p.y = 0; p.vy = 0; p.inv = 2; p.hp = Math.min(HP, p.hp + 3); this.flash = 0.15; this.bits.say(p.stones === 1 ? 'STRONGER' : 'ALMOST THERE', p.x, GROUND - 100, '#cfe4ff'); this.bits.add(p.x, GROUND - 40, 40, { c: MOONY, v: 160, g: -60, life: 0.8 }); }
  // ------------------------------------------------------------------ what comes next
  scene(dt, s) {
    const l = this.level, p = this.p, w = l.waves[this.wave];
    if (this.phase === 'walk') {
      if (!this.locked) { const to = w ? w.at : l.end; this.cam = Math.max(this.cam, Math.min(to, p.x - 150)); if (this.cam >= to) { this.locked = true; this.wt = 0; if (w) this.queue = w.who.split(' ').map((q) => ({ k: LETTER[q[0]], side: q[1] === '>' ? 1 : -1, at: +q.slice(2) })); else { this.phase = 'boss'; this.pt = 0; s.stop(); s.play(songs.boss); s.sfx('roar'); this.call(l.boss, 1); } } }
      else {
        this.wt += dt; const ready = this.queue.filter((q) => q.at <= this.wt && this.foes.length < 5); for (const q of ready) this.call(q.k, q.side); this.queue = this.queue.filter((q) => !ready.includes(q));
        const need = w.stone && p.stones < w.stone && !p.beast, busy = this.queue.length || this.foes.some((f) => f.k !== 'hare');
        if (need && !this.gems.length && !this.foes.some((f) => f.k === 'hare') && this.wt > 1.8 && (this.hareIn -= dt) <= 0) { this.call('hare', pickOne([-1, 1])); this.hareIn = busy ? 4 : 1.2; }
        if (!need && !busy && !this.gems.length) { this.locked = false; this.wave++; this.goT = 0; this.hareIn = 0; s.sfx('go'); }
      }
    }
    this.goT = (this.goT ?? 9) + dt;
  }
  call(k, side) { const d = FOES[k]; const f = { k, x: side > 0 ? this.cam + W + 26 : this.cam - 26, y: 0, vx: 0, vy: 0, face: -side, st: 'walk', t: 0, a: rnd(5), hp: d.hp * (d.boss ? 1 : 1 + this.no * 0.25), next: rnd(0.4, 1.2) }; if (k === 'bat') f.y = rnd(50, 95); if (k === 'moth') { f.y = 60; } if (d.boss) { f.full = f.hp; f.next = 2; f.x = this.cam + W + 60; } this.foes.push(f); return f; }
  shoot(k, x, y, vx, vy, o = {}) { this.shots.push({ k, x, y, vx, vy, g: 0, r: 8, dmg: 1, life: 4, ...o }); }
  // ------------------------------------------------------------------ foes
  think(f, dt, s) {
    const k = FOES[f.k], p = this.p, dx = p.x - f.x, near = Math.abs(dx), to = Math.sign(dx) || 1; f.t += dt; f.a += dt; f.lit = (f.lit || 0) - dt; f.next -= dt;
    if (f.dying) { if (k.boss) { if (Math.floor(f.t * 9) !== Math.floor((f.t - dt) * 9)) { this.bits.add(f.x + rnd(-40, 40), GROUND - f.y - rnd(20, 110), 14, { c: ['#fff', '#ffd84a', '#ff7a3a', ...SMOKE], v: 160 }); s.sfx('hit'); } if (f.k === 'moth') f.y = Math.max(0, f.y - 30 * dt); if (f.t > 2) { f.gone = true; s.sfx('thunder'); this.phase = 'clear'; this.pt = 0; } return; } f.vy -= 640 * dt; f.x += f.vx * dt; f.y = Math.max(0, f.y + f.vy * dt); if (f.y === 0) f.vx *= 0.86; if (f.t > 0.75) { f.gone = true; this.bits.add(f.x, GROUND - 14, 16, { c: SMOKE, v: 70, g: -90, life: 0.7 }); } return; }
    if (k.boss) { this[f.k](f, dt, s, { dx, near, to }); if (near < k.w + 14 && p.y < k.h + (k.up || 0) + f.y - 14 && p.y + 80 > f.y + (k.up || 0) && f.st !== 'gone') this.ouch(1, -(Math.sign(f.x - p.x) || 1)); f.x = clamp(f.x, this.cam + 40, this.cam + W + 60); return; }
    if (f.k === 'hare') { f.face = f.vx >= 0 ? 1 : -1; f.vx ||= (f.x > this.cam + W / 2 ? -1 : 1) * k.sp; f.x += f.vx * dt; if (f.x < this.cam - 50 || f.x > this.cam + W + 50) f.gone = true; if (rnd() < 0.3) this.bits.add(f.x, GROUND - 20, 1, { c: MOONY, v: 20, g: -20 }); return; }
    if (f.st === 'hurt') { f.x += f.vx * dt; f.vx *= 0.92; if (f.t > 0.34) { f.st = 'walk'; f.t = 0; f.next = Math.max(f.next, 0.25); } return; }
    if (f.k === 'hound') {
      if (f.st === 'walk') { f.face = f.dir ??= to; f.x += f.dir * k.sp * dt; if (near < 88 && Math.sign(dx) === f.dir) { f.st = 'leap'; f.t = 0; f.vy = 205; s.sfx('growl'); } if ((f.x - this.cam - W / 2) * f.dir > W / 2 + 30) f.dir = -f.dir; }
      else { f.vy -= 640 * dt; f.x += f.dir * 190 * dt; f.y += f.vy * dt; if (f.y <= 0) { f.y = 0; f.st = 'walk'; f.t = 0; } }
      if (near < 32 && Math.abs(p.y - f.y) < 40) this.ouch(1, f.dir); return;
    }
    if (f.k === 'bat') { f.dir ??= to; f.face = f.dir; f.x += f.dir * k.sp * dt; f.base ??= f.y; if (f.st === 'walk') { f.y = f.base + Math.sin(f.a * 5) * 8; if (near < 80 && f.next < 0) { f.st = 'swoop'; f.t = 0; } } else { f.y = f.base - Math.sin(Math.min(1, f.t / 1.1) * Math.PI) * (f.base - 22 - p.y * 0.7); if (f.t > 1.1) { f.st = 'walk'; f.next = rnd(1, 2); } } if ((f.x - this.cam - W / 2) * f.dir > W / 2 + 20) f.dir = -f.dir; if (near < 20 && Math.abs(p.y + (p.st === 'crouch' || p.st === 'cpunch' ? 14 : 45) - f.y - 25) < (p.st === 'crouch' ? 18 : 42)) this.ouch(1, f.dir); return; }
    // those who walk
    const range = k.reach, foul = this.foes.filter((o) => o !== f && o.st === 'blow').length;
    if (f.st === 'walk') {
      f.face = to; const want = f.next > 0 && near < range + 40 ? range + 34 : range - 8, off = near - want; f.vx = Math.abs(off) < 5 ? 0 : Math.sign(off) * to * k.sp * (off < 0 ? 0.7 : 1); f.x += f.vx * dt;
      for (const o of this.foes) if (o !== f && !o.dying && Math.abs(o.x - f.x) < 22 && o.st === 'walk' && o.k !== 'hound' && o.k !== 'bat' && o.k !== 'hare') f.x += (f.x > o.x || (f.x === o.x && f.a > o.a) ? 1 : -1) * 22 * dt;
      if (f.next <= 0 && foul < 2 && Math.abs(f.x - this.cam - W / 2) < W / 2 - 6) { if (near < range + 4) { f.st = 'blow'; f.t = 0; f.did = false; f.two = rnd() < 0.4; } else if (k.throws && near > 100 && rnd() < dt * 0.9) { f.st = 'throw'; f.t = 0; f.did = false; } else if (k.leaps && near > 70 && near < 170 && rnd() < dt * 1.1) { f.st = 'leap'; f.t = 0; f.vy = 285; f.vx = dx / 0.8; s.sfx('jump'); } }
    } else if (f.st === 'blow') { if (!f.did && f.t > k.wind) { f.did = true; s.sfx('swish'); if ((p.x - f.x) * f.face > -8 && Math.abs(p.x - f.x) < range + 10 && p.y < 48 && !(p.st === 'crouch' && f.k === 'monk')) this.ouch(k.dmg, f.face); } if (f.t > k.wind + 0.3) { f.st = 'walk'; f.t = 0; f.next = rnd(0.7, 1.7) / (1 + this.no * 0.2); } }
    else if (f.st === 'throw') { if (!f.did && f.t > 0.4) { f.did = true; s.sfx('dart'); this.shoot('flame', f.x + f.face * 24, f.y + 62, f.face * 135, 60, { g: -150, r: 7 }); } if (f.t > 0.75) { f.st = 'walk'; f.next = rnd(1.2, 2.4); } }
    else if (f.st === 'leap') { f.vy -= 700 * dt; f.y += f.vy * dt; f.x += f.vx * dt; if (f.y <= 0) { f.y = 0; f.st = 'blow'; f.t = k.wind; f.did = true; this.shake = 0.2; s.sfx('smack'); this.bits.add(f.x, GROUND, 14, { c: ['#9a8a6a', '#5a4a3a'], v: 90 }); if (Math.abs(p.x - f.x) < 46 && p.y < 26) this.ouch(k.dmg, Math.sign(p.x - f.x) || 1); } }
  }
  /** She sits in the churchyard's wet corner and throws the churchyard. */
  marsh(f, dt, s, { near }) {
    f.face = -1; const home = this.cam + W - 84 + Math.sin(f.a * 0.8) * 34; f.x += clamp(home - f.x, -60 * dt, 60 * dt); const mad = f.hp < f.full * 0.45;
    if (f.st === 'throw') { const n = Math.floor((f.t - 0.35) / 0.16); if (n >= 0 && n < f.many && n !== f.last) { f.last = n; s.sfx('swish'); this.shoot('mud', f.x - 36, f.y + 96, -(Math.abs(this.p.x - f.x) * rnd(0.8, 1.15) + (n - 1) * 34), 165, { g: -330, r: 10 }); } if (f.t > 0.35 + f.many * 0.16 + 0.3) { f.st = 'walk'; f.next = rnd(0.7, 1.4) * (mad ? 0.6 : 1); } }
    else if (f.st === 'slam') { if (!f.did && f.t > 0.4) { f.did = true; s.sfx('smack'); this.shake = 0.3; for (const v of [-90, -160]) this.shoot('mud', f.x - 40, 14, v, 0, { r: 9, roll: true }); } if (f.t > 0.8) { f.st = 'walk'; f.next = 0.9; } }
    else if (f.next <= 0 && f.x < this.cam + W - 30) { f.t = 0; f.did = false; f.last = -1; if (near < 90 && rnd() < 0.6 || rnd() < 0.25) f.st = 'slam'; else { f.st = 'throw'; f.many = mad ? 5 : 3; } if (rnd() < 0.3 && this.foes.length < 3) this.call(pickOne(['bat', 'mire', 'hound']), -1); }
  }
  /** She flies, and what falls from her wings burns. */
  moth(f, dt, s, { dx, to }) {
    const p = this.p, mad = f.hp < f.full * 0.45; if (f.st !== 'swoop') f.face = to;
    if (f.st === 'walk') { f.home ??= 1; const hx = this.cam + W / 2 + f.home * 120, hy = 34 + Math.sin(f.a * 1.7) * 30; f.x += clamp((hx - f.x) * 2, -130, 130) * dt; f.y += clamp((hy - f.y) * 3, -90, 90) * dt; if (f.next <= 0 && Math.abs(hx - f.x) < 60) { f.t = 0; f.did = 0; f.st = pickOne(mad ? ['dust', 'swoop', 'ring'] : ['dust', 'swoop', 'dust']); if (f.st === 'swoop') { f.aim = clamp(p.y - 20, 0, 70); f.vx = Math.sign(dx) * 250; f.face = Math.sign(dx); s.sfx('growl'); } } }
    else if (f.st === 'dust') { if (Math.floor(f.t / 0.2) > f.did && f.did < (mad ? 7 : 5)) { f.did++; s.sfx('dart', 0.7); const a = Math.atan2(p.y + 50 - f.y - 80, dx) + rnd(-0.3, 0.3); this.shoot('dust', f.x + f.face * 20, f.y + 80, Math.cos(a) * 120, Math.sin(a) * 120, { r: 8 }); } if (f.t > 1.7) { f.st = 'walk'; f.next = rnd(0.5, 1.1); } }
    else if (f.st === 'ring') { if (f.t > 0.5 && !f.did) { f.did = 1; s.sfx('fire'); for (let i = 0; i < 10; i++) this.shoot('dust', f.x, f.y + 80, Math.cos(i * 0.628) * 105, Math.sin(i * 0.628) * 105, { r: 8 }); } if (f.t > 1.3) { f.st = 'walk'; f.next = 0.9; } }
    else { if (f.t > 0.4) { f.x += f.vx * dt; f.y += (f.aim - f.y) * 4 * dt; } if (f.t > 1.35) { f.st = 'walk'; f.home = -f.home; f.next = rnd(0.5, 1); } if (Math.abs(f.x - this.cam - W / 2) > W / 2 - 42 && f.t > 0.6) { f.t = 2; } }
  }
  /** The Moon Thief: kicks, moonballs, and never quite where you hit him. */
  thief(f, dt, s, { dx, near, to }) {
    const p = this.p, mad = f.hp < f.full * 0.5; if (f.st === 'walk') {
      f.face = to; const v = near > 70 ? 74 : near < 44 ? -50 : 0; f.vx = v * to; f.x += f.vx * dt;
      if (f.next <= 0 && f.x < this.cam + W - 16) { f.t = 0; f.did = 0; f.st = near < 84 ? pickOne(['kick', 'kick', 'away', 'leap']) : pickOne(mad ? ['ball', 'fan', 'leap', 'away'] : ['ball', 'ball', 'leap']); if (f.st === 'leap') { f.vy = 330; f.vx = clamp(dx / 0.9, -230, 230); s.sfx('jump'); } if (f.st === 'away') s.sfx('change', 0.5); }
    } else if (f.st === 'kick') { if (!f.did && f.t > 0.28) { f.did = 1; s.sfx('swish'); if (dx * f.face > -10 && near < 78 && p.y < 60) this.ouch(2, f.face); } if (f.t > 0.62) { f.st = 'walk'; f.next = rnd(0.4, 0.9); } }
    else if (f.st === 'ball' || f.st === 'fan') { if (!f.did && f.t > 0.42) { f.did = 1; s.sfx('fire', 0.6); if (f.st === 'ball') for (const vy of mad ? [0, 70] : [0]) this.shoot('moon', f.x + f.face * 40, rnd() < 0.5 ? 26 : 74, f.face * 185, vy, { r: 11, g: vy ? -120 : 0 }); else for (const a of [-0.2, 0.15, 0.5]) this.shoot('moon', f.x + f.face * 30, 40, f.face * Math.cos(a) * 170, Math.sin(a) * 170, { r: 9 }); } if (f.t > 0.85) { f.st = 'walk'; f.next = rnd(0.5, 1.2); } }
    else if (f.st === 'leap') { f.vy -= 720 * dt; f.y += f.vy * dt; f.x += f.vx * dt; if (f.y <= 0) { f.y = 0; f.st = 'walk'; f.next = 0.35; this.shake = 0.15; s.sfx('land'); } }
    else if (f.st === 'away') { f.hidden = f.t > 0.25; if (f.t > 0.75) { f.hidden = false; f.x = clamp(p.x + (p.x > this.cam + W / 2 ? -1 : 1) * 120, this.cam + 46, this.cam + W - 46); f.face = Math.sign(p.x - f.x); f.st = pickOne(['kick', 'ball']); f.t = 0; f.did = 0; this.bits.add(f.x, GROUND - 60, 30, { c: MOONY, v: 120, g: 0 }); } else if (rnd() < 0.5) this.bits.add(f.x, GROUND - rnd(110), 2, { c: MOONY, v: 60, g: 0 }); }
  }
  fly(dt) {
    const p = this.p; for (const o of this.shots) {
      o.life -= dt; o.vy += (o.g || 0) * dt; o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.mine) { for (const f of this.foes) if (!o.gone && this.hits(o.x - o.r, o.x + o.r, o.y - o.r, o.y + o.r, f)) { this.harm(f, o.dmg, Math.sign(o.vx), false); o.gone = true; } }
      else { const lo = p.st === 'crouch' || p.st === 'cpunch' ? 46 : 78, up = p.beast === 'owl' ? 14 : 0; if (Math.abs(o.x - p.x) < 12 + o.r && o.y > p.y + up - o.r && o.y < p.y + up + lo + o.r && this.ouch(o.dmg, Math.sign(o.vx) || 1)) o.gone = true;
        const b = BLOWS[p.st]; if (b && p.t >= b.on && p.t <= b.off && o.k !== 'moon' && (o.x - p.x) * p.face > 0 && Math.abs(o.x - p.x) < b.x + 6 && o.y > p.y + b.y0 - 8 && o.y < p.y + b.y1 + 8) { o.gone = true; this.score += 20; this.bits.add(o.x, GROUND - o.y, 8, { c: BLOOD }); this.s.sfx('hit', 0.6); } }
      if (o.y < 5 && o.g) { o.gone = true; this.bits.add(o.x, GROUND - 4, 8, { c: o.k === 'mud' ? ['#6a5a3a', '#3a3222', '#8a8a4a'] : ['#ffd84a', '#ff7a3a'], v: 70 }); }
      if (o.life <= 0 || Math.abs(o.x - this.cam - W / 2) > W / 2 + 40) o.gone = true;
    } this.shots = this.shots.filter((o) => !o.gone);
  }
  // ------------------------------------------------------------------ between
  /** The third stone: the change itself. */
  shift(dt, s) { const p = this.p; if (this.pt > 2.0 && !p.beast) { p.beast = this.level.beast; s.sfx('roar'); this.flash = 0.2; } if (this.pt > 3.7) { this.phase = 'walk'; Object.assign(p, { st: 'free', t: 0, hp: HP, inv: 2.5, vy: 0, y: p.beast === 'owl' ? 50 : 0 }); for (const f of [...this.foes]) if (f.k !== 'hare') this.harm(f, 99, 1, true); this.shots = []; } }
  /** A guardian is down: the thief takes the light, and the way opens. */
  clear(dt, s) {
    this.bits.update(dt); const p = this.p, last = this.no === LEVELS.length - 1; if (this.pt - dt < 0.05) { s.stop(); s.sfx('check'); this.score += p.hp * 500; p.st = 'free'; p.vx = 0; } p.y = Math.max(0, p.y - 80 * dt);
    if (!last && this.pt > 2 && this.pt - dt <= 2) s.sfx('roar', 0.6); if (!last && this.pt > 3.1 && p.beast) { p.beast = null; p.stones = 0; s.sfx('change'); this.bits.add(p.x, GROUND - 50, 60, { c: MOONY, v: 200, g: -100, life: 1 }); }
    if (this.pt > 5.6) { if (last) { s.play(songs.moonEnd); this.won(); } else { const l = this.lives; this.enter(this.no + 1); this.lives = l; } }
  }
  // ------------------------------------------------------------------ playing itself
  bot(dt) {
    const p = this.p, owl = p.beast === 'owl'; this.think2 = (this.think2 || 0) - dt; if (p.st === 'power') return {};
    const foes = this.foes.filter((f) => !f.dying && !f.hidden), hare = foes.find((f) => f.k === 'hare'), t = hare && Math.abs(hare.x - p.x) < 130 ? hare : foes.filter((f) => f !== hare).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; const o = {};
    if (!t) { if (!this.locked) o.right = true; return o; }
    const k = FOES[t.k], dx = t.x - p.x, near = Math.abs(dx) - k.w, beat = this.think2 <= 0, side = dx > 0 ? 'right' : 'left', back = dx > 0 ? 'left' : 'right', shot = this.shots.find((q) => !q.mine && Math.abs(q.x - p.x) < 70 && (q.x - p.x) * q.vx < 0), hit = (b, w = 0.16) => { if (beat) { o[b] = true; this.think2 = w; } };
    if (owl) { const want = clamp(t.y + (k.up || 0) + k.h / 2 - 62, 0, 140); if (p.y < want - 6) o.up = true; else if (p.y > want + 6) o.down = true; if (near < 90) o[back] = true; else if (near > 170) o[side] = true; if (Math.sign(dx) !== p.face && near > 20) { o[side] = true; o[back] = false; } if (shot) o[shot.y > p.y + 60 ? 'down' : 'up'] = true; hit(p.wait <= 0 && near < 130 && rnd() < 0.3 ? 'b' : 'a', 0.17); return o; }
    if (Math.sign(dx) !== p.face) o[side] = true; const far = p.beast === 'stag' ? 150 : 34; if (near > far) o[side] = true; else if (near < 4) o[back] = true;
    if (shot && p.y === 0 && beat && shot.y < 50) { o.c = true; this.think2 = 0.2; return o; } if (p.y > 0) { if (near < 40) o.b = true; return o; }
    if (near < far + 8) { if (t.k === 'bat' && t.y > 60) return near < 30 ? {} : o; if (t.k === 'hound' || t.k === 'hare') hit('b', 0.2); else if (p.beast && p.wait <= 0) hit('b'); else hit(rnd() < 0.3 && !p.beast ? 'b' : 'a', 0.14); } else if (p.beast === 'boar' && near < 140 && p.wait <= 0) hit('b');
    return o;
  }
  // ------------------------------------------------------------------ drawing
  paint(g) {
    const l = this.level, p = this.p, sh = this.shake > 0 ? Math.round(rnd(-2, 2)) : 0; if (this.phase === 'shift') { this.paintShift(g); return; } g.save(); g.translate(0, sh);
    sky(g, l.sky, 250); if (l.moon) { const [x, y, r] = l.moon; for (const [k, a] of [[1.9, 0.08], [1.5, 0.12], [1.2, 0.16]]) { g.globalAlpha = a; disc(g, x, y, r * k, '#cfd8ff'); } g.globalAlpha = 1; disc(g, x, y, r, '#eef0ff'); disc(g, x - r * 0.3, y - r * 0.2, r * 0.22, '#cfd4ee'); disc(g, x + r * 0.35, y + r * 0.3, r * 0.3, '#d4d8f0'); disc(g, x + r * 0.1, y - r * 0.55, r * 0.13, '#cfd4ee'); }
    for (const [u, foot, k, y] of l.layers) strip(g, PICS.get(u), foot, this.cam * k, y);
    if (l.flies) for (let i = 0; i < 14; i++) { const x = ((i * 71 - this.cam * (0.6 + (i % 3) * 0.2)) % (W + 20) + W + 20) % (W + 20), y = 120 + ((i * 37) % 110) + Math.sin(this.clock * 1.3 + i) * 12; if ((this.clock * 0.8 + i * 0.37) % 1 < 0.7) { g.fillStyle = 'rgba(180,255,140,.35)'; g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = '#eaffb0'; g.fillRect(x, y, 2, 2); } }
    if (l.bubbles) for (let i = 0; i < 16; i++) { const x = ((i * 83 - this.cam * 0.8) % (W + 20) + W + 20) % (W + 20) + Math.sin(this.clock * 2 + i) * 4, y = 260 - ((this.clock * (18 + (i % 4) * 6) + i * 47) % 270), r = 1 + (i % 3); g.fillStyle = 'rgba(210,240,255,.65)'; g.fillRect(x, y, r, 1); g.fillRect(x - 1, y + 1, 1, r); g.fillRect(x + r, y + 1, 1, r); g.fillRect(x, y + r + 1, r, 1); }
    for (const m of this.gems) this.gem(g, m.x - this.cam, GROUND - m.y, m.t);
    for (const f of [...this.foes].sort((a, b) => (FOES[b.k].boss ? 1 : 0) - (FOES[a.k].boss ? 1 : 0))) this.foe(g, f); this.hero(g); if (this.phase === 'clear' && this.no < 2 && this.pt > 1.4 && this.pt < 4.6) this.steal(g);
    for (const o of this.shots) this.shot(g, o);
    for (const z of this.zaps) { const c = z.y0 === -10 ? this.cam : 0; jag(g, z.x0 - c, z.y0, z.x1 - c, z.y1, '#6a9aff', 5); jag(g, z.x0 - c, z.y0, z.x1 - c, z.y1, '#ffffff', 2, 6); }
    this.bits.draw(g, this.cam);
    for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(${l.mist},.07)`; g.fillRect(0, 236 + i * 9 + Math.sin(this.clock * 0.7 + i * 2) * 3, W, 26); }
    if (this.flash > 0) { g.fillStyle = `rgba(230,236,255,${Math.min(0.8, this.flash * 4)})`; g.fillRect(0, 0, W, H); } g.restore(); this.panel(g);
  }
  shade(g, x, y, w) { g.fillStyle = 'rgba(4,2,20,.34)'; const k = clamp(1 - y / 200, 0.4, 1); g.fillRect(Math.round(x - w * k), GROUND - 1, Math.round(w * 2 * k), 3); g.fillRect(Math.round(x - w * k * 0.7), GROUND - 2, Math.round(w * 1.4 * k), 5); }
  hero(g) {
    const p = this.p; if (p.inv > 0 && p.st !== 'fall' && p.st !== 'power' && Math.floor(this.clock * 24) % 2 && this.phase !== 'clear') return; const who = p.beast || `hero${Math.min(2, p.stones)}`, m = FRAMES[who], at = (n, d) => m[n][Math.min(m[n].length - 1, Math.floor((p.t / d) * m[n].length))], cyc = (n, r, t = p.step) => m[n][Math.floor(t * r) % m[n].length]; let f;
    if (p.st === 'dead' || p.st === 'fall') { const n = m.fall; f = p.y > 6 || p.t < 0.2 ? n[Math.min(1, Math.floor(p.t / 0.18))] : n[n.length - 1]; if (p.st === 'fall' && p.t > 0.72 && m.crouch) f = m.crouch[0]; } else if (p.st === 'hurt') f = at('hurt', 0.3); else if (p.st === 'power') f = cyc('change', 12, p.t);
    else if (p.beast === 'owl') f = p.st === 'dive' ? at('kick', 0.42) : p.st === 'dart' ? at('punch', 0.24) : Math.abs(p.vx) > 0 ? cyc('walk', 11) : cyc('idle', 10, this.clock); else if (p.st === 'charge') f = cyc('charge', 14, p.t); else if (p.st === 'bolt') f = at('punch', 0.27); else if (p.st === 'storm') f = m.special[p.t < 0.22 ? 0 : 1]; else if (BLOWS[p.st]) f = at(p.st, BLOWS[p.st].dur);
    else if (p.y > 0) f = m.jump[p.vy > 0 ? 0 : 1]; else if (p.st === 'crouch') f = m.crouch[0]; else f = Math.abs(p.vx) > 4 ? cyc('walk', p.beast ? 11 : 12) : cyc('idle', 5, this.clock);
    const x = p.x - this.cam; this.shade(g, x, p.y, p.beast ? 22 : 17); if (p.st === 'charge' || p.st === 'dive') for (const q of [30, 15]) { g.globalAlpha = 0.3; sprite(g, flat(sheet, '#9a7aff'), f, x - p.face * q, GROUND - p.y, p.face < 0); g.globalAlpha = 1; }
    sprite(g, p.st === 'power' && Math.floor(p.t * 14) % 2 ? flat(sheet, '#e8f0ff') : sheet, f, x, GROUND - p.y, p.face < 0);
  }
  foe(g, f) {
    if (f.hidden) return; const m = FRAMES[f.k], k = FOES[f.k], at = (n, d) => m[n][Math.min(m[n].length - 1, Math.floor((f.t / d) * m[n].length))], cyc = (n, r) => m[n][Math.floor(f.a * r) % m[n].length], x = f.x - this.cam; let q;
    if (f.k === 'hare') q = cyc('run', 14); else if (f.k === 'hound') q = f.dying ? m.fall[0] : f.st === 'hurt' ? m.hurt[0] : f.st === 'leap' ? m.bite[f.t < 0.2 ? 0 : 1] : cyc('run', 14); else if (f.k === 'bat') q = cyc('fly', 12);
    else if (f.k === 'marsh') q = f.dying ? at('fall', 1.6) : f.st === 'throw' ? m.throw[f.t < 0.3 ? 0 : 1 + (Math.floor(f.t * 7) % 2)] : f.st === 'slam' ? at('throw', 0.6) : f.lit > 0 ? m.hurt[0] : cyc('idle', 5); else if (f.k === 'moth') q = f.dying ? m.hurt[0] : f.st === 'dust' || f.st === 'ring' ? m.dust[Math.floor(f.a * 9) % 2] : cyc('fly', 13);
    else if (f.dying) q = k.boss ? m.fall[Math.min(2, Math.floor(f.t / 0.5))] : f.y > 4 || f.t < 0.15 ? m.fall[Math.min(1, Math.floor(f.t / 0.16))] : m.fall[2]; else if (f.st === 'hurt') q = at('hurt', 0.34);
    else if (f.st === 'blow') { const n = m[f.two ? 'punch2' : 'punch']; q = n[f.t < k.wind * 0.8 ? 0 : f.t < k.wind + 0.12 ? 1 : 2]; } else if (f.st === 'throw') q = m.punch[f.t < 0.36 ? 0 : 1]; else if (f.st === 'leap') q = f.k === 'thief' ? m.punch2[1] : m.punch2[0]; else if (f.st === 'kick') { q = m.punch2[f.t < 0.24 ? 0 : f.t < 0.45 ? 1 : 2]; } else if (f.st === 'ball' || f.st === 'fan') q = m.special[f.t < 0.38 ? 0 : 1]; else if (f.st === 'away') q = m.special[0]; else q = Math.abs(f.vx) > 4 ? cyc('walk', 9) : cyc('idle', 5);
    this.shade(g, x, f.y, k.w * 1.2); if (f.dying && k.boss && Math.floor(f.t * 16) % 2) { sprite(g, flat(sheet, '#ffffff'), q, x, GROUND - f.y, f.face < 0); return; } if (f.st === 'blow' && f.t < k.wind && Math.floor(f.t * 18) % 3 === 0) { sprite(g, flat(sheet, '#ffb0a0'), q, x, GROUND - f.y, f.face < 0); return; }
    if (f.k === 'hare') for (const [w, a] of [[26, 0.14], [18, 0.2]]) { g.globalAlpha = a; disc(g, x, GROUND - 18, w + Math.sin(f.a * 9) * 2, '#cfe4ff'); g.globalAlpha = 1; } sprite(g, sheet, q, x, GROUND - f.y, f.face < 0); if (f.lit > 0) { g.globalAlpha = 0.5; sprite(g, flat(sheet, '#ffffff'), q, x, GROUND - f.y, f.face < 0); g.globalAlpha = 1; }
  }
  /** After a guardian falls the thief comes for the moonlight. */
  steal(g) { const t = this.pt - 1.4, x = this.p.x - this.cam, hx = x > W / 2 ? 90 : W - 90, y = 150 - Math.sin(t * 2) * 6, m = FRAMES.thief.special; if (t < 0.4 && Math.floor(t * 30) % 2) return; if (t > 2.7 && Math.floor(t * 30) % 2) return; for (const [r, a] of [[58, 0.12], [44, 0.16]]) { g.globalAlpha = a; disc(g, hx, y, r, '#cfe4ff'); g.globalAlpha = 1; } sprite(g, sheet, m[t < 1.6 ? 0 : 1], hx, y + 62, hx > x); if (t > 1.5) for (let i = 0; i < 5; i++) { const q = (t * 1.6 + i / 5) % 1; disc(g, lerp(x, hx, q), lerp(210, y, q) - Math.sin(q * 3.14) * 30, 5 - q * 3, '#eaf2ff'); } text(g, 'YOUR MOONLIGHT IS MINE', W / 2, 60, '#ffd0e0', { to: 0.5 }); }
  gem(g, x, y, t) { const r = 9 + Math.sin(t * 10); g.globalAlpha = 0.25; disc(g, x, y, r + 8, '#9ab8ff'); g.globalAlpha = 1; disc(g, x, y, r, '#6a8ae0'); disc(g, x, y, r - 2, '#cfe4ff'); disc(g, x - 2, y - 3, 3, '#fff'); }
  shot(g, o) {
    const x = o.x - this.cam, y = GROUND - o.y, t = this.clock; if (o.k === 'mud') { disc(g, x, y, o.r, '#2a2416'); disc(g, x - 1, y - 1, o.r - 2, '#6a5a34'); disc(g, x - 3, y - 3, o.r * 0.35, '#a89a5a'); }
    else if (o.k === 'flame') { disc(g, x, y, o.r + Math.sin(t * 40), '#ff5a1a'); disc(g, x, y + 1, o.r - 3, '#ffd84a'); disc(g, x - Math.sign(o.vx) * 8, y, 3, '#ff8a2a'); } else if (o.k === 'dart') { const d = Math.sign(o.vx); g.fillStyle = '#7a5a3a'; g.fillRect(x - 10, y - 2, 20, 4); g.fillStyle = '#fff4d8'; g.fillRect(x - 8, y - 1, 18, 2); g.fillRect(x + (d > 0 ? 8 : -12), y, 5, 1); }
    else if (o.k === 'dust') { g.globalAlpha = 0.4; disc(g, x, y, o.r + 3 + Math.sin(t * 20 + o.x), '#a0ffc8'); g.globalAlpha = 1; disc(g, x, y, o.r - 2, '#e8ffd0'); disc(g, x, y, o.r - 5, '#fff'); } else { g.globalAlpha = 0.35; disc(g, x, y, o.r + 5 + Math.sin(t * 24) * 2, '#8ab0ff'); g.globalAlpha = 1; disc(g, x, y, o.r, '#f2f4ff'); disc(g, x - 3, y - 2, o.r * 0.25, '#c8cce8'); disc(g, x + 3, y + 3, o.r * 0.3, '#ccd0ea'); }
  }
  paintShift(g) {
    const t = this.pt, p = this.p, m = FRAMES[p.beast || 'hero2'], b = FRAMES[this.level.beast], name = { boar: 'THE BOAR', owl: 'THE OWL', stag: 'THE STAG' }[this.level.beast]; sky(g, [[4, 2, 22], [28, 14, 80], [70, 40, 140]]); for (let i = 0; i < 24; i++) { const a = i * 0.2618 + t * 0.4, r0 = 118, r1 = 300; g.strokeStyle = i % 2 ? 'rgba(150,130,255,.16)' : 'rgba(200,220,255,.1)'; g.lineWidth = 16; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, 132 + Math.sin(a) * r0); g.lineTo(W / 2 + Math.cos(a) * r1, 132 + Math.sin(a) * r1); g.stroke(); }
    const r = 60 + Math.min(1, t / 1.6) * 52; g.globalAlpha = 0.25; disc(g, W / 2, 132, r + 9 + Math.sin(t * 9) * 3, '#9ab8ff'); g.globalAlpha = 1; disc(g, W / 2, 132, r, '#eef0ff'); disc(g, W / 2 - r * 0.35, 132 - r * 0.3, r * 0.2, '#d4d8f2'); disc(g, W / 2 + r * 0.42, 132 + r * 0.25, r * 0.28, '#d8dcf4');
    const swap = t > 0.7 && !p.beast && Math.floor(t * (6 + t * 5)) % 2, f = p.beast ? (b.special || b.punch2)[Math.floor(t * 5) % 2] : swap ? b.idle[0] : m.change[Math.floor(t * 8) % 2], k = p.beast ? 2 : 1.6 + t * 0.15, shake = p.beast && t < 2.6 ? rnd(-3, 3) : 0; sprite(g, p.beast ? sheet : swap ? flat(sheet, '#3a1a7a') : t > 0.5 && Math.floor(t * 14) % 2 ? flat(sheet, '#8a6aff') : sheet, f, W / 2 + shake, 250 + shake, false, k);
    if (p.beast) { text(g, name, W / 2, 20, '#fff', { to: 0.5, k: 3, edge: '#3a1a7a' }); const tip = { boar: 'Z TUSKS   X CHARGE', owl: 'FLY   Z FEATHERS   X TALONS', stag: 'Z LIGHTNING   X THUNDER' }[p.beast]; text(g, tip, W / 2, 268, '#ffe27a', { to: 0.5 }); } if (this.flash > 0) { g.fillStyle = `rgba(255,255,255,${this.flash * 4})`; g.fillRect(0, 0, W, H); }
  }
  panel(g) {
    const p = this.p, l = this.level, boss = this.foes.find((f) => FOES[f.k].boss); text(g, String(this.score).padStart(6, '0'), 8, 6, '#fff'); text(g, `TOP ${Math.max(this.best.top, this.score)}`, W - 8, 6, '#c8a8ff', { to: 1 });
    for (let i = 0; i < HP; i++) { g.fillStyle = '#0a0612'; g.fillRect(7 + i * 11, 273, 11, 9); g.fillStyle = i < p.hp ? (p.hp < 3 ? '#ff5a5a' : p.beast ? '#ffd84a' : '#7ad0ff') : '#2a2440'; g.fillRect(8 + i * 11, 274, 9, 7); if (i < p.hp) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(8 + i * 11, 274, 9, 2); } }
    for (let i = 0; i < 3; i++) { disc(g, 112 + i * 14, 277, 5, '#0a0612'); disc(g, 112 + i * 14, 277, 4, i < p.stones ? '#dfeaff' : '#2a2440'); } if (p.beast) { g.fillStyle = '#0a0612'; g.fillRect(157, 273, 52, 9); g.fillStyle = p.wait > 0 ? '#7a5aa8' : '#c8a8ff'; g.fillRect(158, 274, 50 * clamp(1 - p.wait / 1.2, 0, 1), 7); }
    text(g, `LIVES ${this.lives}`, W - 8, 274, '#fff', { to: 1 });
    if (boss) { const k = FOES[boss.k]; text(g, k.boss, W / 2, 20, '#ffd0e0', { to: 0.5 }); g.fillStyle = '#0a0612'; g.fillRect(91, 31, 202, 8); g.fillStyle = '#4a1a3a'; g.fillRect(92, 32, 200, 6); g.fillStyle = '#ff5a7a'; g.fillRect(92, 32, Math.max(0, (200 * boss.hp) / boss.full), 6); }
    if (this.phase === 'walk' && this.clock < 3 && this.wave === 0) { text(g, l.name, W / 2, 96, '#fff', { to: 0.5, k: 2 }); if (this.no === 0) text(g, 'RISE, AND WEAR THE MOON', W / 2, 122, '#c8a8ff', { to: 0.5 }); }
    if (this.foes.some((f) => f.k === 'hare') && this.no === 0 && p.stones === 0) text(g, 'HIT THE WHITE HARE!', W / 2, 60, '#cfe4ff', { to: 0.5 });
    if (!this.locked && this.phase === 'walk' && this.wave && this.goT < 4 && this.goT % 0.6 < 0.4) { text(g, 'GO', W - 44, 110, '#ffd84a', { to: 0.5, k: 2 }); text(g, '>', W - 16, 110, '#ffd84a', { to: 0.5, k: 2 }); }
    if (this.phase === 'clear' && this.pt < 1.5) text(g, 'THE WAY IS OPEN', W / 2, 96, '#fff', { to: 0.5, k: 2 });
  }
  ending(g, t) {
    sky(g, [[10, 10, 50], [50, 40, 120], [170, 110, 170], [250, 190, 150]]); const y = Math.max(62, 230 - t * 26), r = 44; g.globalAlpha = 0.2; disc(g, W / 2, y, r + 16 + Math.sin(t * 2) * 3, '#dfe8ff'); g.globalAlpha = 1; disc(g, W / 2, y, r, '#f4f4ff'); disc(g, W / 2 - 14, y - 10, 9, '#dcdff2'); disc(g, W / 2 + 16, y + 12, 12, '#dcdff2');
    const l = LEVELS[0].layers; for (const [u, foot, , ly] of [l[0], l[2]]) strip(g, PICS.get(u), foot, 60, ly); sprite(g, sheet, FRAMES.hero0.idle[Math.floor(t * 4) % 4], 216, GROUND); for (const [i, k] of ['boar', 'owl', 'stag'].entries()) { g.globalAlpha = 0.42 + Math.sin(t * 1.5 + i) * 0.12; const m = FRAMES[k].idle; sprite(g, sheet, m[Math.floor(t * 5) % m.length], [52, 134, 322][i], GROUND - (k === 'owl' ? -4 : 2), i > 1); g.globalAlpha = 1; }
    ['THE MOON IS BACK OVER THE CHURCHYARD.', 'THE BOAR, THE OWL AND THE STAG', 'WALK HOME IN ONE SKIN.', `YOUR SCORE ${this.score}`].forEach((w, i) => { if (t > 1.4 + i * 0.9) text(g, w, W / 2, 122 + i * 13, i === 3 ? '#ffe27a' : '#fff', { to: 0.5 }); });
  }
}
