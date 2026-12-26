/**
 * Teleporting: for a few game tokens you can go anywhere on the map: five the first time, and one more each time after. This is the map that fills the screen while you
 * choose. Where a jump comes down is worked out in world/landing.js, and `main.js` makes it.
 */
export const FARE = 5;
/** What the next one costs, after so many. */
export const fare = (jumps) => FARE + jumps;
const STRIDE = 8; // metres for each press of an arrow key

/**
 * `map`: the MiniMap in the corner; `draw(atlas)`: brings a big copy of it up to date; `find(x, z)`: where you would come
 * down, or null; `name(x, z)`: what that place is called; `from()`: where the player is, { x, z }.
 */
export function bindTeleport({ map, draw, find, name, from }) {
  const el = document.querySelector('#teleport'), canvas = el.querySelector('canvas'), words = el.querySelector('p'), where = el.querySelector('output'), cancel = el.querySelector('button'), atlas = map.copy(canvas);
  let now = null, spot = null, aim = null, down = null, due = 0;
  const paint = () => { due = 0; if (!now) return; atlas.wait = 0; atlas.mark = spot; draw(atlas); }, soon = () => { due ||= requestAnimationFrame(paint); };
  const point = (p) => { aim = p; spot = p && find(p.x, p.z); where.textContent = spot ? name(spot.x, spot.z) : ''; canvas.style.cursor = spot ? 'pointer' : ''; soon(); };
  const shut = () => { now = null; down = null; el.hidden = true; cancelAnimationFrame(due); due = 0; };
  const end = (to) => { if (!now) return; const { done } = now; shut(); done(to); }, leave = () => end(null), go = () => { if (spot) end(spot); };
  const free = () => !!now, over = (e) => atlas.place(e.clientX, e.clientY);
  // a mouse shows the place as it moves; a finger shows it while it is down, and goes when it lifts. Sliding off the map first changes your mind
  canvas.addEventListener('pointerdown', (e) => { if (!free() || e.button) return; down = e.pointerId; canvas.setPointerCapture?.(e.pointerId); point(over(e)); });
  canvas.addEventListener('pointermove', (e) => { if (free() && (down === null || down === e.pointerId)) point(over(e)); });
  canvas.addEventListener('pointerup', (e) => { if (!free() || down !== e.pointerId) return; down = null; point(over(e)); go(); });
  canvas.addEventListener('pointercancel', () => { down = null; if (free()) point(null); });
  canvas.addEventListener('pointerleave', () => { if (free() && down === null) point(null); });
  cancel.onclick = leave; addEventListener('resize', () => now && soon());
  addEventListener('keydown', (e) => {
    if (!now) return; e.stopPropagation(); // nothing typed here reaches the town
    const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if (step && free()) { e.preventDefault(); canvas.focus(); const p = aim || from(), q = { x: p.x + step[0] * STRIDE, z: p.z + step[1] * STRIDE }; if (atlas.holds(q.x, q.z)) point(q); }
    if (e.code === 'Tab') { e.preventDefault(); (document.activeElement === cancel ? canvas : cancel).focus(); }
    if (e.repeat) { if (/^(Enter|Space)$/.test(e.code)) e.preventDefault(); return; }
    if (/^(Escape|KeyT)$/.test(e.code)) { e.preventDefault(); leave(); } if (/^(Enter|Space)$/.test(e.code) && document.activeElement !== cancel) { e.preventDefault(); go(); }
  }, true);
  return {
    get on() { return !!now; },
    /** `done(to)`: told where to go, or null if nobody went. */
    open(price, tokens, touch, done) { if (now) return; now = { done }; spot = aim = null; where.textContent = ''; words.textContent = `${touch ? 'Touch the map, and let go where you want to be.' : 'Click where you want to be.'} It takes ${price === tokens ? `all ${price}` : `${price} of your ${tokens}`} tokens${price === tokens ? ' you have' : ''}.`; el.hidden = false; canvas.focus({ preventScroll: true }); paint(); },
  };
}
