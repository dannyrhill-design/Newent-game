/** Where the thumb has pushed a stick: each way from -1 to 1, up being +y. Pushing past `reach` pixels counts as all the way. */
export function push(dx, dy, reach) { const k = Math.min(1, Math.hypot(dx, dy) / reach), a = Math.atan2(-dy, dx); return { x: k * Math.cos(a), y: k * Math.sin(a) }; }
/** The same push as the four directions of an arcade stick, two of them at once on the slant. Nothing near the middle. */
export function ways({ x, y }) { const n = Math.hypot(x, y); if (n < 0.35) return []; const s = 0.383 * n; return [x < -s && 'left', x > s && 'right', y > s && 'up', y < -s && 'down'].filter(Boolean); }

/**
 * A joystick on the screen for the left thumb. It waits in its corner. A thumb on it pushes it at once; a thumb beside
 * it brings it along, so there is no need to look for it. It only draws and measures: whoever owns it hands it the touches.
 */
export class Stick {
  /** `travel`: how far a thumb goes for a full push, as a part of the radius. */
  constructor(host, travel = 0.62) {
    this.travel = travel;
    this.el = Object.assign(document.createElement('div'), { className: 'stick' }); this.el.setAttribute('aria-hidden', 'true'); this.el.append(document.createElement('i')); host.append(this.el);
    this.x = this.y = 0; this.held = false; this.onPush = null;
  }
  press(x, y) {
    this.el.style.transform = ''; const b = this.el.getBoundingClientRect(), r = b.width / 2, home = { x: b.left + r, y: b.top + r }, beside = Math.hypot(x - home.x, y - home.y) > r;
    this.held = true; this.reach = r * this.travel; this.at = beside ? { x, y } : home; if (beside) this.el.style.transform = `translate(${x - home.x}px, ${y - home.y}px)`; this.el.classList.add('held'); this.move(x, y);
  }
  move(x, y) { if (this.held) this.set(push(x - this.at.x, y - this.at.y, this.reach)); }
  release() { this.held = false; this.el.style.transform = ''; this.el.classList.remove('held'); this.set({ x: 0, y: 0 }); }
  set({ x, y }) { this.x = x; this.y = y; this.el.firstChild.style.transform = x || y ? `translate(${x * this.reach}px, ${-y * this.reach}px)` : ''; this.onPush?.(this); }
}

/** Press a button with a click, or with any finger. Browsers make no click for a second finger, and there is one while the other thumb walks. */
export function tap(el, f) {
  el.onclick = f;
  el.addEventListener('touchend', (e) => { e.preventDefault(); const t = e.changedTouches[0], b = el.getBoundingClientRect(); if (!el.disabled && t.clientX >= b.left && t.clientX <= b.right && t.clientY >= b.top && t.clientY <= b.bottom) f(e); });
}
