import { SAYS } from './says.js';

/** Scores, the clock, the crosshairs and everything written over the picture. */
export const LOOKS = { you: ['#ffe14a', 'You'], horse: ['#b06cff', 'Bad Horse'], lips: ['#3fe0b0', 'Liver Lips'], event: ['#ff5fa8', 'The Event'], blob: ['#4ad8ff', 'Blobber'] };
const FOOD = { cupcake: '🧁', chicken: '🍗', pie: '🥧', tomato: '🍅', donut: '🍩', jelly: '🍮', burger: '🍔', cake: '🍰' }, el = (tag, cls, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
export class Board {
  constructor({ name = 'You', touch = false, onThrow, onLeave }) {
    const b = (this.box = el('section', '')); b.id = 'foodfight'; b.setAttribute('aria-label', 'Food Fight'); this.rows = {}; const top = el('ol', 'ff-scores'); for (const [id, [hue, who]] of Object.entries(LOOKS)) { const li = el('li'); li.style.setProperty('--hue', hue); const n = el('b', '', '0'), pips = el('i', 'ff-pips'); for (let i = 0; i < 3; i++) pips.append(el('u')); li.append(el('span', '', id === 'you' ? name : who), n, pips); top.append(li); this.rows[id] = { li, n, pips }; }
    this.clock = el('div', 'ff-clock', '3:00'); this.clock.setAttribute('role', 'timer'); this.cross = el('div', 'ff-cross'); this.hands = el('div', 'ff-hands'); this.big = el('div', 'ff-big'); this.big.setAttribute('role', 'status'); this.small = el('div', 'ff-small'); this.goo = el('div', 'ff-goo'); this.leave = el('button', 'ff-leave'); this.leave.type = 'button'; this.leave.append(...(touch ? [] : [el('kbd', '', 'Q')]), 'Leave'); this.leave.onclick = onLeave; this.throw = el('button', 'ff-throw', 'Throw'); this.throw.type = 'button'; this.throw.hidden = true; /* only on a touch screen, and only with food in your hand */ this.throw.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); onThrow(); });
    this.bubbles = {}; for (const id of Object.keys(LOOKS)) { const q = (this.bubbles[id] = el('p', 'ff-says')); q.style.setProperty('--hue', LOOKS[id][0]); q.t = 0; b.append(q); } b.append(this.goo, this.cross, top, this.clock, this.hands, this.big, this.small, this.leave, this.throw); document.body.append(b); this.touch = touch; this.held = null;
  }
  scores(all, leader) { for (const f of all) { const r = this.rows[f.id]; if (r.n.textContent !== `${f.score}`) { r.n.textContent = f.score; r.li.classList.remove('pop'); void r.li.offsetWidth; r.li.classList.add('pop'); } [...r.pips.children].forEach((u, i) => u.classList.toggle('won', i < f.wins)); r.li.classList.toggle('first', f === leader); } }
  time(s) { const n = Math.max(0, Math.ceil(s)), t = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; if (this.clock.textContent !== t) this.clock.textContent = t; this.clock.classList.toggle('low', n <= 10); }
  /** One number of the countdown, in place of the last. */
  count(n) { this.shout(String(n), n > 7 ? 'Whoever wins this round wins everything' : '', 0.95); }
  /** What the Forsaken has changed, under the clock for as long as it lasts. `hot`: what is in your hand is about to go. */
  twist(name = '') { this.clock.dataset.twist = name; }
  hot(on) { this.hands.classList.toggle('hot', on); }
  hand(hands) { const k = hands.join(); if (k === this.held) return; this.held = k; this.hands.textContent = hands.length ? hands.map((f) => FOOD[f]).join(' ') : ''; this.hands.classList.toggle('none', !hands.length); this.hands.dataset.says = hands.length ? (this.touch ? '' : 'Space to throw') : 'Run to a table for food'; this.throw.hidden = !this.touch || !hands.length; }
  shout(text, small = '', long = 2) { this.big.textContent = text; this.small.textContent = small; for (const e of [this.big, this.small]) { e.classList.remove('on'); void e.offsetWidth; if (e.textContent) e.classList.add('on'); } this.till = long; }
  says(id, line, long) { const q = this.bubbles[id]; q.textContent = SAYS[line] ?? line; q.t = Math.max(1.3, long + 0.3); }
  /** Food in your eyes. */
  splat(colour) {
    const one = (x, y, r) => { const n = 96, k = Math.random() * 9, p = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = r * (0.74 + 0.17 * Math.sin(a * 5 + k) + 0.12 * Math.sin(a * 8 + k * 2)); return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q * (Math.sin(a) > 0.5 ? 1.35 : 1)).toFixed(1)}`; }); return `<polygon points="${p.join(' ')}"/>` + Array.from({ length: 5 }, () => { const a = Math.random() * 7, d = r * (1.1 + Math.random() * 0.5); return `<circle cx="${(x + Math.cos(a) * d).toFixed(1)}" cy="${(y + Math.sin(a) * d).toFixed(1)}" r="${(r * (0.05 + Math.random() * 0.1)).toFixed(1)}"/>`; }).join(''); };
    const all = Array.from({ length: 4 }, (_, i) => one([24, 74, 58, 12][i] + Math.random() * 10 - 5, [30, 62, 20, 72][i] + Math.random() * 10 - 5, 9 + Math.random() * 9)).join(''); this.goo.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" fill="${colour}" stroke="#1a0d22" stroke-width=".6" stroke-linejoin="round">${all}</svg>`; this.goo.classList.remove('on'); void this.goo.offsetWidth; this.goo.classList.add('on');
  }
  /** `where(id)`: that one's head on the screen, or null. */
  update(dt, where, aiming) { if (this.till > 0 && (this.till -= dt) <= 0) { this.big.classList.remove('on'); this.small.classList.remove('on'); } this.cross.classList.toggle('off', !aiming); const loud = this.till > 0 && this.big.textContent && !this.box.classList.contains('watch'); /* one thing to read at a time */ for (const [id, q] of Object.entries(this.bubbles)) { q.t -= dt; const p = q.t > 0 && !loud ? where(id) : null; q.classList.toggle('on', !!p); if (p) q.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%) scale(${p.k.toFixed(3)})`; } }
  mark(on) { this.cross.classList.toggle('on', on); } hit() { this.cross.classList.remove('hit'); void this.cross.offsetWidth; this.cross.classList.add('hit'); }
  /** The best shots again: nothing to read but who did what, and that it is a replay. */
  replay(on) { this.box.classList.toggle('replay', on); this.box.classList.remove('watch', 'done'); this.clock.dataset.twist = ''; this.tape ??= this.box.appendChild(el('div', 'ff-tape', 'Replay')); this.tape.hidden = !on; }
  dispose() { this.box.remove(); }
}
