import { W, H, drawing, picture, text } from './machine.js';
import { says } from './buttons.js';
import { Bits, clamp, rnd } from './cabinet.js';
import { Reels, REELS, SPINS, STRIP } from './reels.js';
import { fruitGeorge, fruitDog, fruitLion, jackpot } from './songs.js';
import sheetUrl from './art/fruit.webp';
import georgeUrl from './art/fruit-roadhouse.webp';
import dogUrl from './art/fruit-tavern.webp';
import lionUrl from './art/fruit-gastro.webp';

const sheet = picture(sheetUrl), ROW = 48, X0 = 84, Y0 = 84, WIDE = 64, GAP = 12, TALL = 120, LINE = Y0 + TALL / 2, KEYS = ['left', 'down', 'right'];
/** What differs between the pubs: `row` of the pictures, the glass, the reels' paper, the lamps' colours and the tune. */
const LOOKS = {
  roadhouse: { row: 0, glass: picture(georgeUrl), paper: ['#cfc4e8', '#f6f0ff', '#8d7fb0'], lamps: ['#ff3ad8', '#8a5aff', '#6ad8ff'], tune: fruitGeorge },
  tavern: { row: 1, glass: picture(dogUrl), paper: ['#e0c89a', '#fff4d8', '#a08050'], lamps: ['#ffb02a', '#ff5a2a', '#ffe88a'], tune: fruitDog },
  gastro: { row: 2, glass: picture(lionUrl), paper: ['#c8e4e0', '#fbfffa', '#7aa8a0'], lamps: ['#20d8c8', '#ffe05a', '#ff6a9a'], tune: fruitLion },
};
/** A reel's paper, darker towards the top and bottom where it curves away. */
const papers = new Map(), paper = (look) => { let c = papers.get(look); if (!c) { const [cv, g] = drawing(WIDE, TALL), f = g.createLinearGradient(0, 0, 0, TALL); f.addColorStop(0, look.paper[2]); f.addColorStop(0.28, look.paper[0]); f.addColorStop(0.5, look.paper[1]); f.addColorStop(0.72, look.paper[0]); f.addColorStop(1, look.paper[2]); g.fillStyle = f; g.fillRect(0, 0, WIDE, TALL); papers.set(look, (c = cv)); } return c; };

export class Fruit {
  constructor(synth, id) { this.touch = { stick: false, buttons: [['Reel 1', 'ArrowLeft'], ['Reel 2', 'ArrowDown'], ['Reel 3', 'ArrowRight']], start: 'Spin' }; this.look = LOOKS[id]; this.reels = new Reels(); this.mode = 'rest'; this.t = 0; this.time = 0; this.place = [...this.reels.at]; this.stopped = [true, true, true]; this.bits = new Bits(); this.won = 0; }
  go(mode) { this.mode = mode; this.t = 0; if (mode === 'rest' && this.slot && this.reels.red) { this.reels.red = false; this.mode = 'drop'; } }
  /** Walking off does not lose what was about to fall out. */
  leave() { if (this.slot && this.reels.red) { this.reels.red = false; this.slot.red?.(); } }
  /** The machine left to itself, for the glass in the pub: only the lamps move. */
  demo(dt) { this.time += dt; this.t += dt; }
  spin(s) {
    const r = this.reels, held = [...r.held], from = [...this.place]; r.spin(); s.sfx('pick'); let n = 0; this.go('spin');
    this.runs = r.at.map((to, i) => { if (held[i]) return null; const turns = 2 + n++, d = turns * STRIP + ((from[i] - to) % STRIP + STRIP) % STRIP; return { from: from[i], d, long: 0.75 + 0.42 * n }; }); this.stopped = this.runs.map((q) => !q); this.was = held;
  }
  update(dt, pad, s) {
    this.time += dt; this.t += dt; this.bits.update(dt); const r = this.reels, press = pad.hit.a || pad.hit.start; if (this.mode !== 'win') s.play(this.look.tune);
    switch (this.mode) {
      case 'rest': if (press && this.t > 0.3) { if (this.slot && !this.slot.pay()) { this.short = 2; s.sfx('ouch'); break; } s.sfx('coin'); r.begin(); this.spin(s); } this.short = Math.max(0, (this.short || 0) - dt); break;
      case 'spin': {
        let rolling = false; this.runs.forEach((q, i) => {
          if (!q) return; const k = clamp(this.t / q.long, 0, 1); if (k < 1) { rolling = true; this.place[i] = q.from - q.d * k; return; }
          if (!this.stopped[i]) { this.stopped[i] = true; s.sfx('land'); s.sfx('pick', 0.6); } const u = this.t - q.long; this.place[i] = r.at[i] - (u < 0.22 ? Math.sin((u / 0.22) * Math.PI) * 0.12 * (1 - u / 0.22) : 0); if (u < 0.22) rolling = true; // it knocks as it stops
        });
        if (!rolling) this.settle(s); break;
      }
      case 'hold': KEYS.forEach((k, i) => { if (pad.hit[k]) s.sfx(r.hold(i) ? 'pick' : 'dart', 0.7); }); if (press && this.t > 0.15) this.spin(s); break;
      case 'nudge': // the machine gives it by itself: nothing to press, so nothing to miss
        if (!this.slide) { if (this.t > 0.9) { const i = r.nudge(); this.slide = { i, t: 0 }; s.sfx('pick'); } break; }
        this.slide.t += dt; this.place[this.slide.i] = r.at[this.slide.i] + Math.max(0, 1 - this.slide.t / 0.3); if (this.slide.t >= 0.3) { this.slide = null; s.sfx('land'); this.pay(s); } break;
      case 'win': if (this.t > 0.25 && this.t < 2.4 && rnd() < dt * 22) this.bits.add(rnd(60, W - 60), rnd(60, 190), 5, { c: ['#fff6c8', '#ffd84a', ...this.look.lamps], v: 70, up: 60, life: 0.8 }); if (Math.floor(this.t * 5) !== this.tick) { this.tick = Math.floor(this.t * 5); if (this.t < 1.6) s.sfx('coin', 0.5); } if (this.t > 2 && press || this.t > 9) { s.stop(); this.go('rest'); this.t = 0.1; } break;
      case 'drop': if (!this.fallen) { this.fallen = true; s.stop(); s.sfx('land'); s.sfx('coin'); this.slot.red?.(); } else if (this.t > 2.5) { this.fallen = false; this.go('rest'); } break; // the red token: it is the player's now, and the close-up takes over
      case 'lose': if (this.t > 1.5 || (press && this.t > 0.4)) this.go('rest'); break;
    }
  }
  /** Every reel has stopped. */
  settle(s) { const r = this.reels; this.place = [...r.at]; if (r.win) this.pay(s); else if (r.due !== null) { this.go('nudge'); s.sfx('go'); } else if (r.spins) this.go('hold'); else { this.go('lose'); s.sfx('ouch', 0.6); } }
  /** Three alike: the coin is the player's from this moment, even if they walk off. */
  pay(s) { this.won++; this.slot?.prize(); this.go('win'); s.stop(); s.sfx('check'); s.play(jackpot); }

