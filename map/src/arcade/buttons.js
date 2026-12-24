import { Stick, ways } from '../stick.js';

/** Played by touch, with no keyboard to hand? */
export const TOUCH = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
/** What the machine says to press: on a keyboard, or on the screen. */
export const says = (keys, thumbs) => (TOUCH ? thumbs : keys);

const ARROWS = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
/**
 * A stick and buttons beside the picture, working the same pad as the keys do.
 * `touch`: { stick: false for none, buttons: [[label, key], ...] }, from the game.
 */
export class Buttons {
  constructor(host, pad, { stick = true, buttons, start = 'Start' }, leave) {
    this.el = Object.assign(document.createElement('div'), { className: `thumbs${stick ? '' : ' plain'}` }); host.append(this.el);
    const put = (label, cls, to = this.el) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, className: cls }); to.append(b); return b; };
    if (stick) {
      const area = Object.assign(document.createElement('div'), { className: 'pushes' }); this.el.append(area); const s = new Stick(area); let id = null, on = [];
      s.onPush = () => { const now = ways(s); for (const w of on) if (!now.includes(w)) pad.release(ARROWS[w]); for (const w of now) if (!on.includes(w)) pad.press(ARROWS[w]); on = now; };
      area.addEventListener('pointerdown', (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; area.setPointerCapture?.(id); s.press(e.clientX, e.clientY); });
      area.addEventListener('pointermove', (e) => { if (e.pointerId === id) s.move(e.clientX, e.clientY); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; s.release(); } });
    }
    const hold = (b, code) => {
      let id = null; const up = (e) => { if (e.pointerId !== id) return; id = null; b.classList.remove('down'); pad.release(code); };
      b.addEventListener('pointerdown', (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; b.setPointerCapture?.(id); b.classList.add('down'); pad.press(code); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up);
    };
    const group = Object.assign(document.createElement('div'), { className: 'hits' }); this.el.append(group); for (const [label, code] of buttons) hold(put(label, 'hit', group), code);
    hold(put(start, 'begin'), 'Enter'); put('Leave', 'leave').addEventListener('click', leave);
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /** The part of the window left for the picture: { x, y, w, h }, for a window of w by h. */
  static room(w, h) { return w > h ? { x: 176, y: 0, w: w - 352, h } : { x: 0, y: 56, w, h: h - 56 - 270 }; }
  remove() { this.el.remove(); }
}
