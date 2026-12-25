/**
 * The life of an arcade machine: title, a game played by itself, best scores; then playing, continue?, three
 * letters and the table. A game extends this with begin(), step(dt, pad, synth), paint(g), bot(), resume() and ending(g, t).
 */
import { W, H, STEP, Pad, Best, Initials, text } from './machine.js';
import { says } from './buttons.js';
import { Synth } from './synth.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), pickOne = (l) => l[Math.floor(Math.random() * l.length)];
const quiet = new Synth(null);

/** A round spot made of whole dots. */
export function disc(g, x, y, r, c) { g.fillStyle = c; x = Math.round(x); y = Math.round(y); for (let i = -Math.floor(r); i <= r; i++) { const w = Math.floor(Math.sqrt(r * r - i * i) + 0.5); if (w) g.fillRect(x - w, y + i, w * 2, 1); } }
/** A jagged line of lightning. */
export function jag(g, x0, y0, x1, y1, c, w = 2, wild = 9) { const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 13)); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i <= n; i++) { const e = i === n ? 0 : 1; g.lineTo(Math.round(lerp(x0, x1, i / n) + rnd(-wild, wild) * e), Math.round(lerp(y0, y1, i / n) + rnd(-wild, wild) * e)); } g.stroke(); }
/** Draw a strip that repeats, moved along by x, with its ground line at y. */
export function strip(g, img, foot, x, y) { if (!img.ready) return; const w = img.width; for (let i = -(((Math.round(x) % w) + w) % w); i < W; i += w) g.drawImage(img, i, y - foot); }
/** A sky from colours, top to bottom, in bands like an old screen. */
export function sky(g, colours, h = H) { const n = 28, at = (i) => { const f = (i / (n - 1)) * (colours.length - 1), k = Math.min(colours.length - 2, Math.floor(f)), q = f - k, a = colours[k], b = colours[k + 1]; return `rgb(${a.map((v, j) => Math.round(lerp(v, b[j], q))).join()})`; }; for (let i = 0; i < n; i++) { g.fillStyle = at(i); g.fillRect(0, Math.floor((i * h) / n), W, Math.ceil(h / n) + 1); } }

/** Sparks, dust, and numbers that float up. */
export class Bits {
  constructor() { this.list = []; this.words = []; }
  add(x, y, n, { c = ['#fff'], v = 90, up = 40, g = 220, life = 0.5, size = 2 } = {}) { for (let i = 0; i < n && this.list.length < 320; i++) { const a = rnd(6.283), s = rnd(0.2, 1) * v; this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g, life: life * rnd(0.6, 1.2), c: pickOne(c), size: rnd() < 0.3 ? size + 1 : size }); } }
  say(s, x, y, c = '#ffe27a') { this.words.push({ s, x, y, c, life: 0.9 }); }
  update(dt) { for (const p of this.list) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; } this.list = this.list.filter((p) => p.life > 0); for (const w of this.words) { w.y -= 26 * dt; w.life -= dt; } this.words = this.words.filter((w) => w.life > 0); }
  draw(g, cam = 0) { for (const p of this.list) { g.fillStyle = p.c; g.fillRect(Math.round(p.x - cam), Math.round(p.y), p.size, p.size); } for (const w of this.words) text(g, w.s, w.x - cam, w.y, w.c, { to: 0.5 }); }
}

