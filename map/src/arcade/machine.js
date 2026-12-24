/**
 * What the three arcade games share: the screen, the keys, the clock and leaving with Escape.
 * A game is an object with update(dt, keys, sound) and draw(ctx), working on a screen of W by H dots.
 */
import { Synth } from './synth.js';

export const W = 384, H = 288, STEP = 1 / 60;

/** Keys on the keyboard, and what they do on the machine. */
export const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  KeyZ: 'a', KeyJ: 'a', Space: 'a', KeyX: 'b', KeyK: 'b', KeyC: 'c', KeyL: 'c', Enter: 'start', NumpadEnter: 'start',
};

export function drawing(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }

/** The buttons: down (held), hit (pressed since the last step). */
export class Pad {
  constructor() { this.held = new Set(); this.down = {}; this.hit = {}; this.blocked = new Set(); }
  press(code) { const k = KEYS[code]; if (!k || this.blocked.has(code)) return; if (!this.held.has(code)) this.hit[k] = true; this.held.add(code); this.down[k] = true; }
  release(code) { this.blocked.delete(code); this.held.delete(code); const k = KEYS[code]; if (k) this.down[k] = [...this.held].some((c) => KEYS[c] === k); }
  clear() { this.held.clear(); this.down = {}; this.hit = {}; }
  step() { this.hit = {}; }
}

/**
 * Play a game over the page. Everything typed goes to the game until Escape.
 * host: an element filling the window. ctx, out: a running AudioContext and where to play into.
 */
export function run(make, { host, ctx, out, onExit }) {
  const [screen, g] = drawing(), pad = new Pad(), synth = new Synth(ctx, out); let game, shut = false, last = 0, spare = 0, frame = 0;
  screen.tabIndex = -1; screen.setAttribute('aria-label', 'Arcade game. Press Escape to stop playing.');
  Object.assign(screen.style, { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', imageRendering: 'pixelated', background: '#000', outline: 'none', borderRadius: '10px', boxShadow: '0 0 90px rgba(120, 150, 255, .28)' });
  const lines = document.createElement('div'); // the lines and the dark corners of an old picture tube
  Object.assign(lines.style, { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none', borderRadius: '10px', background: 'radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,.42) 100%)' });
  const lay = () => { const b = host.getBoundingClientRect(), w = b.width || innerWidth, h = b.height || innerHeight, k = Math.min(w / W, h / H) * 0.96, q = devicePixelRatio || 1, n = Math.floor(k * q) >= 2 ? Math.floor(k * q) / q : k; for (const e of [screen, lines]) { e.style.width = `${W * n}px`; e.style.height = `${H * n}px`; } lines.style.backgroundImage = n * q >= 3 ? `radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,.42) 100%), repeating-linear-gradient(0deg, rgba(0,0,0,.2) 0 ${n / 3}px, transparent ${n / 3}px ${n}px)` : lines.style.background; };
  const close = () => { if (shut) return; shut = true; cancelAnimationFrame(frame); for (const [t, f] of on) removeEventListener(t, f, true); removeEventListener('resize', lay); synth.close(); game?.leave?.(); screen.remove(); lines.remove(); onExit?.(); };
  const key = (e) => {
    if (e.metaKey || e.ctrlKey || /^F\d/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape') { if (e.type === 'keydown') close(); return; }
    if (e.type === 'keyup') pad.release(e.code); else if (!e.repeat) pad.press(e.code);
  };
  const on = [['keydown', key], ['keyup', key], ['blur', () => pad.clear()]];
  pad.blocked.add('Space'); // the press that opened the game
  setTimeout(() => pad.blocked.delete('Space'), 700);
  for (const [t, f] of on) addEventListener(t, f, true); addEventListener('resize', lay);
  host.append(screen, lines); lay(); screen.focus({ preventScroll: true });
  const loop = (now) => {
    if (shut) return; frame = requestAnimationFrame(loop); const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; spare += dt;
    while (spare >= STEP) { spare -= STEP; game.update(STEP, pad, synth); pad.step(); } // always the same step, so it plays alike on every computer
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; game.draw(g); synth.tick();
  };
  game = make(synth); frame = requestAnimationFrame(loop);
  return { close, get game() { return game; }, pad, canvas: screen };
}

