/**
 * What the arcade games and the fruit machines share: the screen, the keys, the clock, pictures, lettering, best scores
 * and leaving with Escape. A game has update(dt, pad, synth) and draw(g), on a screen of W by H dots.
 */
import { Synth } from './synth.js';
import { Buttons, TOUCH, says } from './buttons.js';
import lettersUrl from './art/letters.webp';

export const W = 384, H = 288, STEP = 1 / 60;

/** Keys on the keyboard, and what they do on the machine. */
export const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  KeyZ: 'a', KeyJ: 'a', Space: 'a', KeyX: 'b', KeyK: 'b', KeyC: 'c', KeyL: 'c', Enter: 'start', NumpadEnter: 'start',
};

export function drawing(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }

let waiting = []; // pictures named so far that nobody has needed
/** A picture that is there when it is there: draw it once `ready`. None is fetched before the first `fetchPictures`. */
export function picture(url) { const i = new Image(); i.ready = false; i.onload = () => { i.ready = true; }; if (waiting) waiting.push([i, url]); else i.src = url; return i; }
/** Somebody has come to a machine: fetch every picture. Until then none of them holds up the opening of the page. */
export function fetchPictures() { const all = waiting || []; waiting = null; for (const [i, url] of all) i.src = url; }

/** The buttons: down (held), hit (pressed since the last step). */
export class Pad {
  constructor() { this.held = new Set(); this.down = {}; this.hit = {}; this.blocked = new Set(); }
  press(code) { const k = KEYS[code]; if (!k || this.blocked.has(code)) return; if (!this.held.has(code)) this.hit[k] = true; this.held.add(code); this.down[k] = true; }
  release(code) { this.blocked.delete(code); this.held.delete(code); const k = KEYS[code]; if (k) this.down[k] = [...this.held].some((c) => KEYS[c] === k); }
  clear() { this.held.clear(); this.down = {}; this.hit = {}; }
  step() { this.hit = {}; }
}

// ---------------------------------------------------------------- lettering
const letters = picture(lettersUrl), inks = new Map();
const ink = (c) => { if (!letters.ready) return null; let k = inks.get(c); if (!k) { const [cv, g] = drawing(128, 48); g.drawImage(letters, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, 128, 48); inks.set(c, (k = cv)); } return k; };
/** Eight dots to a letter. to: 0 from x, 0.5 round x, 1 up to x. */
export function text(g, s, x, y, c = '#fff', { to = 0, k = 1, edge = '#0a0612' } = {}) {
  s = String(s); x = Math.round(x - s.length * 8 * k * to); y = Math.round(y);
  const put = (col, dx, dy) => { const f = ink(col); if (f) for (let i = 0; i < s.length; i++) { const n = s.charCodeAt(i) - 32; if (n > 0 && n < 96) g.drawImage(f, (n % 16) * 8, (n >> 4) * 8, 8, 8, x + i * 8 * k + dx, y + dy, 8 * k, 8 * k); } };
  if (edge) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) put(edge, a * k, b * k); put(c, 0, 0);
}
/** A sprite [x, y, w, h, foot x, foot y] with its foot at x, y. */
export function sprite(g, img, f, x, y, flip = false, k = 1) { if (!f || !img?.ready) return; x = Math.round(x); y = Math.round(y); if (!flip && k === 1) { g.drawImage(img, f[0], f[1], f[2], f[3], x - f[4], y - f[5], f[2], f[3]); return; } g.save(); g.translate(x, y); g.scale(flip ? -k : k, k); g.drawImage(img, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]); g.restore(); }
/** The same picture in one flat colour, for flashes. */
const flats = new WeakMap();
export function flat(img, colour) { if (!img.ready) return img; let m = flats.get(img); if (!m) flats.set(img, (m = {})); if (!m[colour]) { const [c, g] = drawing(img.width, img.height); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); c.ready = true; m[colour] = c; } return m[colour]; }