export class Cabinet {
  /** o: id, title (picture), colour, first (best score to begin with), help (lines), touch (the buttons on a touch screen, see buttons.js), tunes { title, over, name }. */
  constructor(synth, o) { Object.assign(this, o); this.s = synth || quiet; this.best = new Best(o.id, o.first); this.mode = 'title'; this.t = 0; this.score = 0; this.hint = new Pad(); this.credits = 0; }
  go(mode) { this.mode = mode; this.t = 0; }
  /** The machine left to itself, for the screen in the pub. */
  demo(dt) { this.left = (this.left || 0) + dt; for (let n = 0; this.left >= STEP && n < 20; n++) { this.left -= STEP; this.update(STEP, this.hint, quiet); } }
  /** A token goes in, when the machine has a `slot` for them (see index.js): one for each game, and one each time to go on after losing. */
  pay(s) { if (this.slot && !this.slot.pay()) { this.short = 1.6; s.sfx('ouch'); return false; } s.sfx('coin'); this.credits++; return true; }
  start(s) { if (!this.pay(s)) return; this.score = 0; this.asking = false; this.go('play'); this.begin(false); }
  /** The player has no lives left. */
  lost() { this.go(this.auto ? 'best' : 'continue'); this.s.stop(); if (this.tunes.over) this.s.play(this.tunes.over); }
  won() { this.go(this.auto ? 'best' : 'end'); }
  tally() { this.s.play(this.tunes.name); if (this.best.fits(this.score)) { this.letters = new Initials(); this.go('name'); } else this.go('best'); }
  get auto() { return this.mode === 'demo'; }
  update(dt, pad, s) {
    this.t += dt; this.short = Math.max(0, (this.short || 0) - dt); const any = pad.hit.a || pad.hit.b || pad.hit.c || pad.hit.start; this.s = this.mode === 'demo' ? quiet : s;
    switch (this.mode) {
      case 'title': s.play(this.tunes.title); if (any && this.t > 0.3) this.start(s); else if (this.t > 11) { this.go('demo'); this.begin(true); } break;
      case 'demo': if (any) { this.start(s); break; } this.ghost ??= new Pad(); this.drive(this.ghost, this.bot(dt) || {}); this.step(dt, this.ghost, quiet); if (this.t > 24 && this.mode === 'demo') this.go('best'); break;
      case 'play': this.step(dt, pad, s); break;
      case 'continue': if (this.t > 1 && (pad.hit.start || pad.hit.a)) { if (!this.pay(s)) break; s.stop(); this.score = 0; this.go('play'); this.resume(); } else if (this.t > 1 && pad.hit.b) this.t = Math.floor(this.t) + 1; if (Math.floor(this.t) !== this.tock) { this.tock = Math.floor(this.t); s.sfx('pick'); } if (this.mode === 'continue' && this.t > 10.9) this.tally(); break;
      case 'end': if (this.t > 5 && any || this.t > 40) this.tally(); break;
      case 'name': { const n = this.letters.update(dt, pad, s); if (n) { this.best.add(n, this.score); this.mine = [n, this.score]; this.go('best'); } break; }
      case 'best': if (any && this.t > 0.6) { this.mine = null; this.go('title'); } else if (this.t > 8) { this.mine = null; this.go('title'); } break;
    }
  }
  /** Hold down on a pad what the bot asks for. */
  drive(pad, want) { pad.hit = {}; for (const k of ['left', 'right', 'up', 'down', 'a', 'b', 'c']) { if (want[k] && !pad.down[k]) pad.hit[k] = true; pad.down[k] = !!want[k]; } }
  draw(g) {
    const blink = this.t % 1 < 0.62, c = this.colour;
    switch (this.mode) {
      case 'title': if (this.title.ready) g.drawImage(this.title, 0, 0); else { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
        this.ask(g, 214, blink, says('PRESS ENTER', 'PRESS START')); this.help.forEach((l, i) => text(g, l, W / 2, 238 + i * 13, c, { to: 0.5 })); text(g, `BEST ${this.best.top}`, W / 2, 4, '#fff', { to: 0.5 }); break;
      case 'demo': this.paint(g); this.ask(g, 150, blink, says('PRESS ENTER TO PLAY', 'PRESS START TO PLAY')); break;
      case 'play': this.paint(g); if (this.slot && this.t < 3) text(g, `TOKENS ${this.slot.left()}`, W / 2, 272, '#ffd84a', { to: 0.5 }); break;
      case 'continue': { this.paint(g); g.fillStyle = 'rgba(0,0,12,.62)'; g.fillRect(0, 0, W, H); const n = Math.max(0, 9 - Math.floor(Math.max(0, this.t - 0.9))); text(g, 'CONTINUE?', W / 2, 78, c, { to: 0.5, k: 2 }); text(g, n, W / 2, 112, '#fff', { to: 0.5, k: 6 }); const left = this.slot?.left(); if (left === 0) text(g, 'NO TOKENS LEFT', W / 2, 184, this.short && this.t % 0.2 < 0.1 ? '#fff' : '#ff7a6a', { to: 0.5 }); else text(g, says('PRESS ENTER', 'PRESS START'), W / 2, 184, blink ? '#fff' : '#99a', { to: 0.5 }); if (left) text(g, `ONE TOKEN, YOU HAVE ${left}`, W / 2, 202, '#ffd84a', { to: 0.5 }); break; }
      case 'end': this.ending(g, this.t); if (this.t > 5 && blink) text(g, says('PRESS ENTER', 'PRESS START'), W / 2, 270, '#fff', { to: 0.5 }); break;
      case 'name': this.back(g); text(g, 'A NAME FOR THE TABLE', W / 2, 46, c, { to: 0.5 }); text(g, this.score, W / 2, 70, '#fff', { to: 0.5, k: 2 }); this.letters.draw(g, 124, this.t, c); break;
      case 'best': this.back(g); text(g, 'BEST SCORES', W / 2, 44, '#fff', { to: 0.5, k: 2 }); this.best.draw(g, 88, c, this.mine); if (blink) text(g, says('PRESS ENTER', 'PRESS START'), W / 2, 236, '#fff', { to: 0.5 }); break;
    }
  }
  /** What to press, and how many tokens there are to play with. */
  ask(g, y, blink, says) {
    const left = this.slot?.left(); if (left === 0) { if (this.short ? this.t % 0.2 < 0.12 : blink) text(g, 'NO TOKENS LEFT', W / 2, y, '#ff7a6a', { to: 0.5 }); return; }
    if (blink) text(g, says, W / 2, y, '#fff', { to: 0.5 }); if (left) text(g, `TOKENS ${left}`, W - 6, 4, '#ffd84a', { to: 1 });
  }
  back(g) { if (this.title.ready) { g.drawImage(this.title, 0, 0); g.fillStyle = 'rgba(4,2,16,.84)'; g.fillRect(0, 0, W, H); } else { g.fillStyle = '#04020c'; g.fillRect(0, 0, W, H); } }
}