  draw(g) {
    const { look, reels: r, mode, t } = this, blink = this.time % 0.9 < 0.55, fast = this.time % 0.3 < 0.17, bulb = (x, y, c, on, k = 3) => { g.fillStyle = '#0a0612'; g.fillRect(x - k - 1, y - k - 1, k * 2 + 2, k * 2 + 2); g.fillStyle = on ? c : '#3a3044'; g.fillRect(x - k, y - k, k * 2, k * 2); if (on) { g.fillStyle = '#fff'; g.fillRect(x - 1, y - k + 1, 2, 2); } };
    if (look.glass.ready) g.drawImage(look.glass, 0, 0); else { g.fillStyle = '#0a0612'; g.fillRect(0, 0, W, H); }
    // the reels
    for (let i = 0; i < 3; i++) {
      const x = X0 + i * (WIDE + GAP); g.save(); g.beginPath(); g.rect(x, Y0, WIDE, TALL); g.clip(); g.drawImage(paper(look), x, Y0); const p = this.place[i], base = Math.floor(p), part = p - base, running = mode === 'spin' && !this.stopped[i];
      if (sheet.ready) for (let q = -2; q <= 2; q++) { const n = REELS[i][(((base + q) % STRIP) + STRIP) % STRIP], y = Math.round(LINE + (q - part) * ROW - 24); g.globalAlpha = running ? 0.72 : 1; g.drawImage(sheet, n * 48, look.row * 48, 48, 48, x + 8, y, 48, 48); if (running) { g.globalAlpha = 0.28; g.drawImage(sheet, n * 48, look.row * 48, 48, 48, x + 8, y - 11, 48, 48); g.drawImage(sheet, n * 48, look.row * 48, 48, 48, x + 8, y + 11, 48, 48); } }
      g.globalAlpha = 1; for (const [y, h, a] of [[0, 10, 0.5], [10, 10, 0.3], [20, 8, 0.14], [TALL - 28, 8, 0.14], [TALL - 20, 10, 0.3], [TALL - 10, 10, 0.5]]) { g.fillStyle = `rgba(8,4,16,${a})`; g.fillRect(x, Y0 + y, WIDE, h); } g.restore();
    }
    const win = mode === 'win'; g.fillStyle = win ? (fast ? '#fff' : '#ffd84a') : 'rgba(255, 60, 60, .75)'; for (const y of [LINE - 27, LINE + 26]) g.fillRect(X0, y, 216, win ? 2 : 1); for (const [x, d] of [[X0 - 6, 1], [X0 + 222, -1]]) for (let i = 0; i < 6; i++) g.fillRect(d > 0 ? x + i : x - i - 1, LINE - 6 + i, 1, 12 - i * 2);
    // lamps running round the window, and what the glass says
    const c = look.lamps; for (let i = 0; i < 22; i++) { const on = win ? (i + Math.floor(this.time * 9)) % 2 === 0 : mode === 'spin' ? (i - Math.floor(this.time * 14)) % 4 === 0 : (i - Math.floor(this.time * 3.5)) % 5 === 0; bulb(12 + i * 17.1, 75, c[i % 3], on, 2); }
    const f = win || (this.time * (mode === 'spin' ? 10 : 5)) % 14 < 8 ? Math.floor(this.time * 10) % 8 : 0; if (sheet.ready) g.drawImage(sheet, f * 48, 144, 48, 48, 16, 92, 48, 48); text(g, 'THREE', 40, 148, '#fff', { to: 0.5 }); text(g, 'ALIKE', 40, 159, '#fff', { to: 0.5 }); text(g, 'A GOLD', 40, 178, '#ffd84a', { to: 0.5 }); text(g, 'COIN', 40, 189, '#ffd84a', { to: 0.5 });
    const busy = mode !== 'rest'; text(g, 'SPINS', 344, 92, '#fff', { to: 0.5 }); for (let i = 0; i < SPINS; i++) bulb(326 + i * 18, 112, '#5af08a', busy && i < r.spins, 5); text(g, 'NUDGE', 344, 130, '#fff', { to: 0.5 }); bulb(344, 150, '#ffd84a', mode === 'nudge' && fast, 5);
    if (this.slot) { text(g, 'TOKENS', 344, 170, '#fff', { to: 0.5 }); text(g, this.slot.left(), 344, 184, '#ffd84a', { to: 0.5, k: this.slot.left() > 9999 ? 1 : 2 }); }
    // hold lamps, under each reel, with the key that works each one
    for (let i = 0; i < 3; i++) { const x = X0 + i * (WIDE + GAP) + 4, hold = mode === 'hold', nud = mode === 'nudge' && i === (this.slide?.i ?? r.due), held = hold && r.held[i], hint = hold && r.pair[i] && !r.held.some(Boolean); g.fillStyle = '#0a0612'; g.fillRect(x - 1, 215, 58, 18); g.fillStyle = held ? '#ffd84a' : nud ? (fast ? '#ffd84a' : '#8a6a1a') : hint ? (blink ? '#c89a2a' : '#4a3a58') : '#4a3a58'; g.fillRect(x, 216, 56, 16); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x, 216, 56, 2); if (busy && !win && mode !== 'lose' && (nud || mode !== 'nudge')) text(g, nud ? 'NUDGE' : held ? 'HELD' : 'HOLD', x + 33, 221, held || nud ? '#1a0c08' : '#e8e0f4', { to: 0.5, edge: null }); if (hold) this.arrow(g, x + 6, 224, i, held || nud ? '#1a0c08' : '#fff'); }
    this.words(g, blink, fast); this.bits.draw(g);
    if (win) { const k = Math.min(1, t / 0.5), y = 144 - Math.sin(k * 1.571) * 30 + (1 - k) * 120, z = 2; if (sheet.ready) g.drawImage(sheet, (Math.floor(this.time * 12) % 8) * 48, 144, 48, 48, Math.round(W / 2 - 24 * z), Math.round(y - 24 * z), 48 * z, 48 * z); }
  }
  arrow(g, x, y, i, c) { g.fillStyle = c; for (let q = 0; q < 4; q++) { if (i === 1) g.fillRect(x - q, y + 1 - q, q * 2 + 1, 1); else g.fillRect(i ? x + 3 - q : x - 3 + q, y - 1 - q, 1, q * 2 + 1); } }
  words(g, blink, fast) {
    const say = (a, b, c = '#ffd84a') => { text(g, a, W / 2, 247, c, { to: 0.5 }); text(g, b, W / 2, 266, '#fff', { to: 0.5 }); }, none = this.slot && !this.slot.left();
    switch (this.mode) {
      case 'rest': if (none) say(this.short && !fast ? '' : 'NO TOKENS LEFT', 'MORE ARE LYING ABOUT THE TOWN', '#ff7a6a'); else say(blink ? says('PRESS ENTER', 'PRESS SPIN') : '', 'ONE TOKEN BUYS THREE SPINS'); break;
      case 'spin': say('GOOD LUCK', this.reels.spins ? `${this.reels.spins} MORE TO COME` : 'LAST SPIN'); break;
      case 'hold': say(says('HOLD ANY WITH THE ARROW KEYS', 'HOLD ANY REEL YOU LIKE'), blink ? says('ENTER TO SPIN AGAIN', 'THEN SPIN AGAIN') : ''); break;
      case 'nudge': say(fast ? 'A NUDGE' : '', 'HOLD YOUR BREATH'); break;
      case 'win': say(fast ? 'YOU WIN A GOLD COIN' : '', this.t > 2 && blink ? says('PRESS ENTER', 'PRESS SPIN') : 'KEEP IT SAFE'); break;
      case 'drop': say('SOMETHING ELSE FELL OUT', ''); break;
      case 'lose': say('NO LUCK THIS TIME', ''); break;
    }
  }
}