// -------------------------------------------------------------- best scores
/** The ten best on one machine, remembered by this browser. */
export class Best {
  constructor(id, first) { this.key = `newent-arcade-${id}`; try { this.list = JSON.parse(localStorage.getItem(this.key)); } catch { /* storage may be shut */ } if (!Array.isArray(this.list) || !this.list.length) this.list = ['TIB', 'EDA', 'OSR', 'FAY', 'OWL', 'HOB', 'BEA', 'ONI', 'LEX', 'NEW'].map((n, i) => [n, Math.round(first * (1 - i * 0.09) / 100) * 100]); }
  get top() { return this.list[0][1]; }
  fits(score) { return score > 0 && score > this.list[this.list.length - 1][1]; }
  add(name, score) { this.list.push([name, score]); this.list.sort((a, b) => b[1] - a[1]); this.list.length = 10; try { localStorage.setItem(this.key, JSON.stringify(this.list)); } catch { /* not kept, then */ } }
  draw(g, y, c, mine) { this.list.slice(0, 8).forEach(([n, s], i) => { const k = mine && n === mine[0] && s === mine[1] ? '#fff' : c; text(g, `${i + 1}`, 112, y + i * 14, k); text(g, n, 144, y + i * 14, k); text(g, s, 280, y + i * 14, k, { to: 1 }); }); }
}
/** Three letters for the table of best scores. */
export class Initials {
  constructor() { this.v = [0, 0, 0]; this.i = 0; this.wait = 0; }
  update(dt, pad, s) { this.wait -= dt; const turn = (pad.down.up ? 1 : 0) - (pad.down.down ? 1 : 0); if (turn && this.wait <= 0) { this.v[this.i] = (this.v[this.i] + turn + 26) % 26; this.wait = 0.13; s.sfx('pick'); } if (!turn) this.wait = 0; if (pad.hit.left && this.i) this.i--; if (pad.hit.a || pad.hit.b || pad.hit.start || pad.hit.right) { s.sfx('go'); if (++this.i > 2) return this.name; } return null; }
  get name() { return this.v.map((n) => String.fromCharCode(65 + n)).join(''); }
  draw(g, y, t, c = '#ffd84a') { [...this.name].forEach((l, i) => { if (i !== this.i || t % 0.4 < 0.28) text(g, l, W / 2 - 40 + i * 28, y, i === this.i ? '#fff' : c, { k: 3 }); }); text(g, says('UP DOWN TO CHOOSE   Z TO SET', 'UP DOWN TO CHOOSE   START TO SET'), W / 2, y + 36, '#c8c8e0', { to: 0.5 }); }
}

/**
 * Play a game over the page. Everything typed goes to the game until Escape.
 * host: an element filling the window. ctx, out: a running AudioContext and where to play into. slot: where tokens go in, see index.js.
 */
export function run(make, { host, ctx, out, slot = null, onExit }) {
  const [screen, g] = drawing(), pad = new Pad(), synth = new Synth(ctx, out); let game, shut = false, last = 0, spare = 0, frame = 0, still = false, thumbs = null;
  screen.tabIndex = -1; screen.setAttribute('aria-label', 'Arcade game. Press Escape to stop playing.');
  Object.assign(screen.style, { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', imageRendering: 'pixelated', background: '#000', outline: 'none', borderRadius: '10px', boxShadow: '0 0 90px rgba(120, 150, 255, .28)' });
  const lines = document.createElement('div'); // the lines and the dark corners of an old picture tube
  Object.assign(lines.style, { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none', borderRadius: '10px' });
  const lay = () => {
    const b = host.getBoundingClientRect(), all = { x: 0, y: 0, w: b.width || innerWidth, h: b.height || innerHeight }, { x, y, w, h } = thumbs ? Buttons.room(all.w, all.h) : all, k = Math.min(w / W, h / H) * 0.97, q = devicePixelRatio || 1, n = Math.floor(k * q) >= 2 ? Math.floor(k * q) / q : k, dark = 'radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,.36) 100%)';
    for (const e of [screen, lines]) { e.style.width = `${W * n}px`; e.style.height = `${H * n}px`; e.style.left = `${x + w / 2}px`; e.style.top = `${y + h / 2}px`; }
    lines.style.background = n * q >= 3 ? `${dark}, repeating-linear-gradient(0deg, rgba(0,0,0,.17) 0 ${n / 3}px, transparent ${n / 3}px ${n}px)` : dark;
  };
  const close = () => { if (shut) return; shut = true; game?.leave?.(); cancelAnimationFrame(frame); for (const [t, f] of on) removeEventListener(t, f, true); removeEventListener('resize', lay); synth.close(); screen.remove(); lines.remove(); thumbs?.remove(); onExit?.(); };
  const key = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^F\d/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape') { if (e.type === 'keydown') close(); return; }
    if (e.type === 'keyup') pad.release(e.code); else if (!e.repeat) { if (e.code === 'KeyP') still = !still; else pad.press(e.code); }
  };
  const on = [['keydown', key], ['keyup', key], ['blur', () => pad.clear()]];
  pad.blocked.add('Space'); const free = setTimeout(() => pad.blocked.delete('Space'), 700); // the press that opened the game
  for (const [t, f] of on) addEventListener(t, f, true); addEventListener('resize', lay);
  host.append(screen, lines); screen.focus({ preventScroll: true });
  const loop = (now) => {
    if (shut) return; frame = requestAnimationFrame(loop); const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; if (still) { text(g, 'PAUSED', W / 2, 136, '#fff', { to: 0.5, k: 2 }); return; } spare += dt;
    while (spare >= STEP) { spare -= STEP; game.update(STEP, pad, synth); pad.step(); } // always the same step, so it plays alike on every computer
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; game.draw(g); synth.tick();
  };
  game = make(synth); game.slot = slot; if (TOUCH) thumbs = new Buttons(host, pad, game.touch, close); lay(); frame = requestAnimationFrame(loop);
  return { close, pad, canvas: screen, get game() { return game; }, get synth() { return synth; }, free };
}
